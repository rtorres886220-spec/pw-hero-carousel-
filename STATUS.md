# Status — projects in the Field Notes carousel (2026-12-08)

Branch `claude/quirky-albattani-uorubx`. Locks: DECISIONS.md and DESIGN_SPEC.md do not exist in this repo, so none were loaded or touched. The earlier `#work` page and the hero-band swap from this session were both removed; the hero band shows its original 4 projects again.

## PROVEN

| Claim | Evidence |
| --- | --- |
| Typecheck and lint clean | `bun run typecheck`, `bun run lint`: exit 0 |
| E2E passes, including the new test | `bun run test:e2e`: 6/6. New test: for each of the 6 projects, scroll that card to the front, activate it, check the drawer title and showcase link, close with Escape |
| A real mouse click on the front card opens its case study | Playwright, 1440x900: click on the front card (Sidekick) opened the drawer "Sidekick", "06 / 06"; screenshot viewed |
| Depth-stack look unchanged | Screenshots of the stack at rest and mid-scroll show the same card shape, blur and scrim; the cards are the 16:10 posters |

## Changed

- `FIELD_NOTE_CARDS` (`src/data/studioData.ts`): the 7 picsum placeholder cards are replaced by the 6 projects from repo `PW` (Libra, Agentworks, Material, Osmolality, VidioAi, Sidekick). Window Modes stays as the front card. The cards are built from `WORK_PROJECTS`.
- Clicking a project card opens the existing case-study drawer (picture, description, details, "View showcase" button, Previous/Next across the six). Window Modes still opens the image lightbox.
- `FieldNotesCarousel.tsx`: new `onOpenProject` prop. `StudioHero.tsx`: opens the drawer from it; the drawer steps through whichever list the project belongs to.
- `CaseStudyDrawer.tsx`: year and location optional; optional "View showcase" pill and credits heading.
- Assets: 6 posters in `public/assets/work/*-poster.webp`; 5 showcase pages and fonts in `public/assets/aistudio/`.
- GALLERY modal's count now reads "6 Case Studies".

## UNPROVEN

- Each project has one picture (its poster) plus its showcase page. `PW` has no other images. Showcase pages were copied, not opened or audited.
- Window Modes was kept as the front card because it looks like real work, but it is not in `PW`. Say if it should go.
- Scroll order, going down: Window Modes, Libra, Agentworks, Material, Osmolality, VidioAi, Sidekick. Not tested on a touch device.
- Osmolality's link comes from `PW` and was not fetched. Year and location are left blank, not invented. Descriptions and client labels are copied as written and unverified.
- The 4 hero-band projects (GDI, Atelier reel, Marysabell, La Flou) are unchanged and not in `PW`.

## FAKE / BLOCKED

- The 7 picsum placeholders are gone from the carousel. No new fakes.

## Next action

Confirm Window Modes stays, and whether the hero band's 4 projects should also become these six.

---



# Status — audit fixes (2026-12-08)

Branch `claude/festive-mendel-ddq6dv`. Locks: DECISIONS.md and DESIGN_SPEC.md do not exist, so no locks were loaded or touched.

## PROVEN

Each item is backed by a command and its output, run on this branch.

| Claim | Evidence |
| --- | --- |
| Typecheck clean | `bun run typecheck`: exit 0 |
| Lint clean, including React hooks rules | `bun run lint` (oxlint, `--deny-warnings`): exit 0. A throwaway file with a missing dependency and a conditional hook was flagged as 2 errors |
| Unit tests pass | `bun run test`: 15/15 pass. Was 16; the `getNearestCardIndex` test was removed with the dead function |
| Browser regression tests pass | `bun run test:e2e`: 5/5 pass |
| The new e2e tests catch the original bugs | The same `e2e/regressions.test.ts`, run against commit `ebcc210`, fails 5/5. Scroll lock test: `expected: 0, actual: 800` |
| Lockfile fixed | `bun install --frozen-lockfile`: "no changes" (previously failed: "@types/express was removed") |
| First-load media plus fonts: 5.69 MB → 0.56 MB | Playwright byte count, desktop 1440×900, original vs new `vite preview` (JS/CSS excluded) |
| No Google Fonts request; same font files | Network log shows `/assets/*.woff2` only. Archivo is the same 90,104-byte file |
| No visual regressions in hero or prices (desktop and 390px mobile) | Side-by-side screenshots of original vs new; only intended changes differ (pricing buttons) |
| `chrome-paused` on header follows scroll and dialogs; typography overlay stays `pointer-events: none` | Playwright read at top / scrolled / back / modal |

## Fixed

