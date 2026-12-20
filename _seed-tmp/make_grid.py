# -*- coding: utf-8 -*-
"""Grid overlay for manual seed verification + ink-vs-mountain analysis."""
import numpy as np
from PIL import Image, ImageDraw, ImageFont

SRC = r"C:\Users\Administrator\Desktop\qunxiong\群雄争霸边界版.png"
OUT = r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp"

im = Image.open(SRC).convert("RGB")
W, H = im.size
grid = im.copy()
d = ImageDraw.Draw(grid)
for x in range(0, W, 100):
    d.line([(x, 0), (x, H)], fill=(0, 255, 255) if x % 500 else (255, 0, 255), width=1)
    d.text((x + 2, 2), str(x), fill=(0, 255, 255))
for y in range(0, H, 100):
    d.line([(0, y), (W, y)], fill=(0, 255, 255) if y % 500 else (255, 0, 255), width=1)
    d.text((2, y + 2), str(y), fill=(0, 255, 255))

# Old PRB seeds
PRB = [(540, 56, "北狄"), (1074, 150, "匈奴"), (1246, 164, "东胡"), (1350, 288, "高丽"), (1488, 440, "日本"),
       (150, 176, "月氏"), (210, 296, "大夏"), (520, 256, "西戎"), (1112, 332, "燕"), (854, 408, "晋"),
       (1160, 450, "齐"), (920, 480, "卫"), (1010, 460, "曹"), (626, 450, "秦"), (832, 512, "周"),
       (980, 524, "郑"), (1100, 520, "鲁"), (1052, 596, "宋"), (1250, 560, "吴"), (1300, 670, "越"),
       (1134, 790, "闽"), (910, 700, "楚"), (590, 596, "蜀"), (580, 690, "巴"),
       (250, 430, "吐蕃"), (130, 350, "天竺"), (340, 580, "百濮"), (600, 760, "南越"), (1310, 792, "琉球")]
for x, y, nm in PRB:
    d.ellipse([x - 6, y - 6, x + 6, y + 6], outline=(255, 0, 255), width=2)
    d.text((x + 8, y - 6), nm, fill=(255, 0, 255))

grid.save(fr"{OUT}\grid-seeds.png")
print("saved grid-seeds.png")

# Also save quadrant crops of grid for easier reading
for name, box in [
    ("q00", (0, 0, 768, 512)),
    ("q10", (768, 0, 1536, 512)),
    ("q01", (0, 512, 768, 1024)),
    ("q11", (768, 512, 1536, 1024)),
]:
    grid.crop(box).save(fr"{OUT}\grid_{name}.png")
print("saved quadrants")
