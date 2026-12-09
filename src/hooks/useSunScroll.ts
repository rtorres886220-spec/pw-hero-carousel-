import { useEffect } from 'react';
import { clamp01 } from '../utils/carouselMath';
import {
  getScrollY,
  isSmoothScrolling,
  subscribeScrollFrames,
} from '../utils/smoothScroll';

/**
 * Drives `:root`'s `--sun` CSS custom property from 0 (top of page) to 1
 * (bottom of page) via requestAnimationFrame. Freezes `--sun` at 0 when
 * `prefers-reduced-motion: reduce` is active.
 */
export function useSunScroll(syncKey?: string): void {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const root = document.documentElement;
    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let reducedMotion = Boolean(motionQuery?.matches);
    let maxScroll = 0;
    let rafId: number | null = null;
    let lastSunStr = '';

    const writeSun = (value: number) => {
      const clamped = clamp01(value);
      const nextStr = clamped === 0 ? '0' : clamped === 1 ? '1' : clamped.toFixed(4);
      if (nextStr !== lastSunStr) {
        root.style.setProperty('--sun', nextStr);
        lastSunStr = nextStr;
      }
    };

    const measureMaxScroll = () => {
      maxScroll = Math.max(0, root.scrollHeight - window.innerHeight);
    };

    const syncAtScrollY = (scrollY: number) => {
      if (reducedMotion || maxScroll <= 0) {
        writeSun(0);
        return;
      }
      writeSun(scrollY / maxScroll);
    };

    const scheduleSync = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        syncAtScrollY(getScrollY());
      });
    };

    const handleNativeScroll = () => {
      // During a glide the frame subscription below already wrote this value.
      if (isSmoothScrolling()) return;
      scheduleSync();
    };

    const handleResize = () => {
      measureMaxScroll();
      scheduleSync();
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      if (reducedMotion) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        writeSun(0);
      } else {
        measureMaxScroll();
        scheduleSync();
      }
    };

    measureMaxScroll();
    syncAtScrollY(getScrollY());

    // Frame-locked updates during smooth wheel glides (already inside rAF)
    const unsubscribeFrames = subscribeScrollFrames((y) => {
      syncAtScrollY(y);
    });

    window.addEventListener('scroll', handleNativeScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    motionQuery?.addEventListener('change', handleMotionChange);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            measureMaxScroll();
            scheduleSync();
          })
        : null;
    resizeObserver?.observe(root);

    return () => {
      unsubscribeFrames();
      window.removeEventListener('scroll', handleNativeScroll);
      window.removeEventListener('resize', handleResize);
      motionQuery?.removeEventListener('change', handleMotionChange);
      resizeObserver?.disconnect();
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };
  }, [syncKey]);
}
