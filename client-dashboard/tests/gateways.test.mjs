import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_GATEWAY_AVAILABILITY,
  parseGatewayAvailability,
} from '../src/lib/gateways.ts';

test('PayPal is hidden when API explicitly reports paypal: false', () => {
  const result = parseGatewayAvailability({
    gateways: { paypal: false, pesapal: false },
  });
  assert.deepEqual(result, { paypal: false, pesapal: false });
});

test('PayPal is hidden when payload is nested under data.gateways', () => {
  const result = parseGatewayAvailability({
    data: { gateways: { paypal: false, pesapal: true } },
  });
  assert.deepEqual(result, { paypal: false, pesapal: true });
});

test('PayPal stays visible when endpoint payload has no gateway fields', () => {
  assert.deepEqual(parseGatewayAvailability({}), { ...DEFAULT_GATEWAY_AVAILABILITY });
  assert.deepEqual(parseGatewayAvailability(null), { ...DEFAULT_GATEWAY_AVAILABILITY });
});

test('PayPal stays visible when only pesapal is present', () => {
  const result = parseGatewayAvailability({ gateways: { pesapal: false } });
  assert.equal(result.paypal, true);
  assert.equal(result.pesapal, false);
});

test('Pesapal only shows when explicitly enabled', () => {
  assert.equal(parseGatewayAvailability({ gateways: { paypal: false, pesapal: 'true' } }).pesapal, false);
  assert.equal(parseGatewayAvailability({ gateways: { paypal: false, pesapal: true } }).pesapal, true);
});
