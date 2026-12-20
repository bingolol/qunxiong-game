# -*- coding: utf-8 -*-
"""V5: mask.png -> 裂缝国界(全红) + casing 吸附 -> map-borders.js
日月将沉 Step5。规则（用户裁决 2026-09-25）：所有陆上相邻国界统一进 NAT_BORDER_D（红），
PROV_BORDER_D 恒为空串；海岸线不画（pair 含 rid=0 已剔除）；
PROV_NAMES/FOREIGN_PATHS 仅作游戏元数据，不决定线色。
依赖：mask.png + 无错.png（casing 墨线）+ _seed-tmp/kingdom_paths_v3.json。"""
import json, os, sys
import numpy as np
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")
sys.setrecursionlimit(10000)

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = ROOT  # 生产：mask.png 与 gen-map-mask.py 同源
W, H = 1536, 1024
RAD = 10  # casing snap radius

NAMES_K = ["北狄","月氏","大夏","西戎","匈奴","东胡","扶余","燕","齐","鲁","宋","吴","越",
           "日本","晋","曹","秦","周","郑","楚","吐蕃","天竺","蜀","巴","夜郎","百漢","桂",
           "占城","狮子国","南越","闽","琉球"]
# old map-borders PROV_NAMES: 卫吴周宋巴晋曹楚燕秦蜀越郑闽鲁齐 (16)
# new map drops 卫, adds 桂 -> keep 闽/桂 as prov
PROV_NAMES = ["燕","晋","齐","曹","秦","周","郑","鲁","宋","吴","越","楚","蜀","巴","闽","桂"]
PROV_SET = set(PROV_NAMES)
NAMES = ["海"] + NAMES_K

mask = np.asarray(Image.open(os.path.join(ROOT, "mask.png")))[..., 0].astype(np.int32)
rgb = np.asarray(Image.open(os.path.join(ROOT, "无错.png")).convert("RGB")).astype(np.float64)
luma = 0.299 * rgb[..., 0] + 0.587 * rgb[..., 1] + 0.114 * rgb[..., 2]

# casing: dark ink, not blue sea text
cas = (luma < 80) & (rgb[..., 0] >= rgb[..., 2] - 8)

pairs = set()
mp = mask
pairs.update(map(tuple, np.stack([
    np.minimum(mp[:, :-1][mp[:, :-1] != mp[:, 1:]], mp[:, 1:][mp[:, :-1] != mp[:, 1:]]),
    np.maximum(mp[:, :-1][mp[:, :-1] != mp[:, 1:]], mp[:, 1:][mp[:, :-1] != mp[:, 1:]]),
], 1).tolist()))
pairs.update(map(tuple, np.stack([
    np.minimum(mp[:-1][mp[:-1] != mp[1:]], mp[1:][mp[:-1] != mp[1:]]),
    np.maximum(mp[:-1][mp[:-1] != mp[1:]], mp[1:][mp[:-1] != mp[1:]]),
], 1).tolist()))
pairs = {p for p in pairs if p[0] > 0}
print("adjacent pairs:", len(pairs))

def pair_segments(a, b):
    """unit crack segments on corner grid for pixels of a with b-neighbor.
    corner (i,j) = top-left of pixel (i,j). Returns list of ((x1,y1),(x2,y2))."""
    segs = []
    ma, mb = mp == a, mp == b
    # horizontal crossing: (x,y)=a, (x+1,y)=b -> vertical crack at x+1
    h = ma[:, :-1] & mb[:, 1:]
    ys, xs = np.nonzero(h)
    for x, y in zip(xs.tolist(), ys.tolist()):
        segs.append(((x + 1, y), (x + 1, y + 1)))
    # reverse side: (x,y)=b, (x+1,y)=a
    h2 = mb[:, :-1] & ma[:, 1:]
    ys, xs = np.nonzero(h2)
    for x, y in zip(xs.tolist(), ys.tolist()):
        segs.append(((x + 1, y), (x + 1, y + 1)))
    # vertical crossing: (x,y)=a, (x,y+1)=b -> horizontal crack at y+1
    v = ma[:-1] & mb[1:, :]
    ys, xs = np.nonzero(v)
    for x, y in zip(xs.tolist(), ys.tolist()):
        segs.append(((x, y + 1), (x + 1, y + 1)))
    v2 = mb[:-1] & ma[1:, :]
    ys, xs = np.nonzero(v2)
    for x, y in zip(xs.tolist(), ys.tolist()):
        segs.append(((x, y + 1), (x + 1, y + 1)))
    return segs

