# Igniral Consume API Demo

Cliente demo **documentado como tutorial** para consumir **Igniral Auth** + **storyhub-v2 API** (CRUD corpus). Cada archivo fuente incluye comentarios descriptivos sobre endpoints, flujos y patrones replicables.

## Ruta de aprendizaje (lee el código en este orden)

1. `vite.config.ts` — proxy dev y por qué evita CORS
2. `src/api/config.ts` — cliente HTTP + login (núcleo de la integración)
3. `src/context/AuthContext.tsx` — sesión JWT en el cliente
4. `src/pages/Login.tsx` + `AuthCallback.tsx` — auth email y Google OAuth
5. `src/services/corpusService.ts` — patrón CRUD para cualquier recurso Igniral
6. `src/api/twoFactorApi.ts` + `pages/Settings.tsx` — 2FA TOTP
7. `src/api/passwordApi.ts` — recuperación de contraseña

## Inicio rápido

```bash
cp .env.example .env
npm install
npm run dev
```

Abre [http://localhost:3001](http://localhost:3001).

### Requisitos Igniral

1. Usuario en la app `storyhub-v2` con permisos CRUD sobre `/corpus`
2. Redirect URI registrada: `http://localhost:3001/auth/callback`
3. Google Sign-In habilitado en el dashboard (para OAuth)

## Scripts

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Dev server con proxy a Igniral (puerto 3001) |
| `npm run build` | Build de producción en `dist/` |
| `npm run preview` | Preview del build local |

## Variables de entorno

| Variable | Default | Descripción |
|----------|---------|-------------|
| `VITE_IGNIRAL_AUTH_URL` | `https://auth.igniral.io` | Servicio de auth |
| `VITE_IGNIRAL_APP_URL` | `https://storyhub-v2.igniral.io` | API de datos |
| `VITE_IGNIRAL_APPLICATION_ID` | (UUID storyhub) | ID de aplicación |
| `VITE_DEV_PORT` | `3001` | Puerto dev |

## Arquitectura (dev)

```
Browser → localhost:3001/api/auth/* → auth.igniral.io
        → localhost:3001/api/app/*  → storyhub-v2.igniral.io
```

## Funcionalidades

| Fase | Feature | Ruta / endpoint |
|------|---------|-----------------|
| 1 | Login email/password | `POST /api/auth/api/oauth/login` |
| 2 | Google OAuth | `/auth/callback` |
| 3 | CRUD corpus | `GET/POST/PUT/DELETE /api/app/api/corpus` |
| 4 | 2FA TOTP | `/settings`, `verify-2fa` en login |
| 5 | Recuperación contraseña | `/forgot-password`, `/reset-password` |
| 6 | Producción | Ver `nginx.conf.example` |

## Producción

El proxy de Vite **no** aplica en build estático. Usa reverse proxy:

```bash
npm run build
# Servir dist/ + nginx según nginx.conf.example
```

## Estructura

```
src/
├── api/           config, twoFactorApi, passwordApi
├── context/       AuthContext
├── services/      corpusService
├── components/    Layout, CorpusForm
└── pages/         Login, Corpus*, Settings, Forgot/Reset password
```

Ver [PLAN.md](./PLAN.md) para el diseño original.
