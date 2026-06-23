# Implementation plan — archived

> **Note:** Internal design notes from the initial demo build. For current documentation, see [README.md](../../README.md) and [docs/](../../).

Demo application aligned with a typical Igniral `demo` + `files` schema. Export your own OpenAPI spec from the dashboard for local reference — it is not committed to this repository.

## Phase status

| Phase | Description | Status |
|------|-------------|--------|
| 0 | Bootstrap Vite + proxy + env | Done |
| 1 | Auth core (login, session, routes) | Done |
| 2 | Google OAuth + callback | Done |
| 3 | CRUD `/api/demo` complete | Done |
| 4 | File upload `/api/files` | Done |
| 5 | 2FA (login challenge + Settings) | Done |
| 6 | Password recovery (UI + API) | Done |
| 7 | Docs + nginx + build | Done |

## Consumed endpoints

### Auth (`auth.igniral.io`)

- `POST /api/oauth/login`
- `GET /api/oauth/google/authorize`
- `POST /api/oauth/verify-2fa`
- `GET /api/user/2fa/status`
- `POST /api/user/2fa/setup|enable|disable`
- `POST /api/user/request-password-reset`
- `POST /api/user/reset-password`

### App API (your Igniral app subdomain)

- `GET/POST /api/demo`
- `GET/PUT/DELETE /api/demo/:id`
- `GET/POST /api/files` (multipart upload)
- `GET/PUT/DELETE /api/files/:id`
