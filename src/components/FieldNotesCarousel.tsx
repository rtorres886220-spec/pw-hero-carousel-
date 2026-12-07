import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useDepthStackCarousel } from '../hooks/useDepthStackCarousel';
import {
  clamp01,
  computeCardTransform,
  type CardRectSnapshot,
} from '../utils/carouselMath';
import FieldNoteLightbox, {
  type LightboxBackdropTone,
} from './FieldNoteLightbox';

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
  onLightboxChange?: (open: boolean) => void;
  getBackdropTone?: () => LightboxBackdropTone;
  getIsDarkroomSettled?: () => boolean;
}

interface LightboxSession {
  activeIndex: number;
  direction: -1 | 0 | 1;
  originSnapshot: CardRectSnapshot | null;
  backdropTone: LightboxBackdropTone;
}

export default function FieldNotesCarousel({
  onReturnTop,
  embedded = false,
  isActive = true,
  layerRef,
  onLightboxChange,
  getBackdropTone,
  getIsDarkroomSettled,
}: FieldNotesCarouselProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [lightboxSession, setLightboxSession] =
    useState<LightboxSession | null>(null);

  const stageRef = useRef<HTMLElement | null>(null);
  const deckWrapperRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const scrimRefs = useRef<(HTMLDivElement | null)[]>([]);
  const isActiveRef = useRef<boolean>(isActive);
  isActiveRef.current = isActive;
  const hiddenCardIndexRef = useRef<number | null>(null);
  const onLightboxChangeRef = useRef(onLightboxChange);
  onLightboxChangeRef.current = onLightboxChange;

  useEffect(() => {
    return () => {
      if (hiddenCardIndexRef.current !== null) {
        onLightboxChangeRef.current?.(false);
      }
    };
  }, []);

  const setDeckRef = useCallback(
    (el: HTMLDivElement | null) => {
      deckWrapperRef.current = el;
      if (layerRef) {
        layerRef.current = el;
      }
    },
    [layerRef]
  );

  const handleImageError = useCallback((id: string) => {
    setFailedImages((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  }, []);

  const captureCardSnapshot = useCallback(
    (index: number): CardRectSnapshot | null => {
      const cardEl = cardRefs.current[index];
      if (!cardEl || cardEl.style.display === 'none') return null;
      const rect = cardEl.getBoundingClientRect();
      if (rect.width <= 1 || rect.height <= 1) return null;
      const scrimEl = scrimRefs.current[index];
      const rawScrim = scrimEl ? parseFloat(scrimEl.style.opacity) : 0;
      const scrimAlpha = Number.isFinite(rawScrim) ? clamp01(rawScrim) : 0;
      return {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        scrimAlpha,
        borderRadius: 12,
      };
    },
    []
  );

  const onRenderFrame = useCallback((progress: number) => {
    for (let i = 0; i < FIELD_NOTE_CARDS.length; i += 1) {
      const cardEl = cardRefs.current[i];
      const scrimEl = scrimRefs.current[i];
      if (!cardEl || !scrimEl) continue;

      const t = computeCardTransform(i, progress);
      if (!t.visible) {
        cardEl.style.display = 'none';
        cardEl.style.visibility = 'hidden';
        cardEl.tabIndex = -1;
        cardEl.setAttribute('aria-hidden', 'true');
        continue;
      }

      const isMorphedOut = hiddenCardIndexRef.current === i;
      const interactive =
        isActiveRef.current && hiddenCardIndexRef.current === null;

      cardEl.style.display = 'block';
      cardEl.style.visibility = isMorphedOut ? 'hidden' : 'visible';
      cardEl.style.transform = `translate3d(0, ${t.translateY.toFixed(3)}px, 0) scale(${t.scale.toFixed(5)})`;
      cardEl.style.opacity = t.opacity.toFixed(4);
      cardEl.style.filter =
        t.blurPx > 0.05 ? `blur(${t.blurPx.toFixed(2)}px)` : 'none';
      cardEl.style.pointerEvents =
        interactive && !isMorphedOut ? t.pointerEvents : 'none';
      cardEl.tabIndex =
        interactive && !isMorphedOut && t.depth >= -0.05 ? 0 : -1;
      if (interactive && !isMorphedOut) {
        cardEl.removeAttribute('aria-hidden');
      } else {
        cardEl.setAttribute('aria-hidden', 'true');
      }

      scrimEl.style.opacity = t.scrimAlpha.toFixed(4);
    }

    return false;
  }, []);

  const isInteractionBlocked = useCallback(
    () =>
      hiddenCardIndexRef.current !== null ||
      (embedded ? !isActiveRef.current : false),
    [embedded]
  );

  const isInViewForKeyboard = useCallback(
    () =>
      hiddenCardIndexRef.current === null &&
      (embedded ? isActiveRef.current : true),
    [embedded]
  );

  const {
    captionIndex,
    isDragging,
    wakeLoop,
    jumpTo,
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
    enableWindowWheelWhen: embedded ? getIsDarkroomSettled : undefined,
    lockTouchToHorizontal: embedded,
    dragAxis: 'both',
    isInteractionBlocked,
    isInViewForKeyboard: embedded ? isInViewForKeyboard : undefined,
    onRenderFrame,
  });

  useEffect(() => {
    wakeLoop();
  }, [isActive, wakeLoop]);

  const openCardLightbox = useCallback(
    (index: number) => {
      if (embedded && !isActiveRef.current) return;
      if (hiddenCardIndexRef.current !== null) return;

      const originSnapshot = captureCardSnapshot(index);
      hiddenCardIndexRef.current = index;
      const cardEl = cardRefs.current[index];
      if (cardEl) {
        cardEl.style.visibility = 'hidden';
        cardEl.style.pointerEvents = 'none';
      }

      setLightboxSession({
        activeIndex: index,
        direction: 0,
        originSnapshot,
        backdropTone: getBackdropTone ? getBackdropTone() : 'darkroom',
      });
      onLightboxChange?.(true);
      jumpTo(index);
      wakeLoop();
    },
    [captureCardSnapshot, embedded, getBackdropTone, jumpTo, onLightboxChange, wakeLoop]
  );

  const handleLightboxStep = useCallback(
    (delta: -1 | 1) => {
      setLightboxSession((prev) => {
        if (!prev) return prev;
        const nextIndex = Math.max(
          0,
          Math.min(FIELD_NOTE_CARDS.length - 1, prev.activeIndex + delta)
        );
        if (nextIndex === prev.activeIndex) return prev;
        hiddenCardIndexRef.current = nextIndex;
        jumpTo(nextIndex);
        wakeLoop();
        return {
          ...prev,
          activeIndex: nextIndex,
          direction: delta,
        };
      });
    },
    [jumpTo, wakeLoop]
  );

  const handleLightboxCloseComplete = useCallback(
    (closedIndex: number) => {
      hiddenCardIndexRef.current = null;
      const cardEl = cardRefs.current[closedIndex];
      if (cardEl && cardEl.style.display !== 'none') {
        cardEl.style.visibility = 'visible';
      }
      setLightboxSession(null);
      onLightboxChange?.(false);
      wakeLoop();
      window.requestAnimationFrame(() => {
        const target = cardRefs.current[closedIndex];
        if (target && target.isConnected && target.style.display !== 'none') {
          target.focus({ preventScroll: true });
        }
      });
    },
    [onLightboxChange, wakeLoop]
  );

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
            onClick={() =>
              handleCardClick(index, () => openCardLightbox(index), {
                activateImmediately: true,
              })
            }
            className="absolute inset-0 m-0 p-0 border-0 bg-transparent text-left outline-none focus-visible:ring-1 focus-visible:ring-white/40"
            style={{
              borderRadius: '12px',
              overflow: 'visible',
              transformOrigin: 'center top',
              zIndex: index,
              boxShadow: '0 18px 42px rgba(0, 0, 0, 0.48)',
              cursor: isDragging ? 'grabbing' : 'pointer',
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
                  onError={() => handleImageError(card.id)}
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

  const lightboxPortal = lightboxSession ? (
    <FieldNoteLightbox
      items={FIELD_NOTE_CARDS}
      activeIndex={lightboxSession.activeIndex}
      direction={lightboxSession.direction}
      originSnapshot={lightboxSession.originSnapshot}
      backdropTone={lightboxSession.backdropTone}
      failedImages={failedImages}
      onImageError={handleImageError}
      onStep={handleLightboxStep}
      getReturnSnapshot={captureCardSnapshot}
      onCloseComplete={handleLightboxCloseComplete}
    />
  ) : null;

  if (embedded) {
    return (
      <>
        <div
          id="field-notes-carousel"
          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-10"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {deckContent}
        </div>
        {lightboxPortal}
      </>
    );
  }

  return (
    <>
      <section
        id="field-notes-carousel"
        ref={stageRef}
        aria-label="Field Notes 3D Depth Stack Carousel"
        data-active-index={captionIndex}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointerDrag}
        onPointerCancel={finishPointerDrag}
        className="relative w-full h-dvh overflow-hidden bg-black text-white flex items-center justify-center select-none"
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
      {lightboxPortal}
    </>
  );
}
