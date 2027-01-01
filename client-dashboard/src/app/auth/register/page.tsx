'use client';

import { useState, useEffect, Suspense } from 'react';
import { useAuth } from '@/features/auth/auth-provider';
import { getPlans, detectCurrency, getSupportedCurrencies, getCurrencyPricing } from '@/lib/api';
import { formatCurrencyAmount, getCurrencySymbol } from '@/lib/format';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

interface CurrencyOption {
  code: string;
  symbol: string;
  name: string;
}

interface PriceBreakdown {
  usd?: number;
  converted?: number;
  rate?: number;
  formatted?: string;
}

interface CurrencyPricingPlan {
  id?: string;
  name?: string;
  slug?: string;
  currency?: string;
  currency_symbol?: string;
  currency_name?: string;
  pricing?: {
    monthly?: PriceBreakdown;
    yearly?: PriceBreakdown;
  };
}

interface CurrencyPricingResponse {
  currency?: string;
  currency_symbol?: string;
  plans?: CurrencyPricingPlan[];
}

const DEFAULT_CURRENCIES: CurrencyOption[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'UGX', symbol: 'USh', name: 'Ugandan Shilling' },
  { code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling' },
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
];

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function findPlanPricing(
  plans: CurrencyPricingPlan[],
  plan: any,
): CurrencyPricingPlan | undefined {
  const planId = plan?.id != null ? String(plan.id) : '';
  const planSlug = plan?.slug ? String(plan.slug) : '';
  const planName = plan?.name ? String(plan.name).toLowerCase() : '';
  return plans.find((entry) => {
    if (planId && entry.id != null && String(entry.id) === planId) return true;
    if (planSlug && entry.slug && String(entry.slug) === planSlug) return true;
    if (planName && entry.name && String(entry.name).toLowerCase() === planName) {
      return true;
    }
    return false;
  });
}

function computeSavingsPercent(
  monthly: number | null,
  yearly: number | null,
): number | null {
  if (monthly == null || yearly == null || monthly <= 0 || yearly <= 0) {
    return null;
  }
  const pct = (1 - yearly / (monthly * 12)) * 100;
  if (!Number.isFinite(pct) || pct <= 0) return null;
  return Math.round(pct * 10) / 10;
}

function formatSavingsPercent(percent: number): string {
  return Number.isInteger(percent) ? String(percent) : percent.toFixed(1);
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterContent />
    </Suspense>
  );
}

