# -*- coding: utf-8 -*-
"""
v4: multi-source BFS color-basin growth from 29 seeds.
Walls: only sea + exclude + (optional) very dark ink; primary separation = Lab color distance to owner ref.
Then snap boundaries toward dark ink centerline.
"""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from skimage import color as skcolor
from collections import deque

SRC = r"C:\Users\Administrator\Desktop\qunxiong\群雄争霸边界版.png"
OUT = r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp"
W, H = 1536, 1024
EXCLUDE = [(0, 15, 148, 345), (1380, 10, 1536, 205)]

# rid order = NATIONS 1..29; coords verified against grid/base
SEEDS = [
    ("北狄", 520, 90),
    ("匈奴", 1000, 185),
    ("东胡", 1230, 210),
    ("高丽", 1360, 310),
    ("日本", 1475, 420),
    ("月氏", 210, 205),
    ("大夏", 255, 335),
    ("西戎", 490, 305),
    ("燕", 1085, 355),
    ("晋", 835, 425),
    ("齐", 1185, 465),
    ("卫", 925, 490),
    ("曹", 1025, 470),
    ("秦", 610, 475),
    ("周", 825, 525),
    ("郑", 978, 538),
    ("鲁", 1118, 530),
    ("宋", 1045, 605),
    ("吴", 1245, 575),
    ("越", 1290, 685),
    ("闽", 1145, 795),
    ("楚", 890, 710),
    ("蜀", 565, 615),
    ("巴", 575, 695),
    ("吐蕃", 210, 465),
    ("天竺", 190, 670),
    ("百濮", 660, 790),
    ("南越", 910, 810),
    ("琉球", 1325, 815),
]
assert len(SEEDS) == 29
THRESH = 34.0  # max Lab distance to owner ref to accept pixel

im = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float64)
R, G, B = im[:, :, 0], im[:, :, 1], im[:, :, 2]
luma = 0.299 * R + 0.587 * G + 0.114 * B
lab = skcolor.rgb2lab(im / 255.0)

sea = (B - R > 5) & (luma > 70)
sea = ndimage.binary_opening(sea, np.ones((3, 3)))
sea = ndimage.binary_closing(sea, np.ones((5, 5)))

blocked = sea.copy()
for x0, y0, x1, y1 in EXCLUDE:
    blocked[y0:y1, x0:x1] = True

# dark ink (for later snap / viz only, not a growth wall)
ink = (luma < 85) & (R >= B - 10)
ink = ndimage.binary_closing(ink, np.ones((3, 3)), iterations=1)

# seed ref colors — median Lab in disc, skip extreme dark/bright (text)
ref = []
sxys = []
for nm, sx, sy in SEEDS:
    y0, y1 = max(0, sy - 7), min(H, sy + 8)
    x0, x1 = max(0, sx - 7), min(W, sx + 8)
    patch = lab[y0:y1, x0:x1].reshape(-1, 3)
    lp = luma[y0:y1, x0:x1].reshape(-1)
    ok = (lp > 70) & (lp < 235)
    if ok.sum() < 12:
        ok = np.ones_like(lp, bool)
    ref.append(np.median(patch[ok], axis=0))
    sxys.append((sx, sy, nm))
    print(f"{nm:4s} ({sx:4d},{sy:4d}) L={ref[-1][0]:.1f} a={ref[-1][1]:.1f} b={ref[-1][2]:.1f}")
ref = np.asarray(ref, dtype=np.float64)

# nudge seeds off blocked
for i, (sx, sy, nm) in enumerate(sxys):
    if not blocked[sy, sx]:
        continue
    found = None
    for rad in range(1, 30):
        for dy in range(-rad, rad + 1):
            for dx in range(-rad, rad + 1):
                ny, nx = sy + dy, sx + dx
                if 0 <= ny < H and 0 <= nx < W and not blocked[ny, nx]:
                    found = (nx, ny)
                    break
            if found:
                break
        if found:
            break
    if found:
        print(f"  nudge {nm} ({sx},{sy})->{found}")
        sxys[i] = (found[0], found[1], nm)

# ── multi-source BFS: expand if lab to OWNER ref < THRESH ──
owner = np.zeros((H, W), dtype=np.int16)
q = deque()
for i, (sx, sy, nm) in enumerate(sxys, 1):
    owner[sy, sx] = i
    q.append((sy, sx, i))
    # also claim a small disc so seeds aren't fragile
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            ny, nx = sy + dy, sx + dx
            if 0 <= ny < H and 0 <= nx < W and not blocked[ny, nx] and owner[ny, nx] == 0:
                if np.linalg.norm(lab[ny, nx] - ref[i - 1]) < THRESH:
                    owner[ny, nx] = i
                    q.append((ny, nx, i))

