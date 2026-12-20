"""最后一招（也是最正的一招）：先把原图里「细而暗的线」抹平，再算地形。

黑帽变换 closing(lum, S) - lum 会把「比周围背景更暗的细结构」抬出来：
  - 手绘国界/州界/文字笔画 = 又细又实 -> 黑帽值高
  - 山体的成片阴影       = 宽而缓     -> 黑帽值低
把黑帽超阈值的像素抬回局部背景，描线就没了；山体保留。

指标：
  目标 A：同 owner 疆域内部（排除文字框与路径带）的地形暗像素 8767 -> 大幅下降
  目标 B：整体地形覆盖 10% 不塌（保住山体质感）
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

R = Path(r"C:\Users\Administrator\Desktop\qunxiong")
A = R / "qunxiong-main-ui.design" / "assets"
PREV = R / "qunxiong-main-ui.design" / "preview" / "dynamic-map"
W, H = 1536, 1024
orig = np.array(Image.open(A / "无错.png").convert("RGB")).astype(np.float32) / 255
mask = np.array(Image.open(R / "mask.png"))[:, :, 0]
LAB = json.loads((PREV / "labels-integrated.json").read_text("utf-8"))
LAND = mask != 0
lum0 = (orig[:, :, 0] * .2126 + orig[:, :, 1] * .7152 + orig[:, :, 2] * .0722)

boxes = [v["bbox"] for v in LAB["nations"].values()] + \
        [p["bbox"] for v in LAB["places_by_rid"].values() for p in v] + \
        [s["bbox"] for s in LAB["sea"]] + [LAB["title"][0]["bbox"]]
erase = np.zeros((H, W), bool)
for b in boxes:
    erase[b[1]:b[3], b[0]:b[2]] = True


def build_terrain(lum_src):
    g = ndimage.uniform_filter(lum_src, 9)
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
    return ndimage.binary_closing(r, np.ones((3, 3), bool)) & LAND & ~erase


# 抹掉文字框（沿用既有做法）
lg = lum0.copy()
for b in boxes:
    x0, y0, x1, y1 = b
    sub = lg[max(0, y0 - 4):y1 + 4, max(0, x0 - 4):x1 + 4]
    if sub.size:
        lg[y0:y1, x0:x1] = float(np.median(sub))

t0 = build_terrain(lg)
print("基线：地形覆盖 %.2f%%" % (100 * t0.mean()))

S = 11
closed = ndimage.grey_closing(lg, size=S)
blackhat = closed - lg
print("黑帽分位：p50=%.4f p90=%.4f p99=%.4f p99.9=%.4f"
      % tuple(np.percentile(blackhat, [50, 90, 99, 99.9])))

QIN = [15, 17, 19, 20, 23]
inside = np.isin(mask, QIN) & LAND & ~erase
for THR in (0.10, 0.14, 0.18, 0.22, 0.26):
    lift = np.clip(blackhat - THR, 0, None)
    lum_fix = np.clip(lg + lift, 0, 1)
    t = build_terrain(lum_fix)
    cov = 100 * t.mean()
    ghost = 100 * float((t & inside).sum()) / max(1, inside.sum())
    mtn = 100 * float((t & ~inside & LAND).sum()) / max(1, (LAND & ~inside).sum())
    print("  阈值 %.2f -> 地形覆盖 %.2f%%  疆域内地形占比 %.2f%%  疆域外 %.2f%%"
          % (THR, cov, ghost, mtn))
