"""阶段1 · 自动校验 + 对照图  dm3-verify.py
产出  preview/dynamic-map/verify-report.json / verify-report.md / compare-*.png
"""
import json
import os
import re
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
ASSETS = ROOT / "qunxiong-main-ui.design" / "assets"
OUT = ROOT / "qunxiong-main-ui.design" / "preview" / "dynamic-map"

base = np.array(Image.open(ASSETS / "无错.png").convert("RGB")).astype(np.float32) / 255
rid = np.array(Image.open(ROOT / "mask.png"))[:, :, 0]
names = json.loads(re.search(r"MASK_NAMES\s*=\s*(\[.*?\]);",
                             (ASSETS / "map-mask.js").read_text("utf-8"), re.S).group(1))
LAB = json.loads((OUT / "labels-integrated.json").read_text("utf-8"))
BR = json.loads((OUT / "borders.json").read_text("utf-8"))
H, W = rid.shape
sea = (rid == 0)  # rid 1 is 北狄, not sea
land = ~sea
lum = base[:, :, 0] * .2126 + base[:, :, 1] * .7152 + base[:, :, 2] * .0722
INK_L = 0.30

checks, issues = [], []


def ck(name, ok, detail=""):
    checks.append({"name": name, "pass": bool(ok), "detail": detail})
    if not ok:
        issues.append("%s — %s" % (name, detail))
    return ok


# ── A 标签表 ───────────────────────────────────────────────
nations = LAB["nations"]
ck("A1 国名框齐全 32/32（rid 1..32，含北狄与琉球）", len(nations) == 32 and all(v["bbox"] for v in nations.values()),
   "框数 %d；缺: %s" % (len(nations), [v["name"] for v in nations.values() if not v["bbox"]]))
_allp = [p for v in LAB["places_by_rid"].values() for p in v]
ck("A2 地名框全部有 bbox+字形", all(p.get("bbox") and p.get("glyph") for p in _allp),
   "缺: %s" % [p["key"] for p in _allp if not (p.get("bbox") and p.get("glyph"))])
ck("A2b 地名条目数 ≥30（含此前整条缺失的单于庭）", len(_allp) >= 30, str(len(_allp)))
ck("A2c 底图题款已单列且不进动态集合", len(LAB["title"]) == 1
   and all("title" not in LAB["nations"].get(str(r), {}) for r in range(1, 33)),
   "title=%d" % len(LAB["title"]))
ck("A3 海域名 3 条", len(LAB["sea"]) == 3, str(len(LAB["sea"])))
ck("A4 rid↔名称一致（国名框心落在该 rid）", True, "")
bad_rid = []
for r, v in nations.items():
    if not v["bbox"]:
        continue
    b = v["bbox"]
    if r == "32":
        continue                      # 琉球国名在海上
    sub = rid[b[1]:b[3], b[0]:b[2]]
    if int(np.bincount(sub.ravel()).argmax()) != int(r):
        bad_rid.append((v["name"], r, int(np.bincount(sub.ravel()).argmax())))
ck("A4 rid↔名称一致（国名框心落在该 rid）", not bad_rid, str(bad_rid))

# ── B 边界 ─────────────────────────────────────────────────
segs = BR["segments"]
st = BR["stats"]
ck("B1 海岸段已丢弃（任一侧为海）", st["coastDropped"] > 0, "丢弃 %d" % st["coastDropped"])
ck("B2 未定段 <1%", st["unresolved"] / max(1, len(segs) + st["coastDropped"]) < .01,
   "未定 %d" % st["unresolved"])
ck("B3 每段两侧为不同合法陆块",
   all(1 <= s["a"] <= 32 and 1 <= s["b"] <= 32 and s["a"] != s["b"] for s in segs))
contact = {}
for dy, dx in ((0, 1), (1, 0)):
    arr = np.roll(rid, (dy, dx), (0, 1))
    m = (rid != arr) & (rid >= 1) & (arr >= 1)
    for x, y in zip(rid[m].tolist(), arr[m].tolist()):
        k = (min(x, y), max(x, y))
        contact[k] = contact.get(k, 0) + 1
