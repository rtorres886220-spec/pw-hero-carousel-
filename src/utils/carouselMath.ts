export const HERO_TRANSITION_VIEWPORTS = 1.95;
export const CARD_SCROLL_VIEWPORTS = 0.95;
/** Scroll after the last card in which it turns into the closing button. */
export const END_SCROLL_VIEWPORTS = CARD_SCROLL_VIEWPORTS;

/**
 * Share of each card-to-card move that tracks scroll linearly; the rest is
 * eased so a card slows into place. Above zero, so every pixel of scroll
 * moves the stack (no frozen stretch around a card).
 */
const CARD_EASE_LINEAR_SHARE = 0.35;

/**
 * Scroll at least this far (px, or a tenth of a card if that is less) from
 * the card the stack last rested on and it settles on the next card in that
 * direction instead of pulling back.
 */
const DARKROOM_COMMIT_PX = 64;

interface CardTransformState {
  visible: boolean;
  depth: number;
  scale: number;
  translateY: number;
  opacity: number;
  scrimAlpha: number;
  blurPx: number;
  pointerEvents: 'auto' | 'none';
}

interface HeroStageLayout {
  fullW: number;
  fullH: number;
  scale0: number;
  currentScale: number;
  y0: number;
  y1: number;
  currentY: number;
}

interface UnifiedStagePhases {
  raw: number;
  tExpand: number;
  tFly: number;
  eFly: number;
  tStackSettle: number;
  eStackSettle: number;
  vignetteAlpha: number;
}

interface HeroFlyCardState {
  visible: boolean;
  offset: number;
  translateX: number;
  translateY: number;
  translateZ: number;
  rotateX: number;
  rotateY: number;
  scale: number;
  opacity: number;
  scrimAlpha: number;
  zIndex: number;
  pointerEvents: 'auto' | 'none';
}

interface DepthStackEntryState {
  visible: boolean;
  translateY: number;
  translateZ: number;
  rotateX: number;
  scale: number;
  opacity: number;
  pointerEvents: 'auto' | 'none';
}

export interface UnifiedScrollMetrics {
  viewportHeight: number;
  heroTransitionPx: number;
  cardSpanPx: number;
  stackScrollPx: number;
  /** Scroll past the last card: the card turns into the closing button. */
  endScrollPx: number;
  totalScrollPx: number;
  totalTrackHeightPx: number;
}

interface UnifiedTimelineState {
  scrolledPx: number;
  heroT: number;
  stackT: number;
  cardProgress: number;
  /** 0 on the last card, 1 once it has become the closing button (eased). */
  endT: number;
  isInDarkroom: boolean;
}

// ---------------------------------------------------------------------------
// Clamping, interpolation & input normalization
// ---------------------------------------------------------------------------

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function clampProgress(value: number, cardCount: number): number {
  if (cardCount <= 0) return 0;
  return Math.max(0, Math.min(cardCount - 1, value));
}

export function stepLerpProgress(
  current: number,
  target: number,
  dtMs: number,
  speed = 11.5
): number {
  const diff = target - current;
  if (Math.abs(diff) < 0.0004) {
    return target;
  }
  const clampedDtSec = Math.min(0.05, Math.max(0.001, dtMs / 1000));
  const factor = 1 - Math.exp(-clampedDtSec * speed);
  return current + diff * factor;
}

export function normalizeWheelDelta(
  deltaX: number,
  deltaY: number,
  deltaMode: number
): number {
  const primary = Math.abs(deltaY) >= Math.abs(deltaX) ? deltaY : deltaX;
  const modeScale = deltaMode === 1 ? 32 : deltaMode === 2 ? 400 : 1;
  const px = primary * modeScale;
  return Math.max(-220, Math.min(220, px)) / 240;
}

// ---------------------------------------------------------------------------
// Unified native scroll timeline
// ---------------------------------------------------------------------------

export function computeInitialTrackHeightVh(cardCount: number): number {
  const steps = Math.max(0, cardCount - 1);
  return Math.round(
    (1 +
      HERO_TRANSITION_VIEWPORTS +
      steps * CARD_SCROLL_VIEWPORTS +
      END_SCROLL_VIEWPORTS) *
      100
  );
}

export function computeUnifiedScrollMetrics(
  viewportHeight: number,
  cardCount: number
): UnifiedScrollMetrics {
  const safeH = Math.max(1, Math.round(viewportHeight));
  const steps = Math.max(0, cardCount - 1);
  const heroTransitionPx = Math.round(safeH * HERO_TRANSITION_VIEWPORTS);
  const cardSpanPx = Math.round(safeH * CARD_SCROLL_VIEWPORTS);
  const stackScrollPx = steps * cardSpanPx;
  const endScrollPx = Math.round(safeH * END_SCROLL_VIEWPORTS);
  const totalScrollPx = heroTransitionPx + stackScrollPx + endScrollPx;
  const totalTrackHeightPx = safeH + totalScrollPx;

  return {
    viewportHeight: safeH,
    heroTransitionPx,
    cardSpanPx,
    stackScrollPx,
    endScrollPx,
    totalScrollPx,
    totalTrackHeightPx,
  };
}

