'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import type { MfaLoginPayload } from './mfa-api';
import {
  clearPendingMfaChallenge,
  getPendingMfaChallenge,
  sanitizeInternalRedirect,
  sanitizeLoginRedirect,
  savePendingMfaChallenge,
} from './mfa-challenge';

export interface User {
  id: string;
  name: string;
  email: string;
  company_name: string | null;
  company_phone: string | null;
  email_verified_at: string | null;
  onboarding_completed?: boolean;
  created_at?: string;
}

interface CompleteMfaLoginOptions {
  navigate?: boolean;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string, redirectTo?: string) => Promise<void>;
  completeMfaLogin: (payload: MfaLoginPayload, options?: CompleteMfaLoginOptions) => string;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
  fetchUser: (token?: string) => Promise<boolean>;
}

interface RegisterData {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  business_name: string;
  business_phone?: string;
  business_type: string;
  location: string;
  timezone: string;
  plan: string;
  billing_cycle: string;
  currency?: string;
  country?: string;
  referral_code?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://posapp.oakitsolutionsandsupplies.com/api/v1/client';

async function extractErrorMessage(res: Response): Promise<string> {
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      const data = await res.json();
      if (typeof data.error === 'string') return data.error;
      if (data.error?.message) return data.error.message;
      if (data.message) return data.message;
    } catch {}
  }
  if (res.status === 419) return 'Session expired. Please try again.';
  if (res.status === 401) return 'Invalid email or password.';
  if (res.status === 422) return 'Validation failed. Please check your input.';
  return `Login failed (${res.status})`;
}

// F-7: Consistent XSRF token extraction for auth calls
function getXsrfHeader(): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const match = document.cookie.match(/XSRF-TOKEN=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : undefined;
}

function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...extra,
  };
  const xsrf = getXsrfHeader();
  if (xsrf) headers['X-XSRF-TOKEN'] = xsrf;
  return headers;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();
  const mountedRef = useRef(false);

  const fetchUser = useCallback(async (authToken?: string): Promise<boolean> => {
    try {
      const headers: Record<string, string> = { 'Accept': 'application/json' };
      // Callers such as the onboarding wizard refresh the session without
      // passing a token; fall back to the stored Bearer token so /auth/me does
      // not 401 and clear the session.
      const resolvedToken =
        authToken || (typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null);
      if (resolvedToken) {
        headers['Authorization'] = `Bearer ${resolvedToken}`;
      }
      const res = await fetch(`${API_URL}/auth/me`, {
        headers,
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
        return true;
      } else {
        localStorage.removeItem('auth_token');
        setToken(null);
        setUser(null);
        return false;
      }
    } catch {
      localStorage.removeItem('auth_token');
      setToken(null);
      setUser(null);
      return false;
    }
  }, []);

  useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;

    // F-1: Token handoff from URL (email verification, post-registration)
    const urlParams = new URLSearchParams(window.location.search);
    const urlToken = urlParams.get('token');
    const redirectPath = sanitizeInternalRedirect(urlParams.get('redirect'), '/dashboard');

    if (urlToken) {
      localStorage.setItem('auth_token', urlToken);
      setToken(urlToken);
      // Clean URL (remove token from address bar)
      window.history.replaceState({}, '', window.location.pathname);
      fetchUser(urlToken)
        .then((ok) => {
          if (ok) {
            clearPendingMfaChallenge();
            router.push(redirectPath);
          }
          setIsLoading(false);
        })
        .catch(() => {
          router.push('/auth/login');
          setIsLoading(false);
        });
      return;
    }

    const storedToken = localStorage.getItem('auth_token');
    if (storedToken) {
      setToken(storedToken);
      fetchUser(storedToken).finally(() => setIsLoading(false));
    } else {
      // Try cookie-based auth
      fetchUser().finally(() => setIsLoading(false));
    }
  }, [fetchUser, router]);

  useEffect(() => {
    if (isLoading) return;
    if (pathname.startsWith('/auth')) return;
    if (!user && !token) {
      router.push('/auth/login');
    }
  }, [isLoading, user, token, pathname, router]);

  const completeMfaLogin = (payload: MfaLoginPayload, options: CompleteMfaLoginOptions = {}): string => {
    if (!payload || typeof payload.token !== 'string' || payload.token === '') {
      throw new Error('Sign-in could not be completed. Please try again.');
    }

    const pending = getPendingMfaChallenge();
    const redirectTo = sanitizeLoginRedirect(pending?.redirectTo);
    clearPendingMfaChallenge();
    localStorage.setItem('auth_token', payload.token);
    setToken(payload.token);
    setUser((payload.user as User | undefined) ?? null);

    if (options.navigate !== false) {
      router.replace(redirectTo);
    }
    return redirectTo;
  };

  const login = async (email: string, password: string, redirectTo = '/dashboard') => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      throw new Error(await extractErrorMessage(res));
    }

    const data = await res.json();

    if (data?.mfa_required || data?.mfa_enrollment_required) {
      if (typeof data.mfa_token !== 'string' || data.mfa_token === '') {
        throw new Error('MFA challenge could not be started. Please try again.');
      }
      const expiresInSeconds = Number(data.expires_in);
      const ttl = Number.isFinite(expiresInSeconds) && expiresInSeconds > 0 ? expiresInSeconds : 300;
      // Do not keep any previous session or write an undefined token while the
      // challenge is pending.
      localStorage.removeItem('auth_token');
      setToken(null);
      setUser(null);
      savePendingMfaChallenge({
        mfaToken: data.mfa_token,
        expiresAt: Date.now() + ttl * 1000,
        enrollmentRequired: Boolean(data.mfa_enrollment_required),
        redirectTo: sanitizeLoginRedirect(redirectTo),
      });
      router.push('/auth/mfa');
      return;
    }

    if (typeof data?.token !== 'string' || data.token === '') {
      throw new Error('Login response did not include an access token.');
    }

    localStorage.setItem('auth_token', data.token);
    setToken(data.token);
    setUser(data.user);
    clearPendingMfaChallenge();
    // Only internal dashboard paths — never an absolute URL from the query.
    router.push(sanitizeLoginRedirect(redirectTo));
  };

  const register = async (data: RegisterData) => {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      throw new Error(await extractErrorMessage(res));
    }

    const result = await res.json();
    if (result.token) {
      localStorage.setItem('auth_token', result.token);
      setToken(result.token);
      setUser(result.user);
      router.push('/dashboard');
    }
  };

  const logout = async () => {
    if (token) {
      await fetch(`${API_URL}/auth/logout`, {
        method: 'POST',
        headers: authHeaders({ 'Authorization': `Bearer ${token}` }),
      }).catch(() => {});
    }
    localStorage.removeItem('auth_token');
    clearPendingMfaChallenge();
    setToken(null);
    setUser(null);
    router.push('/auth/login');
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, completeMfaLogin, register, logout, isAuthenticated: !!user, fetchUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
