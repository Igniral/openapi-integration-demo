/**
 * Validates required Vite environment variables at startup.
 * Logs warnings to the console — does not block rendering so local exploration still works.
 */
export function validateEnv(): void {
  const appUrl = import.meta.env.VITE_IGNIRAL_APP_URL;
  const applicationId = import.meta.env.VITE_IGNIRAL_APPLICATION_ID;

  if (!appUrl) {
    console.warn(
      '[igniral] VITE_IGNIRAL_APP_URL is not set. Copy .env.example to .env and set your App API subdomain.',
    );
  }

  if (!applicationId) {
    console.warn(
      '[igniral] VITE_IGNIRAL_APPLICATION_ID is not set. Google OAuth and 2FA may fail. ' +
        'Not required for email/password login or App API CRUD (Postman). ' +
        'Copy the Application ID from the Igniral dashboard into .env if you use OAuth or 2FA.',
    );
  }

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  if (!googleClientId) {
    console.warn(
      '[igniral] VITE_GOOGLE_CLIENT_ID is not set. Google Sign-In will use the browser redirect flow. ' +
        'Set VITE_GOOGLE_CLIENT_ID to enable POST /api/oauth/google/token (Google Identity Services).',
    );
  }
}
