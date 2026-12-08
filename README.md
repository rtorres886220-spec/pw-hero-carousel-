# Promptworks Studio

Single-page studio site: a scroll-driven 3D hero that flies into a "Field Notes"
depth-stack carousel, plus a pricing view at `#prices`.

Stack: React 19, Vite 8, Tailwind CSS 4, framer-motion, TypeScript. Fonts are
self-hosted through Fontsource (no third-party font requests).

## Run it

```bash
bun install
bun run dev        # http://localhost:3000
```

## Scripts

| Script | What it does |
| --- | --- |
| `dev` | Vite dev server on port 3000 (localhost only) |
| `build` / `preview` | Production build into `dist/`, and a local server for it |
| `typecheck` | `tsc --noEmit` |
| `lint` | oxlint, including React hooks rules; warnings fail the run |
| `test` | Unit tests for the scroll and carousel math (`src/utils/carouselMath.test.ts`) |
| `test:e2e` | Builds, then runs browser regression tests in `e2e/` with Playwright (Chromium) |

CI (`.github/workflows/ci.yml`) runs all of these on every push and pull request.

## Layout

- `src/components/StudioHero.tsx`: sticky 3D stage. One rAF loop maps native scroll to the hero → darkroom → carousel timeline.
- `src/components/FieldNotesCarousel.tsx` + `src/hooks/useDepthStackCarousel.ts`: depth-stack cards, drag, wheel and keyboard.
- `src/utils/carouselMath.ts`: pure layout and timeline math (unit-tested).
- `src/hooks/useDialogA11y.ts`: shared dialog focus trap, Escape and scroll lock.
- `src/data/studioData.ts`: all copy, projects, pricing tiers and nav content.

## Before launch

- The seven Field Notes photos are picsum.photos stock placeholders. Replace them with self-hosted images.
- `index.html`, `public/robots.txt` and `public/sitemap.xml` assume the site lives at `https://promptworks.studio/`. Change that if the domain is different.
