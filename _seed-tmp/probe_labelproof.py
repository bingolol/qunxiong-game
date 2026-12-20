"""手工标定路线的局部实证：秦 / 楚 / 晋 / 琉球 / 海域名
不做任何启发式文字检测。框由人指定，逐个目视校对。

机制（每步都可单独验收）
  1 擦除：把框内填成「框周边环的众数色」——国名都落在平色块上，等价于原底色
  2 贴片：框内比周边暗的像素 -> alpha；颜色统一用墨色（原图像素只提供字形）
  3 摆位：拥主的最大连通领土组质心
"""
from pathlib import Path

import json

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
ASSETS = ROOT / "qunxiong-main-ui.design" / "assets"
TMP = Path(r"C:\Users\Administrator\AppData\Local\Temp\opencode")
OUT = TMP / "labelproof"
OUT.mkdir(parents=True, exist_ok=True)

QIN = 17
# 手工标定：x0,y0,x1,y1（1536x1024 原图坐标）
BOXES = {
    17: [613, 368, 692, 444],   # 秦
    20: [906, 598, 974, 666],   # 楚
    15: [813, 295, 880, 365],   # 晋
    32: [1424, 806, 1502, 860],  # 琉球（字写在海上，但它是可吞并的国家）
}
SEA_BOX = {                 # 海域名：静态，不随归属变
    "东海": [1452, 492, 1504, 590],
    "南海": [1136, 878, 1304, 938],
    "印度洋": [292, 872, 468, 928],
}

PAPER = np.array((0.929, 0.906, 0.843), np.float32)
INK = np.array((0.114, 0.110, 0.102), np.float32)
SEA_PIG = np.array((0.588, 0.694, 0.729), np.float32)
RED = np.array((0.847, 0.251, 0.184), np.float32)
PIG = {"朱砂": (0.690, 0.271, 0.196), "石青": (0.318, 0.478, 0.549),
       "藤黄": (0.780, 0.678, 0.392), "赭石": (0.671, 0.463, 0.337),
       "苍": (0.400, 0.522, 0.529), "淡墨": (0.647, 0.627, 0.588)}
NATION_PIG = {15: "石青", 17: "朱砂", 20: "藤黄", 32: "苍"}

base = np.array(Image.open(ASSETS / "无错.png").convert("RGB")).astype(np.float32) / 255
rid = np.array(Image.open(ROOT / "mask.png"))[:, :, 0]
segs = json.loads((TMP / "ownership-demo" / "border-segments.json").read_text("utf-8"))
H, W = rid.shape
lum = base[:, :, 0] * .2126 + base[:, :, 1] * .7152 + base[:, :, 2] * .0722
relief = np.clip((lum - .30) / .62, 0, 1)
sea = (rid == 0) | (rid == 1)
land = ~sea


def ring_color(box, pad=10):
    """框周边环的众数色 = 该处的平色底"""
    x0, y0, x1, y1 = box
    a, b = max(0, y0 - pad), max(0, x0 - pad)
    c, d = min(H, y1 + pad), min(W, x1 + pad)
    ring = np.ones((c - a, d - b), bool)
    ring[y0 - a:y1 - a, x0 - b:x1 - b] = False
    px = base[a:c, b:d][ring]
    if px.size == 0:
        return PAPER
    cols = (px * 24).astype(int)
    key = cols[:, 0] * 1024 + cols[:, 1] * 32 + cols[:, 2]
    vals, cnt = np.unique(key, return_counts=True)
    best = key[np.argmax(cnt)]
    sel = key == best
    return px[sel].mean(axis=0).astype(np.float32)


def glyph(box, ring):
    """框内比底色暗的像素 -> alpha；返回 (alpha, box)"""
    x0, y0, x1, y1 = box
    patch = base[y0:y1, x0:x1]
    d = np.abs(patch - ring[None, None, :]).sum(axis=2)
    return (d > 0.14).astype(np.float32)


# ── L0：逐框擦除 ───────────────────────────────────────────
L0 = base.copy()
L0[land] = PAPER * (.86 + .28 * relief[land])[:, None]
L0[sea] = PAPER * .60 + SEA_PIG * .40

sprites = {}
for rid_, box in BOXES.items():
    rc = ring_color(box)
    x0, y0, x1, y1 = box
    L0[y0:y1, x0:x1] = rc                      # 1 擦除：填成原底色
    sprites[rid_] = (glyph(box, rc), box)     # 2 贴片

for nm, box in SEA_BOX.items():               # 海域名：擦除后静态重绘
    rc = ring_color(box)
    x0, y0, x1, y1 = box
    L0[y0:y1, x0:x1] = rc
    a = glyph(box, rc)
    k = a[..., None]
    L0[y0:y1, x0:x1] = L0[y0:y1, x0:x1] * (1 - k) + INK[None, None, :] * k

