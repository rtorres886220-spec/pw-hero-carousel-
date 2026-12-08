import { useLayoutEffect, useRef, type RefObject } from 'react';

interface SunlitStudioBackdropProps {
  parallaxRef: RefObject<HTMLDivElement | null>;
  containerRef?: RefObject<HTMLDivElement | null>;
  paused?: boolean;
}

const LOGICAL_W = 1440;

// Soft optical shadows (sigma 24px / 11px) carry zero high-frequency detail
// above these resolutions, saving ~85% GPU texture memory with identical appearance.
const DEEP_W = 720;
const DEEP_H = 450;
const NEAR_W = 1080;
const NEAR_H = 675;

const RIGHT_BRANCH_LEAVES: readonly [number, number, number, number, number][] =
  [
    // [x, y, rotateDeg, scale, opacity]
    [1410, 42, -148, 1.45, 0.92],
    [1325, 84, -122, 1.32, 0.88],
    [1245, 48, -162, 1.25, 0.82],
    [1175, 112, -134, 1.38, 0.9],
    [1092, 68, -155, 1.18, 0.78],
    [1028, 138, -128, 1.26, 0.84],
    [952, 96, -168, 1.05, 0.7],
    [1370, 178, -108, 1.52, 0.94],
    [1284, 192, -142, 1.36, 0.9],
    [1198, 224, -118, 1.42, 0.88],
    [1105, 245, -149, 1.28, 0.82],
    [1014, 272, -132, 1.22, 0.76],
    [922, 232, -158, 1.12, 0.68],
    [852, 286, -136, 1.02, 0.62],
    [1392, 312, -96, 1.48, 0.9],
    [1308, 338, -134, 1.38, 0.86],
    [1216, 362, -112, 1.34, 0.84],
    [1128, 396, -146, 1.24, 0.76],
    [1035, 418, -125, 1.14, 0.68],
    [1352, 464, -116, 1.42, 0.82],
    [1258, 492, -142, 1.32, 0.76],
    [1168, 528, -118, 1.18, 0.68],
    [1398, 588, -128, 1.36, 0.72],
    [1296, 622, -148, 1.22, 0.64],
    // Upper-center trailing canopy tips
    [842, 58, -146, 1.08, 0.56],
    [768, 114, -128, 0.96, 0.5],
    [688, 64, -158, 0.92, 0.44],
    [792, 198, -138, 1.04, 0.48],
  ];

const LEFT_CANOPY_LEAVES: readonly [number, number, number, number, number][] = [
  // [x, y, rotateDeg, scale, opacity]
  [76, 86, 38, 1.28, 0.72],
  [164, 134, 24, 1.18, 0.66],
  [248, 92, 48, 1.12, 0.58],
  [334, 152, 28, 1.06, 0.52],
  [112, 218, 16, 1.32, 0.68],
  [218, 248, 42, 1.2, 0.62],
  [316, 284, 22, 1.08, 0.52],
  [412, 206, 36, 0.96, 0.44],
  [64, 342, 28, 1.24, 0.62],
  [172, 376, 46, 1.14, 0.54],
  [274, 412, 18, 1.04, 0.46],
];

const DEG_TO_RAD = Math.PI / 180;

// Session-cached pre-rasterized bitmaps so Gaussian blur runs ONCE total across views
let cachedDeepBitmap: HTMLCanvasElement | null = null;
let cachedNearBitmap: HTMLCanvasElement | null = null;

function createOffscreenCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function getDeepGoboBitmap(): HTMLCanvasElement | null {
  if (cachedDeepBitmap) return cachedDeepBitmap;
  if (typeof document === 'undefined') return null;

  const scale = DEEP_W / LOGICAL_W;
  const blurPx = 24 * scale;
  const pad = Math.ceil(blurPx * 2.5);
  const raw = createOffscreenCanvas(DEEP_W + pad * 2, DEEP_H + pad * 2);
  const rawCtx = raw.getContext('2d');
  if (!rawCtx) return null;

  rawCtx.save();
  rawCtx.translate(pad, pad);
  rawCtx.scale(scale, scale);
  rawCtx.fillStyle = '#736350';

  const drawPoly = (points: readonly [number, number][], alpha: number) => {
    rawCtx.globalAlpha = alpha;
    rawCtx.beginPath();
    rawCtx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i += 1) {
      rawCtx.lineTo(points[i][0], points[i][1]);
    }
    rawCtx.closePath();
    rawCtx.fill();
  };

  drawPoly(
    [
      [-120, -80],
      [250, -80],
      [40, 260],
      [-120, 380],
    ],
    0.62
  );
  drawPoly(
    [
      [410, -100],
      [565, -110],
      [1210, 960],
      [1035, 980],
    ],
    0.54
  );
  drawPoly(
    [
      [820, -100],
      [1560, -100],
      [1560, 720],
      [1060, 590],
    ],
    0.52
  );

  const drawEllipse = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    deg: number,
    alpha: number
  ) => {
    rawCtx.globalAlpha = alpha;
    rawCtx.beginPath();
    rawCtx.ellipse(cx, cy, rx, ry, deg * DEG_TO_RAD, 0, Math.PI * 2);
    rawCtx.fill();
  };

  drawEllipse(1160, 210, 250, 150, -24, 0.64);
  drawEllipse(1310, 430, 220, 140, -32, 0.58);
  drawEllipse(185, 235, 180, 105, 24, 0.48);
  rawCtx.restore();

  const out = createOffscreenCanvas(DEEP_W, DEEP_H);
  const outCtx = out.getContext('2d');
  if (!outCtx) return raw;

  if ('filter' in outCtx) {
    outCtx.filter = `blur(${blurPx.toFixed(2)}px)`;
  }
  outCtx.drawImage(raw, -pad, -pad);
  cachedDeepBitmap = out;
  return cachedDeepBitmap;
}

