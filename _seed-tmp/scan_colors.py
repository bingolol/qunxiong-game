# -*- coding: utf-8 -*-
"""Sample fill colors across key regions to locate correct seed positions."""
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
    m = (L > 65) & (L < 215)
    if m.sum() >= 5:
        win = win[m]
    return win.mean(0)

# grid scan helper: report color at step points in a bbox
def scan(label, x0, x1, y0, y1, step=30):
    print(f"\n== {label} ==")
    for y in range(y0, y1 + 1, step):
        row = []
        for x in range(x0, x1 + 1, step):
            c = med(x, y)
            L = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
            row.append(f"({x},{y})={c[0]:.0f},{c[1]:.0f},{c[2]:.0f}|L{L:.0f}")
        print("  " + "  ".join(row))

#越 region
scan("越 bbox", 1200, 1430, 640, 800, 40)
# 吴
scan("吴 bbox", 1150, 1380, 550, 680, 40)
# 天竺 / 吐蕃 area
scan("天竺/吐蕃 left", 40, 360, 260, 540, 40)
# 北狄
scan("北狄", 200, 900, 20, 200, 80)
# 秦
scan("秦", 500, 760, 380, 560, 40)
# 宋 / 郑 / 鲁
scan("宋郑鲁", 960, 1180, 490, 660, 30)
# 百濮 / 南越
scan("百濮南越", 200, 740, 520, 840, 60)
# 闽
scan("闽", 1060, 1380, 740, 890, 40)
# 楚
scan("楚", 760, 1100, 580, 790, 50)
# 齐
scan("齐", 1030, 1330, 390, 550, 40)
# 卫 曹 郑 small
scan("卫曹", 850, 1070, 450, 540, 20)
# 月氏
scan("月氏", 80, 430, 80, 300, 40)
# 吴越边界细看
scan("吴越界", 1180, 1420, 620, 780, 20)
