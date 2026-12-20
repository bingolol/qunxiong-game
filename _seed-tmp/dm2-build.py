"""阶段1 · 动态归属地图渲染  dm2-build.py

标签数据源：labels-integrated.json（= dm4-merge.py 整合 B 会话校对成果）
字形来源：labels-b/glyphs/*.npy（B 会话切取的 66 项墨迹 alpha，recall≥0.982）

架构要点（都是踩过坑换来的，别改回去）：
1. L1 是纯平色，**绝不引用原图亮度** —— 旧国名回渗的根因。
2. 地形线稿取自「先抹掉所有文字框」的亮度图 lum_g：
   国名笔画边缘的梯度与山脊梯度同样大，不抹掉就会把旧国名当山脊画回
   （Codex 2026-09-29 指出的浅灰鬼影）。
3. 边界只画「掩膜上真实陆接壤」且**双方 owner 不同**的；不合成任何补段。
4. 国名按大连通领土形心 + 避让；小国/岛国退而取领土占比最高者。
5. 底图题款（title）静态，不进动态集合。
"""
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
ASSETS = ROOT / "qunxiong-main-ui.design" / "assets"
OUT = ROOT / "qunxiong-main-ui.design" / "preview" / "dynamic-map"

base = np.array(Image.open(ASSETS / "无错.png").convert("RGB")).astype(np.float32) / 255
rid = np.array(Image.open(ROOT / "mask.png"))[:, :, 0]
H, W = rid.shape
names = json.loads(re.search(r"MASK_NAMES\s*=\s*(\[.*?\]);",
                             (ASSETS / "map-mask.js").read_text("utf-8"),
                             re.S).group(1))
LAND = rid != 0                                    # rid 1 = 北狄，是陆地
lum = (base[:, :, 0] * .2126 + base[:, :, 1] * .7152 + base[:, :, 2] * .0722)

PAPER = np.array([0.929, 0.898, 0.827], np.float32)   # 米黄宣纸
SEA = np.array([0.588, 0.741, 0.769], np.float32)     # 淡青海域
INK = np.array([0.114, 0.110, 0.102], np.float32)     # 墨
QING = np.array([0.42, 0.45, 0.45], np.float32)       # 淡墨（山脊线稿）
MOAN = np.array([0.55, 0.50, 0.44], np.float32)      # 淡赭（题款框）
PIG = {"朱砂": (.847, .251, .184), "石青": (.353, .494, .588),
       "石绿": (.549, .639, .518), "藤黄": (.902, .796, .588),
       "淡墨": (.451, .451, .443)}
# 朱砂只给「玩家与主要诸侯」，其余用淡彩，DESIGN.md 印章 Rule ≤10%
NATION_PIG = {17: "朱砂", 20: "朱砂", 15: "朱砂", 19: "朱砂", 23: "朱砂",
              2: "藤黄", 5: "藤黄", 8: "石青", 9: "石青", 10: "石青",
              11: "石青", 12: "石绿", 13: "石绿", 14: "石绿",
              16: "石青", 18: "石绿", 21: "淡墨", 22: "淡墨",
              24: "石绿", 25: "淡墨", 26: "淡墨", 27: "淡墨",
              28: "淡墨", 29: "淡墨", 30: "石绿", 31: "石绿", 32: "石绿",
              3: "藤黄", 4: "淡墨", 6: "淡墨", 7: "淡墨", 1: "淡墨"}
QIN = 17

# ═══ 1. 标签数据（整合 B 会话成果） ═════════════════════════════
LAB = json.loads((OUT / "labels-integrated.json").read_text("utf-8"))
NATIONS = {int(k): v for k, v in LAB["nations"].items()}
PLACES = {int(k): v for k, v in LAB["places_by_rid"].items()}
SEAS = LAB["sea"]
TITLES = LAB["title"]
DOWNGRADE = LAB["downgrade"]


def alpha_of(rec):
    return np.load(OUT / rec["glyph"]).astype(np.float32)


NATION_SPR = {r: (alpha_of(v), tuple(v["bbox"])) for r, v in NATIONS.items()}
PLACE_SPR = {}
for r, lst in PLACES.items():
    for p in lst:
        PLACE_SPR[(r, p["key"])] = (alpha_of(p), tuple(p["bbox"]))
SEA_SPR = {s["key"]: (alpha_of(s), tuple(s["bbox"])) for s in SEAS}
TITLE_SPR = {t["key"]: (alpha_of(t), tuple(t["bbox"])) for t in TITLES}

