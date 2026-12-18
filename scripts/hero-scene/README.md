# Hero identity scene

Source of the two images on the home hero's wall (`src/assets/hero/identity-*.webp`):
a laptop on a ledge, and a tablet, phone, card and pen on a second ledge. All three
screens show one PromptWorks brand-guidelines page laid out for desktop, tablet and phone.
The PW monogram and signature are taken from the site's own art (`public/favicon.svg`,
`src/components/PromptWorksSignature.tsx`; `signature.json` holds the signature paths).

Rendered with three.js in headless Chromium (software GL). It is a progressive render:
each pass jitters the camera and alternates a soft key light with a dome light, and the
passes are averaged. Output is a transparent PNG with the objects and their soft wall
shadows. The camera is shift-lens, so the wall plane maps 1 unit to 1 CSS px of the
1440 x 900 hero. Each piece renders only its own window (`frame`) of that screen.

`lib.js` also holds the other models and helpers from the concept round (cards,
letterhead, ribbon and so on). Only the two scenes in `scenes.js` are used.

The same renderer also makes the prices page's three tier scenes (`src/assets/tiers/tier-*.webp`,
shown by `src/components/TierScene.tsx`): `tier-scenes.js` places them, and `tiers.js` holds
their objects (page and section panels, a monitor, a torus knot on a puck) and their screen
layouts, which it adds to `lib.js` with `registerSite`. All three use one ledge, camera and
render window (`FRAME`), so the ledges line up across the columns. The client site on their
screens is a made-up bakery, "Hearth": placeholder content, not a real client.

## Re-render

```bash
cd scripts/hero-scene && npm install --no-package-lock && cd ../..
```

```bash
python3 -m http.server 4401 --bind 127.0.0.1
```

```bash
node scripts/hero-scene/render.cjs laptop,devices 512 3
```

```bash
python3 scripts/hero-scene/encode.py
```

For the prices tier scenes, render and encode their group instead:

```bash
node scripts/hero-scene/render.cjs launch,full,custom 384 3
```

```bash
python3 scripts/hero-scene/encode.py tiers
```

Run the server from the repo root (it serves the fonts from `node_modules`), and keep it
running in its own terminal while rendering. Rendered PNGs go to `scripts/hero-scene/out/`,
which is gitignored. If a crop changes in `encode.py`, change the matching image box in
`src/utils/identityScene.ts` too. If a tier scene's ledge changes width, change the `.tier-scene`
offset in `src/index.css`, which lines the ledge's front corner up with the tier text.
