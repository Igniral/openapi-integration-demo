/**
 * Declaraciones TypeScript para variables de entorno de Vite.
 *
 * TUTORIAL: Las variables deben empezar con `VITE_` para que Vite las exponga
 * al código del cliente via `import.meta.env.VITE_*`.
 *
 * Defínelas en `.env` (copia desde `.env.example`).
 */
/// <reference types="vite/client" />

/** Shape tipado de las variables de entorno disponibles en el frontend */
interface ImportMetaEnv {
  /** URL base del servicio de auth de Igniral (ej. https://auth.igniral.io) */
  readonly VITE_IGNIRAL_AUTH_URL: string;
  /** URL base de tu aplicación Igniral (ej. https://mi-app.igniral.io) */
  readonly VITE_IGNIRAL_APP_URL: string;
  /** UUID de tu aplicación — lo encuentras en el dashboard de Igniral */
  readonly VITE_IGNIRAL_APPLICATION_ID: string;
  /** Puerto del servidor de desarrollo Vite */
  readonly VITE_DEV_PORT: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
