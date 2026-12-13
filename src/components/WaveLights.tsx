import { useEffect, useRef, type RefObject } from 'react';

/**
 * The lamps set into the rendered wave sheets, switched on live. Each lamp stays
 * where it is; its brightness follows a slow wave that travels along its sheet,
 * so the light rolls across the surface like water. Positions and perspective
 * shapes come from the same Blender camera that rendered the plate, so every
 * light sits exactly on its lens.
 *
 * Draws nothing if WebGL2 is missing, shows one still frame when the visitor has
 * asked for reduced motion, and stops while the tab is hidden.
 */

type LampSet = { w: number; h: number; stride: number; d: number[] };

const PHONE_QUERY = '(max-aspect-ratio: 4/5)';
const STRIDE = 10; // x, y, ax, ay, bx, by, layer, row, u, facing (fixed-point ints)
const FRAME_MS = 1000 / 30; // the fades are slow: 30 fps is smooth and halves the work under the frost
const STILL_TIME = 3.2; // the moment shown when motion is reduced
const LAYERS = 12;
const MAX_CLEAR = 16;
// Lamps stay dark under the text that sits straight on the waves
const CLEAR_SELECTOR = 'header a, header button, [data-lamp-clear]';
const CLEAR_MARGIN = 6; // css px around each text box that stays fully dark
const CLEAR_FEATHER = 22; // css px over which lamps come back up

