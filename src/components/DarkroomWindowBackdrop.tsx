import { useLayoutEffect, useRef } from 'react';

/**
 * Prices page room: the home page's sunlit wall turned inside out. The room is
 * dark and the same angled French window now throws daylight onto it, so the
 * panes land as warm light on black instead of shadow on cream.
 */

const LOGICAL_W = 1568;
const LOGICAL_H = 1028;
const BMP_W = 1176;
const BMP_H = 771;

// Window projected from the upper right, falling down and left across the wall.
const ORIGIN_X = 1640;
const ORIGIN_Y = -260;
const U_X = -1180;
const U_Y = 150;
const V_X = -420;
const V_Y = 1420;

// Pane openings between the stiles, astragal and three muntins (2x4 casement).
const PANE_COLS: Array<[number, number]> = [
  [0.038, 0.482],
  [0.518, 0.962],
];
const PANE_ROWS: Array<[number, number]> = [
  [0.042, 0.237],
  [0.263, 0.487],
  [0.513, 0.737],
  [0.763, 0.958],
];

let cachedLight: HTMLCanvasElement | null = null;

function project(u: number, v: number): [number, number] {
  return [ORIGIN_X + u * U_X + v * V_X, ORIGIN_Y + u * U_Y + v * V_Y];
}

function drawPanes(ctx: CanvasRenderingContext2D): void {
  for (const [u0, u1] of PANE_COLS) {
    for (const [v0, v1] of PANE_ROWS) {
      const pts = [project(u0, v0), project(u1, v0), project(u1, v1), project(u0, v1)];
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < 4; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function buildLightBitmap(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const scale = BMP_W / LOGICAL_W;

  const layer = (blur: number) => {
    const c = document.createElement('canvas');
    c.width = BMP_W;
    c.height = BMP_H;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.filter = `blur(${(blur * scale).toFixed(2)}px)`;
    ctx.scale(scale, scale);
    // Daylight colour, hotter where it enters at the upper right.
    const g = ctx.createLinearGradient(LOGICAL_W, 0, LOGICAL_W * 0.2, LOGICAL_H);
    g.addColorStop(0, 'rgba(255, 238, 208, 1)');
    g.addColorStop(0.45, 'rgba(233, 216, 191, 0.75)');
    g.addColorStop(1, 'rgba(196, 150, 96, 0.35)');
    ctx.fillStyle = g;
    drawPanes(ctx);
    return c;
  };

  const sharp = layer(3);
  const soft = layer(22);
  if (!sharp || !soft) return sharp ?? soft;

  // Light edges are crisp near the window and soften with distance from it.
  const mask = (src: HTMLCanvasElement, sharpSide: boolean) => {
    const ctx = src.getContext('2d');
    if (!ctx) return src;
    ctx.filter = 'none';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'destination-in';
    const g = ctx.createLinearGradient(BMP_W, 0, BMP_W * 0.15, BMP_H);
    g.addColorStop(0, `rgba(0,0,0,${sharpSide ? 1 : 0})`);
    g.addColorStop(1, `rgba(0,0,0,${sharpSide ? 0 : 1})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, BMP_W, BMP_H);
    return src;
  };

  const out = document.createElement('canvas');
  out.width = BMP_W;
  out.height = BMP_H;
  const ctx = out.getContext('2d');
  if (!ctx) return soft;
  ctx.drawImage(mask(soft, false), 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(mask(sharp, true), 0, 0);
  return out;
}

export default function DarkroomWindowBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
    const el = canvasRef.current;
    if (!cachedLight) cachedLight = buildLightBitmap();
    if (!el || !cachedLight) return;
    const ctx = el.getContext('2d');
    ctx?.clearRect(0, 0, BMP_W, BMP_H);
    ctx?.drawImage(cachedLight, 0, 0);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none z-0 overflow-hidden isolate bg-darkroom"
    >
      <div className="darkroom-ambient absolute inset-0" />
      <canvas
        ref={canvasRef}
        width={BMP_W}
        height={BMP_H}
        className="darkroom-window-light absolute -inset-[64px] w-[calc(100%+128px)] h-[calc(100%+128px)] pointer-events-none block"
      />
      <div className="darkroom-beam absolute inset-0" />
      <div className="darkroom-floor-bounce absolute inset-0" />
      <div className="darkroom-grain absolute inset-0" />
      <div className="darkroom-edge-vignette absolute inset-0" />
    </div>
  );
}
