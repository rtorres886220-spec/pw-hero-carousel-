import { useEffect, useRef } from 'react';
import { LOOP_SECONDS, loopTime, morphWeights, swing } from '../utils/torusLoop';

/**
 * The shadow of a 4D Clifford torus, drawn as 400 glowing ribbons.
 *
 * 400 closed loops of 127 segments each (50,800 line segments, no polygons, no
 * fill). Every loop sits on the Clifford torus (cos u, sin u, cos v, sin v) / sqrt 2
 * with u fixed and v running round. Each frame every vertex goes through three
 * stacked transforms in the vertex shader:
 *   1. Local motion: 4D simplex noise, read at the vertex's own 4D position,
 *      pushes it along the torus normal (and a little outward). Neighbouring
 *      loops sample nearly the same noise, so they ripple together; points
 *      along one loop sample different noise, so each loop pleats and zig-zags.
 *      The noise slides along v and drifts with time, so wave crests travel
 *      along every ribbon and the loops swell and relax on their own.
 *   2. Global motion: two 4D plane rotations. XW mixes the horizontal axis with
 *      W, which carries every ribbon through the fourth dimension (outer loops
 *      roll in to the waist, inner ones roll out to the rim). YZ tumbles the
 *      whole bundle in 3D (Z is depth), without touching W.
 *   3. Projection: 4D to 3D with a W perspective divide, d / (d - w), then 3D
 *      to the screen, in one homogeneous divide. Ribbons near +w flare into
 *      wide bells; ribbons near -w pinch into the waist and throat, and noise on
 *      a flared ribbon is magnified with it.
 * Each loop is lit only in short stretches: light along it gathers into bands
 * that cross every loop, and only some loops light in each band, so the shape
 * reads as dark fur, short separate hairs with black between the bands.
 * Brightness is only line overdraw: every lit segment adds a small amount of
 * light into a float buffer, and a final pass maps the stacked total from black
 * through deep navy (one lone hair) to a dim slate blue (#4A5E92, where hairs
 * pile up), so it never clips to white. Without float render targets the lines
 * are drawn straight to the screen in one dark tone.
 *
 * The same 400 loops also re-form into two other shapes, on a 30 s loop that
 * ends exactly where it began (see utils/torusLoop.ts for the timing):
 *   - a woven tornado: each loop climbs a funnel and comes down the far side,
 *     turning the same way all along, so the rising and falling halves spiral
 *     opposite ways and cross like a basket weave; it spins faster toward the
 *     tip and the column snakes near the ground;
 *   - a smoke ring: the funnel squashes flat into a vortex ring; the loops keep
 *     the funnel's turn round the ring and roll round its tube, so the weave
 *     carries over; the ring then thickens back into the 4D torus.
 * Every time term in the shader turns a whole number of times per loop (or
 * only shows while its shape does), so the loop has no seam.
 *
 * Draws nothing if WebGL2 is missing, shows one still frame when the visitor has
 * asked for reduced motion, and stops while the tab is hidden.
 */

const LOOPS = 400;
const SEGMENTS = 127; // 127 points per loop, closed back to the start
const DUST = 4;
const FRAME_MS = 1000 / 45;
const STILL_TIME = 1; // the moment shown when motion is reduced: the torus, posed upright (see draw)
const INTRO_START = 0.2;
const INTRO_SECONDS = 2.2;

