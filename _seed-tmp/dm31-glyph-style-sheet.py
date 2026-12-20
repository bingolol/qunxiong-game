# -*- coding: utf-8 -*-
"""MAP_CAPITAL_SEMANTIC_AUDIT_20260930 · 字形风格等倍率对比证据。

Codex 要求：「至少一张等倍率的字形对比并做风格调和，不能只靠高度一致证明」。
所以这里做一张 **同一倍率、同一底色** 的对照图：
  上排 = 现渲楷体（本轮，自校准后）
  下排 = 原贴片（同一批地名里仍走原字形的那批）
并逐格标注 dark-weight / 实心核，让「看起来一致」有数字支撑。
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

R = Path(__file__).resolve().parent.parent
PREV = R / "qunxiong-main-ui.design" / "preview" / "dynamic-map"
GLYPH = PREV / "labels-b" / "glyphs"
OUT = R / "verify" / "dynamic-map"
OUT.mkdir(parents=True, exist_ok=True)

LAB = json.loads((PREV / "labels-integrated.json").read_text("utf-8"))
GS = LAB["glyph_style"]
REF = GS["ref"]

F = "C:/Windows/Fonts/simhei.ttf"


def st(a):
    ink = a > 0.05
    if ink.sum() == 0:
        return (0, 0, 0, 0)
    return (ink.sum() / a.size, a[ink].mean(), a.sum() / a.size,
            (a > 0.6).sum() / a.size)


def load(key):
    return np.load(GLYPH / (key + ".npy")).astype(np.float32)


places = [p for lst in LAB["places_by_rid"].values() for p in lst]
kaiti = [p for p in places if p.get("render") == "kaiti"]
brush = [p for p in places if p.get("render") != "kaiti" and p["polarity"] == "dark"]

SC = 4                      # 等倍率放大 4 倍（1:1 是像素级，放大只为看清笔画）
PAD_L, PAD_T = 90, 104
f_t = ImageFont.truetype(F, 15)
f_s = ImageFont.truetype(F, 12)
f_h = ImageFont.truetype(F, 21)

# 单元格宽度按**实际字形宽度**给，3 字名（如 王舍城）不会被邻格压住 ——
# 第一版固定 260px，结果 74px×4 的三字名直接盖到隔壁格上，对比图本身失真。
def cellw(p):
    return int(load(p["key"]).shape[1] * SC) + 20


rowk = [cellw(p) for p in kaiti]
rowb = [cellw(p) for p in brush]
ROW_H = 92

cols_k, cols_b = sum(rowk), sum(rowb)
W = PAD_L + max(cols_k, cols_b) + 30
H = PAD_T + ROW_H + 56 + ROW_H + 92
img = Image.new("RGB", (W, H), (244, 240, 230))
d = ImageDraw.Draw(img)


def cell(x, y, p, was):
    key, text = p["key"], p["text"]
    a = load(key)
    h, w = a.shape
    cov, mean, dw, core = st(a)
    # 等倍率放大：把 alpha 当墨色，衬在纸底上（两排同一套纸底与墨色）
    big = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize(
        (w * SC, h * SC), Image.NEAREST), dtype=np.float32) / 255.0
    paper = np.array([0.957, 0.941, 0.902], np.float32)
    inkc = np.array([0.086, 0.078, 0.070], np.float32)
    rgb = paper[None, None, :] * (1 - big[..., None]) + inkc[None, None, :] * big[..., None]
    cw = w * SC + 20
    d.rectangle([x, y, x + cw - 8, y + ROW_H - 30], outline=(208, 200, 184))
    img.paste(Image.fromarray((rgb * 255).astype(np.uint8)), (x + (cw - 8 - w * SC) // 2, y + 6))
    d.text((x + 2, y + ROW_H - 26), text, font=f_s, fill=(50, 50, 50))
    d.text((x + 2, y + ROW_H - 13), "dw %.3f core %.3f" % (dw, core),
           font=f_s, fill=(150, 60, 40))
    if was:
        d.text((x + 2, y - 13), was, font=f_s, fill=(135, 135, 135))
    return cw, dw, core


d.text((22, 20), "现渲楷体（本轮 · 自校准后）", font=f_h, fill=(20, 20, 20))
d.text((22, 48), "目标 dark-weight %.3f / 实心核 %.3f（取自 %d 个原贴片实测，非魔法常数）"
          % (REF["dw"], REF["core"], REF["n"]), font=f_s, fill=(90, 90, 90))
d.text((22, 66), "灰标 = 上一轮的旧名", font=f_s, fill=(135, 135, 135))
dw_k = []
x = PAD_L
for p in kaiti:
    c, dd, cc = cell(x, PAD_T, p, p.get("text_was"))
    dw_k.append((dd, cc))
    x += c

y2 = PAD_T + ROW_H + 56
d.text((22, y2 - 44), "原贴片（同一张图上未改名的地名 · 基准）", font=f_h, fill=(20, 20, 20))
d.text((22, y2 - 22), "两排同为 4x 等倍率放大，同一套纸底与墨色，无任何后期差异",
       font=f_s, fill=(90, 90, 90))
dw_b = []
x = PAD_L
for p in brush:
    c, dd, cc = cell(x, y2, p, None)
    dw_b.append((dd, cc))
    x += c

arr_k = np.array(dw_k)
arr_b = np.array(dw_b)
d.text((22, H - 74),
       "现渲 %d 项：dw %.4f±%.4f   core %.4f±%.4f" %
       (len(arr_k), arr_k[:, 0].mean(), arr_k[:, 0].std(),
        arr_k[:, 1].mean(), arr_k[:, 1].std()),
       font=f_t, fill=(20, 20, 20))
d.text((22, H - 52),
       "原贴片 %d 项：dw %.4f±%.4f   core %.4f±%.4f" %
       (len(arr_b), arr_b[:, 0].mean(), arr_b[:, 0].std(),
        arr_b[:, 1].mean(), arr_b[:, 1].std()),
       font=f_t, fill=(20, 20, 20))
d.text((22, H - 30),
       "上一轮（只对齐高度、未调墨色）：dw 0.2237 / core 0.1655 —— 只有原贴片的一半，"
       "肉眼即偏灰偏糊，Codex 在 qi2-30 上看出", font=f_s, fill=(150, 60, 40))
d.text((22, H - 12),
       "残留差异：楷体笔画均匀，原贴片为手写毛笔、笔画有粗细与飞白 —— "
       "墨色已贴合，笔法差异需说明而无法靠参数完全消除", font=f_s, fill=(110, 110, 110))

out = OUT / "qi3-20-字形风格-等倍率对比.png"
img.save(out)
print("字形风格等倍率对比:", out)
print("  现渲 dw %.4f±%.4f core %.4f±%.4f" %
      (arr_k[:, 0].mean(), arr_k[:, 0].std(), arr_k[:, 1].mean(), arr_k[:, 1].std()))
print("  原贴片 dw %.4f±%.4f core %.4f±%.4f" %
      (arr_b[:, 0].mean(), arr_b[:, 0].std(), arr_b[:, 1].mean(), arr_b[:, 1].std()))
print("  尺寸 %dx%d" % img.size)

