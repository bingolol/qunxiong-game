# -*- coding: utf-8 -*-
"""MAP_INTERIOR_CAPITAL_QI_20260930 开工快照（改生产文件之前）。

落 preview/dynamic-map/stage2-backup/qi-20260930/
含 sha256 的 MANIFEST.json（无 BOM，供 Python json.load）
+ 可执行还原说明 RESTORE-QI.txt
+ 本机可直接跑的 RESTORE-QI.ps1（$PSScriptRoot 定位、默认 dry-run、仅 -Apply 落盘）

本项目无 git，这是唯一回退手段。
"""
import hashlib
import json
import shutil
from pathlib import Path

R = Path(r"C:\Users\Administrator\Desktop\qunxiong")
BK = R / "qunxiong-main-ui.design" / "preview" / "dynamic-map" / "stage2-backup" / "qi-20260930"
BK.mkdir(parents=True, exist_ok=True)

# (目标相对项目根, 快照内文件名)  —— 本轮将要改动的生产文件 + 相关生成源
TARGETS = [
    ("qunxiong-main-ui.design/assets/qx-map.js", "qx-map.js"),
    ("qunxiong-main-ui.design/assets/qx-map-data.js", "qx-map-data.js"),
    ("qunxiong-main-ui.design/assets/qx-map-terrain.png", "qx-map-terrain.png"),
    ("qunxiong-main-ui.design/assets/qx-map-glyphs.png", "qx-map-glyphs.png"),
    ("qunxiong-main-ui.design/preview/dynamic-map/labels-integrated.json", "labels-integrated.json"),
    ("_seed-tmp/dm4-merge.py", "dm4-merge.py"),
    ("_seed-tmp/dm7-genassets.py", "dm7-genassets.py"),
    ("tests/test-qx-map.js", "test-qx-map.js"),
]


def sha(p: Path):
    b = p.read_bytes()
    return hashlib.sha256(b).hexdigest(), len(b)


files = []
missing = []
for rel, name in TARGETS:
    src = R / rel
    if not src.exists():
        missing.append(rel)
        continue
    dst = BK / name
    shutil.copy2(src, dst)
    s, n = sha(src)
    assert sha(dst)[0] == s, "copy mismatch %s" % rel
    files.append({"file": rel, "backup": name, "sha256": s, "bytes": n})

man = {
    "snapshot": "QI-pre-interior-capital-qi",
    "taken": "2026-09-30, before MAP_INTERIOR_CAPITAL_QI_20260930 production changes",
    "purpose": "疆域内部水墨细节 + 都城命名 + 齐字位置修正 之前的可逆快照",
    "layer": "QI",
    "restore_hint": "RESTORE-QI.ps1（默认 dry-run；-Apply 才覆盖）。用法与 stage2-backup/RESTORE.ps1 一致。",
    "notes": [
        "qx-map-data.js / qx-map-terrain.png / qx-map-glyphs.png 是**生成物**，"
        "本快照另存了像素级原件，因此即使生成器被改动也能逐像素还原。",
        "labels-integrated.json 是 dm4-merge.py 的产物；本快照存的是 dm4-merge.py 改动前的版本，"
        "重跑 dm4-merge.py 即可回到该状态（前提是生成源 dynamic-map-labels/** 未变，那是 B 会话只读源）。",
        "dm4-merge.py / dm7-genassets.py 本身也在快照内，故生成链可整体回退。",
    ],
    "files": files,
    "protected_untouched": [
        "qunxiong-main-ui.design/assets/qx-core.js",
        "qunxiong-main-ui.design/assets/qx-ui.js",
        "qunxiong-main-ui.design/assets/qx-ui.css",
        "qunxiong-main-ui.design/assets/无错.png",
        "qunxiong-main-ui.design/assets/map-mask.js",
        "qunxiong-main-ui.design/assets/map-borders.js",
        "mask.png",
        "tests/test-qx-core.js",
        "tests/test-qx-territory.js",
        "tests/test-qx-event-contract.js",
        "docs/DEMO_PARAMS.md",
        "preview/dynamic-map-labels/**",
        "README.md",
        "FILE_INDEX.md",
    ],
}
if missing:
    man["missing_at_snapshot"] = missing

(BK / "MANIFEST-QI.json").write_text(json.dumps(man, ensure_ascii=False, indent=2) + "\n", "utf-8")

print("快照目录:", BK)
print("条目数  :", len(files), "（缺失 %d）" % len(missing))
for f in files:
    print("  %-52s %9d B  %s" % (f["file"], f["bytes"], f["sha256"][:16]))
for m in missing:
    print("  MISSING:", m)

# 自检：重读快照目录，逐个校验
bad = []
for f in files:
    s, n = sha(BK / f["backup"])
    if s != f["sha256"] or n != f["bytes"]:
        bad.append(f["backup"])
print()
print("自检 sha256:", "全部通过" if not bad else "不一致 %s" % bad)
print("MANIFEST 首字节:", hex((BK / "MANIFEST-QI.json").read_bytes()[0]), "（须为 0x7b '{'，无 BOM）")