- **Bugs**
  - Dialog scroll lock now locks `<html>` (`useDialogA11y.ts`).
  - Arrow keys with a modifier are ignored (`utils/keyboard.ts` and all 3 handlers).
  - Carousel React props no longer overwrite the per-frame state (`FieldNotesCarousel.tsx`).
  - The mobile menu closes at the `md` breakpoint (`StudioHeader.tsx`).
- **Accessibility**
  - Small secondary text raised to ink/70, at least 5.47:1 even on the darkest backdrop edge.
  - The lightbox's hidden buttons show a pill when focused.
  - One tab stop per hero project.
  - ArrowUp/ArrowDown now move the same way in the lightbox as in the carousel.
  - The drawer stops at the first and last project (it used to wrap), using `aria-disabled` so focus is kept.
- **Performance**
  - PNGs converted to WebP.
  - Video re-encoded without its audio track, with faststart and a poster frame (2.08 MB → 219 KB).
  - Fonts self-hosted.
- **Code quality**
  - A single popstate listener.
  - `chrome-paused` owned only by StudioHeader.
  - Typography overlay pointer-events no longer overridden.
- **Dead code removed**
  - AI Studio `metadata.json` and `.env.example`.
  - The vite copy-assets plugin, the `@` alias and HMR env flags.
  - `getNearestCardIndex` and the `data-active-index` sync.
  - Unused Matte3DText props.
  - ErrorBoundary's `setState` before a reload.
  - Type exports nothing imports.
- **Tooling**
  - Build tools moved to devDependencies.
  - oxlint config added.
  - CI workflow added.
  - README added.
  - Dev server now listens on localhost only.
- **SEO**
  - Favicon, `og:image` (1200×630, rendered from the real hero), canonical URL, robots.txt and sitemap.xml.
- **Content**
  - "London" removed from copy, since no London address is listed.
  - Window Modes tag changed to `DEC 07`, the screenshot's capture date.
  - A mailto call-to-action button on each pricing tier.

## UNPROVEN

- Address-bar resize fix (`StudioHero.tsx`, `ADDRESS_BAR_RESIZE_RATIO`): this sandbox can't reproduce a mobile browser's address bar. Needs a real phone test.
- Domain `https://promptworks.studio/` in canonical, `og:url`, `og:image`, robots.txt and sitemap.xml is an assumption taken from the contact email's domain.
- CI workflow has not run yet. It runs on the first push to GitHub.
- Studio claims (founding year, roster counts, addresses) and the four client case studies are still unverified.

## BLOCKED

- picsum.photos can't be reached from this sandbox, so the 7 Field Notes photos can't be downloaded and self-hosted here. A machine with normal internet access can.

## FAKE

- The 7 picsum.photos Field Notes images are stock placeholders. They are labeled with a comment in `src/data/studioData.ts`.

## Next action

Confirm whether the studio claims and clients are real, and confirm the domain. Then replace the placeholder photos.

---

# STATUS — scroll responsiveness

Locks: DECISIONS.md / DESIGN_SPEC.md not present — locks not loaded. None touched.

## Cause (code-read, mechanism UNPROVEN on real hardware)
- Native wheel scroll is compositor-driven and ramps on Chrome's own curve; hero/deck visuals are
  written from the main thread afterwards (`StudioHero.tsx` scroll listener -> rAF). Scroll and pixels
  were never produced in the same tick.
- Snaps used browser `scrollTo({behavior:'smooth'})`, a second animation fighting the wheel.
- Full-viewport `mix-blend-multiply` backdrop + always-running sway animations compete for frames
  (ablation, headless software GL: `noBackdrop` p95 83ms -> 33ms).

## Change
- `src/utils/smoothScroll.ts`: wheel moves a target; one rAF loop eases scroll (time-based exp, ~62ms
  constant) and calls the renderer in the same tick. Touch/scrollbar/modal/nested scrollers stay native.
- `StudioHero.tsx`, `App.tsx`: all programmatic scrolls go through it; renderer subscribes per frame.
- `index.css`: ambient animations pause while `.is-scrolling`.

## PROVEN (scratchpad scripts, headless Chromium 1440x900)
- `tsc --noEmit` clean; `npm test` 0 fail.
- 40x100px wheel -> scrollY 4000 exactly; reverse wheel -300 -> 3700; Home -> 0.
- Rendered darkroom opacity == f(scrollY) on every sampled frame (0 mismatches / 40).
## UNPROVEN
- That it *feels* instant on a real mouse/trackpad (headless wheel is synchronous, so the old
  compositor lag cannot reproduce). Frame-time gain: none measured (software rendering, p95 unchanged).
- Trackpad feel (inertia + 62ms ease), touch, Safari/Firefox.
## Next
- Open on a real device; if too floaty raise EASE_RATE (16 -> 22) in smoothScroll.ts.
