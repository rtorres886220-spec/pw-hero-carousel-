export interface CardTransformState {
  visible: boolean;
  depth: number;
  scale: number;
  translateY: number;
  opacity: number;
  scrimAlpha: number;
  tagOpacity: number;
  blurPx: number;
  pointerEvents: 'auto' | 'none';
}

export interface SidewaysCardTransformState {
  visible: boolean;
  offset: number;
  scale: number;
  translateX: number;
  opacity: number;
  scrimAlpha: number;
  tagOpacity: number;
  blurPx: number;
  zIndex: number;
  pointerEvents: 'auto' | 'none';
}

export interface CaptionState {
  nearestIndex: number;
  dist: number;
  opacity: number;
  translateY: number;
}

export interface HeroStageLayout {
  fullW: number;
  fullH: number;
  scale0: number;
  currentScale: number;
  y0: number;
  y1: number;
  currentY: number;
  textCounterScale: number;
}

export interface UnifiedStagePhases {
  raw: number;
  tExpand: number;
  tFly: number;
  eFly: number;
  tStackSettle: number;
  eStackSettle: number;
  vignetteAlpha: number;
}

export interface HeroFlyCardState {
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

export interface DepthStackEntryState {
  visible: boolean;
  translateY: number;
  translateZ: number;
  rotateX: number;
  scale: number;
  opacity: number;
  blurPx: number;
  pointerEvents: 'auto' | 'none';
}

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function smoothstep01(value: number): number {
  const x = clamp01(value);
  return x * x * (3 - 2 * x);
}

export function easeOutCubic01(value: number): number {
  const x = clamp01(value);
  return 1 - Math.pow(1 - x, 3);
}

export function computeUnifiedStagePhases(
  unifiedProgress: number
): UnifiedStagePhases {
  const raw = clamp01(unifiedProgress);
  const tExpand = clamp01(raw / 0.36);
  const tFly = clamp01((raw - 0.34) / 0.52);
  const eFly = smoothstep01(tFly);
  const tStackSettle = clamp01((raw - 0.42) / 0.5);
  const eStackSettle = easeOutCubic01(tStackSettle);
  const vignetteAlpha = smoothstep01(tExpand) * 0.65;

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

export function computeHeroFlyCardTransform(
  index: number,
  progress: number,
  cardCount: number,
  cardWidth: number,
  eFly: number,
  reducedMotion: boolean
): HeroFlyCardState {
  const base = computeSidewaysCardTransform(
    index,
    progress,
    cardCount,
    cardWidth
  );

  if (!base.visible) {
    return {
      visible: false,
      offset: base.offset,
      translateX: base.translateX,
      translateY: 0,
      translateZ: 0,
      rotateX: 0,
      rotateY: 0,
      scale: 1,
      opacity: 0,
      scrimAlpha: base.scrimAlpha,
      zIndex: 0,
      pointerEvents: 'none',
    };
  }

  if (eFly <= 0.001) {
    return {
      visible: true,
      offset: base.offset,
      translateX: base.translateX,
      translateY: 0,
      translateZ: 0,
      rotateX: 0,
      rotateY: 0,
      scale: base.scale,
      opacity: base.opacity,
      scrimAlpha: base.scrimAlpha,
      zIndex: base.zIndex,
      pointerEvents: eFly < 0.48 ? base.pointerEvents : 'none',
    };
  }

  if (reducedMotion) {
    const opacity = Math.max(0, 1 - eFly * 1.45);
    return {
      visible: opacity > 0.01,
      offset: base.offset,
      translateX: base.translateX,
      translateY: 0,
      translateZ: 0,
      rotateX: 0,
      rotateY: 0,
      scale: base.scale,
      opacity,
      scrimAlpha: base.scrimAlpha,
      zIndex: base.zIndex,
      pointerEvents: eFly < 0.48 ? base.pointerEvents : 'none',
    };
  }

  const absOffset = Math.abs(base.offset);
  const sign = base.offset === 0 ? 0 : Math.sign(base.offset);

  // Center hero plate lifts and surges forward past the camera along +Z;
  // flanking plates part left/right and swing outward like opening gallery doors.
  const isCenterLane = absOffset < 0.5;
  const spreadFactor = 1 + eFly * (0.72 + absOffset * 0.16);
  const lanePush = sign * eFly * 88;
  const translateX = base.translateX * spreadFactor + lanePush;
  const translateY = isCenterLane
    ? -26 * eFly
    : -absOffset * 12 * eFly;
  const translateZ = isCenterLane
    ? 440 * Math.pow(eFly, 1.12)
    : -absOffset * 185 * eFly;
  const rotateY = isCenterLane
    ? 0
    : -sign * Math.min(54, absOffset * 20) * eFly;
  const rotateX = isCenterLane ? 9 * eFly : -10 * eFly;
  const scale = isCenterLane
    ? base.scale * (1 + 0.32 * eFly)
    : base.scale * Math.max(0.66, 1 - 0.1 * eFly);

  const fadeCurve = isCenterLane
    ? Math.max(0, 1 - eFly / 0.64)
    : Math.max(0, 1 - Math.max(0, eFly - 0.1) / 0.72);
  const opacity = base.opacity * fadeCurve;
  const scrimAlpha = Math.min(0.85, base.scrimAlpha + eFly * 0.4);

  return {
    visible: opacity > 0.01,
    offset: base.offset,
    translateX,
    translateY,
    translateZ,
    rotateX,
    rotateY,
    scale,
    opacity,
    scrimAlpha,
    zIndex: base.zIndex,
    pointerEvents: eFly < 0.48 ? base.pointerEvents : 'none',
  };
}

export function computeHeroWingCardTransform(
  offset: number,
  cardWidth: number,
  eFly: number,
  reducedMotion: boolean
): HeroFlyCardState {
  const absOffset = Math.abs(offset);
  const sign = offset === 0 ? 0 : Math.sign(offset);
  const stepWidth = Math.max(1, cardWidth - 0.5);
  const baseX = offset * stepWidth;
  const baseScrim = absOffset < 0.01 ? 0 : Math.min(0.46, absOffset * 0.16);
  const zIndex = Math.max(1, Math.round((8 - absOffset) * 10));

  if (eFly <= 0.001) {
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

export function computeDepthStackEntryTransform(
  viewportWidth: number,
  heroFullW: number,
  heroCurrentScale: number,
  heroCurrentY: number,
  eStackSettle: number,
  tFly: number,
  reducedMotion: boolean
): DepthStackEntryState {
  const perspectivePx = 1400;
  const deckW = Math.min(560, Math.max(280, viewportWidth * 0.5));
  const heroDisplaySize = heroFullW * heroCurrentScale;

  // Frame the entire depth stack (front card + stacked edges behind it) cleanly
  // inside the open center bay of the hero ribbon where the blue sphere used to sit.
  const restingZ = reducedMotion ? 0 : -60;
  const perspectiveCompensation = (perspectivePx - restingZ) / perspectivePx;
  const restingVisualScale = (heroDisplaySize * 0.91) / deckW;
  const restingTransformScale = restingVisualScale * perspectiveCompensation;

  const stackExtraTop = 105 * restingVisualScale;
  const restingCenterY = heroCurrentY + stackExtraTop * 0.5;

  const targetY = 70;
  const targetScale = 1;
  const targetZ = 0;

  if (reducedMotion) {
    const settle = smoothstep01(eStackSettle);
    return {
      visible: true,
      translateY: restingCenterY + (targetY - restingCenterY) * settle,
      translateZ: 0,
      rotateX: 0,
      scale: restingVisualScale + (targetScale - restingVisualScale) * settle,
      opacity: 1,
      blurPx: 0,
      pointerEvents: 'auto',
    };
  }

  const remaining = 1 - eStackSettle;
  const translateZ = restingZ * remaining + targetZ * eStackSettle;
  const translateY = restingCenterY + (targetY - restingCenterY) * eStackSettle;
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
    blurPx: 0,
    pointerEvents: 'auto',
  };
}

export function wrapIndex(index: number, cardCount: number): number {
  if (cardCount <= 0) return 0;
  return ((index % cardCount) + cardCount) % cardCount;
}

export function wrapSignedDelta(delta: number, cardCount: number): number {
  if (cardCount <= 0) return 0;
  const half = cardCount / 2;
  const wrapped = ((((delta + half) % cardCount) + cardCount) % cardCount) - half;
  return wrapped === -half ? half : wrapped;
}

export function clampProgress(value: number, cardCount: number): number {
  if (cardCount <= 0) return 0;
  return Math.max(0, Math.min(cardCount - 1, value));
}

export function computeSidewaysCardTransform(
  index: number,
  progress: number,
  cardCount: number,
  cardWidth: number
): SidewaysCardTransformState {
  const offset = wrapSignedDelta(index - progress, cardCount);
  const absOffset = Math.abs(offset);

  if (absOffset >= 5.5) {
    return {
      visible: false,
      offset,
      scale: 1,
      translateX: offset * cardWidth,
      opacity: 0,
      scrimAlpha: 0.48,
      tagOpacity: 0,
      blurPx: 0,
      zIndex: 0,
      pointerEvents: 'none',
    };
  }

  const scale = 1;
  const stepWidth = Math.max(1, cardWidth - 0.5);
  const translateX = offset * stepWidth;
  const opacity = 1;
  const scrimAlpha = absOffset < 0.01 ? 0 : Math.min(0.46, absOffset * 0.16);
  const tagOpacity = Math.max(0, 1 - absOffset * 0.45);
  const blurPx = 0;
  const zIndex = Math.max(1, Math.round((8 - absOffset) * 10));

  return {
    visible: true,
    offset,
    scale,
    translateX,
    opacity,
    scrimAlpha,
    tagOpacity,
    blurPx,
    zIndex,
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
      tagOpacity: 0,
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
    const tagOpacity = Math.max(0, 1 - d * 0.15);

    return {
      visible: true,
      depth: d,
      scale,
      translateY,
      opacity,
      scrimAlpha,
      tagOpacity,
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
    tagOpacity: 1,
    blurPx,
    pointerEvents: d < -0.05 ? 'none' : 'auto',
  };
}

export function computeCaptionState(
  progress: number,
  cardCount: number,
  loop = false
): CaptionState {
  if (cardCount <= 0) {
    return { nearestIndex: 0, dist: 0, opacity: 0, translateY: 0 };
  }
  const rounded = Math.round(progress);
  const nearestIndex = loop
    ? wrapIndex(rounded, cardCount)
    : Math.max(0, Math.min(cardCount - 1, rounded));
  const dist = Math.abs(progress - rounded);
  const opacity = Math.max(0, 1 - dist * 2.5);
  const translateY = dist * 6;

  return {
    nearestIndex,
    dist,
    opacity,
    translateY,
  };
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

export function shouldReleaseWheelToPage(
  deltaX: number,
  deltaY: number,
  targetProgress: number,
  cardCount: number
): boolean {
  if (cardCount <= 0) return true;
  const atFrontBoundary = targetProgress >= cardCount - 1 - 0.01;
  const isVerticalScrollUp =
    deltaY < 0 && Math.abs(deltaY) >= Math.abs(deltaX);
  return atFrontBoundary && isVerticalScrollUp;
}

export function computeHeroStageLayout(
  viewportWidth: number,
  viewportHeight: number,
  scrollT: number,
  measuredCapHeight?: number
): HeroStageLayout {
  const isMobile = viewportWidth < 640;
  const fullW = isMobile
    ? Math.round(Math.min(300, Math.max(220, viewportWidth * 0.62)))
    : Math.round(
        Math.min(
          410,
          Math.max(260, Math.min(viewportWidth * 0.34, viewportHeight * 0.46))
        )
      );
  const fullH = fullW;
  const compactH = isMobile
    ? Math.round(Math.min(210, Math.max(176, viewportHeight * 0.225)))
    : Math.round(Math.min(236, Math.max(188, viewportHeight * 0.255)));
  const scale0 = Math.min(0.86, compactH / fullH);

  const y1 = 0;

  const cardDisplayH0 = fullH * scale0;
  const marginX = viewportWidth >= 1024 ? 64 : viewportWidth >= 768 ? 40 : 20;
  const fallbackFontPx = Math.max(24, (viewportWidth - marginX * 2) * (163.6 / 1691));
  const capHeight =
    measuredCapHeight && measuredCapHeight > 0
      ? measuredCapHeight
      : fallbackFontPx * (112 / 163.6);
  const bottomReserve = capHeight + 8;
  const y0 = Math.max(0, viewportHeight / 2 - bottomReserve - cardDisplayH0 / 2);

  const t = Math.max(0, Math.min(1, scrollT));
  const currentScale = scale0 + (1 - scale0) * t;
  const currentY = y0 + (y1 - y0) * t;
  const textCounterScale = 1 / Math.pow(Math.max(0.45, currentScale), 0.72);

  return {
    fullW,
    fullH,
    scale0,
    currentScale,
    y0,
    y1,
    currentY,
    textCounterScale,
  };
}

export function formatIndexFraction(index: number, total: number): string {
  const safeTotal = Math.max(1, total);
  const safeIndex = Math.max(0, Math.min(safeTotal - 1, index));
  const padWidth = Math.max(2, String(safeTotal).length);
  return `${String(safeIndex + 1).padStart(padWidth, '0')} / ${String(
    safeTotal
  ).padStart(padWidth, '0')}`;
}
