import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampProgress,
  computeCaptionState,
  computeCardTransform,
  computeHeroStageLayout,
  computeHeroWingCardTransform,
  computeLightboxFlipDelta,
  computeLightboxTargetFrame,
  computeUnifiedStagePhases,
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

test('computeUnifiedStagePhases spans 0..1 continuously with overlapping ramps and no dead gaps', () => {
  const start = computeUnifiedStagePhases(0);
  assert.equal(start.tExpand, 0);
  assert.equal(start.tFly, 0);
  assert.equal(start.tStackSettle, 0);

  // Verify wings and stack begin moving BEFORE tExpand finishes (zero mid-scroll stall)
  const overlap = computeUnifiedStagePhases(0.36);
  assert.ok(overlap.tExpand < 1);
  assert.ok(overlap.tFly > 0);
  assert.ok(overlap.tStackSettle > 0);

  // Verify motion remains active right up to the end of the track (no dead tail)
  const nearEnd = computeUnifiedStagePhases(0.95);
  assert.ok(nearEnd.tStackSettle < 1);
  assert.ok(nearEnd.eStackSettle < 1);

  const end = computeUnifiedStagePhases(1);
  assert.equal(end.tExpand, 1);
  assert.equal(end.tFly, 1);
  assert.equal(end.tStackSettle, 1);
  assert.equal(end.eStackSettle, 1);
});

test('computeHeroWingCardTransform places flanking square cards flush edge-to-edge at rest', () => {
  const right = computeHeroWingCardTransform(1, 400, 0, false);
  assert.equal(right.visible, true);
  assert.equal(right.translateX, 399.5);
  assert.equal(right.scale, 1);
  assert.equal(right.opacity, 1);
  assert.ok(right.scrimAlpha > 0);

  const left = computeHeroWingCardTransform(-1, 400, 0, false);
  assert.equal(left.visible, true);
  assert.equal(left.translateX, -399.5);
  assert.equal(left.scale, 1);

  const parted = computeHeroWingCardTransform(1, 400, 1, false);
  assert.equal(parted.visible, false);
  assert.equal(parted.pointerEvents, 'none');
});

test('computeCardTransform handles active front card (d = 0)', () => {
  const t = computeCardTransform(7, 7);
  assert.equal(t.visible, true);
  assert.equal(t.depth, 0);
  assert.equal(t.scale, 1);
  assert.equal(t.translateY, 0);
  assert.equal(t.opacity, 1);
  assert.equal(t.scrimAlpha, 0);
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

test('computeHeroStageLayout reserves bottom wordmark space and centers when expanded', () => {
  const desktop = computeHeroStageLayout(1440, 900, 0, 88);
  assert.equal(desktop.fullW, desktop.fullH);
  const desktopCardBottom =
    900 / 2 + desktop.currentY + (desktop.fullH * desktop.currentScale) / 2;
  assert.ok(desktopCardBottom <= 900 - (88 + 8) + 0.01);

  const mobile = computeHeroStageLayout(390, 844, 0, 26);
  assert.equal(mobile.fullW, mobile.fullH);
  const mobileCardBottom =
    844 / 2 + mobile.currentY + (mobile.fullH * mobile.currentScale) / 2;
  assert.ok(mobileCardBottom <= 844 - (26 + 8) + 0.01);

  const expanded = computeHeroStageLayout(1440, 900, 1);
  assert.equal(expanded.currentScale, 1);
  assert.equal(expanded.currentY, 0);
});

test('formatIndexFraction pads zero cleanly even for double digits', () => {
  assert.equal(formatIndexFraction(0, 7), '01 / 07');
  assert.equal(formatIndexFraction(9, 12), '10 / 12');
});

test('computeLightboxTargetFrame preserves 16:10 ratio and editorial viewport margins', () => {
  const desktop = computeLightboxTargetFrame(1440, 900);
  assert.equal(desktop.width, 1040);
  assert.ok(Math.abs(desktop.height - 650) < 1e-6);
  assert.ok(Math.abs(desktop.left - 200) < 1e-6);
  assert.ok(Math.abs(desktop.top - 125) < 1e-6);
  assert.equal(desktop.borderRadius, 12);

  const laptop = computeLightboxTargetFrame(1280, 640);
  assert.ok(laptop.height <= 640 * 0.78 + 1e-6);
  assert.ok(Math.abs(laptop.width / laptop.height - 1.6) < 1e-6);
  assert.ok(laptop.left >= 64 - 1e-6);

  const mobile = computeLightboxTargetFrame(390, 844);
  assert.equal(mobile.width, 350);
  assert.equal(mobile.left, 20);
  assert.ok(Math.abs(mobile.width / mobile.height - 1.6) < 1e-6);
});

test('computeLightboxFlipDelta computes exact center-origin inverse transform', () => {
  const target = computeLightboxTargetFrame(1440, 900);
  const source = { left: 500, top: 300, width: 520, height: 325 };
  const delta = computeLightboxFlipDelta(source, target);
  assert.ok(delta);
  assert.ok(Math.abs(delta.scaleX - 0.5) < 1e-6);
  assert.ok(Math.abs(delta.scaleY - 0.5) < 1e-6);
  assert.ok(Math.abs(delta.translateX - (760 - 720)) < 1e-6);
  assert.ok(Math.abs(delta.translateY - (462.5 - 450)) < 1e-6);

  assert.equal(computeLightboxFlipDelta(null, target), null);
  assert.equal(
    computeLightboxFlipDelta({ left: 0, top: 0, width: 0, height: 100 }, target),
    null
  );
});
