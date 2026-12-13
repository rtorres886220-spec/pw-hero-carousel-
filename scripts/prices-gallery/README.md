# Prices page wave backdrop

The prices page backdrop is a Blender (Cycles) render of layered black lacquer
sheets with rolled edges, plus a live WebGL layer that lights the small lamps set
into the sheets (`src/components/WaveLights.tsx`).

## Files

- `waves.py`: the scene. It builds the sheets, the lamp lenses and the camera,
  renders the plate, and exports every visible lamp (screen position, perspective
  ellipse, sheet, row, position along the sheet) for one camera.
- `studio_env.py`: a procedural studio light map. Rectangular softboxes are
  painted into an equirectangular environment by direction, size, gradient and
  edge, like a photographed studio HDRI but placed by number.
- `studio_waves.json`: the softbox layout. It is the layout that was matched to
  the owner's glossy black sphere reference (crisp-edged, graded, mostly mid-grey
  reflections on a deep black base).
- `gpost.py`: the grade. Neutral shadows, true black, no bloom, no blur, no grain.
- `pack_lamps.py`: converts a lamp export into the compact fixed-point JSON the
  page loads (`src/assets/prices/lamps-*.json`, stride 10).

## Render

Needs the `bpy` Python module (Blender 5.x as a pip package) plus `numpy`, `pypng`
and `Pillow` in the same environment.

```bash
python waves.py -- --w 2880 --h 1800 --samples 128 --envw 4096 --dx 0.05 --out wd.png --lamps lamps-desktop.raw.json
python gpost.py wd.png wd-g.png
python waves.py -- --variant phone --w 1080 --h 2340 --samples 128 --envw 4096 --dx 0.05 --out wp.png --lamps lamps-phone.raw.json
python gpost.py wp.png wp-g.png
python pack_lamps.py lamps-desktop.raw.json ../../src/assets/prices/lamps-desktop.json
python pack_lamps.py lamps-phone.raw.json ../../src/assets/prices/lamps-phone.json
```

Then encode the graded PNGs as WebP (quality 90, method 6) to
(The rendered plates are no longer shipped: the Prices backdrop now shows only the lamps on black.)

The plate and its lamp file must always come from the same run: the lights are
placed by the exported coordinates, so a plate re-rendered with a changed camera
or geometry needs a fresh lamp export.

## Lights

The plate shows every lamp switched off. `WaveLights.tsx` draws each lit lamp on
top at its exported position and fades it on and off in slow travelling waves
(the lamps never move). Colours: teal-cyan `(0.30, 0.76, 0.84)` from the wave
reference, and the hero beige `--color-daylight` `#e9d8bf` in patches. Lamps fade
out near small text (`[data-lamp-clear]` and the header links), and reduced
motion shows one still frame.
