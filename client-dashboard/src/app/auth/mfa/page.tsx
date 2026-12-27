'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import MfaChallengeForm from '@/features/auth/mfa-challenge-form';
import MfaEnrollment from '@/features/auth/mfa-enrollment';
import {
  clearPendingMfaChallenge,
  getPendingMfaChallenge,
  type PendingMfaChallenge,
} from '@/features/auth/mfa-challenge';

export default function MfaPage() {
  const router = useRouter();
  const [challenge, setChallenge] = useState<PendingMfaChallenge | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    // sessionStorage is only readable after mount; this synchronises the
    // browser-only pending challenge into component state once.
    // oxlint-disable-next-line react/set-state-in-effect
    setChallenge(getPendingMfaChallenge());
    // oxlint-disable-next-line react/set-state-in-effect
    setChecked(true);
  }, []);

  const handleBackToLogin = () => {
    clearPendingMfaChallenge();
    router.replace('/auth/login');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold">OAK IT Solutions</h1>
          <p className="text-muted-foreground mt-2">
            {challenge?.enrollmentRequired ? 'Two-factor authentication setup' : 'Verify your sign-in'}
          </p>
        </div>

        {!checked ? (
          <div className="flex justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
          </div>
        ) : challenge ? (
          challenge.enrollmentRequired ? (
            <MfaEnrollment challenge={challenge} onBackToLogin={handleBackToLogin} />
          ) : (
            <MfaChallengeForm challenge={challenge} onBackToLogin={handleBackToLogin} />
          )
        ) : (
          <div className="space-y-4 rounded-lg border bg-card p-6 text-center shadow-sm">
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              No verification session was found or it has expired. Please sign in again.
            </div>
            <Link
              href="/auth/login"
              className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Back to sign in
            </Link>
          </div>
        )}

        <p className="text-center text-xs text-muted-foreground">
          <a
            href="https://oakitsolutionsandsupplies.com/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
          >
            Privacy Policy
          </a>
        </p>
      </div>
    </div>
  );
}
