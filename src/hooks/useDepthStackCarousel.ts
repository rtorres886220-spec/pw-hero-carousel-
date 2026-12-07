import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  clampProgress,
  computeCaptionState,
  normalizeWheelDelta,
  shouldReleaseWheelToPage,
  stepLerpProgress,
  wrapIndex,
  wrapSignedDelta,
} from '../utils/carouselMath';

const DRAG_PX_PER_CARD = 210;
const SNAP_DELAY_MS = 120;

export interface UseDepthStackCarouselOptions {
  cardCount: number;
  stageRef: React.RefObject<HTMLElement | null>;
  supportVerticalKeys?: boolean;
  enableWheel?: boolean;
  enableHorizontalWheel?: boolean;
  enableWindowWheelWhen?: () => boolean;
  lockTouchToHorizontal?: boolean;
  loop?: boolean;
  dragAxis?: 'both' | 'x';
  isInteractionBlocked?: () => boolean;
  isInViewForKeyboard?: () => boolean;
  onRenderFrame: (
    progress: number,
    dtMs: number,
    reducedMotion: boolean
  ) => boolean;
}

export function useDepthStackCarousel({
  cardCount,
  stageRef,
  supportVerticalKeys = false,
  enableWheel = false,
  enableHorizontalWheel = false,
  enableWindowWheelWhen,
  lockTouchToHorizontal = false,
  loop = false,
  dragAxis = 'both',
  isInteractionBlocked,
  isInViewForKeyboard,
  onRenderFrame,
}: UseDepthStackCarouselOptions) {
  const initialIndex = Math.max(0, cardCount - 1);
  const [captionIndex, setCaptionIndex] = useState<number>(initialIndex);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const progressRef = useRef<number>(initialIndex);
  const targetProgressRef = useRef<number>(initialIndex);
  const lastCaptionIndexRef = useRef<number>(initialIndex);
  const snapTimerRef = useRef<number | null>(null);
  const suppressClickRef = useRef<boolean>(false);
  const rafIdRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const reducedMotionRef = useRef<boolean>(false);
  const onRenderFrameRef = useRef(onRenderFrame);
  onRenderFrameRef.current = onRenderFrame;

  const isInteractionBlockedRef = useRef(isInteractionBlocked);
  isInteractionBlockedRef.current = isInteractionBlocked;

  const isInViewForKeyboardRef = useRef(isInViewForKeyboard);
  isInViewForKeyboardRef.current = isInViewForKeyboard;

  const enableWindowWheelWhenRef = useRef(enableWindowWheelWhen);
  enableWindowWheelWhenRef.current = enableWindowWheelWhen;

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

  const applyBounds = useCallback(
    (value: number) => (loop ? value : clampProgress(value, cardCount)),
    [cardCount, loop]
  );

  const clearSnapTimer = useCallback(() => {
    if (snapTimerRef.current !== null) {
      window.clearTimeout(snapTimerRef.current);
      snapTimerRef.current = null;
    }
  }, []);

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

      const cap = computeCaptionState(progressRef.current, cardCount, loop);
      if (cap.nearestIndex !== lastCaptionIndexRef.current) {
        lastCaptionIndexRef.current = cap.nearestIndex;
        setCaptionIndex(cap.nearestIndex);
      }

      const extraBusy = onRenderFrameRef.current(
        progressRef.current,
        dtMs,
        reducedMotionRef.current
      );

      const progressBusy =
        Math.abs(progressRef.current - targetProgressRef.current) > 0;
      if (progressBusy || extraBusy) {
        rafIdRef.current = window.requestAnimationFrame(runFrame);
      }
    },
    [cardCount, loop]
  );

  const wakeLoop = useCallback(() => {
    if (rafIdRef.current === null) {
      lastTimeRef.current = performance.now();
      rafIdRef.current = window.requestAnimationFrame(runFrame);
    }
  }, [runFrame]);

  const scheduleSnap = useCallback(() => {
    clearSnapTimer();
    snapTimerRef.current = window.setTimeout(() => {
      targetProgressRef.current = Math.round(
        applyBounds(targetProgressRef.current)
      );
      snapTimerRef.current = null;
      wakeLoop();
    }, SNAP_DELAY_MS);
  }, [applyBounds, clearSnapTimer, wakeLoop]);

  const jumpTo = useCallback(
    (index: number) => {
      clearSnapTimer();
      if (loop) {
        const delta = wrapSignedDelta(
          index - targetProgressRef.current,
          cardCount
        );
        targetProgressRef.current = Math.round(
          targetProgressRef.current + delta
        );
      } else {
        targetProgressRef.current = clampProgress(index, cardCount);
      }
      wakeLoop();
    },
    [cardCount, clearSnapTimer, loop, wakeLoop]
  );

  const stepBy = useCallback(
    (deltaSteps: number) => {
      clearSnapTimer();
      targetProgressRef.current = applyBounds(
        Math.round(targetProgressRef.current) + deltaSteps
      );
      wakeLoop();
    },
    [applyBounds, clearSnapTimer, wakeLoop]
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mediaQuery.matches;

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
      wakeLoop();
    };

    mediaQuery.addEventListener('change', handleMotionChange);
    wakeLoop();

    return () => {
      mediaQuery.removeEventListener('change', handleMotionChange);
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

  useEffect(() => {
    if (!enableWheel && !enableHorizontalWheel) return;
    const el = stageRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (isInteractionBlockedRef.current?.()) return;

      if (enableWheel) {
        if (
          shouldReleaseWheelToPage(
            e.deltaX,
            e.deltaY,
            targetProgressRef.current,
            cardCount
          )
        ) {
          return;
        }
        e.preventDefault();
        const delta = normalizeWheelDelta(e.deltaX, e.deltaY, e.deltaMode);
        targetProgressRef.current = applyBounds(
          targetProgressRef.current - delta
        );
        wakeLoop();
        scheduleSnap();
        return;
      }

      if (enableHorizontalWheel) {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.15) {
          return;
        }
        e.preventDefault();
        const delta = normalizeWheelDelta(e.deltaX, 0, e.deltaMode);
        targetProgressRef.current = applyBounds(
          targetProgressRef.current + delta
        );
        wakeLoop();
        scheduleSnap();
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleWheel);
    };
  }, [
    applyBounds,
    cardCount,
    enableHorizontalWheel,
    enableWheel,
    scheduleSnap,
    stageRef,
    wakeLoop,
  ]);

  const hasWindowWheel = Boolean(enableWindowWheelWhen);

  // Seamless window-level vertical wheel handoff when embedded at darkroom bottom
  useEffect(() => {
    if (!hasWindowWheel) return;

    const handleWindowWheel = (e: WheelEvent) => {
      if (isInteractionBlockedRef.current?.()) return;
      if (!enableWindowWheelWhenRef.current?.()) return;
      if (e.deltaY === 0 || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;

      if (
        shouldReleaseWheelToPage(
          e.deltaX,
          e.deltaY,
          targetProgressRef.current,
          cardCount
        )
      ) {
        return;
      }

      e.preventDefault();
      const delta = normalizeWheelDelta(e.deltaX, e.deltaY, e.deltaMode);
      targetProgressRef.current = applyBounds(
        targetProgressRef.current - delta
      );
      wakeLoop();
      scheduleSnap();
    };

    window.addEventListener('wheel', handleWindowWheel, { passive: false });
    return () => {
      window.removeEventListener('wheel', handleWindowWheel);
    };
  }, [applyBounds, cardCount, hasWindowWheel, scheduleSnap, wakeLoop]);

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

      if (isInViewForKeyboardRef.current) {
        if (!isInViewForKeyboardRef.current()) return;
      } else {
        const el = stageRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const inView =
          rect.top < window.innerHeight * 0.5 &&
          rect.bottom > window.innerHeight * 0.5;
        if (!inView) return;
      }

      const isPrev =
        e.key === 'ArrowLeft' || (supportVerticalKeys && e.key === 'ArrowUp');
      const isNext =
        e.key === 'ArrowRight' || (supportVerticalKeys && e.key === 'ArrowDown');

      if (isPrev) {
        e.preventDefault();
        stepBy(-1);
      } else if (isNext) {
        e.preventDefault();
        stepBy(1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [stageRef, stepBy, supportVerticalKeys]);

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
      }
      scheduleSnap();
    },
    [scheduleSnap, stageRef]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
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
    (e: React.PointerEvent<HTMLElement>) => {
      const drag = dragStateRef.current;
      if (!drag.active || drag.pointerId !== e.pointerId) return;

      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.totalMove += Math.hypot(dx, dy);

      // Disambiguate touch drags when touchAction is pan-y so vertical page scroll stays native & smooth
      if (lockTouchToHorizontal && drag.pointerType === 'touch') {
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

      const useHorizontalOnly =
        dragAxis === 'x' ||
        (lockTouchToHorizontal && drag.pointerType === 'touch');
      const dominantDelta = useHorizontalOnly
        ? dx
        : Math.abs(dy) >= Math.abs(dx)
          ? dy
          : dx;
      targetProgressRef.current = applyBounds(
        targetProgressRef.current - dominantDelta / DRAG_PX_PER_CARD
      );
      wakeLoop();
    },
    [applyBounds, dragAxis, finishDragById, lockTouchToHorizontal, stageRef, wakeLoop]
  );

  const finishPointerDrag = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      finishDragById(e.pointerId);
    },
    [finishDragById]
  );

  const handleCardClick = useCallback(
    (
      index: number,
      onFrontCardActivate?: () => void,
      options?: { activateImmediately?: boolean }
    ) => {
      if (suppressClickRef.current) return;
      if (options?.activateImmediately) {
        onFrontCardActivate?.();
        return;
      }
      const activeIdx = loop
        ? wrapIndex(Math.round(targetProgressRef.current), cardCount)
        : Math.round(targetProgressRef.current);
      const distToFront = loop
        ? Math.abs(wrapSignedDelta(index - progressRef.current, cardCount))
        : Math.abs(progressRef.current - index);
      const isFrontCard = distToFront < 0.25 && activeIdx === index;
      if (isFrontCard) {
        onFrontCardActivate?.();
        return;
      }
      jumpTo(index);
    },
    [cardCount, jumpTo, loop]
  );

  return {
    captionIndex,
    isDragging,
    wakeLoop,
    jumpTo,
    stepBy,
    handlePointerDown,
    handlePointerMove,
    finishPointerDrag,
    handleCardClick,
  };
}