/**
 * Shapes linear per-card scroll progress [0, 1] so each card eases out of
 * and into place. Its slope never drops below CARD_EASE_LINEAR_SHARE, so
 * scrolling always visibly moves the stack.
 */
export function applyCardDwellCurve(fraction: number): number {
  const u = clamp01(fraction);
  if (u === 0 || u === 1) return u;
  const eased = u * u * (3 - 2 * u);
  return CARD_EASE_LINEAR_SHARE * u + (1 - CARD_EASE_LINEAR_SHARE) * eased;
}

/**
 * Exact monotonic inverse of applyCardDwellCurve so fractional progress
 * requests (horizontal drag/wheel) align 1:1 with the scroll timeline.
 */
export function invertCardDwellCurve(shaped: number): number {
  const target = clamp01(shaped);
  if (target === 0 || target === 1) return target;

  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 16; i += 1) {
    const mid = (lo + hi) * 0.5;
    if (applyCardDwellCurve(mid) < target) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) * 0.5;
}

export function mapScrollYToTimeline(
  scrollY: number,
  sectionTop: number,
  metrics: UnifiedScrollMetrics,
  cardCount: number
): UnifiedTimelineState {
  const maxIndex = Math.max(0, cardCount - 1);
  const scrolledPx = Math.max(
    0,
    Math.min(metrics.totalScrollPx, scrollY - sectionTop)
  );
  const heroT =
    metrics.heroTransitionPx > 0
      ? clamp01(scrolledPx / metrics.heroTransitionPx)
      : 1;
  const stackScrolled = Math.max(0, scrolledPx - metrics.heroTransitionPx);
  const stackT =
    metrics.stackScrollPx > 0
      ? clamp01(stackScrolled / metrics.stackScrollPx)
      : 0;

  let rawCardProgress = maxIndex;
  if (metrics.cardSpanPx > 0 && maxIndex > 0) {
    const exactStep = Math.min(maxIndex, stackScrolled / metrics.cardSpanPx);
    const stepIndex = Math.floor(exactStep);
    const stepFraction = exactStep - stepIndex;
    const shapedStep =
      stepIndex >= maxIndex
        ? maxIndex
        : stepIndex + applyCardDwellCurve(stepFraction);
    rawCardProgress = maxIndex - shapedStep;
  }

  const cardProgress = clampProgress(rawCardProgress, cardCount);
  const endScrolled = stackScrolled - metrics.stackScrollPx;
  const endT =
    metrics.endScrollPx > 0 && endScrolled > 0
      ? applyCardDwellCurve(clamp01(endScrolled / metrics.endScrollPx))
      : 0;
  const isInDarkroom = scrolledPx >= metrics.heroTransitionPx - 1;

  return {
    scrolledPx,
    heroT,
    stackT,
    cardProgress,
    endT,
    isInDarkroom,
  };
}

export function mapCardIndexToScrollY(
  cardIndex: number,
  sectionTop: number,
  metrics: UnifiedScrollMetrics,
  cardCount: number
): number {
  const maxIndex = Math.max(0, cardCount - 1);
  const clamped = clampProgress(cardIndex, cardCount);
  const shapedStepsFromFront = maxIndex - clamped;
  const stepIndex = Math.floor(shapedStepsFromFront);
  const shapedFraction = shapedStepsFromFront - stepIndex;
  const linearStepsFromFront =
    shapedFraction === 0
      ? stepIndex
      : stepIndex + invertCardDwellCurve(shapedFraction);
  return Math.round(
    sectionTop +
      metrics.heroTransitionPx +
      linearStepsFromFront * metrics.cardSpanPx
  );
}

/**
 * Card the darkroom stack settles on once scrolling stops, as a step count
 * from the front card (0 = front card, cardCount - 1 = last card,
 * cardCount = the closing button the last card turns into).
 *
 * `endPx` is where the scroll comes to rest and `restPx` where the stack
 * last rested, both in px scrolled into the section. Moving
 * DARKROOM_COMMIT_PX or more away from the last resting card carries on to
 * the next card in that direction; a smaller nudge returns to the card.
 * Coming in from the hero lands on the nearest card. Returns null while the
 * scroll rests anywhere above the front card (the hero transition never
 * snaps, so a short scroll or arrow key up off the front card is never
 * pulled back into the darkroom).
 */
