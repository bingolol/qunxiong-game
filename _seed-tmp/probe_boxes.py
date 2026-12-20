"""候选标定框：在 原图 上标出 秦/楚/晋/琉球/东海/南海/印度洋 的候选 bbox
只用于人工目视校对，不做自动抠字。
"""
from pathlib import Path

import json
import re

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
ASSETS = ROOT / "qunxiong-main-ui.design" / "assets"
TMP = Path(r"C:\Users\Administrator\AppData\Local\Temp\opencode")
base = np.array(Image.open(ASSETS / "无错.png").convert("RGB")).astype(np.float32) / 255
rid = np.array(Image.open(ROOT / "mask.png"))[:, :, 0]
names = json.loads(re.search(r"MASK_NAMES\s*=\s*(\[.*?\]);",
                             (ASSETS / "map-mask.js").read_text("utf-8"), re.S).group(1))
H, W = rid.shape
lum = base[:, :, 0] * .2126 + base[:, :, 1] * .7152 + base[:, :, 2] * .0722


def block(a, k, fn):
    h2, w2 = (a.shape[0] // k) * k, (a.shape[1] // k) * k
    bb = a[:h2, :w2].reshape(h2 // k, k, w2 // k, k)
    r = fn(bb, axis=(1, 3))
    o = np.empty(a.shape, np.float32)
    o[:h2, :w2] = np.repeat(np.repeat(r, k, 0), k, 1)
    o[h2:, :w2] = np.repeat(np.repeat(r[-1], k)[:w2][None, :], a.shape[0] - h2, 0)
    o[:, w2:] = o[:, w2 - 1:w2]
    return o


dev = lum - block(lum, 24, np.mean)
sea = (rid == 0) | (rid == 1)
land = ~sea
ink = land & (dev < -.16) & ~ndimage.binary_dilation(sea, np.ones((9, 9), bool))
closed = ndimage.binary_closing(ink, np.ones((7, 7), bool))
lab, n = ndimage.label(closed, np.ones((3, 3), bool))
SL = ndimage.find_objects(lab)

TARGETS = {17: "秦", 20: "楚", 15: "晋"}
cand = {}
for r_, nm in TARGETS.items():
    best = None
    for i, sl in enumerate(SL, start=1):
        m = (lab[sl] == i)
        if m.sum() < 150:
            continue
        if int(np.bincount(rid[sl][m]).argmax()) != r_:
            continue
        h = sl[0].stop - sl[0].start
        if best is None or m.sum() > best[0]:
            best = (int(m.sum()), sl)
    if best:
        sl = best[1]
        cand[nm] = [int(sl[1].start), int(sl[0].start),
                    int(sl[1].stop), int(sl[0].stop)]
        print("%s  候选框 x[%d..%d] y[%d..%d]  %dx%d  px=%d"
              % (nm, sl[1].start, sl[1].stop, sl[0].start, sl[0].stop,
                 sl[1].stop - sl[1].start, sl[0].stop - sl[0].start, best[0]))

# 琉球 / 海域名：按亮度跃升取（白字压深蓝）
bg = block(lum, 24, np.mean)
st = (lum > bg + 0.15) & (bg < 0.45) & (lum > 0.42)
st = ndimage.binary_closing(ndimage.binary_opening(st, np.ones((3, 3), bool)),
                            np.ones((9, 9), bool))
sl2, n2 = ndimage.label(st, np.ones((3, 3), bool))
blobs = []
for i, sl in enumerate(ndimage.find_objects(sl2), start=1):
    m = sl2[sl] == i
    if m.sum() >= 500:
        blobs.append((int(m.sum()), [int(sl[1].start), int(sl[0].start),
                                     int(sl[1].stop), int(sl[0].stop)]))
blobs.sort(key=lambda t: -t[0])
print("\n海上亮字候选（前 8）:")
for px, b in blobs[:8]:
    print("  px=%6d  x[%d..%d] y[%d..%d]  %dx%d" % (px, b[0], b[2], b[1], b[3],
                                                     b[2] - b[0], b[3] - b[1]))

im = Image.open(ASSETS / "无错.png").convert("RGB")
d = ImageDraw.Draw(im)
for nm, b in cand.items():
    d.rectangle([b[0] - 6, b[1] - 6, b[2] + 6, b[3] + 6], outline=(255, 0, 0), width=3)
    d.text((b[0] - 6, b[1] - 22), nm, fill=(255, 0, 0))
for px, b in blobs[:8]:
    d.rectangle([b[0] - 5, b[1] - 5, b[2] + 5, b[3] + 5], outline=(0, 90, 255), width=3)
im.save(TMP / "label-boxes.png")
(TMP / "cand-boxes.json").write_text(json.dumps(cand, ensure_ascii=False), encoding="utf-8")
print("\nsaved", TMP / "label-boxes.png")
