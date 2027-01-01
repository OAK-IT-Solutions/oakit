export interface TimezoneOption {
  value: string;
  label: string;
}

export interface TimezoneGroup {
  region: string;
  options: TimezoneOption[];
}

/**
 * Friendly, grouped timezone choices for the onboarding wizard.
 * Keep this list short — the browser-detected timezone is injected as an
 * extra option when it is not already listed.
 */
export const TIMEZONE_GROUPS: TimezoneGroup[] = [
  {
    region: 'Africa',
    options: [
      { value: 'Africa/Kampala', label: 'Uganda (EAT)' },
      { value: 'Africa/Nairobi', label: 'East Africa (EAT)' },
      { value: 'Africa/Dar_es_Salaam', label: 'Tanzania (EAT)' },
      { value: 'Africa/Kigali', label: 'Rwanda (CAT)' },
      { value: 'Africa/Lagos', label: 'West Africa (WAT)' },
      { value: 'Africa/Johannesburg', label: 'South Africa (SAST)' },
      { value: 'Africa/Cairo', label: 'Egypt (EET)' },
      { value: 'Africa/Accra', label: 'Ghana (GMT)' },
    ],
  },
  {
    region: 'Europe',
    options: [
      { value: 'Europe/London', label: 'UK (GMT/BST)' },
      { value: 'Europe/Paris', label: 'Central Europe (CET)' },
      { value: 'Europe/Athens', label: 'Eastern Europe (EET)' },
    ],
  },
  {
    region: 'Americas',
    options: [
      { value: 'America/New_York', label: 'US Eastern' },
      { value: 'America/Chicago', label: 'US Central' },
      { value: 'America/Denver', label: 'US Mountain' },
      { value: 'America/Los_Angeles', label: 'US Pacific' },
      { value: 'America/Toronto', label: 'Canada Eastern' },
    ],
  },
  {
    region: 'Asia & Middle East',
    options: [
      { value: 'Asia/Dubai', label: 'Dubai (GST)' },
      { value: 'Asia/Riyadh', label: 'Saudi Arabia (AST)' },
      { value: 'Asia/Kolkata', label: 'India (IST)' },
      { value: 'Asia/Singapore', label: 'Singapore (SGT)' },
      { value: 'Asia/Tokyo', label: 'Japan (JST)' },
    ],
  },
  {
    region: 'Oceania',
    options: [
      { value: 'Australia/Sydney', label: 'Sydney (AEST)' },
      { value: 'Pacific/Auckland', label: 'New Zealand (NZST)' },
    ],
  },
];

export const ALL_TIMEZONE_VALUES: string[] = TIMEZONE_GROUPS.flatMap((group) =>
  group.options.map((option) => option.value)
);

export const CURRENCY_DEFAULT_TIMEZONE: Record<string, string> = {
  UGX: 'Africa/Kampala',
  KES: 'Africa/Nairobi',
  TZS: 'Africa/Dar_es_Salaam',
  RWF: 'Africa/Kigali',
  NGN: 'Africa/Lagos',
  ZAR: 'Africa/Johannesburg',
  EGP: 'Africa/Cairo',
  GHS: 'Africa/Accra',
  GBP: 'Europe/London',
  EUR: 'Europe/Paris',
  USD: 'America/New_York',
  CAD: 'America/Toronto',
  AED: 'Asia/Dubai',
  SAR: 'Asia/Riyadh',
  INR: 'Asia/Kolkata',
  SGD: 'Asia/Singapore',
  JPY: 'Asia/Tokyo',
  AUD: 'Australia/Sydney',
  NZD: 'Pacific/Auckland',
};

export const FALLBACK_TIMEZONE = 'Africa/Nairobi';

/** Read the browser's timezone safely (empty string when unavailable). */
export function detectBrowserTimezone(): string {
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function') {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (typeof tz === 'string' && tz.trim()) return tz.trim();
    }
  } catch {
    // Ignore browsers/environments where Intl is unavailable.
  }
  return '';
}

/**
 * Pick a sensible default timezone:
 * 1. Browser-detected timezone when available.
 * 2. Africa/Kampala when the detected currency is UGX (or no browser timezone).
 * 3. Nearest currency-mapped default, else Africa/Nairobi.
 */
export function resolveDefaultTimezone(
  browserTimezone: string | null | undefined,
  currency: string | null | undefined
): string {
  const browser = typeof browserTimezone === 'string' ? browserTimezone.trim() : '';
  if (browser) return browser;

  const code = typeof currency === 'string' ? currency.trim().toUpperCase() : '';
  if (code === 'UGX') return 'Africa/Kampala';
  if (code && CURRENCY_DEFAULT_TIMEZONE[code]) return CURRENCY_DEFAULT_TIMEZONE[code];
  return FALLBACK_TIMEZONE;
}

/** Groups for the select; appends the current value if it isn't a listed option. */
export function getTimezoneGroups(currentTimezone?: string | null): TimezoneGroup[] {
  const current = typeof currentTimezone === 'string' ? currentTimezone.trim() : '';
  if (!current || ALL_TIMEZONE_VALUES.includes(current)) return TIMEZONE_GROUPS;

  return [
    {
      region: 'Detected',
      options: [{ value: current, label: `${current} (detected)` }],
    },
    ...TIMEZONE_GROUPS,
  ];
}

export function getTimezoneLabel(timezone: string | null | undefined): string {
  const value = typeof timezone === 'string' ? timezone.trim() : '';
  if (!value) return '';
  for (const group of TIMEZONE_GROUPS) {
    const match = group.options.find((option) => option.value === value);
    if (match) return match.label;
  }
  return value;
}

export function isValidTimezone(timezone: string | null | undefined): boolean {
  return typeof timezone === 'string' && timezone.trim().length > 0;
}

/**
 * Optional phone validation: empty is allowed, otherwise allow common phone
 * formatting with at least 7 digits (E.164-friendly for international users).
 */
export function validateOptionalPhone(phone: string | null | undefined): string {
  const value = typeof phone === 'string' ? phone.trim() : '';
  if (!value) return '';
  if (value.length > 32) return 'Phone number is too long (max 32 characters).';
  if (!/^[0-9+\-()\s.]+$/.test(value)) {
    return 'Enter a valid phone number using digits, spaces, +, - and brackets only.';
  }
  const digits = value.replace(/\D/g, '');
  if (digits.length < 7) return 'Enter a valid phone number with at least 7 digits.';
  return '';
}
