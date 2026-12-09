/**
 * Frame-locked wheel smoothing.
 *
 * Why this exists: the browser's native wheel scrolling is compositor-driven and
 * ramps up on its own curve (slow first frames, then a surge), while all of the
 * hero/deck visuals are written from the main thread one or more frames later.
 * The result is a page that feels late, then catches up too hard.
 *
 * Here the wheel only moves a *target*. One rAF loop eases the real scroll
 * position toward it with a time-based exponential (no overshoot, same feel at
 * 60/120/144 Hz) and hands the exact same value to the renderer in the same
 * tick, so scroll position and pixels can never disagree.
 *
 * Touch, scrollbar drag and anything else native is left alone and re-synced.
 */

/** Higher = snappier. 16 → ~62ms time constant, ~21% of a wheel notch lands on frame 1. */
const EASE_RATE = 16;
const SETTLE_EPSILON_PX = 0.15;
const LINE_HEIGHT_PX = 16;
/** Own scrollTo writes differ from window.scrollY by < this; larger = external scroll. */
const EXTERNAL_SCROLL_TOLERANCE_PX = 2.5;

type FrameListener = (y: number) => void;

const listeners = new Set<FrameListener>();

let installed = false;
let current = 0;
let target = 0;
let lastWritten = 0;
let rafId: number | null = null;
let lastTime = 0;
let scrollingClassTimer: number | null = null;

function reducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function maxScroll(): number {
  const doc = document.documentElement;
  return Math.max(0, doc.scrollHeight - window.innerHeight);
}

function clampY(y: number): number {
  return Math.max(0, Math.min(maxScroll(), y));
}

function setScrollingClass(on: boolean): void {
  const root = document.documentElement;
  if (scrollingClassTimer !== null) {
    window.clearTimeout(scrollingClassTimer);
    scrollingClassTimer = null;
  }
  if (on) {
    if (!root.classList.contains('is-scrolling')) {
      root.classList.add('is-scrolling');
    }
    // Native scrolls (touch, keys, scrollbar) never call back when they end.
    scrollingClassTimer = window.setTimeout(() => {
      root.classList.remove('is-scrolling');
      scrollingClassTimer = null;
    }, 140);
  } else {
    root.classList.remove('is-scrolling');
  }
}

function emit(y: number): void {
  listeners.forEach((fn) => fn(y));
}

function write(y: number): void {
  lastWritten = y;
  window.scrollTo(0, y);
}

function frame(now: number): void {
  rafId = null;
  const dtSec = lastTime > 0 ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60;
  lastTime = now;

  const diff = target - current;
  if (Math.abs(diff) <= SETTLE_EPSILON_PX) {
    current = target;
  } else {
    current += diff * (1 - Math.exp(-dtSec * EASE_RATE));
  }

  write(current);
  emit(current);
  setScrollingClass(true);

  if (current !== target) {
    rafId = window.requestAnimationFrame(frame);
  } else {
    lastTime = 0;
  }
}

function wake(): void {
  if (rafId === null) {
    lastTime = 0;
    rafId = window.requestAnimationFrame(frame);
  }
}

function isScrollLocked(): boolean {
  return (
    document.documentElement.style.overflow === 'hidden' ||
    document.body.style.overflow === 'hidden'
  );
}

// One wheel gesture fires many events on the same target; remember the answer
// for it while a glide runs instead of re-walking ancestors on every event.
let scrollerCacheTarget: EventTarget | null = null;
let scrollerCacheResult = false;

/** True when the wheel is over something that scrolls on its own (drawer, textarea…). */
function hasNativeScroller(start: EventTarget | null): boolean {
  if (rafId !== null && start !== null && start === scrollerCacheTarget) {
    return scrollerCacheResult;
  }
  scrollerCacheTarget = start;
  scrollerCacheResult = findNativeScroller(start);
  return scrollerCacheResult;
}

function findNativeScroller(start: EventTarget | null): boolean {
  let el = start instanceof Element ? start : null;
  while (el && el !== document.body && el !== document.documentElement) {
    if (el.scrollHeight > el.clientHeight + 1) {
      const oy = window.getComputedStyle(el).overflowY;
      if (oy === 'auto' || oy === 'scroll') return true;
    }
    el = el.parentElement;
  }
  return false;
}

function onWheel(e: WheelEvent): void {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey) return; // pinch / browser zoom
  if (isScrollLocked()) return;
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // horizontal belongs to the deck
  if (e.deltaY === 0) return;
  if (hasNativeScroller(e.target)) return;

  const unit =
    e.deltaMode === 1
      ? LINE_HEIGHT_PX
      : e.deltaMode === 2
        ? window.innerHeight
        : 1;

  // Continue from wherever we are, even mid-glide, so direction changes are instant.
  if (rafId === null) {
    current = window.scrollY;
    target = current;
  }
  e.preventDefault();

  if (reducedMotion()) {
    const next = clampY(window.scrollY + e.deltaY * unit);
    current = target = next;
    write(next);
    emit(next);
    return;
  }

  target = clampY(target + e.deltaY * unit);
  wake();
}

function onScroll(): void {
  // Our own writes land within a pixel; anything else (touch, scrollbar, keys,
  // anchors) takes over and we adopt its position.
  const y = window.scrollY;
  if (Math.abs(y - lastWritten) <= EXTERNAL_SCROLL_TOLERANCE_PX) return;
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
  current = target = lastWritten = y;
  setScrollingClass(true);
}

const KEY_SCROLL = new Set([' ', 'PageDown', 'PageUp', 'Home', 'End']);

function onKeyDown(e: KeyboardEvent): void {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  if (!KEY_SCROLL.has(e.key) || isScrollLocked()) return;
  const t = e.target as HTMLElement | null;
  if (
    t &&
    (t.tagName === 'INPUT' ||
      t.tagName === 'TEXTAREA' ||
      t.tagName === 'SELECT' ||
      t.tagName === 'BUTTON' ||
      t.tagName === 'A' ||
      t.isContentEditable)
  ) {
    return;
  }
  const page = window.innerHeight * 0.9;
  let next: number;
  if (e.key === 'Home') next = 0;
  else if (e.key === 'End') next = maxScroll();
  else if (e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) {
    next = (rafId === null ? window.scrollY : target) - page;
  } else {
    next = (rafId === null ? window.scrollY : target) + page;
  }
  e.preventDefault();
  scrollToY(next, true);
}

/** Current scroll position, including mid-glide fractional values. */
export function getScrollY(): number {
  return rafId !== null ? current : window.scrollY;
}

/** True while the glide loop owns the scroll position. */
export function isSmoothScrolling(): boolean {
  return rafId !== null;
}

/**
 * Programmatic scroll. `smooth` glides through the same loop as the wheel;
 * otherwise it jumps. Safe to call before `installSmoothScroll`.
 */
export function scrollToY(top: number, smooth: boolean): void {
  if (typeof window === 'undefined') return;
  const next = clampY(top);
  if (!installed || !smooth || reducedMotion()) {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    current = target = next;
    write(next);
    emit(next);
    return;
  }
  if (rafId === null) {
    current = window.scrollY;
  }
  target = next;
  wake();
}

/** Subscribe to per-frame scroll values (called in the same tick as the scroll write). */
export function subscribeScrollFrames(fn: FrameListener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function installSmoothScroll(): () => void {
  if (typeof window === 'undefined' || installed) return () => {};
  installed = true;
  current = target = lastWritten = window.scrollY;

  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('keydown', onKeyDown);

  return () => {
    installed = false;
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('keydown', onKeyDown);
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    setScrollingClass(false);
  };
}
