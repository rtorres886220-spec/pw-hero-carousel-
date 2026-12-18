// Prices-page tier scenes: the objects and screen layouts for scripts/hero-scene/tier-scenes.js.
// Same renderer, materials and light as the home hero's identity scene (lib.js).
// The client site on the screens is a made-up bakery, "Hearth": placeholder content.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  THREE, M, surface, capSlab, screenTex, screenMat, roundRect, txt, bars, pill, burger,
  registerSite, INK, MID, SAND, PAGE,
} from './lib.js';

// tier screen layouts, registered with lib.js at the bottom of this file
const SITES = {};
const WARM = [['#a39785', '#5c5349'], ['#857a6c', '#423b34'], ['#b9ae9b', '#766b5d'], ['#6a625a', '#2e2a27']];
function photo(c, x, y, w, h, r, k = 0) {
  const [a, b] = WARM[k % WARM.length];
  c.save(); roundRect(c, x, y, w, h, r); c.clip();
  const g = c.createLinearGradient(x, y, x + w * 0.5, y + h); g.addColorStop(0, a); g.addColorStop(1, b);
  c.fillStyle = g; c.fillRect(x, y, w, h);
  const cx = x + w * 0.62, cy = y + h * 0.36, R0 = Math.max(w, h) * 0.6;
  const rg = c.createRadialGradient(cx, cy, 0, cx, cy, R0); rg.addColorStop(0, 'rgba(255,238,212,0.34)'); rg.addColorStop(1, 'rgba(255,238,212,0)');
  c.fillStyle = rg; c.fillRect(x, y, w, h);
  // a loaf on a board: one dark form with a lit crown, so the tile reads as a photograph
  c.fillStyle = 'rgba(38,30,24,0.42)'; c.beginPath(); c.ellipse(x + w * 0.5, y + h * 0.7, w * 0.3, h * 0.13, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(232,206,168,0.38)'; c.beginPath(); c.ellipse(x + w * 0.5, y + h * 0.62, w * 0.24, h * 0.12, 0, Math.PI, Math.PI * 2); c.fill();
  c.restore();
}
function sheen(c, W, H) {
  const g = c.createLinearGradient(W * 0.62, 0, W * 0.3, H);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.4, 'rgba(255,255,255,0)'); g.addColorStop(0.47, 'rgba(255,255,255,0.12)'); g.addColorStop(0.6, 'rgba(255,255,255,0.04)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
const CARD = '#fbf9f5';
function card(c, x, y, w, h, r) { c.fillStyle = CARD; roundRect(c, x, y, w, h, r); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.08)'; c.lineWidth = 2; c.stroke(); }

// The one-page site, laid out on a phone-width column; y in units of the width u. Length 3.5u.
function onePage(c, x0, y0, u) {
  const X = (f) => x0 + u * f, Y = (f) => y0 + u * f;
  c.fillStyle = PAGE; c.fillRect(x0, y0, u, u * 3.6);
  txt(c, 'Hearth', X(0.08), Y(0.15), u * 0.085, { fam: 'Mona Sans', w: 420 });
  burger(c, X(0.82), Y(0.11), u * 0.09, u * 0.012);
  txt(c, 'FRESH DAILY  ·  SINCE 2019', X(0.08), Y(0.34), u * 0.032, { col: MID, w: 500, ls: u * 0.004 });
  txt(c, 'Baked', X(0.072), Y(0.5), u * 0.16, { fam: 'Mona Sans', w: 360 });
  txt(c, 'at dawn.', X(0.072), Y(0.66), u * 0.16, { fam: 'Mona Sans', w: 360 });
  bars(c, X(0.08), Y(0.74), [u * 0.7, u * 0.56], u * 0.016, u * 0.04);
  pill(c, X(0.08), Y(0.86), u * 0.42, u * 0.1, 'Order ahead', u * 0.036);
  photo(c, X(0.08), Y(1.04), u * 0.84, u * 0.62, u * 0.03, 0);
  txt(c, 'OUR BREADS', X(0.08), Y(1.84), u * 0.032, { col: MID, w: 500, ls: u * 0.004 });
  photo(c, X(0.08), Y(1.9), u * 0.4, u * 0.36, u * 0.025, 1); photo(c, X(0.52), Y(1.9), u * 0.4, u * 0.36, u * 0.025, 2);
  bars(c, X(0.08), Y(2.32), [u * 0.3], u * 0.014, 0); bars(c, X(0.52), Y(2.32), [u * 0.26], u * 0.014, 0);
  txt(c, '\u201C', X(0.07), Y(2.66), u * 0.22, { fam: 'Mona Sans', w: 300 });
  bars(c, X(0.08), Y(2.66), [u * 0.8, u * 0.74, u * 0.5], u * 0.015, u * 0.042);
  txt(c, 'VISIT US', X(0.08), Y(2.94), u * 0.032, { col: MID, w: 500, ls: u * 0.004 });
  bars(c, X(0.08), Y(2.98), [u * 0.6, u * 0.46], u * 0.015, u * 0.04);
  c.fillStyle = INK; c.fillRect(x0, Y(3.14), u, u * 0.5);
  txt(c, 'Hearth', X(0.08), Y(3.34), u * 0.085, { fam: 'Mona Sans', w: 420, col: PAGE });
  c.fillStyle = 'rgba(247,243,236,0.3)'; [0.5, 0.36].forEach((w, i) => { roundRect(c, X(0.08), Y(3.4 + i * 0.04), u * w, u * 0.013, u * 0.006); c.fill(); });
}
SITES.siteOneP = (c, X, Y, cw, ch) => {
  onePage(c, X(0), Y(0.045), cw);
  c.fillStyle = PAGE; c.fillRect(X(0), Y(0), cw, ch * 0.045);
  txt(c, '9:41', X(0.1), Y(0.034), cw * 0.05, { w: 600 });
  c.fillStyle = INK; roundRect(c, X(0.8), Y(0.02), cw * 0.08, cw * 0.035, 4); c.fill();
};
SITES.siteFull = (c, X, Y, cw, ch) => {
  txt(c, 'Hearth', X(0.06), Y(0.105), ch * 0.05, { fam: 'Mona Sans', w: 420 });
  { c.save(); let nx = X(0.42); c.font = `450 ${Math.round(ch * 0.026)}px "Geist"`; for (const t of ['Breads', 'Story', 'Visit', 'Catering']) { txt(c, t, nx, Y(0.1), ch * 0.026, { col: MID, w: 450 }); nx += c.measureText(t).width + cw * 0.035; } c.restore(); }
  pill(c, X(0.84), Y(0.058), cw * 0.1, ch * 0.06, 'Order', ch * 0.026);
  c.fillStyle = 'rgba(60,58,55,0.16)'; c.fillRect(X(0.05), Y(0.155), cw * 0.9, 2);
  txt(c, 'FRESH DAILY  ·  SINCE 2019', X(0.06), Y(0.27), ch * 0.024, { col: MID, w: 500, ls: 4 });
  txt(c, 'Baked', X(0.055), Y(0.43), ch * 0.14, { fam: 'Mona Sans', w: 360 });
  txt(c, 'at dawn.', X(0.055), Y(0.575), ch * 0.14, { fam: 'Mona Sans', w: 360 });
  bars(c, X(0.06), Y(0.65), [cw * 0.3, cw * 0.24], ch * 0.013, ch * 0.04);
  pill(c, X(0.06), Y(0.77), cw * 0.15, ch * 0.07, 'Order ahead', ch * 0.026);
  photo(c, X(0.5), Y(0.21), cw * 0.44, ch * 0.62, ch * 0.02, 0);
  for (let i = 0; i < 3; i++) photo(c, X(0.06 + i * 0.3), Y(0.9), cw * 0.27, ch * 0.22, ch * 0.02, i + 1);
};
SITES.siteDash = (c, X, Y, cw, ch) => {
  c.fillStyle = INK; c.fillRect(X(0), Y(0), cw * 0.16, ch);
  c.save(); c.strokeStyle = '#dedcd7'; c.lineWidth = Math.max(2, ch * 0.007); c.beginPath(); c.arc(X(0.08), Y(0.1), ch * 0.03, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(X(0.08) + ch * 0.022, Y(0.1), ch * 0.03, 0, Math.PI * 2); c.stroke(); c.restore();
  for (let i = 0; i < 6; i++) { c.fillStyle = i === 0 ? 'rgba(247,243,236,0.85)' : 'rgba(247,243,236,0.26)'; roundRect(c, X(0.035), Y(0.22 + i * 0.075), cw * (i === 0 ? 0.09 : 0.075), ch * 0.02, ch * 0.01); c.fill(); }
  txt(c, 'Overview', X(0.2), Y(0.125), ch * 0.07, { fam: 'Mona Sans', w: 380 });
  txt(c, 'Last 30 days', X(0.955), Y(0.115), ch * 0.03, { col: MID, w: 450, align: 'right' });
  const kx = [0.2, 0.455, 0.71], kv = ['12,480', '$48.2k', '+18.4%'], kl = ['VISITORS', 'REVENUE', 'CONVERSION'];
  for (let i = 0; i < 3; i++) { card(c, X(kx[i]), Y(0.18), cw * 0.245, ch * 0.2, ch * 0.018);
    txt(c, kl[i], X(kx[i] + 0.02), Y(0.245), ch * 0.024, { col: MID, w: 500, ls: 2 });
    txt(c, kv[i], X(kx[i] + 0.018), Y(0.345), ch * 0.08, { w: 300 }); }
  // revenue line
  const lx = X(0.2), ly = Y(0.42), lw = cw * 0.5, lh = ch * 0.52; card(c, lx, ly, lw, lh, ch * 0.018);
  c.strokeStyle = 'rgba(0,0,0,0.06)'; c.lineWidth = 2; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(lx + lw * 0.05, ly + lh * (0.2 + i * 0.18)); c.lineTo(lx + lw * 0.95, ly + lh * (0.2 + i * 0.18)); c.stroke(); }
  const pts = [0.62, 0.66, 0.58, 0.6, 0.5, 0.54, 0.44, 0.4, 0.43, 0.32, 0.27, 0.22].map((v, i, a) => [lx + lw * (0.05 + 0.9 * i / (a.length - 1)), ly + lh * (0.1 + v * 0.95)]);
  const path = () => { c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) { const [x1, y1] = pts[i - 1], [x2, y2] = pts[i]; c.bezierCurveTo((x1 + x2) / 2, y1, (x1 + x2) / 2, y2, x2, y2); } };
  path(); c.lineTo(pts.at(-1)[0], ly + lh * 0.9); c.lineTo(pts[0][0], ly + lh * 0.9); c.closePath();
  const fg = c.createLinearGradient(0, ly, 0, ly + lh); fg.addColorStop(0, 'rgba(216,210,198,0.9)'); fg.addColorStop(1, 'rgba(216,210,198,0)'); c.fillStyle = fg; c.fill();
  path(); c.strokeStyle = INK; c.lineWidth = Math.max(2, ch * 0.006); c.stroke();
  txt(c, 'REVENUE', lx + lw * 0.05, ly + lh * 0.12, ch * 0.024, { col: MID, w: 500, ls: 2 });
  // weekly bars
  const bx = X(0.71), by = Y(0.42), bw = cw * 0.245, bh = ch * 0.52; card(c, bx, by, bw, bh, ch * 0.018);
  txt(c, 'ORDERS', bx + bw * 0.1, by + bh * 0.12, ch * 0.024, { col: MID, w: 500, ls: 2 });
  [0.42, 0.55, 0.48, 0.66, 0.6, 0.74, 0.86].forEach((v, i) => { c.fillStyle = i === 6 ? INK : SAND; const w = bw * 0.08; roundRect(c, bx + bw * (0.1 + i * 0.118), by + bh * (0.9 - v * 0.68), w, bh * v * 0.68, w * 0.3); c.fill(); });
};
SITES.siteApp = (c, X, Y, cw, ch) => {
  txt(c, '9:41', X(0.1), Y(0.05), cw * 0.055, { w: 600 });
  c.fillStyle = INK; roundRect(c, X(0.8), Y(0.03), cw * 0.08, cw * 0.035, 4); c.fill();
  txt(c, 'Good morning', X(0.08), Y(0.14), cw * 0.05, { col: MID, w: 450 });
  txt(c, 'Today', X(0.075), Y(0.205), cw * 0.13, { fam: 'Mona Sans', w: 380 });
  const cx = X(0.5), cy = Y(0.37), rr = cw * 0.23; c.lineCap = 'round'; c.lineWidth = cw * 0.05;
  c.strokeStyle = SAND; c.beginPath(); c.arc(cx, cy, rr, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = INK; c.beginPath(); c.arc(cx, cy, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.72); c.stroke();
  txt(c, '72%', cx, cy + cw * 0.04, cw * 0.11, { w: 300, align: 'center' });
  for (let i = 0; i < 3; i++) { const y = Y(0.54 + i * 0.09); card(c, X(0.06), y, cw * 0.88, ch * 0.075, cw * 0.04);
    c.fillStyle = i === 0 ? INK : SAND; c.beginPath(); c.arc(X(0.16), y + ch * 0.0375, cw * 0.05, 0, Math.PI * 2); c.fill();
    bars(c, X(0.27), y + ch * 0.022, [cw * (0.42 - i * 0.06), cw * 0.28], cw * 0.022, cw * 0.05); }
  c.fillStyle = CARD; c.fillRect(X(0), Y(0.88), cw, ch * 0.12);
  for (let i = 0; i < 4; i++) { c.fillStyle = i === 0 ? INK : 'rgba(60,58,55,0.3)'; c.beginPath(); c.arc(X(0.17 + i * 0.22), Y(0.925), cw * 0.03, 0, Math.PI * 2); c.fill(); }
};

// the Full Website's home page pulled apart into its sections (canvas W x H, any size)
export const SECTIONS = {
  hero: { r: 0.56, draw: (c, W, H) => {
    txt(c, 'Hearth', W * 0.06, H * 0.16, H * 0.085, { fam: 'Mona Sans', w: 420 });
    c.fillStyle = 'rgba(60,58,55,0.3)'; [0.46, 0.56, 0.66].forEach((x) => { roundRect(c, W * x, H * 0.12, W * 0.07, H * 0.025, H * 0.012); c.fill(); });
    pill(c, W * 0.8, H * 0.08, W * 0.14, H * 0.1, 'Order', H * 0.045);
    txt(c, 'Baked', W * 0.055, H * 0.5, H * 0.2, { fam: 'Mona Sans', w: 360 });
    txt(c, 'at dawn.', W * 0.055, H * 0.7, H * 0.2, { fam: 'Mona Sans', w: 360 });
    bars(c, W * 0.06, H * 0.8, [W * 0.3, W * 0.22], H * 0.022, H * 0.06);
    photo(c, W * 0.52, H * 0.28, W * 0.42, H * 0.62, H * 0.03, 0);
  } },
  breads: { r: 0.33, draw: (c, W, H) => {
    txt(c, 'OUR BREADS', W * 0.06, H * 0.2, H * 0.07, { col: MID, w: 500, ls: 4 });
    for (let i = 0; i < 3; i++) { photo(c, W * (0.06 + i * 0.3), H * 0.3, W * 0.27, H * 0.46, H * 0.04, i + 1); bars(c, W * (0.06 + i * 0.3), H * 0.84, [W * 0.14], H * 0.04, 0); }
  } },
  story: { r: 0.38, draw: (c, W, H) => {
    photo(c, W * 0.06, H * 0.12, W * 0.42, H * 0.76, H * 0.04, 3);
    txt(c, 'OUR STORY', W * 0.55, H * 0.28, H * 0.065, { col: MID, w: 500, ls: 4 });
    txt(c, 'Since 2019', W * 0.548, H * 0.5, H * 0.15, { fam: 'Mona Sans', w: 360 });
    bars(c, W * 0.55, H * 0.62, [W * 0.36, W * 0.32, W * 0.2], H * 0.035, H * 0.09);
  } },
  quote: { r: 0.25, draw: (c, W, H) => {
    txt(c, '\u201C', W * 0.5, H * 0.52, H * 0.45, { fam: 'Mona Sans', w: 300, align: 'center' });
    c.fillStyle = 'rgba(60,58,55,0.28)'; [[0.5, 0.6], [0.34, 0.74]].forEach(([w, y]) => { roundRect(c, W * (0.5 - w / 2), H * y, W * w, H * 0.05, H * 0.025); c.fill(); });
  } },
  footer: { r: 0.28, draw: (c, W, H) => {
    c.fillStyle = INK; c.fillRect(0, 0, W, H);
    txt(c, 'Hearth', W * 0.06, H * 0.42, H * 0.16, { fam: 'Mona Sans', w: 420, col: PAGE });
    c.fillStyle = 'rgba(247,243,236,0.3)'; [0.3, 0.22].forEach((w, i) => { roundRect(c, W * 0.06, H * (0.58 + i * 0.12), W * w, H * 0.05, H * 0.025); c.fill(); });
    c.fillStyle = PAGE; roundRect(c, W * 0.74, H * 0.3, W * 0.2, H * 0.22, H * 0.11); c.fill();
    txt(c, 'Visit us', W * 0.84, H * 0.45, H * 0.09, { w: 500, align: 'center', col: INK });
  } },
};
function pageSurface(W, H, fn) {
  return surface({ w: W, h: H, paper: PAGE, rough: 0.1, foilRough: 0.12, draw: (c, W2, H2, layer) => {
    if (layer === 'ink') return; c.globalAlpha = 1; c.fillStyle = PAGE; c.fillRect(0, 0, W2, H2); fn(c, W2, H2); sheen(c, W2, H2);
  } });
}
// a website page or section as a thin glass panel: the screen material without a device around it
export function pagePanel({ w, h, draw }) {
  const PX = 1000, d = 2.2;
  const tex = pageSurface(PX, Math.round(PX * h / w), draw);
  return capSlab({ w, h, d, r: Math.min(w, h) * 0.035, bevel: d * 0.3, faceMat: screenMat(tex), sideMat: M.lacquer({ roughness: 0.3 }), backMat: M.lacquer({ roughness: 0.3 }) });
}
export function onePagePanel({ w, len = 3.5 }) { return pagePanel({ w, h: w * len, draw: (c, W) => onePage(c, 0, 0, W) }); }
export function sectionPanel({ w, name }) { const s = SECTIONS[name]; return pagePanel({ w, h: w * s.r, draw: s.draw }); }
// a studio display on a stand; origin at the foot's underside
export function monitor({ w = 170, kind = 'siteDash' }) {
  const h = w * 0.62, d = 4, metal = M.satinMetal({ color: '#ecebe9' });
  const tex = screenTex({ w: 1600, h: Math.round(1600 * 0.62), kind, island: false, landscape: true, rr: 0.03, bzf: 0.022 });
  const g = new THREE.Group();
  const lift = h * 0.32;
  const scr = capSlab({ w, h, d, r: w * 0.02, bevel: d * 0.3, faceMat: screenMat(tex), sideMat: metal, backMat: metal });
  scr.position.y = lift + h / 2; g.add(scr);
  const neckH = lift + h * 0.35;
  const neck = new THREE.Mesh(new RoundedBoxGeometry(w * 0.15, neckH, 3, 3, 1), metal);
  neck.position.set(0, neckH / 2, -d / 2 - 2); g.add(neck);
  const foot = new THREE.Mesh(new RoundedBoxGeometry(w * 0.32, 3, w * 0.2, 3, 1.2), metal);
  foot.position.set(0, 1.5, -d / 2 - 2 + w * 0.05); g.add(foot);
  return g;
}
export function knot({ R = 18, tube = 6 }) {
  return new THREE.Mesh(new THREE.TorusKnotGeometry(R, tube, 480, 56, 2, 3), M.lacquer({ roughness: 0.2, clearcoatRoughness: 0.04 }));
}
export function puck({ r = 26, h = 8 }) {
  return new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 96), M.porcelain());
}

registerSite('siteOneP', SITES.siteOneP, { phone: true });
registerSite('siteApp', SITES.siteApp, { phone: true });
registerSite('siteFull', SITES.siteFull);
registerSite('siteDash', SITES.siteDash);
