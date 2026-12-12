const HEADLINE_TYPE_CLASS =
  'display-hero-mona leading-[0.82] tracking-[-0.035em] uppercase';

interface HeroHeadlineProps {
  fontSizePx: number;
}

/**
 * Flat hero headline (no extrusion). It keeps a soft cast shadow that
 * follows the window sun, so the type still sits in the room's light.
 */
export default function HeroHeadline({ fontSizePx }: HeroHeadlineProps) {
  return (
    <div
      className="hero-headline shrink-0 -ml-[0.03em]"
      style={{ fontSize: `${fontSizePx}px` }}
    >
      <h1 className={`hero-headline-face ${HEADLINE_TYPE_CLASS}`}>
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
      </h1>
    </div>
  );
}
