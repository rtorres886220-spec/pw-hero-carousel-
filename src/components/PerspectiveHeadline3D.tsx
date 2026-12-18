import type { ReactNode } from 'react';

/**
 * Hero headline as dimensional satin-black steel letters standing off the
 * sunlit wall. Four stacked copies of the same text:
 *   face    - brushed steel (grain + per-line sheen), the real <h1>
 *   rim     - thin highlight peeking out on the sun side (upper right)
 *   extrude - the letter returns, 18 sub-pixel slices toward the viewer's
 *             vanishing point (down/right), lit near the face, occluded at
 *             the wall
 *   cast    - contact + sun shadow on the wall, shifted by --sun-x/--sun-y
 * Weight 320 with -0.04em tracking keeps every line the same width as the
 * old 250 / -0.035em headline, so the hero layout does not move.
 */

const HEADLINE_TYPE_CLASS =
  'display-hero-mona hero-3d-type leading-[0.82] tracking-[-0.04em] uppercase';

function HeroHeadlineMarkup() {
  return (
    <>
      <span className="block whitespace-nowrap">WEB</span>
      <span className="block whitespace-nowrap pl-[0.5em]">
        <span className="inline-block" data-headline-word="design">
          DESIGN
        </span>{' '}
        <span className="inline-block" data-headline-word="ampersand">
          &amp;
        </span>
      </span>
      <span className="block whitespace-nowrap pl-[1.0em]">
        <span className="inline-block" data-headline-word="development">
          DEVELOPMENT
        </span>
      </span>
    </>
  );
}

interface PerspectiveHeadline3DProps {
  fontSizePx: number;
}

/**
 * The four steel layers around one piece of text, the face being the real
 * <h1>. Also used for the prices page title.
 */
export function SteelHeadingLayers({
  typeClass,
  children,
}: {
  typeClass: string;
  children: ReactNode;
}) {
  return (
    <div className="hero-3d-stage">
      <div aria-hidden="true" className={`hero-3d-layer hero-3d-extrude ${typeClass}`}>
        {children}
      </div>
      <div aria-hidden="true" className={`hero-3d-layer hero-3d-rim ${typeClass}`}>
        {children}
      </div>
      <h1 className={`hero-3d-face ${typeClass}`}>{children}</h1>
      {/* Last layer: the sun-driven cast shadow (e2e reads its first shadow) */}
      <div aria-hidden="true" className={`hero-3d-layer hero-3d-cast ${typeClass}`}>
        {children}
      </div>
    </div>
  );
}

export default function PerspectiveHeadline3D({
  fontSizePx,
}: PerspectiveHeadline3DProps) {
  return (
    <div
      className="hero-3d shrink-0 -ml-[0.03em]"
      style={{ fontSize: `${fontSizePx}px` }}
    >
      <SteelHeadingLayers typeClass={HEADLINE_TYPE_CLASS}>
        <HeroHeadlineMarkup />
      </SteelHeadingLayers>
    </div>
  );
}
