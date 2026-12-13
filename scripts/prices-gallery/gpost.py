"""Grade for the gloss plates: neutral shadows, warm highlights, true black.
No bloom, no blur, no grain. Reads Blender's 16-bit PNG, writes 8-bit PNG
(and optionally keeps 16-bit precision for the encoder)."""
import sys
import numpy as np, png
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
r = png.Reader(filename=src)
w, h, rows, info = r.asDirect()
a = np.vstack([np.asarray(row, np.float64) for row in rows]).reshape(h, w, info['planes'])[..., :3]
a /= (2 ** info['bitdepth'] - 1)
lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
lum = (0.2126 * lin[..., 0] + 0.7152 * lin[..., 1] + 0.0722 * lin[..., 2])[..., None]
wgt = np.clip((lum - 0.02) / 0.25, 0, 1) ** 0.8
lin = lum + (lin - lum) * (0.4 + 0.6 * wgt)
lin = np.clip((lin - 0.0015) / (1 - 0.0015), 0, None) ** 1.05
out = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * np.clip(lin, 0, None) ** (1 / 2.4) - 0.055)
out = np.clip(out, 0, 1)
np.save(dst + '.npy', out.astype(np.float32))
Image.fromarray((out * 255 + 0.5).astype(np.uint8)).save(dst)
print('graded', dst)
