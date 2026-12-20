# -*- coding: utf-8 -*-
"""只读：完整列出 32 国名 + 30 地名，并确认 glyph(采样源) 与 bbox(落点) 是分离字段。"""
import json
import re
from pathlib import Path

R = Path(__file__).resolve().parent.parent
PREV = R / "qunxiong-main-ui.design" / "preview" / "dynamic-map"
D = json.loads((PREV / "labels-integrated.json").read_text("utf-8"))

print("=== nations[9]（齐）完整字段 —— 确认 glyph 与 bbox 分离 ===")
print(json.dumps(D["nations"]["9"], ensure_ascii=False, indent=2))
print()
print("=== places_by_rid[19]（郑）完整字段 ===")
print(json.dumps(D["places_by_rid"]["19"], ensure_ascii=False, indent=2))
print()
print("=== 30 地名全表（按 rid）===")
print("%-4s %-5s %-8s %-7s %s" % ("rid", "国名", "地名", "kind", "bbox"))
NAMES = json.loads(re.search(r"MASK_NAMES\s*=\s*(\[.*?\]);",
                             (R / "qunxiong-main-ui.design" / "assets" / "map-mask.js").read_text("utf-8"),
                             re.S).group(1))
rid_of = {v: i + 1 for i, v in enumerate(NAMES)}
for rid_s, lst in sorted(((int(k), v) for k, v in D["places_by_rid"].items())):
    nat = D["nations"][str(rid_s)]["text"]
    for p in lst:
        print("%-4d %-5s %-8s %-7s %s" % (rid_s, nat, p["text"], p.get("kind"), p["bbox"]))
print()
print("=== 海域名 / 题签 ===")
for s in D["sea"]:
    print("  sea  %-6s %s" % (s["text"], s["bbox"]))
for t in D["title"]:
    print("  title %-6s %s" % (t["text"], t["bbox"]))
print()
print("=== 现有 downgrade 映射（16 条，运行时从未被应用）===")
for k, v in D["downgrade"].items():
    print("  %-8s -> %s" % (k, v))
print()
print("=== 海域名/地名 是否落海（掩膜 rid=0 比例）===")
import numpy as np
from PIL import Image
mask = np.array(Image.open(R / "mask.png"))[:, :, 0]
land = mask > 0
for rid_s, lst in sorted(((int(k), v) for k, v in D["places_by_rid"].items())):
    for p in lst:
        x0, y0, x1, y1 = p["bbox"]
        own = (mask[y0:y1, x0:x1] == rid_s).mean()
        sea = (~land[y0:y1, x0:x1]).mean()
        flag = ""
        if own < 0.99:
            flag = "  <-- 不在本国掩膜内"
        if sea > 0.5:
            flag += "  <-- 落海"
        print("  rid=%-3d %-8s 本国%.2f 落海%.2f%s" % (rid_s, p["text"], own, sea, flag))
