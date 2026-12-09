import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PrismaticActionButton } from '../../PrismaticContactButton';
import BriefComposer, { CopyButton } from '../BriefComposer';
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
  TEXT_BUTTON,
  TEXT_LINK,
  TITLE,
  toggleClass,
} from '../kit';
import {
  AUTO,
  CATN,
  DEFAULT_BUILDER,
  FAQ,
  INDUSTRIES,
  OWN,
  PROCESS,
  RUNGS,
  SCENARIOS,
  STACK,
  SYSTEMS,
  WORK,
  briefText,
  buildBlueprint,
  type Blueprint,
  type BuilderState,
  type TraceRow,
} from './agentworksData';

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** Renders `code` spans from the trace and config text in the mono face. */
function withCode(text: string) {
  return text.split(/(`[^`]+`)/).map((part, i) =>
    part.startsWith('`') ? (
      <code key={i} className="font-mono text-[0.92em] text-ink">
        {part.slice(1, -1)}
      </code>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    )
  );
}

/* ------------------------------ Blueprint diagram ------------------------------ */

const SHORT: Record<string, string> = { 'Microsoft Teams': 'MS Teams', 'Google Calendar': 'G. Calendar' };
const INK = '#111111';
const PAPER = '#e9d8bf';

function BlueprintDiagram({ M, auto }: { M: Blueprint; auto: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const Wd = 700;
  const n = M.agents.length;
  const perRow = n > 4 ? Math.ceil(n / 2) : n;
  const rows = Math.ceil(n / perRow);
  const bw = Math.min(150, (Wd - 48 - (perRow - 1) * 10) / perRow);
  const bh = 46;
  const y0 = 112;
  const rowGap = 62;
  const agentsBottom = y0 + (rows - 1) * rowGap + bh;
  const my = agentsBottom + 34;
  const gy = my + 26 + 12;
  const bandBottom = gy + 18;
  const toolY = bandBottom + 40;
  const tl = M.used.concat(M.gaps.map((g) => '+' + g));
  const perT = tl.length > 7 ? Math.ceil(tl.length / 2) : Math.max(1, tl.length);
  const tRows = Math.ceil(tl.length / perT) || 1;
  const tw = Math.min(118, (Wd - 32 - (perT - 1) * 8) / perT);
  const th = 30;
  const tGap = 10;
  const toolsBottom = toolY + tRows * th + (tRows - 1) * tGap;
  const H = toolsBottom + 96;
  const o = { x: Wd / 2, y: 44 };
  const pos = M.agents.map((_, i) => {
    const r = Math.floor(i / perRow);
    const c = i % perRow;
    const inRow = Math.min(perRow, n - r * perRow);
    const rowW = inRow * bw + (inRow - 1) * 10;
    const x = (Wd - rowW) / 2 + c * (bw + 10);
    const y = y0 + r * rowGap;
    return { x, y, cx: x + bw / 2 };
  });
  const tpos: Record<string, { x: number; y: number }> = {};
  tl.forEach((t, i) => {
    const r = Math.floor(i / perT);
    const c = i % perT;
    const inRow = Math.min(perT, tl.length - r * perT);
    const rowW = inRow * tw + (inRow - 1) * 8;
    tpos[t] = { x: (Wd - rowW) / 2 + c * (tw + 8), y: toolY + r * (th + tGap) };
  });
  const lit =
    hover == null
      ? null
      : new Set(M.agents[hover].tools.concat(M.agents[hover].gaps.map((g) => '+' + g)));
  const cap = 'GUARDRAILS · PERMISSIONS · ' + (auto === 3 ? 'LIMITS' : 'APPROVALS');
  const mono = 'Geist Mono Variable, ui-monospace, monospace';

  return (
    <svg
      viewBox={`0 0 ${Wd} ${H}`}
      className="w-full min-w-[560px] h-auto block"
      role="img"
      aria-label={`Blueprint diagram: orchestrator, ${n} specialist agents, ${M.used.length} connected tools`}
      fontFamily="Geist Variable, sans-serif"
    >
      <rect x="8" y="84" width={Wd - 16} height={bandBottom - 84} fill="none" stroke={INK} strokeOpacity=".4" strokeDasharray="4 5" />
      {M.agents.map((a, i) => {
        const p = pos[i];
        const dim = hover != null && hover !== i;
        return (
          <g key={a.w.id} opacity={dim ? 0.15 : 1}>
            {a.tools.map((t) => (
              <line key={t} x1={p.cx} y1={p.y + bh} x2={tpos[t].x + tw / 2} y2={tpos[t].y} stroke={INK} strokeOpacity={n > 4 ? 0.3 : 0.5} strokeWidth="1" strokeDasharray="2 3" />
            ))}
            {a.gaps.map((g) => (
              <line key={g} x1={p.cx} y1={p.y + bh} x2={tpos['+' + g].x + tw / 2} y2={tpos['+' + g].y} stroke={INK} strokeOpacity=".5" strokeWidth="1" strokeDasharray="1 4" />
            ))}
          </g>
        );
      })}
      {pos.map((p, i) => (
        <path key={i} d={`M${o.x} ${o.y + 20} C ${o.x} ${p.y - 24}, ${p.cx} ${o.y + 36}, ${p.cx} ${p.y}`} fill="none" stroke={INK} strokeOpacity=".55" strokeWidth="1.2" />
      ))}
      <rect x="24" y={my} width={Wd - 48} height="26" fill={INK} fillOpacity=".06" />
      <text x={Wd / 2} y={my + 17} textAnchor="middle" fontSize="11" fill={INK} fontFamily={mono}>
        {'MEMORY + KNOWLEDGE · ' + M.ind.k.join(' · ').toUpperCase()}
      </text>
      <rect x="18" y={gy - 2} width={cap.length * 6.6 + 14} height="17" fill={PAPER} />
      <text x="24" y={gy + 11} fontSize="10" letterSpacing="1" fill={INK} fillOpacity=".75" fontFamily={mono}>
        {cap}
      </text>
      <rect x={o.x - 90} y={o.y - 22} width="180" height="44" rx="22" fill={INK} />
      <text x={o.x} y={o.y + 5} textAnchor="middle" fontSize="13" fill={PAPER}>
        Orchestrator
      </text>
      {M.agents.map((a, i) => {
        const p = pos[i];
        const nm = a.w.a;
        const fs = bw < 110 ? 11 : 12.5;
        const lab = nm.length * fs * 0.56 > bw - 12 ? nm.split(' ')[0] : nm;
        return (
          <g
            key={a.w.id}
            tabIndex={0}
            role="button"
            aria-label={`${nm}: highlight its tools`}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            className="cursor-pointer focus:outline-none"
          >
            <rect x={p.x} y={p.y} width={bw} height={bh} fill={hover === i ? INK : PAPER} stroke={INK} strokeWidth="1" />
            <text x={p.cx} y={p.y + 20} textAnchor="middle" fontSize={fs} fill={hover === i ? PAPER : INK}>
              {lab}
            </text>
            <text x={p.cx} y={p.y + 35} textAnchor="middle" fontSize="9.5" fill={hover === i ? PAPER : INK} fillOpacity=".75" fontFamily={mono}>
              {a.gate ? (auto === 3 ? '◆ LIMIT' : '◆ APPROVAL') : '○ READ-ONLY'}
            </text>
          </g>
        );
      })}
      {tl.map((t) => {
        const gap = t.charAt(0) === '+';
        const label = gap ? 'Add ' + CATN[t.slice(1)] : SHORT[t] || t;
        const q = tpos[t];
        const fs = tw < 80 ? 9.5 : 10.5;
        const maxc = Math.floor((tw - 8) / (fs * 0.56));
        const lab = label.length > maxc ? label.slice(0, maxc - 1) + '…' : label;
        const on = lit?.has(t);
        return (
          <g key={t} opacity={lit && !on ? 0.3 : 1}>
            <rect x={q.x} y={q.y} width={tw} height={th} fill={gap ? PAPER : INK} fillOpacity={gap ? 1 : on ? 0.16 : 0.07} stroke={INK} strokeOpacity={gap ? 0.6 : 0.25} strokeDasharray={gap ? '3 3' : undefined} />
            <text x={q.x + tw / 2} y={q.y + 19} textAnchor="middle" fontSize={fs} fill={INK}>
              {lab}
            </text>
          </g>
        );
      })}
      <text x={Wd / 2} y={toolsBottom + 24} textAnchor="middle" fontSize="10" letterSpacing="1" fill={INK} fillOpacity=".7" fontFamily={mono}>
        YOUR TOOLS · CONNECTED OVER MCP WITH LEAST-PRIVILEGE ACCESS
      </text>
      <rect x="24" y={toolsBottom + 44} width={Wd - 48} height="26" fill={INK} />
      <text x={Wd / 2} y={toolsBottom + 61} textAnchor="middle" fontSize="11" fill={PAPER} fontFamily={mono}>
        EVALS · TRACING · COST + QUALITY MONITORING · AUDIT LOG
      </text>
    </svg>
  );
}

/* ------------------------------ System builder ------------------------------ */

function ChoiceHeading({ n, children, aside }: { n: string; children: string; aside?: string }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 pb-3 border-b border-ink/15 ${MONO_LABEL}`}>
      <span>
        <span className="tabular-nums">{n}</span> &nbsp;{children}
      </span>
      {aside && <span className={MONO_SMALL}>{aside}</span>}
    </div>
  );
}

function SystemBuilder({ onUseBrief }: { onUseBrief: (text: string) => void }) {
  const [S, setS] = useState<BuilderState>(DEFAULT_BUILDER);
  const [warn, setWarn] = useState(false);
  const M = useMemo(() => buildBlueprint(S), [S]);
  const warnTimer = useRef<number | null>(null);
  useEffect(() => () => {
    if (warnTimer.current) window.clearTimeout(warnTimer.current);
  }, []);

  const toggleWork = (id: string) => {
    setS((prev) => {
      if (prev.work.includes(id)) {
        if (prev.work.length === 1) {
          setWarn(true);
          if (warnTimer.current) window.clearTimeout(warnTimer.current);
          warnTimer.current = window.setTimeout(() => setWarn(false), 1600);
          return prev;
        }
        return { ...prev, work: prev.work.filter((w) => w !== id) };
      }
      return { ...prev, work: [...prev.work, id] };
    });
  };
  const toggleTool = (name: string) =>
    setS((prev) => ({
      ...prev,
      tools: prev.tools.includes(name) ? prev.tools.filter((t) => t !== name) : [...prev.tools, name],
    }));

  return (
    <div id="agentworks-builder" className="mt-16 scroll-mt-6">
      <div className={MONO_LABEL}>System builder</div>
      <h3 className="mt-4 font-display display-hero-axis text-[clamp(1.6rem,3vw,2.75rem)] leading-[1.08] tracking-[-0.03em] text-ink max-w-[30ch]">
        Sketch your system in four choices.
      </h3>
      <p className={`mt-4 ${LEDE}`}>
        Pick your industry, the work you want handed off, the tools you already
        run and how much the agents may do on their own. The blueprint on the
        right updates as you go. It is the same first draft we take into a
        discovery call.
      </p>

      <div className="mt-10 grid grid-cols-1 xl:grid-cols-12 gap-10 items-start">
        <div className="xl:col-span-5 space-y-10">
          <fieldset>
            <legend className="w-full">
              <ChoiceHeading n="01">Your industry</ChoiceHeading>
            </legend>
            <div className="mt-4 flex flex-wrap gap-2">
              {INDUSTRIES.map((x) => (
                <button key={x.id} type="button" aria-pressed={S.ind === x.id} onClick={() => setS((p) => ({ ...p, ind: x.id }))} className={toggleClass(S.ind === x.id, 'px-3 text-[13px] font-light')}>
                  {x.n}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="w-full">
              <ChoiceHeading n="02" aside={warn ? 'Keep at least one workflow' : `${S.work.length} of ${WORK.length} selected`}>
                Work to hand off
              </ChoiceHeading>
            </legend>
            <div className="mt-2 divide-y divide-ink/10">
              {WORK.map((w) => {
                const on = S.work.includes(w.id);
                return (
                  <button key={w.id} type="button" aria-pressed={on} onClick={() => toggleWork(w.id)} className="w-full py-3 grid grid-cols-[18px_1fr] gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40">
                    <span aria-hidden="true" className={`mt-[3px] w-[14px] h-[14px] border border-ink/60 flex items-center justify-center ${on ? 'bg-ink' : ''}`}>
                      {on && <span className="block w-[6px] h-[6px] bg-daylight" />}
                    </span>
                    <span>
                      <span className={`block text-[14px] font-light ${on ? 'text-ink' : 'text-ink/70'}`}>{w.n}</span>
                      <span className={`block mt-0.5 ${BODY} ${on ? '' : 'opacity-75'}`}>{w.d}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="w-full">
              <ChoiceHeading n="03">Tools you already run</ChoiceHeading>
            </legend>
            <div className="mt-4 flex flex-wrap gap-2">
              {SYSTEMS.map(([name]) => (
                <button key={name} type="button" aria-pressed={S.tools.includes(name)} onClick={() => toggleTool(name)} className={toggleClass(S.tools.includes(name), 'px-3 text-[13px] font-light')}>
                  {name}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="w-full">
              <ChoiceHeading n="04">How much agents do alone</ChoiceHeading>
            </legend>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-1 gap-2">
              {AUTO.map((a) => (
                <button key={a.id} type="button" aria-pressed={S.auto === a.id} onClick={() => setS((p) => ({ ...p, auto: a.id }))} className={toggleClass(S.auto === a.id, 'p-3 flex flex-col gap-1')}>
                  <span className="text-[14px] font-light">{a.n}</span>
                  <span className="text-[12px] font-light leading-[1.5] text-ink/75">{a.d}</span>
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="xl:col-span-7 border border-ink/15" aria-live="polite">
          <div className="px-5 py-3 border-b border-ink/15 flex items-center justify-between gap-4">
            <span className={MONO_LABEL}>
              Blueprint <span className="text-ink/60">· {M.ind.n}</span>
            </span>
            <span className={MONO_SMALL}>Draft · v0.1</span>
          </div>
          <dl className="grid grid-cols-2 sm:grid-cols-4 border-b border-ink/15 divide-x divide-ink/10">
            {[
              [M.agents.length + 1, 'Agents'],
              [M.used.length, 'Connectors'],
              [M.gates, S.auto === 3 ? 'Limits & escalations' : 'Approval gates'],
              [M.gaps.length, 'Gaps to close'],
            ].map(([value, label]) => (
              <div key={label} className="px-5 py-4">
                <dd className="font-display display-hero-axis text-[2rem] leading-none tracking-[-0.03em] text-ink tabular-nums">{value}</dd>
                <dt className={`mt-2 ${MONO_SMALL}`}>{label}</dt>
              </div>
            ))}
          </dl>
          <p className={`px-5 pt-4 ${MONO_SMALL}`}>Hover or tab to an agent to trace its tools</p>
          <div className="px-3 py-2 overflow-x-auto">
            <BlueprintDiagram M={M} auto={S.auto} />
          </div>
          <div className="px-5 pb-5 divide-y divide-ink/10 border-t border-ink/10">
            <div className="py-3">
              <h4 className="text-[14px] font-light text-ink">
                Orchestrator <span className={`ml-2 ${MONO_SMALL}`}>Routes · plans · hands off</span>
              </h4>
              <p className={`mt-1 ${BODY}`}>Reads each incoming request, picks the right specialist, tracks the job to the end and escalates to a person when confidence is low.</p>
            </div>
            {M.agents.map((a) => (
              <div key={a.w.id} className="py-3">
                <h4 className="text-[14px] font-light text-ink">
                  {a.w.a} <span className={`ml-2 ${MONO_SMALL}`}>{a.w.n}</span>
                </h4>
                <p className={`mt-1 ${BODY}`}>{a.w.d}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {a.tools.map((t) => (
                    <span key={t} className="px-2 py-0.5 border border-ink/15 font-mono text-[10.5px] font-light tracking-[0.04em] uppercase text-ink/80">{t}</span>
                  ))}
                  {a.gaps.map((g) => (
                    <span key={g} className="px-2 py-0.5 border border-dashed border-ink/50 font-mono text-[10.5px] font-light tracking-[0.04em] uppercase text-ink/80">No {CATN[g]} picked</span>
                  ))}
                  {a.gate ? (
                    <span className="px-2 py-0.5 bg-ink text-daylight font-mono text-[10.5px] font-light tracking-[0.04em] uppercase">{(S.auto === 3 ? 'Limit · ' : 'Approval · ') + a.gate}</span>
                  ) : (
                    <span className="px-2 py-0.5 border border-ink/15 font-mono text-[10.5px] font-light tracking-[0.04em] uppercase text-ink/70">Read-only · no approval needed</span>
                  )}
                </div>
              </div>
            ))}
            <div className="py-3">
              <h4 className="text-[14px] font-light text-ink">
                Shared layers <span className={`ml-2 ${MONO_SMALL}`}>Every agent</span>
              </h4>
              <p className={`mt-1 ${BODY}`}>
                Knowledge indexed from your {M.ind.k.join(', ').toLowerCase()}. Memory per customer and per job. Eval suite from your past cases, full tracing and an audit log.
                {M.ind.c ? ' ' + M.ind.c : ''}
              </p>
            </div>
          </div>
          <div className="px-5 py-4 border-t border-ink/15 flex flex-col sm:flex-row sm:items-center gap-4">
            <PrismaticActionButton label="Use this as my brief" onClick={() => onUseBrief(briefText(S) + '\n\nAbout us: ')} />
            <span className={MONO_SMALL}>Counts come from your choices. Scope is confirmed in discovery.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ Production stack ------------------------------ */

function StackExplorer() {
  const [cur, setCur] = useState(0);
  const layer = STACK[cur];
  return (
    <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <ul className="lg:col-span-7 divide-y divide-ink/10 border-t border-b border-ink/10">
        {STACK.map((x, i) => {
          const on = i === cur;
          return (
            <li key={x.n}>
              <button type="button" aria-pressed={on} onClick={() => setCur(i)} className="w-full py-4 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40">
                <span className="grid grid-cols-[32px_1fr_auto] items-baseline gap-3">
                  <span className={`${MONO_SMALL} tabular-nums`}>{String(i + 1).padStart(2, '0')}</span>
                  <span className={`font-display display-hero-axis text-[clamp(1.4rem,2.4vw,2rem)] leading-[1.1] tracking-[-0.03em] transition-colors ${on ? 'text-ink' : 'text-ink/50'}`}>{x.n}</span>
                  <span className={`${MONO_SMALL} text-right`}>{x.m}</span>
                </span>
                <span className={`block pl-[44px] ${BODY} overflow-hidden transition-[opacity,max-height] duration-300 ${on ? 'mt-2 max-h-40 opacity-100' : 'max-h-0 opacity-0'}`}>{x.d}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="lg:col-span-5 lg:sticky lg:top-6">
        <div className={CODE_PANEL}>
          <div className="px-4 py-2.5 border-b border-ink/15 flex items-center justify-between gap-4">
            <b className="font-normal text-ink">{layer.f}</b>
            <span className="text-ink/65 tabular-nums">
              {String(cur + 1).padStart(2, '0')} / {STACK.length}
            </span>
          </div>
          <pre className="px-4 py-4 whitespace-pre overflow-x-auto">
            {layer.c.split('\n').map((ln, i) => {
              const hash = ln.indexOf('#');
              return (
                <div key={i}>
                  {hash > -1 ? (
                    <>
                      {ln.slice(0, hash)}
                      <span className="text-ink/50">{ln.slice(hash)}</span>
                    </>
                  ) : (
                    ln || ' '
                  )}
                </div>
              );
            })}
          </pre>
          <ul className="px-4 py-3 border-t border-ink/15 space-y-1.5 font-sans text-[12.5px]">
            {layer.l.map((t) => (
              <li key={t} className="grid grid-cols-[14px_1fr] gap-1">
                <span aria-hidden="true">–</span>
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>
        <Caption>Illustrative configuration · system values are set during design</Caption>
      </div>
    </div>
  );
}

/* ------------------------------ Run simulator ------------------------------ */

interface TraceLine {
  ts: string;
  who: string;
  msg: string;
  kind?: 'guard' | 'ok';
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function RunSimulator() {
  const [cur, setCur] = useState(0);
  const [lines, setLines] = useState<TraceLine[]>([]);
  const [status, setStatus] = useState<'Idle' | 'Running' | 'Waiting for you' | 'Completed' | 'Completed · handed to a person'>('Idle');
  const [runId, setRunId] = useState('run_—');
  const [gate, setGate] = useState(false);
  const [m, setM] = useState({ s: 0, t: 0, c: 0, g: 0 });
  const timer = useRef<number | null>(null);
  const clock = useRef(0);
  const steps = useRef(0);
  const reduce = prefersReducedMotion();
  const scen = SCENARIOS[cur];
  const traceRef = useRef<HTMLOListElement | null>(null);

  const stop = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);
  useEffect(() => {
    const el = traceRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines, gate]);

  const reset = useCallback(() => {
    stop();
    clock.current = 0;
    steps.current = 0;
    setLines([]);
    setGate(false);
    setM({ s: 0, t: 0, c: 0, g: 0 });
    setRunId('run_—');
    setStatus('Idle');
  }, []);

  const play = (rows: readonly TraceRow[], done: () => void) => {
    let i = 0;
    const next = () => {
      if (i >= rows.length) {
        done();
        return;
      }
      const r = rows[i++];
      clock.current += 0.3 + Math.random() * 0.7;
      steps.current += 1;
      const n = steps.current;
      setM((prev) => ({ ...prev, s: prev.s + 1, t: prev.t + (r[2] ? 1 : 0), c: prev.c + (r[3] ? 1 : 0) }));
      setLines((prev) => [...prev, { ts: clock.current.toFixed(1) + 's', who: r[0], msg: r[1].replace('{n}', String(n)), kind: r[4] }]);
      timer.current = window.setTimeout(next, reduce ? 0 : 520);
    };
    next();
  };

  const run = () => {
    if (status === 'Running' || status === 'Waiting for you') return;
    reset();
    setRunId('run_' + Math.random().toString(16).slice(2, 10));
    setStatus('Running');
    play(scen.pre, () => {
      setGate(true);
      setStatus('Waiting for you');
    });
  };

  const decide = (yes: boolean) => {
    setGate(false);
    setM((prev) => ({ ...prev, g: prev.g + 1 }));
    setStatus('Running');
    play(yes ? scen.yes : scen.no, () => setStatus(yes ? 'Completed' : 'Completed · handed to a person'));
  };

  const busy = status === 'Running' || status === 'Waiting for you';

  return (
    <div className="mt-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Request to run">
          {SCENARIOS.map((x, i) => (
            <button
              key={x.id}
              type="button"
              aria-pressed={i === cur}
              onClick={() => {
                setCur(i);
                reset();
              }}
              className={toggleClass(i === cur, 'px-3 text-[13px] font-light')}
            >
              {x.n}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-5">
          <PrismaticActionButton label="Run" onClick={run} />
          <button type="button" className={TEXT_BUTTON} onClick={reset}>
            Reset
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 border border-ink/15">
          <div className="px-4 py-2.5 border-b border-ink/15 flex items-center justify-between gap-4 font-mono text-[11px] font-light tracking-[0.04em] text-ink/75">
            <span>{runId}</span>
            <span role="status" className="uppercase inline-flex items-center gap-2">
              <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full ${busy ? 'bg-ink' : 'bg-ink/30'}`} />
              {status}
            </span>
          </div>
          <ol ref={traceRef} className="h-[360px] overflow-y-auto px-4 py-3 space-y-2" aria-live="polite">
            {lines.length === 0 && !gate && (
              <li className="border border-ink/15 p-4">
                <span className={MONO_SMALL}>Incoming · {scen.src}</span>
                <p className="mt-2 text-[15px] font-light text-ink">{scen.ask}</p>
                <small className={`block mt-2 ${BODY}`}>
                  Press Run to watch the system handle it, step by step. It will stop and ask you before anything irreversible.
                </small>
              </li>
            )}
            {lines.map((l, i) => (
              <li key={i} className={`grid grid-cols-[44px_112px_1fr] gap-3 text-[12.5px] font-light leading-[1.5] ${l.kind === 'guard' ? 'border-l-2 border-ink pl-2 -ml-2.5' : ''}`}>
                <span className="font-mono text-[10.5px] text-ink/55 tabular-nums pt-px">{l.ts}</span>
                <span className="font-mono text-[10.5px] uppercase tracking-[0.04em] text-ink/75 pt-px">{l.who}</span>
                <span className={l.kind === 'ok' ? 'text-ink' : 'text-ink/85'}>{withCode(l.msg)}</span>
              </li>
            ))}
            {gate && (
              <li className="border border-ink/60 bg-ink/[0.04] p-4" role="group" aria-label="Approval needed">
                <span className={MONO_SMALL}>Approval needed · {scen.who}</span>
                <p className="mt-2 text-[15px] font-light text-ink">{scen.gate.q}</p>
                <small className={`block mt-1 ${BODY}`}>{scen.gate.why}</small>
                <div className="mt-4 flex items-center gap-5">
                  <PrismaticActionButton label="Approve" onClick={() => decide(true)} />
                  <button type="button" className={TEXT_BUTTON} onClick={() => decide(false)}>
                    Decline
                  </button>
                </div>
              </li>
            )}
          </ol>
        </div>
        <div className="lg:col-span-4">
          <dl className="divide-y divide-ink/10 border-t border-b border-ink/10">
            {[
              ['Steps', m.s],
              ['Tool calls', m.t],
              ['Sources cited', m.c],
              ['Human approvals', m.g],
            ].map(([label, value]) => (
              <div key={label} className="py-3 flex items-baseline justify-between gap-4">
                <dt className={MONO_SMALL}>{label}</dt>
                <dd className="font-display display-hero-axis text-[2rem] leading-none tracking-[-0.03em] text-ink tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <Caption>Simulated run · example customers, orders and amounts</Caption>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ Page ------------------------------ */

export default function AgentworksStudy() {
  const [brief, setBrief] = useState('');

  const applyBrief = (text: string) => {
    setBrief(text);
    window.setTimeout(() => {
      const field = document.getElementById('agentworks-brief')?.querySelector('textarea');
      field?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      field?.focus({ preventScroll: true });
    }, 50);
  };

  return (
    <>
      <Section label="Agentworks">
        <Statement as="h2" split>
          A team of AI agents, built around how your operation <Em>actually runs.</Em>
        </Statement>
        <p className={`mt-6 ${LEDE}`}>
          We map your workflows, then design, build and run an agent system made
          for them: connected to your tools, grounded in your knowledge, tested
          before launch and watched after.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-6">
          <PrismaticActionButton label="Design your system" onClick={() => scrollToId('agentworks-builder')} />
          <button type="button" onClick={() => scrollToId('agentworks-run')} className={`${TEXT_LINK} text-[13.5px] font-light cursor-pointer`}>
            Watch a live run
          </button>
        </div>
        <div className="mt-10">
          <HeaderFacts
            cells={[
              { main: 'Agentic systems / Built to order', sub: 'A PromptWorks studio' },
              { main: 'Orchestration / Tools / Memory / Evals', sub: 'Designed around your operation' },
            ]}
          />
        </div>
      </Section>

      <Section label="About the studio">
        <Statement split>
          Agentworks is PromptWorks’ agentic systems studio. In how we build,
          every system would be designed for your operation—
          <Em>not resold as a generic template</Em>—and would ship with the full
          production stack: orchestration, tool access, memory, guardrails,
          evaluations and monitoring.
        </Statement>
        <SystemBuilder onUseBrief={applyBrief} />
      </Section>

      <Section label="The production stack">
        <Statement split>
          A demo agent is a prompt and a tool. A system a business can rely on
          needs <Em>ten layers around it.</Em> That is how we structure every
          Agentworks build.
        </Statement>
        <StackExplorer />
      </Section>

      <Section id="agentworks-run" label="Watch a run">
        <Statement as="h2">Every step traced. Anything irreversible waits for a person.</Statement>
        <p className={`mt-6 ${LEDE}`}>
          Pick a request and press run. You will see the orchestrator route it,
          the specialist agent call your tools and cite your knowledge, and the
          guardrail stop at the one step that needs a human. You make that call.
        </p>
        <RunSimulator />
      </Section>

      <Section label="How we build">
        <Statement split>
          Six stages, in order. In how we would build, no agent touches live
          work until it has passed <Em>your own test cases.</Em>
        </Statement>
        <div className="mt-12">
          <Steps steps={PROCESS} cols={3} />
        </div>
        <div className="mt-14">
          <HairlineGrid items={RUNGS} />
          <Caption>You decide when each workflow moves up a rung, and you can move it back down at any time.</Caption>
        </div>
      </Section>

      <Section label="What you own">
        <Statement split>
          At handover the system would belong to you:{' '}
          <Em>code, prompts, tests and data</Em> stay in your accounts,
          documented so another team could run it.
        </Statement>
        <div className="mt-12">
          <HairlineGrid items={OWN} />
        </div>
        <div className="mt-14">
          <div className={`pb-3 ${MONO_LABEL}`}>Questions</div>
          <div className="divide-y divide-ink/10 border-t border-b border-ink/10">
            {FAQ.map((f) => (
              <details key={f.q} className="group">
                <summary className="min-h-[44px] py-3 flex items-center justify-between gap-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40">
                  <span className={TITLE}>{f.q}</span>
                  <span aria-hidden="true" className="font-mono text-[14px] font-light text-ink/70 transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className={`pb-5 max-w-[70ch] ${BODY}`}>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </Section>

      <Section label="Start a project">
        <ClosingStatement first="Your operation." second="Your agents." />
        <p className={`mt-6 ${LEDE}`}>
          Tell us which work eats your team’s week. We will come back with a
          first blueprint and a plan for discovery.
        </p>
        <div id="agentworks-brief" className="mt-10">
          <BriefComposer
            label="Your brief"
            hint="Workflows, tools, volumes. Rough is fine."
            placeholder="What does your team do every day that an agent should take over?"
            subject="Agentworks — project inquiry"
            rows={4}
            value={brief}
            onChange={setBrief}
            extra={<CopyButton getText={() => brief.trim() || briefText(DEFAULT_BUILDER)} />}
          />
        </div>
      </Section>

      <StudyFooter left="Agentworks · A PromptWorks studio" right="© 2026 PromptWorks" />
    </>
  );
}
