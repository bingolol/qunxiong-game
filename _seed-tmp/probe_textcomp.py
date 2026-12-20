from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
ASSETS = ROOT / "qunxiong-main-ui.design" / "assets"
base = np.array(Image.open(ASSETS / "无错.png").convert("RGB")).astype(np.float32) / 255
rid = np.array(Image.open(ROOT / "mask.png"))[:, :, 0]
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
tex = block(lum, 16, np.std)
sea = (rid == 0) | (rid == 1)
land = ~sea
ink = land & (dev < -.16)
sea_near = ndimage.binary_dilation(sea, np.ones((7, 7), bool))
coast = ink & sea_near
diff = np.zeros((H, W), bool)
for dx in (-3, 0, 3):
    for dy in (-3, 0, 3):
        diff |= (np.roll(np.roll(rid, dy, 0), dx, 1) != rid)
diff &= land
bnd = ink & diff
text = ink & ~coast & ~bnd
lab, n = ndimage.label(text, np.ones((3, 3), bool))
objs = ndimage.find_objects(lab)
rows = []
for i, sl in enumerate(objs, start=1):
    ys, xs = sl
    h = ys.stop - ys.start
    w = xs.stop - xs.start
    px = (lab[sl] == i).sum()
    if px < 25:
        continue
    r = rid[sl][lab[sl] == i]
    rid_v = np.bincount(r).argmax() if len(r) else -1
    rows.append((px, h, w, rid_v, ys.start, xs.start))
rows.sort(key=lambda t: -t[0])
print("px     h    w   rid   y0   x0")
for px, h, w, r, y, x in rows[:46]:
    print("%6d %4d %4d %4d %5d %5d" % (px, h, w, r, y, x))
hs = [t[1] for t in rows]
print("\n高宽比:  高度分布 p10/p50/p90 = %s" % np.percentile(hs, [10, 50, 90]).round(1))
