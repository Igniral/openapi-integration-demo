/**
 * ═══════════════════════════════════════════════════════════════════════════
 * config.ts — Cliente HTTP central y autenticación con Igniral
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: Este es el archivo más importante para consumir Igniral.
 *
 * Igniral expone DOS servicios separados:
 *   1. AUTH  (auth.igniral.io)     → login, OAuth, 2FA
 *   2. APP   (tu-app.igniral.io)   → CRUD de tus datos
 *
 * En desarrollo, ambos se acceden vía proxy Vite con prefijos locales:
 *   /api/auth/...  → auth.igniral.io/...
 *   /api/app/...   → tu-app.igniral.io/...
 *
 * Para llamadas autenticadas a la APP API, Igniral requiere:
 *   Header: Authorization: Bearer <JWT>
 *
 * El JWT se obtiene tras login exitoso y se guarda en localStorage.
 */

/** Prefijo local que Vite proxy reenvía a tu aplicación Igniral (datos/CRUD) */
const API_BASE_URL = '/api/app/api';

/** Ruta local del endpoint de login email/contraseña */
const AUTH_LOGIN_URL = '/api/auth/api/oauth/login';

/**
 * ID único de tu aplicación en Igniral.
 * Obligatorio en login y OAuth. Lo copias del dashboard → Applications.
 *
 * Configurable via VITE_IGNIRAL_APPLICATION_ID en .env
 */
export const APPLICATION_ID =
  import.meta.env.VITE_IGNIRAL_APPLICATION_ID || '8f886b2f-a8d5-4295-9240-bed437b4d423';

/**
 * URL pública del servicio de auth (sin proxy).
 * Se usa para construir la URL de Google OAuth, que DEBE abrirse en el navegador
 * (redirect flow), no via fetch.
 */
export const AUTH_BASE_URL =
  import.meta.env.VITE_IGNIRAL_AUTH_URL || 'https://auth.igniral.io';

/**
 * URL completa para iniciar login social con Google.
 * El usuario es redirigido aquí; Igniral maneja OAuth y devuelve el token
 * en tu redirectUri (/auth/callback).
 */
export const GOOGLE_AUTHORIZE_URL = `${AUTH_BASE_URL}/api/oauth/google/authorize`;

/**
 * Elimina todos los datos de sesión del navegador.
 * Llámala en logout y cuando recibas un 401 (token expirado o inválido).
 */
export function clearSession(): void {
  localStorage.removeItem('igniral_token');
  localStorage.removeItem('igniral_refresh_token');
  localStorage.removeItem('igniral_user_email');
}

/**
 * Cliente HTTP genérico para la APP API de Igniral (recursos CRUD).
 *
 * Comportamiento clave para replicar en tu proyecto:
 *   - Adjunta automáticamente `Authorization: Bearer` si hay token
 *   - En 401: limpia sesión y redirige a /login
 *   - En 204 (DELETE exitoso): retorna null sin parsear JSON
 *
 * @param endpoint - Ruta relativa al recurso, ej. `/corpus` o `/corpus/abc-123`
 * @param options  - Opciones estándar de fetch (method, body, headers extra)
 * @returns        - JSON parseado de la respuesta, o null si 204
 *
 * @example
 * // GET todos los corpus (requiere token en localStorage)
 * const data = await fetchApi('/corpus');
 *
 * @example
 * // POST crear registro
 * await fetchApi('/corpus', { method: 'POST', body: JSON.stringify({ title: '...' }) });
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
      throw new Error('Sesión expirada. Redirigiendo al login...');
    }
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || errorData?.error || `API error: ${response.status}`);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
};

/** Atajo POST — crea un recurso en Igniral (HTTP 201/200 + body del registro creado) */
export const postApi = async (endpoint: string, body: unknown) =>
  fetchApi(endpoint, { method: 'POST', body: JSON.stringify(body) });

/** Atajo PUT — actualiza parcial o totalmente un recurso por ID */
export const putApi = async (endpoint: string, body: unknown) =>
  fetchApi(endpoint, { method: 'PUT', body: JSON.stringify(body) });

/** Atajo DELETE — elimina un recurso; Igniral responde 204 No Content */
export const deleteApi = async (endpoint: string) =>
  fetchApi(endpoint, { method: 'DELETE' });

/**
 * Forma de la respuesta del endpoint de login Igniral.
 *
 * Caso normal:     { accessToken, refreshToken?, expiresIn? }
 * Caso con 2FA:    { twoFactorRequired: true, challengeId, message }
 *
 * Igniral puede devolver `idToken` o `accessToken` — usa extractToken().
 */
export interface LoginResponse {
  idToken?: string;
  accessToken?: string;
  refreshToken?: string;
  twoFactorRequired?: boolean;
  requiresTwoFactor?: boolean;
  challengeId?: string;
  message?: string;
}

/**
 * Login con email y contraseña contra Igniral Auth.
 *
 * Endpoint real (via proxy): POST /api/auth/api/oauth/login
 * Body Igniral:               { email, password, applicationId }
 *
 * Si el usuario tiene 2FA activo, NO retorna token sino un challengeId.
 * Debes llamar verify2faChallenge() en twoFactorApi.ts con el código TOTP.
 *
 * @param email    - Email del usuario registrado en Igniral Access Control
 * @param password - Contraseña del usuario
 * @returns        - LoginResponse con token o challenge 2FA
 */
export const loginApi = async (email: string, password: string): Promise<LoginResponse> => {
  const response = await fetch(AUTH_LOGIN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, applicationId: APPLICATION_ID }),
  });

  const data = (await response.json().catch(() => null)) as LoginResponse | null;

  // Igniral puede devolver 2FA challenge incluso con status != 200
  if (data && (data.twoFactorRequired || data.requiresTwoFactor) && data.challengeId) {
    return { ...data, twoFactorRequired: true };
  }

  if (!response.ok) {
    throw new Error(data?.message || 'Credenciales inválidas');
  }

  return data ?? {};
};

/**
 * Extrae el JWT usable de una respuesta de login Igniral.
 * Igniral ha usado ambos nombres (`idToken` e `accessToken`) en distintas versiones.
 *
 * @param data - Respuesta de loginApi() o verify2faChallenge()
 * @returns    - Token string o undefined si no vino en la respuesta
 */
export function extractToken(data: LoginResponse): string | undefined {
  return data.idToken || data.accessToken;
}
