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
