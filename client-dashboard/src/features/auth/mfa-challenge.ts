export interface PendingMfaChallenge {
  mfaToken: string;
  expiresAt: number;
  enrollmentRequired: boolean;
  redirectTo: string;
}

const STORAGE_KEY = 'oak_pending_mfa_challenge';

/**
 * Only allow same-origin, internal paths. Rejects absolute URLs, protocol
 * relative URLs (`//evil.test`), backslashes and control characters.
 */
export function sanitizeInternalRedirect(
  input: string | null | undefined,
  fallback = '/dashboard'
): string {
  if (typeof input !== 'string') return fallback;
  const value = input.trim();
  if (!value || !value.startsWith('/') || value.startsWith('//')) return fallback;
  if (value.includes('\\')) return fallback;
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) return fallback;
  }

  try {
    const parsed = new URL(value, 'https://oak.local');
    if (parsed.origin !== 'https://oak.local') return fallback;
    const path = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    return path.startsWith('/') && !path.startsWith('//') ? path : fallback;
  } catch {
    return fallback;
  }
}

/** Login flows only return to dashboard paths, matching the existing guard. */
export function sanitizeLoginRedirect(
  input: string | null | undefined,
  fallback = '/dashboard'
): string {
  const safe = sanitizeInternalRedirect(input, fallback);
  return safe === '/dashboard' || safe.startsWith('/dashboard/') || safe.startsWith('/dashboard?') || safe.startsWith('/dashboard#')
    ? safe
    : fallback;
}

export function savePendingMfaChallenge(challenge: PendingMfaChallenge): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(challenge));
  } catch {
    // Storage can be unavailable (private mode/quota); the in-memory redirect
    // still works while the challenge page is open in this tab.
  }
}

export function getPendingMfaChallenge(): PendingMfaChallenge | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingMfaChallenge>;
    if (
      typeof parsed.mfaToken !== 'string' ||
      parsed.mfaToken === '' ||
      typeof parsed.expiresAt !== 'number' ||
      !Number.isFinite(parsed.expiresAt) ||
      typeof parsed.enrollmentRequired !== 'boolean'
    ) {
      clearPendingMfaChallenge();
      return null;
    }
    if (parsed.expiresAt <= Date.now()) {
      clearPendingMfaChallenge();
      return null;
    }
    return {
      mfaToken: parsed.mfaToken,
      expiresAt: parsed.expiresAt,
      enrollmentRequired: parsed.enrollmentRequired,
      redirectTo: sanitizeLoginRedirect(parsed.redirectTo),
    };
  } catch {
    clearPendingMfaChallenge();
    return null;
  }
}

export function clearPendingMfaChallenge(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore unavailable storage
  }
}
