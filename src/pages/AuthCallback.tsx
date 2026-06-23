/**
 * ═══════════════════════════════════════════════════════════════════════════
 * AuthCallback.tsx — OAuth redirect handler (Google Sign-In)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * After Google auth, Igniral redirects to redirectUri with query params:
 *   Success: /auth/callback?token=...&refresh_token=...&email=...
 *   Error:   /auth/callback?error=encoded_message
 */
import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AuthCallback: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const token = searchParams.get('token');
    const refreshToken = searchParams.get('refresh_token');
    const email = searchParams.get('email');
    const error = searchParams.get('error');

    // Remove tokens from the URL immediately to avoid history/log/referrer leakage.
    window.history.replaceState({}, document.title, window.location.pathname);

    if (error) {
      setStatus('error');
      setErrorMessage(decodeURIComponent(error));
      return;
    }

    if (token) {
      login(token);

      if (refreshToken) localStorage.setItem('igniral_refresh_token', refreshToken);
      if (email) localStorage.setItem('igniral_user_email', email);

      setStatus('success');
      setTimeout(() => navigate('/demo', { replace: true }), 1000);
    } else {
      setStatus('error');
      setErrorMessage('No token received. Please try again.');
    }
  }, [searchParams, login, navigate]);

  return (
    <div className="login-wrapper">
      <div className="login-card glass-panel animate-fade" style={{ textAlign: 'center' }}>
        {status === 'processing' && (
          <>
            <Loader2 size={32} className="spin" style={{ color: 'var(--accent-primary)', margin: '0 auto 1rem' }} />
            <h2 className="heading-md">Completing sign in...</h2>
          </>
        )}
        {status === 'success' && (
          <>
            <CheckCircle size={32} style={{ color: 'var(--success)', margin: '0 auto 1rem' }} />
            <h2 className="heading-md">Welcome!</h2>
            <p className="text-muted">Redirecting...</p>
          </>
        )}
        {status === 'error' && (
          <>
            <AlertTriangle size={32} style={{ color: 'var(--danger)', margin: '0 auto 1rem' }} />
            <h2 className="heading-md">Error</h2>
            <p className="text-muted" style={{ marginBottom: '1rem' }}>{errorMessage}</p>
            <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={() => navigate('/login', { replace: true })}>
              Back to sign in
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default AuthCallback;
