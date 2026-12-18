// Studio renderer: white identity objects, progressive soft shadows, transparent plate.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { THREE };

export const VW = 1440, VH = 900;

// ---------- brand art (PromptWorks marks, from the site's own SVGs) ----------
const PW_MONO = [
  'M21.8 18.2 C19.6 27.6 16.4 39.2 13.2 50.4',
  'M7.6 35.4 C5.0 34.4 5.4 30.2 8.2 26.4 C12.8 20.2 20.0 14.2 26.8 13.8 C31.8 13.5 34.2 17.6 32.2 22.8 C30.2 28.2 23.0 32.0 14.6 32.4',
  'M32.8 20.4 C31.4 26.6 30.0 32.8 29.8 37.6 C32.8 33.0 36.2 27.8 39.6 23.2 C38.8 28.4 38.2 33.6 38.4 37.6 C42.8 30.2 49.8 18.6 57.6 12.2 C58.6 11.4 59.4 12.0 59.0 13.4',
];
let SIGNATURE = null; // filled from PromptWorksSignature paths
export function setSignature(paths) { SIGNATURE = paths; }

function strokePaths(ctx, paths, x, y, s, lw) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = lw / s;
  for (const d of paths) ctx.stroke(new Path2D(d));
  ctx.restore();
}
// draw mark centred at (cx,cy) with height h (px of canvas)
export function drawMono(ctx, cx, cy, h, lw) {
  const s = h / 40; // mono glyph spans ~ x 5..60, y 11..51
  strokePaths(ctx, PW_MONO, cx - 32.5 * s, cy - 31 * s, s, lw);
}
export function drawSignature(ctx, cx, cy, h, lw) {
  if (!SIGNATURE) return drawMono(ctx, cx, cy, h, lw);
  const s = h / 60; // signature viewBox 218x74, ink spans ~ y 8..68
  strokePaths(ctx, SIGNATURE, cx - 109 * s, cy - 38 * s, s, lw);
}

// A surface texture set: color (paper), ORM-ish roughness(G)/metal(B), bump.
// draw(ctx, w, h, layer) where layer = 'ink' (marks to foil) or 'print' (grey print)
export function surface({ w, h, paper = '#fbfaf7', rough = 0.78, foil = true, foilRough = 0.16, draw, printColor = 'rgba(60,58,55,0.55)', emboss = 1 }) {
  const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const color = mk(), orm = mk(), bump = mk(), ink = mk();
  const ic = ink.getContext('2d');
  ic.strokeStyle = '#fff'; ic.fillStyle = '#fff';
  draw(ic, w, h, 'ink');
  const cc = color.getContext('2d');
  cc.fillStyle = paper; cc.fillRect(0, 0, w, h);
  cc.save(); cc.strokeStyle = printColor; cc.fillStyle = printColor;
  draw(cc, w, h, 'print'); cc.restore();
  if (foil) { cc.globalCompositeOperation = 'source-over'; cc.save(); cc.globalAlpha = 1; cc.drawImage(tint(ink, '#e4e4e2'), 0, 0); cc.restore(); }
  else { cc.drawImage(tint(ink, printColor), 0, 0); }
  const oc = orm.getContext('2d');
  oc.fillStyle = `rgb(255,${Math.round(rough * 255)},0)`; oc.fillRect(0, 0, w, h);
  if (foil) oc.drawImage(tint(ink, `rgb(255,${Math.round(foilRough * 255)},255)`), 0, 0);
  const bc = bump.getContext('2d');
  bc.fillStyle = '#000'; bc.fillRect(0, 0, w, h);
  bc.filter = 'blur(1px)'; bc.globalAlpha = emboss; bc.drawImage(ink, 0, 0);
  const T = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { map: T(color, true), roughnessMap: T(orm), metalnessMap: foil ? T(orm) : null, bumpMap: T(bump) };
}
function tint(src, col) {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const x = c.getContext('2d'); x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
  return c;
}

// ---------- materials ----------
export const M = {
  paper: (o = {}) => new THREE.MeshPhysicalMaterial({ color: '#fbfaf8', roughness: 0.82, sheen: 0.4, sheenRoughness: 0.8, sheenColor: '#ffffff', ...o }),
  edge: () => new THREE.MeshPhysicalMaterial({ color: '#f1efea', roughness: 0.9 }),
  lacquer: (o = {}) => new THREE.MeshPhysicalMaterial({ color: '#f6f5f2', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06, ...o }),
  porcelain: (o = {}) => new THREE.MeshPhysicalMaterial({ color: '#f7f6f3', roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.2, ...o }),
  chrome: (o = {}) => new THREE.MeshPhysicalMaterial({ color: '#e6e6e6', metalness: 1, roughness: 0.14, ...o }),
  satinMetal: (o = {}) => new THREE.MeshPhysicalMaterial({ color: '#e9e8e6', metalness: 1, roughness: 0.32, ...o }),
  plaster: (o = {}) => new THREE.MeshPhysicalMaterial({ color: '#f6f3ee', roughness: 0.95, ...o }),
  satin: (o = {}) => new THREE.MeshPhysicalMaterial({ color: '#f8f7f4', roughness: 0.3, metalness: 0.15, sheen: 1, sheenRoughness: 0.35, sheenColor: '#ffffff', clearcoat: 0.5, clearcoatRoughness: 0.15, side: THREE.DoubleSide, ...o }),
  glass: (o = {}) => new THREE.MeshPhysicalMaterial({ color: '#f3f3f2', roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02, ...o }),
};
export function surfMat(tex, base = {}) {
  const t = { ...tex }; if (!t.metalnessMap) delete t.metalnessMap;
  return new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: t.metalnessMap ? 1 : 0, roughness: 1, bumpScale: 1.2, sheen: 0.3, sheenRoughness: 0.8, ...t, ...base });
}

