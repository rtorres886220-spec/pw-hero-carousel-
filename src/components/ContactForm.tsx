import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { PrismaticActionButton } from './PrismaticContactButton';
import {
  ALLOWED_SCOPES,
  ALLOWED_TIMELINES,
  INQUIRY_ENDPOINT,
  generateInquiryId,
  sanitizeInquiryPayload,
  validateContactForm,
} from '../utils/inquiry';

// Label, body and title type (the classes the case-study plate uses)
const MONO_SMALL =
  'font-mono text-[10.5px] font-light tracking-[0.04em] uppercase text-ink/70';
const BODY = 'text-[13.5px] font-light leading-[1.6] text-ink/85';
const TITLE =
  'font-display display-hero-axis text-[23px] leading-[1.25] tracking-[-0.025em] text-ink';

/*
 * The contact form inside the Contact window. Same type, hairlines and pill
 * as the rest of the site: Geist Mono labels, underline fields on daylight,
 * ink only. Inputs are 16px so iOS Safari does not zoom in on focus.
 */

const FIELD =
  'w-full rounded-none bg-transparent border-0 border-b border-ink/30 focus:border-ink px-0 py-2 text-[16px] font-light text-ink placeholder:text-ink/45 focus:outline-none transition-colors disabled:opacity-60';

const SEND_FAILED = "Your inquiry didn't go through just now. Please wait a minute and try again.";
const SEND_TIMEOUT_MS = 20_000;

/** A failed send whose message is safe to show the visitor. */
class InquiryError extends Error {}

async function submitInquiry(input: {
  name: string;
  email: string;
  scope: string;
  timeline: string;
  message: string;
  website: string;
}): Promise<void> {
  // Honeypot filled: act as if sent, send nothing.
  if (input.website.trim()) return;
  const res = await fetch(INQUIRY_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // A stalled connection must not leave the form stuck on "Sending".
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    body: JSON.stringify({
      inquiryId: generateInquiryId(),
      ...sanitizeInquiryPayload(input),
      website: input.website,
    }),
  });
  // Email is the only delivery channel: anything but 2xx means it was not delivered.
  if (!res.ok) {
    // A rejected field or the rate limit comes back with a message the visitor can act on.
    let message = SEND_FAILED;
    if (res.status === 400 || res.status === 429) {
      const data: unknown = await res.json().catch(() => null);
      const serverError = (data as { error?: unknown } | null)?.error;
      if (typeof serverError === 'string' && serverError) message = serverError;
    }
    throw new InquiryError(message);
  }
}

function Chevron() {
  return (
    <svg
      aria-hidden="true"
      width="10"
      height="10"
      viewBox="0 0 12 12"
      fill="none"
      className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-ink/60"
    >
      <path
        d="M2.5 4.5L6 8L9.5 4.5"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function ContactForm({ onClose }: { onClose: () => void }) {
  const uid = useId().replace(/:/g, '');
  const ids = {
    name: `contact-name-${uid}`,
    email: `contact-email-${uid}`,
    scope: `contact-scope-${uid}`,
    timeline: `contact-timeline-${uid}`,
    message: `contact-message-${uid}`,
    website: `contact-website-${uid}`,
  };
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [scope, setScope] = useState<string>(ALLOWED_SCOPES[0]);
  const [timeline, setTimeline] = useState<string>(ALLOWED_TIMELINES[0]);
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirmRef = useRef<HTMLHeadingElement | null>(null);
  const footerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (submitted) confirmRef.current?.focus();
  }, [submitted]);

  // The message appears above the Send button: keep both in view.
  useEffect(() => {
    if (error) footerRef.current?.scrollIntoView({ block: 'nearest' });
  }, [error]);

  const clearError = () => {
    if (error) setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const check = validateContactForm({ name, email, message });
    if (!check.valid) {
      setError(check.error);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await submitInquiry({ name, email, scope, timeline, message, website });
      setSubmitted(true);
    } catch (err) {
      // Network errors and timeouts carry browser text: show the friendly message instead.
      setError(err instanceof InquiryError ? err.message : SEND_FAILED);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div role="status" className="mt-7">
        <h3 ref={confirmRef} tabIndex={-1} className={`${TITLE} focus:outline-none`}>
          Message received, {name.trim().split(/\s+/)[0]}.
        </h3>
        <p className={`mt-3 ${BODY}`}>
          We have your project details. Expect a reply the same day.
        </p>
        <div className="mt-7 flex justify-end">
          <PrismaticActionButton label="Back to Site" onClick={onClose} />
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-label="New project inquiry" className="mt-7">
      {/* Honeypot: hidden from people and assistive tech; bots fill it in. */}
      <div aria-hidden="true" className="hidden">
        <label htmlFor={ids.website}>Website</label>
        <input
          id={ids.website}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor={ids.name} className={MONO_SMALL}>
            Your name
          </label>
          <input
            id={ids.name}
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={120}
            disabled={submitting}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              clearError();
            }}
            placeholder="Your name"
            className={`mt-1 ${FIELD}`}
          />
        </div>
        <div>
          <label htmlFor={ids.email} className={MONO_SMALL}>
            Email address
          </label>
          <input
            id={ids.email}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            maxLength={254}
            disabled={submitting}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearError();
            }}
            placeholder="you@example.com"
            className={`mt-1 ${FIELD}`}
          />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5">
        <div>
          <label htmlFor={ids.scope} className={MONO_SMALL}>
            What are you looking to build?
          </label>
          <div className="relative mt-1">
            <select
              id={ids.scope}
              name="scope"
              disabled={submitting}
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              className={`${FIELD} appearance-none pr-6 cursor-pointer`}
            >
              {ALLOWED_SCOPES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <Chevron />
          </div>
        </div>
        <div>
          <label htmlFor={ids.timeline} className={MONO_SMALL}>
            When would you like to get started?
          </label>
          <div className="relative mt-1">
            <select
              id={ids.timeline}
              name="timeline"
              disabled={submitting}
              value={timeline}
              onChange={(e) => setTimeline(e.target.value)}
              className={`${FIELD} appearance-none pr-6 cursor-pointer`}
            >
              {ALLOWED_TIMELINES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <Chevron />
          </div>
        </div>
      </div>

      <div className="mt-5">
        <label htmlFor={ids.message} className={MONO_SMALL}>
          Tell us a little about your project
        </label>
        <textarea
          id={ids.message}
          name="message"
          rows={4}
          maxLength={3000}
          disabled={submitting}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            clearError();
          }}
          placeholder="What do you have in mind? Share your goals, ideas, or any links that might help us understand your project."
          className={`mt-1 resize-none leading-[1.5] ${FIELD}`}
        />
      </div>

      {error && (
        <p
          role="alert"
          className="mt-5 border border-ink/15 px-3.5 py-3 text-[12.5px] font-light leading-[1.5] text-ink"
        >
          {error}
        </p>
      )}

      <div ref={footerRef} className="mt-7 scroll-mb-7 md:scroll-mb-9">
        <p className={MONO_SMALL}>No mailing lists. Just a reply about your project.</p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <span className={MONO_SMALL}>Same-day responses</span>
          <PrismaticActionButton
            type="submit"
            label={submitting ? 'Sending…' : 'Send Message'}
            icon="mail"
            disabled={submitting}
          />
        </div>
      </div>
    </form>
  );
}
