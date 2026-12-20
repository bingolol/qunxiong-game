"""审视现图：针对 4 个疑点做定量测量（只读，不写任何图）
① 海域名/岛名可读性   ② 北方雪山与西南山地墨色占比
③ 相邻同色区可分辨性   ④ 秦的焦点度 vs 其他红色国
"""
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
SRC = ROOT / "qunxiong-main-ui.design" / "assets" / "无错.png"
CUR = ROOT / "qunxiong-main-ui.design" / "assets" / "舆图-绢本.png"
MASK = ROOT / "mask.png"

base = np.array(Image.open(SRC).convert("RGB")).astype(np.float32) / 255
cur = np.array(Image.open(CUR).convert("RGB")).astype(np.float32) / 255
rid = np.array(Image.open(MASK))[:, :, 0]
names = json.loads(re.search(
    r"MASK_NAMES\s*=\s*(\[.*?\]);",
    (ROOT / "qunxiong-main-ui.design" / "assets" / "map-mask.js").read_text("utf-8"),
    re.S).group(1))

lum_b = base[:, :, 0] * .2126 + base[:, :, 1] * .7152 + base[:, :, 2] * .0722
lum_c = cur[:, :, 0] * .2126 + cur[:, :, 1] * .7152 + cur[:, :, 2] * .0722
sea = (rid == 0) | (rid == 1)
land = rid >= 1

# ── ② 北方雪山 / 西南山地 的墨色浓度 ─────────────────────────
# 北方雪山：rid 0 且 y<260 的陆地区域（无错图顶部山脉带）
snow = np.zeros_like(land)
snow[:, :] = False
north = land & (np.arange(1024)[:, None] < 280)
sw = np.arange(1536)[None, :]
southwest = land & (np.arange(1024)[:, None] > 600) & (np.arange(1536)[None, :] < 700)
for nm, sel in [("北方雪山带 y<280", north), ("西南山地 y>600,x<700", southwest), ("全陆地", land)]:
    if not sel.any():
        continue
    print("② %-22s px=%8d  墨色占比(luma<0.25) 原 %.2f%%  现 %.2f%%   均墨 luma 原 %.3f 现 %.3f"
          % (nm, sel.sum(), 100 * (lum_b[sel] < .25).mean(), 100 * (lum_c[sel] < .25).mean(),
             lum_b[sel].mean(), lum_c[sel].mean()))

# ── ① 海域名可读性：找出原图海上的白字块 ────────────────────
from scipy import ndimage

r, g, b = base[:, :, 0], base[:, :, 1], base[:, :, 2]
white_on_sea = sea & (lum_b > .55) & ((b - r) > .04)
lab, n = ndimage.label(white_on_sea)
sizes = ndimage.sum(white_on_sea, lab, range(1, n + 1))
print("\n① 海上亮字块（原图白字海域名/岛名）共 %d 个，前 10：" % n)
for i in np.argsort(-sizes)[:10]:
    ys, xs = np.where(lab == i + 1)
    print("   块%-3d px=%6d  x[%4d..%4d] y[%4d..%4d]  现图均值亮度 %.3f  对比底色 %.3f  差 %.3f"
          % (i + 1, sizes[i], xs.min(), xs.max(), ys.min(), ys.max(),
             lum_c[ys, xs].mean(),
             np.median(lum_c[ys.min() - 8:ys.max() + 8, xs.min() - 8:xs.max() + 8]),
             lum_c[ys, xs].mean() - np.median(lum_c[ys.min() - 8:ys.max() + 8, xs.min() - 8:xs.max() + 8])))

# ── ④ 秦 vs 其他国家的视觉焦点度 ─────────────────────────────
# 焦点度 = 该国区域与「周围同权背景」的明度/彩度对比强度
QIN = 17
qin = rid == QIN
others = land & (rid > 0) & ~qin
print("\n④ 焦点度对比（区域均值 vs 全陆地均值）")
print("   秦      rgb=(%.3f,%.3f,%.3f)  彩度余量=%.3f  距陆地均值 ΔL=%+.3f"
      % (*cur[qin].mean(axis=0), 0,
         lum_c[qin].mean() - lum_c[land].mean()))
import colorsys
sat = lambda a: colorsys.rgb_to_hsv(*a)[1]
print("   秦      平均彩度 %.3f" % sat(cur[qin].mean(axis=0)))
print("   其余陆  平均彩度 %.3f" % sat(cur[others].mean(axis=0)))
# 原本红色的国家（现图里最红的几个），看会不会被误读成秦
redness = (cur[:, :, 0] - cur[:, :, 1]) * (1 - cur[:, :, 2])
print("   各陆地块 redness 排名（含秦）：")
rows = []
for r_ in range(2, 34):
    s = rid == r_
    if s.sum() < 3000:
        continue
    rows.append((redness[s].mean(), r_, names[r_], int(s.sum())))
rows.sort(reverse=True)
for v, r_, nm, px in rows[:8]:
    print("      %-6s rid%-3d redness %.3f  (%d px)" % (nm, r_, v, px))
