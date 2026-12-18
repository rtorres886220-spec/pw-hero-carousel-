// Prices-page tier scenes (src/assets/tiers/). All three share one ledge, camera
// and light, so they read as a set; what stands on the ledge grows from tier to
// tier. Each renders the same window (FRAME) of the 1440 x 900 screen.
import * as L from './lib.js';
import * as T from './tiers.js';
const { THREE, sx, sy } = L;
const R = THREE.MathUtils.degToRad;
function put(world, obj, x, y, z = 0, rx = 0, ry = 0, rz = 0) {
  obj.position.set(sx(x), sy(y), z);
  obj.rotation.set(R(rx), R(ry), R(rz), 'YXZ');
  world.add(obj); return obj;
}
function base(obj, h) { const g = new THREE.Group(); obj.position.y += h / 2; g.add(obj); return g; }
const FL = 300;                       // ledge top, screen px
const LEDGE = { x: 720, w: 340, d: 124, t: 7 };
export const FRAME = [520, 78, 400, 252];
const OPTS = { eye: [720, 40], keyDir: [0.42, 0.36, 0.83], domeHemi: 'up', domeMinZ: 0.5, domeMinX: -0.12,
  frame: FRAME, wallFades: [[440, 1000, 309, 328]] };
function ledge(world) {
  L.setScreenGlow(0.75);
  put(world, L.shelf({ w: LEDGE.w, d: LEDGE.d, t: LEDGE.t }), LEDGE.x, FL + LEDGE.t / 2, LEDGE.d / 2);
}
export const TIER_SCENES = {
  // one page, every screen: the page itself, standing, and a phone showing its top
  launch: { opts: OPTS, build: ({ world }) => {
    ledge(world);
    const pw = 54, ph = pw * 3.5;
    put(world, base(T.onePagePanel({ w: pw, len: 3.5 }), ph), 680, FL, 34, -3, 12);
    put(world, base(L.phone({ h: 126, kind: 'siteOneP' }), 126), 766, FL, 46, -6, -14);
  } },
  // the full site: laptop with the home page, and the page pulled apart into its sections
  full: { opts: OPTS, build: ({ world }) => {
    ledge(world);
    put(world, L.laptop({ w: 176, open: 1.8, kind: 'siteFull' }), 642, FL - 176 * 0.022 / 2, 66, 0, 8, 0);
    const names = ['hero', 'breads', 'story', 'quote', 'footer'], pw = 90, gap = 7;
    let y = 96;
    names.forEach((n, i) => {
      const h = pw * T.SECTIONS[n].r;
      put(world, T.sectionPanel({ w: pw, name: n }), 824 + i * 3, y + h / 2, 30 + i * 12, 4, -24, 0);
      y += h + gap;
    });
  } },
  // beyond a website: a dashboard, an app and a 3D piece
  custom: { opts: OPTS, build: ({ world }) => {
    ledge(world);
    put(world, T.monitor({ w: 172 }), 638, FL, 56, 0, 8, 0);
    put(world, base(L.phone({ h: 104, kind: 'siteApp' }), 104), 760, FL, 70, -6, -12);
    put(world, T.puck({ r: 25, h: 7 }), 848, FL - 3.5, 60);
    put(world, T.knot({ R: 17, tube: 5.6 }), 848, FL - 7 - 52, 60, 24, 30, 0);
  } },
};
