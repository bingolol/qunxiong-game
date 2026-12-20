"""为什么剔除 map-borders.js 描线带还不够？

路径数据只覆盖了原图描线的一部分；原图上还有**手绘的双线国界**没进 path 数据，
它们照样被「纹理梯度极大」判成山脊。

判别思路：手绘描线是**平滑**的暗线（沿线局部方差低），
而山脉是**粗糙**的（局部方差高）。用局部标准差把两者分开。
"""
import re
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

R = Path(r"C:\Users\Administrator\Desktop\qunxiong")
A = R / "qunxiong-main-ui.design" / "assets"
W, H = 1536, 1024
orig = np.array(Image.open(A / "无错.png").convert("L")).astype(np.float32) / 255
mask = np.array(Image.open(R / "mask.png"))[:, :, 0]
LAND = mask != 0

# 路径数据描线带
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

# 局部标准差：平滑 vs 粗糙
loc_std = ndimage.generic_filter(orig, np.std, size=5)
# 「暗线」= 比纸面暗不少
dark_line = LAND & (orig < 0.42)

print("像素占比：")
print("  路径描线带        %6.3f%%" % (100 * natband.mean()))
print("  暗线(orig<0.42)   %6.3f%%" % (100 * dark_line.mean()))
print()
print("局部标准差(loc_std, 5x5) 分布对比：")
for tag, m in (("路径描线带内", natband & LAND),
               ("暗线但不在路径带", dark_line & ~natband & LAND),
               ("纸面(亮且平)", LAND & (orig > .70) & (loc_std < .06))):
    if m.sum() == 0:
        continue
    v = loc_std[m]
    print("  %-18s n=%7d  p10=%.4f p50=%.4f p90=%.4f"
          % (tag, m.sum(), np.percentile(v, 10), np.percentile(v, 50), np.percentile(v, 90)))

print()
for thr in (0.030, 0.040, 0.050, 0.060, 0.070):
    keep_dark = dark_line & (loc_std >= thr)
    dropped = float((dark_line & ~natband & (loc_std < thr)).sum())
    print("  阈值 %.3f -> 额外剔除「不在路径带的暗线」%6.0f px"
          % (thr, dropped))
