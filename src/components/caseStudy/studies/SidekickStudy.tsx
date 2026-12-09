import {
  BODY,
  ClosingStatement,
  DetailRows,
  Em,
  HairlineGrid,
  LEDE,
  MONO_LABEL,
  MONO_SMALL,
  Section,
  Statement,
  StudyFooter,
  TEXT_BUTTON,
  TITLE,
} from '../kit';

const PILLARS = [
  { title: 'Beside', note: 'Any page you open' },
  { title: 'Scoped', note: 'Only the tabs you choose' },
  { title: 'Checked', note: 'Answers tied to the page' },
  { title: 'Yours', note: 'Your key stays in your browser' },
];

const ARC = [
  { title: 'Understand', body: 'Sidekick reads the page you are on and works out what you are asking for.' },
  { title: 'Act', body: 'It answers, or takes the steps on the page, only within the tabs you have given it.' },
  { title: 'Verify', body: 'Before anything counts, it is checked against the page itself. What can’t be backed up doesn’t get through.' },
];

const CAPABILITIES = [
  { kicker: 'Citations', title: 'Click to see the source.', body: 'Answers carry quotes from the page. Click a citation and the page scrolls to and highlights the exact text.' },
  { kicker: 'Forms', title: 'Knows when to stop and ask.', body: 'Sidekick can work through multi-step forms, and it pauses for you on personal or ambiguous questions rather than guessing.' },
  { kicker: 'Scope', title: 'Works where you point it.', body: 'Group the tabs you want Sidekick to use. Everything outside that group stays untouched.' },
  { kicker: 'Control', title: 'You stay in charge.', body: 'Stop a task at any moment with a single key, and approve anything consequential before it happens.' },
];

// Marker positions measured on the panel screenshot (percent of its box).
const PANEL_PARTS = [
  { title: 'Wordmark', body: 'Sidekick folds to Sᵏ when you scroll or click it.', left: 40, top: 2.3 },
  { title: 'Tab group', body: 'The Sidekick tab group sets what Sidekick may touch, with a one-click new tab.', left: 30, top: 6.9 },
  { title: 'Controls', body: 'New chat, history, settings, health check and a command cheat sheet.', left: 57, top: 2.3 },
  { title: 'Living globe', body: 'A real-time 3D particle globe that rests while the panel is hidden.', left: 50, top: 30 },
  { title: 'Starting prompt', body: '“A little clarity. A new perspective.” with suggested places to begin.', left: 92, top: 71.5 },
  { title: 'Composer', body: 'One field for every task, from a quick answer to a multi-step run.', left: 62, top: 90.8 },
];

const HEALTH = [
  { title: 'Connection', body: 'Confirms your key is set up and working.' },
  { title: 'Current page', body: 'Tells you when a page can’t be used, and why.' },
  { title: 'Readiness', body: 'Spots and repairs tabs that were open before install.' },
];

const TRUST = [
  { kicker: 'Scope', title: 'Only where you allow', body: 'Sidekick acts only in the tabs you have given it.' },
  { kicker: 'Sensitive inputs', title: 'Off-limits by design', body: 'Payment and credential fields are not something Sidekick will fill in for you.' },
  { kicker: 'Evidence', title: 'Grounded in the page', body: 'Quotes and figures in an answer are checked against the page they came from.' },
  { kicker: 'Ownership', title: 'Your key, your browser', body: 'You bring your own API key. It is stored locally in Chrome.' },
];

function scrollToPlateTop(from: HTMLElement) {
  from.closest('[role="dialog"]')?.scrollTo({ top: 0, behavior: 'smooth' });
}

