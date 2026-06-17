/**
 * ═══════════════════════════════════════════════════════════════════════════
 * AuthCallback.tsx — Handler del redirect OAuth (Google Sign-In)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: Callback OAuth de Igniral
 *
 * Tras autenticarse en Google, Igniral redirige a tu redirectUri con query params:
 *
 *   Éxito:  /auth/callback?token=eyJhbG...&refresh_token=...&email=user@mail.com
 *   Error:  /auth/callback?error=mensaje_codificado
 *
 * Este componente:
 *   1. Lee los params con useSearchParams()
 *   2. Guarda token en AuthContext (+ refresh_token/email opcionales en localStorage)
 *   3. Redirige a /corpus
 *
 * CONFIGURACIÓN REQUERIDA en dashboard Igniral:
 *   Redirect URI = http://localhost:3001/auth/callback  (dev)
 *                  https://tu-dominio.com/auth/callback  (prod)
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

  /**
   * Effect que procesa el callback una sola vez al montar.
   * Depende de searchParams porque Igniral pasa datos en la URL.
   */
  useEffect(() => {
    const token = searchParams.get('token');
    const refreshToken = searchParams.get('refresh_token');
    const email = searchParams.get('email');
    const error = searchParams.get('error');

    if (error) {
      setStatus('error');
      setErrorMessage(decodeURIComponent(error));
      return;
    }

    if (token) {
      login(token);

      // Opcionales: Igniral puede enviarlos para refresh futuro o mostrar perfil
      if (refreshToken) localStorage.setItem('igniral_refresh_token', refreshToken);
      if (email) localStorage.setItem('igniral_user_email', email);

      setStatus('success');
      setTimeout(() => navigate('/corpus', { replace: true }), 1000);
    } else {
      setStatus('error');
      setErrorMessage('No se recibió token. Inténtalo de nuevo.');
    }
  }, [searchParams, login, navigate]);

  return (
    <div className="login-wrapper">
      <div className="login-card glass-panel animate-fade" style={{ textAlign: 'center' }}>
        {status === 'processing' && (
          <>
            <Loader2 size={32} className="spin" style={{ color: 'var(--accent-primary)', margin: '0 auto 1rem' }} />
            <h2 className="heading-md">Completando autenticación...</h2>
          </>
        )}
        {status === 'success' && (
          <>
            <CheckCircle size={32} style={{ color: 'var(--success)', margin: '0 auto 1rem' }} />
            <h2 className="heading-md">¡Bienvenido!</h2>
            <p className="text-muted">Redirigiendo...</p>
          </>
        )}
        {status === 'error' && (
          <>
            <AlertTriangle size={32} style={{ color: 'var(--danger)', margin: '0 auto 1rem' }} />
            <h2 className="heading-md">Error</h2>
            <p className="text-muted" style={{ marginBottom: '1rem' }}>{errorMessage}</p>
            <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={() => navigate('/login', { replace: true })}>
              Volver al login
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default AuthCallback;
