import { useState } from 'react';
import { PrismaticActionButton } from '../../PrismaticContactButton';
import BriefComposer from '../BriefComposer';
import {
  BODY,
  Caption,
  ClosingStatement,
  Em,
  HairlineGrid,
  HeaderFacts,
  LEDE,
  MONO_SMALL,
  Section,
  Statement,
  Steps,
  StudyFooter,
  TEXT_LINK,
} from '../kit';

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

const FORMATS = [
  { name: 'Product launches', ratio: '16:9', body: 'Reveal films and launch assets that are ready the day you are.' },
  { name: 'Ads', ratio: '1:1', body: 'Spots cut for the channels you buy, at a standard that holds up on any screen.' },
  { name: 'Explainers', ratio: '16:9', body: 'A complex offer made clear in a single watch.' },
  { name: 'Social campaigns', ratio: '9:16', body: 'Series built for the feed, in the formats each platform asks for.' },
  { name: 'Training', ratio: '4:3', body: 'Onboarding and instructional video for teams and customers.' },
  { name: 'Investor content', ratio: '16:9', body: 'Pitch and update films for the room that decides.' },
  { name: 'Sales content', ratio: '4:5', body: 'Demos and outreach video that move deals forward.' },
] as const;

const PRINCIPLES = [
  { title: 'Custom production workflow', body: 'Shaped around the creative work from day one, rather than forcing projects into rigid templates.' },
  { title: 'A polished, client-ready finish', body: 'Clean pacing, crisp typography, and finished cuts ready for launch across every screen.' },
  { title: 'Nothing wasted', body: 'No coordination overhead and no handoffs between the brief and the final file.' },
];

const STEPS = [
  { title: 'Brief', body: 'You tell us what needs to be on screen.' },
  { title: 'Production', body: 'Our studio workflow builds the video end to end.' },
  { title: 'Delivery', body: 'Finished, client-ready video in every format you need.' },
  { title: 'Revisions', body: 'Turned around at the same pace as the first cut.' },
];

const TRADITIONAL = [
  { label: 'Coordination', weight: 3 },
  { label: 'Shoot', weight: 2.5 },
  { label: 'Reshoots', weight: 2.5 },
  { label: 'Revisions', weight: 3.5 },
];

function ratioValue(ratio: string): number {
  const [w, h] = ratio.split(':').map(Number);
  return w / h;
}

function FormatFrame({ name, ratio }: { name: string; ratio: string }) {
  const r = ratioValue(ratio);
  // Fit the frame inside a 4:3 stage without changing its own ratio.
  const width = r >= 4 / 3 ? 100 : (r / (4 / 3)) * 100;
  return (
    <div className="w-full aspect-[4/3] flex items-center justify-center border border-ink/15">
      <div
        className="bg-[#0a0a0c] text-daylight flex items-end justify-between p-3 transition-[width] duration-300"
        style={{ width: `${width}%`, aspectRatio: ratio.replace(':', ' / ') }}
      >
        <span className="text-[13px] font-light">{name}</span>
        <span className="font-mono text-[10.5px] font-light tracking-[0.04em] text-daylight/80">
          {ratio}
        </span>
      </div>
    </div>
  );
}

