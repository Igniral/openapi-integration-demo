# Igniral Consume API Demo

Tutorial-style demo client for **Igniral Auth** + **IgniralConsumeAPI** (`/api/demo` CRUD). Source files include comments describing endpoints, flows, and reusable patterns.

The API contract is defined in [igniralconsumeapi-openapi.yaml](./igniralconsumeapi-openapi.yaml).

## Learning path (read the code in this order)

1. `vite.config.ts` — dev proxy and why it avoids CORS
2. `src/api/config.ts` — HTTP client + login (core integration)
3. `src/context/AuthContext.tsx` — JWT session on the client
4. `src/pages/Login.tsx` + `AuthCallback.tsx` — email auth and Google OAuth
5. `src/services/demoService.ts` — CRUD pattern for any Igniral resource
6. `src/services/filesService.ts` + `pages/Files*` — multipart file upload
7. `src/api/twoFactorApi.ts` + `pages/Settings.tsx` — 2FA TOTP
8. `src/api/passwordApi.ts` — password recovery

## Quick start

```bash
cp .env.example .env
npm install
npm run dev
```

Open [http://localhost:3001](http://localhost:3001).

### Igniral prerequisites

1. User in **IgniralConsumeAPI** with CRUD permissions on `/api/demo`
2. Registered redirect URI: `http://localhost:3001/auth/callback`
3. Google Sign-In enabled in the dashboard (for OAuth)

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server with proxy to Igniral (port 3001) |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Preview local build |

## Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_IGNIRAL_AUTH_URL` | `https://auth.igniral.io` | Auth service |
| `VITE_IGNIRAL_APP_URL` | `https://igniralconsumeapi-b69a268a.igniral.io` | Data API |
| `VITE_DEV_PORT` | `3001` | Dev server port |

## Architecture (development)

```
Browser → localhost:3001/api/auth/* → auth.igniral.io
        → localhost:3001/api/app/*  → igniralconsumeapi-b69a268a.igniral.io
```

## Features

| Phase | Feature | Route / endpoint |
|------|---------|-----------------|
| 1 | Email/password login | `POST /api/auth/api/oauth/login` |
| 2 | Google OAuth | `/auth/callback` |
| 3 | Demo CRUD | `GET/POST/PUT/DELETE /api/app/api/demo` |
| 4 | File upload | `GET/POST/DELETE /api/app/api/files` |
| 5 | 2FA TOTP | `/settings`, `verify-2fa` on login |
| 6 | Password recovery | `/forgot-password`, `/reset-password` |
| 7 | Production | See `nginx.conf.example` |

## Production

The Vite proxy does **not** apply to static builds. Use a reverse proxy:

```bash
npm run build
# Serve dist/ + nginx per nginx.conf.example
```

## Project structure

```
src/
├── api/           config, twoFactorApi, passwordApi
├── context/       AuthContext
├── services/      demoService, filesService
├── components/    Layout, DemoForm, FileUploadZone
└── pages/         Login, Demo*, Files*, Settings, Forgot/Reset password
```

See [PLAN.md](./PLAN.md) for the original design notes.

## Troubleshooting

### `Read-only mode: Application limit exceeded (2/1)`

This comes from **Igniral**, not from this demo client. Your tenant has more applications than your plan allows (e.g. 2 apps on a 1-app plan). Igniral blocks **writes** (POST, PUT, DELETE) until you:

1. Open the [Igniral dashboard](https://igniral.io) → **Applications**
2. **Delete or archive** an unused application (e.g. old `storyhub-v2` if you no longer need it), **or**
3. **Upgrade** your plan to allow more applications

**Reads** (GET list/detail) may still work in read-only mode. The app shows a banner and disables create/edit/delete when this limit is detected.

### Wrong API or credentials

If you see *resource not found* or *access denied* (without read-only wording), verify `.env`:

- `VITE_IGNIRAL_APP_URL=https://igniralconsumeapi-b69a268a.igniral.io`

Restart `npm run dev` after changing `.env`, then sign in again (clear `localStorage` if you switched apps).
