import { NextResponse } from 'next/server';
import { sendAdminNotification, sendUserAutoReply } from '@/lib/email';
import { submitLeadToCrm } from '@/lib/lead-intake';

const rateLimit = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW = 60 * 60 * 1000;
const RATE_LIMIT_MAX = 5;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimit.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimit.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return true;
  }

  if (entry.count >= RATE_LIMIT_MAX) return false;

  entry.count++;
  return true;
}

export async function POST(request: Request) {
  console.log('[Contact Form] Received POST request');

  try {
    const body = await request.json();
    const { name, email, message, honeypot } = body;

    if (honeypot) {
      console.log('[Contact Form] Honeypot triggered');
      return NextResponse.json({ success: true });
    }

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }
    if (!email || typeof email !== 'string' || !/\S+@\S+\.\S+/.test(email)) {
      return NextResponse.json({ error: 'Valid email is required' }, { status: 400 });
    }
    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }
    if (name.length > 100 || email.length > 254 || message.length > 5000) {
      return NextResponse.json({ error: 'Input too long' }, { status: 400 });
    }

    const forwarded = request.headers.get('x-forwarded-for');
    const ip = forwarded?.split(',')[0]?.trim() || 'unknown';
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 }
      );
    }

    const trimmedName = name.trim();
    const emailData = { name: trimmedName, email: email.trim(), message: message.trim() };
    const nameParts = trimmedName.split(/\s+/);
    const firstName = nameParts[0] || trimmedName;
    const lastName = nameParts.slice(1).join(' ') || undefined;

    // Push the lead into the ClassicPOS CRM public intake API (non-fatal — the
    // email notification path still runs if CRM is temporarily unreachable).
    const leadResult = await submitLeadToCrm({
      first_name: firstName,
      last_name: lastName,
      email: emailData.email,
      message: emailData.message,
      subject: 'Website contact form',
      source: 'website_contact',
      referrer: request.headers.get('referer') || undefined,
      honeypot: typeof honeypot === 'string' ? honeypot : '',
    });
    if (!leadResult.ok) {
      console.error('[Contact Form] CRM lead intake failed; continuing with email path');
    }

    // Send admin notification (non-fatal — log error but don't fail user)
    let adminEmailOk = false;
    try {
      await sendAdminNotification(emailData);
      adminEmailOk = true;
    } catch (err) {
      console.error('[Contact Form] Admin email failed (non-fatal):', err);
    }

    // Send user auto-reply. If the CRM lead was already captured, an auto-reply
    // failure must not lose the lead or block the success response.
    let autoReplyOk = false;
    try {
      await sendUserAutoReply(emailData);
      autoReplyOk = true;
    } catch (err) {
      console.error('[Contact Form] Auto-reply failed:', err);
    }

    if (!leadResult.ok && !autoReplyOk && !adminEmailOk) {
      return NextResponse.json(
        { error: 'Failed to send message. Please try again or email us directly.' },
        { status: 500 }
      );
    }

    console.log('[Contact Form] Success for:', emailData.email, 'crmLead:', leadResult.ok);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Contact Form] Unexpected error:', error);
    return NextResponse.json(
      { error: 'Failed to send message. Please try again or email us directly.' },
      { status: 500 }
    );
  }
}