export default function VidioAiStudy() {
  const [active, setActive] = useState(0);
  const format = FORMATS[active];

  return (
    <>
      <Section label="VidioAi">
        <Statement as="h2" split>
          The video studio for brands that can’t afford <Em>second best.</Em>
        </Statement>
        <p className={`mt-6 ${LEDE}`}>
          End-to-end video for launches, ads, explainers, social, training,
          investor and sales content. Client-ready, delivered as quick as 24
          hours.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-6">
          <PrismaticActionButton label="Let’s talk" onClick={() => scrollToId('vidioai-talk')} />
          <button
            type="button"
            onClick={() => scrollToId('vidioai-speed')}
            className={`${TEXT_LINK} text-[13.5px] font-light cursor-pointer`}
          >
            How fast we move
          </button>
        </div>
        <div className="mt-10">
          <HeaderFacts
            cells={[
              { main: 'Video production / Studio-grade', sub: 'A PromptWorks studio' },
              { main: 'Product launches / Ads / Explainers / Social', sub: 'One partner, every format' },
            ]}
          />
        </div>
      </Section>

      <Section label="About the studio">
        <Statement>
          VidioAi is PromptWorks’ end-to-end video production practice. Product
          launches, ads, explainers, social campaigns, training, investor and
          sales content: if your team needs it on screen, we deliver it at a
          polished, client-ready standard.
        </Statement>
      </Section>

      <Section label="Formats">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <ul className="lg:col-span-7 divide-y divide-ink/10 border-t border-b border-ink/10">
            {FORMATS.map((f, i) => {
              const isActive = i === active;
              return (
                <li key={f.name}>
                  <button
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    className="w-full py-4 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40"
                  >
                    <span className="flex items-baseline justify-between gap-4">
                      <span
                        className={`font-display display-hero-axis text-[clamp(1.4rem,2.4vw,2rem)] leading-[1.1] tracking-[-0.03em] transition-colors ${
                          isActive ? 'text-ink' : 'text-ink/50'
                        }`}
                      >
                        {f.name}
                      </span>
                      <span className={`${MONO_SMALL} tabular-nums`}>{f.ratio}</span>
                    </span>
                    {/* Every description stays in the page; the active one is shown. */}
                    <span
                      className={`block ${BODY} transition-[opacity,max-height] duration-300 overflow-hidden ${
                        isActive ? 'mt-2 max-h-24 opacity-100' : 'max-h-0 opacity-0'
                      }`}
                    >
                      {f.body}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="lg:col-span-5">
            <FormatFrame name={format.name} ratio={format.ratio} />
            <Caption>Illustrative frames · ratio set by your brief</Caption>
          </div>
        </div>
      </Section>

      <Section label="The studio">
        <Statement split>
          Every project runs on our custom production workflow, shaped with one
          goal: a refined finish with <Em>nothing wasted</Em> between brief and
          delivery. Craft and tooling, tuned together.
        </Statement>
        <div className="mt-12">
          <HairlineGrid items={PRINCIPLES} />
        </div>
        <div className="mt-14">
          <Steps steps={STEPS} />
        </div>
      </Section>

      <Section id="vidioai-speed" label="Speed">
        <Statement>
          Traditional production takes weeks of coordination, reshoots and
          revisions. VidioAi delivers finished, client-ready video as quick as
          24 hours, with revisions turned around the same way.
        </Statement>
        <div className="mt-12 divide-y divide-ink/10 border-t border-b border-ink/10">
          <div className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <div className={`sm:col-span-3 ${MONO_SMALL}`}>Traditional production</div>
            <div className="sm:col-span-9 flex gap-1">
              {TRADITIONAL.map((seg) => (
                <span
                  key={seg.label}
                  className="min-h-[36px] px-2 flex items-center border border-ink/15 bg-ink/[0.06] font-mono text-[10.5px] font-light tracking-[0.04em] uppercase text-ink/70 whitespace-nowrap"
                  style={{ flexGrow: seg.weight, flexBasis: 0 }}
                >
                  {seg.label}
                </span>
              ))}
            </div>
          </div>
          <div className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <div className={`sm:col-span-3 ${MONO_SMALL}`}>
              VidioAi
              <span className="block">Brief to delivery</span>
            </div>
            <div className="sm:col-span-9 flex items-center gap-4">
              <span aria-hidden="true" className="min-h-[36px] w-[6%] min-w-[28px] bg-ink" />
              <span className={MONO_SMALL}>Delivered · revisions at the same pace</span>
            </div>
          </div>
        </div>
        <Caption>Illustration · not to scale</Caption>
        <div className="mt-10 flex flex-col sm:flex-row sm:items-baseline gap-3 sm:gap-6">
          <span className="font-display display-hero-axis text-[clamp(2.25rem,4.8vw,4.75rem)] leading-[0.92] tracking-[-0.04em] text-ink">
            As quick as 24 hours
          </span>
          <span className={MONO_SMALL}>Brief to client-ready cut · revisions at the same pace</span>
        </div>
      </Section>

      <Section id="vidioai-talk" label="Start a project">
        <ClosingStatement first="One partner." second="Every format." />
        <p className={`mt-6 ${LEDE}`}>
          Studio quality, delivered at a pace that changes how fast you can
          launch.
        </p>
        <div className="mt-10">
          <BriefComposer
            label="Your brief"
            hint="Launch, ad, explainer, training. Anything."
            placeholder="Tell us what needs to be on screen, and when…"
            subject="VidioAi — project inquiry"
          />
        </div>
      </Section>

      <StudyFooter left="VidioAi · A PromptWorks studio" right="© 2026 PromptWorks" />
    </>
  );
}
