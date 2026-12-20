# -*- coding: utf-8 -*-
"""
v5: watershed segmentation on color gradient with 29 seeds + sea marker.
Then snap region boundaries to dark ink strokes.
"""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from skimage import color as skcolor
from skimage import segmentation, morphology, feature

SRC = r"C:\Users\Administrator\Desktop\qunxiong\群雄争霸边界版.png"
OUT = r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp"
W, H = 1536, 1024
EXCLUDE = [(0, 15, 148, 345), (1380, 10, 1536, 205)]

SEEDS = [
    ("北狄", 520, 90), ("匈奴", 1000, 185), ("东胡", 1230, 210),
    ("高丽", 1360, 310), ("日本", 1475, 420), ("月氏", 210, 205),
    ("大夏", 255, 335), ("西戎", 490, 305), ("燕", 1085, 355),
    ("晋", 835, 425), ("齐", 1185, 465), ("卫", 925, 490),
    ("曹", 1025, 470), ("秦", 610, 475), ("周", 825, 525),
    ("郑", 978, 538), ("鲁", 1118, 530), ("宋", 1045, 605),
    ("吴", 1245, 575), ("越", 1290, 685), ("闽", 1145, 795),
    ("楚", 890, 710), ("蜀", 565, 615), ("巴", 575, 695),
    ("吐蕃", 210, 465), ("天竺", 190, 670), ("百濮", 660, 790),
    ("南越", 910, 810), ("琉球", 1325, 815),
]
assert len(SEEDS) == 29

im = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float64)
R, G, B = im[:, :, 0], im[:, :, 1], im[:, :, 2]
luma = 0.299 * R + 0.587 * G + 0.114 * B
lab = skcolor.rgb2lab(im / 255.0)

sea = (B - R > 5) & (luma > 70)
sea = ndimage.binary_opening(sea, np.ones((3, 3)))
sea = ndimage.binary_closing(sea, np.ones((5, 5)))

exclude = np.zeros((H, W), bool)
for x0, y0, x1, y1 in EXCLUDE:
    exclude[y0:y1, x0:x1] = True

# ── elevation: color gradient magnitude (smooth Lab) ──
lab_s = ndimage.gaussian_filter(lab, sigma=(2.0, 2.0, 0))
# gradient magnitude per channel
gx = np.gradient(lab_s, axis=1)
gy = np.gradient(lab_s, axis=0)
elev = np.sqrt((gx ** 2).sum(-1) + (gy ** 2).sum(-1))
# also luma gradient (ink edges)
lu_s = ndimage.gaussian_filter(luma, sigma=1.5)
elev_l = np.sqrt(np.gradient(lu_s, axis=0) ** 2 + np.gradient(lu_s, axis=1) ** 2)
elev = elev + 0.35 * elev_l
elev = ndimage.gaussian_filter(elev, sigma=1.0)
print("elev stats", elev.min(), np.median(elev), elev.max())

# ── markers: 29 seeds + sea + exclude ──
markers = np.zeros((H, W), dtype=np.int32)
# sea as one marker (id 30)
markers[sea] = 30
# exclude as marker 31
markers[exclude] = 31

# dilate seed markers a bit so watershed starts inside regions
for i, (nm, sx, sy) in enumerate(SEEDS, 1):
    # nudge off sea/exclude/very dark text
    px, py = sx, sy
    if sea[py, px] or exclude[py, px] or luma[py, px] < 50:
        for rad in range(1, 25):
            found = False
            for dy in range(-rad, rad + 1):
                for dx in range(-rad, rad + 1):
                    ny, nx = sy + dy, sx + dx
                    if 0 <= ny < H and 0 <= nx < W and not sea[ny, nx] and not exclude[ny, nx] and luma[ny, nx] >= 50:
                        px, py = nx, ny
                        found = True
                        break
                if found:
                    break
            if found:
                break
        if (px, py) != (sx, sy):
            print(f"nudge {nm} ({sx},{sy})->({px},{py})")
        SEEDS[i - 1] = (nm, px, py)
    # disc marker r=3
    for dy in range(-3, 4):
        for dx in range(-3, 4):
            if dx * dx + dy * dy > 9:
                continue
            ny, nx = py + dy, px + dx
            if 0 <= ny < H and 0 <= nx < W:
                if markers[ny, nx] == 0:
                    markers[ny, nx] = i

