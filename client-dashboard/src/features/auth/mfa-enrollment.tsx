'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/auth-provider';
import OtpField from '@/components/ui/otp-field';
import { getApiErrorInfo } from '@/lib/api';
import {
  confirmMfaEnrollment,
  setupMfaChallenge,
  type MfaSetupResponse,
} from './mfa-api';
import { clearPendingMfaChallenge, type PendingMfaChallenge } from './mfa-challenge';
import MfaQr from './mfa-qr';
import RecoveryCodes from './recovery-codes';

interface MfaEnrollmentProps {
  challenge: PendingMfaChallenge;
  onBackToLogin: () => void;
}

export default function MfaEnrollment({ challenge, onBackToLogin }: MfaEnrollmentProps) {
  const { completeMfaLogin } = useAuth();
  const router = useRouter();
  const [setupData, setSetupData] = useState<MfaSetupResponse | null>(null);
  const [setupLoading, setSetupLoading] = useState(true);
  const [setupError, setSetupError] = useState('');
  const [code, setCode] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(() => challenge.expiresAt <= Date.now());
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [redirectTo, setRedirectTo] = useState(challenge.redirectTo);
  const startedRef = useRef(false);

  const startSetup = useCallback(async () => {
    setSetupLoading(true);
    setSetupError('');
    try {
      const data = await setupMfaChallenge(challenge.mfaToken);
      setSetupData(data);
    } catch (err) {
      const info = getApiErrorInfo(err, 'Could not start two-factor setup. Please try again.');
      if (info.status === 401 || info.code === 'ERR_MFA_TOKEN_INVALID') {
        clearPendingMfaChallenge();
        setSessionExpired(true);
      }
      setSetupError(info.message);
    } finally {
      setSetupLoading(false);
    }
  }, [challenge.mfaToken]);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    void startSetup();
  }, [startSetup]);

  useEffect(() => {
    if (sessionExpired) return;
    const ms = Math.max(0, challenge.expiresAt - Date.now());
    const timeout = window.setTimeout(() => {
      clearPendingMfaChallenge();
      setSessionExpired(true);
    }, ms);
    return () => window.clearTimeout(timeout);
  }, [challenge.expiresAt, sessionExpired]);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfirmError('');
    const value = code.trim();
    if (!/^\d{6}$/.test(value)) {
      setConfirmError('Enter the 6-digit code from your authenticator app.');
      return;
    }

    setConfirming(true);
    try {
      const payload = await confirmMfaEnrollment(challenge.mfaToken, value);
      const codes = Array.isArray(payload.recovery_codes) ? payload.recovery_codes : [];
      const destination = completeMfaLogin(payload, { navigate: false });
      // Drop the one-time secret from component state as soon as setup is done.
      setSetupData(null);
      setCode('');
      setRedirectTo(destination);
      setRecoveryCodes(codes);
    } catch (err) {
      const info = getApiErrorInfo(err, 'Could not verify the code. Please try again.');
      if (info.status === 401 || info.code === 'ERR_MFA_TOKEN_INVALID') {
        clearPendingMfaChallenge();
        setSessionExpired(true);
      }
      setConfirmError(info.message);
    } finally {
      setConfirming(false);
    }
  };

  if (sessionExpired) {
    return (
      <div className="space-y-4 rounded-lg border bg-card p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Setup session expired</h2>
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {setupError || confirmError || 'Your setup session has expired. Please sign in again to continue.'}
        </div>
        <button
          type="button"
          onClick={onBackToLogin}
          className="flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Back to sign in
        </button>
      </div>
    );
  }

  if (recoveryCodes !== null) {
    return (
      <div className="space-y-4 rounded-lg border bg-card p-6 shadow-sm">
        <div className="space-y-1 text-center">
          <h2 className="text-lg font-semibold">Two-factor authentication enabled</h2>
          <p className="text-sm text-muted-foreground">
            Your account is now protected. Save your recovery codes before continuing.
          </p>
        </div>
        <RecoveryCodes
          codes={recoveryCodes}
          onDone={() => router.replace(redirectTo)}
          doneLabel="Continue to dashboard"
        />
      </div>
    );
  }

  if (setupLoading && !setupData) {
    return (
      <div className="space-y-3 rounded-lg border bg-card p-6 text-center shadow-sm">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
        <p className="text-sm text-muted-foreground">Preparing authenticator setup...</p>
      </div>
    );
  }

  if (!setupData) {
    return (
      <div className="space-y-4 rounded-lg border bg-card p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Set up two-factor authentication</h2>
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {setupError || 'Could not start two-factor setup. Please try again.'}
        </div>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => void startSetup()}
            disabled={setupLoading}
            className="flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {setupLoading ? 'Preparing...' : 'Try again'}
          </button>
          <button
            type="button"
            onClick={onBackToLogin}
            className="w-full text-center text-sm text-muted-foreground hover:underline"
          >
            Cancel and return to sign in
          </button>
        </div>
      </div>
    );
  }

  const qrValue = setupData.qr_code || setupData.otpauth_uri;

  return (
    <div className="space-y-4 rounded-lg border bg-card p-6 shadow-sm">
      <div className="space-y-1 text-center">
        <h2 className="text-lg font-semibold">Set up two-factor authentication</h2>
        <p className="text-sm text-muted-foreground">
          Your organization requires two-factor authentication. Scan this QR code with an
          authenticator app, then enter the 6-digit code it shows.
        </p>
      </div>

      {setupError && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{setupError}</div>
      )}

      <div className="flex flex-col items-center gap-3">
        <MfaQr value={qrValue} className="h-56 w-56 rounded-md bg-white p-2" />
        {(setupData.issuer || setupData.account_name) && (
          <p className="text-xs text-muted-foreground">
            {[setupData.issuer, setupData.account_name].filter(Boolean).join(' · ')}
          </p>
        )}
      </div>

      <div className="space-y-1 rounded-md border bg-background p-3">
        <p className="text-xs font-medium text-muted-foreground">
          Can&apos;t scan the QR code? Enter this secret manually:
        </p>
        <code className="block select-all break-all rounded bg-secondary p-2 font-mono text-sm">
          {setupData.secret}
        </code>
        <p className="text-xs text-muted-foreground">
          This secret is shown once. If you leave this page before confirming, you will need to
          start setup again.
        </p>
      </div>

      <form onSubmit={handleConfirm} className="space-y-4">
        {confirmError && (
          <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{confirmError}</div>
        )}
        <div className="space-y-2">
          <p className="text-center text-sm font-medium">Enter the 6-digit code from your app</p>
          <div className="flex justify-center">
            <OtpField
              value={code}
              onChange={setCode}
              disabled={confirming}
              ariaLabel="6-digit authenticator code"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={confirming || code.length !== 6}
          className="flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {confirming ? 'Verifying...' : 'Verify and enable'}
        </button>
      </form>

      <button
        type="button"
        onClick={onBackToLogin}
        disabled={confirming}
        className="w-full text-center text-xs text-muted-foreground hover:underline disabled:opacity-50"
      >
        Cancel and return to sign in
      </button>
    </div>
  );
}
