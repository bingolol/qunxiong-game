# -*- coding: utf-8 -*-
"""
v6: watershed + repair empty/small kingdoms + better sea + contour→SVG polys.
Output for user review:
  - _seed-tmp/poly_preview.png   (base + polygon edges)
  - _seed-tmp/poly_fill.png      (semi-transparent fills + edges)
  - map-borders.js KINGDOM_PATHS updated? NO — only preview this step
  - _seed-tmp/kingdom_paths.json
"""
import json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
from skimage import color as skcolor
from skimage import segmentation, measure, morphology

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

# expected approximate areas (px) from hand POLY — used only to flag disasters
EXPECTED = {
    "北狄": 90000, "匈奴": 40000, "东胡": 35000, "高丽": 20000, "日本": 15000,
    "月氏": 35000, "大夏": 25000, "西戎": 45000, "燕": 30000, "晋": 20000,
    "齐": 35000, "卫": 6000, "曹": 5000, "秦": 40000, "周": 6000,
    "郑": 3000, "鲁": 8000, "宋": 15000, "吴": 25000, "越": 25000,
    "闽": 25000, "楚": 55000, "蜀": 15000, "巴": 10000, "吐蕃": 50000,
    "天竺": 60000, "百濮": 40000, "南越": 40000, "琉球": 15000,
}

im = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float64)
R, G, B = im[:, :, 0], im[:, :, 1], im[:, :, 2]
luma = 0.299 * R + 0.587 * G + 0.114 * B
lab = skcolor.rgb2lab(im / 255.0)

# ── better sea: blue-ish OR deep water texture, exclude warm clouds by luma/R ──
sea = ((B - R > 4) & (luma > 55)) | ((B > R + 8) & (B > G + 2) & (luma < 70))
# also very dark blue-ish
sea |= (B > R + 3) & (luma < 50) & (B > 40)
sea = ndimage.binary_opening(sea, np.ones((3, 3)))
sea = ndimage.binary_closing(sea, np.ones((7, 7)))
# remove tiny sea holes on land (speckles)
sea = ndimage.binary_fill_holes(sea)
# but keep true ocean: fill holes only made sense for small land islands in sea —
# Actually fill_holes on sea fills land enclosed by sea which is WRONG for continents.
# Revert: don't fill all holes; only remove small non-sea specks inside sea via opening already done.
# Re-read: binary_fill_holes(sea) fills LAND holes inside sea — that would erase islands!
# Fix: recompute without aggressive fill — only close gaps in sea.
sea = ((B - R > 4) & (luma > 55)) | ((B > R + 8) & (B > G + 2) & (luma < 70))
sea |= (B > R + 3) & (luma < 50) & (B > 40)
sea = ndimage.binary_opening(sea, np.ones((3, 3)))
sea = ndimage.binary_closing(sea, np.ones((5, 5)))
# remove island-sized land holes? no — leave islands. Remove sea speckles on land:
lbl_s, ns = ndimage.label(sea)
if ns:
    ss = np.bincount(lbl_s.ravel())
    for i in range(1, ns + 1):
        if ss[i] < 40:
            sea[lbl_s == i] = False

exclude = np.zeros((H, W), bool)
for x0, y0, x1, y1 in EXCLUDE:
    exclude[y0:y1, x0:x1] = True

# clouds / title strip on left: the 春秋争霸 title is in exclude already partially
# bottom clouds: warm white, high luma low blue — should stay as "no man's land" → treat as blocked non-sea non-land for growth?
# For now only exclude the two legend boxes per user answer.

blocked = sea | exclude

# ── elevation ──
lab_s = ndimage.gaussian_filter(lab, sigma=(2.0, 2.0, 0))
gx = np.gradient(lab_s, axis=1)
gy = np.gradient(lab_s, axis=0)
elev = np.sqrt((gx ** 2).sum(-1) + (gy ** 2).sum(-1))
lu_s = ndimage.gaussian_filter(luma, sigma=1.5)
elev_l = np.sqrt(np.gradient(lu_s, axis=0) ** 2 + np.gradient(lu_s, axis=1) ** 2)
elev = elev + 0.35 * elev_l
elev = ndimage.gaussian_filter(elev, sigma=1.0)

