import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DARKROOM_BG,
  DAYLIGHT_BG,
  FIELD_NOTE_CARDS,
  HERO_RIGHT_SHOWCASE_PLATES,
  PRICING_TIERS,
  STUDIO_PROJECTS,
  WORK_PROJECTS,
  type NavActionKey,
  type PortfolioProject,
} from '../data/studioData';
import { useReducedMotionRef } from '../hooks/useReducedMotionRef';
import { useWordmarkFit } from '../hooks/useWordmarkFit';
import { useIdentityScenePlacement } from '../hooks/useIdentityScenePlacement';
import {
  clampProgress,
  computeDepthStackCaptionTop,
  computeDepthStackEntryTransform,
  computeDepthStackRestBoxes,
  computeDuskTransition,
  computeHeroStageLayout,
  computeHeroTextStackLift,
  computeHeroViewportMetrics,
  computeHeroWingCardTransform,
  computeInitialTrackHeightVh,
  computeUnifiedScrollMetrics,
  computeUnifiedStagePhases,
  DUSK_DIM_CENTER,
  DUSK_DIM_EDGE,
  isHeroWingSlotShown,
  mapCardIndexToScrollY,
  mapDarkroomStepToScrollY,
  mapScrollYToTimeline,
  nextHeroTextFit,
  resolveDarkroomSnapStep,
  scaleHeroTextMetrics,
  stepLerpProgress,
  type HeroViewportMetrics,
  type UnifiedScrollMetrics,
} from '../utils/carouselMath';
import {
  getScrollBehavior,
  setRootSurfaceBackground,
  subscribeViewportPointerLeave,
} from '../utils/scroll';
import {
  getScrollTarget,
  getScrollY,
  isSmoothScrolling,
  scrollToY,
  subscribeScrollFrames,
} from '../utils/smoothScroll';
import CaseStudyDrawer from './CaseStudyDrawer';
import IdentityScene from './IdentityScene';
import FieldNotesCarousel, {
  type DepthStackController,
} from './FieldNotesCarousel';
import PerspectiveHeadline3D from './PerspectiveHeadline3D';
import { PrismaticActionButton } from './PrismaticContactButton';
import ClosingContactButton, {
  type ClosingContactController,
} from './ClosingContactButton';
import StudioHeader, { type StudioHeaderTone } from './StudioHeader';
import SunlitStudioBackdrop from './SunlitStudioBackdrop';

const TILT_X_RANGE = 3.6;
const TILT_Y_RANGE = 3.0;
const TILT_LERP_SPEED = 8;

const FRONT_CARD_INDEX = FIELD_NOTE_CARDS.length - 1;
const INITIAL_TRACK_HEIGHT_VH = computeInitialTrackHeightVh(
  FIELD_NOTE_CARDS.length
);
/** Quiet time after the last scroll input before the darkroom stack settles on a card. */
const DARKROOM_SNAP_DELAY_MS = 160;
/** Already this close (px) to a card: no settle needed. */
const DARKROOM_SNAP_TOLERANCE_PX = 1.5;
/** Keys that scroll the page (the deck takes the arrows in the darkroom). */
const PAGE_SCROLL_KEYS = new Set([
  ' ',
  'PageDown',
  'PageUp',
  'Home',
  'End',
  'ArrowDown',
  'ArrowUp',
]);

/**
 * Phones fit three hero cards (previous, centre, next). The strip's outer
 * cards (offset +/-2, visible on larger screens) take turns in the +/-1 slots
 * on a timer, so every card on the desktop strip also appears on a phone.
 */
const PHONE_WING_ROTATE_MS = 3600;
const PHONE_WING_FADE_MS = 700;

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

/** The dusk dim layer overhangs the screen by this much, so no edge ever shows. */
const DUSK_DIM_BLEED_PX = 16;

/**
 * Smallest distance, in px, between the hero headline / offer and any visible
 * card (strip or stack). Negative or zero when they touch. Null when no card
 * shares the text's columns.
 */
function measureTextCardGap(
  typoEl: HTMLElement,
  offerEl: HTMLElement | null,
  wingCards: readonly (HTMLElement | null)[],
  deckEl: HTMLElement | null
): number | null {
  const blocks: DOMRect[] = [];
  const headline = typoEl.querySelector('h1');
  if (headline) blocks.push(headline.getBoundingClientRect());
  if (offerEl) blocks.push(offerEl.getBoundingClientRect());
  if (blocks.length === 0) return null;

  const cards: DOMRect[] = [];
  const isShown = (el: HTMLElement) =>
    el.style.display !== 'none' &&
    el.style.visibility !== 'hidden' &&
    parseFloat(el.style.opacity || '1') > 0.02;
  for (const el of wingCards) {
    if (el && isShown(el)) cards.push(el.getBoundingClientRect());
  }
  if (deckEl && isShown(deckEl)) {
    deckEl
      .querySelectorAll<HTMLElement>(':scope > button')
      .forEach((el) => {
        if (isShown(el)) cards.push(el.getBoundingClientRect());
      });
  }

  let minGap: number | null = null;
  for (const t of blocks) {
    for (const c of cards) {
      if (Math.min(t.right, c.right) - Math.max(t.left, c.left) <= 0) continue;
      const gap =
        c.top >= t.bottom
          ? c.top - t.bottom
          : c.bottom <= t.top
            ? t.top - c.bottom
            : -Math.min(t.bottom - c.top, c.bottom - t.top);
      if (minGap === null || gap < minGap) minGap = gap;
    }
  }
  return minGap;
}

/** Below this clearance (px) the hero text is fully faded. */
const TEXT_CONTACT_PX = 2;
/**
 * Clear wall (px) kept at rest between the hero text and a stack card under
 * it: past the 12px under which textClearanceOpacity starts the text faded.
 */
const TEXT_REST_CLEAR_PX = TEXT_CONTACT_PX + 12;
/** The text starts fading once a card is this close (px), or at rest if nearer. */
const TEXT_FADE_SPAN_PX = 64;

function textClearanceOpacity(gap: number, restGap: number | null): number {
  const span = Math.max(
    TEXT_CONTACT_PX + 10,
    Math.min(TEXT_FADE_SPAN_PX, restGap ?? TEXT_FADE_SPAN_PX)
  );
  return Math.min(
    1,
    Math.max(0, (gap - TEXT_CONTACT_PX) / (span - TEXT_CONTACT_PX))
  );
}

interface StudioHeroProps {
  onNavSelect: (key: NavActionKey) => void;
  externalModalOpen?: boolean;
}