const VERT = `#version 300 es
precision highp float;
in vec3 aP; // u of the loop, v along it (radians), loop seed (0..1)
uniform vec2 uRes;    // device px
uniform float uUnit;  // device px for a projected length of 1
uniform float uTime;
uniform vec2 uRot;    // XW angle, YZ angle
uniform vec2 uCenter; // device px
uniform float uMorph; // tornado weight
uniform float uRing;  // smoke-ring weight (uMorph + uRing <= 1; both 0 = 4D torus)
const float LOOP = ${LOOP_SECONDS.toFixed(1)};  // uTime runs 0 .. LOOP, then starts again
const float OMEGA = 6.2831853 / LOOP; // one turn per loop
out float vShade;

vec4 mod289(vec4 x){return x - floor(x*(1.0/289.0))*289.0;}
float mod289(float x){return x - floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
float permute(float x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314*r;}
float taylorInvSqrt(float r){return 1.79284291400159 - 0.85373472095314*r;}
vec4 grad4(float j, vec4 ip){
  const vec4 ones = vec4(1.0, 1.0, 1.0, -1.0);
  vec4 p, s;
  p.xyz = floor(fract(vec3(j) * ip.xyz) * 7.0) * ip.z - 1.0;
  p.w = 1.5 - dot(abs(p.xyz), ones.xyz);
  s = vec4(lessThan(p, vec4(0.0)));
  p.xyz = p.xyz + (s.xyz*2.0 - 1.0) * s.www;
  return p;
}
const float F4 = 0.309016994374947451;
// 4D simplex noise (Ashima Arts / Stefan Gustavson, MIT)
float snoise(vec4 v){
  const vec4 C = vec4(0.138196601125011, 0.276393202250021, 0.414589803375032, -0.447213595499958);
  vec4 i = floor(v + dot(v, vec4(F4)));
  vec4 x0 = v - i + dot(i, C.xxxx);
  vec4 i0;
  vec3 isX = step(x0.yzw, x0.xxx);
  vec3 isYZ = step(x0.zww, x0.yyz);
  i0.x = isX.x + isX.y + isX.z;
  i0.yzw = 1.0 - isX;
  i0.y += isYZ.x + isYZ.y;
  i0.zw += 1.0 - isYZ.xy;
  i0.z += isYZ.z;
  i0.w += 1.0 - isYZ.z;
  vec4 i3 = clamp(i0, 0.0, 1.0);
  vec4 i2 = clamp(i0 - 1.0, 0.0, 1.0);
  vec4 i1 = clamp(i0 - 2.0, 0.0, 1.0);
  vec4 x1 = x0 - i1 + C.xxxx;
  vec4 x2 = x0 - i2 + C.yyyy;
  vec4 x3 = x0 - i3 + C.zzzz;
  vec4 x4 = x0 + C.wwww;
  i = mod289(i);
  float j0 = permute(permute(permute(permute(i.w) + i.z) + i.y) + i.x);
  vec4 j1 = permute(permute(permute(permute(
      i.w + vec4(i1.w, i2.w, i3.w, 1.0)) + i.z + vec4(i1.z, i2.z, i3.z, 1.0))
      + i.y + vec4(i1.y, i2.y, i3.y, 1.0)) + i.x + vec4(i1.x, i2.x, i3.x, 1.0));
  vec4 ip = vec4(1.0/294.0, 1.0/49.0, 1.0/7.0, 0.0);
  vec4 p0 = grad4(j0, ip);
  vec4 p1 = grad4(j1.x, ip);
  vec4 p2 = grad4(j1.y, ip);
  vec4 p3 = grad4(j1.z, ip);
  vec4 p4 = grad4(j1.w, ip);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  p4 *= taylorInvSqrt(dot(p4, p4));
  vec3 m0 = max(0.6 - vec3(dot(x0, x0), dot(x1, x1), dot(x2, x2)), 0.0);
  vec2 m1 = max(0.6 - vec2(dot(x3, x3), dot(x4, x4)), 0.0);
  m0 = m0*m0; m1 = m1*m1;
  return 49.0 * (dot(m0*m0, vec3(dot(p0, x0), dot(p1, x1), dot(p2, x2)))
               + dot(m1*m1, vec2(dot(p3, x3), dot(p4, x4))));
}

const float INV_SQRT2 = 0.70710678;
const float DIST4 = 2.0;   // 4D eye well outside the unit 3-sphere: a firm flare and pinch
const float CAM3 = 5.0;    // 3D camera distance: mild perspective
// noise displacement along the torus normal, as a share of the radius
const float SWELL = 0.085; // broad swell shared by whole groups of loops
const float PLEAT = 0.03;  // pleats a few segments long
const float TEETH = 0.006; // fine zig-zag teeth, about two segments each
const float PUFF = 0.05;   // the same swell, outward (radial in 4D)
const float BANDS = 6.0;   // fur bands round each loop

void main() {
  float u = aP.x;
  float v = aP.y;
  float seed = aP.z;
  float t = uTime;
  float cu = cos(u), su = sin(u), cv = cos(v), sv = sin(v);

  // the vertex's place on the Clifford torus, and the torus normal there
  // (inside the 3-sphere, pointing from the v circle toward the u circle)
  vec4 p = vec4(cu, su, cv, sv) * INV_SQRT2;
  vec4 n = vec4(cu, su, -cv, -sv) * INV_SQRT2;

  // 1. local motion: 4D simplex noise in (u, v) space. The v phase slides with
  // time, so crests travel along each loop; the field also drifts round a
  // small circle that closes each loop, so the pattern keeps changing. Low frequency in u keeps neighbouring loops
  // together; higher frequency in v pleats each one.
  float va = v - t * OMEGA;
  float vb = v + t * OMEGA;
  float lc = cos(t * OMEGA), ls = sin(t * OMEGA);
  float swell = snoise(vec4(cu * 1.1, su * 1.1, cos(va) * 1.1, sin(va) * 1.1) + 0.15 * vec4(lc, ls, 0.0, 0.0));
  float pleat = snoise(vec4(cu * 1.8, su * 1.8, cos(vb) * 4.2, sin(vb) * 4.2) + 0.34 * vec4(0.0, 0.0, lc, ls) + 7.1);
  float teeth = snoise(vec4(cu * 3.0, su * 3.0, cos(va) * 13.0, sin(va) * 13.0) + 0.19 * vec4(ls, 0.0, lc, 0.0) + 19.3);
  p += n * (SWELL * swell + PLEAT * pleat + TEETH * teeth);
  p *= 1.0 + PUFF * swell;

  // 2. global motion. XW carries each ribbon through W (inside-out); YZ tumbles
  // the whole bundle in 3D.
  float cx = cos(uRot.x), sx = sin(uRot.x);
  p = vec4(p.x * cx - p.w * sx, p.y, p.z, p.x * sx + p.w * cx);
  float cy = cos(uRot.y), sy = sin(uRot.y);
  p = vec4(p.x, p.y * cy - p.z * sy, p.y * sy + p.z * cy, p.w);

  // 3. 4D -> 3D (scale d / (d - w)) and 3D -> screen (X across, Y up, Z toward
  // the camera) in one divide, so the GPU clips anything behind either eye:
  // screen = (x, y) * CAM3 * DIST4 / (CAM3 * (DIST4 - w) - z * DIST4)
  float wc = (CAM3 * (DIST4 - p.w) - p.z * DIST4) / (CAM3 * DIST4);
  vec2 ndcCenter = vec2(uCenter.x / uRes.x * 2.0 - 1.0, 1.0 - uCenter.y / uRes.y * 2.0);
  vec2 perUnit = vec2(2.0 * uUnit / uRes.x, 2.0 * uUnit / uRes.y);
  vec2 torusNdc = ndcCenter + p.xy * perUnit / wc;

  // TORNADO: each loop climbs a funnel and comes back down on the far side.
  // theta keeps turning the same way while height goes up then down, so the
  // rising and falling halves spiral opposite ways and cross: a woven funnel.
  float tri = abs(mod(v / 3.14159265 + 1.0, 2.0) - 1.0);       // 0 -> 1 -> 0 along the loop, straight
  float yn = mix(tri, 0.5 - 0.5 * cos(v), 0.35);               // softened at the turns
  float ty = mix(-1.3, 1.2, yn);
  float rT = 0.04 + 0.8 * pow(yn, 1.6) + 0.06 * smoothstep(0.85, 1.0, yn);
  float noiseR = 1.0 + 1.1 * SWELL * swell + 1.4 * PLEAT * pleat + 2.0 * TEETH * teeth;
  rT *= noiseR;
  // spin: the whole funnel turns, faster toward the tip (t restarts each
  // loop, so the wind-up toward the tip never builds past one tornado's worth)
  float thT = u + 2.0 * v + t * 0.55 + t * 1.1 * (1.0 - yn) * (1.0 - yn);
  float bend = (1.0 - yn) * (1.0 - yn);

  // SMOKE RING: the same loops wrap the tube of a flat vortex ring. They keep
  // the funnel's u + 2v turn round the ring, and roll round the tube (the
  // ring's own circulation), so the weave carries over from the tornado.
  float psi = v - t * 0.9;
  float tube = 0.25 * (1.0 + 2.0 * (noiseR - 1.0));
  float rR = 0.82 + tube * cos(psi);
  float yR = tube * sin(psi) * 1.15;
  float thR = u + 2.0 * v + t * 0.3;

  float alt = uMorph + uRing;               // 0 = 4D torus
  float sh = uRing / max(alt, 1e-4);        // 0 tornado .. 1 ring
  float sm = sh * sh * (3.0 - 2.0 * sh);
  float th = mix(thT, thR, sm);
  float rr = mix(rT, rR, sm);
  float ty2 = mix(ty, yR, sm);
  vec3 q = vec3(rr * cos(th) + (1.0 - sm) * 0.36 * bend * sin(t * 0.45 + yn * 2.2),
                ty2,
                rr * sin(th) + (1.0 - sm) * 0.15 * bend * cos(t * 0.37 + yn * 1.7));
  // seen from above: a little for the funnel, more for the ring
  float tilt = mix(0.32, 0.5, sm);
  q = vec3(q.x, q.y * cos(tilt) - q.z * sin(tilt), q.y * sin(tilt) + q.z * cos(tilt));
  float twc = (CAM3 - q.z) / CAM3;
  vec2 altNdc = ndcCenter + q.xy * perUnit / twc;

  gl_Position = vec4(mix(torusNdc, altNdc, alt), 0.0, 1.0);

  // 4. fur. Light along each loop gathers into BANDS bands that cross every
  // loop, so each loop shows as short hairs with dark between. The bands ride
  // the same swell as the shape and slide along the loops; each loop's hairs
  // start, end and shine a little differently, which keeps the edges ragged.
  float h1 = fract(sin(seed * 91.7) * 43758.5453);
  float h2 = fract(sin(seed * 57.3 + 1.7) * 24634.6345);
  float ph = v * mix(BANDS, mix(12.0, 20.0, sm), alt) - t * 2.0 * OMEGA * (1.0 + 1.5 * alt) + 1.6 * swell + (seed - 0.5) * mix(1.2, 5.0, alt);
  float band = 0.5 + 0.5 * cos(ph);
  float fur = smoothstep(0.62 + 0.3 * h2, 1.0, band);
  // fewer than half the loops light up in any one band (picked again band by band;
  // the pick changes where a loop is dark), so single hairs stand apart
  // the bands slide two places per loop (while it is the torus), so over the
  // loop the pick fades across to the one two bands on: the last frame of the
  // loop matches the first
  float bi = floor(ph / 6.2831853 + 0.5);
  float pickA = fract(sin(seed * 113.1 + bi * 17.3) * 43758.5453);
  float pickB = fract(sin(seed * 113.1 + (bi + 2.0) * 17.3) * 43758.5453);
  fur *= mix(smoothstep(0.5, 0.68, pickA), smoothstep(0.5, 0.68, pickB), t / LOOP);
  float gain = 0.45 + 0.55 * h1;
  // only the few segments that swing right up to the 4D eye (blown up to many
  // screens wide) fade out
  float tipFade = mix(1.0, smoothstep(0.0, 0.14, yn) * (1.0 - 0.45 * smoothstep(0.88, 1.0, yn)), uMorph);
  vShade = mix(1.0, mix(0.65, 0.75, sm), alt) * gain * fur * smoothstep(0.12, 0.3, mix(wc, 1.0, alt)) * tipFade;
}`;

