import { useRef } from 'react';
import WaveLights from './WaveLights';

/**
 * Prices page backdrop: pure black with the rows of lamps from the wave render,
 * switched on in slow rolling waves by WaveLights. The grey wave plate itself is
 * not shown. Pinned to the viewport so the lights stay put while the tiers scroll.
 */
export default function GalleryBackdrop() {
  const plateRef = useRef<HTMLImageElement>(null);
  return (
    <div
      aria-hidden="true"
      className="gallery-backdrop absolute inset-0 pointer-events-none z-0 overflow-hidden bg-darkroom"
    >
      <div className="fixed inset-0">
        <WaveLights plateRef={plateRef} />
      </div>
    </div>
  );
}
