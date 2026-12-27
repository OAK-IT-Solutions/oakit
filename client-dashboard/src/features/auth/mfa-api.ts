const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://posapp.oakitsolutionsandsupplies.com/api/v1/client';

export interface MfaLoginUser {
  id: string;
  name: string;
  email: string;
  company_name: string | null;
  company_phone?: string | null;
  email_verified_at?: string | null;
  onboarding_completed?: boolean;
  created_at?: string;
}

export interface MfaLoginPayload {
  token?: string;
  user?: MfaLoginUser;
  mfa_enrolled?: boolean;
  recovery_codes?: string[];
}

export interface MfaSetupResponse {
  secret: string;
  otpauth_uri: string;
  qr_code: string;
  issuer?: string;
  account_name?: string;
  algorithm?: string;
  digits?: number;
  period?: number;
  message?: string;
}

export class MfaApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'MfaApiError';
    this.status = status;
    this.code = code;
  }
}

function getXsrfHeader(): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const match = document.cookie.match(/XSRF-TOKEN=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : undefined;
}

async function extractMfaError(res: Response): Promise<{ message: string; code?: string }> {
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      const data = await res.json();
      const code =
        typeof data?.error?.code === 'string'
          ? data.error.code
          : typeof data?.code === 'string'
            ? data.code
            : undefined;
      if (typeof data?.error === 'string' && data.error) return { message: data.error, code };
      if (typeof data?.error?.message === 'string' && data.error.message) {
        return { message: data.error.message, code };
      }
      if (typeof data?.message === 'string' && data.message) return { message: data.message, code };
      if (typeof data?.errors === 'object' && data.errors) {
        const first = Object.values(data.errors).flat().find((item) => typeof item === 'string');
        if (typeof first === 'string') return { message: first, code };
      }
      if (code) return { message: code, code };
    } catch {
      // fall through to status-based fallback
    }
  }
  if (res.status === 429) {
    return { message: 'Too many attempts. Please wait a moment and try again.' };
  }
  if (res.status === 422) return { message: 'Validation failed. Please check your input.' };
  if (res.status === 401) return { message: 'Authentication failed. Please try again.' };
  return { message: `Request failed (${res.status})` };
}

async function postPublicMfa<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  const xsrf = getXsrfHeader();
  if (xsrf) headers['X-XSRF-TOKEN'] = xsrf;

  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    credentials: 'include',
  });

  if (!res.ok) {
    const { message, code } = await extractMfaError(res);
    throw new MfaApiError(message, res.status, code);
  }

  return res.json() as Promise<T>;
}

export function verifyMfaChallenge(mfaToken: string, code: string): Promise<MfaLoginPayload> {
  return postPublicMfa<MfaLoginPayload>('/auth/mfa/verify', {
    mfa_token: mfaToken,
    code,
  });
}

export function verifyMfaRecoveryCode(
  mfaToken: string,
  recoveryCode: string
): Promise<MfaLoginPayload> {
  return postPublicMfa<MfaLoginPayload>('/auth/mfa/recovery-codes/use', {
    mfa_token: mfaToken,
    recovery_code: recoveryCode,
  });
}

export function setupMfaChallenge(mfaToken: string): Promise<MfaSetupResponse> {
  return postPublicMfa<MfaSetupResponse>('/auth/mfa/setup', {
    mfa_token: mfaToken,
  });
}

export function confirmMfaEnrollment(
  mfaToken: string,
  code: string
): Promise<MfaLoginPayload> {
  return postPublicMfa<MfaLoginPayload>('/auth/mfa/confirm', {
    mfa_token: mfaToken,
    code,
  });
}
