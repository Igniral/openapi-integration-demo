/**
 * ═══════════════════════════════════════════════════════════════════════════
 * twoFactorApi.ts — Autenticación de dos factores (TOTP) con Igniral
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: Flujos 2FA en Igniral
 *
 * A) CONFIGURACIÓN (usuario ya autenticado, en /settings):
 *    1. GET  /user/2fa/status  → ¿está activo? ¿puede activarlo?
 *    2. POST /user/2fa/setup     → genera secret + QR code
 *    3. POST /user/2fa/enable    → confirma con código TOTP de la app
 *    4. POST /user/2fa/disable   → desactiva (requiere código TOTP)
 *
 * B) LOGIN (usuario con 2FA ya activo):
 *    1. POST /oauth/login        → retorna challengeId (no token)
 *    2. POST /oauth/verify-2fa   → envía challengeId + totpCode → retorna token
 *
 * IMPORTANTE: 2FA solo aplica a cuentas email/password.
 * Usuarios de Google OAuth tienen canEnable2fa: false.
 *
 * Docs Igniral: https://igniral.com/docs (sección Two-Factor Authentication)
 */

/** Prefijo local proxy hacia auth.igniral.io */
const AUTH_BASE = '/api/auth/api';

/**
 * Construye headers para endpoints auth que requieren sesión activa.
 * A diferencia de verify2faChallenge (login), setup/enable/disable SÍ necesitan Bearer token.
 */
const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('igniral_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

/** Estado actual de 2FA del usuario autenticado */
export interface TwoFactorStatus {
  /** true si TOTP está activo en la cuenta */
  totpEnabled: boolean;
  /** Método de auth principal, ej. "email" o "google" */
  authenticationMethod: string;
  /**
   * false para usuarios OAuth — no pueden activar 2FA en Igniral
   * (Google ya provee su propia capa de seguridad)
   */
  canEnable2fa: boolean;
}

/** Respuesta al iniciar setup — contiene QR y secret para la app autenticadora */
export interface TwoFactorSetup {
  success: boolean;
  secret: string;
  otpauthUri: string;
  qrCode: string;
  message: string;
}

/**
 * Consulta si el usuario tiene 2FA habilitado.
 *
 * Igniral: GET /api/user/2fa/status
 * Auth:   Bearer token requerido
 */
export const get2faStatus = async (): Promise<TwoFactorStatus> => {
  const response = await fetch(`${AUTH_BASE}/user/2fa/status`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error(`No se pudo obtener el estado 2FA: ${response.status}`);
  }
  return response.json();
};

/**
 * Inicia configuración de 2FA — genera secret TOTP y código QR.
 *
 * Igniral: POST /api/user/2fa/setup
 * El usuario escanea el QR con Google Authenticator, Authy, etc.
 */
export const setup2fa = async (): Promise<TwoFactorSetup> => {
  const response = await fetch(`${AUTH_BASE}/user/2fa/setup`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || 'Error al configurar 2FA');
  }
  return response.json();
};

/**
 * Confirma y activa 2FA enviando el primer código TOTP válido.
 *
 * Igniral: POST /api/user/2fa/enable
 * Body:    { code: "123456" }
 */
export const enable2fa = async (code: string): Promise<void> => {
  const response = await fetch(`${AUTH_BASE}/user/2fa/enable`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ code }),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || 'Código de verificación inválido');
  }
};

/**
 * Desactiva 2FA — requiere un código TOTP actual para confirmar identidad.
 *
 * Igniral: POST /api/user/2fa/disable
 * Body:    { code: "123456" }
 */
export const disable2fa = async (code: string): Promise<void> => {
  const response = await fetch(`${AUTH_BASE}/user/2fa/disable`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ code }),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || 'Código de verificación inválido');
  }
};

/**
 * Completa el login cuando el usuario tiene 2FA activo.
 *
 * Igniral: POST /api/oauth/verify-2fa
 * Body:    { challengeId, totpCode }
 *
 * NO requiere Bearer token — el challengeId prueba que el login previo fue válido.
 * El challenge expira en ~5 minutos (según docs Igniral).
 *
 * @param challengeId - UUID recibido de loginApi() cuando twoFactorRequired=true
 * @param totpCode    - Código de 6 dígitos de la app autenticadora
 * @returns           - LoginResponse con accessToken/idToken
 */
export const verify2faChallenge = async (challengeId: string, totpCode: string) => {
  const response = await fetch(`${AUTH_BASE}/oauth/verify-2fa`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ challengeId, totpCode }),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || 'Código 2FA inválido');
  }
  return response.json();
};
