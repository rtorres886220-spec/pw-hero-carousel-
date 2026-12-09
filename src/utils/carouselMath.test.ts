import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARD_SCROLL_VIEWPORTS,
  HERO_CAP_HEIGHT_RATIO,
  HERO_TRANSITION_VIEWPORTS,
  applyCardDwellCurve,
  clampProgress,
  computeCardTransform,
  computeDepthStackEntryTransform,
  computeHeroStageLayout,
  computeHeroStageScale,
  computeHeroViewportMetrics,
  computeHeroWingCardTransform,
  computeInitialTrackHeightVh,
  computeLightboxFlipDelta,
  computeLightboxTargetFrame,
  computeUnifiedScrollMetrics,
  computeUnifiedStagePhases,
  formatIndexFraction,
  invertCardDwellCurve,
  mapCardIndexToScrollY,
  mapScrollYToTimeline,
  normalizeWheelDelta,
  stepLerpProgress,
} from './carouselMath';

test('clampProgress keeps progress within [0, cardCount - 1]', () => {
  assert.equal(clampProgress(-2, 8), 0);
  assert.equal(clampProgress(3.4, 8), 3.4);
  assert.equal(clampProgress(10, 8), 7);
  assert.equal(clampProgress(3, 0), 0);
});

test('computeInitialTrackHeightVh derives height dynamically from card count', () => {
  assert.equal(
    computeInitialTrackHeightVh(8),
    Math.round((1 + HERO_TRANSITION_VIEWPORTS + 7 * CARD_SCROLL_VIEWPORTS) * 100)
  );
  assert.equal(computeInitialTrackHeightVh(1), 295);
});

test('applyCardDwellCurve creates soft dwell plateaus and invertCardDwellCurve inverts accurately', () => {
  assert.equal(applyCardDwellCurve(0), 0);
  assert.equal(applyCardDwellCurve(0.5), 0.5);
  assert.equal(applyCardDwellCurve(1), 1);

  // Near endpoints, progress lingers close to the active card
  assert.ok(applyCardDwellCurve(0.15) < 0.02);
  assert.ok(applyCardDwellCurve(0.85) > 0.98);

  // Monotonic and invertible across fractional steps
  for (const sample of [0.1, 0.25, 0.37, 0.5, 0.68, 0.9]) {
    const roundTrip = applyCardDwellCurve(invertCardDwellCurve(sample));
    assert.ok(Math.abs(roundTrip - sample) < 1e-4);
  }
});

test('computeUnifiedStagePhases responds immediately at pixel 1 with bounded, monotonic velocity', () => {
  const start = computeUnifiedStagePhases(0);
  assert.equal(start.tExpand, 0);
  assert.equal(start.tFly, 0);
  assert.equal(start.eFly, 0);
  assert.equal(start.tStackSettle, 0);
  assert.equal(start.eStackSettle, 0);
  assert.equal(start.vignetteAlpha, 0);

  const firstStep = computeUnifiedStagePhases(0.01);
  assert.ok(firstStep.tExpand > 0);
  assert.ok(firstStep.tFly > 0);
  assert.ok(firstStep.eFly > 0);
  assert.ok(firstStep.tStackSettle > 0);
  assert.ok(firstStep.eStackSettle > 0);
  assert.ok(firstStep.vignetteAlpha > 0);

  const restWing = computeHeroWingCardTransform(1, 400, 0, false);
  const movedWing = computeHeroWingCardTransform(1, 400, firstStep.eFly, false);
  assert.ok(movedWing.translateX > restWing.translateX + 2);

  const stackDeltas: number[] = [];
  for (let step = 0; step < 20; step += 1) {
    const a = computeUnifiedStagePhases(step / 20);
    const b = computeUnifiedStagePhases((step + 1) / 20);
    assert.ok(b.tExpand >= a.tExpand);
    assert.ok(b.eFly >= a.eFly);
    const dStack = b.eStackSettle - a.eStackSettle;
    assert.ok(dStack > 0);
    stackDeltas.push(dStack);
  }
  assert.ok(Math.max(...stackDeltas) / Math.min(...stackDeltas) < 1.45);

  const flyDeltas: number[] = [];
  for (let step = 0; step < 15; step += 1) {
    const a = computeUnifiedStagePhases(step / 20);
    const b = computeUnifiedStagePhases((step + 1) / 20);
    const dFly = b.eFly - a.eFly;
    assert.ok(dFly > 0);
    flyDeltas.push(dFly);
  }
  assert.ok(Math.max(...flyDeltas) / Math.min(...flyDeltas) < 1.45);

  const nearEnd = computeUnifiedStagePhases(0.95);
  assert.ok(nearEnd.tStackSettle < 1);
  assert.ok(nearEnd.eStackSettle < 1);

  const end = computeUnifiedStagePhases(1);
  assert.equal(end.tExpand, 1);
  assert.equal(end.tFly, 1);
  assert.equal(end.eFly, 1);
  assert.equal(end.tStackSettle, 1);
  assert.equal(end.eStackSettle, 1);
});

