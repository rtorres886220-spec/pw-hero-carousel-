"""Grade: neutral black shadows, warm cream highlights, bloom on highlights only."""
import sys
import numpy as np
from PIL import Image, ImageFilter
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(np.float32) / 255
lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
lum = (0.2126 * lin[..., 0] + 0.7152 * lin[..., 1] + 0.0722 * lin[..., 2])[..., None]
# Pull the shadows toward neutral (no brown mud), keep highlights warm
w = np.clip((lum - 0.02) / 0.25, 0, 1) ** 0.8
lin = lum + (lin - lum) * (0.35 + 0.65 * w)
# Black point and a gentle toe so the room sits in true black
lin = np.clip((lin - 0.0025) / (1 - 0.0025), 0, None)
lin = lin ** 1.08
# Bloom: only what is already bright glows
h = np.clip((lum - 0.22) / 0.6, 0, 1) * lin
scale = im.width / 1440
hi = Image.fromarray((np.clip(h, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8))
b1 = np.asarray(hi.filter(ImageFilter.GaussianBlur(10 * scale))).astype(np.float32) / 255
b2 = np.asarray(hi.filter(ImageFilter.GaussianBlur(42 * scale))).astype(np.float32) / 255
bloom = (b1 ** 2.2) * 0.35 + (b2 ** 2.2) * 0.45
lin = lin + bloom * np.array([1.0, 0.9, 0.76], np.float32)
out = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * np.clip(lin, 0, None) ** (1 / 2.4) - 0.055)
Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8)).save(dst)
print('graded', dst)
