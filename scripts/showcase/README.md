# Showcase captures

The case-study drawer shows each project's own page, top to bottom, from tiled
captures in `public/assets/work/full/`, listed in `src/data/showcasePages.ts`.
Re-run these when a page in `public/assets/showcase/` (or the Osmolality site) changes.

1. Five local pages: start `npx vite --port 3000`, then
   `node scripts/showcase/capture-pages.cjs <dir>`
2. Osmolality (a pinned 3D scroll story, so six act frames instead of one long page):
   build its repo (`rtorres886220-spec/smart-bottle-`: `npm ci && npx vite build`), then
   `node scripts/showcase/capture-osmolality.cjs <smart-bottle-/dist> <dir>`
3. The three scroll films (`ink/`, `fireworks-after-dark/`, `ink-scroll-scrubbed/`, each a folder
   with its frames): with the dev server from step 1 running,
   `node scripts/showcase/capture-films.cjs <dir>` takes six act frames per page plus its carousel poster.
4. `python3 scripts/showcase/build-tiles.py <dir>` (needs Pillow) writes the tiles, the film posters and the
   manifest. A page with no captures in `<dir>` keeps its current tiles, so you can re-capture one page alone.

`npm test` then checks every tile against the manifest (file present, exact size, slots add up).
