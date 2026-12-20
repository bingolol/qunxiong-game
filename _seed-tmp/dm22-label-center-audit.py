# -*- coding: utf-8 -*-
"""只读诊断 v2：国名字形落点 vs 本国掩膜的**视觉形心**。
判定「跑偏」用可复算的量：标签中心与掩膜形心/包围盒中心的偏移（占掩膜尺寸比例）。
"""
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

R = Path(__file__).resolve().parent.parent
ASSETS = R / "qunxiong-main-ui.design" / "assets"
PREV = R / "qunxiong-main-ui.design" / "preview" / "dynamic-map"

D = json.loads((PREV / "labels-integrated.json").read_text("utf-8"))
mask = np.array(Image.open(R / "mask.png"))[:, :, 0]

# 陆地 = rid>0；海洋/无主 = rid==0
rows = []
for rid_s, v in sorted(((int(k), v) for k, v in D["nations"].items())):
    x0, y0, x1, y1 = v["bbox"]
    m = (mask == rid_s)
    if not m.any():
        continue
    ys, xs = np.nonzero(m)
    cx, cy = xs.mean(), ys.mean()                 # 面积形心
    bx, by = (x0 + x1) / 2.0, (y0 + y1) / 2.0    # 标签中心
    w, h = xs.max() - xs.min() + 1, ys.max() - ys.min() + 1
    dx, dy = bx - cx, by - cy
    # 相对本国土地尺寸的偏移；>0.18 视为明显跑偏
    offx, offy = abs(dx) / w, abs(dy) / h
    off = max(offx, offy)
    # 掩膜内缩 4px 安全区内标签覆盖比例
    er = ndimage.binary_erosion(m, np.ones((9, 9), bool))
    safe = er[y0:y1, x0:x1].mean() if (y1 > y0 and x1 > x0) else 0.0
    # 标签是否落到海上：bbox 内非陆地比例
    sea = (~(mask > 0))[y0:y1, x0:x1].mean() if (y1 > y0 and x1 > x0) else 0.0
    rows.append(dict(rid=rid_s, name=v["text"], bbox=(x0, y0, x1, y1),
                     w=int(w), h=int(h), off=off, offx=offx, offy=offy,
                     safe=safe, sea=sea, d=(int(dx), int(dy))))

rows.sort(key=lambda r: -r["off"])
print("%-4s %-5s %-24s %-6s %-6s %-7s %-7s %-7s %s" %
      ("rid", "国名", "bbox", "陆W", "陆H", "偏x%", "偏y%", "安全区%", "判定"))
for r in rows:
    bad = []
    if r["off"] > 0.18:
        bad.append("跑偏")
    if r["safe"] < 0.90:
        bad.append("压线")
    if r["sea"] > 0.02:
        bad.append("入海")
    print("%-4d %-5s %-24s %-6d %-6d %-7.1f %-7.1f %-7.3f %s" % (
        r["rid"], r["name"], str(r["bbox"]), r["w"], r["h"],
        r["offx"] * 100, r["offy"] * 100, r["safe"],
        ("/".join(bad) if bad else "OK")))

print()
print("=== 跑偏最明显的（offset>18%）===")
off = [r for r in rows if r["off"] > 0.18]
for r in off:
    print("  rid=%-3d %-4s 标签中心偏移 %s px  (陆地 %dx%d)  安全区=%.3f 入海=%.3f"
          % (r["rid"], r["name"], r["d"], r["w"], r["h"], r["safe"], r["sea"]))
if not off:
    print("  （无）")
print()
print("=== 全部 32 国统计 ===")
print("  bbox 全在本 rid 掩膜内的：%d / 32" % sum(1 for r in rows if r["safe"] > 0))
print("  bbox 压掩膜边(<90%%安全区)：%s" % ([r["name"] for r in rows if r["safe"] < 0.90] or "无"))
print("  bbox 入海(>2%%)：%s" % ([r["name"] for r in rows if r["sea"] > 0.02] or "无"))
print("  明显跑偏(>18%%)：%s" % ([r["name"] for r in off] or "无"))
