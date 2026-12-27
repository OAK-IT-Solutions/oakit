'use client';

import { useCallback, useEffect, useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import OtpField from '@/components/ui/otp-field';
import MfaQr from '@/features/auth/mfa-qr';
import RecoveryCodes from '@/features/auth/recovery-codes';
import {
  confirmMfa,
  disableMfa,
  getApiErrorInfo,
  getMfaStatus,
  regenerateMfaRecoveryCodes,
  setupMfa,
  type MfaSetupData,
  type MfaStatus,
} from '@/lib/api';

export default function SecuritySettingsPage() {
  const [status, setStatus] = useState<MfaStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [setupData, setSetupData] = useState<MfaSetupData | null>(null);
  const [setupLoading, setSetupLoading] = useState(false);
  const [setupError, setSetupError] = useState('');
  const [confirmCode, setConfirmCode] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState('');

  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [recoveryTitle, setRecoveryTitle] = useState('Recovery codes');
  const [regeneratePassword, setRegeneratePassword] = useState('');
  const [regenerating, setRegenerating] = useState(false);
  const [regenerateError, setRegenerateError] = useState('');

  const [disablePassword, setDisablePassword] = useState('');
  const [disabling, setDisabling] = useState(false);
  const [disableError, setDisableError] = useState('');

  const loadStatus = useCallback(async () => {
    try {
      const data = await getMfaStatus();
      setStatus(data);
      setLoadError('');
    } catch (err) {
      const info = getApiErrorInfo(err, 'Failed to load security settings.');
      setLoadError(info.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getMfaStatus()
      .then((data) => {
        if (!active) return;
        setStatus(data);
        setLoadError('');
      })
      .catch((err) => {
        if (!active) return;
        const info = getApiErrorInfo(err, 'Failed to load security settings.');
        setLoadError(info.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleStartSetup = async () => {
    setSetupLoading(true);
    setSetupError('');
    setConfirmError('');
    setSuccessMessage('');
    try {
      const data = await setupMfa();
      setSetupData(data);
      setConfirmCode('');
    } catch (err) {
      const info = getApiErrorInfo(err, 'Could not start two-factor setup. Please try again.');
      setSetupError(info.message);
      if (info.status === 409 || info.code === 'ERR_MFA_ALREADY_ENABLED') {
        setSetupData(null);
        await loadStatus();
      }
    } finally {
      setSetupLoading(false);
    }
  };

  const handleConfirmSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfirmError('');
    setSuccessMessage('');
    const value = confirmCode.trim();
    if (!/^\d{6}$/.test(value)) {
      setConfirmError('Enter the 6-digit code from your authenticator app.');
      return;
    }

    setConfirming(true);
    try {
      const data = await confirmMfa(value);
      // Clear the one-time setup secret/QR as soon as confirmation succeeds.
      setSetupData(null);
      setConfirmCode('');
      setSetupError('');
      setRecoveryTitle('Recovery codes');
      setRecoveryCodes(Array.isArray(data.recovery_codes) ? data.recovery_codes : []);
      setStatus((prev) =>
        prev
          ? {
              ...prev,
              enabled: true,
              confirmed: true,
              pending_setup: false,
              recovery_codes_remaining: Array.isArray(data.recovery_codes)
                ? data.recovery_codes.length
                : prev.recovery_codes_remaining,
            }
          : prev
      );
      setSuccessMessage(data.message || 'Two-factor authentication is now enabled.');
      await loadStatus();
    } catch (err) {
      const info = getApiErrorInfo(err, 'Could not confirm the code. Please try again.');
      if (info.status === 409 || info.code === 'ERR_MFA_ALREADY_ENABLED') {
        setSetupData(null);
        await loadStatus();
      }
      setConfirmError(info.message);
    } finally {
      setConfirming(false);
    }
  };

  const handleCancelSetup = () => {
    setSetupData(null);
    setConfirmCode('');
    setSetupError('');
    setConfirmError('');
  };

  const handleRegenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegenerateError('');
    setSuccessMessage('');
    if (!regeneratePassword) {
      setRegenerateError('Enter your current password.');
      return;
    }

    setRegenerating(true);
    try {
      const data = await regenerateMfaRecoveryCodes(regeneratePassword);
      setRegeneratePassword('');
      setRecoveryTitle('New recovery codes');
      setRecoveryCodes(Array.isArray(data.recovery_codes) ? data.recovery_codes : []);
      setSuccessMessage(data.message || 'Recovery codes regenerated.');
      await loadStatus();
    } catch (err) {
      const info = getApiErrorInfo(err, 'Could not regenerate recovery codes.');
      setRegenerateError(info.message);
      if (info.status === 400 || info.code === 'ERR_MFA_NOT_ENABLED') {
        await loadStatus();
      }
    } finally {
      setRegenerating(false);
    }
  };

  const handleDisable = async (e: React.FormEvent) => {
    e.preventDefault();
    setDisableError('');
    setSuccessMessage('');
    if (!disablePassword) {
      setDisableError('Enter your current password.');
      return;
    }

    setDisabling(true);
    try {
      const data = await disableMfa(disablePassword);
      setDisablePassword('');
      setRecoveryCodes(null);
      setSetupData(null);
      setStatus((prev) =>
        prev
          ? {
              ...prev,
              enabled: false,
              confirmed: false,
              pending_setup: false,
              recovery_codes_remaining: 0,
            }
          : prev
      );
      setSuccessMessage(data.message || 'Two-factor authentication has been disabled.');
      await loadStatus();
    } catch (err) {
      const info = getApiErrorInfo(err, 'Could not disable two-factor authentication.');
      if (info.status === 403 || info.code === 'ERR_MFA_MANDATORY') {
        setDisableError(
          info.message || 'Two-factor authentication is mandatory for this account and cannot be disabled.'
        );
        await loadStatus();
      } else {
        setDisableError(info.message);
      }
    } finally {
      setDisabling(false);
    }
  };

  return (
    <PageContainer
      pageTitle="Security"
      pageDescription="Manage two-factor authentication and recovery codes"
    >
      <div className="max-w-3xl space-y-6">
        {successMessage && (
          <div className="rounded-md bg-green-500/10 p-3 text-sm text-green-400">{successMessage}</div>
        )}

        {loading && !status ? (
          <div className="flex items-center justify-center rounded-lg border bg-card p-10">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
          </div>
        ) : loadError && !status ? (
          <div className="space-y-4 rounded-lg border bg-card p-6 shadow-sm">
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{loadError}</div>
            <button
              type="button"
              onClick={() => void loadStatus()}
              className="flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Try again
            </button>
          </div>
        ) : status ? (
          <>
            <div className="space-y-4 rounded-lg border bg-card p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">Two-factor authentication</h2>
                  <p className="text-sm text-muted-foreground">
                    {status.enabled
                      ? 'Your account is protected with an authenticator app.'
                      : 'Add an authenticator app for an extra layer of security when signing in.'}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    status.enabled ? 'bg-green-500/15 text-green-400' : 'bg-secondary text-muted-foreground'
                  }`}
                >
                  {status.enabled ? 'Enabled' : 'Not enabled'}
                </span>
              </div>

              {status.mandatory && (
                <div className="rounded-md border border-amber-500/40 bg-amber-500/5 p-3 text-sm text-amber-300">
                  Two-factor authentication is required for this account and cannot be disabled.
                </div>
              )}

              {status.pending_setup && !status.enabled && (
                <div className="rounded-md border bg-background p-3 text-sm text-muted-foreground">
                  You started two-factor setup but have not confirmed a code yet. Start setup again to
                  generate a fresh QR code and secret.
                </div>
              )}

              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-md border bg-background p-3">
                  <p className="text-muted-foreground">Recovery codes remaining</p>
                  <p className="mt-1 text-lg font-semibold">{status.recovery_codes_remaining}</p>
                </div>
                <div className="rounded-md border bg-background p-3">
                  <p className="text-muted-foreground">Authenticator status</p>
                  <p className="mt-1 text-lg font-semibold">
                    {status.enabled ? 'Active' : status.pending_setup ? 'Setup pending' : 'Not configured'}
                  </p>
                </div>
              </div>

              {loadError && (
                <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{loadError}</div>
              )}
            </div>

            {recoveryCodes !== null && (
              <div className="rounded-lg border bg-card p-6 shadow-sm">
                <h3 className="mb-3 text-lg font-semibold">{recoveryTitle}</h3>
                <RecoveryCodes
                  codes={recoveryCodes}
                  onDone={() => setRecoveryCodes(null)}
                  doneLabel="I have saved these codes"
                />
              </div>
            )}

            {!status.enabled && (
              <div className="space-y-4 rounded-lg border bg-card p-6 shadow-sm">
                <h2 className="text-lg font-semibold">Set up two-factor authentication</h2>

                {!setupData ? (
                  <div className="space-y-4">
                    {setupError && (
                      <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                        {setupError}
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground">
                      You will scan a QR code with an authenticator app such as Google Authenticator
                      or Microsoft Authenticator, then confirm a 6-digit code.
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleStartSetup()}
                      disabled={setupLoading}
                      className="flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                    >
                      {setupLoading ? 'Preparing setup...' : 'Set up two-factor authentication'}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-col items-center gap-3">
                      <MfaQr
                        value={setupData.qr_code || setupData.otpauth_uri}
                        className="h-56 w-56 rounded-md bg-white p-2"
                      />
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
                        This secret is shown once. If you leave or cancel setup, start again to get a
                        new one.
                      </p>
                    </div>

                    <form onSubmit={handleConfirmSetup} className="space-y-4">
                      {confirmError && (
                        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                          {confirmError}
                        </div>
                      )}
                      <div className="space-y-2">
                        <p className="text-sm font-medium">Enter the 6-digit code from your app</p>
                        <div className="flex justify-center">
                          <OtpField
                            value={confirmCode}
                            onChange={setConfirmCode}
                            disabled={confirming}
                            ariaLabel="6-digit authenticator code"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="submit"
                          disabled={confirming || confirmCode.length !== 6}
                          className="flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                        >
                          {confirming ? 'Verifying...' : 'Verify and enable'}
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelSetup}
                          disabled={confirming}
                          className="flex h-10 items-center justify-center rounded-md border px-4 py-2 text-sm font-medium hover:bg-secondary disabled:opacity-50"
                        >
                          Cancel setup
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            )}

            {status.enabled && (
              <>
                <form
                  onSubmit={handleRegenerate}
                  className="space-y-4 rounded-lg border bg-card p-6 shadow-sm"
                >
                  <div className="space-y-1">
                    <h2 className="text-lg font-semibold">Recovery codes</h2>
                    <p className="text-sm text-muted-foreground">
                      Recovery codes let you sign in if you lose your authenticator app. Regenerating
                      codes immediately invalidates all previous codes.
                    </p>
                    {status.recovery_codes_remaining === 0 && (
                      <p className="text-sm text-amber-400">
                        You have no unused recovery codes remaining. Generate a new set.
                      </p>
                    )}
                  </div>

                  {regenerateError && (
                    <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                      {regenerateError}
                    </div>
                  )}

                  <div className="space-y-2">
                    <label className="text-sm font-medium" htmlFor="regenerate-current-password">
                      Current password
                    </label>
                    <input
                      id="regenerate-current-password"
                      type="password"
                      autoComplete="current-password"
                      value={regeneratePassword}
                      onChange={(e) => setRegeneratePassword(e.target.value)}
                      disabled={regenerating}
                      className="flex h-10 w-full max-w-sm rounded-md border bg-background px-3 py-2 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={regenerating}
                    className="flex h-10 items-center justify-center rounded-md border px-4 py-2 text-sm font-medium hover:bg-secondary disabled:opacity-50"
                  >
                    {regenerating ? 'Regenerating...' : 'Regenerate recovery codes'}
                  </button>
                </form>

                {!status.mandatory && (
                  <form
                    onSubmit={handleDisable}
                    className="space-y-4 rounded-lg border border-destructive/40 bg-card p-6 shadow-sm"
                  >
                    <div className="space-y-1">
                      <h2 className="text-lg font-semibold">Disable two-factor authentication</h2>
                      <p className="text-sm text-muted-foreground">
                        This removes your authenticator and invalidates all recovery codes.
                      </p>
                    </div>

                    {disableError && (
                      <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                        {disableError}
                      </div>
                    )}

                    <div className="space-y-2">
                      <label className="text-sm font-medium" htmlFor="disable-current-password">
                        Current password
                      </label>
                      <input
                        id="disable-current-password"
                        type="password"
                        autoComplete="current-password"
                        value={disablePassword}
                        onChange={(e) => setDisablePassword(e.target.value)}
                        disabled={disabling}
                        className="flex h-10 w-full max-w-sm rounded-md border bg-background px-3 py-2 text-sm"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={disabling}
                      className="flex h-10 items-center justify-center rounded-md bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
                    >
                      {disabling ? 'Disabling...' : 'Disable two-factor authentication'}
                    </button>
                  </form>
                )}
              </>
            )}
          </>
        ) : null}
      </div>
    </PageContainer>
  );
}