export function resolveDarkroomSnapStep(
  endPx: number,
  restPx: number,
  metrics: UnifiedScrollMetrics,
  cardCount: number
): number | null {
  // One step past the last card: the closing button (its scroll equals a card's)
  const steps = Math.max(0, cardCount - 1) + (metrics.endScrollPx > 0 ? 1 : 0);
  const span = metrics.cardSpanPx;
  const darkStart = metrics.heroTransitionPx;
  if (span <= 0) return endPx >= darkStart ? 0 : null;

  const commitPx = Math.min(DARKROOM_COMMIT_PX, span * 0.1);
  const commit = commitPx / span;
  const s = (endPx - darkStart) / span;
  const restedInDarkroom = restPx >= darkStart - 1;
  const moved = endPx - restPx;

  if (s < 0) return null;

  let step: number;
  if (!restedInDarkroom || Math.abs(moved) < commitPx) {
    step = Math.round(s);
  } else if (moved > 0) {
    const behind = Math.floor(s);
    step = s - behind >= commit ? behind + 1 : behind;
  } else {
    const behind = Math.ceil(s);
    step = behind - s >= commit ? behind - 1 : behind;
  }
  return Math.max(0, Math.min(steps, step));
}

/** Page scroll position of a darkroom step (see resolveDarkroomSnapStep). */
export function mapDarkroomStepToScrollY(
  step: number,
  sectionTop: number,
  metrics: UnifiedScrollMetrics
): number {
  return Math.round(sectionTop + metrics.heroTransitionPx + step * metrics.cardSpanPx);
}

