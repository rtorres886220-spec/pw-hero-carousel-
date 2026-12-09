import type { CSSProperties } from 'react';

const EXTRUSION_LAYERS = [
  { i: 1, color: '#3A3028' },
  { i: 2, color: '#372D26' },
  { i: 3, color: '#342B24' },
  { i: 4, color: '#312822' },
  { i: 5, color: '#2E2620' },
  { i: 6, color: '#2A231D' },
  { i: 7, color: '#26201A' },
  { i: 8, color: '#221C17' },
] as const;

const HEADLINE_TYPE_CLASS =
  'display-hero-mona leading-[0.82] tracking-[-0.035em] uppercase';

function HeroHeadlineMarkup() {
  return (
    <>
      <span className="block whitespace-nowrap">WEB</span>
      <span className="block whitespace-nowrap pl-[1.12em]">
        <span className="inline-block" data-headline-word="design">
          DESIGN
        </span>
      </span>
      <span className="block whitespace-nowrap pl-[1.12em]">
        <span className="relative inline-block">
          <span
            className="absolute right-full top-0 pr-[0.22em] whitespace-nowrap"
            data-headline-word="ampersand"
          >
            &amp;{' '}
          </span>
          <span className="inline-block" data-headline-word="development">
            DEVELOPMENT
          </span>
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
  return (
    <div
      className="hero-3d shrink-0 -ml-[0.03em]"
      style={{ fontSize: `${fontSizePx}px` }}
    >
      <div className="hero-3d-stage">
        <h1 className={`hero-3d-face ${HEADLINE_TYPE_CLASS}`}>
          <HeroHeadlineMarkup />
        </h1>
        {EXTRUSION_LAYERS.map(({ i, color }) => (
          <div
            key={i}
            aria-hidden="true"
            className={`hero-3d-layer ${HEADLINE_TYPE_CLASS}`}
            style={
              {
                '--i': i,
                '--c': color,
                ...(i === 8
                  ? {
                      textShadow:
                        'calc(-0.05em + var(--sun-x, 0px)) calc(0.09em + var(--sun-y, 0px)) 0.16em rgba(70, 45, 20, 0.35)',
                    }
                  : null),
              } as CSSProperties
            }
          >
            <HeroHeadlineMarkup />
          </div>
        ))}
      </div>
    </div>
  );
}
