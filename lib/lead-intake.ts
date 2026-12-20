export interface LeadIntakePayload {
  first_name: string;
  last_name?: string;
  email: string;
  phone?: string;
  company_name?: string;
  message?: string;
  subject?: string;
  source?: string;
  referrer?: string;
  honeypot?: string;
  tags?: string[];
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
}

export interface LeadIntakeResult {
  ok: boolean;
  status?: number;
}

/**
 * Submits a website lead to the signed ClassicPOS public lead-intake API.
 * The key is server-only (OAK_LEAD_INTAKE_KEY) and never sent to the browser.
 */
export async function submitLeadToCrm(payload: LeadIntakePayload): Promise<LeadIntakeResult> {
  const key = process.env.OAK_LEAD_INTAKE_KEY;
  const url =
    process.env.CLASSICPOS_LEAD_INTAKE_URL ||
    'https://posapp.oakitsolutionsandsupplies.com/api/v1/public/leads';

  if (!key) {
    console.error('[Lead Intake] OAK_LEAD_INTAKE_KEY is not configured; skipping CRM lead');
    return { ok: false };
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-OAK-Lead-Key': key,
      },
      body: JSON.stringify(payload),
      cache: 'no-store',
    });

    if (!res.ok) {
      console.error('[Lead Intake] CRM lead submission failed with status', res.status);
      return { ok: false, status: res.status };
    }

    return { ok: true, status: res.status };
  } catch (error) {
    console.error(
      '[Lead Intake] CRM lead submission failed:',
      error instanceof Error ? error.message : error
    );
    return { ok: false };
  }
}