// ---------- object builders (units = CSS px at the wall plane) ----------
// sheet: thin box; face texture on +z
export function sheet({ w, h, t = 1.2, face, back }) {
  const edge = M.edge();
  const f = face ?? M.paper();
  const mats = [edge, edge, edge, edge, f, back ?? M.paper()];
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, t), mats);
  return m;
}
export function roundedSlab({ w, h, d, r, seg = 6, mats }) {
  const g = new RoundedBoxGeometry(w, h, d, seg, r);
  return new THREE.Mesh(g, mats);
}
export function letterhead({ w = 150, sig = true, lines = true }) {
  const h = w * 297 / 210;
  const tex = surface({ w: 840, h: 1188, draw: (c, W, H, layer) => {
    if (layer === 'ink') { if (sig) drawSignature(c, W * 0.5, H * 0.13, H * 0.075, 5); return; }
    if (!lines) return;
    c.globalAlpha = 0.28;
    const L = W * 0.14;
    c.fillRect(L, H * 0.26, W * 0.26, 7); c.fillRect(L, H * 0.285, W * 0.2, 7);
    for (let i = 0; i < 9; i++) c.fillRect(L, H * (0.38 + i * 0.035), W * (i === 8 ? 0.4 : 0.72), 5);
    for (let i = 0; i < 6; i++) c.fillRect(L, H * (0.72 + i * 0.035), W * (i === 5 ? 0.3 : 0.72), 5);
    c.fillRect(L, H * 0.93, W * 0.72, 2);
  } });
  return sheet({ w, h, t: 0.9, face: surfMat(tex, { bumpScale: 2 }) });
}
export function businessCard({ w = 60, front = 'mono', dark = false, backSide = null }) {
  const h = w * 55 / 85;
  const paper = dark ? '#efede9' : '#fdfcfa';
  const tex = surface({ w: 1020, h: 660, paper, draw: (c, W, H, layer) => {
    if (front === 'mono') { if (layer === 'ink') drawMono(c, W * 0.5, H * 0.5, H * 0.42, 9); return; }
    if (front === 'info') {
      if (layer === 'ink') { drawMono(c, W * 0.17, H * 0.32, H * 0.3, 8); return; }
      c.globalAlpha = 0.55;
      c.fillRect(W * 0.38, H * 0.28, W * 0.38, 14); c.fillRect(W * 0.38, H * 0.37, W * 0.26, 9);
      c.fillRect(W * 0.38, H * 0.6, W * 0.44, 8); c.fillRect(W * 0.38, H * 0.67, W * 0.36, 8); c.fillRect(W * 0.38, H * 0.74, W * 0.4, 8);
    }
  } });
  let backMat = M.paper({ color: paper });
  if (backSide) { const bc = businessCard({ w, front: backSide }); backMat = bc.material[4]; }
  return sheet({ w, h, t: 0.55, face: surfMat(tex, { bumpScale: 2.5 }), back: backMat });
}
export function envelope({ w = 110, open = 0 }) {
  const h = w * 0.62;
  const g = new THREE.Group();
  const tex = surface({ w: 1100, h: 682, draw: (c, W, H, layer) => {
    if (layer === 'ink') { drawMono(c, W * 0.5, H * 0.66, H * 0.2, 7); return; }
    // flap crease lines (very faint)
    c.globalAlpha = 0.12; c.lineWidth = 3; c.strokeStyle = 'rgba(60,58,55,1)';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(W * 0.5, H * 0.52); c.lineTo(W, 0); c.stroke();
    c.beginPath(); c.moveTo(0, H); c.lineTo(W * 0.42, H * 0.47); c.moveTo(W, H); c.lineTo(W * 0.58, H * 0.47); c.stroke();
  } });
  g.add(sheet({ w, h, t: 1.4, face: surfMat(tex, { bumpScale: 1.5 }) }));
  if (open > 0) {
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, -h * 0.52); s.closePath();
    const flap = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false }), M.paper());
    const pivot = new THREE.Group(); pivot.position.set(0, h / 2, 0.7);
    flap.rotation.x = 0; pivot.add(flap); pivot.rotation.x = -Math.PI + open; // open in radians from closed
    g.add(pivot);
  }
  return g;
}
export function screenTex({ w, h, kind = 'mono', island = true, landscape = false, rr = 0.12, bzf = 0.035 }) {
  return surface({ w, h, paper: '#f2f1ee', rough: 0.08, foilRough: 0.12, draw: (c, W, H, layer) => {
    if (layer === 'ink') {
      if (kind === 'mono') drawMono(c, W * 0.5, H * 0.47, Math.min(W, H) * 0.26, Math.min(W, H) * 0.012);
      if (kind === 'sig') drawSignature(c, W * 0.5, H * 0.46, Math.min(W, H) * 0.2, Math.min(W, H) * 0.007);
      return;
    }
    // soft pearl gradient across the glass
    const gr = c.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.55, 'rgba(236,234,230,0.5)'); gr.addColorStop(1, 'rgba(222,220,216,0.7)');
    c.globalAlpha = 1; c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(40,40,40,0.9)';
    const bz = Math.min(W, H) * bzf;
    // bezel ring
    c.lineWidth = bz; c.strokeStyle = 'rgba(52,52,52,0.95)';
    roundRect(c, bz / 2, bz / 2, W - bz, H - bz, Math.min(W, H) * rr); c.stroke();
    if (island) { c.fillStyle = 'rgba(25,25,25,1)'; const iw = (landscape ? H : W) * 0.26, ih = (landscape ? H : W) * 0.07; roundRect(c, W / 2 - iw / 2, H * 0.03, iw, ih, ih / 2); c.fill(); }
    if (kind.startsWith('site')) { drawSite(c, W, H, kind, bz); return; }
    if (kind === 'brand') {
      c.save(); c.strokeStyle = 'rgba(40,40,40,0.85)'; drawSignature(c, W * 0.24, H * 0.2, H * 0.09, Math.max(1.5, H * 0.004)); c.restore();
      c.save(); c.strokeStyle = 'rgba(30,30,30,0.9)'; drawMono(c, W * 0.25, H * 0.56, H * 0.34, Math.max(2, H * 0.008)); c.restore();
      const sw = ['#111111', '#5f5d5a', '#d8d2c6', '#f5f0e8'];
      sw.forEach((k, i) => { c.fillStyle = k; c.fillRect(W * (0.52 + i * 0.105), H * 0.3, W * 0.09, H * 0.2); c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 2; c.strokeRect(W * (0.52 + i * 0.105), H * 0.3, W * 0.09, H * 0.2); });
      c.fillStyle = 'rgba(28,27,26,0.88)'; c.font = `300 ${Math.round(H * 0.2)}px "Mona Sans"`; c.fillText('Aa', W * 0.52, H * 0.8);
      c.fillStyle = 'rgba(60,58,55,0.35)'; for (let i = 0; i < 3; i++) c.fillRect(W * 0.72, H * (0.64 + i * 0.06), W * 0.18, H * 0.018);
      return;
    }
    if (kind === 'ui') {
      c.save(); c.strokeStyle = 'rgba(40,40,40,0.8)'; drawSignature(c, W * 0.16, H * 0.1, H * 0.06, Math.max(1.5, H * 0.003)); c.restore();
      c.fillStyle = 'rgba(28,27,26,0.85)'; c.font = `300 ${Math.round(H * 0.12)}px "Mona Sans"`; c.fillText('WEB', W * 0.08, H * 0.36); c.fillText('DESIGN &', W * 0.13, H * 0.47);
      c.font = `300 ${Math.round(H * 0.1)}px "Mona Sans"`; c.fillText('$150', W * 0.62, H * 0.4);
      c.fillStyle = 'rgba(30,30,30,0.9)'; roundRect(c, W * 0.62, H * 0.47, W * 0.2, H * 0.07, H * 0.035); c.fill();
      const cw = W * 0.19; for (let i = 0; i < 4; i++) { const g2 = c.createLinearGradient(0, H * 0.62, 0, H * 0.86); g2.addColorStop(0, ['#6f6a62', '#3e4a4f', '#22303a', '#2a2a2a'][i]); g2.addColorStop(1, ['#4a463f', '#1f272b', '#121a20', '#111'][i]); c.fillStyle = g2; c.fillRect(W * 0.08 + i * (cw + W * 0.025), H * 0.62, cw, H * 0.24); }
      return;
      c.fillStyle = 'rgba(60,58,55,0.35)';
      c.fillRect(W * 0.08, H * 0.08, W * 0.12, H * 0.02); c.fillRect(W * 0.7, H * 0.08, W * 0.22, H * 0.02);
      c.fillStyle = 'rgba(60,58,55,0.55)'; c.fillRect(W * 0.08, H * 0.3, W * 0.42, H * 0.06); c.fillRect(W * 0.08, H * 0.39, W * 0.3, H * 0.06);
      c.fillStyle = 'rgba(60,58,55,0.3)'; for (let i = 0; i < 3; i++) c.fillRect(W * 0.08, H * (0.52 + i * 0.04), W * 0.36, H * 0.015);
      c.fillStyle = 'rgba(30,30,30,0.85)'; roundRect(c, W * 0.08, H * 0.7, W * 0.16, H * 0.07, H * 0.035); c.fill();
    }
  } });
}
export function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
// slab with rounded corners in plan, bevelled edges, textured front cap (uv normalised)
export function capSlab({ w, h, d, r, bevel, faceMat, sideMat, backMat }) {
  const g = new THREE.ExtrudeGeometry(roundedRectShape(w - bevel * 2, h - bevel * 2, Math.max(0.1, r - bevel)), { depth: d - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 24 });
  g.translate(0, 0, -(d - bevel * 2) / 2);
  // normalise cap uvs
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
  // split caps: group 0 = caps (front+back). Make front use faceMat via a separate thin plane instead for clarity
  const mesh = new THREE.Mesh(g, [backMat ?? sideMat, sideMat]);
  const grp = new THREE.Group(); grp.add(mesh);
  if (faceMat) {
    const pg = new THREE.ShapeGeometry(roundedRectShape(w - bevel * 2.2, h - bevel * 2.2, Math.max(0.1, r - bevel * 1.1)), 24);
    const p2 = pg.attributes.position, u2 = pg.attributes.uv;
    for (let i = 0; i < u2.count; i++) u2.setXY(i, (p2.getX(i) + w / 2) / w, (p2.getY(i) + h / 2) / h);
    const face = new THREE.Mesh(pg, faceMat); face.position.z = d / 2 + 0.25; face.userData.noReceive = true; grp.add(face);
  }
  return grp;
}
export let SCREEN_GLOW = 0.55;
export function setScreenGlow(v) { SCREEN_GLOW = v; }
export function screenMat(tex) {
  return new THREE.MeshPhysicalMaterial({ color: '#cfcfcf', roughness: 1, metalness: 1, ...tex, bumpScale: 0, clearcoat: 1, clearcoatRoughness: 0.03,
    emissive: '#ffffff', emissiveMap: tex.map, emissiveIntensity: SCREEN_GLOW });
}
export function phone({ h = 150, kind = 'mono' }) {
  const w = h * 0.488, d = h * 0.052;
  const tex = screenTex({ w: 700, h: 1434, kind });
  const face = screenMat(tex);
  return capSlab({ w, h, d, r: w * 0.17, bevel: d * 0.32, faceMat: face, sideMat: M.chrome({ roughness: 0.2, color: '#dcdcdc' }), backMat: M.lacquer() });
}
export function tablet({ w = 220, kind = 'ui' }) {
  const h = w * 0.7, d = w * 0.03;
  const tex = screenTex({ w: 1600, h: 1120, kind, island: false, landscape: true, rr: 0.07, bzf: 0.03 });
  const face = screenMat(tex);
  return capSlab({ w, h, d, r: w * 0.05, bevel: d * 0.3, faceMat: face, sideMat: M.satinMetal(), backMat: M.satinMetal() });
}
export function laptop({ w = 260, open = 1.85, kind = 'sig' }) {
  const g = new THREE.Group();
  const dD = w * 0.68, t = w * 0.022;
  const base = capSlab({ w, h: dD, d: t, r: w * 0.03, bevel: t * 0.35, sideMat: M.satinMetal({ color: '#ecebe9' }), backMat: M.satinMetal({ color: '#ecebe9' }),
    faceMat: surfMat(surface({ w: 1300, h: 884, paper: '#ecebe8', rough: 0.4, foil: false, printColor: 'rgba(120,118,114,0.6)', draw: (c, W, H, layer) => {
      if (layer === 'ink') return;
      const kx = W * 0.09, ky = H * 0.08, kw = W * 0.82, kh = H * 0.5;
      c.fillStyle = 'rgba(200,198,194,1)'; roundRect(c, kx, ky, kw, kh, 10); c.fill();
      c.fillStyle = 'rgba(246,245,242,1)';
      const cols = 14, rows = 6, gx = kw / cols, gy = kh / rows;
      for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { roundRect(c, kx + k * gx + 4, ky + r * gy + 4, gx - 8, gy - 8, 6); c.fill(); }
      c.fillStyle = 'rgba(222,220,216,1)'; roundRect(c, W * 0.34, H * 0.63, W * 0.32, H * 0.3, 14); c.fill();
    } }), { metalness: 0.6, roughness: 0.5 }) });
  base.rotation.x = -Math.PI / 2; g.add(base);
  const lidH = dD * 0.98;
  const tex = screenTex({ w: 1600, h: 1040, kind, island: false, landscape: true, rr: 0.03, bzf: 0.028 });
  const screen = screenMat(tex);
  const lid = capSlab({ w, h: lidH, d: t * 0.6, r: w * 0.03, bevel: t * 0.2, faceMat: screen, sideMat: M.satinMetal({ color: '#ecebe9' }), backMat: M.satinMetal({ color: '#ecebe9' }) });
  const hinge = new THREE.Group(); hinge.position.set(0, t / 2, -dD / 2);
  lid.position.set(0, lidH / 2, 0); hinge.add(lid); hinge.rotation.x = -(open - Math.PI / 2) ; // open angle from base
  g.add(hinge);
  return g;
}
export function cubeBox({ s = 80, mark = 'mono', mat = 'lacquer' }) {
  const tex = surface({ w: 800, h: 800, paper: '#fbfaf8', rough: 0.6, draw: (c, W, H, layer) => { if (layer === 'ink') drawMono(c, W / 2, H / 2, H * 0.36, 10); } });
  const front = surfMat(tex, { clearcoat: 0.4, clearcoatRoughness: 0.3, bumpScale: 2 });
  const side = mat === 'lacquer' ? M.lacquer({ roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.3, color: '#fbfaf8' }) : M.porcelain();
  const g = new RoundedBoxGeometry(s, s, s, 6, s * 0.035);
  return new THREE.Mesh(g, [side, side, side, side, front, side]);
}
export function pen({ L = 150 }) {
  const g = new THREE.Group();
  const r = L * 0.042;
  const prof = [[0, 0], [r * 0.12, 0.004 * L], [r * 0.32, 0.04 * L], [r * 0.55, 0.075 * L], [r * 0.7, 0.1 * L], [r * 0.78, 0.13 * L], [r * 0.95, 0.2 * L], [r, 0.5 * L], [r * 1.02, 0.53 * L], [r * 1.04, 0.95 * L], [r * 0.9, 0.985 * L], [r * 0.5, 1.0 * L], [0, 1.0 * L]];
  const pts = prof.map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), M.lacquer({ color: '#f7f6f3', roughness: 0.18 }));
  g.add(body);
  // chrome tip + band + clip
  const tip = new THREE.Mesh(new THREE.LatheGeometry(prof.slice(0, 5).map(([x, y]) => new THREE.Vector2(x * 1.01, y)), 48), M.chrome());
  g.add(tip);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.06, r * 1.06, L * 0.035, 64), M.chrome());
  band.position.y = L * 0.515; g.add(band);
  const clipS = new THREE.Shape(); clipS.moveTo(0, 0); clipS.lineTo(r * 0.5, 0); clipS.lineTo(r * 0.36, L * 0.34); clipS.lineTo(0, L * 0.36); clipS.closePath();
  const clip = new THREE.Mesh(new THREE.ExtrudeGeometry(clipS, { depth: r * 0.45, bevelEnabled: true, bevelThickness: r * 0.08, bevelSize: r * 0.08, bevelSegments: 3 }), M.chrome());
  clip.rotation.y = Math.PI / 2; clip.position.set(-r * 0.22, L * 0.6, r * 1.02); clip.rotation.z = 0; g.add(clip);
  const capTop = new THREE.Mesh(new THREE.SphereGeometry(r * 0.55, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.chrome());
  capTop.position.y = L * 0.995; g.add(capTop);
  return g;
}
// ribbon along a curve; width W; twist(t) radians; thickness tk
export function ribbon({ points, W = 40, twist = () => 0, tk = 0.8, segs = 400, mat, closed = false, up = new THREE.Vector3(0, 0, 1) }) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), closed, 'centripetal');
  const frames = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs; const P = curve.getPointAt(t); const T = curve.getTangentAt(t);
    let N = new THREE.Vector3().crossVectors(T, up); if (N.lengthSq() < 1e-6) N.set(1, 0, 0); N.normalize();
    N.applyAxisAngle(T, twist(t, P));
    const B = new THREE.Vector3().crossVectors(N, T).normalize();
    frames.push({ P, N, B });
  }
  const pos = [], idx = [], uv = [];
  for (let i = 0; i <= segs; i++) {
    const { P, N, B } = frames[i];
    for (const [s, o] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const v = P.clone().addScaledVector(N, s * W / 2).addScaledVector(B, o * tk / 2);
      pos.push(v.x, v.y, v.z); uv.push(i / segs, (s + 1) / 2);
    }
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 4, b = (i + 1) * 4;
    idx.push(a, b, a + 1, a + 1, b, b + 1); // top
    idx.push(a + 2, a + 3, b + 2, a + 3, b + 3, b + 2); // bottom
    idx.push(a, a + 2, b, a + 2, b + 2, b); // edge -
    idx.push(a + 1, b + 1, a + 3, a + 3, b + 1, b + 3); // edge +
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, mat ?? M.satin());
}
export function plinth({ w, h, d, r = 1.5, mat }) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat ?? M.plaster());
  return m;
}
export function wire({ from, to, r = 0.5 }) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const L = a.distanceTo(b);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 8), M.chrome({ roughness: 0.3 }));
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}

