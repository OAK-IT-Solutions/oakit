'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/features/auth/auth-provider';
import Sidebar from '@/components/layout/sidebar';
import OnboardingWizard from '@/components/onboarding/wizard';
import { decideOnboarding } from '@/features/auth/onboarding';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthenticated, user, fetchUser } = useAuth();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [meLookup, setMeLookup] = useState<{ userId: string; done: boolean } | null>(null);

  const onboardingDecision = decideOnboarding(user);
  const userKey = user?.id ?? 'unknown';
  const shouldFetchMe =
    onboardingDecision === 'fetch-me' && !(meLookup?.userId === userKey && meLookup.done);
  const isResolvingMe =
    onboardingDecision === 'fetch-me' && meLookup?.userId === userKey && !meLookup.done;

  useEffect(() => {
    if (isLoading || !isAuthenticated || onboardingDecision !== 'fetch-me') return;
    if (meLookup?.userId === userKey && meLookup.done) return;
    if (meLookup?.userId === userKey) return;
    setMeLookup({ userId: userKey, done: false });
    fetchUser()
      .catch(() => false)
      .finally(() => {
        setMeLookup({ userId: userKey, done: true });
      });
  }, [isLoading, isAuthenticated, onboardingDecision, userKey, meLookup, fetchUser]);

  if (isLoading || shouldFetchMe || isResolvingMe) {
    return <div className="flex items-center justify-center min-h-screen"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div></div>;
  }

  if (!isAuthenticated) return null;

  // Show onboarding for new users (onboarding_completed === false)
  const needsOnboarding = onboardingDecision === 'show';

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-6">
        {children}
        {(showOnboarding || needsOnboarding) && (
          <OnboardingWizard
            onComplete={() => {
              setShowOnboarding(false);
            }}
          />
        )}
      </main>
    </div>
  );
}