# 降级贴片：geo 是 text 的前缀 -> 裁前缀得真字形
def prefix_sprite(alpha, text, geo):
    frac = len(geo) / float(len(text))
    a = alpha > .5
    th, tw = alpha.shape
    if a.sum(axis=0).sum() >= a.sum(axis=1).sum():
        k = max(1, int(round(tw * frac)))
        return alpha[:, :k]
    k = max(1, int(round(th * frac)))
    return alpha[:k, :]


GEO_SPR = {}
for r, lst in PLACES.items():
    for p in lst:
        geo = p.get("geo")
        got = PLACE_SPR.get((r, p["key"]))
        if geo and got:
            sub = prefix_sprite(got[0], p["text"], geo)
            if sub.sum() > 15:
                GEO_SPR[(r, p["key"])] = (sub, got[1])

# ═══ 2. 边界（离线） ═══════════════════════════════════════════
src = (ASSETS / "map-borders.js").read_text("utf-8")
dpath = re.search(r'"NAT_BORDER_D":"([^"]*)"', src).group(1)
subpaths = []
for chunk in dpath.split("M"):
    c2 = chunk.strip()
    if c2:
        pts = [(float(a), float(b)) for a, b in re.findall(r"([-\d.]+),([-\d.]+)", c2)]
        if len(pts) >= 2:
            subpaths.append(pts)


def sk(a, b):
    return (a, b) if a < b else (b, a)


def rid_at(x, y, r=1):
    x0, y0 = int(round(x)), int(round(y))
    if not (0 <= x0 < W and 0 <= y0 < H):
        return 0
    p = rid[max(0, y0 - r):y0 + r + 1, max(0, x0 - r):x0 + r + 1]
    return int(np.bincount(p.ravel()).argmax()) if p.size else 0


segs, coast_drop, unresolved = [], 0, 0
for si, pts in enumerate(subpaths):
    for i in range(len(pts) - 1):
        ax, ay = pts[i]
        bx, by = pts[i + 1]
        px, py = pts[i - 1] if i > 0 else pts[i]
        qx, qy = pts[i + 2] if i + 2 < len(pts) else pts[i + 1]
        tx, ty = (bx - ax) + (qx - px), (by - ay) + (qy - py)
        L = (tx * tx + ty * ty) ** .5 or 1.0
        nx, ny = -ty / L, tx / L
        mx, my = (ax + bx) / 2, (ay + by) / 2
        cl = int(np.bincount([rid_at(mx + nx * k, my + ny * k)
                              for k in (2, 3, 4, 5, 6)]).argmax())
        cr = int(np.bincount([rid_at(mx - nx * k, my - ny * k)
                              for k in (2, 3, 4, 5, 6)]).argmax())
        if cl == 0 or cr == 0:            # 仅 rid0 是海；rid1 北狄属陆地须画界
            coast_drop += 1
            continue
        if cl == cr:
            unresolved += 1
            continue
        a, b2 = sorted((cl, cr))
        segs.append({"si": si, "i": i, "a": a, "b": b2,
                     "x1": ax, "y1": ay, "x2": bx, "y2": by})

contact = {}
for dy, dx in ((0, 1), (1, 0)):
    arr = np.roll(rid, (dy, dx), (0, 1))
    m = (rid != arr) & (rid >= 1) & (arr >= 1)
    for x, y in zip(rid[m].tolist(), arr[m].tolist()):
        k = sk(x, y)
        contact[k] = contact.get(k, 0) + 1
MIN_CONTACT = 40                              # 真陆前沿 114~242px；擦边 2~26px
real = {k: v for k, v in contact.items() if v >= MIN_CONTACT}
sliver = sorted(((v, k) for k, v in contact.items() if v < MIN_CONTACT), reverse=True)
have2 = {sk(s["a"], s["b"]) for s in segs}
missing = [k for k in real if k not in have2]
patched = []                                   # 永不合成补段
(OUT / "borders.json").write_text(json.dumps(
    {"size": [W, H], "segments": segs,
     "stats": {"segments": len(segs), "coastDropped": coast_drop,
               "unresolved": unresolved, "patched": patched, "minContact": MIN_CONTACT,
               "sliverPairs": [[names[a], names[b], n] for n, (a, b) in sliver],
               "missingRealPairs": [[names[a], names[b]] for a, b in missing]}},
    ensure_ascii=False), encoding="utf-8")
