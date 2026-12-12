import galleryDesktop from '../assets/prices/gallery-desktop.webp';
import galleryPhone from '../assets/prices/gallery-phone.webp';

/**
 * Prices page backdrop: a rendered gallery in a black room. A concrete
 * monolith stands corner-on with light washing the wall behind it; its near
 * edge lines up with the divider between the second and third tiers. Glass
 * screens step back on the right, a low plinth leaks light on the left.
 *
 * The plate is pinned to the viewport so the room stays put while the tiers
 * scroll over it. On load the lights come up out of black.
 */
export default function GalleryBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="gallery-backdrop absolute inset-0 pointer-events-none z-0 overflow-hidden bg-darkroom"
    >
      <div className="fixed inset-0">
        <picture>
          <source media="(max-aspect-ratio: 4/5)" srcSet={galleryPhone} />
          <img
            src={galleryDesktop}
            alt=""
            decoding="async"
            fetchPriority="high"
            draggable={false}
            className="gallery-plate absolute inset-0 w-full h-full object-cover"
          />
        </picture>
        <div className="gallery-grain absolute inset-0" />
      </div>
    </div>
  );
}
