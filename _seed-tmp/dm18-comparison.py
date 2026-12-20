# -*- coding: utf-8 -*-
"""把「修复前 / 修复后」两张同裁切浏览器截图拼成一张对照图。

用法：python -X utf8 _seed-tmp/dm18-comparison.py
输出：verify/dynamic-map/s2-F4-内部残影修复前后对照.png
"""
from pathlib import Path
from PIL import Image, ImageDraw

R = Path(__file__).resolve().parent.parent
V = R / "verify" / "dynamic-map"

A = V / "s2-F1-修复前-郑郢区.jpeg"
B = V / "s2-F3-修复后-同owner内部.jpeg"
OUT = V / "s2-F4-内部残影修复前后对照.png"

PAD, GAP, BAR = 16, 20, 34

a, b = Image.open(A).convert("RGB"), Image.open(B).convert("RGB")
w = max(a.width, b.width)
h = max(a.height, b.height)

sheet = Image.new("RGB", (w * 2 + GAP + PAD * 2, h + BAR + PAD * 2), (24, 24, 27))
sheet.paste(a, (PAD, PAD + BAR))
sheet.paste(b, (PAD + w + GAP, PAD + BAR))

d = ImageDraw.Draw(sheet)


def cjk(size):
    from PIL import ImageFont
    for p in (
        r"C:\Windows\Fonts\msyh.ttc",
        r"C:\Windows\Fonts\msyhbd.ttc",
        r"C:\Windows\Fonts\simhei.ttf",
    ):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


f = cjk(22)
d.text((PAD, PAD + 4), "修复前 — 地形层含手绘双线国界，同 owner 内部透出灰褐曲线", font=f, fill=(255, 138, 128))
d.text((PAD + w + GAP, PAD + 4), "修复后 — 剔除旧描线带 ±6px，内部干净，仅动态朱砂边界", font=f, fill=(150, 220, 160))

d.rectangle([PAD - 1, PAD + BAR - 1, PAD + a.width, PAD + BAR + a.height], outline=(120, 60, 55), width=2)
d.rectangle([PAD + w + GAP - 1, PAD + BAR - 1, PAD + w + GAP + b.width, PAD + BAR + b.height],
            outline=(60, 120, 75), width=2)

sheet.save(OUT)
print("对照图已写出：%s  (%dx%d)" % (OUT.name, sheet.width, sheet.height))
print("左=修复前  右=修复后  同一 viewBox 880 480 300 200，同一 9 块连片同 owner 状态")
