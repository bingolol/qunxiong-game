"""底图重彩 v3 —— 绢本设色 + 淡青海 + 宣纸装裱合成
输出：重彩底图 + 1851x1231 屏幕模拟图
"""
import json
import re

import numpy as np
from PIL import Image, ImageDraw

ROOT = r"C:\Users\Administrator\Desktop\qunxiong"
TMP = r"C:\Users\Administrator\AppData\Local\Temp\opencode"

base = np.array(Image.open(ROOT + r"\qunxiong-main-ui.design\assets\无错.png").convert("RGB")).astype(np.float32) / 255.0
rid = np.array(Image.open(ROOT + r"\mask.png"))[:, :, 0]
H, W = rid.shape

names = json.loads(re.search(
    r"MASK_NAMES\s*=\s*(\[.*?\]);",
    open(ROOT + r"\qunxiong-main-ui.design\assets\map-mask.js", encoding="utf-8").read(), re.S).group(1))

lum = base[:, :, 0] * .2126 + base[:, :, 1] * .7152 + base[:, :, 2] * .0722
inkness = np.clip(1.0 - lum * 1.9, 0, 1) ** .9
relief = np.clip((lum - .30) / .62, 0, 1)
highlight = np.clip((lum - .80) / .20, 0, 1)

PAPER = np.array((0.929, 0.906, 0.843))
INK = np.array((0.114, 0.110, 0.102))

PIG = {
    "石青": np.array((0.318, 0.478, 0.549)),
    "石绿": np.array((0.435, 0.545, 0.443)),
    "赭石": np.array((0.671, 0.463, 0.337)),
    "藤黄": np.array((0.780, 0.678, 0.392)),
    "淡墨": np.array((0.647, 0.627, 0.588)),
    "朱砂": np.array((0.690, 0.271, 0.196)),
    "海水": np.array((0.596, 0.702, 0.737)),
}
FAMILY = {
    1: "淡墨", 2: "淡墨", 3: "淡墨", 4: "淡墨", 5: "淡墨", 6: "淡墨", 7: "淡墨", 8: "淡墨",
    9: "石青", 10: "藤黄", 11: "藤黄", 12: "藤黄", 13: "石绿", 14: "石绿", 15: "石绿",
    16: "石绿", 17: "朱砂", 18: "藤黄", 19: "藤黄", 20: "赭石", 21: "淡墨", 22: "淡墨",
    23: "石绿", 24: "石绿", 25: "淡墨", 26: "淡墨", 27: "淡墨", 28: "淡墨", 29: "淡墨",
    30: "赭石", 31: "赭石", 32: "赭石", 33: "石青",
}
QIN = 17

out = np.zeros((H, W, 3), np.float32)
for r, pig in FAMILY.items():
    sel = rid == r
    if not sel.any():
        continue
    wash = PAPER * .62 + PIG[pig] * .38
    out[sel] = (wash * (.90 + .20 * relief[sel][..., None]))[None, :, :].reshape(-1, 3)[sel] if False else \
        wash[None, None, :] * (.90 + .20 * relief[sel][..., None])

sea = (rid == 0) | (rid == 1)
out[sea] = PAPER * .74 + PIG["海水"] * .26

sea = (rid == 0) | (rid == 1)
# 墨线只作用于陆地：海是"淡"，不能被当成墨压黑
k = (inkness * (~sea))[..., None]
out = out * (1 - k) + INK[None, None, :] * k
# 海：用原图明暗做水波起伏，但不压黑
waves = np.clip((lum[sea] - .16) / .22, 0, 1)[..., None]
out[sea] = out[sea] * (.93 + .12 * waves) + PAPER[None, None, :] * .10 * waves
out = out + highlight[..., None] * (PAPER - out) * .50
inkmap = np.clip(out, 0, 1)
Image.fromarray((inkmap * 255).astype(np.uint8)).save(TMP + r"\map-ink-v3.png")

