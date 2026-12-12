# Showcase captures

The case-study drawer shows each project's own page, top to bottom, from tiled
captures in `public/assets/work/full/`, listed in `src/data/showcasePages.ts`.
Re-run these when a page in `public/assets/showcase/` (or the Osmolality site) changes.

1. Five local pages: start `npx vite --port 3000`, then
   `node scripts/showcase/capture-pages.cjs <dir>`
2. Osmolality (a pinned 3D scroll story, so six act frames instead of one long page):
   build its repo (`rtorres886220-spec/smart-bottle-`: `npm ci && npx vite build`), then
   `node scripts/showcase/capture-osmolality.cjs <smart-bottle-/dist> <dir>`
3. `python3 scripts/showcase/build-tiles.py <dir>` (needs Pillow) writes the tiles and the manifest.

`npm test` then checks every tile against the manifest (file present, exact size, slots add up).
