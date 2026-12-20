"""直接定位：修复后地形层里、同 owner 秦疆域内部仍然偏暗的线在哪？它们在原图里是什么？"""
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

R = Path(r"C:\Users\Administrator\Desktop\qunxiong")
A = R / "qunxiong-main-ui.design" / "assets"
PREV = R / "qunxiong-main-ui.design" / "preview" / "dynamic-map"
W, H = 1536, 1024

terr = np.array(Image.open(A / "qx-map-terrain.png").convert("RGB")).astype(np.float32) / 255
orig = np.array(Image.open(A / "无错.png").convert("RGB")).astype(np.float32) / 255
mask = np.array(Image.open(R / "mask.png"))[:, :, 0]
LAB = json.loads((PREV / "labels-integrated.json").read_text("utf-8"))
LAND = mask != 0
tl = (terr[:, :, 0] * .2126 + terr[:, :, 1] * .7152 + terr[:, :, 2] * .0722)
ol = (orig[:, :, 0] * .2126 + orig[:, :, 1] * .7152 + orig[:, :, 2] * .0722)
loc_std = ndimage.generic_filter(ol, np.std, size=5)

boxes = [v["bbox"] for v in LAB["nations"].values()] + \
        [p["bbox"] for v in LAB["places_by_rid"].values() for p in v] + \
        [s["bbox"] for s in LAB["sea"]] + [LAB["title"][0]["bbox"]]
txt = np.zeros((H, W), bool)
for b in boxes:
    txt[b[1]:b[3], b[0]:b[2]] = True

QIN = [15, 17, 19, 20, 23]
inside = np.isin(mask, QIN) & LAND & ~txt
# 地形层里比「纸面基准」暗一截的像素
paper_l = np.median(tl[LAND & ~txt & (tl > .80)])
dark = inside & (tl < paper_l - 0.055)
print("纸面基准亮度 = %.3f" % paper_l)
print("同 owner 内部偏暗像素 = %d (%.2f%% of 疆域内非文字区)"
      % (dark.sum(), 100 * dark.sum() / max(1, inside.sum())))

lab, n = ndimage.label(dark, np.ones((3, 3), bool))
sizes = ndimage.sum(dark, lab, range(1, n + 1))
order = np.argsort(sizes)[::-1]
print("连通块 %d 个，前 8 个（长条状 = 线状残影）：" % n)
for k in order[:8]:
    i = k + 1
    ys, xs = np.nonzero(lab == i)
    h = ys.max() - ys.min() + 1
    w = xs.max() - xs.min() + 1
    fill = sizes[k] / float(h * w)
    elong = max(h, w) / float(min(h, w))
    print("  #%-2d px=%5d  bbox x%4d..%4d y%4d..%4d (%dx%d)  填充率=%.2f  长宽比=%.1f"
          % (i, sizes[k], xs.min(), xs.max(), ys.min(), ys.max(), w, h, fill, elong))
    print("        原图该处亮度=%.3f  loc_std=%.3f"
          % (float(ol[ys, xs].mean()), float(loc_std[ys, xs].mean())))
