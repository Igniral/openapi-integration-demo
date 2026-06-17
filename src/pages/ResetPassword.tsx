/**
 * ═══════════════════════════════════════════════════════════════════════════
 * ResetPassword.tsx — Establecer nueva contraseña con token de recuperación
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: Segundo paso del flujo forgot/reset
 *
 * El usuario llega aquí desde el email de Igniral:
 *   https://tu-app.com/reset-password?token=abc123
 *
 * resetPassword() → POST /api/oauth/reset-password
 * Body: { token, newPassword, applicationId }
 *
 * Validaciones locales antes de llamar Igniral:
 *   - Contraseñas coinciden
 *   - Longitud mínima 8 (ajusta según política de tu app Igniral)
 */
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { resetPassword } from '../api/passwordApi';

const ResetPassword: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  /** Token del query string si Igniral redirige con ?token= */
  const tokenFromUrl = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [token, setToken] = useState(tokenFromUrl);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setError('Las contraseñas no coinciden');
      return;
    }
    if (password.length < 8) {
      setError('Mínimo 8 caracteres');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await resetPassword(token, password);
      setDone(true);
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al restablecer');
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
        <h2 className="heading-lg" style={{ marginBottom: '0.5rem' }}>Nueva contraseña</h2>

        <div className="alert alert-warning" style={{ fontSize: '0.85rem', marginBottom: '1rem' }}>
          Endpoint: <code>POST /api/oauth/reset-password</code>
        </div>

        {done ? (
          <div className="alert alert-success">Contraseña actualizada. Redirigiendo al login...</div>
        ) : (
          <>
            {error && <div className="alert alert-error">{error}</div>}
            <form onSubmit={handleSubmit}>
              {/* Campo manual solo si el token no vino en la URL (testing/dev) */}
              {!tokenFromUrl && (
                <div className="form-group">
                  <label className="form-label">Token de recuperación</label>
                  <input className="form-control" value={token} onChange={(e) => setToken(e.target.value)} required />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Nueva contraseña</label>
                <input type="password" className="form-control" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Confirmar contraseña</label>
                <input type="password" className="form-control" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
                {loading ? <Loader2 size={18} className="spin" /> : null}
                {loading ? 'Guardando...' : 'Restablecer contraseña'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default ResetPassword;