export default function StudioHero({
  onNavSelect,
  externalModalOpen = false,
}: StudioHeroProps) {
  // Mount-time viewport. Kept fixed so a later re-render renders the same
  // initial card styles, and React never rewrites what the frame loop set.
  const [{ width: initialWidth, height: initialHeight }] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1440,
    height: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [selectedProject, setSelectedProject] =
    useState<PortfolioProject | null>(null);
  const [viewportMetrics, setViewportMetrics] = useState<HeroViewportMetrics>(
    () => computeHeroViewportMetrics(initialWidth, initialHeight)
  );
  // Short, wide screens: the headline + offer row shrinks (rarely) when even
  // lifted to the header it would sit on the stack's rising rear cards.
  const [heroTextFit, setHeroTextFit] = useState(1);
  const textMetrics = useMemo(
    () => scaleHeroTextMetrics(viewportMetrics, heroTextFit),
    [viewportMetrics, heroTextFit]
  );
  // Mirrors the per-frame header visibility so StudioHeader alone owns `chrome-paused`
  const [headerPaused, setHeaderPaused] = useState<boolean>(false);
  const [headerTone, setHeaderTone] = useState<StudioHeaderTone>('daylight');
  const tier1Package = PRICING_TIERS[0];

  const sectionRef = useRef<HTMLElement | null>(null);
  const backdropContainerRef = useRef<HTMLDivElement | null>(null);
  const darkBackdropRef = useRef<HTMLDivElement | null>(null);
  const darkAtmosphereRef = useRef<HTMLDivElement | null>(null);
  const duskIrisRef = useRef<HTMLDivElement | null>(null);
  const stackCaptionRef = useRef<HTMLParagraphElement | null>(null);
  // Front card name and its screen-reader announcement, written by the frame
  // loop so a card change never re-renders the hero mid-scroll.
  const stackCaptionTitleRef = useRef<HTMLSpanElement | null>(null);
  const stackCaptionTagRef = useRef<HTMLSpanElement | null>(null);
  const liveRegionRef = useRef<HTMLParagraphElement | null>(null);
  const lastLiveTextRef = useRef<string>('');
  const lastDuskKeyRef = useRef<string>('');
  const lastDuskGeometryKeyRef = useRef<string>('');
  const lastFloorKeyRef = useRef<string>('');
  // Clearance between the hero text and the nearest card at rest (heroT 0)
  const textRestGapRef = useRef<number | null>(null);
  const vignetteRef = useRef<HTMLDivElement | null>(null);
  const camera3DRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const typoGridRef = useRef<HTMLDivElement | null>(null);
  const stageBoxRef = useRef<HTMLDivElement | null>(null);
  const depthStackLayerRef = useRef<HTMLDivElement | null>(null);
  const deckControllerRef = useRef<DepthStackController | null>(null);
  const closingControllerRef = useRef<ClosingContactController | null>(null);
  const lastHandoffRef = useRef<boolean>(false);
  const topBlockWrapperRef = useRef<HTMLDivElement | null>(null);
  /** Headline + offer row inside the top block */
  const textRowRef = useRef<HTMLDivElement | null>(null);
  /** The text row's scale and the layout inputs it was fitted to */
  const heroTextFitRef = useRef({ fit: 1, inputs: '' });
  /** Px the text row last rose to clear the stack (kept while fonts catch up) */
  const textLiftRef = useRef(0);
  const topBlockHeightRef = useRef('');
  /** Bumped each time a batch of web fonts finishes loading */
  const fontGenerationRef = useRef(0);
  const conversionBlockRef = useRef<HTMLDivElement | null>(null);
  const wordmarkContainerRef = useRef<HTMLDivElement | null>(null);
  const wordmarkTextRef = useRef<HTMLParagraphElement | null>(null);
  const baselineProbeRef = useRef<HTMLSpanElement | null>(null);
  const wordmarkCapHeightRef = useRef<number>(0);
  const laptopPieceRef = useRef<HTMLDivElement | null>(null);
  const devicesPieceRef = useRef<HTMLDivElement | null>(null);
  const lastSceneOpacityRef = useRef<string>('');

  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const scrimRefs = useRef<(HTMLDivElement | null)[]>([]);
  const wingCacheRef = useRef<(WingCardDomCache | null)[]>([]);

  const [initialCardWidth] = useState(
    () => computeHeroStageLayout(initialWidth, initialHeight, 0).fullW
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
  // Space kept clear under the settled stack (its name caption sits in it)
  const stackBottomReserveRef = useRef<number>(86);
  const lastSurfaceDarkRef = useRef<boolean | null>(null);
  const lastBackdropOccludedRef = useRef<boolean | null>(null);
  const lastStageVisRef = useRef<string>('');
  const lastStageZRef = useRef<string>('');
  const lastChromeHiddenRef = useRef<boolean | null>(null);
  const lastChromePointerRef = useRef<string>('');
  const lastHeaderHiddenRef = useRef<boolean | null>(null);
  const lastHeaderPointerRef = useRef<string>('');
  const lastHeaderToneRef = useRef<StudioHeaderTone>('daylight');
  const lastActiveCardIndexRef = useRef<number>(FRONT_CARD_INDEX);
  // 0 = the +/-1 cards fill the phone wing slots, 1 = the +/-2 cards do.
  const phoneWingRef = useRef({ value: 0, target: 0 });
  const lastDeckDisplayRef = useRef<string>('');
  const lastDeckPointerRef = useRef<string>('');
  const lastInDarkroomRef = useRef<boolean>(false);
  const darkroomSnapTimerRef = useRef<number | null>(null);
  const snapTargetYRef = useRef<number | null>(null);
  // Px scrolled into the section where the stack last came to rest; a settle
  // carries on in the direction the reader scrolled away from it.
  const restScrolledPxRef = useRef<number>(0);
  // Fingers on the screen: the deck never snaps out from under a held drag.
  const activeTouchesRef = useRef<number>(0);
  // Mouse button held (scrollbar drag): never snap out from under it.
  const pointerHeldRef = useRef<boolean>(false);
  const lastTimelineKeyRef = useRef<string>('');
  const lastCameraTransformRef = useRef<string>('');

  const scrollYRef = useRef<number>(0);
  const targetScrollYRef = useRef<number>(0);
  /** Scroll value of the frame painting the deck right now; null between frames. */
  const frameScrollYRef = useRef<number | null>(null);
  const scrollTRef = useRef<number>(0);
  const tiltXRef = useRef<number>(0);
  const tiltYRef = useRef<number>(0);
  const targetTiltXRef = useRef<number>(0);
  const targetTiltYRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const wakeLoopRef = useRef<(() => void) | null>(null);
  const runLoopRef = useRef<((now: number) => void) | null>(null);

  const hasModalOpen = Boolean(selectedProject || externalModalOpen);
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
    // While a frame paints the deck, answer from that frame's scroll value:
    // reading window.scrollY after the frame's style writes forces a recalc.
    const timeline = mapScrollYToTimeline(
      frameScrollYRef.current ?? getScrollY(),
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
      const metrics = computeHeroViewportMetrics(viewW, viewH);
      const currentScale = metrics.stageScale;
      const minTopBay = Math.max(64, Math.round(120 * currentScale));
      const availableSpace = Math.max(
        minTopBay,
        carouselTop - headerBottomRef.current
      );

      // Side-by-side layouts: the text row is centred in the wall above the
      // strip, but the stack's rear cards rise into that wall. On short, wide
      // screens the row would sit on them or the strip (and fade out), so it
      // rises toward the header just enough to clear them, and if even that
      // is not enough it shrinks a little. Sizes with room to spare are left
      // as they are.
      let lift = 0;
      // A shrink is worked out from full size for one set of layout inputs;
      // when any of them changes it starts again from full size.
      const fontsReady =
        typeof document === 'undefined' ||
        !document.fonts ||
        document.fonts.status === 'loaded';
      const fitInputs = `${viewW}|${viewH}|${headerBottomRef.current}|${wordmarkCapHeightRef.current.toFixed(1)}|${fontGenerationRef.current}`;
      if (heroTextFitRef.current.inputs !== fitInputs) {
        if (heroTextFitRef.current.fit !== 1) setHeroTextFit(1);
        heroTextFitRef.current = { fit: 1, inputs: fitInputs };
      }
      const rowEl = textRowRef.current;
      const h1 = rowEl?.querySelector('h1');
      const offerEl = conversionBlockRef.current;
      if (!metrics.isPhoneLayout && rowEl && h1 && offerEl) {
        const expectedPx = scaleHeroTextMetrics(
          metrics,
          heroTextFitRef.current.fit
        ).headlineFontPx;
        // Until React renders this viewport's type sizes, the row measures
        // the old ones: keep the last lift and wait for the row to resize.
        if (Number(rowEl.dataset.headlinePx) !== expectedPx) {
          lift = textLiftRef.current;
        } else {
          const rowRect = rowEl.getBoundingClientRect();
          // The stage's centre: the wrapper's side padding is symmetric, and
          // unlike innerWidth it leaves out a classic scrollbar
          const bayRect = topBlockWrapperRef.current.getBoundingClientRect();
          const stageCenterX = (bayRect.left + bayRect.right) / 2;
          const columns = [h1, offerEl].map((el) => {
            const r = el.getBoundingClientRect();
            return {
              left: r.left,
              right: r.right,
              bottomInset: rowRect.bottom - r.bottom,
            };
          });
          const rowHeight = rowEl.offsetHeight;
          const fit = computeHeroTextStackLift(
            {
              bayTop: headerBottomRef.current,
              bayHeight: availableSpace,
              rowHeight,
              columns,
            },
            [
              ...computeDepthStackRestBoxes(
                viewW,
                viewH,
                baseLayout,
                FRONT_CARD_INDEX,
                stageCenterX
              ),
              // The strip's cards, edge to edge across the wall
              { top: carouselTop, left: 0, right: viewW },
            ],
            TEXT_REST_CLEAR_PX,
            Math.max(4, Math.round(10 * currentScale))
          );
          lift = fit.lift;
          // Fallback-font sizes would shrink it for nothing: lift only until
          // the real fonts are in.
          const nextFit = fontsReady
            ? nextHeroTextFit(heroTextFitRef.current.fit, rowHeight, fit.shortfall)
            : heroTextFitRef.current.fit;
          if (nextFit !== heroTextFitRef.current.fit) {
            heroTextFitRef.current = { fit: nextFit, inputs: fitInputs };
            setHeroTextFit(nextFit);
          }
        }
      }
      textLiftRef.current = lift;
      // The row is centred in the wrapper: trimming its bottom by twice the
      // lift raises the row by the lift.
      const height = `${(availableSpace - 2 * lift).toFixed(1)}px`;
      if (height !== topBlockHeightRef.current) {
        topBlockHeightRef.current = height;
        topBlockWrapperRef.current.style.height = height;
        // The text moved: the next frame must measure its clearance again
        lastTimelineKeyRef.current = '';
      }
    }
  }, []);

  const closeSelectedProject = useCallback(() => setSelectedProject(null), []);
  const handleOpenWorkProject = useCallback((projectId: string) => {
    const project = WORK_PROJECTS.find((p) => p.id === projectId);
    if (project) setSelectedProject(project);
  }, []);
  // Prev/Next in the drawer steps through the list the open project belongs to
  const drawerProjects =
    selectedProject &&
    WORK_PROJECTS.some((p) => p.id === selectedProject.id)
      ? WORK_PROJECTS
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
      const phoneWing = phoneWingRef.current;
      if (phoneWing.value !== phoneWing.target) {
        const step = reducedMotion ? 1 : dtMs / PHONE_WING_FADE_MS;
        phoneWing.value =
          phoneWing.target > phoneWing.value
            ? Math.min(phoneWing.target, phoneWing.value + step)
            : Math.max(phoneWing.target, phoneWing.value - step);
      }
      // 3-card strips (phones, narrow screens): the +/-2 cards take turns
      // with the +/-1 cards; 5-card strips show all four side cards at once.
      const isThreeCardStrip =
        computeHeroViewportMetrics(viewW, viewH).heroWingCount === 3;
      const timeline = mapScrollYToTimeline(
        scrollYRef.current,
        sectionTopRef.current,
        scrollMetricsRef.current,
        FIELD_NOTE_CARDS.length
      );
      scrollTRef.current = timeline.heroT;

      const phases = computeUnifiedStagePhases(timeline.heroT);
      const isBackdropOccluded = phases.tExpand >= 0.985;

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
      const timelineKey = `${timeline.scrolledPx.toFixed(1)}|${viewW}|${viewH}|${wordmarkCapHeightRef.current.toFixed(1)}|${reducedMotion ? 1 : 0}|${hasModalOpenRef.current ? 1 : 0}|${phoneWing.value.toFixed(3)}`;
      if (timelineKey === lastTimelineKeyRef.current) {
        return (
          phoneWing.value !== phoneWing.target ||
          (!reducedMotion &&
            (Math.abs(tiltXRef.current - targetTiltXRef.current) > 0.01 ||
              Math.abs(tiltYRef.current - targetTiltYRef.current) > 0.01))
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

      // Hide full-viewport daylight backdrop once occluded by black darkroom
      if (
        backdropContainerRef.current &&
        isBackdropOccluded !== lastBackdropOccludedRef.current
      ) {
        lastBackdropOccludedRef.current = isBackdropOccluded;
        backdropContainerRef.current.style.visibility = isBackdropOccluded
          ? 'hidden'
          : 'visible';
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

      // Dusk: the room dims in neutral tones (a little more at the edges)
      // while the camera eases in.
      const stackCx = viewW * 0.5;
      const stackCy =
        viewH * 0.5 +
        layout.currentY -
        layout.fullH * layout.currentScale * 0.12;
      const dusk = computeDuskTransition(phases.tExpand, reducedMotion);
      const duskKey = `${phases.tExpand.toFixed(4)}|${viewW}|${viewH}|${stackCy.toFixed(1)}|${reducedMotion ? 1 : 0}`;
      if (duskKey !== lastDuskKeyRef.current) {
        lastDuskKeyRef.current = duskKey;
        const backdropEl = backdropContainerRef.current;
        if (backdropEl) {
          backdropEl.style.transformOrigin = `${stackCx.toFixed(1)}px ${stackCy.toFixed(1)}px`;
          backdropEl.style.transform =
            dusk.roomScale === 1 ? '' : `scale(${dusk.roomScale.toFixed(4)})`;
        }
        const dimEl = duskIrisRef.current;
        if (dimEl) {
          // The gradient is painted once per viewport size (centred, as if
          // the stack sat mid-screen); each frame only moves, stretches and
          // fades it on the compositor. Same pixels as a farthest-corner
          // ellipse centred on the stack, without a repaint per frame.
          const geometryKey = `${viewW}|${viewH}`;
          if (geometryKey !== lastDuskGeometryKeyRef.current) {
            lastDuskGeometryKeyRef.current = geometryKey;
            const rx0 = Math.SQRT2 * viewW * 0.5;
            const ry0 = Math.SQRT2 * viewH * 0.5;
            dimEl.style.left = `${-DUSK_DIM_BLEED_PX}px`;
            dimEl.style.top = `${-DUSK_DIM_BLEED_PX}px`;
            dimEl.style.width = `${viewW + DUSK_DIM_BLEED_PX * 2}px`;
            dimEl.style.height = `${viewH + DUSK_DIM_BLEED_PX * 2}px`;
            dimEl.style.background = `radial-gradient(ellipse ${rx0.toFixed(1)}px ${ry0.toFixed(1)}px at 50% 50%, rgb(0 0 0 / ${DUSK_DIM_CENTER}) 0%, rgb(0 0 0 / ${DUSK_DIM_CENTER}) 25%, rgb(0 0 0 / ${DUSK_DIM_EDGE}) 100%)`;
          }
          const sx = Math.max(stackCx, viewW - stackCx) / (viewW * 0.5);
          const sy = Math.max(stackCy, viewH - stackCy) / (viewH * 0.5);
          dimEl.style.opacity = dusk.dim <= 0.0005 ? '0' : dusk.dim.toFixed(4);
          dimEl.style.transform = `translate3d(${(stackCx - viewW * 0.5).toFixed(2)}px, ${(stackCy - viewH * 0.5).toFixed(2)}px, 0) scale(${sx.toFixed(5)}, ${sy.toFixed(5)})`;
        }
        if (darkBackdropRef.current) {
          darkBackdropRef.current.style.opacity = dusk.blackOpacity.toFixed(4);
        }
        if (darkAtmosphereRef.current) {
          darkAtmosphereRef.current.style.opacity =
            dusk.atmosphereOpacity.toFixed(4);
        }
      }

      // Darkroom floor. The stack's sun shadow turns from the wall's neutral
      // grey to black as the room goes dark (8 steps, so the cards repaint
      // only 8 times), and the front card's floor reflection fades in as the
      // stack lands.
      const stackLayerEl = depthStackLayerRef.current;
      if (stackLayerEl) {
        const shadowMix = Math.round(dusk.blackOpacity * 8) / 8;
        const shadowRgb = `${Math.round(74 * (1 - shadowMix))} ${Math.round(71 * (1 - shadowMix))} ${Math.round(67 * (1 - shadowMix))}`;
        const landedT = Math.min(1, Math.max(0, (timeline.heroT - 0.86) / 0.14));
        // At rest in the hero the centre card reflects like its neighbours;
        // that fades out as the strip parts, then back in once it lands.
        const restT = Math.min(1, Math.max(0, 1 - phases.eFly / 0.25));
        const floorT = Math.max(landedT, restT);
        const floor = Math.round(floorT * floorT * (3 - 2 * floorT) * 20) / 20;
        const floorKey = `${shadowRgb}|${floor}`;
        if (floorKey !== lastFloorKeyRef.current) {
          lastFloorKeyRef.current = floorKey;
          stackLayerEl.style.setProperty('--stack-shadow-rgb', shadowRgb);
          stackLayerEl.style.setProperty('--floor', floor.toFixed(2));
          stackLayerEl.classList.toggle('stack-floor-on', floor > 0);
          closingControllerRef.current?.setFloor(shadowRgb, floor);
        }
      }

      if (vignetteRef.current) {
        vignetteRef.current.style.opacity = phases.vignetteAlpha.toFixed(4);
      }

      // Immediate pixel-1 lift & fade on daylight hero typography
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

      // Lift now; the text's opacity is set after the cards have moved this
      // frame, so it can also fade ahead of any card that comes near it.
      if (typoGridRef.current && (chromeOpacity > 0.015 || chromeHiddenChanged)) {
        typoGridRef.current.style.transform = `translate3d(0, ${chromeTranslateY.toFixed(2)}px, 0)`;
      }
      if (conversionBlockRef.current && chromePointerChanged) {
        conversionBlockRef.current.style.pointerEvents = chromePointer;
      }
      lastChromePointerRef.current = chromePointer;

      // Single header swaps invisibly from daylight -> inverted darkroom once faded
      const nextHeaderTone: StudioHeaderTone =
        timeline.heroT >= 0.48 ? 'darkroom' : 'daylight';
      if (nextHeaderTone !== lastHeaderToneRef.current) {
        lastHeaderToneRef.current = nextHeaderTone;
        setHeaderTone(nextHeaderTone);
      }

      const darkHeaderOpacity = Math.max(0, (phases.tExpand - 0.72) / 0.28);
      const headerOpacity =
        nextHeaderTone === 'darkroom' ? darkHeaderOpacity : chromeOpacity;
      const headerHidden = headerOpacity <= 0.015;
      const headerPointer =
        nextHeaderTone === 'darkroom'
          ? darkHeaderOpacity > 0.2
            ? 'auto'
            : 'none'
          : chromePointer;
      const headerTranslateY =
        nextHeaderTone === 'darkroom' ? 0 : chromeTranslateY * 0.5;
      const headerHiddenChanged = headerHidden !== lastHeaderHiddenRef.current;
      const headerPointerChanged =
        headerPointer !== lastHeaderPointerRef.current;

      if (headerRef.current) {
        if (!headerHidden || headerHiddenChanged) {
          headerRef.current.style.opacity = headerHidden
            ? '0'
            : headerOpacity.toFixed(4);
          headerRef.current.style.transform = `translate3d(0, ${headerTranslateY.toFixed(2)}px, 0)`;
        }
        if (headerPointerChanged) {
          headerRef.current.style.pointerEvents = headerPointer;
        }
        if (headerHiddenChanged) {
          headerRef.current.style.visibility = headerHidden
            ? 'hidden'
            : 'visible';
          if (headerHidden) {
            headerRef.current.setAttribute('aria-hidden', 'true');
          } else {
            headerRef.current.removeAttribute('aria-hidden');
          }
        }
      }
      if (headerHiddenChanged) {
        setHeaderPaused(headerHidden);
      }
      lastHeaderHiddenRef.current = headerHidden;
      lastHeaderPointerRef.current = headerPointer;

      const nextActiveCard = Math.round(timeline.cardProgress);
      if (nextActiveCard !== lastActiveCardIndexRef.current) {
        lastActiveCardIndexRef.current = nextActiveCard;
        if (stackCaptionTitleRef.current) {
          stackCaptionTitleRef.current.textContent =
            FIELD_NOTE_CARDS[nextActiveCard]?.title ?? '';
        }
        if (stackCaptionTagRef.current) {
          stackCaptionTagRef.current.textContent =
            FIELD_NOTE_CARDS[nextActiveCard]?.tag ?? '';
        }
      }
      // Announce the front card once the stack is in view
      const liveText =
        nextHeaderTone === 'darkroom'
          ? `Project ${FIELD_NOTE_CARDS.length - nextActiveCard} of ${FIELD_NOTE_CARDS.length}: ${FIELD_NOTE_CARDS[nextActiveCard]?.title ?? ''}`
          : '';
      if (liveText !== lastLiveTextRef.current && liveRegionRef.current) {
        liveRegionRef.current.textContent = liveText;
        lastLiveTextRef.current = liveText;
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

        // In 3-card strips the +/-2 cards share the +/-1 slots and crossfade
        let slotOffset = slot.offset;
        let slotWeight = 1;
        if (isThreeCardStrip) {
          const far = Math.abs(slot.offset) === 2;
          const near = Math.abs(slot.offset) === 1;
          if (far || near) {
            slotOffset = Math.sign(slot.offset);
            slotWeight = far ? phoneWing.value : 1 - phoneWing.value;
          } else if (slot.offset !== 0) {
            slotWeight = 0;
          }
        }
        const t = computeHeroWingCardTransform(
          slotOffset,
          layout.fullW,
          phases.eFly,
          reducedMotion,
          isThreeCardStrip ? 3 : 5
        );
        t.opacity *= slotWeight;
        // Cull flanking cards positioned completely outside the horizontal viewport
        const screenCenterX = viewW * 0.5 + t.translateX * layout.currentScale;
        const halfExtent =
          layout.fullW * layout.currentScale * t.scale * 0.72 + 80;
        const isOffscreen =
          screenCenterX + halfExtent < 0 || screenCenterX - halfExtent > viewW;

        if (
          !t.visible ||
          slotWeight <= 0.005 ||
          isOffscreen ||
          (!isThreeCardStrip && !isHeroWingSlotShown(slot.offset, viewW, viewH))
        ) {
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
        const holdsSlot = slotWeight > 0.5;
        const nextPointer =
          isInteractiveSlot && heroInteractive && holdsSlot
            ? t.pointerEvents
            : 'none';
        const nextTabIndex =
          isInteractiveSlot && heroInteractive && slot.primary && holdsSlot
            ? 0
            : -1;
        const nextAriaHidden =
          !isInteractiveSlot ||
          !heroInteractive ||
          !slot.primary ||
          !holdsSlot;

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

      let deckTransform = '';
      if (depthStackLayerRef.current) {
        const entry = computeDepthStackEntryTransform(
          viewW,
          layout.fullW,
          layout.currentScale,
          layout.currentY,
          phases.eStackSettle,
          reducedMotion,
          {
            viewportHeight: viewH,
            bandTop: headerBottomRef.current + 8,
            bandBottom: viewH - stackBottomReserveRef.current,
          }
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
          deckTransform = `translate3d(0, ${entry.translateY.toFixed(2)}px, ${entry.translateZ.toFixed(2)}px) rotateX(${entry.rotateX.toFixed(2)}deg) scale(${entry.scale.toFixed(5)})`;
          depthStackLayerRef.current.style.transform = deckTransform;
          if (lastDeckPointerRef.current !== entry.pointerEvents) {
            depthStackLayerRef.current.style.pointerEvents =
              entry.pointerEvents;
            lastDeckPointerRef.current = entry.pointerEvents;
          }
        }
      }

      // Hero text never shares space with a card: on top of the timed fade it
      // fades as the nearest visible card closes in, and is gone on contact.
      let typoOpacity = chromeOpacity;
      const typoEl = typoGridRef.current;
      if (typoEl && chromeOpacity > 0.015) {
        const gap = measureTextCardGap(
          typoEl,
          conversionBlockRef.current,
          cardRefs.current,
          depthStackLayerRef.current
        );
        if (gap !== null) {
          if (timeline.heroT === 0) textRestGapRef.current = gap;
          typoOpacity = Math.min(
            typoOpacity,
            textClearanceOpacity(gap, textRestGapRef.current)
          );
        }
      }
      const typoHidden = typoOpacity <= 0.015;
      if (typoEl) {
        const typoHiddenChanged = typoHidden !== lastChromeHiddenRef.current;
        if (!typoHidden || typoHiddenChanged) {
          typoEl.style.opacity = typoHidden ? '0' : typoOpacity.toFixed(4);
        }
        if (typoHiddenChanged) {
          typoEl.style.visibility = typoHidden ? 'hidden' : 'visible';
          if (typoHidden) {
            typoEl.setAttribute('aria-hidden', 'true');
          } else {
            typoEl.removeAttribute('aria-hidden');
          }
        }
      }
      lastChromeHiddenRef.current = typoHidden;

      // The identity scene on the wall leaves with the hero text, so the
      // rising stack never passes over it.
      const sceneOpacity = typoHidden ? '0' : typoOpacity.toFixed(3);
      if (sceneOpacity !== lastSceneOpacityRef.current) {
        lastSceneOpacityRef.current = sceneOpacity;
        if (laptopPieceRef.current) laptopPieceRef.current.style.opacity = sceneOpacity;
        if (devicesPieceRef.current) devicesPieceRef.current.style.opacity = sceneOpacity;
      }

      // Front card's name under the settled stack: fades in once the stack has
      // landed, and dips out between cards so the name swaps while hidden.
      const captionEl = stackCaptionRef.current;
      if (captionEl) {
        const landed = Math.min(1, Math.max(0, (timeline.heroT - 0.86) / 0.14));
        const between = Math.abs(
          timeline.cardProgress - Math.round(timeline.cardProgress)
        );
        const settledness = Math.max(0, 1 - between * 3.2);
        // ...and leaves as the last card turns into the closing button
        const closing = Math.min(1, timeline.endT / 0.14);
        const captionOpacity =
          landed *
          landed *
          (3 - 2 * landed) *
          settledness *
          (1 - closing * closing * (3 - 2 * closing));
        const captionTop = computeDepthStackCaptionTop(
          viewW,
          viewH,
          headerBottomRef.current + 8,
          viewH - stackBottomReserveRef.current
        );
        const lift = reducedMotion ? 0 : (1 - captionOpacity) * 6;
        captionEl.style.opacity = captionOpacity.toFixed(4);
        captionEl.style.transform = `translate3d(0, ${(captionTop + lift).toFixed(2)}px, 0)`;
        captionEl.style.visibility = captionOpacity <= 0.005 ? 'hidden' : 'visible';
      }

      // Past the last card, the card turns into the closing button. While the
      // button shows, the real card hides: the button starts as its copy.
      const handoff = timeline.endT > 0.0005;
      if (handoff !== lastHandoffRef.current && depthStackLayerRef.current) {
        lastHandoffRef.current = handoff;
        depthStackLayerRef.current.classList.toggle('stack-end-handoff', handoff);
      }
      closingControllerRef.current?.setFrame(
        timeline.endT,
        deckTransform,
        reducedMotion
      );

      // Drive embedded 3D depth-stack cards directly 1:1 on the same animation frame
      const deckController = deckControllerRef.current;
      if (deckController) {
        frameScrollYRef.current = scrollYRef.current;
        try {
          if (timeline.isInDarkroom) {
            deckController.setExternalProgress(timeline.cardProgress);
            lastInDarkroomRef.current = true;
          } else if (lastInDarkroomRef.current) {
            deckController.setExternalProgress(FRONT_CARD_INDEX);
            lastInDarkroomRef.current = false;
          } else if (
            timeline.heroT > 0.04 &&
            Math.abs(deckController.getTargetProgress() - FRONT_CARD_INDEX) >
              0.01
          ) {
            deckController.jumpTo(FRONT_CARD_INDEX);
          }
        } finally {
          frameScrollYRef.current = null;
        }
      }

      return (
        phoneWing.value !== phoneWing.target ||
        (!reducedMotion &&
          (Math.abs(tiltXRef.current - targetTiltXRef.current) > 0.01 ||
            Math.abs(tiltYRef.current - targetTiltYRef.current) > 0.01))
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

  // 3-card strips: the +/-2 hero cards take turns with the +/-1 cards on a timer
  const isThreeCardStrip = viewportMetrics.heroWingCount === 3;
  useEffect(() => {
    if (!isThreeCardStrip) return;
    const wing = phoneWingRef.current;
    const id = window.setInterval(() => {
      if (document.hidden || hasModalOpenRef.current) return;
      wing.target = wing.target === 0 ? 1 : 0;
      wakeLoop();
    }, PHONE_WING_ROTATE_MS);
    return () => {
      window.clearInterval(id);
      wing.target = 0;
      wing.value = 0;
    };
  }, [isThreeCardStrip, wakeLoop]);

  const clearDarkroomSnapTimer = useCallback(() => {
    if (darkroomSnapTimerRef.current !== null) {
      window.clearTimeout(darkroomSnapTimerRef.current);
      darkroomSnapTimerRef.current = null;
    }
  }, []);

  /** Px scrolled into the section for a page scroll position. */
  const toScrolledPx = useCallback(
    (y: number) => y - sectionTopRef.current,
    []
  );

  // Once scrolling goes quiet, settle the darkroom stack on a card: the next
  // one in the direction the reader was scrolling, unless they only nudged it.
  // Measured from the last input, and from where a running glide will land,
  // so the settle picks up a glide's motion instead of waiting for it to stop.
  const settleDarkroomStack = useCallback(() => {
    if (
      hasModalOpenRef.current ||
      reducedMotionRef.current ||
      activeTouchesRef.current > 0 ||
      pointerHeldRef.current ||
      snapTargetYRef.current !== null
    ) {
      return;
    }

    const endY = getScrollTarget();
    const metrics = scrollMetricsRef.current;
    const step = resolveDarkroomSnapStep(
      toScrolledPx(endY),
      restScrolledPxRef.current,
      metrics,
      FIELD_NOTE_CARDS.length
    );
    if (step === null) {
      restScrolledPxRef.current = toScrolledPx(endY);
      return;
    }

    const maxY = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const snapY = Math.min(
      maxY,
      mapDarkroomStepToScrollY(step, sectionTopRef.current, metrics)
    );
    if (Math.abs(endY - snapY) <= DARKROOM_SNAP_TOLERANCE_PX) {
      restScrolledPxRef.current = toScrolledPx(snapY);
      return;
    }
    snapTargetYRef.current = snapY;
    scrollToY(snapY, true);
  }, [reducedMotionRef, toScrolledPx]);

  const scheduleDarkroomSnap = useCallback(() => {
    clearDarkroomSnapTimer();
    darkroomSnapTimerRef.current = window.setTimeout(() => {
      darkroomSnapTimerRef.current = null;
      settleDarkroomStack();
    }, DARKROOM_SNAP_DELAY_MS);
  }, [clearDarkroomSnapTimer, settleDarkroomStack]);

  useEffect(() => {
    hasModalOpenRef.current = hasModalOpen;
    if (hasModalOpen) {
      clearDarkroomSnapTimer();
      snapTargetYRef.current = null;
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
        restScrolledPxRef.current = toScrolledPx(top);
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
    [clearDarkroomSnapTimer, toScrolledPx, wakeLoop]
  );

  const handleClosingContact = useCallback(() => {
    onNavSelect('CONTACT');
  }, [onNavSelect]);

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
    targetFontPx: viewportMetrics.watermarkFontPx,
    maxCapHeadlineFontPx: viewportMetrics.headlineFontPx,
    stageScale: viewportMetrics.stageScale,
    onCapHeightChange: handleCapHeightChange,
  });

  useIdentityScenePlacement({
    laptopRef: laptopPieceRef,
    devicesRef: devicesPieceRef,
    typoGridRef,
    topBlockRef: topBlockWrapperRef,
    conversionBlockRef,
    headerRef,
    stageScale: viewportMetrics.stageScale,
    conversionScale: viewportMetrics.conversionScale,
    isPhoneLayout: viewportMetrics.isPhoneLayout,
  });

  useEffect(() => {
    const syncViewportMetrics = (viewW: number, viewH: number) => {
      const next = computeHeroViewportMetrics(viewW, viewH);
      setViewportMetrics((prev) =>
        prev.isPhoneLayout === next.isPhoneLayout &&
        prev.heroWingCount === next.heroWingCount &&
        prev.stageScale === next.stageScale &&
        prev.headerScale === next.headerScale &&
        prev.marginX === next.marginX
          ? prev
          : next
      );
    };

    const measureStaticLayout = () => {
      const viewW = window.innerWidth;
      const viewH = window.innerHeight;
      viewportRef.current = { width: viewW, height: viewH };
      syncViewportMetrics(viewW, viewH);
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
    restScrolledPxRef.current = toScrolledPx(window.scrollY);
    wakeLoop();

    // Native scrolls (touch, momentum, scrollbar, anchors). While the glide
    // loop runs it feeds exact values in the same tick instead.
    const handleScroll = () => {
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
      const snapY = snapTargetYRef.current;
      if (snapY !== null && Math.abs(y - snapY) <= DARKROOM_SNAP_TOLERANCE_PX) {
        snapTargetYRef.current = null;
        restScrolledPxRef.current = toScrolledPx(snapY);
      }
    });

    // The reader takes over from any settle in progress.
    const takeOverFromSnap = () => {
      clearDarkroomSnapTimer();
      snapTargetYRef.current = null;
    };

    const handleWheel = (e: WheelEvent) => {
      // Horizontal wheels belong to the deck, which settles them itself.
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.ctrlKey) return;
      takeOverFromSnap();
      scheduleDarkroomSnap();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || !PAGE_SCROLL_KEYS.has(e.key)) return;
      takeOverFromSnap();
      scheduleDarkroomSnap();
    };

    const handleTouchStart = (e: TouchEvent) => {
      activeTouchesRef.current = e.touches.length;
      takeOverFromSnap();
    };

    // Lifting the last finger arms the settle; a fling's momentum scroll
    // events keep pushing it back until the page comes to rest.
    const handleTouchEnd = (e: TouchEvent) => {
      activeTouchesRef.current = e.touches.length;
      if (activeTouchesRef.current === 0 && snapTargetYRef.current === null) {
        scheduleDarkroomSnap();
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') pointerHeldRef.current = true;
      takeOverFromSnap();
    };

    const releasePointer = () => {
      if (!pointerHeldRef.current) return;
      pointerHeldRef.current = false;
      if (snapTargetYRef.current === null) scheduleDarkroomSnap();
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
        syncViewportMetrics(viewW, viewH);
        applyStaticStageDimensions();
      } else {
        measureStaticLayout();
      }
      targetScrollYRef.current = getScrollY();
      wakeLoop();
    };

    const handleStageMouseMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      // A release outside the window (or a scrollbar drag) sends no pointerup
      if (e.buttons === 0) releasePointer();
      if (hasModalOpenRef.current) return;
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
    // The text row changes size when React applies new type sizes or the
    // fonts arrive: fit it to the stack again (its wrapper's height, which
    // the fit sets, does not resize the row itself).
    const textRowObserver =
      typeof ResizeObserver !== 'undefined' && textRowRef.current
        ? new ResizeObserver(() => {
            applyStaticStageDimensions();
            wakeLoop();
          })
        : null;
    if (textRowRef.current) {
      textRowObserver?.observe(textRowRef.current);
    }
    const handleFontsLoaded = () => {
      fontGenerationRef.current += 1;
      applyStaticStageDimensions();
      wakeLoop();
    };
    document.fonts?.addEventListener?.('loadingdone', handleFontsLoaded);

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, {
      passive: true,
    });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, {
      passive: true,
    });
    window.addEventListener('pointerup', releasePointer, { passive: true });
    window.addEventListener('pointercancel', releasePointer, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('pointermove', handleStageMouseMove, {
      passive: true,
    });
    const unsubscribeLeave = subscribeViewportPointerLeave(
      handleStageMouseLeave
    );

    return () => {
      headerObserver?.disconnect();
      textRowObserver?.disconnect();
      document.fonts?.removeEventListener?.('loadingdone', handleFontsLoaded);
      unsubscribeFrames();
      clearDarkroomSnapTimer();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', releasePointer);
      window.removeEventListener('pointercancel', releasePointer);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handleStageMouseMove);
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
    toScrolledPx,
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
      aria-label="PromptWorks Studio Interactive 3D Hero & Archive"
      className="relative w-full bg-daylight text-ink font-sans"
      style={{ height: `${INITIAL_TRACK_HEIGHT_VH}vh` }}
    >
      <div className="sticky top-0 w-full h-dvh overflow-hidden flex flex-col justify-between [contain:layout_paint]">
        {/* The room and every layer over it below are their own compositor
            layers: scroll only moves, scales and fades them, never repaints. */}
        <SunlitStudioBackdrop containerRef={backdropContainerRef} layered>
          <IdentityScene laptopRef={laptopPieceRef} devicesRef={devicesPieceRef} />
        </SunlitStudioBackdrop>

        {/* Dusk dim: neutral black, a touch deeper at the edges (geometry and
            gradient are set by the frame loop) */}
        <div
          ref={duskIrisRef}
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none z-[1] opacity-0 origin-center will-change-[transform,opacity]"
        />

        {/* Continuous Background Transition Layer (Warm Ivory Daylight -> #000000) */}
        <div
          ref={darkBackdropRef}
          aria-hidden="true"
          className="absolute inset-0 bg-darkroom pointer-events-none z-[1] opacity-0 will-change-[opacity]"
        />

        {/* Subtle Darkroom Keylight Falloff & Matte Grain on Pure #000000 */}
        <div
          ref={darkAtmosphereRef}
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none z-[2] opacity-0 overflow-hidden will-change-[opacity]"
        >
          <div className="darkroom-keylight absolute inset-0" />
          <div className="darkroom-grain absolute inset-0" />
        </div>

        {/* Atmospheric Radial Darkroom Vignette for 3D Depth */}
        <div
          ref={vignetteRef}
          aria-hidden="true"
          className="darkroom-vignette absolute inset-0 pointer-events-none z-10 opacity-0 will-change-[opacity]"
        />


        {/* Screen-reader announcement of the card at the front of the stack
            (text written by the frame loop) */}
        <p
          ref={liveRegionRef}
          className="sr-only"
          aria-live="polite"
          aria-atomic="true"
        />

        <StudioHeader
          headerRef={headerRef}
          activeView="hero"
          onHomeClick={handleBackToHero}
          onNavSelect={onNavSelect}
          paused={hasModalOpen || headerPaused}
          tone={headerTone}
          viewportMetrics={viewportMetrics}
        />

        {/* Name of the project at the front of the darkroom stack */}
        <p
          ref={stackCaptionRef}
          aria-hidden="true"
          className="absolute top-0 left-0 right-0 z-[25] text-center text-white display-hero-mona tracking-[-0.02em] leading-none whitespace-nowrap pointer-events-none select-none opacity-0 invisible"
          style={{
            fontSize: `${viewportMetrics.isPhoneLayout ? 24 : Math.round(Math.max(24, Math.min(34, 34 * viewportMetrics.stageScale)))}px`,
          }}
        >
          <span ref={stackCaptionTitleRef}>
            {FIELD_NOTE_CARDS[FRONT_CARD_INDEX]?.title ?? ''}
          </span>
          <span className="trademark-mark">™</span>
          {/* The project's discipline, set small in the menu's mono face */}
          <span
            ref={stackCaptionTagRef}
            data-caption-tag
            className="block font-sans font-normal [font-variation-settings:normal] tracking-[0.22em] text-white/45"
            style={{
              fontSize: `${viewportMetrics.isPhoneLayout ? 10 : 11}px`,
              marginTop: `${viewportMetrics.isPhoneLayout ? 12 : 16}px`,
            }}
          >
            {FIELD_NOTE_CARDS[FRONT_CARD_INDEX]?.tag ?? ''}
          </span>
        </p>

        {/* Hero Typography Overlay */}
        <div
          ref={typoGridRef}
          className="flex-1 flex flex-col justify-between relative z-10 pointer-events-none"
          style={{
            paddingLeft: `${viewportMetrics.marginX}px`,
            paddingRight: `${viewportMetrics.marginX}px`,
          }}
        >
          <div
            ref={topBlockWrapperRef}
            className={`w-full flex ${
              textMetrics.isPhoneLayout ? 'items-stretch' : 'items-center'
            }`}
          >
            <div
              ref={textRowRef}
              data-headline-px={textMetrics.headlineFontPx}
              className={`w-full flex ${
                textMetrics.isPhoneLayout
                  ? 'flex-col items-start justify-evenly'
                  : 'flex-row items-end justify-between'
              }`}
              style={
                textMetrics.isPhoneLayout
                  ? // Phones: spread the headline and offer through the wall
                    // between the header and the stack (whose rear cards rise
                    // ~1/4 card above the strip) instead of a centred cluster.
                    { rowGap: '20px', paddingBottom: '28px' }
                  : {
                      columnGap: `${Math.max(8, Math.round(24 * textMetrics.stageScale))}px`,
                    }
              }
            >
              <PerspectiveHeadline3D fontSizePx={textMetrics.headlineFontPx} />

              <div
                ref={conversionBlockRef}
                className={`min-w-0 ${
                  textMetrics.isPhoneLayout ? 'flex-none' : 'flex-1'
                } flex flex-col items-start text-left pointer-events-auto`}
                style={
                  textMetrics.isPhoneLayout
                    ? { maxWidth: '100%' }
                    : {
                        maxWidth: `${Math.round(486 * textMetrics.conversionScale)}px`,
                        marginRight: `${Math.round(28 * textMetrics.stageScale)}px`,
                        paddingBottom: `${Math.round(7 * textMetrics.stageScale)}px`,
                      }
                }
              >
                <p
                  className="font-sans font-light tracking-[0.07em] uppercase text-ink/85 whitespace-nowrap"
                  style={{ fontSize: `${textMetrics.eyebrowFontPx}px` }}
                >
                  {tier1Package.title.toUpperCase()}
                </p>
                <p
                  className="hero-price leading-[0.94] text-ink select-none"
                  style={{
                    fontSize: `${textMetrics.priceFontPx}px`,
                    marginTop: `${Math.max(2, Math.round(6 * textMetrics.stageScale))}px`,
                  }}
                >
                  {tier1Package.priceDisplay.startsWith('$') ? (
                    <>
                      <span className="price-currency">$</span>
                      {tier1Package.priceDisplay.slice(1)}
                    </>
                  ) : (
                    tier1Package.priceDisplay
                  )}
                </p>
                <p
                  className="font-light leading-[1.5] text-ink/85"
                  style={{
                    fontSize: `${textMetrics.bodyFontPx}px`,
                    marginTop: `${Math.max(3, Math.round(10 * textMetrics.stageScale))}px`,
                  }}
                >
                  Bespoke web design &amp; development, launched fast. Built to
                  convert from day one.
                </p>
                <div
                  className="flex flex-wrap items-center"
                  style={{
                    marginTop: `${Math.max(5, Math.round(16 * textMetrics.stageScale))}px`,
                    columnGap: `${Math.max(5, Math.round(14 * textMetrics.ctaScale))}px`,
                    rowGap: `${Math.max(4, Math.round(8 * textMetrics.conversionScale))}px`,
                  }}
                >
                  <PrismaticActionButton
                    label="Book Launch Special"
                    onClick={() => onNavSelect('PRICES')}
                    icon="arrow-right"
                    uiScale={textMetrics.ctaScale}
                    labelFontPx={textMetrics.ctaFontPx}
                  />
                  <button
                    type="button"
                    onClick={() => onNavSelect('PRICES')}
                    className="relative py-1 font-sans font-light tracking-[0.03em] text-ink/80 hover:text-ink underline underline-offset-4 decoration-ink/35 hover:decoration-ink whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/45 after:content-[''] after:absolute after:-inset-y-2 after:-inset-x-1"
                    style={{
                      fontSize: `${textMetrics.ctaFontPx}px`,
                      minHeight: `${Math.max(
                        textMetrics.isPhoneLayout ? 44 : 24,
                        Math.round(40 * textMetrics.ctaScale)
                      )}px`,
                    }}
                  >
                    See What’s Included
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div
            ref={wordmarkContainerRef}
            className="w-full flex justify-center overflow-visible"
          >
            <p
              ref={wordmarkTextRef}
              className="display-hero-mona inline-block leading-[0.92] tracking-[-0.035em] [word-spacing:0.22em] uppercase select-none whitespace-nowrap text-center text-[rgba(84,82,78,0.20)]"
              style={{ fontSize: `${viewportMetrics.watermarkFontPx}px` }}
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

            <ClosingContactButton
              controllerRef={closingControllerRef}
              onActivate={handleClosingContact}
            />

            <div
              ref={stageBoxRef}
              role="region"
              aria-label="Featured Web Design Works"
              className="relative z-20 aspect-[16/9] origin-center pointer-events-none select-none [transform-style:preserve-3d]"
              style={{ width: `${initialCardWidth}px` }}
            >
              {HERO_WING_SLOTS.map((slot, index) => {
                const { offset } = slot;
                const initial = computeHeroWingCardTransform(
                  offset,
                  initialCardWidth,
                  0,
                  false,
                  viewportMetrics.heroWingCount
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
                      className="absolute inset-0 m-0 p-0 border-0 studio-card studio-card-wing overflow-visible origin-center bg-transparent pointer-events-none cursor-default portfolio-card-shadow"
                      style={{
                        zIndex: initial.zIndex,
                        display:
                          initial.visible && isHeroWingSlotShown(offset, initialWidth, initialHeight)
                            ? 'block'
                            : 'none',
                        transform: `translate3d(${initial.translateX.toFixed(3)}px, 0, 0) scale(${initial.scale.toFixed(5)})`,
                        opacity: initial.opacity,
                        pointerEvents: 'none',
                      }}
                    >
                      <div
                        className="studio-card-face relative w-full h-full overflow-hidden"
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
                        <div aria-hidden="true" className="studio-card-rim" />
                      </div>
                      <div aria-hidden="true" className="stack-reflection hero-reflection" style={{ background: plate.fallbackGradient }}>
                        {!imageFailed && plate.image ? (
                          <img src={plate.image} alt="" draggable={false} decoding="async" loading={Math.abs(offset) <= 2 ? 'eager' : 'lazy'} className="w-full h-full object-cover block select-none" />
                        ) : null}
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
                    className="absolute inset-0 m-0 p-0 border-0 studio-card studio-card-wing overflow-visible origin-center bg-transparent text-left outline-none portfolio-card-shadow focus-visible:ring-1 focus-visible:ring-white/40 cursor-pointer"
                    style={{
                      zIndex: initial.zIndex,
                      display:
                          initial.visible && isHeroWingSlotShown(offset, initialWidth, initialHeight)
                            ? 'block'
                            : 'none',
                      transform: `translate3d(${initial.translateX.toFixed(3)}px, 0, 0) scale(${initial.scale.toFixed(5)})`,
                      opacity: initial.opacity,
                      pointerEvents: initial.pointerEvents,
                    }}
                  >
                    <div
                      className="studio-card-face relative w-full h-full overflow-hidden"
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
                      <div aria-hidden="true" className="studio-card-rim" />
                    </div>
                      <div aria-hidden="true" className="stack-reflection hero-reflection" style={{ background: project.fallbackGradient }}>
                        {!imageFailed && project.image ? (
                          <img src={project.image} alt="" draggable={false} decoding="async" loading={Math.abs(offset) <= 2 ? 'eager' : 'lazy'} className="w-full h-full object-cover block select-none" />
                        ) : null}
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
