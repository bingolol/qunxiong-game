# -*- coding: utf-8 -*-
"""
Derive crisp SVG border paths snapped to hand-painted casing strokes.
Output: map-borders.js (MAP_BORDERS)

Two-pass snap: for every border pixel between adjacent kingdoms, walk to the
darkest casing pixel within a local window, tracing the painted line center.
Adjacent kingdoms share the SAME traced path (deduplicated). Produces paths that
visually align with the hand-drawn borders in the base map.
"""
import json
import numpy as np
from PIL import Image, ImageDraw

SRC = "群雄争霸边界版.png"
W, H = 1536, 1024
EXCLUDE = [(0, 15, 148, 345), (1380, 10, 1536, 205)]

PROV_NAMES = {"燕", "晋", "齐", "卫", "曹", "秦", "周", "郑", "鲁", "宋", "吴", "越", "闽", "楚", "蜀", "巴"}

POLY = [
 ("北狄",[(88,28),(330,12),(620,0),(900,0),(1092,14),(1100,78),(1058,144),(944,184),(760,198),(560,196),(370,180),(212,144),(100,84)]),
 ("匈奴",[(1000,46),(1130,26),(1204,40),(1220,110),(1186,196),(1114,230),(1022,236),(936,204),(900,140),(906,70)]),
 ("东胡",[(1160,60),(1290,40),(1358,80),(1364,170),(1298,240),(1196,240),(1132,200),(1130,110)]),
 ("高丽",[(1332,160),(1408,180),(1416,270),(1360,356),(1296,340),(1310,220)]),
 ("日本",[(1452,350),(1512,350),(1522,470),(1480,550),(1434,500),(1422,400)]),
 ("月氏",[(112,120),(300,70),(420,116),(422,260),(346,290),(226,296),(120,276),(78,200)]),
 ("大夏",[(80,270),(226,260),(350,276),(340,344),(240,360),(116,344)]),
 ("西戎",[(336,166),(580,150),(716,164),(728,260),(656,340),(500,356),(370,340),(320,280),(328,204)]),
 ("燕",[(1010,270),(1152,266),(1286,296),(1286,380),(1220,450),(1104,452),(1016,416),(1000,320)]),
 ("晋",[(730,358),(1000,362),(996,444),(876,476),(750,476),(726,410)]),
 ("齐",[(1032,390),(1296,390),(1332,476),(1264,544),(1136,546),(1040,500),(1022,430)]),
 ("卫",[(860,464),(986,458),(992,504),(932,520),(874,516),(854,484)]),
 ("曹",[(986,430),(1062,444),(1070,492),(1014,502),(984,478)]),
 ("秦",[(500,380),(742,380),(774,488),(696,556),(548,560),(492,496),(488,432)]),
 ("周",[(746,500),(920,500),(932,552),(854,572),(760,568),(744,524)]),
 ("郑",[(958,496),(998,498),(1006,532),(974,548),(950,546),(948,514)]),
 ("鲁",[(1046,496),(1168,504),(1178,556),(1104,570),(1052,560)]),
 ("宋",[(988,568),(1148,568),(1164,632),(1098,654),(1014,650),(972,604)]),
 ("吴",[(1158,550),(1340,560),(1380,624),(1304,676),(1180,658),(1144,612)]),
 ("越",[(1206,650),(1360,664),(1424,726),(1366,792),(1242,786),(1188,704)]),
 ("闽",[(1074,750),(1260,756),(1360,776),(1372,860),(1264,892),(1104,888),(1064,812)]),
 ("楚",[(762,580),(984,580),(1080,632),(1104,720),(1040,792),(878,788),(780,708),(760,640)]),
 ("蜀",[(508,538),(608,534),(620,600),(564,642),(506,636),(480,572)]),
 ("巴",[(540,620),(620,618),(632,680),(600,740),(540,744),(526,676),(540,620)]),
 ("吐蕃",[(130,350),(300,348),(356,432),(322,520),(220,512),(150,426)]),
 ("天竺",[(54,270),(186,290),(196,380),(138,416),(50,380)]),
 ("百濮",[(202,510),(416,524),(460,614),(372,686),(236,676),(188,576)]),
 ("南越",[(460,670),(690,668),(742,742),(680,810),(530,840),(450,790),(448,716)]),
 ("琉球",[(1230,700),(1364,710),(1432,796),(1376,876),(1264,880),(1204,780),(1180,720),(1230,700)]),
]

# ── 1. Build mask ──────────────────────────────────────────────
img = Image.new("RGB", (W, H), (0, 0, 0))
d = ImageDraw.Draw(img)
for i, (nm, pts) in enumerate(POLY):
    d.polygon(pts, fill=(i + 1, 0, 0))
