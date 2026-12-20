# -*- coding: utf-8 -*-
"""只读诊断 v3：渲染 overlay，把「掩膜轮廓 + label bbox + 形心」画出来，肉眼核实齐。
不写任何生产文件，只往 preview/dynamic-map/ 出一张诊断图。
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

R = Path(__file__).resolve().parent.parent
PREV = R / "qunxiong-main-ui.design" / "preview" / "dynamic-map"
OUT = PREV / "_qi-diag"

D = json.loads((PREV / "labels-integrated.json").read_text("utf-8"))
mask = np.array(Image.open(R / "mask.png"))[:, :, 0]
base = Image.open(R / "无错.png").convert("RGB")

import re
NAMES = json.loads(re.search(r"MASK_NAMES\s*=\s*(\[.*?\]);",
                             (R / "qunxiong-main-ui.design" / "assets" / "map-mask.js").read_text("utf-8"),
                             re.S).group(1))
rid_of = {v: i + 1 for i, v in enumerate(NAMES)}


def overlay(rid, pad=170, tag=""):
    v = D["nations"][str(rid)]
    m = (mask == rid)
    ys, xs = np.nonzero(m)
    # 只取与 label bbox 邻近的连通块，避免离岛拉远视野
    cx, cy = (v["bbox"][0] + v["bbox"][2]) / 2, (v["bbox"][1] + v["bbox"][3]) / 2
    near = m.copy()
    yy, xx = np.ogrid[:m.shape[0], :m.shape[1]]
    keep = m & (np.abs(yy - cy) < 400) & (np.abs(xx - cx) < 400)
    lbl, nlab = __import__("scipy.ndimage", fromlist=["label"]).label(keep)
    if nlab:
        cur = lbl[int(cy), int(cx)]
        if cur == 0:
            vals, cnts = np.unique(lbl[keep], return_counts=True)
            cur = vals[np.argmax(cnts)]
        near = lbl == cur
    ny, nx = np.nonzero(near)
    x0, x1 = max(0, nx.min() - pad), min(mask.shape[1], nx.max() + pad)
    y0, y1 = max(0, ny.min() - pad), min(mask.shape[0], ny.max() + pad)

    im = base.crop((x0, y0, x1, y1)).convert("RGBA")
    ov = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    # 本国掩膜：半透明黄
    sub = near[y0:y1, x0:x1]
    fill = Image.new("RGBA", im.size, (255, 214, 0, 70))
    ov.paste(fill, (0, 0), Image.fromarray((sub * 255).astype(np.uint8)))
    d = ImageDraw.Draw(ov)
    # 本国轮廓
    for sy in range(1, sub.shape[0] - 1):
        for sx in range(1, sub.shape[1] - 1):
            if sub[sy, sx] and not (sub[sy - 1, sx] and sub[sy + 1, sx] and sub[sy, sx - 1] and sub[sy, sx + 1]):
                d.point((sx, sy), fill=(255, 170, 0, 255))
    d = ImageDraw.Draw(ov)
    # label bbox：红框；形心：蓝十字
    bx0, by0, bx1, by1 = (v["bbox"][0] - x0, v["bbox"][1] - y0, v["bbox"][2] - x0, v["bbox"][3] - y0)
    d.rectangle([bx0, by0, bx1, by1], outline=(220, 20, 30, 255), width=3)
    ccx, ccy = xs.mean() - x0, ys.mean() - y0
    d.line([ccx - 14, ccy, ccx + 14, ccy], fill=(0, 90, 255, 255), width=3)
    d.line([ccx, ccy - 14, ccx, ccy + 14], fill=(0, 90, 255, 255), width=3)
    out = Image.alpha_composite(im, ov).convert("RGB")
    p = OUT / ("label-rid%02d-%s%s.png" % (rid, v["text"], tag))
    out.save(p)
    return p, (x0, y0, x1, y1), v["bbox"], (int(xs.mean()), int(ys.mean()))


OUT.mkdir(exist_ok=True)
for rid in (9, 32, 19, 28):
    p, win, bb, cen = overlay(rid)
    print("rid=%-3d %-5s -> %s" % (rid, D["nations"][str(rid)]["text"], p.name))
    print("        窗口=%s  labelbbox=%s  掩膜形心=%s" % (win, bb, cen))