# ── seed ref colors ──
ref = []
sxys = []
for nm, sx, sy in SEEDS:
    px, py = sx, sy
    if blocked[py, px] or luma[py, px] < 55:
        for rad in range(1, 30):
            found = False
            for dy in range(-rad, rad + 1):
                for dx in range(-rad, rad + 1):
                    ny, nx = sy + dy, sx + dx
                    if 0 <= ny < H and 0 <= nx < W and not blocked[ny, nx] and luma[ny, nx] >= 55:
                        px, py = nx, ny
                        found = True
                        break
                if found:
                    break
            if found:
                break
        if (px, py) != (sx, sy):
            print(f"nudge {nm} ({sx},{sy})->({px},{py})")
    y0, y1 = max(0, py - 8), min(H, py + 9)
    x0, x1 = max(0, px - 8), min(W, px + 9)
    patch = lab[y0:y1, x0:x1].reshape(-1, 3)
    lp = luma[y0:y1, x0:x1].reshape(-1)
    ok = (lp > 70) & (lp < 235)
    if ok.sum() < 12:
        ok = np.ones_like(lp, bool)
    ref.append(np.median(patch[ok], axis=0))
    sxys.append((nm, px, py))
ref = np.asarray(ref, dtype=np.float64)

# ── markers ──
markers = np.zeros((H, W), dtype=np.int32)
markers[sea] = 30
markers[exclude] = 31
for i, (nm, px, py) in enumerate(sxys, 1):
    for dy in range(-4, 5):
        for dx in range(-4, 5):
            if dx * dx + dy * dy > 16:
                continue
            ny, nx = py + dy, px + dx
            if 0 <= ny < H and 0 <= nx < W and markers[ny, nx] == 0:
                markers[ny, nx] = i

print("watershed...")
labels = segmentation.watershed(elev, markers, mask=~blocked)
mask = labels.astype(np.int16)
mask[labels >= 30] = 0

def area_of(mask, i):
    return int((mask == i).sum())

# ── repair: any kingdom area too small → local color BFS claiming pixels ──
print("repair small/empty...")
LAB_F = lab.reshape(-1, 3)
for i, (nm, px, py) in enumerate(sxys, 1):
    a = area_of(mask, i)
    exp = EXPECTED[nm]
    if a >= min(800, exp * 0.15):
        continue
    print(f"  repair {nm} (rid={i}) area={a} exp~{exp}")
    # BFS from seed, color gate, not blocked, limit radius
    from collections import deque
    qi = deque()
    # claim seed disc
    for dy in range(-6, 7):
        for dx in range(-6, 7):
            ny, nx = py + dy, px + dx
            if 0 <= ny < H and 0 <= nx < W and not blocked[ny, nx]:
                if np.linalg.norm(lab[ny, nx] - ref[i - 1]) < 40:
                    mask[ny, nx] = i
                    qi.append((ny, nx))
    ci = ref[i - 1]
    TH = 36
    max_px = max(exp * 2, 5000)
    got = 0
    while qi and got < max_px:
        y, x = qi.popleft()
        got += 1
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if ny < 0 or ny >= H or nx < 0 or nx >= W:
                continue
            if blocked[ny, nx]:
                continue
            # allow stealing from others only if color matches well
            d = lab[ny, nx] - ci
            if d[0] * d[0] + d[1] * d[1] + d[2] * d[2] > TH * TH:
                continue
            # don't steal from sea-adjacent tiny? steal freely from land
            if mask[ny, nx] != i:
                # only steal if current owner is not a much-better color match
                cur = mask[ny, nx]
                if cur > 0 and cur <= 29:
                    dcur = np.linalg.norm(lab[ny, nx] - ref[cur - 1])
                    dmine = np.linalg.norm(d)
                    if dcur + 4 < dmine:
                        continue
                mask[ny, nx] = i
                qi.append((ny, nx))
    print(f"    → {area_of(mask, i)}")

