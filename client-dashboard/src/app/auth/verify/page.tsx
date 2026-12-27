'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/features/auth/auth-provider';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Suspense } from 'react';

function VerifyContent() {
  const { fetchUser } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      setStatus('error');
      setMessage('No verification token provided.');
      return;
    }

    // The emailed link carries the 64-char email-verification token, not an
    // auth token — exchange it for a Sanctum token.
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://posapp.oakitsolutionsandsupplies.com/api/v1/client';

    fetch(`${apiUrl}/auth/verify-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const body = await res.json().catch(() => ({} as any));
        if (!res.ok) {
          const msg = body?.error?.message || body?.error || 'Invalid or expired verification link.';
          throw new Error(typeof msg === 'string' ? msg : 'Invalid or expired verification link.');
        }
        if (body?.token) {
          localStorage.setItem('auth_token', body.token);
          await fetchUser(body.token).catch(() => false);
        }
        setStatus('success');
        setMessage('Email verified! Redirecting to your dashboard...');
        setTimeout(() => router.push('/dashboard'), 1500);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err?.message || 'Verification failed. Please try again or contact support.');
      });
  }, [searchParams, fetchUser, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-6 text-center">
        <h1 className="text-2xl font-bold">OAK IT Solutions</h1>
        {status === 'loading' && (
          <div className="space-y-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
            <p className="text-gray-400">Verifying your email...</p>
          </div>
        )}
        {status === 'success' && (
          <div className="rounded-lg border border-green-800 bg-green-900/20 p-6 text-green-400">
            <p>{message}</p>
          </div>
        )}
        {status === 'error' && (
          <div className="space-y-4">
            <div className="rounded-lg border border-red-800 bg-red-900/20 p-6 text-red-400">
              <p>{message}</p>
            </div>
            <Link href="/auth/login" className="text-blue-500 hover:underline">
              Go to Login
            </Link>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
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

export default function VerifyPage() {
  return (
    <Suspense>
      <VerifyContent />
    </Suspense>
  );
}
