# -*- coding: utf-8 -*-
"""
gen-borders-v2 — bend polygon edges to follow painted casing spline.

Strategy: for each casing pixel between two polygon vertices, find the darkest
casing pixel in a strip perpendicular to the edge, and insert a waypoint there.
Result: polygon edges no longer straight-line but wiggly, matching the brush.
Re-bakes: gen-map-mask.py (polygons consumed there) → mask.png + map-borders.js
"""
import json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

SRC = "群雄争霸边界版.png"
W, H = 1536, 1024

print("Loading base map + casing skeleton...")
rgb = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float64)
R, G, B = rgb[:,:,0], rgb[:,:,1], rgb[:,:,2]
luma = 0.299*R + 0.587*G + 0.114*B
cas = (luma < 70) & (R >= B - 8)

# Skeleton: non-max suppression along X and Y to get 1px-wide centerline
from scipy.ndimage import maximum_filter
luma_pad = np.pad(luma, 1, mode='edge')
cas_pad = np.pad(cas.astype(np.float64), 1, mode='edge')

# For each pixel, check if it's the darkest in its 3x3 neighborhood (among casing)
local_min = np.ones_like(luma, dtype=bool)
for dy in [-1, 0, 1]:
    for dx in [-1, 0, 1]:
        if dx == 0 and dy == 0:
            continue
        shifted = luma_pad[1+dy:H+1+dy, 1+dx:W+1+dx]
        local_min &= (luma <= shifted)
skeleton = cas & local_min
print(f"Skeleton px: {cas.sum()} casing → {skeleton.sum()} 1px centerline")

def trace_casing_between(p0, p1, skeleton, cas, n_waypoints=5):
    """Walk from p0 to p1; at each step find the skeleton pixel closest to the
    straight-line midpoint, offset perpendicular toward the darker side."""
    pts = [p0]
    # We'll just sample n_waypoints points along the direct path, snapping each
    # to the nearest skeleton pixel
    for i in range(1, n_waypoints + 1):
        t = i / (n_waypoints + 1)
        tx = int(round(p0[0] + t * (p1[0] - p0[0])))
        ty = int(round(p0[1] + t * (p1[1] - p0[1])))
        # Search in a window around (tx,ty) for skeleton pixels
        rad = 18
        y0, y1 = max(0, ty-rad), min(H, ty+rad+1)
        x0, x1 = max(0, tx-rad), min(W, tx+rad+1)
        win = skeleton[y0:y1, x0:x1]
        if win.any():
            ys, xs = np.where(win)
            # pick the one closest to the progress point
            dists = (xs + x0 - tx)**2 + (ys + y0 - ty)**2
            best = np.argmin(dists)
            pts.append((int(xs[best] + x0), int(ys[best] + y0)))
        else:
            # No skeleton nearby — use casing pixel with min luma
            lwin = luma[y0:y1, x0:x1]
            cwin = cas[y0:y1, x0:x1]
            if cwin.any():
                cys, cxs = np.where(cwin)
                # pick darkest
                darkest = np.argmin(lwin[cwin])
                pts.append((int(cxs[darkest] + x0), int(cys[darkest] + y0)))
            else:
                pts.append((tx, ty))
    pts.append(p1)
    return pts

