/**
 * ═══════════════════════════════════════════════════════════════════════════
 * vite.config.ts — Proxy de desarrollo hacia Igniral
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: ¿Por qué necesitamos un proxy?
 *
 * En desarrollo, tu frontend corre en `http://localhost:3001` pero Igniral vive
 * en dominios distintos (`auth.igniral.io` y `tu-app.igniral.io`). Llamar a esos
 * dominios directamente desde el navegador provocaría errores CORS.
 *
 * Vite resuelve esto reenviando peticiones locales al backend real:
 *
 *   Frontend llama:  GET /api/app/api/corpus
 *   Vite reescribe:  GET https://storyhub-v2.igniral.io/api/corpus
 *
 * En PRODUCCIÓN el proxy de Vite NO existe. Debes configurar nginx/Cloudflare
 * con las mismas reglas (ver nginx.conf.example).
 *
 * Variables leídas desde `.env`:
 *   VITE_IGNIRAL_AUTH_URL  → servicio de autenticación
 *   VITE_IGNIRAL_APP_URL   → API de datos de tu aplicación
 *   VITE_DEV_PORT          → puerto local (default 3001)
 */
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  /** Carga todas las variables del archivo .env para este modo (development/production) */
  const env = loadEnv(mode, process.cwd(), '');

  const authUrl = env.VITE_IGNIRAL_AUTH_URL || 'https://auth.igniral.io';
  const appUrl = env.VITE_IGNIRAL_APP_URL || 'https://storyhub-v2.igniral.io';
  const port = Number(env.VITE_DEV_PORT || 3001);

  return {
    plugins: [react()],
    server: {
      port,
      proxy: {
        /**
         * Proxy AUTH — todas las rutas /api/auth/* van a auth.igniral.io
         *
         * Ejemplo:
         *   /api/auth/api/oauth/login  →  https://auth.igniral.io/api/oauth/login
         *
         * El `rewrite` elimina el prefijo `/api/auth` antes de reenviar.
         */
        '/api/auth': {
          target: authUrl,
          changeOrigin: true,
          headers: { Origin: authUrl },
          rewrite: (path) => path.replace(/^\/api\/auth/, ''),
        },

        /**
         * Proxy APP — todas las rutas /api/app/* van a tu subdominio Igniral
         *
         * Ejemplo:
         *   /api/app/api/corpus  →  https://storyhub-v2.igniral.io/api/corpus
         *
         * Todas las peticiones CRUD usan este prefijo (ver src/api/config.ts).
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
