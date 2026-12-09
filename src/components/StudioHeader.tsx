import { useEffect, useState, type RefObject } from 'react';
import { NAV_LINKS, type NavActionKey } from '../data/studioData';
import {
  computeHeroViewportMetrics,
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
  const { stageScale, headerScale, marginX } = metrics;

  const padY = Math.max(8, Math.round(16 * headerScale));
  const linkFontPx = Math.round(13 * headerScale * 100) / 100;
  const contactFontPx = Math.round(12 * headerScale * 100) / 100;
  const signatureHeightPx = Math.round(28 * headerScale * 100) / 100;
  const leftGapPx = Math.max(6, Math.round(18 * stageScale));
  const navGapPx = Math.max(6, Math.round(44 * stageScale));
  const zoneGapPx = Math.max(6, Math.round(16 * stageScale));
  const linkMinHeightPx = Math.max(28, Math.round(40 * headerScale));

  const isDark = tone === 'darkroom';
  const textToneClass = isDark ? 'text-white' : 'text-ink';
  const focusRingClass = isDark
    ? 'focus-visible:ring-white/45'
    : 'focus-visible:ring-ink/40';
  const underlineClass = isDark ? 'bg-white' : 'bg-ink';

  return (
    <header
      ref={headerRef}
      className={`grid grid-cols-[1fr_auto_1fr] items-center relative z-30 ${
        paused ? 'chrome-paused' : ''
      }`}
      style={{
        paddingLeft: `${marginX}px`,
        paddingRight: `${marginX}px`,
        paddingTop: `${padY}px`,
        paddingBottom: `${padY}px`,
        columnGap: `${zoneGapPx}px`,
      }}
    >
      <div
        className={`justify-self-start flex items-center font-mono font-light tracking-[0.05em] ${textToneClass} shrink-0`}
        style={{ gap: `${leftGapPx}px` }}
      >
        <PrismaticContactButton
          onClick={() => onNavSelect('CONTACT')}
          uiScale={headerScale}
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

      <nav
        aria-label="Primary Navigation"
        className={`justify-self-center flex items-center font-mono font-light tracking-[0.06em] ${textToneClass} shrink-0`}
        style={{ gap: `${navGapPx}px`, fontSize: `${linkFontPx}px` }}
      >
        {NAV_LINKS.filter((link) => link !== 'PRICES').map((link) => {
          const isGalleryActive = isDark && link === 'GALLERY';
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

      <div className="justify-self-end flex items-center shrink-0">
        <a
          href="#studio-hero"
          aria-label={isDark ? 'Back to Top' : 'Promptworks Studio Home'}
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
              className="font-mono font-light"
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
