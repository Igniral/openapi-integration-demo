/**
 * GoogleSignInButton — Google Identity Services + Igniral token exchange
 *
 * Loads GIS, renders the official Google button, and on success calls
 * POST /api/oauth/google/token with the credential JWT.
 */
import React, { useEffect, useRef } from 'react';
import { exchangeGoogleToken, GoogleTokenResponse } from '../api/googleAuthApi';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const GSI_SCRIPT_URL = 'https://accounts.google.com/gsi/client';

let gsiScriptPromise: Promise<void> | null = null;

function loadGoogleIdentityScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (gsiScriptPromise) return gsiScriptPromise;

  gsiScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GSI_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = GSI_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Sign-In'));
    document.head.appendChild(script);
  });

  return gsiScriptPromise;
}

export interface GoogleSignInResult {
  token: string;
  refreshToken?: string;
  email?: string;
  uid?: string;
}

interface GoogleSignInButtonProps {
  onSuccess: (result: GoogleSignInResult) => void;
  onError: (message: string) => void;
  disabled?: boolean;
}

function toSignInResult(data: GoogleTokenResponse): GoogleSignInResult {
  const token = data.token;
  if (!token) {
    throw new Error('No authentication token received from Igniral');
  }
  return {
    token,
    refreshToken: data.refreshToken,
    email: data.email,
    uid: data.uid,
  };
}

const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({ onSuccess, onError, disabled }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);

  onSuccessRef.current = onSuccess;
  onErrorRef.current = onError;

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !containerRef.current || disabled) return;

    let cancelled = false;

    void (async () => {
      try {
        await loadGoogleIdentityScript();
        if (cancelled || !containerRef.current || !window.google?.accounts?.id) return;

        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            void (async () => {
              try {
                const data = await exchangeGoogleToken(response.credential);
                onSuccessRef.current(toSignInResult(data));
              } catch (err) {
                onErrorRef.current(err instanceof Error ? err.message : 'Google sign-in failed');
              }
            })();
          },
        });

        containerRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(containerRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          width: Math.min(containerRef.current.offsetWidth || 320, 400),
        });
      } catch (err) {
        if (!cancelled) {
          onErrorRef.current(err instanceof Error ? err.message : 'Failed to initialize Google Sign-In');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [disabled]);

  if (!GOOGLE_CLIENT_ID) return null;

  return (
    <div
      ref={containerRef}
      aria-hidden={disabled}
      style={{
        width: '100%',
        display: 'flex',
        justifyContent: 'center',
        opacity: disabled ? 0.6 : 1,
        pointerEvents: disabled ? 'none' : 'auto',
      }}
    />
  );
};

export default GoogleSignInButton;
export { GOOGLE_CLIENT_ID };
