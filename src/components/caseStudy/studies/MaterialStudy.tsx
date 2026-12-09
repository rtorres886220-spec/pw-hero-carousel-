import { PrismaticActionLink } from '../../PrismaticContactButton';
import {
  BODY,
  Caption,
  ClosingStatement,
  LEDE,
  MONO_LABEL,
  MONO_SMALL,
  Section,
  SpecRows,
  Statement,
  StudyFooter,
  TEXT_LINK,
  TITLE,
} from '../kit';

const APP_URL = 'https://material.promptworkstudio.com';

const STATS = [
  { value: '9', unit: '', label: 'EDGAR form types read' },
  { value: '16', unit: '', label: 'Kinds of change flagged' },
  { value: '6', unit: 'h', label: 'Between filing checks' },
];

const FEED = [
  {
    kind: 'Removed language',
    where: '10-K · vs. prior year',
    body: 'A going-concern risk disclosure present in last year’s Risk Factors no longer appears.',
    quote: '“…substantial doubt about our ability to continue as a going concern…”',
    link: 'View passage on EDGAR ↗',
  },
  {
    kind: 'Auditor change',
    where: '8-K · Item 4.01',
    body: 'The company’s independent accountant changed. Detected from the 8-K item code itself.',
    link: 'View filing on EDGAR ↗',
  },
  {
    kind: 'Promise vanished',
    where: '10-Q · MD&A',
    body: 'A forward-looking commitment from the prior comparable filing is no longer restated.',
    link: 'View passage on EDGAR ↗',
  },
];

const SEVERITY = [
  {
    level: 'High',
    body: 'Sorted to the top of your feed and worth opening the day it lands.',
    kinds: ['Litigation', 'Leadership', 'Bankruptcy', 'Non-reliance', 'Restatement', 'Auditor change', 'Late filing', 'Debt trigger', 'Removed language'],
  },
  {
    level: 'Medium',
    body: 'A real signal, but usually one the company disclosed on purpose and through its own governance.',
    kinds: ['Agreement', 'Audit matter', 'Related-party txn', 'Promise vanished'],
  },
  {
    level: 'Low',
    body: 'Context. Tracked so the record is complete, not because it’s an alarm.',
    kinds: ['Basis of consolidation', 'Financials', 'Promise restated'],
  },
];

const HOW = [
  { term: 'Add a company', body: 'A ticker or an SEC CIK number. Companies only — an individual SEC filer is refused rather than tracked, because a person has no 10-K to read.' },
  { term: 'Material reads the filing so you don’t have to', body: 'Leadership, litigation, material agreements, forward-looking commitments, the basis of consolidation — pulled straight out of the filing text, each fact tagged with the verbatim sentence it came from.' },
  { term: 'Everything is checked against the filing’s own words', body: 'If the filing doesn’t support a fact, Material doesn’t report it. A claim is stored only once the filing’s own text backs it up — a fabricated officer that reached the database would reach your inbox, so it never reaches the database.' },
  { term: 'Compared with the right prior filing', body: 'Quarter against the same quarter a year earlier, annual against annual — never a quarter against a full year — so what you see is what actually changed. What a company stopped saying counts as a change too.' },
  { term: 'Stop checking the SEC yourself', body: 'Material watches for new filings and changes so you don’t have to keep refreshing EDGAR — it checks every 6 hours. By default an alert goes out as soon as something turns up; a daily or weekly digest at 9am in your own timezone is the alternative.' },
];

const DRIFT = [
  { name: 'Negative', pct: 38 },
  { name: 'Positive', pct: -12 },
  { name: 'Uncertainty', pct: 61 },
  { name: 'Litigious', pct: 24 },
  { name: 'Constraining', pct: 9 },
  { name: 'Strong modal', pct: -5 },
  { name: 'Weak modal', pct: 17 },
];

