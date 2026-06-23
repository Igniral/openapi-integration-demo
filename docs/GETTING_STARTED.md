# Getting Started

This guide walks you from a GitHub template to a running local app connected to your Igniral application.

## 1. Create your project from the template

1. On GitHub, click **Use this template** → **Create a new repository**.
2. Clone your new repository:

```bash
git clone https://github.com/YOUR_ORG/YOUR_APP.git
cd YOUR_APP
```

3. Install dependencies:

```bash
npm install
```

## 2. Configure Igniral dashboard

You need an Igniral account and an application with the demo schema (or your own schema).

### Create or select an application

1. Sign in at [igniral.io](https://igniral.io).
2. Open **Applications** and create a new application (or use an existing one).
3. Copy the **Application ID** (UUID). Needed only for Google OAuth and 2FA in this template — not for Postman or App API CRUD.

### Configure authentication

1. In your application settings, open **Authentication**.
2. Add a redirect URI for local development:
   ```
   http://localhost:3001/auth/callback
   ```
3. (Optional) Enable **Google Sign-In** if you want OAuth in the demo.

### Create a user with API permissions

1. Open **Users** (or IAM) in the Igniral dashboard.
2. Create a user or use an existing one.
3. Grant CRUD permissions on the resources your app uses:
   - `/api/demo` — required for the demo CRUD pages
   - `/api/files` — required for file upload pages
4. Note the email and password for login.

### Get your App API URL

Each Igniral application has a dedicated subdomain, for example:

```
https://your-app-name-xxxx.igniral.io
```

Find it in the application dashboard under **API** or **Deployment**.

### Export OpenAPI (local only)

Download your application's OpenAPI spec from the Igniral dashboard when you need paths, schemas, or Postman import. Keep the file on your machine — **do not commit it to Git**. This template ignores common export names (`*-openapi.yaml`, `openapi.yaml`) because they contain tenant-specific URLs and application IDs.

## 3. Configure environment variables

Copy the example file and edit values:

```bash
cp .env.example .env
```

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_IGNIRAL_AUTH_URL` | No | Auth service (default: `https://auth.igniral.io`) |
| `VITE_IGNIRAL_APP_URL` | **Yes** | Your application API subdomain |
| `VITE_IGNIRAL_APPLICATION_ID` | OAuth/2FA only | Application UUID — not used on CRUD/App API calls |
| `VITE_DEV_PORT` | No | Dev server port (default: `3001`) |

Example `.env`:

```env
VITE_IGNIRAL_AUTH_URL=https://auth.igniral.io
VITE_IGNIRAL_APP_URL=https://your-app-name-xxxx.igniral.io
VITE_IGNIRAL_APPLICATION_ID=your-application-uuid-here
VITE_DEV_PORT=3001
```

> **Important:** Variables prefixed with `VITE_` are embedded in the client bundle at build time. Never put server secrets in these variables. See [SECURITY.md](./SECURITY.md).

## 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3001](http://localhost:3001).

Sign in with the Igniral user you created. You should land on the Demo list page after successful authentication.

## 5. Verify the integration

| Check | How |
|-------|-----|
| Login works | Sign in with email/password on `/login` |
| CRUD works | Create, edit, and delete a demo item on `/demo` |
| Files work | Upload a file on `/files/upload` |
| OAuth works | Click **Sign in with Google** (if enabled in dashboard) |
| 2FA works | Enable TOTP in `/settings`, sign out, sign in again |

## 6. Learning path (read the code)

Read source files in this order to understand how Igniral integration works:

1. [`vite.config.ts`](../vite.config.ts) — dev proxy and CORS avoidance
2. [`src/api/config.ts`](../src/api/config.ts) — HTTP client and login
3. [`src/context/AuthContext.tsx`](../src/context/AuthContext.tsx) — JWT session
4. [`src/pages/Login.tsx`](../src/pages/Login.tsx) + [`AuthCallback.tsx`](../src/pages/AuthCallback.tsx) — auth flows
5. [`src/services/demoService.ts`](../src/services/demoService.ts) — CRUD pattern
6. [`src/services/filesService.ts`](../src/services/filesService.ts) — file upload
7. [`src/api/twoFactorApi.ts`](../src/api/twoFactorApi.ts) + [`Settings.tsx`](../src/pages/Settings.tsx) — 2FA
8. [`src/api/passwordApi.ts`](../src/api/passwordApi.ts) — password recovery

## Troubleshooting

### `Read-only mode: Application limit exceeded`

Igniral blocks writes when your plan allows fewer applications than you have created. Fix in the [Igniral dashboard](https://igniral.io):

- Delete or archive unused applications, **or**
- Upgrade your plan

Reads (GET) may still work. The app shows a banner and disables create/edit/delete.

### Wrong API or access denied

Verify `.env`:

- `VITE_IGNIRAL_APP_URL` matches your application's API subdomain
- `VITE_IGNIRAL_APPLICATION_ID` matches the dashboard Application ID

Restart `npm run dev` after changing `.env`. Clear `localStorage` (or sign out) if you switched applications.

### 2FA setup fails with server error

Ensure `VITE_IGNIRAL_APPLICATION_ID` is set, restart the dev server, sign out, and sign in again with email/password before enabling 2FA.

### CORS errors in development

Do not call Igniral URLs directly from the browser. Always use the proxy paths:

- `/api/auth/*` for authentication
- `/api/app/*` for application data

See [API_GUIDE.md](./API_GUIDE.md) for details.

## Next steps

- [API_GUIDE.md](./API_GUIDE.md) — how to consume Igniral Auth and App APIs
- [CUSTOMIZATION.md](./CUSTOMIZATION.md) — adapt the template to your schema
- [DEPLOYMENT.md](./DEPLOYMENT.md) — production deployment with nginx
- [SECURITY.md](./SECURITY.md) — security checklist before going live
