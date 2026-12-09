import type { ReactNode } from 'react';
import { STUDIO_EMAIL } from '../../data/studioData';

/*
 * Building blocks for the full case-study pages shown under the case-study
 * plate. Every class here is one the site already uses (CaseStudyDrawer,
 * PricesPage, NavPreviewModal): daylight paper, ink at fixed alphas, Geist
 * thin display, Geist Mono light labels, ink/15 section hairlines and
 * ink/10 row dividers. No new colours, fonts or radii.
 */

export const MONO_LABEL =
  'font-mono text-[11px] font-light tracking-[0.06em] uppercase text-ink/75';
export const MONO_SMALL =
  'font-mono text-[10.5px] font-light tracking-[0.04em] uppercase text-ink/70';
export const BODY = 'text-[13.5px] font-light leading-[1.6] text-ink/85';
export const LEDE =
  'text-[15px] md:text-[16px] font-light leading-[1.65] text-ink/85 max-w-[52ch]';
export const TITLE =
  'font-display display-hero-axis text-[23px] leading-[1.25] tracking-[-0.025em] text-ink';
export const TEXT_BUTTON =
  'min-h-[40px] px-2 -mx-2 inline-flex items-center font-mono text-[11px] font-light tracking-[0.05em] uppercase text-ink/80 hover:text-ink transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40 disabled:opacity-35 disabled:cursor-default disabled:hover:text-ink/80';
export const TEXT_LINK =
  'min-h-[36px] inline-flex items-center text-ink underline underline-offset-4 decoration-ink/30 hover:decoration-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40';
export const CODE_PANEL =
  'border border-ink/15 bg-ink/[0.025] font-mono text-[12px] font-light leading-[1.7] text-ink/85';

/** Selectable option: hairline box; pressed reads as the featured-tier tint. */
export function toggleClass(pressed: boolean, extra = ''): string {
  return `min-h-[40px] border transition-colors cursor-pointer text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40 ${
    pressed
      ? 'border-ink/60 bg-ink/[0.06] text-ink'
      : 'border-ink/15 text-ink/75 hover:border-ink/35 hover:text-ink'
  } ${extra}`;
}

export function buildMailto(subject: string, body?: string): string {
  const parts = [`subject=${encodeURIComponent(subject)}`];
  if (body) parts.push(`body=${encodeURIComponent(body)}`);
  return `mailto:${STUDIO_EMAIL}?${parts.join('&')}`;
}

/** Emphasised phrase inside a statement: full ink against the softer line. */
export function Em({ children }: { children: ReactNode }) {
  return <em className="not-italic text-ink">{children}</em>;
}

interface SectionProps {
  id?: string;
  /** Only where the original page numbered the section. */
  index?: string;
  label: string;
  children: ReactNode;
}

/** Mono label column on the left, content on the right, ink/15 hairline above. */
export function Section({ id, index, label, children }: SectionProps) {
  return (
    <section
      id={id}
      aria-label={label}
      className="w-full border-t border-ink/15 py-12 md:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10"
    >
      <div className={`lg:col-span-3 ${MONO_LABEL}`}>
        {index && <span className="tabular-nums">{index} — </span>}
        {label}
      </div>
      <div className="lg:col-span-9 min-w-0">{children}</div>
    </section>
  );
}

/**
 * Large thin statement. With `split`, the line is set softer and the phrase
 * wrapped in <Em> carries full ink, as the original pages did.
 */
export function Statement({
  children,
  as: Tag = 'p',
  split = false,
}: {
  children: ReactNode;
  as?: 'p' | 'h2' | 'h3';
  split?: boolean;
}) {
  return (
    <Tag
      className={`font-display display-hero-axis text-[clamp(1.6rem,3vw,2.75rem)] leading-[1.08] tracking-[-0.03em] -ml-[0.02em] max-w-[30ch] text-balance ${
        split ? 'text-ink/60' : 'text-ink'
      }`}
    >
      {children}
    </Tag>
  );
}

/** Hairline-topped cards in a responsive grid (principles, deliverables). */
export function HairlineGrid({
  items,
  cols = 3,
}: {
  items: readonly { title: string; body: ReactNode; kicker?: string; note?: string }[];
  cols?: 2 | 3 | 4;
}) {
  const colClass =
    cols === 4
      ? 'sm:grid-cols-2 lg:grid-cols-4'
      : cols === 2
        ? 'sm:grid-cols-2'
        : 'sm:grid-cols-2 lg:grid-cols-3';
  return (
    <div className={`grid grid-cols-1 ${colClass} gap-x-8 gap-y-8`}>
      {items.map((item) => (
        <div key={item.title} className="border-t border-ink/15 pt-4">
          {item.kicker && <div className={`${MONO_SMALL} mb-3`}>{item.kicker}</div>}
          <h3 className={TITLE}>{item.title}</h3>
          <p className={`mt-2 ${BODY}`}>{item.body}</p>
          {item.note && <p className={`mt-3 ${MONO_SMALL}`}>{item.note}</p>}
        </div>
      ))}
    </div>
  );
}

