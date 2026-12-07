import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampProgress,
  computeCaptionState,
  computeCardTransform,
  computeHeroStageLayout,
  computeSidewaysCardTransform,
  formatIndexFraction,
  normalizeWheelDelta,
  shouldReleaseWheelToPage,
  stepLerpProgress,
  wrapIndex,
  wrapSignedDelta,
} from './carouselMath';

test('clampProgress keeps progress within [0, cardCount - 1]', () => {
  assert.equal(clampProgress(-2, 8), 0);
  assert.equal(clampProgress(3.4, 8), 3.4);
  assert.equal(clampProgress(10, 8), 7);
});

test('wrapIndex and wrapSignedDelta handle circular offsets symmetrically', () => {
  assert.equal(wrapIndex(-1, 7), 6);
  assert.equal(wrapIndex(7, 7), 0);
  assert.equal(wrapSignedDelta(0 - 6, 7), 1);
  assert.equal(wrapSignedDelta(6 - 0, 7), -1);
  assert.equal(wrapSignedDelta(3 - 6, 7), -3);
});

test('computeSidewaysCardTransform places square cards flush edge-to-edge with no gaps', () => {
  const center = computeSidewaysCardTransform(6, 6, 14, 400);
  assert.equal(center.visible, true);
  assert.equal(center.offset, 0);
  assert.equal(center.translateX, 0);
  assert.equal(center.scale, 1);
  assert.equal(center.opacity, 1);
  assert.equal(center.scrimAlpha, 0);
  assert.equal(center.zIndex, 80);

  const right = computeSidewaysCardTransform(7, 6, 14, 400);
  assert.equal(right.visible, true);
  assert.equal(right.offset, 1);
  assert.equal(right.translateX, 399.5);
  assert.equal(right.scale, 1);
  assert.equal(right.opacity, 1);
  assert.ok(right.scrimAlpha > 0);
  assert.ok(right.zIndex < center.zIndex);

  const left = computeSidewaysCardTransform(5, 6, 14, 400);
  assert.equal(left.visible, true);
  assert.equal(left.offset, -1);
  assert.equal(left.translateX, -399.5);
  assert.equal(left.scale, 1);
});

test('computeCardTransform handles active front card (d = 0)', () => {
  const t = computeCardTransform(7, 7);
  assert.equal(t.visible, true);
  assert.equal(t.depth, 0);
  assert.equal(t.scale, 1);
  assert.equal(t.translateY, 0);
  assert.equal(t.opacity, 1);
  assert.equal(t.scrimAlpha, 0);
  assert.equal(t.tagOpacity, 1);
  assert.equal(t.blurPx, 0);
  assert.equal(t.pointerEvents, 'auto');
});

test('computeCardTransform handles rear cards with opaque scrim and upward foreshortening', () => {
  const t2 = computeCardTransform(5, 7);
  assert.equal(t2.visible, true);
  assert.equal(t2.depth, 2);
  assert.ok(Math.abs(t2.scale - Math.pow(0.915, 2)) < 1e-9);
  assert.ok(Math.abs(t2.translateY - -190 * (1 - Math.exp(-0.4))) < 1e-9);
  assert.equal(t2.opacity, 1);
  assert.ok(Math.abs(t2.scrimAlpha - 0.29) < 1e-9);
  assert.ok(Math.abs(t2.tagOpacity - 0.7) < 1e-9);

  const t55 = computeCardTransform(1, 6.5);
  assert.equal(t55.visible, true);
  assert.ok(Math.abs(t55.opacity - 0.5) < 1e-9);
  assert.ok(Math.abs(t55.scrimAlpha - Math.min(0.88, 5.5 * 0.145)) < 1e-9);

  const tHiddenRear = computeCardTransform(0, 6.6);
  assert.equal(tHiddenRear.visible, false);
});

test('computeCardTransform handles exiting front card (-1 < d < 0)', () => {
  const t = computeCardTransform(7, 6.5);
  assert.equal(t.visible, true);
  assert.equal(t.depth, -0.5);
  assert.ok(Math.abs(t.scale - 1.08) < 1e-9);
  assert.ok(Math.abs(t.translateY - 22) < 1e-9);
  assert.ok(Math.abs(t.blurPx - 7) < 1e-9);
  assert.ok(Math.abs(t.opacity - (1 - 0.5 * 1.15)) < 1e-9);
  assert.equal(t.pointerEvents, 'none');

  const tGone = computeCardTransform(7, 6);
  assert.equal(tGone.visible, false);
});

test('computeCaptionState cross-fades cleanly around nearest card', () => {
  const settled = computeCaptionState(5, 8);
  assert.equal(settled.nearestIndex, 5);
  assert.equal(settled.opacity, 1);
  assert.equal(settled.translateY, 0);

  const mid = computeCaptionState(5.45, 8);
  assert.equal(mid.nearestIndex, 5);
  assert.equal(mid.opacity, 0);
  assert.ok(Math.abs(mid.translateY - 2.7) < 1e-9);

  const looped = computeCaptionState(-1, 7, true);
  assert.equal(looped.nearestIndex, 6);
});

test('stepLerpProgress converges toward target and snaps cleanly', () => {
  const next = stepLerpProgress(7, 6, 16.67);
  assert.ok(next < 7 && next > 6);
  assert.equal(stepLerpProgress(6.0002, 6, 16.67), 6);
});

test('normalizeWheelDelta scales line/pixel modes cleanly', () => {
  assert.ok(normalizeWheelDelta(0, 120, 0) > 0);
  assert.ok(normalizeWheelDelta(0, -120, 0) < 0);
  assert.ok(normalizeWheelDelta(0, 3, 1) > 0);
});

test('shouldReleaseWheelToPage only releases on vertical upward scroll at front card', () => {
  assert.equal(shouldReleaseWheelToPage(0, -80, 7, 8), true);
  assert.equal(shouldReleaseWheelToPage(0, 80, 7, 8), false);
  assert.equal(shouldReleaseWheelToPage(-120, -20, 7, 8), false);
  assert.equal(shouldReleaseWheelToPage(0, -80, 4, 8), false);
});

test('computeHeroStageLayout reserves bottom space for square card caption on mobile and desktop', () => {
  const desktop = computeHeroStageLayout(1440, 900, 0);
  assert.equal(desktop.fullW, desktop.fullH);
  const desktopCardBottom =
    900 / 2 + desktop.currentY + (desktop.fullH * desktop.currentScale) / 2;
  assert.ok(desktopCardBottom <= 900 - 120 + 0.01);

  const mobile = computeHeroStageLayout(390, 844, 0);
  assert.equal(mobile.fullW, mobile.fullH);
  const mobileCardBottom =
    844 / 2 + mobile.currentY + (mobile.fullH * mobile.currentScale) / 2;
  assert.ok(mobileCardBottom <= 844 - 152 + 0.01);

  const expanded = computeHeroStageLayout(1440, 900, 1);
  assert.equal(expanded.currentScale, 1);
  assert.equal(expanded.currentY, 44);
});

test('formatIndexFraction pads zero cleanly even for double digits', () => {
  assert.equal(formatIndexFraction(0, 7), '01 / 07');
  assert.equal(formatIndexFraction(9, 12), '10 / 12');
});
