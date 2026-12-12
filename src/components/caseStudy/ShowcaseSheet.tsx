import { useSyncExternalStore } from 'react';
import type { ShowcasePage } from '../../data/showcasePages';

// Below Tailwind's sm breakpoint the phone capture reads at near 1:1; above it
// the desktop capture does.
const PHONE_QUERY = '(max-width: 639px)';
const PHONE_SHEET_MAX_W = 430;
const DESKTOP_SHEET_MAX_W = 1440;

function subscribe(onChange: () => void) {
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

const isPhoneWidth = () => window.matchMedia(PHONE_QUERY).matches;

export const SHOWCASE_SHEET_TEST_ID = 'showcase-sheet';

/**
 * The project's own page, top to bottom, as one continuous sheet laid on the
 * studio paper. Tiles are slot-sized boxes with the image pinned to the top,
 * so each file's few overlap rows sit under the next tile instead of a seam.
 */
export default function ShowcaseSheet({
  page,
  title,
}: {
  page: ShowcasePage;
  title: string;
}) {
  const isPhone = useSyncExternalStore(subscribe, isPhoneWidth, () => false);
  const capture = isPhone ? page.phone : page.desktop;

  return (
    <figure className="w-full m-0">
      <figcaption
        className="mx-auto mb-3 flex items-baseline justify-between gap-4 font-mono text-[11px] font-light tracking-[0.07em] uppercase text-ink/75"
        style={{ maxWidth: isPhone ? PHONE_SHEET_MAX_W : DESKTOP_SHEET_MAX_W }}
      >
        <span>{page.caption ?? 'The full page'}</span>
        <span className="tabular-nums whitespace-nowrap text-ink/60">
          {isPhone
            ? 'Phone · 390 px'
            : `Desktop · 1440 px${page.frames ? ` · ${page.frames} frames` : ''}`}
        </span>
      </figcaption>
      <div
        data-testid={SHOWCASE_SHEET_TEST_ID}
        className="showcase-sheet portfolio-card-shadow mx-auto"
        style={{
          maxWidth: isPhone ? PHONE_SHEET_MAX_W : DESKTOP_SHEET_MAX_W,
          background: capture.background,
        }}
      >
        {capture.tiles.map((tile, i) => (
          <div
            key={tile.src}
            className="relative"
            style={{ aspectRatio: `${capture.width} / ${tile.height}` }}
          >
            <img
              src={tile.src}
              width={capture.width}
              height={tile.fileHeight}
              alt={i === 0 ? `${title}: the full page, top to bottom` : ''}
              loading={i === 0 ? 'eager' : 'lazy'}
              decoding="async"
              draggable={false}
              className="absolute inset-x-0 top-0 block w-full h-auto select-none"
            />
          </div>
        ))}
        <span aria-hidden="true" className="showcase-sheet-rim" />
      </div>
    </figure>
  );
}
