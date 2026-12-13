import { useEffect, useRef } from 'react';

/**
 * The shadow of a 4D Clifford torus, drawn as bands of glowing bristles.
 *
 * 400 rings of 127 short bristles each (50,800 line segments, no polygons) lie on
 * the Clifford torus (cos u, sin u, cos v, sin v) / sqrt 2, which sits on the
 * unit 4D sphere. Every frame the vertex shader
 *   1. crowds the rings into bands with black gaps between them,
 *   2. pushes each point with 4D simplex noise, so the bands swell and ripple,
 *   3. stretches every bristle across its band's width, slightly slanted, so a
 *      ring reads as a comb of hairs instead of a line,
 *   4. turns the shape through two 4D planes, XW (the one that rolls the tube
 *      inside-out) and YZ (the ordinary tumble),
 *   5. projects 4D to 3D by perspective from the W axis, then 3D to the screen.
 * Every bristle gets its own random brightness and the lines blend additively at
 * low alpha: most stay near black, overlaps glow toward pale ice blue and never
 * clip to white. A few dim grey dots float in the dark.
 *
 * Draws nothing if WebGL2 is missing, shows one still frame when the visitor has
 * asked for reduced motion, and stops while the tab is hidden.
 */

const LOOPS = 400;
const SEGMENTS = 127; // 127 points per loop, closed back to the start
const DUST = 36;
const FRAME_MS = 1000 / 45;
const STILL_TIME = 12; // the moment shown when motion is reduced
const INTRO_START = 0.25;
const INTRO_SECONDS = 2.4;

const VERT = `#version 300 es
precision highp float;
in vec4 aP; // u of the bristle's centre, which ring (0..1), end of the bristle (+1/-1), bristle id
uniform vec2 uRes;       // device px
uniform float uUnit;     // device px for a projected radius of 1
uniform float uTime;
uniform vec2 uRot;       // XW angle, YZ angle
uniform vec2 uCenter;    // device px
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

float hash(float n){ return fract(sin(fract(n * 0.6180339) * 91.7) * 43758.5453); }

const float TAU = 6.2831853;
const float INV_SQRT2 = 0.70710678;
const float DIST4 = 2.6;      // 4D eye distance from the origin along W
const float CAM3 = 4.2;       // 3D camera distance along the depth axis
const float RIPPLE = 0.17;    // swell, as a share of the torus radius
const float NOISE_FREQ = 0.8;
const float BANDS = 5.0;      // rings crowd into this many bands
const float BAND_PULL = 0.97; // 0 = even spacing, near 1 = tight bands, black gaps
const float BRISTLE = 0.045;  // bristle half-length on the unit 4D sphere
const float SLANT = 0.035;    // radians of u a bristle leans over its length

void main() {
  float side = aP.z;
  float u = aP.x + side * SLANT;

  // loops crowd together where the warp is flat, leaving gaps in between; the
  // bands creep slowly around the torus. Closed: the warp starts and ends at 0.
  float drift = uTime * 0.12;
  float t = aP.y + BAND_PULL / (TAU * BANDS) * (sin(TAU * BANDS * aP.y + drift) - sin(drift));
  float v = TAU * t;

  float cu = cos(u), su = sin(u), cv = cos(v), sv = sin(v);
  vec4 p = vec4(cu, su, cv, sv) * INV_SQRT2; // x, y, z, w on the unit 4D sphere
  vec4 flow = uTime * vec4(0.11, -0.07, 0.09, 0.13);
  float n1 = snoise(p * NOISE_FREQ * 2.0 + flow);
  float n2 = snoise(p * NOISE_FREQ * 2.0 + vec4(7.3, 1.7, 4.1, 2.9) - flow.wzyx);
  float n3 = snoise(p * 7.0 + vec4(3.1, 5.7, 1.3, 8.9) + flow.zwxy * 3.0); // fast: feathers the edges
  // swell along the radius, slide along the loop's own direction
  p *= 1.0 + RIPPLE * n1 + 0.02 * n3;
  p += RIPPLE * 0.8 * n2 * vec4(-su, cu, 0.0, 0.0) * INV_SQRT2;

  // each bristle runs across the band; its length breathes with the fast noise
  // and differs from bristle to bristle
  float hs = hash(aP.w);
  float len = BRISTLE * (0.75 + 0.5 * n3) * (0.6 + 0.8 * hash(aP.w + 17.0));
  p += side * len * vec4(0.0, 0.0, -sv, cv);

  // XW rotation rolls the tube through the fourth dimension
  float cx = cos(uRot.x), sx = sin(uRot.x);
  p = vec4(p.x * cx - p.w * sx, p.y, p.z, p.x * sx + p.w * cx);
  // YZ rotation tumbles it in ordinary 3D
  float cy = cos(uRot.y), sy = sin(uRot.y);
  p = vec4(p.x, p.y * cy - p.z * sy, p.y * sy + p.z * cy, p.w);

  // 4D -> 3D: perspective from the W axis; 3D -> screen: perspective along z
  float k4 = DIST4 / (DIST4 - p.w);
  vec3 q = p.xyz * k4;
  float k3 = CAM3 / (CAM3 - q.z);
  vec2 s = q.xy * k3;
  vec2 dev = uCenter + vec2(s.x, -s.y) * uUnit;
  gl_Position = vec4(dev / uRes * 2.0 - 1.0, 0.0, 1.0);
  gl_Position.y = -gl_Position.y;
  // near bristles burn brighter; most are dim, a few catch the light
  float depth = clamp(0.55 + 0.45 * (k4 * k3 - 0.9) * 1.6, 0.25, 1.35);
  // arcs of each ring fade out where the slow noise dips, so bands break up into
  // fragments; within an arc only a few bristles catch the light
  float cover = 0.08 + 0.92 * smoothstep(-0.2, 0.35, n2);
  vShade = depth * cover * (0.05 + 3.6 * pow(hs, 5.0));
}`;

