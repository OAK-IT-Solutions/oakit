'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { safeFormatDate } from '@/lib/format';
import {
  claimDesktopLicense,
  deactivateDesktopLicense,
  getDesktopDownloads,
  getDesktopLicenses,
  getDesktopRenewUrl,
  revealDesktopLicenseKey,
} from '@/lib/api';

const POSAPP_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'https://posapp.oakitsolutionsandsupplies.com/api/v1/client'
).replace(/\/api\/v1\/client\/?$/, '');

const LICENCE_CHECKOUT = `${POSAPP_URL}/desktop/checkout?type=licence`;

interface DesktopLicense {
  id: string;
  business_name: string;
  plan: string;
  status: string;
  key_preview: string;
  activated_at: string | null;
  purchased_at: string | null;
  updates_until: string | null;
  updates_active: boolean;
  license_valid: boolean;
  device_bound: boolean;
  device_preview: string | null;
}

interface DownloadPlatform {
  name: string;
  format: string;
  url: string | null;
  size: number | null;
  available: boolean;
  locked: boolean;
}

interface DownloadProduct {
  id: string;
  name: string;
  tagline: string;
  access: 'free' | 'licensed';
  entitled: boolean;
  requires_license: boolean;
  price: number | null;
  currency: string;
  latest_version: string | null;
  release_notes: string | null;
  published_at: string | null;
  platforms: Record<string, DownloadPlatform>;
  features: string[];
}

function statusClasses(license: DesktopLicense): string {
  if (license.status === 'active') return 'bg-green-100 text-green-700';
  if (license.status === 'pending') return 'bg-amber-100 text-amber-700';
  return 'bg-muted text-muted-foreground';
}

