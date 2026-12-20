# -*- coding: utf-8 -*-
"""V2: 无错.png (semi-segmented) -> mask_v2.png + map-mask-v2.js + labeled debug."""
import json, os, sys, base64, io, heapq
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage
from skimage import morphology, color

sys.stdout.reconfigure(encoding="utf-8")

SRC = r"C:\Users\Administrator\Desktop\qunxiong\无错.png"
OUT = r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp"
W, H = 1536, 1024
EXCLUDE = [(0, 8, 93, 298)]  # V5.1: 收窄到标题框实体(实测 x15..90 y10..298+边距)，不再挖掉框右月氏/大夏领土

SEEDS0 = [
    ("北狄", 760, 70), ("月氏", 280, 155), ("大夏", 240, 310), ("西戎", 560, 270),
    ("匈奴", 840, 200), ("东胡", 1180, 170), ("扶余", 1370, 160), ("燕", 1100, 270),
    ("齐", 1240, 350), ("鲁", 1215, 460), ("宋", 1085, 580), ("吴", 1195, 560),
    ("越", 1350, 660), ("日本", 1465, 400), ("晋", 860, 350), ("曹", 950, 440),
    ("秦", 650, 450), ("周", 830, 530), ("郑", 965, 560), ("楚", 995, 700),
    ("吐蕃", 350, 500), ("天竺", 310, 750), ("蜀", 600, 630), ("巴", 755, 720),
    ("夜郎", 850, 790), ("百漢", 680, 800), ("桂", 757, 910), ("占城", 887, 950),
    ("狮子国", 320, 950), ("南越", 1160, 830), ("闽", 1300, 785), ("琉球", 1381, 838),
]
NAMES = [n for n, _, _ in SEEDS0]
N_K = len(SEEDS0)
KEEP_MULTI = {"日本", "琉球", "狮子国"}

rgb = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float64)
R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
luma = 0.299 * R + 0.587 * G + 0.114 * B
lab = color.rgb2lab(rgb / 255.0)

# sea: dark teal (R tiny, B moderate). blue kingdoms have R>=55.
sea = (R < 30) & (B > R + 50) & (luma < 170) & (B < 200)
sea = morphology.closing(sea, morphology.disk(3))
flood = sea.copy()
prop = np.zeros((H, W), bool)
prop[0, :] = flood[0, :]; prop[-1, :] = flood[-1, :]
prop[:, 0] |= flood[:, 0]; prop[:, -1] |= flood[:, -1]
sea = ndimage.binary_propagation(prop, mask=flood, structure=np.ones((3, 3), bool))
lab_s, n_s = ndimage.label(sea, np.ones((3, 3), bool))
if n_s:
    keep = np.zeros(n_s + 1, bool)
    for i in range(1, n_s + 1):
        m = lab_s == i
        if m.sum() >= 60:
            keep[i] = True
    sea = keep[lab_s]

work = ~sea
for x0, y0, x1, y1 in EXCLUDE:
    work[y0:y1, x0:x1] = False

# ink walls: black borders + labels (labels become holes, filled later)
ink = luma < 70
ink = morphology.remove_small_objects(ink, 6)
ink_w = morphology.closing(ink, morphology.disk(4))
ink_w &= ndimage.binary_dilation(ink, morphology.disk(6)) | ink

wall = ndimage.binary_dilation(ink_w, structure=np.ones((3, 3), bool), iterations=2)
passable = work & ~wall


def snap(x, y, rad=50):
    best, bs = (x, y), 1e18
    for yy in range(max(0, y - rad), min(H, y + rad + 1)):
        for xx in range(max(0, x - rad), min(W, x + rad + 1)):
            if not passable[yy, xx]:
                continue
            L = luma[yy, xx]
            if L < 55 or L > 235:
                continue
            d = (xx - x) ** 2 + (yy - y) ** 2
            if d < bs:
                bs, best = d, (xx, yy)
    return best


SEEDS = []
print("-- seed snap + color --")
for nm, x, y in SEEDS0:
    nx, ny = snap(x, y)
    if not passable[ny, nx]:
        passable[ny, nx] = True
        print(f"  FORCE {nm}")
    if (nx, ny) != (x, y):
        print(f"snap {nm}: ({x},{y})->({nx},{ny})")
    SEEDS.append((nm, nx, ny))

