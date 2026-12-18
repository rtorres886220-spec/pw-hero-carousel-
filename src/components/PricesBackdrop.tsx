import CliffordTorus from './CliffordTorus';

/**
 * Prices page backdrop: the home hero's warm daylight wall, with the shadow of
 * a 4D Clifford torus (see CliffordTorus) turned into faint graphite lines on
 * it (inverted, toned and multiplied onto the wall, kept quiet so the tier
 * scenes stay clear). Pinned to the viewport so the wall and the shape stay put
 * while the tiers scroll.
 */
export default function PricesBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="prices-backdrop absolute inset-0 pointer-events-none z-0 overflow-hidden"
    >
      <div className="fixed inset-0 prices-wall" />
      <div className="fixed inset-0 prices-torus">
        <CliffordTorus />
      </div>
    </div>
  );
}
