# -*- coding: utf-8 -*-
"""probe.py V5 — 生产 mask.png 全量探针：
1) 32 国形心/主连通块中心必须命中自身 rid
2) 海样点必须为 0
3) map-borders.js 契约与空 PROV 校验
"""
import json, os, sys
import numpy as np
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")
ROOT = os.path.dirname(os.path.abspath(__file__))
NAMES = ["海","北狄","月氏","大夏","西戎","匈奴","东胡","扶余","燕","齐","鲁","宋","吴",
         "越","日本","晋","曹","秦","周","郑","楚","吐蕃","天竺","蜀","巴","夜郎","百漢",
         "桂","占城","狮子国","南越","闽","琉球"]

r = np.asarray(Image.open(os.path.join(ROOT, "mask.png")))[..., 0]
ok, bad = 0, []
for rid in range(1, 33):
    ys, xs = np.nonzero(r == rid)
    if len(xs) == 0:
        bad.append(f"rid{rid} {NAMES[rid]}: EMPTY"); continue
    cx, cy = int(xs.mean()), int(ys.mean())
    if int(r[cy, cx]) == rid:
        ok += 1
    else:
        from scipy import ndimage
        lab, n = ndimage.label(r == rid)
        if n:
            # 取最大连通域（与 gen-map-mask.py 的 argmax(sizes) 一致）
            counts = np.bincount(lab.ravel())
            big = int(np.argmax(counts[1:])) + 1 if n > 1 else 1
            ys2, xs2 = np.nonzero(lab == big)
            cx, cy = int(xs2.mean()), int(ys2.mean())
        if int(r[cy, cx]) == rid:
            ok += 1
        else:
            bad.append(f"rid{rid} {NAMES[rid]}: centroid({cx},{cy}) -> {int(r[cy,cx])}")
print(f"nation probes {ok}/32")
for b in bad: print("  MISS", b)

SEA = [(700, 950), (1470, 300), (1000, 1010), (30, 900)]
sea_ok = all(int(r[y][x]) == 0 for x, y in SEA)
print("sea probes", "OK" if sea_ok else "FAIL", [(x, y, int(r[y][x])) for x, y in SEA])

t = open(os.path.join(ROOT, "map-borders.js"), encoding="utf-8").read()
j = json.loads(t[t.index("{"): t.rindex(";")])
need = ["W","H","BORDER_MODE","PROV_BORDER_D","NAT_BORDER_D","KINGDOM_PATHS",
        "PROV_PATHS","FOREIGN_PATHS","PROV_NAMES","NAMES","CASING_SNAP_RAD"]
miss = [k for k in need if k not in j]
print("contract keys:", "OK" if not miss else f"MISSING {miss}")
print("PROV_BORDER_D empty:", j["PROV_BORDER_D"] == "")
print("NAT chains:", j["NAT_BORDER_D"].count("M"), "chars:", len(j["NAT_BORDER_D"]))
print("KINGDOM_PATHS:", len(j["KINGDOM_PATHS"]), "NAMES:", len(j["NAMES"]))

mask_names = json.loads(open(os.path.join(ROOT, "map-mask.js"), encoding="utf-8")
                        .read().split("MASK_NAMES=",1)[1].strip().rstrip(";"))
print("mask/border NAMES align:", mask_names == j["NAMES"])
print("rid count:", len(mask_names) - 1)

sys.exit(0 if (ok == 32 and sea_ok and not miss and j["PROV_BORDER_D"] == ""
               and mask_names == j["NAMES"]) else 1)
