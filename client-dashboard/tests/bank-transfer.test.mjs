import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BANK_TRANSFER_CONFIG,
  resolveQuoteReference,
} from '../src/lib/bank-transfer.ts';

test('quote reference prefers the invoice number over the tenant slug', () => {
  assert.equal(
    resolveQuoteReference({ invoiceNumber: 'INV-20261222-LX0XIP', tenantSlug: 'my-bar-grill' }),
    'INV-20261222-LX0XIP',
  );
});

test('quote reference falls back to the tenant slug when no invoice number exists', () => {
  assert.equal(
    resolveQuoteReference({ invoiceNumber: '   ', tenantSlug: 'my-bar-grill' }),
    'my-bar-grill',
  );
});

test('bank transfer config uses the published launch bank and mailbox', () => {
  assert.equal(BANK_TRANSFER_CONFIG.bankName, 'Equity Bank');
  assert.equal(BANK_TRANSFER_CONFIG.beneficiary, 'OAK IT SOLUTIONS AND SUPPLIES LTD');
  assert.equal(BANK_TRANSFER_CONFIG.supportEmail, 'accounts@oakitsolutionsandsupplies.com');
});
