import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampProgress,
  computeCaptionState,
  computeCardTransform,
  normalizeWheelDelta,
  stepLerpProgress,
} from './carouselMath';

test('clampProgress keeps progress within [0, cardCount - 1]', () => {
  assert.equal(clampProgress(-2, 8), 0);
  assert.equal(clampProgress(3.4, 8), 3.4);
  assert.equal(clampProgress(10, 8), 7);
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
