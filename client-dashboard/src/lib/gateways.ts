export interface GatewayAvailability {
  paypal: boolean;
  pesapal: boolean;
}

/**
 * Defensive defaults for checkout UI before OAK-OPS-128's gateway endpoint is
 * live (or if it fails): keep PayPal visible unless the API explicitly says
 * it is disabled. Pesapal stays hidden unless explicitly enabled.
 */
export const DEFAULT_GATEWAY_AVAILABILITY: GatewayAvailability = {
  paypal: true,
  pesapal: false,
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function findGatewayFlags(payload: unknown): Record<string, unknown> | null {
  const root = asRecord(payload);
  if (!root) return null;
  const data = asRecord(root.data);
  const candidates = [root.gateways, data?.gateways, root, data];
  for (const candidate of candidates) {
    const record = asRecord(candidate);
    if (record && ('paypal' in record || 'pesapal' in record)) return record;
  }
  return null;
}

/**
 * Parse `{ gateways: { paypal, pesapal } }` (top-level or under `data`).
 * PayPal is only treated as disabled when the API explicitly returns
 * `false`; a missing field or failed/missing endpoint keeps it enabled so the
 * existing checkout flow does not break.
 */
export function parseGatewayAvailability(payload: unknown): GatewayAvailability {
  const flags = findGatewayFlags(payload);
  if (!flags) return { ...DEFAULT_GATEWAY_AVAILABILITY };
  return {
    paypal: flags.paypal !== false,
    pesapal: flags.pesapal === true,
  };
}
