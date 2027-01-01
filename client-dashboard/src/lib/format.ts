export function safeFormatDate(date: Date | string | null | undefined): string {
  if (!date) return 'N/A';
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(dateObj);
  } catch {
    return 'N/A';
  }
}

export function safeFormatDateTime(date: Date | string | null | undefined): string {
  if (!date) return 'N/A';
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(dateObj);
  } catch {
    return 'N/A';
  }
}

/**
 * Format a monetary amount with proper currency symbol and locale formatting.
 * @param amount - The numeric amount
 * @param currency - ISO currency code (e.g. 'USD', 'UGX'). Defaults to 'USD'.
 * @param symbol - Optional currency symbol override (e.g. 'USh'). If omitted, uses Intl.
 * @param decimals - Decimal places. Defaults to 2.
 */
export function formatMoney(
  amount: number,
  currency: string = 'USD',
  symbol?: string,
  decimals: number = 2,
): string {
  if (symbol) {
    return `${symbol}${amount.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}`;
  }
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(amount);
  } catch {
    // Fallback for unsupported currencies
    return `${currency} ${amount.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}`;
  }
}

const ZERO_DECIMAL_CURRENCIES = new Set(['UGX', 'TZS', 'RWF']);

/**
 * Resolve a currency symbol from an API-provided symbol or Intl.
 */
export function getCurrencySymbol(currency: string = 'USD', symbol?: string): string {
  if (symbol) return symbol;
  const code = (currency || 'USD').toUpperCase();
  try {
    const parts = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
    }).formatToParts(0);
    return parts.find((part) => part.type === 'currency')?.value || code;
  } catch {
    return code;
  }
}

/**
 * Format a price for the given currency, preferring the API-provided symbol
 * (e.g. "USh") and falling back to Intl.NumberFormat when only a raw number
 * and currency code are known.
 */
export function formatCurrencyAmount(
  amount: number,
  currency: string = 'USD',
  symbol?: string,
): string {
  const value = Number(amount);
  if (!Number.isFinite(value)) return '—';
  const code = (currency || 'USD').toUpperCase();
  const resolvedSymbol = getCurrencySymbol(code, symbol);

  if (resolvedSymbol && resolvedSymbol !== code) {
    const decimals = ZERO_DECIMAL_CURRENCIES.has(code) ? 0 : 2;
    const formattedNumber = value.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    const needsSpace =
      (resolvedSymbol.length > 1 &&
        resolvedSymbol !== 'C$' &&
        resolvedSymbol !== 'A$') ||
      resolvedSymbol === 'R' ||
      resolvedSymbol === '₹';
    return `${resolvedSymbol}${needsSpace ? ' ' : ''}${formattedNumber}`;
  }

  try {
    const decimals = ZERO_DECIMAL_CURRENCIES.has(code) ? 0 : 2;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);
  } catch {
    return `${code} ${value.toLocaleString('en-US')}`;
  }
}

const CURRENCY_STORAGE_KEY = 'oakit_currency';

export function getPersistedCurrency(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(CURRENCY_STORAGE_KEY);
}

export function setPersistedCurrency(currency: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
}
