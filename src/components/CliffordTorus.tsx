import { useEffect, useRef } from 'react';

/**
 * The shadow of a 4D Clifford torus, drawn as glowing hair-like strands.
 *
 * 400 closed loops of 127 segments each (50,800 line segments, no polygons). The
 * Clifford torus is (cos u, sin u, cos v, sin v) / sqrt 2 on the unit 4D sphere;
 * each loop is one meridian (u fixed, v all the way round). Every frame the
 * vertex shader
 *   1. rocks each strand a little sideways with its own noise, so neighbouring
 *      strands fan out and cross like hair,
 *   2. swells the whole surface with 4D simplex noise,
 *   3. turns it through two 4D planes: XW mixes the depth axis with W, which
 *      rolls the tube inside-out and swings its mouth toward the viewer; YZ is
 *      the screen plane, so the tube leans over,
 *   4. projects 4D to 3D from a point just outside the 4D sphere (nearly true
 *      stereographic), then 3D to the screen (Y across, Z up, X into the screen),
 *      in one homogeneous divide so the GPU clips anything behind the eye.
 * The projection is what makes the shape: the far side of the torus shrinks into
 * a pinched, flared tube (the hourglass) while the near side balloons off-screen
 * into faint wisps. Brightness travels along the strands as a slow wave, so bands
 * of light ring the tube; strands break into hairs and differ in strength. Lines
 * blend additively at low alpha: a lone strand is dim violet-indigo, stacked
 * strands glow steel blue and never clip to white.
 *
 * Draws nothing if WebGL2 is missing, shows one still frame when the visitor has
 * asked for reduced motion, and stops while the tab is hidden.
 */

const LOOPS = 400;
const SEGMENTS = 127; // 127 points per loop, closed back to the start
const DUST = 4;
const FRAME_MS = 1000 / 45;
const STILL_TIME = 6; // the moment shown when motion is reduced: the upright hourglass
const INTRO_START = 0.2;
const INTRO_SECONDS = 2.2;

const VERT = `#version 300 es
precision highp float;
in vec3 aP; // u of the strand, v along it (radians), strand seed (0..1)
uniform vec2 uRes;    // device px
uniform float uUnit;  // device px for a projected length of 1
uniform float uTime;
uniform vec2 uRot;    // XW angle, YZ angle
uniform vec2 uCenter; // device px
out float vShade;
out float vBand;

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
const float DIST4 = 1.3;   // 4D eye just outside the unit sphere: nearly stereographic
const float CAM3 = 6.0;    // 3D camera distance: mild perspective
const float RIPPLE = 0.07; // swell, as a share of the radius
const float FAN = 0.06;    // radians a strand drifts sideways
const float BANDS = 7.0;   // light bands round the full meridian
const float PITCH = 0.3;   // fixed camera tilt (radians): we look a little down into the tube

void main() {
  float v = aP.y;
  float seed = aP.z;
  float cv = cos(v), sv = sin(v);

  // each strand wanders sideways on its own slow noise: strands fan and cross
  float wander = snoise(vec4(cv * 1.4, sv * 1.4, seed * 23.0, uTime * 0.08));
  float u = aP.x + FAN * wander;
  float cu = cos(u), su = sin(u);
  vec4 p = vec4(cu, su, cv, sv) * INV_SQRT2;

  // the whole surface swells and ripples
  vec4 flow = uTime * vec4(0.07, -0.05, 0.06, 0.09);
  float swell = snoise(p * 1.7 + flow);
  p *= 1.0 + RIPPLE * swell;

  // XW rotation rolls the tube through the fourth dimension
  float cx = cos(uRot.x), sx = sin(uRot.x);
  p = vec4(p.x * cx - p.w * sx, p.y, p.z, p.x * sx + p.w * cx);
  // YZ rotation leans it over in the screen plane
  float cy = cos(uRot.y), sy = sin(uRot.y);
  p = vec4(p.x, p.y * cy - p.z * sy, p.y * sy + p.z * cy, p.w);

  // the camera looks slightly down, so the tube's mouths read as open ellipses
  float cp = cos(PITCH), sp = sin(PITCH);
  p = vec4(p.x * cp - p.z * sp, p.y, p.x * sp + p.z * cp, p.w);

  // 4D -> 3D (from the W eye) and 3D -> screen (X is depth) in one divide:
  // screen = (y, z) * CAM3 * DIST4 / (CAM3 * (DIST4 - w) - x * DIST4)
  float wc = (CAM3 * (DIST4 - p.w) - p.x * DIST4) / (CAM3 * DIST4);
  vec2 ndcCenter = vec2(uCenter.x / uRes.x * 2.0 - 1.0, 1.0 - uCenter.y / uRes.y * 2.0);
  vec2 perUnit = vec2(2.0 * uUnit / uRes.x, 2.0 * uUnit / uRes.y);
  gl_Position = vec4(ndcCenter * wc + p.yz * perUnit, 0.0, wc);

  // light travels along the strands in bands; each strand is a little out of
  // step, which leaves a ragged fringe of hairs above and below every band
  float h = fract(sin(seed * 91.7) * 43758.5453);
  float phase = v * BANDS - uTime * 0.35 + (h - 0.5) * 1.1;
  float c = 0.5 + 0.5 * cos(phase);
  float band = pow(c, 7.0) + 0.7 * pow(c, 60.0); // soft glow with a crisp bright core
  // some bands burn brighter than others, and that drifts
  band *= 0.45 + 0.55 * smoothstep(-0.4, 0.6, snoise(vec4(cv, sv, 5.3, uTime * 0.07)));
  // strands break into hairs
  float hair = smoothstep(-0.25, 0.45, snoise(vec4(cv * 3.2, sv * 3.2, seed * 41.0, uTime * 0.12)));
  float gain = 0.35 + 1.4 * h * h * h;
  // the half nearest the 4D eye is blown up by the projection: it fades to faint
  // wisps, leaving the pinched tube and its rims
  float near = 0.04 + 0.96 * smoothstep(0.42, -0.12, p.w);
  near *= smoothstep(0.15, 0.5, wc);
  vBand = band;
  vShade = (0.09 + band) * hair * gain * near;
}`;

