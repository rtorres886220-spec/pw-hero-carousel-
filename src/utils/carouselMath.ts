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

export interface CaptionState {
  nearestIndex: number;
  dist: number;
  opacity: number;
  translateY: number;
}

export function clampProgress(value: number, cardCount: number): number {
  if (cardCount <= 0) return 0;
  return Math.max(0, Math.min(cardCount - 1, value));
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
  cardCount: number
): CaptionState {
  if (cardCount <= 0) {
    return { nearestIndex: 0, dist: 0, opacity: 0, translateY: 0 };
  }
  const nearestIndex = Math.max(
    0,
    Math.min(cardCount - 1, Math.round(progress))
  );
  const dist = Math.abs(progress - nearestIndex);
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