mask = np.array(img)[:, :, 0].astype(np.uint8)

rgb = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float64)
R, G, B = rgb[:,:,0], rgb[:,:,1], rgb[:,:,2]
luma = 0.299*R + 0.587*G + 0.114*B

for x0, y0, x1, y1 in EXCLUDE:
    mask[y0:y1, x0:x1] = 0

# Hole fill (proven)
work0 = (mask == 0) & (~((B - R > 5) & (luma > 70)))
for _ in range(300):
    work = (mask == 0) & (~((B - R > 5) & (luma > 70)))
    if not work.any():
        break
    nb = np.zeros((H, W), np.uint8)
    for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
        sh = np.roll(mask, (dy, dx), (0, 1))
        f = work & (sh > 0) & (nb == 0)
        nb[f] = sh[f]
    mask[work & (nb > 0)] = nb[work & (nb > 0)]

names = ["海"] + [n for n, _ in POLY]

# ── 2. Build casing mask ───────────────────────────────────────
# Dark stroke: luma < 70 and R >= B (not blue-ish like sea)
cas = (luma < 70) & (R >= B - 8)

def snap_to_casing(px, py, cas, luma, W, H, rad=30):
    """Find nearest casing pixel near (px,py); tie-break by darkness. Return (x,y)."""
    x0, x1 = max(0, px-rad), min(W, px+rad+1)
    y0, y1 = max(0, py-rad), min(H, py+rad+1)
    cwin = cas[y0:y1, x0:x1]
    if not cwin.any():
        return (px, py)
    lwin = luma[y0:y1, x0:x1]
    cys, cxs = np.where(cwin)
    dxs = cxs + x0 - px
    dys = cys + y0 - py
    dists2 = dxs*dxs + dys*dys
    # Primary: nearest. Tiebreak: darkest (lower luma wins).
    # Composite score = dist*10 + luma (dist prioritized 10x over darkness)
    score = np.sqrt(dists2)*10.0 + lwin[cys, cxs]
    best = np.argmin(score)
    return (int(cxs[best] + x0), int(cys[best] + y0))

# ── 3. Find border pixels between adjacent kingdoms, snap to casing ──
# For each unordered pair (A,B) with A>0, B>0, A!=B:
#   edge pixels = {(x,y): mask=min(A,B) and 4-neighbor has max(A,B)}
# This ensures BOTH sides reference the SAME snapped coordinate.

pairs = set()
for py in range(H):
    for px in range(W):
        id_here = mask[py, px]
        if id_here == 0:
            continue
        for dx, dy in ((1, 0), (0, 1)):
            nx, ny = px + dx, py + dy
            if nx >= W or ny >= H:
                continue
            id_there = mask[ny, nx]
            if id_there == 0 or id_there == id_here:
                continue
            pair = (min(id_here, id_there), max(id_here, id_here))
            pairs.add(pair)

# Deduplicate (fix: use proper tuple)
pairs2 = set()
for py in range(H):
    for px in range(W):
        id_here = mask[py, px]
        if id_here == 0:
            continue
        for dx, dy in ((1, 0), (0, 1)):
            nx, ny = px + dx, py + dy
            if nx >= W or ny >= H:
                continue
            id_there = mask[ny, nx]
            if id_there == 0 or id_there == id_here:
                continue
            pair = (min(id_here, id_there), max(id_here, id_there))
            pairs2.add(pair)

pairs = pairs2
print(f"Adjacent kingdom pairs: {len(pairs)}")

# For each pair, collect edge pixels from the smaller-id kingdom (A side)
# then snap each pixel to casing.
pair_paths = {}
for id_a, id_b in pairs:
    is_a = (mask == id_a)
    is_b = (mask == id_b)
    # edge of A side: pixels of A with a B neighbor
    edge = np.zeros_like(mask, dtype=bool)
    for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
        shifted = np.roll(is_b, (dy, dx), (0, 1))
        edge |= (is_a & shifted)
    ys, xs = np.where(edge)
    if len(xs) == 0:
        continue
    # snap each edge pixel to casing
    snapped = []
    for x, y in zip(xs, ys):
        sx, sy = snap_to_casing(int(x), int(y), cas, luma, W, H, rad=30)
        snapped.append((sx, sy))
    # subsample if too many pixels (keeps path fast + smooth)
    if len(snapped) > 600:
        indices = np.linspace(0, len(snapped)-1, 600, dtype=int)
        snapped = [snapped[i] for i in indices]
    pair_paths[(id_a, id_b)] = snapped

