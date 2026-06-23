/**
 * ═══════════════════════════════════════════════════════════════════════════
 * config.ts — Central HTTP client and Igniral authentication
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Igniral exposes TWO separate services:
 *   1. AUTH  (auth.igniral.io)     → login, OAuth, 2FA
 *   2. APP   (your-app.igniral.io) → CRUD for your data
 *
 * In development, both are accessed via Vite proxy with local prefixes:
 *   /api/auth/...  → auth.igniral.io/...
 *   /api/app/...   → your-app.igniral.io/...
 *
 * Authenticated APP API calls require:
 *   Header: Authorization: Bearer <JWT>
 *
 * The JWT is obtained after successful login and stored in localStorage.
 */

import { parseApiErrorResponse } from './apiError';

export { ApiError, isReadOnlyLimitMessage, getApiErrorMessage } from './apiError';

export const APP_API_BASE = '/api/app/api';

const API_BASE_URL = APP_API_BASE;

const AUTH_LOGIN_URL = '/api/auth/api/oauth/login';

/**
 * Public auth service URL (no proxy).
 * Used to build the Google OAuth URL, which MUST open in the browser
 * (redirect flow), not via fetch.
 */
export const AUTH_BASE_URL =
  import.meta.env.VITE_IGNIRAL_AUTH_URL || 'https://auth.igniral.io';

/** Igniral application UUID — used for OAuth and 2FA only, not App API CRUD. */
export const APPLICATION_ID = import.meta.env.VITE_IGNIRAL_APPLICATION_ID || '';

/**
 * Returns the configured Igniral application UUID.
 * Used for Google OAuth and 2FA — not required for App API CRUD or Postman.
 */
export function getApplicationId(): string {
  return APPLICATION_ID;
}

/** Full URL to start Google social login. */
export const GOOGLE_AUTHORIZE_URL = `${AUTH_BASE_URL}/api/oauth/google/authorize`;

/** Builds the Google OAuth redirect URL for the given callback origin path. */
export function buildGoogleAuthorizeUrl(redirectUri: string): string {
  const params = new URLSearchParams({ redirectUri });
  if (APPLICATION_ID) {
    params.set('applicationId', APPLICATION_ID);
  }
  return `${GOOGLE_AUTHORIZE_URL}?${params.toString()}`;
}

/** Clears all session data from the browser. Call on logout and on 401. */
export function clearSession(): void {
  localStorage.removeItem('igniral_token');
  localStorage.removeItem('igniral_refresh_token');
  localStorage.removeItem('igniral_user_email');
}

/**
 * Generic HTTP client for the Igniral APP API (CRUD resources).
 *
 *   - Automatically attaches `Authorization: Bearer` when a token exists
 *   - On 401: clears session and redirects to /login
 *   - On 204 (successful DELETE): returns null without parsing JSON
 */
export const fetchApi = async (endpoint: string, options: RequestInit = {}) => {
  const token = localStorage.getItem('igniral_token');

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  const url = `${API_BASE_URL}${endpoint}`;
  const response = await fetch(url, { ...options, headers });

  if (!response.ok) {
    if (response.status === 401) {
      clearSession();
      window.location.href = '/login';
      throw new Error('Session expired. Redirecting to sign in...');
    }
    const errorData = await response.json().catch(() => null);
    throw parseApiErrorResponse(response.status, errorData);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
};

/** POST to the Igniral APP API with JSON body. */
export const postApi = async (endpoint: string, body: unknown) =>
  fetchApi(endpoint, { method: 'POST', body: JSON.stringify(body) });

/** PUT to the Igniral APP API with JSON body. */
export const putApi = async (endpoint: string, body: unknown) =>
  fetchApi(endpoint, { method: 'PUT', body: JSON.stringify(body) });

/** DELETE on the Igniral APP API. Returns null on 204 No Content. */
export const deleteApi = async (endpoint: string) =>
  fetchApi(endpoint, { method: 'DELETE' });

/**
 * Multipart upload to the APP API (e.g. POST /files).
 * Does not set Content-Type — the browser adds the multipart boundary.
 */
export const uploadFormApi = async (endpoint: string, formData: FormData, method: 'POST' | 'PUT' = 'POST') => {
  const token = localStorage.getItem('igniral_token');
  const headers: Record<string, string> = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers,
    body: formData,
  });

  if (!response.ok) {
    if (response.status === 401) {
      clearSession();
      window.location.href = '/login';
      throw new Error('Session expired. Redirecting to sign in...');
    }
    const errorData = await response.json().catch(() => null);
    throw parseApiErrorResponse(response.status, errorData);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
};

/** Successful login response from Igniral auth. */
export interface LoginResponse {
  idToken?: string;
  accessToken?: string;
  refreshToken?: string;
  tokenType?: string;
  expiresIn?: number;
  twoFactorRequired?: boolean;
  requiresTwoFactor?: boolean;
  challengeId?: string;
  message?: string;
}

/**
 * Email/password login against Igniral Auth.
 *
 * Endpoint (via proxy): POST /api/auth/api/oauth/login
 * Body: { email, password }
 *
 * If the user has 2FA enabled, returns challengeId instead of a token.
 * Call verify2faChallenge() in twoFactorApi.ts with the TOTP code.
 */
export const loginApi = async (email: string, password: string): Promise<LoginResponse> => {
  const response = await fetch(AUTH_LOGIN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const data = (await response.json().catch(() => null)) as LoginResponse | null;

  if (data && (data.twoFactorRequired || data.requiresTwoFactor) && data.challengeId) {
    return { ...data, twoFactorRequired: true };
  }

  if (!response.ok) {
    throw new Error(data?.message || 'Invalid credentials');
  }

  return data ?? {};
};

/** Extracts the usable JWT from login, 2FA verify, or Google token exchange responses. */
export function extractToken(data: LoginResponse & { token?: string }): string | undefined {
  return data.idToken || data.accessToken || data.token;
}
