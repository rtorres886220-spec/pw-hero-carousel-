import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DARKROOM_BG,
  DARKROOM_DRAWER_PROJECTS,
  DAYLIGHT_BG,
  FIELD_NOTE_CARDS,
  HERO_RIGHT_SHOWCASE_PLATES,
  PRICING_TIERS,
  STUDIO_PROJECTS,
  type NavActionKey,
  type PortfolioProject,
} from '../data/studioData';
import {
  GOBO_PX_X,
  GOBO_PX_Y,
  TILT_LERP_SPEED,
  TILT_X_RANGE,
  TILT_Y_RANGE,
} from '../hooks/useGoboParallax';
import { useReducedMotionRef } from '../hooks/useReducedMotionRef';
import { useWordmarkFit } from '../hooks/useWordmarkFit';
import {
  clampProgress,
  computeDepthStackEntryTransform,
  computeHeroStageLayout,
  computeHeroWingCardTransform,
  computeInitialTrackHeightVh,
  computeUnifiedScrollMetrics,
  computeUnifiedStagePhases,
  mapCardIndexToScrollY,
  mapScrollYToTimeline,
  stepLerpProgress,
  type UnifiedScrollMetrics,
} from '../utils/carouselMath';
import {
  getScrollBehavior,
  setRootSurfaceBackground,
  subscribeViewportPointerLeave,
} from '../utils/scroll';
import {
  getScrollY,
  isSmoothScrolling,
  scrollToY,
  subscribeScrollFrames,
} from '../utils/smoothScroll';
import CaseStudyDrawer from './CaseStudyDrawer';
import FieldNotesCarousel, {
  type DepthStackController,
} from './FieldNotesCarousel';
import Matte3DText from './Matte3DText';
import { PrismaticActionButton } from './PrismaticContactButton';
import StudioHeader from './StudioHeader';
import SunlitStudioBackdrop from './SunlitStudioBackdrop';

const FRONT_CARD_INDEX = FIELD_NOTE_CARDS.length - 1;
const INITIAL_TRACK_HEIGHT_VH = computeInitialTrackHeightVh(
  FIELD_NOTE_CARDS.length
);
const DARKROOM_SNAP_DELAY_MS = 220;
const DARKROOM_SNAP_THRESHOLD = 0.015;

const DARKROOM_INDEX_ITEMS = [...FIELD_NOTE_CARDS]
  .map((card, cardIndex) => ({
    id: card.id,
    title: card.title,
    cardIndex,
  }))
  .reverse();

interface WingCardDomCache {
  display: string;
  zIndex: string;
  pointerEvents: string;
  tabIndex: number;
  ariaHidden: boolean;
}

interface HeroProjectWingSlot {
  kind: 'project';
  offset: number;
  project: PortfolioProject;
  /**
   * The strip repeats projects to fill the wings; only one copy of each
   * interactive project is a keyboard / screen-reader stop.
   */
  primary: boolean;
}

interface HeroPlateWingSlot {
  kind: 'plate';
  offset: number;
  plate: (typeof HERO_RIGHT_SHOWCASE_PLATES)[number];
}

type HeroWingSlot = HeroProjectWingSlot | HeroPlateWingSlot;

const HERO_WING_SLOTS: readonly HeroWingSlot[] = [
  { kind: 'project', offset: -5, project: STUDIO_PROJECTS[1], primary: false },
  { kind: 'project', offset: -4, project: STUDIO_PROJECTS[0], primary: false },
  { kind: 'project', offset: -3, project: STUDIO_PROJECTS[1], primary: false },
  { kind: 'project', offset: -2, project: STUDIO_PROJECTS[0], primary: true },
  { kind: 'project', offset: -1, project: STUDIO_PROJECTS[1], primary: true },
  { kind: 'plate', offset: 1, plate: HERO_RIGHT_SHOWCASE_PLATES[0] },
  { kind: 'plate', offset: 2, plate: HERO_RIGHT_SHOWCASE_PLATES[1] },
  { kind: 'plate', offset: 3, plate: HERO_RIGHT_SHOWCASE_PLATES[0] },
  { kind: 'plate', offset: 4, plate: HERO_RIGHT_SHOWCASE_PLATES[1] },
  { kind: 'plate', offset: 5, plate: HERO_RIGHT_SHOWCASE_PLATES[0] },
];

// Phone address bars resize the viewport height constantly while scrolling.
// Height-only changes below this share of the track's viewport height keep the
// scroll track as-is, so the page length (and the animation) never jumps.
const ADDRESS_BAR_RESIZE_RATIO = 0.25;

interface StudioHeroProps {
  onNavSelect: (key: NavActionKey) => void;
  externalModalOpen?: boolean;
}

