"""只读：核正式数据的真实键、items 字形身份（bx/by/bw/bh），并追溯 generator 与 labels-integrated。
不猜 QXMAP_DATA.glyphs 可 filter；不混旧数据。
"""
from pathlib import Path
import json
import re

DESIGN = Path(__file__).resolve().parent
ROOT = DESIGN.parent

d = (DESIGN / "assets" / "qx-map-data.js").read_text(encoding="utf-8")
print("== qx-map-data.js 字节 =", len(d))

# 顶层键：形如 "key": 位于 depth1
depth = 0
keys = []
for m in re.finditer(r'[{}\[\]]|"([A-Za-z0-9_]+)"\s*:', d):
    tok = m.group(0)
    if tok in "{[":
        depth += 1
    elif tok in "}]":
        depth -= 1
    elif depth == 2:
        keys.append(m.group(1))
print("== 顶层键 ==")
for k in dict.fromkeys(keys):
    print("  ", k)

# glyphs 结构
mi = d.find('"glyphs"')
print("\n== glyphs 片段 ==")
print(d[mi:mi + 300] if mi > 0 else "none")

# items 字形身份：找 kind=sea / title / country 的条目
print("\n== items 中 sea / title / country 字形 ==")
for m in re.finditer(r'\{[^{}]*"kind"\s*:\s*"(sea|title|country)"[^{}]*\}', d):
    s = m.group(0)
    if '"text"' in s or '"name"' in s or '"label"' in s:
        print("  ", s[:230])

print("\n== 前 3 个 items 条目（看真实字段） ==")
for k, m in enumerate(re.finditer(r'\{"kind"[^{}]*\}', d)):
    print("  ", m.group(0)[:260])
    if k >= 2:
        break

# generator 与 labels-integrated 只读追溯
gen = ROOT / "_seed-tmp" / "dm7-genassets.py"
print("\n== _seed-tmp/dm7-genassets.py 是否存在 ==", gen.exists())
if gen.exists():
    lines = gen.read_text(encoding="utf-8", errors="replace").split("\n")
    for n in range(520, min(540, len(lines))):
        print("  %4d: %s" % (n + 1, lines[n][:150]))

for cand in ROOT.rglob("labels-integrated.json"):
    print("\n== labels-integrated.json ==", cand)
    try:
        j = json.loads(cand.read_text(encoding="utf-8"))
        print("   类型:", type(j).__name__, " 键:", list(j)[:10] if isinstance(j, dict) else len(j))
        arr = j if isinstance(j, list) else (j.get("items") or j.get("labels") or [])
        print("   条目数:", len(arr))
        for it in arr[:4]:
            print("   ", json.dumps(it, ensure_ascii=False)[:220])
        for it in arr:
            t = str(it.get("text") or it.get("name") or it.get("label") or "")
            if t in ("印度洋", "南海", "东海", "北海", "秦"):
                print("   **命中**:", json.dumps(it, ensure_ascii=False)[:260])
    except Exception as e:
        print("   解析失败:", e)