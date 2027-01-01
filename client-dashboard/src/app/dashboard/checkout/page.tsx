'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/features/auth/auth-provider';
import {
  getPlans,
  getSubscriptions,
  getSupportedCurrencies,
  detectCurrency,
  getCurrencyPricing,
  checkout,
  changePlan,
  getGatewayAvailability,
} from '@/lib/api';
import {
  formatCurrencyAmount,
  getCurrencySymbol,
  getPersistedCurrency,
  setPersistedCurrency,
} from '@/lib/format';
import {
  DEFAULT_GATEWAY_AVAILABILITY,
  parseGatewayAvailability,
  type GatewayAvailability,
} from '@/lib/gateways';
import BankTransferBlock from '@/components/checkout/bank-transfer-block';
import PageContainer from '@/components/layout/page-container';

interface Plan {
  id: string;
  name: string;
  slug: string;
  description: string;
  price_monthly: string;
  price_yearly: string;
  currency?: string;
  currency_symbol?: string;
  savings_percent?: number | null;
  features: string[];
  is_popular: boolean;
}

interface CurrencyInfo {
  symbol: string;
  name: string;
  country: string;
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

function CheckoutContent() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const preselectedPlan = searchParams.get('plan') || '';

  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [currencies, setCurrencies] = useState<Record<string, CurrencyInfo>>({});
  const [currency, setCurrency] = useState('USD');
  const [currencyPricing, setCurrencyPricing] = useState<CurrencyPricingResponse | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [gateways, setGateways] = useState<GatewayAvailability>(DEFAULT_GATEWAY_AVAILABILITY);

  // Gateway availability (OAK-OPS-128). Defensive: if the endpoint fails or is
  // missing, keep the existing behavior so checkout does not break.
  useEffect(() => {
    getGatewayAvailability()
      .then((payload) => setGateways(parseGatewayAvailability(payload)))
      .catch(() => {
        /* keep default availability */
      });
  }, []);

  // Load subscriptions, plans, supported currencies
  useEffect(() => {
    Promise.all([
      getSubscriptions(),
      getPlans(),
      getSupportedCurrencies(),
      detectCurrency(),
    ])
      .then(([subsData, plansData, currencyData, detected]) => {
        const subs = subsData?.data || (Array.isArray(subsData) ? subsData : []);
        setSubscriptions(subs);
        setPlans(plansData || []);

        const currencyMap = currencyData?.currencies || {};
        setCurrencies(currencyMap);

        // Currency priority: persisted choice > detected > USD
        const persisted = getPersistedCurrency();
        const detectedCode = detected?.currency;
        const finalCurrency = persisted && currencyMap[persisted]
          ? persisted
          : (detectedCode && currencyMap[detectedCode] ? detectedCode : 'USD');
        setCurrency(finalCurrency);
        setPersistedCurrency(finalCurrency);
      })
      .catch(() => setError('Failed to load checkout data'))
      .finally(() => setLoading(false));
  }, []);

  // Fetch localized pricing whenever the selected currency changes.
  useEffect(() => {
    if (loading || !currency) return;
    let cancelled = false;
    getCurrencyPricing(currency)
      .then((data: any) => {
        if (!cancelled) setCurrencyPricing(data || null);
      })
      .catch(() => {
        if (!cancelled) setCurrencyPricing(null);
      });
    return () => {
      cancelled = true;
    };
  }, [currency, loading]);

  // Preselect plan: query param > existing subscription plan > first available
  useEffect(() => {
    if (!plans.length) return;
    const activeSub = subscriptions.find((s) => ['active', 'trialing'].includes(s.status));
    let match: Plan | undefined;

    if (preselectedPlan) {
      match = plans.find((p) => p.slug.includes(preselectedPlan) || p.id === preselectedPlan);
    }
    if (!match && activeSub?.plan) {
      match = plans.find((p) => p.id === activeSub.plan.id || p.name === activeSub.plan.name);
    }
    if (!match) {
      match = plans.find((p) => p.slug !== 'oakit-advanced');
    }
    if (match) setSelectedPlanId(match.id);
  }, [plans, subscriptions, preselectedPlan]);

  const selectedPlan = plans.find((p) => p.id === selectedPlanId);
  const price = selectedPlan
    ? parseFloat(billingCycle === 'yearly' ? selectedPlan.price_yearly : selectedPlan.price_monthly)
    : 0;
  const currencyInfo = currencies[currency];

  const pricingMatchesCurrency =
    !!currencyPricing &&
    (!currencyPricing.currency ||
      String(currencyPricing.currency).toUpperCase() === currency.toUpperCase());

