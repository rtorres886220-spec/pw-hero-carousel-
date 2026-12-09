import { useId, useState, type ReactNode } from 'react';
import { PrismaticActionLink } from '../PrismaticContactButton';
import { MONO_LABEL, MONO_SMALL, TEXT_BUTTON, buildMailto } from './kit';

interface BriefComposerProps {
  label: string;
  hint: string;
  placeholder: string;
  subject: string;
  rows?: number;
  /** Text placed in the field by an outside action (e.g. "Use this as my brief"). */
  value?: string;
  onChange?: (value: string) => void;
  /** Extra controls next to the send action. */
  extra?: ReactNode;
}

/**
 * The case study's "Start a project" brief. Sends through the visitor's own
 * mail app, the same way the Prices page tiers do, so nothing is lost to an
 * unconnected form.
 */
export default function BriefComposer({
  label,
  hint,
  placeholder,
  subject,
  rows = 3,
  value,
  onChange,
  extra,
}: BriefComposerProps) {
  const fieldId = useId();
  const hintId = useId();
  const [ownValue, setOwnValue] = useState('');
  const text = value ?? ownValue;
  const setText = (next: string) => {
    if (onChange) onChange(next);
    else setOwnValue(next);
  };

  return (
    <div className="w-full max-w-[640px]">
      <label htmlFor={fieldId} className={`block ${MONO_LABEL}`}>
        {label}
      </label>
      <textarea
        id={fieldId}
        rows={rows}
        value={text}
        placeholder={placeholder}
        aria-describedby={hintId}
        onChange={(e) => setText(e.target.value)}
        className="mt-3 w-full resize-y bg-transparent border-0 border-b border-ink/30 focus:border-ink px-0 py-2 font-display display-hero-axis text-[clamp(1.15rem,1.8vw,1.5rem)] leading-[1.35] tracking-[-0.02em] text-ink placeholder:text-ink/45 focus:outline-none focus-visible:ring-0 transition-colors"
      />
      <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <span id={hintId} className={MONO_SMALL}>
          {hint}
        </span>
        <div className="flex items-center gap-5">
          {extra}
          <PrismaticActionLink
            href={buildMailto(subject, text.trim() || undefined)}
            label="Let’s talk"
            icon="arrow-right"
            external={false}
          />
        </div>
      </div>
    </div>
  );
}

export function CopyButton({
  getText,
  label = 'Copy brief',
}: {
  getText: () => string;
  label?: string;
}) {
  const [status, setStatus] = useState<string | null>(null);
  return (
    <span className="inline-flex items-center gap-3">
      <button
        type="button"
        className={TEXT_BUTTON}
        onClick={() => {
          const text = getText();
          if (!navigator.clipboard) {
            setStatus('Copy not available');
            return;
          }
          navigator.clipboard.writeText(text).then(
            () => setStatus('Brief copied'),
            () => setStatus('Copy not available')
          );
        }}
      >
        {label}
      </button>
      <span role="status" className={MONO_SMALL}>
        {status}
      </span>
    </span>
  );
}
