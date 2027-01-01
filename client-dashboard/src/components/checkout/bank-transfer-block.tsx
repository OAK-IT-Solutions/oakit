import { BANK_TRANSFER_CONFIG, resolveQuoteReference } from '@/lib/bank-transfer';

interface BankTransferBlockProps {
  amountFormatted: string;
  currency: string;
  invoiceNumber?: string | null;
  tenantSlug?: string | null;
}

function BankDetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium break-words sm:text-right">
        {value || `Contact ${BANK_TRANSFER_CONFIG.supportEmail} for details`}
      </span>
    </div>
  );
}

export default function BankTransferBlock({
  amountFormatted,
  currency,
  invoiceNumber,
  tenantSlug,
}: BankTransferBlockProps) {
  const reference = resolveQuoteReference({ invoiceNumber, tenantSlug });
  const { bankName, beneficiary, supportEmail, accountNumber, swift, branch } =
    BANK_TRANSFER_CONFIG;

  return (
    <div className="space-y-4 rounded-lg border border-blue-500/30 bg-blue-500/5 p-4">
      <div>
        <h3 className="font-semibold">Pay by bank transfer</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Card and mobile money payments are not available right now. Pay by bank
          transfer and we will activate your workspace once the payment is confirmed.
        </p>
      </div>

      <div className="rounded-md border bg-card p-3">
        <p className="text-xs text-muted-foreground">Amount owed</p>
        <p className="mt-1 text-2xl font-bold">{amountFormatted}</p>
        <p className="text-xs text-muted-foreground">
          {currency} billing total, including applicable taxes
        </p>
      </div>

      <div className="space-y-2 rounded-md border bg-card p-3">
        <BankDetailRow label="Bank" value={bankName} />
        <BankDetailRow label="Beneficiary" value={beneficiary} />
        <BankDetailRow label="Account number" value={accountNumber} />
        <BankDetailRow label="SWIFT / BIC" value={swift} />
        <BankDetailRow label="Branch" value={branch} />
      </div>

      <div className="space-y-1 text-sm">
        <p className="font-medium">Payment reference</p>
        {reference ? (
          <p>
            Please quote <span className="font-semibold">{reference}</span> in the
            transfer description and include your company name.
          </p>
        ) : (
          <p>
            Please quote your invoice number in the transfer description. If you do
            not have an invoice yet, email{' '}
            <a
              href={`mailto:${supportEmail}`}
              className="font-medium text-blue-400 hover:underline"
            >
              {supportEmail}
            </a>{' '}
            and include your company name.
          </p>
        )}
      </div>

      <p className="text-sm">
        Email proof of payment to{' '}
        <a
          href={`mailto:${supportEmail}`}
          className="font-medium text-blue-400 hover:underline"
        >
          {supportEmail}
        </a>{' '}
        — your workspace activates once the transfer is confirmed (usually within one
        business day).
      </p>
    </div>
  );
}
