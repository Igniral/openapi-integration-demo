/**
 * googleAuthApi.ts — Google Social Login token exchange (SPA / SDK flow)
 *
 * OpenAPI: POST /api/oauth/google/token
 * Body: { applicationId, googleIdToken }
 * Response: GoogleTokenResponse { token, refreshToken, email, uid, expiresIn }
 *
 * Obtain googleIdToken client-side via Google Identity Services, then exchange
 * for Igniral Firebase tokens. Browser redirect flow lives in config.ts instead.
 */
import { getApplicationId } from './config';

const GOOGLE_TOKEN_URL = '/api/auth/api/oauth/google/token';

/** Request body per OpenAPI GoogleTokenRequest schema. */
export interface GoogleTokenRequest {
  applicationId: string;
  googleIdToken: string;
}

/** Response per OpenAPI GoogleTokenResponse schema. */
export interface GoogleTokenResponse {
  token?: string;
  refreshToken?: string;
  email?: string;
  uid?: string;
  expiresIn?: string;
}

function parseGoogleAuthError(body: unknown, status: number): string {
  if (body && typeof body === 'object') {
    const obj = body as Record<string, unknown>;
    const message = obj.message ?? obj.error ?? obj.detail;
    if (typeof message === 'string' && message.length > 0) return message;
  }
  if (status === 400) {
    return getApplicationId()
      ? 'Google Sign-In is not configured for this application.'
      : 'Set VITE_IGNIRAL_APPLICATION_ID in .env and restart the dev server.';
  }
  if (status === 401) return 'Invalid or expired Google ID token. Try signing in again.';
  return `Google sign-in failed (${status})`;
}

/**
 * Exchanges a Google ID Token for Igniral access tokens.
 *
 * Endpoint (via proxy): POST /api/auth/api/oauth/google/token
 * Requires VITE_IGNIRAL_APPLICATION_ID (Igniral application UUID).
 */
export async function exchangeGoogleToken(googleIdToken: string): Promise<GoogleTokenResponse> {
  const applicationId = getApplicationId();
  if (!applicationId) {
    throw new Error(
      'VITE_IGNIRAL_APPLICATION_ID is not set. Copy the Application ID from the Igniral dashboard into .env.',
    );
  }

  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ applicationId, googleIdToken } satisfies GoogleTokenRequest),
  });

  const data = (await response.json().catch(() => null)) as GoogleTokenResponse | Record<string, unknown> | null;

  if (!response.ok) {
    throw new Error(parseGoogleAuthError(data, response.status));
  }

  return (data ?? {}) as GoogleTokenResponse;
}
