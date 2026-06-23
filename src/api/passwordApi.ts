/**
 * ═══════════════════════════════════════════════════════════════════════════
 * passwordApi.ts — Password recovery (forgot/reset flow)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Endpoints (Igniral Auth — same across applications):
 *   POST /api/user/request-password-reset  → sends reset code to email
 *   POST /api/user/reset-password          → set new password with oobCode
 *
 * Typical flow:
 *   1. User enters email on /forgot-password
 *   2. Igniral sends email with link → /reset-password?oobCode=xxx
 *   3. User sets a new password
 */

const AUTH_BASE = '/api/auth/api';

/**
 * Initiates password reset — sends a reset code to the user's email.
 *
 * Igniral: POST /api/user/request-password-reset
 * Body: { email }
 */
export const requestPasswordReset = async (email: string): Promise<void> => {
  const response = await fetch(`${AUTH_BASE}/user/request-password-reset`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(
      errorData?.message || 'Could not send password reset request. Please try again.',
    );
  }
};

/**
 * Completes password reset using the code from the reset email.
 *
 * Igniral: POST /api/user/reset-password
 * Body: { oobCode, newPassword }
 */
export const resetPassword = async (oobCode: string, newPassword: string): Promise<void> => {
  const response = await fetch(`${AUTH_BASE}/user/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ oobCode, newPassword }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || 'Could not reset password');
  }
};
