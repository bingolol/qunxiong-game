"""参数扫描：找出「山体退后、文字不糊」的组合
在 v1 逻辑上只动两个量：ink 强度 与 highlight 提亮幅度
不写生产图，只出扫描对照。
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
SRC = ROOT / "qunxiong-main-ui.design" / "assets" / "无错.png"
MASK = ROOT / "mask.png"
TMP = Path(r"C:\Users\Administrator\AppData\Local\Temp\opencode")
CARTOUCHE = (16, 15, 88, 248)
PIG = {"石青": (.318, .478, .549), "石绿": (.435, .545, .443),
       "赭石": (.671, .463, .337), "藤黄": (.780, .678, .392),
       "淡墨": (.647, .627, .588), "朱砂": (.690, .271, .196),
       "海水": (.596, .702, .737)}
PAPER = np.array((.929, .906, .843), np.float32)
INK = np.array((.114, .110, .102), np.float32)
MOAN = np.array((.404, .396, .376), np.float32)
FAMILY = {1: "淡墨", 2: "淡墨", 3: "淡墨", 4: "淡墨", 5: "淡墨", 6: "淡墨", 7: "淡墨",
          8: "淡墨", 9: "石青", 10: "藤黄", 11: "藤黄", 12: "藤黄", 13: "石绿",
          14: "石绿", 15: "石绿", 16: "石绿", 17: "朱砂", 18: "藤黄", 19: "藤黄",
          20: "赭石", 21: "淡墨", 22: "淡墨", 23: "石绿", 24: "石绿", 25: "淡墨",
          26: "淡墨", 27: "淡墨", 28: "淡墨", 29: "淡墨", 30: "赭石", 31: "赭石",
          32: "赭石", 33: "石青"}


def block_mean(a, k=24):
    h, w = a.shape
    h2, w2 = h // k * k, w // k * k
    b = a[:h2, :w2].reshape(h2 // k, k, w2 // k, k).mean(axis=(1, 3))
    o = np.empty((h, w), np.float32)
    o[:h2, :w2] = np.repeat(np.repeat(b, k, 0), k, 1)
    o[h2:, :w2] = np.repeat(np.repeat(b[-1], k)[:w2][None, :], h - h2, 0)
    o[:, w2:] = o[:, w2 - 1:w2]
    return o


def block_std(a, k=16):
    return block_mean(a * 0 + a, k) * 0 + _std(a, k)


def _std(a, k=16):
    h, w = a.shape
    h2, w2 = h // k * k, w // k * k
    bb = a[:h2, :w2].reshape(h2 // k, k, w2 // k, k)
    r = bb.std(axis=(1, 3))
    o = np.empty((h, w), np.float32)
    o[:h2, :w2] = np.repeat(np.repeat(r, k, 0), k, 1)
    o[h2:, :w2] = np.repeat(np.repeat(r[-1], k)[:w2][None, :], h - h2, 0)
    o[:, w2:] = o[:, w2 - 1:w2]
    return o


def render(ink_k, sea_lift, damp):
    base = np.array(Image.open(SRC).convert("RGB")).astype(np.float32) / 255
    rid = np.array(Image.open(MASK))[:, :, 0]
    h, w = rid.shape
    lum = base[:, :, 0] * .2126 + base[:, :, 1] * .7152 + base[:, :, 2] * .0722
    relief = np.clip((lum - .30) / .62, 0, 1)
    hi = np.clip((lum - .80) / .20, 0, 1)
    dev = lum - block_mean(lum, 24)
    tex = _std(lum, 16)                       # 纹理度
    sea = (rid == 0) | (rid == 1)
    ink_dark = (~sea) & (dev < -.16)
    ink_light = sea & (dev > .14)

    # 纹理越强 -> 墨越淡（山体退后）；文字/国界在低纹理区不受影响
    w_mul = 1.0 - damp * np.clip((tex - .18) / .18, 0, 1)
    ink_dark = ink_dark & (w_mul > .25)

    x0, y0, x1, y1 = CARTOUCHE
    ink_dark[y0:y1, x0:x1] = False
    ink_light[y0:y1, x0:x1] = False
    bp = base[y0:y1, x0:x1]
    seal = np.zeros((h, w), bool)
    seal[y0:y1, x0:x1] = (((bp[:, :, 0] - bp[:, :, 1]) * (1 - bp[:, :, 2]) > .18)
                          & (bp[:, :, 0] > .30))

    out = np.zeros((h, w, 3), np.float32)
    for r_, pig in FAMILY.items():
        s = rid == r_
        if not s.any():
            continue
        wash = PAPER * .62 + np.array(PIG[pig], np.float32) * .38
        out[s] = wash * (.90 + .20 * relief[s])[:, None]
    out[sea] = PAPER * .74 + np.array(PIG["海水"], np.float32) * .26
    out[sea] = out[sea] + (PAPER[None, :] * .09
                           * np.clip((lum[sea] - .18) / .20, 0, 1)[:, None])
    pl = lum[y0:y1, x0:x1]
    patch = out[y0:y1, x0:x1].copy()
    patch[pl > .45] = INK
    patch[pl <= .45] = PAPER
    out[y0:y1, x0:x1] = patch
    out[y0:y0 + 2, x0:x1] = MOAN
    out[y1 - 2:y1, x0:x1] = MOAN
    out[y0:y1, x0:x0 + 2] = MOAN
    out[y0:y1, x1 - 2:x1] = MOAN

    for m, col, s in ((ink_dark, INK, ink_k), (ink_light, INK, ink_k)):
        kk = (m.astype(np.float32) * s)[..., None]
        out = out * (1 - kk) + col[None, None, :] * kk
    out[seal] = np.array(PIG["朱砂"], np.float32)
    out = out + hi[..., None] * (PAPER - out) * sea_lift
    return np.clip(out, 0, 1)


CASES = [(0.92, 0.50, 0.00, "v1 现行"),
         (0.92, 0.26, 0.55, "A 墨淡+光收"),
         (0.86, 0.20, 0.70, "B 更保守"),
         (0.80, 0.14, 0.85, "C 最克制")]

REG = [("北方雪山", 0, 0, 620, 300), ("西南山地", 0, 560, 700, 990),
       ("秦+晋(文字)", 430, 300, 900, 620)]
rows = []
for ik, sl, dp, label in CASES:
    img = render(ik, sl, dp)
    panels = []
    for nm, x0, y0, x1, y1 in REG:
        c = (np.clip(img[y0:y1, x0:x1], 0, 1) * 255).round().astype(np.uint8)
        z = 1.1
        panels.append(np.array(Image.fromarray(c).resize(
            (int((x1 - x0) * z), int((y1 - y0) * z)), Image.LANCZOS)))
    w = sum(p.shape[1] for p in panels)
    row = np.full((max(p.shape[0] for p in panels) + 26, w, 3), 250, np.uint8)
    x = 0
    for p, (nm, *_ ) in zip(panels, REG):
        row[26:26 + p.shape[0], x:x + p.shape[1]] = p
        ImageDraw.Draw(Image.fromarray(row)).text((x + 6, 7), nm, fill=(170, 40, 40))
        x += p.shape[1]
    d = ImageDraw.Draw(Image.fromarray(row))
    d.rectangle([6, 7, 13, 21], fill=(30, 30, 120))
    d.text((18, 7), label, fill=(30, 30, 120))
    rows.append(row)

H = sum(r.shape[0] for r in rows) + 8 * (len(rows) - 1)
sheet = np.full((H, max(r.shape[1] for r in rows), 3), 250, np.uint8)
y = 0
for r in rows:
    sheet[y:y + r.shape[0], :r.shape[1]] = r
    y += r.shape[0] + 8
Image.fromarray(sheet).save(TMP / "sweep.png")
print("saved", TMP / "sweep.png", sheet.shape)