const SOURCES = [
  { term: '10-K', body: 'The annual report. Facts extracted and diffed against last year’s, and the only form the independent auditor’s report is read from — its identity, its PCAOB ID, and that year’s Critical Audit Matters.' },
  { term: '10-Q', body: 'The quarterly report. Diffed against both the prior quarter and the same quarter a year earlier, so a figure is never compared against a period it doesn’t belong beside.' },
  { term: '8-K', body: 'Read for new facts, and separately for its own item codes — bankruptcy (1.03), non-reliance on a past financial statement (4.02), an auditor change (4.01), a debt-covenant trigger (2.04). No model needed for those; the item number is the disclosure.' },
  { term: 'NT 10-K / NT 10-Q', body: 'The company telling the SEC its periodic report will be late. Flagged from the form type alone — a filing that hasn’t arrived is itself the signal.' },
  { term: 'DEF 14A', body: 'The proxy statement, read for one thing: related-party transactions, diffed year over year. Its other content is already covered by the same company’s 10-K.' },
  { term: 'Form 4', body: 'Officer and director trades, checked against the company’s own CIK so an affiliate’s shares are never counted as the issuer’s, then joined to changes disclosed near them.' },
  { term: 'UPLOAD / CORRESP', body: 'SEC staff comment letters and the company’s written replies — the regulator’s own questions about a filing, matched to the change nearest each letter’s date.' },
];

const VERIFIED = [
  { term: 'A fact that isn’t in the filing never gets stored', body: 'Material doesn’t treat an AI response as evidence. Every fact carries the verbatim sentence that backs it up, and anything the filing’s own text doesn’t support is dropped before it’s ever stored — not after.' },
  { term: 'The headline figures come from SEC’s data, not from prose', body: 'The four financial-highlight figures are read from SEC’s own XBRL company-facts data. A language model is used only for a figure XBRL has no value for.' },
  { term: 'Every item links back to the filing on EDGAR', body: 'Where the quote is specific enough, the link lands on that exact passage instead of the top of a 300-page document. Where it isn’t, it opens the filing itself. Nothing here asks to be taken on faith.' },
  { term: 'What a company stopped saying counts as a change', body: 'MD&A, Risk Factors and Legal Proceedings are diffed sentence by sentence against the prior comparable filing. When a forward-looking commitment quietly stops being repeated, that’s flagged too — the filing never says why, and neither do we.' },
];

const PLAN_ROWS: readonly [string, string, string][] = [
  ['Best for', 'Every company, full history, instant alerts, and the full analysis', 'Custom terms for teams that need SSO, API access, and dedicated support'],
  ['Companies on your watchlist', 'Unlimited', 'Everything in Pro'],
  ['Dossiers', 'Any company’s', 'Everything in Pro'],
  ['Filing history', 'Full history', 'Everything in Pro'],
  ['Alerts', 'Instant alerts, plus daily or weekly digests', 'Everything in Pro'],
  ['Change feed and financial highlights', 'Included', 'Included'],
  ['Drift score with full category breakdown', 'Included', 'Included'],
  ['Severity ranking and “what they stopped saying”', 'Included', 'Included'],
  ['Promise ledger and SEC comment letters', 'Included', 'Included'],
  ['Related-party transactions, critical audit matters and auditor tracking', 'Included', 'Included'],
  ['Insider-trade alerts', 'Included', 'Included'],
  ['CSV export, memo export and weekly report', 'Included', 'Included'],
  ['Single sign-on (SSO), API access, custom seats', '—', 'Included'],
  ['Custom volume & support', '—', 'Terms tailored per deal'],
];

function DriftBar({ pct }: { pct: number }) {
  const width = Math.min(50, (Math.abs(pct) / 61) * 50);
  return (
    <span className="relative block h-[6px] w-full bg-ink/[0.06]" aria-hidden="true">
      <span className="absolute left-1/2 top-[-3px] bottom-[-3px] w-px bg-ink/30" />
      <span
        className="absolute top-0 bottom-0 bg-ink/70"
        style={pct >= 0 ? { left: '50%', width: `${width}%` } : { right: '50%', width: `${width}%` }}
      />
    </span>
  );
}