print("markers unique", np.unique(markers).size)

# ── watershed ──
print("watershed...")
# constrain to land: set sea/exclude elevation high and markers fixed
labels = segmentation.watershed(elev, markers, mask=~(sea | exclude))
print("labels", labels.max())

# remap: 30 sea→0, 31 exclude→0, 1..29 stay
mask = labels.astype(np.int16)
mask[labels == 30] = 0
mask[labels == 31] = 0

# remove labels < 100 px by merging into neighbor majority
def relabel_small(mask, min_area=150):
    changed = True
    while changed:
        changed = False
        ids, counts = np.unique(mask[mask > 0], return_counts=True)
        for i, c in zip(ids, counts):
            if c >= min_area:
                continue
            m = mask == i
            # neighbor ids around
            pad = ndimage.binary_dilation(m, np.ones((3, 3))) & ~m
            nids = mask[pad]
            nids = nids[nids > 0]
            if len(nids) == 0:
                continue
            vals, cnts = np.unique(nids, return_counts=True)
            mask[m] = vals[np.argmax(cnts)]
            changed = True
    return mask

mask = relabel_small(mask, 120)

# fill holes
for i in range(1, 30):
    m = mask == i
    if not m.any():
        continue
    filled = ndimage.binary_fill_holes(m)
    holes = filled & ~m
    if holes.any():
        hl, hn = ndimage.label(holes)
        if hn:
            hs = np.bincount(hl.ravel())
            for h in range(1, hn + 1):
                if 0 < hs[h] <= 200:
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

# ── ink for snap/viz ──
ink = (luma < 90) & (R >= B - 12)
ink = ndimage.binary_closing(ink, np.ones((3, 3)), iterations=1)

# save
mrgb = np.stack([mask, mask * 0, mask * 0], -1).astype(np.uint8)
Image.fromarray(mrgb).save(fr"{OUT}\mask_v5.png")

rng = np.random.default_rng(7)
pal = np.zeros((30, 3), np.uint8)
pal[1:] = rng.integers(40, 235, (29, 3), np.uint8)
vis = pal[np.clip(mask, 0, 29)].copy()
vis[sea] = (18, 36, 50)
vis[exclude] = (40, 30, 20)
bnd = np.zeros((H, W), bool)
bnd[:, :-1] |= (mask[:, :-1] != mask[:, 1:]) & (mask[:, :-1] > 0) & (mask[:, 1:] > 0)
bnd[:-1, :] |= (mask[:-1, :] != mask[1:, :]) & (mask[:-1, :] > 0) & (mask[1:, :] > 0)
vis[bnd] = (255, 255, 255)

img = Image.fromarray(vis)
d = ImageDraw.Draw(img)
for i, (nm, sx, sy) in enumerate(SEEDS, 1):
    d.ellipse([sx - 5, sy - 5, sx + 5, sy + 5], outline=(255, 0, 255), width=2)
    d.text((sx + 7, sy - 5), f"{i}:{nm}", fill=(255, 255, 0))
img.save(fr"{OUT}\seg_v5_preview.png")

# overlay on base
base = np.asarray(Image.open(SRC).convert("RGB")).copy()
ov = base.copy()
ov[bnd] = [255, 0, 255]
Image.fromarray(ov).save(fr"{OUT}\seg_v5_overlay.png")

sbs = Image.new("RGB", (W * 2 + 8, H), (0, 0, 0))
sbs.paste(Image.open(SRC).convert("RGB"), (0, 0))
sbs.paste(img, (W + 8, 0))
sbs.save(fr"{OUT}\seg_v5_sbs.png")
print("saved v5")