print("边界段 %d（海岸丢弃 %d / 未定 %d） 合成补段 %d 仍缺 %d"
      % (len(segs), coast_drop, unresolved, len(patched), len(missing)))

# ═══ 3. 地形：先抹掉所有文字框，再算纹理 ═════════════════════════
erase = np.zeros((H, W), bool)
for (a, b) in list(NATION_SPR.values()) + list(PLACE_SPR.values()) + list(SEA_SPR.values()):
    erase[b[1]:b[3], b[0]:b[2]] = True

CARTOUCHE = TITLES[0]["bbox"] if TITLES else [33, 30, 73, 207]
lum_g = lum.copy()
for b in [v["bbox"] for v in NATIONS.values()] + \
         [p["bbox"] for v in PLACES.values() for p in v] + \
         [s["bbox"] for s in SEAS] + [CARTOUCHE]:
    x0, y0, x1, y1 = int(b[0]), int(b[1]), int(b[2]), int(b[3])
    sub = lum_g[max(0, y0 - 4):y1 + 4, max(0, x0 - 4):x1 + 4]
    if sub.size:
        lum_g[y0:y1, x0:x1] = float(np.median(sub))

gy, gx = np.gradient(ndimage.uniform_filter(lum_g, 9))
tex = np.clip(np.hypot(gy, gx) / 0.05, 0, 1)
tex[~LAND] = 0.0
_low, _ln = ndimage.label(tex > .18)
_big = np.zeros(_ln + 1, bool)
if _ln:
    _sz = ndimage.sum(tex > .18, _low, range(1, _ln + 1))
    _big[1:][_sz >= 2500] = True
mountain = _big[_low] & LAND
mx_ = ndimage.maximum_filter(tex, 3)
ridge = mountain & (tex >= mx_ - 1e-6) & (tex > .30)
ridge |= mountain & (tex > .42)
terrain = ndimage.binary_closing(ridge, np.ones((3, 3), bool)) & LAND
terrain &= ~erase

L0 = np.zeros((H, W, 3), np.float32)
L0[LAND] = PAPER
L0[~LAND] = PAPER * .60 + SEA * .40
_ts = np.where(terrain, np.clip((tex - .28) / .45, .22, .85), 0.0).astype(np.float32)
L0 = L0 * (1 - _ts[..., None]) + QING[None, None, :] * _ts[..., None]
coast = ndimage.binary_dilation(~LAND, np.ones((7, 7), bool)) & LAND & ~erase
_k = (coast.astype(np.float32) * .70)[..., None]
L0 = L0 * (1 - _k) + INK[None, None, :] * _k
# 题款：黑底白字 -> 纸面墨字 + 淡赭框 + 朱砂印（静态，不随归属变）
x0, y0, x1, y1 = CARTOUCHE
pl = lum[y0:y1, x0:x1]
L0[y0:y1, x0:x1] = np.where((pl > .45)[..., None], INK[None, None, :], PAPER[None, None, :])
for sl in (L0[y0:y0 + 2, x0:x1], L0[y1 - 2:y1, x0:x1],
           L0[y0:y1, x0:x0 + 2], L0[y0:y1, x1 - 2:x1]):
    sl[:] = MOAN
seal = (((base[y0:y1, x0:x1, 0] - base[y0:y1, x0:x1, 1])
         * (1 - base[y0:y1, x0:x1, 2]) > .18) & (base[y0:y1, x0:x1, 0] > .30))
L0[y0:y1, x0:x1][seal] = np.array(PIG["朱砂"], np.float32)
erase[y0:y1, x0:x1] = True
Image.fromarray((L0 * 255).round().astype(np.uint8)).save(OUT / "terrain.png")
Image.fromarray((terrain * 255).astype(np.uint8)).save(OUT / "terrain-mask.png")
Image.fromarray((erase * 255).astype(np.uint8)).save(OUT / "erase-mask.png")
print("terrain.png 地形 %.0f%%" % (100 * terrain.mean()))

# 原字形笔画掩膜（供校验脚本判断旧名是否被重画）
_ink = np.zeros((H, W), np.uint8)
_uid = np.zeros((H, W), np.uint16)
for r_, (a, b) in NATION_SPR.items():
    th, tw = a.shape
    ya, yb = max(0, b[1]), min(H, b[1] + th)
    xa, xb = max(0, b[0]), min(W, b[0] + tw)
    if yb <= ya or xb <= xa:
        continue
    s_ = (a[ya - b[1]:yb - b[1], xa - b[0]:xb - b[0]] > .5)
    _ink[ya:yb, xa:xb] |= s_.astype(np.uint8) * 255
    _uid[ya:yb, xa:xb][s_] = r_
