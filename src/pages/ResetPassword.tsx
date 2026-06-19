/**
 * ═══════════════════════════════════════════════════════════════════════════
 * ResetPassword.tsx — Set new password with oobCode from recovery email
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * User arrives from Igniral email:
 *   https://your-app.com/reset-password?oobCode=abc123
 *
 * Legacy `?token=` query param is accepted for backward compatibility.
 */
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { resetPassword } from '../api/passwordApi';

const ResetPassword: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const oobCodeFromUrl = searchParams.get('oobCode') || searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [oobCode, setOobCode] = useState(oobCodeFromUrl);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    if (password.length < 8) {
      setError('Minimum 8 characters');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await resetPassword(oobCode, password);
      setDone(true);
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-card glass-panel animate-fade">
        <Link to="/login" className="btn btn-ghost" style={{ marginBottom: '1rem' }}>
          <ArrowLeft size={16} />
          Back to sign in
        </Link>
        <h2 className="heading-lg" style={{ marginBottom: '0.5rem' }}>New password</h2>

        {done ? (
          <div className="alert alert-success">Password updated. Redirecting to sign in...</div>
        ) : (
          <>
            {error && <div className="alert alert-error">{error}</div>}
            <form onSubmit={handleSubmit}>
              {!oobCodeFromUrl && (
                <div className="form-group">
                  <label className="form-label">Reset code (oobCode)</label>
                  <input className="form-control" value={oobCode} onChange={(e) => setOobCode(e.target.value)} required />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">New password</label>
                <input type="password" className="form-control" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm password</label>
                <input type="password" className="form-control" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
                {loading ? <Loader2 size={18} className="spin" /> : null}
                {loading ? 'Saving...' : 'Reset password'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default ResetPassword;