function getNearGoboBitmap(): HTMLCanvasElement | null {
  if (cachedNearBitmap) return cachedNearBitmap;
  if (typeof document === 'undefined') return null;

  const scale = NEAR_W / LOGICAL_W;
  const blurPx = 11 * scale;
  const pad = Math.ceil(blurPx * 2.5);
  const raw = createOffscreenCanvas(NEAR_W + pad * 2, NEAR_H + pad * 2);
  const rawCtx = raw.getContext('2d');
  if (!rawCtx) return null;

  rawCtx.save();
  rawCtx.translate(pad, pad);
  rawCtx.scale(scale, scale);
  rawCtx.fillStyle = '#6b5b48';
  rawCtx.strokeStyle = '#6b5b48';
  rawCtx.lineCap = 'round';

  const drawBranch = (d: string, lineWidth: number, alpha: number) => {
    rawCtx.globalAlpha = alpha;
    rawCtx.lineWidth = lineWidth;
    rawCtx.stroke(new Path2D(d));
  };

  drawBranch(
    'M1500,90 C1310,130 1135,215 960,340 C875,400 810,460 755,520',
    11,
    0.72
  );
  drawBranch('M1480,295 C1325,290 1165,335 1020,425', 9, 0.64);
  drawBranch('M1260,155 C1120,120 970,135 820,200', 7, 0.52);
  drawBranch('M-40,120 C115,170 245,245 365,345', 8, 0.48);

  const leafPath = new Path2D(
    'M0,0 C20,-24 58,-24 86,0 C58,24 20,24 0,0 Z'
  );

  const drawLeaves = (
    leaves: readonly [number, number, number, number, number][]
  ) => {
    for (let i = 0; i < leaves.length; i += 1) {
      const [x, y, deg, s, op] = leaves[i];
      rawCtx.save();
      rawCtx.globalAlpha = op;
      rawCtx.translate(x, y);
      rawCtx.rotate(deg * DEG_TO_RAD);
      rawCtx.scale(s, s);
      rawCtx.fill(leafPath);
      rawCtx.restore();
    }
  };

  drawLeaves(RIGHT_BRANCH_LEAVES);
  drawLeaves(LEFT_CANOPY_LEAVES);
  rawCtx.restore();

  const out = createOffscreenCanvas(NEAR_W, NEAR_H);
  const outCtx = out.getContext('2d');
  if (!outCtx) return raw;

  if ('filter' in outCtx) {
    outCtx.filter = `blur(${blurPx.toFixed(2)}px)`;
  }
  outCtx.drawImage(raw, -pad, -pad);
  cachedNearBitmap = out;
  return cachedNearBitmap;
}

export default function SunlitStudioBackdrop({
  parallaxRef,
  containerRef,
  paused = false,
}: SunlitStudioBackdropProps) {
  const deepCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const nearCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
    const deepEl = deepCanvasRef.current;
    const deepBmp = getDeepGoboBitmap();
    if (deepEl && deepBmp) {
      const ctx = deepEl.getContext('2d');
      ctx?.clearRect(0, 0, DEEP_W, DEEP_H);
      ctx?.drawImage(deepBmp, 0, 0);
    }

    const nearEl = nearCanvasRef.current;
    const nearBmp = getNearGoboBitmap();
    if (nearEl && nearBmp) {
      const ctx = nearEl.getContext('2d');
      ctx?.clearRect(0, 0, NEAR_W, NEAR_H);
      ctx?.drawImage(nearBmp, 0, 0);
    }
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`absolute inset-0 pointer-events-none z-0 overflow-hidden isolate [contain:strict] ${
        paused ? 'gobo-paused' : ''
      }`}
    >
      {/* Layer 0: Warm Ivory Cotton-Paper Key Light & Directional Daylight Shaft */}
      <div className="backdrop-paper-keylight absolute inset-0" />
      <div className="backdrop-daylight-shaft absolute inset-0" />

      {/* Layer 1: Pre-tiled 256x256 Cotton-Paper Mineral Grain */}
      <div className="backdrop-paper-grain absolute inset-0" />

      {/* Layer 2: Pre-rasterized Optical Botanical Gobo & Window Shadow Bitmaps */}
      <div
        ref={parallaxRef}
        className="absolute inset-[-8%] mix-blend-multiply origin-center"
      >
        <canvas
          ref={deepCanvasRef}
          width={DEEP_W}
          height={DEEP_H}
          className="absolute inset-0 w-full h-full object-cover block animate-gobo-sway-deep opacity-[0.36]"
        />
        <canvas
          ref={nearCanvasRef}
          width={NEAR_W}
          height={NEAR_H}
          className="absolute inset-0 w-full h-full object-cover block animate-gobo-sway-near opacity-[0.44]"
        />
      </div>
    </div>
  );
}
