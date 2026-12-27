'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/features/auth/auth-provider';
import OtpField from '@/components/ui/otp-field';
import { getApiErrorInfo } from '@/lib/api';
import { verifyMfaChallenge, verifyMfaRecoveryCode } from './mfa-api';
import { clearPendingMfaChallenge, type PendingMfaChallenge } from './mfa-challenge';

interface MfaChallengeFormProps {
  challenge: PendingMfaChallenge;
  onBackToLogin: () => void;
}

export default function MfaChallengeForm({ challenge, onBackToLogin }: MfaChallengeFormProps) {
  const { completeMfaLogin } = useAuth();
  const [mode, setMode] = useState<'totp' | 'recovery'>('totp');
  const [code, setCode] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    Math.max(0, Math.ceil((challenge.expiresAt - Date.now()) / 1000))
  );

  useEffect(() => {
    const tick = () => {
      setRemainingSeconds(Math.max(0, Math.ceil((challenge.expiresAt - Date.now()) / 1000)));
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [challenge.expiresAt]);

  const expired = sessionExpired || remainingSeconds <= 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (expired) return;
    setError('');

    const value = mode === 'totp' ? code.trim() : recoveryCode.trim();
    if (!value) {
      setError(
        mode === 'totp'
          ? 'Enter the 6-digit code from your authenticator app.'
          : 'Enter one of your recovery codes.'
      );
      return;
    }
    if (mode === 'totp' && !/^\d{6}$/.test(value)) {
      setError('Enter the 6-digit code from your authenticator app.');
      return;
    }

    setIsLoading(true);
    try {
      const payload =
        mode === 'totp'
          ? await verifyMfaChallenge(challenge.mfaToken, value)
          : await verifyMfaRecoveryCode(challenge.mfaToken, value);
      completeMfaLogin(payload);
    } catch (err) {
      const info = getApiErrorInfo(err, 'Verification failed. Please try again.');
      if (info.status === 401 && info.code === 'ERR_MFA_TOKEN_INVALID') {
        clearPendingMfaChallenge();
        setSessionExpired(true);
      }
      setError(info.message);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMode = () => {
    setError('');
    setMode((current) => (current === 'totp' ? 'recovery' : 'totp'));
  };

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = String(remainingSeconds % 60).padStart(2, '0');

  return (
    <div className="space-y-4 rounded-lg border bg-card p-6 shadow-sm">
      <div className="space-y-1 text-center">
        <h2 className="text-lg font-semibold">Two-factor authentication</h2>
        <p className="text-sm text-muted-foreground">
          {mode === 'totp'
            ? 'Enter the 6-digit code from your authenticator app.'
            : 'Enter one of the recovery codes you saved when you enabled two-factor authentication.'}
        </p>
      </div>

      {expired ? (
        <div className="space-y-4">
          <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {error || 'Your verification session has expired. Please sign in again.'}
          </div>
          <button
            type="button"
            onClick={onBackToLogin}
            className="flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Back to sign in
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
          )}

          {mode === 'totp' ? (
            <div className="space-y-2">
              <div className="flex justify-center">
                <OtpField
                  value={code}
                  onChange={setCode}
                  disabled={isLoading}
                  ariaLabel="6-digit authenticator code"
                />
              </div>
              <p className="text-center text-xs text-muted-foreground">
                Verification expires in {minutes}:{seconds}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="mfa-recovery-code">
                Recovery code
              </label>
              <input
                id="mfa-recovery-code"
                type="text"
                autoComplete="off"
                value={recoveryCode}
                onChange={(e) => setRecoveryCode(e.target.value)}
                disabled={isLoading}
                className="flex h-10 w-full rounded-md border bg-background px-3 py-2 font-mono text-sm"
                placeholder="XXXXX-XXXXX"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading || (mode === 'totp' ? code.length !== 6 : !recoveryCode.trim())}
            className="flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {isLoading ? 'Verifying...' : 'Verify'}
          </button>

          <button
            type="button"
            onClick={toggleMode}
            disabled={isLoading}
            className="w-full text-center text-sm text-primary hover:underline disabled:opacity-50"
          >
            {mode === 'totp' ? 'Use a recovery code instead' : 'Use an authenticator code instead'}
          </button>
        </form>
      )}

      {!expired && (
        <button
          type="button"
          onClick={onBackToLogin}
          disabled={isLoading}
          className="w-full text-center text-xs text-muted-foreground hover:underline disabled:opacity-50"
        >
          ← Back to sign in
        </button>
      )}
    </div>
  );
}
