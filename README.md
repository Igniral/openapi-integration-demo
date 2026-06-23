# Igniral Consume API Demo

A **GitHub template** for building React apps that consume **Igniral Auth** and your **Igniral App API**. Includes login, OAuth, 2FA, CRUD, file upload, and password recovery — with tutorial comments in the integration layer.

Use **Use this template** on GitHub to create your own repository, then follow [Getting Started](docs/GETTING_STARTED.md).

Export your application's OpenAPI spec from the [Igniral dashboard](https://igniral.com) and keep it **locally** as a reference when adapting services and types — do not commit it (it contains tenant-specific URLs and IDs). See [Customization](docs/CUSTOMIZATION.md).

## Quick start

```bash
cp .env.example .env   # set your Igniral URLs and Application ID
npm install
npm run dev
```

Open [http://localhost:3001](http://localhost:3001).

### Igniral prerequisites

1. Application in [Igniral dashboard](https://igniral.io) with CRUD permissions on `/api/demo` and `/api/files`
2. Redirect URI: `http://localhost:3001/auth/callback`
3. (Optional) Google Sign-In enabled for OAuth

See [Getting Started](docs/GETTING_STARTED.md) for step-by-step dashboard setup.

## Environment variables

| Variable | Default | Required | Description |
|----------|---------|----------|-------------|
| `VITE_IGNIRAL_AUTH_URL` | `https://auth.igniral.io` | No | Auth service |
| `VITE_IGNIRAL_APP_URL` | — | **Yes** | Your application API subdomain |
| `VITE_IGNIRAL_APPLICATION_ID` | — | For OAuth/2FA | Application UUID — **not** needed for App API or Postman CRUD |
| `VITE_DEV_PORT` | `3001` | No | Dev server port |

> **Postman:** use `VITE_IGNIRAL_APP_URL` as base URL + `Authorization: Bearer <token>`. No application ID on CRUD calls.
>
> `VITE_IGNIRAL_APPLICATION_ID` is only used by auth flows in this SPA (Google OAuth, 2FA). See [API Guide](docs/API_GUIDE.md#when-is-application-id-required).

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server with proxy to Igniral |
| `npm run build` | Type-check and production build in `dist/` |
| `npm run preview` | Preview local build (no Igniral proxy) |

## Architecture (development)

```
Browser → localhost:3001/api/auth/* → auth.igniral.io
        → localhost:3001/api/app/*  → your-app.igniral.io
```

## Features

| Feature | Route / endpoint |
|---------|-----------------|
| Email/password login | `POST /api/auth/api/oauth/login` |
| Google OAuth | `/auth/callback` |
| Demo CRUD | `GET/POST/PUT/DELETE /api/app/api/demo` |
| File upload | `GET/POST/DELETE /api/app/api/files` |
| 2FA TOTP | `/settings` |
| Password recovery | `/forgot-password`, `/reset-password` |

## Documentation

| Guide | Description |
|-------|-------------|
| [Getting Started](docs/GETTING_STARTED.md) | Fork, configure Igniral, run locally |
| [API Guide](docs/API_GUIDE.md) | Consume Igniral Auth + App API |
| [Customization](docs/CUSTOMIZATION.md) | Adapt the template to your schema |
| [Deployment](docs/DEPLOYMENT.md) | Production with nginx and HTTPS |
| [Security](docs/SECURITY.md) | Risks, checklist, best practices |
| [Commenting](docs/COMMENTING.md) | Documentation standards for this template |

## Learning path (read the code)

1. `vite.config.ts` — dev proxy
2. `src/api/config.ts` — HTTP client + login
3. `src/context/AuthContext.tsx` — JWT session
4. `src/pages/Login.tsx` + `AuthCallback.tsx` — auth flows
5. `src/services/demoService.ts` — CRUD pattern
6. `src/services/filesService.ts` — file upload
7. `src/api/twoFactorApi.ts` + `pages/Settings.tsx` — 2FA
8. `src/api/passwordApi.ts` — password recovery

## Production

The Vite proxy does not apply to static builds. Use a reverse proxy — see [Deployment](docs/DEPLOYMENT.md) and [`nginx.conf.example`](./nginx.conf.example).

## Project structure

```
src/
├── api/           config, twoFactorApi, passwordApi, apiError
├── context/       AuthContext, ReadOnlyContext
├── services/      demoService, filesService
├── components/    Layout, DemoForm, FileUploadZone, ...
└── pages/         Login, Demo*, Files*, Settings, Forgot/Reset password
docs/              Detailed guides (linked above)
```

## Troubleshooting

### Read-only mode

Igniral blocks writes when your plan application limit is exceeded. Delete unused apps or upgrade in the [Igniral dashboard](https://igniral.io). See [Getting Started — Troubleshooting](docs/GETTING_STARTED.md#troubleshooting).

### Wrong API or credentials

Verify `VITE_IGNIRAL_APP_URL` and `VITE_IGNIRAL_APPLICATION_ID` in `.env`, restart the dev server, and sign in again.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

MIT — see [LICENSE](./LICENSE).
