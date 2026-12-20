"""动态归属 · 四层方案验证 v2（独立预览，未接入 game-shell，未改生产文件）

针对 Codex 四点审阅的修正：
 1) owners 独立新增，dominion 保留为「直辖/藩属」派生视图（见报告，非本图）
 2) 边界段两侧 rid 离线预计算（probe_borderseg.py），本图直接消费 border-segments.json
 3) 国名贴片 32/32：块合并 + 海域名单独处理（不再只报 30/32）
 4) 文字拆两层：L3a 地名（静态，城名恒存）/ L3b 国名（动态）
    国名摆位改为「拥主最大连通领土组的质心」，不再钉在原坐标

L0 地形（静态）  L1 淡彩(按 owner)  L2 国界(按 owner 差)  L3a 地名(静态)  L3b 国名(动态)
"""
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
ASSETS = ROOT / "qunxiong-main-ui.design" / "assets"
OUT = Path(r"C:\Users\Administrator\AppData\Local\Temp\opencode\ownership-demo")
OUT.mkdir(parents=True, exist_ok=True)

QIN = 17
CARTOUCHE = (16, 15, 88, 248)
PAPER = np.array((0.929, 0.906, 0.843), np.float32)
INK = np.array((0.114, 0.110, 0.102), np.float32)
MOAN = np.array((0.404, 0.396, 0.376), np.float32)
SEA_PIG = np.array((0.588, 0.694, 0.729), np.float32)
RED = np.array((0.847, 0.251, 0.184), np.float32)
HGT = 22

PIG = {
    "朱砂": (0.690, 0.271, 0.196), "石青": (0.318, 0.478, 0.549),
    "石绿": (0.435, 0.545, 0.443), "藤黄": (0.780, 0.678, 0.392),
    "赭石": (0.671, 0.463, 0.337), "黛": (0.396, 0.412, 0.541),
    "绛": (0.588, 0.361, 0.412), "苍": (0.400, 0.522, 0.529),
    "栴": (0.706, 0.573, 0.502), "淡墨": (0.647, 0.627, 0.588),
}
NATION_PIG = {
    2: "淡墨", 3: "淡墨", 4: "淡墨", 5: "淡墨", 6: "淡墨", 7: "淡墨", 8: "淡墨",
    9: "石青", 10: "藤黄", 11: "栴", 12: "石绿", 13: "黛", 14: "石绿", 15: "淡墨",
    16: "栴", 17: "朱砂", 18: "赭石", 19: "苍", 20: "藤黄", 21: "淡墨", 22: "淡墨",
    23: "石绿", 24: "苍", 25: "淡墨", 26: "淡墨", 27: "淡墨", 28: "淡墨", 29: "淡墨",
    30: "绛", 31: "赭石", 32: "栴",
}