Image.fromarray(_ink).save(OUT / "orig-ink-mask.png")
Image.fromarray(_uid).save(OUT / "orig-ink-rid.png")
(OUT / "bad-boxes.json").write_text(json.dumps(
    {"boxes": [], "reasons": [], "who": [],
     "note": "全部 66 项均由 B 会话校对成果提供，0 抽字失败"}, ensure_ascii=False),
    encoding="utf-8")

# ═══ 4. 渲染 ═══════════════════════════════════════════════════
RED = np.array([.847, .251, .184], np.float32)
UNRESOLVED, DUP_SUPPRESSED, PLACED = [], [], []


def place(img, alpha, box, cx, cy, color=INK):
    th, tw = alpha.shape
    oy, ox = int(cy - th / 2), int(cx - tw / 2)
    ya, yb = max(0, oy), min(H, oy + th)
    xa, xb = max(0, ox), min(W, ox + tw)
    if yb <= ya or xb <= xa:
        return
    a = alpha[ya - oy:yb - oy, xa - ox:xb - ox][..., None]
    img[ya:yb, xa:xb] = img[ya:yb, xa:xb] * (1 - a) + color[None, None, :] * a


def ink_box(a):
    ys, xs = np.nonzero(a > .5)
    if xs.size == 0:
        return a.shape[1], a.shape[0]
    return int(xs.max() - xs.min()) + 1, int(ys.max() - ys.min()) + 1