// ---------- placement helper: screen px -> world at z ----------
// camera is set so that the wall plane z=0 maps 1 world unit = 1 CSS px.
export function sx(x) { return x - VW / 2; }
export function sy(y) { return VH / 2 - y; }

// ---------- renderer ----------
export async function renderPlate(build, opts = {}) {
  const {
    scale = 2, passes = 96, fov = 26, camOffset = [0, 0], keyDir = [0.55, 0.62, 0.56], keySpread = 0.14,
    keyShadow = 0.3, aoShadow = 0.22, envIntensity = 0.35, keyIntensity = 2.6, domeIntensity = 0.9,
    exposure = 0.9, floorY = null, reflect = 0, reflectFade = 60, wall = true, domeHemi = 'front',
    shadowBox = null, mode = 'objects', ortho = false, floorDepth = 3000,
  } = opts;
  // frame = [x, y, w, h] in screen px: render only that window of the 1440x900 screen (same camera)
  const FRm = opts.frame ?? [0, 0, VW, VH];
  const W = Math.round(FRm[2] * scale), H = Math.round(FRm[3] * scale);
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  document.body.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.autoClear = false; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = envIntensity;

  const D = opts.D ?? (VH / 2) / Math.tan(THREE.MathUtils.degToRad(fov / 2));
  // Off-axis (shift-lens) camera: the wall plane z=0 always maps 1 unit = 1 CSS px with the
  // screen centre at world (0,0); the eye can sit anywhere (eye = screen px of the eye point).
  const eye = opts.eye ?? [VW / 2, VH / 2];
  const ex = sx(eye[0]), ey = sy(eye[1]);
  const camera = new THREE.PerspectiveCamera(fov, VW / VH, 10, D * 6);
  camera.position.set(ex, ey, D); camera.lookAt(ex, ey, 0);
  let jitter = [0, 0];
  camera.updateProjectionMatrix = function () {
    const n = this.near, f = this.far, k = n / D;
    const jx = jitter[0] / scale, jy = jitter[1] / scale;
    const l = (FRm[0] - VW / 2 - ex + jx) * k, r = (FRm[0] + FRm[2] - VW / 2 - ex + jx) * k, t = (VH / 2 - FRm[1] - ey - jy) * k, b = (VH / 2 - FRm[1] - FRm[3] - ey - jy) * k;
    this.projectionMatrix.makePerspective(l, r, t, b, n, f);
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
  };
  camera.updateProjectionMatrix();
  const world = new THREE.Group(); scene.add(world);
  const ctx = { scene, world, camera, THREE, D };
  await build(ctx);
  world.traverse(o => { if (o.isMesh) { o.castShadow = !o.userData.noCast; o.receiveShadow = !o.userData.noReceive; } });

  // bounds for shadow cameras
  const box = shadowBox ? new THREE.Box3(new THREE.Vector3(...shadowBox[0]), new THREE.Vector3(...shadowBox[1])) : new THREE.Box3().setFromObject(world);
  const center = box.getCenter(new THREE.Vector3()); const rad = box.getSize(new THREE.Vector3()).length() * 0.5 + 40;

  // catchers
  const catchers = [];
  // optional art-directed fades: [x0, x1, yStart, yEnd] in screen px -> shadow fades to 0 between yStart and yEnd
  const FR = (opts.wallFades ?? []).map(([x0, x1, y0, y1]) => new THREE.Vector4(sx(x0), sx(x1), sy(y0), sy(y1)));
  while (FR.length && FR.length < 4) FR.push(new THREE.Vector4(1e6, 1e6 + 1, 0, -1));
  const mkCatcher = (geom, pos, rot) => {
    const mat = new THREE.ShadowMaterial({ color: opts.shadowColor ?? '#2b2a28', opacity: 0.3, transparent: true, depthWrite: false });
    if (FR.length) mat.onBeforeCompile = (sh) => {
      sh.uniforms.fadeR = { value: FR };
      sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'varying vec3 vWP; uniform vec4 fadeR[4];\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>',
        'float ff = 1.0; for (int i = 0; i < 4; i++) { vec4 r = fadeR[i]; float xw = smoothstep(r.x, r.x + 24.0, vWP.x) * (1.0 - smoothstep(r.y - 24.0, r.y, vWP.x)); ff *= mix(1.0, smoothstep(r.w, r.z, vWP.y), xw); }\n gl_FragColor.a *= ff;\n#include <tonemapping_fragment>');
    };
    const m = new THREE.Mesh(geom, mat);
    m.position.copy(pos); if (rot) m.rotation.set(...rot); m.receiveShadow = true; m.renderOrder = 10; scene.add(m); catchers.push(m); return m;
  };
  if (mode === 'relief') {
    const plasterOf = (m) => new THREE.MeshPhysicalMaterial({ color: '#f4f1ec', roughness: 0.93, metalness: 0, bumpMap: m.bumpMap ?? null, bumpScale: (m.bumpScale ?? 1) * (opts.reliefBump ?? 1) });
    world.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(plasterOf) : plasterOf(o.material); });
    const wallM = new THREE.Mesh(new THREE.PlaneGeometry(VW * 4, VH * 4), new THREE.MeshPhysicalMaterial({ color: '#f4f1ec', roughness: 0.93 }));
    wallM.receiveShadow = true; scene.add(wallM);
  }
  const ef = opts.extraFloors ?? [];
  if (wall && mode === 'objects') {
    if (ef.length) {
      for (const [fy, x0, x1] of ef) { const top = VH / 2 + 400, bot = sy(fy); mkCatcher(new THREE.PlaneGeometry(x1 - x0 + 120, top - bot), new THREE.Vector3(sx((x0 + x1) / 2), (top + bot) / 2, -0.5)); }
    } else if (floorY !== null) {
      const top = VH / 2 + 600; mkCatcher(new THREE.PlaneGeometry(VW * 4, top - floorY), new THREE.Vector3(0, (top + floorY) / 2, -0.5));
    } else mkCatcher(new THREE.PlaneGeometry(VW * 4, VH * 4), new THREE.Vector3(0, 0, -0.5));
  }
  let fader = null, mirror = null;
  for (const [fy, x0, x1, dep = 140] of (opts.extraFloors ?? [])) mkCatcher(new THREE.PlaneGeometry(x1 - x0 + 80, dep), new THREE.Vector3(sx((x0 + x1) / 2), sy(fy) + 0.05, dep / 2 - 0.5), [-Math.PI / 2, 0, 0]);
  if (floorY !== null) {
    mkCatcher(new THREE.PlaneGeometry(VW * 4, floorDepth), new THREE.Vector3(0, floorY + 0.05, floorDepth / 2 - 0.5), [-Math.PI / 2, 0, 0]);
    if (reflect > 0) {
      mirror = world.clone(true);
      mirror.scale.y = -1; mirror.position.y = 2 * floorY;
      const matCache = new Map();
      const fadeMat = (m) => {
        if (matCache.has(m)) return matCache.get(m);
        const c = m.clone();
        c.transparent = true; c.depthWrite = true;
        c.blending = THREE.CustomBlending; c.blendSrc = THREE.OneFactor; c.blendDst = THREE.OneMinusSrcAlphaFactor;
        c.blendSrcAlpha = THREE.OneFactor; c.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
        c.onBeforeCompile = (sh) => {
          sh.uniforms.floorY = { value: floorY }; sh.uniforms.rk = { value: reflect }; sh.uniforms.rfade = { value: reflectFade };
          sh.vertexShader = 'varying float vMirY;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vMirY = (modelMatrix * vec4(transformed, 1.0)).y;');
          sh.fragmentShader = 'varying float vMirY; uniform float floorY; uniform float rk; uniform float rfade;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor *= rk * exp(-max(0.0, floorY - vMirY) / rfade);');
        };
        c.customProgramCacheKey = () => 'mirror' + reflect + reflectFade;
        matCache.set(m, c); return c;
      };
      mirror.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.material = Array.isArray(o.material) ? o.material.map(fadeMat) : fadeMat(o.material); } });
      scene.add(mirror);
    }
  }

  // lights
  const key = new THREE.DirectionalLight(0xffffff, keyIntensity * 2);
  const dome = new THREE.DirectionalLight(0xffffff, domeIntensity * 2);
  for (const L of [key, dome]) {
    L.castShadow = true; L.shadow.mapSize.set(4096, 4096);
    const c = L.shadow.camera; c.left = -rad; c.right = rad; c.top = rad; c.bottom = -rad; c.near = 1; c.far = rad * 6;
    L.shadow.bias = -0.0002; L.shadow.normalBias = 0.6;
    L.target.position.copy(center); scene.add(L); scene.add(L.target);
  }
  const kd = new THREE.Vector3(...keyDir).normalize();
  const fill = new THREE.DirectionalLight(0xffffff, opts.fillIntensity ?? 0.55);
  fill.position.copy(center).add(new THREE.Vector3(...(opts.fillDir ?? [-0.25, 0.2, 1])).normalize().multiplyScalar(rad * 3));
  fill.target.position.copy(center); scene.add(fill); scene.add(fill.target);

  const rtOpts = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: true };
  const frame = new THREE.WebGLRenderTarget(W, H, rtOpts);
  const accum = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, format: THREE.RGBAFormat, depthBuffer: false });
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const addMat = new THREE.ShaderMaterial({ uniforms: { t: { value: frame.texture }, w: { value: 1 } }, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true,
    vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform float w; void main(){ gl_FragColor = texture2D(t,u)*w; }' });
  addMat.blendSrc = THREE.OneFactor; addMat.blendDst = THREE.OneFactor; addMat.blending = THREE.CustomBlending; addMat.blendSrcAlpha = THREE.OneFactor; addMat.blendDstAlpha = THREE.OneFactor;
  const quadScene = new THREE.Scene(); const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), addMat); quadScene.add(quad);

  renderer.setRenderTarget(accum); renderer.setClearColor(0x000000, 0); renderer.clear();
  const rand = mulberry(7);
  const t0 = performance.now();
  for (let i = 0; i < passes; i++) {
    const isKey = i % 2 === 0;
    // AA jitter
    const jx = rand() - 0.5, jy = rand() - 0.5;
    jitter = [jx, jy]; camera.updateProjectionMatrix();
    // key: jitter within a cone
    const kj = kd.clone().add(new THREE.Vector3((rand() - 0.5) * 2 * keySpread, (rand() - 0.5) * 2 * keySpread, (rand() - 0.5) * 2 * keySpread)).normalize();
    key.position.copy(center).addScaledVector(kj, rad * 3);
    // dome: cosine-weighted hemisphere about the sky axis (front of wall, tilted up)
    const axis = domeHemi === 'up' ? new THREE.Vector3(0, 1, 0.7).normalize() : new THREE.Vector3(0, 0.45, 1).normalize();
    const r1 = rand(), r2 = rand(); const rr = Math.sqrt(r1), ph = 2 * Math.PI * r2;
    const tA = new THREE.Vector3(1, 0, 0), tB = new THREE.Vector3().crossVectors(axis, tA).normalize();
    const tC = new THREE.Vector3().crossVectors(tB, axis).normalize();
    let dv = axis.clone().multiplyScalar(Math.sqrt(1 - r1)).addScaledVector(tC, rr * Math.cos(ph)).addScaledVector(tB, rr * Math.sin(ph));
    if (dv.z < (opts.domeMinZ ?? 0.3)) dv.z = (opts.domeMinZ ?? 0.3);
    if (opts.domeMinX !== undefined && dv.x < opts.domeMinX) dv.x = opts.domeMinX; dv.normalize();
    dome.position.copy(center).addScaledVector(dv, rad * 3);
    key.visible = isKey; dome.visible = !isKey;
    for (const c of catchers) c.material.opacity = Math.min(1, (isKey ? keyShadow : aoShadow) * 2);
    renderer.setRenderTarget(frame); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(scene, camera);
    addMat.uniforms.w.value = 1 / passes;
    renderer.setRenderTarget(accum); renderer.render(quadScene, quadCam);
  }
  const elapsed = performance.now() - t0;
  // final: tonemap (Khronos PBR neutral) + sRGB, premultiplied out
  const refUV = opts.refPx ? [opts.refPx[0] / VW, 1 - opts.refPx[1] / VH] : [0.02, 0.5];
  const outMat = new THREE.ShaderMaterial({ uniforms: { t: { value: accum.texture }, exposure: { value: exposure }, relief: { value: mode === 'relief' ? 1 : 0 }, refUV: { value: new THREE.Vector2(...refUV) }, gD: { value: opts.gainDark ?? 1 }, gL: { value: opts.gainLight ?? 12 } }, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float exposure;
      vec3 neutral(vec3 color){ const float startCompression = 0.8 - 0.04; const float desaturation = 0.15;
        float x = min(color.r, min(color.g, color.b)); float offset = x < 0.08 ? x - 6.25 * x * x : 0.04; color -= offset;
        float peak = max(color.r, max(color.g, color.b)); if (peak < startCompression) return color;
        float d = 1. - startCompression; float newPeak = 1. - d * d / (peak + d - startCompression); color *= newPeak / peak;
        float g = 1. - 1. / (desaturation * (peak - newPeak) + 1.); return mix(color, vec3(newPeak), g); }
      vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(c, vec3(1./2.4)) - 0.055, step(0.0031308, c)); }
      uniform float relief; uniform vec2 refUV; uniform float gD; uniform float gL;
      void main(){
        if (relief > 0.5) { vec3 ref = texture2D(t, refUV).rgb; float l0 = dot(ref, vec3(0.2126,0.7152,0.0722)); float l = dot(texture2D(t,u).rgb, vec3(0.2126,0.7152,0.0722));
          float r = l / max(l0, 1e-4); if (r < 1.0) { float al = clamp((1.0 - r) * gD, 0., 1.); gl_FragColor = vec4(0.17*al, 0.165*al, 0.157*al, al); } else { float al = clamp((r - 1.0) * gL, 0., 1.); gl_FragColor = vec4(al, al, al, al); } return; }
        vec4 a = texture2D(t,u); float al = clamp(a.a,0.,1.); vec3 c = al > 0.0001 ? a.rgb/a.a : vec3(0.); c = srgb(clamp(neutral(c*exposure),0.,1.)); gl_FragColor = vec4(c*al, al); }` });
  quad.material = outMat;
  renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(quadScene, quadCam);
  const url = canvas.toDataURL('image/png');
  return { url, elapsed, passes };
}

function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- identity-system extras ----------
export function swatchChip({ w = 40, color = '#111', label = true }) {
  const h = w * 1.35;
  const tex = surface({ w: 400, h: 540, foil: false, draw: (c, W, H, layer) => {
    if (layer === 'ink') return;
    c.globalAlpha = 1; c.fillStyle = color; c.fillRect(0, 0, W, H * 0.72);
    if (label) { c.fillStyle = 'rgba(60,58,55,0.5)'; c.fillRect(W * 0.1, H * 0.8, W * 0.45, 12); c.fillRect(W * 0.1, H * 0.87, W * 0.3, 9); }
  } });
  return sheet({ w, h, t: 0.7, face: surfMat(tex, { roughness: 0.85, bumpScale: 0 }) });
}
export function typeCard({ w = 90, text = 'Aa' }) {
  const h = w * 1.3;
  const tex = surface({ w: 600, h: 780, foil: false, printColor: 'rgba(28,27,26,0.92)', draw: (c, W, H, layer) => {
    if (layer === 'ink') return;
    c.font = `300 ${Math.round(H * 0.36)}px "Mona Sans"`; c.textBaseline = 'alphabetic'; c.fillText(text, W * 0.1, H * 0.48);
    c.globalAlpha = 0.45; c.font = `400 ${Math.round(H * 0.035)}px Geist`; c.fillText('MONA SANS  ·  GEIST', W * 0.1, H * 0.62);
    c.globalAlpha = 0.3; for (let i = 0; i < 5; i++) c.fillRect(W * 0.1, H * (0.7 + i * 0.045), W * (i === 4 ? 0.4 : 0.8), 5);
  } });
  return sheet({ w, h, t: 0.8, face: surfMat(tex, { roughness: 0.85, bumpScale: 0.6 }) });
}
const PANEL_ART = {
  mark: (c, W, H, layer) => { if (layer === 'ink') drawMono(c, W / 2, H * 0.46, H * 0.3, 9); },
  sig: (c, W, H, layer) => { if (layer === 'ink') drawSignature(c, W / 2, H * 0.45, H * 0.16, 5); },
  type: (c, W, H, layer) => { if (layer === 'ink') return; c.fillStyle = 'rgba(28,27,26,0.9)'; c.font = `300 ${Math.round(H * 0.3)}px "Mona Sans"`; c.fillText('Aa', W * 0.12, H * 0.45); c.globalAlpha = 0.4; c.font = `400 ${Math.round(H * 0.03)}px Geist`; c.fillText('MONA SANS / GEIST', W * 0.12, H * 0.56); for (let i = 0; i < 4; i++) c.fillRect(W * 0.12, H * (0.66 + i * 0.05), W * 0.72, 4); },
  swatch: (c, W, H, layer) => { if (layer === 'ink') return; const cols = ['#111111', '#5f5d5a', '#d8d2c6', '#f5f0e8']; cols.forEach((k, i) => { c.globalAlpha = 1; c.fillStyle = k; c.fillRect(W * 0.12, H * (0.12 + i * 0.19), W * 0.76, H * 0.15); if (k === '#f5f0e8') { c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 2; c.strokeRect(W * 0.12, H * (0.12 + i * 0.19), W * 0.76, H * 0.15); } }); },
  grid: (c, W, H, layer) => { if (layer !== 'ink') return; for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) drawMono(c, W * (0.22 + k * 0.28), H * (0.16 + r * 0.22), H * 0.11, 4); },
  words: (c, W, H, layer) => { if (layer === 'ink') return; c.fillStyle = 'rgba(28,27,26,0.85)'; c.font = `300 ${Math.round(H * 0.075)}px "Mona Sans"`; ['WEB', 'DESIGN &', 'DEVELOP-', 'MENT'].forEach((t, i) => c.fillText(t, W * 0.12, H * (0.25 + i * 0.09))); c.globalAlpha = 0.35; for (let i = 0; i < 5; i++) c.fillRect(W * 0.12, H * (0.66 + i * 0.045), W * 0.7, 4); },
  card: (c, W, H, layer) => { if (layer === 'ink') { drawMono(c, W * 0.5, H * 0.33, H * 0.1, 5); return; } c.globalAlpha = 0.4; c.fillRect(W * 0.3, H * 0.52, W * 0.4, 7); c.fillRect(W * 0.35, H * 0.57, W * 0.3, 5); c.globalAlpha = 0.25; for (let i = 0; i < 3; i++) c.fillRect(W * 0.22, H * (0.72 + i * 0.04), W * 0.56, 4); },
  blank: () => {},
};
export function concertina({ panels, pw = 90, ph = 130, theta = 32, t = 1.1, startBack = true }) {
  const g = new THREE.Group();
  const th = THREE.MathUtils.degToRad(theta);
  let P = new THREE.Vector3(0, 0, 0);
  panels.forEach((name, i) => {
    const a = (i % 2 === 0) === startBack ? -th : th;
    const d = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
    const tex = surface({ w: 600, h: Math.round(600 * ph / pw), draw: PANEL_ART[name] ?? PANEL_ART.blank });
    const m = sheet({ w: pw, h: ph, t, face: surfMat(tex, { bumpScale: 1.6 }) });
    m.position.copy(P).addScaledVector(d, pw / 2); m.position.y = ph / 2; m.rotation.y = a;
    g.add(m); P = P.clone().addScaledVector(d, pw);
  });
  g.userData.span = P.x;
  return g;
}

// ---------- responsive brand-guidelines site: one system, three breakpoints ----------
export const INK = '#1a1918', MID = '#5f5d5a', SAND = '#d8d2c6', PAGE = '#f7f3ec', TILE = '#efe9df';
export function txt(c, s, x, y, size, { w = 400, fam = 'Geist', col = INK, ls = 0, align = 'left' } = {}) {
  c.save(); c.fillStyle = col; c.font = `${w} ${Math.round(size)}px "${fam}"`; c.letterSpacing = `${ls}px`; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); c.restore();
}
function darkTile(c, x, y, w, h, r) {
  const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#2a2927'); g.addColorStop(1, '#121211');
  c.fillStyle = g; roundRect(c, x, y, w, h, r); c.fill();
  c.save(); c.strokeStyle = '#dedcd7'; drawMono(c, x + w * 0.5, y + h * 0.5, h * 0.5, Math.max(2, h * 0.018)); c.restore();
}
function swatches(c, x, y, w, h, gap, labels, ls) {
  const cols = [INK, MID, SAND, TILE], names = ['#1A1918', '#5F5D5A', '#D8D2C6', '#EFE9DF'];
  const sw = (w - gap * 3) / 4;
  cols.forEach((k, i) => { const xx = x + i * (sw + gap); c.fillStyle = k; roundRect(c, xx, y, sw, h, Math.min(sw, h) * 0.08); c.fill();
    if (k === TILE) { c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 2; roundRect(c, xx, y, sw, h, Math.min(sw, h) * 0.08); c.stroke(); }
    if (labels) txt(c, names[i], xx, y + h + labels * 1.5, labels, { col: MID, w: 500, ls }); });
}
export function bars(c, x, y, ws, h, step) { c.fillStyle = 'rgba(60,58,55,0.28)'; ws.forEach((w, i) => { roundRect(c, x, y + i * step, w, h, h / 2); c.fill(); }); }
export function pill(c, x, y, w, h, label, size) { c.fillStyle = INK; roundRect(c, x, y, w, h, h / 2); c.fill(); txt(c, label, x + w / 2, y + h * 0.5 + size * 0.36, size, { col: '#f7f3ec', w: 500, align: 'center' }); }
export function burger(c, x, y, w, lw) { c.fillStyle = INK; roundRect(c, x, y, w, lw, lw / 2); c.fill(); roundRect(c, x + w * 0.35, y + lw * 3.2, w * 0.65, lw, lw / 2); c.fill(); }
// Other scene sets (tiers.js) add their own screen layouts here; draw(c, X, Y, cw, ch)
// paints inside the screen, with X/Y mapping 0..1 across it.
const SITES = {};
const PHONE_SITES = new Set(['sitePhone']);
export function registerSite(kind, draw, { phone = false } = {}) {
  SITES[kind] = draw;
  if (phone) PHONE_SITES.add(kind);
}
function drawSite(c, W, H, kind, bz) {
  const x0 = bz, y0 = bz, cw = W - 2 * bz, ch = H - 2 * bz;
  c.save(); roundRect(c, x0, y0, cw, ch, Math.min(W, H) * (PHONE_SITES.has(kind) ? 0.1 : 0.02)); c.clip();
  c.fillStyle = PAGE; c.fillRect(0, 0, W, H);
  const X = (f) => x0 + cw * f, Y = (f) => y0 + ch * f;
  c.strokeStyle = INK;
  if (SITES[kind]) {
    SITES[kind](c, X, Y, cw, ch);
  } else if (kind === 'siteDesk') {
    drawSignature(c, X(0.115), Y(0.085), ch * 0.06, 6);
    { c.save(); c.font = `450 ${Math.round(ch * 0.027)}px "Geist"`; let nx = X(0.42); for (const t of ['Identity', 'Typography', 'Colour', 'Usage']) { txt(c, t, nx, Y(0.098), ch * 0.027, { col: MID, w: 450 }); nx += c.measureText(t).width + cw * 0.035; } c.restore(); }
    pill(c, X(0.83), Y(0.06), cw * 0.11, ch * 0.058, 'Contact', ch * 0.025);
    c.fillStyle = 'rgba(60,58,55,0.16)'; c.fillRect(X(0.05), Y(0.155), cw * 0.9, 2);
    txt(c, 'BRAND GUIDELINES  ·  V1.0', X(0.07), Y(0.27), ch * 0.024, { col: MID, w: 500, ls: 4 });
    txt(c, 'Identity', X(0.065), Y(0.43), ch * 0.135, { fam: 'Mona Sans', w: 380 });
    txt(c, 'System', X(0.065), Y(0.575), ch * 0.135, { fam: 'Mona Sans', w: 380 });
    bars(c, X(0.07), Y(0.65), [cw * 0.3, cw * 0.27, cw * 0.2], ch * 0.013, ch * 0.04);
    pill(c, X(0.07), Y(0.8), cw * 0.17, ch * 0.07, 'View guidelines', ch * 0.026);
    txt(c, 'Download kit', X(0.265), Y(0.845), ch * 0.026, { col: MID, w: 450 });
    c.fillStyle = MID; c.fillRect(X(0.265), Y(0.855), cw * 0.075, 2);
    darkTile(c, X(0.52), Y(0.22), cw * 0.41, ch * 0.42, ch * 0.02);
    swatches(c, X(0.52), Y(0.69), cw * 0.41, ch * 0.13, cw * 0.012, ch * 0.02, 1);
  } else if (kind === 'siteTab') {
    drawSignature(c, X(0.11), Y(0.085), ch * 0.065, 7);
    burger(c, X(0.89), Y(0.07), cw * 0.04, ch * 0.009);
    c.fillStyle = 'rgba(60,58,55,0.16)'; c.fillRect(X(0.05), Y(0.155), cw * 0.9, 2);
    darkTile(c, X(0.05), Y(0.21), cw * 0.29, ch * 0.42, ch * 0.02);
    c.fillStyle = TILE; roundRect(c, X(0.355), Y(0.21), cw * 0.29, ch * 0.42, ch * 0.02); c.fill();
    txt(c, 'Aa', X(0.5), Y(0.5), ch * 0.2, { fam: 'Mona Sans', w: 360, align: 'center' });
    txt(c, 'Mona Sans  ·  Light', X(0.5), Y(0.585), ch * 0.026, { col: MID, w: 450, align: 'center' });
    c.fillStyle = SAND; roundRect(c, X(0.66), Y(0.21), cw * 0.29, ch * 0.42, ch * 0.02); c.fill();
    c.save(); c.strokeStyle = INK; drawSignature(c, X(0.805), Y(0.42), ch * 0.12, 3.4); c.restore();
    txt(c, 'Identity System', X(0.05), Y(0.76), ch * 0.075, { fam: 'Mona Sans', w: 380 });
    bars(c, X(0.05), Y(0.81), [cw * 0.3, cw * 0.24], ch * 0.014, ch * 0.045);
    swatches(c, X(0.55), Y(0.7), cw * 0.4, ch * 0.12, cw * 0.012, ch * 0.022, 1);
  } else if (kind === 'sitePhone') {
    txt(c, '9:41', X(0.1), Y(0.05), cw * 0.055, { w: 600 });
    c.fillStyle = INK; roundRect(c, X(0.8), Y(0.03), cw * 0.08, cw * 0.035, 4); c.fill();
    drawSignature(c, X(0.25), Y(0.105), ch * 0.034, 6);
    burger(c, X(0.8), Y(0.098), cw * 0.09, cw * 0.012);
    txt(c, 'BRAND GUIDELINES', X(0.08), Y(0.18), cw * 0.04, { col: MID, w: 500, ls: 3 });
    txt(c, 'Identity', X(0.075), Y(0.245), cw * 0.15, { fam: 'Mona Sans', w: 380 });
    txt(c, 'System', X(0.075), Y(0.31), cw * 0.15, { fam: 'Mona Sans', w: 380 });
    darkTile(c, X(0.08), Y(0.35), cw * 0.84, ch * 0.24, cw * 0.04);
    swatches(c, X(0.08), Y(0.62), cw * 0.84, ch * 0.055, cw * 0.02, 0, 0);
    bars(c, X(0.08), Y(0.72), [cw * 0.7, cw * 0.56, cw * 0.62], ch * 0.008, ch * 0.022);
    pill(c, X(0.08), Y(0.83), cw * 0.84, ch * 0.05, 'View guidelines', cw * 0.045);
  }
  if (PHONE_SITES.has(kind)) { c.fillStyle = 'rgba(25,25,25,1)'; const iw = W * 0.26, ih = W * 0.07; roundRect(c, W / 2 - iw / 2, H * 0.03, iw, ih, ih / 2); c.fill(); }
  // glass: a soft diagonal sheen from the sun side (upper right)
  const g = c.createLinearGradient(W * 0.62, 0, W * 0.3, H);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.38, 'rgba(255,255,255,0.0)'); g.addColorStop(0.46, 'rgba(255,255,255,0.13)'); g.addColorStop(0.6, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.restore();
}
export function shelf({ w, d, t = 7 }) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, t, d, 4, 1.4), new THREE.MeshPhysicalMaterial({ color: '#f8f6f2', roughness: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.4 }));
  return m;
}
