'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/features/auth/auth-provider';
import {
  updateProfile,
  completeOnboarding,
  detectCurrency,
  getSupportedCurrencies,
  getSubscriptions,
} from '@/lib/api';
import { setPersistedCurrency } from '@/lib/format';

const STEPS = ['company', 'currency', 'plan', 'ticket'] as const;
type StepId = (typeof STEPS)[number];

interface WizardData {
  company_name: string;
  currency: string;
  country: string;
  plan_id: string;
}

interface Props {
  onComplete: () => void;
}

export default function OnboardingWizard({ onComplete }: Props) {
  const { user, fetchUser } = useAuth();
  const [step, setStep] = useState(0);
  const [data, setData] = useState<WizardData>({
    company_name: user?.company_name || user?.name || '',
    currency: 'USD',
    country: '',
    plan_id: '',
  });
  const [currencyOptions, setCurrencyOptions] = useState<Record<string, { symbol: string; name: string; country: string }>>({});
  const [currentPlan, setCurrentPlan] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Load currency options, the user's active subscription and detected defaults
  useEffect(() => {
    let cancelled = false;

    getSupportedCurrencies()
      .then((curData) => {
        if (!cancelled && curData?.currencies) setCurrencyOptions(curData.currencies);
      })
      .catch(() => {});

    getSubscriptions()
      .then((subsData) => {
        if (cancelled) return;
        // Pre-select plan from active subscription
        const subs = Array.isArray(subsData) ? subsData : (subsData?.data || []);
        const active = subs.find((s: any) => s.status === 'active' || s.status === 'trialing');
        if (active?.plan?.id) {
          setCurrentPlan(active.plan);
          setData((prev) => ({ ...prev, plan_id: active.plan.id }));
        }
      })
      .catch(() => {});

    detectCurrency()
      .then((detected) => {
        if (cancelled) return;
        const currency =
          typeof detected?.currency === 'string' ? detected.currency.toUpperCase() : '';
        const countrySource = detected?.detected_country || detected?.currency_info?.country || '';
        const country =
          typeof countrySource === 'string' && countrySource.trim()
            ? countrySource.trim().toUpperCase().slice(0, 2)
            : '';
        setData((prev) => ({
          ...prev,
          currency: currency || prev.currency,
          country: prev.country || country,
          company_name: prev.company_name || user?.company_name || user?.name || '',
        }));
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
    // Only initialise defaults once per mounted wizard.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (patch: Partial<WizardData>) => {
    setData((prev) => ({ ...prev, ...patch }));
  };

  const handleNext = async () => {
    setError('');
    setLoading(true);
    try {
      // Persist company name if provided and different
      if (data.company_name && data.company_name !== user?.company_name) {
        await updateProfile({ company_name: data.company_name });
      }

      if (step === 1) {
        // Currency chosen — persist
        setPersistedCurrency(data.currency || 'USD');
      }

      if (step < STEPS.length - 1) {
        setStep(step + 1);
      } else {
        // Final step — mark onboarding complete
        await completeOnboarding({
          company_name: data.company_name,
          currency: data.currency,
          country: data.country,
        });
        await fetchUser();
        onComplete();
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    setLoading(true);
    completeOnboarding({ company_name: data.company_name, currency: data.currency, country: data.country })
      .catch(() => {})
      .finally(() => {
        fetchUser().finally(() => {
          setLoading(false);
          onComplete();
        });
      });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg space-y-6 rounded-xl border border-gray-800 bg-gray-900 p-8 shadow-2xl">
        {/* Progress */}
        <div className="flex gap-2">
          {STEPS.map((s, i) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full ${i <= step ? 'bg-blue-500' : 'bg-gray-700'}`}
            />
          ))}
        </div>

        <h2 className="text-xl font-bold text-white">
          {step === 0 && "Welcome! Let's set up your company"}
          {step === 1 && 'Select your currency'}
          {step === 2 && 'Your plan'}
          {step === 3 && 'Need a hand getting started? (optional)'}
        </h2>

        {error && (
          <div className="rounded-md bg-red-900/20 p-3 text-sm text-red-400">{error}</div>
        )}

        {/* Step: Company */}
        {step === 0 && (
          <div className="space-y-4">
            <label htmlFor="onboarding-company-name" className="block text-sm font-medium text-gray-300">Company Name</label>
            <input
              id="onboarding-company-name"
              value={data.company_name}
              onChange={(e) => update({ company_name: e.target.value })}
              className="flex h-10 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white placeholder-gray-500"
              placeholder="Your Company Ltd"
            />
            <p className="text-xs text-gray-500">
              Your company name is used on invoices and support tickets.
            </p>
          </div>
        )}

        {/* Step: Currency */}
        {step === 1 && (
          <div className="space-y-4">
            <label htmlFor="onboarding-currency" className="block text-sm font-medium text-gray-300">Currency</label>
            <select
              id="onboarding-currency"
              value={data.currency}
              onChange={(e) => {
                const code = e.target.value;
                update({
                  currency: code,
                  country: currencyOptions[code]?.country || data.country,
                });
              }}
              className="flex h-10 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white"
            >
              {Object.entries(currencyOptions).map(([code, info]) => (
                <option key={code} value={code}>
                  {info.symbol} {info.name} ({code})
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500">
              Prices will be shown in your preferred currency. You can change this later.
            </p>
            <label htmlFor="onboarding-country" className="block text-sm font-medium text-gray-300">Country</label>
            <input
              id="onboarding-country"
              value={data.country}
              onChange={(e) =>
                update({ country: e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2) })
              }
              maxLength={2}
              className="flex h-10 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white placeholder-gray-500"
              placeholder="e.g. UG"
            />
            <p className="text-xs text-gray-500">
              Two-letter country code, detected from your connection when available.
            </p>
          </div>
        )}

        {/* Step: Plan (informational — the plan was chosen at signup) */}
        {step === 2 && (
          <div className="space-y-3">
            {currentPlan ? (
              <div className="rounded-lg border border-blue-800/50 bg-blue-900/20 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-white">{currentPlan.name}</span>
                  <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-xs text-blue-300">
                    Current plan
                  </span>
                </div>
                <p className="mt-1 text-sm text-gray-400">
                  Your 3-day trial is running on this plan. You can upgrade, downgrade or change
                  billing cycle at any time.
                </p>
              </div>
            ) : (
              <p className="text-sm text-gray-400">
                You have not picked a paid plan yet. Choose one whenever you are ready.
              </p>
            )}
            <Link
              href="/dashboard/checkout"
              className="inline-block rounded-lg border border-gray-700 px-4 py-2 text-sm font-medium text-gray-200 hover:border-blue-500 hover:text-white"
            >
              {currentPlan ? 'Change plan' : 'Choose a plan'}
            </Link>
          </div>
        )}

        {/* Step: Ticket (optional) */}
        {step === 3 && (
          <div className="space-y-4">
            <p className="text-sm text-gray-400">
              If you need help setting up products, branches or your printer, our team can help.
              You can also skip this — support tickets can be created anytime from the dashboard.
            </p>
            <Link
              href="/dashboard/tickets"
              className="inline-block rounded-lg border border-gray-700 px-4 py-2 text-sm font-medium text-gray-200 hover:border-blue-500 hover:text-white"
            >
              Create a support ticket
            </Link>
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between pt-2">
          {step > 0 ? (
            <button
              onClick={() => setStep(step - 1)}
              className="text-sm text-gray-400 hover:text-gray-200"
            >
              Back
            </button>
          ) : (
            <div />
          )}
          <div className="flex gap-3">
            <button
              onClick={handleSkip}
              disabled={loading}
              className="text-sm text-gray-400 hover:text-gray-200 disabled:opacity-50"
            >
              {step === STEPS.length - 1 ? 'Skip' : 'Skip for now'}
            </button>
            <button
              onClick={handleNext}
              disabled={loading || (step === 0 && !data.company_name.trim())}
              className="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {loading ? 'Saving...' : step === STEPS.length - 1 ? 'Finish' : 'Continue'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
