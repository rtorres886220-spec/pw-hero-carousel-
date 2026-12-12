import { m, useReducedMotion } from 'framer-motion';
import {
  EDITORIAL_EASE,
  PRICING_TIERS,
  type NavActionKey,
} from '../data/studioData';
import { PrismaticActionButton } from './PrismaticContactButton';
import StudioHeader from './StudioHeader';
import GalleryBackdrop from './GalleryBackdrop';

interface PricesPageProps {
  onBackHome: () => void;
  onNavSelect: (key: NavActionKey) => void;
  isModalOpen: boolean;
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
      <GalleryBackdrop />

      <StudioHeader
        activeView="prices"
        tone="darkroom"
        onHomeClick={onBackHome}
        onNavSelect={onNavSelect}
        paused={isModalOpen}
      />

      <div className="gallery-text-halo relative z-10 flex-1 w-full px-5 md:px-10 lg:px-[64px] pt-6 md:pt-8 pb-6 flex flex-col justify-between gap-10 md:gap-12">
        {/* Asymmetric Hero-Matched Header Split */}
        <m.div
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: EDITORIAL_EASE }}
          className="w-full flex flex-col sm:flex-row sm:items-stretch justify-between gap-6"
        >
          <h1 className="font-display display-hero-axis text-[clamp(2.35rem,5.2vw,5.5rem)] leading-[0.9] tracking-[-0.04em] -ml-[0.03em] uppercase text-daylight select-none">
            <span className="flex items-center">
              STUDIO
              {/* Rule from the title toward the monolith in the backdrop */}
              <span
                aria-hidden="true"
                className="hidden sm:block ml-6 h-px w-[clamp(96px,21vw,420px)] bg-gradient-to-r from-daylight/55 via-daylight/25 to-daylight/0"
              />
            </span>
            <span className="block">
              <span className="invisible select-none" aria-hidden="true">
                S
              </span>
              PRICES
            </span>
          </h1>

          <div className="flex flex-col justify-between sm:items-end gap-3">
            <p className="max-w-[300px] font-mono text-[10.5px] leading-[1.5] font-light tracking-[0.02em] text-daylight sm:text-right">
              Three ways to work with us, from a focused one-page website to a
              fully custom digital experience.
            </p>

            <button
              type="button"
              onClick={onBackHome}
              className="self-start sm:self-end min-h-[40px] px-2 -mx-2 inline-flex items-center font-mono text-[11px] font-light tracking-[0.05em] uppercase text-daylight/90 hover:text-daylight transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-daylight/40"
            >
              ← Back to home
            </button>
          </div>
        </m.div>

        {/* Three Architectural Editorial Pricing Columns */}
        <div
          role="list"
          aria-label="Project pricing tiers"
          className="w-full grid grid-cols-1 md:grid-cols-3 items-stretch border-t border-b border-daylight/15 divide-y md:divide-y-0 md:divide-x divide-daylight/15"
        >
          {PRICING_TIERS.map((tier, index) => (
            <m.article
              key={tier.id}
              role="listitem"
              initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.44,
                delay: prefersReducedMotion ? 0 : 0.06 + index * 0.05,
                ease: EDITORIAL_EASE,
              }}
              className={`flex flex-col justify-between py-8 md:py-10 transition-colors duration-200 cursor-default ${
                index === 0
                  ? 'md:pr-5 lg:pr-10'
                  : index === 1
                    ? 'md:px-5 lg:px-10'
                    : 'md:pl-5 lg:pl-10'
              } ${
                tier.featured
                  ? 'bg-daylight/[0.035] -mx-5 px-5 md:mx-0 md:px-5 lg:px-10'
                  : 'hover:bg-daylight/[0.025]'
              }`}
            >
              <div>
                <div className="font-mono text-[11px] font-light tracking-[0.05em] uppercase text-daylight/90">
                  <span>{tier.title}</span>
                </div>

                <div className="mt-7 md:mt-9">
                  <p
                    className={`font-display display-hero-axis text-[clamp(2.4rem,8vw,3.25rem)] md:text-[clamp(1.75rem,3.1vw,3.35rem)] leading-[0.92] tracking-[-0.035em] -ml-[0.025em] uppercase text-daylight whitespace-nowrap ${
                      tier.priceIsNumeric ? 'tabular-nums' : ''
                    }`}
                  >
                    {tier.priceDisplay}
                  </p>
                  <p className="mt-3 font-mono text-[11px] font-light tracking-[0.04em] uppercase text-daylight/90">
                    {tier.priceNote}
                  </p>
                </div>

                <p className="mt-6 text-[13.5px] font-light leading-[1.6] text-daylight/92 max-w-[34ch]">
                  {tier.description}
                </p>
              </div>

              <div>
                <ul className="mt-8 pt-2 border-t border-daylight/10 divide-y divide-daylight/8">
                  {tier.deliverables.map((item) => (
                    <li
                      key={item}
                      className="py-2.5 text-[12.5px] font-light tracking-[0.01em] text-daylight/92"
                    >
                      {item}
                    </li>
                  ))}
                </ul>

                <div className="mt-7">
                  <PrismaticActionButton
                    label={tier.ctaLabel}
                    icon="arrow-right"
                    onClick={() => onNavSelect('CONTACT')}
                    tone="darkroom"
                  />
                </div>
              </div>
            </m.article>
          ))}
        </div>

        {/* Quiet inquiry footer band */}
        <m.footer
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{
            duration: 0.4,
            delay: prefersReducedMotion ? 0 : 0.2,
            ease: EDITORIAL_EASE,
          }}
          className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-mono text-[11px] font-light tracking-[0.03em] uppercase text-daylight/90"
        >
          <div className="flex flex-col gap-1">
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
