# -*- coding: utf-8 -*-
"""只读诊断：核实 用户反馈的三个具体问题。
1) 都城/地名命名（占城城 / 郑城 等）
2) 齐 字的 bbox 是否落在齐(rid 9) 掩膜内的安全区
输出真实数据，不臆测。
"""
import json
from pathlib import Path

R = Path(__file__).resolve().parent.parent
PREV = R / "qunxiong-main-ui.design" / "preview" / "dynamic-map"

labels = json.loads((PREV / "labels-integrated.json").read_text("utf-8"))
print("labels-integrated.json 顶层类型:", type(labels).__name__,
      "键:", list(labels.keys())[:8] if isinstance(labels, dict) else len(labels))
items = labels["items"] if isinstance(labels, dict) and "items" in labels else labels
print("条目数:", len(items))
print("样例键:", sorted(items[0].keys()))
print()

NAMES = json.loads((R / "qunxiong-main-ui.design" / "assets" / "map-mask.js").read_text("utf-8")
                   .split("MASK_NAMES")[1].split("=")[1].strip().rstrip(";"))
rid_of = {}
if isinstance(NAMES, dict):
    rid_of = {v: int(k) for k, v in NAMES.items()}

print("=== 1) 全部都城/地名（按 kind 分组）===")
for kind in ("nation", "place", "sea", "title"):
    sel = [it for it in items if it.get("kind") == kind]
    print("\n--- kind=%s  共 %d 项 ---" % (kind, len(sel)))
    for it in sorted(sel, key=lambda x: x.get("rid", 0)):
        r = it.get("rid")
        print("  rid=%-3s %-8s text=%-6s bbox=[%s,%s,%s,%s]  (%s)" % (
            r, rid_of.get(r, "?"), it.get("text"),
            it.get("bx"), it.get("by"), it.get("bw"), it.get("bh"),
            "都城" if it.get("capital") else ""))