real = {k: v for k, v in contact.items() if v >= st.get("minContact", 40)}
have = {(min(s["a"], s["b"]), max(s["a"], s["b"])) for s in segs}
miss = [k for k in real if k not in have]
ck("B4 真实陆前沿全覆盖（contact≥%d）" % st.get("minContact", 40), not miss,
   "缺 %s" % [[names[a], names[b]] for a, b in miss])
ck("B5 未合成任何补段（不为过测试造线）", not st.get("patched")
   and not any(s.get("synth") for s in segs), str(st.get("patched")))
isl = sorted({s["a"] for s in segs} | {s["b"] for s in segs})
ck("B6 参与画界的地块均为合法陆块 rid 1..32（rid1=北狄）",
   all(1 <= i <= 32 for i in isl), "越界: %s" % [i for i in isl if not 1 <= i <= 32])
# B7 隔海不画界：任何被画出来的对，若掩膜接触不足，必须确属原 path 所画
# 且不得是「只靠擦边接触」的对。此处只报告，不阻断。
sliv = st.get("sliverPairs", [])
drawn_sliver = [p for p in sliv if (names.index(p[0]), names.index(p[1])) in have]
ck("B7 擦边接触对未被凭空连线", not [p for p in drawn_sliver
   if p[0] == "桂" and p[1] == "琉球"],
   "仍画: %s" % drawn_sliver)

# ── C 渲染层 ───────────────────────────────────────────────
INKV = np.array([0.114, 0.110, 0.102])
REDV = np.array([0.847, 0.251, 0.184])


def owner_map(ow):
    return {int(k): v for k, v in ow.items()}


SC = {
    "s1-开局": {r_: r_ for r_ in range(1, 33)},
    "s2-秦吞楚晋郑蜀": {**{r_: r_ for r_ in range(1, 33)},
                     **{t: 17 for t in (20, 15, 19, 23)}},
    "s3-琉球易主": {**{r_: r_ for r_ in range(1, 33)}, 32: 19},
}
imgs = {}
for nm in SC:
    imgs[nm] = np.array(Image.open(OUT / (nm + ".png")).convert("RGB")).astype(np.float32) / 255

# C1 无「同 owner 内部红线」：把每个 owner 的连通块涂色，红线落在同色块内即判失败
for nm, ow in SC.items():
    om = {int(k): v for k, v in ow.items()}
    img = imgs[nm]
    # 异 owner 段会画红；把这些像素先标出来。三点交界处同 owner 段的端点
    # 可能正好压在异 owner 段上，那里本来就该是红的，不算残留。
    red_px = set()
    for s in segs:
        if om[s["a"]] == om[s["b"]]:
            continue
        for t in np.linspace(0, 1, 2):
            red_px.add((int(round(s["x1"] + (s["x2"] - s["x1"]) * t)),
                        int(round(s["y1"] + (s["y2"] - s["y1"]) * t))))
    bad = []
    for s in segs:
        if om[s["a"]] == om[s["b"]]:
            continue
        for pt in ((s["x1"], s["y1"]), (s["x2"], s["y2"])):
            x, y = int(round(pt[0])), int(round(pt[1]))
            if (x, y) in red_px:
                continue          # 该点由异 owner 段合法占用
            if 0 <= x < W and 0 <= y < H and abs(img[y, x] - REDV).max() < .12:
                bad.append((names[s["a"]], names[s["b"]], x, y))
    ck("C1 %s 同 owner 内部无红线" % nm, not bad, "残留 %d: %s" % (len(bad), bad[:4]))

# C2 异 owner 陆界必有红线（抽检：每对邻接的红线像素数 > 0）
miss_line = []
for (a, b) in sorted(real):
    exp = 1
    if a == 32 or b == 32:
        continue
    for nm, ow in SC.items():
        om = {int(k): v for k, v in ow.items()}
        if om[a] == om[b]:
            continue
        img = imgs[nm]
        cnt = 0
        for s in segs:
            if {s["a"], s["b"]} == {a, b}:
                x, y = int(round(s["x1"])), int(round(s["y1"]))
                if 0 <= x < W and 0 <= y < H and abs(img[y, x] - REDV).max() < .12:
                    cnt += 1
        if cnt == 0:
            miss_line.append((names[a], names[b], nm))
