import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';

interface SunlitStudioBackdropProps {
  containerRef?: RefObject<HTMLDivElement | null>;
  /**
   * The room is scaled every frame (hero camera push): keep it on its own
   * compositor layer so that scale never repaints the room.
   */
  layered?: boolean;
  /**
   * The two French-window shadow layers. The home hero turns them off (its
   * wall carries the identity scene instead).
   */
  windowShadows?: boolean;
  /** Extra wall layers, painted over the paper. */
  children?: ReactNode;
}

const LOGICAL_W = 1440;
const BLEED_PX = 64;
const CANVAS_LOGICAL_W = LOGICAL_W + BLEED_PX * 2;

// Pre-blurred offscreen resolutions matching 1568x1028 logical viewport + bleed
const FAR_W = 784;
const FAR_H = 514;
const NEAR_W = 1176;
const NEAR_H = 771;

// Angled 2x4 French window projection from upper-right:
// Row 2, right column (u in [0.04..0.48], v in [0.26..0.49]) frames the hero
// right column (eyebrow, $150, Book Launch Special) with zero shadow bars
// crossing $150.
const WIN_ORIGIN_X = 1575;
const WIN_ORIGIN_Y = -245;
const WIN_U_X = -1520;
const WIN_U_Y = 180;
const WIN_V_X = -300;
const WIN_V_Y = 1380;

// Center of the unshadowed upper-right pane; scaling Far around this point keeps
// the Far window frame larger while keeping its heavy blur clear of $150.
const PANE_CENTER_X = 1080;
const PANE_CENTER_Y = 320;
const FAR_SCALE = 1.045;

// Session-cached pre-rasterized bitmaps so Gaussian blur runs ONCE total
let cachedFarBitmap: HTMLCanvasElement | null = null;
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

function drawFrenchWindowShape(
  ctx: CanvasRenderingContext2D,
  fillStyle: string
): void {
  ctx.fillStyle = fillStyle;

  // Outer architectural window reveal surrounding the 2x4 casement
  fillWindowQuad(ctx, -0.35, -0.25, 1.45, -0.02, 0.34);
  fillWindowQuad(ctx, -0.35, -0.02, -0.04, 1.35, 0.38);
  fillWindowQuad(ctx, 1.04, -0.02, 1.45, 1.35, 0.32);
  fillWindowQuad(ctx, -0.35, 1.02, 1.45, 1.35, 0.32);

  // Outer French window frame stiles and rails
  fillWindowQuad(ctx, -0.04, -0.02, 1.04, 0.042, 0.62);
  fillWindowQuad(ctx, -0.04, 0.958, 1.04, 1.02, 0.58);
  fillWindowQuad(ctx, -0.04, 0.042, 0.038, 0.958, 0.62);
  fillWindowQuad(ctx, 0.962, 0.042, 1.04, 0.958, 0.58);

  // Center vertical astragal dividing left & right French casement columns
  fillWindowQuad(ctx, 0.482, 0.042, 0.518, 0.958, 0.68);

  // Three horizontal muntin crossbars forming a 2x4 French window grid
  const muntinCenters = [0.25, 0.5, 0.75];
  const muntinHalfH = 0.013;
  for (let i = 0; i < muntinCenters.length; i += 1) {
    const vc = muntinCenters[i];
    fillWindowQuad(
      ctx,
      0.038,
      vc - muntinHalfH,
      0.962,
      vc + muntinHalfH,
      0.64
    );
  }
}

function buildPreBlurredWindowBitmap(
  width: number,
  height: number,
  blurLogicalPx: number,
  fillStyle: string,
  shapeScale: number
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;

  const scale = width / CANVAS_LOGICAL_W;
  const blurPx = blurLogicalPx * scale;
  const pad = Math.ceil(blurPx * 2.5);
  const raw = createOffscreenCanvas(width + pad * 2, height + pad * 2);
  const rawCtx = raw.getContext('2d');
  if (!rawCtx) return null;

  rawCtx.save();
  rawCtx.translate(pad, pad);
  rawCtx.scale(scale, scale);
  rawCtx.translate(BLEED_PX, BLEED_PX);
  if (shapeScale !== 1) {
    rawCtx.translate(PANE_CENTER_X, PANE_CENTER_Y);
    rawCtx.scale(shapeScale, shapeScale);
    rawCtx.translate(-PANE_CENTER_X, -PANE_CENTER_Y);
  }
  drawFrenchWindowShape(rawCtx, fillStyle);
  rawCtx.restore();

  const out = createOffscreenCanvas(width, height);
  const outCtx = out.getContext('2d');
  if (!outCtx) return raw;

  if ('filter' in outCtx) {
    outCtx.filter = `blur(${blurPx.toFixed(2)}px)`;
  }
  outCtx.drawImage(raw, -pad, -pad);
  return out;
}

