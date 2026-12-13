/**
 * Contact form logic shared by the browser (ContactForm) and the Cloudflare
 * Pages Function that emails the inquiry (functions/api/inquiries/notify.ts).
 * Ported from the previous PromptWorks site so the same rules apply: no DOM or
 * Node APIs here, so both runtimes can import it.
 */

export const INQUIRY_ENDPOINT = '/api/inquiries/notify';

export const INQUIRY_CONSTRAINTS = {
  nameMaxLength: 120,
  emailMinLength: 3,
  emailMaxLength: 254,
  messageMaxLength: 3000,
  // One plain address only: no whitespace, commas, semicolons, quotes or
  // brackets, so a visitor can't add recipients or headers via Reply-To.
  emailPattern: '^[^\\s@,;<>"()\\[\\]\\\\]+@[^\\s@,;<>"()\\[\\]\\\\]+\\.[^\\s@,;<>"()\\[\\]\\\\]+$',
} as const;

export const ALLOWED_SCOPES = [
  'One-page website',
  'Full website',
  'Custom website',
  'Web application or dashboard',
  '3D / Interactive experience',
  'Not sure yet',
] as const;

export const ALLOWED_TIMELINES = [
  'As soon as possible',
  'Within 1–2 weeks',
  'Within 3–4 weeks',
  'Within 1–2 months',
  "I'm flexible",
] as const;

export const MAX_BODY_BYTES = 16 * 1024;
/** Resend's shared sender, used when RESEND_FROM_EMAIL is unset. */
export const DEFAULT_RESEND_FROM = 'PromptWorks Studio <onboarding@resend.dev>';
export const DELIVERY_FAILED =
  'Your inquiry could not be delivered right now. Please try again in a minute.';
export const RATE_LIMITED = 'Too many inquiries sent recently. Please try again shortly.';

const EMAIL_REGEX = new RegExp(INQUIRY_CONSTRAINTS.emailPattern);
const INQUIRY_ID = /^[a-zA-Z0-9_-]{1,128}$/;

// Control characters plus the Unicode line and paragraph separators.
// oxlint-disable-next-line no-control-regex -- stripping them is the point
const CONTROL_CHARS = new RegExp('[\\u0000-\\u001F\\u007F\\u2028\\u2029]+', 'g');

/** Collapse a value to one line with no control characters (safe for subjects). */
export function toSingleLine(raw: string): string {
  return raw.replace(CONTROL_CHARS, ' ').replace(/\s+/g, ' ').trim();
}

export function validateContactForm({
  name,
  email,
  message = '',
}: {
  name: string;
  email: string;
  message?: string;
}): { valid: true } | { valid: false; error: string } {
  const trimmedName = name.trim();
  const trimmedEmail = email.trim();
  if (!trimmedName) return { valid: false, error: 'Please enter your name.' };
  if (trimmedName.length > INQUIRY_CONSTRAINTS.nameMaxLength) {
    return {
      valid: false,
      error: `Name must be ${INQUIRY_CONSTRAINTS.nameMaxLength} characters or fewer.`,
    };
  }
  if (!trimmedEmail) return { valid: false, error: 'Please enter your email address.' };
  if (
    trimmedEmail.length < INQUIRY_CONSTRAINTS.emailMinLength ||
    trimmedEmail.length > INQUIRY_CONSTRAINTS.emailMaxLength ||
    !EMAIL_REGEX.test(trimmedEmail)
  ) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }
  if (message.trim().length > INQUIRY_CONSTRAINTS.messageMaxLength) {
    return {
      valid: false,
      error: `Project details must be ${INQUIRY_CONSTRAINTS.messageMaxLength} characters or fewer.`,
    };
  }
  return { valid: true };
}

export interface InquiryFields {
  name: string;
  email: string;
  scope: (typeof ALLOWED_SCOPES)[number];
  timeline: (typeof ALLOWED_TIMELINES)[number];
  message: string;
}

