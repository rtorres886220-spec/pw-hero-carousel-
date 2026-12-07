import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AVISION_PROJECTS,
  NAV_LINKS,
  NAV_MODAL_DATA,
  type NavModalInfo,
  type PortfolioProject,
} from '../data/avisionPortfolio';
import { useDepthStackCarousel } from '../hooks/useDepthStackCarousel';
import { useDialogA11y } from '../hooks/useDialogA11y';
import {
  computeDepthStackEntryTransform,
  computeHeroStageLayout,
  computeHeroWingCardTransform,
  computeUnifiedStagePhases,
  formatIndexFraction,
  stepLerpProgress,
} from '../utils/carouselMath';
import FieldNotesCarousel from './FieldNotesCarousel';
import PrismaticContactButton from './PrismaticContactButton';
import SunlitStudioBackdrop from './SunlitStudioBackdrop';

const HERO_WING_SLOTS = [
  { offset: -5, project: AVISION_PROJECTS[2] },
  { offset: -4, project: AVISION_PROJECTS[1] },
  { offset: -3, project: AVISION_PROJECTS[3] },
  { offset: -2, project: AVISION_PROJECTS[0] },
  { offset: -1, project: AVISION_PROJECTS[2] },
  { offset: 1, project: AVISION_PROJECTS[1] },
  { offset: 2, project: AVISION_PROJECTS[3] },
  { offset: 3, project: AVISION_PROJECTS[0] },
  { offset: 4, project: AVISION_PROJECTS[2] },
  { offset: 5, project: AVISION_PROJECTS[3] },
] as const;

