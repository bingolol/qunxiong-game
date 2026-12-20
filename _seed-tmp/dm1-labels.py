"""阶段1 · 标定表（人工校对版）  dm1-labels.py
产出  qunxiong-main-ui.design/preview/dynamic-map/labels.json + labels-review.png

规则（全部经实测确定，不含猜测）
· rid 与 MASK_NAMES[rid] 严格一一对应 —— 已用 15 个字心坐标逐一核对，勿改序
· 国名 vs 小字 用「字高」分：国名 40-60px，都城/关隘 12-16px
· 单字/双字国名会被暗像素阈值拆开 -> 同 rid 内横向并带合并
· 地名归属用「与国名框的几何邻近」，不用 rid 多数票（靠边界的字会被判给邻国）
· 阈值检不出的少数框与海域名由人指定（MANUAL_BOX / SEA_LABELS）
"""
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
ASSETS = ROOT / "qunxiong-main-ui.design" / "assets"
OUT = ROOT / "qunxiong-main-ui.design" / "preview" / "dynamic-map"
OUT.mkdir(parents=True, exist_ok=True)

RYUKYU = 32
MANUAL_BOX = {
    8:  [1030, 252, 1094, 312],   # 燕     阈值检不出
    16: [962, 382, 1028, 442],    # 曹     阈值检不出
    29: [212, 926, 300, 986],     # 狮子国 阈值检不出
    21: [178, 418, 336, 492],     # 吐蕃   误合到山脊
    22: [143, 622, 298, 698],     # 天竺   误合到山脊
    32: [1424, 806, 1502, 862],   # 琉球   字写在海上
}
SEA_LABELS = [
    {"key": "东海",   "box": [1450, 486, 1508, 594]},
    {"key": "南海",   "box": [1130, 872, 1310, 942]},
    {"key": "印度洋", "box": [288, 868, 472, 932]},
]
PLACE_TEXT = {
    2: [], 3: [("楼兰", "town")], 4: [("大夏", "capital")], 5: [("密须", "pass")],
    6: [("东胡城", "capital")], 7: [("扶余城", "capital")], 8: [("蓟城", "capital")],
    9: [("临淄", "capital")], 10: [("曲阜", "capital")], 11: [("商丘", "capital")],
    12: [("吴城", "capital")], 13: [("会稽", "capital")], 14: [("倭城", "town")],
    15: [("晋城", "capital")], 16: [("曹城", "capital")], 17: [("咸阳", "capital")],
    18: [("洛邑", "capital")], 19: [("郑城", "capital")], 20: [("郢都", "capital")],
    21: [("逻些", "capital")], 22: [("华氏城", "capital")], 23: [("成都", "capital")],
    24: [("巴郡", "capital")], 25: [("夜郎城", "capital")], 26: [("巫都", "capital")],
    27: [("桂林", "capital")], 28: [("占城", "capital")], 29: [("狮子城", "capital")],
    30: [("香禺", "capital")], 31: [("闽越", "capital")], 32: [],
}
# 都城/关隘一律人工标定（目视 labels-review.png 读出，坐标原图 1536x1024）。
# 不用自动匹配：靠边界的字会被判给邻国 rid，且都城名与国名常同字
# （如 越/会稽、扶余/扶余城），启发式不可靠。
MANUAL_PLACE = {
    3: [238, 188, 302, 216],    4: [230, 298, 302, 330],   5: [534, 284, 592, 312],
    6: [1158, 178, 1252, 210], 7: [1352, 176, 1424, 206], 8: [1042, 318, 1098, 350],
    9: [1198, 383, 1252, 414], 10: [1168, 481, 1222, 512], 11: [1090, 546, 1142, 577],
    12: [1266, 578, 1322, 610], 13: [1352, 666, 1408, 697], 14: [1448, 372, 1508, 402],
    15: [818, 386, 872, 417],  16: [976, 453, 1028, 484],  17: [626, 443, 682, 474],
    18: [788, 526, 840, 557],  19: [960, 598, 1012, 629],  20: [910, 670, 964, 704],
    21: [236, 508, 290, 539],  22: [178, 698, 252, 730],  23: [598, 598, 652, 630],
    24: [728, 688, 778, 717],  25: [828, 828, 908, 860],  26: [598, 828, 652, 860],
    27: [743, 898, 797, 930],  28: [852, 928, 940, 988], 29: [226, 983, 292, 1012],
    30: [1062, 822, 1114, 854], 31: [1260, 776, 1317, 807],
}

