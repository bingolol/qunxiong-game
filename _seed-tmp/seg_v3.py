# -*- coding: utf-8 -*-
"""
Segment 29 kingdoms from base map:
  - seeds (manually refined) → reference colors
  - geodesic multi-source growth in Lab, blocked by border-ink walls
  - border-ink = dark stroke sitting on strong color-region gradient
Output: label png + preview + per-region bbox/area stats
"""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from skimage import color as skcolor
import heapq

SRC = r"C:\Users\Administrator\Desktop\qunxiong\群雄争霸边界版.png"
OUT = r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp"
W, H = 1536, 1024
EXCLUDE = [(0, 15, 148, 345), (1380, 10, 1536, 205)]

# rid order must match NATIONS in map-demo.html (1..29)
SEEDS = [
    ("北狄", 480, 100),
    ("匈奴", 990, 190),
    ("东胡", 1220, 200),
    ("高丽", 1355, 320),
    ("日本", 1470, 400),
    ("月氏", 200, 200),
    ("大夏", 250, 330),
    ("西戎", 480, 300),
    ("燕", 1080, 360),
    ("晋", 830, 430),
    ("齐", 1180, 470),
    ("卫", 920, 495),
    ("曹", 1020, 475),
    ("秦", 600, 480),
    ("周", 820, 530),
    ("郑", 975, 540),
    ("鲁", 1115, 535),
    ("宋", 1040, 610),
    ("吴", 1240, 580),
    ("越", 1280, 690),
    ("闽", 1140, 800),
    ("楚", 880, 720),
    ("蜀", 560, 620),
    ("巴", 560, 700),
    ("吐蕃", 200, 470),
    ("天竺", 180, 660),
    ("百濮", 650, 780),
    ("南越", 900, 800),
    ("琉球", 1320, 810),
]
assert len(SEEDS) == 29

im = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float64)
R, G, B = im[:, :, 0], im[:, :, 1], im[:, :, 2]
luma = 0.299 * R + 0.587 * G + 0.114 * B
lab = skcolor.rgb2lab(im / 255.0)

# ── sea ──
sea = (B - R > 5) & (luma > 70)
sea = ndimage.binary_opening(sea, np.ones((3, 3)))
sea = ndimage.binary_closing(sea, np.ones((5, 5)))

# ── border ink: dark + strong color gradient ──
sm = ndimage.gaussian_filter(im, sigma=(2.0, 2.0, 0))
gx = np.gradient(sm, axis=1)
gy = np.gradient(sm, axis=0)
grad = np.sqrt((gx ** 2).sum(-1) + (gy ** 2).sum(-1))
dark = luma < 95
# strong color transition
grad_n = grad / (grad.max() + 1e-6)
border_ink = dark & (grad_n > 0.04)
# keep only somewhat elongated / line-like: remove tiny blobs of pure dark text? keep text too —
# text islands don't disconnect regions. Remove large dark blobs (deep mountain shadow inhomogeneous):
border_ink = ndimage.binary_closing(border_ink, np.ones((3, 3)), iterations=1)
# open to thin strokes
border_ink = ndimage.binary_opening(border_ink, np.ones((2, 2)))

# walls for growth: border ink dilated a bit + sea + exclude
wall = ndimage.binary_dilation(border_ink, np.ones((3, 3)), iterations=1) | sea
for x0, y0, x1, y1 in EXCLUDE:
    wall[y0:y1, x0:x1] = True

free = ~wall
print(f"sea={sea.sum()} border_ink={border_ink.sum()} wall={wall.sum()} free={free.sum()}")

# ── seed colors (median Lab in disc, skip dark/text pixels) ──
ref_lab = []
seed_xy = []
for nm, sx, sy in SEEDS:
    ys, xs = np.ogrid[-8:9, -8:9]
    disc = xs * xs + ys * ys <= 64
    y0, y1 = max(0, sy - 8), min(H, sy + 9)
    x0, x1 = max(0, sx - 8), min(W, sx + 9)
    patch = lab[y0:y1, x0:x1]
    dmask = disc[: y1 - y0, : x1 - x0]
    lpatch = luma[y0:y1, x0:x1]
    ok = dmask & (lpatch > 60) & (lpatch < 230)
    if ok.sum() < 10:
        ok = dmask
    cols = patch[ok]
    med = np.median(cols, axis=0)
    ref_lab.append(med)
    seed_xy.append((sx, sy, nm, med))
    print(f"seed {nm:4s} ({sx:4d},{sy:4d}) Lab={med.round(1)} n={int(ok.sum())}")

ref_lab = np.array(ref_lab, dtype=np.float64)  # (29,3)

# ── multi-source geodesic growth (Dijkstra-like) ──
# cost to enter pixel p from region with ref c = ||lab(p)-c||_2
# also small step cost to prefer spatial coherence
INF = 1e18
dist = np.full((H, W), INF, dtype=np.float64)
owner = np.zeros((H, W), dtype=np.int16)  # 0=unlabeled, 1..29

