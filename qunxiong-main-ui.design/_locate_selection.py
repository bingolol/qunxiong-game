"""只读定位：真实点击 / selection API 与 DOM 结构。不猜国家 id，不改产品。
"""
from pathlib import Path
import re

DESIGN = Path(__file__).resolve().parent
page = (DESIGN / "pages" / "game-shell.html").read_text(encoding="utf-8")
mp = (DESIGN / "assets" / "qx-map.js").read_text(encoding="utf-8")

print("== qx-map.js 中 hitHighlight 相关 ==")
for m in re.finditer(r"hitHighlight", mp):
    i = m.start()
    ln = mp[:i].count("\n") + 1
    print("  L%-5d %s" % (ln, mp[i:i + 150].replace("\n", " | ")))

print("\n== qx-map.js 中 selection / select 相关导出 ==")
for m in re.finditer(r"(select|Select|onPick|pickRegion|chooseRegion|setSel)", mp):
    i = m.start()
    ln = mp[:i].count("\n") + 1
    seg = mp[i:i + 120].replace("\n", " | ")
    print("  L%-5d %s" % (ln, seg))

print("\n== qx-map.js 尾部 window.QXMAP 暴露 ==")
m = re.search(r"window\.QXMAP\s*=\s*\{(.{0,700})", mp, re.S)
print("  " + (m.group(1)[:700].replace("\n", " | ") if m else "none"))

print("\n== game-shell.html 中点击/选择处理（hitHighlight / onclick / map.addEventListener）==")
for kw in ["hitHighlight", "qxMapClick", "addEventListener(\"click\"", "addEventListener('click'",
           "onclick", "QXUI.select", "selectRegion", "svg.addEventListener", "idAt("]:
    for m in list(re.finditer(re.escape(kw), page))[:3]:
        i = m.start()
        ln = page[:i].count("\n") + 1
        print("  L%-5d [%s] %s" % (ln, kw, page[i:i + 160].replace("\n", " | ")))

print("\n== map.svg 结构（id 与 data-*）==")
for m in list(re.finditer(r'<svg[^>]*id="map"[^>]*>', page))[:1]:
    print("  " + m.group(0)[:400])
for m in list(re.finditer(r'<g[^>]*id="(borderLayer|dominionTint|hitHighlight)"[^>]*>', page))[:4]:
    print("  " + m.group(0)[:300])