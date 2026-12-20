# -*- coding: utf-8 -*-
import sys
import numpy as np
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")
SRC = r"C:\Users\Administrator\Desktop\qunxiong\群雄争霸边界版.png"
rgb = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float64)
R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
luma = 0.299 * R + 0.587 * G + 0.114 * B

def med(x, y, r=7):
    y0, y1 = max(0, y - r), min(1024, y + r + 1)
    x0, x1 = max(0, x - r), min(1536, x + r + 1)
    win = rgb[y0:y1, x0:x1].reshape(-1, 3)
    L = luma[y0:y1, x0:x1].reshape(-1)
    m = (L > 60) & (L < 220)
    if m.sum() >= 5:
        win = win[m]
    return win.mean(0)

def show(label, pts):
    print(f"\n== {label} ==")
    for x, y in pts:
        c = med(x, y)
        print(f"  ({x:4d},{y:4d}) R{c[0]:5.1f} G{c[1]:5.1f} B{c[2]:5.1f} L={0.299*c[0]+0.587*c[1]+0.114*c[2]:.0f}")

# 吴 pink area (from crop: upper left of yue crop)
show("吴 pink", [(1240,550),(1260,560),(1280,555),(1250,545),(1270,570),(1230,560),(1265,540),(1245,575)])
# 越 yellow-olive around label
show("越 olive", [(1335,620),(1345,615),(1340,630),(1330,610),(1350,625),(1325,640),(1345,600),(1360,620)])
# 燕 blue-gray
show("燕 blue", [(1080,320),(1100,330),(1110,310),(1090,340),(1120,340),(1070,330),(1100,300),(1060,350)])
# 日本 pink islands
show("日本", [(1488,440),(1470,450),(1500,460),(1460,430),(1495,480),(1455,470)])
# 琉球 islands - olive green in sea
show("琉球 isl", [(1280,760),(1300,780),(1260,740),(1290,800),(1320,820),(1240,720),(1310,750)])
# 闽 purple
show("闽 purple", [(1170,780),(1190,790),(1150,770),(1200,800),(1160,810)])
