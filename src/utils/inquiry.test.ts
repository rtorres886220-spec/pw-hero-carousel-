import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { onRequest } from '../../functions/api/inquiries/notify';
import { handleInquiry, type InquiryEnv } from './inquiryHandler';
import {
  ALLOWED_SCOPES,
  ALLOWED_TIMELINES,
  DEFAULT_RESEND_FROM,
  MAX_BODY_BYTES,
  composeInquiryEmail,
  parseInquiry,
  sanitizeInquiryPayload,
  validateContactForm,
} from './inquiry';

const ORIGIN = 'https://promptworkstudio.com';
const URL_ = `${ORIGIN}/api/inquiries/notify`;
const ENV: InquiryEnv = { RESEND_API_KEY: 'test-key', INQUIRY_TO_EMAIL: 'inbox@example.com' };
const VALID = {
  inquiryId: 'inq_1_abc',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  scope: ALLOWED_SCOPES[2],
  timeline: ALLOWED_TIMELINES[1],
  message: 'Hello',
  website: '',
};

function post(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(URL_, {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

const realFetch = globalThis.fetch;
let calls: { url: string; init: RequestInit }[] = [];
function mockResend(status = 200) {
  calls = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url: String(url), init });
    return new Response(status === 200 ? '{"id":"x"}' : 'nope', { status });
  }) as typeof fetch;
}
afterEach(() => {
  globalThis.fetch = realFetch;
});

test('validateContactForm requires a name and one plain email address', () => {
  assert.equal(validateContactForm({ name: ' ', email: 'a@b.co' }).valid, false);
  assert.equal(validateContactForm({ name: 'A', email: '' }).valid, false);
  assert.equal(validateContactForm({ name: 'A', email: 'a@b.co, c@d.co' }).valid, false);
  assert.equal(validateContactForm({ name: 'A', email: 'a@b.co', message: 'x'.repeat(3001) }).valid, false);
  assert.equal(validateContactForm({ name: 'A', email: 'a@b.co' }).valid, true);
});

test('sanitizeInquiryPayload collapses the name to one line and falls back on unknown options', () => {
  const out = sanitizeInquiryPayload({
    name: 'Ada\r\nBcc: x@y.z',
    email: ' a@b.co ',
    scope: 'Something else',
    timeline: 'Yesterday',
    message: '  hi  ',
  });
  assert.deepEqual(out, {
    name: 'Ada Bcc: x@y.z',
    email: 'a@b.co',
    scope: ALLOWED_SCOPES[0],
    timeline: ALLOWED_TIMELINES[0],
    message: 'hi',
  });
});

test('parseInquiry treats a filled honeypot as a bot and rejects bad emails', () => {
  assert.equal(parseInquiry({ ...VALID, website: 'spam.example' }).kind, 'bot');
  assert.equal(parseInquiry({ ...VALID, email: 'nope' }).kind, 'invalid');
  assert.equal(parseInquiry([]).kind, 'invalid');
  const ok = parseInquiry({ ...VALID, inquiryId: 'bad id!' }, 42);
  assert.equal(ok.kind, 'ok');
  if (ok.kind === 'ok') assert.equal(ok.inquiry.inquiryId, 'inq_42');
});

test('composeInquiryEmail escapes every visitor value in the HTML', () => {
  const q = { ...VALID, name: '<b>x</b>', message: '<script>alert(1)</script>' } as Parameters<
    typeof composeInquiryEmail
  >[0];
  const { html, subject } = composeInquiryEmail(q);
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<b>x</b>'));
  assert.ok(subject.startsWith(`New Inquiry: ${VALID.scope}`));
});

test('a valid inquiry is sent to Resend with the visitor as reply-to', async () => {
  mockResend(200);
  const res = await handleInquiry(post(VALID), ENV);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.resend.com/emails');
  const headers = calls[0].init.headers as Record<string, string>;
  assert.equal(headers.Authorization, 'Bearer test-key');
  const sent = JSON.parse(String(calls[0].init.body));
  assert.deepEqual(sent.to, ['inbox@example.com']);
  assert.equal(sent.reply_to, 'ada@example.com');
  assert.equal(sent.from, DEFAULT_RESEND_FROM);
  assert.ok(sent.text.includes('Ada Lovelace'));
});

test('RESEND_FROM_EMAIL overrides the default sender', async () => {
  mockResend(200);
  await handleInquiry(post(VALID), { ...ENV, RESEND_FROM_EMAIL: 'Studio <hello@example.com>' });
  assert.equal(JSON.parse(String(calls[0].init.body)).from, 'Studio <hello@example.com>');
});

test('requests the endpoint must refuse, and nothing is sent', async () => {
  mockResend(200);
  const cases: [Request, number][] = [
    [new Request(URL_, { method: 'GET' }), 405],
    [post(VALID, { Origin: 'https://evil.example' }), 403],
    [post(VALID, { 'Content-Type': 'text/plain' }), 415],
    [post('{not json'), 400],
    [post({ ...VALID, email: 'x' }), 400],
    [post({ ...VALID, message: 'x'.repeat(MAX_BODY_BYTES) }), 413],
  ];
  for (const [req, status] of cases) {
    const res = await handleInquiry(req, ENV);
    assert.equal(res.status, status, `${req.method} expected ${status}`);
  }
  assert.equal(calls.length, 0);
});

test('an oversized streamed body with no Content-Length is refused without reading it all', async () => {
  mockResend(200);
  const chunk = new TextEncoder().encode('x'.repeat(4096));
  let pulled = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(ctrl) {
      pulled++;
      if (pulled > 1000) ctrl.close();
      else ctrl.enqueue(chunk);
    },
  });
  const req = new Request(URL_, {
    method: 'POST',
    headers: { Origin: new URL(URL_).origin, 'Content-Type': 'application/json' },
    body,
    duplex: 'half',
  } as RequestInit);
  const res = await handleInquiry(req, ENV);
  assert.equal(res.status, 413);
  assert.ok(pulled < 20, `read ${pulled} chunks`);
  assert.equal(calls.length, 0);
});

test('a bot submission gets ok without sending', async () => {
  mockResend(200);
  const res = await handleInquiry(post({ ...VALID, website: 'x' }), ENV);
  assert.equal(res.status, 200);
  assert.equal(calls.length, 0);
});

test('missing settings or a Resend failure report the inquiry as not delivered', async () => {
  mockResend(200);
  assert.equal((await handleInquiry(post(VALID), { INQUIRY_TO_EMAIL: 'a@b.co' })).status, 503);
  assert.equal((await handleInquiry(post(VALID), { RESEND_API_KEY: 'k' })).status, 503);
  assert.equal(calls.length, 0);
  mockResend(401);
  assert.equal((await handleInquiry(post(VALID), ENV)).status, 502);
  globalThis.fetch = (async () => {
    throw new Error('network down');
  }) as typeof fetch;
  assert.equal((await handleInquiry(post(VALID), ENV)).status, 502);
});

test('the rate limiter blocks before anything is sent', async () => {
  mockResend(200);
  const keys: string[] = [];
  const env: InquiryEnv = {
    ...ENV,
    INQUIRY_LIMITER: {
      limit: async ({ key }) => {
        keys.push(key);
        return { success: false };
      },
    },
  };
  const res = await onRequest({ request: post(VALID, { 'CF-Connecting-IP': '203.0.113.9' }), env });
  assert.equal(res.status, 429);
  assert.deepEqual(keys, ['inquiry:203.0.113.9']);
  assert.equal(calls.length, 0);
});
