# API Guide — Consuming Igniral

This document explains how this template talks to Igniral services. For request/response shapes and paths, export your application's OpenAPI spec from the [Igniral dashboard](https://igniral.com) and keep it locally — it is not shipped with this template.

## Architecture overview

Igniral exposes **two separate services**:

| Service | Host | Purpose |
|---------|------|---------|
| **Auth** | `auth.igniral.io` | Login, OAuth, 2FA, password reset |
| **App API** | `your-app.igniral.io` | CRUD for your schema resources |

In development, Vite proxies both through local prefixes to avoid CORS:

```
Browser request                    Proxied to
─────────────────────────────────────────────────────────
/api/auth/api/oauth/login    →    auth.igniral.io/api/oauth/login
/api/app/api/demo            →    your-app.igniral.io/api/demo
```

In production, configure nginx (see [DEPLOYMENT.md](./DEPLOYMENT.md)).

## When is Application ID required?

| Client / flow | Base URL | Application ID? |
|---------------|----------|-----------------|
| **Postman / curl** (CRUD) | `https://your-app-xxxx.igniral.io` | **No** — only `Authorization: Bearer <token>` |
| **This template** (demo/files CRUD) | `/api/app/api/*` (proxy) | **No** |
| **Login** (email/password) | `auth.igniral.io` | **No** — body `{ email, password }` only (same as Postman) |
| **Google OAuth** | `auth.igniral.io` | **Yes** — query param `applicationId` |
| **2FA** (setup, enable, login verify) | `auth.igniral.io` | **Yes** — header `X-Application-Id` |

Your exported OpenAPI spec documents the **App API server** (`your-app-xxxx.igniral.io`). Auth endpoints override with `auth.igniral.io` per operation.

> **Note:** Igniral Dashboard Swagger UI may use an internal gateway path (`/api/proxy/{applicationId}`). That is for dashboard session auth only — external clients and Postman should use the app subdomain directly.

## Postman quick reference

1. **Get a token:** `POST https://auth.igniral.io/api/oauth/login` with body `{ "email", "password" }` — no application ID required.
2. **Call App API:** `GET https://your-app-xxxx.igniral.io/api/demo` with header `Authorization: Bearer <accessToken>`.
3. Do **not** use `/api/proxy/...` — that path is internal to the Igniral dashboard.

## Authentication

All App API calls require a JWT in the header:

```
Authorization: Bearer <token>
```

The token is obtained after login and stored in `localStorage` under `igniral_token`.

### Email and password login

**Endpoint:** `POST /api/auth/api/oauth/login`

**Code:** [`loginApi()`](../src/api/config.ts)

```typescript
import { loginApi, extractToken } from './api/config';

const data = await loginApi(email, password);
const token = extractToken(data); // idToken or accessToken
```

**Request body:**

```json
{
  "email": "user@example.com",
  "password": "your-password"
}
```

This template sends only `{ email, password }`, matching Postman and the OpenAPI `LoginRequest` schema.

### Google OAuth

OAuth uses a **browser redirect**, not `fetch`:

**Code:** [`buildGoogleAuthorizeUrl()`](../src/api/config.ts) → [`AuthCallback.tsx`](../src/pages/AuthCallback.tsx)

1. Redirect user to `https://auth.igniral.io/api/oauth/google/authorize?redirectUri=...&applicationId=...`
2. Igniral redirects back to `/auth/callback?token=...&refresh_token=...&email=...`
3. Store token and navigate to the app

The callback page clears sensitive query parameters from the URL immediately after reading them.

### Two-factor authentication (2FA)

When a user has TOTP enabled, login returns a `challengeId` instead of a token.

**Flow:**

1. `POST /api/auth/api/oauth/login` → `{ challengeId, twoFactorRequired: true }`
2. `POST /api/auth/api/oauth/verify-2fa` → `{ idToken, ... }`

**Code:** [`twoFactorApi.ts`](../src/api/twoFactorApi.ts)

| Function | Endpoint | When |
|----------|----------|------|
| `get2faStatus()` | `GET /user/2fa/status` | Settings page |
| `setup2fa()` | `POST /user/2fa/setup` | Generate QR code |
| `enable2fa(code)` | `POST /user/2fa/enable` | Confirm setup |
| `disable2fa(code)` | `POST /user/2fa/disable` | Turn off 2FA |
| `verify2faChallenge(id, code)` | `POST /oauth/verify-2fa` | Login with 2FA |

2FA endpoints require `X-Application-Id` header when `VITE_IGNIRAL_APPLICATION_ID` is configured.

### Password recovery

**Code:** [`passwordApi.ts`](../src/api/passwordApi.ts)

| Function | Endpoint | Route |
|----------|----------|-------|
| `requestPasswordReset(email)` | `POST /user/request-password-reset` | `/forgot-password` |
| `resetPassword(oobCode, newPassword)` | `POST /user/reset-password` | `/reset-password?oobCode=...` |

### Session management

**Code:** [`AuthContext.tsx`](../src/context/AuthContext.tsx)

