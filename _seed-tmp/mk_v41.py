# -*- coding: utf-8 -*-
"""Derive borders_v4_1.py from borders_v4.py: all land-adjacent pairs -> single red national border."""
src = r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp\borders_v4.py"
dst = r"C:\Users\Administrator\Desktop\qunxiong\_seed-tmp\borders_v4_1.py"
t = open(src, encoding="utf-8").read()

t = t.replace(
    '"""V4: mask_v2 -> shared crack-line borders (日月将沉 Step5) + casing snap.\nOutput: _seed-tmp/map-borders-v4.js  (same contract as map-borders.js)"""',
    '"""V4.1: all land-adjacent pairs -> single national border line (no province/inner lines).\nCoastline never drawn (mask=0 pairs excluded). Output: _seed-tmp/map-borders-v4_1.js"""'
)
t = t.replace(
    "    out_parts = []\n",
    "    out_parts = []\n    is_nat = True  # V4.1: every land pair is a national border\n",
    1,
)
t = t.replace(
    "    if is_nat:\n        nat_parts.append(dstr)\n    else:\n        prov_parts.append(dstr)\n",
    "    nat_parts.append(dstr)\n",
    1,
)
t = t.replace("map-borders-v4.js", "map-borders-v4_1.js")
t = t.replace('/* V4 crack-line borders + casing snap (from mask_v2) */',
              '/* V4.1 all land borders unified (no province lines) */')
open(dst, "w", encoding="utf-8").write(t)
print("wrote", dst, len(t))