def chain_segs(segs):
    """chain unit segments into polylines by shared endpoints; break at >2 junctions."""
    if not segs:
        return []
    from collections import defaultdict
    adj = defaultdict(list)
    used = set()
    for i, (p, q) in enumerate(segs):
        adj[p].append((q, i))
        adj[q].append((p, i))
    chains = []
    # start from degree-1 endpoints first, then loops
    def walk(start):
        pts = [start]
        cur = start
        while True:
            nxt = None
            for q, si in adj[cur]:
                if si in used:
                    continue
                nxt = (q, si)
                break
            if nxt is None:
                break
            q, si = nxt
            used.add(si)
            pts.append(q)
            cur = q
            if cur == start and len(pts) > 2:
                break
        return pts
    starts = [p for p, l in adj.items() if len(l) == 1]
    for s in starts:
        if any(s in c for c in chains):
            continue
        c = walk(s)
        if len(c) >= 2:
            chains.append(c)
    for p in adj:
        if any(p in c for c in chains):
            continue
        c = walk(p)
        if len(c) >= 2:
            chains.append(c)
    # leftover unused segments (strict loops already consumed; junction leftovers)
    for i, (p, q) in enumerate(segs):
        if i in used:
            continue
        chains.append([p, q])
        used.add(i)
    return chains

def rdp(pts, eps):
    if len(pts) < 3:
        return pts
    a, b = np.array(pts[0], float), np.array(pts[-1], float)
    ab = b - a
    L = float(np.hypot(*ab))
    P = np.array(pts[1:-1], float)
    if L < 1e-9:
        d = np.hypot(*(P - a).T)
    else:
        d = np.abs(ab[0] * (P[:, 1] - a[1]) - ab[1] * (P[:, 0] - a[0])) / L
    i = int(np.argmax(d))
    if len(d) and d[i] > eps:
        return rdp(pts[:i + 2], eps)[:-1] + rdp(pts[i + 1:], eps)
    return [pts[0], pts[-1]]

def snap_pt(px, py, rad=RAD):
    x0, x1 = max(0, px - rad), min(W, px + rad + 1)
    y0, y1 = max(0, py - rad), min(H, py + rad + 1)
    cwin = cas[y0:y1, x0:x1]
    if not cwin.any():
        return px, py
    cys, cxs = np.where(cwin)
    cxs = cxs + x0
    cys = cys + y0
    d = np.hypot(cxs - px, cys - py)
    score = d * 10.0 + luma[cys, cxs]
    k = int(np.argmin(score))
    return int(cxs[k]), int(cys[k])

nat_parts, prov_parts = [], []
total_chains = 0
total_pts = 0
for a, b in sorted(pairs):
    segs = pair_segments(a, b)
    if not segs:
        continue
    chains = chain_segs(segs)
    out_parts = []
    for c in chains:
        if len(c) < 2:
            continue
        s = rdp([tuple(p) for p in c], 1.0)
        if len(s) < 2:
            continue
        # subsample long chains before snap
        if len(s) > 400:
            idx = np.linspace(0, len(s) - 1, 400).astype(int)
            s = [s[i] for i in idx]
        snapped = []
        for x, y in s:
            p = snap_pt(int(x), int(y))
            if not snapped or p != snapped[-1]:
                snapped.append(p)
        if len(snapped) < 2:
            continue
        out_parts.append("M" + "L".join(f"{x},{y}" for x, y in snapped))
        total_chains += 1
        total_pts += len(snapped)
    nat_parts.append("".join(out_parts))  # V4.1: 全部进国界线

nat_d = "".join(nat_parts)
prov_d = "".join(prov_parts)
print(f"chains={total_chains} pts={total_pts}")
print(f"NAT (prov-prov): {len(nat_parts)} pairs {len(nat_d)} chars")
print(f"PROV (intl):     {len(prov_parts)} pairs {len(prov_d)} chars")

kpaths = json.load(open(os.path.join(ROOT, "_seed-tmp", "kingdom_paths_v3.json"), encoding="utf-8"))
kp = {}
for nm, dstr in kpaths.items():
    dstr = dstr.replace(" ", ",") if " " in dstr and "," not in dstr.split("Z")[0][:3] else dstr
    kp[nm] = dstr
# normalize V3 "M x y x yZ" (spaces) -> "Mx,y,x,yZ"
for nm, d in list(kp.items()):
    if " " in d:
        head, tail = d.split("Z")[0], "Z"
        nums = head.replace("M", "").split()
        kp[nm] = "M" + ",".join(nums) + tail

prov_paths = {n: kp[n] for n in PROV_NAMES if n in kp}
foreign_paths = {n: kp[n] for n in NAMES_K if n not in PROV_SET and n in kp}

out = {
    "W": W, "H": H,
    "BORDER_MODE": "svg_path_snapped",
    "PROV_BORDER_D": prov_d,
    "NAT_BORDER_D": nat_d,
    "KINGDOM_PATHS": kp,
    "PROV_PATHS": prov_paths,
    "FOREIGN_PATHS": foreign_paths,
    "PROV_NAMES": sorted(PROV_NAMES),
    "NAMES": NAMES,
    "CASING_SNAP_RAD": RAD,
}
path = os.path.join(ROOT, "map-borders.js")
with open(path, "w", encoding="utf-8") as f:
    f.write("/* V5: all land borders as single RED national lines (PROV empty) */\n")
    f.write("const MAP_BORDERS = ")
    f.write(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    f.write(";\n")
print("wrote", path, os.path.getsize(path), "bytes")
print("prov kingdoms:", len(prov_paths), "foreign:", len(foreign_paths))
