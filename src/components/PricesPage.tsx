import { m, useReducedMotion } from 'framer-motion';
import {
  EDITORIAL_EASE,
  PRICING_TIERS,
  type NavActionKey,
} from '../data/studioData';
import { PrismaticActionButton } from './PrismaticContactButton';
import StudioHeader from './StudioHeader';
import PricesBackdrop from './PricesBackdrop';
import { SteelHeadingLayers } from './PerspectiveHeadline3D';
import TierScene from './TierScene';

interface PricesPageProps {
  onBackHome: () => void;
  onNavSelect: (key: NavActionKey) => void;
  isModalOpen: boolean;
}

// The home headline's satin-black steel and type (PerspectiveHeadline3D):
// one line from 640px wide, "STUDIO" over "PRICES" on phones.
const TITLE_TYPE_CLASS =
  'display-hero-mona hero-3d-type leading-[0.82] tracking-[-0.04em] uppercase whitespace-nowrap';

function TitleWords() {
  return (
    <>
      <span className="block sm:inline">STUDIO</span>{' '}
      <span className="block sm:inline">PRICES</span>
    </>
  );
}

// Geist 200 figures; the $ at half size with its top on the figures' cap line
function PriceFigure({ display, numeric }: { display: string; numeric: boolean }) {
  if (numeric && display.startsWith('$')) {
    return (
      <p className="price-figure">
        <span className="price-currency">$</span>
        {display.slice(1)}
      </p>
    );
  }
  return <p className="price-figure price-figure--word">{display}</p>;
}

export default function PricesPage({
  onBackHome,
  onNavSelect,
  isModalOpen,
}: PricesPageProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());

  return (
    <section
      id="prices-page"
      aria-label="PromptWorks Studio Pricing"
      className="prices-page relative w-full min-h-dvh font-sans flex flex-col overflow-hidden"
    >
      <PricesBackdrop />

      <StudioHeader
        activeView="prices"
        tone="daylight"
        onHomeClick={onBackHome}
        onNavSelect={onNavSelect}
        paused={isModalOpen}
      />

      <div className="relative z-10 flex-1 w-full px-5 md:px-10 lg:px-[64px] pt-6 md:pt-7 pb-5 flex flex-col gap-8 md:gap-9">
        {/* Steel title; copy and the way home on the right */}
        <m.div
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: EDITORIAL_EASE }}
          className="w-full flex flex-col lg:flex-row lg:items-end justify-between gap-5 lg:gap-10"
        >
          <div className="hero-3d prices-title -ml-[0.03em] select-none">
            <SteelHeadingLayers typeClass={TITLE_TYPE_CLASS}>
              <TitleWords />
            </SteelHeadingLayers>
          </div>

          <div className="flex flex-col lg:items-end gap-3 lg:pb-[8px] shrink-0">
            <p className="prices-ink-2 max-w-[300px] font-sans text-[11.5px] leading-[1.55] font-light tracking-[0.02em] lg:text-right">
              Three ways to work with us, from a focused one-page website to a
              fully custom digital experience.
            </p>

            <button
              type="button"
              onClick={onBackHome}
              className="prices-ink-2 self-start lg:self-end min-h-[36px] px-2 -mx-2 inline-flex items-center font-sans text-[11px] font-light tracking-[0.05em] uppercase hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[rgb(22_21_20/0.4)]"
            >
              ← Back to home
            </button>
          </div>
        </m.div>

        {/* Three open columns split by hairlines, each topped by its scene */}
        <div role="list" aria-label="Project pricing tiers" className="prices-tiers">
          {PRICING_TIERS.map((tier, index) => (
            <m.article
              key={tier.id}
              role="listitem"
              initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.5,
                delay: prefersReducedMotion ? 0 : 0.06 + index * 0.06,
                ease: EDITORIAL_EASE,
              }}
              className={`prices-tier ${tier.featured ? 'prices-tier--featured' : ''}`}
            >
              <TierScene tierId={tier.id} />

              <p className="font-sans text-[11px] font-normal tracking-[0.18em] uppercase">
                {tier.title}
              </p>

              <div className="mt-6 lg:mt-7">
                <PriceFigure display={tier.priceDisplay} numeric={tier.priceIsNumeric} />
                <p className="prices-ink-2 mt-4 font-sans text-[10.5px] font-light tracking-[0.16em] uppercase">
                  {tier.priceNote}
                </p>
              </div>

              <span aria-hidden="true" className="prices-rule mt-6 mb-5" />

              <p className="text-[13.5px] font-light leading-[1.65] max-w-[36ch]">
                {tier.description}
              </p>

              <ul className="prices-list">
                {tier.deliverables.map((item) => (
                  <li key={item} className="text-[12.5px] font-light">
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-auto pt-7">
                <PrismaticActionButton
                  label={tier.ctaLabel}
                  icon="arrow-right"
                  onClick={() => onNavSelect('CONTACT')}
                  tone="daylight"
                />
              </div>
            </m.article>
          ))}
        </div>

        {/* Quiet inquiry footer */}
        <m.footer
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{
            duration: 0.4,
            delay: prefersReducedMotion ? 0 : 0.2,
            ease: EDITORIAL_EASE,
          }}
          className="mt-auto w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-sans text-[11px] font-light tracking-[0.03em] uppercase"
        >
          <div className="flex flex-col gap-1">
            <span>Not sure which approach is right for you?</span>
            <span className="prices-ink-2 normal-case">
              Tell us a little about your project. We&apos;ll help you find the
              right starting point.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavSelect('CONTACT')}
            className="min-h-[36px] inline-flex items-center tracking-[0.02em] whitespace-nowrap underline underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[rgb(22_21_20/0.4)]"
          >
            Contact the studio →
          </button>
        </m.footer>
      </div>
    </section>
  );
}
