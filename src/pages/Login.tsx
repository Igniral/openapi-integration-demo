/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Login.tsx — Pantalla de inicio de sesión (email + Google + 2FA challenge)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: Tres formas de autenticarse con Igniral
 *
 * 1) EMAIL/PASSWORD
 *    → loginApi() → POST /api/oauth/login
 *    → Si 2FA activo: muestra inputs TOTP → verify2faChallenge()
 *    → Si OK: guarda token → navigate('/corpus')
 *
 * 2) GOOGLE OAUTH
 *    → Redirige navegador a auth.igniral.io (NO uses fetch)
 *    → Igniral redirige a /auth/callback?token=...
 *    → AuthCallback.tsx completa el flujo
 *
 * 3) RECUPERAR CONTRASEÑA
 *    → Link a /forgot-password
 */
import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, LogIn, Shield, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { APPLICATION_ID, extractToken, GOOGLE_AUTHORIZE_URL, loginApi } from '../api/config';
import { verify2faChallenge } from '../api/twoFactorApi';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  /** Estado del flujo 2FA post-login (cuando loginApi retorna challengeId) */
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);
  const [challengeId, setChallengeId] = useState('');
  const [codeDigits, setCodeDigits] = useState<string[]>(['', '', '', '', '', '']);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  /**
   * Inicia OAuth Google — DEBE ser window.location (redirect), no fetch.
   *
   * Parámetros Igniral requeridos:
   *   applicationId — UUID de tu app en dashboard
   *   redirectUri   — debe estar registrada EXACTAMENTE en Igniral
   */
  const handleGoogleSignIn = () => {
    const redirectUri = `${window.location.origin}/auth/callback`;
    const url = `${GOOGLE_AUTHORIZE_URL}?applicationId=${APPLICATION_ID}&redirectUri=${encodeURIComponent(redirectUri)}`;
    window.location.href = url;
  };

  /**
   * Paso final común: extraer JWT, persistir sesión, ir al dashboard demo.
   * Usado tras login normal y tras verify 2FA.
   */
  const finishLogin = (data: { idToken?: string; accessToken?: string }) => {
    const token = extractToken(data);
    if (!token) throw new Error('No se recibió token de autenticación');
    login(token);
    navigate('/corpus');
  };

  /** Submit del formulario email/password */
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
      setError(err instanceof Error ? err.message : 'Error de autenticación');
    } finally {
      setIsLoading(false);
    }
  };

  /** Segundo paso login: verificar código TOTP con el challengeId recibido */
  const handleVerify2fa = async () => {
    const fullCode = codeDigits.join('');
    if (fullCode.length !== 6) {
      setError('Ingresa el código completo de 6 dígitos');
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      const data = await verify2faChallenge(challengeId, fullCode);
      finishLogin(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Código inválido');
      setCodeDigits(['', '', '', '', '', '']);
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    } finally {
      setIsLoading(false);
    }
  };

  /** UX: auto-avance entre inputs del código 2FA y soporte paste */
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
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <Zap size={36} style={{ color: 'var(--accent-primary)', marginBottom: '0.75rem' }} />
          <h2 className="heading-lg">Igniral API Demo</h2>
          <p className="text-muted">Cliente demo — auth + CRUD corpus</p>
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
                <label className="form-label">Contraseña</label>
                <input type="password" className="form-control" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
              <div style={{ textAlign: 'right', marginBottom: '1rem' }}>
                <Link to="/forgot-password" style={{ fontSize: '0.85rem' }}>¿Olvidaste tu contraseña?</Link>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={isLoading}>
                {isLoading ? <Loader2 size={18} className="spin" /> : <LogIn size={18} />}
                {isLoading ? 'Iniciando...' : 'Iniciar sesión'}
              </button>
            </form>

            <div className="divider">o</div>

            <button type="button" className="btn btn-secondary" style={{ width: '100%' }} onClick={handleGoogleSignIn} disabled={isLoading}>
              Iniciar sesión con Google
            </button>
          </>
        ) : (
          <>
            <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
              <Shield size={28} style={{ color: 'var(--accent-primary)' }} />
              <h3 className="heading-md" style={{ marginTop: '0.75rem' }}>Verificación 2FA</h3>
              <p className="text-muted" style={{ fontSize: '0.9rem' }}>Código de 6 dígitos de tu autenticador</p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', marginBottom: '1rem' }}>
              {codeDigits.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => { inputRefs.current[i] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(i, e.target.value)}
                  className="form-control"
                  style={{ width: '44px', textAlign: 'center', fontSize: '1.25rem', padding: '0.5rem' }}
                />
              ))}
            </div>
            <button type="button" className="btn btn-primary" style={{ width: '100%', marginBottom: '0.5rem' }} onClick={handleVerify2fa} disabled={isLoading}>
              Verificar
            </button>
            <button type="button" className="btn btn-secondary" style={{ width: '100%' }} onClick={() => { setTwoFactorRequired(false); setChallengeId(''); }}>
              Volver
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default Login;
