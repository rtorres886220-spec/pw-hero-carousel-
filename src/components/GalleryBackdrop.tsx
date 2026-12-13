import { useRef } from 'react';
import wavesDesktop from '../assets/prices/waves-desktop.webp';
import wavesPhone from '../assets/prices/waves-phone.webp';
import WaveLights from './WaveLights';

/**
 * Prices page backdrop: layered sheets of black lacquer with rolled, rounded
 * edges, rendered under a studio of large softboxes, so every crest carries a
 * crisp, graded reflection. Rows of small lamps are set into the sheets; the
 * plate shows them switched off and WaveLights turns them on in slow waves that
 * roll along each sheet. No haze, no grain.
 *
 * The plate is pinned to the viewport so the waves stay put while the tiers
 * scroll over them. On load the plate comes up out of black, then the lamps.
 */
export default function GalleryBackdrop() {
  const plateRef = useRef<HTMLImageElement>(null);
  return (
    <div
      aria-hidden="true"
      className="gallery-backdrop absolute inset-0 pointer-events-none z-0 overflow-hidden bg-darkroom"
    >
      <div className="fixed inset-0">
        <picture>
          <source media="(max-aspect-ratio: 4/5)" srcSet={wavesPhone} />
          <img
            ref={plateRef}
            src={wavesDesktop}
            alt=""
            decoding="async"
            fetchPriority="high"
            draggable={false}
            className="gallery-plate absolute inset-0 w-full h-full object-cover"
          />
        </picture>
        <WaveLights plateRef={plateRef} />
      </div>
    </div>
  );
}
