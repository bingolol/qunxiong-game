# -*- coding: utf-8 -*-
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
from skimage import morphology

sys.stdout.reconfigure(encoding="utf-8")
SRC = r"C:\Users\Administrator\Desktop\qunxiong\群雄争霸边界版.png"
rgb = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float64)
R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
luma = 0.299 * R + 0.587 * G + 0.114 * B
H, W = 1024, 1536

red = (R > 90) & (R > G + 35) & (R > B + 35) & (G < R - 20) & (B < R - 20)
red |= (R > 70) & (R > G + 28) & (R > B + 28) & (luma < 150)
red = morphology.remove_small_objects(red, 6)
red_w = morphology.closing(red, morphology.disk(4))
red_w = morphology.closing(red_w, morphology.disk(3))
red_w &= ndimage.binary_dilation(red, morphology.disk(8)) | red

blueish = (B > R + 4) & (B > 70)
water = morphology.closing(blueish, morphology.disk(6))
coast_wall = ndimage.binary_dilation(red_w, structure=np.ones((3, 3), bool), iterations=2)
flood_mask = water & ~coast_wall
sea = np.zeros((H, W), bool)
sea[0, :] = flood_mask[0, :]
sea[-1, :] = flood_mask[-1, :]
sea[:, 0] |= flood_mask[:, 0]
sea[:, -1] |= flood_mask[:, -1]
sea = ndimage.binary_propagation(sea, mask=flood_mask, structure=np.ones((3, 3), bool))
sea2 = sea & (blueish | morphology.binary_dilation(blueish, morphology.disk(2)))
lab_s, n_s = ndimage.label(sea2, np.ones((3, 3), bool))
keep = np.zeros(n_s + 1, bool)
for i in range(1, n_s + 1):
    m = lab_s == i
    if m.sum() < 80:
        continue
    if blueish[m].mean() > 0.4:
        keep[i] = True
sea_final = keep[lab_s]

print(f"blueish={blueish.sum()} water_close={water.sum()} flood={sea.sum()} final={sea_final.sum()}")

# open ocean samples that must be sea
pts = [(1500,500),(1450,780),(800,950),(1520,500),(1400,900),(700,1000),(1200,950),(1500,300)]
for x,y in pts:
    print(f"  ocean({x},{y}) blue={blueish[y,x]} flood={sea[y,x]} final={sea_final[y,x]} RGB={rgb[y,x].astype(int)}")

# 越 region label analysis
mask = np.asarray(Image.open(r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp\mask_new.png"))[:,:,0]
x0,x1,y0,y1 = 1180,1450,540,850
print(f"\n越 window labels:")
sub = mask[y0:y1, x0:x1]
vals, cnts = np.unique(sub, return_counts=True)
for v,c in sorted(zip(vals,cnts), key=lambda t:-t[1]):
    print(f"  rid={v}: {c}")
print(f"  sea_final in window: {sea_final[y0:y1,x0:x1].sum()} / {sub.size}")
print(f"  blueish in window: {blueish[y0:y1,x0:x1].sum()}")

# yellow-olive 越 fill mask: not blueish, mid luma, yellowish
yue_fill = (luma > 70) & (luma < 160) & (R > G - 10) & (G >= B) & (R > B + 15) & (R < 220)
# tighter: olive (92,111,77) -> R>B, G around R
print(f"yue-ish fill global: {yue_fill.sum()}")
# where is yue label roughly - check component near (1345,625)
win = np.zeros((H,W), bool)
win[560:720, 1240:1420] = True
yue_win = yue_fill & win
print(f"yue fill in core win: {yue_win.sum()}")
li, ni = ndimage.label(yue_win, np.ones((3,3),bool))
if ni:
    sz = ndimage.sum(yue_win, li, range(1,ni+1))
    order = np.argsort(sz)[::-1][:5]
    for i in order:
        m = li == i+1
        ys,xs = np.where(m)
        print(f"  CC {int(sz[i])}px bbox=({xs.min()},{ys.min()})-({xs.max()},{ys.max()})")

# visualize: red walls + sea + labels + yue fill
dbg = rgb.astype(np.uint8).copy()
dbg[sea_final] = (dbg[sea_final]*0.25 + np.array([0,60,255])*0.75).astype(np.uint8)
dbg[red_w] = [255,0,0]
Image.fromarray(dbg).save(r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp\sea_v2.png")
Image.fromarray(dbg[540:850, 1180:1450]).resize((540,620), Image.NEAREST).save(
    r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp\sea_v2_yue.png")

# overlay labels
pal = np.zeros((30,3), np.uint8)
rng = np.random.default_rng(7)
pal[1:] = rng.integers(40,240,(29,3), np.uint8)
ov = rgb.astype(np.uint8).copy()
lm = mask > 0
ov[lm] = (ov[lm]*0.45 + pal[mask[lm]]*0.55).astype(np.uint8)
ov[red_w] = [255,0,0]
ov[sea_final] = (ov[sea_final]*0.5 + np.array([0,80,255])*0.5).astype(np.uint8)
Image.fromarray(ov).save(r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp\label_sea_ov.png")
Image.fromarray(ov[540:850, 1180:1450]).resize((540,620), Image.NEAREST).save(
    r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp\label_sea_yue.png")
print("wrote sea_v2*.png label_sea*.png")