export default function MaterialStudy() {
  return (
    <>
      <Section label="Overview">
        <Statement as="h2">
          Know what changed in a company’s latest SEC filing.
        </Statement>
        <p className={`mt-4 ${TITLE}`}>Every change links back to the exact passage.</p>
        <p className={`mt-6 ${LEDE}`}>
          Material watches public companies’ SEC filings so you don’t have to
          read them yourself. Every new filing is checked against its own words
          and compared with the right prior period — then you see exactly what
          changed: litigation, leadership, agreements, restatements, and the
          disclosures that quietly disappeared.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-6">
          <PrismaticActionLink href={`${APP_URL}/login`} label="Track a company" />
          <button
            type="button"
            onClick={() =>
              document.getElementById('material-plans')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            className={`${TEXT_LINK} text-[13.5px] font-light cursor-pointer`}
          >
            See pricing
          </button>
          <a href={`${APP_URL}/login`} target="_blank" rel="noopener noreferrer" className={`${TEXT_LINK} text-[13.5px] font-light`}>
            Sign in<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>

        <dl className="mt-12 grid grid-cols-1 sm:grid-cols-3 border-t border-b border-ink/15 divide-y sm:divide-y-0 sm:divide-x divide-ink/15">
          {STATS.map((s) => (
            <div key={s.label} className="py-6 sm:px-6 first:sm:pl-0">
              <dd className="font-display display-hero-axis text-[clamp(2.4rem,4vw,3.35rem)] leading-[0.92] tracking-[-0.035em] text-ink tabular-nums">
                {s.value}
                {s.unit && <span className="text-[0.45em] tracking-normal">{s.unit}</span>}
              </dd>
              <dt className={`mt-3 ${MONO_SMALL}`}>{s.label}</dt>
            </div>
          ))}
        </dl>

        <figure className="mt-12 max-w-[760px]">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-ink/15">
            <span className={MONO_LABEL}>What lands in your feed</span>
            <span className={MONO_SMALL}>Example</span>
          </div>
          <ul className="divide-y divide-ink/10 border-b border-ink/10">
            {FEED.map((item) => (
              <li key={item.kind} className="py-4">
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <span className="font-mono text-[11px] font-light tracking-[0.05em] uppercase text-ink">
                    ● {item.kind}
                  </span>
                  <span className={MONO_SMALL}>{item.where}</span>
                </div>
                <p className={`mt-2 ${BODY}`}>{item.body}</p>
                {item.quote && (
                  <p className="mt-2 pl-4 border-l border-ink/30 text-[13px] font-light italic text-ink/75">
                    {item.quote}
                  </p>
                )}
                <p className={`mt-2 ${MONO_SMALL}`}>{item.link}</p>
              </li>
            ))}
          </ul>
          <figcaption className={`mt-4 ${MONO_SMALL}`}>
            Illustrative alert. In the product, every item comes from a real
            filing and carries its own source link.
          </figcaption>
        </figure>
      </Section>

      <Section label="What we watch for">
        <Statement as="h2">
          Sixteen kinds of change, ranked by how much they matter.
        </Statement>
        <ul className="mt-10 divide-y divide-ink/10 border-t border-b border-ink/10">
          {SEVERITY.map((tier) => (
            <li key={tier.level} className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8">
              <div className="md:col-span-4">
                <h3 className={TITLE}>{tier.level}</h3>
                <p className={`mt-1 ${BODY}`}>{tier.body}</p>
              </div>
              <ul className="md:col-span-8 flex flex-wrap content-start gap-2">
                {tier.kinds.map((kind) => (
                  <li
                    key={kind}
                    className="min-h-[30px] px-3 inline-flex items-center border border-ink/20 font-mono text-[10.5px] font-light tracking-[0.04em] uppercase text-ink/85"
                  >
                    {kind}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Section>

      <Section label="How it works">
        <ol className="divide-y divide-ink/10 border-t border-b border-ink/10">
          {HOW.map((step, i) => (
            <li key={step.term} className="py-5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-8">
              <span className={`md:col-span-1 ${MONO_SMALL} tabular-nums pt-1`}>
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className={`md:col-span-4 ${TITLE}`}>{step.term}</h3>
              <p className={`md:col-span-7 ${BODY}`}>{step.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section label="Drift score">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7">
            <Statement as="h2">How far a filing’s language moved, in one number.</Statement>
            <p className={`mt-6 ${LEDE}`}>
              Every 10‑K and 10‑Q’s Management’s Discussion and Analysis is
              measured across seven categories of financial language and
              compared with the prior quarter or the same period a year earlier.
              You get a score from 0 to 100 and the category that moved most —
              so a rewrite that slips past a read-through doesn’t slip past
              this.
            </p>
            <p className="mt-4 text-[13.5px] font-light italic text-ink/75">
              A measure of the language, not a verdict on the company.
            </p>
            <div className="mt-8 border-t border-ink/15 pt-4">
              <div className={MONO_SMALL}>The method</div>
              <h3 className={`mt-3 ${TITLE}`}>Loughran-McDonald financial sentiment word lists</h3>
              <p className={`mt-2 ${BODY}`}>
                The standard vocabulary of academic finance research.
                General-purpose sentiment tools read words like “liability” and
                “tax” as bad news; these lists were built from 10‑K filings
                themselves, so ordinary accounting language isn’t mistaken for a
                warning sign. Used with the authors’ permission.
              </p>
            </div>
          </div>
          <figure className="lg:col-span-5 border border-ink/15 p-5 md:p-6">
            <div className="flex items-center justify-between gap-4">
              <span className={MONO_LABEL}>Filing language drift</span>
              <span className={MONO_SMALL}>Example</span>
            </div>
            <p className="mt-5 flex items-baseline gap-2">
              <span className="font-display display-hero-axis text-[clamp(2.4rem,4vw,3.35rem)] leading-[0.92] tracking-[-0.035em] text-ink tabular-nums">
                30.0
              </span>
              <span className={MONO_SMALL}>/ 100</span>
            </p>
            <p className={`mt-3 ${BODY}`}>
              vs. the same period a year earlier — largest shift in{' '}
              <strong className="font-normal text-ink">Uncertainty</strong> word usage.
            </p>
            <ul className="mt-5 pt-3 border-t border-ink/10 space-y-2.5">
              {DRIFT.map((d) => (
                <li key={d.name} className="grid grid-cols-[96px_1fr_44px] items-center gap-3">
                  <span className="text-[12.5px] font-light text-ink/85">{d.name}</span>
                  <DriftBar pct={d.pct} />
                  <span className="font-mono text-[10.5px] font-light text-ink/80 text-right tabular-nums">
                    {d.pct > 0 ? `+${d.pct}%` : `−${Math.abs(d.pct)}%`}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-2 grid grid-cols-[96px_1fr_44px] gap-3">
              <span />
              <span className={`flex justify-between ${MONO_SMALL}`}>
                <span>Used less</span>
                <span>Used more</span>
              </span>
            </div>
            <figcaption className={`mt-5 pt-3 border-t border-ink/10 ${MONO_SMALL}`}>
              Illustrative figures. On a real dossier, the score is computed
              from the company’s own filings.
            </figcaption>
          </figure>
        </div>
      </Section>

      <Section label="What we read">
        <SpecRows
          rows={SOURCES}
          termClass="font-mono text-[12px] font-light tracking-[0.04em] uppercase text-ink"
        />
      </Section>

      <Section label="Checked, not guessed">
        <Statement as="h2">AI reads it. The filing proves it.</Statement>
        <div className="mt-10">
          <SpecRows rows={VERIFIED} />
        </div>
      </Section>

      <Section id="material-plans" label="Plans & pricing">
        <Statement as="h2">Simple, transparent pricing.</Statement>
        <div className="mt-10 hidden sm:block">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">Compare plans</caption>
            <thead>
              <tr className="border-t border-b border-ink/15 align-bottom">
                <th scope="col" className={`py-4 pr-6 w-[38%] font-normal ${MONO_LABEL}`}>
                  Compare plans
                </th>
                <th scope="col" className="py-4 pr-6 font-normal">
                  <span className={MONO_SMALL}>Pro</span>
                  <span className="mt-2 flex items-baseline gap-1">
                    <span className="font-display display-hero-axis text-[clamp(1.75rem,3.1vw,3.35rem)] leading-[0.92] tracking-[-0.035em] text-ink tabular-nums">
                      $39
                    </span>
                    <span className={MONO_SMALL}>/month</span>
                  </span>
                  <span className="mt-2 block text-[12.5px] font-light text-ink/75">
                    or $390/year, billed annually (2 months free)
                  </span>
                </th>
                <th scope="col" className="py-4 font-normal">
                  <span className={MONO_SMALL}>Enterprise</span>
                  <span className="mt-2 block font-display display-hero-axis text-[clamp(1.75rem,3.1vw,3.35rem)] leading-[0.92] tracking-[-0.035em] text-ink">
                    Contact us
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {PLAN_ROWS.map(([feature, pro, ent]) => (
                <tr key={feature}>
                  <th scope="row" className="py-2.5 pr-6 font-mono text-[10.5px] font-light tracking-[0.04em] uppercase text-ink/70 align-top">
                    {feature}
                  </th>
                  <td className="py-2.5 pr-6 text-[12.5px] font-light text-ink align-top">{pro}</td>
                  <td className="py-2.5 text-[12.5px] font-light text-ink align-top">{ent}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-b border-ink/15">
                <td className="py-5 pr-6" />
                <td className="py-5 pr-6">
                  <PrismaticActionLink href={`${APP_URL}/pricing`} label="Upgrade to Pro" />
                </td>
                <td className="py-5">
                  <a href="mailto:sales@material.app" className={`${TEXT_LINK} text-[13.5px] font-light`}>
                    Contact us
                  </a>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        <div className="mt-10 sm:hidden space-y-10">
          <div className="border-t border-ink/15">
            <div className="py-4 border-b border-ink/15">
              <span className={MONO_SMALL}>Pro</span>
              <span className="mt-2 flex items-baseline gap-1">
                <span className="font-display display-hero-axis text-[clamp(1.75rem,3.1vw,3.35rem)] leading-[0.92] tracking-[-0.035em] text-ink tabular-nums">
                  $39
                </span>
                <span className={MONO_SMALL}>/month</span>
              </span>
              <span className="mt-2 block text-[12.5px] font-light text-ink/75">
                or $390/year, billed annually (2 months free)
              </span>
            </div>
            <dl className="divide-y divide-ink/10">
              {PLAN_ROWS.map(([feature, pro]) => (
                <div key={feature} className="py-2.5 grid grid-cols-2 gap-4">
                  <dt className="font-mono text-[10.5px] font-light tracking-[0.04em] uppercase text-ink/70">{feature}</dt>
                  <dd className="text-[12.5px] font-light text-ink">{pro}</dd>
                </div>
              ))}
            </dl>
            <div className="py-5 border-t border-b border-ink/15">
              <PrismaticActionLink href={`${APP_URL}/pricing`} label="Upgrade to Pro" />
            </div>
          </div>
          <div className="border-t border-ink/15">
            <div className="py-4 border-b border-ink/15">
              <span className={MONO_SMALL}>Enterprise</span>
              <span className="mt-2 block font-display display-hero-axis text-[clamp(1.75rem,3.1vw,3.35rem)] leading-[0.92] tracking-[-0.035em] text-ink">
                Contact us
              </span>
            </div>
            <dl className="divide-y divide-ink/10">
              {PLAN_ROWS.map(([feature, , ent]) => (
                <div key={feature} className="py-2.5 grid grid-cols-2 gap-4">
                  <dt className="font-mono text-[10.5px] font-light tracking-[0.04em] uppercase text-ink/70">{feature}</dt>
                  <dd className="text-[12.5px] font-light text-ink">{ent}</dd>
                </div>
              ))}
            </dl>
            <div className="py-5 border-t border-b border-ink/15">
              <a href="mailto:sales@material.app" className={`${TEXT_LINK} text-[13.5px] font-light`}>
                Contact us
              </a>
            </div>
          </div>
        </div>
        <Caption>Enterprise contact: sales@material.app</Caption>
      </Section>

      <section
        aria-label="Start tracking"
        className="w-full border-t border-ink/15 py-12 md:py-16 lg:py-20"
      >
        <ClosingStatement first="Start with one company" second="you already care about." />
        <p className={`mt-6 ${LEDE}`}>
          Its most recent filing is read the moment you add it, and every
          filing after that is compared against the one before it.
        </p>
        <div className="mt-7">
          <PrismaticActionLink href={`${APP_URL}/login`} label="Track a company" />
        </div>
      </section>

      <p className={`pb-6 max-w-[90ch] ${BODY}`}>
        Material reports what companies disclosed in their own filings to the
        SEC, with a link to the source for every item. It is not investment
        advice, and it is not affiliated with or endorsed by the U.S.
        Securities and Exchange Commission.
      </p>
      <StudyFooter left="Material © 2026" />
    </>
  );
}