# Original POLY (from gen-map-mask.py)
POLY = [
 ("北狄",[(88,28),(330,12),(620,0),(900,0),(1092,14),(1100,78),(1058,144),(944,184),(760,198),(560,196),(370,180),(212,144),(100,84)]),
 ("匈奴",[(1000,46),(1130,26),(1204,40),(1220,110),(1186,196),(1114,230),(1022,236),(936,204),(900,140),(906,70)]),
 ("东胡",[(1160,60),(1290,40),(1358,80),(1364,170),(1298,240),(1196,240),(1132,200),(1130,110)]),
 ("高丽",[(1332,160),(1408,180),(1416,270),(1360,356),(1296,340),(1310,220)]),
 ("日本",[(1452,350),(1512,350),(1522,470),(1480,550),(1434,500),(1422,400)]),
 ("月氏",[(112,120),(300,70),(420,116),(422,260),(346,290),(226,296),(120,276),(78,200)]),
 ("大夏",[(80,270),(226,260),(350,276),(340,344),(240,360),(116,344)]),
 ("西戎",[(336,166),(580,150),(716,164),(728,260),(656,340),(500,356),(370,340),(320,280),(328,204)]),
 ("燕",[(1010,270),(1152,266),(1286,296),(1286,380),(1220,450),(1104,452),(1016,416),(1000,320)]),
 ("晋",[(730,358),(1000,362),(996,444),(876,476),(750,476),(726,410)]),
 ("齐",[(1032,390),(1296,390),(1332,476),(1264,544),(1136,546),(1040,500),(1022,430)]),
 ("卫",[(860,464),(986,458),(992,504),(932,520),(874,516),(854,484)]),
 ("曹",[(986,430),(1062,444),(1070,492),(1014,502),(984,478)]),
 ("秦",[(500,380),(742,380),(774,488),(696,556),(548,560),(492,496),(488,432)]),
 ("周",[(746,500),(920,500),(932,552),(854,572),(760,568),(744,524)]),
 ("郑",[(958,496),(998,498),(1006,532),(974,548),(950,546),(948,514)]),
 ("鲁",[(1046,496),(1168,504),(1178,556),(1104,570),(1052,560)]),
 ("宋",[(988,568),(1148,568),(1164,632),(1098,654),(1014,650),(972,604)]),
 ("吴",[(1158,550),(1340,560),(1380,624),(1304,676),(1180,658),(1144,612)]),
 ("越",[(1206,650),(1360,664),(1424,726),(1366,792),(1242,786),(1188,704)]),
 ("闽",[(1074,750),(1260,756),(1360,776),(1372,860),(1264,892),(1104,888),(1064,812)]),
 ("楚",[(762,580),(984,580),(1080,632),(1104,720),(1040,792),(878,788),(780,708),(760,640)]),
 ("蜀",[(508,538),(608,534),(620,600),(564,642),(506,636),(480,572)]),
 ("巴",[(540,620),(620,618),(632,680),(600,740),(540,744),(526,676),(540,620)]),
 ("吐蕃",[(130,350),(300,348),(356,432),(322,520),(220,512),(150,426)]),
 ("天竺",[(54,270),(186,290),(196,380),(138,416),(50,380)]),
 ("百濮",[(202,510),(416,524),(460,614),(372,686),(236,676),(188,576)]),
 ("南越",[(460,670),(690,668),(742,742),(680,810),(530,840),(450,790),(448,716)]),
 ("琉球",[(1230,700),(1364,710),(1432,796),(1376,876),(1264,880),(1204,780),(1180,720),(1230,700)]),
]

print("Bending polygon edges to casing skeleton...")
POLY_BENT = []
for nm, pts in POLY:
    new_pts = []
    n = len(pts)
    for i in range(n):
        p0 = pts[i]
        p1 = pts[(i+1) % n]
        # distance
        dist = ((p1[0]-p0[0])**2 + (p1[1]-p0[1])**2)**0.5
        if dist < 25:
            # edge too short to subdivide meaningfully
            new_pts.append(p0)
        else:
            n_wp = max(1, int(dist / 40))
            waypoints = trace_casing_between(p0, p1, skeleton, cas, n_waypoints=n_wp)
            # append all but last (last = p1, will be added as p0 of next segment)
            new_pts.extend(waypoints[:-1])
    POLY_BENT.append((nm, new_pts))
    print(f"  {nm}: {len(pts)} → {len(new_pts)} pts")

# Save bent polygons to a JSON for inspection
with open("_poly_bent.json", "w", encoding="utf-8") as f:
    json.dump(POLY_BENT, f, ensure_ascii=False)
print("Saved _poly_bent.json")