seed_lab = []
for nm, x, y in SEEDS:
    y0, y1 = max(0, y - 10), min(H, y + 11)
    x0, x1 = max(0, x - 10), min(W, x + 11)
    win = lab[y0:y1, x0:x1]
    wl = luma[y0:y1, x0:x1]
    wp = passable[y0:y1, x0:x1]
    m = wp & (wl > 65) & (wl < 235)
    px = win[m] if m.sum() >= 5 else win.reshape(-1, 3)
    seed_lab.append(np.median(px, axis=0))
    rgbm = np.median(rgb[y0:y1, x0:x1][m] if m.sum() >= 5 else rgb[y0:y1, x0:x1].reshape(-1, 3), 0)
    print(f"  {nm:5s} ({x:4d},{y:4d}) rgb=({rgbm[0]:.0f},{rgbm[1]:.0f},{rgbm[2]:.0f})")
seed_lab = np.stack(seed_lab, 0)

print("geodesic Voronoi...")
INF = 1e18
dist = np.full((H, W), INF, np.float64)
owner = np.zeros((H, W), np.int32)
dark = luma < 55
lab32 = lab.astype(np.float32)
NB = [(-1, 0, 1.0), (1, 0, 1.0), (0, -1, 1.0), (0, 1, 1.0),
      (-1, -1, 1.41421356), (-1, 1, 1.41421356), (1, -1, 1.41421356), (1, 1, 1.41421356)]

pq = []
for s, (nm, x, y) in enumerate(SEEDS, start=1):
    dist[y, x] = 0.0
    owner[y, x] = s
    heapq.heappush(pq, (0.0, x, y, s))

while pq:
    d, x, y, s = heapq.heappop(pq)
    if d > dist[y, x] + 1e-9:
        continue
    sl = seed_lab[s - 1]
    for dx, dy, w in NB:
        nx, ny = x + dx, y + dy
        if nx < 0 or ny < 0 or nx >= W or ny >= H:
            continue
        if not passable[ny, nx]:
            continue
        c = lab32[ny, nx]
        cd = abs(c[0] - sl[0]) + abs(c[1] - sl[1]) + abs(c[2] - sl[2])
        if dark[ny, nx]:
            cd *= 0.15
        elif luma[ny, nx] > 225:
            cd *= 0.5
        nd = d + w * (1.0 + 1.0 * cd)
        if nd < dist[ny, nx] - 1e-9:
            dist[ny, nx] = nd
            owner[ny, nx] = s
            heapq.heappush(pq, (nd, nx, ny, s))

labels = owner.copy()
for s, (nm, x, y) in enumerate(SEEDS, start=1):
    labels[y, x] = s
    for dy in range(-1, 2):
        for dx in range(-1, 2):
            yy, xx = y + dy, x + dx
            if 0 <= yy < H and 0 <= xx < W and passable[yy, xx]:
                labels[yy, xx] = s

# fill wall/text pixels by neighbor majority
un = (work) & (labels == 0)
for _ in range(10):
    if not un.any():
        break
    new = labels.copy()
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            if dx == 0 and dy == 0:
                continue
            sh = np.roll(np.roll(labels, dy, 0), dx, 1)
            f = un & (sh > 0) & (new == 0)
            new[f] = sh[f]
    labels = new
    un = work & (labels == 0)
if un.any():
    _, (iy, ix) = ndimage.distance_transform_edt(labels == 0, return_indices=True)
    labels[un] = labels[iy[un], ix[un]]

# color-repair: free CCs (no seed) -> nearest seed color
print("color-repair...")
free = passable
lab_cc, n_cc = ndimage.label(free, np.ones((3, 3), bool))
seed_cc = {}
for s, (nm, x, y) in enumerate(SEEDS, start=1):
    seed_cc[s] = int(lab_cc[y, x])
cc_sz = ndimage.sum(free, lab_cc, range(1, n_cc + 1)) if n_cc else np.array([])
cc_mean = np.zeros((n_cc + 1, 3), np.float64)
for c in range(1, n_cc + 1):
    m = lab_cc == c
    if m.any():
        cc_mean[c] = lab[m].mean(axis=0)
