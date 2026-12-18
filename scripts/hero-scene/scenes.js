// The home hero's identity scene, as two pieces rendered on their own.
// Coordinates are CSS px in the 1440 x 900 hero; z is toward the viewer.
// `frame` is the window of the 1440 x 900 screen each piece is rendered in;
// placement in the page is in src/utils/identityScene.ts.
import * as L from './lib.js';
const { THREE, sx, sy } = L;
const R = THREE.MathUtils.degToRad;

// place obj: origin at screen (x,y) on the wall plane, z toward viewer, rotations in degrees (YXZ)
function put(world, obj, x, y, z = 0, rx = 0, ry = 0, rz = 0) {
  obj.position.set(sx(x), sy(y), z);
  obj.rotation.set(R(rx), R(ry), R(rz), 'YXZ');
  world.add(obj); return obj;
}
function base(obj, h) { const g = new THREE.Group(); obj.position.y += h / 2; g.add(obj); return g; }
const cardH = (w) => w * 55 / 85;
// pen lying on a floor (screen floor y F), centred at x, depth z, yaw deg
function penFlat(world, Lp, x, F, z, yaw) {
  const p = L.pen({ L: Lp }); const r = Lp * 0.042 * 1.04;
  const g = new THREE.Group(); p.rotation.z = R(-90); p.position.x = -Lp / 2; g.add(p);
  return put(world, g, x, F - r, z, 0, yaw, 0);
}

export const SCENES = {
  laptop: {
    opts: { eye: [720, 60], keyDir: [0.42, 0.36, 0.83], domeHemi: 'up', domeMinZ: 0.5, domeMinX: -0.12,
      frame: [400, 120, 470, 240],
      wallFades: [[380, 860, 303, 333], [-200, 1640, 318, 350]] },
    build: ({ world }) => {
      L.setScreenGlow(0.75);
      const FL = 294;
      put(world, L.shelf({ w: 296, d: 182, t: 7 }), 664, FL + 3.5, 91);
      put(world, L.laptop({ w: 216, open: 1.8, kind: 'siteDesk' }), 690, FL - 216 * 0.022 / 2, 94, 0, -8, 0);
      put(world, base(L.cubeBox({ s: 34 }), 34), 552, FL, 58, 0, -26);
    },
  },
  devices: {
    opts: { eye: [720, 60], keyDir: [0.42, 0.36, 0.83], domeHemi: 'up', domeMinZ: 0.5, domeMinX: -0.12,
      frame: [1020, 120, 620, 240],
      wallFades: [[1000, 1800, 303, 327], [-200, 1800, 318, 350]] },
    build: ({ world }) => {
      L.setScreenGlow(0.75);
      const FR = 294;
      // the ledge runs on past the right edge of the screen at every size
      put(world, L.shelf({ w: 560, d: 62, t: 7 }), 1100 + 280, FR + 3.5, 31);
      put(world, base(L.tablet({ w: 160, kind: 'siteTab' }), 160 * 0.7), 1196, FR, 22, -9, 10);
      put(world, base(L.phone({ h: 136, kind: 'sitePhone' }), 136), 1366, FR, 22, -6, -16);
      put(world, base(L.businessCard({ w: 52, front: 'mono' }), cardH(52)), 1298, FR, 40, -12, -8);
      penFlat(world, 96, 1214, FR, 52, -10);
    },
  },
};
