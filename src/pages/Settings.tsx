/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Settings.tsx — Self-service 2FA (TOTP) configuration
 * ═══════════════════════════════════════════════════════════════════════════
 */
import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Shield, ShieldCheck, ShieldOff } from 'lucide-react';
import {
  disable2fa,
  enable2fa,
  get2faStatus,
  setup2fa,
  TwoFactorSetup,
  TwoFactorStatus,
} from '../api/twoFactorApi';

type Step = 'status' | 'setup' | 'verify-enable' | 'verify-disable';

const Settings: React.FC = () => {
  const [step, setStep] = useState<Step>('status');
  const [status, setStatus] = useState<TwoFactorStatus | null>(null);
  const [setupData, setSetupData] = useState<TwoFactorSetup | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [codeDigits, setCodeDigits] = useState<string[]>(['', '', '', '', '', '']);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const fetchStatus = async () => {
    setLoading(true);
    setError('');
    try {
      setStatus(await get2faStatus());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load 2FA status');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchStatus();
  }, []);

  const getFullCode = () => codeDigits.join('');

  const handleSetup = async () => {
    setActionLoading(true);
    setError('');
    try {
      setSetupData(await setup2fa());
      setStep('setup');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start setup');
    } finally {
      setActionLoading(false);
    }
  };

  const handleEnable = async () => {
    const code = getFullCode();
    if (code.length !== 6) {
      setError('Enter the 6-digit code');
      return;
    }
    setActionLoading(true);
    setError('');
    try {
      await enable2fa(code);
      setSuccess('2FA enabled successfully');
      setStep('status');
      setCodeDigits(['', '', '', '', '', '']);
      setSetupData(null);
      await fetchStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid code');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDisable = async () => {
    const code = getFullCode();
    if (code.length !== 6) {
      setError('Enter the 6-digit code');
      return;
    }
    setActionLoading(true);
    setError('');
    try {
      await disable2fa(code);
      setSuccess('2FA disabled');
      setStep('status');
      setCodeDigits(['', '', '', '', '', '']);
      await fetchStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid code');
    } finally {
      setActionLoading(false);
    }
  };

  const codeInputs = (
    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', margin: '1rem 0' }}>
      {codeDigits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => { inputRefs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digit}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, '');
            const next = [...codeDigits];
            next[i] = v.slice(-1);
            setCodeDigits(next);
            if (v && i < 5) inputRefs.current[i + 1]?.focus();
          }}
          className="form-control totp-input"
        />
      ))}
    </div>
  );

  if (loading) {
    return (
      <div className="loading-center">
        <Loader2 size={32} className="spin" style={{ color: 'var(--accent-primary)' }} />
      </div>
    );
  }

  return (
    <div className="animate-fade">
      <div className="page-intro" style={{ marginBottom: '1.5rem' }}>
        <span className="page-eyebrow">Account</span>
        <h1 className="heading-xl">Settings</h1>
        <p className="text-muted" style={{ marginTop: '0.5rem' }}>Manage two-factor authentication for your account.</p>
      </div>

      {success && <div className="alert alert-success">{success}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <Shield size={24} style={{ color: 'var(--accent-primary)' }} />
          <div>
            <h2 className="heading-md">2FA</h2>
            <p className="text-muted" style={{ fontSize: '0.85rem' }}>
              {status?.totpEnabled ? 'Enabled' : 'Disabled'}
              {status?.authenticationMethod ? ` · ${status.authenticationMethod}` : ''}
            </p>
          </div>
        </div>

        {step === 'status' && status && (
          <>
            {!status.totpEnabled && !status.canEnable2fa ? (
              <div className="alert alert-warning">
                {status.authenticationMethod === 'GOOGLE'
                  ? '2FA is only available for email/password accounts (not Google sign-in).'
                  : '2FA cannot be enabled for this account.'}
              </div>
            ) : status.totpEnabled ? (
              <>
                <p className="text-muted" style={{ marginBottom: '1rem' }}>
                  To disable, confirm with a TOTP code.
                </p>
                <button type="button" className="btn btn-danger" onClick={() => setStep('verify-disable')}>
                  <ShieldOff size={16} />
                  Disable 2FA
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void handleSetup()}
                disabled={actionLoading || !status.canEnable2fa}
              >
                {actionLoading ? <Loader2 size={16} className="spin" /> : <ShieldCheck size={16} />}
                Set up 2FA
              </button>
            )}
          </>
        )}

        {step === 'setup' && setupData && (
          <>
            <p className="text-muted" style={{ marginBottom: '1rem' }}>{setupData.message}</p>
            {setupData.qrCode ? (
              <img
                src={
                  setupData.qrCode.startsWith('data:') || setupData.qrCode.startsWith('http')
                    ? setupData.qrCode
                    : `data:image/png;base64,${setupData.qrCode}`
                }
                alt="2FA QR code"
                style={{ maxWidth: '200px', margin: '0 auto 1rem', display: 'block', borderRadius: '8px' }}
              />
            ) : setupData.otpauthUri ? (
              <p className="text-muted" style={{ fontSize: '0.85rem', wordBreak: 'break-all', marginBottom: '1rem' }}>
                Add manually in your app: <code>{setupData.otpauthUri}</code>
              </p>
            ) : null}
            <p style={{ fontSize: '0.8rem', wordBreak: 'break-all', marginBottom: '1rem' }}>
              Secret: <code>{setupData.secret}</code>
            </p>
            <p className="text-muted" style={{ marginBottom: '0.5rem' }}>Enter the code to confirm:</p>
            {codeInputs}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn btn-primary" onClick={() => void handleEnable()} disabled={actionLoading}>
                Enable
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => { setStep('status'); setSetupData(null); }}>
                Cancel
              </button>
            </div>
          </>
        )}

        {step === 'verify-disable' && (
          <>
            <p className="text-muted">TOTP code to disable:</p>
            {codeInputs}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn btn-danger" onClick={() => void handleDisable()} disabled={actionLoading}>
                Confirm disable
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setStep('status')}>
                Cancel
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Settings;
