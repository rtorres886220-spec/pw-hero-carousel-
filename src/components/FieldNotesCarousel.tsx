import React, { useCallback, useRef, useState } from 'react';
import { useDepthStackCarousel } from '../hooks/useDepthStackCarousel';
import { computeCardTransform } from '../utils/carouselMath';

export interface FieldNoteCardItem {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  image: string;
  fallbackGradient: string;
}

export const FIELD_NOTE_CARDS: FieldNoteCardItem[] = [
  {
    id: 'jan-11',
    tag: 'JAN 11',
    title: 'Basalt Tide',
    subtitle: '2 °C · low winter swell, wet basalt',
    image: 'https://picsum.photos/id/14/1200/750',
    fallbackGradient: 'linear-gradient(145deg, #1c242b 0%, #0d1115 100%)',
  },
  {
    id: 'feb-02',
    tag: 'FEB 02',
    title: 'Alpine Frost',
    subtitle: '-4 °C · fresh snow, still air',
    image: 'https://picsum.photos/id/29/1200/750',
    fallbackGradient: 'linear-gradient(145deg, #27313d 0%, #101419 100%)',
  },
  {
    id: 'mar-16',
    tag: 'MAR 16',
    title: 'Squall Glass',
    subtitle: '7 °C · passing rain, slate pane',
    image: 'https://picsum.photos/id/41/1200/750',
    fallbackGradient: 'linear-gradient(145deg, #232b2f 0%, #0e1113 100%)',
  },
  {
    id: 'apr-08',
    tag: 'APR 08',
    title: 'Avenue Mist',
    subtitle: '11 °C · damp canopy, low fog',
    image: 'https://picsum.photos/id/70/1200/750',
    fallbackGradient: 'linear-gradient(145deg, #252b25 0%, #0e100e 100%)',
  },
  {
    id: 'may-30',
    tag: 'MAY 30',
    title: 'Timber Dusk',
    subtitle: '16 °C · amber horizon, deep pine',
    image: 'https://picsum.photos/id/83/1200/750',
    fallbackGradient: 'linear-gradient(145deg, #32281f 0%, #120e0b 100%)',
  },
  {
    id: 'jun-12',
    tag: 'JUN 12',
    title: 'Long Path',
    subtitle: '22 °C · dry grass, timberline',
    image: 'https://picsum.photos/id/17/1200/750',
    fallbackGradient: 'linear-gradient(145deg, #2f2c22 0%, #11100c 100%)',
  },
  {
    id: 'jul-27',
    tag: 'JUL 27',
    title: 'Grey Sound',
    subtitle: '17 °C · overcast estuary, still water',
    image: 'https://picsum.photos/id/11/1200/750',
    fallbackGradient: 'linear-gradient(145deg, #20262b 0%, #0c0e10 100%)',
  },
  {
    id: 'aug-18',
    tag: 'AUG 18',
    title: 'Wake',
    subtitle: '21 °C · flat calm, high cloud',
    image: 'https://picsum.photos/id/16/1200/750',
    fallbackGradient: 'linear-gradient(145deg, #1b252e 0%, #0b0e12 100%)',
  },
];

const INITIAL_INDEX = FIELD_NOTE_CARDS.length - 1;

interface FieldNotesCarouselProps {
  onReturnTop?: () => void;
  embedded?: boolean;
  isActive?: boolean;
  layerRef?: React.RefObject<HTMLDivElement | null>;
}

