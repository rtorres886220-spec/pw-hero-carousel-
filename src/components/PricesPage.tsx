import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  EDITORIAL_EASE,
  PRICING_TIERS,
  STUDIO_EMAIL,
  type NavActionKey,
} from '../data/studioData';
import { useGoboParallax } from '../hooks/useGoboParallax';
import StudioHeader from './StudioHeader';
import SunlitStudioBackdrop from './SunlitStudioBackdrop';

function buildTierMailto(tier: (typeof PRICING_TIERS)[number]): string {
  const price = tier.priceIsNumeric ? ` (${tier.priceDisplay})` : '';
  const subject = `${tier.title}${price} — project inquiry`;
  return `mailto:${STUDIO_EMAIL}?subject=${encodeURIComponent(subject)}`;
}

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const goboParallaxRef = useRef<HTMLDivElement | null>(null);
  const overlayOpen = isModalOpen || mobileMenuOpen;

  useGoboParallax(goboParallaxRef, overlayOpen, prefersReducedMotion);

  return (
    <section
      id="prices-page"
      aria-label="Promptworks Studio Pricing"
      className="relative w-full min-h-dvh bg-daylight text-ink font-sans flex flex-col justify-between overflow-hidden"
    >
      <SunlitStudioBackdrop
        parallaxRef={goboParallaxRef}
        paused={overlayOpen}
      />

      <StudioHeader
        activeView="prices"
        onHomeClick={onBackHome}
        onNavSelect={onNavSelect}
        onMobileMenuChange={setMobileMenuOpen}
        paused={overlayOpen}
      />

      <div className="relative z-10 flex-1 w-full px-5 md:px-10 lg:px-[64px] pt-6 md:pt-8 pb-6 flex flex-col justify-between gap-10 md:gap-12">
        {/* Asymmetric Hero-Matched Header Split */}
        <motion.div
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: EDITORIAL_EASE }}
          className="w-full flex flex-col sm:flex-row sm:items-stretch justify-between gap-6"
        >
          <h1 className="font-display display-prices-axis text-[clamp(2.5rem,5.7vw,6.25rem)] leading-[0.85] tracking-[-0.05em] -ml-[0.03em] uppercase text-ink select-none">
            <span className="block">STUDIO</span>
            <span className="block">
              <span className="invisible select-none" aria-hidden="true">
                S
              </span>
              PRICES
            </span>
          </h1>

          <div className="flex flex-col justify-between sm:items-end gap-4">
            <p className="max-w-[265px] text-[10.5px] leading-[1.35] font-medium tracking-[0.01em] uppercase text-ink sm:text-right">
              TRANSPARENT INVESTMENT TIERS FOR INDEPENDENT BRANDS, EDITORIAL
              LAUNCHES, AND CUSTOM DIGITAL FLAGSHIPS.
            </p>

            <button
              type="button"
              onClick={onBackHome}
              className="self-start sm:self-end text-[10.5px] font-medium tracking-[0.06em] uppercase text-ink/70 hover:text-ink transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40"
            >
              ← Back to Showcase
            </button>
          </div>
        </motion.div>

        {/* Three Architectural Editorial Pricing Columns */}
        <div
          role="list"
          aria-label="Project pricing tiers"
          className="w-full grid grid-cols-1 md:grid-cols-3 items-stretch border-t border-b border-ink/15 divide-y md:divide-y-0 md:divide-x divide-ink/15"
        >
          {PRICING_TIERS.map((tier, index) => (
            <motion.article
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
                  ? 'bg-ink/[0.025] -mx-5 px-5 md:mx-0 md:px-5 lg:px-10'
                  : 'hover:bg-ink/[0.018]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-4 text-[10.5px] font-medium tracking-[0.07em] uppercase text-ink/70">
                  <span>{tier.kicker}</span>
                  <span>{tier.title}</span>
                </div>

                <div className="mt-7 md:mt-9">
                  <p
                    className={`font-display display-prices-axis text-[clamp(2.6rem,9vw,3.5rem)] md:text-[clamp(1.9rem,3.5vw,4.35rem)] leading-[0.9] tracking-[-0.045em] -ml-[0.025em] uppercase text-ink whitespace-nowrap ${
                      tier.priceIsNumeric ? 'tabular-nums' : ''
                    }`}
                  >
                    {tier.priceDisplay}
                  </p>
                  <p className="mt-3 text-[10.5px] font-medium tracking-[0.05em] uppercase text-ink/70">
                    {tier.priceNote}
                  </p>
                </div>

                <p className="mt-6 text-[12.5px] leading-[1.6] text-ink/75 max-w-[34ch]">
                  {tier.description}
                </p>
              </div>

              <div>
                <ul className="mt-8 pt-2 border-t border-ink/10 divide-y divide-ink/8">
                  {tier.deliverables.map((item) => (
                    <li
                      key={item}
                      className="py-2.5 text-[11.5px] tracking-[0.01em] text-ink/82"
                    >
                      {item}
                    </li>
                  ))}
                </ul>

                <a
                  href={buildTierMailto(tier)}
                  className={`mt-6 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-[11.5px] font-medium tracking-[0.02em] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/45 focus-visible:ring-offset-2 focus-visible:ring-offset-daylight ${
                    tier.featured
                      ? 'bg-ink text-daylight hover:bg-ink/85'
                      : 'border border-ink/70 text-ink hover:bg-ink hover:text-daylight'
                  }`}
                >
                  {tier.ctaLabel}
                  <span aria-hidden="true">→</span>
                </a>
              </div>
            </motion.article>
          ))}
        </div>

        {/* Quiet Custom Inquiry Footer Band */}
        <motion.footer
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{
            duration: 0.4,
            delay: prefersReducedMotion ? 0 : 0.2,
            ease: EDITORIAL_EASE,
          }}
          className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10.5px] font-medium tracking-[0.04em] uppercase text-ink/70"
        >
          <span>
            Custom Inquiry · Bespoke builds, motion direction &amp; ongoing
            partnerships
          </span>
          <a
            href={`mailto:${STUDIO_EMAIL}`}
            className="text-ink tracking-[0.03em] whitespace-nowrap underline underline-offset-4 decoration-ink/25 hover:decoration-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40"
          >
            {STUDIO_EMAIL}
          </a>
        </motion.footer>
      </div>
    </section>
  );
}
