/// <reference types="node" />
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARD_SCROLL_VIEWPORTS,
  END_SCROLL_VIEWPORTS,
  HERO_CAP_HEIGHT_RATIO,
  HERO_TRANSITION_VIEWPORTS,
  applyCardDwellCurve,
  clampProgress,
  computeCardTransform,
  computeDepthStackEntryTransform,
  computeDepthStackRestBoxes,
  computeDepthStackSettledFrame,
  computeHeroTextStackLift,
  HERO_TEXT_MIN_FIT,
  nextHeroTextFit,
  scaleHeroTextMetrics,
  PHONE_LAYOUT_MAX_WIDTH,
  computeDuskTransition,
  computeHeroStageLayout,
  DESKTOP_HERO_STRIP_MARGIN_PX,
  PHONE_HERO_STRIP_MARGIN_PX,
  computeHeroStageScale,
  computeHeroViewportMetrics,
  computeHeroWingCardTransform,
  computeInitialTrackHeightVh,
  computeUnifiedScrollMetrics,
  computeUnifiedStagePhases,
  formatIndexFraction,
  invertCardDwellCurve,
  mapDarkroomStepToScrollY,
  resolveDarkroomSnapStep,
  isHeroWingSlotShown,
  HERO_MIN_FIT_CARD_W,
  HERO_WING_GAP_RATIO,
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
    Math.round(
      (1 + HERO_TRANSITION_VIEWPORTS + 7 * CARD_SCROLL_VIEWPORTS + END_SCROLL_VIEWPORTS) * 100
    )
  );
  assert.equal(computeInitialTrackHeightVh(1), 390);
});

test('applyCardDwellCurve eases each card into place with no frozen stretch, and inverts accurately', () => {
  assert.equal(applyCardDwellCurve(0), 0);
  assert.equal(applyCardDwellCurve(0.5), 0.5);
  assert.equal(applyCardDwellCurve(1), 1);

  // Every 2% of scroll moves the stack by at least a third of the linear
  // rate, including right next to a card (no stretch where scroll does nothing).
  for (let u = 0; u < 1; u += 0.02) {
    const moved = applyCardDwellCurve(Math.min(1, u + 0.02)) - applyCardDwellCurve(u);
    assert.ok(moved >= 0.02 * 0.33, `stack barely moves between ${u.toFixed(2)} and ${(u + 0.02).toFixed(2)}`);
  }
  // Still eased: slower near a card than in the middle of the move
  assert.ok(applyCardDwellCurve(0.1) < 0.1);
  assert.ok(applyCardDwellCurve(0.9) > 0.9);

  // Monotonic and invertible across fractional steps
  for (const sample of [0.1, 0.25, 0.37, 0.5, 0.68, 0.9]) {
    const roundTrip = applyCardDwellCurve(invertCardDwellCurve(sample));
    assert.ok(Math.abs(roundTrip - sample) < 1e-4);
  }
});

