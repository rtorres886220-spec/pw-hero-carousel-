/**
 * Server side of the contact form, served by the Cloudflare Pages Function
 * functions/api/inquiries/notify.ts (POST /api/inquiries/notify).
 * Emails the inquiry to the studio through Resend.
 *
 * Settings on the Pages project (Settings → Variables and Secrets):
 *   RESEND_API_KEY    secret, required
 *   INQUIRY_TO_EMAIL  required: the inbox that receives inquiries
 *   RESEND_FROM_EMAIL optional sender, e.g. "PromptWorks Studio <hello@promptworkstudio.com>"
 *                     (the domain must be verified in Resend; defaults to Resend's shared sender)
 *   INQUIRY_LIMITER   optional rate-limit binding; without it, add a WAF rate-limiting rule
 */
import {
  DEFAULT_RESEND_FROM,
  DELIVERY_FAILED,
  MAX_BODY_BYTES,
  RATE_LIMITED,
  composeInquiryEmail,
  parseInquiry,
  type Inquiry,
} from './inquiry';

interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface InquiryEnv {
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
  INQUIRY_TO_EMAIL?: string;
  INQUIRY_LIMITER?: RateLimiter;
}

const RESPONSE_HEADERS: Readonly<Record<string, string>> = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

function json(data: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...RESPONSE_HEADERS, ...extra },
  });
}

async function sendWithResend(
  apiKey: string,
  from: string,
  to: string,
  q: Inquiry
): Promise<boolean> {
  const { subject, text, html } = composeInquiryEmail(q);
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], reply_to: q.email, subject, text, html }),
  });
  if (!res.ok) console.error('Resend API error:', res.status, await res.text());
  return res.ok;
}

/** The body as bytes, or null once it passes `max` bytes (stops reading there). */
async function readCapped(req: Request, max: number): Promise<Uint8Array | null> {
  if (!req.body) return new Uint8Array(0);
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.byteLength;
  }
  return out;
}

export async function handleInquiry(req: Request, env: InquiryEnv): Promise<Response> {
  if (req.method !== 'POST') {
    return json({ ok: false, error: 'Method not allowed.' }, 405, { Allow: 'POST' });
  }
  // Only accept submissions made by this site's own pages.
  if (req.headers.get('Origin') !== new URL(req.url).origin) {
    return json({ ok: false, error: 'Forbidden.' }, 403);
  }
  if (!(req.headers.get('Content-Type') ?? '').toLowerCase().startsWith('application/json')) {
    return json({ ok: false, error: 'Invalid request.' }, 415);
  }

  // Per-IP limit so nobody can flood the inbox or burn the Resend quota.
  if (env.INQUIRY_LIMITER) {
    const ip = req.headers.get('CF-Connecting-IP') ?? 'unknown';
    const { success } = await env.INQUIRY_LIMITER.limit({ key: `inquiry:${ip}` });
    if (!success) return json({ ok: false, error: RATE_LIMITED }, 429);
  }

  if (Number(req.headers.get('Content-Length') ?? 0) > MAX_BODY_BYTES) {
    return json({ ok: false, error: 'Request too large.' }, 413);
  }
  // Read with a cap: a chunked body has no Content-Length to check up front.
  const raw = await readCapped(req, MAX_BODY_BYTES);
  if (!raw) return json({ ok: false, error: 'Request too large.' }, 413);
  let body: unknown;
  try {
    body = JSON.parse(new TextDecoder().decode(raw));
  } catch {
    return json({ ok: false, error: 'Invalid request.' }, 400);
  }

  const parsed = parseInquiry(body);
  if (parsed.kind === 'bot') return json({ ok: true });
  if (parsed.kind === 'invalid') return json({ ok: false, error: parsed.error }, 400);

  const key = env.RESEND_API_KEY?.trim();
  const to = env.INQUIRY_TO_EMAIL?.trim();
  if (!key || !to) {
    console.error('RESEND_API_KEY or INQUIRY_TO_EMAIL is not set');
    return json({ ok: false, error: DELIVERY_FAILED }, 503);
  }
  const from = env.RESEND_FROM_EMAIL?.trim() || DEFAULT_RESEND_FROM;
  try {
    const sent = await sendWithResend(key, from, to, parsed.inquiry);
    return sent ? json({ ok: true }) : json({ ok: false, error: DELIVERY_FAILED }, 502);
  } catch (err) {
    console.error('Resend request failed:', err);
    return json({ ok: false, error: DELIVERY_FAILED }, 502);
  }
}
