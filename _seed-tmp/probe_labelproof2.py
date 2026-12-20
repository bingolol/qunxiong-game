"""手工标定路线 · 修正版：L1 纯平色，地形进 L0（静态层）

根因（已用像素证据确认）：
  旧实现的 L1 = wash * (0.86 + 0.28 * relief)，而 relief 取自原图亮度。
  原图里国名是「黑字」，本身就是亮度极小值 -> L1 会把旧国名重新画回来。
  所以擦 L0 永远擦不掉残影。

修正：
  L1 = 纯平色（不依赖任何原图亮度）  -> 结构上不可能出现旧色/旧名残影
  地形（山脉）作为静态层放进 L0，叠在 L1 之上
  山脉与国名的尺度差很大（山体 300px+ vs 字 60px），形态学开运算在这一层可用
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
ASSETS = ROOT / "qunxiong-main-ui.design" / "assets"
TMP = Path(r"C:\Users\Administrator\AppData\Local\Temp\opencode")
OUT = TMP / "labelproof2"
OUT.mkdir(parents=True, exist_ok=True)

QIN = 17
BOXES = {17: [613, 368, 692, 444], 20: [906, 598, 974, 666],
         15: [813, 295, 880, 365], 32: [1424, 806, 1502, 860]}
SEA_BOX = {"东海": [1452, 492, 1504, 590], "南海": [1136, 878, 1304, 938],
           "印度洋": [292, 872, 468, 928]}

PAPER = np.array((0.929, 0.906, 0.843), np.float32)
INK = np.array((0.114, 0.110, 0.102), np.float32)
QING = np.array((0.478, 0.463, 0.435), np.float32)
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
sea = (rid == 0) | (rid == 1)
land = ~sea

# ── 地形层：山体是大块高频纹理，字是 60px 左右的暗块，尺度差够大可用开运算 ──
yy, xx = np.ogrid[-24:25, -24:25]
st = (xx * xx + yy * yy) <= 24 * 24
gy, gx = np.gradient(ndimage.uniform_filter(lum, 9))
tex = np.clip(np.hypot(gy, gx) / 0.05, 0, 1)
terrain = ndimage.binary_opening(tex > .35, structure=st)
terrain = ndimage.binary_dilation(terrain, structure=st)
terrain &= land
print("地形层像素占比 %.1f%%" % (100 * terrain.mean()))

# 抹掉所有人工框，再重建 L0
L0 = np.zeros((H, W, 3), np.float32)
L0[land] = PAPER
L0[sea] = PAPER * .60 + SEA_PIG * .40

sprites = {}
erase = np.zeros((H, W), bool)


def ring_mean(box):
    """框周边环的平均色 = 该处平色底。偏移必须按实际裁剪原点算，否则会把字算进环里。"""
    x0, y0, x1, y1 = box
    ry0, rx0 = max(0, y0 - 14), max(0, x0 - 14)
    ry1, rx1 = min(H, y1 + 14), min(W, x1 + 14)
    rm = np.ones((ry1 - ry0, rx1 - rx0), bool)
    rm[y0 - ry0:y1 - ry0, x0 - rx0:x1 - rx0] = False
    return base[ry0:ry1, rx0:rx1][rm].mean(axis=0).astype(np.float32)


for rid_, box in BOXES.items():
    x0, y0, x1, y1 = box
    erase[y0:y1, x0:x1] = True
    rc = ring_mean(box)
    d = np.abs(base[y0:y1, x0:x1] - rc[None, None, :]).sum(axis=2)
    sprites[rid_] = ((d > 0.14).astype(np.float32), box)

for nm, box in SEA_BOX.items():
    x0, y0, x1, y1 = box
    erase[y0:y1, x0:x1] = True
    rc = ring_mean(box)
    d = np.abs(base[y0:y1, x0:x1] - rc[None, None, :]).sum(axis=2)
    al = (d > 0.14).astype(np.float32)
    L0[y0:y1, x0:x1] = np.where(al[..., None] > 0, INK[None, None, :],
                               L0[y0:y1, x0:x1])

terrain &= ~erase
L0[terrain] = QING


def render(owner, path):
    img = L0.copy()
    for r_ in range(2, 33):                       # L1 纯平色，不含任何原图亮度
        s = rid == r_
        if not s.any():
            continue
        img[s] = PAPER * .52 + np.array(PIG[NATION_PIG.get(owner[r_], "淡墨")],
                                        np.float32) * .48
    coast = ndimage.binary_dilation(sea, np.ones((7, 7), bool)) & land & ~erase
    k = (coast.astype(np.float32) * .60)[..., None]
    img = img * (1 - k) + INK[None, None, :] * k
    rm_ = np.zeros((H, W), np.float32)
    for s in segs:
        if owner[s["a"]] == owner[s["b"]]:
            continue
        n = max(2, int(np.hypot(s["x2"] - s["x1"], s["y2"] - s["y1"]) * 2) + 1)
        for t in np.linspace(0, 1, n):
            px_, py_ = int(round(s["x1"] + (s["x2"] - s["x1"]) * t)), \
                int(round(s["y1"] + (s["y2"] - s["y1"]) * t))
            rm_[max(0, py_ - 1):py_ + 2, max(0, px_ - 1):px_ + 2] = 1.0
    k = (rm_ * .95)[..., None]
    img = img * (1 - k) + RED[None, None, :] * k
    img[terrain] = QING                       # 地形静态层盖在归属色之上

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
        ys, xs = np.where(l2 == best)
        a, box = sprites[o]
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
for t in (20, 15, 32):
    after[t] = QIN
render(before, OUT / "before.png")
render(after, OUT / "after.png")

A = np.array(Image.open(OUT / "before.png").convert("RGB"))
B = np.array(Image.open(OUT / "after.png").convert("RGB"))
FOCUS = [("秦 (rid17)", 560, 340, 760, 480), ("楚 (rid20) 亡", 860, 570, 1030, 710),
         ("晋 (rid15) 亡", 770, 270, 930, 400), ("琉球 (rid32) 亡", 1380, 760, 1536, 900),
         ("海域名 静态", 280, 840, 520, 950)]
Z = 2.2
FW = max(int((f[3] - f[1]) * Z) for f in FOCUS) * 2 + 8
strips = []
for nm, x0, y0, x1, y1 in FOCUS:
    w, h = int((x1 - x0) * Z), int((y1 - y0) * Z)

    def fit(im):
        c = np.full((h, w, 3), 250, np.uint8)
        s = im[y0:y1, x0:x1]
        c[:min(h, s.shape[0]), :min(w, s.shape[1])] = \
            s[:min(h, s.shape[0]), :min(w, s.shape[1])]
        return c
    a, b = fit(A), fit(B)
    side = np.full((h, FW, 3), 250, np.uint8)
    side[:, :w] = a
    side[:, FW - w:] = b
    side[:, (FW - 8) // 2:(FW - 8) // 2 + 8] = 200
    lab = np.full((24, FW, 3), 250, np.uint8)
    ImageDraw.Draw(Image.fromarray(lab)).text(
        (4, 6), "%s        左 吞并前        右 吞并后" % nm, fill=(150, 30, 30))
    strips.append(np.concatenate([lab, side], axis=0))
Image.fromarray(np.concatenate(strips, axis=0)).save(OUT / "focus.png")
print("saved", OUT)