# ── 4. Chain pixels into SVG path string ──────────────────────
def chain_to_path(pixels):
    """Greedy nearest-neighbor walk → SVG path with M per chain fragment."""
    if len(pixels) < 2:
        return ""
    remaining = set(range(len(pixels)))
    # start top-left
    start = min(remaining, key=lambda i: (pixels[i][1], pixels[i][0]))
    chain = [start]
    remaining.remove(start)
    path_parts = []
    cx, cy = pixels[start]
    current_d = f"M{cx},{cy}"
    while remaining:
        best = None
        best_dist = 1e18
        for idx in remaining:
            px, py = pixels[idx]
            d = (px - cx)**2 + (py - cy)**2
            if d < best_dist:
                best_dist = d
                best = idx
        if best_dist > 2500:  # >50px jump — close this fragment, start new
            path_parts.append(current_d)
            best = min(remaining, key=lambda i: (pixels[i][1], pixels[i][0]))
            cx, cy = pixels[best]
            current_d = f"M{cx},{cy}"
        else:
            cx, cy = pixels[best]
            current_d += f"L{cx},{cy}"
        chain.append(best)
        remaining.remove(best)
        if len(chain) > 80000:
            break
    path_parts.append(current_d)
    return "".join(path_parts)

# Separate into prov-prov (NAT) and prov-foreign/coast (PROV)
nat_parts = []
prov_parts = []

for (id_a, id_b), pixels in pair_paths.items():
    path_str = chain_to_path(pixels)
    if not path_str:
        continue
    nm_a = names[id_a]
    nm_b = names[id_b]
    a_prov = nm_a in PROV_NAMES
    b_prov = nm_b in PROV_NAMES
    if a_prov and b_prov:
        nat_parts.append(path_str)
    else:
        prov_parts.append(path_str)

nat_d = "".join(nat_parts)
prov_d = "".join(prov_parts)
print(f"NAT (prov-prov) border path: {len(nat_d)} chars from {len(nat_parts)} segments")
print(f"PROV (international) border path: {len(prov_d)} chars from {len(prov_parts)} segments")

# ── 5. Also output individual kingdom polygon paths (stroked, no snap) ──
kingdom_paths = {}
prov_paths = {}
foreign_paths = {}

for i, (nm, pts) in enumerate(POLY):
    p = "M" + ",".join(f"{x},{y}" for x, y in pts) + "Z"
    kingdom_paths[nm] = p
    if nm in PROV_NAMES:
        prov_paths[nm] = p
    else:
        foreign_paths[nm] = p

# ── 6. Write map-borders.js ───────────────────────────────────
out = {
    "W": W, "H": H,
    "BORDER_MODE": "svg_path_snapped",
    "PROV_BORDER_D": prov_d,     # international borders (casing-snapped)
    "NAT_BORDER_D": nat_d,       # prov-prov borders (casing-snapped)
    "KINGDOM_PATHS": kingdom_paths,
    "PROV_PATHS": prov_paths,
    "FOREIGN_PATHS": foreign_paths,
    "PROV_NAMES": sorted(PROV_NAMES),
    "NAMES": names,
    "CASING_SNAP_RAD": 30,
}

with open("map-borders.js", "w", encoding="utf-8") as f:
    f.write("/* SVG border paths snapped to painted casing (gen-borders.py v2) */\n")
    f.write("const MAP_BORDERS = ")
    f.write(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    f.write(";\n")

print(f"\nmap-borders.js: written")
print(f"Kingdoms: {len(POLY)} ({len(prov_paths)} prov + {len(foreign_paths)} foreign)")
for nm in prov_paths:
    print(f"  PROV  {nm}")
for nm in foreign_paths:
    print(f"  FOREIGN {nm}")

# ── 7. Quick sanity: verify snapping quality ──────────────────
# For each pair, report average snapped-pixel distance from original edge
total_dist = 0
total_px = 0
for (id_a, id_b), pixels in pair_paths.items():
    is_a = (mask == id_a)
    is_b = (mask == id_b)
    edge = np.zeros_like(mask, dtype=bool)
    for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
        shifted = np.roll(is_b, (dy, dx), (0, 1))
        edge |= (is_a & shifted)
    eys, exs = np.where(edge)
    for x, y in zip(exs, eys):
        sx, sy = snap_to_casing(int(x), int(y), cas, luma, W, H, rad=30)
        total_dist += ((sx - x)**2 + (sy - y)**2)**0.5
        total_px += 1
if total_px > 0:
    print(f"\nSnap quality: {total_px} px, avg snap distance = {total_dist/total_px:.2f} px")