export default function SidekickStudy() {
  return (
    <>
      <Section label="Product overview · Sidekick for Chrome">
        <Statement as="h2" split>
          A browser agent that <Em>proves</Em> what it does.
        </Statement>
        <p className={`mt-6 ${LEDE}`}>
          Sidekick lives in Chrome’s side panel. It reads the page alongside
          you, helps you act on it, and checks its own work before it counts.
        </p>
        <dl className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6">
          {PILLARS.map((p) => (
            <div key={p.title} className="border-t border-ink/15 pt-3">
              <dt className={TITLE}>{p.title}</dt>
              <dd className={`mt-1 ${MONO_SMALL}`}>{p.note}</dd>
            </div>
          ))}
        </dl>
        <figure className="mt-12">
          <div className="w-full bg-[#0a0a0c]">
            <img
              src="/assets/work/sidekick-browser.webp"
              alt="Sidekick open in Chrome’s side panel beside an article, on its starting screen"
              width={2520}
              height={1500}
              loading="lazy"
              decoding="async"
              className="w-full h-auto block"
            />
          </div>
          <figcaption className={`mt-4 ${MONO_SMALL}`}>
            Sidekick on its starting screen, docked beside the page you are
            reading. Article shown is an illustrative stand-in.
          </figcaption>
        </figure>
      </Section>

      <Section index="01" label="The problem">
        <Statement as="h2" split>
          Most browser agents are a chat window with <Em>unchecked hands.</Em>
        </Statement>
        <p className={`mt-6 ${LEDE}`}>
          They answer fluently, act confidently, and fail quietly, with no
          guarantee a quote is real, a number wasn’t invented, or a sensitive
          field stayed untouched.
        </p>
        <div className="mt-10">
          <HairlineGrid
            cols={2}
            items={[
              { kicker: 'Typical agent', title: 'Trusts itself.', body: 'The model picks the target, writes the answer, and grades its own work. Mistakes pass straight through.' },
              { kicker: 'Sidekick', title: 'Checks itself.', body: 'The model proposes. Independent checks decide what is allowed to happen and what counts as an answer.' },
            ]}
          />
        </div>
      </Section>

      <Section index="02" label="How it works">
        <Statement as="h2" split>
          Understand. Act. <Em>Verify.</Em>
        </Statement>
        <p className={`mt-6 ${LEDE}`}>
          Every request follows the same simple arc, so you always know what
          Sidekick did and why.
        </p>
        <ol className="mt-10 max-w-[640px] border-l border-ink/15">
          {ARC.map((step, i) => (
            <li key={step.title} className="relative pl-6 pb-7 last:pb-0">
              <span
                aria-hidden="true"
                className={`absolute -left-[4.5px] top-[9px] w-2 h-2 rounded-full border border-ink ${
                  i === ARC.length - 1 ? 'bg-ink' : 'bg-daylight'
                }`}
              />
              <h3 className={TITLE}>{step.title}</h3>
              <p className={`mt-1 ${BODY}`}>{step.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section index="03" label="Capabilities">
        <Statement as="h2" split>
          Built for the real web, <Em>and for your judgment.</Em>
        </Statement>
        <ul className="mt-10 divide-y divide-ink/10 border-t border-b border-ink/10">
          {CAPABILITIES.map((c) => (
            <li key={c.kicker} className="py-5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-8">
              <div className={`md:col-span-3 ${MONO_SMALL}`}>{c.kicker}</div>
              <h3 className={`md:col-span-4 ${TITLE}`}>{c.title}</h3>
              <p className={`md:col-span-5 ${BODY}`}>{c.body}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section index="04" label="The panel">
        <Statement as="h2" split>
          One quiet surface. <Em>Everything within reach.</Em>
        </Statement>
        <p className={`mt-6 ${LEDE}`}>
          Sidekick opens to a single calm screen: a living globe, a scoped tab
          group, and one place to think out loud.
        </p>
        <div className="mt-12 grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
          <div className="md:col-span-5 lg:col-span-4">
            <div className="relative w-full max-w-[380px] mx-auto bg-[#0a0a0c]">
              <img
                src="/assets/work/sidekick-panel.webp"
                alt="Sidekick side panel on its home starting screen"
                width={880}
                height={1712}
                loading="lazy"
                decoding="async"
                className="w-full h-auto block"
              />
              {PANEL_PARTS.map((part, i) => (
                <span
                  key={part.title}
                  aria-hidden="true"
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-[22px] h-[22px] rounded-full border border-daylight bg-[#0a0a0c]/80 text-daylight font-mono text-[10.5px] leading-[20px] text-center"
                  style={{ left: `${part.left}%`, top: `${part.top}%` }}
                >
                  {i + 1}
                </span>
              ))}
            </div>
          </div>
          <ol className="md:col-span-7 lg:col-span-8 divide-y divide-ink/10 border-t border-b border-ink/10">
            {PANEL_PARTS.map((part, i) => (
              <li key={part.title} className="py-4 grid grid-cols-[34px_1fr] gap-2">
                <span className={`${MONO_SMALL} pt-1 tabular-nums`}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <h4 className={TITLE}>{part.title}</h4>
                  <p className={`mt-1 ${BODY}`}>{part.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      <Section index="05" label="Self-diagnosis">
        <Statement as="h2" split>
          When something is off, it <Em>tells you why.</Em>
        </Statement>
        <p className={`mt-6 ${LEDE}`}>
          A built-in health check looks at your setup from inside the extension
          and offers one-click fixes, so you are never left guessing.
        </p>
        <ul className="mt-10 max-w-[720px] divide-y divide-ink/10 border-t border-b border-ink/10">
          {HEALTH.map((row) => (
            <li key={row.title} className="py-4">
              <div className="flex items-baseline justify-between gap-4">
                <h4 className={TITLE}>{row.title}</h4>
                <span className={MONO_LABEL}>Checked</span>
              </div>
              <p className={`mt-1 ${BODY}`}>{row.body}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section index="06" label="Trust & safety">
        <Statement as="h2" split>
          Limits that don’t depend on <Em>anyone behaving.</Em>
        </Statement>
        <div className="mt-10">
          <HairlineGrid cols={4} items={TRUST} />
        </div>
      </Section>

      <Section index="07" label="Fact sheet">
        <Statement as="h2" split>
          The details, <Em>at a glance.</Em>
        </Statement>
        <div className="mt-10 max-w-[640px]">
          <DetailRows
            rows={[
              { label: 'Product', value: 'Sidekick', note: 'A browser companion for Chrome' },
              { label: 'Platform', value: 'Google Chrome, desktop', note: 'Opens in Chrome’s side panel' },
              { label: 'Access', value: 'Bring your own API key' },
              { label: 'Built by', value: 'PromptWorks' },
            ]}
          />
        </div>
      </Section>

      <section
        aria-label="Closing"
        className="w-full border-t border-ink/15 py-12 md:py-16 lg:py-20 flex flex-col sm:flex-row sm:items-end justify-between gap-6"
      >
        <ClosingStatement first="A clearer view of" second="every page." />
        <button
          type="button"
          className={TEXT_BUTTON}
          onClick={(e) => scrollToPlateTop(e.currentTarget)}
        >
          Back to top ↑
        </button>
      </section>

      <StudyFooter left="Sidekick · Engineered by PromptWorks" />
    </>
  );
}
