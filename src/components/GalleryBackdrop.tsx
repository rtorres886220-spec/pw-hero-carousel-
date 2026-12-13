import CliffordTorus from './CliffordTorus';

/**
 * Prices page backdrop: pure black with the shadow of a 4D Clifford torus drawn
 * in glowing threads (see CliffordTorus). Pinned to the viewport so the shape
 * stays put while the tiers scroll.
 */
export default function GalleryBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="gallery-backdrop absolute inset-0 pointer-events-none z-0 overflow-hidden bg-darkroom"
    >
      <div className="fixed inset-0">
        <CliffordTorus />
      </div>
    </div>
  );
}
