/**
 * Frame-locked page scrolling.
 *
 * Why this exists: the browser's native wheel scrolling is compositor-driven and
 * ramps up on its own curve (slow first frames, then a surge), while all of the
 * hero/deck visuals are written from the main thread one or more frames later.
 * The result is a page that feels late, then catches up too hard.
 *
 * Two motions share one rAF loop, and each hands the exact value it writes to
 * the renderers in the same tick, so scroll position and pixels never disagree:
 * - Wheel input moves a *target* that the page chases with a time-based
 *   exponential (no overshoot, same feel at 60/120/144 Hz).
 * - Programmatic scrolls (snaps, keys, back to top) run a timed ease that
 *   starts at whatever speed the page already has and comes to rest at zero
 *   speed, so handing over from a wheel glide to a snap never jolts.
 *
 * Touch, scrollbar drag and anything else native is left alone and re-synced.
 */

/** Higher = snappier. 16 → ~62ms time constant, ~21% of a wheel notch lands on frame 1. */
const EASE_RATE = 16;
const SETTLE_EPSILON_PX = 0.15;
const LINE_HEIGHT_PX = 16;
/** Own scrollTo writes differ from window.scrollY by < this; larger = external scroll. */
const EXTERNAL_SCROLL_TOLERANCE_PX = 2.5;
/** After the last frame of a scroll, how long `is-scrolling` stays on <html>. */
const SCROLLING_CLASS_HOLD_MS = 140;

type FrameListener = (y: number) => void;

interface ScrollTween {
  from: number;
  to: number;
  /** Speed at the start, px/ms (carried over from the motion it replaces). */
  startVelocity: number;
  durationMs: number;
  /** rAF timestamp of the first frame; set by that frame. */
  startTime: number | null;
}

const listeners = new Set<FrameListener>();

let installed = false;
let current = 0;
let target = 0;
/** px/ms over the last frame; seeds the next tween so speed stays continuous. */
let velocity = 0;
let tween: ScrollTween | null = null;
let lastWritten = 0;
let rafId: number | null = null;
let lastTime = 0;
let scrollingClassTimer: number | null = null;

/**
 * Duration of a programmatic scroll: short hops stay quick, long trips are
 * capped so "back to top" from the bottom of the page is under a second.
 */
export function scrollTweenDuration(distancePx: number): number {
  const d = Math.abs(distancePx);
  return Math.max(220, Math.min(950, 180 + 90 * Math.sqrt(d / 100)));
}

/**
 * Position along a programmatic scroll: a cubic Hermite curve from `from`
 * (moving at `startVelocity` px/ms) to `to` (at rest). A start speed that
 * points away from the destination is dropped, and one fast enough to
 * overshoot is capped, so the motion always runs one way and lands exactly.
 */
export function easeScrollTween(
  from: number,
  to: number,
  startVelocity: number,
  durationMs: number,
  elapsedMs: number
): number {
  const distance = to - from;
  if (durationMs <= 0 || elapsedMs >= durationMs || distance === 0) return to;
  const s = Math.max(0, elapsedMs / durationMs);
  // Start tangent in px over the whole tween. Monotonic while <= 3x distance.
  let m0 = startVelocity * durationMs;
  if (Math.sign(m0) !== Math.sign(distance)) m0 = 0;
  else if (Math.abs(m0) > Math.abs(distance) * 2.5) m0 = distance * 2.5;
  const s2 = s * s;
  const s3 = s2 * s;
  return (
    (2 * s3 - 3 * s2 + 1) * from + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * to
  );
}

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
    }, SCROLLING_CLASS_HOLD_MS);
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

function stopLoop(): void {
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
  tween = null;
  velocity = 0;
  lastTime = 0;
}