export default function FieldNotesCarousel({
  onReturnTop,
  embedded = false,
  isActive = true,
  layerRef,
}: FieldNotesCarouselProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const stageRef = useRef<HTMLElement | null>(null);
  const deckWrapperRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const scrimRefs = useRef<(HTMLDivElement | null)[]>([]);
  const isActiveRef = useRef<boolean>(isActive);
  isActiveRef.current = isActive;

  const setDeckRef = useCallback(
    (el: HTMLDivElement | null) => {
      deckWrapperRef.current = el;
      if (layerRef) {
        layerRef.current = el;
      }
    },
    [layerRef]
  );

  const onRenderFrame = useCallback((progress: number) => {
    for (let i = 0; i < FIELD_NOTE_CARDS.length; i += 1) {
      const cardEl = cardRefs.current[i];
      const scrimEl = scrimRefs.current[i];
      if (!cardEl || !scrimEl) continue;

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
      cardEl.style.pointerEvents = isActiveRef.current ? t.pointerEvents : 'none';
      cardEl.tabIndex = isActiveRef.current && t.depth >= -0.05 ? 0 : -1;
      if (isActiveRef.current) {
        cardEl.removeAttribute('aria-hidden');
      } else {
        cardEl.setAttribute('aria-hidden', 'true');
      }

      scrimEl.style.opacity = t.scrimAlpha.toFixed(4);
    }

    return false;
  }, []);

  const isInteractionBlocked = useCallback(
    () => (embedded ? !isActiveRef.current : false),
    [embedded]
  );

  const isInViewForKeyboard = useCallback(
    () => (embedded ? isActiveRef.current : true),
    [embedded]
  );

  const {
    captionIndex,
    isDragging,
    wakeLoop,
    handlePointerDown,
    handlePointerMove,
    finishPointerDrag,
    handleCardClick,
  } = useDepthStackCarousel({
    cardCount: FIELD_NOTE_CARDS.length,
    stageRef: embedded ? deckWrapperRef : stageRef,
    supportVerticalKeys: true,
    enableWheel: !embedded,
    enableHorizontalWheel: embedded,
    dragAxis: 'both',
    isInteractionBlocked,
    isInViewForKeyboard: embedded ? isInViewForKeyboard : undefined,
    onRenderFrame,
  });

  React.useEffect(() => {
    wakeLoop();
  }, [isActive, wakeLoop]);

  const deckContent = (
    <div
      ref={setDeckRef}
      onPointerDown={embedded ? handlePointerDown : undefined}
      onPointerMove={embedded ? handlePointerMove : undefined}
      onPointerUp={embedded ? finishPointerDrag : undefined}
      onPointerCancel={embedded ? finishPointerDrag : undefined}
      role="region"
      aria-roledescription="carousel"
      aria-label="Field Notes 3D Depth Stack Carousel"
      aria-hidden={embedded && !isActive ? true : undefined}
      data-active-index={captionIndex}
      className="relative"
      style={{
        width: 'clamp(280px, 50vw, 560px)',
        aspectRatio: '16 / 10',
        transform: embedded
          ? 'translate3d(0, 160px, -60px) scale(0.38)'
          : 'translateY(70px)',
        opacity: 1,
        display: 'block',
        transformStyle: 'preserve-3d',
        transformOrigin: 'center center',
        touchAction: embedded ? 'pan-y' : 'none',
        pointerEvents: embedded && !isActive ? 'none' : 'auto',
        cursor: isDragging ? 'grabbing' : 'grab',
      }}
    >
      {FIELD_NOTE_CARDS.map((card, index) => {
        const initial = computeCardTransform(index, INITIAL_INDEX);
        const imageFailed = Boolean(failedImages[card.id]);
        return (
          <button
            key={card.id}
            type="button"
            ref={(el) => {
              cardRefs.current[index] = el;
            }}
            aria-label={`${card.tag} — ${card.title}`}
            tabIndex={embedded && !isActive ? -1 : initial.depth < -0.05 ? -1 : 0}
            onClick={() => handleCardClick(index)}
            className="absolute inset-0 m-0 p-0 border-0 bg-transparent text-left outline-none focus-visible:ring-1 focus-visible:ring-white/40"
            style={{
              borderRadius: '12px',
              overflow: 'visible',
              transformOrigin: 'center top',
              zIndex: index,
              boxShadow: '0 18px 42px rgba(0, 0, 0, 0.48)',
              cursor: isDragging ? 'grabbing' : 'grab',
              display: initial.visible ? 'block' : 'none',
              transform: `translate3d(0, ${initial.translateY.toFixed(3)}px, 0) scale(${initial.scale.toFixed(5)})`,
              opacity: initial.opacity,
              filter:
                initial.blurPx > 0.05
                  ? `blur(${initial.blurPx.toFixed(2)}px)`
                  : 'none',
              pointerEvents:
                embedded && !isActive ? 'none' : initial.pointerEvents,
            }}
          >
            <div
              style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                borderRadius: '12px',
                overflow: 'hidden',
                background: card.fallbackGradient,
              }}
            >
              {!imageFailed && (
                <img
                  src={card.image}
                  alt={card.title}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({
                      ...prev,
                      [card.id]: true,
                    }))
                  }
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block',
                    userSelect: 'none',
                  }}
                />
              )}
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
    </div>
  );

  if (embedded) {
    return (
      <div
        id="field-notes-carousel"
        className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-10"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {deckContent}
      </div>
    );
  }

  return (
    <section
      id="field-notes-carousel"
      ref={stageRef}
      aria-label="Field Notes 3D Depth Stack Carousel"
      data-active-index={captionIndex}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishPointerDrag}
      onPointerCancel={finishPointerDrag}
      className="relative w-full h-screen overflow-hidden bg-black text-white flex items-center justify-center select-none"
      style={{
        touchAction: 'none',
        cursor: isDragging ? 'grabbing' : undefined,
      }}
    >
      {onReturnTop && (
        <button
          type="button"
          onClick={onReturnTop}
          className="absolute top-6 left-6 md:left-10 z-30 text-[10.5px] font-medium tracking-[0.08em] uppercase text-white/60 hover:text-white transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/40"
        >
          ↑ PW
        </button>
      )}

      {deckContent}
    </section>
  );
}
