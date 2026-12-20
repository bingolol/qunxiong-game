"""换一个判据：山体 vs 描线，用「局部密度」而不是「亮度」。

问题复盘：
  - 只挖 map-borders.js 的路径带 -> 挖不干净（path 数据没覆盖全部手绘描线）
  - 用「原图够暗 + 平滑」      -> 也挖不干净，因为描线旁边的**柔和阴影带**
    亮度只有 0.59，达不到「暗」阈值；而且描线常与山脉连通，被并进山区连通域。

新判据：山脊是**成片**的高密度纹理，描线是**细而孤立**的一笔。
用 13x13 窗口内的山脊像素占比来分：占比高 = 山体，占比低 = 描线。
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
ridge = ndimage.binary_closing(ridge, np.ones((3, 3), bool)) & LAND & ~erase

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

# 13x13 窗口内的山脊密度
k = 13
dens = ndimage.uniform_filter(ridge.astype(np.float32), k) * (k * k)
QIN = [15, 17, 19, 20, 23]
inside = np.isin(mask, QIN) & LAND & ~erase & ~natband & ridge

print("山脊密度（13x13 窗口内占比）分布：")
for tag, m in (("山脊（非路径带）", ridge & ~natband), ("疆域内部残留", inside)):
    v = dens[m]
    print("  %-18s n=%7d p5=%.3f p25=%.3f p50=%.3f p75=%.3f p90=%.3f"
          % (tag, v.size, *[np.percentile(v, q) for q in (5, 25, 50, 75, 90)]))
print()
for T in (0.10, 0.15, 0.20, 0.25, 0.30):
    print("  密度阈值 %.2f -> 保留山脊 %.1f%%   剔除疆域内部残留 %.1f%%"
          % (T, 100 * float((dens[ridge & ~natband] >= T).mean()),
             100 * float((dens[inside] < T).mean())))