relief_n = np.zeros_like(relief)
for r_ in range(2, 33):
    s = rid == r_
    if not s.any():
        continue
    v = relief[s]
    lo, hi = np.percentile(v, 2), np.percentile(v, 98)
    relief_n[s] = np.clip((v - lo) / max(hi - lo, 1e-3), 0, 1)


def render(owner, path):
    img = L0.copy()
    for r_ in range(2, 33):
        s = rid == r_
        if not s.any():
            continue
        wash = PAPER * .52 + np.array(PIG[NATION_PIG.get(owner[r_], "淡墨")], np.float32) * .48
        img[s] = wash[None, :] * (0.86 + 0.28 * relief_n[s])[:, None]
    # 海岸线回压（静态）
    coast = ndimage.binary_dilation(sea, np.ones((7, 7), bool)) & land
    k = (coast.astype(np.float32) * .55)[..., None]
    img = img * (1 - k) + INK[None, None, :] * k
    # L2
    rm = np.zeros((H, W), np.float32)
    for s in segs:
        if owner[s["a"]] == owner[s["b"]]:
            continue
        n = max(2, int(np.hypot(s["x2"] - s["x1"], s["y2"] - s["y1"]) * 2) + 1)
        for t in np.linspace(0, 1, n):
            xx, yy = int(round(s["x1"] + (s["x2"] - s["x1"]) * t)), \
                int(round(s["y1"] + (s["y2"] - s["y1"]) * t))
            rm[max(0, yy - 1):yy + 2, max(0, xx - 1):xx + 2] = 1.0
    k = (rm * .95)[..., None]
    img = img * (1 - k) + RED[None, None, :] * k
    # L3 国名：按 owner 的最大连通组质心摆位
    om = np.zeros((H, W), np.int32)
    for r_ in range(2, 33):
        om[rid == r_] = owner[r_]
    om[~land] = 0
    for o in set(owner.values()):
        m = om == o
        if not m.any() or o not in sprites:
            continue
        l2, nn = ndimage.label(m, np.ones((3, 3), bool))
        best = int(np.argmax(ndimage.sum(m, l2, range(1, nn + 1)))) + 1
        pm = l2 == best
        ys, xs = np.where(pm)
        a, box = sprites[o]
        x0, y0, x1, y1 = box
        th, tw = a.shape
        oy, ox = int(ys.mean() - th / 2), int(xs.mean() - tw / 2)
        ya, yb = max(0, oy), min(H, oy + th)
        xa, xb = max(0, ox), min(W, ox + tw)
        if yb <= ya or xb <= xa:
            continue
        sub = a[ya - oy:yb - oy, xa - ox:xb - ox][..., None]
        img[ya:yb, xa:xb] = img[ya:yb, xa:xb] * (1 - sub) + INK[None, None, :] * sub
    Image.fromarray((np.clip(img, 0, 1) * 255).round().astype(np.uint8)).save(path)


before = {r_: r_ for r_ in range(2, 33)}
after = dict(before)
for t in (20, 15, 32):        # 楚亡、晋亡、琉球亡（三例全验证）
    after[t] = QIN
render(before, OUT / "before.png")
render(after, OUT / "after.png")

# ── 局部放大对照（只取 5 个难点）─────────────────────────
A = np.array(Image.open(OUT / "before.png").convert("RGB"))
B = np.array(Image.open(OUT / "after.png").convert("RGB"))
FOCUS = [("秦", 560, 340, 760, 480), ("楚", 860, 570, 1030, 710),
         ("晋", 770, 270, 930, 400), ("琉球", 1380, 760, 1536, 900),
         ("海域名", 280, 840, 520, 950)]
strips = []
FW = max(int((f[3] - f[1]) * 2.2) for f in FOCUS) * 2 + 8
for nm, x0, y0, x1, y1 in FOCUS:
    z = 2.2
    w, h = int((x1 - x0) * z), int((y1 - y0) * z)

    def fit(im):
        c = np.full((h, w, 3), 250, np.uint8)
        c[:min(h, im.shape[0]), :min(w, im.shape[1])] = \
            im[:min(h, im.shape[0]), :min(w, im.shape[1])]
        return c
    a = fit(A[y0:y1, x0:x1])
    b = fit(B[y0:y1, x0:x1])
    side = np.full((h, FW, 3), 250, np.uint8)
    side[:, :w] = a
    side[:, FW - w:] = b
    side[:, (FW - 8) // 2:(FW - 8) // 2 + 8] = 200
    lab = np.full((24, FW, 3), 250, np.uint8)
    dd = ImageDraw.Draw(Image.fromarray(lab))
    dd.text((4, 6), "%s      左 = 吞并前        右 = 吞并后" % nm, fill=(150, 30, 30))
    strips.append(np.concatenate([lab, side], axis=0))
sheet = np.concatenate(strips, axis=0)
Image.fromarray(sheet).save(OUT / "focus.png")
print("saved", OUT / "before.png", OUT / "after.png", OUT / "focus.png")
