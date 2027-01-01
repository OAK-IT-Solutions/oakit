export interface BankTransferConfig {
  bankName: string;
  beneficiary: string;
  supportEmail: string;
  accountNumber: string;
  swift: string;
  branch: string;
}

/**
 * Bank details for manual payments while no automated gateway is live.
 * Missing public env vars render a "contact accounts@…" fallback in the UI
 * instead of exposing an incomplete account number.
 */
export const BANK_TRANSFER_CONFIG: BankTransferConfig = {
  bankName: 'Equity Bank',
  beneficiary: 'OAK IT SOLUTIONS AND SUPPLIES LTD',
  supportEmail: 'accounts@oakitsolutionsandsupplies.com',
  accountNumber: (process.env.NEXT_PUBLIC_BANK_ACCOUNT || '').trim(),
  swift: (process.env.NEXT_PUBLIC_BANK_SWIFT || '').trim(),
  branch: (process.env.NEXT_PUBLIC_BANK_BRANCH || '').trim(),
};

export interface QuoteReferenceSource {
  invoiceNumber?: string | null;
  tenantSlug?: string | null;
}

/**
 * Prefer the invoice number already shown on checkout; otherwise fall back to
 * the tenant/workspace slug. Empty/whitespace values are ignored.
 */
export function resolveQuoteReference({
  invoiceNumber,
  tenantSlug,
}: QuoteReferenceSource): string {
  const invoice = typeof invoiceNumber === 'string' ? invoiceNumber.trim() : '';
  if (invoice) return invoice;
  const tenant = typeof tenantSlug === 'string' ? tenantSlug.trim() : '';
  return tenant;
}
