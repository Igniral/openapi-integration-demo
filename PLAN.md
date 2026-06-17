# Plan de implementación — completado

Aplicación demo en `/home/hac/Documents/GitHub/igniral-consume-api-demo`.

## Estado de fases

| Fase | Descripción | Estado |
|------|-------------|--------|
| 0 | Bootstrap Vite + proxy + env | ✅ |
| 1 | Auth core (login, sesión, rutas) | ✅ |
| 2 | Google OAuth + callback | ✅ |
| 3 | CRUD `/corpus` completo | ✅ |
| 4 | 2FA (login challenge + Settings) | ✅ |
| 5 | Recuperación contraseña (UI + API) | ✅ * |
| 6 | Docs + nginx + build | ✅ |

\* Fase 5: endpoints `forgot-password` / `reset-password` pueden requerir confirmación con Igniral; la UI está lista.

## Endpoints consumidos

### Auth (`auth.igniral.io`)

- `POST /api/oauth/login`
- `GET /api/oauth/google/authorize`
- `POST /api/oauth/verify-2fa`
- `GET /api/user/2fa/status`
- `POST /api/user/2fa/setup|enable|disable`
- `POST /api/oauth/forgot-password` (pendiente contrato Igniral)
- `POST /api/oauth/reset-password` (pendiente contrato Igniral)

### App API (`storyhub-v2.igniral.io`)

- `GET/POST /api/corpus`
- `GET/PUT/DELETE /api/corpus/:id`
