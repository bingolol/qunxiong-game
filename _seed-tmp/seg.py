# -*- coding: utf-8 -*-
"""New flat-ish map: ink-line walls only → multi-source geodesic Voronoi → previews."""
import json, os, sys, heapq
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage
from skimage import measure, morphology, color

sys.stdout.reconfigure(encoding="utf-8")

SRC = r"C:\Users\Administrator\Desktop\qunxiong\ChatGPT Image 2026年9月24日 19_52_42.png"
OUT = os.path.dirname(os.path.abspath(__file__))
W, H = 1536, 1024
EXCLUDE = [(0, 15, 148, 345), (1380, 10, 1536, 205)]

SEEDS0 = [
    ("北狄", 760, 70),
    ("月氏", 250, 165),
    ("大夏", 230, 300),
    ("西戎", 560, 275),
    ("匈奴", 840, 195),
    ("东胡", 1165, 165),
    ("扶余", 1355, 155),
    ("燕", 970, 370),
    ("齐", 1175, 415),
    ("鲁", 1125, 505),
    ("宋", 1085, 580),
    ("吴", 1220, 585),
    ("越", 1345, 680),
    ("日本", 1460, 400),
    ("晋", 785, 405),
    ("曹", 925, 450),
    ("秦", 620, 500),
    ("周", 770, 585),
    ("郑", 965, 585),
    ("楚", 995, 710),
    ("吐蕃", 350, 500),
    ("天竺", 310, 760),
    ("驩国", 220, 845),
    ("蜀", 600, 630),
    ("巴", 755, 735),
    ("夜郎", 885, 795),
    ("百漢", 800, 855),
    ("扶南", 760, 945),
    ("占城", 885, 975),
    ("狮子国", 560, 975),
    ("南越", 1180, 885),
    ("闽", 1300, 785),
    ("琉球", 1470, 830),
]
NAMES = [n for n, _, _ in SEEDS0]
N_K = len(SEEDS0)
KEEP_MULTI = {"日本", "琉球", "狮子国", "扶余", "楚", "南越", "占城", "百漢", "夜郎", "扶南"}

rgb = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float64)
R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
luma = 0.299 * R + 0.587 * G + 0.114 * B
lab = color.rgb2lab(rgb / 255.0)

# ── dark ink boundary lines (NOT red fills: 齐/郑/占城/日本 are red states) ──
ink = (luma < 95) & (R >= B - 20)
ink = morphology.remove_small_objects(ink, 8)
li, ni = ndimage.label(ink, np.ones((3, 3), bool))
if ni:
    sizes = ndimage.sum(ink, li, range(1, ni + 1))
    drop = np.zeros(ni + 1, bool)
    for i, s in enumerate(sizes, start=1):
        if s > 3000:
            ys, xs = np.where(li == i)
            bw, bh = int(np.ptp(xs)) + 1, int(np.ptp(ys)) + 1
            if s / float(bw * bh) > 0.35 and min(bw, bh) > 25:
                drop[i] = True
    if drop.any():
        ink &= ~drop[li]
ink_w = morphology.closing(ink, morphology.disk(6))
ink_w = morphology.closing(ink_w, morphology.disk(4))
ink_w &= ndimage.binary_dilation(ink, morphology.disk(8)) | ink

# ── sea ──
blueish = (B > R + 4) & (B > 70)
water = morphology.closing(blueish, morphology.disk(6))
flood_mask = water & ~ndimage.binary_dilation(ink_w, iterations=2)
sea = np.zeros((H, W), bool)
sea[0, :] = flood_mask[0, :]
sea[-1, :] = flood_mask[-1, :]
sea[:, 0] |= flood_mask[:, 0]
sea[:, -1] |= flood_mask[:, -1]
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

wall = ndimage.binary_dilation(ink_w, structure=np.ones((3, 3), bool), iterations=2)
passable = work & ~wall


def snap(x, y, rad=50):
    best, bs = (x, y), 1e18
    for yy in range(max(0, y - rad), min(H, y + rad + 1)):
        for xx in range(max(0, x - rad), min(W, x + rad + 1)):
            if not passable[yy, xx]:
                continue
            L = luma[yy, xx]
            if L < 55 or L > 230:
                continue
            d = (xx - x) ** 2 + (yy - y) ** 2
            if d < bs:
                bs, best = d, (xx, yy)
    return best


SEEDS = []
for nm, x, y in SEEDS0:
    nx, ny = snap(x, y)
    if (nx, ny) != (x, y):
        print(f"snap {nm}: ({x},{y})->({nx},{ny}) L={luma[ny,nx]:.0f}")
    if not passable[ny, nx]:
        passable[ny, nx] = True
        print(f"  FORCE {nm}")
    SEEDS.append((nm, nx, ny))

seed_lab = []
for nm, x, y in SEEDS:
    y0, y1 = max(0, y - 12), min(H, y + 13)
    x0, x1 = max(0, x - 12), min(W, x + 13)
    win = lab[y0:y1, x0:x1]
    wl = luma[y0:y1, x0:x1]
    wp = passable[y0:y1, x0:x1]
    m = wp & (wl > 65) & (wl < 225)
    px = win[m] if m.sum() >= 5 else win.reshape(-1, 3)
    seed_lab.append(np.median(px, axis=0))
