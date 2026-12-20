# -*- coding: utf-8 -*-
"""Render V4.1 all-red border overlay on 无错.png + 4x crops for verification."""
import json, re, sys
import numpy as np
from PIL import Image, ImageDraw

sys.stdout.reconfigure(encoding="utf-8")
ROOT = r"C:\Users\Administrator\Desktop\qunxiong"
TMP = ROOT + r"\_seed-tmp"

t = open(TMP + r"\map-borders-v4_1.js", encoding="utf-8").read()
j = json.loads(t[t.index("{"):t.rindex(";")])
d = j["NAT_BORDER_D"]
assert j["PROV_BORDER_D"] == "", "PROV should be empty"

paths = []
for sub in d.split("M"):
    sub = sub.strip()
    if not sub:
        continue
    pts = []
    for p in sub.split("L"):
        if "," in p:
            x, y = p.split(",")
            pts.append((int(float(x)), int(float(y))))
    if len(pts) >= 2:
        paths.append(pts)
print("chains:", len(paths))

base = Image.open(ROOT + r"\无错.png").convert("RGB")
ov = base.copy()
dr = ImageDraw.Draw(ov)
for pts in paths:
    dr.line(pts, fill=(214, 36, 36), width=3, joint="curve")
ov.save(TMP + r"\red_overlay_full_v41.png")
print("wrote red_overlay_full_v41.png")

REG = {
    "zhongyuan": (700, 380, 1120, 640),
    "huanan":    (760, 640, 1160, 930),
    "east":      (1040, 340, 1440, 640),
    "islands":   (1300, 600, 1536, 950),
    "north":     (560, 20, 1400, 340),
}
for k, (x0, y0, x1, y1) in REG.items():
    c = ov.crop((x0, y0, x1, y1))
    z = 4 if (x1 - x0) <= 420 else 3
    c.resize((c.width * z, c.height * z), Image.LANCZOS).save(TMP + rf"\r41_{k}.png")
    print("wrote r41_%s.png" % k)