# ── 屏幕模拟：1851x1231，左栏折叠 80 / 地图 / 右栏 240，顶栏42 底栏44 ──
VW, VH = 1851, 1231
TOP, NAV, LEF, RIG = 42, 44, 80, 240
BG = (0.945, 0.925, 0.871)
PANEL = (0.937, 0.914, 0.855)
LINE = (0.769, 0.749, 0.702)
INKC = (0.169, 0.165, 0.157)
DIMF = (0.431, 0.420, 0.388)
RED = (0.761, 0.231, 0.133)

screen = Image.new("RGB", (VW, VH), tuple(int(c * 255) for c in BG))
d = ImageDraw.Draw(screen)


def px(c):
    return tuple(int(v * 255) for v in c)


# 顶栏
d.rectangle([0, 0, VW, TOP], fill=px((0.961, 0.945, 0.906)))
d.line([0, TOP, VW, TOP], fill=px(LINE))
d.text((14, 14), "群雄争霸", fill=px(INKC))
d.text((120, 15), "战国 · 秦 · 孝公元年 春", fill=px(DIMF))
for i, (n, v) in enumerate([("银", "480"), ("石", "400"), ("兵", "24"), ("望", "60")]):
    x = 330 + i * 120
    d.ellipse([x, 14, x + 16, 30], outline=px(LINE))
    d.text((x + 24, 15), v, fill=px(INKC))
# 右栏
d.rectangle([VW - RIG, TOP, VW, VH - NAV], fill=px(PANEL))
d.line([VW - RIG, TOP, VW - RIG, VH - NAV], fill=px(LINE))
for i, t in enumerate(["朝廷动向", "边境军情", "宫廷风闻"]):
    y = TOP + 14 + i * 210
    d.rectangle([VW - RIG + 12, y, VW - RIG + 18, y + 6], fill=px(RED))
    d.text((VW - RIG + 26, y), t, fill=px(INKC))
# 底栏
d.rectangle([0, VH - NAV, VW, VH], fill=px((0.925, 0.902, 0.855)))
d.line([0, VH - NAV, VW, VH - NAV], fill=px(LINE))
for i, t in enumerate(["大朝会", "官员", "国政", "招掘", "邦交", "军备", "庶务", "关市"]):
    x = 16 + i * 108
    on = i == 0
    d.rectangle([x, VH - NAV + 9, x + 96, VH - 11],
                fill=px((0.937, 0.914, 0.855)) if not on else px((0.20, 0.196, 0.188)),
                outline=px(LINE) if not on else px((0.30, 0.29, 0.28)))
    d.text((x + 12, VH - NAV + 15), t, fill=px(INKC) if not on else px((0.945, .925, .871)))

# 地图装裱（双墨线，仿 game-shell.html:1827）
mx0, my0 = LEF, TOP
mx1, my1 = VW - RIG, VH - NAV
for wdt, col in ((4, (0.302, 0.294, 0.278)), (7, (0.545, 0.522, 0.478))):
    d.rectangle([mx0 - wdt, my0 - wdt, mx1 + wdt, my1 + wdt], fill=px(col))
d.rectangle([mx0 - 1, my0 - 1, mx1 + 1, my1 + 1], fill=px(BG))

mimg = Image.fromarray((inkmap * 255).astype(np.uint8))
inner_w, inner_h = mx1 - mx0, my1 - my0
scale = min(inner_w / W, inner_h / H)
fw, fh = int(W * scale), int(H * scale)
mimg = mimg.resize((fw, fh), Image.LANCZOS)
offx = mx0 + (inner_w - fw) // 2
offy = my0 + (inner_h - fh) // 2
screen.paste(mimg, (offx, offy))
# 留白衬底：与海水同调
d.rectangle([mx0, my0, mx1, my1], outline=px(LINE))
screen.save(TMP + r"\screen-mock.png")
print("saved", TMP + r"\map-ink-v3.png", "and", TMP + r"\screen-mock.png")
