export function getScrollBehavior(): ScrollBehavior {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return 'auto';
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth';
}

// Mobile browsers tint their bars (and overscroll) with theme-color: it follows
// the page surface (cream daylight, black darkroom), and a full-screen overlay
// over it (the case-study drawer) while one is open.
let rootSurface = '';
let overlaySurface: string | null = null;

function syncThemeColor(): void {
  const next = overlaySurface ?? rootSurface;
  if (!next) return;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta && meta.content !== next) meta.content = next;
}

export function setRootSurfaceBackground(color: string): void {
  if (typeof document === 'undefined') return;
  document.documentElement.style.backgroundColor = color;
  document.body.style.backgroundColor = color;
  rootSurface = color;
  syncThemeColor();
}

/** Surface of the full-screen overlay that is open (null once it closes). */
export function setOverlaySurface(color: string | null): void {
  if (typeof document === 'undefined') return;
  overlaySurface = color;
  syncThemeColor();
}

/**
 * Reliably detects when the pointer leaves the browser viewport across engines
 * (window `pointerleave` does not fire consistently in all browsers).
 */
export function subscribeViewportPointerLeave(onLeave: () => void): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const handlePointerOut = (e: PointerEvent) => {
    if (e.relatedTarget === null) {
      onLeave();
    }
  };

  document.documentElement.addEventListener('mouseleave', onLeave, {
    passive: true,
  });
  window.addEventListener('pointerout', handlePointerOut, { passive: true });
  window.addEventListener('blur', onLeave);

  return () => {
    document.documentElement.removeEventListener('mouseleave', onLeave);
    window.removeEventListener('pointerout', handlePointerOut);
    window.removeEventListener('blur', onLeave);
  };
}
