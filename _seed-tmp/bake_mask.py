# -*- coding: utf-8 -*-
"""V5 bake: mask.png + map-mask.js from mask_v2 (32 nations)."""
import sys, json, base64, io, os
sys.stdout.reconfigure(encoding="utf-8")
from PIL import Image

D = r"C:\Users\Administrator\Desktop\qunxiong"
names = ["海","北狄","月氏","大夏","西戎","匈奴","东胡","扶余","燕","齐","鲁","宋","吴","越",
         "日本","晋","曹","秦","周","郑","楚","吐蕃","天竺","蜀","巴","夜郎","百漢","桂",
         "占城","狮子国","南越","闽","琉球"]

src = Image.open(os.path.join(D, "_seed-tmp", "mask_v2.png"))
assert src.size == (1536, 1024), src.size
src.save(os.path.join(D, "mask.png"), optimize=True)

buf = io.BytesIO()
src.save(buf, "PNG", optimize=True)
with open(os.path.join(D, "map-mask.js"), "w", encoding="utf-8") as f:
    f.write('const MASK_B64="' + base64.b64encode(buf.getvalue()).decode() + '";\n')
    f.write("const MASK_NAMES=" + json.dumps(names, ensure_ascii=False) + ";\n")

print("mask.png", os.path.getsize(os.path.join(D, "mask.png")),
      "map-mask.js", os.path.getsize(os.path.join(D, "map-mask.js")),
      "names", len(names))

# probe: every nation's largest-CC centroid must hit its own rid
import numpy as np
from scipy import ndimage
m = np.asarray(Image.open(os.path.join(D, "mask.png")))[..., 0]
ok = 0
bad = []
for rid in range(1, 33):
    reg = m == rid
    if not reg.any():
        bad.append(f"rid{rid} EMPTY")
        continue
    lab, n = ndimage.label(reg)
    if n == 0:
        bad.append(f"rid{rid} no CC")
        continue
    sizes = ndimage.sum(reg, lab, range(1, n + 1))
    big = int(np.argmax(sizes)) + 1
    ys, xs = np.nonzero(lab == big)
    cy, cx = int(ys.mean()), int(xs.mean())
    got = int(m[cy, cx])
    if got == rid:
        ok += 1
    else:
        bad.append(f"rid{rid} centroid ({cx},{cy}) -> {got}")
print(f"probes {ok}/32")
for b in bad:
    print("  MISS", b)
