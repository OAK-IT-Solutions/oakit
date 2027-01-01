const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://posapp.oakitsolutionsandsupplies.com/api/v1/client';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('auth_token');
}

function getXsrfToken(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/XSRF-TOKEN=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function extractApiError(res: Response): Promise<{ message: string; code?: string }> {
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
    } catch {}
  }
  if (res.status === 419) return { message: 'Session expired. Please try again.' };
  if (res.status === 401) return { message: 'Unauthorized. Please log in again.' };
  if (res.status === 422) return { message: 'Validation failed. Please check your input.' };
  return { message: `API error: ${res.status}` };
}

export function getApiErrorInfo(
  error: unknown,
  fallbackMessage = 'Something went wrong. Please try again.'
): { message: string; status?: number; code?: string } {
  if (error && typeof error === 'object') {
    const candidate = error as { message?: unknown; status?: unknown; code?: unknown };
    return {
      message: typeof candidate.message === 'string' && candidate.message ? candidate.message : fallbackMessage,
      status: typeof candidate.status === 'number' ? candidate.status : undefined,
      code: typeof candidate.code === 'string' ? candidate.code : undefined,
    };
  }
  return { message: fallbackMessage };
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const xsrfToken = getXsrfToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (xsrfToken) {
    headers['X-XSRF-TOKEN'] = xsrfToken;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  // F-7: Global auth interceptor
  if (res.status === 401 || res.status === 419) {
    localStorage.removeItem('auth_token');
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/auth')) {
      const reason = res.status === 419 ? 'session_expired' : 'unauthorized';
      window.location.href = `/auth/login?reason=${reason}`;
    }
    throw new ApiError(
      res.status === 419 ? 'Session expired. Please log in again.' : 'Unauthorized. Please log in again.',
      res.status
    );
  }

  if (!res.ok) {
    const { message, code } = await extractApiError(res);
    throw new ApiError(message, res.status, code);
  }

  return res.json();
}

// Dashboard
export const getDashboard = () => apiFetch<any>('/dashboard');

// Subscriptions
export const getSubscriptions = () => apiFetch<any>('/subscriptions');
export const getSubscription = (id: string) => apiFetch<any>(`/subscriptions/${id}`);

// Services
export const getServices = () => apiFetch<any>('/services');
export const getSubscribedServices = () => apiFetch<any>('/services/subscribed');

// Tickets
export const getTickets = (params?: Record<string, string>) => {
  const query = params ? '?' + new URLSearchParams(params).toString() : '';
  return apiFetch<any>(`/tickets${query}`);
};
export const getTicket = (id: string) => apiFetch<any>(`/tickets/${id}`);
export const createTicket = (data: { subject: string; description: string; priority?: string; category?: string }) =>
  apiFetch<any>('/tickets', { method: 'POST', body: JSON.stringify(data) });
export const replyToTicket = (id: string, message: string) =>
  apiFetch<any>(`/tickets/${id}/reply`, { method: 'POST', body: JSON.stringify({ message }) });
export const closeTicket = (id: string) =>
  apiFetch<any>(`/tickets/${id}/close`, { method: 'POST' });
export const reopenTicket = (id: string) =>
  apiFetch<any>(`/tickets/${id}/reopen`, { method: 'POST' });

// Billing
export const getBilling = (params?: Record<string, string>) => {
  const query = params ? '?' + new URLSearchParams(params).toString() : '';
  return apiFetch<any>(`/billing${query}`);
};
export const getGatewayAvailability = () => apiFetch<any>('/billing/gateways');
export const checkout = (data: {
  subscription_id: string;
  billing_cycle: string;
  currency?: string;
  gateway?: 'paypal' | 'pesapal';
}) => apiFetch<any>('/billing/checkout', { method: 'POST', body: JSON.stringify(data) });
export const getInvoice = (transactionId: string) =>
  apiFetch<any>(`/billing/invoice/${transactionId}`);

// Subscriptions management
export const changePlan = (id: string, data: { plan_id: string; billing_cycle: string }) =>
  apiFetch<any>(`/subscriptions/${id}/change-plan`, { method: 'PUT', body: JSON.stringify(data) });
export const cancelSubscription = (id: string) =>
  apiFetch<any>(`/subscriptions/${id}/cancel`, { method: 'POST' });

// Desktop licences, downloads and device seats
export const getDesktopLicenses = () => apiFetch<any>('/desktop/licenses');
export const claimDesktopLicense = (licenseKey: string) =>
  apiFetch<any>('/desktop/licenses/claim', {
    method: 'POST',
    body: JSON.stringify({ license_key: licenseKey }),
  });
export const revealDesktopLicenseKey = (id: string) =>
  apiFetch<any>(`/desktop/licenses/${id}/key`);
export const deactivateDesktopLicense = (id: string) =>
  apiFetch<any>(`/desktop/licenses/${id}/deactivate`, { method: 'POST' });
export const getDesktopRenewUrl = (id: string) =>
  apiFetch<{ url: string; expires_in: number }>(`/desktop/licenses/${id}/renew-url`);
export const getDesktopDownloads = () => apiFetch<any>('/desktop/downloads');

// Plans (public)
export const getPlans = () => apiFetch<any>('/plans');

// Currency (public - no auth required)
export const detectCurrency = () => apiFetch<any>('/currency/detect');
export const getCurrencyPricing = (currency: string) =>
  apiFetch<any>(`/currency/pricing?currency=${encodeURIComponent(currency)}`);
export const getSupportedCurrencies = () => apiFetch<any>('/currency/supported');

// Profile
export const updateProfile = (data: { name?: string; company_name?: string; company_phone?: string }) =>
  apiFetch<any>('/auth/profile', { method: 'PUT', body: JSON.stringify(data) });
export const completeOnboarding = (data: {
  company_name?: string;
  currency?: string;
  country?: string;
  phone?: string | null;
  timezone?: string;
}) =>
  apiFetch<any>('/auth/onboarding-complete', { method: 'POST', body: JSON.stringify(data) });
export const changePassword = (data: { current_password: string; password: string; password_confirmation: string }) =>
  apiFetch<any>('/auth/change-password', { method: 'PUT', body: JSON.stringify(data) });

// Multi-factor authentication (authenticated client management)
export interface MfaStatus {
  surface: string;
  enabled: boolean;
  confirmed: boolean;
  pending_setup: boolean;
  privileged: boolean;
  mandatory: boolean;
  recovery_codes_remaining: number;
}

export interface MfaSetupData {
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

export interface MfaConfirmData {
  message?: string;
  confirmed: boolean;
  recovery_codes: string[];
}

export interface MfaRecoveryCodesData {
  message?: string;
  recovery_codes: string[];
}

export interface MfaDisableData {
  message?: string;
  enabled: boolean;
}

export const getMfaStatus = () => apiFetch<MfaStatus>('/auth/mfa/status');

export const setupMfa = () => apiFetch<MfaSetupData>('/auth/mfa/setup', { method: 'POST' });

export const confirmMfa = (code: string) =>
  apiFetch<MfaConfirmData>('/auth/mfa/confirm', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });

export const regenerateMfaRecoveryCodes = (current_password: string) =>
  apiFetch<MfaRecoveryCodesData>('/auth/mfa/recovery-codes', {
    method: 'POST',
    body: JSON.stringify({ current_password }),
  });

export const disableMfa = (current_password: string) =>
  apiFetch<MfaDisableData>('/auth/mfa/disable', {
    method: 'POST',
    body: JSON.stringify({ current_password }),
  });