| Key | Storage | Purpose |
|-----|---------|---------|
| `igniral_token` | localStorage | JWT for API calls |
| `igniral_refresh_token` | localStorage | Reserved for token refresh (not implemented in demo) |
| `igniral_user_email` | localStorage | Display email after OAuth |

On **401** responses, [`fetchApi()`](../src/api/config.ts) clears the session and redirects to `/login`.

## App API — CRUD pattern

### HTTP client helpers

**Code:** [`src/api/config.ts`](../src/api/config.ts)

| Function | Method | Use |
|----------|--------|-----|
| `fetchApi(endpoint)` | GET | Read resources |
| `postApi(endpoint, body)` | POST | Create resources |
| `putApi(endpoint, body)` | PUT | Update resources |
| `deleteApi(endpoint)` | DELETE | Delete resources (204 → null) |
| `uploadFormApi(endpoint, formData)` | POST/PUT | Multipart file upload |

All helpers prepend `/api/app/api` and attach the Bearer token automatically.

### Demo resource

**Code:** [`demoService.ts`](../src/services/demoService.ts)

| Service method | HTTP | Path |
|----------------|------|------|
| `demoService.getAll(query?)` | GET | `/api/demo` |
| `demoService.getById(id)` | GET | `/api/demo/:id` |
| `demoService.create({ value })` | POST | `/api/demo` |
| `demoService.update(id, patch)` | PUT | `/api/demo/:id` |
| `demoService.remove(id)` | DELETE | `/api/demo/:id` |

**Example — list with RSQL filter:**

```typescript
const active = await demoService.getAll('value==hello');
```

**Example — create:**

```typescript
const item = await demoService.create({ value: 'Hello Igniral' });
```

List responses may be a plain array, `{ content: [] }`, or `{ data: [] }`. The service normalizes all shapes.

### Files resource

**Code:** [`filesService.ts`](../src/services/filesService.ts)

| Service method | HTTP | Path |
|----------------|------|------|
| `filesService.getAll(query?)` | GET | `/api/files` |
| `filesService.getById(id)` | GET | `/api/files/:id` |
| `filesService.upload(file)` | POST | `/api/files` (multipart) |
| `filesService.replace(id, file)` | PUT | `/api/files/:id` (multipart) |
| `filesService.remove(id)` | DELETE | `/api/files/:id` |
| `filesService.download(item)` | — | Resolves presigned URL or dev proxy |
| `filesService.openInNewTab(item)` | — | Opens file in new tab |

File uploads use `FormData` with a `file` field. Previews use presigned GCS/S3 URLs when possible.

**Dev-only middleware** (see [`vite.config.ts`](../vite.config.ts)):

| Path | Purpose |
|------|---------|
| `/api/file-resolve/:id` | Returns presigned URL from redirect (no byte download) |
| `/api/file-content/:id` | Streams file bytes server-side (CORS workaround) |
| `/api/file-proxy?url=...` | Proxies external URLs (dev only) |

## Error handling

**Code:** [`apiError.ts`](../src/api/apiError.ts)

```typescript
import { ApiError, getApiErrorMessage } from './api/apiError';

try {
  await demoService.create({ value: 'test' });
} catch (error) {
  if (error instanceof ApiError) {
    console.error(error.status, error.message);
    if (error.readOnlyLimit) {
      // Plan limit exceeded — writes blocked by Igniral
    }
  }
}
```

**Read-only mode:** When Igniral blocks writes due to plan limits, errors contain `"read-only mode"` or `"application limit exceeded"`. [`ReadOnlyContext`](../src/context/ReadOnlyContext.tsx) detects this and disables write actions in the UI.

## Endpoint → source file map

| Feature | Endpoint(s) | Source file |
|---------|-------------|-------------|
| Login | `POST /oauth/login` | `src/api/config.ts` |
| OAuth callback | `/auth/callback` | `src/pages/AuthCallback.tsx` |
| 2FA | `/user/2fa/*`, `/oauth/verify-2fa` | `src/api/twoFactorApi.ts` |
| Password reset | `/user/request-password-reset`, `/user/reset-password` | `src/api/passwordApi.ts` |
| Demo CRUD | `/api/demo`, `/api/demo/:id` | `src/services/demoService.ts` |
| Files CRUD | `/api/files`, `/api/files/:id` | `src/services/filesService.ts` |
| HTTP client | All App API calls | `src/api/config.ts` |
| Session | localStorage | `src/context/AuthContext.tsx` |
| Read-only UX | Error detection | `src/context/ReadOnlyContext.tsx` |

## OpenAPI reference

Export the OpenAPI spec from your Igniral application dashboard whenever you need the full schema, request/response shapes, or security requirements. Store the file locally and add `*-openapi.yaml` to your ignore rules if needed (this template already ignores common export names).

When you change your Igniral schema, export a fresh spec and update your TypeScript interfaces and services accordingly. See [CUSTOMIZATION.md](./CUSTOMIZATION.md).
