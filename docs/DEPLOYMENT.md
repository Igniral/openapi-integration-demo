# Deployment

The Vite dev proxy does **not** exist in production builds. You must serve static files from `dist/` and reverse-proxy API routes to Igniral.

## Build

```bash
npm run build
```

Output goes to `dist/`. Preview locally:

```bash
npm run preview
```

> `npm run preview` does not include the Igniral proxy. Use nginx (below) or deploy to a host that provides equivalent routing.

## Environment variables (production)

Set these at **build time** (they are embedded in the client bundle):

| Variable | Example |
|----------|---------|
| `VITE_IGNIRAL_AUTH_URL` | `https://auth.igniral.io` |
| `VITE_IGNIRAL_APP_URL` | `https://your-app-xxxx.igniral.io` |
| `VITE_IGNIRAL_APPLICATION_ID` | Your application UUID |

Example build with env vars:

```bash
VITE_IGNIRAL_APP_URL=https://your-app-xxxx.igniral.io \
VITE_IGNIRAL_APPLICATION_ID=your-uuid \
npm run build
```

Register your production redirect URI in the Igniral dashboard, for example:

```
https://your-domain.com/auth/callback
```

## nginx configuration

Use [`nginx.conf.example`](../nginx.conf.example) as a starting point. Replace:

- `demo.example.com` → your domain
- `your-app-xxxx.igniral.io` → your App API subdomain
- SSL certificate paths

### Required proxy rules

| Location | Target | Purpose |
|----------|--------|---------|
| `/api/auth/` | `https://auth.igniral.io/` | Login, OAuth, 2FA, password reset |
| `/api/app/` | `https://your-app-xxxx.igniral.io/` | CRUD and file metadata |
| `/` | `dist/` + SPA fallback | React app |

### File download proxy (optional)

Igniral file downloads redirect to presigned GCS URLs. Browsers cannot follow those redirects via `fetch()` due to CORS. The dev server exposes `/api/file-content/:id` to stream bytes server-side.

If you need programmatic download in production, add a similar location block in nginx (see the example file). Previews in `<img>` tags can often use presigned URLs directly without this proxy.

## HTTPS

Always serve production over HTTPS:

1. Obtain a TLS certificate (Let's Encrypt, Cloudflare, etc.).
2. Redirect HTTP → HTTPS.
3. Enable HSTS once HTTPS is stable.

The example nginx config includes both HTTP (redirect) and HTTPS (serve) blocks.

## Security headers

Add headers in nginx to mitigate XSS and other risks (especially important when using JWT in localStorage):

```nginx
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self';" always;
```

Adjust `connect-src` and `img-src` if your app loads resources from additional domains (e.g. presigned storage URLs).

See [SECURITY.md](./SECURITY.md) for the full checklist.

## Deployment checklist

- [ ] Build with correct `VITE_*` variables for the target environment
- [ ] Register production OAuth redirect URI in Igniral dashboard
- [ ] Configure nginx (or equivalent) with `/api/auth/` and `/api/app/` proxies
- [ ] Enable HTTPS and HTTP → HTTPS redirect
- [ ] Add security headers (CSP, HSTS, etc.)
- [ ] Do **not** expose dev-only file middleware (`/api/file-resolve`, `/api/file-content`) without auth checks
- [ ] Test login, CRUD, file upload, and OAuth on production URL
- [ ] Verify `.env` is not committed or served publicly

## Alternative hosts

The same proxy rules apply on any reverse proxy:

| Platform | Approach |
|----------|----------|
| **Cloudflare Workers/Pages** | Rewrite rules for `/api/auth/*` and `/api/app/*` |
| **Vercel/Netlify** | `vercel.json` or `_redirects` with proxy to Igniral |
| **Docker + nginx** | Copy `dist/` into image, use `nginx.conf.example` |

Keep the path rewrite logic identical to development:

```
/api/auth/api/oauth/login  →  auth.igniral.io/api/oauth/login
/api/app/api/demo          →  your-app.igniral.io/api/demo
```

## Troubleshooting production

| Symptom | Likely cause |
|---------|--------------|
| 404 on API calls | Missing or incorrect nginx proxy |
| CORS errors | Browser calling Igniral directly instead of through proxy |
| OAuth redirect fails | Redirect URI not registered for production domain |
| 401 on all requests | Wrong `VITE_IGNIRAL_APP_URL` at build time |
| Files won't download | Missing `/api/file-content` proxy (if using programmatic download) |
