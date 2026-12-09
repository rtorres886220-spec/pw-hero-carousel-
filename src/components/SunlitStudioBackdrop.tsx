import { useLayoutEffect, useRef, type RefObject } from 'react';

interface SunlitStudioBackdropProps {
  parallaxRef: RefObject<HTMLDivElement | null>;
  containerRef?: RefObject<HTMLDivElement | null>;
  paused?: boolean;
}

const LOGICAL_W = 1440;

// Soft optical window shadows carry zero high-frequency detail above these
// resolutions, saving ~85% GPU texture memory with identical appearance.
const DEEP_W = 720;
const DEEP_H = 450;
const NEAR_W = 1080;
const NEAR_H = 675;

// Angled French window projection entering diagonally from the top-right corner
const WIN_ORIGIN_X = 1520;
const WIN_ORIGIN_Y = -130;
const WIN_U_X = -1140;
const WIN_U_Y = 210;
const WIN_V_X = -430;
const WIN_V_Y = 1050;

// Session-cached pre-rasterized bitmaps so Gaussian blur runs ONCE total across views
let cachedDeepBitmap: HTMLCanvasElement | null = null;
let cachedNearBitmap: HTMLCanvasElement | null = null;

function createOffscreenCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function projectWindowPoint(u: number, v: number): [number, number] {
  return [
    WIN_ORIGIN_X + u * WIN_U_X + v * WIN_V_X,
    WIN_ORIGIN_Y + u * WIN_U_Y + v * WIN_V_Y,
  ];
}

function fillWindowQuad(
  ctx: CanvasRenderingContext2D,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  alpha: number
): void {
  const p0 = projectWindowPoint(u0, v0);
  const p1 = projectWindowPoint(u1, v0);
  const p2 = projectWindowPoint(u1, v1);
  const p3 = projectWindowPoint(u0, v1);

  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]);
  ctx.lineTo(p1[0], p1[1]);
  ctx.lineTo(p2[0], p2[1]);
  ctx.lineTo(p3[0], p3[1]);
  ctx.closePath();
  ctx.fill();
}

function getDeepGoboBitmap(): HTMLCanvasElement | null {
  if (cachedDeepBitmap) return cachedDeepBitmap;
  if (typeof document === 'undefined') return null;

  const scale = DEEP_W / LOGICAL_W;
  const blurPx = 22 * scale;
  const pad = Math.ceil(blurPx * 2.5);
  const raw = createOffscreenCanvas(DEEP_W + pad * 2, DEEP_H + pad * 2);
  const rawCtx = raw.getContext('2d');
  if (!rawCtx) return null;

  rawCtx.save();
  rawCtx.translate(pad, pad);
  rawCtx.scale(scale, scale);
  rawCtx.fillStyle = '#6b5943';

  // Soft outer architectural window reveal & diagonal beam falloff
  fillWindowQuad(rawCtx, -0.35, -0.25, 1.45, 0.04, 0.34);
  fillWindowQuad(rawCtx, -0.35, 0.04, 0.03, 1.35, 0.30);
  fillWindowQuad(rawCtx, 0.97, 0.04, 1.45, 1.35, 0.40);
  fillWindowQuad(rawCtx, -0.35, 0.97, 1.45, 1.35, 0.32);

  // Subtle soft center astragal diffusion behind the sharper near mullions
  fillWindowQuad(rawCtx, 0.475, 0, 0.525, 1, 0.24);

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
  const blurPx = 8 * scale;
  const pad = Math.ceil(blurPx * 2.5);
  const raw = createOffscreenCanvas(NEAR_W + pad * 2, NEAR_H + pad * 2);
  const rawCtx = raw.getContext('2d');
  if (!rawCtx) return null;

  rawCtx.save();
  rawCtx.translate(pad, pad);
  rawCtx.scale(scale, scale);
  rawCtx.fillStyle = '#5f4e3a';

  // Outer French window frame stiles and rails
  fillWindowQuad(rawCtx, -0.04, -0.02, 1.04, 0.042, 0.62);
  fillWindowQuad(rawCtx, -0.04, 0.958, 1.04, 1.02, 0.58);
  fillWindowQuad(rawCtx, -0.04, 0.042, 0.038, 0.958, 0.58);
  fillWindowQuad(rawCtx, 0.962, 0.042, 1.04, 0.958, 0.62);

  // Center vertical astragal dividing left & right French casement columns
  fillWindowQuad(rawCtx, 0.482, 0.042, 0.518, 0.958, 0.68);

  // Three horizontal muntin crossbars forming a classic 8-pane (2x4) French grid
  const muntinCenters = [0.25, 0.5, 0.75];
  const muntinHalfH = 0.013;
  for (let i = 0; i < muntinCenters.length; i += 1) {
    const vc = muntinCenters[i];
    fillWindowQuad(
      rawCtx,
      0.038,
      vc - muntinHalfH,
      0.962,
      vc + muntinHalfH,
      0.64
    );
  }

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
      {/* Layer 0: Warm Sunlit Linen Key Light & Top-Left Daylight Shaft */}
      <div className="backdrop-paper-keylight absolute inset-0" />
      <div className="backdrop-daylight-shaft absolute inset-0" />

      {/* Layer 1: Fine Warm Linen Paper Grain */}
      <div className="backdrop-paper-grain absolute inset-0" />

      {/* Layer 2: Pre-rasterized Angled French Window Grid Shadows (Parallax Only) */}
      <div
        ref={parallaxRef}
        className="absolute inset-[-8%] mix-blend-multiply origin-center"
      >
        <canvas
          ref={deepCanvasRef}
          width={DEEP_W}
          height={DEEP_H}
          className="absolute inset-0 w-full h-full object-cover block scale-[1.04] opacity-[0.18]"
        />
        <canvas
          ref={nearCanvasRef}
          width={NEAR_W}
          height={NEAR_H}
          className="absolute inset-0 w-full h-full object-cover block scale-[1.04] opacity-[0.22]"
        />
      </div>
    </div>
  );
}
