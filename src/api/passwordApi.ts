/**
 * ═══════════════════════════════════════════════════════════════════════════
 * passwordApi.ts — Recuperación de contraseña (flujo forgot/reset)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: Recuperación de contraseña con Igniral
 *
 * NOTA IMPORTANTE: Los endpoints exactos pueden variar según tu configuración
 * Igniral. Este demo usa rutas esperadas:
 *   POST /api/oauth/forgot-password  → envía email de recuperación
 *   POST /api/oauth/reset-password   → establece nueva contraseña con token
 *
 * Si recibes 404, confirma el contrato en el dashboard o documentación Igniral
 * y ajusta las rutas aquí.
 *
 * Flujo típico:
 *   1. Usuario ingresa email en /forgot-password
 *   2. Igniral envía email con link → /reset-password?token=xxx
 *   3. Usuario define nueva contraseña
 */

/** Prefijo local proxy hacia auth.igniral.io */
const AUTH_BASE = '/api/auth/api';

/**
 * Solicita envío de email/link de recuperación de contraseña.
 *
 * Igniral (esperado): POST /api/oauth/forgot-password
 * Body: { email, applicationId }
 *
 * Por seguridad, la UI siempre muestra mensaje genérico de éxito
 * (no revela si el email existe en el sistema).
 *
 * @param email - Email de la cuenta a recuperar
 */
export const requestPasswordReset = async (email: string): Promise<void> => {
  const response = await fetch(`${AUTH_BASE}/oauth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, applicationId: import.meta.env.VITE_IGNIRAL_APPLICATION_ID }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(
      errorData?.message ||
        'No se pudo enviar el enlace de recuperación. Verifica que el endpoint esté habilitado en Igniral.',
    );
  }
};

/**
 * Establece una nueva contraseña usando el token del email de recuperación.
 *
 * Igniral (esperado): POST /api/oauth/reset-password
 * Body: { token, newPassword, applicationId }
 *
 * @param token       - Token del query param ?token= o del email de Igniral
 * @param newPassword - Nueva contraseña (validar requisitos en tu UI)
 */
export const resetPassword = async (token: string, newPassword: string): Promise<void> => {
  const response = await fetch(`${AUTH_BASE}/oauth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token,
      newPassword,
      applicationId: import.meta.env.VITE_IGNIRAL_APPLICATION_ID,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || 'No se pudo restablecer la contraseña');
  }
};
