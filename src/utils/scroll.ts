export function getScrollBehavior(): ScrollBehavior {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return 'auto';
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth';
}

export function setRootSurfaceBackground(color: string): void {
  if (typeof document === 'undefined') return;
  document.documentElement.style.backgroundColor = color;
  document.body.style.backgroundColor = color;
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
