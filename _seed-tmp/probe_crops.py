"""现图细部检视：4 个疑点区域放大对照（只读，不写生产图）"""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
TMP = Path(r"C:\Users\Administrator\AppData\Local\Temp\opencode")
CUR = np.array(Image.open(ROOT / "qunxiong-main-ui.design" / "assets" / "舆图-绢本.png").convert("RGB"))
BASE = np.array(Image.open(ROOT / "qunxiong-main-ui.design" / "assets" / "无错.png").convert("RGB"))

# (名称, x0,y0,x1,y1, 缩放)
CROPS = [
    ("① 琉球+东海字", 1380, 480, 1536, 700, 3),
    ("① 印度洋字",    300, 820,  700, 990, 2),
    ("② 北方雪山",      0,   0,  560, 300, 2),
    ("② 西南山地",      0,  520,  760, 990, 1),
    ("③ 齐鲁宋郑周",  980,  300, 1420, 620, 2),
    ("④ 秦+邻国",     440,  300,  900, 640, 2),
]

panels = []
for name, x0, y0, x1, y1, z in CROPS:
    c = CUR[y0:y1, x0:x1]
    b = BASE[y0:y1, x0:x1]
    c = np.array(Image.fromarray(c).resize(((x1 - x0) * z, (y1 - y0) * z), Image.NEAREST))
    b = np.array(Image.fromarray(b).resize(((x1 - x0) * z, (y1 - y0) * z), Image.NEAREST))
    # 上：原图  下：现图
    strip = np.concatenate([b, c], axis=0)
    h = strip.shape[0]
    canvas = np.full((h + 26, strip.shape[1], 3), 255, np.uint8)
    canvas[26:] = strip
    from PIL import ImageDraw, ImageFont
    im = Image.fromarray(canvas)
    d = ImageDraw.Draw(im)
    d.text((4, 6), ("ORIG  |  " if True else "") + name, fill=(180, 30, 30))
    panels.append(np.array(im))

W = max(p.shape[1] for p in panels)
H = sum(p.shape[0] for p in panels) + 6 * (len(panels) - 1)
sheet = np.full((H, W, 3), 245, np.uint8)
y = 0
for p in panels:
    sheet[y:y + p.shape[0], :p.shape[1]] = p
    y += p.shape[0] + 6
Image.fromarray(sheet).save(TMP / "crops-current.png")
print("saved", TMP / "crops-current.png", sheet.shape)