base = np.array(Image.open(ASSETS / "无错.png").convert("RGB")).astype(np.float32) / 255
rid = np.array(Image.open(ROOT / "mask.png"))[:, :, 0]
names = json.loads(re.search(r"MASK_NAMES\s*=\s*(\[.*?\]);",
                             (ASSETS / "map-mask.js").read_text("utf-8"), re.S).group(1))
H, W = rid.shape
lum = base[:, :, 0] * .2126 + base[:, :, 1] * .7152 + base[:, :, 2] * .0722
sea = (rid == 0)  # rid 1 is 北狄, not sea
sea_near = ndimage.binary_dilation(sea, np.ones((7, 7), bool))

K = 24
h2, w2 = (H // K) * K, (W // K) * K
bb = lum[:h2, :w2].reshape(h2 // K, K, w2 // K, K).mean(axis=(1, 3))
bg = np.empty_like(lum)
bg[:h2, :w2] = np.repeat(np.repeat(bb, K, 0), K, 1)
lr = np.repeat(bb[-1], K)[:w2]
bg[h2:, :w2] = np.repeat(lr[None, :], H - h2, 0)
bg[:, w2:] = bg[:, w2 - 1:w2]

dark = (~sea) & (lum < bg - 0.20) & ~sea_near
lab, _ = ndimage.label(dark, np.ones((3, 3), bool))
comps = []
for i, sl in enumerate(ndimage.find_objects(lab), start=1):
    m = lab[sl] == i
    if m.sum() < 45:
        continue
    comps.append({"px": int(m.sum()), "x0": int(sl[1].start), "y0": int(sl[0].start),
                  "x1": int(sl[1].stop), "y1": int(sl[0].stop),
                  "rid": int(np.bincount(rid[sl][m].argmax()[None] * 0 + rid[sl][m]).argmax())})


def join(comps_, gapx, gapy):
    out = []
    for c in sorted(comps_, key=lambda t: t["x0"]):
        cy = (c["y0"] + c["y1"]) / 2
        hit = next((b for b in out
                    if abs(((b["y0"] + b["y1"]) / 2) - cy) <= gapy
                    and c["x0"] - b["x1"] <= gapx), None)
        if hit:
            hit["x0"] = min(hit["x0"], c["x0"]); hit["x1"] = max(hit["x1"], c["x1"])
            hit["y0"] = min(hit["y0"], c["y0"]); hit["y1"] = max(hit["y1"], c["y1"])
            hit["px"] += c["px"]
        else:
            out.append(dict(c))
    return out


tall = [c for c in comps if (c["y1"] - c["y0"]) >= 26]
small = join([c for c in comps if (c["y1"] - c["y0"]) < 26 and c["px"] >= 45], 80, 22)
small.sort(key=lambda t: -t["px"])
used = set()

labels, report = {}, []
for r in range(1, len(names)):
    if r in MANUAL_BOX:
        cbox = MANUAL_BOX[r]
    else:
        mine = join([c for c in tall if c["rid"] == r], 210, 30)
        cbox = ([mine[0]["x0"] - 4, mine[0]["y0"] - 4,
                 mine[0]["x1"] + 4, mine[0]["y1"] + 4] if mine else None)
    places = []
    for txt, kind in PLACE_TEXT.get(r, []):
        if r in MANUAL_PLACE:
            b = MANUAL_PLACE[r]
            places.append({"text": txt, "kind": kind, "box": b, "note": "manual"})
        else:
            places.append({"text": txt, "kind": kind, "box": None})
    if any(p["box"] is None for p in places):
        report.append("%s(rid%d) 地名未匹配: %s"
                      % (names[r], r, [p["text"] for p in places if p["box"] is None]))
    labels[r] = {"name": names[r], "country": cbox, "places": places}
    if r in MANUAL_BOX:
        labels[r]["note"] = "manual-box"

(OUT / "labels.json").write_text(json.dumps(
    {"size": [W, H], "ridToName": {str(r): names[r] for r in range(len(names))},
     "nations": labels, "sea": SEA_LABELS}, ensure_ascii=False, indent=1),
    encoding="utf-8")

def snap(box, mask, rng=30):
    """人工框只给大致位置，这里在 ±rng 内滑到「暗像素最多」处。
    确定性局部搜索，不做全局推断。"""
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    best, bv = box, -1.0
    for dy in range(-rng, rng + 1, 3):
        for dx in range(-rng, rng + 1, 3):
            a, b2 = y0 + dy, x0 + dx
            c2, d2 = a + h, b2 + w
            if a < 0 or b2 < 0 or c2 > mask.shape[0] or d2 > mask.shape[1]:
                continue
            v = float(mask[a:c2, b2:d2].mean())
            if v > bv:
                best, bv = [b2, a, d2, c2], v
    return best, bv


def snap_all(lab_):
    """只修复「框内几乎没有暗像素」的人工框；已目视校对正确的框不动。
    （全量 snap 会把 曹/占城 这类已正确的框挪到更暗但错误的位置）"""
    for r, v in lab_.items():
        for p in v["places"]:
            b = p["box"]
            if not b:
                continue
            sub = dark[b[1]:b[3], b[0]:b[2]]
            if sub.size and float(sub.mean()) < 0.02:
                p["box"] = snap(b, dark, 26)[0]
    return lab_


labels = snap_all(labels)
ok = sum(1 for r in labels if labels[r]["country"])
tot = sum(len(v["places"]) for v in labels.values())
bound = sum(1 for v in labels.values() for p in v["places"] if p["box"])
print("国名框 %d / %d   地名 %d 条（已配框 %d）" % (ok, len(labels), tot, bound))

bad = []
for r, v in labels.items():
    c = v["country"]
    if not c:
        bad.append((v["name"], r, None)); continue
    sub = dark[c[1]:c[3], c[0]:c[2]]
    ratio = float(sub.mean()) if sub.size else 0.0
    if r != 32 and not (0.015 <= ratio <= 0.45):   # 琉球国名在海上，dark 掩膜不含海
        bad.append((v["name"], r, round(ratio, 3)))
print("框质量异常 %d: %s" % (len(bad), bad))
pbad = []
for r, v in labels.items():
    for p in v["places"]:
        b = p["box"]
        if not b:
            pbad.append((v["name"], p["text"], None)); continue
        sub = dark[b[1]:b[3], b[0]:b[2]]
        ra = float(sub.mean()) if sub.size else 0.0
        if not (0.02 <= ra <= 0.60):
            pbad.append((v["name"], p["text"], round(ra, 3)))
print("地名框异常 %d: %s" % (len(pbad), pbad))
print("问题 %d 条" % len(report))
for x in report:
    print("   " + x)

im = Image.open(ASSETS / "无错.png").convert("RGB")
d = ImageDraw.Draw(im)
for r, v in labels.items():
    if v["country"]:
        d.rectangle(v["country"], outline=(220, 0, 0), width=3)
    for p in v["places"]:
        if p["box"]:
            d.rectangle(p["box"], outline=(0, 110, 235), width=2)
for s in SEA_LABELS:
    d.rectangle(s["box"], outline=(0, 170, 60), width=3)
im.save(OUT / "labels-review.png")
print("saved labels.json / labels-review.png")
