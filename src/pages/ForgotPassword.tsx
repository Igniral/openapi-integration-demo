/**
 * ═══════════════════════════════════════════════════════════════════════════
 * ForgotPassword.tsx — Password recovery request
 * ═══════════════════════════════════════════════════════════════════════════
 */
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { requestPasswordReset } from '../api/passwordApi';

const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send request');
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
        <h2 className="heading-lg" style={{ marginBottom: '0.5rem' }}>Reset password</h2>
        <p className="text-muted" style={{ marginBottom: '1rem', fontSize: '0.9rem' }}>
          Enter your email and we will send reset instructions if the account exists.
        </p>

        {sent ? (
          <div className="alert alert-success">
            If the email exists, you will receive instructions to reset your password.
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
                {loading ? 'Sending...' : 'Send reset link'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;
