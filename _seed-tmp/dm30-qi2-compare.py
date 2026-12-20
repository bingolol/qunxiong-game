# -*- coding: utf-8 -*-
"""MAP_CAPITAL_NAMES_REVISION_20260930 · 四处（郑 / 占城 / 桂林 / 闽越）前后对照。

前后两张全图都是**同一个地图窗、同一 viewBox "0 0 1536 1024"** 下截的，
所以按地图坐标裁同一矩形即可像素级对齐 —— 比重新摆 viewBox 更可靠，
也不会因为窗口尺寸差异引入偏移。

  BEFORE = qi-00-BEFORE-全图-开局.jpeg   （本轮开工时的正式页，原始叠词状态）
  AFTER  = qi2-00-AFTER-全图-开局.jpeg  （改名 + 恢复独立专名之后）

用法：python -X utf8 _seed-tmp/dm30-qi2-compare.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

R = Path(r"C:\Users\Administrator\Desktop\qunxiong")
V = R / "verify" / "dynamic-map"

BEFORE = V / "qi-00-BEFORE-全图-开局.jpeg"
AFTER = V / "qi2-00-AFTER-全图-开局.jpeg"

# (标签, 地图坐标矩形 x0,y0,x1,y1, 说明)
REGIONS = [
    ("郑（用户点名）", (900, 490, 1080, 620),
     "国名「郑」+ 都城「郑城」叠成两个同字大字 → 都城改为「新郑」"),
    ("占城（用户点名）", (830, 890, 1010, 990),
     "国名「占城」+ 都城「占城城」三重叠字 → 都城改为「真腊」"),
    ("桂林（独立专名）", (690, 860, 850, 950),
     "注意左右**相同**才是对的：原始状态本就有「桂林」，中间那轮（QI 轮）被前缀判据"
     "误藏成城点，本轮已恢复 —— 与左图一致即证明不再被误伤"),
    ("闽越（独立专名）", (1200, 720, 1380, 830),
     "同理：「闽越」是族群名，本轮恢复出字，与原始状态一致"),
]

SCALE = 4          # 放大倍率，便于看清小字
PAD, GAP, BAR = 12, 16, 30


def font(sz):
    for p in (r"C:\Windows\Fonts\msyh.ttc", r"C:\Windows\Fonts\simhei.ttf"):
        if Path(p).exists():
            return ImageFont.truetype(p, sz)
    return ImageFont.load_default()


a_img, b_img = Image.open(BEFORE).convert("RGB"), Image.open(AFTER).convert("RGB")

# 截图是**地图窗**的像素，而下面的矩形是 **viewBox 坐标**（1536x1024）。
# #map 用 preserveAspectRatio="xMidYMid meet"，所以窗内还有上下/左右留白，
# 不是简单按比例缩放。必须先算 meet 变换再裁，否则会裁到隔壁区域去
# （第一版就因为直接拿地图坐标当像素坐标，把「郑」裁成了「闽越」）。
VW, VH = 1536.0, 1024.0
iw, ih = a_img.size
assert a_img.size == b_img.size, "前后截图尺寸不一致，无法按同一坐标系对齐：%s vs %s" % (a_img.size, b_img.size)
k = min(iw / VW, ih / VH)                      # meet 的缩放
offx = (iw - VW * k) / 2.0                     # 水平留白
offy = (ih - VH * k) / 2.0                     # 垂直留白
print("截图 %dx%d  meet 缩放 k=%.4f  留白 dx=%.1f dy=%.1f" % (iw, ih, k, offx, offy))


def to_px(x, y):
    """viewBox 坐标 -> 截图像素坐标。"""
    return int(round(x * k + offx)), int(round(y * k + offy))


crops = []
for label, (x0, y0, x1, y1), note in REGIONS:
    px0, py0 = to_px(x0, y0)
    px1, py1 = to_px(x1, y1)
    ca = a_img.crop((px0, py0, px1, py1)).resize(((px1 - px0) * SCALE, (py1 - py0) * SCALE), Image.LANCZOS)
    cb = b_img.crop((px0, py0, px1, py1)).resize(((px1 - px0) * SCALE, (py1 - py0) * SCALE), Image.LANCZOS)
    crops.append((label, note, ca, cb))
    print("  %-16s viewBox%s -> 像素(%d,%d)-(%d,%d)" % (label, (x0, y0, x1, y1), px0, py0, px1, py1))

w = sum(c[2].width for c in crops[:1]) + GAP + crops[0][3].width
rowh = max(max(c[2].height, c[3].height) for c in crops)
H = len(crops) * (rowh + BAR + PAD) + PAD
S = Image.new("RGB", (w + PAD * 2, H), (20, 20, 23))
d = ImageDraw.Draw(S)
f = font(17)
y = PAD
for label, note, ca, cb in crops:
    d.text((PAD, y), f"{label}　{note}", font=f, fill=(238, 228, 208))
    d.text((PAD, y + 21), "BEFORE", font=font(13), fill=(238, 120, 108))
    d.text((PAD + ca.width + GAP, y + 21), "AFTER", font=font(13), fill=(140, 218, 156))
    S.paste(ca, (PAD, y + BAR))
    S.paste(cb, (PAD + ca.width + GAP, y + BAR))
    d.rectangle([PAD - 1, y + BAR - 1, PAD + ca.width, y + BAR + ca.height],
                outline=(130, 58, 52), width=2)
    d.rectangle([PAD + ca.width + GAP - 1, y + BAR - 1,
                 PAD + ca.width + GAP + cb.width, y + BAR + cb.height],
                outline=(56, 118, 72), width=2)
    y += rowh + BAR + PAD

out = V / "qi2-30-前后对照-郑占城桂林闽越.png"
S.save(out)
print("%s  %dx%d" % (out.name, S.width, S.height))
print("前后同窗同 viewBox，按 meet 变换裁同一矩形 -> 像素级对齐")
print("注：BEFORE = 本轮开工时的正式页原始状态（叠词）。桂林/闽越 左右相同 =")
print("    已从中间那轮的「误藏成城点」恢复，与原始状态一致。")