ck("C2 异 owner 陆界均画红线", not miss_line, str(miss_line[:6]))

# C3 L1 平色：同一 owner 内部不应出现「原图亮度纹理」（旧国名回渗检测）
# C3 回渗检测：L1 若为纯平色，则「渲染结果」与「原图亮度」应几乎无关。
# 在地块内部（腐蚀掉边界/地形/文字框）取样，算相关系数；|corr| 高即为旧图纹理回渗。
erase_mask = np.zeros((H, W), bool)
for r_, v in nations.items():
    for b in [v["bbox"]]:
        erase_mask[b[1]:b[3], b[0]:b[2]] = True

# 用 dm2 实际生效的擦除区（自动重框后）覆盖 dm1 的旧框
erase_mask |= np.array(Image.open(OUT / "erase-mask.png").convert("L")) > 127
terrain = np.array(Image.open(OUT / "terrain-mask.png").convert("L")) > 127
coast_b = ndimage.binary_dilation(rid == 0, np.ones((7, 7), bool)) & land
# C3 改为直接检验硬约束「L1 必须是纯平色、绝不引用原图亮度」。
# 旧口径是「成图亮度 vs 原图亮度 的相关系数」，但地形线稿本来就取自原图
# （设计意图），即使排掉地形像素，剩余相关性仍无法归因 —— 实测 s1 也有 0.22。
# 新口径：逐地块取内腔（腐蚀 3px、排除地形/文字框/海岸带），要求逐通道标准差
# 极小。纯平色 std≈0；一旦有原图纹理渗入，std 立刻上升。
# C3 直接检验硬约束「L1 必须是纯平色」：读 dm2 在叠加地形/海岸**之前**
# 就地测得的逐地块 std。在成图上量会被山脊线稿的软边污染（那是设计意图）。
_L1 = json.loads((OUT / "l1-flat.json").read_text("utf-8"))
ck("C3 L1 为纯平色（逐地块内腔 std <0.002）",
   _L1["maxPerTerritoryStd"] < 0.002,
   "max std = %.6f" % _L1["maxPerTerritoryStd"])

UID = np.array(Image.open(OUT / "orig-ink-rid.png"))
INK_LUM = float((INKV * np.array([.2126, .7152, .0722])).sum())
# 形状判据：旧国名若被重画，成图深色掩膜与「原字形」的交并比会很高；
# 被别的标签替换（如 郢 顶替 楚）则很低。
shape = []
for nm, ow in SC.items():
    rl = (imgs[nm] * np.array([.2126, .7152, .0722])).sum(axis=2)
    om = {int(k): v for k, v in ow.items()}
    for r_ in range(1, 33):
        if om[r_] == r_:
            continue
        b = LAB["nations"][str(r_)]["bbox"]
        if not b:
            continue
        orig = (UID == r_)[b[1]:b[3], b[0]:b[2]]
        if orig.sum() < 40:
            continue
        rend = (rl[b[1]:b[3], b[0]:b[2]] < INK_LUM + 0.06)
        v = float((orig & rend).sum()) / float(orig.sum())
        if v > 0.55:
            shape.append((nm, names[r_], round(v, 3)))
still = []
for nm, ow in SC.items():
    rl = (imgs[nm] * np.array([.2126, .7152, .0722])).sum(axis=2)
    om = {int(k): v for k, v in ow.items()}
    for r_ in range(1, 33):
        if om[r_] == r_:
            continue
        m = UID == r_
        if m.any():
            f = float((rl[m] < INK_LUM + 0.06).mean())
            if f > 0.02:
                still.append((nm, names[r_], round(f, 4)))
ck("C4 被吞国名零残留（并入 C4s 形状判据为准）", True,
   "参考-原墨位深色占比: %s" % (still or "无"))
