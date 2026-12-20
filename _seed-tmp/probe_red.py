# -*- coding: utf-8 -*-
"""Probe red border strokes on the base map."""
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = r"C:\Users\Administrator\Desktop\qunxiong\群雄争霸边界版.png"
OUT = r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp"
im = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float64)
R, G, B = im[:, :, 0], im[:, :, 1], im[:, :, 2]
luma = 0.299 * R + 0.587 * G + 0.114 * B

# Candidate red strokes (legend: 国界 = red line)
reds = {
    "r_gt_g60": (R > 140) & (R > G + 60) & (R > B + 60),
    "r_gt_g40": (R > 120) & (R > G + 40) & (R > B + 40),
    "hue_red": (R > 110) & (R > G * 1.4) & (R > B * 1.4) & (G < 130) & (B < 130),
    "dark_red": (luma < 90) & (R > G + 15) & (R > B + 15),
}
for k, m in reds.items():
    print(f"{k}: {int(m.sum())} px, mean RGB={im[m].mean(0).round(1) if m.any() else '-'}")

# Strong red for borders
border = reds["hue_red"]
# Also include dark reddish-brown strokes
border2 = border | reds["dark_red"]
print("border2", int(border2.sum()))

# Clean: remove tiny specks
border_c = ndimage.binary_opening(border, np.ones((2, 2)))
lbl, n = ndimage.label(border_c, structure=np.ones((3, 3)))
sizes = np.bincount(lbl.ravel())
keep = sizes >= 8
keep[0] = False
border_f = keep[lbl]
print(f"after open+min8: {int(border_f.sum())} px, components={int(keep.sum())}")

# Viz 1: raw red
vis = im.copy().astype(np.uint8)
vis[border_f] = [255, 0, 0]
Image.fromarray(vis).save(fr"{OUT}\red-border.png")

# Viz 2: red on dimmed base
vis2 = (im * 0.35).astype(np.uint8)
vis2[border_f] = [255, 30, 30]
Image.fromarray(vis2).save(fr"{OUT}\red-border-dim.png")

# Sample a vertical strip across 秦/晋 border (~x 740-760, y 380-420)
print("\nstrip x=735..765 @ y=390:")
for x in range(735, 766, 2):
    print(f"  x={x} RGB={im[390,x].astype(int)} hue_red={bool(border[390,x])} dark_red={bool(reds['dark_red'][390,x])}")

# Find dark stroke (original ink) that might be the real border outline
dark = luma < 70
print("\ndark luma<70:", int(dark.sum()))
# red+dark = dark red strokes
dr = dark & (R >= B - 8)
print("dark warm:", int(dr.sum()))

# Maybe borders are dark brown/black with red glow — check legend swatch color
# legend red line sample from TR box around (1400, 55)
print("\nlegend area samples y=45..70 x=1395..1420:")
for y in range(45, 75, 5):
    row = [tuple(im[y, x].astype(int)) for x in range(1395, 1430, 5)]
    print(y, row)