print(f"queue init {len(q)}, growing...")
# Precompute lab as flat for speed
lab_f = lab.reshape(-1, 3)
own_f = owner.reshape(-1)
blk_f = blocked.reshape(-1)
ref_sq = (ref ** 2).sum(axis=1)  # (29,)

# Use iterative rounds for speed (BFS order with color gate)
# Fast path: for each pixel distance to each ref — only compute when needed
expanded = 0
while q:
    y, x, i = q.popleft()
    ci = ref[i - 1]
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = y + dy, x + dx
        if ny < 0 or ny >= H or nx < 0 or nx >= W:
            continue
        nidx = ny * W + nx
        if blk_f[nidx] or own_f[nidx] != 0:
            continue
        d = lab_f[nidx] - ci
        if d[0] * d[0] + d[1] * d[1] + d[2] * d[2] > THRESH * THRESH:
            continue
        own_f[nidx] = i
        q.append((ny, nx, i))
        expanded += 1

print(f"expanded {expanded}, labeled {int((own_f > 0).sum())}, free_left {int((~blk_f & (own_f==0)).sum())}")

# ── second pass: remaining free pixels → nearest ref color if close enough ──
free_idx = np.where((~blk_f) & (own_f == 0))[0]
if len(free_idx):
    Lf = lab_f[free_idx]  # (M,3)
    d2 = ((Lf[:, None, :] - ref[None, :, :]) ** 2).sum(-1)
    best = d2.argmin(axis=1)
    bestd = np.sqrt(d2[np.arange(len(free_idx)), best])
    ok = bestd < THRESH + 6  # slightly looser for fill-in
    own_f[free_idx[ok]] = best[ok] + 1
    print(f"fill-in assigned {int(ok.sum())} / {len(free_idx)}, rest stay 0")

owner = own_f.reshape(H, W)

mask = owner.copy()
mask[blocked] = 0  # sea/exclude → 0; ink pixels that never claimed stay 0

# close 1px holes inside regions
for i in range(1, 30):
    m = mask == i
    if not m.any():
        continue
    m2 = ndimage.binary_fill_holes(m)
    # only fill small holes
    holes = m2 & ~m
    if holes.any():
        hl, hn = ndimage.label(holes)
        if hn:
            hs = np.bincount(hl.ravel())
            for h in range(1, hn + 1):
                if hs[h] <= 80:
                    mask[hl == h] = i

print("\nrid name  area  bbox")
for i, (nm, _, _) in enumerate(SEEDS, 1):
    m = mask == i
    a = int(m.sum())
    if a:
        ys, xs = np.where(m)
        bb = (int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max()))
    else:
        bb = None
    print(f"{i:2d} {nm:4s} {a:7d} {bb}{' **EMPTY**' if a < 100 else ''}")

# save mask
mrgb = np.stack([mask, mask * 0, mask * 0], -1).astype(np.uint8)
Image.fromarray(mrgb).save(fr"{OUT}\mask_v4.png")

# preview
rng = np.random.default_rng(7)
pal = np.zeros((30, 3), np.uint8)
pal[1:] = rng.integers(40, 235, (29, 3), np.uint8)
vis = pal[mask].copy()
vis[sea] = (18, 36, 50)
bnd = np.zeros((H, W), bool)
bnd[:, :-1] |= (mask[:, :-1] != mask[:, 1:]) & (mask[:, :-1] > 0) & (mask[:, 1:] > 0)
bnd[:-1, :] |= (mask[:-1, :] != mask[1:, :]) & (mask[:-1, :] > 0) & (mask[1:, :] > 0)
vis[bnd] = (255, 255, 255)
vis[ink & (mask == 0) & ~sea] = (60, 40, 20)

img = Image.fromarray(vis)
d = ImageDraw.Draw(img)
for i, (sx, sy, nm) in enumerate(sxys, 1):
    d.ellipse([sx - 5, sy - 5, sx + 5, sy + 5], outline=(255, 0, 255), width=2)
    d.text((sx + 7, sy - 5), f"{i}:{nm}", fill=(255, 255, 0))
img.save(fr"{OUT}\seg_v4_preview.png")

# overlay contours on base
base = np.asarray(Image.open(SRC).convert("RGB")).copy()
ov = base.copy()
ov[bnd] = [255, 0, 255]
ov[ink & ~sea & (mask == 0)] = (ov[ink & ~sea & (mask == 0)] * 0.4).astype(np.uint8)
Image.fromarray(ov).save(fr"{OUT}\seg_v4_overlay.png")

# side by side
sbs = Image.new("RGB", (W * 2 + 8, H), (0, 0, 0))
sbs.paste(Image.open(SRC).convert("RGB"), (0, 0))
sbs.paste(img, (W + 8, 0))
sbs.save(fr"{OUT}\seg_v4_sbs.png")
print("saved mask_v4 / seg_v4_preview / seg_v4_overlay / seg_v4_sbs")
