import { useEffect } from 'react';
import { clamp01 } from '../utils/carouselMath';
import {
  getScrollY,
  isSmoothScrolling,
  subscribeScrollFrames,
} from '../utils/smoothScroll';

/**
 * Steps for the `:root` copy of `--sun`. Every element inherits it, so each
 * write restyles the whole page; 1/16 steps move the shadows that read it
 * (at most 4.2px over the page, under 8-12px of blur) by 0.26px, which
 * does not show.
 */
const ROOT_SUN_STEPS = 16;

/**
 * Drives `--sun` on `:root` from 0 (top of page) to 1 (bottom of page) via
 * requestAnimationFrame, in coarse steps so the page is not restyled on every
 * scroll frame. Freezes `--sun` at 0 when `prefers-reduced-motion: reduce` is
 * active.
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
    let lastRootSunStr = '';

    const writeSun = (value: number) => {
      const clamped = clamp01(value);
      const rootStr = String(
        Math.round(clamped * ROOT_SUN_STEPS) / ROOT_SUN_STEPS
      );
      if (rootStr !== lastRootSunStr) {
        root.style.setProperty('--sun', rootStr);
        lastRootSunStr = rootStr;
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

    // Position read in the scroll event, where layout is still clean; read
    // in the frame after the hero has written its styles it would force a
    // style and layout pass.
    let pendingY: number | null = null;

    const scheduleSync = (y: number | null = null) => {
      pendingY = y;
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const nextY = pendingY ?? getScrollY();
        pendingY = null;
        syncAtScrollY(nextY);
      });
    };

    const handleNativeScroll = () => {
      // During a glide the frame subscription below already wrote this value.
      if (isSmoothScrolling()) return;
      scheduleSync(window.scrollY);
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
