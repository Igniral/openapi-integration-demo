/**
 * ═══════════════════════════════════════════════════════════════════════════
 * ForgotPassword.tsx — Solicitud de recuperación de contraseña
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: Flujo "olvidé mi contraseña"
 *
 *   1. Usuario ingresa email
 *   2. requestPasswordReset() → POST /api/oauth/forgot-password
 *   3. Igniral envía email con link (si el endpoint está activo)
 *   4. Link apunta a /reset-password?token=xxx
 *
 * Por seguridad UX: siempre mostramos mensaje genérico de éxito
 * (no indicamos si el email existe en Igniral).
 *
 * NOTA: Confirma que Igniral expone este endpoint en tu plan/configuración.
 */
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { requestPasswordReset } from '../api/passwordApi';

const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  /** true tras request exitoso — oculta formulario y muestra confirmación */
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al enviar solicitud');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-card glass-panel animate-fade">
        <Link to="/login" className="btn btn-ghost" style={{ marginBottom: '1rem' }}>
          <ArrowLeft size={16} />
          Volver al login
        </Link>
        <h2 className="heading-lg" style={{ marginBottom: '0.5rem' }}>Recuperar contraseña</h2>
        <p className="text-muted" style={{ marginBottom: '1rem', fontSize: '0.9rem' }}>
          Te enviaremos instrucciones si el endpoint está habilitado en Igniral.
        </p>

        <div className="alert alert-warning" style={{ fontSize: '0.85rem' }}>
          Endpoint: <code>POST /api/oauth/forgot-password</code> — confirmar contrato con Igniral si falla.
        </div>

        {sent ? (
          <div className="alert alert-success">
            Si el email existe, recibirás instrucciones para restablecer tu contraseña.
          </div>
        ) : (
          <>
            {error && <div className="alert alert-error">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
                {loading ? <Loader2 size={18} className="spin" /> : null}
                {loading ? 'Enviando...' : 'Enviar enlace'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;