# ── cleanup: small islands of wrong id, holes ──
def cleanup(mask, min_area=100):
    for _ in range(5):
        changed = False
        for i in range(1, 30):
            m = mask == i
            if not m.any():
                continue
            # split components
            cc, n = ndimage.label(m)
            if n <= 1:
                continue
            sizes = np.bincount(cc.ravel())
            for k in range(1, n + 1):
                if sizes[k] >= min_area:
                    continue
                piece = cc == k
                # merge into neighboring majority
                pad = ndimage.binary_dilation(piece, np.ones((3, 3))) & ~piece
                nids = mask[pad]
                nids = nids[nids > 0]
                if len(nids) == 0:
                    mask[piece] = 0
                    changed = True
                    continue
                vals, cnts = np.unique(nids, return_counts=True)
                mask[piece] = vals[np.argmax(cnts)]
                changed = True
        if not changed:
            break
    return mask

mask = cleanup(mask, 80)

# fill small internal holes per kingdom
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
                if 0 < hs[h] <= 150:
                    mask[hl == h] = i

# unclaimed land → nearest seed color if close
free = (~blocked) & (mask == 0)
if free.any():
    fi = np.where(free.ravel())[0]
    Lf = LAB_F[fi]
    d2 = ((Lf[:, None, :] - ref[None, :, :]) ** 2).sum(-1)
    best = d2.argmin(1)
    bd = np.sqrt(d2[np.arange(len(fi)), best])
    ok = bd < 40
    mask.ravel()[fi[ok]] = best[ok] + 1
    print(f"free fill {int(ok.sum())}/{len(fi)}")

print("\nrid name   area   exp    bbox")
stats = []
for i, (nm, px, py) in enumerate(sxys, 1):
    m = mask == i
    a = int(m.sum())
    if a:
        ys, xs = np.where(m)
        bb = (int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max()))
    else:
        bb = None
    exp = EXPECTED[nm]
    flag = ""
    if a < 100:
        flag = " **EMPTY**"
    elif a > exp * 4:
        flag = " **TOO BIG**"
    elif a < exp * 0.1:
        flag = " **TOO SMALL**"
    print(f"{i:2d} {nm:4s} {a:7d} {exp:6d}  {bb}{flag}")
    stats.append((nm, a, bb, flag))

# ── contours → polygon paths ──
# slightly smooth mask boundaries with modal filter to reduce pixel stair
mask_sm = mask.copy()
# one pass: majority 3x3 among non-zero
def majority_smooth(mask, rounds=1):
    for _ in range(rounds):
        new = mask.copy()
        for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
            sh = np.roll(mask, (dy, dx), (0, 1))
            # where neighbor equals center or center 0, keep; else maybe change
            # simpler: only smooth boundary pixels
            pass
        # boundary pixels
        b = np.zeros(mask.shape, bool)
        b[:, :-1] |= mask[:, :-1] != mask[:, 1:]
        b[:-1, :] |= mask[:-1, :] != mask[1:, :]
        # for each boundary pixel, take mode of 3x3
        H_, W_ = mask.shape
        ys, xs = np.where(b)
        for y, x in zip(ys, xs):
            y0, y1 = max(0, y - 1), min(H_, y + 2)
            x0, x1 = max(0, x - 1), min(W_, x + 2)
            win = mask[y0:y1, x0:x1].ravel()
            win = win[win > 0]
            if len(win) == 0:
                continue
            vals, cnts = np.unique(win, return_counts=True)
            new[y, x] = vals[np.argmax(cnts)]
        mask = new
    return mask

