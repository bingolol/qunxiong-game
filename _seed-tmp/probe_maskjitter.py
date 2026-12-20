from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
rid = np.array(Image.open(ROOT / "mask.png"))[:, :, 0]
H, W = rid.shape
land = (rid >= 2)


def shiftdiff(r):
    d = np.zeros((H, W), bool)
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            d |= (np.roll(np.roll(rid, dy, 0), dx, 1) != rid)
    return d


for r in (1, 2, 3, 5):
    d = shiftdiff(r) & land
    print("半径 %d：陆地中与异 rid 相邻的比例 %.2f%%" % (r, 100 * d[land].mean()))

# 每个 rid 的边界像素占比
print("\n各 rid 的边界像素比例（半径2）：")
d2 = shiftdiff(2) & land
for r_ in range(2, 34):
    m = rid == r_
    if m.sum() < 1000:
        continue
    print("  rid %2d  面积 %7d  边界占该块 %5.1f%%" % (r_, m.sum(), 100 * d2[m].mean()))
