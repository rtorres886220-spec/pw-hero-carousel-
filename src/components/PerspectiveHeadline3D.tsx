const HEADLINE_TYPE_CLASS =
  'display-hero-mona leading-[0.82] tracking-[-0.035em] uppercase';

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

export default function PerspectiveHeadline3D({
  fontSizePx,
}: PerspectiveHeadline3DProps) {
  // Flat type on the wall, lit by the same window: one soft sun-cast shadow
  // (it follows --sun-x / --sun-y like the cards'), no extrusion.
  return (
    <div
      className="hero-headline shrink-0 -ml-[0.03em]"
      style={{ fontSize: `${fontSizePx}px` }}
    >
      <h1 className={`hero-headline-face ${HEADLINE_TYPE_CLASS}`}>
        <HeroHeadlineMarkup />
      </h1>
    </div>
  );
}