export default function StudioHero({
  onNavSelect,
  externalModalOpen = false,
}: StudioHeroProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [selectedProject, setSelectedProject] =
    useState<PortfolioProject | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  // Mirrors the per-frame chrome fade so StudioHeader alone owns `chrome-paused`
  const [chromeFaded, setChromeFaded] = useState<boolean>(false);
  const [activeCardIndex, setActiveCardIndex] =
    useState<number>(FRONT_CARD_INDEX);
  const [hangingAmpOffsetEm, setHangingAmpOffsetEm] = useState<number>(-0.78);
  const tier1Package = PRICING_TIERS[0];

  const sectionRef = useRef<HTMLElement | null>(null);
  const backdropContainerRef = useRef<HTMLDivElement | null>(null);
  const goboParallaxRef = useRef<HTMLDivElement | null>(null);
  const darkBackdropRef = useRef<HTMLDivElement | null>(null);
  const vignetteRef = useRef<HTMLDivElement | null>(null);
  const camera3DRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const typoGridRef = useRef<HTMLDivElement | null>(null);
  const returnTopCueRef = useRef<HTMLButtonElement | null>(null);
  const bottomIndexRef = useRef<HTMLElement | null>(null);
  const stageBoxRef = useRef<HTMLDivElement | null>(null);
  const depthStackLayerRef = useRef<HTMLDivElement | null>(null);
  const deckControllerRef = useRef<DepthStackController | null>(null);
  const topBlockWrapperRef = useRef<HTMLDivElement | null>(null);
  const headlineRef = useRef<HTMLHeadingElement | null>(null);
  const conversionBlockRef = useRef<HTMLDivElement | null>(null);
  const wordmarkContainerRef = useRef<HTMLDivElement | null>(null);
  const wordmarkTextRef = useRef<HTMLParagraphElement | null>(null);
  const baselineProbeRef = useRef<HTMLSpanElement | null>(null);
  const wordmarkCapHeightRef = useRef<number>(0);

  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const scrimRefs = useRef<(HTMLDivElement | null)[]>([]);
  const wingCacheRef = useRef<(WingCardDomCache | null)[]>([]);

  const initialWidth =
    typeof window !== 'undefined' ? window.innerWidth : 1440;
  const initialHeight =
    typeof window !== 'undefined' ? window.innerHeight : 900;

  const initialCardWidth = useMemo(
    () => computeHeroStageLayout(initialWidth, initialHeight, 0).fullW,
    [initialHeight, initialWidth]
  );

  const viewportRef = useRef<{ width: number; height: number }>({
    width: initialWidth,
    height: initialHeight,
  });
  const sectionTopRef = useRef<number>(0);
  const trackViewportHeightRef = useRef<number>(initialHeight);
  const scrollMetricsRef = useRef<UnifiedScrollMetrics>(
    computeUnifiedScrollMetrics(initialHeight, FIELD_NOTE_CARDS.length)
  );
  const headerBottomRef = useRef<number>(76);
  const lastSurfaceDarkRef = useRef<boolean | null>(null);
  const lastBackdropOccludedRef = useRef<boolean | null>(null);
  const lastStageVisRef = useRef<string>('');
  const lastStageZRef = useRef<string>('');
  const lastChromeHiddenRef = useRef<boolean | null>(null);
  const lastChromePointerRef = useRef<string>('');
  const lastBackHiddenRef = useRef<boolean | null>(null);
  const lastBackPointerRef = useRef<string>('');
  const lastIndexHiddenRef = useRef<boolean | null>(null);
  const lastIndexPointerRef = useRef<string>('');
  const lastActiveCardIndexRef = useRef<number>(FRONT_CARD_INDEX);
  const lastDeckDisplayRef = useRef<string>('');
  const lastDeckPointerRef = useRef<string>('');
  const lastInDarkroomRef = useRef<boolean>(false);
  const darkroomSnapTimerRef = useRef<number | null>(null);
  const snapTargetYRef = useRef<number | null>(null);
  const pageHiddenRef = useRef<boolean>(
    typeof document !== 'undefined' ? document.hidden : false
  );
  const lastTimelineKeyRef = useRef<string>('');
  const lastGoboTransformRef = useRef<string>('');
  const lastCameraTransformRef = useRef<string>('');

  const scrollYRef = useRef<number>(0);
  const targetScrollYRef = useRef<number>(0);
  const scrollTRef = useRef<number>(0);
  const tiltXRef = useRef<number>(0);
  const tiltYRef = useRef<number>(0);
  const targetTiltXRef = useRef<number>(0);
  const targetTiltYRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const wakeLoopRef = useRef<(() => void) | null>(null);
  const runLoopRef = useRef<((now: number) => void) | null>(null);

  const hasModalOpen = Boolean(
    selectedProject || externalModalOpen || mobileMenuOpen
  );
  const hasModalOpenRef = useRef<boolean>(hasModalOpen);

  const reducedMotionRef = useReducedMotionRef(
    useCallback(() => {
      wakeLoopRef.current?.();
    }, [])
  );

  const handleImageError = useCallback((id: string) => {
    setFailedImages((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  }, []);

  const getIsDarkroomSettled = useCallback((): boolean => {
    const timeline = mapScrollYToTimeline(
      getScrollY(),
      sectionTopRef.current,
      scrollMetricsRef.current,
      FIELD_NOTE_CARDS.length
    );
    return timeline.isInDarkroom;
  }, []);

  const applyStaticStageDimensions = useCallback(() => {
    const { width: viewW, height: viewH } = viewportRef.current;
    const baseLayout = computeHeroStageLayout(
      viewW,
      viewH,
      0,
      wordmarkCapHeightRef.current
    );
    if (stageBoxRef.current) {
      stageBoxRef.current.style.width = `${baseLayout.fullW.toFixed(1)}px`;
    }
    if (topBlockWrapperRef.current) {
      const compactCardH = baseLayout.fullH * baseLayout.scale0;
      const carouselTop = viewH / 2 + baseLayout.y0 - compactCardH / 2;
      const availableSpace = Math.max(
        120,
        carouselTop - headerBottomRef.current
      );
      topBlockWrapperRef.current.style.height = `${availableSpace.toFixed(1)}px`;
    }
  }, []);

  const closeSelectedProject = useCallback(() => setSelectedProject(null), []);
  const handleOpenWorkProject = useCallback((projectId: string) => {
    const project = DARKROOM_DRAWER_PROJECTS.find((p) => p.id === projectId);
    if (project) setSelectedProject(project);
  }, []);
  // Prev/Next in the drawer steps through the list the open project belongs to
  const drawerProjects =
    selectedProject &&
    DARKROOM_DRAWER_PROJECTS.some((p) => p.id === selectedProject.id)
      ? DARKROOM_DRAWER_PROJECTS
      : STUDIO_PROJECTS;

  const renderFrame = useCallback(
    (dtMs: number, reducedMotion: boolean): boolean => {
      // Direct 1-to-1 scroll coupling with zero damping lag
      scrollYRef.current = targetScrollYRef.current;

      if (reducedMotion) {
        tiltXRef.current = 0;
        tiltYRef.current = 0;
      } else {
        tiltXRef.current = stepLerpProgress(
          tiltXRef.current,
          targetTiltXRef.current,
          dtMs,
          TILT_LERP_SPEED
        );
        tiltYRef.current = stepLerpProgress(
          tiltYRef.current,
          targetTiltYRef.current,
          dtMs,
          TILT_LERP_SPEED
        );
      }

      const { width: viewW, height: viewH } = viewportRef.current;
      const timeline = mapScrollYToTimeline(
        scrollYRef.current,
        sectionTopRef.current,
        scrollMetricsRef.current,
        FIELD_NOTE_CARDS.length
      );
      scrollTRef.current = timeline.heroT;

      const phases = computeUnifiedStagePhases(timeline.heroT);
      const isBackdropOccluded = phases.tExpand >= 0.985;

      // Always update pointer-driven parallax layers (cheap single-node transforms)
      if (goboParallaxRef.current && !isBackdropOccluded) {
        const nextGoboTransform =
          reducedMotion || phases.tExpand >= 0.95
            ? 'none'
            : (() => {
                const daylightWeight = Math.max(0, 1 - phases.tExpand);
                const px = tiltXRef.current * GOBO_PX_X * daylightWeight;
                const py = -tiltYRef.current * GOBO_PX_Y * daylightWeight;
                return `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0)`;
              })();
        if (nextGoboTransform !== lastGoboTransformRef.current) {
          goboParallaxRef.current.style.transform = nextGoboTransform;
          lastGoboTransformRef.current = nextGoboTransform;
        }
      }

      if (camera3DRef.current) {
        const nextCameraTransform =
          reducedMotion || phases.tExpand < 0.25
            ? 'none'
            : (() => {
                const parallaxScale = Math.min(
                  1,
                  (phases.tExpand - 0.25) / 0.45
                );
                const rx = tiltYRef.current * parallaxScale;
                const ry = tiltXRef.current * parallaxScale;
                return `rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
              })();
        if (nextCameraTransform !== lastCameraTransformRef.current) {
          camera3DRef.current.style.transform = nextCameraTransform;
          lastCameraTransformRef.current = nextCameraTransform;
        }
      }

      const heroGone = !reducedMotion && phases.eFly >= 0.99;

      // Skip all scroll-driven DOM updates on pure mouse-tilt frames
      const timelineKey = `${timeline.scrolledPx.toFixed(1)}|${viewW}|${viewH}|${wordmarkCapHeightRef.current.toFixed(1)}|${reducedMotion ? 1 : 0}|${hasModalOpenRef.current ? 1 : 0}`;
      if (timelineKey === lastTimelineKeyRef.current) {
        return (
          !reducedMotion &&
          (Math.abs(tiltXRef.current - targetTiltXRef.current) > 0.01 ||
            Math.abs(tiltYRef.current - targetTiltYRef.current) > 0.01)
        );
      }
      lastTimelineKeyRef.current = timelineKey;

      const layout = computeHeroStageLayout(
        viewW,
        viewH,
        phases.tExpand,
        wordmarkCapHeightRef.current
      );

      // Sync outer document/section surface once deep in darkroom to prevent ivory edge slivers
      const isSurfaceDark = phases.tExpand >= 0.92;
      if (isSurfaceDark !== lastSurfaceDarkRef.current) {
        lastSurfaceDarkRef.current = isSurfaceDark;
        const bg = isSurfaceDark ? DARKROOM_BG : DAYLIGHT_BG;
        if (sectionRef.current) {
          sectionRef.current.style.backgroundColor = bg;
        }
        setRootSurfaceBackground(bg);
      }

      // Hide & pause full-viewport gobo layers once occluded by black darkroom
      if (
        backdropContainerRef.current &&
        isBackdropOccluded !== lastBackdropOccludedRef.current
      ) {
        lastBackdropOccludedRef.current = isBackdropOccluded;
        backdropContainerRef.current.style.visibility = isBackdropOccluded
          ? 'hidden'
          : 'visible';
        backdropContainerRef.current.classList.toggle(
          'gobo-paused',
          isBackdropOccluded || hasModalOpenRef.current
        );
      }

      if (stageBoxRef.current) {
        const nextVis = heroGone ? 'hidden' : 'visible';
        const nextZ = phases.eFly >= 0.64 ? '5' : '20';
        if (!heroGone || lastStageVisRef.current !== 'hidden') {
          stageBoxRef.current.style.transform = `translate3d(0, ${layout.currentY.toFixed(2)}px, 0) scale(${layout.currentScale.toFixed(5)})`;
        }
        if (lastStageVisRef.current !== nextVis) {
          stageBoxRef.current.style.visibility = nextVis;
          lastStageVisRef.current = nextVis;
        }
        if (lastStageZRef.current !== nextZ) {
          stageBoxRef.current.style.zIndex = nextZ;
          lastStageZRef.current = nextZ;
        }
      }

      if (darkBackdropRef.current) {
        darkBackdropRef.current.style.opacity = phases.tExpand.toFixed(4);
      }

      if (vignetteRef.current) {
        vignetteRef.current.style.opacity = phases.vignetteAlpha.toFixed(4);
      }

      // Immediate pixel-1 lift & fade on header and display typography
      const chromeOpacity = Math.max(0, 1 - timeline.heroT / 0.42);
      const chromeHidden = chromeOpacity <= 0.015;
      const chromeLiftMax = Math.round(
        Math.min(260, Math.max(120, viewH * 0.24))
      );
      const chromeTranslateY = -timeline.heroT * chromeLiftMax;
      const chromePointer = timeline.heroT > 0.24 ? 'none' : 'auto';
      const chromeHiddenChanged = chromeHidden !== lastChromeHiddenRef.current;
      const chromePointerChanged =
        chromePointer !== lastChromePointerRef.current;

      // Only the header holds controls; the typography overlay keeps its
      // pointer-events-none class so it never intercepts clicks.
      const syncChromeEl = (
        el: HTMLElement | null,
        translateFactor: number,
        managePointer: boolean
      ) => {
        if (!el) return;
        if (!chromeHidden || chromeHiddenChanged) {
          el.style.opacity = chromeHidden ? '0' : chromeOpacity.toFixed(4);
          if (translateFactor > 0) {
            el.style.transform = `translate3d(0, ${(
              chromeTranslateY * translateFactor
            ).toFixed(2)}px, 0)`;
          }
        }
        if (managePointer && chromePointerChanged) {
          el.style.pointerEvents = chromePointer;
        }
        if (chromeHiddenChanged) {
          el.style.visibility = chromeHidden ? 'hidden' : 'visible';
          if (chromeHidden) {
            el.setAttribute('aria-hidden', 'true');
          } else {
            el.removeAttribute('aria-hidden');
          }
        }
      };

      syncChromeEl(headerRef.current, 0.5, true);
      syncChromeEl(typoGridRef.current, 1, false);
      if (conversionBlockRef.current && chromePointerChanged) {
        conversionBlockRef.current.style.pointerEvents = chromePointer;
      }
      if (chromeHiddenChanged) {
        setChromeFaded(chromeHidden);
      }
      lastChromeHiddenRef.current = chromeHidden;
      lastChromePointerRef.current = chromePointer;

      if (returnTopCueRef.current) {
        const backOpacity = Math.max(0, (phases.tExpand - 0.72) / 0.28);
        const backHidden = backOpacity <= 0.015;
        const backPointer = backOpacity > 0.2 ? 'auto' : 'none';
        const backHiddenChanged = backHidden !== lastBackHiddenRef.current;
        if (!backHidden || backHiddenChanged) {
          returnTopCueRef.current.style.opacity = backHidden
            ? '0'
            : backOpacity.toFixed(4);
        }
        if (backPointer !== lastBackPointerRef.current) {
          returnTopCueRef.current.style.pointerEvents = backPointer;
          lastBackPointerRef.current = backPointer;
        }
        if (backHiddenChanged) {
          returnTopCueRef.current.style.visibility = backHidden
            ? 'hidden'
            : 'visible';
          if (backHidden) {
            returnTopCueRef.current.setAttribute('aria-hidden', 'true');
          } else {
            returnTopCueRef.current.removeAttribute('aria-hidden');
          }
          lastBackHiddenRef.current = backHidden;
        }
      }

      if (bottomIndexRef.current) {
        const indexOpacity = Math.max(0, (phases.tExpand - 0.72) / 0.28);
        const indexHidden = indexOpacity <= 0.015;
        const indexPointer = indexOpacity > 0.2 ? 'auto' : 'none';
        const indexHiddenChanged = indexHidden !== lastIndexHiddenRef.current;
        if (!indexHidden || indexHiddenChanged) {
          bottomIndexRef.current.style.opacity = indexHidden
            ? '0'
            : indexOpacity.toFixed(4);
        }
        if (indexPointer !== lastIndexPointerRef.current) {
          bottomIndexRef.current.style.pointerEvents = indexPointer;
          lastIndexPointerRef.current = indexPointer;
        }
        if (indexHiddenChanged) {
          bottomIndexRef.current.style.visibility = indexHidden
            ? 'hidden'
            : 'visible';
          if (indexHidden) {
            bottomIndexRef.current.setAttribute('aria-hidden', 'true');
          } else {
            bottomIndexRef.current.removeAttribute('aria-hidden');
          }
          lastIndexHiddenRef.current = indexHidden;
        }
      }

      const nextActiveCard = Math.round(timeline.cardProgress);
      if (nextActiveCard !== lastActiveCardIndexRef.current) {
        lastActiveCardIndexRef.current = nextActiveCard;
        setActiveCardIndex(nextActiveCard);
      }

      const heroInteractive = phases.tFly < 0.48;
      for (let i = 0; i < HERO_WING_SLOTS.length; i += 1) {
        const slot = HERO_WING_SLOTS[i];
        const cardEl = cardRefs.current[i];
        const scrimEl = scrimRefs.current[i];
        if (!cardEl || !scrimEl) continue;

        let cache = wingCacheRef.current[i];
        if (!cache) {
          cache = {
            display: '',
            zIndex: '',
            pointerEvents: '',
            tabIndex: -999,
            ariaHidden: false,
          };
          wingCacheRef.current[i] = cache;
        }

        const t = computeHeroWingCardTransform(
          slot.offset,
          layout.fullW,
          phases.eFly,
          reducedMotion
        );
        // Cull flanking cards positioned completely outside the horizontal viewport
        const screenCenterX = viewW * 0.5 + t.translateX * layout.currentScale;
        const halfExtent =
          layout.fullW * layout.currentScale * t.scale * 0.72 + 80;
        const isOffscreen =
          screenCenterX + halfExtent < 0 || screenCenterX - halfExtent > viewW;

        if (!t.visible || isOffscreen) {
          if (cache.display !== 'none') {
            cardEl.style.display = 'none';
            cache.display = 'none';
          }
          if (slot.kind === 'project' && cache.tabIndex !== -1) {
            cardEl.tabIndex = -1;
            cache.tabIndex = -1;
          }
          if (!cache.ariaHidden) {
            cardEl.setAttribute('aria-hidden', 'true');
            cache.ariaHidden = true;
          }
          continue;
        }

        const isInteractiveSlot = slot.kind === 'project';
        const nextZ = String(t.zIndex);
        const nextPointer =
          isInteractiveSlot && heroInteractive ? t.pointerEvents : 'none';
        const nextTabIndex =
          isInteractiveSlot && heroInteractive && slot.primary ? 0 : -1;
        const nextAriaHidden =
          !isInteractiveSlot || !heroInteractive || !slot.primary;

        if (cache.display !== 'block') {
          cardEl.style.display = 'block';
          cache.display = 'block';
        }
        cardEl.style.transform = `translate3d(${t.translateX.toFixed(2)}px, ${t.translateY.toFixed(2)}px, ${t.translateZ.toFixed(2)}px) rotateX(${t.rotateX.toFixed(2)}deg) rotateY(${t.rotateY.toFixed(2)}deg) scale(${t.scale.toFixed(5)})`;
        if (cache.zIndex !== nextZ) {
          cardEl.style.zIndex = nextZ;
          cache.zIndex = nextZ;
        }
        cardEl.style.opacity = t.opacity.toFixed(4);
        if (cache.pointerEvents !== nextPointer) {
          cardEl.style.pointerEvents = nextPointer;
          cache.pointerEvents = nextPointer;
        }
        if (isInteractiveSlot && cache.tabIndex !== nextTabIndex) {
          cardEl.tabIndex = nextTabIndex;
          cache.tabIndex = nextTabIndex;
        }
        if (cache.ariaHidden !== nextAriaHidden) {
          if (nextAriaHidden) {
            cardEl.setAttribute('aria-hidden', 'true');
          } else {
            cardEl.removeAttribute('aria-hidden');
          }
          cache.ariaHidden = nextAriaHidden;
        }

        scrimEl.style.opacity = t.scrimAlpha.toFixed(4);
      }

      if (depthStackLayerRef.current) {
        const entry = computeDepthStackEntryTransform(
          viewW,
          layout.fullW,
          layout.currentScale,
          layout.currentY,
          phases.eStackSettle,
          reducedMotion
        );
        if (!entry.visible) {
          if (lastDeckDisplayRef.current !== 'none') {
            depthStackLayerRef.current.style.display = 'none';
            lastDeckDisplayRef.current = 'none';
          }
        } else {
          if (lastDeckDisplayRef.current !== 'block') {
            depthStackLayerRef.current.style.display = 'block';
            lastDeckDisplayRef.current = 'block';
          }
          depthStackLayerRef.current.style.opacity = entry.opacity.toFixed(4);
          depthStackLayerRef.current.style.transform = `translate3d(0, ${entry.translateY.toFixed(2)}px, ${entry.translateZ.toFixed(2)}px) rotateX(${entry.rotateX.toFixed(2)}deg) scale(${entry.scale.toFixed(5)})`;
          if (lastDeckPointerRef.current !== entry.pointerEvents) {
            depthStackLayerRef.current.style.pointerEvents =
              entry.pointerEvents;
            lastDeckPointerRef.current = entry.pointerEvents;
          }
        }
      }

      // Drive embedded 3D depth-stack cards directly 1:1 on the same animation frame
      const deckController = deckControllerRef.current;
      if (deckController) {
        if (timeline.isInDarkroom) {
          deckController.setExternalProgress(timeline.cardProgress);
          lastInDarkroomRef.current = true;
        } else if (lastInDarkroomRef.current) {
          deckController.setExternalProgress(FRONT_CARD_INDEX);
          lastInDarkroomRef.current = false;
        } else if (
          timeline.heroT > 0.04 &&
          Math.abs(deckController.getTargetProgress() - FRONT_CARD_INDEX) > 0.01
        ) {
          deckController.jumpTo(FRONT_CARD_INDEX);
        }
      }

      return (
        !reducedMotion &&
        (Math.abs(tiltXRef.current - targetTiltXRef.current) > 0.01 ||
          Math.abs(tiltYRef.current - targetTiltYRef.current) > 0.01)
      );
    },
    []
  );

  const runLoop = useCallback(
    function runLoopTick(now: number) {
      rafIdRef.current = null;
      const dtMs = lastTimeRef.current > 0 ? now - lastTimeRef.current : 16.67;
      lastTimeRef.current = now;
      const busy = renderFrame(dtMs, reducedMotionRef.current);
      if (busy) {
        rafIdRef.current = window.requestAnimationFrame(runLoopTick);
      }
    },
    [reducedMotionRef, renderFrame]
  );

  const wakeLoop = useCallback(() => {
    if (rafIdRef.current === null) {
      lastTimeRef.current = 0;
      rafIdRef.current = window.requestAnimationFrame(runLoop);
    }
  }, [runLoop]);

  useEffect(() => {
    runLoopRef.current = runLoop;
  }, [runLoop]);

  useEffect(() => {
    wakeLoopRef.current = wakeLoop;
  }, [wakeLoop]);

  const clearDarkroomSnapTimer = useCallback(() => {
    if (darkroomSnapTimerRef.current !== null) {
      window.clearTimeout(darkroomSnapTimerRef.current);
      darkroomSnapTimerRef.current = null;
    }
  }, []);

  const scheduleDarkroomSnap = useCallback(() => {
    clearDarkroomSnapTimer();
    if (hasModalOpenRef.current || reducedMotionRef.current) return;

    darkroomSnapTimerRef.current = window.setTimeout(() => {
      darkroomSnapTimerRef.current = null;
      if (
        hasModalOpenRef.current ||
        reducedMotionRef.current ||
        isSmoothScrolling()
      ) {
        return;
      }

      const timeline = mapScrollYToTimeline(
        getScrollY(),
        sectionTopRef.current,
        scrollMetricsRef.current,
        FIELD_NOTE_CARDS.length
      );
      if (
        timeline.scrolledPx <
        scrollMetricsRef.current.heroTransitionPx + 8
      ) {
        return;
      }

      const nearest = Math.round(timeline.cardProgress);
      if (Math.abs(timeline.cardProgress - nearest) <= DARKROOM_SNAP_THRESHOLD) {
        return;
      }

      const maxY = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const snapY = Math.min(
        maxY,
        mapCardIndexToScrollY(
          nearest,
          sectionTopRef.current,
          scrollMetricsRef.current,
          FIELD_NOTE_CARDS.length
        )
      );
      snapTargetYRef.current = snapY;
      scrollToY(snapY, true);
    }, DARKROOM_SNAP_DELAY_MS);
  }, [clearDarkroomSnapTimer, reducedMotionRef]);

  useEffect(() => {
    hasModalOpenRef.current = hasModalOpen;
    if (hasModalOpen) {
      clearDarkroomSnapTimer();
      snapTargetYRef.current = null;
    }
    if (backdropContainerRef.current) {
      backdropContainerRef.current.classList.toggle(
        'gobo-paused',
        Boolean(lastBackdropOccludedRef.current) || hasModalOpen
      );
    }
    wakeLoop();
  }, [clearDarkroomSnapTimer, hasModalOpen, wakeLoop]);

  const handleRequestCardScroll = useCallback(
    (targetProgress: number, behavior: ScrollBehavior = 'auto') => {
      clearDarkroomSnapTimer();
      const clamped = clampProgress(targetProgress, FIELD_NOTE_CARDS.length);
      const top = mapCardIndexToScrollY(
        clamped,
        sectionTopRef.current,
        scrollMetricsRef.current,
        FIELD_NOTE_CARDS.length
      );
      if (behavior === 'smooth') {
        const maxY = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight
        );
        snapTargetYRef.current = Math.min(maxY, top);
      } else {
        snapTargetYRef.current = null;
      }
      scrollToY(top, behavior === 'smooth');
      if (behavior === 'auto') {
        targetScrollYRef.current = top;
        scrollYRef.current = top;
        deckControllerRef.current?.setExternalProgress(clamped);
        lastInDarkroomRef.current = true;
        wakeLoop();
      }
    },
    [clearDarkroomSnapTimer, wakeLoop]
  );

  const handleCapHeightChange = useCallback(
    (capHeight: number) => {
      wordmarkCapHeightRef.current = capHeight;
      applyStaticStageDimensions();
      wakeLoop();
    },
    [applyStaticStageDimensions, wakeLoop]
  );

  useWordmarkFit({
    containerRef: wordmarkContainerRef,
    textRef: wordmarkTextRef,
    baselineProbeRef,
    onCapHeightChange: handleCapHeightChange,
  });

  useEffect(() => {
    const h1 = headlineRef.current;
    if (!h1) return;
    let cancelled = false;
    let rafId: number | null = null;
    const measureHangingOffset = () => {
      if (cancelled || !headlineRef.current) return;
      const el = headlineRef.current;
      const fontSize = parseFloat(window.getComputedStyle(el).fontSize);
      if (!Number.isFinite(fontSize) || fontSize <= 0) return;
      const probe = document.createElement('span');
      probe.style.position = 'absolute';
      probe.style.visibility = 'hidden';
      probe.style.pointerEvents = 'none';
      probe.style.whiteSpace = 'pre';
      probe.textContent = '& ';
      el.appendChild(probe);
      const ampSpaceW = probe.getBoundingClientRect().width;
      el.removeChild(probe);
      if (ampSpaceW > 0) {
        const nextEm = -(ampSpaceW / fontSize);
        setHangingAmpOffsetEm((prev) =>
          Math.abs(prev - nextEm) < 0.001 ? prev : nextEm
        );
      }
    };
    measureHangingOffset();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measureHangingOffset);
    }
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (rafId !== null) window.cancelAnimationFrame(rafId);
            rafId = window.requestAnimationFrame(() => {
              rafId = null;
              measureHangingOffset();
            });
          })
        : null;
    resizeObserver?.observe(h1);
    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
    };
  }, []);

  useEffect(() => {
    const measureStaticLayout = () => {
      const viewW = window.innerWidth;
      const viewH = window.innerHeight;
      viewportRef.current = { width: viewW, height: viewH };
      const metrics = computeUnifiedScrollMetrics(
        viewH,
        FIELD_NOTE_CARDS.length
      );
      scrollMetricsRef.current = metrics;
      trackViewportHeightRef.current = viewH;
      if (sectionRef.current) {
        sectionRef.current.style.height = `${metrics.totalTrackHeightPx}px`;
        sectionTopRef.current = sectionRef.current.offsetTop;
      }
      if (headerRef.current) {
        headerBottomRef.current = headerRef.current.offsetHeight;
      }
      applyStaticStageDimensions();
    };

    measureStaticLayout();
    targetScrollYRef.current = window.scrollY;
    scrollYRef.current = window.scrollY;
    wakeLoop();

    // Pure passive zero-reflow scroll read
    const handleScroll = () => {
      // While the glide loop runs it feeds exact values in the same tick.
      if (isSmoothScrolling()) return;
      targetScrollYRef.current = window.scrollY;
      wakeLoop();
      if (snapTargetYRef.current === null) {
        scheduleDarkroomSnap();
      }
    };

    // Same-tick path: the scroller writes scrollTop, then we paint that exact value
    // inside the same rAF, instead of one frame later.
    const unsubscribeFrames = subscribeScrollFrames((y) => {
      targetScrollYRef.current = y;
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      runLoopRef.current?.(performance.now());
      if (snapTargetYRef.current !== null) {
        if (Math.abs(y - snapTargetYRef.current) <= 1.5) {
          snapTargetYRef.current = null;
        }
      } else {
        scheduleDarkroomSnap();
      }
    });

    const cancelAutoSnapOnInput = () => {
      clearDarkroomSnapTimer();
      snapTargetYRef.current = null;
    };


    const coarsePointerQuery = window.matchMedia?.('(pointer: coarse)');

    const handleResize = () => {
      const viewW = window.innerWidth;
      const viewH = window.innerHeight;
      const trackH = trackViewportHeightRef.current;
      const isAddressBarResize =
        Boolean(coarsePointerQuery?.matches) &&
        viewW === viewportRef.current.width &&
        Math.abs(viewH - trackH) < trackH * ADDRESS_BAR_RESIZE_RATIO;
      if (isAddressBarResize) {
        viewportRef.current = { width: viewW, height: viewH };
        applyStaticStageDimensions();
      } else {
        measureStaticLayout();
      }
      targetScrollYRef.current = getScrollY();
      wakeLoop();
    };

    const handleStageMouseMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || hasModalOpenRef.current) return;
      const { width, height } = viewportRef.current;
      const nx = e.clientX / Math.max(1, width) - 0.5;
      const ny = e.clientY / Math.max(1, height) - 0.5;
      targetTiltXRef.current = nx * TILT_X_RANGE;
      targetTiltYRef.current = -ny * TILT_Y_RANGE;
      wakeLoop();
    };

    const handleStageMouseLeave = () => {
      targetTiltXRef.current = 0;
      targetTiltYRef.current = 0;
      wakeLoop();
    };

    const headerObserver =
      typeof ResizeObserver !== 'undefined' && headerRef.current
        ? new ResizeObserver(() => {
            if (headerRef.current) {
              headerBottomRef.current = headerRef.current.offsetHeight;
              applyStaticStageDimensions();
              wakeLoop();
            }
          })
        : null;
    if (headerRef.current) {
      headerObserver?.observe(headerRef.current);
    }

    const handleVisibilityChange = () => {
      pageHiddenRef.current = document.hidden;
      wakeLoop();
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('wheel', cancelAutoSnapOnInput, { passive: true });
    window.addEventListener('touchstart', cancelAutoSnapOnInput, {
      passive: true,
    });
    window.addEventListener('pointerdown', cancelAutoSnapOnInput, {
      passive: true,
    });
    window.addEventListener('keydown', cancelAutoSnapOnInput);
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('pointermove', handleStageMouseMove, {
      passive: true,
    });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    const unsubscribeLeave = subscribeViewportPointerLeave(
      handleStageMouseLeave
    );

    return () => {
      headerObserver?.disconnect();
      unsubscribeFrames();
      clearDarkroomSnapTimer();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('wheel', cancelAutoSnapOnInput);
      window.removeEventListener('touchstart', cancelAutoSnapOnInput);
      window.removeEventListener('pointerdown', cancelAutoSnapOnInput);
      window.removeEventListener('keydown', cancelAutoSnapOnInput);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handleStageMouseMove);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      unsubscribeLeave();
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      setRootSurfaceBackground(DAYLIGHT_BG);
    };
  }, [
    applyStaticStageDimensions,
    clearDarkroomSnapTimer,
    scheduleDarkroomSnap,
    wakeLoop,
  ]);

  const handleBackToHero = useCallback(() => {
    clearDarkroomSnapTimer();
    snapTargetYRef.current = 0;
    scrollToY(0, getScrollBehavior() === 'smooth');
  }, [clearDarkroomSnapTimer]);

  return (
    <section
      id="studio-hero"
      ref={sectionRef}
      aria-label="Promptworks Studio Interactive 3D Hero & Archive"
      className="relative w-full bg-daylight text-ink font-sans"
      style={{ height: `${INITIAL_TRACK_HEIGHT_VH}vh` }}
    >
      <div className="sticky top-0 w-full h-dvh overflow-hidden flex flex-col justify-between [contain:layout_paint]">
        <SunlitStudioBackdrop
          parallaxRef={goboParallaxRef}
          containerRef={backdropContainerRef}
        />

        {/* Continuous Background Transition Layer (Warm Ivory Daylight -> #000000) */}
        <div
          ref={darkBackdropRef}
          aria-hidden="true"
          className="absolute inset-0 bg-darkroom pointer-events-none z-[1] opacity-0"
        />

        {/* Atmospheric Radial Darkroom Vignette for 3D Depth */}
        <div
          ref={vignetteRef}
          aria-hidden="true"
          className="darkroom-vignette absolute inset-0 pointer-events-none z-10 opacity-0"
        />

        {/* Return to Hero Cue (aligned top-right to match Header PW) */}
        <button
          ref={returnTopCueRef}
          type="button"
          onClick={handleBackToHero}
          className="absolute top-3.5 right-5 md:right-10 lg:right-[64px] z-30 min-h-[40px] px-2 -mr-2 inline-flex items-center font-mono text-[11px] font-light tracking-[0.08em] uppercase text-white/80 hover:text-white transition-colors cursor-pointer whitespace-nowrap opacity-0 pointer-events-none invisible focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/40"
          aria-hidden="true"
        >
          ↑ PW
        </button>

        {/* Bottom Darkroom Project Index (visible once expanded into the darkroom) */}
        <nav
          ref={bottomIndexRef}
          aria-label="Darkroom Project Index"
          aria-hidden="true"
          className="absolute bottom-3 md:bottom-4 left-0 right-0 z-30 px-5 md:px-10 lg:px-[64px] flex flex-wrap md:flex-nowrap items-center justify-center gap-x-4 gap-y-1 md:gap-x-6 opacity-0 pointer-events-none invisible"
        >
          {DARKROOM_INDEX_ITEMS.map((item) => {
            const isActive = activeCardIndex === item.cardIndex;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'true' : undefined}
                onClick={() =>
                  handleRequestCardScroll(item.cardIndex, getScrollBehavior())
                }
                className={`relative min-h-[40px] py-2 inline-flex items-center font-mono text-[10.5px] lg:text-[11px] font-light tracking-[0.06em] uppercase whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/40 ${
                  isActive
                    ? 'text-white'
                    : 'text-white/65 hover:text-white/95'
                }`}
              >
                <span className="relative">
                  {item.title}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[4px] h-[1px] bg-white"
                    />
                  )}
                </span>
              </button>
            );
          })}
        </nav>

        <StudioHeader
          headerRef={headerRef}
          activeView="hero"
          onHomeClick={handleBackToHero}
          onNavSelect={onNavSelect}
          onMobileMenuChange={setMobileMenuOpen}
          paused={hasModalOpen || chromeFaded}
        />

        {/* Hero Typography Overlay */}
        <div
          ref={typoGridRef}
          className="flex-1 px-5 md:px-10 lg:px-[64px] flex flex-col justify-between relative z-10 pointer-events-none"
        >
          <div ref={topBlockWrapperRef} className="w-full flex items-center">
            <div className="w-full flex flex-col md:flex-row md:items-end justify-between gap-6 md:gap-8">
              <h1
                ref={headlineRef}
                className="relative font-display display-hero-axis text-[clamp(2.25rem,6.1vw,6.85rem)] leading-[0.80] tracking-[-0.04em] -ml-[0.03em] uppercase select-none"
              >
                <Matte3DText
                  extrudeXEm={0.016}
                  extrudeYEm={0.02}
                >
                  WEB
                  <br />
                  <span className="invisible select-none" aria-hidden="true">
                    W
                  </span>
                  DESIGN
                  <br />
                  <span className="invisible select-none" aria-hidden="true">
                    W
                  </span>
                  <span
                    className="whitespace-nowrap"
                    style={{ marginLeft: `${hangingAmpOffsetEm.toFixed(4)}em` }}
                  >
                    &amp; DEVELOPMENT
                  </span>
                </Matte3DText>
              </h1>

              <div
                ref={conversionBlockRef}
                className="w-full md:w-auto md:max-w-[300px] lg:max-w-[316px] lg:mr-10 xl:mr-16 md:pb-[0.25rem] lg:pb-[0.45rem] flex flex-col items-start text-left pointer-events-auto"
              >
                <p className="font-mono text-[11px] font-light tracking-[0.07em] uppercase text-ink/85 tabular-nums">
                  {tier1Package.title.toUpperCase()} — {tier1Package.priceDisplay}
                </p>
                <p className="mt-2.5 text-[13.5px] md:text-[14px] font-light leading-[1.55] text-ink/85">
                  Bespoke web design &amp; development, launched fast. Built to
                  convert from day one.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                  <PrismaticActionButton
                    label="Book Launch Special"
                    onClick={() => onNavSelect('PRICES')}
                    icon="arrow-right"
                  />
                  <button
                    type="button"
                    onClick={() => onNavSelect('PRICES')}
                    className="min-h-[40px] py-2 font-mono text-[11px] font-light tracking-[0.03em] text-ink/80 hover:text-ink underline underline-offset-4 decoration-ink/35 hover:decoration-ink whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/45"
                  >
                    See What’s Included
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div ref={wordmarkContainerRef} className="w-full overflow-visible">
            <p
              ref={wordmarkTextRef}
              className="font-display display-hero-axis inline-block text-[clamp(1.35rem,7.2vw,8.25rem)] leading-[0.92] tracking-[-0.035em] [word-spacing:0.22em] uppercase select-none whitespace-nowrap text-[rgba(95,80,62,0.20)]"
            >
              PROMPTWORKS STUDIO
              <span
                ref={baselineProbeRef}
                aria-hidden="true"
                className="inline-block w-0 h-0 align-baseline"
              />
            </p>
          </div>
        </div>

        {/* Unified 3D Perspective Stage (Hero Strip + Z-Axis Fly-Through + Depth Stack) */}
        <div className="absolute inset-0 pointer-events-none z-20 [perspective:1400px]">
          <div
            ref={camera3DRef}
            className="relative w-full h-full flex items-center justify-center [transform-style:preserve-3d]"
          >
            <FieldNotesCarousel
              isActive={!hasModalOpen}
              layerRef={depthStackLayerRef}
              controllerRef={deckControllerRef}
              onOpenProject={handleOpenWorkProject}
              getIsDarkroomSettled={getIsDarkroomSettled}
              onRequestCardScroll={handleRequestCardScroll}
            />

            <div
              ref={stageBoxRef}
              role="region"
              aria-label="Featured Web Design Works"
              className="relative z-20 w-[clamp(260px,34vw,410px)] aspect-[16/9] origin-center pointer-events-none select-none [transform-style:preserve-3d]"
            >
              {HERO_WING_SLOTS.map((slot, index) => {
                const { offset } = slot;
                const initial = computeHeroWingCardTransform(
                  offset,
                  initialCardWidth,
                  0,
                  false
                );

                if (slot.kind === 'plate') {
                  const { plate } = slot;
                  const imageFailed = Boolean(failedImages[plate.id]);
                  return (
                    <div
                      key={`${plate.id}-${offset}`}
                      ref={(el) => {
                        cardRefs.current[index] = el;
                      }}
                      aria-hidden="true"
                      className="absolute inset-0 m-0 p-0 border-0 rounded-none overflow-visible origin-center bg-transparent pointer-events-none cursor-default"
                      style={{
                        zIndex: initial.zIndex,
                        display: initial.visible ? 'block' : 'none',
                        transform: `translate3d(${initial.translateX.toFixed(3)}px, 0, 0) scale(${initial.scale.toFixed(5)})`,
                        opacity: initial.opacity,
                        pointerEvents: 'none',
                      }}
                    >
                      <div
                        className="relative w-full h-full rounded-none overflow-hidden"
                        style={{ background: plate.fallbackGradient }}
                      >
                        {!imageFailed && (
                          <img
                            src={plate.image}
                            alt={plate.title}
                            draggable={false}
                            decoding="async"
                            loading={Math.abs(offset) <= 2 ? 'eager' : 'lazy'}
                            onError={() => handleImageError(plate.id)}
                            className="w-full h-full object-cover block select-none"
                          />
                        )}
                        <div
                          ref={(el) => {
                            scrimRefs.current[index] = el;
                          }}
                          aria-hidden="true"
                          className="absolute inset-0 bg-black pointer-events-none"
                          style={{ opacity: initial.scrimAlpha }}
                        />
                      </div>
                    </div>
                  );
                }

                const { project } = slot;
                const imageFailed = Boolean(failedImages[project.id]);

                return (
                  <button
                    key={`${project.id}-${offset}`}
                    type="button"
                    ref={(el) => {
                      cardRefs.current[index] = el;
                    }}
                    aria-label={`${project.tag} — ${project.title}`}
                    tabIndex={slot.primary ? 0 : -1}
                    onClick={() => setSelectedProject(project)}
                    className="absolute inset-0 m-0 p-0 border-0 rounded-none overflow-visible origin-center bg-transparent text-left outline-none focus-visible:ring-1 focus-visible:ring-white/40 cursor-pointer"
                    style={{
                      zIndex: initial.zIndex,
                      display: initial.visible ? 'block' : 'none',
                      transform: `translate3d(${initial.translateX.toFixed(3)}px, 0, 0) scale(${initial.scale.toFixed(5)})`,
                      opacity: initial.opacity,
                      pointerEvents: initial.pointerEvents,
                    }}
                  >
                    <div
                      className="relative w-full h-full rounded-none overflow-hidden"
                      style={{ background: project.fallbackGradient }}
                    >
                      {!imageFailed && project.image ? (
                        <img
                          src={project.image}
                          alt={project.title}
                          draggable={false}
                          decoding="async"
                          loading={Math.abs(offset) <= 2 ? 'eager' : 'lazy'}
                          onError={() => handleImageError(project.id)}
                          className="w-full h-full object-cover block select-none"
                        />
                      ) : null}
                      <div
                        ref={(el) => {
                          scrimRefs.current[index] = el;
                        }}
                        aria-hidden="true"
                        className="absolute inset-0 bg-black pointer-events-none"
                        style={{ opacity: initial.scrimAlpha }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <CaseStudyDrawer
        projects={drawerProjects}
        selectedProject={selectedProject}
        failedImages={failedImages}
        onImageError={handleImageError}
        onSelectProject={setSelectedProject}
        onClose={closeSelectedProject}
      />
    </section>
  );
}