seed_lab = np.stack(seed_lab, 0)

print("geodesic Voronoi...")
INF = 1e18
dist = np.full((H, W), INF, np.float64)
owner = np.zeros((H, W), np.int32)
dark = luma < 55
lab32 = lab.astype(np.float32)
W_COLOR = 1.0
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
        elif luma[ny, nx] > 215:
            cd *= 0.5
        nd = d + w * (1.0 + W_COLOR * cd)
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

land_wall = work & (labels == 0)
for _ in range(8):
    if not land_wall.any():
        break
    new = labels.copy()
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            if dx == 0 and dy == 0:
                continue
            sh = np.roll(np.roll(labels, dy, 0), dx, 1)
            f = land_wall & (sh > 0) & (new == 0)
            new[f] = sh[f]
    labels = new
    land_wall = work & (labels == 0)

un = work & (labels == 0)
if un.any():
    _, (iy, ix) = ndimage.distance_transform_edt(labels == 0, return_indices=True)
    labels[un] = labels[iy[un], ix[un]]

print("color-repair empty CCs...")
free = passable
lab_cc, n_cc = ndimage.label(free, np.ones((3, 3), bool))
seed_cc = {}
for s, (nm, x, y) in enumerate(SEEDS, start=1):
    seed_cc[s] = int(lab_cc[y, x])

cc_mean = np.zeros((n_cc + 1, 3), np.float64)
for c in range(1, n_cc + 1):
    m = lab_cc == c
    if m.any():
        cc_mean[c] = lab[m].mean(axis=0)

cc_sz = ndimage.sum(free, lab_cc, range(1, n_cc + 1)) if n_cc else np.array([])

for c in range(1, n_cc + 1):
    if cc_sz[c - 1] < 30:
        continue
    if any(seed_cc[s] == c for s in seed_cc):
        continue
    m = lab_cc == c
    cm = cc_mean[c]
    dists = np.abs(seed_lab - cm).sum(axis=1)
    best = int(np.argmin(dists)) + 1
    labels[m] = best

labels[~work] = 0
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
        keep = {i + 1 for i, s in enumerate(sc) if s >= 40}
        if seed_c > 0 and sc[seed_c - 1] >= 20:
            keep.add(seed_c)
        if not keep:
            keep = {int(np.argmax(sc)) + 1}
        drop = np.ones(n + 1, bool)
        for i in keep:
            drop[i] = False
        drop[0] = True
        labels[m & drop[lab_l]] = 0
    else:
        if seed_c > 0 and sc[seed_c - 1] >= 15:
            keep = seed_c
        else:
            keep = int(np.argmax(sc)) + 1
        labels[m & (lab_l != keep)] = 0

un = work & (labels == 0)
if un.any():
    _, (iy, ix) = ndimage.distance_transform_edt(labels == 0, return_indices=True)
    labels[un] = labels[iy[un], ix[un]]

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


def rdp(points, eps):
    if len(points) < 3:
        return list(points)
    pts = np.asarray(points, dtype=np.float64)
    keep = np.zeros(len(pts), bool)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        if b <= a + 1:
            continue
        p0, p1 = pts[a], pts[b]
        seg = p1 - p0
        L = float(np.hypot(seg[0], seg[1]))
        mid = pts[a + 1:b] - p0
        if L < 1e-9:
            distp = np.hypot(mid[:, 0], mid[:, 1])
        else:
            distp = np.abs(seg[0] * mid[:, 1] - seg[1] * mid[:, 0]) / L
        j = int(np.argmax(distp))
        if distp[j] > eps:
            idx = a + 1 + j
            keep[idx] = True
            stack.append((a, idx))
            stack.append((idx, b))
    return [tuple(map(int, p)) for p, k in zip(points, keep) if k]


def contour_to_poly(mask, eps=1.4):
    if mask.sum() < 25:
        return []
    padded = np.zeros((H + 2, W + 2), bool)
    padded[1:-1, 1:-1] = mask
    cs = measure.find_contours(padded.astype(np.float64), 0.5)
    if not cs:
        return []
    cs.sort(key=lambda c: len(c), reverse=True)
    c = cs[0]
    pts = [(col - 1, row - 1) for row, col in c]
    if pts[0] != pts[-1]:
        pts.append(pts[0])
    uniq = [pts[0]]
    for p in pts[1:]:
        if p != uniq[-1]:
            uniq.append(p)
    simp = rdp(uniq, eps)
    if len(simp) > 1 and simp[0] == simp[-1]:
        simp = simp[:-1]
    return simp if len(simp) >= 3 else []


ink_for_snap = ndimage.binary_dilation(ink_w, morphology.disk(4))


