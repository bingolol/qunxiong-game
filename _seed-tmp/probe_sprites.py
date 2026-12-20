"""诊断缺失的国名贴片：逐 rid 报告是否检出、碎块数、是否与其他字重叠"""
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
ASSETS = ROOT / "qunxiong-main-ui.design" / "assets"
names = json.loads(re.search(r"MASK_NAMES\s*=\s*(\[.*?\]);",
                             (ASSETS / "map-mask.js").read_text("utf-8"), re.S).group(1))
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


sea = (rid == 0) | (rid == 1)
land = ~sea
dev = lum - block(lum, 24, np.mean)
tex = block(lum, 16, np.std)
ink = land & (dev < -.12)
ink &= (1.0 - 0.55 * np.clip((tex - .18) / .18, 0, 1)) > .25
sea_near = ndimage.binary_dilation(sea, np.ones((7, 7), bool))
coast = ink & sea_near
diff = np.zeros((H, W), bool)
for dx in (-3, 0, 3):
    for dy in (-3, 0, 3):
        diff |= (np.roll(np.roll(rid, dy, 0), dx, 1) != rid)
bnd = ink & (diff & land & ~sea_near)
text = ink & ~coast & ~bnd
closed = ndimage.binary_closing(text, np.ones((5, 5), bool))
lab, n = ndimage.label(closed, np.ones((3, 3), bool))
SL = ndimage.find_objects(lab)

print("rid  国名   大字块数  各块高(px)                 判定")
missing, frag = [], []
for r_ in range(2, len(names)):
    m = closed & (rid == r_)
    if not m.any():
        missing.append((r_, names[r_], "该 rid 无任何文字墨"))
        continue
    ids, cnt = np.unique(lab[m], return_counts=True)
    comps = []
    for i, c in zip(ids.tolist(), cnt.tolist()):
        if c < 40:
            continue
        sl = SL[i - 1]
        comps.append((sl[0].stop - sl[0].start, c, i))
    comps.sort(key=lambda t: -t[1])
    big = [c for c in comps if c[0] >= 22]
    if not big:
        hs = [c[0] for c in comps]
        missing.append((r_, names[r_], "无 >=22px 大字，最高仅 %s px" % hs))
    elif len(big) > 2:
        frag.append((r_, names[r_], "%d 块 >=22px（疑似碎字）: %s"
                     % (len(big), [c[0] for c in big])))

print("\n缺失国名贴片：")
for r_, nm, why in missing:
    print("  rid %2d  %-5s  %s" % (r_, nm, why))
print("\n疑似碎字：")
for r_, nm, why in frag:
    print("  rid %2d  %-5s  %s" % (r_, nm, why))
print("\n合计 缺失 %d / 碎字 %d" % (len(missing), len(frag)))
