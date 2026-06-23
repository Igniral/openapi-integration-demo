/**
 * ═══════════════════════════════════════════════════════════════════════════
 * twoFactorApi.ts — Two-factor authentication (TOTP) with Igniral
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * A) SETUP (authenticated user, /settings):
 *    1. GET  /user/2fa/status  → is it enabled? can it be enabled?
 *    2. POST /user/2fa/setup   → generates secret + QR code
 *    3. POST /user/2fa/enable  → body { code } — confirm with TOTP from authenticator app
 *    4. POST /user/2fa/disable → body { code } — disable (requires TOTP)
 *
 * B) LOGIN (user with 2FA already enabled):
 *    1. POST /oauth/login      → returns challengeId (no token)
 *    2. POST /oauth/verify-2fa → send challengeId + totpCode → returns token
 *
 * 2FA applies to email/password accounts only. Google OAuth users have canEnable2fa: false.
 */
import { clearSession, getApplicationId } from './config';

const AUTH_BASE = '/api/auth/api';

interface AuthFetchOptions extends RequestInit {
  json?: boolean;
}

function getAuthHeaders(json = false): Record<string, string> {
  const token = localStorage.getItem('igniral_token');
  const headers: Record<string, string> = {
    ...(json ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const appId = getApplicationId();
  if (appId) {
    headers['X-Application-Id'] = appId;
  }

  return headers;
}

function withApplicationId(url: string): string {
  const appId = getApplicationId();
  if (!appId) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}applicationId=${encodeURIComponent(appId)}`;
}

export interface TwoFactorStatus {
  totpEnabled: boolean;
  authenticationMethod: string;
  canEnable2fa: boolean;
}

export interface TwoFactorSetup {
  success: boolean;
  secret: string;
  otpauthUri: string;
  qrCode: string;
  message: string;
}

function parseAuthError(body: unknown, status: number): string {
  if (body && typeof body === 'object') {
    const obj = body as Record<string, unknown>;
    const message = obj.message ?? obj.error ?? obj.detail;
    if (typeof message === 'string' && message.length > 0) return message;
  }
  if (status === 401) return 'Session expired. Please sign in again.';
  if (status === 400) {
    return 'Invalid verification code or 2FA setup expired. Scan the QR code again and enter a fresh code.';
  }
  if (status === 500) {
    return getApplicationId()
      ? 'Igniral returned a server error during 2FA setup. Sign out, sign in again with email/password, then retry.'
      : 'Igniral returned a server error. Set VITE_IGNIRAL_APPLICATION_ID in .env, restart the dev server, sign in again, then retry.';
  }
  return `Request failed (${status})`;
}

async function authFetch(url: string, options: AuthFetchOptions = {}): Promise<Response> {
  const { json = false, headers: extraHeaders, ...rest } = options;
  const response = await fetch(withApplicationId(url), {
    ...rest,
    headers: {
      ...getAuthHeaders(json),
      ...((extraHeaders as Record<string, string>) || {}),
    },
  });

  if (response.status === 401) {
    clearSession();
    window.location.href = '/login';
    throw new Error('Session expired. Redirecting to sign in...');
  }

  return response;
}

function normalize2faStatus(raw: Record<string, unknown>): TwoFactorStatus {
  const authMethod = String(
    raw.authenticationMethod ?? raw.authentication_method ?? '',
  ).toUpperCase();
  const totpEnabled = Boolean(raw.totpEnabled ?? raw.totp_enabled);

  let canEnable2fa = raw.canEnable2fa ?? raw.can_enable_2fa;
  if (typeof canEnable2fa !== 'boolean') {
    canEnable2fa = authMethod === 'PASSWORD' && !totpEnabled;
  }

  return {
    totpEnabled,
    authenticationMethod: authMethod,
    canEnable2fa: Boolean(canEnable2fa),
  };
}

function normalize2faSetup(raw: Record<string, unknown>): TwoFactorSetup {
  const qrCode = String(
    raw.qrCode ?? raw.qr_code ?? raw.qrCodeBase64 ?? raw.qr_code_base64 ?? '',
  );

  return {
    success: Boolean(raw.success ?? true),
    secret: String(raw.secret ?? ''),
    otpauthUri: String(raw.otpauthUri ?? raw.otpauth_uri ?? raw.otpAuthUri ?? ''),
    qrCode,
    message: String(raw.message ?? 'Scan the QR code with your authenticator app.'),
  };
}

/** GET /user/2fa/status — returns TOTP status and whether 2FA can be enabled. */
export const get2faStatus = async (): Promise<TwoFactorStatus> => {
  const response = await authFetch(`${AUTH_BASE}/user/2fa/status`);
  if (!response.ok) {
    throw new Error(parseAuthError(await response.json().catch(() => null), response.status));
  }
  const data = (await response.json()) as Record<string, unknown>;
  return normalize2faStatus(data);
};

/** POST /user/2fa/setup — generates TOTP secret and QR code for authenticator apps. */
export const setup2fa = async (): Promise<TwoFactorSetup> => {
  const response = await authFetch(`${AUTH_BASE}/user/2fa/setup`, {
    method: 'POST',
  });
  if (!response.ok) {
    throw new Error(parseAuthError(await response.json().catch(() => null), response.status));
  }
  const data = (await response.json()) as Record<string, unknown>;
  return normalize2faSetup(data);
};

/** POST /user/2fa/enable — confirms 2FA setup with a TOTP code from the authenticator app. */
export const enable2fa = async (code: string): Promise<void> => {
  const response = await authFetch(`${AUTH_BASE}/user/2fa/enable`, {
    method: 'POST',
    json: true,
    body: JSON.stringify({ code }),
  });
  if (!response.ok) {
    throw new Error(parseAuthError(await response.json().catch(() => null), response.status));
  }
};

/** POST /user/2fa/disable — disables 2FA; requires a valid TOTP code. */
export const disable2fa = async (code: string): Promise<void> => {
  const response = await authFetch(`${AUTH_BASE}/user/2fa/disable`, {
    method: 'POST',
    json: true,
    body: JSON.stringify({ code }),
  });
  if (!response.ok) {
    throw new Error(parseAuthError(await response.json().catch(() => null), response.status));
  }
};

/**
 * POST /oauth/verify-2fa — completes login when 2FA is enabled.
 * @param challengeId - Returned by loginApi when twoFactorRequired is true
 * @param totpCode - Six-digit code from authenticator app
 * @returns Login response with idToken/accessToken
 */
export const verify2faChallenge = async (challengeId: string, totpCode: string) => {
  const response = await fetch(`${AUTH_BASE}/oauth/verify-2fa`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ challengeId, totpCode }),
  });
  if (!response.ok) {
    throw new Error(parseAuthError(await response.json().catch(() => null), response.status));
  }
  return response.json();
};
