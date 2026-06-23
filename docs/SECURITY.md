# Security

This template is designed for learning and local development. Before deploying to production, review the risks below and apply the recommended mitigations.

## Threat model (SPA + Igniral)

This app is a **single-page application** that runs entirely in the browser. It stores JWTs client-side and calls Igniral through a reverse proxy. There is no custom backend in this template.

## Known risks and mitigations

### JWT in localStorage

**Risk:** Any XSS vulnerability allows an attacker to read `igniral_token` from localStorage and impersonate the user.

**Current behavior:** Token stored in `localStorage` via [`AuthContext`](../src/context/AuthContext.tsx).

**Mitigations:**

| Priority | Action |
|----------|--------|
| Required | Deploy a strict Content-Security-Policy (see [DEPLOYMENT.md](./DEPLOYMENT.md)) |
| Required | Keep dependencies updated (`npm audit`) |
| Recommended | For production apps with sensitive data, add a **Backend-for-Frontend (BFF)** that stores tokens in httpOnly, Secure, SameSite cookies |
| Optional | Implement short-lived tokens with refresh (see refresh token section) |

### Token in OAuth callback URL

**Risk:** Igniral redirects to `/auth/callback?token=...`. Tokens in query strings can appear in browser history, server access logs, and Referer headers.

**Current behavior:** [`AuthCallback.tsx`](../src/pages/AuthCallback.tsx) reads the token and immediately clears query parameters with `history.replaceState`.

**Mitigations:**

| Priority | Action |
|----------|--------|
| Done | URL cleaned after token extraction |
| Ideal | Use authorization-code flow with PKCE if Igniral supports it (avoids token in URL entirely) |

### VITE_* variables are public

**Risk:** All `VITE_` environment variables are embedded in the JavaScript bundle and visible to anyone who inspects the built app.

**Safe to expose:**

- `VITE_IGNIRAL_AUTH_URL`
- `VITE_IGNIRAL_APP_URL`
- `VITE_IGNIRAL_APPLICATION_ID`

**Never put in VITE_ variables:**

- API keys with server-side scope
- Database credentials
- Private signing keys

### refresh_token stored but unused

**Risk:** `igniral_refresh_token` is saved to localStorage but never used. This creates unnecessary exposure surface without providing session continuity.

**Recommendation:** Either implement token refresh before expiry, or stop storing the refresh token until refresh is implemented. Document the chosen approach for your fork.

### Dev-only file middleware

**Risk:** Vite dev plugins expose `/api/file-resolve`, `/api/file-content`, and `/api/file-proxy`. These bypass browser CORS and could be abused if deployed to production without equivalent auth checks.

**Mitigations:**

| Priority | Action |
|----------|--------|
| Required | Do not deploy Vite dev server to production |
| Required | If mirroring file proxy in nginx, require `Authorization` header (as in dev middleware) |
| Recommended | Restrict `/api/file-proxy` to known storage host patterns |

### HTTP-only nginx example

**Risk:** Serving over plain HTTP exposes tokens and credentials to network interception.

**Mitigation:** Use HTTPS in production. See [`nginx.conf.example`](../nginx.conf.example) for HTTPS configuration.

## Production checklist

Before going live:

- [ ] HTTPS enabled with valid certificate
- [ ] HTTP redirects to HTTPS
- [ ] HSTS header configured (after verifying HTTPS works)
- [ ] Content-Security-Policy configured
- [ ] `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` set
- [ ] OAuth redirect URIs whitelisted in Igniral dashboard (exact match, production domain only)
- [ ] `.env` not committed to git (already in `.gitignore`)
- [ ] No secrets in `VITE_*` variables
- [ ] Dependencies audited (`npm audit`)
- [ ] Dev file middleware not exposed without auth
- [ ] Error messages do not leak internal details to users
- [ ] Consider BFF pattern for sensitive production apps

## Redirect URI whitelist

Only register redirect URIs you control in the Igniral dashboard:

```
http://localhost:3001/auth/callback     # local dev
https://your-domain.com/auth/callback    # production
```

Do not use wildcard domains. Remove unused URIs when decommissioning environments.

## Authentication best practices

| Practice | Status in template |
|----------|-------------------|
| Bearer token in `Authorization` header for API calls | Yes |
| 401 clears session and redirects to login | Yes |
| Password sent over HTTPS to auth service | Yes (via proxy) |
| 2FA support for password accounts | Yes |
| Token refresh before expiry | Not implemented |
| httpOnly cookie session | Not implemented (requires BFF) |

## Reporting vulnerabilities

If you discover a security issue in this template, open a private security advisory on GitHub or contact the repository maintainer. Do not open public issues for undisclosed vulnerabilities.

## Further reading

- [OWASP SPA security cheat sheet](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html)
- [DEPLOYMENT.md](./DEPLOYMENT.md) — nginx security headers
- [GETTING_STARTED.md](./GETTING_STARTED.md) — environment variable guidance
