import type { RefObject, SyntheticEvent } from 'react';
import devices15x from '../assets/hero/identity-devices@1.5x.webp';
import devices3x from '../assets/hero/identity-devices@3x.webp';
import laptop15x from '../assets/hero/identity-laptop@1.5x.webp';
import laptop3x from '../assets/hero/identity-laptop@3x.webp';

/**
 * The hero wall's "visual identity" scene: one brand-guidelines site shown on
 * a laptop, tablet and phone, standing on two white ledges with a PW box,
 * card and pen. Two pre-rendered pieces (see src/utils/identityScene.ts),
 * positioned by useIdentityScenePlacement. They fade in once placed and
 * loaded, and leave with the hero text on scroll.
 */

const LAPTOP_SRCSET = `${laptop15x} 630w, ${laptop3x} 1260w`;
const DEVICES_SRCSET = `${devices15x} 690w, ${devices3x} 1380w`;

// Each piece: a box placed by the hook (and faded with the hero text by the
// frame loop, on its own compositor layer) holding the image, which fades in
// once loaded.
const PIECE_BOX_CLASS = 'absolute left-0 top-0 invisible will-change-[opacity]';
const PIECE_IMG_CLASS =
  'block w-full h-full max-w-none select-none pointer-events-none opacity-0 transition-opacity duration-700 ease-out motion-reduce:transition-none';

function reveal(event: SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.style.opacity = '1';
}

interface IdentitySceneProps {
  laptopRef: RefObject<HTMLDivElement | null>;
  devicesRef: RefObject<HTMLDivElement | null>;
}

export default function IdentityScene({ laptopRef, devicesRef }: IdentitySceneProps) {
  return (
    <>
      <div ref={laptopRef} data-identity-piece="laptop" className={PIECE_BOX_CLASS}>
        <img
          data-srcset={LAPTOP_SRCSET}
          alt=""
          draggable={false}
          decoding="async"
          onLoad={reveal}
          className={PIECE_IMG_CLASS}
        />
      </div>
      <div ref={devicesRef} data-identity-piece="devices" className={PIECE_BOX_CLASS}>
        <img
          data-srcset={DEVICES_SRCSET}
          alt=""
          draggable={false}
          decoding="async"
          onLoad={reveal}
          className={PIECE_IMG_CLASS}
        />
      </div>
    </>
  );
}
