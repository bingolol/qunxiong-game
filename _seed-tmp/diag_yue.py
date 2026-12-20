# -*- coding: utf-8 -*-
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

sys.stdout.reconfigure(encoding="utf-8")
SRC = r"C:\Users\Administrator\Desktop\qunxiong\群雄争霸边界版.png"
rgb = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float64)
R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
luma = 0.299 * R + 0.587 * G + 0.114 * B
H, W = 1024, 1536

# reconstruct sea same as seg.py
red = (R > 90) & (R > G + 35) & (R > B + 35) & (G < R - 20) & (B < R - 20)
red |= (R > 70) & (R > G + 28) & (R > B + 28) & (luma < 150)
from skimage import morphology
red = morphology.remove_small_objects(red, 6)
red_w = morphology.closing(red, morphology.disk(4))
red_w = morphology.closing(red_w, morphology.disk(3))
red_w &= ndimage.binary_dilation(red, morphology.disk(8)) | red

ink = (luma < 85) & (R >= B - 12)
ink = morphology.remove_small_objects(ink, 8)
li, ni = ndimage.label(ink, np.ones((3, 3), bool))
if ni:
    sizes = ndimage.sum(ink, li, range(1, ni + 1))
    drop = np.zeros(ni + 1, bool)
    for i, s in enumerate(sizes, start=1):
        if s > 1800:
            ys, xs = np.where(li == i)
            bw, bh = int(np.ptp(xs)) + 1, int(np.ptp(ys)) + 1
            if s / float(bw * bh) > 0.45 and min(bw, bh) > 18:
                drop[i] = True
    if drop.any():
        ink &= ~drop[li]
ink_w = morphology.closing(ink, morphology.disk(5))
ink_w = morphology.closing(ink_w, morphology.disk(3))
ink_w &= ndimage.binary_dilation(ink, morphology.disk(7)) | ink

blueish = (B > R + 4) & (B > 70)
coast_wall = ndimage.binary_dilation(red_w | ink_w, structure=np.ones((3, 3), bool), iterations=1)
flood_mask = blueish & ~coast_wall
sea = np.zeros((H, W), bool)
sea[0, :] = flood_mask[0, :]
sea[-1, :] = flood_mask[-1, :]
sea[:, 0] |= flood_mask[:, 0]
sea[:, -1] |= flood_mask[:, -1]
sea = ndimage.binary_propagation(sea, mask=flood_mask, structure=np.ones((3, 3), bool))

# load labels
mask = np.asarray(Image.open(r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp\mask_new.png"))[:, :, 0]

# 越 bbox analysis
x0, x1, y0, y1 = 1180, 1450, 600, 850
sub_sea = sea[y0:y1, x0:x1]
sub_blue = blueish[y0:y1, x0:x1]
sub_lab = mask[y0:y1, x0:x1]
print(f"越 bbox {x1-x0}x{y1-y0}={(x1-x0)*(y1-y0)}px")
print(f"  sea: {sub_sea.sum()} ({100*sub_sea.mean():.1f}%)")
print(f"  blueish: {sub_blue.sum()} ({100*sub_blue.mean():.1f}%)")
vals, cnts = np.unique(sub_lab, return_counts=True)
print("  labels:", {int(v): int(c) for v, c in zip(vals, cnts)})

# where is越 (id=21?) NAMES order: 北狄1...越=21, 闽=22
# NAMES index: 北狄0 匈奴1 东胡2 高丽3 日本4 月氏5 大夏6 西戎7 燕8 晋9 齐10 卫11 曹12 秦13 周14 郑15 鲁16 宋17 吴18 越19 闽20...
# labels use s starting at 1 → 越 = 20
for rid, nm in [(20, "越"), (21, "闽"), (19, "吴"), (29, "琉球"), (5, "日本")]:
    m = mask == rid
    if m.any():
        ys, xs = np.where(m)
        print(f"  {nm} rid={rid}: {m.sum()}px bbox=({xs.min()},{ys.min()})-({xs.max()},{ys.max()})")
    else:
        print(f"  {nm} rid={rid}: EMPTY")

# sample seed area
sx, sy = 1337, 727
print(f"\nseed ({sx},{sy}): RGB={rgb[sy,sx]} sea={sea[sy,sx]} blue={blueish[sy,sx]} wall={coast_wall[sy,sx]} label={mask[sy,sx]}")

# count sea in越 old poly region roughly
# check if越 teal pixels are sea
teal = blueish & (np.abs(G - B) < 25) & (R < 90) & (luma < 120)
print(f"\nteal-like pixels: {teal.sum()}, of which sea: {(teal & sea).sum()} ({100*(teal&sea).sum()/max(1,teal.sum()):.1f}%)")
teal_sub = teal[y0:y1, x0:x1]
print(f"越 bbox teal: {teal_sub.sum()}, sea: {(teal_sub & sub_sea).sum()}")

# visualize sea vs land in region
dbg = rgb.astype(np.uint8).copy()
dbg[sea] = (dbg[sea] * 0.3 + np.array([0, 80, 255]) * 0.7).astype(np.uint8)
dbg[coast_wall & ~sea] = [255, 0, 0]
# mark labels
pal = np.zeros((30, 3), np.uint8)
rng = np.random.default_rng(7)
pal[1:] = rng.integers(40, 240, (29, 3), np.uint8)
lm = mask > 0
dbg[lm] = (dbg[lm] * 0.5 + pal[mask] * 0.5).astype(np.uint8)
Image.fromarray(dbg).save(r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp\sea_debug.png")
Image.fromarray(dbg[600:850, 1180:1450]).resize((540, 500), Image.NEAREST).save(
    r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp\sea_debug_yue.png")
print("wrote sea_debug.png / sea_debug_yue.png")

# also full map labels overview
Image.fromarray(pal[np.clip(mask, 0, 29)]).save(r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp\seg_labels.png")
print("total sea:", sea.sum(), "work land approx:", (~sea).sum())
