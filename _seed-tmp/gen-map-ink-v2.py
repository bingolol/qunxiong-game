"""舆图重彩 v2 —— 细调预览（克制版 / 辨识增强版）

在 v1（gen-map-ink.py，方向已认可）基础上做小幅可对比优化，不推倒重画。
输入  无错.png + mask.png
输出  舆图-绢本-克制.png / 舆图-绢本-辨识.png

不覆盖 舆图-绢本.png / 无错.png / mask.png / 地图边界数据 / game-shell.html
坐标 1536x1024，地名·题款·疆界与 v1 一致（同一套墨线检测，只改强度）

本轮四点
① 海域名：原图白字压在变淡的海上，笔画偏细 -> 海域名墨区做 1px 膨胀，抗锯齿边缘不残留
② 山岳抢信息：山脊被当墨线压黑 + 高光提成纸，成黑白噪点
   改法：按「局部纹理度」衰减墨色强度。山脊高频 -> 墨淡；国界与地名笔画粗、周围平坦 -> 墨足
③ 相邻同色难辨：同族内加极小明度错位（tone）
④ 秦的焦点：加强朱砂掺量，同时与赭石族拉开

注：曾试过按笔画粗细分「浓墨/淡墨」两档，失败——中文字笔画仅 2-4px，
形态学开运算会把字整个擦掉，只剩零星墨块。改用纹理度衰减。
"""
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
SRC = ROOT / "qunxiong-main-ui.design" / "assets" / "无错.png"
MASK = ROOT / "mask.png"
OUT = ROOT / "qunxiong-main-ui.design" / "assets"

QIN = 17
CARTOUCHE = (16, 15, 88, 248)

PIG = {
    "石青": (0.318, 0.478, 0.549),
    "石绿": (0.435, 0.545, 0.443),
    "赭石": (0.671, 0.463, 0.337),
    "藤黄": (0.780, 0.678, 0.392),
    "淡墨": (0.647, 0.627, 0.588),
    "朱砂": (0.690, 0.271, 0.196),
    "海水": (0.596, 0.702, 0.737),
}
PAPER = np.array((0.929, 0.906, 0.843), np.float32)
INK = np.array((0.114, 0.110, 0.102), np.float32)
MOAN = np.array((0.404, 0.396, 0.376), np.float32)

FAMILY = {
    1: "淡墨",
    2: "淡墨", 3: "淡墨", 4: "淡墨", 5: "淡墨", 6: "淡墨", 7: "淡墨", 8: "淡墨",
    9: "石青",
    10: "藤黄", 11: "藤黄", 12: "藤黄",
    13: "石绿", 14: "石绿", 15: "石绿",
    16: "石绿", 17: "朱砂",
    18: "藤黄", 19: "藤黄",
    20: "赭石",
    21: "淡墨", 22: "淡墨",
    23: "石绿", 24: "石绿",
    25: "淡墨", 26: "淡墨", 27: "淡墨", 28: "淡墨", 29: "淡墨",
    30: "赭石", 31: "赭石", 32: "赭石",
    33: "石青",
}

VARIANTS = {
    # 克制：山体退后但留得住皴味，同族错位极轻，秦稍实
    "克制": dict(ink_k=0.92, sea_lift=0.26, damp=0.55, qin_mix=0.46, sea_grow=1,
                 tone={11: 1.050, 12: 0.955, 18: 1.026, 19: 0.966,
                       13: 1.044, 16: 0.960, 23: 1.030, 24: 0.964,
                       31: 1.036, 32: 0.968, 30: 1.022,
                       2: 0.970, 4: 0.979, 5: 0.987, 6: 0.994, 7: 1.005, 8: 1.012,
                       21: 0.974, 22: 0.983, 25: 0.991, 26: 0.998, 27: 1.005, 28: 1.010, 29: 0.982}),
    # 辨识：山体几乎化为纸面淡影，同族错位加大，秦明显跳出来
    "辨识": dict(ink_k=0.84, sea_lift=0.16, damp=0.80, qin_mix=0.56, sea_grow=2,
                 tone={11: 1.072, 12: 0.932, 18: 1.045, 19: 0.946,
                       13: 1.066, 16: 0.938, 23: 1.048, 24: 0.946,
                       31: 1.056, 32: 0.948, 30: 1.034,
                       2: 0.956, 4: 0.971, 5: 0.983, 6: 0.992, 7: 1.008, 8: 1.020,
                       21: 0.962, 22: 0.977, 25: 0.987, 26: 0.996, 27: 1.010, 28: 1.020, 29: 0.974}),
}


