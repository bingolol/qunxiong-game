# -*- coding: utf-8 -*-
"""V5: 烘焙 mask.png + map-mask.js（32 国，R 通道 = rid）。

数据源：_seed-tmp/mask_v2.png（由 _seed-tmp/seg_v2.py 产出，用户已验收 32/32）。
本脚本 = 打包生产文件（mask.png + map-mask.js）+ 内置 32 国中心探针。
旧版手绘 POLY 光栅化管线已废弃（29 国、与底图不符），见 _seed-tmp/backup_v4/。
"""
import base64, json, io, os, sys
import numpy as np
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")
ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "_seed-tmp", "mask_v2.png")
MASK_PNG = os.path.join(ROOT, "mask.png")
MASK_JS = os.path.join(ROOT, "map-mask.js")
W, H = 1536, 1024

# rid 1..32 顺序 = mask_v2.png 的 R 值（不可改序）
NAMES = ["海","北狄","月氏","大夏","西戎","匈奴","东胡","扶余","燕","齐","鲁","宋","吴",
         "越","日本","晋","曹","秦","周","郑","楚","吐蕃","天竺","蜀","巴","夜郎","百漢",
         "桂","占城","狮子国","南越","闽","琉球"]

m = np.asarray(Image.open(SRC))
assert m.shape == (H, W, 3), m.shape
r = m[..., 0]
assert sorted(np.unique(r).tolist()) == list(range(33)), np.unique(r)

Image.fromarray(m).save(MASK_PNG, optimize=True)
buf = io.BytesIO()
Image.fromarray(m).save(buf, "PNG", optimize=True)
with open(MASK_JS, "w", encoding="utf-8") as f:
    f.write('const MASK_B64="' + base64.b64encode(buf.getvalue()).decode() + '";\n')
    f.write("const MASK_NAMES=" + json.dumps(NAMES, ensure_ascii=False) + ";\n")
print(f"mask.png {os.path.getsize(MASK_PNG)//1024}KB  map-mask.js {os.path.getsize(MASK_JS)//1024}KB")

# ---- 探针：每国形心必须命中自身 rid ----
ok, bad = 0, []
for rid in range(1, 33):
    ys, xs = np.nonzero(r == rid)
    if len(xs) == 0:
        bad.append(f"rid{rid} {NAMES[rid]}: EMPTY")
        continue
    cx, cy = int(xs.mean()), int(ys.mean())
    got = int(r[cy, cx])
    if got == rid:
        ok += 1
    else:
        # 形心落在他国 → 取该国面积最大连通块的中心再试
        from scipy import ndimage
        lab, n = ndimage.label(r == rid)
        if n:
            sizes = ndimage.sum(lab == 1, lab, range(1, n + 1))
            big = (lab == int(np.argmax(sizes)) + 1)
            ys2, xs2 = np.nonzero(big)
            cx, cy = int(xs2.mean()), int(ys2.mean())
            got = int(r[cy, cx])
        if got == rid:
            ok += 1
        else:
            bad.append(f"rid{rid} {NAMES[rid]}: centroid({cx},{cy}) -> {NAMES[got] if 0<=got<33 else got}")
print(f"probes {ok}/32")
for b in bad:
    print("  MISS", b)
sys.exit(0 if ok == 32 else 1)
