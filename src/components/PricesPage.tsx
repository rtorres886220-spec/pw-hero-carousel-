import React, { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { PRICING_TIERS } from '../data/avisionPortfolio';
import { stepLerpProgress } from '../utils/carouselMath';
import StudioHeader from './StudioHeader';
import SunlitStudioBackdrop from './SunlitStudioBackdrop';

interface PricesPageProps {
  onBackHome: () => void;
  onNavSelect: (key: string) => void;
  isModalOpen: boolean;
}

const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function PricesPage({
  onBackHome,
  onNavSelect,
  isModalOpen,
}: PricesPageProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const goboParallaxRef = useRef<HTMLDivElement | null>(null);
  const isModalOpenRef = useRef<boolean>(isModalOpen);
  isModalOpenRef.current = isModalOpen;

  // Match the hero's gentle daylight gobo parallax on mouse movement
  useEffect(() => {
    if (prefersReducedMotion) {
      if (goboParallaxRef.current) {
        goboParallaxRef.current.style.transform = 'none';
      }
      return;
    }

    let tiltX = 0;
    let tiltY = 0;
    let targetX = 0;
    let targetY = 0;
    let rafId: number | null = null;
    let lastTime = 0;
    let viewW = window.innerWidth;
    let viewH = window.innerHeight;

    const tick = (now: number) => {
      rafId = null;
      const dtMs = lastTime > 0 ? now - lastTime : 16.67;
      lastTime = now;

      tiltX = stepLerpProgress(tiltX, targetX, dtMs, 8);
      tiltY = stepLerpProgress(tiltY, targetY, dtMs, 8);

      if (goboParallaxRef.current) {
        const px = tiltX * 4.2;
        const py = -tiltY * 3.4;
        goboParallaxRef.current.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0)`;
      }

      if (
        Math.abs(tiltX - targetX) > 0.01 ||
        Math.abs(tiltY - targetY) > 0.01
      ) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (rafId === null) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || isModalOpenRef.current) return;
      targetX = (e.clientX / Math.max(1, viewW) - 0.5) * 3.6;
      targetY = -(e.clientY / Math.max(1, viewH) - 0.5) * 3.0;
      wake();
    };

    const handleLeave = () => {
      targetX = 0;
      targetY = 0;
      wake();
    };

    const handleResize = () => {
      viewW = window.innerWidth;
      viewH = window.innerHeight;
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerleave', handleLeave, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerleave', handleLeave);
      window.removeEventListener('resize', handleResize);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  return (
    <section
      id="prices-page"
      aria-label="Promptworks Studio Pricing"
      className="relative w-full min-h-dvh bg-[#EDE6DB] text-[#111111] flex flex-col justify-between overflow-hidden"
      style={{
        fontFamily:
          "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Shared Sunlit Warm Ivory Cotton-Paper & Botanical Window Gobo Stage */}
      <SunlitStudioBackdrop parallaxRef={goboParallaxRef} />

      {/* Shared 3-Zone Top Bar matching Hero geometry verbatim */}
      <StudioHeader
        activeView="prices"
        onHomeClick={onBackHome}
        onNavSelect={onNavSelect}
      />

      {/* Main Editorial Spread */}
      <div className="relative z-10 flex-1 w-full px-5 md:px-10 lg:px-[64px] pt-6 md:pt-8 pb-6 flex flex-col justify-between gap-10 md:gap-12">
        {/* Asymmetric Hero-Matched Header Split */}
        <motion.div
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: EDITORIAL_EASE }}
          className="w-full flex flex-col sm:flex-row sm:items-stretch justify-between gap-6"
        >
          <h1
            className="text-[clamp(2.5rem,5.7vw,6.25rem)] uppercase text-[#111111] select-none"
            style={{
              fontFamily: "'Archivo', sans-serif",
              fontWeight: 230,
              fontVariationSettings: "'wght' 230, 'wdth' 92",
              letterSpacing: '-0.05em',
              lineHeight: 0.85,
              marginLeft: '-0.03em',
            }}
          >
            <span className="block">STUDIO</span>
            <span className="block">
              <span className="invisible select-none" aria-hidden="true">
                S
              </span>
              PRICES
            </span>
          </h1>

          <div className="flex flex-col justify-between sm:items-end gap-4">
            <p className="max-w-[265px] text-[10.5px] leading-[1.35] font-medium tracking-[0.01em] uppercase text-[#111111] sm:text-right">
              TRANSPARENT INVESTMENT TIERS FOR INDEPENDENT BRANDS, EDITORIAL
              LAUNCHES, AND CUSTOM DIGITAL FLAGSHIPS.
            </p>

            <button
              type="button"
              onClick={onBackHome}
              className="self-start sm:self-end text-[10.5px] font-medium tracking-[0.06em] uppercase text-[#111111]/65 hover:text-[#111111] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#111111]/40"
            >
              ← Back to Showcase
            </button>
          </div>
        </motion.div>

        {/* Three Architectural Editorial Pricing Columns (Display-Only) */}
        <div
          role="list"
          aria-label="Project pricing tiers"
          className="w-full grid grid-cols-1 md:grid-cols-3 items-stretch border-t border-b border-[#111111]/15 divide-y md:divide-y-0 md:divide-x divide-[#111111]/15"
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
                  ? 'bg-[#111111]/[0.025] -mx-5 px-5 md:mx-0 md:px-5 lg:px-10'
                  : 'hover:bg-[#111111]/[0.018]'
              }`}
            >
              <div>
                {/* Quiet Unboxed Editorial Kicker (Zero Pills) */}
                <div className="flex items-center justify-between gap-4 text-[10.5px] font-medium tracking-[0.07em] uppercase text-[#111111]/60">
                  <span>{tier.kicker}</span>
                  <span>{tier.title}</span>
                </div>

                {/* Monumental Archivo Price Figure */}
                <div className="mt-7 md:mt-9">
                  <p
                    className={`text-[clamp(2.6rem,9vw,3.5rem)] md:text-[clamp(1.9rem,3.5vw,4.35rem)] uppercase text-[#111111] whitespace-nowrap leading-[0.9] ${
                      tier.priceIsNumeric ? 'tabular-nums' : ''
                    }`}
                    style={{
                      fontFamily: "'Archivo', sans-serif",
                      fontWeight: 230,
                      fontVariationSettings: "'wght' 230, 'wdth' 92",
                      letterSpacing: '-0.045em',
                      marginLeft: '-0.025em',
                    }}
                  >
                    {tier.priceDisplay}
                  </p>
                  <p className="mt-3 text-[10.5px] font-medium tracking-[0.05em] uppercase text-[#111111]/55">
                    {tier.priceNote}
                  </p>
                </div>

                <p className="mt-6 text-[12.5px] leading-[1.6] text-[#111111]/75 max-w-[34ch]">
                  {tier.description}
                </p>
              </div>

              {/* Crisp Hairline-Separated Deliverables */}
              <ul className="mt-8 pt-2 border-t border-[#111111]/10 divide-y divide-[#111111]/8">
                {tier.deliverables.map((item) => (
                  <li
                    key={item}
                    className="py-2.5 text-[11.5px] tracking-[0.01em] text-[#111111]/82"
                  >
                    {item}
                  </li>
                ))}
              </ul>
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
          className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10.5px] font-medium tracking-[0.04em] uppercase text-[#111111]/60"
        >
          <span>
            Custom Inquiry · Bespoke builds, motion direction &amp; ongoing
            partnerships
          </span>
          <span className="text-[#111111] tracking-[0.03em] whitespace-nowrap">
            hello@promptworks.studio
          </span>
        </motion.footer>
      </div>
    </section>
  );
}
