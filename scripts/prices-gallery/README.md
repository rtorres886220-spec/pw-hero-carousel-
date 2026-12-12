# Prices page gallery plates

`src/assets/prices/gallery-desktop.webp` and `gallery-phone.webp` are rendered
from `gallery.py` (Blender, Cycles) and graded with `post.py`.

```bash
python3 -m venv .venv-blender && .venv-blender/bin/pip install bpy==5.3.1 numpy pillow
.venv-blender/bin/python gallery.py -- --w 2880 --h 1800 --samples 64 --out desk.png
.venv-blender/bin/python post.py desk.png desk-graded.png
.venv-blender/bin/python gallery.py -- --variant phone --tilt 98 --glow 0.6 --pool 500 --w 1080 --h 2340 --samples 64 --out phone.png
.venv-blender/bin/python post.py phone.png phone-graded.png
```

Then save each graded PNG as WebP (quality 82) over the files in
`src/assets/prices/`.

Layout constraints the scene is built around (1440x900 prices page):

- The monolith's near vertical edge sits on the divider between the second
  and third tiers (about 64% across).
- The bright light stays in the gap between the title and the subheading;
  a barn door under the hidden spot gives the glow a lower edge.
- The floor line sits below the tier bullet lists. No light strips cross text.
- Every text element must stay at or above 4.5:1 against the plate,
  including when the page is scrolled to the bottom and on phone.
