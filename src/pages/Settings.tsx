/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Settings.tsx — Configuración de 2FA (TOTP) self-service
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: Gestión 2FA post-login (ver twoFactorApi.ts para endpoints)
 *
 * Máquina de estados `step`:
 *   status         → muestra si 2FA está on/off y botones de acción
 *   setup          → muestra QR + pide código para confirmar enable
 *   verify-disable → pide código TOTP para desactivar
 *
 * Restricción Igniral: usuarios Google OAuth tienen canEnable2fa=false.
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

/** Pasos del wizard de configuración 2FA en UI */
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

  /** Carga estado inicial desde GET /user/2fa/status */
  const fetchStatus = async () => {
    setLoading(true);
    setError('');
    try {
      setStatus(await get2faStatus());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar 2FA');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchStatus();
  }, []);

  /** Concatena los 6 inputs en un string TOTP */
  const getFullCode = () => codeDigits.join('');

  /** Paso 1 enable: POST /user/2fa/setup → obtiene QR */
  const handleSetup = async () => {
    setActionLoading(true);
    setError('');
    try {
      setSetupData(await setup2fa());
      setStep('setup');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al iniciar setup');
    } finally {
      setActionLoading(false);
    }
  };

  /** Paso 2 enable: POST /user/2fa/enable con código del autenticador */
  const handleEnable = async () => {
    const code = getFullCode();
    if (code.length !== 6) {
      setError('Ingresa el código de 6 dígitos');
      return;
    }
    setActionLoading(true);
    setError('');
    try {
      await enable2fa(code);
      setSuccess('2FA habilitado correctamente');
      setStep('status');
      setCodeDigits(['', '', '', '', '', '']);
      setSetupData(null);
      await fetchStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Código inválido');
    } finally {
      setActionLoading(false);
    }
  };

  /** POST /user/2fa/disable — requiere código TOTP vigente */
  const handleDisable = async () => {
    const code = getFullCode();
    if (code.length !== 6) {
      setError('Ingresa el código de 6 dígitos');
      return;
    }
    setActionLoading(true);
    setError('');
    try {
      await disable2fa(code);
      setSuccess('2FA deshabilitado');
      setStep('status');
      setCodeDigits(['', '', '', '', '', '']);
      await fetchStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Código inválido');
    } finally {
      setActionLoading(false);
    }
  };

  /** Bloque reutilizable de 6 inputs numéricos para códigos TOTP */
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
          className="form-control"
          style={{ width: '44px', textAlign: 'center', fontSize: '1.25rem' }}
        />
      ))}
    </div>
  );

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
        <Loader2 size={32} className="spin" style={{ color: 'var(--accent-primary)' }} />
      </div>
    );
  }

  return (
    <div className="animate-fade">
      <h1 className="heading-xl">Configuración</h1>
      <p className="text-muted" style={{ marginBottom: '1.5rem' }}>Autenticación de dos factores (TOTP)</p>

      {success && <div className="alert alert-success">{success}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <Shield size={24} style={{ color: 'var(--accent-primary)' }} />
          <div>
            <h2 className="heading-md">2FA</h2>
            <p className="text-muted" style={{ fontSize: '0.85rem' }}>
              {status?.totpEnabled ? 'Habilitado' : 'Deshabilitado'}
              {status?.authenticationMethod ? ` · ${status.authenticationMethod}` : ''}
            </p>
          </div>
        </div>

        {step === 'status' && status && (
          <>
            {status.canEnable2fa === false && !status.totpEnabled ? (
              <div className="alert alert-warning">
                2FA solo está disponible para cuentas con email/contraseña (no OAuth).
              </div>
            ) : status.totpEnabled ? (
              <>
                <p className="text-muted" style={{ marginBottom: '1rem' }}>
                  Para desactivar, confirma con un código TOTP.
                </p>
                <button type="button" className="btn btn-danger" onClick={() => setStep('verify-disable')}>
                  <ShieldOff size={16} />
                  Deshabilitar 2FA
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => void handleSetup()} disabled={actionLoading}>
                {actionLoading ? <Loader2 size={16} className="spin" /> : <ShieldCheck size={16} />}
                Configurar 2FA
              </button>
            )}
          </>
        )}

        {step === 'setup' && setupData && (
          <>
            <p className="text-muted" style={{ marginBottom: '1rem' }}>{setupData.message}</p>
            {setupData.qrCode && (
              <img
                src={setupData.qrCode.startsWith('data:') ? setupData.qrCode : `data:image/png;base64,${setupData.qrCode}`}
                alt="QR 2FA"
                style={{ maxWidth: '200px', margin: '0 auto 1rem', display: 'block', borderRadius: '8px' }}
              />
            )}
            <p style={{ fontSize: '0.8rem', wordBreak: 'break-all', marginBottom: '1rem' }}>
              Secret: <code>{setupData.secret}</code>
            </p>
            <p className="text-muted" style={{ marginBottom: '0.5rem' }}>Ingresa el código para confirmar:</p>
            {codeInputs}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn btn-primary" onClick={() => void handleEnable()} disabled={actionLoading}>
                Habilitar
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => { setStep('status'); setSetupData(null); }}>
                Cancelar
              </button>
            </div>
          </>
        )}

        {step === 'verify-disable' && (
          <>
            <p className="text-muted">Código TOTP para deshabilitar:</p>
            {codeInputs}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn btn-danger" onClick={() => void handleDisable()} disabled={actionLoading}>
                Confirmar deshabilitar
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setStep('status')}>
                Cancelar
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Settings;