  const resolvePlanPricing = (plan: Plan) => {
    const pricingPlans =
      pricingMatchesCurrency && Array.isArray(currencyPricing?.plans)
        ? currencyPricing!.plans!
        : [];
    const matched = pricingPlans.find(
      (entry) =>
        (entry.id != null && String(entry.id) === String(plan.id)) ||
        (entry.slug && entry.slug === plan.slug) ||
        (entry.name && entry.name.toLowerCase() === plan.name.toLowerCase()),
    );
    const planSideCurrency = plan.currency ? String(plan.currency).toUpperCase() : '';
    const matchedCurrency = matched?.currency ? String(matched.currency).toUpperCase() : '';
    const planCurrency = matchedCurrency || planSideCurrency || currency;
    const symbol =
      matched?.currency_symbol ||
      plan.currency_symbol ||
      (planCurrency === currency
        ? (pricingMatchesCurrency ? currencyPricing?.currency_symbol : '') ||
          currencyInfo?.symbol ||
          getCurrencySymbol(currency)
        : getCurrencySymbol(planCurrency));
    const monthlyBreakdown = matched?.pricing?.monthly;
    const yearlyBreakdown = matched?.pricing?.yearly;
    const monthlyRaw = parseFloat(plan.price_monthly);
    const yearlyRaw = parseFloat(plan.price_yearly);
    const monthlyFormatted =
      monthlyBreakdown?.formatted ||
      formatCurrencyAmount(monthlyRaw, planCurrency, symbol);
    const yearlyFormatted =
      yearlyBreakdown?.formatted ||
      formatCurrencyAmount(yearlyRaw, planCurrency, symbol);

    let monthlyBase = monthlyBreakdown?.usd;
    let yearlyBase = yearlyBreakdown?.usd;
    if (monthlyBase == null) {
      monthlyBase = monthlyBreakdown?.converted ?? monthlyRaw;
    }
    if (yearlyBase == null) {
      yearlyBase = yearlyBreakdown?.converted ?? yearlyRaw;
    }

    return {
      monthlyFormatted,
      yearlyFormatted,
      savingsPercent: computeSavingsPercent(monthlyBase, yearlyBase),
    };
  };

  const paypalAvailable = gateways.paypal;
  const pesapalAvailable = gateways.pesapal;
  const hasLiveGateway = paypalAvailable || pesapalAvailable;

