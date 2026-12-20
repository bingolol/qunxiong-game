"""舆图重彩：绢本设色
输入  无错.png（1536x1024 彩色底图） + mask.png（R 通道 = rid）
输出  舆图-绢本.png

不动遮罩/命中/边界三层，只换底图。
rid 映射：rid N ↔ MASK_NAMES[N]（已用底图质心交叉验证：rid 17 = 秦 @ 咸阳）

用法：
    python gen-map-ink.py            # 生成
    python gen-map-ink.py --preview  # 同时输出到临时目录便于对比
"""
import argparse
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
SRC = ROOT / "qunxiong-main-ui.design" / "assets" / "无错.png"
MASK = ROOT / "mask.png"
DST = ROOT / "qunxiong-main-ui.design" / "assets" / "舆图-绢本.png"

QIN = 17
CARTOUCHE = (16, 15, 88, 248)   # x0, y0, x1, y1（题签「春秋争霸」黑底白字）

# ── 颜料：绢本淡彩，低彩度 ───────────────────────────────────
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


def block_mean(a, k=24):
    """块均值，作为「本地背景亮度」用于离群检测。"""
    h, w = a.shape
    h2, w2 = h // k * k, w // k * k
    b = a[:h2, :w2].reshape(h2 // k, k, w2 // k, k).mean(axis=(1, 3))
    out = np.empty((h, w), np.float32)
    out[:h2, :w2] = np.repeat(np.repeat(b, k, axis=0), k, axis=1)
    last = np.repeat(b[-1], k)[:w2]
    out[h2:, :w2] = np.repeat(last[None, :], h - h2, axis=0)
    out[:, w2:] = out[:, w2 - 1:w2]
    return out


def recolor():
    base = np.array(Image.open(SRC).convert("RGB")).astype(np.float32) / 255.0
    rid = np.array(Image.open(MASK))[:, :, 0]
    h, w = rid.shape

    lum = base[:, :, 0] * .2126 + base[:, :, 1] * .7152 + base[:, :, 2] * .0722
    relief = np.clip((lum - .30) / .62, 0, 1)
    highlight = np.clip((lum - .80) / .20, 0, 1)
    dev = lum - block_mean(lum, 24)
    sea = (rid == 0) | (rid == 1)

    # 墨线：陆上暗于本地均值（国界/山脊/地名）；海上亮于均值（白字海域名）
    ink_dark = (~sea) & (dev < -.16)
    ink_light = sea & (dev > .14)

    # ── 题签与印玺：限定在题签框内，绝不外溢 ──────────────────
    x0, y0, x1, y1 = CARTOUCHE
    in_box = np.zeros((h, w), bool)
    in_box[y0:y1, x0:x1] = True
    bp = base[y0:y1, x0:x1]
    pr, pg, pb = bp[:, :, 0], bp[:, :, 1], bp[:, :, 2]
    seal = np.zeros((h, w), bool)
    seal[y0:y1, x0:x1] = ((pr - pg) * (1 - pb) > .18) & (pr > .30)

    # ── 底色 ────────────────────────────────────────────────
    out = np.zeros((h, w, 3), np.float32)
    for r_, pig in FAMILY.items():
        sel = rid == r_
        if not sel.any():
            continue
        wash = PAPER * .62 + np.array(PIG[pig], np.float32) * .38
        out[sel] = wash * (.90 + .20 * relief[sel])[:, None]
    out[sea] = PAPER * .74 + np.array(PIG["海水"], np.float32) * .26
    out[sea] = out[sea] + (PAPER[None, :] * .09
                           * np.clip((lum[sea] - .18) / .20, 0, 1)[:, None])

    # ── 题签：黑底白字 → 纸面墨字 + 淡墨细框 ─────────────────
    patch = out[y0:y1, x0:x1].copy()
    pl = lum[y0:y1, x0:x1]
    patch[pl > .45] = INK                       # 原白字转墨
    patch[pl <= .45] = PAPER                     # 原黑底转纸
    out[y0:y1, x0:x1] = patch
    out[y0:y0 + 2, x0:x1] = MOAN
    out[y1 - 2:y1, x0:x1] = MOAN
    out[y0:y1, x0:x0 + 2] = MOAN
    out[y0:y1, x1 - 2:x1] = MOAN
    ink_dark[y0:y1, x0:x1] = False
    ink_light[y0:y1, x0:x1] = False

    # ── 墨线回压 ─────────────────────────────────────────────
    for m in (ink_dark, ink_light):
        k = (m.astype(np.float32) * .92)[..., None]
        out = out * (1 - k) + INK[None, None, :] * k
    out[seal] = np.array(PIG["朱砂"], np.float32)

    out = out + highlight[..., None] * (PAPER - out) * .50
    return np.clip(out, 0, 1), rid


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", action="store_true",
                    help="额外输出到临时目录，便于与原图并排对比")
    args = ap.parse_args()

    out, _ = recolor()
    Image.fromarray((out * 255).round().astype(np.uint8)).save(DST)
    print("saved", DST)

    if args.preview:
        import colorsys
        px = (out[::4, ::4] * 255).astype(np.uint8).reshape(-1, 3)
        s = sorted(colorsys.rgb_to_hsv(a / 255, c / 255, d / 255)[1]
                   for a, c, d in px)
        n = len(s)
        print("sat mean %.3f  p50 %.3f  p90 %.3f  >0.35 %.1f%%  >0.50 %.1f%%"
              % (sum(s) / n, s[n // 2], s[int(n * .9)],
                 100 * sum(1 for v in s if v > .35) / n,
                 100 * sum(1 for v in s if v > .50) / n))
        p = Path(r"C:\Users\Administrator\AppData\Local\Temp\opencode\舆图-绢本.png")
        Image.fromarray((out * 255).round().astype(np.uint8)).save(p)
        print("preview", p)


if __name__ == "__main__":
    main()