/** Trim and clamp every field; unknown scopes and timelines fall back to the first option. */
export function sanitizeInquiryPayload(input: {
  name: string;
  email: string;
  scope: string;
  timeline: string;
  message: string;
}): InquiryFields {
  const scope = (ALLOWED_SCOPES as readonly string[]).includes(input.scope)
    ? (input.scope as InquiryFields['scope'])
    : ALLOWED_SCOPES[0];
  const timeline = (ALLOWED_TIMELINES as readonly string[]).includes(input.timeline)
    ? (input.timeline as InquiryFields['timeline'])
    : ALLOWED_TIMELINES[0];
  return {
    name: toSingleLine(input.name).slice(0, INQUIRY_CONSTRAINTS.nameMaxLength),
    email: input.email.trim().slice(0, INQUIRY_CONSTRAINTS.emailMaxLength),
    scope,
    timeline,
    message: input.message.trim().slice(0, INQUIRY_CONSTRAINTS.messageMaxLength),
  };
}

export function generateInquiryId(nowMs = Date.now(), randomSuffix?: string): string {
  const suffix =
    randomSuffix ??
    Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('');
  return `inq_${nowMs}_${suffix}`.slice(0, 128);
}

export interface Inquiry extends InquiryFields {
  inquiryId: string;
}

export type ParsedInquiry =
  | { kind: 'ok'; inquiry: Inquiry }
  /** The honeypot field is filled: answer as if sent, send nothing. */
  | { kind: 'bot' }
  | { kind: 'invalid'; error: string };

const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** Validate a parsed JSON request body on the server. */
export function parseInquiry(body: unknown, now = Date.now()): ParsedInquiry {
  const b = (body && typeof body === 'object' && !Array.isArray(body) ? body : {}) as Record<
    string,
    unknown
  >;
  if (str(b.website).trim()) return { kind: 'bot' };
  const fields = sanitizeInquiryPayload({
    name: str(b.name),
    email: str(b.email),
    scope: str(b.scope),
    timeline: str(b.timeline),
    message: str(b.message),
  });
  if (!fields.name || !fields.email || !EMAIL_REGEX.test(fields.email)) {
    return { kind: 'invalid', error: 'Valid name and email address are required.' };
  }
  const id = str(b.inquiryId);
  return { kind: 'ok', inquiry: { inquiryId: INQUIRY_ID.test(id) ? id : `inq_${now}`, ...fields } };
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** The notification sent to the studio: subject, plain text and HTML (every visitor value escaped). */
export function composeInquiryEmail(q: Inquiry): { subject: string; text: string; html: string } {
  const subject = `New Inquiry: ${q.scope} (${q.timeline}) — ${q.name}`;
  const text = [
    'New client inquiry received via PromptWorks Studio',
    '--------------------------------------------------',
    `Inquiry ID: ${q.inquiryId}`,
    `Name:       ${q.name}`,
    `Email:      ${q.email}`,
    `Scope:      ${q.scope}`,
    `Timeline:   ${q.timeline}`,
    '',
    'Project Brief:',
    q.message || '(No additional brief provided)',
  ].join('\n');
  const label = 'padding: 8px 0; border-bottom: 1px solid #333; color: #9A9A9A;';
  const value = 'padding: 8px 0; border-bottom: 1px solid #333; color: #FFFFFF;';
  const row = (k: string, v: string, style = value) =>
    `<tr><td style="${label} width: 110px;">${k}</td><td style="${style}">${v}</td></tr>`;
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #1A1A1A; color: #F5F5F5;">
      <p style="font-size: 11px; letter-spacing: 0.08em; color: #9A9A9A; text-transform: uppercase; margin: 0 0 8px;">PromptWorks Studio · New Client Inquiry</p>
      <h2 style="font-weight: 400; font-size: 24px; margin: 0 0 24px; color: #FFFFFF;">${escapeHtml(q.scope)}</h2>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 14px;">
        ${row('Name', escapeHtml(q.name))}
        ${row('Email', `<a href="mailto:${escapeHtml(q.email)}" style="color: #FFFFFF;">${escapeHtml(q.email)}</a>`)}
        ${row('Timeline', escapeHtml(q.timeline))}
        ${row('Reference ID', escapeHtml(q.inquiryId), value.replace('#FFFFFF', '#CCCCCC'))}
      </table>
      <p style="font-size: 11px; letter-spacing: 0.08em; color: #9A9A9A; text-transform: uppercase; margin: 0 0 8px;">Project Brief</p>
      <div style="padding: 16px; border: 1px solid #333; background: #141414; font-size: 14px; line-height: 1.6; color: #EAEAEA; white-space: pre-wrap;">${escapeHtml(q.message || 'No additional brief provided.')}</div>
    </div>
  `;
  return { subject, text, html };
}
