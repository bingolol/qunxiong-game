"""把 game-shell.html 里剩下的 dominion 读取改成走 ownerOf（唯一真相源）。
用行号定位 + 精确子串替换，避免在 PowerShell 里转义 JS 模板串。"""
from pathlib import Path

P = Path(r"C:\Users\Administrator\Desktop\qunxiong\qunxiong-main-ui.design\pages\game-shell.html")
lines = P.read_text("utf-8").split("\n")

# (行号1基, 必须包含的片段, 替换后的整行)
PATCH = [
    (865, '$("#pSub")',
     '  $("#pSub").textContent=`所属政权 · ${domLabel(t.rid)==="本土"?"本国直辖":domLabel(t.rid)}`;'),
    (880, '$("#miniRule")',
     '  $("#miniRule").textContent=domLabel(t.rid);'),
    (884, 'const occText=',
     '  const occText=domLabel(t.rid);'),
    (887, 'occEl.className=',
     '  occEl.className="mocc"+(domLabel(t.rid)==="本土"?" is-direct":"");'),
    (970, 'dBtn.className=',
     '  dBtn.className=(domLabel(t.rid)==="本土"?"dom1":"");'),
]

# 旧 paintTint：动态地图接管后不再画（否则会覆盖归属层）
PATCH += [
    (672, 'function paintTint(){',
     'function paintTint(){\n'
     '  /* 动态地图（qx-map.js）接管归属着色后，本函数不再画任何东西：\n'
     '     它读的是本地 dominion 表，而归属的唯一真相源是 QX.ownerOf(state,rid)。\n'
     '     保留空实现只为兼容既有调用点。 */\n'
     '  if(window.QXMAP&&QXMAP.ready)return;'),
]

ok = 0
for ln, needle, new in PATCH:
    i = ln - 1
    if i < 0 or i >= len(lines) or needle not in lines[i]:
        # 允许行号轻微漂移：在附近 6 行内找
        found = None
        for j in range(max(0, i - 6), min(len(lines), i + 7)):
            if needle in lines[j]:
                found = j
                break
        if found is None:
            print("MISS line %d needle=%r" % (ln, needle))
            continue
        i = found
    lines[i] = new
    ok += 1

P.write_text("\n".join(lines), "utf-8")
print("patched %d / %d" % (ok, len(PATCH)))
