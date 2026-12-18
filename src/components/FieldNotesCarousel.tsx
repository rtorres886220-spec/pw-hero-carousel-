import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { FIELD_NOTE_CARDS } from '../data/studioData';
import { useDepthStackCarousel } from '../hooks/useDepthStackCarousel';
import { computeCardTransform } from '../utils/carouselMath';
import { getScrollBehavior } from '../utils/scroll';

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
  front: string;
}

// Sun-cast shadow in the 3D headline's neutral grey so the stack sits in the
// daylight room; the hairline ring keeps the edge readable in the darkroom.
// The hero turns the tint to black as the room goes dark (--stack-shadow-rgb):
// grey at this alpha over black would read as a glow, not a shadow.
const CARD_SHADOW =
  'var(--sun-x, 0px) calc(-1px + var(--sun-y, 0px)) 10px rgb(var(--stack-shadow-rgb, 74 71 67) / 0.2), calc(var(--sun-x, 0px) * 2.5) calc(10px + var(--sun-y, 0px) * 2.5) 28px -6px rgb(var(--stack-shadow-rgb, 74 71 67) / 0.34), 0 0 0 1px rgba(255, 255, 255, 0.11)';

interface FieldNotesCarouselProps {
  isActive?: boolean;
  layerRef?: RefObject<HTMLDivElement | null>;
  controllerRef?: RefObject<DepthStackController | null>;
  getIsDarkroomSettled?: () => boolean;
  onOpenProject?: (projectId: string) => void;
  onRequestCardScroll?: (
    targetProgress: number,
    behavior: ScrollBehavior
  ) => void;
}

function FieldNotesCarousel({
  isActive = true,
  layerRef,
  controllerRef,
  getIsDarkroomSettled,
  onOpenProject,
  onRequestCardScroll,
}: FieldNotesCarouselProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const deckWrapperRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const scrimRefs = useRef<(HTMLDivElement | null)[]>([]);
  const reflectionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardDomCacheRef = useRef<(CardDomCache | null)[]>([]);

  const isActiveRef = useRef<boolean>(isActive);
  const getIsDarkroomSettledRef = useRef(getIsDarkroomSettled);
  const onRequestCardScrollRef = useRef(onRequestCardScroll);

  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  useEffect(() => {
    getIsDarkroomSettledRef.current = getIsDarkroomSettled;
  }, [getIsDarkroomSettled]);

  useEffect(() => {
    onRequestCardScrollRef.current = onRequestCardScroll;
  }, [onRequestCardScroll]);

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

  const onRenderFrame = useCallback((progress: number) => {
    const interactive = isActiveRef.current;
    // Keyboard and screen-reader access only once the stack is in view;
    // from the hero the cards would be focusable while hidden. Asked once
    // per frame, and only if a card is shown.
    let settled: boolean | null = null;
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
          front: '',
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

      if (settled === null) {
        settled = getIsDarkroomSettledRef.current?.() ?? true;
      }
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
      // Only the front card takes pointer input. The cards are coplanar in a
      // 3D context, so while the mouse-tilt camera moves the browser can
      // hit-test a click on the front card to a card behind it.
      const nextPointer =
        interactive && t.depth < 0.5 ? t.pointerEvents : 'none';
      const nextTabIndex =
        interactive && settled && t.depth >= -0.05 ? 0 : -1;
      const nextAriaHidden = !interactive || !settled;

      if (cache.display !== 'block') {
        cardEl.style.display = 'block';
        cache.display = 'block';
      }
      if (cache.visibility !== 'visible') {
        cardEl.style.visibility = 'visible';
        cache.visibility = 'visible';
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

      // Only the front card reflects in the darkroom floor; a card's
      // reflection fades as it leaves the front (0.05 steps).
      const reflectionEl = reflectionRefs.current[i];
      const nextFront = (
        Math.round(Math.max(0, 1 - Math.abs(t.depth) * 2.5) * 20) / 20
      ).toFixed(2);
      if (reflectionEl && cache.front !== nextFront) {
        reflectionEl.style.setProperty('--front', nextFront);
        cache.front = nextFront;
      }
    }
  }, []);

  const isInteractionBlocked = useCallback(() => !isActiveRef.current, []);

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
    isKeyboardActive: getIsDarkroomSettled,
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

  return (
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
        className={`relative block aspect-[16/9] w-[clamp(280px,50vw,560px)] max-[599px]:w-[calc(100vw-40px)] origin-center touch-pan-y [transform-style:preserve-3d] ${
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
          return (
            <button
              key={card.id}
              type="button"
              ref={(el) => {
                cardRefs.current[index] = el;
              }}
              aria-label={`${card.tag} — ${card.title}`}
              tabIndex={-1}
              aria-hidden="true"
              onClick={() =>
                handleCardActivate(() => {
                  if (isActiveRef.current) {
                    onOpenProject?.(card.projectId);
                  }
                })
              }
              className={`absolute inset-0 m-0 p-0 border-0 studio-card overflow-visible origin-top bg-transparent text-left outline-none portfolio-card-shadow focus-visible:ring-1 focus-visible:ring-white/40 ${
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
                className="studio-card-face relative w-full h-full overflow-hidden"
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
                <div aria-hidden="true" className="studio-card-rim" />
              </div>
              {/* Faint reflection on the darkroom floor (shown by the hero
                  once the stack has landed; see .stack-reflection) */}
              <div
                ref={(el) => {
                  reflectionRefs.current[index] = el;
                }}
                aria-hidden="true"
                className="stack-reflection"
                style={{ background: card.fallbackGradient }}
              >
                {!imageFailed && (
                  <img
                    src={card.image}
                    alt=""
                    draggable={false}
                    decoding="async"
                    loading={
                      index >= FIELD_NOTE_CARDS.length - 3 ? 'eager' : 'lazy'
                    }
                    className="w-full h-full object-cover block select-none"
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Props are stable, so the hero's own re-renders (header tone) skip this.
export default memo(FieldNotesCarousel);
