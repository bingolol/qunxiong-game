"""用手绘线「平滑」、山脉「粗糙」这一点把旧描线从静态地形里剔出去。

依据（实测，见输出）：
  同 owner 内部残留的暗块  loc_std ≈ 0.026~0.035   （平滑的手绘线）
  山脊线稿                 loc_std ≈ ?              （要量出来）
  纸面                    loc_std ≈ 0.004
若两者分离得开，就用 loc_std 下限剔掉平滑暗线，保住山脉线稿。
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
ol = (orig[:, :, 0] * .2126 + orig[:, :, 1] * .7152 + orig[:, :, 2] * .0722)

boxes = [v["bbox"] for v in LAB["nations"].values()] + \
        [p["bbox"] for v in LAB["places_by_rid"].values() for p in v] + \
        [s["bbox"] for s in LAB["sea"]] + [LAB["title"][0]["bbox"]]
erase = np.zeros((H, W), bool)
for b in boxes:
    erase[b[1]:b[3], b[0]:b[2]] = True

lum_g = ol.copy()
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

# 路径描线带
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

loc_std = ndimage.generic_filter(ol, np.std, size=5)
QIN = [15, 17, 19, 20, 23]
inside = np.isin(mask, QIN) & LAND & ~erase & ~natband
paper = LAND & (ol > .70) & (loc_std < .06)

t_on_terrain = loc_std[terrain & ~natband]
t_on_ghost = loc_std[terrain & inside]
t_paper = loc_std[paper]


def q(v, tag):
    print("  %-30s n=%7d p5=%.4f p25=%.4f p50=%.4f p75=%.4f"
          % (tag, v.size, np.percentile(v, 5), np.percentile(v, 25),
             np.percentile(v, 50), np.percentile(v, 75)))


print("局部标准差分布：")
q(t_on_terrain, "山脊线稿(非路径带)")
q(t_on_ghost, "同owner内部残留(非路径带)")
q(t_paper, "纸面")
print()
for T in (0.030, 0.040, 0.050, 0.060, 0.070, 0.080):
    keep_t = float((t_on_terrain >= T).mean())
    drop_g = float((t_on_ghost < T).mean())
    print("  阈值 %.3f -> 保留山脊 %.1f%%  剔除内部残留 %.1f%%"
          % (T, 100 * keep_t, 100 * drop_g))
