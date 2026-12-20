# -*- coding: utf-8 -*-
"""只读诊断：齐(rid 9) 的字形落点是否落在掩膜安全区内。
用真实 mask.png（R=rid）做判定，不靠目测。
"""
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image

R = Path(__file__).resolve().parent.parent
ASSETS = R / "qunxiong-main-ui.design" / "assets"
PREV = R / "qunxiong-main-ui.design" / "preview" / "dynamic-map"

D = json.loads((PREV / "labels-integrated.json").read_text("utf-8"))
NAMES = json.loads(re.search(r"MASK_NAMES\s*=\s*(\[.*?\]);",
                             (ASSETS / "map-mask.js").read_text("utf-8"),
                             re.S).group(1))
rid_of = {v: i + 1 for i, v in enumerate(NAMES)} if isinstance(NAMES, list) \
    else {v: int(k) for k, v in NAMES.items()}

raw = np.array(Image.open(R / "mask.png"))
# 实测：G/B 通道恒为 0，R 通道取值 0..32 = rid（FILE_INDEX 写「R=rid」正确，
# 但「R=G=B」不成立，所以只能取 R 通道，不能按灰度图处理）
assert (raw[:, :, 1] == 0).all() and (raw[:, :, 2] == 0).all(), "G/B 通道应为常量 0"
mask = raw[:, :, 0]
print("mask.png:", raw.shape, "-> R 通道即 rid 图", mask.shape,
      " 取值 0..%d" % mask.max())

# 32 国逐个：字形落点相对掩膜内缩安全区的位置
print()
print("=== 32 国国名字形：bbox 中心相对本 rid 掩膜的关系 ===")
print("%-4s %-5s %-26s %-7s %-7s %-7s %s" % ("rid", "国名", "bbox[x0,y0,x1,y1]", "bbox内%", "内缩%", "距海px", "判定"))
INSET = 4  # 安全区内缩像素
rows = []
for rid_s, v in sorted(((int(k), v) for k, v in D["nations"].items())):
    x0, y0, x1, y1 = v["bbox"]
    m = (mask == rid_s)
    ys, xs = np.nonzero(m)
    if len(xs) == 0:
        print("%-4d %-5s 无掩膜" % (rid_s, v["text"]))
        continue
    # bbox 落在本 rid 掩膜内的比例
    sub = m[y0:y1, x0:x1]
    inside_ratio = sub.mean() if sub.size else 0.0
    # 内缩安全区（腐蚀）
    try:
        from scipy import ndimage
        er = ndimage.binary_erosion(m, np.ones((2 * INSET + 1,) * 2, bool))
    except Exception:
        er = m
    esub = er[y0:y1, x0:x1]
    safe_ratio = esub.mean() if esub.size else 0.0
    # 到本 rid 掩膜边界的贴近度：bbox 外扩 3px 环带里「非本 rid」的比例
    ry0, ry1 = max(0, y0 - 3), min(mask.shape[0], y1 + 3)
    rx0, rx1 = max(0, x0 - 3), min(mask.shape[1], x1 + 3)
    outer = m[ry0:ry1, rx0:rx1]
    inner = m[y0:y1, x0:x1]
    ring_other = int((~outer).sum() - (~inner).sum()) if inner.size else 0
    ring_tot = int(outer.sum() - inner.sum()) if inner.size else 0
    touch = ring_other / max(1, ring_tot)
    verdict = "OK"
    if inside_ratio < 0.98:
        verdict = "越出本 rid 掩膜"
    elif safe_ratio < 0.90:
        verdict = "压线/贴边"
    rows.append((rid_s, v["text"], inside_ratio, safe_ratio, touch, verdict))
    print("%-4d %-5s %-26s %-7.3f %-7.3f %-7.3f %s" % (
        rid_s, v["text"], "[%d,%d,%d,%d]" % (x0, y0, x1, y1),
        inside_ratio, safe_ratio, touch, verdict))

print()
print("=== 有问题的国名（按严重度）===")
bad = [r for r in rows if r[5] != "OK"]
bad.sort(key=lambda r: min(r[2], r[3]))
for r in bad:
    print("  rid=%-3d %-4s bbox内=%.3f 内缩安全区=%.3f 触碰异国环带=%.3f  → %s" % r)
if not bad:
    print("  （无）")
