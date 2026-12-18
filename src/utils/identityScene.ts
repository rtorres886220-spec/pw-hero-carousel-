/**
 * The hero's "visual identity" wall scene: two pre-rendered pieces placed in
 * the free wall around the hero text.
 *   laptop  - a laptop and a small PW box on a short white ledge, in the
 *             notch right of "WEB" and above "DESIGN &"
 *   devices - a tablet, phone, card and pen on a second ledge that runs off
 *             the right edge, right of "LAUNCH SPECIAL $150" and above the
 *             offer text
 * Both pieces were rendered and approved in the 1440 x 900 hero; every number
 * below is in that composition (CSS px). At other sizes each piece keeps the
 * same distances to the text it sits beside, scaled with the text, and
 * shrinks (or hides) if the free wall is smaller.
 */

export interface SceneBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Hero text positions at rest, in the hero's sticky-frame CSS px. */
export interface IdentitySceneAnchors {
  viewW: number;
  /** Bottom of the header bar */
  headerBottom: number;
  /** Left edge of the headline */
  headlineLeft: number;
  /** Bottom of the headline's last line */
  headlineBottom: number;
  /** Right edge of the "WEB" glyphs (first headline line) */
  webRight: number;
  /** Top of the second headline line ("DESIGN &") */
  designTop: number;
  /** Left edge of the offer column (eyebrow) */
  eyebrowLeft: number;
  /** Right edge of the eyebrow or $150, whichever reaches further */
  offerRight: number;
  /** Top of the offer's body text */
  bodyTop: number;
}

export interface IdentitySceneMetrics {
  /** Headline size relative to the 1440 x 900 hero (its stage scale) */
  headlineScale: number;
  /** Offer column size relative to the 1440 x 900 hero */
  conversionScale: number;
  isPhoneLayout: boolean;
}

export interface ScenePiecePlacement {
  visible: boolean;
  scale: number;
  /** Image box */
  left: number;
  top: number;
  width: number;
  height: number;
  /** Where the visible content (objects, ledge, shadows) sits */
  content: SceneBox;
}

export interface IdentityScenePlacement {
  laptop: ScenePiecePlacement;
  devices: ScenePiecePlacement;
}

/** Below this the objects are too small to read as objects: hide the piece. */
export const SCENE_MIN_SCALE = 0.4;
/** Phones: the devices piece is sized to the free wall, up to this. */
export const SCENE_PHONE_MAX_SCALE = 0.7;
/** Clear wall kept under the header (and, on phones, under the headline). */
export const SCENE_TOP_GAP_PX = 12;
/**
 * Smallest clear wall between a piece and the text beside or below it. The
 * approved 1440 gaps are kept where they are larger; at smaller sizes the
 * gaps stop shrinking here (glyph tops sit only a few px inside their line
 * boxes, and the headline's cast shadow does not shrink with it).
 */
export const SCENE_MIN_SIDE_GAP_PX = 20;
export const SCENE_MIN_BOTTOM_GAP_PX = 16;

/** Laptop piece: image and content boxes, and the anchors it was placed by. */
export const LAPTOP_PIECE = {
  image: { left: 436, top: 128, width: 420, height: 216 },
  content: { left: 460, top: 148, right: 821, bottom: 330 },
  refHeadlineLeft: 61,
  refDesignTop: 340,
} as const;

/**
 * Devices piece. Its ledge runs on past the image's right edge, which always
 * sits past the right edge of the screen: content.right is the composition's
 * right edge.
 */
export const DEVICES_PIECE = {
  image: { left: 1040, top: 140, width: 460, height: 200 },
  content: { left: 1061, top: 157, right: 1440, bottom: 324 },
  refViewW: 1440,
  refBodyTop: 343,
} as const;

const HIDDEN: ScenePiecePlacement = {
  visible: false,
  scale: 0,
  left: 0,
  top: 0,
  width: 0,
  height: 0,
  content: { left: 0, top: 0, right: 0, bottom: 0 },
};

function finite(...values: number[]): boolean {
  return values.every((v) => Number.isFinite(v));
}

