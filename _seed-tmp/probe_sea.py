# -*- coding: utf-8 -*-
import sys
import numpy as np
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")
SRC = r"C:\Users\Administrator\Desktop\qunxiong\群雄争霸边界版.png"
rgb = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float64)
R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
luma = 0.299 * R + 0.587 * G + 0.114 * B

def med(x, y, r=6):
    y0, y1 = max(0, y - r), min(1024, y + r + 1)
    x0, x1 = max(0, x - r), min(1536, x + r + 1)
    win = rgb[y0:y1, x0:x1].reshape(-1, 3)
    L = luma[y0:y1, x0:x1].reshape(-1)
    m = (L > 50) & (L < 230)
    if m.sum() >= 5:
        win = win[m]
    return win.mean(0)

print("== map edges (sea samples) ==")
pts = [
    ("top-left-ish", 10, 5), ("top-mid", 700, 5), ("right-top", 1520, 250),
    ("right-mid", 1520, 500), ("right-bot", 1520, 900), ("bot-mid", 700, 1010),
    ("bot-left", 100, 1010), ("left-mid", 5, 600), ("left-bot", 5, 900),
    ("sea-near-日", 1450, 300), ("sea-near-琉", 1450, 850), ("sea-south", 800, 950),
    ("sea-E-of闽", 1450, 780), ("gap-吴越", 1300, 650), ("越-teal", 1340, 720),
    ("琉-teal", 1310, 792), ("日-teal", 1488, 440), ("鲁-blue", 1100, 520),
    ("宋-blue", 1052, 596), ("blue-blob2", 1080, 560),
]
for nm, x, y in pts:
    c = med(x, y)
    print(f"{nm:14s} ({x:4d},{y:4d}) R{c[0]:5.1f} G{c[1]:5.1f} B{c[2]:5.1f}  B-R={c[2]-c[0]:5.1f} B-G={c[2]-c[1]:5.1f} L={0.299*c[0]+0.587*c[1]+0.114*c[2]:.0f}")

# global stats on blueish
blueish = (B > R + 4) & (B > 70)
print(f"\nblueish pixels: {blueish.sum()} / {B.size} ({100*blueish.sum()/B.size:.1f}%)")
# how many blueish on map edges (sea flood)
from scipy import ndimage
sea = np.zeros((1024, 1536), bool)
sea[0, :] = blueish[0, :]
sea[-1, :] = blueish[-1, :]
sea[:, 0] |= blueish[:, 0]
sea[:, -1] |= blueish[:, -1]
sea = ndimage.binary_propagation(sea, mask=blueish, structure=np.ones((3, 3), bool))
print(f"edge-flooded sea: {sea.sum()}")
interior = blueish & ~sea
li, ni = ndimage.label(interior, np.ones((3, 3), bool))
if ni:
    sz = ndimage.sum(interior, li, range(1, ni + 1))
    big = [(i, int(s)) for i, s in enumerate(sz, 1) if s > 400]
    print(f"interior blueish CCs >400: {len(big)}")
    for i, s in sorted(big, key=lambda t: -t[1])[:15]:
        ys, xs = np.where(li == i)
        print(f"  CC#{i} {s}px bbox=({xs.min()},{ys.min()})-({xs.max()},{ys.max()}) meanRGB=({rgb[ys,xs,0].mean():.0f},{rgb[ys,xs,1].mean():.0f},{rgb[ys,xs,2].mean():.0f})")

# stricter sea? B > G + something
for name, pred in [
    ("B>R+4&B>70", (B > R + 4) & (B > 70)),
    ("B>R+10&B>70", (B > R + 10) & (B > 70)),
    ("B>G+8&B>R+8", (B > G + 8) & (B > R + 8)),
    ("B>R+15", (B > R + 15) & (B > 60)),
    ("B>R+4&B>G+4", (B > R + 4) & (B > G + 4)),
]:
    s = np.zeros((1024, 1536), bool)
    s[0, :] = pred[0, :]; s[-1, :] = pred[-1, :]
    s[:, 0] |= pred[:, 0]; s[:, -1] |= pred[:, -1]
    s = ndimage.binary_propagation(s, mask=pred, structure=np.ones((3, 3), bool))
    print(f"{name:16s} pred={pred.sum():7d} flood={s.sum():7d}")
