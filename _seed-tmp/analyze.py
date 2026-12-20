# -*- coding: utf-8 -*-
import numpy as np
from PIL import Image
from collections import Counter

SRC = r"C:\Users\Administrator\Desktop\qunxiong\群雄争霸边界版.png"
W, H = 1536, 1024
EXCLUDE = [(0, 15, 148, 345), (1380, 10, 1536, 205)]

img = Image.open(SRC).convert("RGB")
rgb = np.asarray(img).astype(np.int16)
R, G, B = rgb[:,:,0], rgb[:,:,1], rgb[:,:,2]
luma = (0.299*R + 0.587*G + 0.114*B)

region = np.ones((H, W), bool)
for x0, y0, x1, y1 in EXCLUDE:
    region[y0:y1, x0:x1] = False

# sample colors in work region
ys, xs = np.where(region)
idx = np.random.default_rng(0).choice(len(xs), size=min(200000, len(xs)), replace=False)
px = rgb[ys[idx], xs[idx]]

# quantize to 16-level bins
q = (px // 16) * 16
keys = [tuple(v) for v in q]
cnt = Counter(keys)
print("Top quantized colors in work region:")
for k, c in cnt.most_common(40):
    print(f"  RGB{k}: {c}")

# luma histogram
lh = luma[region]
print("\nLuma percentiles:", [int(np.percentile(lh, p)) for p in (1,5,10,25,50,75,90,95,99)])

# darkness threshold candidates
for th in (40, 50, 60, 70, 80, 90, 100, 110, 120):
    n = int((lh < th).sum())
    print(f"  luma<{th}: {n} ({100*n/len(lh):.2f}%)")

# sea detection: blue-ish
sea = (B - R > 5) & (luma > 60)
print(f"\nsea-ish B-R>5&luma>60: {int((sea&region).sum())} ({100*(sea&region).sum()/region.sum():.2f}%)")

# non-sea non-dark = color fills
fill = region & (~sea) & (luma >= 70)
print(f"fill-like: {int(fill.sum())}")

# sample fill colors more carefully
fys, fxs = np.where(fill)
fidx = np.random.default_rng(1).choice(len(fxs), size=min(300000, len(fxs)), replace=False)
fpx = rgb[fys[fidx], fxs[fidx]]
fq = (fpx // 12) * 12
fc = Counter(tuple(v) for v in fq)
print("\nTop fill colors (quant 12):")
for k, c in fc.most_common(50):
    print(f"  RGB{k}: {c}")