def block(a, k, fn):
    h, w = a.shape
    h2, w2 = h // k * k, w // k * k
    bb = a[:h2, :w2].reshape(h2 // k, k, w2 // k, k)
    r = fn(bb, axis=(1, 3))
    o = np.empty((h, w), np.float32)
    o[:h2, :w2] = np.repeat(np.repeat(r, k, 0), k, 1)
    o[h2:, :w2] = np.repeat(np.repeat(r[-1], k)[:w2][None, :], h - h2, 0)
    o[:, w2:] = o[:, w2 - 1:w2]
    return o


def disk(r):
    y, x = np.ogrid[-r:r + 1, -r:r + 1]
    return (x * x + y * y) <= r * r


def build(name):
    p = VARIANTS[name]
    base = np.array(Image.open(SRC).convert("RGB")).astype(np.float32) / 255.0
    rid = np.array(Image.open(MASK))[:, :, 0]
    h, w = rid.shape

    lum = base[:, :, 0] * .2126 + base[:, :, 1] * .7152 + base[:, :, 2] * .0722
    relief = np.clip((lum - .30) / .62, 0, 1)
    highlight = np.clip((lum - .80) / .20, 0, 1)
    dev = lum - block(lum, 24, np.mean)
    tex = block(lum, 16, np.std)                 # 纹理度：山脊高频、地名平坦
    sea = (rid == 0) | (rid == 1)

    ink_dark = (~sea) & (dev < -.16)
    ink_light = sea & (dev > .14)

    # ② 纹理越强墨越淡；保留下限，避免山体完全不落墨
    keep = 1.0 - p["damp"] * np.clip((tex - .18) / .18, 0, 1)
    ink_dark &= keep > .25

    # ① 海域名加粗：只动海域名，不碰陆上任何笔画
    if p["sea_grow"] > 0:
        ink_light = ndimage.binary_dilation(ink_light, structure=disk(p["sea_grow"]))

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
        if r_ == QIN:
            wash = (PAPER * (1 - p["qin_mix"])
                    + np.array(PIG["朱砂"], np.float32) * p["qin_mix"])
        else:
            wash = PAPER * .62 + np.array(PIG[pig], np.float32) * .38
        wash = np.clip(wash * p["tone"].get(r_, 1.0), 0, 1)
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

    for m in (ink_dark, ink_light):
        k = (m.astype(np.float32) * p["ink_k"])[..., None]
        out = out * (1 - k) + INK[None, None, :] * k
    out[seal] = np.array(PIG["朱砂"], np.float32)
    out = out + highlight[..., None] * (PAPER - out) * p["sea_lift"]
    return np.clip(out, 0, 1), rid


def main():
    names = json.loads(re.search(
        r"MASK_NAMES\s*=\s*(\[.*?\]);",
        (OUT / "map-mask.js").read_text("utf-8"), re.S).group(1))
    import colorsys
    for nm in ("克制", "辨识"):
        out, rid = build(nm)
        path = OUT / f"舆图-绢本-{nm}.png"
        Image.fromarray((out * 255).round().astype(np.uint8)).save(path)
        px = (out[::4, ::4] * 255).astype(np.uint8).reshape(-1, 3)
        s = sorted(colorsys.rgb_to_hsv(a / 255, c / 255, d / 255)[1] for a, c, d in px)
        red = (out[:, :, 0] - out[:, :, 1]) * (1 - out[:, :, 2])
        q = rid == QIN
        oth = sorted(((red[rid == r_].mean(), names[r_]) for r_ in range(2, 34)
                      if (rid == r_).sum() > 3000 and r_ != QIN), reverse=True)
        print(f"{nm}: {path.name}")
        print(f"   sat mean {sum(s)/len(s):.3f}   >0.35 {100*sum(1 for v in s if v>.35)/len(s):.1f}%")
        print(f"   秦 redness {red[q].mean():.3f}  次高 {oth[0][0]:.3f}({oth[0][1]})"
              f"  {red[q].mean()/oth[0][0]:.2f}x")


if __name__ == "__main__":
    main()