test('resolveDarkroomSnapStep carries on in the scroll direction and only pulls back after a nudge', () => {
  const cards = 6;
  const metrics = computeUnifiedScrollMetrics(900, cards);
  const span = metrics.cardSpanPx;
  const dark = metrics.heroTransitionPx;
  const at = (step: number) => dark + step * span;

  // One mouse-wheel notch (100px) from a resting card moves on to the next card, either way
  assert.equal(resolveDarkroomSnapStep(at(2) + 100, at(2), metrics, cards), 3);
  assert.equal(resolveDarkroomSnapStep(at(2) - 100, at(2), metrics, cards), 1);
  // A nudge under the commit distance returns to the card
  assert.equal(resolveDarkroomSnapStep(at(2) + 40, at(2), metrics, cards), 2);
  assert.equal(resolveDarkroomSnapStep(at(2) - 40, at(2), metrics, cards), 2);
  // A long scroll that ends just past a card stays on that card
  assert.equal(resolveDarkroomSnapStep(at(3) + 20, at(1), metrics, cards), 3);
  assert.equal(resolveDarkroomSnapStep(at(1) - 20, at(4), metrics, cards), 1);
  // ...and one that ends well past it carries on
  assert.equal(resolveDarkroomSnapStep(at(3) + 200, at(1), metrics, cards), 4);
  // From the last card, a scroll on settles on the closing button; never past it
  assert.equal(resolveDarkroomSnapStep(at(5) + 300, at(5), metrics, cards), 6);
  assert.equal(resolveDarkroomSnapStep(at(6) + 300, at(6), metrics, cards), 6);
  assert.equal(resolveDarkroomSnapStep(at(6) - 100, at(6), metrics, cards), 5);
  assert.equal(resolveDarkroomSnapStep(at(0), at(0), metrics, cards), 0);

  // Coming in from the hero lands on the nearest card
  assert.equal(resolveDarkroomSnapStep(at(0) + 0.4 * span, dark - 600, metrics, cards), 0);
  assert.equal(resolveDarkroomSnapStep(at(0) + 0.6 * span, dark - 600, metrics, cards), 1);
  // The hero transition never snaps, so even a short scroll (or one arrow
  // key, 40px) up off the front card is never pulled back into the darkroom
  assert.equal(resolveDarkroomSnapStep(dark - 300, dark - 600, metrics, cards), null);
  assert.equal(resolveDarkroomSnapStep(dark - 300, at(0), metrics, cards), null);
  assert.equal(resolveDarkroomSnapStep(dark - 40, at(0), metrics, cards), null);

  // Card positions match the scroll positions the deck uses
  for (let step = 0; step < cards; step += 1) {
    assert.equal(
      mapDarkroomStepToScrollY(step, 0, metrics),
      mapCardIndexToScrollY(cards - 1 - step, 0, metrics, cards)
    );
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

test('unified native scroll timeline maps the hero transition and every card continuously', () => {
  const metrics = computeUnifiedScrollMetrics(900, 8);
  assert.equal(
    metrics.heroTransitionPx,
    Math.round(900 * HERO_TRANSITION_VIEWPORTS)
  );
  assert.equal(metrics.cardSpanPx, Math.round(900 * CARD_SCROLL_VIEWPORTS));
  assert.equal(metrics.stackScrollPx, 7 * metrics.cardSpanPx);
  assert.equal(
    metrics.totalTrackHeightPx,
    900 + metrics.heroTransitionPx + metrics.stackScrollPx + metrics.endScrollPx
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
  assert.equal(pastEnd.endT, 1);

  // The last card holds still while it turns into the closing button
  const lastCardY = mapCardIndexToScrollY(0, sectionTop, metrics, 8);
  assert.equal(mapScrollYToTimeline(lastCardY, sectionTop, metrics, 8).endT, 0);
  const halfway = mapScrollYToTimeline(
    lastCardY + metrics.endScrollPx / 2,
    sectionTop,
    metrics,
    8
  );
  assert.equal(halfway.cardProgress, 0);
  assert.ok(Math.abs(halfway.endT - 0.5) < 1e-9);
});

test('computeHeroWingCardTransform places the 3-card strip flush with its slots at rest', () => {
  const right = computeHeroWingCardTransform(1, 400, 0, false, 3);
  assert.equal(right.visible, true);
  assert.equal(right.translateX, 399.5);
  assert.equal(right.scale, 1);
  assert.equal(right.opacity, 1);
  assert.ok(right.scrimAlpha > 0);

  const left = computeHeroWingCardTransform(-1, 400, 0, false, 3);
  assert.equal(left.visible, true);
  assert.equal(left.translateX, -399.5);
  assert.equal(left.scale, 1);

  const parted = computeHeroWingCardTransform(1, 400, 1, false);
  assert.equal(parted.visible, false);
  assert.equal(parted.pointerEvents, 'none');
});

test('computeHeroWingCardTransform keeps equal gaps between every pair of cards in the 5-card strip', () => {
  const W = 400;
  const gap = HERO_WING_GAP_RATIO * W;
  // The centre stack's front card is 91% of its slot, centred on 0
  const centreRight = (W * 0.91) / 2;
  const one = computeHeroWingCardTransform(1, W, 0, false, 5);
  const two = computeHeroWingCardTransform(2, W, 0, false, 5);
  const oneLeft = one.translateX - W / 2;
  const oneRight = one.translateX + W / 2;
  const twoLeft = two.translateX - W / 2;
  assert.ok(gap > 8, `gap only ${gap}`);
  assert.ok(Math.abs(oneLeft - centreRight - gap) < 0.6, `centre gap ${oneLeft - centreRight}`);
  assert.ok(Math.abs(twoLeft - oneRight - gap) < 0.6, `wing gap ${twoLeft - oneRight}`);
  // Outer cards stay put, so the strip keeps its width and card size
  assert.equal(two.translateX, 2 * (W - 0.5));
  assert.equal(computeHeroWingCardTransform(-1, W, 0, false, 5).translateX, -one.translateX);
  // 3-card strips are unchanged
  assert.equal(computeHeroWingCardTransform(1, W, 0, false, 3).translateX, W - 0.5);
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
      const deckW =
        viewW < PHONE_LAYOUT_MAX_WIDTH
          ? viewW - 40
          : Math.min(560, Math.max(280, viewW * 0.5));
      const deckH = (deckW * 9) / 16;
      const proj = perspectivePx / (perspectivePx - entry.translateZ);
      const stackBottom = (entry.translateY + (deckH / 2) * entry.scale) * proj;
      const wingBottom =
        layout.currentY + (((layout.fullW * 9) / 16) * layout.currentScale) / 2;
      assert.ok(Math.abs(stackBottom - wingBottom) < 1e-6);
    }
  }
});

test('computeDepthStackSettledFrame keeps roomy screens unchanged and fits short ones between header and index', () => {
  // Desktop and laptop: default framing, untouched
  for (const [h, deckH, top, bottom] of [
    [900, 315, 80, 814],
    [720, 315, 72, 634],
    [620, 288, 64, 534],
  ]) {
    assert.deepEqual(computeDepthStackSettledFrame(h, deckH, top, bottom), {
      targetY: 70,
      targetScale: 1,
    });
  }
  // Phone held sideways: the stack shrinks and sits fully inside the band
  const h = 390;
  const deckH = (422 * 9) / 16;
  const top = 58;
  const bottom = 390 - 70;
  const { targetY, targetScale } = computeDepthStackSettledFrame(h, deckH, top, bottom);
  assert.ok(targetScale < 1 && targetScale > 0.5);
  const frontBottom = h / 2 + targetY + (deckH * targetScale) / 2;
  const stackTop = frontBottom - (deckH + 120) * targetScale;
  assert.ok(frontBottom <= bottom + 1e-6, `front card ${frontBottom} under index ${bottom}`);
  assert.ok(stackTop >= top - 1e-6, `stack top ${stackTop} under header ${top}`);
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

test('phone hero strip shows three whole cards inside the strip margin', () => {
  for (const [w, h] of [
    [320, 568],
    [360, 740],
    [390, 664],
    [412, 839],
    [430, 932],
    [599, 900],
  ]) {
    const layout = computeHeroStageLayout(w, h, 0, 26);
    const marginX = PHONE_HERO_STRIP_MARGIN_PX;
    const cardW = layout.fullW * layout.currentScale;
    // Wing cards sit one card width apart, so prev, centre and next span 3 widths
    const left = w / 2 - cardW * 1.5;
    const right = w / 2 + cardW * 1.5;
    assert.ok(left >= marginX - 0.01, `${w}px: strip starts at ${left}`);
    assert.ok(right <= w - marginX + 0.01, `${w}px: strip ends at ${right}`);
    // ...and fills the content width to within a pixel per card
    assert.ok(right - left >= w - marginX * 2 - 3, `${w}px: strip only ${right - left}px`);

    assert.ok(isHeroWingSlotShown(-1, w, h) && isHeroWingSlotShown(1, w, h));
    assert.ok(!isHeroWingSlotShown(-2, w, h) && !isHeroWingSlotShown(2, w, h));
  }
});

test('desktop and tablet hero strips keep every shown card whole inside the strip margin', () => {
  for (const [w, h] of [
    [600, 900],
    [720, 900],
    [768, 1024],
    [1024, 620],
    [1024, 768],
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1536, 864],
    [1713, 960],
    [1920, 1080],
    [2560, 1440],
  ]) {
    const metrics = computeHeroViewportMetrics(w, h);
    const layout = computeHeroStageLayout(w, h, 0, 60);
    const cardW = layout.fullW * layout.currentScale;
    const half = (metrics.heroWingCount - 1) / 2;
    const left = w / 2 - cardW * (half + 0.5);
    const right = w / 2 + cardW * (half + 0.5);
    const stripMargin = Math.min(metrics.marginX, DESKTOP_HERO_STRIP_MARGIN_PX);
    assert.ok(left >= stripMargin - 0.5, `${w}x${h}: strip starts at ${left}`);
    assert.ok(right <= w - stripMargin + 0.5, `${w}x${h}: strip ends at ${right}`);
    // Shown slots are exactly the ones that fit; nothing beyond them
    assert.ok(isHeroWingSlotShown(half, w, h) && isHeroWingSlotShown(-half, w, h));
    assert.ok(!isHeroWingSlotShown(half + 1, w, h) && !isHeroWingSlotShown(-half - 1, w, h));
    if (metrics.heroWingCount === 5) {
      assert.ok(cardW >= HERO_MIN_FIT_CARD_W - 0.5, `${w}x${h}: cards only ${cardW}px`);
    }
  }
  // Wide desktop shows all four side cards at once
  assert.equal(computeHeroViewportMetrics(1440, 900).heroWingCount, 5);
  assert.equal(computeHeroViewportMetrics(390, 844).heroWingCount, 3);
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

  assert.equal(desktop.isPhoneLayout, false);
  assert.equal(split.isPhoneLayout, false);

  const mobile = computeHeroViewportMetrics(390, 844);
  assert.ok(Math.abs(computeHeroStageScale(390, 844) - 390 / 1440) < 1e-6);
  assert.equal(mobile.isPhoneLayout, true);
  assert.ok(mobile.priceFontPx <= mobile.headlineFontPx * 1.15);
  assert.ok(mobile.watermarkFontPx < mobile.headlineFontPx);
  assert.ok(mobile.headerScale >= 0.56 && mobile.headerScale < 1);
  // Phone copy stays readable: the headline fills the content width and body
  // text never drops below 14px
  assert.ok(mobile.headlineFontPx * 8.6 <= 390 - mobile.marginX * 2 + 0.1);
  assert.ok(mobile.headlineFontPx >= 36);
  assert.ok(mobile.bodyFontPx >= 14 && mobile.ctaFontPx >= 12);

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

test('computeDuskTransition dims in neutral tones, never brightens the stack, ends black', () => {
  const start = computeDuskTransition(0, false);
  assert.equal(start.centerLevel, 1);
  assert.equal(start.edgeLevel, 1);
  assert.equal(start.blackOpacity, 0);
  assert.equal(start.roomScale, 1);

  for (const t of [0.2, 0.4, 0.6, 0.8]) {
    const d = computeDuskTransition(t, false);
    // Dims everywhere, slightly more at the edges, never above the room
    assert.ok(d.centerLevel < 1 && d.edgeLevel <= d.centerLevel);
    assert.ok(d.roomScale > 1 && d.roomScale <= 1.06);
  }
  assert.equal(computeDuskTransition(0.5, false).blackOpacity, 0);

  const end = computeDuskTransition(1, false);
  assert.equal(end.blackOpacity, 1);
  assert.equal(end.atmosphereOpacity, 1);

  // Reduced motion: plain fade, no camera move or moving light
  const reduced = computeDuskTransition(0.5, true);
  assert.equal(reduced.roomScale, 1);
  assert.equal(reduced.edgeLevel, 1);
  assert.equal(reduced.blackOpacity, 0.5);
});

test('computeDepthStackRestBoxes matches the resting stack the entry transform draws', () => {
  for (const [viewW, viewH, capH] of [
    [1440, 900, 88],
    [667, 375, 30],
    [640, 320, 26],
  ]) {
    const layout = computeHeroStageLayout(viewW, viewH, 0, capH);
    // Reduced motion: the entry transform reports the visual framing directly
    const entry = computeDepthStackEntryTransform(
      viewW,
      layout.fullW,
      layout.currentScale,
      layout.currentY,
      0,
      true
    );
    const deckW = Math.min(560, Math.max(280, viewW * 0.5));
    const deckH = (deckW * 9) / 16;
    const boxes = computeDepthStackRestBoxes(viewW, viewH, layout, 8);
    const [front] = boxes;
    const frontTop = viewH / 2 + entry.translateY - (deckH * entry.scale) / 2;
    assert.ok(Math.abs(front.top - frontTop) < 1e-6);
    assert.ok(Math.abs(front.right - front.left - deckW * entry.scale) < 1e-6);
    assert.ok(Math.abs((front.left + front.right) / 2 - viewW / 2) < 1e-6);
    // Front card plus the six rear cards still drawn (the 7th is faded out)
    assert.equal(boxes.length, 7);
    for (let i = 1; i < boxes.length; i += 1) {
      assert.ok(boxes[i].top < boxes[i - 1].top, 'each rear card rises higher');
      assert.ok(
        boxes[i].right - boxes[i].left < boxes[i - 1].right - boxes[i - 1].left,
        'and is narrower'
      );
    }
  }
  // Fewer cards behind the front: only those are returned
  const layout = computeHeroStageLayout(1440, 900, 0, 88);
  assert.equal(computeDepthStackRestBoxes(1440, 900, layout, 2).length, 3);
});

test('computeHeroTextStackLift lifts only what clears the stack, within the header gap', () => {
  const stack = [
    { top: 300, left: 400, right: 600 }, // front card
    { top: 240, left: 440, right: 560 }, // rear card, higher and narrower
  ];
  const row = (bayHeight: number, columns: { left: number; right: number; bottomInset: number }[]) => ({
    bayTop: 50,
    bayHeight,
    rowHeight: 100,
    columns,
  });
  // Bay 50-350, row centred at 150-250: its column over the rear card
  // (top 240) needs 10px + 14px clearance
  assert.deepEqual(
    computeHeroTextStackLift(row(300, [{ left: 100, right: 450, bottomInset: 0 }]), stack, 14, 4),
    { lift: 24, shortfall: 0 }
  );
  // A column that only reaches the front card is clear of the rear one
  assert.deepEqual(
    computeHeroTextStackLift(row(300, [{ left: 100, right: 420, bottomInset: 0 }]), stack, 14, 4),
    { lift: 0, shortfall: 0 }
  );
  // A column whose own bottom sits higher in the row needs less
  assert.deepEqual(
    computeHeroTextStackLift(row(300, [{ left: 100, right: 450, bottomInset: 20 }]), stack, 14, 4),
    { lift: 4, shortfall: 0 }
  );
  // Nothing below the text: left alone
  assert.deepEqual(
    computeHeroTextStackLift(row(300, [{ left: 0, right: 200, bottomInset: 0 }]), stack, 14, 4),
    { lift: 0, shortfall: 0 }
  );
  // Short bay (50-260, row centred at 105-205) over a card at 160: the row
  // needs to rise 59px but can rise only 51 (to 54-154, 4px under the
  // header), 8px short
  const tight = computeHeroTextStackLift(
    row(210, [{ left: 100, right: 450, bottomInset: 0 }]),
    [{ top: 160, left: 440, right: 560 }],
    14,
    4
  );
  assert.equal(tight.lift, 51);
  assert.equal(tight.shortfall, 8);
});

test('nextHeroTextFit shrinks the text row by its shortfall, never below the floor', () => {
  assert.equal(nextHeroTextFit(1, 100, 0), 1);
  assert.equal(nextHeroTextFit(1, 100, 0.4), 1);
  assert.equal(nextHeroTextFit(1, 100, 9), 0.9);
  assert.equal(nextHeroTextFit(0.9, 90, 9), 0.8);
  assert.equal(nextHeroTextFit(1, 100, 80), HERO_TEXT_MIN_FIT);
});

test('scaleHeroTextMetrics scales the headline and offer only', () => {
  const metrics = computeHeroViewportMetrics(640, 340);
  assert.equal(scaleHeroTextMetrics(metrics, 1), metrics);
  const fitted = scaleHeroTextMetrics(metrics, 0.9);
  for (const key of [
    'headlineFontPx',
    'priceFontPx',
    'eyebrowFontPx',
    'bodyFontPx',
    'ctaFontPx',
    'ctaScale',
    'stageScale',
    'conversionScale',
  ] as const) {
    assert.ok(Math.abs(fitted[key] - metrics[key] * 0.9) < 0.001, key);
  }
  for (const key of [
    'marginX',
    'headerScale',
    'watermarkFontPx',
    'watermarkCapHeightPx',
    'heroWingCount',
    'isPhoneLayout',
  ] as const) {
    assert.equal(fitted[key], metrics[key], key);
  }
});