for c in range(1, n_cc + 1):
    if cc_sz[c - 1] < 25:
        continue
    if any(seed_cc[s] == c for s in seed_cc):
        continue
    m = lab_cc == c
    dists = np.abs(seed_lab - cc_mean[c]).sum(axis=1)
    labels[m] = int(np.argmin(dists)) + 1

labels[~work] = 0

# per-kingdom CC cleanup
for rid in range(1, N_K + 1):
    nm = NAMES[rid - 1]
    m = labels == rid
    if not m.any():
        print(f"EMPTY {nm}")
        continue
    lab_l, n = ndimage.label(m, np.ones((3, 3), bool))
    if n <= 1:
        continue
    sc = ndimage.sum(m, lab_l, range(1, n + 1))
    sx, sy = SEEDS[rid - 1][1], SEEDS[rid - 1][2]
    seed_c = int(lab_l[sy, sx])
    if nm in KEEP_MULTI:
        keep = {i + 1 for i, s in enumerate(sc) if s >= 30}
        if seed_c > 0 and sc[seed_c - 1] >= 15:
            keep.add(seed_c)
        if not keep:
            keep = {int(np.argmax(sc)) + 1}
        drop = np.ones(n + 1, bool)
        for i in keep:
            drop[i] = False
        drop[0] = True
        labels[m & drop[lab_l]] = 0
    else:
        if seed_c > 0 and sc[seed_c - 1] >= 12:
            keepc = seed_c
        else:
            keepc = int(np.argmax(sc)) + 1
        labels[m & (lab_l != keepc)] = 0

un = work & (labels == 0)
if un.any():
    _, (iy, ix) = ndimage.distance_transform_edt(labels == 0, return_indices=True)
    labels[un] = labels[iy[un], ix[un]]
labels[~work] = 0
labels[sea] = 0

sizes = {NAMES[i - 1]: int((labels == i).sum()) for i in range(1, N_K + 1)}
print("sizes:", sizes)

ok = 0
bad = []
for i, (nm, sx, sy) in enumerate(SEEDS, start=1):
    got = int(labels[sy, sx])
    if got == i:
        ok += 1
    else:
        bad.append(f"{nm}({sx},{sy}) got={NAMES[got-1] if got else 0}")
print(f"probes {ok}/{N_K}")
for b in bad:
    print("  MISS", b)

# ── outputs ──
# mask.png (R=rid)
mimg = np.zeros((H, W, 3), np.uint8)
mimg[..., 0] = labels
Image.fromarray(mimg).save(os.path.join(OUT, "mask_v2.png"))

# b64 js (same contract as map-mask.js)
buf = io.BytesIO()
Image.fromarray(mimg).save(buf, format="PNG", optimize=True)
js = (f'const MASK_B64="{base64.b64encode(buf.getvalue()).decode()}";\n'
      f'const MASK_NAMES={json.dumps(["海"] + NAMES, ensure_ascii=False)};\n')
with open(os.path.join(OUT, "map-mask-v2.js"), "w", encoding="utf-8") as f:
    f.write(js)
print(f"wrote mask_v2.png + map-mask-v2.js ({len(js)} bytes)")

# labeled debug over source
rng = np.random.default_rng(7)
pal = np.zeros((N_K + 1, 3), np.uint8)
pal[0] = [10, 40, 60]
pal[1:] = rng.integers(30, 245, (N_K, 3), np.uint8)
dbg = (rgb * 0.45 + pal[np.clip(labels, 0, N_K)] * 0.55).astype(np.uint8)
di = Image.fromarray(dbg)
dd = ImageDraw.Draw(di)
try:
    font = ImageFont.truetype("C:/Windows/Fonts/msyh.ttc", 16)
except Exception:
    font = ImageFont.load_default()
for i, (nm, sx, sy) in enumerate(SEEDS, start=1):
    dd.ellipse([sx - 4, sy - 4, sx + 4, sy + 4], fill=(255, 255, 0), outline=(0, 0, 0))
    dd.text((sx + 6, sy - 8), str(i), fill=(255, 255, 0), font=font)
di.save(os.path.join(OUT, "debug-labels-v2.png"))
print("wrote debug-labels-v2.png")
print("done")