def render(owners, path, nm_=""):
    img = L0.copy()
    for r_ in range(1, 33):
        s = rid == r_
        if s.any():
            pig = NATION_PIG.get(owners.get(r_, r_), "淡墨")
            img[s] = PAPER * .50 + np.array(PIG[pig], np.float32) * .50
    if nm_ == "s1-开局":
        worst = 0.0
        for r_ in range(1, 33):
            m = ndimage.binary_erosion(rid == r_, np.ones((7, 7), bool)) & ~erase
            if m.sum() >= 400:
                worst = max(worst, float(img[m].std(axis=0).max()))
        (OUT / "l1-flat.json").write_text(json.dumps(
            {"maxPerTerritoryStd": worst}), encoding="utf-8")
        print("L1 逐地块内腔最大通道 std = %.6f" % worst)
    img[terrain] = L0[terrain]
    ck = (coast.astype(np.float32) * .70)[..., None]
    img = img * (1 - ck) + INK[None, None, :] * ck
    for s in segs:                                # 只画异 owner 陆界
        if owners.get(s["a"], s["a"]) == owners.get(s["b"], s["b"]):
            continue
        n = max(2, int(((s["x2"] - s["x1"]) ** 2 + (s["y2"] - s["y1"]) ** 2) ** .5 * 2) + 1)
        for t in np.linspace(0, 1, n):
            xx = int(round(s["x1"] + (s["x2"] - s["x1"]) * t))
            yy = int(round(s["y1"] + (s["y2"] - s["y1"]) * t))
            img[max(0, yy - 1):yy + 2, max(0, xx - 1):xx + 2] = RED

    taken = []
    for key, (alpha, box) in SEA_SPR.items():      # 海域名静态
        cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
        place(img, alpha, box, cx, cy)
        iw, ih = ink_box(alpha)
        taken.append((cx - iw / 2, cy - ih / 2, cx + iw / 2, cy + ih / 2))
    for r_ in range(1, 33):
        o = owners.get(r_, r_)
        annexed = o != r_                          # 本国已不存在 -> 都城降级
        for p in PLACES.get(r_, []):
            got = PLACE_SPR.get((r_, p["key"]))
            if got is None:
                continue
            a, box = got
            if annexed and (r_, p["key"]) in GEO_SPR:
                ga, gb = GEO_SPR[(r_, p["key"])]
                cx, cy = gb[0] + ga.shape[1] / 2.0, (gb[1] + gb[3]) / 2.0
                place(img, ga, gb, cx, cy)
                iw, ih = ink_box(ga)
            else:
                cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
                place(img, a, box, cx, cy)
                iw, ih = ink_box(a)
            taken.append((cx - iw / 2, cy - ih / 2, cx + iw / 2, cy + ih / 2))

    om = np.zeros((H, W), np.int32)
    for r_ in range(1, 33):
        om[rid == r_] = owners.get(r_, r_)
    om[~LAND] = 0
    for o in sorted(set(owners.values())):
        if o not in NATION_SPR:
            continue
        m = om == o
        if not m.any():
            continue
        l2, nn = ndimage.label(m, np.ones((3, 3), bool))
        if nn == 0:
            continue
        best = int(np.argmax(ndimage.sum(m, l2, range(1, nn + 1)))) + 1
        ys, xs = np.where(l2 == best)
        alpha, box = NATION_SPR[o]
        iw, ih = ink_box(alpha)
        cands = [(int(xs.mean()), int(ys.mean()))]
        for dy in (-1, 1, -2, 2):
            cands.append((int(xs.mean()), int(ys.mean()) + dy * int(ih * 1.20)))
        for dx in (-1, 1, -2, 2):
            cands.append((int(xs.mean()) + dx * int(iw * 1.20), int(ys.mean())))
        for dy in (-1, 1):
            for dx in (-1, 1):
                cands.append((int(xs.mean()) + dx * int(iw * 1.35),
                              int(ys.mean()) + dy * int(ih * 1.35)))
        chosen, free = None, []
        for (cx, cy) in cands:
            r0, r1, c0, c1 = cy - ih / 2, cy + ih / 2, cx - iw / 2, cx + iw / 2
            if c0 < 0 or r0 < 0 or c1 > W or r1 > H:
                continue
            if any(not (c1 <= t[0] or c0 >= t[2] or r1 <= t[1] or r0 >= t[3])
                   for t in taken):
                continue
            sub = om[max(0, int(r0)):int(r1) + 1, max(0, int(c0)):int(c1) + 1]
            fr = float((sub == o).mean()) if sub.size else 0.0
            free.append((fr, cx, cy))
            if fr >= 0.70:
                chosen = (cx, cy)
                break
        if chosen is None and free:
            free.sort(reverse=True)
            chosen = (free[0][1], free[0][2])   # 小国/岛国：取领土占比最高者
        if chosen is None:
            cname = names[o]
            dup = any(p.get("geo", p["text"]).startswith(cname)
                      or cname.startswith(p.get("geo", p["text"]))
                      for p in PLACES.get(o, []))
            if dup:
                DUP_SUPPRESSED.append((nm_, cname))
                PLACED.append({"scenario": nm_, "owner": o, "name": cname,
                               "x": None, "y": None, "suppressed": "dup-with-place-name"})
                continue
            chosen = cands[0]
            UNRESOLVED.append((nm_, cname, chosen))
        place(img, alpha, box, chosen[0], chosen[1])
        PLACED.append({"scenario": nm_, "owner": o, "name": names[o],
                       "x": chosen[0], "y": chosen[1],
                       "landFrac": round(max(0.0, (om[max(0, chosen[1]-ih//2):chosen[1]+ih//2+1,
                                                     max(0, chosen[0]-iw//2):chosen[0]+iw//2+1] == o).mean()), 3)})
        taken.append((chosen[0] - iw / 2, chosen[1] - ih / 2,
                      chosen[0] + iw / 2, chosen[1] + ih / 2))
    Image.fromarray((np.clip(img, 0, 1) * 255).round().astype(np.uint8)).save(path)


SCEN = {
    "s1-开局": {r_: r_ for r_ in range(1, 33)},
    "s2-秦吞楚晋郑蜀": {**{r_: r_ for r_ in range(1, 33)},
                       **{t: QIN for t in (20, 15, 19, 23)}},
    "s3-琉球易主": {**{r_: r_ for r_ in range(1, 33)}, 32: 19},
}
for nm, ow in SCEN.items():
    render(ow, OUT / (nm + ".png"), nm)
    print("saved", nm + ".png")
if DUP_SUPPRESSED:
    print("国名与地名重复、只留地名：", sorted(set(x[1] for x in DUP_SUPPRESSED)))
print("未能避让：", UNRESOLVED or "无")
(OUT / "placements.json").write_text(json.dumps(
    {"placed": PLACED, "dupSuppressed": sorted(set(x[1] for x in DUP_SUPPRESSED)),
     "unresolved": UNRESOLVED}, ensure_ascii=False, indent=1), encoding="utf-8")
print("DONE")