# Skip expensive pixel loop smooth — use contour coordinates directly with slight smoothing
def mask_to_paths(mask, rid, min_area=80, simplify_eps=1.2, smooth_win=5):
    m = (mask == rid).astype(np.uint8)
    if m.sum() < min_area:
        return []
    # pad to help find_contours at border
    padded = np.pad(m, 1, constant_values=0)
    contours = measure.find_contours(padded.astype(float), 0.5)
    paths = []
    for c in contours:
        # c is (row, col) → (y, x); undo pad
        pts = c[:, ::-1] - 1.0  # (x, y)
        if len(pts) < 8:
            continue
        # drop contours that are just the padded bbox artifact
        # smooth with moving average
        if smooth_win >= 3 and len(pts) > smooth_win * 2:
            k = smooth_win
            # circular smooth for closed contour
            ext = np.vstack([pts[-k:], pts, pts[:k]])
            ker = np.ones(k) / k
            xs = np.convolve(ext[:, 0], ker, mode="same")[k:-k]
            ys = np.convolve(ext[:, 1], ker, mode="same")[k:-k]
            pts = np.stack([xs, ys], axis=1)
        # simplify
        from skimage.measure import approximate_polygon
        sp = approximate_polygon(pts, tolerance=simplify_eps)
        if len(sp) < 4:
            continue
        # area sign / drop tiny holes-like inner contours: keep largest few by area
        def poly_area(p):
            x, y = p[:, 0], p[:, 1]
            return 0.5 * np.abs(np.dot(x, np.roll(y, 1)) - np.dot(y, np.roll(x, 1)))
        paths.append((poly_area(sp), sp))
    if not paths:
        return []
    paths.sort(key=lambda t: -t[0])
    # keep main + holes if any large — for tint mask holes matter less; keep all > 200
    keep = [p for a, p in paths if a > 200 or p is paths[0][1]]
    # actually keep outer (largest) and any with area>500 (significant holes)
    outer = paths[0][1]
    result_d = []
    all_d = "M" + ",".join(f"{x:.1f},{y:.1f}" for x, y in outer) + "Z"
    for a, p in paths[1:]:
        if a > 400:
            all_d += "M" + ",".join(f"{x:.1f},{y:.1f}" for x, y in p) + "Z"
    return all_d

kingdom_paths = {}
for i, (nm, px, py) in enumerate(sxys, 1):
    d = mask_to_paths(mask, i)
    kingdom_paths[nm] = d
    print(f"path {nm}: {len(d)} chars")

with open(fr"{OUT}\kingdom_paths.json", "w", encoding="utf-8") as f:
    json.dump({"W": W, "H": H, "paths": kingdom_paths}, f, ensure_ascii=False, indent=0)

# also save mask
mrgb = np.stack([mask, mask * 0, mask * 0], -1).astype(np.uint8)
Image.fromarray(mrgb).save(fr"{OUT}\mask_v6.png")

# ── previews ──
rng = np.random.default_rng(7)
pal = np.zeros((30, 3), np.uint8)
pal[1:] = rng.integers(40, 235, (29, 3), np.uint8)

# fill preview: translucent color + white edges + ink under
base = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float64)
fill = base.copy()
land = mask > 0
tint = pal[np.clip(mask, 0, 29)].astype(np.float64)
fill[land] = fill[land] * 0.35 + tint[land] * 0.65