/**
 * Real window shadows are crisp next to the window and soften with distance
 * from it. The window sits upper right, so the near layer blends a sharp
 * bitmap there into a soft one toward the lower left.
 */
function buildContactHardenedWindowBitmap(
  width: number,
  height: number,
  sharpBlurLogicalPx: number,
  softBlurLogicalPx: number,
  fillStyle: string
): HTMLCanvasElement | null {
  const sharp = buildPreBlurredWindowBitmap(width, height, sharpBlurLogicalPx, fillStyle, 1);
  const soft = buildPreBlurredWindowBitmap(width, height, softBlurLogicalPx, fillStyle, 1);
  if (!sharp || !soft) return sharp ?? soft;

  const maskWith = (src: HTMLCanvasElement, sharpSide: boolean) => {
    const c = createOffscreenCanvas(width, height);
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(src, 0, 0);
    ctx.globalCompositeOperation = 'destination-in';
    const g = ctx.createLinearGradient(width * 0.95, 0, width * 0.15, height);
    g.addColorStop(0, `rgba(0,0,0,${sharpSide ? 1 : 0})`);
    g.addColorStop(1, `rgba(0,0,0,${sharpSide ? 0 : 1})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    return c;
  };
  const sharpPart = maskWith(sharp, true);
  const softPart = maskWith(soft, false);
  const out = createOffscreenCanvas(width, height);
  const ctx = out.getContext('2d');
  if (!ctx || !sharpPart || !softPart) return soft;
  ctx.drawImage(softPart, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(sharpPart, 0, 0);
  return out;
}

// Shadow tints: the wall's shade is lit by the sky, so it reads a little
// cooler and greyer than the sunlit wall around it (half-way from the old
// warm browns toward neutral cool greys).
const FAR_SHADOW_FILL = '#5f5d5a';
const NEAR_SHADOW_FILL = '#54524f';

function getFarWindowBitmap(): HTMLCanvasElement | null {
  if (!cachedFarBitmap) {
    cachedFarBitmap = buildPreBlurredWindowBitmap(
      FAR_W,
      FAR_H,
      26,
      FAR_SHADOW_FILL,
      FAR_SCALE
    );
  }
  return cachedFarBitmap;
}

function getNearWindowBitmap(): HTMLCanvasElement | null {
  if (!cachedNearBitmap) {
    cachedNearBitmap = buildContactHardenedWindowBitmap(
      NEAR_W,
      NEAR_H,
      3.5,
      13,
      NEAR_SHADOW_FILL
    );
  }
  return cachedNearBitmap;
}

export default function SunlitStudioBackdrop({
  containerRef,
  layered = false,
  windowShadows = true,
  children,
}: SunlitStudioBackdropProps) {
  const farCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const nearCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
    // Bitmaps are built (and blurred) only when a window layer is shown.
    const farEl = farCanvasRef.current;
    const farBmp = farEl ? getFarWindowBitmap() : null;
    if (farEl && farBmp) {
      const ctx = farEl.getContext('2d');
      ctx?.clearRect(0, 0, FAR_W, FAR_H);
      ctx?.drawImage(farBmp, 0, 0);
    }

    const nearEl = nearCanvasRef.current;
    const nearBmp = nearEl ? getNearWindowBitmap() : null;
    if (nearEl && nearBmp) {
      const ctx = nearEl.getContext('2d');
      ctx?.clearRect(0, 0, NEAR_W, NEAR_H);
      ctx?.drawImage(nearBmp, 0, 0);
    }
  }, [windowShadows]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`absolute inset-0 pointer-events-none z-0 overflow-hidden isolate${
        layered ? ' will-change-transform' : ''
      }`}
    >
      {/* Background Layers: Warm Sunlit Key Light, Daylight Shaft & Linen Grain */}
      <div className="backdrop-paper-keylight absolute inset-0" />
      <div className="backdrop-daylight-shaft absolute inset-0" />
      <div className="backdrop-paper-grain absolute inset-0" />

      {windowShadows && (
        <>
          {/* Window Shadow Layer 1 (Far): Heavily pre-blurred, larger, lower opacity */}
          <canvas
            ref={farCanvasRef}
            data-window-layer="far"
            width={FAR_W}
            height={FAR_H}
            className="window-shadow-far sun-layer fixed -inset-[64px] w-[calc(100vw+128px)] h-[calc(100dvh+128px)] pointer-events-none z-0 mix-blend-multiply opacity-[0.16] block"
          />

          {/* Window Shadow Layer 2 (Near): Less pre-blurred, slightly smaller, stronger */}
          <canvas
            ref={nearCanvasRef}
            data-window-layer="near"
            width={NEAR_W}
            height={NEAR_H}
            className="window-shadow-near sun-layer fixed -inset-[64px] w-[calc(100vw+128px)] h-[calc(100dvh+128px)] pointer-events-none z-0 mix-blend-multiply opacity-[0.24] block"
          />
        </>
      )}

      {children}
    </div>
  );
}
