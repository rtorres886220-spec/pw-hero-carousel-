import type { ReactNode } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import {
  EDITORIAL_EASE,
  PRICING_TIERS,
  type NavActionKey,
} from '../data/studioData';
import { PrismaticActionButton } from './PrismaticContactButton';
import StudioHeader from './StudioHeader';
import PricesBackdrop from './PricesBackdrop';

interface PricesPageProps {
  onBackHome: () => void;
  onNavSelect: (key: NavActionKey) => void;
  isModalOpen: boolean;
}

/**
 * Dimensional steel type for the darkroom: the hero headline's build (extrude,
 * rim, face) lit for a black room. The face is the real text; the two layers
 * behind it repeat the same markup so every glyph lines up.
 */
function NightSteel({
  children,
  as: Tag = 'div',
  className = '',
}: {
  children: ReactNode;
  as?: 'div' | 'h1' | 'p';
  className?: string;
}) {
  return (
    <div className={`night-steel ${className}`}>
      <div aria-hidden="true" className="night-steel-layer night-steel-extrude">
        {children}
      </div>
      <div aria-hidden="true" className="night-steel-layer night-steel-rim">
        {children}
      </div>
      <Tag className="night-steel-face">{children}</Tag>
    </div>
  );
}

function PriceFigure({ display, numeric }: { display: string; numeric: boolean }) {
  if (numeric && display.startsWith('$')) {
    return (
      <>
        <span className="price-currency">$</span>
        {display.slice(1)}
      </>
    );
  }
  const [first, ...rest] = display.split(' ');
  return (
    <>
      <span className="block">{first}</span>
      <span className="block">{rest.join(' ')}</span>
    </>
  );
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
      className="relative w-full min-h-dvh bg-darkroom text-daylight font-sans flex flex-col justify-between overflow-hidden"
    >
      <PricesBackdrop />

      <StudioHeader
        activeView="prices"
        tone="darkroom"
        onHomeClick={onBackHome}
        onNavSelect={onNavSelect}
        paused={isModalOpen}
      />

      <div className="relative z-10 flex-1 w-full px-5 md:px-10 lg:px-[64px] pt-5 md:pt-6 pb-6 flex flex-col gap-8 md:gap-9">
        {/* Title on one line in dimensional steel; copy and way home on the right */}
        <m.div
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: EDITORIAL_EASE }}
          className="w-full flex flex-col lg:flex-row lg:items-end justify-between gap-5 lg:gap-10"
        >
          <NightSteel
            as="h1"
            className="prices-title display-hero-mona night-steel-type uppercase select-none"
          >
            <span className="block sm:inline">STUDIO</span>{' '}
            <span className="block sm:inline">PRICES</span>
          </NightSteel>

          <div className="flex flex-col lg:items-end gap-3 lg:pb-[6px] shrink-0">
            <p className="max-w-[300px] font-sans text-[11px] leading-[1.55] font-light tracking-[0.02em] text-daylight/90 lg:text-right">
              Three ways to work with us, from a focused one-page website to a
              fully custom digital experience.
            </p>

            <button
              type="button"
              onClick={onBackHome}
              className="self-start lg:self-end min-h-[36px] px-2 -mx-2 inline-flex items-center font-sans text-[11px] font-light tracking-[0.05em] uppercase text-daylight/80 hover:text-daylight transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-daylight/40"
            >
              ← Back to home
            </button>
          </div>
        </m.div>

        {/* The price ledger: one machined glass plate, a row per tier */}
        <m.div
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.5,
            delay: prefersReducedMotion ? 0 : 0.06,
            ease: EDITORIAL_EASE,
          }}
          role="list"
          aria-label="Project pricing tiers"
          className="price-ledger"
        >
          {PRICING_TIERS.map((tier) => (
            <article
              key={tier.id}
              role="listitem"
              className={`price-row ${tier.featured ? 'price-row--featured' : ''}`}
            >
              <div className="price-row-figure">
                <p className="mb-4 lg:mb-5 font-sans text-[11px] font-normal tracking-[0.14em] uppercase text-daylight">
                  {tier.title}
                </p>
                <NightSteel
                  as="p"
                  className={`price-figure display-hero-mona night-steel-type uppercase ${
                    tier.priceIsNumeric ? 'tabular-nums' : 'price-figure--word'
                  }`}
                >
                  <PriceFigure
                    display={tier.priceDisplay}
                    numeric={tier.priceIsNumeric}
                  />
                </NightSteel>
                <p className="mt-3 font-sans text-[10.5px] font-light tracking-[0.12em] uppercase text-daylight/75">
                  {tier.priceNote}
                </p>
              </div>

              <p className="price-row-desc text-[13px] font-light leading-[1.62] text-daylight/90 max-w-[38ch]">
                {tier.description}
              </p>

              <ul className="price-row-list">
                {tier.deliverables.map((item) => (
                  <li
                    key={item}
                    className="text-[12px] font-light tracking-[0.01em] text-daylight/88"
                  >
                    {item}
                  </li>
                ))}
              </ul>

              <div className="price-row-cta">
                <PrismaticActionButton
                  label={tier.ctaLabel}
                  icon="arrow-right"
                  onClick={() => onNavSelect('CONTACT')}
                  tone="darkroom"
                />
              </div>
            </article>
          ))}
        </m.div>

        {/* Quiet inquiry footer band */}
        <m.footer
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{
            duration: 0.4,
            delay: prefersReducedMotion ? 0 : 0.2,
            ease: EDITORIAL_EASE,
          }}
          className="mt-auto w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-sans text-[11px] font-light tracking-[0.03em] uppercase text-daylight/90"
        >
          <div className="flex flex-col gap-1 [text-shadow:0_1px_10px_rgba(0,0,0,0.85)]">
            <span>Not sure which approach is right for you?</span>
            <span className="normal-case">
              Tell us a little about your project. We&apos;ll help you find the
              right starting point.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavSelect('CONTACT')}
            className="min-h-[36px] inline-flex items-center text-daylight tracking-[0.02em] whitespace-nowrap underline underline-offset-4 decoration-daylight/30 hover:decoration-daylight transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-daylight/40"
          >
            Contact the studio →
          </button>
        </m.footer>
      </div>
    </section>
  );
}