export function computeUnifiedStagePhases(
  unifiedProgress: number
): UnifiedStagePhases {
  const raw = clamp01(unifiedProgress);
  // Start all three phases immediately at raw = 0 with gentle, non-zero initial
  // slopes and tightly bounded velocity (no dead start, no surge, no flat tail).
  const tExpand = clamp01(raw / 0.72);
  const tFly = clamp01(raw / 0.78);
  const eFly = tFly + 0.16 * tFly * (1 - tFly);
  const tStackSettle = raw;
  const eStackSettle = tStackSettle + 0.14 * tStackSettle * (1 - tStackSettle);
  const vignetteAlpha = (tExpand + 0.15 * tExpand * (1 - tExpand)) * 0.65;

  return {
    raw,
    tExpand,
    tFly,
    eFly,
    tStackSettle,
    eStackSettle,
    vignetteAlpha,
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Share of the room's light the dusk dim takes away at its fullest: at the stack, */
export const DUSK_DIM_CENTER = 0.7;
/** ...and at the screen edges (a touch darker, so the stack is never the dark spot). */
export const DUSK_DIM_EDGE = 0.88;

interface DuskTransitionState {
  /** Slight camera push into the sunlit room (scale around the stack). */
  roomScale: number;
  /** 0..1 strength of the dusk dim (DUSK_DIM_CENTER / DUSK_DIM_EDGE at 1). */
  dim: number;
  /** Room brightness kept at the stack (1 = untouched, 0 = black). */
  centerLevel: number;
  /** Room brightness kept at the screen edges. */
  edgeLevel: number;
  /** Solid darkroom black over everything (finishes the close). */
  blackOpacity: number;
  /** Darkroom keylight and grain. */
  atmosphereOpacity: number;
}

/**
 * Hero -> darkroom background. Reserved on purpose: the room dims in neutral
 * tones, a touch faster at the edges than at the stack (never brighter than
 * the room itself), while the camera eases in slightly. Solid black only
 * finishes the last stretch.
 *
 * `tExpand` is the hero phase (0 hero, 1 darkroom).
 */
export function computeDuskTransition(
  tExpand: number,
  reducedMotion: boolean
): DuskTransitionState {
  const e = clamp01(tExpand);

  if (reducedMotion) {
    return {
      roomScale: 1,
      dim: 0,
      centerLevel: 1,
      edgeLevel: 1,
      blackOpacity: e,
      atmosphereOpacity: e,
    };
  }

  const dim = smoothstep(0, 0.9, e);
  return {
    roomScale: 1 + 0.06 * smoothstep(0, 1, e),
    dim,
    centerLevel: 1 - DUSK_DIM_CENTER * dim,
    edgeLevel: 1 - DUSK_DIM_EDGE * dim,
    blackOpacity: smoothstep(0.6, 0.98, e),
    atmosphereOpacity: smoothstep(0.55, 1, e),
  };
}

// ---------------------------------------------------------------------------
// Unified proportional hero stage scaling (1440 × 900 reference canvas)
// ---------------------------------------------------------------------------

const HERO_REFERENCE_WIDTH = 1440;
const HERO_REFERENCE_HEIGHT = 900;
const HERO_HEADLINE_DESKTOP_PX = 86;
const HERO_PRICE_DESKTOP_PX = 70.2;
const HERO_WATERMARK_DESKTOP_PX = 76;
export const HERO_CAP_HEIGHT_RATIO = 0.71;

export interface HeroViewportMetrics {
  stageScale: number;
  headerScale: number;
  conversionScale: number;
  marginX: number;
  headlineFontPx: number;
  priceFontPx: number;
  eyebrowFontPx: number;
  bodyFontPx: number;
  ctaFontPx: number;
  watermarkFontPx: number;
  watermarkCapHeightPx: number;
  watermarkBottomPadPx: number;
  ctaScale: number;
  /** Narrow portrait screens: two-row header, headline stacked above the offer */
  isPhoneLayout: boolean;
  /**
   * Hero strip cards shown at rest, all inside the page margins: 5 (centre
   * and two each side) where they stay a readable size, else 3 (the +/-2
   * cards then take turns with the +/-1 cards on a timer).
   */
  heroWingCount: 3 | 5;
}

/** Narrowest hero strip card (display px) before the strip drops to 3 cards. */
export const HERO_MIN_FIT_CARD_W = 170;

/**
 * Clear wall around the centre stack's front card, as a share of the card
 * width: it is drawn at 91% of its slot (see computeDepthStackEntryTransform).
 * In the 5-card strip the +/-1 cards move halfway into that gap, so the gap
 * by the centre and the gap between the +/-1 and +/-2 cards match, with the
 * cards at their approved size and the strip's outer edges where they were.
 */
export const HERO_CENTRE_GAP_RATIO = (1 - 0.91) / 2;
/** Clear wall between any two neighbouring cards in the 5-card hero strip. */
export const HERO_WING_GAP_RATIO = HERO_CENTRE_GAP_RATIO / 2;

/** Below this width the hero stacks and the header wraps to two rows. */
export const PHONE_LAYOUT_MAX_WIDTH = 600;
/** Smallest header/nav text size, so links stay readable on small screens. */
export const MIN_UI_FONT_PX = 11;

export function computeHeroStageScale(
  viewportWidth: number,
  viewportHeight: number
): number {
  const safeW = Math.max(1, viewportWidth);
  const safeH = Math.max(1, viewportHeight);
  const rawScale = Math.min(
    safeW / HERO_REFERENCE_WIDTH,
    safeH / HERO_REFERENCE_HEIGHT
  );
  return Math.max(0.22, Math.min(1.08, rawScale));
}

export function computeHeroViewportMetrics(
  viewportWidth: number,
  viewportHeight: number
): HeroViewportMetrics {
  const stageScale = computeHeroStageScale(viewportWidth, viewportHeight);
  // Gentler downscale curves keep nav links and Launch Special text readable across smaller preview panes
  const headerScale = Math.max(0.56, Math.min(1.08, stageScale * 0.62 + 0.38));
  const conversionScale = Math.max(
    0.35,
    Math.min(1.08, stageScale * 0.86 + 0.14)
  );
  const isPhoneLayout = viewportWidth < PHONE_LAYOUT_MAX_WIDTH;
  const marginX = isPhoneLayout
    ? 20
    : Math.round(64 * stageScale * 10) / 10;
  const watermarkFontPx =
    Math.round(HERO_WATERMARK_DESKTOP_PX * stageScale * 100) / 100;
  const watermarkCapHeightPx = watermarkFontPx * HERO_CAP_HEIGHT_RATIO;
  const watermarkBottomPadPx = Math.max(8, Math.round(watermarkFontPx * 0.16));

  if (isPhoneLayout) {
    // Stacked phone hero: the headline spans the content width (its widest
    // line, indented "DEVELOPMENT", is ~8.6em) and the offer sits below it.
    const contentW = Math.max(1, viewportWidth - marginX * 2);
    const headlineFontPx = Math.round(Math.min(48, contentW / 8.6) * 100) / 100;
    // Taller phones have wall to spare above the strip: grow the offer into it
    // (0 at 640px tall, full at 860px) instead of leaving a small block adrift.
    const roomy = clamp01((viewportHeight - 640) / 220);
    const round2 = (v: number) => Math.round(v * 100) / 100;
    return {
      stageScale,
      headerScale,
      conversionScale,
      marginX,
      headlineFontPx,
      priceFontPx: round2(headlineFontPx * (0.9 + 0.2 * roomy)),
      eyebrowFontPx: round2(11 + 1.5 * roomy),
      bodyFontPx: round2(15 + 1.5 * roomy),
      ctaFontPx: round2(12.5 + 1 * roomy),
      watermarkFontPx,
      watermarkCapHeightPx,
      watermarkBottomPadPx,
      ctaScale: round2(1.2 + 0.15 * roomy),
      isPhoneLayout,
      heroWingCount: 3,
    };
  }

  const headlineFontPx =
    Math.round(HERO_HEADLINE_DESKTOP_PX * stageScale * 100) / 100;
  const priceFontPx =
    Math.round(HERO_PRICE_DESKTOP_PX * conversionScale * 100) / 100;
  const eyebrowFontPx = Math.round(16.25 * conversionScale * 100) / 100;
  const bodyFontPx = Math.round(20.8 * conversionScale * 100) / 100;
  const ctaFontPx = Math.round(16.25 * conversionScale * 100) / 100;
  const ctaScale = Math.round(1.3 * conversionScale * 1000) / 1000;

  return {
    stageScale,
    headerScale,
    conversionScale,
    marginX,
    headlineFontPx,
    priceFontPx,
    eyebrowFontPx,
    bodyFontPx,
    ctaFontPx,
    watermarkFontPx,
    watermarkCapHeightPx,
    watermarkBottomPadPx,
    ctaScale,
    isPhoneLayout,
    heroWingCount:
      (viewportWidth - marginX * 2) / 5 >= HERO_MIN_FIT_CARD_W ? 5 : 3,
  };
}

// ---------------------------------------------------------------------------
// Hero stage layout & wing-card transforms
// ---------------------------------------------------------------------------

/** Hero cards shown at rest on phones: the centre card and one each side. */
const PHONE_HERO_VISIBLE_CARDS = 3;
/** Resting scale of the phone hero strip (the stage grows to 1 as it opens). */
const PHONE_HERO_CARD_SCALE0 = 0.86;
/**
 * The hero strip runs wider than the page margins (cards bigger, all still
 * whole on screen): side gap in px on phones / desktop.
 */
export const PHONE_HERO_STRIP_MARGIN_PX = 8;
export const DESKTOP_HERO_STRIP_MARGIN_PX = 14;

/**
 * Only the cards that fit inside the page margins are shown at rest: the
 * centre card and its neighbours out to +/-2 (5 cards) or +/-1 (3 cards).
 */
export function isHeroWingSlotShown(
  offset: number,
  viewportWidth: number,
  viewportHeight: number
): boolean {
  const { heroWingCount } = computeHeroViewportMetrics(
    viewportWidth,
    viewportHeight
  );
  return Math.abs(offset) <= (heroWingCount - 1) / 2;
}

export function computeHeroStageLayout(
  viewportWidth: number,
  viewportHeight: number,
  scrollT: number,
  measuredCapHeight?: number
): HeroStageLayout {
  const metrics = computeHeroViewportMetrics(viewportWidth, viewportHeight);
  let fullW: number;
  let fullH: number;
  let scale0: number;
  if (metrics.isPhoneLayout) {
    // Phones show exactly three cards (prev, centre, next) edge to edge,
    // filling the content width between the side margins.
    scale0 = PHONE_HERO_CARD_SCALE0;
    const contentW = Math.max(1, viewportWidth - PHONE_HERO_STRIP_MARGIN_PX * 2);
    fullW = Math.floor(contentW / PHONE_HERO_VISIBLE_CARDS / scale0);
    fullH = Math.round((fullW * 9) / 16);
  } else {
    fullW = Math.round(Math.min(440, Math.max(140, 410 * metrics.stageScale)));
    fullH = Math.round((fullW * 9) / 16);
    const compactH = Math.round(
      Math.min(272, Math.max(92, 252 * metrics.stageScale))
    );
    // Every card shown at rest sits whole on screen, inside the strip margin
    const contentW = Math.max(
      1,
      viewportWidth - Math.min(metrics.marginX, DESKTOP_HERO_STRIP_MARGIN_PX) * 2
    );
    const fitW = contentW / metrics.heroWingCount;
    scale0 = Math.min(0.86, compactH / fullH, fitW / fullW);
  }

  const y1 = 0;

  const cardDisplayH0 = fullH * scale0;
  const extraTopGap = Math.max(10, Math.round(24 * metrics.stageScale));
  const fallbackReserve =
    metrics.watermarkCapHeightPx + metrics.watermarkBottomPadPx + extraTopGap;
  const capHeight =
    measuredCapHeight && measuredCapHeight > 0
      ? measuredCapHeight
      : fallbackReserve;
  const bottomReserve = capHeight + 8;
  const y0 = Math.max(
    0,
    viewportHeight / 2 - bottomReserve - cardDisplayH0 / 2
  );

  const t = clamp01(scrollT);
  const currentScale = scale0 + (1 - scale0) * t;
  const currentY = y0 + (y1 - y0) * t;

  return {
    fullW,
    fullH,
    scale0,
    currentScale,
    y0,
    y1,
    currentY,
  };
}

export function computeHeroWingCardTransform(
  offset: number,
  cardWidth: number,
  eFly: number,
  reducedMotion: boolean,
  heroWingCount: 3 | 5 = 5
): HeroFlyCardState {
  const absOffset = Math.abs(offset);
  const sign = offset === 0 ? 0 : Math.sign(offset);
  const stepWidth = Math.max(1, cardWidth - 0.5);
  // 5-card strip: the +/-1 cards close half the centre gap, leaving equal
  // gaps on both sides of them (3-card strips have only the centre gap)
  const inward =
    heroWingCount === 5
      ? HERO_WING_GAP_RATIO * cardWidth * Math.max(0, 1 - Math.abs(absOffset - 1))
      : 0;
  const baseX = sign * (absOffset * stepWidth - inward);
  const baseScrim = absOffset < 0.01 ? 0 : Math.min(0.46, absOffset * 0.16);
  const zIndex = Math.max(1, Math.round((8 - absOffset) * 10));

  if (eFly <= 0.0001) {
    return {
      visible: true,
      offset,
      translateX: baseX,
      translateY: 0,
      translateZ: 0,
      rotateX: 0,
      rotateY: 0,
      scale: 1,
      opacity: 1,
      scrimAlpha: baseScrim,
      zIndex,
      pointerEvents: 'auto',
    };
  }

  if (reducedMotion) {
    const opacity = Math.max(0, 1 - eFly * 1.45);
    return {
      visible: opacity > 0.01,
      offset,
      translateX: baseX,
      translateY: 0,
      translateZ: 0,
      rotateX: 0,
      rotateY: 0,
      scale: 1,
      opacity,
      scrimAlpha: baseScrim,
      zIndex,
      pointerEvents: eFly < 0.48 ? 'auto' : 'none',
    };
  }

  // Flanking hero plates part left/right and swing outward like opening gallery doors
  // to uncover and expand the center depth-stack carousel.
  const spreadFactor = 1 + eFly * (0.68 + absOffset * 0.14);
  const lanePush = sign * eFly * 92;
  const translateX = baseX * spreadFactor + lanePush;
  const translateY = -absOffset * 10 * eFly;
  const translateZ = -absOffset * 185 * eFly;
  const rotateY = -sign * Math.min(54, absOffset * 20) * eFly;
  const rotateX = -9 * eFly;
  const scale = Math.max(0.68, 1 - 0.09 * eFly);

  const opacity = Math.max(0, 1 - Math.max(0, eFly - 0.08) / 0.72);
  const scrimAlpha = Math.min(0.85, baseScrim + eFly * 0.4);

  return {
    visible: opacity > 0.01,
    offset,
    translateX,
    translateY,
    translateZ,
    rotateX,
    rotateY,
    scale,
    opacity,
    scrimAlpha,
    zIndex,
    pointerEvents: eFly < 0.48 ? 'auto' : 'none',
  };
}

// ---------------------------------------------------------------------------
// Depth-stack entry & per-card physics
// ---------------------------------------------------------------------------

/** How far the stack's rear cards rise above the front card, in deck px. */
const DEPTH_STACK_REAR_RISE_PX = 120;

/**
 * Settled darkroom framing: full size 70px below center, unless that would
 * push the stack under the header or into the space kept under it for the
 * card's name (short screens such as a phone held sideways). Then it shrinks
 * to fit between them.
 */
export function computeDepthStackSettledFrame(
  viewportHeight: number,
  deckH: number,
  bandTop: number,
  bandBottom: number
): { targetY: number; targetScale: number } {
  const defaultY = 70;
  const stackH = deckH + DEPTH_STACK_REAR_RISE_PX;
  const frontBottom = viewportHeight / 2 + defaultY + deckH / 2;
  const stackTop = frontBottom - stackH;
  if (
    viewportHeight <= 0 ||
    bandBottom <= bandTop ||
    (frontBottom <= bandBottom && stackTop >= bandTop)
  ) {
    return { targetY: defaultY, targetScale: 1 };
  }
  const band = bandBottom - bandTop;
  const targetScale = Math.min(1, band / stackH);
  const fittedFrontBottom = (bandTop + bandBottom) / 2 + (stackH * targetScale) / 2;
  const targetY = fittedFrontBottom - (deckH * targetScale) / 2 - viewportHeight / 2;
  return { targetY, targetScale };
}

/**
 * Deck width in px: the deck's CSS width, clamp(280px, 50vw, 560px), or the
 * full content width (viewport minus 20px margins) on phone layouts.
 */
function depthStackDeckWidth(viewportWidth: number): number {
  return viewportWidth < PHONE_LAYOUT_MAX_WIDTH
    ? viewportWidth - 40
    : Math.min(560, Math.max(280, viewportWidth * 0.5));
}

/** A depth-stack card's box on screen. */
export interface StackCardBox {
  top: number;
  left: number;
  right: number;
}

/**
 * Screen boxes of the depth stack's cards at rest (page not yet scrolled),
 * front card first: the front card stands on the strip's bottom edge in the
 * centre bay and `rearCount` cards rise behind it (only those still drawn).
 * Same framing as computeDepthStackEntryTransform at eStackSettle 0, where
 * the deck's perspective compensation cancels out on screen. `centerX` is
 * the stage's centre (half the viewport less any classic scrollbar).
 */
export function computeDepthStackRestBoxes(
  viewportWidth: number,
  viewportHeight: number,
  layout: Pick<HeroStageLayout, 'fullW' | 'scale0' | 'y0'>,
  rearCount: number,
  centerX = viewportWidth / 2
): StackCardBox[] {
  const deckW = depthStackDeckWidth(viewportWidth);
  const deckH = (deckW * 9) / 16;
  const visualScale = (layout.fullW * layout.scale0 * 0.91) / deckW;
  // The front card's bottom edge: the strip's, as the entry transform frames it
  const stripBottom =
    viewportHeight / 2 + layout.y0 + ((layout.fullW * 9) / 16) * layout.scale0 / 2;
  const frontTop = stripBottom - deckH * visualScale;
  const boxes: StackCardBox[] = [];
  for (let d = 0; d <= rearCount; d += 1) {
    const card = computeCardTransform(0, d);
    // Same cut-off as the hero's text clearance check
    if (!card.visible || card.opacity <= 0.02) break;
    // Cards scale from their top edge (origin-top), centred in the deck
    const halfW = (deckW * card.scale * visualScale) / 2;
    boxes.push({
      top: frontTop + card.translateY * visualScale,
      left: centerX - halfW,
      right: centerX + halfW,
    });
  }
  return boxes;
}

/** The hero's headline + offer row, as laid out in its bay. */
export interface HeroTextRowMeasure {
  /** Top of the bay the row is centred in (the header's bottom edge). */
  bayTop: number;
  bayHeight: number;
  rowHeight: number;
  /** Each column's horizontal extent and its bottom's rise above the row's bottom. */
  columns: readonly { left: number; right: number; bottomInset: number }[];
}

/**
 * How far the hero text row must rise above its centred spot so every
 * column clears the resting stack card below it by `clearancePx`, never
 * closer than `minHeaderGapPx` to the header. `shortfall` is what is still
 * missing once the row is as high as it may go (0 when it clears).
 */
export function computeHeroTextStackLift(
  row: HeroTextRowMeasure,
  stack: readonly StackCardBox[],
  clearancePx: number,
  minHeaderGapPx: number
): { lift: number; shortfall: number } {
  const centredBottom = row.bayTop + row.bayHeight / 2 + row.rowHeight / 2;
  let maxBottom = Infinity;
  for (const col of row.columns) {
    for (const card of stack) {
      if (Math.min(col.right, card.right) - Math.max(col.left, card.left) <= 0) {
        continue;
      }
      maxBottom = Math.min(maxBottom, card.top - clearancePx + col.bottomInset);
    }
  }
  const needed = Math.max(0, centredBottom - maxBottom);
  if (needed === 0) return { lift: 0, shortfall: 0 };
  const maxLift = Math.max(
    0,
    centredBottom - row.rowHeight - (row.bayTop + minHeaderGapPx)
  );
  const lift = Math.min(needed, maxLift);
  return { lift, shortfall: needed - lift };
}

/** Smallest share the hero text is ever scaled to so it clears the stack. */
export const HERO_TEXT_MIN_FIT = 0.72;

/**
 * The hero metrics with the headline + offer row scaled by `fit` (type,
 * spacing and buttons alike); the header, margins and wordmark keep theirs.
 */
export function scaleHeroTextMetrics(
  metrics: HeroViewportMetrics,
  fit: number
): HeroViewportMetrics {
  if (fit === 1) return metrics;
  const s = (v: number) => Math.round(v * fit * 1000) / 1000;
  return {
    ...metrics,
    stageScale: s(metrics.stageScale),
    conversionScale: s(metrics.conversionScale),
    ctaScale: s(metrics.ctaScale),
    headlineFontPx: s(metrics.headlineFontPx),
    priceFontPx: s(metrics.priceFontPx),
    eyebrowFontPx: s(metrics.eyebrowFontPx),
    bodyFontPx: s(metrics.bodyFontPx),
    ctaFontPx: s(metrics.ctaFontPx),
  };
}

/**
 * Next scale for the hero text row when it still runs `shortfall` px into the
 * stack's clearance at its highest spot: shrinking the row by that much
 * frees the same room (it stays centred, so it gains half above and half
 * below). Only ever shrinks; reset to 1 when the viewport changes.
 */
export function nextHeroTextFit(
  currentFit: number,
  rowHeight: number,
  shortfall: number
): number {
  if (shortfall <= 0.5 || rowHeight <= 0) return currentFit;
  const next = (currentFit * (rowHeight - shortfall - 1)) / rowHeight;
  return Math.max(HERO_TEXT_MIN_FIT, Math.round(next * 1000) / 1000);
}

/** Gap between the settled front card and the project name under it. */
const DEPTH_STACK_CAPTION_GAP_PX = 26;

/**
 * Screen y where the project name sits under the settled darkroom stack:
 * just below the front card's bottom edge, in the deck's own framing
 * (same deck width rule as computeDepthStackEntryTransform).
 */
export function computeDepthStackCaptionTop(
  viewportWidth: number,
  viewportHeight: number,
  bandTop: number,
  bandBottom: number
): number {
  const deckW = depthStackDeckWidth(viewportWidth);
  const deckH = (deckW * 9) / 16;
  const { targetY, targetScale } = computeDepthStackSettledFrame(
    viewportHeight,
    deckH,
    bandTop,
    bandBottom
  );
  const frontBottom = viewportHeight / 2 + targetY + (deckH * targetScale) / 2;
  return frontBottom + DEPTH_STACK_CAPTION_GAP_PX;
}

export function computeDepthStackEntryTransform(
  viewportWidth: number,
  heroFullW: number,
  heroCurrentScale: number,
  heroCurrentY: number,
  eStackSettle: number,
  reducedMotion: boolean,
  fit?: { viewportHeight: number; bandTop: number; bandBottom: number }
): DepthStackEntryState {
  const perspectivePx = 1400;
  const deckW = depthStackDeckWidth(viewportWidth);
  const deckH = (deckW * 9) / 16;
  const heroDisplaySize = heroFullW * heroCurrentScale;
  const heroDisplayH = ((heroFullW * 9) / 16) * heroCurrentScale;

  // Frame the depth stack inside the open center bay with its front card's
  // bottom edge aligned to the flanking hero wing cards' bottom baseline.
  const restingZ = reducedMotion ? 0 : -60;
  const perspectiveCompensation = (perspectivePx - restingZ) / perspectivePx;
  const restingVisualScale = (heroDisplaySize * 0.91) / deckW;
  const restingTransformScale = restingVisualScale * perspectiveCompensation;

  const deckDisplayH = deckH * restingVisualScale;
  const restingVisualCenterY =
    heroCurrentY + (heroDisplayH - deckDisplayH) * 0.5;
  const restingTransformCenterY =
    restingVisualCenterY * perspectiveCompensation;

  const { targetY, targetScale } = fit
    ? computeDepthStackSettledFrame(
        fit.viewportHeight,
        deckH,
        fit.bandTop,
        fit.bandBottom
      )
    : { targetY: 70, targetScale: 1 };
  const targetZ = 0;

  if (reducedMotion) {
    const settle = clamp01(eStackSettle);
    return {
      visible: true,
      translateY:
        restingVisualCenterY + (targetY - restingVisualCenterY) * settle,
      translateZ: 0,
      rotateX: 0,
      scale: restingVisualScale + (targetScale - restingVisualScale) * settle,
      opacity: 1,
      pointerEvents: 'auto',
    };
  }

  const remaining = 1 - eStackSettle;
  const translateZ = restingZ * remaining + targetZ * eStackSettle;
  const translateY =
    restingTransformCenterY + (targetY - restingTransformCenterY) * eStackSettle;
  const scale =
    restingTransformScale + (targetScale - restingTransformScale) * eStackSettle;
  const rotateX = Math.sin(Math.PI * eStackSettle) * 6;

  return {
    visible: true,
    translateY,
    translateZ,
    rotateX,
    scale,
    opacity: 1,
    pointerEvents: 'auto',
  };
}

export function computeCardTransform(
  index: number,
  progress: number
): CardTransformState {
  const d = progress - index;

  if (d <= -1 || d > 6.5) {
    return {
      visible: false,
      depth: d,
      scale: 1,
      translateY: 0,
      opacity: 0,
      scrimAlpha: 0,
      blurPx: 0,
      pointerEvents: 'none',
    };
  }

  if (d >= 0) {
    const scale = Math.pow(0.915, d);
    const rawTranslateY = -190 * (1 - Math.exp(-d * 0.2));
    const translateY = rawTranslateY === 0 ? 0 : rawTranslateY;
    const opacity = d <= 4.5 ? 1 : Math.max(0, 1 - (d - 4.5) / 2);
    const scrimAlpha = Math.min(0.88, d * 0.145);

    return {
      visible: true,
      depth: d,
      scale,
      translateY,
      opacity,
      scrimAlpha,
      blurPx: 0,
      pointerEvents: 'auto',
    };
  }

  const absD = Math.abs(d);
  const scale = 1 + absD * 0.16;
  const translateY = absD * 44;
  const blurPx = absD * 14;
  const opacity = Math.max(0, 1 - absD * 1.15);

  return {
    visible: true,
    depth: d,
    scale,
    translateY,
    opacity,
    scrimAlpha: 0,
    blurPx,
    pointerEvents: d < -0.05 ? 'none' : 'auto',
  };
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

export function formatIndexFraction(index: number, total: number): string {
  const safeTotal = Math.max(1, total);
  const safeIndex = Math.max(0, Math.min(safeTotal - 1, index));
  const padWidth = Math.max(2, String(safeTotal).length);
  return `${String(safeIndex + 1).padStart(padWidth, '0')} / ${String(
    safeTotal
  ).padStart(padWidth, '0')}`;
}
