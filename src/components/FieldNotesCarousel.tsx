import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { FIELD_NOTE_CARDS } from '../data/studioData';
import { useDepthStackCarousel } from '../hooks/useDepthStackCarousel';
import {
  clamp01,
  computeCardTransform,
  type CardRectSnapshot,
} from '../utils/carouselMath';
import { getScrollBehavior } from '../utils/scroll';
import FieldNoteLightbox, {
  type LightboxBackdropTone,
} from './FieldNoteLightbox';

const INITIAL_INDEX = FIELD_NOTE_CARDS.length - 1;

export interface DepthStackController {
  setExternalProgress: (value: number) => void;
  jumpTo: (index: number) => void;
  getTargetProgress: () => number;
}

interface CardDomCache {
  display: string;
  visibility: string;
  pointerEvents: string;
  tabIndex: number;
  ariaHidden: boolean;
  filter: string;
  transform: string;
  opacity: string;
  scrim: string;
  hasShadow: boolean;
}

const CARD_SHADOW = '0 18px 42px rgba(0, 0, 0, 0.48)';

interface FieldNotesCarouselProps {
  isActive?: boolean;
  layerRef?: RefObject<HTMLDivElement | null>;
  controllerRef?: RefObject<DepthStackController | null>;
  onLightboxChange?: (open: boolean) => void;
  getBackdropTone?: () => LightboxBackdropTone;
  getIsDarkroomSettled?: () => boolean;
  onOpenProject?: (projectId: string) => void;
  onRequestCardScroll?: (
    targetProgress: number,
    behavior: ScrollBehavior
  ) => void;
}

interface LightboxSession {
  activeIndex: number;
  direction: -1 | 0 | 1;
  originSnapshot: CardRectSnapshot | null;
  backdropTone: LightboxBackdropTone;
}

