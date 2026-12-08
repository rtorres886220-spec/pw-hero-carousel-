import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import {
  clampProgress,
  getNearestCardIndex,
  normalizeWheelDelta,
  stepLerpProgress,
} from '../utils/carouselMath';
import { useReducedMotionRef } from './useReducedMotionRef';

const DRAG_PX_PER_CARD = 210;
const SNAP_DELAY_MS = 180;

export interface UseDepthStackCarouselOptions {
  cardCount: number;
  stageRef: RefObject<HTMLElement | null>;
  isVerticalKeysActive?: () => boolean;
  isInteractionBlocked?: () => boolean;
  onRequestExternalProgress?: (
    targetProgress: number,
    behavior: 'auto' | 'smooth'
  ) => boolean;
  onRenderFrame: (progress: number) => void;
}

export function useDepthStackCarousel({
  cardCount,
  stageRef,
  isVerticalKeysActive,
  isInteractionBlocked,
  onRequestExternalProgress,
  onRenderFrame,
}: UseDepthStackCarouselOptions) {
  const initialIndex = Math.max(0, cardCount - 1);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const progressRef = useRef<number>(initialIndex);
  const targetProgressRef = useRef<number>(initialIndex);
  const lastActiveIndexRef = useRef<number>(initialIndex);
  const snapTimerRef = useRef<number | null>(null);
  const suppressClickRef = useRef<boolean>(false);
  const rafIdRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const onRenderFrameRef = useRef(onRenderFrame);
  const isInteractionBlockedRef = useRef(isInteractionBlocked);
  const isVerticalKeysActiveRef = useRef(isVerticalKeysActive);
  const onRequestExternalProgressRef = useRef(onRequestExternalProgress);

  useEffect(() => {
    onRenderFrameRef.current = onRenderFrame;
  }, [onRenderFrame]);

  useEffect(() => {
    isInteractionBlockedRef.current = isInteractionBlocked;
  }, [isInteractionBlocked]);

  useEffect(() => {
    isVerticalKeysActiveRef.current = isVerticalKeysActive;
  }, [isVerticalKeysActive]);

  useEffect(() => {
    onRequestExternalProgressRef.current = onRequestExternalProgress;
  }, [onRequestExternalProgress]);

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    pointerType: string;
    axisLocked: 'none' | 'x' | 'y';
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    totalMove: number;
    cleanupWindow: (() => void) | null;
  }>({
    active: false,
    pointerId: null,
    pointerType: 'mouse',
    axisLocked: 'none',
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    totalMove: 0,
    cleanupWindow: null,
  });

  const syncActiveIndexAttr = useCallback(
    (progress: number) => {
      const nearest = getNearestCardIndex(progress, cardCount);
      if (nearest !== lastActiveIndexRef.current) {
        lastActiveIndexRef.current = nearest;
        if (stageRef.current) {
          stageRef.current.dataset.activeIndex = String(nearest);
        }
      }
    },
    [cardCount, stageRef]
  );

  const clearSnapTimer = useCallback(() => {
    if (snapTimerRef.current !== null) {
      window.clearTimeout(snapTimerRef.current);
      snapTimerRef.current = null;
    }
  }, []);

  const reducedMotionRef = useReducedMotionRef();

  const runFrame = useCallback(
    (now: number) => {
      rafIdRef.current = null;
      const dtMs = lastTimeRef.current > 0 ? now - lastTimeRef.current : 16.67;
      lastTimeRef.current = now;

      if (reducedMotionRef.current) {
        progressRef.current = targetProgressRef.current;
      } else {
        progressRef.current = stepLerpProgress(
          progressRef.current,
          targetProgressRef.current,
          dtMs
        );
      }

      syncActiveIndexAttr(progressRef.current);
      onRenderFrameRef.current(progressRef.current);

      if (Math.abs(progressRef.current - targetProgressRef.current) > 0) {
        rafIdRef.current = window.requestAnimationFrame(runFrame);
      }
    },
    [reducedMotionRef, syncActiveIndexAttr]
  );

  const wakeLoop = useCallback(() => {
    if (rafIdRef.current === null) {
      lastTimeRef.current = 0;
      rafIdRef.current = window.requestAnimationFrame(runFrame);
    }
  }, [runFrame]);

  const setExternalProgress = useCallback(
    (value: number) => {
      clearSnapTimer();
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      const bounded = clampProgress(value, cardCount);
      progressRef.current = bounded;
      targetProgressRef.current = bounded;

      syncActiveIndexAttr(bounded);
      onRenderFrameRef.current(bounded);
    },
    [cardCount, clearSnapTimer, syncActiveIndexAttr]
  );

  const getTargetProgress = useCallback(() => targetProgressRef.current, []);

  const scheduleSnap = useCallback(() => {
    clearSnapTimer();
    snapTimerRef.current = window.setTimeout(() => {
      const snapped = Math.round(
        clampProgress(targetProgressRef.current, cardCount)
      );
      targetProgressRef.current = snapped;
      snapTimerRef.current = null;
      if (onRequestExternalProgressRef.current?.(snapped, 'smooth')) {
        return;
      }
      wakeLoop();
    }, SNAP_DELAY_MS);
  }, [cardCount, clearSnapTimer, wakeLoop]);

  const jumpTo = useCallback(
    (index: number) => {
      clearSnapTimer();
      targetProgressRef.current = clampProgress(index, cardCount);
      wakeLoop();
    },
    [cardCount, clearSnapTimer, wakeLoop]
  );

  const stepBy = useCallback(
    (deltaSteps: number) => {
      clearSnapTimer();
      const next = clampProgress(
        Math.round(targetProgressRef.current) + deltaSteps,
        cardCount
      );
      targetProgressRef.current = next;
      if (onRequestExternalProgressRef.current?.(next, 'smooth')) {
        return;
      }
      wakeLoop();
    },
    [cardCount, clearSnapTimer, wakeLoop]
  );

  useEffect(() => {
    wakeLoop();
    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      clearSnapTimer();
      if (dragStateRef.current.cleanupWindow) {
        dragStateRef.current.cleanupWindow();
        dragStateRef.current.cleanupWindow = null;
      }
    };
  }, [clearSnapTimer, wakeLoop]);

  // Passive horizontal-only wheel keeps native vertical page scrolling fast
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (isInteractionBlockedRef.current?.()) return;
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.15) return;

      const delta = normalizeWheelDelta(e.deltaX, 0, e.deltaMode);
      const next = clampProgress(targetProgressRef.current + delta, cardCount);
      targetProgressRef.current = next;
      if (!onRequestExternalProgressRef.current?.(next, 'auto')) {
        wakeLoop();
      }
      scheduleSnap();
    };

    el.addEventListener('wheel', handleWheel, { passive: true });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [cardCount, scheduleSnap, stageRef, wakeLoop]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isInteractionBlockedRef.current?.()) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepBy(-1);
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepBy(1);
        return;
      }

      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        if (
          isVerticalKeysActiveRef.current &&
          !isVerticalKeysActiveRef.current()
        ) {
          return;
        }
        // Release ArrowUp at the front-most card so native scrolling returns to the hero
        if (
          e.key === 'ArrowUp' &&
          onRequestExternalProgressRef.current &&
          Math.round(targetProgressRef.current) >= cardCount - 1
        ) {
          return;
        }
        e.preventDefault();
        stepBy(e.key === 'ArrowUp' ? 1 : -1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cardCount, stepBy]);

  const finishDragById = useCallback(
    (pointerId: number) => {
      const drag = dragStateRef.current;
      if (!drag.active || drag.pointerId !== pointerId) return;

      const movedEnough = drag.totalMove >= 6;
      drag.active = false;
      drag.pointerId = null;
      if (drag.cleanupWindow) {
        drag.cleanupWindow();
        drag.cleanupWindow = null;
      }
      setIsDragging(false);

      const el = stageRef.current;
      if (el && el.hasPointerCapture(pointerId)) {
        try {
          el.releasePointerCapture(pointerId);
        } catch {
          // Ignore capture release errors on synthetic events
        }
      }

      if (movedEnough) {
        suppressClickRef.current = true;
        window.requestAnimationFrame(() => {
          suppressClickRef.current = false;
        });
        scheduleSnap();
      }
    },
    [scheduleSnap, stageRef]
  );

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (isInteractionBlockedRef.current?.()) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      clearSnapTimer();
      suppressClickRef.current = false;

      if (dragStateRef.current.cleanupWindow) {
        dragStateRef.current.cleanupWindow();
      }

      const pid = e.pointerId;
      const onWindowPointerEnd = (ev: PointerEvent) => {
        if (ev.pointerId === pid) {
          finishDragById(pid);
        }
      };

      window.addEventListener('pointerup', onWindowPointerEnd);
      window.addEventListener('pointercancel', onWindowPointerEnd);

      dragStateRef.current = {
        active: true,
        pointerId: pid,
        pointerType: e.pointerType,
        axisLocked: 'none',
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        totalMove: 0,
        cleanupWindow: () => {
          window.removeEventListener('pointerup', onWindowPointerEnd);
          window.removeEventListener('pointercancel', onWindowPointerEnd);
        },
      };
    },
    [clearSnapTimer, finishDragById]
  );

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      const drag = dragStateRef.current;
      if (!drag.active || drag.pointerId !== e.pointerId) return;

      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.totalMove += Math.hypot(dx, dy);

      // Disambiguate touch drags so vertical page scroll stays native with touch-pan-y
      if (drag.pointerType === 'touch') {
        if (drag.axisLocked === 'none') {
          if (drag.totalMove <= 5) return;
          const absTotalX = Math.abs(e.clientX - drag.startX);
          const absTotalY = Math.abs(e.clientY - drag.startY);
          if (absTotalY > absTotalX * 1.1) {
            drag.axisLocked = 'y';
            finishDragById(e.pointerId);
            return;
          }
          drag.axisLocked = 'x';
        }
        if (drag.axisLocked === 'y') return;
      }

      if (drag.totalMove > 4) {
        setIsDragging((prev) => (prev ? prev : true));
        const el = stageRef.current;
        if (el && !el.hasPointerCapture(e.pointerId)) {
          try {
            el.setPointerCapture(e.pointerId);
          } catch {
            // Ignore capture errors on synthetic events
          }
        }
      }

      const next = clampProgress(
        targetProgressRef.current - dx / DRAG_PX_PER_CARD,
        cardCount
      );
      targetProgressRef.current = next;
      if (onRequestExternalProgressRef.current?.(next, 'auto')) {
        return;
      }
      wakeLoop();
    },
    [cardCount, finishDragById, stageRef, wakeLoop]
  );

  const finishPointerDrag = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      finishDragById(e.pointerId);
    },
    [finishDragById]
  );

  const handleCardActivate = useCallback((onActivate: () => void) => {
    if (suppressClickRef.current) return;
    onActivate();
  }, []);

  return {
    isDragging,
    wakeLoop,
    setExternalProgress,
    getTargetProgress,
    jumpTo,
    handlePointerDown,
    handlePointerMove,
    finishPointerDrag,
    handleCardActivate,
  };
}