# binary heap: (cost, y, x)
heap = []
for i, (sx, sy, nm, _) in enumerate(seed_xy, start=1):
    if wall[sy, sx]:
        # nudge seed to nearest free pixel
        found = False
        for rad in range(1, 25):
            for dy in range(-rad, rad + 1):
                for dx in range(-rad, rad + 1):
                    ny, nx = sy + dy, sx + dx
                    if 0 <= ny < H and 0 <= nx < W and not wall[ny, nx]:
                        sx, sy = nx, ny
                        found = True
                        break
                if found:
                    break
            if found:
                break
        print(f"  nudged {nm} -> ({sx},{sy})")
        seed_xy[i - 1] = (sx, sy, nm, seed_xy[i - 1][3])
    c = ref_lab[i - 1]
    d = float(np.linalg.norm(lab[sy, sx] - c))
    dist[sy, sx] = 0.0
    owner[sy, sx] = i
    heapq.heappush(heap, (d, sy, sx, i))

STEP = 1.5  # spatial regularizer per pixel step
print("growing...")
push = heapq.heappush
pop = heapq.heappop
lab_flat = lab.reshape(-1, 3)
dist_flat = dist.reshape(-1)
owner_flat = owner.reshape(-1)
wall_flat = wall.reshape(-1)

while heap:
    cost, y, x, own = pop(heap)
    idx = y * W + x
    if cost > dist_flat[idx] + 1e-9:
        continue
    if owner_flat[idx] != own:
        continue
    c = ref_lab[own - 1]
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = y + dy, x + dx
        if ny < 0 or ny >= H or nx < 0 or nx >= W:
            continue
        nidx = ny * W + nx
        if wall_flat[nidx]:
            continue
        # color distance to THIS region's reference
        cd = float(np.linalg.norm(lab_flat[nidx] - c))
        nc = cost + STEP + cd * 0.15
        if nc < dist_flat[nidx] - 1e-9:
            dist_flat[nidx] = nc
            owner_flat[nidx] = own
            push(heap, (nc, ny, nx, own))

owner = owner_flat.reshape(H, W)
print("labeled", int((owner > 0).sum()), "of free", int(free.sum()))

# assign leftover free pixels to nearest label (hole fill)
unl = free & (owner == 0)
if unl.any():
    # iterative: majority of labeled neighbors
    for _ in range(20):
        unl = free & (owner == 0)
        if not unl.any():
            break
        filled = np.zeros_like(unl)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            sh = np.roll(owner, (dy, dx), (0, 1))
            m = unl & (sh > 0) & (~filled)
            # take first found neighbor id (then resolve conflicts by voting below)
            owner[m & (owner == 0)] = sh[m & (owner == 0)]
        # actually simple: set from any neighbor repeatedly
    # proper vote fill
    owner = owner.copy()
    for _ in range(30):
        unl = free & (owner == 0)
        if not unl.any():
            break
        votes = np.zeros((H, W, 30), dtype=np.int32)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            sh = np.roll(owner, (dy, dx), (0, 1))
            for k in range(1, 30):
                votes[:, :, k] += (sh == k)
        best = votes.argmax(axis=2)
        has = unl & (votes.max(axis=2) > 0)
        owner[has] = best[has]
    print("after fill unlabeled free", int((free & (owner == 0)).sum()))

# sea → 0 already; wall interior that is sea stays 0; non-sea wall (ink) set 0 for mask
mask = owner.copy()
mask[sea] = 0
mask[wall & ~sea] = 0  # pure ink pixels unowned in mask (thin)

# stats
print("\nrid  name   area   bbox")
names = [s[0] for s in SEEDS]
for i, nm in enumerate(names, 1):
    m = mask == i
    a = int(m.sum())
    if a:
        ys, xs = np.where(m)
        bb = (int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max()))
    else:
        bb = None
    flag = "  **EMPTY**" if a < 50 else ""
    print(f"{i:2d}  {nm:4s}  {a:7d}  {bb}{flag}")

# ── save mask png (R=rid) ──
mrgb = np.stack([mask, mask * 0, mask * 0], axis=-1).astype(np.uint8)
Image.fromarray(mrgb).save(fr"{OUT}\mask_v3.png")

# ── preview: random colors + boundaries + seeds ──
rng = np.random.default_rng(7)
pal = np.zeros((30, 3), dtype=np.uint8)
pal[1:] = rng.integers(40, 235, (29, 3), dtype=np.uint8)
vis = pal[mask].copy()
# dim sea
vis[sea] = (20, 40, 55)
# boundaries between different labels
bnd = np.zeros((H, W), bool)
bnd[:, :-1] |= (mask[:, :-1] != mask[:, 1:]) & (mask[:, :-1] > 0) & (mask[:, 1:] > 0)
bnd[:-1, :] |= (mask[:-1, :] != mask[1:, :]) & (mask[:-1, :] > 0) & (mask[1:, :] > 0)
vis[bnd] = (255, 255, 255)
# ink underlay
vis[border_ink] = (0, 0, 0)

dr = Image.fromarray(vis)
d2 = ImageDraw.Draw(dr)
for i, (sx, sy, nm, _) in enumerate(seed_xy, 1):
    d2.ellipse([sx - 5, sy - 5, sx + 5, sy + 5], outline=(255, 0, 255), width=2)
    d2.text((sx + 7, sy - 5), f"{i}:{nm}", fill=(255, 255, 0))

dr.save(fr"{OUT}\seg_v3_preview.png")
print("\nsaved mask_v3.png + seg_v3_preview.png")

# side-by-side with base
base = Image.open(SRC).convert("RGB")
sbs = Image.new("RGB", (W * 2 + 8, H), (0, 0, 0))
sbs.paste(base, (0, 0))
sbs.paste(dr, (W + 8, 0))
sbs.save(fr"{OUT}\seg_v3_sbs.png")
print("saved seg_v3_sbs.png")
