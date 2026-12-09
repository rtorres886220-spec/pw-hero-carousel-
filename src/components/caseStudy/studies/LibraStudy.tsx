import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { PrismaticActionButton } from '../../PrismaticContactButton';
import BriefComposer from '../BriefComposer';
import {
  BODY,
  Caption,
  ClosingStatement,
  CODE_PANEL,
  Em,
  HairlineGrid,
  HeaderFacts,
  LEDE,
  MONO_LABEL,
  MONO_SMALL,
  Section,
  Statement,
  Steps,
  StudyFooter,
  TEXT_LINK,
  TITLE,
  toggleClass,
} from '../kit';
import { LIBRA_SYSTEMS, PALETTE_STRIPS, type LibraSystem } from './libraData';

const SPECIMEN_FONT = "'Libra Specimen', 'Geist Variable', sans-serif";

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- WCAG 2.x contrast, computed from the token values ---------- */
function lum(hex: string): number {
  const h = hex.replace('#', '');
  const c = [0, 2, 4].map((i) => {
    const v = parseInt(h.substr(i, 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a: string, b: string): number {
  const x = lum(a);
  const y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function grade(r: number): string {
  return r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'AA Lg' : '—';
}
const fmt = (r: number) => (Math.floor(r * 100) / 100).toFixed(2) + ':1';

/* Token names resolve through the same aliases as the original stylesheet. */
const ALIAS: Record<string, string> = {
  '--nv-ink-hi': '--pw-white',
  '--nv-peri': '--pw-glow',
  '--nv-focus': '--pw-white',
  '--pa-0': '--tt-surface',
  '--pa-2': '--tt-mist',
  '--pa-ink-hi': '--tt-navy',
  '--pa-peri': '--pw-glow-ink',
  '--pa-err': '--tt-red',
};
function tok(sys: LibraSystem, name: string): string {
  return sys.tokens[name] ?? sys.tokens[ALIAS[name]] ?? '';
}

const TOK = {
  nv: [['--nv-0', 'Surface 0', 0], ['--nv-1', 'Surface 1', 0], ['--nv-2', 'Surface 2', 0], ['--nv-line', 'Hairline', 0], ['--nv-ink-hi', 'Ink high', 1], ['--nv-ink', 'Ink', 1], ['--nv-muted', 'Ink muted', 1], ['--nv-peri', 'Accent · periwinkle', 1], ['--nv-focus', 'Focus ring', 1], ['--nv-err', 'Status · error', 1], ['--nv-ok', 'Status · success', 1], ['--nv-warn', 'Status · warning', 1]],
  pa: [['--pa-0', 'Surface 0', 0], ['--pa-1', 'Surface 1', 0], ['--pa-2', 'Surface 2', 0], ['--pa-line', 'Hairline', 0], ['--pa-ink-hi', 'Ink high', 1], ['--pa-ink', 'Ink', 1], ['--pa-muted', 'Ink muted', 1], ['--pa-peri', 'Accent · periwinkle', 1], ['--pa-focus', 'Focus ring · core', 1], ['--pa-err', 'Status · error', 1], ['--pa-ok', 'Status · success', 1], ['--pa-warn', 'Status · warning', 1]],
} as const;

function minInkContrast(sys: LibraSystem): number {
  let m = Infinity;
  (['nv', 'pa'] as const).forEach((k) => {
    const bg = tok(sys, k === 'nv' ? '--nv-0' : '--pa-0');
    TOK[k].forEach(([name, , ink]) => {
      if (ink) m = Math.min(m, ratio(tok(sys, name), bg));
    });
  });
  return m;
}

/* ---------- 01 type scale ---------- */
const SCALE = [
  { n: 'Display', px: 96, lh: 0.96, tr: -0.06, w: 300 },
  { n: 'Heading 1', px: 56, lh: 1.04, tr: -0.05, w: 400 },
  { n: 'Heading 2', px: 40, lh: 1.1, tr: -0.045, w: 300 },
  { n: 'Heading 3', px: 28, lh: 1.18, tr: -0.035, w: 400 },
  { n: 'Body large', px: 20, lh: 1.5, tr: -0.015, w: 300 },
  { n: 'Body', px: 16, lh: 1.55, tr: -0.01, w: 300 },
  { n: 'Label', px: 13, lh: 1.35, tr: 0.02, w: 400, up: true },
] as const;
const trackLabel = (tr: number) => (tr > 0 ? '+' : '−') + Math.abs(Math.round(tr * 1000) / 10) + '%';

const PLATE_H = 180;
const BASELINE = 128;
const GLYPH_PX = 112;

/** Hxg set on its real baseline; cap and x-height lines measured from the face. */
function GlyphPlate({
  weight,
  tracking,
  onRatio,
}: {
  weight: number;
  tracking: number;
  onRatio: (value: string) => void;
}) {
  const [m, setM] = useState<{ cap: number; xh: number } | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [w, setW] = useState(400);
  useEffect(() => {
    const el = svgRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => setW(Math.max(1, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    let alive = true;
    const measure = () => {
      const ctx = document.createElement('canvas').getContext('2d');
      if (!ctx) return;
      ctx.font = `${weight} ${GLYPH_PX}px 'Libra Specimen'`;
      const cap = ctx.measureText('H').actualBoundingBoxAscent;
      const xh = ctx.measureText('x').actualBoundingBoxAscent;
      if (!alive || !cap) return;
      setM({ cap, xh });
      onRatio((xh / cap).toFixed(3));
    };
    if (document.fonts?.load) document.fonts.load(`${weight} 40px 'Libra Specimen'`).then(measure, measure);
    else measure();
    return () => {
      alive = false;
    };
  }, [weight, onRatio]);

  const capY = m ? BASELINE - m.cap : null;
  const xY = m ? BASELINE - m.xh : null;
  const lineLabel = 'font-mono text-[10.5px] font-light tracking-[0.04em] uppercase';
  return (
    <svg ref={svgRef} viewBox={`0 0 ${w} ${PLATE_H}`} className="block w-full h-[180px] border-b border-ink/15" aria-hidden="true">
      {capY != null && (
        <>
          <line x1="0" x2={w} y1={capY} y2={capY} stroke="#111111" strokeOpacity=".25" />
          <text x={w - 8} y={capY - 5} textAnchor="end" className={lineLabel} fill="#111111" fillOpacity=".7">CAP HEIGHT</text>
        </>
      )}
      {xY != null && (
        <>
          <line x1="0" x2={w} y1={xY} y2={xY} stroke="#111111" strokeOpacity=".25" />
          <text x={w - 8} y={xY - 5} textAnchor="end" className={lineLabel} fill="#111111" fillOpacity=".7">X-HEIGHT</text>
        </>
      )}
      <line x1="0" x2={w} y1={BASELINE} y2={BASELINE} stroke="#111111" strokeOpacity=".6" />
      <text x={w - 8} y={BASELINE - 5} textAnchor="end" className={lineLabel} fill="#111111" fillOpacity=".7">BASELINE</text>
      <text x="16" y={BASELINE} fill="#111111" style={{ fontFamily: SPECIMEN_FONT, fontWeight: weight, fontSize: GLYPH_PX, letterSpacing: `${tracking}em` }}>
        Hxg
      </text>
    </svg>
  );
}

function TypeScale() {
  const [cur, setCur] = useState(0);
  const [words, setWords] = useState('');
  const [boxW, setBoxW] = useState(400);
  const [xOverCap, setXOverCap] = useState<string>('—');
  const boxRef = useRef<HTMLDivElement | null>(null);
  const s = SCALE[cur];

  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setBoxW(el.clientWidth));
    ro.observe(el);
    setBoxW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const maxPx = Math.max(20, Math.floor(boxW / 7.5));
  const shown = Math.min(s.px, maxPx);
  const sampleStyle: CSSProperties = {
    fontFamily: SPECIMEN_FONT,
    fontSize: `${shown}px`,
    lineHeight: s.lh,
    letterSpacing: `${s.tr}em`,
    fontWeight: s.w,
    textTransform: 'up' in s && s.up ? 'uppercase' : 'none',
  };

  return (
    <div className="mt-2 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <ul className="lg:col-span-6 divide-y divide-ink/10 border-t border-b border-ink/10">
        {SCALE.map((row, i) => (
          <li key={row.n}>
            <button type="button" aria-pressed={i === cur} onClick={() => setCur(i)} className="w-full py-3.5 flex items-baseline justify-between gap-4 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40">
              <span className={`font-display display-hero-axis text-[clamp(1.3rem,2.2vw,1.85rem)] leading-[1.1] tracking-[-0.03em] transition-colors ${i === cur ? 'text-ink' : 'text-ink/50'}`}>{row.n}</span>
              <span className={`${MONO_SMALL} tabular-nums`}>
                {row.px} / {row.lh.toFixed(2)} / {trackLabel(row.tr)}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="lg:col-span-6">
        <div className="border border-ink/15">
          <div className="px-4 py-2.5 border-b border-ink/15 flex items-center justify-between gap-4">
            <span className={MONO_SMALL}>
              Specimen · <span className="text-ink">{s.n}</span>
            </span>
            <span className={MONO_SMALL}>Plus Jakarta Sans {s.w}</span>
          </div>
          <GlyphPlate weight={s.w} tracking={s.tr} onRatio={setXOverCap} />
          <div ref={boxRef} className="px-4 py-5 min-h-[150px] border-b border-ink/15">
            <p className="text-ink break-words" style={sampleStyle}>
              {words.trim() || 'Set by hand, measured by eye.'}
            </p>
            <small className={`block mt-3 ${MONO_SMALL}`}>
              {shown === s.px ? 'Sample shown at true size' : `Sample scaled to ${shown}px to fit · true size ${s.px}px`}
            </small>
          </div>
          <dl className="grid grid-cols-4 divide-x divide-ink/10">
            {[
              ['Size', `${s.px}px`],
              ['Leading', s.lh.toFixed(2)],
              ['Tracking', trackLabel(s.tr)],
              ['x / cap', xOverCap],
            ].map(([k, v]) => (
              <div key={k} className="px-3 py-2.5">
                <dt className={MONO_SMALL}>{k}</dt>
                <dd className="mt-1 text-[13px] font-light text-ink tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <label className="block mt-5">
          <span className="sr-only">Try your own words in the specimen</span>
          <input
            type="text"
            maxLength={80}
            autoComplete="off"
            value={words}
            onChange={(e) => setWords(e.target.value)}
            placeholder="Type your own words…"
            className="w-full bg-transparent border-0 border-b border-ink/30 focus:border-ink px-0 py-2 text-[15px] font-light text-ink placeholder:text-ink/45 focus:outline-none"
          />
        </label>
        <Caption>Leading and tracking tuned per step by eye · metrics measured live from the font</Caption>
      </div>
    </div>
  );
}

/* ---------- 02 tokens ---------- */

function SystemPicker({ idx, onPick }: { idx: number; onPick: (i: number) => void }) {
  return (
    <div role="group" aria-label="Colour system" className="flex flex-wrap gap-2">
      {LIBRA_SYSTEMS.map((sys, i) => (
        <button key={sys.id} type="button" aria-pressed={i === idx} aria-label={`${sys.name}: ${sys.sub}`} onClick={() => onPick(i)} className={toggleClass(i === idx, 'pl-2 pr-3 inline-flex items-center gap-2 text-[13px] font-light')}>
          <span aria-hidden="true" className="w-4 h-4 border border-ink/20" style={{ background: `conic-gradient(from 210deg, ${sys.tokens['--pw-glow']} 0 33.3%, ${sys.tokens['--nv-0']} 0 66.6%, ${sys.tokens['--tt-surface']} 0)` }} />
          {sys.name}
        </button>
      ))}
    </div>
  );
}

function TokenColumn({ sys, k }: { sys: LibraSystem; k: 'nv' | 'pa' }) {
  const bgName = k === 'nv' ? '--nv-0' : '--pa-0';
  const bg = tok(sys, bgName);
  return (
    <div>
      <h3 className="flex items-baseline justify-between gap-4 pb-3 border-b border-ink/15">
        <span className={TITLE}>{k === 'nv' ? sys.dark : sys.light}</span>
        <span className={MONO_SMALL}>Contrast vs {bgName.slice(2)}</span>
      </h3>
      <ul className="divide-y divide-ink/10 border-b border-ink/10">
        {TOK[k].map(([name, label, ink]) => {
          const hex = tok(sys, name);
          const r = ratio(hex, bg);
          return (
            <li key={name} className="py-2 grid grid-cols-[26px_1fr_auto_auto] items-center gap-3">
              <span aria-hidden="true" className="w-[22px] h-[22px] border border-ink/20" style={{ background: hex }} />
              <span className="min-w-0">
                <span className="block font-mono text-[11px] font-light text-ink">{name}</span>
                <small className="block text-[11.5px] font-light text-ink/70">{label.replace('periwinkle', sys.accent)}</small>
              </span>
              <span className="font-mono text-[10.5px] font-light text-ink/80 tabular-nums">{hex}</span>
              <span className="font-mono text-[10.5px] font-light text-ink/80 tabular-nums text-right min-w-[92px]">
                {ink ? (
                  <>
                    {fmt(r)} <b className="font-normal text-ink">{grade(r)}</b>
                  </>
                ) : (
                  <span aria-label="surface">—</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ReleaseCard({ sys, pol }: { sys: LibraSystem; pol: 'nv' | 'pa' }) {
  const t = (n: string) => tok(sys, `--${pol}-${n}`);
  const surface = t('0');
  return (
    <div className="p-6 border" style={{ background: surface, borderColor: t('line'), color: t('ink'), fontFamily: SPECIMEN_FONT }}>
      <div className="flex items-center justify-between gap-4 font-mono text-[10.5px] tracking-[0.06em] uppercase" style={{ color: t('muted') }}>
        <span>Libra · Release</span>
        <b className="font-normal" style={{ color: t('ink-hi') }}>v2.4 · Passing</b>
      </div>
      <h4 className="mt-5 text-[24px] font-light tracking-[-0.02em]" style={{ color: t('ink-hi') }}>
        Token audit complete
      </h4>
      <p className="mt-2 text-[14px] font-light leading-[1.55]">
        Every surface and ink pair in this release clears its contrast target in both polarities.
      </p>
      <div className="mt-5 h-[3px]" style={{ background: t('line') }}>
        <i className="block h-full w-[72%]" style={{ background: t('peri') }} />
      </div>
      <div className="mt-2 flex justify-between text-[12px] font-light" style={{ color: t('muted') }}>
        <span>Components migrated</span>
        <span>72%</span>
      </div>
      <div className="mt-5 flex gap-2 text-[13px]">
        <span className="px-4 py-2 rounded-full" style={{ background: t('ink-hi'), color: surface }}>
          Review
        </span>
        <span className="px-4 py-2 rounded-full border" style={{ borderColor: t('line'), color: t('ink-hi') }}>
          Changelog
        </span>
      </div>
    </div>
  );
}

/* ---------- 03 components ---------- */

const NARROW_QUERY = '(max-width: 639px)';

function useNarrowStage(): boolean {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia(NARROW_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(NARROW_QUERY);
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  return narrow;
}

function Anatomy({ sys }: { sys: LibraSystem }) {
  const [show, setShow] = useState({ rl: true, hit: false, focus: false });
  const ink = tok(sys, '--pa-ink-hi');
  const label = tok(sys, '--nv-ink-hi');
  const contrast = ratio(label, ink);
  const narrow = useNarrowStage();
  const Z = narrow ? 1.25 : 2;
  const pillStyle: CSSProperties = {
    height: 52 * Z,
    width: 158 * Z,
    paddingInline: 29 * Z,
    background: ink,
    color: label,
    fontFamily: SPECIMEN_FONT,
    fontSize: 15 * Z,
    letterSpacing: '0.04em',
    outline: show.focus ? `${3 * Z}px solid ${tok(sys, '--pa-focus')}` : undefined,
    outlineOffset: show.focus ? 3 * Z : undefined,
  };
  const states = [
    { cap: 'Default', note: 'ink', style: { background: ink } },
    { cap: 'Hover', note: sys.tokens['--pill-hi'], style: { background: sys.tokens['--pill-hi'] } },
    { cap: 'Focus', note: 'halo', style: { background: ink, outline: `3px solid ${tok(sys, '--pa-focus')}`, outlineOffset: 3 } },
    { cap: 'Pressed', note: '.97×', style: { background: ink, transform: 'scale(.97)' } },
    { cap: 'Disabled', note: 'muted', style: { background: tok(sys, '--pa-2'), color: tok(sys, '--pa-muted') } },
  ];

  return (
    <>
      <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 border border-ink/15">
          <div className="px-4 py-2.5 border-b border-ink/15 flex items-center justify-between">
            <span className={MONO_SMALL}>Primary action · pill</span>
            <span className={MONO_SMALL}>{Z * 100}%</span>
          </div>
          <div className="relative h-[300px] overflow-hidden flex items-center justify-center">
            <div className="relative">
              {show.hit && <span aria-hidden="true" className="absolute -inset-x-0 -inset-y-0 border border-dashed border-ink/60" />}
              <span className="inline-flex items-center justify-center rounded-full whitespace-nowrap" style={pillStyle} aria-hidden="true">
                Commission
              </span>
              {show.rl && (
                <>
                  <span aria-hidden="true" className="absolute left-0 right-0 -top-6 border-t border-ink/70">
                    <em className={`absolute left-1/2 -translate-x-1/2 -top-5 not-italic ${MONO_SMALL}`}>158px</em>
                  </span>
                  <span aria-hidden="true" className="absolute top-0 bottom-0 -right-6 border-l border-ink/70">
                    <em className={`absolute left-2 top-1/2 -translate-y-1/2 not-italic ${MONO_SMALL}`}>52px</em>
                  </span>
                  <span aria-hidden="true" className="absolute left-0 w-[58px] -bottom-6 border-t border-ink/70">
                    <em className={`absolute left-1/2 -translate-x-1/2 top-1 not-italic ${MONO_SMALL}`}>29</em>
                  </span>
                  <span aria-hidden="true" className="absolute right-0 w-[58px] -bottom-6 border-t border-ink/70">
                    <em className={`absolute left-1/2 -translate-x-1/2 top-1 not-italic ${MONO_SMALL}`}>29</em>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="lg:col-span-4">
          <div className="space-y-2">
            {([
              ['rl', 'Redlines'],
              ['hit', 'Hit area'],
              ['focus', 'Focus ring'],
            ] as const).map(([key, name]) => (
              <button key={key} type="button" aria-pressed={show[key]} onClick={() => setShow((p) => ({ ...p, [key]: !p[key] }))} className={toggleClass(show[key], 'w-full px-3 flex items-center justify-between font-mono text-[11px] font-light tracking-[0.05em] uppercase')}>
                {name}
                <span aria-hidden="true" className={`w-7 h-3.5 border border-ink/60 relative`}>
                  <span className={`absolute top-[2px] w-2 h-2 bg-ink transition-[left] ${show[key] ? 'left-[15px]' : 'left-[2px]'}`} />
                </span>
              </button>
            ))}
          </div>
          <dl className="mt-5 divide-y divide-ink/10 border-t border-b border-ink/10" aria-live="polite">
            {[
              ['Height', '52px'],
              ['Width', '158px'],
              ['Inline padding', '29px'],
              ['Label contrast', `${fmt(contrast)} ${grade(contrast)}`],
            ].map(([k, v]) => (
              <div key={k} className="py-2.5 flex items-baseline justify-between gap-4 text-[12.5px]">
                <dt className="font-mono text-ink/70 font-light uppercase tracking-[0.04em] text-[10.5px]">{k}</dt>
                <dd className="font-light text-ink tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4" aria-label="Interaction states">
        {states.map((st) => (
          <figure key={st.cap}>
            <div className="h-[80px] border border-ink/15 flex items-center justify-center">
              <span className="px-5 py-2 rounded-full text-[12px] whitespace-nowrap" style={{ color: label, fontFamily: SPECIMEN_FONT, ...st.style }}>
                Commission
              </span>
            </div>
            <figcaption className={`mt-2 flex justify-between gap-2 ${MONO_SMALL}`}>
              {st.cap}
              <span className="normal-case">{st.note}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}

/* ---------- 04 parity ---------- */

const PARITY_GROUPS: readonly { comment: string; names: readonly string[] }[] = [
  { comment: 'navy', names: ['--nv-0', '--nv-1', '--nv-2', '--nv-line', '--nv-ink-hi', '--nv-ink', '--nv-muted', '--nv-peri', '--nv-focus', '--nv-err', '--nv-ok', '--nv-warn'] },
  { comment: 'ergonomics', names: ['--hit', '--hair', '--ease'] },
  { comment: 'paper', names: ['--pa-0', '--pa-1', '--pa-2', '--pa-line', '--pa-ink-hi', '--pa-ink', '--pa-muted', '--pa-peri', '--pa-focus', '--pa-err', '--pa-ok', '--pa-warn'] },
  { comment: 'rhythm', names: ['--rad', '--pad', '--gap'] },
];
const FIXED: Record<string, string> = {
  '--hit': '44px',
  '--hair': '1px',
  '--ease': 'cubic-bezier(.2,.8,.2,1)',
  '--rad': 'clamp(24px, 2.7vw, 40px)',
  '--pad': 'clamp(20px, 2.8vw, 50px)',
  '--gap': 'clamp(12px, 1.7vw, 24px)',
};

function TokensCss({ sys }: { sys: LibraSystem }) {
  const halves = [PARITY_GROUPS.slice(0, 2), PARITY_GROUPS.slice(2)];
  return (
    <div className={CODE_PANEL}>
      <div className="px-4 py-2.5 border-b border-ink/15 flex items-center justify-between gap-4">
        <span>
          <b className="font-normal text-ink">tokens.css</b>
        </span>
        <span className="text-ink/65">30 tokens · {sys.name}</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 md:divide-x divide-ink/15">
        {halves.map((groups, h) => (
          <pre key={h} className="px-4 py-4 whitespace-pre overflow-x-auto">
            {h === 0 && <div>:root {'{'}</div>}
            {groups.map((g) => (
              <div key={g.comment} className="mb-3 last:mb-0">
                <div className="text-ink/50">{`  /* ${g.comment} */`}</div>
                {g.names.map((n) => {
                  const v = FIXED[n] ?? tok(sys, n);
                  return (
                    <div key={n}>
                      {'  '}
                      {n}:{' '}
                      {!FIXED[n] && <span aria-hidden="true" className="inline-block w-[9px] h-[9px] mr-1.5 border border-ink/25 align-[-1px]" style={{ background: v }} />}
                      {v};
                    </div>
                  );
                })}
              </div>
            ))}
            {h === 1 && <div>{'}'}</div>}
          </pre>
        ))}
      </div>
    </div>
  );
}

/* ---------- page ---------- */

function SwatchStrip({ hexes }: { hexes: readonly string[] }) {
  return (
    <>
      <div className="flex h-10 border border-ink/15">
        {hexes.map((hex) => (
          <span key={hex} className="flex-1" style={{ background: `#${hex}` }} />
        ))}
      </div>
      <div className="mt-1.5 flex">
        {hexes.map((hex) => (
          <span key={hex} className="flex-1 font-mono text-[10.5px] font-light tracking-[0.02em] text-ink/70 tabular-nums truncate">
            {hex}
          </span>
        ))}
      </div>
    </>
  );
}

export default function LibraStudy() {
  const [idx, setIdx] = useState(0);
  const [pol, setPol] = useState<'nv' | 'pa'>('nv');
  const sys = LIBRA_SYSTEMS[idx];
  const minContrast = useMemo(() => minInkContrast(sys), [sys]);

  return (
    <>
      <Section label="PromptWorks Libra">
        <Statement as="h2" split>
          A design system, set by hand and built to <Em>outlast the sprint.</Em>
        </Statement>
        <p className={`mt-6 ${LEDE}`}>
          Libra is PromptWorks’ design systems practice: optical type scales,
          dual-polarity tokens and measured components, carried 1:1 from Figma
          into production code.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-6">
          <PrismaticActionButton label="Commission a system" onClick={() => scrollToId('libra-talk')} />
          <button type="button" onClick={() => scrollToId('libra-type')} className={`${TEXT_LINK} text-[13.5px] font-light cursor-pointer`}>
            Explore the typography
          </button>
        </div>
        <div className="mt-10">
          <HeaderFacts
            cells={[
              { main: '01 — Type', sub: 'Plus Jakarta Sans · 200–500 · Optical scale · hand-tuned' },
              { main: '02 — Tokens', sub: 'peri · nv-0 · camel · pa-ink · nv-2 · sky · red · mist' },
              { main: '03 — Component', sub: '8pt grid · 44px target' },
            ]}
          />
        </div>

        <div className="mt-12">
          <div className="flex flex-wrap items-baseline justify-between gap-3 pb-3 border-b border-ink/15">
            <span className={MONO_LABEL}>Palette study · six systems</span>
            <span className={MONO_SMALL}>50 swatches · 11 plates</span>
          </div>
          <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-5">
            {PALETTE_STRIPS.map((strip) => (
              <li key={strip.join('')} className={strip.length > 6 ? 'sm:col-span-2' : ''}>
                {strip.length > 6 ? (
                  <>
                    <div className="sm:hidden space-y-3">
                      <SwatchStrip hexes={strip.slice(0, 5)} />
                      <SwatchStrip hexes={strip.slice(5)} />
                    </div>
                    <div className="hidden sm:block">
                      <SwatchStrip hexes={strip} />
                    </div>
                  </>
                ) : (
                  <SwatchStrip hexes={strip} />
                )}
              </li>
            ))}
          </ul>
          <p className={`mt-6 ${MONO_SMALL}`}>{LIBRA_SYSTEMS.map((s) => s.name).join(' · ')}</p>
        </div>
      </Section>

      <Section label="About the studio">
        <Statement split>
          Libra is the design systems practice inside PromptWorks Studio. Named
          for the scales: every type step, token and component is weighed by a
          person and drawn by hand, so the system holds its balance and has{' '}
          <Em>a voice of its own</Em> rather than the average of a template.
        </Statement>
      </Section>

      <Section id="libra-type" index="01" label="Type scale">
        <TypeScale />
      </Section>

      <Section index="02" label="Tokens">
        <Statement split>
          Two polarities, one accent. <Em>Deep {sys.deep}</Em> for product
          surfaces, <Em>editorial {sys.paper}</Em> for reading, a single{' '}
          {sys.accent} kept for the finest points, and every ink checked against
          its own surface before it ships.
        </Statement>
        <div className="mt-10">
          <div className={`pb-3 ${MONO_SMALL}`}>
            System {String(idx + 1).padStart(2, '0')} / {String(LIBRA_SYSTEMS.length).padStart(2, '0')} · {sys.sub}
          </div>
          <SystemPicker idx={idx} onPick={setIdx} />
        </div>
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-10">
          <TokenColumn sys={sys} k="nv" />
          <TokenColumn sys={sys} k="pa" />
        </div>
        <div className="mt-14 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div>
            <h3 className={TITLE}>Same component, either polarity.</h3>
            <p className={`mt-2 max-w-[46ch] ${BODY}`}>
              The card reads only semantic tokens (surface, line, ink, accent).
              Flip the polarity and nothing in the component changes but the
              values underneath it.
            </p>
            <div role="group" aria-label="Preview polarity" className="mt-6 flex gap-2">
              {(['nv', 'pa'] as const).map((p) => (
                <button key={p} type="button" aria-pressed={pol === p} onClick={() => setPol(p)} className={toggleClass(pol === p, 'px-4 font-mono text-[11px] font-light tracking-[0.05em] uppercase')}>
                  {p === 'nv' ? sys.dark : sys.light}
                </button>
              ))}
            </div>
          </div>
          <ReleaseCard sys={sys} pol={pol} />
        </div>
      </Section>

      <Section index="03" label="Components">
        <Statement split>
          Components are specified the way a printer specs a page: every edge,
          gap and hit area measured, with <Em>no target under 44px</Em> and
          every state drawn before it is built.
        </Statement>
        <Anatomy sys={sys} />
      </Section>

      <Section label="How a system is set">
        <Statement split>
          Directed personally by the studio principal, from first principles. No
          generated kits, no borrowed defaults: <Em>judgment at every step</Em>,
          and a system your team can keep running without us.
        </Statement>
        <div className="mt-12">
          <HairlineGrid
            items={[
              { title: 'Set by hand', body: 'Optical decisions a ratio can’t make: tracking, leading and weight tuned per step.' },
              { title: 'Two polarities', body: `${sys.dark} and ${sys.light.toLowerCase()} from one semantic layer, so dark mode is designed, not inverted.` },
              { title: '1:1 parity', body: 'The same token names in Figma and in code, so design and build never drift apart.' },
            ]}
          />
        </div>
        <div className="mt-14">
          <Steps
            steps={[
              { title: 'Audit', body: 'Inventory the UI you have, its drift and its debt.' },
              { title: 'Foundation', body: 'Type, grid, colour and polarity, set from first principles.' },
              { title: 'Components', body: 'Measured, stateful specs, drawn before they are built.' },
              { title: 'Governance', body: 'Naming, versioning and review so the system holds.' },
            ]}
          />
        </div>
      </Section>

      <Section index="04" label="Parity">
        <Statement split>
          The tokens in the panel below are the ones the original Libra page
          reads live from its own stylesheet.{' '}
          <Em>That page is built on the system it describes.</Em>
        </Statement>
        <div className="mt-10">
          <TokensCss sys={sys} />
        </div>
        <ol className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-x-10">
          {[
            ['Foundational type & grid scales', 'An optical type scale and a 12-column, 8pt grid your whole product can stand on.'],
            ['Dual-polarity token architecture', `Semantic surface, line, ink and accent tokens for ${sys.deep} and ${sys.paper}.`],
            ['Hand-crafted component specs', 'Redlined anatomy, every interaction state, 44px+ touch targets.'],
            ['Figma-to-production governance', 'Shared names, versioned releases and a review rhythm your team owns.'],
          ].map(([t, d], i) => (
            <li key={t} className="py-4 border-t border-ink/15 grid grid-cols-[36px_1fr] gap-2">
              <span className={`${MONO_SMALL} tabular-nums pt-1`}>{String(i + 1).padStart(2, '0')}</span>
              <span>
                <b className={`block font-normal ${TITLE}`}>{t}</b>
                <span className={`block mt-1 ${BODY}`}>{d}</span>
              </span>
            </li>
          ))}
        </ol>
        <dl className="mt-10 grid grid-cols-1 sm:grid-cols-3 border-t border-b border-ink/15 divide-y sm:divide-y-0 sm:divide-x divide-ink/15">
          {[
            ['8+ yrs', 'Principal-led product craft across California and Texas studios'],
            [`${(Math.floor(minContrast * 10) / 10).toFixed(1)}:1`, 'Lowest ink contrast in the system, measured from its tokens'],
            ['1:1', 'Token names shared between Figma and production code'],
          ].map(([v, l]) => (
            <div key={l} className="py-6 sm:px-6 first:sm:pl-0">
              <dd className="font-display display-hero-axis text-[clamp(2.4rem,4vw,3.35rem)] leading-[0.92] tracking-[-0.035em] text-ink tabular-nums">{v}</dd>
              <dt className={`mt-3 ${BODY}`}>{l}</dt>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="libra-talk" label="Commission a system">
        <ClosingStatement first="Set once." second="Built to last." />
        <p className={`mt-6 ${LEDE}`}>
          A design system with a point of view, made by a person, for a team
          that plans to be here in five years.
        </p>
        <div className="mt-10">
          <BriefComposer
            label="Tell us about your product"
            hint="Audit, foundation, components or the whole system."
            placeholder="Tell us about your product and where the UI hurts…"
            subject="Libra — design system inquiry"
          />
        </div>
      </Section>

      <StudyFooter left="Libra · A PromptWorks studio" right="© 2026 PromptWorks" />
    </>
  );
}
