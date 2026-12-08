import { useEffect, useRef, type RefObject } from 'react';
import { stepLerpProgress } from '../utils/carouselMath';
import { subscribeViewportPointerLeave } from '../utils/scroll';

export const TILT_X_RANGE = 3.6;
export const TILT_Y_RANGE = 3.0;
export const GOBO_PX_X = 4.2;
export const GOBO_PX_Y = 3.4;
export const TILT_LERP_SPEED = 8;

export function useGoboParallax(
  targetRef: RefObject<HTMLDivElement | null>,
  paused: boolean,
  reducedMotion: boolean
): void {
  const pausedRef = useRef<boolean>(paused);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    if (reducedMotion) {
      if (targetRef.current) {
        targetRef.current.style.transform = 'none';
      }
      return;
    }

    let tiltX = 0;
    let tiltY = 0;
    let targetX = 0;
    let targetY = 0;
    let rafId: number | null = null;
    let lastTime = 0;
    let viewW = window.innerWidth;
    let viewH = window.innerHeight;

    const tick = (now: number) => {
      rafId = null;
      const dtMs = lastTime > 0 ? now - lastTime : 16.67;
      lastTime = now;

      tiltX = stepLerpProgress(tiltX, targetX, dtMs, TILT_LERP_SPEED);
      tiltY = stepLerpProgress(tiltY, targetY, dtMs, TILT_LERP_SPEED);

      if (targetRef.current) {
        const px = tiltX * GOBO_PX_X;
        const py = -tiltY * GOBO_PX_Y;
        targetRef.current.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0)`;
      }

      if (
        Math.abs(tiltX - targetX) > 0.01 ||
        Math.abs(tiltY - targetY) > 0.01
      ) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (rafId === null) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || pausedRef.current) return;
      targetX = (e.clientX / Math.max(1, viewW) - 0.5) * TILT_X_RANGE;
      targetY = -(e.clientY / Math.max(1, viewH) - 0.5) * TILT_Y_RANGE;
      wake();
    };

    const handleLeave = () => {
      targetX = 0;
      targetY = 0;
      wake();
    };

    const handleResize = () => {
      viewW = window.innerWidth;
      viewH = window.innerHeight;
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    const unsubscribeLeave = subscribeViewportPointerLeave(handleLeave);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('resize', handleResize);
      unsubscribeLeave();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion, targetRef]);
}
