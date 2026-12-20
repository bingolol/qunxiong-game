# -*- coding: utf-8 -*-
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = r"C:\Users\Administrator\Desktop\qunxiong\群雄争霸边界版.png"
W, H = 1536, 1024
im = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float64)
R, G, B = im[:, :, 0], im[:, :, 1], im[:, :, 2]
luma = 0.299 * R + 0.587 * G + 0.114 * B

sea = (B - R > 5) & (luma > 70)
ink = (luma < 70) & (R >= B - 8)

ink_c = ndimage.binary_closing(ink, structure=np.ones((3, 3)), iterations=2)
ink_c = ndimage.binary_dilation(ink_c, iterations=1)
print("ink", int(ink.sum()), "ink_closed", int(ink_c.sum()))

wall = ink_c | sea
free = ~wall
lbl, n = ndimage.label(free)
print("free components:", n)
objs = ndimage.find_objects(lbl)
sizes = np.bincount(lbl.ravel())
order = np.argsort(sizes[1:])[::-1][:20] + 1
print("top components:", [(int(i), int(sizes[i])) for i in order if sizes[i] > 0])

vis = np.asarray(Image.open(SRC).convert("RGB")).copy()
vis[sea] = (30, 60, 90)
vis[ink & ~sea] = (220, 40, 30)
# outline free component boundaries
edge = (np.zeros_like(lbl, bool))
edge[:, :-1] |= lbl[:, :-1] != lbl[:, 1:]
edge[:-1, :] |= lbl[:-1, :] != lbl[1:, :]
edge &= lbl > 0
vis[edge] = (0, 255, 0)
Image.fromarray(vis).save(r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp\ink-debug.png")

PRB = [(540, 56, "北狄"), (1074, 150, "匈奴"), (1246, 164, "东胡"), (1350, 288, "高丽"), (1488, 440, "日本"),
       (150, 176, "月氏"), (210, 296, "大夏"), (520, 256, "西戎"), (1112, 332, "燕"), (854, 408, "晋"),
       (1160, 450, "齐"), (920, 480, "卫"), (1010, 460, "曹"), (626, 450, "秦"), (832, 512, "周"),
       (980, 524, "郑"), (1100, 520, "鲁"), (1052, 596, "宋"), (1250, 560, "吴"), (1300, 670, "越"),
       (1134, 790, "闽"), (910, 700, "楚"), (590, 596, "蜀"), (580, 690, "巴"),
       (250, 430, "吐蕃"), (130, 350, "天竺"), (340, 580, "百濮"), (600, 760, "南越"), (1310, 792, "琉球")]
for x, y, nm in PRB:
    c = int(lbl[y, x])
    print(f"{nm:4s} ({x:4d},{y:4d}) comp={c:3d} wall={bool(wall[y,x])} sea={bool(sea[y,x])} size={int(sizes[c]) if c else 0}")

# count how many seeds share same component
from collections import Counter
cc = Counter(int(lbl[y, x]) for x, y, _ in PRB)
print("component usage:", dict(cc))
print("collisions:", {k: v for k, v in cc.items() if v > 1})