const FRAG = `#version 300 es
precision mediump float;
in float vShade;
uniform float uAlpha;
out vec4 outColor;
void main() {
  // base stroke #3A55AD; additive overlap lifts it toward #8EABD9
  outColor = vec4(vec3(0.227, 0.333, 0.678), uAlpha * vShade);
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
  vec2 pos = vec2(h(i * 1.7 + 0.3), h(i * 3.1 + 7.7));
  pos += 0.004 * vec2(sin(uTime * 0.1 + i), cos(uTime * 0.13 + i * 2.0));
  gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = (2.0 + 4.0 * h(i * 5.3)) * uDpr;
  vA = 0.35 + 0.65 * h(i * 9.1);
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
  float disc = 1.0 - smoothstep(0.55, 1.0, d);
  vec3 col = mix(vec3(0.227, 0.239, 0.271), vec3(0.361, 0.384, 0.439), vT); // #3A3D45 to #5C6270
  outColor = vec4(col, disc * vA * 0.5 * uIntro);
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

/** Small fixed-seed generator, so the bristles sit the same way on every visit. */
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
 * Four numbers for both ends of every bristle: LOOPS * SEGMENTS * 2 vertices.
 * (u of the centre, ring 0..1, end -1/+1, bristle id). Each ring's bristles are
 * spread evenly round it with a random nudge, so neighbouring rings never line up.
 */
function buildLoops() {
  const rand = seeded(4);
  const out = new Float32Array(LOOPS * SEGMENTS * 2 * 4);
  let o = 0;
  for (let i = 0; i < LOOPS; i++) {
    for (let k = 0; k < SEGMENTS; k++) {
      const id = i * SEGMENTS + k;
      const u = ((k + rand()) / SEGMENTS) * Math.PI * 2;
      for (const end of [-1, 1]) {
        out[o++] = u;
        out[o++] = i / LOOPS;
        out[o++] = end;
        out[o++] = id;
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
    gl.vertexAttribPointer(aP, 4, gl.FLOAT, false, 0, 0);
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
      // the body is about 60% of the height on a wide screen; on a tall phone it fits the width
      const unit = Math.min(vh * 0.36, vw * 0.46) * dpr;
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
      // about 12 and 10 degrees per second: a full turn in roughly 30 s
      gl.uniform2f(uRot, 0.21 * t + 0.35, 0.175 * t + 0.9);
      gl.uniform1f(uAlpha, 0.05 * (0.85 + 0.15 * dpr) * ease);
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
