## Round 38: full audit: one ink, popups on the wall's paper, hero text clear of the stack on short screens, smoother scrolling (branch claude/epic-fermat-x4a1k0)
- Owner asked for a full audit of every page, section and popup: tones to the latest version, the carousel stays black, popups on the newest tones, fonts up to date, outdated inconsistencies fixed, and the best responsiveness and smoothest scrolling on desktop and mobile without losing quality; then a PR once verified.
- Tones:
  - Ink: `--color-ink` #111111 -> #161514, the steel headline's face colour and the prices page's `--ink`, so all text, rules and buttons share one ink.
  - Popups (Studio, Services, Gallery, Contact): new `.paper-sheet` (src/index.css), a sheet of the hero wall's paper (the wall's keylight gradient at panel scale, a hairline in the prices rule tone, a soft neutral shadow) instead of flat daylight with `shadow-2xl`.
  - Case-study drawer: French-window shadows removed; it now uses the hero wall (keylight, daylight shaft, grain). This reverses Round 35's "the drawer keeps its window shadows", per this request. The window canvas code is deleted from `SunlitStudioBackdrop.tsx` (about 230 lines).
  - Stack and card floor shadow: warm brown (70 45 20) -> the wall's neutral grey (74 71 67), matching Round 30's headline shadow.
  - Browser UI colour (`theme-color`): follows the page now: black in the darkroom (it stayed cream over the black page before), daylight while the drawer is open (`setOverlaySurface` in src/utils/scroll.ts).
  - VidioAi poster: rows 662-767 (a light strip from the next section of the captured page) painted with the hero's flat dark rgb(15,15,15); WebP q95, 46,608 bytes (was 37,606); unchanged rows match the old file within 6/255 (PSNR 55 dB).
  - Error screen: on the wall's keylight, title in the Mona Sans display style. Darkroom stays #000.
- Type:
  - Hero "$150": Mona Sans 250 -> Geist 200 with a Geist 300 "$" on the cap line, the price face the owner approved on the prices page (shared `.price-figure, .hero-price` rule). PROVEN (price-check.cjs, 21 sizes, base vs final build): price box height identical at all 21; the devices piece beside it grows where "$150" got narrower (1024x768 and 1024x1366 +0.9%, 834x1194 +3.3%, 820x1180 +3.4%, 768x1024 +4.3%, 414x896 +0.3%), is identical at 12 sizes, and is hidden in both builds at 844x390, 667x375 and 320x568.
  - Removed dead code: `--font-serif`, `@keyframes prism-orbit`, `.window-shadow-*` rules, the `--dusk` variable and `computeDuskTransition`'s `dusk` field.
- Responsiveness:
  - Short, wide screens (phones held sideways, small windows): the hero headline, offer and wordmark were hidden or half faded at rest, because the headline sat on the stack's rising rear cards and the clearance fade hid it. The text row now rises toward the header just enough to clear the stack and the strip by 14px, and scales down only where there is no room left (600-640px wide at 260-360px tall). Sizes with room are untouched. New pure math in src/utils/carouselMath.ts: `computeDepthStackRestBoxes`, `computeHeroTextStackLift`, `nextHeroTextFit`, `scaleHeroTextMetrics`; StudioHero measures the row, refits on resize, font loads and row size changes, and invalidates the frame key when the text moves.
  - Case-study drawer at 320px wide: the header no longer forces a sideways scroll (tighter gap below 360px, "[ESC]" hidden).
- Scrolling:
  - Darkroom deck: it asked "is the darkroom settled?" once per card per frame, and each answer read `window.scrollY` after the frame's style writes, forcing a style recalc each time. Now it asks once per frame, answered from the frame's own scroll value.
  - Sun hook: no writes to the removed window layers; native scroll position is taken from the scroll event, not read in the frame.
- PROVEN (npm, local, final code): `npm run typecheck` exit 0; `npm run lint` exit 0; `npm test` 53 pass 0 fail (4 new: resting stack outline matches the entry transform, lift, fit, fitted metrics); `npm run test:e2e` 26 pass 0 fail, exit 0.
- PROVEN (Playwright, Chromium with SwiftShader, production builds: base = ca4482c, final = this commit; scratchpad scripts audit.cjs, sweep.cjs, landgrid.cjs, scrollbar.cjs):
  - audit.cjs, 37 states (desktop and phone: hero, darkroom, closing, drawer, all popups, prices): every colour change is the ink token or the popup sheet; the only font change is the hero "$150"; html/body stay rgb(0,0,0) through the darkroom; only Geist Variable and Mona Sans Variable load; 0 page or console errors.
  - sweep.cjs, 90 states (18 sizes x home, contact, drawer, prices, errors): 0 issues (base: 1, the 320x568 drawer scrolling sideways).
  - landgrid.cjs, 80 short sizes (600-844 wide x 260-430 tall): hero text fully shown at 80/80 (base: 34/80; 25 hidden, 21 partly faded). Text boxes and type sizes identical to base at 1440x900, 1024x620 and 844x390.
  - scrollbar.cjs, classic 15px scrollbar shown: text fully shown at 700x400, 667x375, 640x360, 812x430 and 1440x900 (base: hidden at the first three, 0.54 at 812x430).
- PROVEN (perf.cjs, CDP metrics, single runs, base vs final in the same session; desktop CPU x4, phone CPU x6, software GPU):
  - Desktop home scroll down: style recalcs 2683 -> 1164, forced layout 566.9 -> 179.5 ms, frames over 50 ms 76 -> 54. Scroll up: recalcs 1019 -> 468, forced layout 231.6 -> 89.6 ms.
  - Drawer scroll: desktop frames over 20 ms 110 -> 0, p95 66.7 -> 16.7 ms, long animation frames 16 -> 0; phone frames over 20 ms 51 -> 0, CPU task time 13001 -> 7673 ms.
  - Phone home scroll down: frames over 20 ms 40 -> 18, 0 long animation frames.
  - Desktop home p50 stays 33.3 ms in both builds (software GPU bound). Prices page unchanged (WebGL torus under SwiftShader).
- UNPROVEN: Safari and Firefox; real phones and GPUs (all numbers use SwiftShader); the owner's eye on the popup sheet, the drawer without window shadows and the "$150" face in the hero.
- Not changed on purpose: the prices torus and the closing rings (approved; the rings already pause during scroll); `measureTextCardGap`'s per-frame cost on phones.
- Not fixed (pre-existing): at 568x320 (iPhone SE first generation held sideways) the hero uses the stacked phone layout, so the offer runs below the screen. The phone layout is chosen by width in several places (CSS deck width included); left for an owner call.
- FAKE: none.
- Locks: not loaded (no DECISIONS.md / DESIGN_SPEC.md). Kept the e2e locks (card sizes, hero hierarchy).
- PR: https://github.com/rtorres886220-spec/pw-hero-carousel-/pull/34 into `main` (also carries Round 37's commit ca4482c).
- PROVEN (commit 1a9566d): Cloudflare Pages check "Deploy successful!"; previews https://aee4ef7a.pw-hero-carousel.pages.dev and https://claude-epic-fermat-x4a1k0.pw-hero-carousel.pages.dev.
- UNPROVEN: GitHub Actions `CI` / `check` for 1a9566d was still running when this was written.
- BLOCKED: opening the pages.dev previews from this session (the network policy does not allow that host); open them from any browser or phone.
- Next: owner reviews the preview on a laptop and a phone (popups, drawer, "$150", a phone held sideways), then merges PR #34 or asks for changes.