function frame(now: number): void {
  rafId = null;
  const dtMs = lastTime > 0 ? Math.min(50, now - lastTime) : 1000 / 60;
  lastTime = now;
  const previous = current;

  if (tween) {
    // Count the first frame as one frame in, so the page moves on it.
    if (tween.startTime === null) tween.startTime = now - dtMs;
    const elapsed = now - tween.startTime;
    current = easeScrollTween(
      tween.from,
      tween.to,
      tween.startVelocity,
      tween.durationMs,
      elapsed
    );
    if (elapsed >= tween.durationMs) {
      current = target = tween.to;
      tween = null;
    }
  } else {
    const diff = target - current;
    if (Math.abs(diff) <= SETTLE_EPSILON_PX) {
      current = target;
    } else {
      current += diff * (1 - Math.exp(-(dtMs / 1000) * EASE_RATE));
    }
  }
  velocity = (current - previous) / dtMs;

  write(current);
  emit(current);
  setScrollingClass(true);

  if (tween || current !== target) {
    rafId = window.requestAnimationFrame(frame);
  } else {
    velocity = 0;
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

  e.preventDefault();

  if (reducedMotion()) {
    stopLoop();
    const next = clampY(window.scrollY + e.deltaY * unit);
    current = target = next;
    write(next);
    emit(next);
    return;
  }

  if (rafId === null) {
    current = target = window.scrollY;
  } else if (tween) {
    // The wheel takes over a programmatic scroll from where it is now.
    tween = null;
    target = current;
  }
  // Continue from the pending target, even mid-glide, so direction changes are instant.
  target = clampY(target + e.deltaY * unit);
  wake();
}

function onScroll(): void {
  // Our own writes land within a pixel; anything else (touch, scrollbar, keys,
  // anchors) takes over and we adopt its position.
  const y = window.scrollY;
  if (Math.abs(y - lastWritten) <= EXTERNAL_SCROLL_TOLERANCE_PX) return;
  stopLoop();
  current = target = lastWritten = y;
  setScrollingClass(true);
}

/** A finger on the screen owns the page: stop any glide before it can fight the drag. */
function onTouchStart(): void {
  if (rafId === null) return;
  stopLoop();
  current = target = lastWritten = window.scrollY;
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
  const from = getScrollTarget();
  let next: number;
  if (e.key === 'Home') next = 0;
  else if (e.key === 'End') next = maxScroll();
  else if (e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) next = from - page;
  else next = from + page;
  e.preventDefault();
  scrollToY(next, true);
}

/** Current scroll position, including mid-glide fractional values. */
export function getScrollY(): number {
  return rafId !== null ? current : window.scrollY;
}

/** Where the page will come to rest if nothing else happens. */
export function getScrollTarget(): number {
  if (rafId === null) return window.scrollY;
  return tween ? tween.to : target;
}

/** True while the glide loop owns the scroll position. */
export function isSmoothScrolling(): boolean {
  return rafId !== null;
}

/**
 * Programmatic scroll. `smooth` eases there through the same loop as the
 * wheel, keeping the page's current speed; otherwise it jumps. Safe to call
 * before `installSmoothScroll`.
 */
export function scrollToY(top: number, smooth: boolean): void {
  if (typeof window === 'undefined') return;
  const next = clampY(top);
  if (!installed || !smooth || reducedMotion()) {
    stopLoop();
    current = target = next;
    write(next);
    emit(next);
    return;
  }
  const moving = rafId !== null;
  const from = moving ? current : window.scrollY;
  if (Math.abs(next - from) < 0.5) {
    if (!moving) return;
    tween = null;
    target = next;
    return;
  }
  tween = {
    from,
    to: next,
    startVelocity: moving ? velocity : 0,
    durationMs: scrollTweenDuration(next - from),
    startTime: null,
  };
  current = from;
  target = next;
  // A running loop keeps its frame clock, so the carried-over speed stays exact.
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
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('keydown', onKeyDown);

  return () => {
    installed = false;
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('touchstart', onTouchStart);
    window.removeEventListener('keydown', onKeyDown);
    stopLoop();
    setScrollingClass(false);
  };
}
