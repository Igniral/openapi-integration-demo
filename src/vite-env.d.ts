/**
 * TypeScript declarations for Vite environment variables.
 *
 * Variables must start with `VITE_` to be exposed to client code via `import.meta.env`.
 * Define them in `.env` (copy from `.env.example`).
 */
/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Igniral auth service URL (e.g. https://auth.igniral.io) */
  readonly VITE_IGNIRAL_AUTH_URL: string;
  /** Igniral app API URL (e.g. https://igniralconsumeapi-b69a268a.igniral.io) */
  readonly VITE_IGNIRAL_APP_URL: string;
  /** Vite dev server port */
  readonly VITE_DEV_PORT: string;
  /** Igniral application UUID (login, OAuth, 2FA) */
  readonly VITE_IGNIRAL_APPLICATION_ID: string;
  /** Google OAuth client ID for Identity Services (POST /api/oauth/google/token) */
  readonly VITE_GOOGLE_CLIENT_ID: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
