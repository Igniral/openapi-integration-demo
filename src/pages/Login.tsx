/**
 * Login.tsx — Sign-in screen (email + Google + 2FA challenge)
 *
 * Google Sign-In uses POST /api/oauth/google/token when VITE_GOOGLE_CLIENT_ID is set
 * (Google Identity Services). Otherwise falls back to browser redirect authorize flow.
 */
import React, { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, LogIn, Shield, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { buildGoogleAuthorizeUrl, extractToken, loginApi } from '../api/config';
import { verify2faChallenge } from '../api/twoFactorApi';
import GoogleSignInButton, { GOOGLE_CLIENT_ID } from '../components/GoogleSignInButton';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const [twoFactorRequired, setTwoFactorRequired] = useState(false);
  const [challengeId, setChallengeId] = useState('');
  const [codeDigits, setCodeDigits] = useState<string[]>(['', '', '', '', '', '']);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleGoogleSignIn = () => {
    const redirectUri = `${window.location.origin}/auth/callback`;
    window.location.href = buildGoogleAuthorizeUrl(redirectUri);
  };

  const finishLogin = useCallback(
    (data: {
      idToken?: string;
      accessToken?: string;
      token?: string;
      refreshToken?: string;
      email?: string;
    }) => {
      const token = extractToken(data);
      if (!token) throw new Error('No authentication token received');
      login(token);
      if (data.refreshToken) localStorage.setItem('igniral_refresh_token', data.refreshToken);
      if (data.email) localStorage.setItem('igniral_user_email', data.email);
      navigate('/demo');
    },
    [login, navigate],
  );

  const handleGoogleTokenSuccess = useCallback(
    (result: { token: string; refreshToken?: string; email?: string }) => {
      setError('');
      finishLogin(result);
    },
    [finishLogin],
  );

  const handleGoogleError = useCallback((message: string) => {
    setError(message);
    setIsLoading(false);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const data = await loginApi(email, password);

      if (data.twoFactorRequired && data.challengeId) {
        setChallengeId(data.challengeId);
        setTwoFactorRequired(true);
        setTimeout(() => inputRefs.current[0]?.focus(), 100);
        return;
      }

      finishLogin(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify2fa = async () => {
    const fullCode = codeDigits.join('');
    if (fullCode.length !== 6) {
      setError('Enter the full 6-digit code');
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      const data = await verify2faChallenge(challengeId, fullCode);
      finishLogin(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid code');
      setCodeDigits(['', '', '', '', '', '']);
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDigitChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const next = [...codeDigits];
    if (value.length > 1) {
      value.slice(0, 6 - index).split('').forEach((char, i) => {
        if (index + i < 6) next[index + i] = char;
      });
      setCodeDigits(next);
      inputRefs.current[Math.min(index + value.length, 5)]?.focus();
      return;
    }
    next[index] = value;
    setCodeDigits(next);
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
  };

  return (
    <div className="login-wrapper">
      <div className="login-card glass-panel animate-fade">
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div className="login-brand-icon">
            <Sparkles size={24} color="white" />
          </div>
          <h2 className="heading-lg">Welcome back</h2>
          <p className="text-muted" style={{ marginTop: '0.35rem', fontSize: '0.9rem' }}>
            Sign in to your Igniral workspace
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {!twoFactorRequired ? (
          <>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input type="password" className="form-control" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
              <div style={{ textAlign: 'right', marginBottom: '1.25rem' }}>
                <Link to="/forgot-password" style={{ fontSize: '0.8125rem' }}>Forgot password?</Link>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={isLoading}>
                {isLoading ? <Loader2 size={18} className="spin" /> : <LogIn size={18} />}
                {isLoading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            <div className="divider">or continue with</div>

            {GOOGLE_CLIENT_ID ? (
              <GoogleSignInButton
                onSuccess={handleGoogleTokenSuccess}
                onError={handleGoogleError}
                disabled={isLoading}
              />
            ) : (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: '100%' }}
                onClick={handleGoogleSignIn}
                disabled={isLoading}
              >
                Sign in with Google
              </button>
            )}
          </>
        ) : (
          <>
            <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
              <Shield size={28} style={{ color: 'var(--accent-primary)' }} />
              <h3 className="heading-md" style={{ marginTop: '0.75rem' }}>Two-factor authentication</h3>
              <p className="text-muted" style={{ fontSize: '0.875rem', marginTop: '0.25rem' }}>
                Enter the 6-digit code from your authenticator
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', marginBottom: '1.25rem' }}>
              {codeDigits.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => { inputRefs.current[i] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(i, e.target.value)}
                  className="form-control totp-input"
                />
              ))}
            </div>
            <button type="button" className="btn btn-primary" style={{ width: '100%', marginBottom: '0.5rem' }} onClick={handleVerify2fa} disabled={isLoading}>
              Verify
            </button>
            <button type="button" className="btn btn-secondary" style={{ width: '100%' }} onClick={() => { setTwoFactorRequired(false); setChallengeId(''); }}>
              Back
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default Login;
