/// <reference types="node" />
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEVICES_PIECE,
  LAPTOP_PIECE,
  SCENE_MIN_BOTTOM_GAP_PX,
  SCENE_MIN_SCALE,
  SCENE_MIN_SIDE_GAP_PX,
  SCENE_PHONE_MAX_SCALE,
  computeIdentityScenePlacement,
  type IdentitySceneAnchors,
  type IdentitySceneMetrics,
} from './identityScene';

// Hero text positions measured in Chromium at 1440 x 900 (the approved view)
const DESKTOP_1440: IdentitySceneAnchors = {
  viewW: 1440,
  headerBottom: 75,
  headlineLeft: 61,
  headlineBottom: 481,
  webRight: 256,
  designTop: 340,
  eyebrowLeft: 862,
  offerRight: 1033,
  bodyTop: 343,
};
const DESKTOP_METRICS: IdentitySceneMetrics = {
  headlineScale: 1,
  conversionScale: 1,
  isPhoneLayout: false,
};

// 390 x 844 phone: headline stacked over the offer
const PHONE_390: IdentitySceneAnchors = {
  viewW: 390,
  headerBottom: 62,
  headlineLeft: 19,
  headlineBottom: 279,
  webRight: 120,
  designTop: 212,
  eyebrowLeft: 20,
  offerRight: 134,
  bodyTop: 481,
};
const PHONE_METRICS: IdentitySceneMetrics = {
  headlineScale: 0.271,
  conversionScale: 0.373,
  isPhoneLayout: true,
};

const close = (a: number, b: number, eps = 0.01) =>
  assert.ok(Math.abs(a - b) <= eps, `expected ${a} to be ${b}`);

test('at 1440 x 900 both pieces sit exactly where they were approved', () => {
  const { laptop, devices } = computeIdentityScenePlacement(
    DESKTOP_1440,
    DESKTOP_METRICS
  );
  assert.equal(laptop.visible, true);
  close(laptop.scale, 1);
  close(laptop.left, LAPTOP_PIECE.image.left);
  close(laptop.top, LAPTOP_PIECE.image.top);
  close(laptop.width, LAPTOP_PIECE.image.width);
  close(laptop.content.right, LAPTOP_PIECE.content.right);
  close(laptop.content.bottom, LAPTOP_PIECE.content.bottom);

  assert.equal(devices.visible, true);
  close(devices.scale, 1);
  close(devices.left, DEVICES_PIECE.image.left);
  close(devices.top, DEVICES_PIECE.image.top);
  close(devices.content.left, DEVICES_PIECE.content.left);
  close(devices.content.bottom, DEVICES_PIECE.content.bottom);
});

test('the devices ledge always runs off the right edge of the screen', () => {
  for (const viewW of [1024, 1440, 1920, 2560]) {
    const { devices } = computeIdentityScenePlacement(
      { ...DESKTOP_1440, viewW, eyebrowLeft: viewW - 578, offerRight: viewW - 407 },
      DESKTOP_METRICS
    );
    assert.equal(devices.visible, true);
    assert.ok(devices.left + devices.width > viewW + 40, `viewW ${viewW}`);
    close(devices.content.right, viewW);
  }
});

test('smaller desktops keep the minimum clear wall beside and under each piece', () => {
  // 1024 x 768, measured
  const anchors: IdentitySceneAnchors = {
    viewW: 1024,
    headerBottom: 61,
    headlineLeft: 44,
    headlineBottom: 413,
    webRight: 183,
    designTop: 313,
    eyebrowLeft: 594,
    offerRight: 722,
    bodyTop: 311,
  };
  const metrics = { headlineScale: 0.7111, conversionScale: 0.7516, isPhoneLayout: false };
  const { laptop, devices } = computeIdentityScenePlacement(anchors, metrics);
  assert.equal(laptop.visible, true);
  assert.ok(laptop.scale <= metrics.headlineScale + 1e-9);
  assert.ok(laptop.content.left >= anchors.webRight + SCENE_MIN_SIDE_GAP_PX - 1e-9);
  assert.ok(laptop.content.right <= anchors.eyebrowLeft - SCENE_MIN_SIDE_GAP_PX + 1e-9);
  assert.ok(laptop.content.bottom <= anchors.designTop - SCENE_MIN_BOTTOM_GAP_PX + 1e-9);
  assert.ok(laptop.content.top >= anchors.headerBottom);

  assert.equal(devices.visible, true);
  assert.ok(devices.scale <= metrics.conversionScale + 1e-9);
  assert.ok(devices.content.left >= anchors.offerRight + SCENE_MIN_SIDE_GAP_PX - 1e-9);
  assert.ok(devices.content.bottom <= anchors.bodyTop - SCENE_MIN_BOTTOM_GAP_PX);
  assert.ok(devices.content.top >= anchors.headerBottom);
});

test('the laptop moves left, then shrinks, when the offer column comes closer', () => {
  const near = computeIdentityScenePlacement(
    { ...DESKTOP_1440, eyebrowLeft: 800 },
    DESKTOP_METRICS
  ).laptop;
  close(near.scale, 1);
  assert.ok(near.content.right <= 800 - 28 + 1e-9);

  const tight = computeIdentityScenePlacement(
    { ...DESKTOP_1440, eyebrowLeft: 560 },
    DESKTOP_METRICS
  ).laptop;
  assert.ok(tight.scale < 1);
  assert.ok(tight.content.left >= DESKTOP_1440.webRight + 28 - 1e-9);
  assert.ok(tight.content.right <= 560 - 28 + 1e-9);
});

test('a piece hides rather than shrinking below the smallest readable size', () => {
  const { laptop, devices } = computeIdentityScenePlacement(
    { ...DESKTOP_1440, eyebrowLeft: 380, offerRight: 1300, designTop: 140, bodyTop: 150 },
    DESKTOP_METRICS
  );
  assert.equal(laptop.visible, false);
  assert.equal(devices.visible, false);
  for (const p of [laptop, devices]) assert.ok(!p.visible || p.scale >= SCENE_MIN_SCALE);
});

test('phones show the devices beside $150, below the headline, and no laptop', () => {
  const { laptop, devices } = computeIdentityScenePlacement(PHONE_390, PHONE_METRICS);
  assert.equal(laptop.visible, false);
  assert.equal(devices.visible, true);
  assert.ok(devices.scale <= SCENE_PHONE_MAX_SCALE);
  assert.ok(devices.scale >= SCENE_MIN_SCALE);
  assert.ok(devices.content.left >= PHONE_390.offerRight + SCENE_MIN_SIDE_GAP_PX - 1e-9);
  assert.ok(devices.content.top >= PHONE_390.headlineBottom);
  assert.ok(devices.content.bottom <= PHONE_390.bodyTop - SCENE_MIN_BOTTOM_GAP_PX);
});

test('missing measurements hide the scene instead of placing it at NaN', () => {
  const { laptop, devices } = computeIdentityScenePlacement(
    { ...DESKTOP_1440, webRight: Number.NaN, bodyTop: Number.NaN },
    DESKTOP_METRICS
  );
  assert.equal(laptop.visible, false);
  assert.equal(devices.visible, false);
});
