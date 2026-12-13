import { useCallback, useEffect, useId, useRef, type RefObject } from 'react';
import { FIELD_NOTE_CARDS } from '../data/studioData';

/**
 * The darkroom's closing button. Past the last card the card itself turns
 * into it: the card's box draws in to a capsule where it stands while the
 * picture goes dark, light runs along the new rim, the ring around the
 * envelope lights up, and the word comes in. Scroll drives every step, so it
 * plays back in reverse when scrolling up.
 *
 * StudioHero calls `setFrame` from its frame loop. All styles are written
 * here directly; React renders this once.
 */
export interface ClosingContactController {
  setFrame: (
    endT: number,
    deckTransform: string,
    reducedMotion: boolean
  ) => void;
  /** Darkroom floor state, as the stack's own (--stack-shadow-rgb, --floor). */
  setFloor: (shadowRgb: string, floor: number) => void;
  measure: () => void;
}

interface ClosingContactButtonProps {
  controllerRef: RefObject<ClosingContactController | null>;
  onActivate: () => void;
}

const LAST_CARD = FIELD_NOTE_CARDS[0];

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smooth(v: number): number {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
}

/** Smooth step over [a, b]. */
function span(v: number, a: number, b: number): number {
  return smooth((v - a) / (b - a));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

interface Geometry {
  deckW: number;
  deckH: number;
  cardRx: number;
  cardRy: number;
  pillH: number;
  pillW: number;
}

function RingLight() {
  return (
    <>
      <span className="closing-ring-a" />
      <span className="closing-ring-b" />
    </>
  );
}

function PillFace({ gradId }: { gradId: string }) {
  return (
    <>
      <span aria-hidden="true" className="closing-pill-rim" />
      <span aria-hidden="true" className="closing-pill-rim-front" />
      <span aria-hidden="true" className="closing-pill-sheen" />
      <span aria-hidden="true" className="closing-pill-orb">
        <span className="closing-orb-disc" />
        <span className="closing-ring-reveal">
          <span className="closing-ring-spill">
            <RingLight />
          </span>
          <span className="closing-ring-line">
            <RingLight />
          </span>
        </span>
        <span className="closing-ring-spark-arm">
          <span className="closing-ring-spark" />
        </span>
        <svg viewBox="0 0 24 24" className="closing-orb-icon" fill="none">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f4f3f7" />
              <stop offset="28%" stopColor="#dad9de" />
              <stop offset="56%" stopColor="#919097" />
              <stop offset="78%" stopColor="#c4c3ca" />
              <stop offset="100%" stopColor="#9a9a9c" />
            </linearGradient>
          </defs>
          <path
            d="M3 6.6C3 5.72 3.72 5 4.6 5h14.8c.88 0 1.6.72 1.6 1.6v.42l-9 5.6-9-5.6V6.6Z"
            fill={`url(#${gradId})`}
          />
          <path
            d="M3 9.06v8.34c0 .88.72 1.6 1.6 1.6h14.8c.88 0 1.6-.72 1.6-1.6V9.06l-8.47 5.27a1 1 0 0 1-1.06 0L3 9.06Z"
            fill={`url(#${gradId})`}
          />
        </svg>
      </span>
      <span aria-hidden="true" className="closing-pill-label">
        Contact
      </span>
    </>
  );
}

export default function ClosingContactButton({
  controllerRef,
  onActivate,
}: ClosingContactButtonProps) {
  const uid = useId().replace(/:/g, '');
  const deckRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const cardLayerRef = useRef<HTMLSpanElement | null>(null);
  const cardReflectionRef = useRef<HTMLSpanElement | null>(null);
  const faceRef = useRef<HTMLSpanElement | null>(null);
  const mirrorRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const geometryRef = useRef<Geometry | null>(null);
  const lastKeyRef = useRef<string>('');
  const lastShownRef = useRef<boolean>(false);
  const lastInteractiveRef = useRef<boolean | null>(null);
  const lastDeckTransformRef = useRef<string>('');

  const measure = useCallback(() => {
    const deck = deckRef.current;
    const label = labelRef.current;
    const face = faceRef.current;
    if (!deck || !label || !face) return;
    const deckW = deck.offsetWidth;
    const deckH = deck.offsetHeight;
    if (deckW <= 0 || deckH <= 0) return;
    const phone = window.innerWidth < 600;
    // Same corners as .studio-card (3.4% / 6.05%, phones 5% / 8.9%)
    const cardRx = deckW * (phone ? 0.05 : 0.034);
    const cardRy = deckH * (phone ? 0.089 : 0.0605);
    const pillH = Math.round(Math.max(58, Math.min(84, deckW * 0.15)));
    // Proportions taken from the reference: the ring sits concentric with
    // the left end, the word starts a third of the height after it.
    const orbD = pillH * 0.74;
    const pad = (pillH - orbD) / 2;
    const gap = pillH * 0.34;
    const padRight = pillH * 0.48;
    const unit = pillH / 100;
    deck.style.setProperty('--pill-h', `${pillH}px`);
    deck.style.setProperty('--pill-u', `${unit}px`);
    const labelW = label.offsetWidth;
    const pillW = Math.round(pad + orbD + gap + labelW + padRight);
    deck.style.setProperty('--pill-w', `${pillW}px`);
    geometryRef.current = { deckW, deckH, cardRx, cardRy, pillH, pillW };
    lastKeyRef.current = '';
  }, []);

  const setFrame = useCallback(
    (endT: number, deckTransform: string, reducedMotion: boolean) => {
      const deck = deckRef.current;
      const button = buttonRef.current;
      if (!deck || !button) return;

      const shown = endT > 0.0005;
      if (shown !== lastShownRef.current) {
        lastShownRef.current = shown;
        deck.style.display = shown ? 'block' : 'none';
        if (shown) {
          measure();
          lastDeckTransformRef.current = '';
        }
      }
      if (!shown) return;
      if (!geometryRef.current) measure();
      const g = geometryRef.current;
      if (!g) return;

      if (deckTransform !== lastDeckTransformRef.current) {
        lastDeckTransformRef.current = deckTransform;
        deck.style.transform = deckTransform;
      }

      const e = Math.round(endT * 2000) / 2000;
      const key = `${e}|${reducedMotion ? 1 : 0}`;
      if (key === lastKeyRef.current) return;
      lastKeyRef.current = key;

      // 1. The card draws in to the capsule where it stands
      const shape = span(e, 0.03, 0.55);
      // 2. Its picture goes dark as it closes
      const dark = span(e, 0.05, 0.45);
      // 3. Light runs along the new rim, outward from the ring's end
      const rim = span(e, 0.38, 0.66);
      // 4. The ring lights up, a spark leading the light around
      const ring = clamp01((e - 0.48) / 0.28);
      // 5. Envelope and word come in
      const word = span(e, 0.6, 0.9);

      const w = lerp(g.deckW, g.pillW, shape);
      const h = lerp(g.deckH, g.pillH, shape);
      const rx = lerp(g.cardRx, g.pillH / 2, shape);
      const ry = lerp(g.cardRy, g.pillH / 2, shape);
      // The card leans back as it closes and rights itself as the capsule
      const lean = reducedMotion ? 0 : Math.sin(Math.PI * shape) * 9;
      const sink = reducedMotion ? 0 : Math.sin(Math.PI * shape) * -40;

      button.style.width = `${w.toFixed(2)}px`;
      button.style.height = `${h.toFixed(2)}px`;
      button.style.left = `${((g.deckW - w) / 2).toFixed(2)}px`;
      button.style.top = `${((g.deckH - h) / 2).toFixed(2)}px`;
      button.style.borderRadius = `${rx.toFixed(2)}px / ${ry.toFixed(2)}px`;
      button.style.transform = `translate3d(0, 0, ${sink.toFixed(2)}px) rotateX(${lean.toFixed(3)}deg)`;

      if (cardLayerRef.current) {
        cardLayerRef.current.style.opacity = (1 - dark).toFixed(4);
      }
      if (cardReflectionRef.current) {
        cardReflectionRef.current.style.setProperty(
          '--front',
          (1 - shape).toFixed(3)
        );
      }

      button.style.setProperty('--rim', rim.toFixed(4));
      button.style.setProperty(
        '--rim-front',
        (rim > 0 && rim < 1 ? Math.sin(Math.PI * rim) : 0).toFixed(4)
      );
      button.style.setProperty('--ring', ring.toFixed(4));
      button.style.setProperty(
        '--spark',
        (ring > 0 && ring < 1 ? Math.sin(Math.PI * ring) : 0).toFixed(4)
      );
      button.style.setProperty('--word', word.toFixed(4));
      if (mirrorRef.current) {
        mirrorRef.current.style.setProperty('--rim', rim.toFixed(4));
        mirrorRef.current.style.setProperty('--ring', ring.toFixed(4));
        mirrorRef.current.style.setProperty('--word', word.toFixed(4));
        mirrorRef.current.style.opacity = rim.toFixed(4);
      }

      const interactive = e >= 0.9;
      if (interactive !== lastInteractiveRef.current) {
        lastInteractiveRef.current = interactive;
        button.tabIndex = interactive ? 0 : -1;
        button.style.pointerEvents = interactive ? 'auto' : 'none';
        if (interactive) {
          button.removeAttribute('aria-hidden');
        } else {
          button.setAttribute('aria-hidden', 'true');
          if (document.activeElement === button) button.blur();
        }
      }
    },
    [measure]
  );

  const setFloor = useCallback((shadowRgb: string, floor: number) => {
    const deck = deckRef.current;
    if (!deck) return;
    deck.style.setProperty('--stack-shadow-rgb', shadowRgb);
    deck.style.setProperty('--floor', floor.toFixed(2));
    deck.classList.toggle('stack-floor-on', floor > 0);
  }, []);

  useEffect(() => {
    controllerRef.current = { setFrame, setFloor, measure };
    const onResize = () => {
      geometryRef.current = null;
      if (lastShownRef.current) measure();
    };
    window.addEventListener('resize', onResize);
    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) onResize();
    });
    return () => {
      cancelled = true;
      window.removeEventListener('resize', onResize);
      controllerRef.current = null;
    };
  }, [controllerRef, measure, setFloor, setFrame]);

  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-10 [transform-style:preserve-3d]">
      <div
        ref={deckRef}
        className="closing-deck relative aspect-[16/9] w-[clamp(280px,50vw,560px)] max-[599px]:w-[calc(100vw-40px)] origin-center [transform-style:preserve-3d]"
        style={{ display: 'none' }}
      >
        {/* Floor reflection of the finished button */}
        <div
          ref={mirrorRef}
          aria-hidden="true"
          className="closing-pill closing-pill-mirror"
          style={{ opacity: 0 }}
        >
          <span aria-hidden="true" className="closing-pill-body" />
          <PillFace gradId={`closingIconMirror-${uid}`} />
        </div>

        <button
          ref={buttonRef}
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          aria-label="Contact"
          onClick={onActivate}
          className="closing-pill closing-pill-live"
          style={{ pointerEvents: 'none' }}
        >
          <span aria-hidden="true" className="closing-pill-body" />
          {/* The last card's own face, which this button grows out of */}
          <span ref={cardLayerRef} aria-hidden="true" className="closing-card">
            <span
              className="absolute inset-0"
              style={{ background: LAST_CARD.fallbackGradient }}
            />
            <img
              src={LAST_CARD.image}
              alt=""
              draggable={false}
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover block"
            />
            <span className="studio-card-rim" />
          </span>
          <span
            ref={cardReflectionRef}
            aria-hidden="true"
            className="stack-reflection"
            style={{ background: LAST_CARD.fallbackGradient }}
          >
            <img
              src={LAST_CARD.image}
              alt=""
              draggable={false}
              decoding="async"
              className="w-full h-full object-cover block"
            />
          </span>
          <span ref={faceRef} className="closing-pill-face">
            <PillFace gradId={`closingIcon-${uid}`} />
          </span>
          <span
            ref={labelRef}
            aria-hidden="true"
            className="closing-pill-label closing-pill-sizer"
          >
            Contact
          </span>
        </button>
      </div>
    </div>
  );
}
