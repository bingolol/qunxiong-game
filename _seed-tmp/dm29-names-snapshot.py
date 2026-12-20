# -*- coding: utf-8 -*-
"""MAP_CAPITAL_NAMES_REVISION_20260930 开工快照（改生产文件之前）。

落 preview/dynamic-map/stage2-backup/qi-names-20260930/
含 sha256 的 MANIFEST-QI.json（无 BOM）+ RESTORE-QI-NAMES.ps1（带 BOM）

本项目无 git，这是唯一回退手段。本层快照的是 **QI 轮之后、命名修订之前** 的状态，
与上一层 qi-20260930（QI 轮之前）串联使用。
"""
import hashlib
import json
import shutil
from pathlib import Path

R = Path(r"C:\Users\Administrator\Desktop\qunxiong")
BK = R / "qunxiong-main-ui.design" / "preview" / "dynamic-map" / "stage2-backup" / "qi-names-20260930"
BK.mkdir(parents=True, exist_ok=True)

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


files, missing = [], []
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
    "snapshot": "QI2-pre-capital-names-revision",
    "taken": "2026-09-30, after MAP_INTERIOR_CAPITAL_QI_20260930, before MAP_CAPITAL_NAMES_REVISION_20260930",
    "purpose": "都城改名（11 条机械叠词换成正式名）+ 恢复桂林/闽越 之前的可逆快照",
    "layer": "QI2",
    "restore_hint": "RESTORE-QI-NAMES.ps1（默认 dry-run；-Apply 才覆盖）",
    "chain": [
        "上一层 stage2-backup/qi-20260930/ = 阶段2 QI 轮之前",
        "本层   stage2-backup/qi-names-20260930/ = QI 轮之后、命名修订之前",
        "两层串联即可回到任意时点",
    ],
    "notes": [
        "qx-map-data.js / qx-map-terrain.png / qx-map-glyphs.png 是**生成物**，"
        "本快照另存了像素级原件，可逐字节还原。",
        "labels-integrated.json 是 dm4-merge.py 的产物；生成链（dm4/dm7）也在快照内，可整体回退。",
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
        "docs/GAMEPLAY_DECISIONS.md",
        "preview/dynamic-map-labels/**",
        "preview/main-ui-aesthetic-20260930/**",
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
    print("  %-56s %9d B  %s" % (f["file"], f["bytes"], f["sha256"][:16]))
bad = [f["backup"] for f in files if sha(BK / f["backup"]) != (f["sha256"], f["bytes"])]
print("\n自检 sha256:", "全部通过" if not bad else "不一致 %s" % bad)
print("MANIFEST 首字节:", hex((BK / "MANIFEST-QI.json").read_bytes()[0]), "（须 0x7b '{'，无 BOM）")
