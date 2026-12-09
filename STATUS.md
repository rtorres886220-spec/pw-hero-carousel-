# Status — audit fixes with no visual change (2026-12-09)

Branch `claude/busy-bohr-yxfor6`. Locks: DECISIONS.md and DESIGN_SPEC.md do not exist in this repo, so none were loaded or touched. Earlier status reports are in git history.

Scope: fix every audit finding that can be fixed without changing how the site looks (visuals, image quality, fonts, font sizes, layout). Finding numbers refer to the 61-item audit.

## PROVEN

| Claim | Evidence |
| --- | --- |
| Typecheck and lint clean | `bun run typecheck`, `bun run lint`: exit 0 |
| Unit tests pass | `bun run test`: 16/16 (was 18; the 2 removed tests covered deleted dead code) |
| E2E: 9 of 10 pass | `bun run test:e2e`: 9 pass, 1 fail. The failure is finding 1 (header overlaps at 390px), a layout bug left alone because fixing it changes the layout |
| New e2e tests catch the fixed bugs | Tests added for: hidden stack cards not tabbable from the hero, inert background under dialogs, Back returns to the previous scroll position. The arrow-key test now checks that keys are left to the page on the hero |
| Real mouse clicks open every case study | The e2e test now uses real clicks instead of `dispatchEvent`; 3 repeated runs, 3/3 pass each time |
| No visible change | Playwright screenshots of 12 states (9 scroll stops, drawer, contact modal, prices) at 1440x900 and 390x844, before vs after: 17 identical; 5 differ by at most 3/255 on any channel (GPU rasterization noise); the 80% scroll stop differs in snap timing, as it did between two runs of the unchanged build |
| JS bundle 455.46 KB → 404.43 KB (gzip 144.82 → 129.22 KB) | `bun run build` output, before and after |

## Fixed

- **New bug found while testing:** a real click on the front stack card could open the card behind it. The cards share one plane in a 3D context, so hit-testing could pick a rear card while the mouse-tilt camera moved. Only the front card now takes pointer input (`FieldNotesCarousel.tsx`).
- 5: e2e `__name is not defined` (no-op `__name` injected into test pages).
- 7, 8, 47: arrow keys drive the stack only while it is in view; the e2e test now expects that.
- 9, 10: stack cards are not tab stops or exposed to screen readers while on the hero.
- 11: everything outside an open dialog is `inert` (`useDialogA11y.ts`).
- 12: Back/Forward between hero and prices returns to the saved scroll position (`App.tsx`).
- 22: wheel handler caches its scroller check during a glide (`smoothScroll.ts`).
- 23: `--sun` no longer updates twice per glide frame (`useSunScroll.ts`).
- 25: framer-motion loaded via `LazyMotion` + `m` (same animations, smaller bundle).
- 26, 37: removed StudioHero's duplicate `visibilitychange` listener and unused `pageHiddenRef`.
- 27: screen-reader live region announces the front project in the stack.
- 28: new-tab links say "(opens in a new tab)" to screen readers.
- 30: reduced-motion setting read synchronously on first render.
- 32: internal implementation plan moved from `public/` to `docs/`.
- 34: hashed file names replaced (`public/assets/showcase/*.html`, `public/assets/work/aura-studio.jpg`, `oc-detailing.jpg`).
- 35: deleted 2 screenshots, the Gemini image and `window-modes.webp` (all unreferenced).
- 36: removed dead lightbox math and its tests.
- 38, 39: removed the dead `referrerPolicy` branch and the `DARKROOM_DRAWER_PROJECTS` alias.
- 41: constants moved below the imports in `StudioHero.tsx`.
- 42: Node types limited to test files.
- 43: dev host/port now set only in `vite.config.ts`.
- 44: CI no longer builds twice.
- 45, 46: e2e waits on conditions instead of fixed timeouts; real clicks.
- 48: stale unit test name.
- 49, 50: README updated.
- 51: this file replaced.
- 59: gallery count computed from the project list (same text).

## UNPROVEN

- Back/Forward scroll restore and the live region were tested in headless Chromium only, not Safari/Firefox or a real screen reader.
- The front-card-only click rule means clicking the visible top strip of a card behind no longer opens that card. Nothing tested that interaction before.

## BLOCKED

- None.

## FAKE

- None added. Client and portfolio claims (finding 57) are still unverified.

## Still open (need a visual, content or config decision)

1, 2, 3, 4, 6, 13, 14, 15, 16, 17, 18, 19, 20, 21, 24, 29, 31, 33, 40, 52, 53, 54, 55, 56, 57, 58, 60, 61.

## Next action

Decide on the mobile header layout (findings 1–3). That one fix turns the e2e suite and CI green.