def block(a, k, fn):
    h2, w2 = (a.shape[0] // k) * k, (a.shape[1] // k) * k
    bb = a[:h2, :w2].reshape(h2 // k, k, w2 // k, k)
    r = fn(bb, axis=(1, 3))
    o = np.empty(a.shape, np.float32)
    o[:h2, :w2] = np.repeat(np.repeat(r, k, 0), k, 1)
    o[h2:, :w2] = np.repeat(np.repeat(r[-1], k)[:w2][None, :], a.shape[0] - h2, 0)
    o[:, w2:] = o[:, w2 - 1:w2]
    return o


names = json.loads(re.search(r"MASK_NAMES\s*=\s*(\[.*?\]);",
                             (ASSETS / "map-mask.js").read_text("utf-8"), re.S).group(1))
base = np.array(Image.open(ASSETS / "无错.png").convert("RGB")).astype(np.float32) / 255
rid = np.array(Image.open(ROOT / "mask.png"))[:, :, 0]
segs = json.loads((OUT / "border-segments.json").read_text("utf-8"))
H, W = rid.shape
lum = base[:, :, 0] * .2126 + base[:, :, 1] * .7152 + base[:, :, 2] * .0722
relief = np.clip((lum - .30) / .62, 0, 1)
# 关键修正：relief 取自原「彩色」图的亮度，会把旧国色深浅带进新归属里
# （吞并后楚地仍比秦地亮）。改为逐地块归一化，消除旧色记忆。
relief_n = np.zeros_like(relief)
for r_ in range(2, 33):
    s = rid == r_
    if not s.any():
        continue
    v = relief[s]
    lo, hi = np.percentile(v, 2), np.percentile(v, 98)
    relief_n[s] = np.clip((v - lo) / max(hi - lo, 1e-3), 0, 1)
dev = lum - block(lum, 24, np.mean)
tex = block(lum, 16, np.std)
sea = (rid == 0) | (rid == 1)
land = ~sea
ink = land & (dev < -.12)
ink &= (1.0 - 0.55 * np.clip((tex - .18) / .18, 0, 1)) > .25

sea_near = ndimage.binary_dilation(sea, np.ones((7, 7), bool))
coast = ink & sea_near
diff = np.zeros((H, W), bool)
for dx in (-3, 0, 3):
    for dy in (-3, 0, 3):
        diff |= (np.roll(np.roll(rid, dy, 0), dx, 1) != rid)
bnd = ink & (diff & land & ~sea_near)
text = ink & ~coast & ~bnd
closed = ndimage.binary_closing(text, np.ones((5, 5), bool))
lab, n = ndimage.label(closed, np.ones((3, 3), bool))
SL = ndimage.find_objects(lab)

# ── 国名：≥22px 块，按 rid 聚类合并（Codex 点 3） ─────────────
name_core = np.zeros((H, W), bool)     # 用于「擦除」（原始墨）
name_solid = np.zeros((H, W), bool)    # 用于「贴片」（闭合后的实心字形）
small_core = np.zeros((H, W), bool)
per_rid = {}
for i, sl in enumerate(SL, start=1):
    m = lab[sl] == i
    if m.sum() < 40:
        continue
    hgt = sl[0].stop - sl[0].start
    r = int(np.bincount(rid[sl][m]).argmax())
    if hgt >= HGT:
        per_rid.setdefault(r, []).append((m.sum(), sl, m))
    else:
        small_core[sl] |= (text[sl] & m)

frag_report = []
for r, comps in per_rid.items():
    comps.sort(key=lambda t: -t[0])
    main = comps[0][1]
    cx, cy = (main[1].start + main[1].stop) / 2, (main[0].start + main[0].stop) / 2
    keep = [comps[0]]
    for c in comps[1:]:
        ccx = (c[1][1].start + c[1][1].stop) / 2
        ccy = (c[1][0].start + c[1][0].stop) / 2
        if abs(ccx - cx) < 90 and abs(ccy - cy) < 60:      # 同一国名的并列字
            keep.append(c)
    if len(comps) != len(keep):
        frag_report.append((r, names[r], len(comps), len(keep)))
    for _, sl, m in keep:
        name_core[sl] |= (text[sl] & m)
        name_solid[sl] |= (closed[sl] & m)

# 琉球：国名写在海上，不在 land 内 -> 单独按「白字压深蓝」取
# 东海/南海/印度洋/琉球：白字压深蓝。实测这些字是「亮但带蓝」，
# 不能用 chroma 判（chroma>0.12 铺满整片海），要用「相对本地背景的亮度跃升」
r_, g_, b_ = base[:, :, 0], base[:, :, 1], base[:, :, 2]
bg_lum = block(lum, 24, np.mean)
sea_text = (lum > bg_lum + 0.15) & (bg_lum < 0.45) & (lum > 0.42)
sea_text = ndimage.binary_opening(sea_text, np.ones((3, 3), bool))
sea_text = ndimage.binary_closing(sea_text, np.ones((7, 7), bool))
sea_text[CARTOUCHE[1]:CARTOUCHE[3] + 4, CARTOUCHE[0]:CARTOUCHE[2] + 4] = False
sl2, n2 = ndimage.label(sea_text, np.ones((3, 3), bool))
keep_sea = []
for i, sl in enumerate(ndimage.find_objects(sl2), start=1):
    m = sl2[sl] == i
    if m.sum() >= 900:
        keep_sea.append((int(m.sum()), sl, m))
        small_core[sl] |= (sea_text[sl] & m)

print("国名块：%d 个 rid 有名，合并前碎块 %d 处 -> 明细 %s"
      % (len(per_rid), sum(f[2] - f[3] for f in frag_report),
         ", ".join("%s %d->%d" % (names[r], a, b) for r, _, a, b in frag_report)))
print("海域字（东海/南海/印度洋等）：%d 块" % len(keep_sea))
missing = [names[r] for r in range(2, len(names))
           if r not in per_rid and r not in (QIN,) and (name_core & (rid == r)).sum() == 0]
print("仍无国名的 rid: %s" % (missing or "无"))

# ── L0 ─────────────────────────────────────────────────────
g = np.ones((5, 5), bool)
name_m = ndimage.binary_dilation(name_core, g) & land
small_m = small_core & land & ~name_m
bnd_m = ndimage.binary_dilation(bnd, g) & land & ~name_m & ~small_m
coast_m = ndimage.binary_dilation(coast, g) & land & ~name_m & ~small_m & ~bnd_m

# L0 拆成「底色」与「墨线」两部分：L1 上色不能覆盖墨线，否则海岸与都城小字被抹掉
L0 = np.zeros((H, W, 3), np.float32)
L0[land] = PAPER * (.86 + .28 * relief[land])[:, None]
L0[sea] = PAPER * .60 + SEA_PIG * .40
L0[sea] = L0[sea] + (PAPER[None, :] * .07
                     * np.clip((lum[sea] - .18) / .20, 0, 1)[:, None])
L0[bnd_m] = PAPER
L0[name_m] = PAPER
# 国名一律按「外接矩形」整块抹平。逐像素擦墨太脆（抗锯齿边缘会漏），
# 而国名本来就落在平色块上，整块填平既干净又不会误伤浮雕。
erase_rects = []
erase_mask = np.zeros((H, W), bool)
for r_ in per_rid:
    m = name_solid & (rid == r_)
    if not m.any():
        continue
    ys, xs = np.where(m)
    a1, b1 = max(0, ys.min() - 4), min(H, ys.max() + 5)
    c1, d1 = max(0, xs.min() - 4), min(W, xs.max() + 5)
    erase_rects.append((a1, b1, c1, d1))
    L0[a1:b1, c1:d1] = PAPER
    erase_mask[a1:b1, c1:d1] = True
# 墨线掩膜必须用「已按优先级消解」的 small_m，并整体扣掉国名擦除区，
# 否则国名残笔会被当成小字重新描一遍，吞并后旧名就变成了灰影。
ink_mask = (coast_m | small_m) & ~erase_mask & land
x0, y0, x1, y1 = CARTOUCHE
pt = np.zeros((y1 - y0, x1 - x0, 3), np.float32)
pl = lum[y0:y1, x0:x1]
pt[pl > .45] = INK
pt[pl <= .45] = PAPER
L0[y0:y1, x0:x1] = pt
ink_mask[y0:y1, x0:x1] |= (pl > .45)
for sl in (L0[y0:y0 + 2, x0:x1], L0[y1 - 2:y1, x0:x1],
           L0[y0:y1, x0:x0 + 2], L0[y0:y1, x1 - 2:x1]):
    sl[:] = MOAN
bp = base[y0:y1, x0:x1]
L0[y0:y1, x0:x1][(((bp[:, :, 0] - bp[:, :, 1]) * (1 - bp[:, :, 2]) > .18)
                   & (bp[:, :, 0] > .30))] = np.array(PIG["朱砂"], np.float32)

# ── L3b 国名贴片（未并入的名称：直接用掩膜重绘，不用贴片）──
sprites = {}
for r_ in per_rid:
    m = name_solid & (rid == r_)
    if not m.any():
        continue
    ys, xs = np.where(m)
    a1, b1 = max(0, ys.min() - 3), min(H, ys.max() + 4)
    c1, d1 = max(0, xs.min() - 3), min(W, xs.max() + 4)
    # 贴片 = 原字「形状」做 alpha + 统一墨色做颜色。
    # 若沿用原图像素，字会带着旧国色（黄底上的字是棕的），压到别国底色上就成了鬼影。
    t = np.tile(INK, (b1 - a1, d1 - c1, 1))
    sprites[r_] = (np.dstack([t, m[a1:b1, c1:d1].astype(np.float32)]), c1, a1)


def render(owner, path):
    img = L0.copy()
    own = np.zeros(256, np.int32)
    for kk, vv in owner.items():
        own[kk] = vv
    for r_ in range(2, 33):
        s = rid == r_
        if not s.any():
            continue
        wash = PAPER * .52 + np.array(PIG[NATION_PIG[owner[r_]]], np.float32) * .48
        # 淡彩也逐地块按归一化浮雕做浓淡，避免旧国色深浅透过新归属
        img[s] = wash[None, :] * (0.86 + 0.28 * relief_n[s])[:, None]
    # L0 的墨线必须在 L1 之后回压，否则海岸与都城/关隘小字被上色覆盖
    k = (ink_mask.astype(np.float32) * .90)[..., None]
    img = img * (1 - k) + INK[None, None, :] * k

    # L2：消费离线预计算的分段表，不再靠运行时切路径
    redmask = np.zeros((H, W), np.float32)
    for s in segs:
        if owner[s["a"]] == owner[s["b"]]:
            continue
        n = max(2, int(np.hypot(s["x2"] - s["x1"], s["y2"] - s["y1"]) * 2) + 1)
        for t in np.linspace(0, 1, n):
            xx = int(round(s["x1"] + (s["x2"] - s["x1"]) * t))
            yy = int(round(s["y1"] + (s["y2"] - s["y1"]) * t))
            y0a, y1a = max(0, yy - 1), min(H, yy + 2)
            x0a, x1a = max(0, xx - 1), min(W, xx + 2)
            redmask[y0a:y1a, x0a:x1a] = 1.0
    k = (redmask * .95)[..., None]
    img = img * (1 - k) + RED[None, None, :] * k

    # L3b：每个 owner 只在「最大连通领土组」摆一次国名，位置取该组质心
    om = np.zeros((H, W), np.int32)
    for r_ in range(2, 33):
        om[rid == r_] = owner[r_]
    om[~land] = 0
    parcels = {}
    for o in set(owner.values()):
        m = (om == o)
        if not m.any():
            continue
        pl2, npp = ndimage.label(m, np.ones((3, 3), bool))
        sizes = ndimage.sum(m, pl2, range(1, npp + 1))
        best = int(np.argmax(sizes)) + 1
        parcels[o] = (pl2 == best)
    for o, pm in parcels.items():
        src = o if o in sprites else None
        if src is None:
            continue
        ys, xs = np.where(pm)
        tile, _, _ = sprites[src]
        th, tw = tile.shape[:2]
        oy, ox = int(ys.mean() - th / 2), int(xs.mean() - tw / 2)
        ya, yb = max(0, oy), min(H, oy + th)
        xa, xb = max(0, ox), min(W, ox + tw)
        if yb <= ya or xb <= xa:
            continue
        sub = tile[ya - oy:yb - oy, xa - ox:xb - ox]
        al = sub[:, :, 3:4]
        reg = img[ya:yb, xa:xb]
        img[ya:yb, xa:xb] = reg * (1 - al) + sub[:, :, :3] * al
    Image.fromarray((np.clip(img, 0, 1) * 255).round().astype(np.uint8)).save(path)


before = {r_: r_ for r_ in range(2, 33)}
after = dict(before)
for t in (20, 15, 16, 19, 23):     # 楚(亡) 晋 曹 郑 连片 + 蜀(飞地)
    after[t] = QIN
render(before, OUT / "1-before.png")
render(after, OUT / "2-after.png")
print("saved 1-before.png / 2-after.png")