function formatSize(bytes: number | null): string {
  if (!bytes) return '';
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function DesktopPage() {
  const [licenses, setLicenses] = useState<DesktopLicense[]>([]);
  const [products, setProducts] = useState<DownloadProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [renewingId, setRenewingId] = useState<string | null>(null);
  const [claimKey, setClaimKey] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState('');

  const load = useCallback(async () => {
    const [licensesResult, downloadsResult] = await Promise.allSettled([
      getDesktopLicenses(),
      getDesktopDownloads(),
    ]);

    if (licensesResult.status === 'fulfilled') {
      setLicenses(licensesResult.value?.licenses ?? []);
    } else {
      setError((licensesResult.reason as Error)?.message || 'Failed to load your licences.');
    }

    if (downloadsResult.status === 'fulfilled') {
      setProducts(Object.values(downloadsResult.value?.products ?? {}));
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const activeLicense = useMemo(
    () => licenses.find((license) => license.license_valid) ?? licenses[0] ?? null,
    [licenses],
  );

  async function revealKey(license: DesktopLicense) {
    setBusyId(license.id);
    setError('');
    try {
      const data = await revealDesktopLicenseKey(license.id);
      setRevealed((current) => ({ ...current, [license.id]: data.license_key }));
      try {
        await navigator.clipboard.writeText(data.license_key);
        setSuccess('Licence key copied to the clipboard.');
        setTimeout(() => setSuccess(''), 4000);
      } catch {
        // Clipboard may be blocked; the key stays visible for manual copy.
      }
    } catch (err: any) {
      setError(err?.message || 'Could not reveal the licence key.');
    } finally {
      setBusyId(null);
    }
  }

  async function deactivate(license: DesktopLicense) {
    const label = license.device_preview ? `device ${license.device_preview}` : 'the current device';
    if (!window.confirm(`Release ${label} so this licence can be activated elsewhere?`)) return;

    setBusyId(license.id);
    setError('');
    try {
      await deactivateDesktopLicense(license.id);
      setSuccess('Device released. You can activate this licence on another machine.');
      setTimeout(() => setSuccess(''), 4000);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Could not release the device.');
    } finally {
      setBusyId(null);
    }
  }

  async function renew(license: DesktopLicense) {
    setRenewingId(license.id);
    setError('');
    try {
      // Signed, short-lived link: the checkout prefills the key server-side.
      const { url } = await getDesktopRenewUrl(license.id);
      window.location.assign(url);
    } catch (err: any) {
      setError(err?.message || 'Could not open the renewal checkout.');
      setRenewingId(null);
    }
  }

  async function claim(e: React.FormEvent) {
    e.preventDefault();
    if (!claimKey.trim()) return;

    setClaiming(true);
    setClaimError('');
    try {
      await claimDesktopLicense(claimKey.trim());
      setClaimKey('');
      setSuccess('Licence linked to your account.');
      setTimeout(() => setSuccess(''), 4000);
      await load();
    } catch (err: any) {
      setClaimError(err?.message || 'Could not link that licence.');
    } finally {
      setClaiming(false);
    }
  }

  if (loading) {
    return (
      <PageContainer pageTitle="Downloads & Licences" pageDescription="Loading your apps and licences...">
        <div className="animate-pulse space-y-4">
          <div className="h-40 rounded-lg bg-muted" />
          <div className="h-32 rounded-lg bg-muted" />
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer
      pageTitle="Downloads & Licences"
      pageDescription="Desktop and mobile apps, licence keys and updates — all in one place"
    >
      <div className="space-y-6">
        {error && (
          <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
        )}
        {success && (
          <div className="rounded-md bg-green-100 p-3 text-sm text-green-800">{success}</div>
        )}

        {/* Licences */}
        {licenses.length === 0 ? (
          <div className="rounded-lg border bg-card p-10 text-center shadow-sm">
            <h3 className="text-lg font-semibold">No desktop licence yet</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              ClassicPOS Desktop is a one-time $150 licence with a full offline POS. Bought one
              before creating an account? Link it with the key from your purchase email.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <a
                href={LICENCE_CHECKOUT}
                className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                Buy a licence — $150
              </a>
              <a
                href="#link-licence"
                className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted"
              >
                I already have a key
              </a>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {licenses.map((license) => (
              <div key={license.id} className="rounded-lg border bg-card p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-semibold">{license.business_name}</h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusClasses(license)}`}
                      >
                        {license.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {license.plan} · purchased {safeFormatDate(license.purchased_at)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">Updates</p>
                    <p
                      className={`text-sm font-semibold ${license.updates_active ? 'text-green-600' : 'text-amber-600'}`}
                    >
                      {license.updates_active ? 'Active' : 'Not active'}
                    </p>
                    {license.updates_until && (
                      <p className="text-xs text-muted-foreground">
                        until {safeFormatDate(license.updates_until)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-md bg-muted/50 p-3">
                    <p className="text-xs text-muted-foreground">Licence key</p>
                    <p className="mt-1 break-all font-mono text-sm">
                      {revealed[license.id] || license.key_preview}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => revealKey(license)}
                        disabled={busyId === license.id || license.status === 'pending'}
                        className="rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted disabled:opacity-50"
                      >
                        {revealed[license.id] ? 'Copy again' : 'Reveal & copy'}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-md bg-muted/50 p-3">
                    <p className="text-xs text-muted-foreground">Device</p>
                    <p className="mt-1 text-sm">
                      {license.device_bound
                        ? `Activated on ${license.device_preview}`
                        : 'Not activated on a device yet'}
                    </p>
                    {license.device_bound && (
                      <button
                        type="button"
                        onClick={() => deactivate(license)}
                        disabled={busyId === license.id}
                        className="mt-2 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted disabled:opacity-50"
                      >
                        Release device
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => renew(license)}
                    disabled={renewingId === license.id}
                    className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
                  >
                    {renewingId === license.id ? 'Opening checkout…' : 'Renew updates — $250/year'}
                  </button>
                  <button
                    type="button"
                    onClick={load}
                    className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted"
                  >
                    Refresh
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Link an existing licence */}
        <div id="link-licence" className="rounded-lg border bg-card p-5 shadow-sm">
          <h3 className="text-lg font-semibold">Link an existing licence</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Paste the full key from your purchase email. It must belong to this account&apos;s email
            address.
          </p>
          <form onSubmit={claim} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              value={claimKey}
              onChange={(event) => setClaimKey(event.target.value)}
              placeholder="CPPOS-XXXX-XXXX-XXXX-XXXX…"
              className="flex-1 rounded-md border bg-transparent px-3 py-2 font-mono text-sm"
            />
            <button
              type="submit"
              disabled={claiming || !claimKey.trim()}
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {claiming ? 'Linking…' : 'Link licence'}
            </button>
          </form>
          {claimError && <p className="mt-2 text-sm text-destructive">{claimError}</p>}
        </div>

        {/* Downloads */}
        {products.length > 0 && (
          <div>
            <h3 className="mb-3 text-lg font-semibold">Downloads</h3>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <div key={product.id} className="flex flex-col rounded-lg border bg-card p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-semibold">{product.name}</h4>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        product.access === 'licensed'
                          ? product.entitled
                            ? 'bg-green-100 text-green-700'
                            : 'bg-amber-100 text-amber-700'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {product.access === 'licensed'
                        ? product.entitled
                          ? 'Licensed'
                          : 'Licence required'
                        : 'Free'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{product.tagline}</p>
                  {product.latest_version && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Latest v{product.latest_version}
                      {product.published_at ? ` · ${safeFormatDate(product.published_at)}` : ''}
                    </p>
                  )}

                  <div className="mt-3 space-y-2">
                    {Object.entries(product.platforms).map(([key, platform]) => (
                      <div key={key} className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm">{platform.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {platform.format}
                            {platform.size ? ` · ${formatSize(platform.size)}` : ''}
                          </p>
                        </div>
                        {platform.url ? (
                          <a
                            href={platform.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted"
                          >
                            Download
                          </a>
                        ) : (
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {platform.locked ? 'Locked' : 'Unavailable'}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  {product.requires_license && (
                    <a
                      href={LICENCE_CHECKOUT}
                      className="mt-4 rounded-md bg-primary px-3 py-2 text-center text-sm font-medium text-primary-foreground hover:opacity-90"
                    >
                      Buy licence — ${product.price ?? 150}
                    </a>
                  )}

                  {product.release_notes && (
                    <p className="mt-3 line-clamp-4 text-xs text-muted-foreground">
                      {product.release_notes.replace(/[#*_`>-]/g, ' ').replace(/\s+/g, ' ').trim()}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeLicense && (
          <p className="text-xs text-muted-foreground">
            Manage devices and renewals any time from this page. The desktop licence itself is
            perpetual — annual updates are optional.
          </p>
        )}
      </div>
    </PageContainer>
  );
}