const VERT = `#version 300 es
in vec2 aCorner;
in vec2 aCenter;
in vec2 aAxisA;
in vec2 aAxisB;
in vec4 aLamp; // layer, row, u, facing
uniform vec2 uRes;
uniform float uScale;
uniform vec2 uOffset;
uniform float uTime;
uniform float uIntro;
uniform vec4 uWave[${LAYERS}]; // wavelength, period, phase, row skew
uniform vec4 uClear[${MAX_CLEAR}]; // text boxes in device px: x0, y0, x1, y1
uniform int uClearN;
uniform vec2 uClearSoft; // margin, feather (device px)
out vec2 vUv;
out float vOn;
out float vChamp;
const float HALO = 3.4;
void main() {
  vec4 w = uWave[int(aLamp.x)];
  float ph = 6.2831853 * (aLamp.z / w.x - uTime / w.y) + w.z + aLamp.y * w.w;
  float s = 0.5 + 0.5 * sin(ph);
  float on = smoothstep(0.30, 0.92, s);
  // a second, slower swell so no two passes look the same
  on *= 0.72 + 0.28 * sin(6.2831853 * (aLamp.z / (w.x * 2.7) + uTime / (w.y * 3.1)) + w.z * 1.7);
  vec2 c = uOffset + aCenter * uScale;
  float keep = 1.0;
  for (int i = 0; i < ${MAX_CLEAR}; i++) {
    if (i >= uClearN) break;
    vec4 r = uClear[i];
    vec2 q = max(max(r.xy - c, c - r.zw), 0.0);
    keep *= smoothstep(uClearSoft.x, uClearSoft.x + uClearSoft.y, length(q));
  }
  vOn = on * mix(0.55, 1.0, aLamp.w) * uIntro * keep;
  // champagne-white lamps gather in patches; the rest are blue
  float f = sin(aLamp.z * 0.43 + aLamp.x * 1.31) * cos(aLamp.z * 0.17 - aLamp.x * 0.7 + 0.6);
  vChamp = smoothstep(0.18, 0.42, f);
  vUv = aCorner * HALO;
  vec2 p = aCenter + (aAxisA * aCorner.x + aAxisB * aCorner.y) * HALO;
  vec2 dev = uOffset + p * uScale;
  vec2 clip = dev / uRes * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in float vOn;
in float vChamp;
out vec4 outColor;
void main() {
  if (vOn < 0.003) discard;
  float d = length(vUv);
  float aa = fwidth(d) * 0.9;
  float core = 1.0 - smoothstep(0.92 - aa, 0.92 + aa, d);
  float hot = 1.0 - smoothstep(0.0, 0.62, d);
  float halo = exp(-max(d - 0.85, 0.0) * 2.6) * (1.0 - core) * 0.34;
  vec3 blue = vec3(0.30, 0.76, 0.84); // teal-cyan of the wave reference
  vec3 champ = vec3(0.914, 0.847, 0.749); // hero beige, --color-daylight #e9d8bf
  vec3 tint = mix(blue, champ, vChamp);
  vec3 col = tint * (core * 1.15 + halo) + vec3(1.0) * hot * core * 0.7;
  outColor = vec4(col * vOn, 0.0);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function waveTable() {
  // fixed per-sheet rhythm: similar speeds, never in lockstep
  const t = new Float32Array(LAYERS * 4);
  for (let k = 0; k < LAYERS; k++) {
    t[k * 4] = 4.6 + 1.3 * Math.sin(k * 2.1); // wavelength, metres along the sheet
    t[k * 4 + 1] = 5.8 + 1.1 * Math.cos(k * 1.7); // seconds per pass
    t[k * 4 + 2] = k * 1.93; // phase
    t[k * 4 + 3] = 0.3 + 0.12 * Math.sin(k * 0.9); // rows lag slightly: a slanted wavefront
  }
  return t;
}

function objectPosition(img: HTMLImageElement | null): [number, number] {
  if (!img) return [0.5, 0.5];
  const parts = getComputedStyle(img).objectPosition.split(' ');
  const pct = (v: string | undefined) => (v && v.endsWith('%') ? parseFloat(v) / 100 : 0.5);
  return [pct(parts[0]), pct(parts[1])];
}

async function loadLamps(phone: boolean): Promise<LampSet> {
  const mod = phone
    ? await import('../assets/prices/lamps-phone.json')
    : await import('../assets/prices/lamps-desktop.json');
  return mod.default as LampSet;
}

export default function WaveLights({ plateRef }: { plateRef: RefObject<HTMLImageElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) {
      canvas.dataset.state = 'off';
      return;
    }
    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) {
      canvas.dataset.state = 'off';
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      canvas.dataset.state = 'off';
      return;
    }
    gl.useProgram(prog);
    const loc = (n: string) => gl.getUniformLocation(prog, n);
    const uRes = loc('uRes');
    const uScale = loc('uScale');
    const uOffset = loc('uOffset');
    const uTime = loc('uTime');
    const uIntro = loc('uIntro');
    const uClear = loc('uClear');
    const uClearN = loc('uClearN');
    const uClearSoft = loc('uClearSoft');
    const clearBoxes = new Float32Array(MAX_CLEAR * 4);
    let dprNow = 1;
    gl.uniform4fv(loc('uWave'), waveTable());

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const corners = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aCorner = gl.getAttribLocation(prog, 'aCorner');
    gl.enableVertexAttribArray(aCorner);
    gl.vertexAttribPointer(aCorner, 2, gl.FLOAT, false, 0, 0);

    const inst = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    const bytes = STRIDE * 4;
    const attr = (name: string, size: number, offset: number) => {
      const a = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, size, gl.FLOAT, false, bytes, offset * 4);
      gl.vertexAttribDivisor(a, 1);
    };
    attr('aCenter', 2, 0);
    attr('aAxisA', 2, 2);
    attr('aAxisB', 2, 4);
    attr('aLamp', 4, 6);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.clearColor(0, 0, 0, 0);

    const phoneMq = window.matchMedia(PHONE_QUERY);
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let count = 0;
    let plate = { w: 1, h: 1 };
    let raf = 0;
    let last = 0;
    let alive = true;
    let ready = false;
    const start = performance.now();

    const upload = (set: LampSet) => {
      const n = Math.floor(set.d.length / STRIDE);
      const f = new Float32Array(n * STRIDE);
      const scale = [10, 10, 100, 100, 100, 100, 1, 1, 1000, 100];
      for (let i = 0; i < n * STRIDE; i++) f[i] = set.d[i] / scale[i % STRIDE];
      gl.bindBuffer(gl.ARRAY_BUFFER, inst);
      gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW);
      count = n;
      plate = { w: set.w, h: set.h };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      dprNow = dpr;
      const vw = canvas.clientWidth;
      const vh = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(vw * dpr));
      canvas.height = Math.max(1, Math.round(vh * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      // follow the plate's object-fit: cover and object-position exactly
      const s = Math.max(vw / plate.w, vh / plate.h);
      const [px, py] = objectPosition(plateRef.current);
      const ox = (vw - plate.w * s) * px;
      const oy = (vh - plate.h * s) * py;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uScale, s * dpr);
      gl.uniform2f(uOffset, ox * dpr, oy * dpr);
      gl.uniform2f(uClearSoft, CLEAR_MARGIN * dpr, CLEAR_FEATHER * dpr);
    };

    const measureClear = () => {
      // read every frame: entrances, scrolling and font loading all move the text
      const base = canvas.getBoundingClientRect();
      let n = 0;
      for (const el of document.querySelectorAll(CLEAR_SELECTOR)) {
        if (n >= MAX_CLEAR) break;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.bottom < base.top || r.top > base.bottom) continue;
        clearBoxes.set(
          [(r.left - base.left) * dprNow, (r.top - base.top) * dprNow, (r.right - base.left) * dprNow, (r.bottom - base.top) * dprNow],
          n * 4,
        );
        n++;
      }
      gl.uniform4fv(uClear, clearBoxes);
      gl.uniform1i(uClearN, n);
    };

    const draw = (now: number) => {
      measureClear();
      const t = motionMq.matches ? STILL_TIME : (now - start) / 1000;
      const intro = motionMq.matches ? 1 : Math.min(1, Math.max(0, (t - 0.9) / 1.6));
      gl.uniform1f(uTime, t);
      gl.uniform1f(uIntro, intro * intro * (3 - 2 * intro));
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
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
      if (!ready || !alive) return;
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

    const choose = () => {
      loadLamps(phoneMq.matches)
        .then((set) => {
          if (!alive) return;
          upload(set);
          resize();
          ready = true;
          run();
        })
        .catch(() => {
          canvas.dataset.state = 'off';
        });
    };

    const onResize = () => {
      if (!ready) return;
      resize();
      if (motionMq.matches) draw(performance.now());
    };
    const onScroll = () => {
      if (ready && motionMq.matches) draw(performance.now());
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      alive = false;
      canvas.dataset.state = 'off';
    };

    choose();
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    document.addEventListener('visibilitychange', run);
    phoneMq.addEventListener('change', choose);
    motionMq.addEventListener('change', run);
    canvas.addEventListener('webglcontextlost', onLost);

    return () => {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll, { capture: true });
      document.removeEventListener('visibilitychange', run);
      phoneMq.removeEventListener('change', choose);
      motionMq.removeEventListener('change', run);
      canvas.removeEventListener('webglcontextlost', onLost);
      // free what this effect made, but keep the context: a remount reuses it
      gl.deleteBuffer(inst);
      gl.deleteBuffer(corners);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [plateRef]);

  return <canvas ref={canvasRef} data-wave-lights className="absolute inset-0 w-full h-full" />;
}
