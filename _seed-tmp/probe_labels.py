# -*- coding: utf-8 -*-
import sys
import numpy as np
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")
SRC = r"C:\Users\Administrator\Desktop\qunxiong\群雄争霸边界版.png"
rgb = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float64)
R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
luma = 0.299 * R + 0.587 * G + 0.114 * B

def med(x, y, r=5):
    y0, y1 = max(0, y - r), min(1024, y + r + 1)
    x0, x1 = max(0, x - r), min(1536, x + r + 1)
    win = rgb[y0:y1, x0:x1].reshape(-1, 3)
    L = luma[y0:y1, x0:x1].reshape(-1)
    m = (L > 60) & (L < 220)
    if m.sum() >= 5:
        win = win[m]
    return win.mean(0)

# dense grid around map labels (from visual base map)
labels = [
    ("越", 1345, 625), ("吴", 1285, 590), ("闽", 1215, 795), ("琉球", 1345, 820),
    ("日本", 1490, 440), ("宋", 1055, 595), ("鲁", 1125, 535), ("齐", 1195, 455),
    ("曹", 1045, 475), ("郑", 985, 530), ("卫", 925, 495), ("周", 845, 520),
    ("秦", 635, 450), ("晋", 865, 410), ("燕", 1115, 335), ("楚", 920, 700),
    ("蜀", 585, 600), ("巴", 595, 700), ("南越", 605, 765), ("百濮", 345, 585),
    ("天竺", 135, 355), ("吐蕃", 255, 435), ("大夏", 215, 300), ("西戎", 525, 260),
    ("月氏", 155, 180), ("北狄", 545, 60), ("匈奴", 1080, 155), ("东胡", 1250, 170),
    ("高丽", 1355, 290),
]
print(f"{'nm':6s} {'x':>5s} {'y':>5s}  {'R':>6s} {'G':>6s} {'B':>6s}  BR  BG   L   blueish")
for nm, x, y in labels:
    # try label pos and small offsets for center of fill
    best = None
    for dy in range(-40, 41, 10):
        for dx in range(-40, 41, 10):
            xx, yy = x + dx, y + dy
            if not (0 <= xx < 1536 and 0 <= yy < 1024):
                continue
            c = med(xx, yy, 8)
            L = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
            # prefer mid-luma non-extreme, near label
            score = abs(dx) + abs(dy) + (0 if 70 < L < 190 else 100)
            if best is None or score < best[0]:
                best = (score, xx, yy, c, L)
    _, xx, yy, c, L = best
    br, bg = c[2] - c[0], c[2] - c[1]
    bl = "Y" if (c[2] > c[0] + 4 and c[2] > 70) else "n"
    print(f"{nm:6s} {xx:5d} {yy:5d}  {c[0]:6.1f} {c[1]:6.1f} {c[2]:6.1f}  {br:4.0f} {bg:4.0f} {L:4.0f}  {bl}")

# crop around 越 for visual
crop = Image.open(SRC).crop((1180, 540, 1450, 850)).resize((540, 620), Image.NEAREST)
crop.save(r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp\crop_yue.png")
crop2 = Image.open(SRC).crop((1080, 680, 1450, 1024)).resize((740, 688), Image.NEAREST)
crop2.save(r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp\crop_min_liu.png")
print("wrote crop_yue.png crop_min_liu.png")
