# -*- coding: utf-8 -*-
"""Partition by red national borders only; ink for coast/sea barrier."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
from skimage import morphology, color

sys.stdout.reconfigure(encoding="utf-8")
SRC = r"C:\Users\Administrator\Desktop\qunxiong\群雄争霸边界版.png"
W, H = 1536, 1024
EXCLUDE = [(0, 15, 148, 345), (1380, 10, 1536, 205)]

rgb = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float64)
R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
luma = 0.299 * R + 0.587 * G + 0.114 * B

# ── red national borders ──
red = (R > 70) & (R > G + 25) & (R > B + 25) & (luma < 160)
red = morphology.remove_small_objects(red, 4)
red_w = morphology.closing(red, morphology.disk(6))
red_w = morphology.closing(red_w, morphology.disk(5))
red_w = morphology.closing(red_w, morphology.disk(4))
# limit to near original red
red_w &= ndimage.binary_dilation(red, morphology.disk(15)) | red

# thin dark ink (coast/province) — drop big fills
ink = (luma < 90) & (R >= B - 15)
ink = morphology.remove_small_objects(ink, 6)
li, ni = ndimage.label(ink, np.ones((3, 3), bool))
if ni:
    sizes = ndimage.sum(ink, li, range(1, ni + 1))
    drop = np.zeros(ni + 1, bool)
    for i, s in enumerate(sizes, start=1):
        if s > 2500:
            ys, xs = np.where(li == i)
            bw, bh = int(np.ptp(xs)) + 1, int(np.ptp(ys)) + 1
            if s / float(bw * bh) > 0.4 and min(bw, bh) > 20:
                drop[i] = True
    if drop.any():
        ink &= ~drop[li]
ink_w = morphology.closing(ink, morphology.disk(5))
ink_w &= ndimage.binary_dilation(ink, morphology.disk(8)) | ink

# ── sea ──
blueish = (B > R + 4) & (B > 70)
water = morphology.closing(blueish, morphology.disk(6))
coast_wall = ndimage.binary_dilation(red_w | ink_w, structure=np.ones((3, 3), bool), iterations=2)
flood_mask = water & ~ndimage.binary_dilation(red_w, iterations=2)
sea = np.zeros((H, W), bool)
sea[0, :] = flood_mask[0, :]; sea[-1, :] = flood_mask[-1, :]
sea[:, 0] |= flood_mask[:, 0]; sea[:, -1] |= flood_mask[:, -1]
sea = ndimage.binary_propagation(sea, mask=flood_mask, structure=np.ones((3, 3), bool))
sea &= blueish | morphology.binary_dilation(blueish, morphology.disk(2))
lab_s, n_s = ndimage.label(sea, np.ones((3, 3), bool))
if n_s:
    keep = np.zeros(n_s + 1, bool)
    for i in range(1, n_s + 1):
        m = lab_s == i
        if m.sum() >= 80 and blueish[m].mean() > 0.4:
            keep[i] = True
    sea = keep[lab_s]

work = np.ones((H, W), bool)
for x0, y0, x1, y1 in EXCLUDE:
    work[y0:y1, x0:x1] = False
work &= ~sea

# ── land partition: walls = red ONLY (ink only seals coast into sea) ──
# Islands/coasts: also block where ink is adjacent to sea (coastline)
coast_ink = ink_w & ndimage.binary_dilation(sea, iterations=3)
land_wall = ndimage.binary_dilation(red_w | coast_ink, structure=np.ones((3, 3), bool), iterations=2)
free = work & ~land_wall

CAND = [
    ("北狄", 545, 60), ("匈奴", 1070, 155), ("东胡", 1250, 170), ("高丽", 1355, 285),
    ("日本", 1475, 430), ("月氏", 155, 180), ("大夏", 210, 300), ("西戎", 520, 255),
    ("燕", 1080, 320), ("晋", 865, 410), ("齐", 1195, 455), ("卫", 915, 475),
    ("曹", 1045, 475), ("秦", 640, 455), ("周", 845, 520), ("郑", 985, 530),
    ("鲁", 1125, 535), ("宋", 1055, 595), ("吴", 1245, 555), ("越", 1340, 630),
    ("闽", 1170, 780), ("楚", 920, 700), ("蜀", 585, 595), ("巴", 595, 700),
    ("吐蕃", 255, 435), ("天竺", 135, 355), ("百濮", 345, 585), ("南越", 605, 765),
    ("琉球", 1290, 800),
]

def snap_fill(x, y, rad=45):
    best, bs = None, 1e18
    for yy in range(max(0, y - rad), min(H, y + rad + 1)):
        for xx in range(max(0, x - rad), min(W, x + rad + 1)):
            if not free[yy, xx]:
                continue
            L = luma[yy, xx]
            if L < 55 or L > 215:
                continue
            d = (xx - x) ** 2 + (yy - y) ** 2
            if d < bs:
                bs, best = d, (xx, yy)
    if best is None:
        return (x, y), False
    return best, True

SEEDS = []
for nm, x, y in CAND:
    (nx, ny), ok = snap_fill(x, y)
    if not ok:
        print(f"NO FREE near {nm} ({x},{y})")
        free[y, x] = True
        nx, ny = x, y
    elif (nx, ny) != (x, y):
        print(f"snap {nm}: ({x},{y})->({nx},{ny}) L={luma[ny,nx]:.0f}")
    SEEDS.append((nm, nx, ny))

lab_cc, n_cc = ndimage.label(free, np.ones((3, 3), bool))
sizes = ndimage.sum(free, lab_cc, range(1, n_cc + 1))
print(f"free CCs: {n_cc}, free px: {int(free.sum())}")

from collections import Counter, defaultdict
cc_seeds = defaultdict(list)
for nm, x, y in SEEDS:
    cc_seeds[int(lab_cc[y, x])].append(nm)

empty = 0
multi = []
single_ok = 0
for c in range(1, n_cc + 1):
    sz = int(sizes[c - 1])
    if sz < 50:
        continue
    ss = cc_seeds.get(c, [])
    if len(ss) == 0:
        empty += 1
        if sz > 1000:
            ys, xs = np.where(lab_cc == c)
            multi.append(("EMPTY", c, sz, f"bbox=({xs.min()},{ys.min()})-({xs.max()},{ys.max()})"))
    elif len(ss) == 1:
        single_ok += 1
    else:
        multi.append(("MULTI", c, sz, ss))

print(f"large CCs single-seed: {single_ok}, empty>1k: {empty}")
for tag, c, sz, info in sorted(multi, key=lambda t: -t[2])[:20]:
    print(f"  {tag} CC#{c} {sz}px {info}")

# seeds' CC sizes
print("\nseed CC sizes:")
for nm, x, y in SEEDS:
    c = int(lab_cc[y, x])
    print(f"  {nm}: CC#{c} {int(sizes[c-1]) if c else 0}px" if c else f"  {nm}: NOT IN FREE")
