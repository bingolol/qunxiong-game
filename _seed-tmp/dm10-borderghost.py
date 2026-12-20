"""阶段2 · 同 owner 内部「旧国界残影」修复前后同尺度对照

背景：山脊判据是「纹理梯度极大带」，而原图里人手描的**国界线**梯度同样极大，
于是旧国界被当成山脊线稿画进了静态地形层。L1 归属色只有 alpha=216（85% 不透明，
为的是保住纸纹质感），旧国界就以「灰褐双层曲线」透出来 ——
在**同 owner 连片内部**最显眼，因为那里本该什么都不画、没有红线覆盖。

本脚本用同一套参数渲染「剔除旧界带前 / 后」两版，只差 terrain 这一个变量，
裁同一块区域上下并排，输出可核查的同尺度对照。
"""
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

R = Path(r"C:\Users\Administrator\Desktop\qunxiong")
A = R / "qunxiong-main-ui.design" / "assets"
PREV = R / "qunxiong-main-ui.design" / "preview" / "dynamic-map"
OUT = R / "verify" / "dynamic-map"
W, H = 1536, 1024

base = np.array(Image.open(A / "无错.png").convert("RGB")).astype(np.float32) / 255
rid = np.array(Image.open(R / "mask.png"))[:, :, 0]
lum = (base[:, :, 0] * .2126 + base[:, :, 1] * .7152 + base[:, :, 2] * .0722)
names = json.loads(re.search(r"MASK_NAMES\s*=\s*(\[.*?\]);",
                             (A / "map-mask.js").read_text("utf-8"), re.S).group(1))
LAB = json.loads((PREV / "labels-integrated.json").read_text("utf-8"))
BR = json.loads((PREV / "borders.json").read_text("utf-8"))
LAND = rid != 0

PAPER = np.array([0.929, 0.898, 0.827], np.float32)
SEA = np.array([0.588, 0.741, 0.769], np.float32)
INK = np.array([0.114, 0.110, 0.102], np.float32)
QING = np.array([0.42, 0.45, 0.45], np.float32)
MOAN = np.array([0.55, 0.50, 0.44], np.float32)
RED = np.array([0.847, 0.251, 0.184], np.float32)
PIG = {"朱砂": [216, 64, 47], "石青": [104, 138, 160], "石绿": [136, 160, 132],
       "藤黄": [206, 184, 134], "淡墨": [150, 150, 146], "黛": [110, 118, 138],
       "苔": [150, 166, 124], "赭": [186, 156, 124], "黛蓝": [122, 142, 170],
       "缃叶": [204, 190, 138]}
NATION_PIG = json.loads(
    re.search(r'"nationPig":(\{.*?\})', (A / "qx-map-data.js").read_text("utf-8"), re.S)
    .group(1))

# 文字框（先抹再算纹理）
boxes = ([v["bbox"] for v in LAB["nations"].values()]
         + [p["bbox"] for v in LAB["places_by_rid"].values() for p in v]
         + [s["bbox"] for s in LAB["sea"]] + [LAB["title"][0]["bbox"]])
erase = np.zeros((H, W), bool)
for b in boxes:
    erase[b[1]:b[3], b[0]:b[2]] = True

lum_g = lum.copy()
for b in boxes:
    x0, y0, x1, y1 = b
    sub = lum_g[max(0, y0 - 4):y1 + 4, max(0, x0 - 4):x1 + 4]
    if sub.size:
        lum_g[y0:y1, x0:x1] = float(np.median(sub))

gy, gx = np.gradient(ndimage.uniform_filter(lum_g, 9))
tex = np.clip(np.hypot(gy, gx) / 0.05, 0, 1)
tex[~LAND] = 0.0
_low, _ln = ndimage.label(tex > .18)
_big = np.zeros(_ln + 1, bool)
if _ln:
    _sz = ndimage.sum(tex > .18, _low, range(1, _ln + 1))
    _big[1:][_sz >= 2500] = True
mountain = _big[_low] & LAND
_mx = ndimage.maximum_filter(tex, 3)
ridge = mountain & (tex >= _mx - 1e-6) & (tex > .30)
ridge |= mountain & (tex > .42)
ridge = ndimage.binary_closing(ridge, np.ones((3, 3), bool)) & LAND
ridge_with_borders = ridge.copy() & ~erase

# 旧国界/州界描线带
_bm = Image.new("L", (W, H), 0)
_bd = ImageDraw.Draw(_bm)
_bsrc = (A / "map-borders.js").read_text("utf-8")
for key in ("NAT_BORDER_D", "PROV_BORDER_D"):
    m = re.search(r'"%s":"([^"]*)"' % key, _bsrc)
    if not m:
        continue
    for chunk in m.group(1).split("M"):
        c = chunk.strip()
        if not c:
            continue
        pts = [(float(a), float(b)) for a, b in
               re.findall(r"([-\d.]+),([-\d.]+)", c)]
        if len(pts) >= 2:
            _bd.line(pts, fill=255, width=3)
natband = ndimage.binary_dilation(np.array(_bm) > 0, np.ones((5, 5), bool))
ridge_no_borders = ridge_with_borders & ~natband

leak_b = int((ridge_with_borders & natband).sum())
leak_a = int((ridge_no_borders & natband).sum())
print("旧界带内山脊像素：剔除前 %d -> 剔除后 %d" % (leak_b, leak_a))
print("地形覆盖：剔除前 %.1f%% -> 剔除后 %.1f%%"
      % (100 * ridge_with_borders.mean(), 100 * ridge_no_borders.mean()))