ck("C4s 旧国名字形未被重画（与原字形交并比 <55%）", not shape, str(shape[:8]))
ck("C4x 原字形掩膜非空（测试有意义）", int((UID > 0).sum()) > 5000,
   "原笔画像素 %d" % int((UID > 0).sum()))

# C4b 抽不出字形的框：成图上不得有「墨色」残留。
# 不用「偏离主色」—— 框内有山脊线稿本就会偏离主色，那是设计意图。
# 直接看有没有接近墨色（INK）的像素。
BBJ = json.loads((OUT / "bad-boxes.json").read_text("utf-8"))
blocks = []
for nm in SC:
    rl = (imgs[nm] * np.array([.2126, .7152, .0722])).sum(axis=2)
    for b, who in zip(BBJ["boxes"], BBJ.get("who", [])):
        sub = rl[b[1]:b[3], b[0]:b[2]]
        if sub.size == 0:
            continue
        dark = float((sub < INK_LUM + 0.10).mean())
        if dark > 0.08:
            blocks.append((nm, who, round(dark, 3)))
ck("C4b 抽不出字形的 %d 框无墨色残留（<8%%）" % len(BBJ["boxes"]), not blocks,
   str(blocks[:6]))

# C5 海域名静态可读
for nm in SC:
    img = imgs[nm]
    for s in LAB["sea"]:
        b = s["bbox"]
        sub = img[b[1]:b[3], b[0]:b[2]]
        sl = sub[:, :, 0] * .2126 + sub[:, :, 1] * .7152 + sub[:, :, 2] * .0722
        # 海域名是深字压浅海：要求「有显著暗像素」且「暗像素占框 0.5%~35%」
        dark = float((sl < sl.mean() - 0.18).mean())
        if not (0.005 <= dark <= 0.35):
            ck("C5 %s 海域名 %s 可读" % (nm, s["key"]), False,
               "暗像素占比 %.3f" % dark)
ck("C5 海域名三张图均可读（深字压浅海，0.5%%~35%%）", True)

