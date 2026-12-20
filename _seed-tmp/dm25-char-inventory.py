# -*- coding: utf-8 -*-
"""只读：统计 66 项字形里可用的汉字集合，判断改名可行性。
同时列出「国名+通名」叠词清单（命名问题的系统性根源）。
"""
import json
from pathlib import Path

R = Path(__file__).resolve().parent.parent
PREV = R / "qunxiong-main-ui.design" / "preview" / "dynamic-map"
D = json.loads((PREV / "labels-integrated.json").read_text("utf-8"))

chars = {}
def add(txt, src):
    for ch in txt:
        chars.setdefault(ch, []).append(src)

for rid, v in D["nations"].items():
    add(v["text"], "国:" + v["text"])
for rid, lst in D["places_by_rid"].items():
    for p in lst:
        add(p["text"], "地:" + p["text"])
for s in D["sea"]:
    add(s["text"], "海:" + s["text"])
for t in D["title"]:
    add(t["text"], "题:" + t["text"])

print("=== 可用汉字 %d 个 ===" % len(chars))
print("".join(sorted(chars.keys())))
print()
print("=== 每个汉字出现在哪些标签里 ===")
for ch in sorted(chars):
    print("  %s : %s" % (ch, " ".join(sorted(set(chars[ch])))))
print()

print("=== 叠词问题清单：地名以国名开头 ===")
GEN = ("城", "郡", "都", "庭")
rows = []
for rid_s, lst in sorted(((int(k), v) for k, v in D["places_by_rid"].items())):
    nat = D["nations"][str(rid_s)]["text"]
    for p in lst:
        t = p["text"]
        if t.startswith(nat):
            rows.append((rid_s, nat, t, t[len(nat):]))
print("%-4s %-6s %-8s %-6s %s" % ("rid", "国名", "地名", "冗余后缀", "判定"))
for rid_s, nat, t, suf in rows:
    print("%-4d %-6s %-8s %-6s %s" % (rid_s, nat, t, suf,
          "三重叠词" if t == nat + "城" and len(nat) == 2 and nat.endswith("城") else "国名+通名"))
print()
print("叠词条目数: %d / 30" % len(rows))
print()
print("=== 非叠词（可原样保留）===")
keep = []
for rid_s, lst in sorted(((int(k), v) for k, v in D["places_by_rid"].items())):
    nat = D["nations"][str(rid_s)]["text"]
    for p in lst:
        if not p["text"].startswith(nat):
            keep.append((rid_s, nat, p["text"], p.get("kind")))
for rid_s, nat, t, k in keep:
    print("  rid=%-3d %-6s %-8s %s" % (rid_s, nat, t, k))
print("  小计 %d 条" % len(keep))
