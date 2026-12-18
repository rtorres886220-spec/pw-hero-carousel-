import launch15x from '../assets/tiers/tier-launch@1.5x.webp';
import launch3x from '../assets/tiers/tier-launch@3x.webp';
import full15x from '../assets/tiers/tier-full@1.5x.webp';
import full3x from '../assets/tiers/tier-full@3x.webp';
import custom15x from '../assets/tiers/tier-custom@1.5x.webp';
import custom3x from '../assets/tiers/tier-custom@3x.webp';

/**
 * What each price tier gets you, as a small white scene on a wall ledge,
 * pre-rendered with the home hero's identity-scene renderer (same material,
 * light and camera; see scripts/hero-scene/tier-scenes.js). The scenes grow
 * from tier to tier: a one-page site and a phone; a laptop with the home page
 * pulled apart into its sections; a dashboard, an app and a 3D piece.
 * Decorative: the tier's own text says the same thing.
 */
const TIER_SCENES: Record<string, { src: string; srcSet: string }> = {
  'launch-special': { src: launch15x, srcSet: `${launch15x} 600w, ${launch3x} 1200w` },
  'studio-website': { src: full15x, srcSet: `${full15x} 600w, ${full3x} 1200w` },
  'custom-flagship': { src: custom15x, srcSet: `${custom15x} 600w, ${custom3x} 1200w` },
};

export default function TierScene({ tierId }: { tierId: string }) {
  const scene = TIER_SCENES[tierId];
  if (!scene) return null;
  return (
    <div aria-hidden="true" className="tier-scene">
      <img
        src={scene.src}
        srcSet={scene.srcSet}
        sizes="(min-width: 900px) 420px, 100vw"
        alt=""
        draggable={false}
        decoding="async"
      />
    </div>
  );
}