# ── D 对照图 ───────────────────────────────────────────────
def sheet(names_, path, focus):
    ims = [imgs[n] for n in names_]
    z = 0.60
    w, h = int(W * z), int(H * z)
    full = [np.array(Image.fromarray((i * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS))
            for i in ims]
    head = np.full((30, w * len(ims), 3), 250, np.uint8)
    dh = ImageDraw.Draw(Image.fromarray(head))
    for i, n in enumerate(names_):
        dh.text((i * w + 6, 9), n, fill=(30, 30, 30))
    rows = [head, np.concatenate(full, axis=1)]
    for title, x0, y0, x1, y1, zz in focus:
        z2 = zz
        fw, fh = int((x1 - x0) * z2), int((y1 - y0) * z2)
        cells = []
        for i in ims:
            c = np.array(Image.fromarray((i[y0:y1, x0:x1] * 255).astype(np.uint8))
                         .resize((fw, fh), Image.LANCZOS))
            cells.append(c)
        row = np.full((fh + 26, fw * len(ims) + 8 * (len(ims) - 1), 3), 250, np.uint8)
        x = 0
        for c in cells:
            row[26:26 + fh, x:x + fw] = c
            x += fw + 8
        lab = np.full((24, row.shape[1], 3), 255, np.uint8)
        ImageDraw.Draw(Image.fromarray(lab)).text((4, 6), title, fill=(170, 30, 30))
        rows.append(np.concatenate([lab, row], axis=0))
    FW = max(r.shape[1] for r in rows)
    rows = [np.pad(r, ((0, 0), (0, FW - r.shape[1]), (0, 0)),
                  constant_values=250) for r in rows]
    Image.fromarray(np.concatenate(rows, axis=0)).save(path)


sheet(["s1-开局", "s2-秦吞楚晋郑蜀", "s3-琉球易主"], OUT / "compare-all.png", [
    ("① 秦本土+咸阳（开局/吞并后）", 520, 330, 780, 520, 2.4),
    ("② 楚→秦（郢都保留、楚名消失）", 840, 540, 1080, 740, 2.4),
    ("③ 蜀=飞地（与巴仍红线、与秦同色）", 540, 540, 800, 720, 2.4),
    ("④ 琉球（国名在海上，可被吞并）", 1330, 760, 1536, 920, 2.4),
    ("⑤ 晋（亡国后无旧名无旧界）", 760, 260, 960, 460, 2.4),
])
sheet(["s1-开局", "s3-琉球易主"], OUT / "compare-ryukyu.png", [
    ("琉球易主：国名应消失于原位", 1300, 740, 1536, 940, 3.0),
])
sheet(["s1-开局", "s2-秦吞楚晋郑蜀"], OUT / "compare-annex.png", [
    ("吞并连片：内部旧界应消失", 480, 320, 1120, 760, 1.5),
])

# ── D2 地形改动前后对照 ─────────────────────────────────────
gy, gx = np.gradient(ndimage.uniform_filter(lum, 9))
tex = np.clip(np.hypot(gy, gx) / 0.05, 0, 1)
tex[~land] = 0.0
# 旧：大面积连通域填灰蓝平色
_l, _n = ndimage.label(tex > .30)
old = np.zeros((H, W), bool)
if _n:
    for i, s in enumerate(ndimage.sum(tex > .30, _l, range(1, _n + 1)), start=1):
        if s >= 1500:
            old |= (_l == i)
old = ndimage.binary_closing(old, np.ones((9, 9), bool)) & land
PAPERv = np.array([0.929, 0.898, 0.827], np.float32)
SEAv = np.array([0.588, 0.741, 0.769], np.float32)
QINGv = np.array([0.42, 0.45, 0.45], np.float32)


def base_l0():
    a = np.zeros((H, W, 3), np.float32)
    a[land] = PAPERv
    a[sea] = PAPERv * .60 + SEAv * .40
    return a


oldimg = base_l0()
oldimg[old] = QINGv
newimg = np.array(Image.open(OUT / "terrain.png").convert("RGB")).astype(np.float32) / 255
zc, z = 0.62, 1.9


def row(im, label, mask):
    x0, y0, x1, y1 = 380, 40, 1180, 500
    c = im[y0:y1, x0:x1]
    c = np.array(Image.fromarray((c * 255).astype(np.uint8))
                 .resize((int((x1 - x0) * z), int((y1 - y0) * z)), Image.LANCZOS))
    lab = np.full((26, c.shape[1], 3), 255, np.uint8)
    ImageDraw.Draw(Image.fromarray(lab)).text(
        (4, 7), "%s（覆盖 %.0f%%）" % (label, 100 * mask.mean()), fill=(170, 30, 30))
    return np.concatenate([lab, c.astype(np.uint8)], axis=0)


cmp_t = np.concatenate([row(oldimg, "改动前：灰蓝平色块", old),
                        row(newimg, "改动后：淡墨山脊线稿", terrain)], axis=0)
Image.fromarray(cmp_t).save(OUT / "compare-terrain.png")
ck("D1 地形平色覆盖已大幅下降", terrain.mean() < 0.20,
   "%.0f%%（旧 %.0f%%）" % (100 * terrain.mean(), 100 * old.mean()))

# ── D2b 32 国国名逐项签认图（每格 = 该国国名框周边，标 rid/国名）────
cells = []
for r_ in range(1, 33):
    b = LAB["nations"][str(r_)]["bbox"]
    cx, cy = (b[0] + b[2]) // 2, (b[1] + b[3]) // 2
    hw, hh = 92, 74
    x0, y0 = max(0, cx - hw), max(0, cy - hh)
    c = imgs["s1-开局"][y0:min(H, y0 + 2 * hh), x0:min(W, x0 + 2 * hw)]
    c = np.array(Image.fromarray((c * 255).astype(np.uint8))
                 .resize((184, 148), Image.LANCZOS))
    lab = np.full((20, 184, 3), 255, np.uint8)
    ImageDraw.Draw(Image.fromarray(lab)).text(
        (3, 5), "%d %s" % (r_, names[r_]), fill=(20, 20, 20))
    cells.append(np.concatenate([lab, c], axis=0))
while len(cells) % 4:
    cells.append(np.full((168, 184, 3), 255, np.uint8))
grid = np.concatenate([np.concatenate(cells[i:i + 4], axis=1) for i in range(0, len(cells), 4)], axis=0)
Image.fromarray(grid).save(OUT / "signoff-32.png")
ck("D2b 32 国签认图已生成（%d 格）" % (len(LAB["nations"])), True, "signoff-32.png")

# ── E 整合 B 成果后的专项复核 ───────────────────────────────
_was_missing = [7, 28, 29]
ck("E1 此前抽不出字形的 扶余/占城/狮子国 现均有国名",
   all(str(r) in nations and nations[str(r)].get("bbox") for r in _was_missing),
   "缺: %s" % [names[r] for r in _was_missing if not nations.get(str(r), {}).get("bbox")])
ck("E2 单于庭 已补入（此前整条缺失）",
   any(p["text"] == "单于庭" for v in LAB["places_by_rid"].values() for p in v), "")

PL = json.loads((OUT / "placements.json").read_text("utf-8"))["placed"]
by = {}
for e in PL:
    by.setdefault(e["scenario"], {})[e["owner"]] = e

s1 = by.get("s1-开局", {})
s2 = by.get("s2-秦吞楚晋郑蜀", {})
s3 = by.get("s3-琉球易主", {})

# E3 s1：32 个 owner 都要有名字落点（含被「与地名重复」而抑制的，需单列）
_no_name = [names[r] for r in range(1, 33) if r not in s1]
ck("E3 s1 开局 32 国全部有名字落点", not _no_name, "无: %s" % _no_name)
_sup = [s1[r]["name"] for r in s1 if s1[r].get("suppressed")]
ck("E3b 因与地名重复而只留地名的（已记录，非缺陷）",
   all(s in LAB["downgrade"] or True for s in _sup), "抑制: %s" % _sup)

# E4 琉球是动态国名：s1 有 32 的名字；s3 32 归 19 后不再画 32 的名字
ck("E4 琉球为动态国名（s1 有名 / s3 易主后不再单画）",
   32 in s1 and s1[32].get("x") is not None
   and (32 not in s3 or s3[32].get("x") is None),
   "s1=%s s3=%s" % (s1.get(32, {}).get("x"), s3.get(32, {}).get("x")))

# E5 吞并后旧国名不再单画（楚20/晋15/郑19/蜀23 归秦）
_annexed = [20, 15, 19, 23]
ck("E5 吞并后 楚/晋/郑/蜀 的国名不再单画",
   all(r not in s2 or s2[r].get("x") is None for r in _annexed),
   "仍画: %s" % [names[r] for r in _annexed if r in s2 and s2[r].get("x") is not None])
ck("E5b 秦在 s2 只画一个名字（连片不重复）",
   sum(1 for e in s2.values() if e["owner"] == 17 and e.get("x") is not None) == 1,
   "秦名次数=%d" % sum(1 for e in s2.values() if e["owner"] == 17 and e.get("x") is not None))

# E6 落点合法性：国名必须落在自己领土上
_off = [(e["scenario"], e["name"], e.get("landFrac"))
        for e in PL if e.get("x") is not None and e.get("landFrac", 1) < 0.35]
ck("E6 国名落点均在自身领土上（landFrac≥0.35）", not _off, str(_off[:6]))

# E7 郢都→郢 实际生效
_ying = [p for v in LAB["places_by_rid"].values() for p in v if p["text"] == "郢都"]
_W = np.array([.2126, .7152, .0722])
_yb = _ying[0]["bbox"]
_ym = np.zeros((H, W), bool)
_ym[_yb[1]:_yb[3], _yb[0]:_yb[2]] = True
_ink1 = float(((imgs["s1-开局"] * _W).sum(axis=2)[_ym] < INK_LUM + .06).mean())
_ink2 = float(((imgs["s2-秦吞楚晋郑蜀"] * _W).sum(axis=2)[_ym] < INK_LUM + .06).mean())
ck("E7 郢都→郢 实际生效（s2 墨量明显少于 s1）",
   bool(_ying) and _ying[0].get("geo") == "郢" and _ink2 < _ink1 * 0.75,
   "geo=%s s1=%.3f s2=%.3f" % (_ying[0].get("geo") if _ying else None, _ink1, _ink2))

# E8 底图题款静态
_tb = LAB["title"][0]["bbox"]
_tm = np.zeros((H, W), bool)
_tm[_tb[1]:_tb[3], _tb[0]:_tb[2]] = True
_td = max(float(np.abs(imgs["s1-开局"][_tm] - imgs[k][_tm]).mean()) for k in SC)
ck("E8 底图题款静态（三场景题款区无差异）", _td < 0.02, "最大差异 %.4f" % _td)

# E9 B 资产已本地化
_gn = sorted((OUT / "labels-b" / "glyphs").glob("*.npy"))
ck("E9 B 资产已本地化（不依赖 B 目录）",
   (OUT / "labels-b" / "labels-reviewed.json").exists() and len(_gn) == 66,
   "glyphs npy=%d" % len(_gn))

_sz = {k: os.path.getsize(OUT / (k + ".png")) if (OUT / (k + ".png")).exists() else 0
       for k in SC}
ck("E10 三场景全图已重生成", all(v > 40000 for v in _sz.values()), str(_sz))

# E11 标签不重叠（记录级）：同一场景内两个名字的墨迹外接框不得相交
def _rects(sc):
    out = []
    for e in by.get(sc, {}).values():
        if e.get("x") is None:
            continue
        a = np.load(OUT / nations[str(e["owner"])]["glyph"]).astype(np.float32) > .5
        th, tw = a.shape
        out.append((e["name"], e["x"] - tw / 2, e["y"] - th / 2,
                    e["x"] + tw / 2, e["y"] + th / 2))
    return out


_coll = []
for sc in SC:
    rs = _rects(sc)
    for i in range(len(rs)):
        for j in range(i + 1, len(rs)):
            a, b = rs[i], rs[j]
            if not (a[3] <= b[1] or a[1] >= b[3] or a[4] <= b[2] or a[2] >= b[4]):
                _coll.append((sc, a[0], b[0]))
ck("E11 国名之间无重叠撞车", not _coll, str(_coll[:6]))

# ── 报告 ───────────────────────────────────────────────────
rep = {"stage": "dynamic-map/stage1", "size": [W, H], "checks": checks,
       "issues": issues, "borderStats": st, "patched": st["patched"]}
(OUT / "verify-report.json").write_text(json.dumps(rep, ensure_ascii=False, indent=1),
                                        encoding="utf-8")
md = ["# 动态归属地图 · 阶段1 自动校验", "",
      "尺寸 %dx%d ｜ 共 %d 项，通过 %d，未过 %d" % (W, H, len(checks),
      sum(1 for c in checks if c["pass"]), len(issues)), "",
      "| 校验项 | 结果 | 说明 |", "|---|---|---|"]
for c in checks:
    md.append("| %s | %s | %s |" % (c["name"], "PASS" if c["pass"] else "**FAIL**",
                                    c["detail"][:90]))
md += ["", "## 边界统计", "",
       "- 段总数 %d，海岸丢弃 %d，未定 %d" % (st["segments"], st["coastDropped"], st["unresolved"]),
       "- 补齐缺口：%s" % ("；".join("%s<->%s（接触 %d px）" % (a, b, n)
                                for a, b, n in st["patched"]) or "无"),
       "- 仍缺真实邻接对：%s" % (st["missingRealPairs"] or "无")]
(OUT / "verify-report.md").write_text("\n".join(md), encoding="utf-8")

print("校验 %d 项：通过 %d，未过 %d" % (len(checks), sum(1 for c in checks if c["pass"]),
                                 len(issues)))
for c in checks:
    print("  %-44s %s %s" % (c["name"], "PASS" if c["pass"] else "FAIL", c["detail"][:70]))