## Round 37: wall removed from the four hero strip side cards, with gaps between them (branch claude/epic-fermat-x4a1k0)
- Owner asked for the wall behind the four side cards (PromptWorks Studio, Terra Studio, Aura Studio, OC Detailing) to go, so each shows only the website. Approved from preview screenshots, with gaps between cards ("Apply with gap").
- Images: the wall was part of the four images. `public/assets/work/{promptworks-flagship,terra-studio,aura-studio,oc-detailing}.webp` are now cropped to the website panel and fitted to 16:9 by a 2-3% horizontal squeeze (a strict 16:9 crop clipped the "AURA STUDIO" and "OC DETAILING" edges). New sizes: 1769x995, 1769x995, 1040x585, 1047x589. The PromptWorks and Terra images are also the case-study drawer images, which now show only the website too.
- Gaps: `computeHeroWingCardTransform` (src/utils/carouselMath.ts) takes the strip's card count. In the 5-card strip the +/-1 cards move half the centre gap inward (`HERO_WING_GAP_RATIO` = 2.25% of card width), so every gap matches: 6px at 1440x900, 5px at 1024x768, 8px at 1920x1080. Card size and the strip's outer edges are unchanged. 3-card strips (phones, tablets) are unchanged. StudioHero passes the count at both call sites.
- First try widened the strip and shrank the cards 2%; the e2e lock "hero strip cards keep their approved size at rest" (owner's call 2026-12-12) failed, so it was replaced by the version above.
- PROVEN (npm, local): `npm run typecheck` exit 0; `npm run lint` exit 0; `npm test` 49 pass 0 fail (1 new: equal gaps in the 5-card strip; the old flush test now covers the 3-card strip); `npm run test:e2e` 26 pass 0 fail, exit 0.
- PROVEN (Playwright, Chromium, dev server): card face rects at rest at 1440x900, 1920x1080, 1280x720, 1024x768 and 390x844: all bottoms equal, strip inside its 14px margin, neighbour gaps as above. Screenshots at rest, mid-scroll (cards part as before) and the case-study drawer checked by eye.
- UNPROVEN: Safari and Firefox; real phones; the owner's own screens.
- Left as is: window-light streaks painted on the PromptWorks and Aura websites themselves (part of the site image, not the wall).
- Locks: not loaded (no DECISIONS.md / DESIGN_SPEC.md). Touched no lock; kept the e2e card-size lock.
- Next: owner checks the strip on real screens.

## Round 36: Prices page on the daylight wall, with a 3D scene per tier (branch claude/zen-carson-3g0xdc, not merged)
- Owner rejected the first Round 36 build (night-steel title and one glass price ledger, commit 5a5c40a) as cheap and plastic, then Bodoni price figures and a Bodoni title in screenshot rounds. Approved from screenshots: the hero's daylight wall, the hero headline's satin steel for the title, Geist 200 figures, three open columns, and a 3D scene above each tier ("Build with scenes").
- Wall: the hero wall's gradients; the 4D torus is kept, turned into faint graphite lines (inverted, toned, multiplied) at opacity 0.3 so the scenes stay clear (`PricesBackdrop.tsx`, `.prices-wall`, `.prices-torus`).
- Title: "STUDIO PRICES" in the home headline's four steel layers, now shared as `SteelHeadingLayers` in `PerspectiveHeadline3D.tsx` (hero markup unchanged); one line from 640px, stacked on phones.
- Prices: Geist 200, `$` at 0.46em on the cap line, "By Quote" in the same face and size. Tiers: three columns split by hairlines, no boxes; header and buttons in their daylight tone.
- Tier scenes (`TierScene.tsx`, `src/assets/tiers/`): pre-rendered with the hero's identity-scene renderer, one ledge, camera and window for all three. Launch Special: a standing one-page site and a phone. Full Website: a laptop with the home page pulled apart into five floating sections. Fully Custom: a dashboard monitor, an app phone and a white torus knot. Same width in every column so the ledges line up; ledge front corner on the text edge.
- Renderer (`scripts/hero-scene/`): `lib.js` gets a `registerSite` hook and exports its drawing helpers; new `tiers.js` and `tier-scenes.js`; `encode.py` takes `hero|tiers`; README covers both.
- Removed: the night-steel and ledger markup and CSS from 5a5c40a. Wording unchanged.
- PROVEN (npm, local): `npm run typecheck` exit 0; `npm run lint` exit 0; `npm test` 48 pass 0 fail; `npm run test:e2e` 26 pass 0 fail, exit 0.
- PROVEN: `bun install --frozen-lockfile` (bun 1.4.4) succeeds with this commit's `package.json` and `bun.lock`, both unchanged.
- PROVEN (renders): the repo renderer reproduces the approved prototype's three tier renders exactly (max pixel difference 0). After the `lib.js` change, re-rendering the hero scene gives the committed `src/assets/hero/*.webp` byte for byte (4 files).
- PROVEN (Playwright, Chromium with SwiftShader, 360x780, 390x844, 768x1024, 1024x768, 1280x800, 1440x900, 1920x1080): no sideways scroll; at 900px and wider the three scenes have the same width and top; every scene stays inside its column; all images load; no console errors. Scroll height: 1052 at 1024x768, 1076 at 1280x800, 1118 at 1440x900, 1197 at 1920x1080. The page now scrolls on laptops; the buttons sit below the first screen.
- PROVEN (build output): the tier images are about 16 + 31 + 22 kB at 1.5x and 37 + 64 + 50 kB at 3x.
- PROVEN (CI, commit 1a7f6b0): GitHub Actions `CI` / `check` success (https://github.com/rtorres886220-spec/pw-hero-carousel-/actions/runs/50243814156); Cloudflare Pages check success. Previews: https://5c039e02.pw-hero-carousel.pages.dev and https://claude-zen-carson-3g0xdc.pw-hero-carousel.pages.dev.
- BLOCKED: opening the Cloudflare preview from this session (the network policy refuses the pages.dev host); open it from any browser or phone.
- UNPROVEN: Safari and Firefox (`background-clip: text` steel, `cqw` units, CSS filter and multiply over the WebGL torus); real phones and GPUs (all shots used SwiftShader); cost of the filtered full-screen torus on low-end phones.
- FAKE: the "Hearth" bakery on the tier screens is a made-up placeholder client (noted in `scripts/hero-scene/tiers.js` and its README).
- Locks: not loaded (no DECISIONS.md / DESIGN_SPEC.md).
- PR: https://github.com/rtorres886220-spec/pw-hero-carousel-/pull/33 (opened from the Claude Code UI), into `main`.
- Next: owner checks the preview on real screens (Safari and a phone), then merges PR #33 or asks for changes.

## Round 35: identity scene replaces the window shadows on the home hero (branch claude/amazing-fermat-bfvftm)
- Built from the approved "Devices" concept (with ledges). Two pieces on the hero wall: a laptop with a PW box on a short white ledge (right of "WEB", above "DESIGN &"), and a tablet, phone, card and pen on a second ledge that runs off the right edge (right of "LAUNCH SPECIAL $150", above the offer text). All three screens show one brand-guidelines page laid out for desktop, tablet and phone. The French-window shadow layers are gone from the hero only; the case-study drawer keeps them.
- How it fits every size: `src/utils/identityScene.ts` (pure placement math) + `src/hooks/useIdentityScenePlacement.ts` (measures the header, headline lines and offer at rest, re-runs on resize, layout and font changes). Each piece keeps its approved spot and distances at 1440x900, scales with the type, keeps at least 20px clear beside and 16px under the text at smaller sizes, and hides below 0.4x. Phones show only the devices piece (beside $150). On scroll the scene fades out with the hero text, so the rising card stack never passes over it.
- Files: `src/components/IdentityScene.tsx` (new), `src/components/SunlitStudioBackdrop.tsx` (`windowShadows` prop, children; window bitmaps are only built when shown), `src/components/StudioHero.tsx`, `src/assets/hero/identity-{laptop,devices}@{1.5x,3x}.webp` (17-39 KB each; one file per piece loads, picked by displayed size), `scripts/hero-scene/` (three.js renderer + encode script + README), tests.
- PROVEN (bun 1.4.4): `bun run typecheck` exit 0; `bun run lint` exit 0; `bun run test` 48 pass 0 fail (7 new in src/utils/identityScene.test.ts); `bun run test:e2e` 26 pass 0 fail exit 0. The new e2e test checks 7 sizes (1440, 1920, 1280, 1024, 768x1024, 390, 375): no piece overlaps the header, headline glyphs or offer, no window layers on the hero, both pieces decorative, and at 1440 the scene's opacity matches the text's while scrolling. The old sun test lost its window-parallax asserts (layers removed from the hero) and keeps the headline/card shadow and reduced-motion asserts.
- PROVEN (scratchpad pixel check, Chromium, 18 sizes from 2560x1440 to 360x740 incl. 844x390 and 1024x1366): screenshot with the scene vs without, inside the text/header/card mask dilated 16px: 0 changed pixels (>2/255) at every size; smallest gap between scene and any text 17px. 0 page or console errors.
- PROVEN: at 1440x900 both pieces sit where the approved composite had them (best-fit offset 0px laptop, 1 CSS px devices). `scripts/hero-scene/render.cjs` + `encode.py` reproduce the shipped WebP files exactly (max pixel difference 0).
- PROVEN on GitHub for commit ce43398: CI push run 50199385335 success (job "check"); Cloudflare Pages check success.
- Note: on a landscape phone (844x390) only the laptop shows; there is no room for the devices piece.
- UNPROVEN: Safari and Firefox; real phones and tablets; how it reads on the owner's own screens.
- BLOCKED: real devices not reachable from this environment.
- FAKE: the brand-guidelines page on the device screens is an illustration (no such page on the site).
- Locks: not loaded (no DECISIONS.md / DESIGN_SPEC.md).
- Next: owner checks the hero on a laptop and a phone.

## Round 34: three scroll films added to the carousel (branch claude/scroll-films-cards)
- Added behind Sidekick, back of the stack: Ink, Fireworks After Dark, Ink — Scroll-Scrubbed (`WORK_PROJECTS` in src/data/studioData.ts). Each has what the other cards have: 1376x768 poster, case-study drawer copy, 6-act full-page sheet (Osmolality's frames format), and its own showcase page.
- Showcase pages copied from the Claude artifacts into `public/assets/showcase/{ink,fireworks-after-dark,ink-scroll-scrubbed}/` (with all frames; about 115 MB). Google Fonts links in ink and fireworks replaced by self-hosted woff2 in `public/assets/showcase/fonts/` (Bodoni Moda, Figtree; OFL) — no external requests left (checked in Chromium: 0 non-localhost requests).
- New `scripts/showcase/capture-films.cjs`; `build-tiles.py` now handles the films and posters, and keeps pages with no new captures as is (manifest diff for the six existing pages: none).
- PROVEN (bun 1.4.4): typecheck OK; lint OK; test 41 pass 0 fail; test:e2e 25 pass 0 fail exit 0 (includes "every project card opens its own case study", now 9 cards). dist 126 MB, 1091 files, none over 25 MiB.
- Visually checked 1440x900 and 390x844: new cards in the stack, Ink drawer vs Sidekick drawer; 0 page or console errors.
- PROVEN on GitHub for commit 6f21836: CI push run 50020555029 success; CI pull_request run 50021279711 success; Cloudflare Pages check "Deploy successful!" (preview https://claude-scroll-films-cards.pw-hero-carousel.pages.dev).
- PR opened: https://github.com/rtorres886220-spec/pw-hero-carousel-/pull/31 (not merged).
- UNPROVEN: the preview URL not opened from here (pages.dev not on this session's network allowlist); Safari/Firefox; real phones.
- Locks: not loaded (no DECISIONS.md / DESIGN_SPEC.md). Next: owner reviews the preview and merges PR 31 if happy.

## Round 33: Contact label matches header text (commit 8141f9a)
- PROVEN: StudioHeader.tsx contactFontPx = linkFontPx; contactScale = linkFontPx/12 x 1.15. Measured (scratchpad hdr.cjs): Contact label = link size at 1920/1440/1024/820/390/320 (17.84/17/13.96/12.46/13/13px); pill 45/43/35/32/33/33px tall; 0 overlaps, 0 x-overflow, 0 page errors. bun typecheck OK, lint exit 0, test 41/0, test:e2e 25/0. Crop: scratchpad shots/h3-zoom.png.
- Locks: not loaded.

## Round 32: bigger header (commit ba9fdb3)
- PROVEN: src/components/StudioHeader.tsx: nav links 13->17px, contact label 12->15.5px + pill 1.3x, PromptWorks mark 28->36px tall; phone mark 24->30px, contact pill 1.15x, phone text floor 13px. bun typecheck OK, lint exit 0, test 41/0, test:e2e 25/0.
- PROVEN (scratchpad hdr.cjs, 1920/1440/1024/820/390/320 widths, home + prices): 0 overlaps, 0 x-overflow, 0 page errors; header height 1440x900 72px. Before/after crops: scratchpad shots/h0-hdr-1440.png, h1-hdr-1440.png.
- Note: at 1024 and below links still shrink with headerScale (14px at 1024, 12.5px at 820).
- Locks: not loaded.

## Round 31: PR #29 CI fix (commit 368a425)
- Cause: round 30 removed geist-mono via npm, so bun.lock still listed it; CI `bun install --frozen-lockfile` failed (job logs 154148069332, 154147459940: "lockfile had changes, but lockfile is frozen"). Cloudflare Pages build also failed on the same commit.
- PROVEN locally (bun 1.4.4): bun install --frozen-lockfile exit 0; bun run typecheck OK; lint OK; test 41/0; test:e2e 25/0 exit 0.
- UNPROVEN: GitHub CI and Cloudflare rerun results (pending push); Cloudflare log not readable from here (dashboard link only), cause inferred to be the same install step.
- Lesson: this repo uses bun; change dependencies with bun, not npm.

## Round 30: leftover cleanup (commit 3c64112)
- PROVEN: removed @fontsource-variable/geist-mono (package.json + lock) and --font-mono token; brown -> neutral grey: headline cast shadow (src/index.css hero-3d-cast), card hairline rgba(42,40,38,0.1), window shadows #5f5d5a/#54524f (SunlitStudioBackdrop.tsx:199-200), watermark rgba(84,82,78,0.20) (StudioHero.tsx:1537). tsc OK, lint OK, npm test 41/0, test:e2e 25/0 exit 0, build OK. audit.cjs: 0 errors, 0 4xx/5xx, only Geist + Mona Sans load. Screenshots shots/w3-*: 0 clipped, 0 overflow.
- Kept on purpose: prismatic button conic ring (index.css ~700-745), per-project placeholder gradients (studioData.ts).
- UNPROVEN: CliffordTorus FALLBACK_TINT path still never rendered.
- Locks: not loaded.

## Audit of rounds 27-29 (dd32a70..a08dd41)
- PROVEN: tsc OK; oxlint --deny-warnings OK; npm test 41 pass 0 fail; npm run test:e2e 25 pass 0 fail (exit 0); npm run build OK (488 modules).
- PROVEN (scratchpad audit.cjs, 1440x900): 0 page errors, 0 console errors, 0 4xx/5xx; only geist-latin-wght + mona-sans-latin-wdth woff2 load; every text node computes to Geist or Mona Sans on home, nav preview, contact, case study, prices; root/body bg rgb(245,240,232) = #f5f0e8; theme-color #f5f0e8; no #e9d8bf / rgba(233,216,191) left in src or index.html.
- Visually reviewed: home, scroll into darkroom, nav preview, contact form, case study drawer, prices. No defects found.
- Leftovers (not errors): @fontsource-variable/geist-mono still in package.json, unused; --font-mono token now aliases Geist; watermark rgba(95,80,62,0.20), window shadows #625b52/#575049 and headline cast shadow rgb(92 62 34) still warm brown.
- UNPROVEN: CliffordTorus no-float-render-target fallback (FALLBACK_TINT) never rendered; SwiftShader supports float targets.
- Locks: not loaded.

## Round 29: whiter hero and prices text (commit ec51aed)
- PROVEN: daylight token #e9d8bf -> #f5f0e8 (src/index.css:6, src/data/studioData.ts:1, index.html theme-color); hero keylight/shaft/grain and .gloss-type neutralised to warm white / pale silver. tsc OK, lint OK, npm test 41 pass 0 fail. Screenshots 1440x900 + 390x844: 0 page errors, 0 clipped, 0 px overflow (scratchpad shots/w2-*).
- UNPROVEN: e2e not rerun; contact form, case study drawer, nav preview not visually reviewed in new tone.
- Not changed: window shadow fills (#625b52/#575049), watermark rgba(95,80,62,0.20), 3D headline colors.
- Locks: not loaded (no DECISIONS.md / DESIGN_SPEC.md).
- Next: user review; PR to main only if asked.

# Status: two-font type system (2026-12-17)

Branch `claude/youthful-wozniak-4awp45`. Locks not loaded: this repo has no DECISIONS.md or DESIGN_SPEC.md.

## Round 28: two fonts across the whole site (commit d788376)

- **Display: Mona Sans Variable**, weight 250, width 110% (`.display-hero-mona`, `--font-display`). Used for every headline, price figure, wordmark and form/drawer title. These were Geist extra-light (`.display-hero-axis`, now deleted).
- **Everything else: Geist Variable** (`--font-sans`). All `font-mono` labels, nav, buttons and footers moved from Geist Mono to Geist. The Geist Mono import is gone; `--font-mono` now points at Geist so any stray `code`/`kbd` stays on-system.
- Not changed: the inquiry email HTML (`src/utils/inquiry.ts`) keeps system fonts because email clients don't load web fonts. The showcase pages under `public/assets/showcase/` are client work and keep their own type. The `@fontsource-variable/geist-mono` package is still in package.json (unused).
- Note: Mona Sans draws its zero with a slash ($150, $397); the font has no plain-zero alternate (checked its GSUB features: ccmp, dnom, frac, liga, locl, numr, pnum, tnum).

PROVEN: `npx tsc --noEmit`, `npm run lint`, `npm test` (41 pass), `npm run test:e2e` (25 pass, 0 fail); screenshots of home, prices and contact at 1440×900 and 390×844 show no clipped or overflowing text (DOM check: 0 clipped elements, 0 px page overflow).
UNPROVEN: case study drawer and nav preview modal not screenshotted.
Locks touched: none. Next: owner review of the slashed zero on the prices.

# Status: clearer price tiers, brighter prices torus (2026-12-17)

Branch `claude/youthful-wozniak-4awp45`. Locks not loaded: this repo has no DECISIONS.md or DESIGN_SPEC.md.

## Round 27: no stripe, thinner glass, torus exposure up (2026-12-17)

- **`src/index.css`**: deleted `.glass-panel::after` (the diagonal reflection stripe across each tier). Panel tint 0.07 → 0.02, blur 6px → 2px, top sheen roughly halved; featured panel the same. No-backdrop-filter fallback 0.4 → 0.3.
- **`src/components/CliffordTorus.tsx`**: tone pass multiplies the stacked light by `EXPOSURE = 2.4` before the roll-off, so more of the shape reaches the brighter slate-blue stops. Fallback (no float buffers) tint roughly doubled to match.

PROVEN: `npx tsc --noEmit`, `npm run lint`, `npm test` pass (output in session); before/after screenshots at 1440×900 show the stripe gone, see-through tiers, brighter torus, card text still readable.
UNPROVEN: text contrast at the brightest frame of the 30 s loop and on mobile (one desktop frame checked).
Locks touched: none. Next: owner review on the live preview; trim `EXPOSURE` if the torus fights the card text.


Branch `claude/serene-brahmagupta-dacou1`. Locks not loaded: this repo has no DECISIONS.md or DESIGN_SPEC.md.

## Round 26: no boxes on small text, near-clear price tiers (2026-12-14)

- **`src/components/PricesPage.tsx`**: removed `glass-plaque` from the intro line and the footer text. Both now sit on the backdrop with a soft dark text-shadow.
- **`src/index.css`**: deleted the unused `.glass-plaque` rules. `.glass-panel` tint 0.36 → 0.07, blur 20px → 6px, shadows lighter. Featured panel the same.

PROVEN: `npx tsc --noEmit` clean; screenshots at 1440×900 and 390×844 show no boxes behind small text and see-through tiers.
UNPROVEN: contrast of card text against the brightest moments of the 30 s torus loop (only one frame checked).
Locks touched: none (no DECISIONS.md / DESIGN_SPEC.md). Next: watch the loop at its brightest frame and add a faint tint back if text suffers.

## Round 25: 30 s shape loop and see-through price cards

The prices torus now runs a 30 s loop. It ends exactly where it began, which the owner approved from the preview clip.

| Time | Shape |
|---|---|
| 0–3 s | Torus |
| 3–6 s | Morphs to the woven tornado |
| 6–13 s | Woven tornado |
| 13–16 s | Morphs to the smoke ring |
| 16–21 s | Smoke ring |
| 21–25 s | Morphs back to the torus |
| 25–30 s | Torus |

Changes:
- **`src/utils/torusLoop.ts`** (new) holds the loop length, the morph windows, the morph weights and the rotation swing. Unit tests are in `torusLoop.test.ts`.
- **`src/components/CliffordTorus.tsx`:**
  - **Same 400 loops:** they now also form the tornado and the ring. In the tornado each loop climbs the funnel and comes down the far side, and the two halves spiral opposite ways, giving the weave. The ring keeps the same turn and rolls round its tube.
  - **Every time term repeats once per loop:**
    - noise slides at 2π/30 and drifts round small closed circles
    - the fur bands slide two places per loop, and their per-band light pick fades across the loop
    - dust follows the loop too
    - the shader only receives the time into the current loop
  - **Changed from Round 24:** XW and YZ now swing ±0.55 rad on the 30 s period, out of phase. Before, the cycles were 57 s and 90 s, so the torus now swings about 2–3x faster.
  - **Reduced motion** still shows the torus in the upright hourglass pose. It never shows the tornado or the ring.
- **`src/index.css`:** the price cards are more see-through. The fill alpha went 0.52 → 0.36 (featured card 0.50 → 0.34) and the blur went 26 → 20 px. The fallback for browsers without backdrop-filter is unchanged at 0.88.

### Ledger
- **PROVEN:**
  - Commands: `npm run typecheck` exit 0, `npm run lint` exit 0, `npm test` 41/41 pass (5 new), `npm run test:e2e -- --trace off` 25/25 pass.
  - Seam: the real build at t=30 s and t=60 s, cards hidden, gives a mean pixel difference of 0.0 (scratch `check.cjs`, `real/seam-*.png`).
  - Canvas reports `running overdraw` on desktop 1440x900 and phone 390x844, and `still overdraw` under reduced motion, with no page errors.
  - The cards compute `rgba(12, 11, 10, 0.36)` with `blur(20px) saturate(1.4)`. The shape shows faintly through them and the text stays readable (scratch `real/sheet.png`).
  - Brightness, measured on the scratch preview capture:

    | Shape | p99 | Lit pixels | Reference recording |
    |---|---|---|---|
    | Torus | 13–17 | 0.9–1.1% | p99 11–15, lit 0.7–1.0% |
    | Tornado | ~13 | ~0.8% | |
    | Smoke ring | up to 20 | up to 1.6% | |

- **UNPROVEN:**
  - Look and frame rate on a real GPU and on phones; all frames came from software WebGL.
  - Whether the faster torus swing is acceptable.
  - The smoke ring runs hotter than the reference.
  - The morphs between the torus and the other shapes slide straight across rather than twisting.
- **BLOCKED:** real devices (needs the owner's screen).
- **FAKE:** none.
- **Locks touched:** none loaded. This changes the approved Round 24 swing speed.
- **Next action:** owner checks it on a phone. If the torus feels too busy, move to a 60 s loop. If the ring feels too bright, lower its share of the 0.75 brightness factor.


## Round 24: Prices torus look matches the reference recording

Checked the Round 23 torus against the owner's screen recording (15 s, 1811x988). It did not match: Round 23 drew a smooth, evenly lit mesh that filled the screen height and peaked at about #7797CC. The reference is dark fur: short separate hair strokes grouped in bands, black between the bands, and the figure about 55% of the screen height.

Changes, all in `src/components/CliffordTorus.tsx`:
- **Fur:** light along each loop now gathers into 6 bands that cross every loop and slide along it. Fewer than half the loops light in any one band, and each loop's hairs start and end a little differently. The result is separate short hairs with ragged edges.
- **Straighter hairs:** fine zig-zag 0.016 → 0.006; pleats 0.04 → 0.03.
- **Size and flare:** 4D eye distance 1.38 → 2.0 (a firmer flare, not a blow-up); size factor min(vh·0.36, vw·0.5) → min(vh·0.27, vw·0.38).
- **Colour:** the ramp now tops out at #4A5E92 instead of #8EABD9. Light per line went 0.09 → 0.13, so a single hair still shows.
- **Rotation:** XW and YZ now swing back and forth instead of spinning. XW is ±0.55 rad on a 57 s cycle; YZ is π/2 ± 0.55 rad on a 90 s cycle. A full turn passes through the face-on view, where the fur closes into a ball, and the reference never shows that. The reduced-motion still is now the upright hourglass at the middle of both swings.

### Ledger
- **PROVEN** (same capture method for both: virtual clock, software WebGL, 1440x900, content hidden). Measurements:

  | Measure | Ours, at 3 / 6 / 12 / 19 s | Reference, 4 frames |
  |---|---|---|
  | Figure size | x 0.30–0.69 of width, y 0.25–0.78 of height | x 0.36–0.66 (f06), y 0.21–0.77 |
  | Brightest 200 pixels | ~(29–32, 38–43, 73–80) | ~(35–44, 44–56, 75–85) |
  | 99th percentile | ~15 | 11–15 |
  | Lit pixels | ~1.0% | ~0.7–1.0% |

  - Script: `stats.py` (scratch). Our frames: `frames/0072, 0144, 0288, 0456`. Reference frames: f03, f06, f10, f14, cropped to drop the taskbar.
  - Stills across 3–78 s all stay a banded barrel or hourglass (scratch `a6/sheet.png`).
  - Phone 390x844: the figure fits the width (x 0.06–0.93).
  - Canvas reports `running overdraw` with no page errors.
  - `npm run typecheck` exit 0, `npm run lint` exit 0, `npm test` 36/36 pass, `npm run test:e2e -- --trace off` 25/25 pass.
- **UNPROVEN:**
  - Look and frame rate on a real GPU and on phones; all frames came from software WebGL.
  - Whether the narrower swings give enough shape change. The reference shows bigger tilts (diagonal arcs, C shapes) than ours does.
- **BLOCKED:** real devices (needs the owner's screen).
- **FAKE:** none.
- **Locks touched:** none loaded.
- **Next action:** owner watches `torus-vs-reference.mp4`. If more shape change is wanted, widen the swings toward ±0.7 rad. Past about ±0.9 rad the ball view returns.


## Round 23

### Case study window: studio name on the right (`CaseStudyDrawer.tsx`)
- Card windows only (not the nav windows). Top bar is now Close [ESC] left, "Case Study — n / 6" centred, PromptWorks signature right (as in the site header). The signature still closes the window ("Back to Showcase").

### Phone background matches desktop (`index.css`)
- Cause: a phones-only override (max-width 599px) used a paler, wider keylight, a weaker shaft and lighter window shadows. Removed; phones now use the desktop gradients and shadow strengths.

### Prices torus: each ribbon moves on its own inside the global morph (`CliffordTorus.tsx`)
- Same 400 loops x 127 segments (50,800 line segments, no fill). Vertex shader, in order:
  1. 4D simplex noise read at each vertex's 4D position pushes it along the torus normal (plus a little radially): a broad swell, pleats a few segments long and fine zig-zag teeth about two segments long. Low frequency in u keeps neighbouring loops together; the v phase slides with time so crests travel along each loop.
  2. XW rotation (about 7 deg/s, carries ribbons through W, inside-out) then YZ rotation (about 4.5 deg/s, the 3D tumble; Z is depth, so it reads as a pitch, not a spin in the screen plane).
  3. W perspective divide d / (d - w) (d = 1.38) and the 3D camera, in one homogeneous divide.
- Brightness is overdraw only: each segment adds the same light into a 4x multisampled half-float buffer; a second pass maps the total black -> #0C102B (lone line) -> #344A8A -> #7797CC -> #8EABD9, soft roll-off, never white. The old artificial light bands and hair breaks are gone. Fallback without `EXT_color_buffer_float`: lines drawn straight to the screen in one dark tone.
- Removed: the fixed camera pitch and per-strand sideways wander.

### Nav windows: accurate content, TALENTS removed (`studioData.ts`, `App.tsx`, `StudioHeader.tsx`)
- TALENTS removed: it claimed a team of "design directors, creative engineers and motion specialists" that nothing in the repo supports.
- STUDIO: what the studio builds (from the pricing tiers), its practices (Agentworks, Libra, VidioAi, from the project data), project count. Action goes to the gallery.
- SERVICES: the three tiers and prices read straight from `PRICING_TIERS`, so they cannot drift. Action opens Prices.
- GALLERY: the six projects and their tags, read from `WORK_PROJECTS`.
- Fixed: GALLERY showed as the current page (underlined) on the Prices page.

### Black buttons: same ring light as the closing Contact button (`PrismaticContactButton.tsx`, `index.css`)
- Every Prismatic button (header Contact, Book Launch Special, price CTAs, modal and case study buttons, form submit) now draws its orb with the closing button's own classes: black disc, the two counter-rotating conic lights (`closing-ring-a/b`, same colours, speeds and breathing), the same line filter and inward spill. Line width set per orb size (`--pill-u` = 2% of the orb). Old prism ring, interference, attenuation and cap styles deleted. Rings still pause while scrolling, while a window is open and in hidden tabs; off with reduced motion.

### Tests
- e2e header test expects 6 desktop header items (TALENTS gone).
- New e2e: "a case study shows the studio name on the right of its top bar, Close on the left" (desktop and phone); "the header lists Studio, Prices, Services and Gallery, and Gallery is not marked current on the prices page".
- Fixed a stale e2e test: "the contact form shows the server reason when it is rate limited" clicked "Send Inquiry", but the button has said "Send Message" since commit 6ae492f. It failed on the unchanged branch too (checked with `git stash`).

### PROVEN
| Claim | Evidence |
| --- | --- |
| Checks green | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm test` 36 pass, 0 fail; `npm run test:e2e -- --trace off` 25 pass, 0 fail |
| Phone wall matches desktop | Backdrop alone (content hidden), median RGB: 1440x900 `230,213,188`, 1280x800 `230,213,189`, 390x844 `232,215,191`, 375x667 `232,215,191`. Hero screenshot median before: desktop `229,212,189` vs phone `243,231,211` |
| Torus renders through the overdraw path, no page errors | Playwright on `vite preview` (SwiftShader WebGL2): canvas `data-state=running data-mode=overdraw`, no page errors; frames at 3–18 s on 1440x900 and 390x844 looked over. Brightest pixel `119,151,204` to `123,155,206` (≈ #7797CC), none white |
| Card window: name right, Close left; nav windows; button rings; Gallery not underlined on Prices | New e2e tests above; screenshots looked over (desk/phone case study, three nav windows, Book Launch Special / header Contact / closing button at 3x, prices page) |

### UNPROVEN
- Torus speed and look on a real GPU: tested only in software WebGL, which runs well under 45 fps, so motion was judged from stills a few seconds apart, not live.
- The float-buffer path on iOS Safari (needs `EXT_color_buffer_float`, Safari 15+). Older browsers use the plain fallback.
- Frame cost of 4x MSAA half-float at 2x DPR on phones (not profiled).

### BLOCKED
- Real devices: not reachable from this environment.

### FAKE
- None. Nav copy is built only from data already in the repo (pricing tiers, project list).

### Locks touched
- None (no lock files). Repo memory note on the prices backdrop: the earlier hand-tuned light bands are replaced by pure overdraw, at the owner's request.

### Next action
- Owner watches the prices page live on a real screen and says whether the ribbons move like the reference; tune speeds (`uRot` rates) or ripple sizes (`SWELL`, `PLEAT`, `TEETH`) only.

## Round 22: codebase audit (20-minute time box)

### Audit sweep: nothing to clean up
- Typecheck, lint (`--deny-warnings`), unit tests, build and `npm audit --omit=dev` (0 vulnerabilities) were all clean before any change.
- No unused CSS classes (67 checked against `src`), no unreferenced files in `public/`, no TODO/FIXME/`console.log`/`as any`/`@ts-ignore` in `src`, `e2e` or `functions`. Event listeners, observers and timers are all cleaned up (`App.tsx` uses only one-shot `requestAnimationFrame` calls).
- Exports used only inside their own file (`INQUIRY_CONSTRAINTS`, `toSingleLine`, the `Inquiry*` / `Showcase*` types) were left exported: they are public types or constants of the module, and removing them saves nothing.
- Server handler (`inquiryHandler.ts`): origin check, content type, size limit, rate limit and HTML escaping all present. No change.

### Fixed: the contact form could get stuck on "Sending" (`ContactForm.tsx`)
- Before: `fetch` had no timeout, so a stalled connection left the form disabled forever. Every failure showed the same generic message, even when the server said why (rate limit, a rejected field).
- Now: the request gives up after 20s and shows the usual "didn't go through" message. On a 400 or 429 the server's own message is shown (e.g. "Too many inquiries sent recently…"). Network errors and timeouts never show raw browser text (`InquiryError` class).
- New e2e test: "the contact form shows the server reason when it is rate limited".

### PROVEN
| Claim | Evidence |
| --- | --- |
| Baseline green before the change | `npm run test:e2e -- --trace off`: 22 pass, 0 fail |
| Green after the change | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm test` 36 pass, 0 fail; `npm run test:e2e -- --trace off` 23 pass, 0 fail |
| Error state renders correctly, no page errors | Playwright on `vite preview` at 1440x900, 429 mocked: alert text "Too many inquiries sent recently. Please try again shortly.", errors: none; screenshot looked over (same box as the existing error) |

### UNPROVEN
- The 20s timeout path was not run in a browser (Playwright mocks answer at once). `AbortSignal.timeout` is in every current browser (Safari 16+).

### BLOCKED
- Real devices: not reachable from this environment.

### FAKE
- None.

### Locks touched
- None. No visual or layout change.

### Next action
- Stop polishing and put the link in front of prospects.


Branch `claude/relaxed-wozniak-rjbjj9`. Locks not loaded: this repo has no DECISIONS.md or DESIGN_SPEC.md.

## Round 20: steel headline, card size locked (merged with Round 19)

The owner approved the steel option from mockups (bronze and steel shown) and asked that the hero strip cards stay the size they are now.

Merged with Round 19 (PR #16, which went to `main` first): its bigger strip cards and floor reflection stay. Its flat headline is replaced by the steel headline: this PR is the owner's later ask for 3D type. The e2e sun-shadow test now reads the cast layer (`.hero-3d-cast`).

### Headline (`PerspectiveHeadline3D.tsx`, `.hero-3d-*` in `index.css`)
- Before: 8 copies pushed back with `perspective: 6em`. Each letter shrank toward its own centre, so it read as a dark outline with stepped edges.
- Now: 4 copies. The front is brushed steel: horizontal grain (SVG fractal noise, light and dark), shading top to bottom on every line, and one faint sweep of sunlight. Behind it, a thin warm highlight on the upper-right edges, then 18 slices for the letter sides going down and to the right (lit next to the front, dark at the wall), then a contact shadow and a sun shadow on the wall that move with `--sun-x/--sun-y` as before.
- Weight 250 → 320 so the sides have room to show. Tracking -0.035em → -0.04em keeps each line the same width (measured at 100px: WEB 224.5 vs 224.5, DESIGN & 459.7 vs 458.5, DEVELOPMENT 734.9 vs 734.3). The watermark keeps its 250 weight.
- The DOM drops from 9 headline copies to 4.

### Card size lock (`e2e/regressions.test.ts`)
- New test "hero strip cards keep their approved size at rest": the Round 19 card sizes at 6 viewports (1440x900 282.4x158.8, 1920x1080 378.4x212.8, 1280x720 250.4x140.8, 1024x768 199.2x112, 768x1024 188.3x105.9, 390x844 123.8x69.7), 1px tolerance. A change that shrinks the cards now fails CI.

### PROVEN
| Claim | Evidence |
| --- | --- |
| Steel headline does not move the strip cards (pre-merge) | `scratchpad/3d/measure.cjs` before/after at 1440x900, 1920x1080, 1280x800, 1024x768, 844x390, 390x844, 768x1024, 2560x1440: every card rect identical (e.g. 1440x900 `64.6,654.6,262.4,147.6`) |
| Headline width unchanged | Same run: right edge of the widest line moves at most 0.5px (1440x900 779.4 → 778.9; 768x1024 415.6 → 415.3, offer at 428.3) |
| Renders as intended, no console errors | `scratchpad/3d/verify.cjs`: `b-desk-zoom.png`, `b-phone.png`, `b-tab.png`, `b-desk-scroll*.png`; errors: none |
| Typecheck, lint, tests | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm test` 36 pass, 0 fail; `npm run test:e2e -- --trace off` 21 pass, 0 fail |

### UNPROVEN
- Real iOS Safari / Android Chrome. Safari's support for `background-clip: text` with several background layers is the main risk; if it fails, the fallback is solid `#161514` text.
- Scroll frame cost of the 18 text shadows on slow phones (not profiled). The layers don't animate, but the hero fade repaints them.

### BLOCKED
- Real devices: not reachable from this environment.

### FAKE
- None.

### Locks touched
- None (no lock files). New lock-by-test: hero strip card sizes.

### Next action
- Stop design work and put the link in front of prospects.


## Round 19: hero floor reflection, bigger strip cards, no headline extrusion

### Floor reflection under the hero cards (`StudioHero.tsx`, `.hero-reflection` in `index.css`)
- Every hero strip card now carries the same flipped, blurred, faded copy the darkroom front card uses (`.stack-reflection`: 4px gap, 1.5px blur, gone within 30% of the card height, 9% opacity). It is a child of the card, so it swings out and fades with it.
- The centre card (the stack's front card) reflects at rest too: `--floor` is now max(landed, at-rest), where at-rest fades out over the first quarter of the fly-out. Darkroom behaviour unchanged.

### Bigger hero strip cards (`computeHeroStageLayout` in `carouselMath.ts`)
- The strip may now run into the page margins: 14px from the screen edge on desktop/tablet (was the 64px page margin), 8px on phones (was 20px). All cards still shown, all whole. Short-screen height cap raised (230/248 → 252/272 x stageScale). The darkroom stack is not resized (it sizes from its own clamp).
- Card widths, `scratchpad/shot.cjs` (bounding boxes of shown strip cards): 1440x900 262 → 282px; 1280x720 235 → 250px; 1920x1080 356 → 378px; 390x844 116 → 124px; 844x390 unchanged (capped by the 0.86 resting scale).
- Trade-off: the strip no longer lines up with the headline/nav margin. Five cards across a 1440 screen can grow ~10% at most without dropping a card or overlapping.

### Headline (`PerspectiveHeadline3D.tsx`, `index.css`)
- The 8 stacked extrusion layers and the bevel highlight are gone. One flat `h1` with a single soft sun-cast shadow that still follows `--sun-x/--sun-y` (e2e sun-shadow test now reads it from `.hero-headline-face`).

### PROVEN
| Claim | Evidence |
| --- | --- |
| Reflection on every hero card + centre card at rest, off mid fly-out, darkroom as before | `scratchpad/check.cjs`, 1440x900 and 390x844: rest `stack ["0.09"]`, hero `0.09` x4 (desktop) / x2 (phone); mid-scroll 0 visible; darkroom `0.09` (second value is the hidden card, as in Round 17); no console errors |
| No extrusion layers | same script: `.hero-3d-layer` count 0 |
| Cards bigger and whole on screen | widths above; unit tests "...whole inside the strip margin" for 6 phone and 12 desktop/tablet sizes |
| Renders as intended | `scratchpad/r19/hero-*.png` vs `scratchpad/r19/before/hero-*.png`, `darkroom-1440x900.png` |
| Typecheck, lint, tests | `npx tsc --noEmit` exit 0; `npm run lint` exit 0; `npm test` 36 pass, 0 fail; `npm run test:e2e -- --trace off` 20 pass, 0 fail |

### UNPROVEN
- Real iOS Safari / Android Chrome rendering; cost of 10 extra reflection layers in the hero on a real phone.
- On the white centre card the 9% reflection is barely visible against the beige wall (same strength as darkroom, by request).

### BLOCKED
- Real devices: not reachable from this environment.

### FAKE
- None.

### Locks touched
- None (no lock files). Repo memory note favours "3D type" as part of the signature look; removed on the owner's explicit request.

### Next action
- Owner checks whether the 9% hero reflection reads strongly enough on the light wall; if not, raise `.hero-reflection` opacity only.

## Round 18: clean poster edges, discipline line, last of the amber halo

The owner approved this from mockups, without the "03 / 06" numbers.

### Libra and Agentworks posters (`public/assets/work/libra-poster.webp`, `agentworks-poster.webp`)
- Before: white rows along the bottom (Libra 26px, Agentworks 76px of 768). That was the next section of each showcase page coming into view. The Round 17 floor reflection showed the band a second time.
- Now: re-rendered from each page's own showcase file (`public/assets/showcase/libra.html`, `agentworks.html`) at 1376x768, 2x, downsampled with Lanczos, WebP q86. Everything outside the hero lower than 600px is hidden for the capture: the next section, plus Libra's floating system switcher, which was not in the old poster. On Libra, "Skip intro" is clicked first. Same framing and content as the old posters. Script: `scratchpad/poster/render3.cjs`.

### Discipline line under the project name (`StudioHero.tsx`)
- Under the front card's name: its tag (e.g. "DESIGN SYSTEMS") in the menu's mono face, 11px (10px on phones), 0.22em tracking, white at 45%. No index numbers (owner's call). The frame loop updates it with the name.

### Amber fringe on light cards (`.portfolio-card-shadow` in `index.css`)
- Round 17 fixed the inline stack shadow, but a card that never moves past depth 3.5 never gets the inline shadow, so it kept the stylesheet's brown shadow. That left a faint warm fringe beside light cards (RGB 21,16,9 at Libra's left edge). The class now uses `--stack-shadow-rgb` too. Hero strip cards sit outside the stack and keep the warm default.

### PROVEN
| Claim | Evidence |
| --- | --- |
| No white band | Bottom row (y=760) of the new posters: Libra `245,243,242,243,245,245,241,233`, Agentworks `246` across (before: `255` from y=744 / y=696) |
| Warm fringe gone | `scratchpad/r18.cjs` pixels just left of the front card, 1440x900: Libra before `(13,11,9) (16,12,7) (21,16,9)`, after `(10,9,9) (9,8,7) (7,8,7)`; Agentworks before `(20,15,10)`, after `(8,8,8)` |
| Discipline line shows the right tag and stays on screen | `scratchpad/r18.cjs`: AGENTIC SYSTEMS / DESIGN SYSTEMS / BROWSER AGENT UX at 1440x900 (bottom 765 of 900), 390x844 (662 of 844), 844x390 (381 of 390); no console errors. e2e test 15 now asserts the tag for 3 cards on desktop and phone and that it is inside the screen |
| Renders as intended | `scratchpad/r18/board-desk.png`, `board-phone.png`, `zoom-libra.png` |
| Typecheck, lint, tests | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm test` 36 pass, 0 fail; `npm run test:e2e -- --trace off` 20 pass, 0 fail |

### UNPROVEN
- Real iOS Safari / Android Chrome rendering.
- Phone landscape (844x390): the line ends 9px from the bottom edge. It fits, but tightly; on shorter landscape screens it may be cut off.

### BLOCKED
- Real devices: not reachable from this environment.

### FAKE
- None.

### Locks touched
- None.

### Next action
- Stop design work and put the link in front of prospects.

## Round 17: background light that behaves like real light

The owner approved this from before/after mockups (window shadows, darkroom floor, amber halo).

### Window shadows (`SunlitStudioBackdrop.tsx`)
- The near shadow layer is now sharp near the window (upper right, 3.5px blur) and softens with distance (lower left, 13px), blended along a diagonal. Before: 8.5px everywhere. Same window geometry, so $150 stays clear of the bars.
- Shadow tints moved half-way from warm brown toward a cool neutral grey (near `#5f4e3a` → `#575049`, far `#6b5943` → `#625b52`): shade lit by the sky reads slightly cooler than the sunlit wall. Half strength, because full strength looked grey and muddy in the mockup.
- Not built: the warm glow along the edges of the lit panes (it barely showed in the mockup) and the white floor sheen under the stack (a light, which the owner rejected in Round 12).

### Amber halo around darkroom cards (`FieldNotesCarousel.tsx`, `StudioHero.tsx`)
- Cause: the stack's sun shadow is brown `rgb(70 45 20)` at 0.2/0.34 alpha. Over black, that is brighter than the background, so it showed as a warm glow (most visible around dark cards like Sidekick).
- Now: the tint is `--stack-shadow-rgb`, which the hero sets from brown to black as the room goes dark (`dusk.blackOpacity`, 8 steps, so the cards repaint 8 times over the transition). In the darkroom it is a true black shadow. Daylight is unchanged.

### Darkroom floor reflection (`FieldNotesCarousel.tsx`, `.stack-reflection` in `index.css`)
- Each stack card carries a flipped copy of its image under its bottom edge: 4px gap, 1.5px blur, faded out within 30% of the card's height, 9% opacity at most.
- It is shown only once the stack has landed (`--floor` = smoothstep of heroT 0.86–1, set by the hero; `.stack-floor-on` puts it in the page at all) and only for the front card (`--front`, 0.05 steps, fades as a card leaves the front). It sits on its own layer, so these changes never repaint the card.
- It follows the card's own transform, so it tracks scroll, drag and scale on every viewport.

### PROVEN
| Claim | Evidence |
| --- | --- |
| Amber halo gone | `scratchpad/amber.cjs`, mean RGB of the strip 2–18px under the Sidekick card, 1440x900: before `22.0,15.8,10.1` (warm), after `7.4,7.1,6.8` (neutral) |
| Reflection only on the front card, after landing; shadow black in the darkroom | `scratchpad/built.cjs` at 1440x900 and 390x844, last card: `.stack-floor-on` present, `--stack-shadow-rgb: 0 0 0`, reflection opacity 0.09 on the front card and 0 on the other visible cards (the second 0.09 belongs to a hidden card, `display:none`); no console or page errors |
| Renders as intended: hero, transition, darkroom, last card, desktop and phone | Screenshots `scratchpad/built/board-hero.png`, `board-darkroom.png`, `board-phone.png` |
| Typecheck, lint, tests | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm test` 36 pass, 0 fail; `npm run test:e2e -- --trace off` 20 pass, 0 fail (includes "$150 clear of shadow bars") |

### UNPROVEN
- Cost on a real phone of the extra reflection layer (one composited layer per visible stack card in the darkroom) and the 8 card repaints during the dusk transition.
- How the reflection looks while moving between cards on real hardware (checked only in still frames here).

### BLOCKED
- Real iOS Safari / Android Chrome / macOS trackpad: not reachable from this environment.

### FAKE
- None.

### Notes
- One e2e run failed 20/20 with "vite preview did not start" while a separate preview server and screenshot run were also going; with nothing else running it passed 20/20. That was the environment, not this change.
- To tune: reflection strength is `0.09` in `.stack-reflection`; fade length is the `30%` in its mask; sharp/soft blur is `3.5` / `13` in `getNearWindowBitmap`.

### Locks touched
- None.

### Next action
- Owner looks at the hero and darkroom on a phone and a laptop and says whether the reflection reads as a floor or as clutter under the name.

## Round 16: whole-site scroll audit and clean-up

### The stuck area (`StudioHero.tsx`, `resolveDarkroomSnapStep` in `carouselMath.ts`)
- Before: once scrolling paused in the darkroom, the stack snapped to the *nearest* card. One wheel notch (100px), one trackpad stroke or one phone swipe is far less than half a card (~430px), so it was pulled straight back. Scrolling notch by notch, the page never got past the first card.
- Now: the stack settles on the next card in the direction you scrolled once you move 64px (or a tenth of a card) from where it last rested; less than that returns to the same card. Coming in from the hero lands on the nearest card. Above the front card nothing snaps (same as before), so Arrow Up / a short scroll up off the front card heads back into the hero.
- The settle now starts 160ms after the last input (was 220ms after the page stopped moving) and picks up the glide already under way, so notch → next card is one continuous motion.

### Smoother programmatic scrolls (`smoothScroll.ts`)
- Snaps, Page Up/Down, Space, Home/End and back-to-top used the wheel's exponential chase: from rest it jumped ~23% of the distance on the first frame (a ~185px lurch for one card). They now run a timed ease (220–950ms by distance) that starts at the page's current speed and ends at rest. Wheel input still takes over instantly.
- A finger touching the screen stops any running glide, so a glide can no longer fight a drag.

### No frozen stretch around each card (`applyCardDwellCurve`)
- Before: 18% of the scroll on each side of every card moved the stack by only 4% of the linear rate (~300px per card where scrolling did almost nothing).
- Now: still eased into each card, but the stack always moves at least 35% of the linear rate.

### Fewer repaints during the hero → darkroom transition (`StudioHero.tsx`, `SunlitStudioBackdrop.tsx`)
- The dusk dim rebuilt a full-screen radial gradient every frame. It is now painted once per screen size and only moved, stretched and faded on the compositor (black at alpha a over the room is the same pixels as the old multiply by grey 1−a).
- The sunlit room (scaled every frame), the black fade, the darkroom keylight/grain and the vignette are their own compositor layers, so fading or scaling them no longer repaints them.
- The front card's name and the screen-reader announcement are written directly by the frame loop instead of re-rendering the hero on every card change. The carousel and drawer are memoised. The hero's initial card styles are frozen at mount, so a later re-render can never rewrite what the frame loop set (latent; not reproduced).

### Clean-up
- Hero plate photos `aura-studio.jpg` (2752px, 1.6 MB) and `oc-detailing.jpg` (2688px, 3.0 MB) → 1376px WebP (105 KB, 141 KB). They never show wider than 880 device px.
- Removed: the unused "Libra Specimen" @font-face and its font file (only the removed React case studies used it), unused `.display-prices-axis`, `export` on 8 constants nothing imports, a stale "bottom project index" reserve name/comment (the index was removed in Round 10; the reserve stays, it holds the name caption).
- Case-study drawer: `overscroll-contain`, so its scroll never chains to the page.

### PROVEN
| Claim | Evidence |
| --- | --- |
| Darkroom no longer stuck: wheel | `scratchpad/probe.cjs` at 1440x900, one 100px notch every 700ms. Before: net per notch `…100,-35,-10,-31,31,-31,…`, stuck at y=1872 of 6030, 12 notches undone. After: 23 notches to the bottom, 0 undone, each darkroom notch +855 (exactly one card) |
| Darkroom no longer stuck: trackpad, phone | Same probe. Trackpad strokes: before stuck at y=2610; after reach 6030. Phone 390x844, 260px touch swipes: before 23 of 30 swipes undone, stuck at y=1647; after each darkroom swipe +802 (one card) and reaches 5656 (the zeros after that are the page end) |
| Locked in by tests | New e2e tests 19 (wheel notch down through every card and back, 30px nudge returns, Page Down/Up, Arrow Up off the front card) and 20 (phone swipes). Both fail on the previous build (`notch 1 down`, `swipe 1 up the page`) and pass now |
| Less raster work in the hero transition | Chrome trace (`scratchpad/ab.cjs`, 16 notches through the hero): RasterTask 2450ms → 344ms, Paint events 169 → 74, BeginMainFrame 313ms → 279ms |
| Nothing looks different | Screenshots old vs new at 10 scroll stops x 2 viewports (`scratchpad/shots.cjs`): every pixel that differs by more than 8/255 is inside the 19x19px rotating prism orb (which differs between any two runs); the dusk dim matches exactly. Hero plates after re-encoding: 0.1% of pixels differ, max 31/255, inside the plates; checked side by side (`scratchpad/plates-compare.png`) |
| Typecheck, lint, tests | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm test` 36 pass, 0 fail (new: settle direction, no frozen stretch, scroll ease never reverses or overshoots and keeps the current speed); `npm run test:e2e -- --trace off` 20 pass, 0 fail |

### UNPROVEN
- Frame rate on real devices. Headless Chromium composites in software (viz SoftwareRenderer ~3.5s per gesture), which dominates its frame times before and after, so frame counts from here say nothing about a GPU. The main-thread and raster cuts above are measured; the felt result on a phone is not.
- The extra compositor layers cost GPU memory (about 4 screen-sized textures during the hero transition); not measured on a phone.
- Feel of the new settle (64px commit, 160ms quiet time, card-to-card ease) on a real mouse, trackpad and phone.

### BLOCKED
- Real iOS Safari / Android Chrome / macOS trackpad: not reachable from this environment. A phone or laptop browser can check them.

### FAKE
- None.

### Feel changes to check
- One wheel notch / swipe / Page Down in the darkroom now moves a whole card (it used to snap back). To make it need more scroll before moving on, raise `DARKROOM_COMMIT_PX` (`carouselMath.ts`).
- The stack no longer holds still for ~150px either side of each card. To bring some of that back, lower `CARD_EASE_LINEAR_SHARE` (0 = strongest ease, still no frozen stretch).

### Locks touched
- None.

### Next action
- Owner scrolls the darkroom on a phone, a mouse and a trackpad and says whether one notch / swipe per card feels right.

## Round 15: no text under the cards, side cards inside the screen, every card opens its full page

### Hero text vs. cards (`StudioHero.tsx`)
- Before: scrolling into the darkroom, cards slid over the headline and offer while the text was still visible (13 of 17 viewports; e.g. 1440x900 from heroT 0.26 with the headline at 38% opacity).
- Now: each frame measures the gap between the text and every visible card (strip and stack). Text fades out over the last 64px before contact and is fully gone at 2px. At rest it stays at full opacity.

### Side cards inside the screen (`carouselMath.ts`)
- Before: desktop strip of 5 cards ran past both screen edges.
- Now: the strip scales so the shown cards fit between the page margins. It shows 5 cards when each can stay at least 170px wide, otherwise 3 (phones always 3).

### Full project pages in the case-study drawer (`CaseStudyDrawer.tsx`, `caseStudy/ShowcaseSheet.tsx`, `data/showcasePages.ts`)
- Before: the drawer showed one 16:9 crop of the page's top, plus a re-written React version of each page further down.
- Now: under the story and credits, the project's own page runs top to bottom as one continuous sheet (rounded and lit like the cards). Desktop capture (1440 px wide) at 640 px and wider, phone capture (390 px) below. Tiles load as they scroll in. The plate's button opens the live page in a new tab. "Previous / Next Plate" now sits after the page ends.
- Osmolality's page is a pinned 3D scroll story, not a long page, so its sheet is its six act frames, stacked. They were rendered from its own repo (`smart-bottle-` @ `dd85079`), because the live site is blocked in this environment.
- Removed: the six re-written React studies, BriefComposer, the study kit, CaseStudyDetails, 2 study data files, and 9 images only they used (git history keeps them); 3,792 lines deleted across src and e2e.
- Added 53 WebP tiles (6.6 MB total, 0.27–0.94 MB per page per device). `scripts/showcase/` holds the capture and tiling scripts, with a README on re-running them.

### PROVEN
| Claim | Evidence |
| --- | --- |
| Hero text never sits under a visible card | Scan `scratchpad/overlap.cjs` (heroT step 0.01, 17 viewports 320–2560 wide): "viewports with overlap: 0"; e2e test 16 (7 viewports) passes |
| Text fully visible at rest | e2e test 16 asserts opacity 1 at heroT 0 |
| Strip cards inside the screen | Scan `scratchpad/fit.cjs`: 1440x900 cards span 65–1375, 1713x960 69–1644, 1280x720 52–1228, 1024x768 46–978, 768x1024 102–666; e2e test 17 (8 viewports); unit test "desktop and tablet hero strips keep every shown card inside the page margins" (12 viewports) |
| All six cards open their full page; every tile loads; tiles meet with no gap; no sideways scroll; no console errors | e2e test 18 (desktop and phone, all 6 projects); `scratchpad/drawer.mts` at 1440x900, 390x844, 768x1024: every tile loaded, gaps [0], errors none; screenshots `scratchpad/dr/` |
| Manifest matches the files | Unit tests "every project opens its full page" and "every full-page tile exists at the size the manifest says..." (header-read width/height of all 53 files) |
| Capture is reproducible | `python3 scripts/showcase/build-tiles.py` re-made all 53 tiles byte-identical (md5) and the same manifest body |
| Typecheck, lint, tests | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm test` 32 pass, 0 fail; `npm run test:e2e -- --trace off` 18 pass, 0 fail |

### UNPROVEN
- Real iOS Safari / Android Chrome: decode and memory with 2400x3000 desktop / 780x4000 phone tiles, and lazy loading inside the drawer's scroll container.
- That the live Osmolality site matches `smart-bottle-` @ `dd85079` (live host blocked here).

### BLOCKED
- https://osmolality.promptworkstudio.com/ (proxy 403). Fix: open it from a normal browser to compare against the frames.

### FAKE
- None.

### Noted, not changed (the showcase pages' own layout, shown as built)
- Sidekick's page is 413 px wide on a 390 px phone (scrolls sideways); the phone capture keeps the 390 px the screen shows.
- Material's pricing table is cut off at the right on phones (the page scrolls it sideways).
- The captures are pictures: forms, toggles and the 3D drag work only on the live page (the plate's button).

### Locks touched
- None.

### Next action
- Owner checks the drawer on a phone. Re-run `scripts/showcase/` whenever a showcase page changes.

## Round 14: front-card name under the darkroom stack; new Material image

### Name caption (`StudioHero.tsx`, `computeDepthStackCaptionTop` in `carouselMath.ts`, `.trademark-mark` in `index.css`)
- Under the settled stack, centred, 26px below the front card: the front card's title plus ™ (white, Geist light 200, the face used for $150; 34px desktop, 24px phone).
- Fades in as the stack lands (heroT 0.86-1), dips out between cards so the name swaps while hidden. Hidden on the hero. `aria-hidden` (the existing live region already announces the project).
- Mark choice: ™ (unregistered trademark). ® only after a name is registered; © covers creative works, not names.

### Material image (`public/assets/work/material-poster.webp`)
- Old: raw screenshot of the showcase doc page (sidebar nav, empty right column, feed row cut off at the bottom edge).
- New: 16:9 poster composed from the Material showcase page itself (`public/assets/showcase/material.html`, its own fonts and components): Material lockup, headline, sub and CTA left; the "What lands in your feed" panel right. Rendered at 2x and downsampled to 1376x768 to match the other posters. Script: `scratchpad/poster.cjs`.

### PROVEN
| Claim | Evidence |
| --- | --- |
| Caption shows the right name + ™ under the front card, hidden on the hero | New e2e test (desktop 1440x900 and phone 390x750, cards front/next/last); screenshots `scratchpad/shots/cap-desk-c0.png`, `cap-phone-c1.png` |
| Material poster renders on the card | Screenshot `scratchpad/shots/cap-desk-c0.png` |
| Typecheck, lint, tests | `tsc` exit 0; `npm run lint` exit 0; `npm test` 29 pass; `npm run test:e2e -- --trace off` 15 pass, 0 fail |

### UNPROVEN
- Real iOS Safari / Android Chrome.

### Noted, not changed
- Agentworks and Libra posters have a white band along their bottom edge (in the source images).
- The Osmolality brand is written "Osmolality⁺" elsewhere; the caption uses the card title "Osmolality".

### Locks touched
- None.

### Next action
- Confirm none of the six names is a registered trademark (if one is, its mark should be ®).

## Round 13: reserved background transition (replaces Round 12's light pool)

Owner rejected Round 12's transition: bright round backlight and amber tones read as dramatic, not the site's quality. Now (`computeDuskTransition`, `StudioHero.tsx`):
- No light pool, no warm colours. A neutral grey dim multiplied over the room, slightly deeper at the edges than at the stack; the stack area is never brighter than the room.
- Camera push cut from 1.16x to 1.06x; window-light drift cut by about half (-40px / +16% on the near layer).
- Solid black and darkroom atmosphere timing unchanged (0.6-0.98, 0.55-1). Reduced motion: plain fade.
- Phone hero changes from Round 12 are kept.

### PROVEN
| Claim | Evidence |
| --- | --- |
| No pool / no amber in any frame | Playwright frame sheets `scratchpad/fr/r13-sheet-desk.png`, `r13-sheet-phone.png`; videos `scratchpad/vid/reserved-desk.mp4`, `reserved-phone.mp4` |
| Dim never brightens the stack, ends black | Unit test `computeDuskTransition dims in neutral tones...` |
| Typecheck, lint, tests | `tsc` exit 0; `npm run lint` exit 0; `npm test` 29 pass; `npm run test:e2e -- --trace off` 14 pass, 0 fail |

### UNPROVEN
- Real-device scroll smoothness (the dim layer still repaints a full-screen gradient per frame during the hero phase).

### Locks touched
- None.

### Next action
- Owner to check on a phone; say if the push or the edge darkening should be even subtler.

## Round 12: hero -> darkroom background transition, roomier phone hero

### Background transition (`computeDuskTransition` in `src/utils/carouselMath.ts`, wired in `StudioHero.tsx`)
Before: one black layer faded over the whole room (flat brown-grey dim, then black). Now, over the hero phase:
- Camera push: the sunlit room scales up to 1.16x around the stack.
- Setting sun: window shadows climb the wall and stretch (`--dusk`, applied with CSS `translate`/`scale` so the sun parallax `transform` is untouched).
- Dark closes in from the edges: a multiplied radial falloff (warm pool -> umber -> black) shrinks onto the stack; solid black only finishes the last stretch (tExpand 0.6-0.98), darkroom keylight/grain come in after (0.55-1).
- Reduced motion: unchanged plain fade.

### Phone hero (`StudioHero.tsx`, `computeHeroViewportMetrics`)
- Headline and offer spread evenly between header and stack (`justify-evenly`) instead of a centred cluster with ~140-170px empty bands above and below.
- Offer grows with screen height (0 at 640px tall, full at 860px): price 0.9x -> 1.1x headline, body 15 -> 16.5px, eyebrow 11 -> 12.5px, CTA 1.2 -> 1.35 scale. Offer block uses full content width (was capped at 340px).
- Three whole cards kept (Round "fit the phone hero cards").

### PROVEN
| Claim | Evidence |
| --- | --- |
| Transition frames, desktop + phone | Playwright frame sheets `scratchpad/fr/transition-desk.png`, `transition-phone.png` (before: `sheet-before-*.png`); videos `scratchpad/vid/transition-desk.mp4`, `transition-phone.mp4` |
| Phone layout spread | Playwright rects at 390x750: headline top 190 -> 136, empty band above stack 98px -> 72px; at 430x860: 233 -> 160 and 141 -> 97 (`scratchpad/phonelay.cjs`); sheet `scratchpad/shots/phone-before-after.png` |
| Typecheck, lint, tests | `tsc` exit 0; `npm run lint` exit 0; `npm test` 29 pass (new dusk test); `npm run test:e2e -- --trace off` 14 pass, 0 fail |

### UNPROVEN
- Scroll smoothness on real phones: the falloff layer repaints a full-screen gradient each scroll frame during the hero phase. Fine in desktop Chromium; not measured on a device.
- Real iOS Safari / Android Chrome.

### Locks touched
- None.

### Next action
- Scroll it on a real phone; if it stutters, switch the falloff to a pre-rendered scaled layer.

## Round 11: desktop side cards back to square

The hero side cards (Terra, Aura, OC Detailing, Flagship) are square again at 600px and wider (`.studio-card-wing` in `src/index.css`, on both side-card elements in `StudioHero.tsx`). Phones (<600px, same cutoff as `PHONE_LAYOUT_MAX_WIDTH`) keep them rounded. The centre stack stays rounded everywhere.

### PROVEN
| Claim | Evidence |
| --- | --- |
| Square side cards on desktop, rounded centre stack | Playwright 1440x900 screenshot `scratchpad/shots/r11-desk.png` |
| Phone unchanged (rounded side cards) | Playwright iPhone 14 screenshot `scratchpad/shots/r11-phone.png` |
| Typecheck, lint, tests | `tsc` exit 0; `npm run lint` exit 0; `npm test` 28 pass; `npm run test:e2e -- --trace off` 14 pass, 0 fail |

### UNPROVEN
- Real iOS Safari / Android Chrome.

### Locks touched
- None.

### Next action
- Tablets (600px and up) now get square side cards too; say if tablet should match phone instead.

## Round 10: cards sit in the room instead of sharp boxes

Applies to the centre 6-card stack (`FieldNotesCarousel`, hero and darkroom) and the hero strip cards beside it (`StudioHero`), so the strip stays one family.
- Rounded corners: `.studio-card` in `src/index.css`, `border-radius: 3.4% / 6.05%` (circular on 16:9), `5% / 8.9%` under 600px. Percent-based, so the corner keeps its proportion through the hero, fly-through and darkroom.
- Window light on the top edge: `.studio-card-rim` (inset warm hairline) over each card.
- Shadow re-tinted from grey to the warm brown the 3D headline uses (`rgba(70,45,20,…)`), with a longer soft drop that follows `--sun-x/--sun-y`. Darkroom stack keeps its white hairline ring.

### PROVEN
| Claim | Evidence |
| --- | --- |
| Corners rounded at 1440x900 and iPhone 14, hero and darkroom | Playwright screenshots `scratchpad/shots/after-desk-zoom.png`, `after2-phone-zoom.png`, `after2-phone-dark.png`, `after-desk-95.png`; 0 console errors |
| Typecheck, lint, tests | `tsc --noEmit` exit 0; `npm run lint` exit 0; `npm test` 28 pass; `npm run test:e2e -- --trace off` 14 pass, 0 fail |

### UNPROVEN
- Real iOS Safari (rounded clip under 3D transforms is guarded with `isolation` + `-webkit-mask-image`, but only Chromium was run).

### Noted, not changed
- The Libra card shows a white band along its bottom: the image itself (`public/assets/work/libra-poster.webp`) has white bottom rows.

### Locks touched
- None.

### Next action
- Check on a real iPhone; say if the corners should be tighter or rounder.


## Round 9: phone hero cards, Prices page cleanup

### Phone hero (`src/components/StudioHero.tsx`)
Phones fit three cards, so the outer cards (offset +/-2, shown on larger screens) now share the +/-1 slots and crossfade with them every 3.6s (0.7s fade). Terra + Aura show first, then PromptWorks Studio Flagship + OC Detailing. The centre stack is unchanged. Skipped while the tab is hidden or a modal is open; with reduced motion the swap is instant. Desktop is untouched.

### Prices page
- Removed the 01 / 02 / 03 kickers.
- Repeated words trimmed: "Special" (kicker, title, price note, button), "Starting" (kicker and note), "scope" (three notes and one deliverable). Notes now read One-time, Starting at, Tailored quote; first button reads "Claim this offer"; last deliverable reads "Scope & timeline set with you".
- Removed hello@promptworks.studio from the page. The three tier buttons and the footer now open the contact form instead of a mailto.

### PROVEN
| Claim | Evidence |
| --- | --- |
| All four outer cards appear on a phone | Playwright, iPhone 14: visible cards at 0s/2s/4s/6s/8s/10s alternate Terra+Aura and Flagship+OC; screenshots `c-1.png`, `far.png`; new e2e test passes |
| No email, no 01/02/03 on Prices | Playwright: body text matches neither `/promptworks\.studio|hello@/` nor `/\b0[123]\b/` |
| Tier button opens the contact form | Playwright: click "Claim this offer" shows a form |
| Typecheck, lint, tests | `tsc` exit 0; `npm run lint` exit 0; `npm test` 28 pass; `npm run test:e2e -- --trace off` 14 pass |

### UNPROVEN
- Real iOS Safari and Android Chrome (Chromium emulation only).

### Left as is
- `STUDIO_EMAIL` still exists in `studioData.ts` and feeds the "Use this as my brief" / "Let's talk" mailto links inside the case-study drawers (`caseStudy/kit.tsx`). Not on the Prices page, so not touched.
- Other repeats not changed: "Custom" (Custom Flagship, Custom Inquiry, Custom motion), "Bespoke" (a deliverable and the footer), "Contact" (Contact Us price, footer link).

### Next action
- Say whether the drawer briefs should also stop using that mailto address, and which other repeated words to cut.

## Round 8: removed STUDIO / TALENTS / SERVICES / GALLERY on phones

`src/components/StudioHeader.tsx`: the centre nav renders only when `!isPhoneLayout` (under the phone breakpoint). The header is now one row: Contact, PRICES, signature. The hero and the Prices page share this header, so both are covered. Desktop and tablet widths keep the nav.

### PROVEN
| Claim | Evidence |
| --- | --- |
| Nav absent on phone, present on desktop and 700px | Playwright (`scratchpad/m2.cjs`): `nav[aria-label="Primary Navigation"]` count 0 at iPhone 14, 1 at 1440 and 700; 0 console errors |
| Hero, dark section and Prices page checked on phone | Screenshots `n-phone-top/end/prices.png` |
| Tests | `npx tsc --noEmit -p .` exit 0; `npm run lint` exit 0; `npm run test:e2e -- --trace off`: 13 pass, 0 fail |

### Changed test
- e2e "hero keeps the desktop header..." now expects 3 header items on phones (one row, no section links) instead of 7 in two rows.

### Side effect
- On phones, the STUDIO / TALENTS / SERVICES / GALLERY panels (`NavPreviewModal`) have no entry point. GALLERY was the only phone link that jumped to the project stack.

### UNPROVEN
- Real iOS Safari and Android Chrome (Chromium emulation only).

### Next action
- Decide whether phones need another way into the project stack (the "See What's Included" link is the only nearby cue).

## Round 7: removed the bottom project index strip

Removed the "Darkroom Project Index" nav (prev/next arrows plus MATERIAL · AGENTWORKS · PROMPTWORKS LIBRA · OSMOLALITY · VIDIOAI · SIDEKICK) from the bottom of the hero (`src/components/StudioHero.tsx`). Projects stay reachable by scrolling the stack. Correction: Left/Right arrow keys only work inside the case-study drawer, not on the stack.

### PROVEN
| Claim | Evidence |
| --- | --- |
| Strip is gone at 1440 and 390 | Playwright (`scratchpad/shot.cjs`): `nav[aria-label="Darkroom Project Index"]` count 0, 0 console errors; screenshots at 90% scroll checked |
| Typecheck, lint, unit, e2e clean | `npx tsc --noEmit -p .` exit 0; `npm run lint` exit 0; `npm test` fail 0; `npm run test:e2e -- --trace off`: 13 pass, 0 fail |

### UNPROVEN
- The stage still reserves the old strip's height (`indexReserveRef`, 86px) at the bottom of the dark section. Left as is so card positions do not move. Say if you want it tightened.

### Follow-ups for the user (found in verification)
- Nothing on screen now says which project is showing, or that there are six. The strip was the only caption/progress cue in the dark section.
- The strip was the only direct jump between projects; scrolling is now the only way on the stack.
- The page now ends on a single card in an empty dark room. The strip's hairline was the section's end cap.
- Card sits 363px from the top and 222px from the bottom at 1440x900 (same as before removal).

### Locks touched
- None.

### Next action
- Decide on a replacement end cap/caption (see follow-ups).

## Round 7: phone hero

### PROVEN

| Claim | Evidence |
| --- | --- |
| Hero cards fit the screen on phones | `scratchpad/rects.cjs` (Playwright, card rects at scroll 0). Before: cards from -225 to 615px on a 390px iPhone 13, and the side cards clipped on a 320px iPhone SE. After: two wing cards at 21–137 and 253–369 (iPhone 13), 21–114 and 206–299 (SE), 21–151 and 280–409 (430px Pro Max), with the centre stack between them. New unit test checks 320–599px widths |
| Phone backdrop is brighter, window light kept | Mean grey level of 390×664 hero screenshots (`scratchpad/lum.py`): whole frame 191.4 → 203.4, top-right 222.2 → 231.7, lower-left 202.6 → 224.2, left edge 193.8 → 220.8. Window-shadow canvases still drawn (opacity .16/.24 → .14/.21) |
| Scrolling drops fewer frames | `scratchpad/perf.cjs`: iPhone 13 emulation, 4× CPU slowdown, 8 touch swipes through hero and deck. Frames over 20ms: 104 / 123 / 104 of ~480 before; 28 / 39 / 32 / 35 / 26 of ~525 after. Long-animation-frame time: 605–691ms before, 0–225ms after |
| Cause of the jank | Trace: `--sun` was written to `:root` every frame, restyling all ~451 elements (UpdateLayoutTree 3630ms → 1400ms after the fix) |
| Deck no longer snaps under a resting finger | `scratchpad/hold.cjs`: drag 250px into the deck and hold 700ms. Old build moved the page 241px while the finger was down; new build holds still, then snaps on release |
| Nothing else broke | `npx tsc --noEmit -p .` exit 0; `npm run lint` exit 0; `npm test` 28 pass; `npm run test:e2e -- --trace off` 13 pass |

### What changed
- `src/utils/carouselMath.ts`: on phones (<600px) the hero strip is sized so prev, centre and next fill the width between the 20px margins; `isHeroWingSlotShown` hides the outer copies (offset ±2…±5).
- `src/index.css`: `@media (max-width: 599px)` keylight widened and lightened, daylight shaft's dark tail lifted, window shadows slightly lighter.
- `src/hooks/useSunScroll.ts` + `SunlitStudioBackdrop.tsx`: the two window-shadow layers get the exact `--sun` on themselves each frame; `:root` gets it in 1/16 steps (0.26px of shadow drift per step).
- `src/components/StudioHero.tsx`: the deck snap waits until all fingers are off the screen.

### UNPROVEN
- Real iOS Safari and Android Chrome feel (momentum, address-bar collapse). Measured only in Chromium phone emulation.

### Note
- On phones the hero's PromptWorks Studio Flagship card (offset -2) is no longer shown; it was a 15px sliver at the edge before. It is still reachable through Prev/Next in the Terra Studio drawer.

### Next action
- Open the deployed preview on a real phone and swipe through hero → deck once.

# Status — full case-study pages inside the site (2026-12-09)

Branch `claude/busy-bohr-yxfor6`. Locks not loaded: this repo has no DECISIONS.md or DESIGN_SPEC.md.

## Round 6: contact form moved over from the old site (Resend)

The Contact window now holds the old site's form (name, email, scope, timeline, brief, hidden honeypot) set in this site's own type, underline fields and pill. A Cloudflare Pages Function (`functions/api/inquiries/notify.ts`) emails each inquiry through Resend with the visitor as reply-to, using the old site's validation, email layout, Origin check and size limit.

### PROVEN

| Claim | Evidence |
| --- | --- |
| Typecheck and lint clean | `npx tsc --noEmit -p .` exit 0; `npm run lint` (now also lints `functions/`) exit 0 |
| Unit tests pass | `npm test`: 27 pass, 0 fail (10 new: validation, header-injection-safe name, honeypot, HTML escaping, Resend payload, 405/403/415/400/413 refusals, 503 without settings, 502 on Resend failure or network error, rate limiter) |
| E2E pass | `npm run test:e2e -- --trace off`: 13 pass, 0 fail (3 new: send and confirm with the exact posted fields; field checks before sending and a failed send keeps what was typed; phone window fits and scrolls to Send) |
| The Function bundles for the Workers runtime | `esbuild functions/api/inquiries/notify.ts --bundle --format=esm --platform=neutral`: 7.4 KB, no Node imports; the bundle run with a mocked Resend returned 200 and the right recipient and subject |
| Site fonts and colours only | Computed styles inside the Contact window at 1440 and 390: Geist and Geist Mono; ink at 1, .85, .75, .7 (plus the pill's white label); field rules ink/30; sizes 10.5 / 11 / 12.5 / 14 / 16 / 23px, all already in the site |
| Every Scope and Timeline option fits its field | Canvas text measurement at 390, 640, 768, 1024, 1440: widest option 242px, narrowest field 260px |
| Other header windows unchanged | Studio, Talents, Services, Gallery at 1440×900 and 390×844, old build vs new: differences of 3–4/255 only around the animated button orb |
| 0 console errors | `scratchpad/contact.cjs`, desktop and phone, open → error → sent |

### Deliberate changes from the old form
- Scope and timeline are dropdowns instead of rows of pills, so the form fits the site's 480px Contact window.
- The old left column (studio, based in, coordinates, smiley) is not copied; the window keeps this site's own heading and facts.
- The inbox address is a setting (`INQUIRY_TO_EMAIL`), not in the code, because this repo is public.
- Inputs are 16px so iOS Safari does not zoom in on focus.

### BLOCKED
- A real send: needs `RESEND_API_KEY` and `INQUIRY_TO_EMAIL` on the Pages project and a deploy. Cloudflare's build of the Function (wrangler) could not run here; checked with esbuild instead.
- Rate limiting: Pages Functions have no rate-limit binding configured; needs a WAF rate-limiting rule on `/api/inquiries/notify`.

### UNPROVEN
- That `hello@promptworkstudio.com` is a verified Resend sender (the old site's config uses it).
- Real iOS Safari and Android Chrome.

### Not changed
- The "Direct Email" row and the Prices page still show `hello@promptworks.studio`, a domain not on this Cloudflare account.

### Next action
- Set the three settings on the Pages project, redeploy, send one test inquiry from pw-hero-carousel.pages.dev, then move the apex.

## Round 5: domain switch to promptworkstudio.com

### PROVEN

| Claim | Evidence |
| --- | --- |
| Canonical, og:url, og:image, twitter:image, sitemap and robots point at `https://promptworkstudio.com/` | `grep -n promptworkstudio dist/index.html dist/robots.txt dist/sitemap.xml` after `npm run build` (exit 0): 6 lines; `grep -rn "promptworks\.studio" index.html public` returns nothing |
| Nothing else broke | `npm run lint` exit 0; `npm test`: 17 pass; `npm run test:e2e -- --trace off`: 10 pass |

### Not changed
- Contact email `hello@promptworks.studio` (`src/data/studioData.ts:3`). Switching it to the new domain would bounce mail unless that mailbox exists.

### BLOCKED
- Whether `https://promptworkstudio.com/` serves this site and `og-image.jpg`: unreachable from this environment (curl code 000). Check from a browser, or with Facebook's Sharing Debugger after deploy.

### Next action
- Contact button (finding 61): done in round 6.

## Round 4: Osmolality case-study page

Source: `rtorres886220-spec/smart-bottle-` @ `dd85079` (public; cloned read-only). The live page tells the story on a scroll-driven three.js model. Here it uses the same four renders and three lid-screen faces that page ships for its no-WebGL version, converted to webp under `public/assets/work/osmolality-*.webp` (188 KB total). three.js is not pulled into this site.

### PROVEN

| Claim | Evidence |
| --- | --- |
| Typecheck and lint clean | `npx tsc -b` exit 0; `npm run lint` exit 0 |
| Unit tests pass | `npm test`: 17 pass, 0 fail |
| E2E pass | `npm run test:e2e -- --trace off`: 10 pass, 0 fail. Test 6 now covers all six projects scrolling to their page |
| Text coverage | Script over the source `index.html` `<main>`: 32 text nodes (headings, body, callouts, specs, status note, Reserve), all present |
| Site fonts and colours only | Same computed-style audit as round 3: text ink (plus the pill's white label); borders ink/15 and ink/10; rounded corners only on the site's pill; sizes 10.5 / 11 / 12.5 / 13.5 / 16 / 23 / 43.2px, all already used by the other studies |
| No clipped or overflowing content | Playwright at 390, 768, 1024, 1280, 1440: 0 truncated, 0 overflow |
| Showcase button scrolls to the page, 0 console errors | e2e test 6; `scratchpad/cs.cjs` at 1440×900 and 390×844 |

### Deliberate changes
- Plate button relabelled "Visit Osmolality Site" → "View Osmolality Showcase", matching the other five, because it now scrolls to the page instead of leaving the site.
- The 3D scroll story, loading curtain and scroll cue are not reproduced; their content is shown with the renders.
- The Reserve email form is not copied: on this site it would collect addresses that reach no one. Its heading ("Get early access") stays, and a "Reserve" pill opens the live page's form.
- Section labels use the source's own words where it had them ("Specs", "Reserve"); "The lid", "The grip", "Anatomy" and "The base" name the acts, which the source labels only by id.

### UNPROVEN
- Real iOS Safari and Android Chrome.
- That `https://osmolality.promptworkstudio.com/#act-reserve` is live (could not be fetched from this environment).

## Round 3: case-study detail pages for Material, Agentworks, Libra, VidioAi, Sidekick

Each project's drawer now continues below its first screen into the full case-study page. The page content comes from the showcase pages and is set in this site's own type, colours, hairlines and grid. The first screen of each drawer is unchanged. Its "View … Showcase" button now scrolls down to the page instead of opening the old external page.

### PROVEN

| Claim | Evidence |
| --- | --- |
| Typecheck and lint clean | `npx tsc --noEmit -p .` exit 0; `npm run lint` (oxlint --deny-warnings src e2e) exit 0 |
| Unit tests pass | `npm test`: 17/17 |
| E2E 10/10 pass | `npm run test:e2e -- --trace off`: 10 pass, 0 fail. Test 6 updated: the five projects with a page scroll to it with no URL hash; Osmolality still links out |
| First screen of the site and drawer unchanged | Pixel diff vs the HEAD build at 1440 and 390: only the animated button orb differs |
| Only site fonts and colours in the pages | Computed-style audit of every text node, border and corner radius: text is ink or daylight (plus the white label of the site's own pill); fonts are Geist and Geist Mono; rounded corners only on the site's pills and dot markers. Exception: the Libra exhibits use Libra's own colours and Plus Jakarta Sans, because they show Libra's system |
| No text smaller than the site's 10.5px label | grep of `text-[9.5px]`/`text-[10px]` in src: none |
| No clipped or overflowing content | Playwright at 390, 768, 1024, 1280, 1440: 0 truncated labels, 0 elements past the viewport |
| Interactions work | `scratchpad/interact.cjs`: wheel scroll in drawer; Showcase button scroll; builder toggle; "Use this as my brief"; run → approve (1 approval, Completed); run → decline; stack explorer (shows memory.yaml); Libra system switch, polarity, specimen typing, redlines/hit area/focus toggles; arrow keys inside inputs do not change plates; VidioAi format select; Sidekick back to top; Escape closes; 0 console errors |
| Text coverage | Every text node of the five source pages is present, except the items under "Deliberate changes" |

### Phone fixes found during verification
- Material pricing: below 640px the comparison table becomes two stacked plan blocks (Pro, Enterprise) with the same rows; the table is unchanged at 640px and up.
- Libra pill anatomy: drawn at 125% below 640px (200% above); the corner label shows the real zoom.
- Libra glyph plate: the lines and labels follow the plate's real width, so CAP HEIGHT, X-HEIGHT and BASELINE are no longer cut off on phones.
- Libra palette: 3 columns only from 1280px wide; the 10-colour strip splits into two rows of 5 on phones.
- VidioAi speed bar: labels never truncate.

### Deliberate changes from the source pages
- Libra parity text reworded. The source says this page reads its tokens live from its own stylesheet; here the tokens are a fixed copy, so the text names the original page instead.
- Libra: "Rebuilt in live CSS + SVG", "· read at runtime" and "Skip intro" left out. The minimum-contrast stat reads "measured from its tokens".
- Agentworks: the phone-only floating bar ("agents · See blueprint ↓") was left out. The site has no floating bars.
- Navigation labels ("Facts", "Product overview") were left out. The drawer is one page with no in-page nav.

### BLOCKED (resolved in round 4)
- Osmolality full page: was blocked here; built in round 4 from the smart-bottle- repo.

### UNPROVEN
- Real iOS Safari and Android Chrome: only checked in Chromium at phone sizes.

### FAKE
- None. The example data in the Material feed, Agentworks run simulator and blueprint is labelled as illustrative on the page, as it is in the source.

### Next action
- Review the drawer pages on PR #4's preview. Then pick the domain/canonical change and the contact button (kept for last).

---

# Status — mobile layout, brand name, error-screen focus (2026-12-09)

Branch `claude/busy-bohr-yxfor6`. Locks: DECISIONS.md and DESIGN_SPEC.md do not exist in this repo, so none were loaded or touched.

## Round 2: mobile fixes (findings 1, 2, 3, 4, 6), brand name (58), reload focus (29)

### PROVEN

| Claim | Evidence |
| --- | --- |
| Typecheck and lint clean | `npx tsc --noEmit`, `npx oxlint --deny-warnings src e2e`: exit 0 |
| Unit tests pass | `npm test`: 17/17 (new test for the short-screen stack fit; phone metrics asserted) |
| E2E: 10 of 10 pass | `npm run test:e2e`: 10 pass, 0 fail (was 9/10; the phone header test now passes against the new phone rules) |
| Desktop 1440x900 and 1280x720 unchanged | Screenshots at 3 scroll stops, old build vs new: identical outside the two animated button orbs, which also differ between two runs of the old build |
| Phone header readable, no overlap | 390x844, 375x667, 412x915: links 11px (was 7.28px), tap height 44px (was 28px), two rows, no overlap (measured with Playwright) |
| Landscape phone stack clears the project index | 844x390: front card ends above the index (was covering it), screenshot checked |
| Tapping the front card on a phone opens its case study | Playwright touch tap at 390x844, old and new builds both open the dialog |

### Decisions made (where the phone can't match desktop)

- Under 600px wide the header uses two rows: Contact, PRICES and the signature on top; STUDIO, TALENTS, SERVICES, GALLERY below. All items stay visible (no hamburger menu).
- Under 600px wide the headline sits above the $150 block instead of beside it. The headline fills the screen width (about 40px on a 390px phone); body text is 15px, buttons 12.5px.
- Under 600px wide the project stack is the screen width minus 20px margins (was a fixed 280px).
- On short screens (phones held sideways) the settled stack shrinks to fit between the header and the project index. Screens with room keep the old framing exactly.
- Header text never drops below 10px on wider screens (11px on phones). Laptop sizes above that are unchanged; 1024x620 and 720x900 windows get slightly larger header text.

### Brand name

- Every "Promptworks" and "PROMPTWORKS" written in text now reads "PromptWorks", matching the signature: page titles, meta tags, case-study text, credits, error screen, README, and the showcase HTML pages.
- Left as is: all-caps display type (the "PROMPTWORKS STUDIO" watermark; CSS-uppercased labels look the same either way), domains, file names, and text baked into images.

### UNPROVEN

- Phone layouts were tested in headless Chromium with phone viewports, not on a real iPhone/Android or in Safari.

### Still open

13, 14, 15, 16, 17, 18, 19, 20, 21, 24, 31, 33, 40, 52, 53, 54, 55, 56, 57, 60, 61.

### Next action

Decide on the hero images (findings 15–18): resize the 2 JPGs and 2 WebPs for the web. On phones they are about 90% of the first page load.

---

# Earlier round: audit fixes with no visual change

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

## Prices page copy audit (2026-12-12)

Follow-up: copy rewritten in plain language using only facts already on the page (no new numbers or promises). Tier names Launch Special kept (home hero and e2e tests use it); Studio Website -> Full Website, Custom Flagship -> Fully Custom, Contact Us price -> By Quote. "Transparent" and the repeated custom/bespoke/editorial/flagship wording removed. Contact window line updated to the new tier name.

- PROVEN (rewrite): `npm run typecheck` exit 0; `npm run lint` exit 0; `npm test` 36 pass, 0 fail; `npm run test:e2e -- --trace off` 21 pass, 0 fail; Playwright screenshots at 1440x900 and 390x844, no text overflow in any `#prices-page p`.
- Still open: "Special" (no end date), "Quick turnaround" (no number), contact window "Starting At: $150", home "Built to convert from day one".

- PROVEN: findings come from the visible strings in `src/data/studioData.ts:286-336` (PRICING_TIERS) and `src/components/PricesPage.tsx`. Counts by hand from those strings: "custom" 4, "studio" 4, "editorial" 3, "flagship" 3, "launch" 3, "bespoke" 2, "tailored" 2; five different "ask us" phrases (Contact Us, Tailored quote, Request a quote, Custom Inquiry, Contact the studio).
- FALSE / UNPROVEN on the page: "Transparent" (tier 2 is "Starting at", tier 3 has no price); "Special" (no end date or limit); "Fast turnaround" (no number); "warm palette" promised to every client.
- BLOCKED: rewrite needs facts only the owner has: turnaround in days, revision rounds, whether $150 includes hosting and domain, what raises $397, a floor price for the third tier, whether ongoing care plans exist.
- Locks: DECISIONS.md and DESIGN_SPEC.md do not exist in the repo; none touched.
- Next: owner answers the six facts above, then apply the replacement copy.

### Prices page: owner's copy applied word for word (2026-12-12)

- Owner supplied every string; applied verbatim in `src/data/studioData.ts` (PRICING_TIERS) and `src/components/PricesPage.tsx`. Buttons unchanged except labels (Get started, Start a project, Discuss your project, Contact the studio →). Subheading and footer sentence now render in sentence case, as written by the owner.
- PROVEN: `npm run typecheck` exit 0; `npm run lint` exit 0; `npm test` 36 pass, 0 fail; `npm run test:e2e -- --trace off` 21 pass, 0 fail; Playwright screenshots 1440x900 and 390x844, no text overflow in `#prices-page p`.
- Note: at 1440x900 the page is now about 1010px tall, so the footer needs a short scroll (it was about 930px before).

### Prices page: rendered gallery backdrop (2026-12-12)

Owner rejected the window-light backdrop (8fab8bc) as a recolour of the home page, and a WebGL noise field as generic. Owner then supplied a reference (dark gallery: rim-lit concrete monolith, glass partitions, glossy floor) and asked for it with sensible improvements, no text changes, prices page only.

Built: `src/components/GalleryBackdrop.tsx` shows a rendered plate (`src/assets/prices/gallery-desktop.webp` 2880x1800, 23 KB; `gallery-phone.webp` 1080x2340, 11 KB), pinned to the viewport, lights fade up on load (off for reduced motion). Scene source and render steps: `scripts/prices-gallery/`. Improvements over the reference: monolith's near edge sits on the tier 2/3 divider; light kept in the title/subheading gap (barn door under the hidden spot); no light strips behind text; separate phone framing; text halo; secondary text opacity raised (75-85% to 90-92%); title rule toward the monolith. Page wording unchanged.

PROVEN
- Contrast, text vs plate within 6 CSS px of glyphs (`scratchpad measure2.py` on Playwright shots): desktop 1440x900 top and scrolled-to-bottom, phone 390x844 at 0/30/65/100% scroll. All text >= 4.5:1; "$397" (large display) 4.1:1, above the 3:1 large-text bar.
- `npm run typecheck` exit 0; `npm run lint` exit 0; `npm test` 36 pass 0 fail; `npm run test:e2e -- --trace off` 21 pass 0 fail (after stopping a manual `vite preview`, which blocks the suite's own server with a command lock).
- Fixed regression from 8fab8bc: its duplicate `.darkroom-grain` overrode the home page darkroom grain; duplicate removed.

UNPROVEN
- Real devices (Safari/iOS fixed positioning, wide 21:9 or tall tablet crops of the plate).
- Owner approval of the look.

Locks: DECISIONS.md / DESIGN_SPEC.md not in repo (locks not loaded).
Next action: owner reviews screenshots; then commit and push to PR #18.

## Prices page: glossy wave backdrop with wave lights (2026-12-13)

Built: `GalleryBackdrop.tsx` now shows a Cycles render of layered black lacquer sheets (`src/assets/prices/waves-desktop.webp` 2880x1800, 81 KB; `waves-phone.webp` 1080x2340, 52 KB), lit to match the owner's glossy sphere reference. `WaveLights.tsx` (WebGL2) lights the lamps set into the sheets: fixed positions from `lamps-desktop.json` (766 lamps) / `lamps-phone.json` (799), fading on and off in travelling waves. Colours: reference teal-cyan and the hero beige `#e9d8bf`. Price boxes, subtitle and footer sit on frosted glass. Scene source: `scripts/prices-gallery/` (old monolith gallery.py/post.py and gallery-*.webp removed). Page wording unchanged (diff shows only classes/attributes; STUDIO/PRICES wrapped in spans).

PROVEN
- `npx tsc -p . --noEmit` passes; `npx oxlint --deny-warnings src e2e functions` exits 0.
- `npm test`: 36 pass, 0 fail. `npm run test:e2e -- --trace off`: 21 pass, 0 fail. `npm run build` succeeds.
- Contrast (glyph median vs brightest 5% of background within 6 px, lights on, 4 moments, desktop top/bottom, phone 4 scroll points): all page text >= 4.5:1 except the pill buttons, where the pill rim/icon sits inside the 6 px ring (header "Contact" 2.3-3.2 strict, 10.3:1 against its own fill; "Get started" 4.4 at one moment).
- Reduced motion: one still frame (state "still"). Hidden tab: 0 animation callbacks. Main-thread cost per frame: p50 0.5 ms, p95 0.6 ms (headless Chromium).

UNPROVEN
- GPU cost of the light layer and of backdrop-filter on real phones (headless uses software GL).

BLOCKED / FAKE: none. Locks: DECISIONS.md / DESIGN_SPEC.md not present.

Next action: check on a real phone after deploy; then stop polishing this page and put the time into client outreach.

## 2026-12-13: Prices backdrop, grey removed
- PROVEN: grey wave plate removed from the Prices backdrop; only black plus the animated lamps remain. `npx tsc --noEmit` passes and `vite build` succeeds. A Playwright screenshot at 1440x900 of `/#prices` shows no grey and no `<img>` in `.gallery-backdrop`.
- UNPROVEN: phone layout not screenshotted.
- Locks touched: none. The earlier note asking for a glossy lacquer reflection backdrop is overridden by the owner's request to remove all grey.
- Next: check on a phone.

## 2026-12-13: Prices backdrop, 4D Clifford torus
- Built: `src/components/CliffordTorus.tsx` (WebGL2) replaces the lamps in `GalleryBackdrop.tsx`. 400 loops x 127 segments = 50,800 line segments on (cos u, sin u, cos v, sin v)/sqrt2; 4D simplex noise (ripple 0.17 of radius) in the vertex shader; XW and YZ rotation about 12 and 10 deg/s; 4D eye distance 2.6, then 3D perspective; additive blend, stroke #3A55AD at alpha 0.125. Centred, sized to about 0.36 of viewport height as the radius.
- PROVEN: `tsc --noEmit` exit 0; `npm run lint` exit 0; `npm test` 36 pass 0 fail; `npm run test:e2e -- --trace off` 21 pass 0 fail. Playwright (swiftshader) screenshots of the torus alone at t = 0, 4, 8, 12, 16, 20 s and of the real page at 1440x900 and 390x844. Worst text contrast over 10 time points (backdrop with text hidden, 97th percentile background luminance in each text box, desktop top/bottom, phone 0/50/100% scroll): desktop 7.24:1, phone 4.62:1 ("Back to home"); gradient-filled title text not measured.
- UNPROVEN: match to the reference video's measured sizes (hourglass height 60%, flare 38% of width, waist ratio 1.5x); only the overall scale was set from them. GPU cost on real phones (headless uses software GL). Safari/iOS.
- FAKE/estimated: DIST4 2.6, CAM3 4.2, ripple 0.17, noise frequency, rotation rates (spec marked these as estimates).
- Locks: DECISIONS.md / DESIGN_SPEC.md not in repo. `WaveLights.tsx`, `lamps-*.json` are now unused; kept for easy revert.
- Next: owner reviews the screenshots and says whether this is the Prices backdrop they meant; then push.

## 2026-12-13: Torus backdrop, bristles then sparser and darker
- Built: each of the 400 rings is 127 separate slanted bristles (50,800 segments, no longer chained into loops); 5 bands (BAND_PULL 0.97), bristle half-length 0.045, per-bristle brightness `pow(h,5)`, arcs fade out where slow noise dips, alpha 0.05, 36 grey dust dots.
- PROVEN: `tsc --noEmit` 0; `npm run lint` 0; `npm test` 36 pass 0 fail; `npm run test:e2e -- --trace off` 21 pass 0 fail. Fixed-timestep Playwright (swiftshader) frames at t = 4, 8, 12, 16 s, a 14 s clip, and page stills at 1440x900 and 390x844.
- UNPROVEN: match to the owner's recording (judged by eye only); text contrast after this change (not re-measured; the backdrop is darker than the version measured on 2026-12-13, worst case then desktop 7.24:1, phone 4.62:1); GPU cost on real phones (3 noise lookups x ~101,600 vertices per frame).
- Known weak point: on the Prices page the frosted panels hide most of the torus; it only shows faintly above and between the cards.
- Next: owner reviews the clip; if the backdrop should be seen, enlarge or offset it, or move it to a page without panels.

## 2026-12-13: Torus rebuilt from a frame study of the owner's recording; dead code removed
- Study (owner's 15 s recording, 30 frames at 2 fps, full-resolution crops): the strands run along the tube (torus meridians, u fixed), not round it; the bright rings are light travelling along the strands, not gaps; the pinched, flared tube is the inside of the torus hole under near-stereographic 4D projection, with the outer half fading to wisps.
- Built (`src/components/CliffordTorus.tsx`): 400 meridian loops x 127 segments = 50,800 line segments; per-strand sideways wander (hair fan); 4D simplex swell 0.07; XW 0.16 rad/s, YZ -0.12 rad/s (screen plane), upright hourglass at 6 s; 4D eye at 1.3, 3D camera 6 with 0.3 rad fixed pitch, one homogeneous divide so the GPU clips behind the eye; 7 travelling light bands with soft glow and crisp core; violet-indigo dim strands, cobalt/steel-blue bands; 4 grey dust dots.
- Dead code removed: `WaveLights.tsx`, `src/assets/prices/lamps-desktop.json`, `lamps-phone.json`, `scripts/prices-gallery/` (6 files: wave-plate and lamp render scripts), five `data-lamp-clear` attributes, the "monolith" comment, the `.gallery-backdrop` beige glow rule (hidden behind the opaque canvas). `GalleryBackdrop.tsx` renamed `PricesBackdrop.tsx`. Unused-file, unused-CSS-class and unused-dependency scans found nothing else.
- PROVEN: `tsc --noEmit` 0; `npm run lint` 0; `npm test` 36 pass 0 fail; `npm run test:e2e -- --trace off` 21 pass 0 fail; `npm run build` succeeds. Brightness vs the recording (6 matched frames, 1811x988, crop 60..1780 x 20..940): mean luminance 0.53 ref / 0.55 mine; pixels > 20: 0.449% / 0.510%; pixels > 60: 0.039% / 0.052%. Frames at 20-60 s: no blow-outs, mean 0.57-0.75. Text contrast over the backdrop (97th-percentile background per text box, t = 2-30 s, desktop top/bottom, phone 0/50/100%): worst desktop 7.24:1, phone 7.17:1; gradient-filled title not measured.
- UNPROVEN: motion path matches the recording only roughly (judged by eye); GPU cost on real phones (3 noise lookups x ~101,600 vertices per frame; headless used software GL); Safari/iOS.
- Known weak point: on the Prices page the frosted panels hide most of the tube; it shows above and between the cards.
- Locks: DECISIONS.md / DESIGN_SPEC.md not in repo.
- Next: owner reviews side-by-side video; check on a real phone.

## 2026-12-13: Completeness audit (read-only, no code changed)
- PROVEN: CI on `main` passes (GitHub check runs: "Cloudflare Pages" success, "check" success). Every page in the README exists: hero, darkroom stack, case-study drawer, prices, contact form, 5 showcase pages, robots.txt, sitemap.xml, og-image, favicon.
- Still open: contact window copy (`studioData.ts:401-407`: "Starting At: $150 Launch Special", "Fast-Track", "bespoke digital product showcase") was left out of the owner's word-for-word prices copy pass. No privacy note next to the contact form, which collects name and email. Showcase pages never reviewed (Sidekick scrolls sideways on phones, Material's price table is cut off). Client and portfolio claims (finding 57) not verified. Older audit findings still listed open: 13-21, 24, 29, 31, 33, 40, 52-61.
- UNPROVEN: that the contact form sends mail in production (needs `RESEND_API_KEY` and `INQUIRY_TO_EMAIL` on Pages). Every round's real-phone check (iOS Safari, Android Chrome).
- BLOCKED: promptworkstudio.com (proxy 403 here). A normal browser can open it.
- FAKE: none. Locks: DECISIONS.md / DESIGN_SPEC.md not in repo.
- Next: send one real inquiry through the live form from a phone.

## 2026-12-13: Closing Contact button at the end of the darkroom
Built from the owner's four reference frames (pill with silver hairline rim, black disc with a thin moving ring of light). "Home" became "Contact" and the house became an envelope. It opens the Contact window.

- Transition, all driven by scroll (it plays backwards when scrolling up): past the last card (Sidekick) there is one more scroll step. The name under the card fades. The card draws in to a capsule where it stands, leaning back and righting itself while its picture goes dark. Light runs along the new rim outward from the ring end, with a bright leading edge. A spark lights the ring clockwise from the top. Then the envelope and the word come in. The settle snaps onto the button like any card.
- Ring colours were read off the reference frames every 15deg (`.closing-ring-a` = frame 1, `.closing-ring-b` = frame 2). The two layers turn opposite ways and trade strength, so the colours shift and the dark gaps travel. Not a 3D object: the depth comes from lighting (top-lit body, recessed disc, light spilling inward from the ring, glint on the top straight, floor reflection) plus the darkroom's existing mouse tilt.
- Size: 84px tall on desktop (238px wide), 58px on phones (165px wide).
- Files: `src/components/ClosingContactButton.tsx` (new), `src/components/StudioHero.tsx`, `src/utils/carouselMath.ts` (`END_SCROLL_VIEWPORTS`, `endT`, one extra snap step), `src/index.css` (`.closing-*`), tests.

PROVEN
- `npx tsc --noEmit` exit 0; `npm run lint` exit 0; `npm test` 36 pass, 0 fail; `npm run test:e2e -- --trace off` 22 pass, 0 fail. The new e2e test covers: the card is visible and the button absent at the last card; one wheel notch settles at the page end on the button; the card is hidden; the button is focusable, centred within 1px on the card's box and at least 58px tall; clicking opens the Contact dialog; one notch back restores the card.
- Playwright frames at 1440x900 and 390x844 with no console errors. Clicking the button opened the "New Business & Commissions" dialog.

UNPROVEN
- Real iOS Safari / Android Chrome. Main risks: CSS masks using `calc(var())` inside gradient stops, and `mix-blend-mode` on the ring.
- How the transition feels on a real trackpad or phone swipe (judged only from frames here).
- Owner approval of the look.

BLOCKED: real devices not reachable from this environment. FAKE: none. Locks: DECISIONS.md / DESIGN_SPEC.md not in repo.
Next: owner scrolls to the end on a laptop and a phone.

## 2026-12-13: Contact form copy and options replaced
- Changed: modal header "New Project Inquiries", headline, intro, price table (Launch Special $150 one-time / Full Website from $397 / Custom Projects project-based); field labels, placeholders, both dropdown lists (`src/utils/inquiry.ts`, also used by the email function), footer "No mailing lists. Just a reply about your project." + "Same-day responses", button "Send Message", confirmation now promises a same-day reply. Direct-email row removed from the modal (not in the supplied copy). e2e test updated to the new labels/options.
- PROVEN: `tsc --noEmit` 0; `npm run lint` 0; `npm test` 36 pass 0 fail; `npm run test:e2e -- --trace off` 21 pass 0 fail. Playwright screenshots of the open modal at 1440x1000 and 390x844 checked by eye.
- UNPROVEN: live email delivery with the new option values (needs the deployed function).
- Locks: DECISIONS.md / DESIGN_SPEC.md not in repo.
- Next: deploy and send one test inquiry.
