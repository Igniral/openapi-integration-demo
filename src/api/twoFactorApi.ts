/**
 * ═══════════════════════════════════════════════════════════════════════════
 * twoFactorApi.ts — Two-factor authentication (TOTP) with Igniral
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * A) SETUP (authenticated user, /settings):
 *    1. GET  /user/2fa/status  → is it enabled? can it be enabled?
 *    2. POST /user/2fa/setup   → generates secret + QR code
 *    3. POST /user/2fa/enable  → confirm with TOTP from authenticator app
 *    4. POST /user/2fa/disable → disable (requires TOTP)
 *
 * B) LOGIN (user with 2FA already enabled):
 *    1. POST /oauth/login      → returns challengeId (no token)
 *    2. POST /oauth/verify-2fa → send challengeId + totpCode → returns token
 *
 * 2FA applies to email/password accounts only. Google OAuth users have canEnable2fa: false.
 */

const AUTH_BASE = '/api/auth/api';

const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('igniral_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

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

export const get2faStatus = async (): Promise<TwoFactorStatus> => {
  const response = await fetch(`${AUTH_BASE}/user/2fa/status`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error(`Could not fetch 2FA status: ${response.status}`);
  }
  return response.json();
};

export const setup2fa = async (): Promise<TwoFactorSetup> => {
  const response = await fetch(`${AUTH_BASE}/user/2fa/setup`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || 'Failed to set up 2FA');
  }
  return response.json();
};

export const enable2fa = async (code: string): Promise<void> => {
  const response = await fetch(`${AUTH_BASE}/user/2fa/enable`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ code }),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || 'Invalid verification code');
  }
};

export const disable2fa = async (code: string): Promise<void> => {
  const response = await fetch(`${AUTH_BASE}/user/2fa/disable`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ code }),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || 'Invalid verification code');
  }
};

export const verify2faChallenge = async (challengeId: string, totpCode: string) => {
  const response = await fetch(`${AUTH_BASE}/oauth/verify-2fa`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ challengeId, totpCode }),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || 'Invalid 2FA code');
  }
  return response.json();
};