def snap_poly_to_ink(poly, radius=14):
    if len(poly) < 3:
        return poly
    out = []
    for x, y in poly:
        x0, x1 = max(0, x - radius), min(W, x + radius + 1)
        y0, y1 = max(0, y - radius), min(H, y + radius + 1)
        win = ink_for_snap[y0:y1, x0:x1]
        if not win.any():
            out.append((x, y))
            continue
        ys, xs = np.where(win)
        xs = xs + x0
        ys = ys + y0
        d2 = (xs - x) ** 2 + (ys - y) ** 2
        j = int(np.argmin(d2))
        if d2[j] <= radius * radius:
            out.append((int(xs[j]), int(ys[j])))
        else:
            out.append((x, y))
    uniq = [out[0]]
    for p in out[1:]:
        if p != uniq[-1]:
            uniq.append(p)
    if len(uniq) > 1 and uniq[0] == uniq[-1]:
        uniq = uniq[:-1]
    return uniq if len(uniq) >= 3 else poly


polys = {}
for i, (nm, sx, sy) in enumerate(SEEDS, start=1):
    m = labels == i
    ms = ndimage.binary_opening(m, morphology.disk(1))
    ms = ndimage.binary_closing(ms, morphology.disk(2))
    if ms.sum() < 40:
        ms = m
    lab_l, n = ndimage.label(ms, np.ones((3, 3), bool))
    if n > 1:
        sc = ndimage.sum(ms, lab_l, range(1, n + 1))
        if nm in KEEP_MULTI:
            keep = np.zeros(n + 1, bool)
            for k, s in enumerate(sc, start=1):
                if s >= 40:
                    keep[k] = True
            if not keep.any():
                keep[int(np.argmax(sc)) + 1] = True
            ms = keep[lab_l]
        else:
            ms = lab_l == (int(np.argmax(sc)) + 1)
    poly = contour_to_poly(ms)
    poly = snap_poly_to_ink(poly, radius=14)
    polys[nm] = poly
    print(f"  {nm}: {int(m.sum())}px → {len(poly)} verts")

with open(os.path.join(OUT, "kingdom_polys.json"), "w", encoding="utf-8") as f:
    json.dump({"W": W, "H": H, "NAMES": NAMES, "SEEDS": SEEDS, "POLYS": polys}, f, ensure_ascii=False)

rng = np.random.default_rng(7)
pal = np.zeros((N_K + 1, 3), np.uint8)
pal[0] = [20, 50, 70]
pal[1:] = rng.integers(40, 240, (N_K, 3), np.uint8)
Image.fromarray(pal[np.clip(labels, 0, N_K)]).save(os.path.join(OUT, "seg_labels.png"))

dbg = rgb.astype(np.uint8).copy()
dbg[ink_w] = [0, 80, 255]
dbg[sea] = (dbg[sea] // 4)
Image.fromarray(dbg).save(os.path.join(OUT, "barrier_debug.png"))


def draw_overlay(scale=1, crops=None, fname="poly_preview.png"):
    base = Image.open(SRC).convert("RGBA")
    if scale != 1:
        base = base.resize((W * scale, H * scale), Image.NEAREST)
    ov = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    try:
        font = ImageFont.truetype("C:/Windows/Fonts/msyh.ttc", 15 * max(1, scale))
    except Exception:
        font = ImageFont.load_default()
    for nm, sx, sy in SEEDS:
        pts = polys.get(nm) or []
        if len(pts) < 3:
            continue
        sp = [(x * scale, y * scale) for x, y in pts]
        d.line(sp + [sp[0]], fill=(255, 20, 20, 255), width=max(2, int(1.5 * scale)))
        d.text((sx * scale, sy * scale), nm, fill=(255, 255, 40, 255), font=font)
    out = Image.alpha_composite(base, ov).convert("RGB")
    if not crops:
        out.save(os.path.join(OUT, fname))
        print("wrote", fname)
        return
    tw, th = 400 * scale, 320 * scale
    tiles = []
    for cx, cy in crops:
        x0 = max(0, min(W * scale - tw, cx * scale - tw // 2))
        y0 = max(0, min(H * scale - th, cy * scale - th // 2))
        tiles.append(out.crop((x0, y0, x0 + tw, y0 + th)))
    cols_n = 3
    rows_n = (len(tiles) + cols_n - 1) // cols_n
    canvas = Image.new("RGB", (cols_n * tw, rows_n * th), (0, 0, 0))
    for k, t in enumerate(tiles):
        canvas.paste(t, ((k % cols_n) * tw, (k // cols_n) * th))
    canvas.save(os.path.join(OUT, fname))
    print("wrote", fname)


draw_overlay(1, None, "poly_preview.png")
CROPS = [
    (760, 70), (250, 165), (560, 275),
    (840, 195), (1165, 165), (970, 370),
    (785, 405), (620, 500), (965, 585),
    (350, 500), (310, 760), (220, 845),
    (600, 630), (995, 710), (885, 795),
    (800, 855), (1180, 885), (1300, 785),
    (760, 945), (560, 975), (1345, 680), (1460, 400),
]
draw_overlay(4, CROPS, "poly_preview_4x.png")

mrgb = np.stack([labels, labels * 0, labels * 0], -1).astype(np.uint8)
Image.fromarray(mrgb).save(os.path.join(OUT, "mask_new.png"))
print("done")