export function placeLaptopPiece(
  a: IdentitySceneAnchors,
  m: IdentitySceneMetrics
): ScenePiecePlacement {
  // Phones stack the headline over the offer: no notch for the laptop.
  if (m.isPhoneLayout) return HIDDEN;
  if (!finite(a.webRight, a.designTop, a.eyebrowLeft, a.headerBottom, a.headlineLeft)) {
    return HIDDEN;
  }
  const P = LAPTOP_PIECE;
  const hs = m.headlineScale;
  const gap = Math.max(SCENE_MIN_SIDE_GAP_PX, 28 * hs);
  const cw = P.content.right - P.content.left;
  const ch = P.content.bottom - P.content.top;
  // 10px over "DESIGN &" at 1440, eased up to the minimum as the type shrinks
  const refBottomGap = P.refDesignTop - P.content.bottom;
  const bottomGap = Math.max(
    refBottomGap * hs,
    Math.min(SCENE_MIN_BOTTOM_GAP_PX, refBottomGap + 60 * (1 - hs))
  );
  const contentBottom = a.designTop - bottomGap;

  const minX = a.webRight + gap;
  const maxX = a.eyebrowLeft - gap;
  const fitW = (maxX - minX) / cw;
  const fitH = (contentBottom - (a.headerBottom + SCENE_TOP_GAP_PX)) / ch;
  const scale = Math.min(hs, fitW, fitH);
  if (!(scale >= SCENE_MIN_SCALE)) return HIDDEN;

  // Keep the approved spot over the headline (scaled with it), nudged into
  // the free span if the offer column sits closer.
  const preferredCenter =
    a.headlineLeft +
    ((P.content.left + P.content.right) / 2 - P.refHeadlineLeft) * hs;
  const w = cw * scale;
  const contentLeft = Math.min(Math.max(preferredCenter - w / 2, minX), maxX - w);
  const contentTop = contentBottom - ch * scale;
  const left = contentLeft - (P.content.left - P.image.left) * scale;
  const top = contentTop - (P.content.top - P.image.top) * scale;

  return {
    visible: true,
    scale,
    left,
    top,
    width: P.image.width * scale,
    height: P.image.height * scale,
    content: {
      left: contentLeft,
      top: contentTop,
      right: contentLeft + w,
      bottom: contentBottom,
    },
  };
}

export function placeDevicesPiece(
  a: IdentitySceneAnchors,
  m: IdentitySceneMetrics
): ScenePiecePlacement {
  if (!finite(a.viewW, a.offerRight, a.bodyTop, a.headerBottom)) return HIDDEN;
  const P = DEVICES_PIECE;
  const preferred = m.isPhoneLayout ? SCENE_PHONE_MAX_SCALE : m.conversionScale;
  const gap = Math.max(SCENE_MIN_SIDE_GAP_PX, 22 * preferred);
  // 19px over the offer text at 1440, never under the minimum
  const bottomGap = Math.max(
    (P.refBodyTop - P.content.bottom) * preferred,
    SCENE_MIN_BOTTOM_GAP_PX + 1
  );
  const contentBottom = a.bodyTop - bottomGap;
  // On phones the headline spans the screen above the offer.
  const topLimit =
    (m.isPhoneLayout ? Math.max(a.headerBottom, a.headlineBottom) : a.headerBottom) +
    SCENE_TOP_GAP_PX;
  const visibleW = P.refViewW - P.content.left;
  const ch = P.content.bottom - P.content.top;

  const fitW = (a.viewW - (a.offerRight + gap)) / visibleW;
  const fitH = (contentBottom - topLimit) / ch;
  const scale = Math.min(preferred, fitW, fitH);
  if (!(scale >= SCENE_MIN_SCALE)) return HIDDEN;

  // The image's composition x = 1440 always lands on the screen's right edge.
  const left = a.viewW - (P.refViewW - P.image.left) * scale;
  const contentTop = contentBottom - ch * scale;
  const top = contentTop - (P.content.top - P.image.top) * scale;

  return {
    visible: true,
    scale,
    left,
    top,
    width: P.image.width * scale,
    height: P.image.height * scale,
    content: {
      left: a.viewW - visibleW * scale,
      top: contentTop,
      right: a.viewW,
      bottom: contentBottom,
    },
  };
}

export function computeIdentityScenePlacement(
  anchors: IdentitySceneAnchors,
  metrics: IdentitySceneMetrics
): IdentityScenePlacement {
  return {
    laptop: placeLaptopPiece(anchors, metrics),
    devices: placeDevicesPiece(anchors, metrics),
  };
}
