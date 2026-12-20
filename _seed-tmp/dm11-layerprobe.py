"""逐层定位：同 owner 内部的灰褐双层曲线到底来自哪一层。

对同一条水平扫描线，分别输出：
  1) 地形层 L0 的亮度      -> 若这里有暗谷，说明静态地形层里仍有旧线
  2) 归属层 tint 的像素     -> 若这里有非红非墨的东西，说明是动态层画的
  3) 原图 lum 的亮度       -> 用来判断该处本来是不是一条线
"""
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

R = Path(r"C:\Users\Administrator\Desktop\qunxiong")
A = R / "qunxiong-main-ui.design" / "assets"
PREV = R / "qunxiong-main-ui.design" / "preview" / "dynamic-map"
W, H = 1536, 1024

base = np.array(Image.open(A / "无错.png").convert("RGB")).astype(np.float32) / 255
orig = np.array(Image.open(A / "无错.png").convert("RGB")).astype(np.float32) / 255
rid = np.array(Image.open(R / "mask.png"))[:, :, 0]
lum = (base[:, :, 0] * .2126 + base[:, :, 1] * .7152 + base[:, :, 2] * .0722)
LAB = json.loads((PREV / "labels-integrated.json").read_text("utf-8"))
BR = json.loads((PREV / "borders.json").read_text("utf-8"))
LAND = rid != 0
PAPER = np.array([0.929, 0.898, 0.827], np.float32)
SEA = np.array([0.588, 0.741, 0.769], np.float32)
INK = np.array([0.114, 0.110, 0.102], np.float32)
QING = np.array([0.42, 0.45, 0.45], np.float32)
RED = np.array([0.847, 0.251, 0.184], np.float32)

boxes = ([v["bbox"] for v in LAB["nations"].values()]
         + [p["bbox"] for v in LAB["places_by_rid"].values() for p in v]
         + [s["bbox"] for s in LAB["sea"]] + [LAB["title"][0]["bbox"]])
erase = np.zeros((H, W), bool)
for b in boxes:
    erase[b[1]:b[3], b[0]:b[2]] = True

lum_g = lum.copy()
for b in boxes:
    x0, y0, x1, y1 = b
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
_mx = ndimage.maximum_filter(tex, 3)
ridge = mountain & (tex >= _mx - 1e-6) & (tex > .30)
ridge |= mountain & (tex > .42)
terrain = ndimage.binary_closing(ridge, np.ones((3, 3), bool)) & LAND & ~erase

# 旧界带（map-borders.js 的描线）
_bm = Image.new("L", (W, H), 0)
_bd = ImageDraw.Draw(_bm)
_bs = (A / "map-borders.js").read_text("utf-8")
for key in ("NAT_BORDER_D", "PROV_BORDER_D"):
    m = re.search(r'"%s":"([^"]*)"' % key, _bs)
    if not m:
        continue
    for chunk in m.group(1).split("M"):
        c = chunk.strip()
        if not c:
            continue
        pts = [(float(a), float(b)) for a, b in re.findall(r"([-\d.]+),([-\d.]+)", c)]
        if len(pts) >= 2:
            _bd.line(pts, fill=255, width=3)
natband = ndimage.binary_dilation(np.array(_bm) > 0, np.ones((5, 5), bool))
terrain_fixed = terrain & ~natband

L0 = np.zeros((H, W, 3), np.float32)
L0[LAND] = PAPER
L0[~LAND] = PAPER * .60 + SEA * .40
ts = np.where(terrain_fixed, np.clip((tex - .28) / .45, .22, .85), 0.0).astype(np.float32)
L0 = L0 * (1 - ts[..., None]) + QING[None, None, :] * ts[..., None]
coast = ndimage.binary_dilation(~LAND, np.ones((7, 7), bool)) & LAND & ~erase
L0 = L0 * (1 - (coast.astype(np.float32) * .70)[..., None]) + INK[None, None, :] * (
    coast.astype(np.float32) * .70)[..., None]
t00 = LAB["title"][0]["bbox"]
pl = lum[t00[1]:t00[3], t00[0]:t00[2]]
L0[t00[1]:t00[3], t00[0]:t00[2]] = np.where((pl > .45)[..., None], INK[None, None, :],
                                              PAPER[None, None, :])

l0l = (L0[:, :, 0] * .2126 + L0[:, :, 1] * .7152 + L0[:, :, 2] * .0722)
origl = (orig[:, :, 0] * .2126 + orig[:, :, 1] * .7152 + orig[:, :, 2] * .0722)

# 秦吞楚晋郑蜀后的同 owner 连片
QIN = [15, 17, 19, 20, 23]
same = np.isin(rid, QIN) & LAND
OWN = {r: r for r in range(1, 33)}
for r in QIN:
    if r != 17:
        OWN[r] = 17
seg_lines = np.zeros((H, W), bool)
dyn_red = np.zeros((H, W), bool)
for s in BR["segments"]:
    n = max(2, int(((s["x2"] - s["x1"]) ** 2 + (s["y2"] - s["y1"]) ** 2) ** .5 * 2) + 1)
    for t in np.linspace(0, 1, n):
        x = int(round(s["x1"] + (s["x2"] - s["x1"]) * t))
        y = int(round(s["y1"] + (s["y2"] - s["y1"]) * t))
        if OWN[s["a"]] == OWN[s["b"]]:
            seg_lines[max(0, y - 1):y + 2, max(0, x - 1):x + 2] = True
        else:
            dyn_red[max(0, y - 1):y + 2, max(0, x - 1):x + 2] = True

probe = same & seg_lines & ~erase & ~dyn_red
print("同 owner 内部「旧界位置」探针像素 = %d" % int(probe.sum()))
if probe.sum() > 50:
    for tag, img in (("原图 lum", origl), ("修复后地形层 L0", l0l)):
        on = float(img[probe].mean())
        off = float(img[same & ~seg_lines & ~erase & ~dyn_red].mean())
        print("  %-16s 线上=%.4f  周边=%.4f  差=%+.4f" % (tag, on, off, on - off))
    onT = float(terrain_fixed[probe].mean())
    print("  线上落在地形层的比例 = %.1f%%" % (100 * onT))
    onB = float(natband[probe].mean())
    print("  线上落在旧界带内的比例 = %.1f%%" % (100 * onB))
    # 原图在这些位置到底暗不暗（说明这里本来确实是线）
    print("  原图线上 <0.35 的比例 = %.1f%%（周边 %.1f%%）"
          % (100 * float((origl[probe] < .35).mean()),
             100 * float((origl[same & ~seg_lines & ~erase & ~dyn_red] < .35).mean())))