  const selectedSubscription =
    subscriptions.find((s) => ['active', 'trialing'].includes(s.status)) ||
    subscriptions
      .filter((s) => s.status !== 'cancelled')
      .sort((a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime())[0];

  const quoteInvoiceNumber =
    selectedSubscription?.invoice_number ||
    selectedSubscription?.latest_invoice_number ||
    selectedSubscription?.metadata?.invoice_number ||
    null;
  const quoteTenantSlug =
    selectedSubscription?.tenant?.slug ||
    selectedSubscription?.tenant_slug ||
    (user as any)?.tenant?.slug ||
    (user as any)?.tenant_slug ||
    (user as any)?.workspace?.slug ||
    null;

  const selectedPricing = selectedPlan ? resolvePlanPricing(selectedPlan) : null;
  const selectedAmountFormatted = selectedPricing
    ? billingCycle === 'yearly'
      ? selectedPricing.yearlyFormatted
      : selectedPricing.monthlyFormatted
    : '';

  const handleCheckout = async (gateway: 'paypal' | 'pesapal' = 'paypal') => {
    if (!selectedPlan || !price) return;
    if (gateway === 'paypal' && !paypalAvailable) {
      setError('PayPal is currently unavailable. Please pay by bank transfer.');
      return;
    }
    if (gateway === 'pesapal' && !pesapalAvailable) {
      setError('Pesapal is currently unavailable. Please pay by bank transfer.');
      return;
    }
    setProcessing(true);
    setError('');

    try {
      // Checkout needs a subscription row. Prefer the active/trialing one, but
      // fall back to the most recent non-cancelled subscription so expired
      // accounts can resubscribe without support intervention.
      let subscription =
        subscriptions.find((s) => ['active', 'trialing'].includes(s.status)) ||
        subscriptions
          .filter((s) => s.status !== 'cancelled')
          .sort((a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime())[0];

      if (!subscription) {
        setError(
          'Your account has no subscription record yet. Please contact support and we will activate your plan.',
        );
        setProcessing(false);
        return;
      }

      // If the selected plan differs from the subscription's plan, change it first
      if (selectedPlan.id !== subscription.plan?.id) {
        await changePlan(subscription.id, {
          plan_id: selectedPlan.id,
          billing_cycle: billingCycle,
        });
        subscription = { ...subscription, plan: { ...subscription.plan, id: selectedPlan.id } };
      }

      const result = await checkout({
        subscription_id: subscription.id,
        billing_cycle: billingCycle,
        currency,
        ...(gateway === 'pesapal' ? { gateway } : {}),
      });

      if (result?.checkout_url) {
        window.location.href = result.checkout_url;
        return;
      }
      // No redirect URL — subscription processed directly
      setError('Payment processed. Check your subscriptions page.');
      setProcessing(false);
    } catch (err: any) {
      setError(err.message || 'Checkout failed. Please try again.');
      setProcessing(false);
    }
  };

  const handleCurrencyChange = (code: string) => {
    setCurrency(code);
    setPersistedCurrency(code);
  };

  if (loading) {
    return (
      <PageContainer pageTitle="Checkout" pageDescription="Loading...">
        <div className="animate-pulse h-64 rounded-lg bg-muted" />
      </PageContainer>
    );
  }

  return (
    <PageContainer pageTitle="Checkout" pageDescription="Select your plan and complete your subscription">
      <div className="mx-auto max-w-2xl space-y-6">
        {error && (
          <div className="rounded-md bg-red-900/20 p-3 text-sm text-red-400">{error}</div>
        )}

        {/* Currency selector */}
        <div className="flex items-center justify-between rounded-lg border bg-card p-4">
          <div>
            <p className="text-sm font-medium">Display currency</p>
            <p className="text-xs text-muted-foreground">
              {currencyInfo ? `${currencyInfo.name} (${currencyInfo.country})` : 'Prices shown in your selected currency'}
            </p>
          </div>
          <select
            value={currency}
            onChange={(e) => handleCurrencyChange(e.target.value)}
            className="rounded-md border bg-background px-3 py-2 text-sm"
          >
            {Object.entries(currencies).map(([code, info]) => (
              <option key={code} value={code}>
                {info.symbol} {info.name} ({code})
              </option>
            ))}
          </select>
        </div>

        {/* Plan selection */}
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Select Plan</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {plans
              .filter((p) => p.slug !== 'oakit-advanced')
              .map((plan) => {
                const planPricing = resolvePlanPricing(plan);
                const isSelected = selectedPlanId === plan.id;
                return (
                  <button
                    key={plan.id}
                    onClick={() => setSelectedPlanId(plan.id)}
                    className={`rounded-lg border p-4 text-left transition ${
                      isSelected
                        ? 'border-blue-500 bg-blue-500/5 ring-1 ring-blue-500'
                        : 'border-gray-700 hover:border-gray-500'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-medium">{plan.name}</h3>
                      {plan.is_popular && (
                        <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-xs text-blue-400">
                          Popular
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
                    <p className="mt-3 text-xl font-bold">
                      {planPricing.monthlyFormatted}
                      <span className="text-sm font-normal text-muted-foreground">/month</span>
                    </p>
                  </button>
                );
              })}
          </div>
        </div>

        {/* Billing cycle */}
        {selectedPlan && (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">Billing Cycle</h2>
            <div className="grid grid-cols-2 gap-3">
              {(['monthly', 'yearly'] as const).map((cycle) => {
                const planPricing = resolvePlanPricing(selectedPlan);
                const cycleFormatted =
                  cycle === 'yearly'
                    ? planPricing.yearlyFormatted
                    : planPricing.monthlyFormatted;
                const isSelected = billingCycle === cycle;
                return (
                  <button
                    key={cycle}
                    onClick={() => setBillingCycle(cycle)}
                    className={`rounded-lg border p-4 text-center transition ${
                      isSelected
                        ? 'border-blue-500 bg-blue-500/5 ring-1 ring-blue-500'
                        : 'border-gray-700 hover:border-gray-500'
                    }`}
                  >
                    <p className="font-medium capitalize">{cycle}</p>
                    <p className="mt-1 text-lg font-bold">{cycleFormatted}</p>
                    <p className="text-xs text-muted-foreground">
                      {cycle === 'yearly'
                        ? planPricing.savingsPercent != null
                          ? `Save ${formatSavingsPercent(planPricing.savingsPercent)}%`
                          : 'Billed annually'
                        : '/month'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Summary & CTA */}
        {selectedPlan && price > 0 && (
          <div className="space-y-4 rounded-lg border bg-card p-6">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Plan</span>
              <span className="font-medium">{selectedPlan.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Cycle</span>
              <span className="font-medium capitalize">{billingCycle}</span>
            </div>
            <div className="flex justify-between text-lg font-bold">
              <span>Total ({currency})</span>
              <span>{selectedAmountFormatted}</span>
            </div>
            {hasLiveGateway ? (
              <>
                <button
                  onClick={() => handleCheckout(paypalAvailable ? 'paypal' : 'pesapal')}
                  disabled={processing}
                  className="w-full rounded-lg bg-blue-600 py-3 font-medium text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  {processing ? 'Processing...' : 'Subscribe Now'}
                </button>
                <p className="text-center text-xs text-muted-foreground">
                  Secure checkout via {paypalAvailable ? 'PayPal' : 'Pesapal'}. You can
                  change or cancel your plan anytime.
                </p>
              </>
            ) : (
              <BankTransferBlock
                amountFormatted={selectedAmountFormatted}
                currency={currency}
                invoiceNumber={quoteInvoiceNumber}
                tenantSlug={quoteTenantSlug}
              />
            )}
          </div>
        )}

        {!selectedPlanId && (
          <p className="text-center text-muted-foreground">Select a plan above to continue.</p>
        )}
      </div>
    </PageContainer>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense>
      <CheckoutContent />
    </Suspense>
  );
}