function CornerDownRightIcon() {
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 10 10"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M2 1.5V6.5H8.5M8.5 6.5L6.25 4.25M8.5 6.5L6.25 8.75"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

interface AvisionHeroProps {
  onScrollToCarousel: () => void;
}

export default function AvisionHero({ onScrollToCarousel }: AvisionHeroProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [selectedProject, setSelectedProject] =
    useState<PortfolioProject | null>(null);
  const [activeNavModal, setActiveNavModal] = useState<NavModalInfo | null>(
    null
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const goboParallaxRef = useRef<HTMLDivElement | null>(null);
  const darkBackdropRef = useRef<HTMLDivElement | null>(null);
  const vignetteRef = useRef<HTMLDivElement | null>(null);
  const camera3DRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const typoGridRef = useRef<HTMLDivElement | null>(null);
  const scrollCueRef = useRef<HTMLButtonElement | null>(null);
  const returnTopCueRef = useRef<HTMLButtonElement | null>(null);
  const stageBoxRef = useRef<HTMLDivElement | null>(null);
  const depthStackLayerRef = useRef<HTMLDivElement | null>(null);
  const topBlockWrapperRef = useRef<HTMLDivElement | null>(null);
  const promptworksContainerRef = useRef<HTMLDivElement | null>(null);
  const promptworksTextRef = useRef<HTMLParagraphElement | null>(null);
  const baselineProbeRef = useRef<HTMLSpanElement | null>(null);
  const promptworksCapHeightRef = useRef<number>(0);

  const caseStudyDialogRef = useRef<HTMLElement | null>(null);
  const navModalDialogRef = useRef<HTMLDivElement | null>(null);
  const mobileMenuDialogRef = useRef<HTMLDivElement | null>(null);

  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const scrimRefs = useRef<(HTMLDivElement | null)[]>([]);

  const scrollTRef = useRef<number>(0);
  const targetScrollTRef = useRef<number>(0);
  const tiltXRef = useRef<number>(0);
  const tiltYRef = useRef<number>(0);
  const targetTiltXRef = useRef<number>(0);
  const targetTiltYRef = useRef<number>(0);

  const hasModalOpen = Boolean(
    selectedProject || activeNavModal || mobileMenuOpen
  );

  const closeSelectedProject = useCallback(() => setSelectedProject(null), []);
  const closeNavModal = useCallback(() => setActiveNavModal(null), []);
  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), []);

  useDialogA11y(
    Boolean(selectedProject),
    caseStudyDialogRef,
    closeSelectedProject
  );
  useDialogA11y(Boolean(activeNavModal), navModalDialogRef, closeNavModal);
  useDialogA11y(mobileMenuOpen, mobileMenuDialogRef, closeMobileMenu);

  const onRenderFrame = useCallback(
    (_progress: number, dtMs: number, reducedMotion: boolean) => {
      if (reducedMotion) {
        scrollTRef.current = targetScrollTRef.current;
        tiltXRef.current = 0;
        tiltYRef.current = 0;
      } else {
        scrollTRef.current = stepLerpProgress(
          scrollTRef.current,
          targetScrollTRef.current,
          dtMs,
          11.5
        );
        tiltXRef.current = stepLerpProgress(
          tiltXRef.current,
          targetTiltXRef.current,
          dtMs,
          8
        );
        tiltYRef.current = stepLerpProgress(
          tiltYRef.current,
          targetTiltYRef.current,
          dtMs,
          8
        );
      }

      const phases = computeUnifiedStagePhases(scrollTRef.current);
      const layout = computeHeroStageLayout(
        window.innerWidth,
        window.innerHeight,
        phases.tExpand,
        promptworksCapHeightRef.current
      );

      if (goboParallaxRef.current) {
        if (reducedMotion || phases.tExpand >= 0.95) {
          goboParallaxRef.current.style.transform = 'none';
        } else {
          const daylightWeight = Math.max(0, 1 - phases.tExpand);
          const px = tiltXRef.current * 4.2 * daylightWeight;
          const py = -tiltYRef.current * 3.4 * daylightWeight;
          goboParallaxRef.current.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0)`;
        }
      }

      if (camera3DRef.current) {
        if (reducedMotion || phases.tExpand < 0.25) {
          camera3DRef.current.style.transform = 'none';
        } else {
          const parallaxScale = Math.min(1, (phases.tExpand - 0.25) / 0.45);
          const rx = tiltYRef.current * parallaxScale;
          const ry = tiltXRef.current * parallaxScale;
          camera3DRef.current.style.transform = `rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
        }
      }

      if (stageBoxRef.current) {
        stageBoxRef.current.style.width = `${layout.fullW.toFixed(1)}px`;
        stageBoxRef.current.style.transform = `translate3d(0, ${layout.currentY.toFixed(2)}px, 0) scale(${layout.currentScale.toFixed(5)})`;
        const heroGone = !reducedMotion && phases.eFly >= 0.99;
        stageBoxRef.current.style.visibility = heroGone ? 'hidden' : 'visible';
        stageBoxRef.current.style.pointerEvents = 'none';
        stageBoxRef.current.style.zIndex = phases.eFly >= 0.64 ? '5' : '20';
      }

      if (topBlockWrapperRef.current && headerRef.current) {
        const headerBottom = headerRef.current.getBoundingClientRect().bottom;
        const compactCardH = layout.fullH * layout.scale0;
        const carouselTop = window.innerHeight / 2 + layout.y0 - compactCardH / 2;
        const availableSpace = Math.max(120, carouselTop - headerBottom);
        topBlockWrapperRef.current.style.height = `${availableSpace.toFixed(1)}px`;
      }

      if (darkBackdropRef.current) {
        darkBackdropRef.current.style.opacity = phases.tExpand.toFixed(4);
      }

      if (vignetteRef.current) {
        vignetteRef.current.style.opacity = phases.vignetteAlpha.toFixed(4);
      }

      const chromeOpacity = Math.max(0, 1 - phases.tExpand / 0.52);
      const chromeHidden = chromeOpacity <= 0.02;
      const chromeTranslateY = -phases.tExpand * 44;
      const chromePointer = phases.tExpand > 0.28 ? 'none' : 'auto';

      const syncChromeEl = (
        el: HTMLElement | null,
        translateFactor: number
      ) => {
        if (!el) return;
        el.style.opacity = chromeOpacity.toFixed(4);
        if (translateFactor > 0) {
          el.style.transform = `translate3d(0, ${(
            chromeTranslateY * translateFactor
          ).toFixed(2)}px, 0)`;
        }
        el.style.pointerEvents = chromePointer;
        el.style.visibility = chromeHidden ? 'hidden' : 'visible';
        if (chromeHidden) {
          el.setAttribute('aria-hidden', 'true');
        } else {
          el.removeAttribute('aria-hidden');
        }
      };

      syncChromeEl(headerRef.current, 0.5);
      syncChromeEl(typoGridRef.current, 1);
      if (scrollCueRef.current) {
        scrollCueRef.current.style.pointerEvents = chromePointer;
      }

      if (returnTopCueRef.current) {
        const backOpacity = Math.max(0, (phases.tExpand - 0.72) / 0.28);
        const backHidden = backOpacity <= 0.02;
        returnTopCueRef.current.style.opacity = backOpacity.toFixed(4);
        returnTopCueRef.current.style.pointerEvents =
          backOpacity > 0.2 ? 'auto' : 'none';
        returnTopCueRef.current.style.visibility = backHidden
          ? 'hidden'
          : 'visible';
        if (backHidden) {
          returnTopCueRef.current.setAttribute('aria-hidden', 'true');
        } else {
          returnTopCueRef.current.removeAttribute('aria-hidden');
        }
      }

      const heroInteractive = phases.tFly < 0.48;
      for (let i = 0; i < HERO_WING_SLOTS.length; i += 1) {
        const slot = HERO_WING_SLOTS[i];
        const cardEl = cardRefs.current[i];
        const scrimEl = scrimRefs.current[i];
        if (!cardEl || !scrimEl) continue;

        const t = computeHeroWingCardTransform(
          slot.offset,
          layout.fullW,
          phases.eFly,
          reducedMotion
        );
        if (!t.visible) {
          cardEl.style.display = 'none';
          cardEl.tabIndex = -1;
          cardEl.setAttribute('aria-hidden', 'true');
          continue;
        }

        cardEl.style.display = 'block';
        cardEl.style.transform = `translate3d(${t.translateX.toFixed(2)}px, ${t.translateY.toFixed(2)}px, ${t.translateZ.toFixed(2)}px) rotateX(${t.rotateX.toFixed(2)}deg) rotateY(${t.rotateY.toFixed(2)}deg) scale(${t.scale.toFixed(5)})`;
        cardEl.style.zIndex = String(t.zIndex);
        cardEl.style.opacity = t.opacity.toFixed(4);
        cardEl.style.filter = 'none';
        cardEl.style.pointerEvents = heroInteractive ? t.pointerEvents : 'none';
        cardEl.tabIndex =
          heroInteractive && Math.abs(slot.offset) <= 3 ? 0 : -1;
        if (heroInteractive) {
          cardEl.removeAttribute('aria-hidden');
        } else {
          cardEl.setAttribute('aria-hidden', 'true');
        }

        scrimEl.style.opacity = t.scrimAlpha.toFixed(4);
      }

      if (depthStackLayerRef.current) {
        const entry = computeDepthStackEntryTransform(
          window.innerWidth,
          layout.fullW,
          layout.currentScale,
          layout.currentY,
          phases.eStackSettle,
          phases.tFly,
          reducedMotion
        );
        if (!entry.visible) {
          depthStackLayerRef.current.style.display = 'none';
        } else {
          depthStackLayerRef.current.style.display = 'block';
          depthStackLayerRef.current.style.opacity = entry.opacity.toFixed(4);
          depthStackLayerRef.current.style.filter = 'none';
          depthStackLayerRef.current.style.transform = `translate3d(0, ${entry.translateY.toFixed(2)}px, ${entry.translateZ.toFixed(2)}px) rotateX(${entry.rotateX.toFixed(2)}deg) scale(${entry.scale.toFixed(5)})`;
          depthStackLayerRef.current.style.pointerEvents = entry.pointerEvents;
        }
      }

      return (
        Math.abs(scrollTRef.current - targetScrollTRef.current) > 0.0001 ||
        Math.abs(tiltXRef.current - targetTiltXRef.current) > 0.01 ||
        Math.abs(tiltYRef.current - targetTiltYRef.current) > 0.01
      );
    },
    []
  );

  const isWingInteractionBlocked = useCallback(() => true, []);
  const isWingKeyboardInView = useCallback(() => false, []);

  const { wakeLoop } = useDepthStackCarousel({
    cardCount: AVISION_PROJECTS.length,
    stageRef: stageBoxRef,
    supportVerticalKeys: false,
    enableWheel: false,
    enableHorizontalWheel: false,
    loop: true,
    dragAxis: 'x',
    isInteractionBlocked: isWingInteractionBlocked,
    isInViewForKeyboard: isWingKeyboardInView,
    onRenderFrame,
  });

  useEffect(() => {
    const computeRawScrollT = () => {
      const sec = sectionRef.current;
      if (!sec) return 0;
      const rect = sec.getBoundingClientRect();
      const maxScroll = Math.max(1, sec.offsetHeight - window.innerHeight);
      const scrolled = Math.max(0, -rect.top);
      return Math.max(0, Math.min(1, scrolled / maxScroll));
    };

    targetScrollTRef.current = computeRawScrollT();
    scrollTRef.current = targetScrollTRef.current;
    wakeLoop();

    const handleScrollOrResize = () => {
      targetScrollTRef.current = computeRawScrollT();
      wakeLoop();
    };

    const handleStageMouseMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
      targetTiltXRef.current = nx * 3.6;
      targetTiltYRef.current = -ny * 3.0;
      wakeLoop();
    };

    const handleStageMouseLeave = () => {
      targetTiltXRef.current = 0;
      targetTiltYRef.current = 0;
      wakeLoop();
    };

    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });
    window.addEventListener('pointermove', handleStageMouseMove, { passive: true });
    window.addEventListener('pointerleave', handleStageMouseLeave, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('pointermove', handleStageMouseMove);
      window.removeEventListener('pointerleave', handleStageMouseLeave);
    };
  }, [wakeLoop]);

  useEffect(() => {
    const container = promptworksContainerRef.current;
    const textEl = promptworksTextRef.current;
    if (!container || !textEl) return;

    let lastFittedWidth = -1;
    let fitRafId: number | null = null;

    const fitTextToFill = (force = false) => {
      const availableWidth = container.clientWidth;
      if (availableWidth <= 0) return;
      if (!force && availableWidth === lastFittedWidth) return;
      lastFittedWidth = availableWidth;

      const currentSize =
        parseFloat(window.getComputedStyle(textEl).fontSize) || 100;
      const boxWidth = textEl.getBoundingClientRect().width;
      const sideBearingFactor = 0.097;
      const currentInkWidth = Math.max(1, boxWidth - sideBearingFactor * currentSize);

      const nextSize =
        Math.floor(currentSize * (availableWidth / currentInkWidth) * 100) / 100;
      textEl.style.fontSize = `${nextSize}px`;
      textEl.style.marginLeft = `${-(0.073 * nextSize).toFixed(2)}px`;
      textEl.style.marginRight = `${-(0.024 * nextSize).toFixed(2)}px`;

      if (baselineProbeRef.current) {
        const pRect = textEl.getBoundingClientRect();
        const probeRect = baselineProbeRef.current.getBoundingClientRect();
        const descentPx = Math.max(0, pRect.bottom - probeRect.bottom);
        textEl.style.marginBottom = `${-descentPx.toFixed(2)}px`;
      }

      promptworksCapHeightRef.current = nextSize * (112 / 163.6);
      wakeLoop();
    };

    fitTextToFill(true);
    let cancelled = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) fitTextToFill(true);
      });
    }

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (fitRafId !== null) {
              window.cancelAnimationFrame(fitRafId);
            }
            fitRafId = window.requestAnimationFrame(() => {
              fitRafId = null;
              if (!cancelled) fitTextToFill(false);
            });
          })
        : null;
    observer?.observe(container);

    return () => {
      cancelled = true;
      if (fitRafId !== null) {
        window.cancelAnimationFrame(fitRafId);
      }
      observer?.disconnect();
    };
  }, [wakeLoop]);

  const handleNavClick = (key: string) => {
    const modalInfo = NAV_MODAL_DATA[key];
    if (modalInfo) {
      setMobileMenuOpen(false);
      setActiveNavModal(modalInfo);
    }
  };

  const handleNavAction = (modalInfo: NavModalInfo) => {
    setActiveNavModal(null);
    if (modalInfo.id === 'BOOK') {
      setSelectedProject(AVISION_PROJECTS[0]);
    } else if (modalInfo.id === 'GALLERY') {
      onScrollToCarousel();
    }
  };

  const getScrollBehavior = (): ScrollBehavior =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth';

  const handleExpandScroll = () => {
    const sec = sectionRef.current;
    if (!sec) return;
    const maxScroll = Math.max(0, sec.offsetHeight - window.innerHeight);
    window.scrollTo({
      top: Math.round(sec.offsetTop + maxScroll),
      behavior: getScrollBehavior(),
    });
  };

  const handleBackToHero = () => {
    window.scrollTo({
      top: 0,
      behavior: getScrollBehavior(),
    });
  };

  const selectedProjectIndex = selectedProject
    ? AVISION_PROJECTS.findIndex((p) => p.id === selectedProject.id)
    : -1;

  return (
    <section
      id="avision-hero"
      ref={sectionRef}
      aria-label="Promptworks Studio Interactive 3D Hero & Archive"
      className="relative w-full h-[350vh] bg-[#EDE6DB] text-[#111111]"
      style={{
        fontFamily:
          "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <div className="sticky top-0 w-full h-screen overflow-hidden flex flex-col justify-between">
        {/* Sunlit Warm Ivory Cotton-Paper & Botanical Window Gobo Stage */}
        <SunlitStudioBackdrop parallaxRef={goboParallaxRef} />

        {/* Continuous Background Transition Layer (Warm Ivory Daylight -> #000000) */}
        <div
          ref={darkBackdropRef}
          aria-hidden="true"
          className="absolute inset-0 bg-black pointer-events-none z-[1]"
          style={{ opacity: 0 }}
        />

        {/* Atmospheric Radial Darkroom Vignette for 3D Depth */}
        <div
          ref={vignetteRef}
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            opacity: 0,
            background:
              'radial-gradient(circle at 50% 50%, rgba(0, 0, 0, 0) 40%, rgba(0, 0, 0, 0.72) 100%)',
          }}
        />

        {/* Return to Hero Cue (visible once expanded into the dark void) */}
        <button
          ref={returnTopCueRef}
          type="button"
          onClick={handleBackToHero}
          className="absolute top-6 left-5 md:left-10 lg:left-[64px] z-30 text-[10.5px] font-medium tracking-[0.08em] uppercase text-white/65 hover:text-white transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/40"
          style={{ opacity: 0, pointerEvents: 'none', visibility: 'hidden' }}
          aria-hidden="true"
        >
          ↑ PW
        </button>

        {/* Top Navigation Bar */}
        <header
          ref={headerRef}
          className="px-5 md:px-10 lg:px-[64px] py-5 flex items-center justify-between gap-4 md:gap-8 relative z-30"
        >
          <a
            href="#avision-hero"
            aria-label="PW Home"
            className="text-[30px] md:text-[34px] font-normal tracking-normal text-[#111111] whitespace-nowrap shrink-0 leading-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#111111]/40"
            style={{ fontFamily: "'Alex Brush', cursive" }}
          >
            PW
          </a>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex md:absolute md:left-1/2 md:-translate-x-1/2 md:-translate-y-[4px] items-center gap-8 lg:gap-[62px] text-[11px] font-medium tracking-[0.03em] text-[#111111]"
          >
            {NAV_LINKS.map((link) => (
              <button
                key={link}
                type="button"
                onClick={() => handleNavClick(link)}
                className="uppercase whitespace-nowrap shrink-0 cursor-pointer transition-opacity duration-150 hover:opacity-50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#111111]/40"
              >
                {link}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 md:gap-5 md:-translate-y-[4px] text-[11px] font-medium tracking-[0.03em] text-[#111111] shrink-0">
            <button
              type="button"
              onClick={() => handleNavClick('JOIN US')}
              className="flex items-center gap-1.5 uppercase whitespace-nowrap shrink-0 cursor-pointer transition-opacity duration-150 hover:opacity-50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#111111]/40"
            >
              <CornerDownRightIcon />
              <span>JOIN US</span>
            </button>
            <PrismaticContactButton onClick={() => handleNavClick('CONTACT')} />
            <button
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden uppercase whitespace-nowrap shrink-0 cursor-pointer px-2 py-1 border border-[#111111]/20 rounded text-[10px] tracking-[0.06em] hover:bg-[#111111]/5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#111111]/40"
            >
              MENU
            </button>
          </div>
        </header>

        {/* Hero Typography Overlay */}
        <div
          ref={typoGridRef}
          className="flex-1 px-5 md:px-10 lg:px-[64px] flex flex-col justify-between relative z-10 pointer-events-none"
        >
          <div
            ref={topBlockWrapperRef}
            className="w-full flex items-center"
          >
            <div className="w-full flex flex-col sm:flex-row sm:items-stretch justify-between gap-4">
              <h1
                className="text-[clamp(2.4rem,6.98vw,7.9375rem)] uppercase text-[#111111] select-none"
                style={{
                  fontFamily: "'Archivo', sans-serif",
                  fontWeight: 230,
                  fontVariationSettings: "'wght' 230, 'wdth' 92",
                  letterSpacing: '-0.05em',
                  lineHeight: 0.85,
                  marginLeft: '-0.03em',
                }}
              >
                <span className="block">WEB</span>
                <span className="block">
                  <span className="invisible select-none" aria-hidden="true">
                    W
                  </span>
                  DESIGN
                </span>
              </h1>

              <div className="flex flex-col justify-between sm:items-end gap-3">
                <p className="max-w-[265px] text-[10.5px] leading-[1.35] font-medium tracking-[0.01em] uppercase text-[#111111] sm:text-right">
                  AT PROMPTWORKS STUDIO, WE&apos;RE MORE THAN JUST A CREATIVE
                  AGENCY; WE&apos;RE A DYNAMIC PLATFORM DEDICATED TO EMPOWERING
                  TALENTS.
                </p>

                <button
                  ref={scrollCueRef}
                  type="button"
                  onClick={handleExpandScroll}
                  className="self-start sm:self-end text-[10px] font-medium tracking-[0.06em] uppercase text-[#111111]/80 hover:text-[#111111] transition-colors cursor-pointer whitespace-nowrap pointer-events-auto focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#111111]/40"
                >
                  SCROLL
                </button>
              </div>
            </div>
          </div>

          <div ref={promptworksContainerRef} className="w-full overflow-visible">
            <p
              ref={promptworksTextRef}
              className="inline-block text-[clamp(1.6rem,9vw,10.25rem)] uppercase text-[#111111] select-none whitespace-nowrap"
              style={{
                fontFamily: "'Archivo', sans-serif",
                fontWeight: 230,
                fontVariationSettings: "'wght' 230, 'wdth' 92",
                letterSpacing: '-0.05em',
                wordSpacing: '0.30em',
                lineHeight: 0.9,
              }}
            >
              PROM
              <span style={{ letterSpacing: '-0.025em' }}>P</span>
              <span style={{ letterSpacing: '0.019em' }}>T</span>
              WORKS STUDIO
              <span
                ref={baselineProbeRef}
                aria-hidden="true"
                className="inline-block w-0 h-0 align-baseline"
              />
            </p>
          </div>
        </div>

        {/* Unified 3D Perspective Stage (Hero Strip + Z-Axis Fly-Through + Depth Stack) */}
        <div
          className="absolute inset-0 pointer-events-none z-20"
          style={{ perspective: '1400px' }}
        >
          <div
            ref={camera3DRef}
            className="relative w-full h-full flex items-center justify-center"
            style={{
              transformStyle: 'preserve-3d',
            }}
          >
            <FieldNotesCarousel
              embedded
              isActive={!hasModalOpen}
              layerRef={depthStackLayerRef}
            />

            <div
              ref={stageBoxRef}
              role="region"
              aria-label="Featured Creative Agency Works"
              className="relative z-20 pointer-events-none select-none"
              style={{
                width: 'clamp(260px, 34vw, 410px)',
                aspectRatio: '1 / 1',
                transformOrigin: 'center center',
                transformStyle: 'preserve-3d',
              }}
            >
            {HERO_WING_SLOTS.map((slot, index) => {
              const { project, offset } = slot;
              const initial = computeHeroWingCardTransform(
                offset,
                410,
                0,
                false
              );
              const imageFailed = Boolean(failedImages[project.id]);
              return (
                <button
                  key={`${project.id}-${offset}`}
                  type="button"
                  ref={(el) => {
                    cardRefs.current[index] = el;
                  }}
                  aria-label={`${project.tag} — ${project.title}`}
                  onClick={() => setSelectedProject(project)}
                  className="absolute inset-0 m-0 p-0 border-0 bg-transparent text-left outline-none focus-visible:ring-1 focus-visible:ring-white/40 cursor-pointer"
                  style={{
                    borderRadius: '0px',
                    overflow: 'visible',
                    transformOrigin: 'center center',
                    zIndex: initial.zIndex,
                    display: initial.visible ? 'block' : 'none',
                    transform: `translate3d(${initial.translateX.toFixed(3)}px, 0, 0) scale(${initial.scale.toFixed(5)})`,
                    opacity: initial.opacity,
                    pointerEvents: initial.pointerEvents,
                  }}
                >
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      height: '100%',
                      borderRadius: '0px',
                      overflow: 'hidden',
                      background: project.fallbackGradient,
                    }}
                  >
                    {project.video ? (
                      <video
                        src={project.video}
                        aria-label={project.title}
                        autoPlay
                        loop
                        muted
                        playsInline
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                          userSelect: 'none',
                          transform: 'scale(1.03)',
                        }}
                      />
                    ) : !imageFailed && project.image ? (
                      <img
                        src={project.image}
                        alt={project.title}
                        draggable={false}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({
                            ...prev,
                            [project.id]: true,
                          }))
                        }
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                          userSelect: 'none',
                          transform: 'scale(1.03)',
                        }}
                      />
                    ) : null}
                    <div
                      ref={(el) => {
                        scrimRefs.current[index] = el;
                      }}
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        backgroundColor: '#000000',
                        opacity: initial.scrimAlpha,
                        pointerEvents: 'none',
                      }}
                    />
                  </div>
                </button>
              );
            })}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-[#111111]/45 backdrop-blur-xs flex justify-end md:hidden"
            onClick={closeMobileMenu}
          >
            <motion.div
              id="mobile-nav-drawer"
              ref={mobileMenuDialogRef}
              role="dialog"
              aria-modal="true"
              aria-label="Mobile Navigation"
              tabIndex={-1}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 280, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[320px] h-full bg-[#EDE6DB] text-[#111111] p-6 flex flex-col justify-between shadow-2xl"
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-[#111111]/10">
                  <span className="text-[11px] font-medium tracking-[0.08em] uppercase text-[#111111]/60">
                    Navigation
                  </span>
                  <button
                    type="button"
                    onClick={closeMobileMenu}
                    className="text-[11px] font-medium tracking-[0.06em] uppercase text-[#111111] hover:opacity-55 cursor-pointer px-2 py-1"
                  >
                    Close
                  </button>
                </div>

                <nav aria-label="Mobile Primary Navigation" className="mt-6 flex flex-col gap-4">
                  {NAV_LINKS.map((link) => (
                    <button
                      key={link}
                      type="button"
                      onClick={() => handleNavClick(link)}
                      className="text-left text-[20px] font-light tracking-[0.02em] uppercase text-[#111111] hover:opacity-55 transition-opacity cursor-pointer py-1"
                    >
                      {link}
                    </button>
                  ))}
                </nav>
              </div>

              <div className="pt-5 border-t border-[#111111]/10 flex items-center gap-6 text-[11px] font-medium tracking-[0.04em] uppercase">
                <button
                  type="button"
                  onClick={() => handleNavClick('JOIN US')}
                  className="flex items-center gap-1.5 cursor-pointer hover:opacity-55"
                >
                  <CornerDownRightIcon />
                  <span>JOIN US</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('CONTACT')}
                  className="flex items-center gap-1.5 cursor-pointer hover:opacity-55"
                >
                  <CornerDownRightIcon />
                  <span>CONTACT</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Case-Study Drawer / Modal */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-[#111111]/45 backdrop-blur-xs flex justify-end"
            onClick={closeSelectedProject}
          >
            <motion.aside
              ref={caseStudyDialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="case-study-title"
              tabIndex={-1}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 260, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[480px] h-full bg-[#EDE6DB] text-[#111111] p-7 md:p-10 overflow-y-auto flex flex-col justify-between shadow-2xl"
            >
              <div>
                <div className="flex items-center justify-between pb-6 border-b border-[#111111]/10">
                  <span className="text-[10.5px] font-medium tracking-[0.08em] uppercase text-[#111111]/60">
                    Case Study —{' '}
                    {formatIndexFraction(
                      selectedProjectIndex,
                      AVISION_PROJECTS.length
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={closeSelectedProject}
                    className="text-[11px] font-medium tracking-[0.06em] uppercase text-[#111111] hover:opacity-55 transition-opacity cursor-pointer whitespace-nowrap px-2 py-1"
                  >
                    Close [ESC]
                  </button>
                </div>

                <div className="mt-6 rounded-[12px] overflow-hidden aspect-[16/10] bg-[#0a0a0c]">
                  {selectedProject.video ? (
                    <video
                      src={selectedProject.video}
                      aria-label={selectedProject.title}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full h-full object-cover block"
                    />
                  ) : selectedProject.image && !failedImages[selectedProject.id] ? (
                    <img
                      src={selectedProject.image}
                      alt={selectedProject.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover block"
                    />
                  ) : (
                    <div
                      className="w-full h-full"
                      style={{ background: selectedProject.fallbackGradient }}
                    />
                  )}
                </div>

                <div className="mt-6">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium uppercase tracking-[0.04em] text-[#111111]/60">
                    <span>{selectedProject.client}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedProject.location}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedProject.year}</span>
                  </div>

                  <h2
                    id="case-study-title"
                    className="mt-2 text-[28px] font-normal tracking-tight text-[#111111] leading-tight"
                  >
                    {selectedProject.title}
                  </h2>

                  <p className="mt-3 text-[13.5px] leading-[1.6] text-[#111111]/80">
                    {selectedProject.story}
                  </p>
                </div>

                <div className="mt-7 pt-5 border-t border-[#111111]/10">
                  <div className="text-[10px] font-medium tracking-[0.08em] uppercase text-[#111111]/55 mb-3">
                    Talent &amp; Production Credits
                  </div>
                  <dl className="divide-y divide-[#111111]/10">
                    <div className="py-2.5 flex items-center justify-between text-[12px]">
                      <dt className="text-[#111111]/60">Discipline</dt>
                      <dd className="font-medium text-[#111111]">
                        {selectedProject.discipline}
                      </dd>
                    </div>
                    {selectedProject.credits.map((credit) => (
                      <div
                        key={credit.role}
                        className="py-2.5 flex items-center justify-between text-[12px]"
                      >
                        <dt className="text-[#111111]/60">{credit.role}</dt>
                        <dd className="font-medium text-[#111111]">
                          {credit.name}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>

              <div className="mt-8 pt-5 border-t border-[#111111]/10 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => {
                    const prevIdx =
                      (selectedProjectIndex - 1 + AVISION_PROJECTS.length) %
                      AVISION_PROJECTS.length;
                    setSelectedProject(AVISION_PROJECTS[prevIdx]);
                  }}
                  className="text-[11px] font-medium tracking-[0.04em] uppercase text-[#111111]/70 hover:text-[#111111] transition-colors cursor-pointer whitespace-nowrap"
                >
                  ← Previous Plate
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx =
                      (selectedProjectIndex + 1) % AVISION_PROJECTS.length;
                    setSelectedProject(AVISION_PROJECTS[nextIdx]);
                  }}
                  className="text-[11px] font-medium tracking-[0.04em] uppercase text-[#111111]/70 hover:text-[#111111] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Next Plate →
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navigation Preview Modal */}
      <AnimatePresence>
        {activeNavModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-[#111111]/40 backdrop-blur-xs flex items-center justify-center p-6"
            onClick={closeNavModal}
          >
            <motion.div
              ref={navModalDialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="nav-modal-title"
              tabIndex={-1}
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[480px] bg-[#EDE6DB] text-[#111111] p-7 md:p-9 rounded-[16px] shadow-2xl border border-[#111111]/10"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#111111]/10">
                <span className="text-[10.5px] font-medium tracking-[0.08em] uppercase text-[#111111]/60">
                  {activeNavModal.label}
                </span>
                <button
                  type="button"
                  onClick={closeNavModal}
                  className="text-[11px] font-medium tracking-[0.05em] uppercase text-[#111111]/75 hover:text-[#111111] cursor-pointer whitespace-nowrap"
                >
                  Close
                </button>
              </div>

              <h2
                id="nav-modal-title"
                className="mt-5 text-[22px] font-normal leading-[1.25] tracking-tight text-[#111111]"
              >
                {activeNavModal.headline}
              </h2>

              <p className="mt-3 text-[13px] leading-[1.6] text-[#111111]/75">
                {activeNavModal.description}
              </p>

              <dl className="mt-6 divide-y divide-[#111111]/10 border-t border-b border-[#111111]/10">
                {activeNavModal.highlights.map((item) => (
                  <div
                    key={item.label}
                    className="py-2.5 flex items-center justify-between text-[12px] gap-4"
                  >
                    <dt className="text-[#111111]/55 uppercase tracking-[0.04em] text-[10.5px]">
                      {item.label}
                    </dt>
                    <dd className="font-medium text-[#111111] text-right">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleNavAction(activeNavModal)}
                  className="px-5 py-2 rounded-full bg-[#111111] hover:bg-[#111111]/85 text-[#F3F3F2] text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  {activeNavModal.actionLabel}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
