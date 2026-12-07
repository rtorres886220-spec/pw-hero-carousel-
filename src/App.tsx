import React, { useEffect, useRef, useState } from 'react';
import {
  clampProgress,
  computeCaptionState,
  computeCardTransform,
  normalizeWheelDelta,
  stepLerpProgress,
} from './utils/carouselMath';

export interface CardItem {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  image: string;
}

export const CARDS: CardItem[] = [
  {
    id: 'jan-11',
    tag: 'JAN 11',
    title: 'Basalt Tide',
    subtitle: '2 °C · low winter swell, wet basalt',
    image: 'https://picsum.photos/id/14/1200/750',
  },
  {
    id: 'feb-02',
    tag: 'FEB 02',
    title: 'Alpine Frost',
    subtitle: '-4 °C · fresh snow, still air',
    image: 'https://picsum.photos/id/29/1200/750',
  },
  {
    id: 'mar-16',
    tag: 'MAR 16',
    title: 'Squall Glass',
    subtitle: '7 °C · passing rain, slate pane',
    image: 'https://picsum.photos/id/41/1200/750',
  },
  {
    id: 'apr-08',
    tag: 'APR 08',
    title: 'Avenue Mist',
    subtitle: '11 °C · damp canopy, low fog',
    image: 'https://picsum.photos/id/70/1200/750',
  },
  {
    id: 'may-30',
    tag: 'MAY 30',
    title: 'Timber Dusk',
    subtitle: '16 °C · amber horizon, deep pine',
    image: 'https://picsum.photos/id/83/1200/750',
  },
  {
    id: 'jun-12',
    tag: 'JUN 12',
    title: 'Long Path',
    subtitle: '22 °C · dry grass, timberline',
    image: 'https://picsum.photos/id/17/1200/750',
  },
  {
    id: 'jul-27',
    tag: 'JUL 27',
    title: 'Grey Sound',
    subtitle: '17 °C · overcast estuary, still water',
    image: 'https://picsum.photos/id/11/1200/750',
  },
  {
    id: 'aug-18',
    tag: 'AUG 18',
    title: 'Wake',
    subtitle: '21 °C · flat calm, high cloud',
    image: 'https://picsum.photos/id/16/1200/750',
  },
];

const INITIAL_INDEX = CARDS.length - 1;
const DRAG_PX_PER_CARD = 210;
const SNAP_DELAY_MS = 120;

