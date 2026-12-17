import { useEffect, useState, type RefObject } from 'react';
import { NAV_LINKS, type NavActionKey } from '../data/studioData';
import {
  computeHeroViewportMetrics,
  MIN_UI_FONT_PX,
  type HeroViewportMetrics,
} from '../utils/carouselMath';
import PrismaticContactButton from './PrismaticContactButton';
import PromptWorksSignature from './PromptWorksSignature';

export type StudioView = 'hero' | 'prices';
export type StudioHeaderTone = 'daylight' | 'darkroom';

interface StudioHeaderProps {
  headerRef?: RefObject<HTMLElement | null>;
  activeView: StudioView;
  onHomeClick: () => void;
  onNavSelect: (key: NavActionKey) => void;
  paused?: boolean;
  tone?: StudioHeaderTone;
  viewportMetrics?: HeroViewportMetrics;
}

export default function StudioHeader({
  headerRef,
  activeView,
  onHomeClick,
  onNavSelect,
  paused = false,
  tone = 'daylight',
  viewportMetrics,
}: StudioHeaderProps) {
  const [measuredMetrics, setMeasuredMetrics] = useState<HeroViewportMetrics>(
    () =>
      computeHeroViewportMetrics(
        typeof window !== 'undefined' ? window.innerWidth : 1440,
        typeof window !== 'undefined' ? window.innerHeight : 900
      )
  );

  useEffect(() => {
    if (viewportMetrics) return;
    const syncMetrics = () => {
      setMeasuredMetrics(
        computeHeroViewportMetrics(window.innerWidth, window.innerHeight)
      );
    };
    syncMetrics();
    window.addEventListener('resize', syncMetrics, { passive: true });
    return () => window.removeEventListener('resize', syncMetrics);
  }, [viewportMetrics]);

  const metrics = viewportMetrics ?? measuredMetrics;
  const { stageScale, headerScale, marginX, isPhoneLayout } = metrics;

  // Phones: two rows (contact, prices, signature / section links) at readable
  // sizes. Wider screens keep the single desktop row, scaled, with a floor on
  // text size and tap height.
  const padY = Math.max(8, Math.round(16 * headerScale));
  // Laptop sizes stay as designed; only text that would drop below the
  // floor (small landscape phones, tiny windows) is raised to it.
  // Header type runs ~30% larger than the original 13px / 12px / 28px set.
  const minFontPx = isPhoneLayout ? MIN_UI_FONT_PX + 2 : 12;
  const linkFontPx = Math.max(
    minFontPx,
    Math.round(17 * headerScale * 100) / 100
  );
  // The Contact label matches the link text; the pill grows with it (it was
  // drawn around a 12px label at scale 1), plus 15% extra room.
  const contactFontPx = linkFontPx;
  const contactScale = Math.round((linkFontPx / 12) * 1.15 * 1000) / 1000;
  const signatureHeightPx = isPhoneLayout
    ? 30
    : Math.round(36 * headerScale * 100) / 100;
  const leftGapPx = isPhoneLayout ? 18 : Math.max(6, Math.round(18 * stageScale));
  const navGapPx = isPhoneLayout ? 22 : Math.max(6, Math.round(44 * stageScale));
  const zoneGapPx = Math.max(6, Math.round(16 * stageScale));
  const linkMinHeightPx = isPhoneLayout
    ? 44
    : Math.max(28, Math.round(40 * headerScale));

  const isDark = tone === 'darkroom';
  const textToneClass = isDark ? 'text-white' : 'text-ink';
  const focusRingClass = isDark
    ? 'focus-visible:ring-white/45'
    : 'focus-visible:ring-ink/40';
  const underlineClass = isDark ? 'bg-white' : 'bg-ink';

  return (
    <header
      ref={headerRef}
      className={`grid items-center relative z-30 ${
        isPhoneLayout ? 'grid-cols-[1fr_auto]' : 'grid-cols-[1fr_auto_1fr]'
      } ${paused ? 'chrome-paused' : ''}`}
      style={{
        paddingLeft: `${marginX}px`,
        paddingRight: `${marginX}px`,
        paddingTop: `${padY}px`,
        paddingBottom: `${padY}px`,
        columnGap: `${zoneGapPx}px`,
      }}
    >
      <div
        className={`justify-self-start row-start-1 col-start-1 flex items-center font-sans font-light tracking-[0.05em] ${textToneClass} shrink-0`}
        style={{ gap: `${leftGapPx}px` }}
      >
        <PrismaticContactButton
          onClick={() => onNavSelect('CONTACT')}
          uiScale={contactScale}
          labelFontPx={contactFontPx}
          tone={tone}
        />
        <button
          type="button"
          aria-current={activeView === 'prices' ? 'page' : undefined}
          onClick={() => onNavSelect('PRICES')}
          className={`relative px-1.5 -mx-1.5 inline-flex items-center tracking-[0.06em] uppercase whitespace-nowrap shrink-0 cursor-pointer transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-1 ${focusRingClass} after:content-[''] after:absolute after:-inset-y-2 after:-inset-x-1 ${
            activeView === 'prices'
              ? 'opacity-100'
              : isDark
                ? 'text-white/80 hover:text-white'
                : 'hover:opacity-50'
          }`}
          style={{
            fontSize: `${linkFontPx}px`,
            minHeight: `${linkMinHeightPx}px`,
          }}
        >
          <span className="relative">
            PRICES
            {activeView === 'prices' && (
              <span
                aria-hidden="true"
                className={`absolute left-0 right-0 -bottom-[4px] h-[1px] ${underlineClass}`}
              />
            )}
          </span>
        </button>
      </div>

      {/* Phones have no centre nav: STUDIO / SERVICES / GALLERY are desktop-only. */}
      {!isPhoneLayout && (
        <nav
          aria-label="Primary Navigation"
          className={`justify-self-center flex items-center font-sans row-start-1 col-start-2 font-light tracking-[0.06em] ${textToneClass} shrink-0`}
          style={{ gap: `${navGapPx}px`, fontSize: `${linkFontPx}px` }}
        >
          {NAV_LINKS.filter((link) => link !== 'PRICES').map((link) => {
            // Gallery is where the visitor is once the home page turns dark
            const isGalleryActive =
              isDark && activeView === 'hero' && link === 'GALLERY';
            return (
              <button
                key={link}
                type="button"
                onClick={() => onNavSelect(link)}
                className={`relative px-1 -mx-1 inline-flex items-center uppercase whitespace-nowrap shrink-0 cursor-pointer transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-1 ${focusRingClass} after:content-[''] after:absolute after:-inset-y-2 after:-inset-x-1 ${
                  isGalleryActive
                    ? 'opacity-100'
                    : isDark
                      ? 'text-white/80 hover:text-white'
                      : 'hover:opacity-50'
                }`}
                style={{ minHeight: `${linkMinHeightPx}px` }}
              >
                <span className="relative">
                  {link}
                  {isGalleryActive && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 right-0 -bottom-[4px] h-[1px] ${underlineClass}`}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      <div
        className={`justify-self-end row-start-1 flex items-center shrink-0 ${
          isPhoneLayout ? 'col-start-2' : 'col-start-3'
        }`}
      >
        <a
          href="#studio-hero"
          aria-label={isDark ? 'Back to Top' : 'PromptWorks Studio Home'}
          onClick={(e) => {
            e.preventDefault();
            onHomeClick();
          }}
          className={`px-1.5 -mr-1.5 inline-flex items-center gap-1 ${textToneClass} whitespace-nowrap shrink-0 leading-none transition-opacity duration-150 ${
            isDark ? 'text-white/85 hover:text-white' : 'hover:opacity-65'
          } focus-visible:outline-none focus-visible:ring-1 ${focusRingClass} after:content-[''] after:absolute after:-inset-y-2 after:-inset-x-1 relative`}
          style={{ minHeight: `${linkMinHeightPx}px` }}
        >
          {isDark && (
            <span
              aria-hidden="true"
              className="font-sans font-light"
              style={{ fontSize: `${linkFontPx}px` }}
            >
              ↑
            </span>
          )}
          <PromptWorksSignature heightPx={signatureHeightPx} />
        </a>
      </div>
    </header>
  );
}