export default function FieldNotesCarousel({
  isActive = true,
  layerRef,
  controllerRef,
  onLightboxChange,
  getBackdropTone,
  getIsDarkroomSettled,
  onOpenProject,
  onRequestCardScroll,
}: FieldNotesCarouselProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [lightboxSession, setLightboxSession] =
    useState<LightboxSession | null>(null);

  const deckWrapperRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const scrimRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardDomCacheRef = useRef<(CardDomCache | null)[]>([]);
  const hiddenCardIndexRef = useRef<number | null>(null);

  const lightboxSessionRef = useRef<LightboxSession | null>(lightboxSession);
  const isActiveRef = useRef<boolean>(isActive);
  const onLightboxChangeRef = useRef(onLightboxChange);
  const getIsDarkroomSettledRef = useRef(getIsDarkroomSettled);
  const onRequestCardScrollRef = useRef(onRequestCardScroll);

  useEffect(() => {
    lightboxSessionRef.current = lightboxSession;
  }, [lightboxSession]);

  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  useEffect(() => {
    onLightboxChangeRef.current = onLightboxChange;
  }, [onLightboxChange]);

  useEffect(() => {
    getIsDarkroomSettledRef.current = getIsDarkroomSettled;
  }, [getIsDarkroomSettled]);

  useEffect(() => {
    onRequestCardScrollRef.current = onRequestCardScroll;
  }, [onRequestCardScroll]);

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

      let cache = cardDomCacheRef.current[i];
      if (!cache) {
        cache = {
          display: '',
          visibility: '',
          pointerEvents: '',
          tabIndex: -999,
          ariaHidden: false,
          filter: '',
          transform: '',
          opacity: '',
          scrim: '',
          hasShadow: true,
        };
        cardDomCacheRef.current[i] = cache;
      }

      const t = computeCardTransform(i, progress);
      if (!t.visible) {
        if (cache.display !== 'none') {
          cardEl.style.display = 'none';
          cache.display = 'none';
        }
        if (cache.visibility !== 'hidden') {
          cardEl.style.visibility = 'hidden';
          cache.visibility = 'hidden';
        }
        if (cache.tabIndex !== -1) {
          cardEl.tabIndex = -1;
          cache.tabIndex = -1;
        }
        if (!cache.ariaHidden) {
          cardEl.setAttribute('aria-hidden', 'true');
          cache.ariaHidden = true;
        }
        continue;
      }

      const isMorphedOut = hiddenCardIndexRef.current === i;
      const interactive =
        isActiveRef.current && hiddenCardIndexRef.current === null;
      const nextVis = isMorphedOut ? 'hidden' : 'visible';
      // Quantize exit blur to 0.5px steps and skip once card is nearly transparent
      const quantizedBlur =
        t.blurPx > 0.25 && t.opacity > 0.02
          ? Math.round(t.blurPx * 2) / 2
          : 0;
      const nextFilter =
        quantizedBlur > 0 ? `blur(${quantizedBlur.toFixed(1)}px)` : 'none';
      const nextTransform = `translate3d(0, ${t.translateY.toFixed(2)}px, 0) scale(${t.scale.toFixed(5)})`;
      const nextOpacity = t.opacity.toFixed(4);
      const nextScrim = t.scrimAlpha.toFixed(4);
      const nextHasShadow = t.depth <= 3.5;
      const nextPointer =
        interactive && !isMorphedOut ? t.pointerEvents : 'none';
      const nextTabIndex =
        interactive && !isMorphedOut && t.depth >= -0.05 ? 0 : -1;
      const nextAriaHidden = !(interactive && !isMorphedOut);

      if (cache.display !== 'block') {
        cardEl.style.display = 'block';
        cache.display = 'block';
      }
      if (cache.visibility !== nextVis) {
        cardEl.style.visibility = nextVis;
        cache.visibility = nextVis;
      }
      if (cache.transform !== nextTransform) {
        cardEl.style.transform = nextTransform;
        cache.transform = nextTransform;
      }
      if (cache.opacity !== nextOpacity) {
        cardEl.style.opacity = nextOpacity;
        cache.opacity = nextOpacity;
      }
      if (cache.filter !== nextFilter) {
        cardEl.style.filter = nextFilter;
        cache.filter = nextFilter;
      }
      if (cache.hasShadow !== nextHasShadow) {
        cardEl.style.boxShadow = nextHasShadow ? CARD_SHADOW : 'none';
        cache.hasShadow = nextHasShadow;
      }
      if (cache.pointerEvents !== nextPointer) {
        cardEl.style.pointerEvents = nextPointer;
        cache.pointerEvents = nextPointer;
      }
      if (cache.tabIndex !== nextTabIndex) {
        cardEl.tabIndex = nextTabIndex;
        cache.tabIndex = nextTabIndex;
      }
      if (cache.ariaHidden !== nextAriaHidden) {
        if (nextAriaHidden) {
          cardEl.setAttribute('aria-hidden', 'true');
        } else {
          cardEl.removeAttribute('aria-hidden');
        }
        cache.ariaHidden = nextAriaHidden;
      }

      if (cache.scrim !== nextScrim) {
        scrimEl.style.opacity = nextScrim;
        cache.scrim = nextScrim;
      }
    }
  }, []);

  const isInteractionBlocked = useCallback(
    () => hiddenCardIndexRef.current !== null || !isActiveRef.current,
    []
  );

  const handleRequestExternalProgress = useCallback(
    (targetProgress: number, behavior: 'auto' | 'smooth'): boolean => {
      if (!onRequestCardScrollRef.current) return false;
      if (!getIsDarkroomSettledRef.current?.()) return false;
      onRequestCardScrollRef.current(
        targetProgress,
        behavior === 'smooth' ? getScrollBehavior() : 'auto'
      );
      return true;
    },
    []
  );

  const {
    isDragging,
    wakeLoop,
    setExternalProgress,
    getTargetProgress,
    jumpTo,
    handlePointerDown,
    handlePointerMove,
    finishPointerDrag,
    handleCardActivate,
  } = useDepthStackCarousel({
    cardCount: FIELD_NOTE_CARDS.length,
    stageRef: deckWrapperRef,
    isVerticalKeysActive: getIsDarkroomSettled,
    isInteractionBlocked,
    onRequestExternalProgress: handleRequestExternalProgress,
    onRenderFrame,
  });

  useEffect(() => {
    if (!controllerRef) return;
    controllerRef.current = {
      setExternalProgress,
      jumpTo,
      getTargetProgress,
    };
    return () => {
      controllerRef.current = null;
    };
  }, [controllerRef, getTargetProgress, jumpTo, setExternalProgress]);

  useEffect(() => {
    wakeLoop();
  }, [isActive, wakeLoop]);

  const syncCardSelection = useCallback(
    (index: number) => {
      if (
        onRequestCardScrollRef.current &&
        getIsDarkroomSettledRef.current?.()
      ) {
        onRequestCardScrollRef.current(index, 'auto');
        return;
      }
      jumpTo(index);
      wakeLoop();
    },
    [jumpTo, wakeLoop]
  );

  const openCardLightbox = useCallback(
    (index: number) => {
      if (!isActiveRef.current) return;
      if (hiddenCardIndexRef.current !== null) return;

      const originSnapshot = captureCardSnapshot(index);
      hiddenCardIndexRef.current = index;
      const cardEl = cardRefs.current[index];
      if (cardEl) {
        cardEl.style.visibility = 'hidden';
        cardEl.style.pointerEvents = 'none';
      }
      const cache = cardDomCacheRef.current[index];
      if (cache) {
        cache.visibility = 'hidden';
        cache.pointerEvents = 'none';
      }

      const nextSession: LightboxSession = {
        activeIndex: index,
        direction: 0,
        originSnapshot,
        backdropTone: getBackdropTone ? getBackdropTone() : 'darkroom',
      };
      lightboxSessionRef.current = nextSession;
      setLightboxSession(nextSession);
      onLightboxChangeRef.current?.(true);
      syncCardSelection(index);
    },
    [captureCardSnapshot, getBackdropTone, syncCardSelection]
  );

  // Pure state update: compute next index and run scroll/ref side effects outside setState
  const handleLightboxStep = useCallback(
    (delta: -1 | 1) => {
      const current = lightboxSessionRef.current;
      if (!current) return;
      const nextIndex = Math.max(
        0,
        Math.min(FIELD_NOTE_CARDS.length - 1, current.activeIndex + delta)
      );
      if (nextIndex === current.activeIndex) return;

      hiddenCardIndexRef.current = nextIndex;
      const nextSession: LightboxSession = {
        ...current,
        activeIndex: nextIndex,
        direction: delta,
      };
      lightboxSessionRef.current = nextSession;
      setLightboxSession(nextSession);
      syncCardSelection(nextIndex);
    },
    [syncCardSelection]
  );

  const handleLightboxCloseComplete = useCallback(
    (closedIndex: number) => {
      hiddenCardIndexRef.current = null;
      const cardEl = cardRefs.current[closedIndex];
      if (cardEl && cardEl.style.display !== 'none') {
        cardEl.style.visibility = 'visible';
        const cache = cardDomCacheRef.current[closedIndex];
        if (cache) {
          cache.visibility = 'visible';
        }
      }
      lightboxSessionRef.current = null;
      setLightboxSession(null);
      onLightboxChangeRef.current?.(false);
      wakeLoop();
      window.requestAnimationFrame(() => {
        const target = cardRefs.current[closedIndex];
        if (target && target.isConnected && target.style.display !== 'none') {
          target.focus({ preventScroll: true });
        }
      });
    },
    [wakeLoop]
  );

  return (
    <>
      <div
        id="field-notes-carousel"
        className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-10 [transform-style:preserve-3d]"
      >
        <div
          ref={setDeckRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishPointerDrag}
          onPointerCancel={finishPointerDrag}
          role="region"
          aria-roledescription="carousel"
          aria-label="Field Notes 3D Depth Stack Carousel"
          aria-hidden={!isActive ? true : undefined}
          className={`relative block aspect-[16/10] w-[clamp(280px,50vw,560px)] origin-center touch-pan-y [transform-style:preserve-3d] ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{
            transform: 'translate3d(0, 160px, -60px) scale(0.38)',
            opacity: 1,
          }}
        >
          {FIELD_NOTE_CARDS.map((card, index) => {
            // Mount-time values only. These props never change between renders,
            // so React never rewrites them; onRenderFrame owns every per-frame
            // style, tabIndex and pointer-events update after mount.
            const initial = computeCardTransform(index, INITIAL_INDEX);
            const imageFailed = Boolean(failedImages[card.id]);
            const isExternal = card.image.startsWith('http');
            return (
              <button
                key={card.id}
                type="button"
                ref={(el) => {
                  cardRefs.current[index] = el;
                }}
                aria-label={`${card.tag} — ${card.title}`}
                tabIndex={initial.depth < -0.05 ? -1 : 0}
                onClick={() =>
                  handleCardActivate(() => {
                    if (card.projectId && onOpenProject) {
                      if (isActiveRef.current) onOpenProject(card.projectId);
                    } else {
                      openCardLightbox(index);
                    }
                  })
                }
                className={`absolute inset-0 m-0 p-0 border-0 rounded-[12px] overflow-visible origin-top bg-transparent text-left outline-none shadow-[0_18px_42px_rgba(0,0,0,0.48)] focus-visible:ring-1 focus-visible:ring-white/40 ${
                  isDragging ? 'cursor-grabbing' : 'cursor-pointer'
                }`}
                style={{
                  zIndex: index,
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
                <div
                  className="relative w-full h-full rounded-[12px] overflow-hidden"
                  style={{ background: card.fallbackGradient }}
                >
                  {!imageFailed && (
                    <img
                      src={card.image}
                      alt={card.title}
                      draggable={false}
                      decoding="async"
                      loading={
                        index >= FIELD_NOTE_CARDS.length - 3 ? 'eager' : 'lazy'
                      }
                      referrerPolicy={isExternal ? 'no-referrer' : undefined}
                      onError={() => handleImageError(card.id)}
                      className="w-full h-full object-cover block select-none"
                    />
                  )}
                  <div
                    ref={(el) => {
                      scrimRefs.current[index] = el;
                    }}
                    aria-hidden="true"
                    className="absolute inset-0 bg-black pointer-events-none"
                    style={{ opacity: initial.scrimAlpha }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {lightboxSession && (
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
      )}
    </>
  );
}