export default function App() {
  const [captionIndex, setCaptionIndex] = useState<number>(INITIAL_INDEX);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tagRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const scrimRefs = useRef<(HTMLDivElement | null)[]>([]);
  const captionRef = useRef<HTMLDivElement | null>(null);

  const progressRef = useRef<number>(INITIAL_INDEX);
  const targetProgressRef = useRef<number>(INITIAL_INDEX);
  const lastCaptionIndexRef = useRef<number>(INITIAL_INDEX);
  const snapTimerRef = useRef<number | null>(null);
  const suppressClickRef = useRef<boolean>(false);

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    lastX: number;
    lastY: number;
    totalMove: number;
  }>({
    active: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
    totalMove: 0,
  });

  const clearSnapTimer = () => {
    if (snapTimerRef.current !== null) {
      window.clearTimeout(snapTimerRef.current);
      snapTimerRef.current = null;
    }
  };

  const scheduleSnap = () => {
    clearSnapTimer();
    snapTimerRef.current = window.setTimeout(() => {
      targetProgressRef.current = Math.round(
        clampProgress(targetProgressRef.current, CARDS.length)
      );
      snapTimerRef.current = null;
    }, SNAP_DELAY_MS);
  };

  useEffect(() => {
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let rafId = 0;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const dtMs = now - lastTime;
      lastTime = now;

      if (reducedMotion) {
        progressRef.current = targetProgressRef.current;
      } else {
        progressRef.current = stepLerpProgress(
          progressRef.current,
          targetProgressRef.current,
          dtMs
        );
      }

      const progress = progressRef.current;

      for (let i = 0; i < CARDS.length; i += 1) {
        const cardEl = cardRefs.current[i];
        const tagEl = tagRefs.current[i];
        const scrimEl = scrimRefs.current[i];
        if (!cardEl || !tagEl || !scrimEl) continue;

        const t = computeCardTransform(i, progress);
        if (!t.visible) {
          cardEl.style.display = 'none';
          cardEl.tabIndex = -1;
          cardEl.setAttribute('aria-hidden', 'true');
          continue;
        }

        cardEl.style.display = 'block';
        cardEl.style.transform = `translate3d(0, ${t.translateY.toFixed(3)}px, 0) scale(${t.scale.toFixed(5)})`;
        cardEl.style.opacity = t.opacity.toFixed(4);
        cardEl.style.filter =
          t.blurPx > 0.05 ? `blur(${t.blurPx.toFixed(2)}px)` : 'none';
        cardEl.style.pointerEvents = t.pointerEvents;
        cardEl.tabIndex = t.depth < -0.05 ? -1 : 0;
        cardEl.removeAttribute('aria-hidden');

        scrimEl.style.opacity = t.scrimAlpha.toFixed(4);
        tagEl.style.opacity = t.tagOpacity.toFixed(4);
      }

      const cap = computeCaptionState(progress, CARDS.length);
      if (cap.nearestIndex !== lastCaptionIndexRef.current) {
        lastCaptionIndexRef.current = cap.nearestIndex;
        setCaptionIndex(cap.nearestIndex);
      }

      if (captionRef.current) {
        captionRef.current.style.opacity = cap.opacity.toFixed(4);
        captionRef.current.style.transform = `translate3d(0, ${cap.translateY.toFixed(3)}px, 0)`;
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      clearSnapTimer();
    };
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = normalizeWheelDelta(e.deltaX, e.deltaY, e.deltaMode);
      targetProgressRef.current = clampProgress(
        targetProgressRef.current - delta,
        CARDS.length
      );
      scheduleSnap();
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleWheel);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        clearSnapTimer();
        targetProgressRef.current = clampProgress(
          Math.round(targetProgressRef.current) - 1,
          CARDS.length
        );
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        clearSnapTimer();
        targetProgressRef.current = clampProgress(
          Math.round(targetProgressRef.current) + 1,
          CARDS.length
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    clearSnapTimer();
    suppressClickRef.current = false;
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      lastX: e.clientX,
      lastY: e.clientY,
      totalMove: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.lastX;
    const dy = e.clientY - drag.lastY;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.totalMove += Math.hypot(dx, dy);

    if (drag.totalMove > 4) {
      if (!isDragging) setIsDragging(true);
      if (
        stageRef.current &&
        !stageRef.current.hasPointerCapture(e.pointerId)
      ) {
        try {
          stageRef.current.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture errors on synthetic events
        }
      }
    }

    const dominantDelta = Math.abs(dy) >= Math.abs(dx) ? dy : dx;
    targetProgressRef.current = clampProgress(
      targetProgressRef.current - dominantDelta / DRAG_PX_PER_CARD,
      CARDS.length
    );
  };

  const finishPointerDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const movedEnough = drag.totalMove >= 6;
    drag.active = false;
    drag.pointerId = null;
    setIsDragging(false);

    if (
      stageRef.current &&
      stageRef.current.hasPointerCapture(e.pointerId)
    ) {
      try {
        stageRef.current.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore release errors
      }
    }

    if (movedEnough) {
      suppressClickRef.current = true;
      window.requestAnimationFrame(() => {
        suppressClickRef.current = false;
      });
      scheduleSnap();
    } else {
      scheduleSnap();
    }
  };

  const handleCardClick = (index: number) => {
    if (suppressClickRef.current) return;
    if (index === Math.round(progressRef.current)) return;
    clearSnapTimer();
    targetProgressRef.current = index;
  };

  const activeCard = CARDS[captionIndex];

  return (
    <main
      ref={stageRef}
      data-active-index={captionIndex}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishPointerDrag}
      onPointerCancel={finishPointerDrag}
      className="relative w-screen h-screen overflow-hidden bg-black flex items-center justify-center select-none"
      style={{
        touchAction: 'none',
        cursor: isDragging ? 'grabbing' : undefined,
      }}
    >
      <div
        className="relative"
        style={{
          width: 'clamp(300px, 50vw, 560px)',
          aspectRatio: '16 / 10',
          transform: 'translateY(70px)',
          cursor: isDragging ? 'grabbing' : 'grab',
        }}
      >
        {CARDS.map((card, index) => {
          const initial = computeCardTransform(index, INITIAL_INDEX);
          return (
            <button
              key={card.id}
              type="button"
              ref={(el) => {
                cardRefs.current[index] = el;
              }}
              aria-label={`${card.tag} — ${card.title}`}
              onClick={() => handleCardClick(index)}
              className="absolute inset-0 m-0 p-0 border-0 bg-transparent text-left outline-none focus-visible:ring-1 focus-visible:ring-white/40"
              style={{
                borderRadius: '12px',
                overflow: 'visible',
                transformOrigin: 'center top',
                zIndex: index,
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.75)',
                cursor: isDragging ? 'grabbing' : 'grab',
                display: initial.visible ? 'block' : 'none',
                transform: `translate3d(0, ${initial.translateY.toFixed(3)}px, 0) scale(${initial.scale.toFixed(5)})`,
                opacity: initial.opacity,
                filter:
                  initial.blurPx > 0.05
                    ? `blur(${initial.blurPx.toFixed(2)}px)`
                    : 'none',
                pointerEvents: initial.pointerEvents,
              }}
            >
              <span
                ref={(el) => {
                  tagRefs.current[index] = el;
                }}
                style={{
                  position: 'absolute',
                  top: '-18px',
                  left: 0,
                  fontFamily:
                    "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                  fontSize: '10.5px',
                  lineHeight: 1,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: 'rgba(255, 255, 255, 0.82)',
                  textShadow: '0 1px 6px rgba(0, 0, 0, 0.9)',
                  whiteSpace: 'nowrap',
                  pointerEvents: 'none',
                  userSelect: 'none',
                  opacity: initial.tagOpacity,
                }}
              >
                {card.tag}
              </span>

              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  backgroundColor: '#0b0b0c',
                }}
              >
                <img
                  src={card.image}
                  alt={card.title}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block',
                    userSelect: 'none',
                  }}
                />
                <div
                  ref={(el) => {
                    scrimRefs.current[index] = el;
                  }}
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: '#000000',
                    opacity: initial.scrimAlpha,
                    pointerEvents: 'none',
                  }}
                />
              </div>
            </button>
          );
        })}

        <div
          ref={captionRef}
          aria-live="polite"
          style={{
            position: 'absolute',
            top: 'calc(100% + 28px)',
            left: 0,
            right: 0,
            textAlign: 'center',
            pointerEvents: 'none',
            opacity: 1,
            transform: 'translate3d(0, 0, 0)',
          }}
        >
          <div
            style={{
              fontFamily:
                "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
              fontSize: '10px',
              lineHeight: 1.2,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: 'rgba(255, 255, 255, 0.5)',
            }}
          >
            {activeCard.tag}
          </div>
          <div
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontWeight: 400,
              fontSize: '32px',
              lineHeight: 1.05,
              color: '#EAEAE6',
              marginTop: '6px',
            }}
          >
            {activeCard.title}
          </div>
          <div
            style={{
              fontFamily:
                "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
              fontSize: '11px',
              lineHeight: 1.35,
              color: 'rgba(255, 255, 255, 0.42)',
              marginTop: '6px',
            }}
          >
            {activeCard.subtitle}
          </div>
        </div>
      </div>
    </main>
  );
}