const FRAG = `#version 300 es
precision mediump float;
in float vShade;
in float vBand;
uniform float uAlpha;
out vec4 outColor;
void main() {
  // dim strands lean violet-indigo (#2B2763); lit bands are cobalt to steel blue
  vec3 col = mix(vec3(0.20, 0.15, 0.50), vec3(0.27, 0.42, 0.86), smoothstep(0.05, 0.6, vBand));
  outColor = vec4(col, uAlpha * vShade);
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
  pos += 0.004 * vec2(sin(uTime * 0.1 + i), cos(uTime * 0.13 + i * 2.0));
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

export default function CliffordTorus() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
    if (!gl) {
      canvas.dataset.state = 'off';
      return;
    }
    const lines = link(gl, VERT, FRAG);
    const dust = link(gl, DUST_VERT, DUST_FRAG);
    if (!lines || !dust) {
      canvas.dataset.state = 'off';
      return;
    }
    const uni = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
    const uRes = uni(lines.prog, 'uRes');
    const uUnit = uni(lines.prog, 'uUnit');
    const uTime = uni(lines.prog, 'uTime');
    const uRot = uni(lines.prog, 'uRot');
    const uCenter = uni(lines.prog, 'uCenter');
    const uAlpha = uni(lines.prog, 'uAlpha');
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
    const emptyVao = gl.createVertexArray(); // the dust points need no attributes
    const vertexCount = LOOPS * SEGMENTS * 2;

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE); // additive: overlap glows, never clips
    gl.clearColor(0, 0, 0, 1);

    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let last = 0;
    let alive = true;
    let dpr = 1;
    const start = performance.now();

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vw = canvas.clientWidth;
      const vh = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(vw * dpr));
      canvas.height = Math.max(1, Math.round(vh * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      // the upright hourglass is about 60% of the height on a wide screen (rims and
      // fringe reach further); on a tall phone it is held to the width
      const unit = Math.min(vh * 0.43, vw * 0.62) * dpr;
      gl.useProgram(lines.prog);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uUnit, unit);
      gl.uniform2f(uCenter, canvas.width / 2, canvas.height / 2);
    };

    const draw = (now: number) => {
      const t = motionMq.matches ? STILL_TIME : (now - start) / 1000;
      const intro = motionMq.matches ? 1 : Math.min(1, Math.max(0, (t - INTRO_START) / INTRO_SECONDS));
      const ease = intro * intro * (3 - 2 * intro);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(dust.prog);
      gl.bindVertexArray(emptyVao);
      gl.uniform1f(dDpr, dpr);
      gl.uniform1f(dTime, t);
      gl.uniform1f(dIntro, ease);
      gl.drawArrays(gl.POINTS, 0, DUST);

      gl.useProgram(lines.prog);
      gl.bindVertexArray(vao);
      gl.uniform1f(uTime, t);
      // about 9 and 7 degrees per second; upright hourglass around 6 s
      gl.uniform2f(uRot, 0.16 * (t - STILL_TIME), -0.12 * (t - STILL_TIME));
      gl.uniform1f(uAlpha, 0.65 * (0.85 + 0.15 * dpr) * ease);
      gl.drawArrays(gl.LINES, 0, vertexCount);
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
      gl.deleteBuffer(buf);
      gl.deleteVertexArray(vao);
      gl.deleteVertexArray(emptyVao);
      for (const x of [lines, dust]) {
        gl.deleteProgram(x.prog);
        gl.deleteShader(x.vs);
        gl.deleteShader(x.fs);
      }
    };
  }, []);

  return <canvas ref={canvasRef} data-clifford-torus className="absolute inset-0 w-full h-full" />;
}