function RegisterContent() {
  const { register } = useAuth();
  const searchParams = useSearchParams();
  const initialPlan = searchParams.get('plan') || '';
  const [verifySent, setVerifySent] = useState(searchParams.get('step') === 'verify-sent');
  const [verifyEmail, setVerifyEmail] = useState(searchParams.get('email') || '');

  const [plans, setPlans] = useState<any[]>([]);
  const [currencies, setCurrencies] = useState<CurrencyOption[]>(DEFAULT_CURRENCIES);
  const [detectedCurrency, setDetectedCurrency] = useState<{
    code?: string;
    symbol?: string;
  }>({});
  const [currencyPricingState, setCurrencyPricingState] = useState<{
    currency: string;
    data: CurrencyPricingResponse | null;
  } | null>(null);
  const [currencyReady, setCurrencyReady] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
    business_name: '',
    business_phone: '',
    business_type: 'bar_restaurant',
    location: '',
    timezone: 'Africa/Nairobi',
    plan: initialPlan,
    billing_cycle: 'monthly',
    currency: 'USD',
    country: '',
    referral_code: '',
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getPlans()
      .then((data: any) => {
        if (cancelled) return;
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.plans)
            ? data.plans
            : [];
        setPlans(list);
        // Auto-select plan from URL param
        if (initialPlan && list.length) {
          const match = list.find(
            (p: any) =>
              p.slug?.includes(initialPlan) ||
              p.name?.toLowerCase().includes(initialPlan),
          );
          if (match) {
            setForm((prev) => ({
              ...prev,
              plan: match.slug || String(match.name || '').toLowerCase(),
            }));
          }
        }
      })
      .catch(() => {});

    getSupportedCurrencies()
      .then((res: any) => {
        if (cancelled) return;
        const entries = Object.entries(res?.currencies || {});
        const list = entries
          .map(([code, info]: [string, any]) => ({
            code: code.toUpperCase(),
            symbol: info?.symbol || code,
            name: info?.name || code,
          }))
          .filter((item) => item.code);
        if (list.length) {
          list.sort((a, b) => {
            if (a.code === 'USD') return -1;
            if (b.code === 'USD') return 1;
            return a.code.localeCompare(b.code);
          });
          setCurrencies(list);
        }
      })
      .catch(() => {});

    // Detect currency
    detectCurrency()
      .then((data: any) => {
        if (cancelled) return;
        if (data?.currency) {
          const code = String(data.currency).toUpperCase();
          const symbol = data.currency_info?.symbol || '';
          setDetectedCurrency({ code, symbol });
          setForm((prev) => ({
            ...prev,
            currency: code,
            country:
              prev.country ||
              data.currency_info?.country ||
              data.detected_country ||
              '',
          }));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setCurrencyReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [initialPlan]);

  // Keep pricing in sync whenever the currency changes.
  useEffect(() => {
    if (!currencyReady || !form.currency) return;
    const requestedCurrency = form.currency.toUpperCase();
    let cancelled = false;

    getCurrencyPricing(requestedCurrency)
      .then((data: any) => {
        if (cancelled) return;
        setCurrencyPricingState({
          currency: requestedCurrency,
          data: data || null,
        });
      })
      .catch(() => {
        if (cancelled) return;
        setCurrencyPricingState({ currency: requestedCurrency, data: null });
      });

    return () => {
      cancelled = true;
    };
  }, [form.currency, currencyReady]);

  const currencyPricing =
    currencyPricingState &&
    currencyPricingState.currency === (form.currency || 'USD').toUpperCase()
      ? currencyPricingState.data
      : null;

  const update = (field: string, value: string) => setForm((prev) => ({ ...prev, [field]: value }));

  const symbolForCurrency = (code: string): string => {
    const upper = (code || 'USD').toUpperCase();
    if (
      currencyPricing &&
      (!currencyPricing.currency ||
        String(currencyPricing.currency).toUpperCase() === upper)
    ) {
      const planSymbol = currencyPricing.plans?.find((p) => p.currency_symbol)
        ?.currency_symbol;
      if (currencyPricing.currency_symbol || planSymbol) {
        return currencyPricing.currency_symbol || planSymbol || '';
      }
    }
    if (detectedCurrency.code?.toUpperCase() === upper && detectedCurrency.symbol) {
      return detectedCurrency.symbol;
    }
    const fromList = currencies.find((c) => c.code.toUpperCase() === upper);
    if (fromList?.symbol) return fromList.symbol;
    return getCurrencySymbol(upper);
  };

  const resolvePlanPricing = (plan: any) => {
    const selectedCurrency = (form.currency || 'USD').toUpperCase();
    const pricingMatchesCurrency =
      !!currencyPricing &&
      (!currencyPricing.currency ||
        String(currencyPricing.currency).toUpperCase() === selectedCurrency);
    const pricingPlans =
      pricingMatchesCurrency && Array.isArray(currencyPricing?.plans)
        ? currencyPricing!.plans!
        : [];
    const matched = findPlanPricing(pricingPlans, plan);

    const planSideCurrency = plan?.currency ? String(plan.currency).toUpperCase() : '';
    const matchedCurrency = matched?.currency ? String(matched.currency).toUpperCase() : '';
    const planCurrency = matchedCurrency || planSideCurrency || selectedCurrency;
    const symbol =
      matched?.currency_symbol ||
      (planSideCurrency && plan?.currency_symbol
        ? plan.currency_symbol
        : '') ||
      (planCurrency === selectedCurrency
        ? (pricingMatchesCurrency ? currencyPricing?.currency_symbol : '') ||
          symbolForCurrency(selectedCurrency)
        : getCurrencySymbol(planCurrency));

    const monthlyBreakdown = matched?.pricing?.monthly;
    const yearlyBreakdown = matched?.pricing?.yearly;

    const monthlyRaw = toNumber(plan?.price_monthly) ?? 0;
    const yearlyRaw = toNumber(plan?.price_yearly) ?? 0;

    const monthlyFormatted =
      monthlyBreakdown?.formatted ||
      formatCurrencyAmount(monthlyRaw, planCurrency, symbol);
    const yearlyFormatted =
      yearlyBreakdown?.formatted ||
      formatCurrencyAmount(yearlyRaw, planCurrency, symbol);

    let monthlyBase =
      toNumber(monthlyBreakdown?.usd) ?? toNumber(plan?.price_monthly_usd);
    let yearlyBase =
      toNumber(yearlyBreakdown?.usd) ?? toNumber(plan?.price_yearly_usd);
    if (monthlyBase == null) {
      monthlyBase = toNumber(monthlyBreakdown?.converted) ?? monthlyRaw;
    }
    if (yearlyBase == null) {
      yearlyBase = toNumber(yearlyBreakdown?.converted) ?? yearlyRaw;
    }

    return {
      monthlyFormatted,
      yearlyFormatted,
      monthlyRaw,
      yearlyRaw,
      savingsPercent: computeSavingsPercent(monthlyBase, yearlyBase),
      symbol,
    };
  };

  const availablePlans = plans.filter(
    (p: any) => p && p.is_active !== false && p.slug !== 'oakit-advanced',
  );
  const planValue = (p: any) => p?.slug || String(p?.name || '').toLowerCase();
  const selectedPlan = availablePlans.find((p: any) => planValue(p) === form.plan);
  const selectedPricing = selectedPlan ? resolvePlanPricing(selectedPlan) : null;
  const annualSavingsPercent =
    selectedPricing?.savingsPercent ??
    (() => {
      const values = availablePlans
        .map((p: any) => resolvePlanPricing(p).savingsPercent)
        .filter((value): value is number => value != null);
      if (
        values.length > 0 &&
        values.every((value) => value === values[0])
      ) {
        return values[0];
      }
      return null;
    })();
  const trialDays =
    plans.find((p: any) => Number(p?.trial_days) > 0)?.trial_days ?? 3;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.password_confirmation) {
      setError('Passwords do not match');
      return;
    }
    setIsLoading(true);
    try {
      // Map plan slug to the plan value the backend expects
      const submitData = {
        ...form,
        plan: form.plan || undefined,
        billing_cycle: form.billing_cycle || undefined,
      };
      await register(submitData);
      // The API deliberately returns no auth token: the account must confirm
      // its email first. Show the confirmation state instead of going silent.
      setVerifyEmail(form.email);
      setVerifySent(true);
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  // The marketing site hands off to /auth/register?step=verify-sent&email=…
  // after creating an account, so show a confirmation instead of a blank form.
  if (verifySent) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-950 p-4">
        <div className="w-full max-w-lg space-y-6 text-center">
          <div className="rounded-lg border border-gray-800 bg-gray-900 p-8 shadow-sm">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-900/30 text-2xl">
              ✉️
            </div>
            <h1 className="text-2xl font-bold text-white">Check your email</h1>
            <p className="mt-3 text-gray-400">
              We sent a verification link
              {verifyEmail ? <> to <strong className="text-white">{verifyEmail}</strong></> : null}.
              Open it to activate your account, then sign in.
            </p>
            <p className="mt-2 text-sm text-gray-500">
              Didn&apos;t get it? Check spam, or sign in and request a new link.
            </p>
            <Link
              href="/auth/login"
              className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-blue-500"
            >
              Go to sign in
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-950 p-4">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white">OAK IT Solutions</h1>
          <p className="mt-2 text-gray-400">Create your merchant account</p>
          <p className="text-sm font-semibold text-green-400">
            Start your {trialDays}-day free trial. No credit card required.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-gray-800 bg-gray-900 p-6 shadow-sm">
          {error && (
            <div className="rounded-md bg-red-900/20 p-3 text-sm text-red-400">{error}</div>
          )}

          {/* Account */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300" htmlFor="name">Full Name *</label>
            <input id="name" type="text" value={form.name} onChange={(e) => update('name', e.target.value)}
              required className="flex h-10 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white" placeholder="John Doe" />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300" htmlFor="email">Email *</label>
            <input id="email" type="email" value={form.email} onChange={(e) => update('email', e.target.value)}
              required className="flex h-10 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white" placeholder="you@company.com" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300" htmlFor="password">Password *</label>
              <input id="password" type="password" value={form.password} onChange={(e) => update('password', e.target.value)}
                required minLength={8} className="flex h-10 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300" htmlFor="password_confirmation">Confirm *</label>
              <input id="password_confirmation" type="password" value={form.password_confirmation} onChange={(e) => update('password_confirmation', e.target.value)}
                required className="flex h-10 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white" />
            </div>
          </div>

          {/* Business */}
          <hr className="border-gray-800" />
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Business Details</p>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300" htmlFor="business_name">Business Name *</label>
            <input id="business_name" type="text" value={form.business_name} onChange={(e) => update('business_name', e.target.value)}
              required className="flex h-10 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white" placeholder="My Business Ltd" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300" htmlFor="business_phone">Business Phone</label>
              <input id="business_phone" type="tel" value={form.business_phone || ''} onChange={(e) => update('business_phone', e.target.value)}
                className="flex h-10 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white" placeholder="+256 700 000 000" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300" htmlFor="business_type">Business Type *</label>
              <select id="business_type" value={form.business_type} onChange={(e) => update('business_type', e.target.value)}
                className="flex h-10 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white">
                <option value="bar_restaurant">Bar / Restaurant</option>
                <option value="retail">Retail</option>
                <option value="service">Service</option>
                <option value="pharmacy">Pharmacy</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300" htmlFor="location">Location *</label>
            <input id="location" type="text" value={form.location} onChange={(e) => update('location', e.target.value)}
              required className="flex h-10 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white" placeholder="Kampala, Uganda" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300" htmlFor="timezone">Timezone *</label>
              <select id="timezone" value={form.timezone} onChange={(e) => update('timezone', e.target.value)}
                className="flex h-10 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white">
                <option value="Africa/Nairobi">East Africa (EAT)</option>
                <option value="Africa/Lagos">West Africa (WAT)</option>
                <option value="Africa/Johannesburg">South Africa (SAST)</option>
                <option value="Africa/Cairo">Egypt (EET)</option>
                <option value="Europe/London">UK (GMT)</option>
                <option value="America/New_York">US Eastern</option>
                <option value="America/Chicago">US Central</option>
                <option value="America/Los_Angeles">US Pacific</option>
                <option value="Asia/Dubai">Dubai (GST)</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300" htmlFor="currency">Currency *</label>
              <select id="currency" value={form.currency} onChange={(e) => update('currency', e.target.value)}
                className="flex h-10 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white">
                {currencies.map((currency) => (
                  <option key={currency.code} value={currency.code}>
                    {currency.code} ({currency.symbol})
                  </option>
                ))}
                {!currencies.some((currency) => currency.code === form.currency) && (
                  <option value={form.currency}>
                    {form.currency} ({symbolForCurrency(form.currency)})
                  </option>
                )}
              </select>
            </div>
          </div>

          {/* Plan & Billing */}
          <hr className="border-gray-800" />
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Plan & Billing</p>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300" htmlFor="plan">Plan *</label>
            <select id="plan" value={form.plan} onChange={(e) => update('plan', e.target.value)}
              className="flex h-10 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white">
              <option value="">Choose a plan...</option>
              {availablePlans.map((p: any) => {
                const pricing = resolvePlanPricing(p);
                return (
                  <option key={p.id} value={planValue(p)}>
                    {p.name} — {pricing.monthlyFormatted}/month
                  </option>
                );
              })}
            </select>
          </div>

          {/* Plan cards */}
          {availablePlans.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {availablePlans.map((p: any) => {
                const pricing = resolvePlanPricing(p);
                const value = planValue(p);
                const isSelected = form.plan === value;
                return (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => update('plan', value)}
                    aria-pressed={isSelected}
                    className={`rounded-lg border p-3 text-left transition ${
                      isSelected
                        ? 'border-blue-500 bg-blue-900/20'
                        : 'border-gray-700 bg-gray-800/50 hover:border-gray-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-white">{p.name}</span>
                      {pricing.savingsPercent != null && (
                        <span className="rounded-full bg-green-900/40 px-2 py-0.5 text-xs font-semibold text-green-400">
                          Save {formatSavingsPercent(pricing.savingsPercent)}%
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-lg font-bold text-blue-400">
                      {pricing.monthlyFormatted}
                      <span className="text-xs font-normal text-gray-400">/month</span>
                    </p>
                    <p className="text-xs text-gray-400">
                      {pricing.yearlyFormatted}
                      <span className="text-gray-500">/year</span>
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {/* Selected plan summary */}
          {form.plan && selectedPlan && selectedPricing && (() => {
            const selected = selectedPlan;
            const pricing = selectedPricing;
            return (
              <div key="plan-summary" className="space-y-3 rounded-lg border border-blue-800/50 bg-blue-900/20 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-white">{selected.name}</h3>
                  <span className="text-lg font-bold text-blue-400">
                    {pricing.monthlyFormatted}/month
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span>{pricing.yearlyFormatted}/year</span>
                  {pricing.savingsPercent != null && (
                    <span className="font-semibold text-green-400">
                      Save {formatSavingsPercent(pricing.savingsPercent)}%
                    </span>
                  )}
                </div>
                {selected.features && selected.features.length > 0 && (
                  <ul className="space-y-1">
                    {selected.features.map((f: string, i: number) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-gray-300">
                        <span className="text-green-400">✓</span> {f}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="text-xs text-gray-500">
                  {selected.max_branches} branch(es), {selected.max_users_per_branch} users/branch
                </p>
              </div>
            );
          })()}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300" htmlFor="billing_cycle">Billing Cycle *</label>
              <select id="billing_cycle" value={form.billing_cycle} onChange={(e) => update('billing_cycle', e.target.value)}
                className="flex h-10 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white">
                <option value="monthly">Monthly</option>
                <option value="annual">
                  Annual{annualSavingsPercent != null
                    ? ` (save ${formatSavingsPercent(annualSavingsPercent)}%)`
                    : ''}
                </option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300" htmlFor="referral_code">Referral Code</label>
              <input id="referral_code" type="text" value={form.referral_code} onChange={(e) => update('referral_code', e.target.value)}
                className="flex h-10 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white" placeholder="Optional" />
            </div>
          </div>

          <p className="text-center text-xs text-gray-500">
            By creating an account, you agree to our{' '}
            <a
              href="https://oakitsolutionsandsupplies.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:underline"
            >
              Privacy Policy
            </a>
            .
          </p>

          <button type="submit" disabled={isLoading || !form.plan}
            className="mt-4 w-full rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50">
            {isLoading ? 'Creating Account...' : 'Create Account'}
          </button>

          <p className="text-center text-sm text-gray-400">
            Already have an account? <Link href="/auth/login" className="text-blue-400 hover:underline">Sign in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
