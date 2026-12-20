"""为什么路径带挖不干净：原图描的是**双线**，而 map-borders.js 里是简化后的单线折线，
两者有偏移。5x5 膨胀只覆盖 ±2px，偏移更大的描线就漏过去了。

量化：把排除带从 ±2px 逐步加宽，看疆域内部残影下降多少、山脊损失多少。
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
orig = np.array(Image.open(A / "无错.png").convert("RGB")).astype(np.float32) / 255
mask = np.array(Image.open(R / "mask.png"))[:, :, 0]
LAB = json.loads((PREV / "labels-integrated.json").read_text("utf-8"))
LAND = mask != 0
lum = (orig[:, :, 0] * .2126 + orig[:, :, 1] * .7152 + orig[:, :, 2] * .0722)

boxes = [v["bbox"] for v in LAB["nations"].values()] + \
        [p["bbox"] for v in LAB["places_by_rid"].values() for p in v] + \
        [s["bbox"] for s in LAB["sea"]] + [LAB["title"][0]["bbox"]]
erase = np.zeros((H, W), bool)
for b in boxes:
    erase[b[1]:b[3], b[0]:b[2]] = True
lg = lum.copy()
for b in boxes:
    x0, y0, x1, y1 = b
    sub = lg[max(0, y0 - 4):y1 + 4, max(0, x0 - 4):x1 + 4]
    if sub.size:
        lg[y0:y1, x0:x1] = float(np.median(sub))

g = ndimage.uniform_filter(lg, 9)
gy, gx = np.gradient(g)
tex = np.clip(np.hypot(gy, gx) / 0.05, 0, 1)
tex[~LAND] = 0.0
low, ln = ndimage.label(tex > .18)
big = np.zeros(ln + 1, bool)
if ln:
    sz = ndimage.sum(tex > .18, low, range(1, ln + 1))
    big[1:][sz >= 2500] = True
mtn = big[low] & LAND
mx = ndimage.maximum_filter(tex, 3)
r = mtn & (tex >= mx - 1e-6) & (tex > .30)
r |= mtn & (tex > .42)
ridge0 = ndimage.binary_closing(r, np.ones((3, 3), bool)) & LAND & ~erase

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
base_band = np.array(_bm) > 0

QIN = [15, 17, 19, 20, 23]
inside = np.isin(mask, QIN) & LAND & ~erase
outside = LAND & ~erase & ~np.isin(mask, QIN)

print("排除带半径  地形覆盖   疆域内残影px   疆域外山脊px(相对基线)")
for rad in (2, 4, 6, 8, 10, 12):
    band = ndimage.binary_dilation(base_band, np.ones((2 * rad + 1,) * 2, bool))
    t = ridge0 & ~band
    cov = 100 * t.mean()
    gi = int((t & inside).sum())
    go = 100 * float((t & outside).sum()) / max(1, outside.sum())
    print("   ±%-2dpx      %5.2f%%     %6d        %.3f%%"
          % (rad, cov, gi, go))
print()
print("疆域内非文字区像素 = %d" % int(inside.sum()))
