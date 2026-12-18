"""Crop, edge-feather and encode rendered pieces (after render.cjs).

Usage: python3 scripts/hero-scene/encode.py [hero|tiers] [out_dir]
  hero  (default) the home hero's identity scene  -> src/assets/hero/
  tiers           the prices page's tier scenes   -> src/assets/tiers/
Crops are CSS px in the 1440 x 900 screen. Hero crops must match the image
boxes in src/utils/identityScene.ts (LAPTOP_PIECE / DEVICES_PIECE); tier crops
are the whole render window (FRAME in tier-scenes.js).
"""
import os
import sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SCALE = 3
FEATHER_CSS = 12
# group: (default out dir, feather css px, {name: (render, frame origin, crop [x0, y0, x1, y1], feathered sides)})
GROUPS = {
    'hero': ('hero', FEATHER_CSS, {
        'identity-laptop': ('laptop.png', (400, 120), (436, 128, 856, 344), 'ltrb'),
        # the ledge runs off the right edge of the screen: no feather there
        'identity-devices': ('devices.png', (1020, 120), (1040, 140, 1500, 340), 'ltb'),
    }),
    # each tier scene stands on its own ledge, inside the window on every side
    'tiers': ('tiers', 10, {
        f'tier-{n}': (f'{n}.png', (520, 78), (520, 78, 920, 330), 'ltrb') for n in ('launch', 'full', 'custom')
    }),
}
GROUP = sys.argv[1] if len(sys.argv) > 1 else 'hero'
OUT_DIR, FEATHER, PIECES = GROUPS[GROUP]
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', '..', 'src', 'assets', OUT_DIR)
os.makedirs(OUT, exist_ok=True)

def ramp(n, f):
    r = np.ones(n)
    k = np.arange(f) / f
    r[:f] = k * k * (3 - 2 * k)
    return r


for name, (src, (fx, fy), (x0, y0, x1, y1), sides) in PIECES.items():
    im = Image.open(os.path.join(HERE, 'out', src)).convert('RGBA')
    box = ((x0 - fx) * SCALE, (y0 - fy) * SCALE, (x1 - fx) * SCALE, (y1 - fy) * SCALE)
    c = np.array(im.crop(box)).astype(np.float64)
    h, w = c.shape[:2]
    f = FEATHER * SCALE
    m = np.ones((h, w))
    if 'l' in sides:
        m *= ramp(w, f)[None, :]
    if 'r' in sides:
        m *= ramp(w, f)[::-1][None, :]
    if 't' in sides:
        m *= ramp(h, f)[:, None]
    if 'b' in sides:
        m *= ramp(h, f)[::-1][:, None]
    c[..., 3] *= m
    full = Image.fromarray(np.clip(np.round(c), 0, 255).astype(np.uint8), 'RGBA')
    half = full.convert('RGBa').resize((w // 2, h // 2), Image.LANCZOS).convert('RGBA')
    for img, suffix in ((full, '@3x'), (half, '@1.5x')):
        path = os.path.join(OUT, f'{name}{suffix}.webp')
        img.save(path, 'WEBP', quality=90, method=6, alpha_quality=100)
        print(path, img.size, os.path.getsize(path) // 1024, 'KB')
