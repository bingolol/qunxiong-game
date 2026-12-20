"""阶段2 接入前：可恢复快照 + MANIFEST（本项目无 git，不能依赖版本控制回滚）"""
import hashlib
import json
import shutil
from pathlib import Path

R = Path(r"C:\Users\Administrator\Desktop\qunxiong")
BK = R / "qunxiong-main-ui.design" / "preview" / "dynamic-map" / "stage2-backup"
BK.mkdir(parents=True, exist_ok=True)

FILES = [
    "qunxiong-main-ui.design/pages/game-shell.html",
    "qunxiong-main-ui.design/assets/qx-ui.js",
    "qunxiong-main-ui.design/assets/qx-ui.css",
]

man = []
for f in FILES:
    src = R / f
    dst = BK / Path(f).name
    shutil.copy2(src, dst)
    b = dst.read_bytes()
    man.append({
        "file": f,
        "backup": dst.name,
        "sha256": hashlib.sha256(b).hexdigest(),
        "bytes": len(b),
    })

man.append({
    "note": "restore = copy the backup back over the same path; this project has no git",
    "taken": "2026-09-30 before stage2 dynamic-map integration",
    "protected_untouched": [
        "qunxiong-main-ui.design/assets/qx-core.js",
        "qunxiong-main-ui.design/assets/无错.png",
        "qunxiong-main-ui.design/assets/map-mask.js",
        "qunxiong-main-ui.design/assets/map-borders.js",
        "tests/test-qx-core.js",
        "docs/DEMO_PARAMS.md",
        "preview/dynamic-map-labels/**",
    ],
})

(BK / "MANIFEST.json").write_text(json.dumps(man, ensure_ascii=False, indent=1),
                                  encoding="utf-8")

lines = [
    "# 阶段2 回滚说明（本项目无 git，只能靠本目录）", "",
    "在项目根目录执行：", "",
]
for m in man:
    if "note" in m:
        continue
    lines.append('Copy-Item "%s\\%s" -Force "%s"'
                 % (m["backup"], m["file"].split("/")[-1],
                    "\\".join(m["file"].split("/")[:-1]) + "\\" + m["file"].split("/")[-1]))
lines += ["", "校验：sha256 见 MANIFEST.json", ""]
(BK / "RESTORE.txt").write_text("\n".join(lines), encoding="utf-8")

for m in man:
    if "note" in m:
        continue
    print("%-46s %s  %d bytes" % (m["file"], m["sha256"][:16], m["bytes"]))
print("backup ->", BK)
