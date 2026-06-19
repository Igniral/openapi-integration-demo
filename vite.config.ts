/**
 * ═══════════════════════════════════════════════════════════════════════════
 * vite.config.ts — Development proxy to Igniral
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: Why do we need a proxy?
 *
 * In development, the frontend runs on `http://localhost:3001` but Igniral lives
 * on different domains (`auth.igniral.io` and your app subdomain). Calling those
 * domains directly from the browser would trigger CORS errors.
 *
 * Vite forwards local requests to the real backend:
 *
 *   Frontend calls:  GET /api/app/api/demo
 *   Vite rewrites:   GET https://igniralconsumeapi-b69a268a.igniral.io/api/demo
 *
 * In PRODUCTION the Vite proxy does NOT exist. Configure nginx/Cloudflare
 * with the same rules (see nginx.conf.example).
 *
 * Variables read from `.env`:
 *   VITE_IGNIRAL_AUTH_URL  → authentication service
 *   VITE_IGNIRAL_APP_URL   → data API for your application
 *   VITE_DEV_PORT          → local port (default 3001)
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

async function pipeUpstreamBody(upstream: Response, res: ServerResponse): Promise<void> {
  const contentType = upstream.headers.get('content-type');
  if (contentType) {
    res.setHeader('Content-Type', contentType);
  }
  const disposition = upstream.headers.get('content-disposition');
  if (disposition) {
    res.setHeader('Content-Disposition', disposition);
  }

  if (upstream.body) {
    await pipeline(Readable.fromWeb(upstream.body), res);
    return;
  }

  res.end();
}

/** Dev-only middleware: returns presigned storage URL from redirect (no byte download). */
function fileResolvePlugin(appUrl: string): Plugin {
  return {
    name: 'igniral-file-resolve',
    configureServer(server) {
      server.middlewares.use('/api/file-resolve', (req, res) => {
        void handleFileResolve(req, res, appUrl);
      });
    },
  };
}

async function handleFileResolve(
  req: IncomingMessage,
  res: ServerResponse,
  appUrl: string,
): Promise<void> {
  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.end('Method not allowed');
    return;
  }

  const id = req.url?.match(/^\/([0-9a-f-]{36})(?:\?.*)?$/i)?.[1];
  if (!id) {
    res.statusCode = 400;
    res.end('Missing file id');
    return;
  }

  const auth = req.headers.authorization;
  if (typeof auth !== 'string') {
    res.statusCode = 401;
    res.end('Authorization required');
    return;
  }

  try {
    const upstream = await fetch(`${appUrl}/api/files/${id}/file`, {
      headers: { Authorization: auth, Accept: '*/*' },
      redirect: 'manual',
    });

    if (upstream.status >= 300 && upstream.status < 400) {
      const location = upstream.headers.get('Location');
      if (location) {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ url: location }));
        return;
      }
    }

    res.statusCode = upstream.status || 502;
    res.end('Could not resolve file URL');
  } catch {
    res.statusCode = 502;
    res.end('File resolve failed');
  }
}

/** Dev-only middleware: streams Igniral file bytes (follows GCS redirect server-side). */
function fileContentPlugin(appUrl: string): Plugin {
  return {
    name: 'igniral-file-content',
    configureServer(server) {
      server.middlewares.use('/api/file-content', (req, res) => {
        void handleFileContent(req, res, appUrl);
      });
    },
  };
}

async function handleFileContent(
  req: IncomingMessage,
  res: ServerResponse,
  appUrl: string,
): Promise<void> {
  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.end('Method not allowed');
    return;
  }

  const id = req.url?.match(/^\/([0-9a-f-]{36})(?:\?.*)?$/i)?.[1];
  if (!id) {
    res.statusCode = 400;
    res.end('Missing file id');
    return;
  }

  const auth = req.headers.authorization;
  if (typeof auth !== 'string') {
    res.statusCode = 401;
    res.end('Authorization required');
    return;
  }

  try {
    const upstream = await fetch(`${appUrl}/api/files/${id}/file`, {
      headers: { Authorization: auth, Accept: '*/*' },
      redirect: 'follow',
    });

    if (!upstream.ok) {
      res.statusCode = upstream.status;
      res.end(`Upstream returned ${upstream.status}`);
      return;
    }

    await pipeUpstreamBody(upstream, res);
  } catch {
    res.statusCode = 502;
    res.end('File content fetch failed');
  }
}

/** Dev-only middleware: fetches external file URLs server-side (bypasses browser CORS). */
function fileProxyPlugin(): Plugin {
  return {
    name: 'igniral-file-proxy',
    configureServer(server) {
      server.middlewares.use('/api/file-proxy', (req, res) => {
        void handleFileProxy(req, res);
      });
    },
  };
}

async function handleFileProxy(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const query = req.url?.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
  const target = new URLSearchParams(query).get('url');

  if (!target) {
    res.statusCode = 400;
    res.end('Missing url parameter');
    return;
  }

  let parsed: URL;
  try {
    parsed = new URL(target);
  } catch {
    res.statusCode = 400;
    res.end('Invalid url parameter');
    return;
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    res.statusCode = 400;
    res.end('Only http(s) URLs are allowed');
    return;
  }

  try {
    const headers: Record<string, string> = {};
    const auth = req.headers.authorization;
    if (typeof auth === 'string') {
      headers.Authorization = auth;
    }

    const upstream = await fetch(target, { headers, redirect: 'follow' });
    if (!upstream.ok) {
      res.statusCode = upstream.status;
      res.end(`Upstream returned ${upstream.status}`);
      return;
    }

    await pipeUpstreamBody(upstream, res);
  } catch {
    res.statusCode = 502;
    res.end('File proxy fetch failed');
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  const authUrl = env.VITE_IGNIRAL_AUTH_URL || 'https://auth.igniral.io';
  const appUrl = env.VITE_IGNIRAL_APP_URL || 'https://igniralconsumeapi-b69a268a.igniral.io';
  const port = Number(env.VITE_DEV_PORT || 3001);

  return {
    plugins: [react(), fileResolvePlugin(appUrl), fileContentPlugin(appUrl), fileProxyPlugin()],
    server: {
      port,
      proxy: {
        /**
         * AUTH proxy — all /api/auth/* routes go to auth.igniral.io
         *
         * Example:
         *   /api/auth/api/oauth/login  →  https://auth.igniral.io/api/oauth/login
         */
        '/api/auth': {
          target: authUrl,
          changeOrigin: true,
          headers: { Origin: authUrl },
          rewrite: (path) => path.replace(/^\/api\/auth/, ''),
        },

        /**
         * APP proxy — all /api/app/* routes go to your Igniral app subdomain
         *
         * Example:
         *   /api/app/api/demo  →  https://igniralconsumeapi-b69a268a.igniral.io/api/demo
         */
        '/api/app': {
          target: appUrl,
          changeOrigin: true,
          headers: { Origin: appUrl },
          rewrite: (path) => path.replace(/^\/api\/app/, ''),
        },
      },
    },
  };
});