test('unified native scroll timeline maps hero transition and all 8 cards continuously', () => {
  const metrics = computeUnifiedScrollMetrics(900, 8);
  assert.equal(
    metrics.heroTransitionPx,
    Math.round(900 * HERO_TRANSITION_VIEWPORTS)
  );
  assert.equal(metrics.cardSpanPx, Math.round(900 * CARD_SCROLL_VIEWPORTS));
  assert.equal(metrics.stackScrollPx, 7 * metrics.cardSpanPx);
  assert.equal(
    metrics.totalTrackHeightPx,
    900 + metrics.heroTransitionPx + metrics.stackScrollPx
  );

  const sectionTop = 120;
  const topState = mapScrollYToTimeline(sectionTop, sectionTop, metrics, 8);
  assert.equal(topState.heroT, 0);
  assert.equal(topState.stackT, 0);
  assert.equal(topState.cardProgress, 7);
  assert.equal(topState.isInDarkroom, false);

  const onePx = mapScrollYToTimeline(sectionTop + 1, sectionTop, metrics, 8);
  assert.ok(onePx.heroT > 0);
  assert.equal(onePx.cardProgress, 7);
  assert.equal(onePx.isInDarkroom, false);

  const boundaryY = sectionTop + metrics.heroTransitionPx;
  const boundary = mapScrollYToTimeline(boundaryY, sectionTop, metrics, 8);
  assert.equal(boundary.heroT, 1);
  assert.equal(boundary.stackT, 0);
  assert.equal(boundary.cardProgress, 7);
  assert.equal(boundary.isInDarkroom, true);

  for (let cardIndex = 0; cardIndex < 8; cardIndex += 1) {
    const y = mapCardIndexToScrollY(cardIndex, sectionTop, metrics, 8);
    const state = mapScrollYToTimeline(y, sectionTop, metrics, 8);
    assert.equal(state.heroT, 1);
    assert.equal(state.isInDarkroom, true);
    assert.equal(state.cardProgress, cardIndex);
  }

  const midFirst = mapScrollYToTimeline(
    boundaryY + metrics.cardSpanPx * 0.5,
    sectionTop,
    metrics,
    8
  );
  assert.ok(Math.abs(midFirst.cardProgress - 6.5) < 1e-9);

  const beforeStart = mapScrollYToTimeline(0, sectionTop, metrics, 8);
  assert.equal(beforeStart.heroT, 0);
  assert.equal(beforeStart.cardProgress, 7);

  const pastEnd = mapScrollYToTimeline(
    sectionTop + metrics.totalScrollPx + 500,
    sectionTop,
    metrics,
    8
  );
  assert.equal(pastEnd.heroT, 1);
  assert.equal(pastEnd.stackT, 1);
  assert.equal(pastEnd.cardProgress, 0);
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

test('computeDepthStackEntryTransform settles cleanly to full scale at targetY', () => {
  const resting = computeDepthStackEntryTransform(1440, 410, 0.56, 200, 0, false);
  assert.equal(resting.visible, true);
  assert.equal(resting.translateZ, -60);
  assert.ok(resting.scale < 1);

  const settled = computeDepthStackEntryTransform(1440, 410, 1, 0, 1, false);
  assert.equal(settled.translateY, 70);
  assert.equal(settled.translateZ, 0);
  assert.equal(settled.scale, 1);
  assert.ok(Math.abs(settled.rotateX) < 1e-9);

  const reduced = computeDepthStackEntryTransform(1440, 410, 0.56, 200, 0.5, true);
  assert.equal(reduced.translateZ, 0);
  assert.equal(reduced.rotateX, 0);
});

test('computeDepthStackEntryTransform aligns resting front card bottom with hero wing cards', () => {
  const perspectivePx = 1400;
  for (const [viewW, viewH, capH] of [
    [1440, 900, 88],
    [1280, 720, 78],
    [390, 844, 26],
  ]) {
    for (const reducedMotion of [false, true]) {
      const layout = computeHeroStageLayout(viewW, viewH, 0, capH);
      const entry = computeDepthStackEntryTransform(
        viewW,
        layout.fullW,
        layout.currentScale,
        layout.currentY,
        0,
        reducedMotion
      );
      const deckW = Math.min(560, Math.max(280, viewW * 0.5));
      const deckH = (deckW * 9) / 16;
      const proj = perspectivePx / (perspectivePx - entry.translateZ);
      const stackBottom = (entry.translateY + (deckH / 2) * entry.scale) * proj;
      const wingBottom =
        layout.currentY + (((layout.fullW * 9) / 16) * layout.currentScale) / 2;
      assert.ok(Math.abs(stackBottom - wingBottom) < 1e-6);
    }
  }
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

test('computeHeroStageLayout reserves bottom wordmark space and centers when expanded', () => {
  const desktop = computeHeroStageLayout(1440, 900, 0, 88);
  assert.equal(desktop.fullH, Math.round((desktop.fullW * 9) / 16));
  const desktopCardBottom =
    900 / 2 + desktop.currentY + (desktop.fullH * desktop.currentScale) / 2;
  assert.ok(desktopCardBottom <= 900 - (88 + 8) + 0.01);

  const mobile = computeHeroStageLayout(390, 844, 0, 26);
  assert.equal(mobile.fullH, Math.round((mobile.fullW * 9) / 16));
  const mobileCardBottom =
    844 / 2 + mobile.currentY + (mobile.fullH * mobile.currentScale) / 2;
  assert.ok(mobileCardBottom <= 844 - (26 + 8) + 0.01);

  const expanded = computeHeroStageLayout(1440, 900, 1);
  assert.equal(expanded.currentScale, 1);
  assert.equal(expanded.currentY, 0);
});

test('computeHeroViewportMetrics maintains proportional ratios, $150 half-headline hierarchy, and 60-70px desktop watermark cap height', () => {
  const desktop = computeHeroViewportMetrics(1440, 900);
  assert.equal(desktop.stageScale, 1);
  assert.equal(desktop.headlineFontPx, 86);
  assert.equal(desktop.priceFontPx, 70.2);
  assert.equal(desktop.eyebrowFontPx, 16.25);
  assert.equal(desktop.bodyFontPx, 20.8);
  assert.equal(desktop.ctaFontPx, 16.25);
  assert.equal(desktop.ctaScale, 1.3);
  assert.ok(
    desktop.watermarkCapHeightPx >= 50 && desktop.watermarkCapHeightPx <= 60,
    `expected desktop watermark cap height in 50-60px, got ${desktop.watermarkCapHeightPx}`
  );
  assert.ok(
    desktop.watermarkCapHeightPx <
      desktop.headlineFontPx * HERO_CAP_HEIGHT_RATIO
  );

  const split = computeHeroViewportMetrics(720, 900);
  assert.equal(split.stageScale, 0.5);
  assert.equal(split.headlineFontPx, 43);
  assert.ok(split.priceFontPx > 35 && split.priceFontPx < split.headlineFontPx);
  assert.ok(split.watermarkFontPx < split.headlineFontPx);

  const mobile = computeHeroViewportMetrics(390, 844);
  assert.ok(Math.abs(computeHeroStageScale(390, 844) - 390 / 1440) < 1e-6);
  assert.ok(mobile.priceFontPx <= mobile.headlineFontPx * 1.15);
  assert.ok(mobile.watermarkFontPx < mobile.headlineFontPx);
  assert.ok(mobile.headerScale >= 0.56 && mobile.headerScale < 1);
  assert.ok(mobile.conversionScale >= 0.35 && mobile.conversionScale < 1);

  // Smooth stage width progression across 640px boundary (no mobile jump)
  const below640 = computeHeroStageLayout(638, 900, 0);
  const above640 = computeHeroStageLayout(642, 900, 0);
  assert.ok(above640.fullW >= below640.fullW);
  assert.ok(above640.fullW - below640.fullW <= 4);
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