/** Numbered process steps: mono index on a hairline, title, body. */
export function Steps({
  steps,
  cols = 4,
}: {
  steps: readonly { title: string; body: string; tag?: string; out?: string }[];
  cols?: 3 | 4;
}) {
  return (
    <ol
      className={`grid grid-cols-1 sm:grid-cols-2 ${
        cols === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
      } gap-x-8 gap-y-10`}
    >
      {steps.map((step, i) => (
        <li key={step.title} className="border-t border-ink/15 pt-3">
          <div className={`flex items-center justify-between gap-4 ${MONO_SMALL}`}>
            <span className="tabular-nums">{String(i + 1).padStart(2, '0')}</span>
            {step.tag && <span>{step.tag}</span>}
          </div>
          <h3 className={`mt-6 ${TITLE}`}>{step.title}</h3>
          <p className={`mt-2 ${BODY}`}>{step.body}</p>
          {step.out && <p className={`mt-3 ${MONO_SMALL}`}>{step.out}</p>}
        </li>
      ))}
    </ol>
  );
}

/** Label / value rows, as in the plate's Project Details list. */
export function DetailRows({
  rows,
}: {
  rows: readonly { label: string; value: ReactNode; note?: string }[];
}) {
  return (
    <dl className="divide-y divide-ink/10 border-t border-b border-ink/10">
      {rows.map((row) => (
        <div
          key={row.label}
          className="py-2.5 flex items-baseline justify-between gap-4 text-[12.5px]"
        >
          <dt className="font-mono text-ink/70 font-light uppercase tracking-[0.04em] text-[10.5px] shrink-0">
            {row.label}
          </dt>
          <dd className="font-light text-ink text-right">
            {row.value}
            {row.note && (
              <span className="block mt-0.5 text-ink/70 text-[12px]">{row.note}</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Two-column rows: term on the left, explanation on the right. */
export function SpecRows({
  rows,
  termClass = TITLE,
}: {
  rows: readonly { term: string; body: ReactNode; meta?: string }[];
  termClass?: string;
}) {
  return (
    <ul className="divide-y divide-ink/10 border-t border-b border-ink/10">
      {rows.map((row) => (
        <li
          key={row.term}
          className="py-5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-8"
        >
          <div className="md:col-span-5">
            <div className={termClass}>{row.term}</div>
            {row.meta && <div className={`mt-1 ${MONO_SMALL}`}>{row.meta}</div>}
          </div>
          <div className={`md:col-span-7 ${BODY}`}>{row.body}</div>
        </li>
      ))}
    </ul>
  );
}

/** Small mono caption under a figure or demo. */
export function Caption({ children }: { children: ReactNode }) {
  return <p className={`mt-4 ${MONO_SMALL}`}>{children}</p>;
}

/** Closing call to action, set like the plate title with a softer second line. */
export function ClosingStatement({
  first,
  second,
}: {
  first: string;
  second?: string;
}) {
  return (
    <h2 className="font-display display-hero-axis text-[clamp(2.25rem,4.8vw,4.75rem)] leading-[0.92] tracking-[-0.04em] -ml-[0.03em] text-ink text-balance">
      <span className="block">{first}</span>
      {second && (
        <>
          {' '}
          <span className="block text-ink/55">{second}</span>
        </>
      )}
    </h2>
  );
}

/** Footer line that closes each case study. */
export function StudyFooter({ left, right }: { left: string; right?: string }) {
  return (
    <footer className="w-full border-t border-ink/15 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-mono text-[11px] font-light tracking-[0.03em] uppercase text-ink/80">
      <span>{left}</span>
      {right && <span>{right}</span>}
    </footer>
  );
}

/** The original pages' masthead cells, verbatim: a line and its sub-line. */
export function HeaderFacts({
  cells,
}: {
  cells: readonly { main: string; sub: string }[];
}) {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 max-w-[640px]">
      {cells.map((cell) => (
        <div key={cell.main} className="border-t border-ink/15 pt-3">
          <dt className="font-mono text-[11px] font-light tracking-[0.05em] uppercase text-ink">
            {cell.main}
          </dt>
          <dd className={`mt-1 ${MONO_SMALL}`}>{cell.sub}</dd>
        </div>
      ))}
    </dl>
  );
}
