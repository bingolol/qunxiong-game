import json
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
OUT = Path(r"C:\Users\Administrator\AppData\Local\Temp\opencode\ownership-demo")
segs = json.loads((OUT / "border-segments.json").read_text("utf-8"))
path_pairs = {(s["a"], s["b"]) for s in segs}

rid = np.array(Image.open(ROOT / "mask.png"))[:, :, 0]
H, W = rid.shape
land = rid >= 2

# 逐对接触像素数（沿水平/垂直邻接），过滤 1px 噪点
pairs = Counter()
a = rid
for dy, dx in ((0, 1), (1, 0)):
    b = np.roll(rid, dy, axis=0)
    c = np.roll(rid, dx, axis=1)
    for arr in (b, c):
        m = (a != arr) & land & (arr >= 2)
        for x, y in zip(a[m].tolist(), arr[m].tolist()):
            pairs[tuple(sorted((x, y)))] += 1

real = {p: n for p, n in pairs.items() if n >= 20}
noise = {p: n for p, n in pairs.items() if n < 20}
missing_real = {p: n for p, n in real.items() if p not in path_pairs}
print("mask 邻接对：接触>=20px 的 %d 对，<20px 噪点 %d 对"
      % (len(real), len(noise)))
print("其中 path 未覆盖的「真实」邻接对：%d 对" % len(missing_real))
print("  明细（接触像素数）:")
for p, n in sorted(missing_real.items(), key=lambda t: -t[1])[:20]:
    print("    %s  %d px" % (str(p), n))
print("  path 覆盖的 %d 对里，接触<20px 的：%d"
      % (len(path_pairs), sum(1 for p in path_pairs if p in noise)))

# 完全没有陆上邻国的 rid
neigh = set()
for p in pairs:
    neigh.add(p[0]); neigh.add(p[1])
print("\n无任何陆上邻国的 rid: %s" % sorted(set(range(2, 34)) - neigh))
for r in sorted(set(range(2, 34)) - neigh):
    m = rid == r
    ys, xs = np.where(m)
    print("  rid %2d 面积 %6d  全部贴海 -> 无国界可画" % (r, m.sum()))
