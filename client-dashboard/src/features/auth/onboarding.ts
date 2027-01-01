export interface OnboardingUser {
  id?: string;
  onboarding_completed?: boolean | null;
}

export type OnboardingDecision = 'show' | 'hide' | 'fetch-me';

/**
 * Decide what the dashboard should do about onboarding from the session user.
 *
 * Older auth payloads (register/verify/login) may omit onboarding_completed.
 * In that case we must fetch /auth/me once instead of silently hiding the
 * wizard. Only an explicit `false` shows the wizard and `true` hides it.
 */
export function decideOnboarding(user: OnboardingUser | null | undefined): OnboardingDecision {
  if (!user) return 'hide';
  if (user.onboarding_completed === true) return 'hide';
  if (user.onboarding_completed === false) return 'show';
  return 'fetch-me';
}