bnd = np.zeros((H, W), bool)
bnd[:, :-1] |= (mask[:, :-1] != mask[:, 1:]) & (mask[:, :-1] > 0) & (mask[:, 1:] > 0)
bnd[:-1, :] |= (mask[:-1, :] != mask[1:, :]) & (mask[:-1, :] > 0) & (mask[1:, :] > 0)
# also boundary vs sea
bnd[:, :-1] |= (mask[:, :-1] != mask[:, 1:]) & ((mask[:, :-1] > 0) | (mask[:, 1:] > 0)) & ~((mask[:, :-1] > 0) & (mask[:, 1:] > 0) & (mask[:, :-1] == mask[:, 1:]))
# simplify: any label change where at least one side is land
ch = np.zeros((H, W), bool)
ch[:, :-1] |= mask[:, :-1] != mask[:, 1:]
ch[:-1, :] |= mask[:-1, :] != mask[1:, :]
ch &= (mask > 0) | np.roll(mask > 0, 1, 1) | np.roll(mask > 0, 1, 0)
ch &= ((mask > 0).astype(int) + np.roll((mask > 0), 1, 1).astype(int) + np.roll((mask > 0), 1, 0).astype(int)) >= 1
# cleaner: land-vs-other where labels differ
land_m = mask > 0
diff = np.zeros((H, W), bool)
diff[:, :-1] |= mask[:, :-1] != mask[:, 1:]
diff[:-1, :] |= mask[:-1, :] != mask[1:, :]
edge = diff & (land_m | np.roll(land_m, 1, 1) | np.roll(land_m, 1, 0))
# only keep if not both sea
both_sea = (~land_m) & (~np.roll(land_m, 1, 1)) & (~np.roll(land_m, 1, 0))
# pixel is edge of land
edge = diff & land_m  # boundary pixel on land side
# dilate edge slightly for visibility
edge = ndimage.binary_dilation(edge, np.ones((2, 2)))

fill_u8 = fill.astype(np.uint8)
fill_u8[edge] = [255, 240, 200]

# draw polygon paths on top for true "polygon" preview
poly_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
pd = ImageDraw.Draw(poly_layer)
# parse paths back for drawing — simpler: draw mask contours already as edge
# Also draw actual path strings
import re
for nm, dstr in kingdom_paths.items():
    if not dstr:
        continue
    for sub in dstr.split("M")[1:]:
        sub = sub.rstrip("Z")
        coords = [tuple(map(float, p.split(","))) for p in sub.split("L") if "," in p]
        if len(coords) >= 3:
            pd.line(coords + [coords[0]], fill=(255, 60, 60, 255), width=2)

fill_img = Image.fromarray(fill_u8).convert("RGBA")
fill_img = Image.alpha_composite(fill_img, poly_layer)
Image.fromarray(np.asarray(fill_img.convert("RGB"))).save(fr"{OUT}\poly_fill.png")

# edge-only on base
edge_vis = np.asarray(Image.open(SRC).convert("RGB")).copy()
edge_vis[edge] = [255, 30, 30]
# draw path curves in yellow
edge_ov = Image.fromarray(edge_vis).convert("RGBA")
edge_ov = Image.alpha_composite(edge_ov, poly_layer)
Image.fromarray(np.asarray(edge_ov.convert("RGB"))).save(fr"{OUT}\poly_preview.png")

# labeled preview
rng2 = np.random.default_rng(7)
vis = pal[np.clip(mask, 0, 29)].copy()
vis[sea] = (18, 36, 50)
vis[exclude] = (40, 30, 20)
vis[edge] = (255, 255, 255)
img = Image.fromarray(vis)
d = ImageDraw.Draw(img)
for i, (nm, px, py) in enumerate(sxys, 1):
    d.ellipse([px - 5, py - 5, px + 5, py + 5], outline=(255, 0, 255), width=2)
    d.text((px + 7, py - 5), f"{i}:{nm}", fill=(255, 255, 0))
img.save(fr"{OUT}\seg_v6_preview.png")

sbs = Image.new("RGB", (W * 2 + 8, H), (0, 0, 0))
sbs.paste(Image.open(SRC).convert("RGB"), (0, 0))
sbs.paste(img, (W + 8, 0))
sbs.save(fr"{OUT}\seg_v6_sbs.png")

print("\nsaved: mask_v6, kingdom_paths.json, poly_fill.png, poly_preview.png, seg_v6_*")