// Pass 1 writes plain light (one channel) into the float buffer; the fallback
// path draws the lines straight to the screen in one mid tone instead.
const FRAG = `#version 300 es
precision mediump float;
in float vShade;
uniform float uAlpha;
uniform vec3 uTint;
out vec4 outColor;
void main() {
  outColor = vec4(uTint * (uAlpha * vShade), 1.0);
}`;

// Pass 2: stacked light -> colour. 1 - exp(-light) rolls off softly, so dense
// rings approach slate blue and never clip.
const TONE_VERT = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const TONE_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uLight;
out vec4 outColor;
const float EXPOSURE = 2.4; // gain on the stacked light before the roll-off
void main() {
  float light = texelFetch(uLight, ivec2(gl_FragCoord.xy), 0).r * EXPOSURE;
  float k = 1.0 - exp(-light);
  vec3 c = mix(vec3(0.0), vec3(0.063, 0.082, 0.180), smoothstep(0.0, 0.12, k));   // #10152E
  c = mix(c, vec3(0.133, 0.180, 0.333), smoothstep(0.12, 0.45, k));              // #222E55
  c = mix(c, vec3(0.227, 0.298, 0.494), smoothstep(0.45, 0.8, k));               // #3A4C7E
  c = mix(c, vec3(0.290, 0.369, 0.573), smoothstep(0.8, 1.0, k));                // #4A5E92
  outColor = vec4(c, 1.0);
}`;

const DUST_VERT = `#version 300 es
precision highp float;
uniform float uDpr;
uniform float uTime;
out float vA;
out float vT;
float h(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
void main() {
  float i = float(gl_VertexID);
  vec2 pos = vec2(0.1 + 0.8 * h(i * 1.7 + 0.3), 0.1 + 0.8 * h(i * 3.1 + 7.7));
  pos += 0.004 * vec2(sin(uTime * 6.2831853 / ${LOOP_SECONDS.toFixed(1)} + i), cos(uTime * 6.2831853 / ${LOOP_SECONDS.toFixed(1)} + i * 2.0));
  gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = (2.5 + 3.0 * h(i * 5.3)) * uDpr;
  vA = 0.5 + 0.5 * h(i * 9.1);
  vT = h(i * 2.3);
}`;

const DUST_FRAG = `#version 300 es
precision mediump float;
in float vA;
in float vT;
uniform float uIntro;
out vec4 outColor;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float disc = 1.0 - smoothstep(0.5, 1.0, d);
  vec3 col = mix(vec3(0.227, 0.239, 0.271), vec3(0.361, 0.384, 0.439), vT); // #3A3D45 to #5C6270
  outColor = vec4(col, disc * vA * 0.6 * uIntro);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    if (import.meta.env.DEV) console.warn(gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function link(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string) {
  const vs = compile(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  return { prog, vs, fs };
}

/** Small fixed-seed generator, so the strands sit the same way on every visit. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Both ends of every segment: LOOPS * SEGMENTS * 2 vertices of (u, v, seed).
 * Strands are spread evenly round the torus with a small random nudge; each
 * loop's last segment closes back onto its first point.
 */
function buildLoops() {
  const rand = seeded(7);
  const out = new Float32Array(LOOPS * SEGMENTS * 2 * 3);
  const tau = Math.PI * 2;
  let o = 0;
  for (let i = 0; i < LOOPS; i++) {
    const u = ((i + (rand() - 0.5) * 0.8) / LOOPS) * tau;
    const seed = rand();
    for (let k = 0; k < SEGMENTS; k++) {
      for (const m of [k, k + 1]) {
        out[o++] = u;
        out[o++] = ((m % SEGMENTS) / SEGMENTS) * tau;
        out[o++] = seed;
      }
    }
  }
  return out;
}

interface LightBuffer {
  msFbo: WebGLFramebuffer;
  msRb: WebGLRenderbuffer;
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
}

/**
 * A multisampled float target the lines add their light into, plus the texture
 * it resolves to. Null when the browser cannot render to float targets.
 */
function makeLightBuffer(
  gl: WebGL2RenderingContext,
  w: number,
  h: number,
  samples: number
): LightBuffer | null {
  const msFbo = gl.createFramebuffer();
  const msRb = gl.createRenderbuffer();
  const fbo = gl.createFramebuffer();
  const tex = gl.createTexture();
  if (!msFbo || !msRb || !fbo || !tex) return null;
  gl.bindRenderbuffer(gl.RENDERBUFFER, msRb);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA16F, w, h);
  gl.bindFramebuffer(gl.FRAMEBUFFER, msFbo);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, msRb);
  const msOk = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  const ok = msOk && gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (!ok) {
    freeLightBuffer(gl, { msFbo, msRb, fbo, tex });
    return null;
  }
  return { msFbo, msRb, fbo, tex };
}

function freeLightBuffer(gl: WebGL2RenderingContext, b: LightBuffer) {
  gl.deleteFramebuffer(b.msFbo);
  gl.deleteRenderbuffer(b.msRb);
  gl.deleteFramebuffer(b.fbo);
  gl.deleteTexture(b.tex);
}

// Light one segment adds per pixel (pass 1), and the fallback's line colour
const LINE_LIGHT = 0.13;
const FALLBACK_TINT: [number, number, number] = [0.13, 0.17, 0.33];

export default function CliffordTorus() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false, // the float buffer is multisampled instead
      powerPreference: 'high-performance',
    });
    if (!gl) {
      canvas.dataset.state = 'off';
      return;
    }
    const lines = link(gl, VERT, FRAG);
    const tone = link(gl, TONE_VERT, TONE_FRAG);
    const dust = link(gl, DUST_VERT, DUST_FRAG);
    if (!lines || !tone || !dust) {
      canvas.dataset.state = 'off';
      return;
    }
    const floatOk = Boolean(gl.getExtension('EXT_color_buffer_float'));
    const samples = Math.min(4, Number(gl.getParameter(gl.MAX_SAMPLES)) || 0);

    const uni = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
    const uRes = uni(lines.prog, 'uRes');
    const uUnit = uni(lines.prog, 'uUnit');
    const uTime = uni(lines.prog, 'uTime');
    const uRot = uni(lines.prog, 'uRot');
    const uCenter = uni(lines.prog, 'uCenter');
    const uMorph = uni(lines.prog, 'uMorph');
    const uRing = uni(lines.prog, 'uRing');
        const uAlpha = uni(lines.prog, 'uAlpha');
    const uTint = uni(lines.prog, 'uTint');
    const tLight = uni(tone.prog, 'uLight');
    const dDpr = uni(dust.prog, 'uDpr');
    const dTime = uni(dust.prog, 'uTime');
    const dIntro = uni(dust.prog, 'uIntro');

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, buildLoops(), gl.STATIC_DRAW);
    const aP = gl.getAttribLocation(lines.prog, 'aP');
    gl.enableVertexAttribArray(aP);
    gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0);
    const emptyVao = gl.createVertexArray(); // the tone pass and dust need no attributes
    const vertexCount = LOOPS * SEGMENTS * 2;

    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let last = 0;
    let alive = true;
    let dpr = 1;
    let light: LightBuffer | null = null;
    const start = performance.now();

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vw = canvas.clientWidth;
      const vh = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(vw * dpr));
      canvas.height = Math.max(1, Math.round(vh * dpr));
      if (light) freeLightBuffer(gl, light);
      light = floatOk && samples > 0 ? makeLightBuffer(gl, canvas.width, canvas.height, samples) : null;
      canvas.dataset.mode = light ? 'overdraw' : 'direct';
      // the waist sits mid-screen and the flared bells reach toward the edges;
      // on a tall phone the shape is held to the width
      const unit = Math.min(vh * 0.27, vw * 0.38) * dpr;
      gl.useProgram(lines.prog);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uUnit, unit);
      gl.uniform2f(uCenter, canvas.width / 2, canvas.height / 2);
    };

    const draw = (now: number) => {
      const t = motionMq.matches ? STILL_TIME : (now - start) / 1000;
      const intro = motionMq.matches ? 1 : Math.min(1, Math.max(0, (t - INTRO_START) / INTRO_SECONDS));
      const ease = intro * intro * (3 - 2 * intro);
      gl.viewport(0, 0, canvas.width, canvas.height);

      // pass 1: the lines add their light
      gl.bindFramebuffer(gl.FRAMEBUFFER, light ? light.msFbo : null);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE); // additive: overlap glows
      gl.useProgram(lines.prog);
      gl.bindVertexArray(vao);
      // everything the shape does repeats each loop, so the shader only needs
      // the time into this loop (which also keeps float precision on long visits)
      const tau = loopTime(t);
      gl.uniform1f(uTime, tau);
      // torus -> woven tornado -> smoke ring -> torus. Reduced motion holds the
      // torus at the middle of both swings: the upright hourglass.
      const still = motionMq.matches;
      const w = still ? { tornado: 0, ring: 0 } : morphWeights(t);
      gl.uniform1f(uMorph, w.tornado);
      gl.uniform1f(uRing, w.ring);
      const [rx, ry] = still ? [0, Math.PI / 2] : swing(t - STILL_TIME);
      gl.uniform2f(uRot, rx, ry);
      // a device pixel at 2x sees about half as many lines, so each adds more
      gl.uniform1f(uAlpha, (light ? LINE_LIGHT : 1) * (0.6 + 0.4 * dpr) * ease);
      if (light) gl.uniform3f(uTint, 1, 1, 1);
      else gl.uniform3f(uTint, ...FALLBACK_TINT);
      gl.drawArrays(gl.LINES, 0, vertexCount);

      // pass 2: resolve and map stacked light to colour
      if (light) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, light.msFbo);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, light.fbo);
        gl.blitFramebuffer(0, 0, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.disable(gl.BLEND);
        gl.useProgram(tone.prog);
        gl.bindVertexArray(emptyVao);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, light.tex);
        gl.uniform1i(tLight, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      // grey dust over the top
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(dust.prog);
      gl.bindVertexArray(emptyVao);
      gl.uniform1f(dDpr, dpr);
      gl.uniform1f(dTime, tau);
      gl.uniform1f(dIntro, ease);
      gl.drawArrays(gl.POINTS, 0, DUST);
    };

    const loop = (now: number) => {
      raf = 0;
      if (!alive || document.hidden || motionMq.matches) return;
      if (now - last >= FRAME_MS - 1) {
        last = now;
        draw(now);
      }
      raf = requestAnimationFrame(loop);
    };

    const run = () => {
      if (!alive) return;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (motionMq.matches) {
        canvas.dataset.state = 'still';
        draw(performance.now());
      } else if (!document.hidden) {
        canvas.dataset.state = 'running';
        raf = requestAnimationFrame(loop);
      }
    };

    const onResize = () => {
      resize();
      if (motionMq.matches) draw(performance.now());
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      alive = false;
      canvas.dataset.state = 'off';
    };

    resize();
    run();
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', run);
    motionMq.addEventListener('change', run);
    canvas.addEventListener('webglcontextlost', onLost);

    return () => {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', run);
      motionMq.removeEventListener('change', run);
      canvas.removeEventListener('webglcontextlost', onLost);
      if (light) freeLightBuffer(gl, light);
      gl.deleteBuffer(buf);
      gl.deleteVertexArray(vao);
      gl.deleteVertexArray(emptyVao);
      for (const x of [lines, tone, dust]) {
        gl.deleteProgram(x.prog);
        gl.deleteShader(x.vs);
        gl.deleteShader(x.fs);
      }
    };
  }, []);

  return <canvas ref={canvasRef} data-clifford-torus className="absolute inset-0 w-full h-full" />;
}