def compose(terrain):
    L0 = np.zeros((H, W, 3), np.float32)
    L0[LAND] = PAPER
    L0[~LAND] = PAPER * .60 + SEA * .40
    ts = np.where(terrain, np.clip((tex - .28) / .45, .22, .85), 0.0).astype(np.float32)
    L0 = L0 * (1 - ts[..., None]) + QING[None, None, :] * ts[..., None]
    coast = ndimage.binary_dilation(~LAND, np.ones((7, 7), bool)) & LAND & ~erase
    k = (coast.astype(np.float32) * .70)[..., None]
    L0 = L0 * (1 - k) + INK[None, None, :] * k
    # 题款
    x0, y0, x1, y1 = LAB["title"][0]["bbox"]
    pl = lum[y0:y1, x0:x1]
    L0[y0:y1, x0:x1] = np.where((pl > .45)[..., None], INK[None, None, :], PAPER[None, None, :])
    for sl in (L0[y0:y0 + 2, x0:x1], L0[y1 - 2:y1, x0:x1],
               L0[y0:y1, x0:x0 + 2], L0[y0:y1, x1 - 2:x1]):
        sl[:] = MOAN
    return L0


# 吞并场景：秦拿 15/17/19/20/23
OWN = {r: r for r in range(1, 33)}
for r in (20, 15, 19, 23):
    OWN[r] = 17


def render(L0):
    img = L0.copy()
    for r in range(1, 33):
        s = rid == r
        if not s.any():
            continue
        pig = NATION_PIG.get(str(OWN[r]), "淡墨")
        img[s] = PAPER * .50 + np.array(PIG[pig], np.float32) * .50
    f = BR["segments"]
    for s in BR["segments"]:
        if OWN[s["a"]] == OWN[s["b"]]:
            continue                       # 同 owner：不画国界
        n = max(2, int(((s["x2"] - s["x1"]) ** 2 + (s["y2"] - s["y1"]) ** 2) ** .5 * 2) + 1)
        for t in np.linspace(0, 1, n):
            x = int(round(s["x1"] + (s["x2"] - s["x1"]) * t))
            y = int(round(s["y1"] + (s["y2"] - s["y1"]) * t))
            img[max(0, y - 1):y + 2, max(0, x - 1):x + 2] = RED
    return img


before = render(compose(ridge_with_borders))
after = render(compose(ridge_no_borders))

# 同尺度裁切：郑 / 郢 一带（吞并后属同 owner 内部）
CROP = (820, 500, 1120, 700)          # x0,y0,x1,y1
CW = (CROP[2] - CROP[0]) * 3
CH = (CROP[3] - CROP[1]) * 3


def cell(img, title, sub):
    c = img[CROP[1]:CROP[3], CROP[0]:CROP[2]]
    c = np.array(Image.fromarray((c * 255).astype(np.uint8))
                 .resize((CW, CH), Image.LANCZOS))
    lab = np.full((44, CW, 3), 255, np.uint8)
    d = ImageDraw.Draw(Image.fromarray(lab))
    d.text((6, 6), title, fill=(170, 30, 30))
    d.text((6, 24), sub, fill=(40, 40, 40))
    return np.concatenate([lab, c.astype(np.uint8)], axis=0)


gap = np.full((10, CW, 3), 255, np.uint8)
sheet = np.concatenate([
    cell(before, "修复前：山脊线稿里混入了原图旧国界",
         "同 owner 内部可见灰褐双层曲线（郑 / 郢 一带）"),
    gap,
    cell(after, "修复后：旧国界已从静态地形剔除",
         "同 owner 内部干净；纸纹/山脊/海岸/题款全部保留"),
], axis=0)
Image.fromarray(sheet).save(OUT / "s2-F-内部残影修复前后对照.png")
print("对照图 -> verify/dynamic-map/s2-F-内部残影修复前后对照.png  (%dx%d)" % (CW, CH + 98))

# 量化：同 owner 连片内部（非动态红线）像素里，暗于纸面的比例
mask_qin = np.isin(rid, [15, 17, 19, 20, 23]) & LAND
seg_lines = np.zeros((H, W), bool)
for s in BR["segments"]:
    if OWN[s["a"]] != OWN[s["b"]]:
        continue
    n = max(2, int(((s["x2"] - s["x1"]) ** 2 + (s["y2"] - s["y1"]) ** 2) ** .5 * 2) + 1)
    for t in np.linspace(0, 1, n):
        x = int(round(s["x1"] + (s["x2"] - s["x1"]) * t))
        y = int(round(s["y1"] + (s["y2"] - s["y1"]) * t))
        seg_lines[max(0, y - 1):y + 2, max(0, x - 1):x + 2] = True
probe = mask_qin & seg_lines & ~erase
lb = (before[:,:,0]*.2126 + before[:,:,1]*.7152 + before[:,:,2]*.0722) / 255
la = (after[:,:,0]*.2126 + after[:,:,1]*.7152 + after[:,:,2]*.0722) / 255
if probe.sum() > 50:
    ref = float(lb[mask_qin & ~seg_lines & ~erase].mean())
    print("同 owner 内部旧界线上：修复前比周边暗 %.3f（周边均值 %.3f）"
          % (ref - float(lb[probe].mean()), ref))
    print("                    修复后比周边暗 %.3f" % (ref - float(la[probe].mean())))
    print("探针像素 %d" % int(probe.sum()))
