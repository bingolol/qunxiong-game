# -*- coding: utf-8 -*-
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from skimage import morphology

sys.stdout.reconfigure(encoding="utf-8")
SRC = r"C:\Users\Administrator\Desktop\qunxiong\群雄争霸边界版.png"
W, H = 1536, 1024
EXCLUDE = [(0, 15, 148, 345), (1380, 10, 1536, 205)]

rgb = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float64)
R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
luma = 0.299 * R + 0.587 * G + 0.114 * B

# candidate seeds: (name, x, y) on fill (hand-checked against crops)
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

# ── red walls (inclusive) ──
red = (R > 70) & (R > G + 25) & (R > B + 25) & (luma < 160)
red = morphology.remove_small_objects(red, 4)
red_w = morphology.closing(red, morphology.disk(6))
red_w = morphology.closing(red_w, morphology.disk(4))
# keep closed result only near original red (avoid red blobs on orange land)
red_w &= ndimage.binary_dilation(red, morphology.disk(12)) | red

# ── ink walls (coast + provincial dark lines) ──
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
# aggressive gap bridge for Q8
ink_w = morphology.closing(ink, morphology.disk(7))
ink_w = morphology.closing(ink_w, morphology.disk(5))
ink_w &= ndimage.binary_dilation(ink, morphology.disk(10)) | ink

wall = ndimage.binary_dilation(red_w | ink_w, structure=np.ones((3, 3), bool), iterations=2)

# ── sea ──
blueish = (B > R + 4) & (B > 70)
water = morphology.closing(blueish, morphology.disk(6))
coast_wall = ndimage.binary_dilation(red_w, structure=np.ones((3, 3), bool), iterations=2)
flood_mask = water & ~coast_wall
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

# free = land not on wall
free = work & ~wall

def snap_fill(x, y, rad=40):
    best, bs = (x, y), 1e18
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
    if best == (x, y) and not free[y, x]:
        # force nearest free
        _, (iy, ix) = ndimage.distance_transform_edt(~free, return_indices=True)
        # only near
        if abs(int(ix[y, x]) - x) <= rad and abs(int(iy[y, x]) - y) <= rad:
            best = (int(ix[y, x]), int(iy[y, x]))
    return best

SEEDS = []
for nm, x, y in CAND:
    nx, ny = snap_fill(x, y)
    if (nx, ny) != (x, y):
        print(f"snap {nm}: ({x},{y})->({nx},{ny}) L={luma[ny,nx]:.0f}")
    if not free[ny, nx]:
        free[ny, nx] = True
        print(f"  FORCE {nm}")
    SEEDS.append((nm, nx, ny))

# seed colors
from skimage import color
lab = color.rgb2lab(rgb / 255.0)
seed_lab = []
for nm, x, y in SEEDS:
    y0, y1 = max(0, y - 10), min(H, y + 11)
    x0, x1 = max(0, x - 10), min(W, x + 11)
    win = lab[y0:y1, x0:x1]; wl = luma[y0:y1, x0:x1]; wp = free[y0:y1, x0:x1]
    m = wp & (wl > 65) & (wl < 215)
    px = win[m] if m.sum() >= 5 else win.reshape(-1, 3)
    seed_lab.append(np.median(px, axis=0))
seed_lab = np.stack(seed_lab, 0)

# ── CC check: how many free-land components, seeds per CC ──
lab_cc, n_cc = ndimage.label(free, np.ones((3, 3), bool))
print(f"free CCs: {n_cc}")
sizes = ndimage.sum(free, lab_cc, range(1, n_cc + 1))
multi = 0
for rid, (nm, x, y) in enumerate(SEEDS, 1):
    c = int(lab_cc[y, x])
    if c == 0:
        print(f"  seed {nm} not in free!")
        continue
# count seeds per CC
from collections import Counter
cc_seeds = Counter(int(lab_cc[y, x]) for _, x, y in SEEDS)
big_multi = [(c, n) for c, n in cc_seeds.items() if n > 1 and sizes[c-1] > 500]
print(f"CCs with >1 seed: {len(big_multi)}")
for c, n in sorted(big_multi, key=lambda t: -sizes[t[0]-1])[:10]:
    names = [nm for nm, x, y in SEEDS if int(lab_cc[y, x]) == c]
    print(f"  CC#{c} {int(sizes[c-1])}px seeds={names}")

# single-seed large CCs (good - pure geodesic unnecessary)
singles = [(c, n) for c, n in cc_seeds.items() if n == 1 and sizes[c-1] > 200]
print(f"single-seed CCs >200px: {len(singles)}")

# visual
rng = np.random.default_rng(7)
pal = np.zeros((n_cc + 1, 3), np.uint8)
pal[0] = [20, 50, 70]
pal[1:] = rng.integers(40, 240, (n_cc, 3), np.uint8)
dbg = rgb.astype(np.uint8).copy()
dbg[sea] = (dbg[sea] * 0.3 + np.array([0, 60, 255]) * 0.7).astype(np.uint8)
dbg[wall] = [255, 0, 0]
# tint CCs lightly
lm = free
dbg[lm] = (dbg[lm] * 0.55 + pal[np.clip(lab_cc, 0, n_cc)][lm] * 0.45).astype(np.uint8)
for nm, x, y in SEEDS:
    dbg[max(0,y-2):y+3, max(0,x-2):x+3] = [255, 255, 0]
Image.fromarray(dbg).save(r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp\cc_debug.png")
Image.fromarray(dbg[540:850, 1180:1450]).resize((540, 620), Image.NEAREST).save(
    r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp\cc_debug_yue.png")
print("wrote cc_debug.png")
