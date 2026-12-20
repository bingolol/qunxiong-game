# -*- coding: utf-8 -*-
"""seed 可行性试验：深色国界 casing 为屏障 + 29 国种子 CC 分割。产物落本目录，验收后删。"""
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = "群雄争霸边界版.png"
W, H = 1536, 1024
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
 ("吴",[(1158,550),(1340,560),(1380,624),(1304,676),(1180,658),(1144,612)]),
 ("越",[(1206,650),(1360,664),(1424,726),(1366,792),(1242,786),(1188,704)]),
 ("闽",[(1074,750),(1260,756),(1360,776),(1372,860),(1264,892),(1104,888),(1064,812)]),
 ("楚",[(772,580),(1024,580),(1120,640),(1150,748),(1072,824),(884,820),(780,720),(764,636)]),
 ("吐蕃",[(130,350),(300,348),(356,432),(322,520),(220,512),(150,426)]),
 ("天竺",[(54,270),(186,290),(196,380),(138,416),(50,380)]),
 ("百濮",[(202,510),(416,524),(460,614),(372,686),(236,676),(188,576)]),
 ("南越",[(440,590),(680,586),(740,668),(700,758),(560,810),(460,758),(424,692)]),
 ("蜀",[(508,540),(608,538),(622,608),(566,648),(506,642),(474,576)]),
 ("巴",[(540,640),(602,646),(612,700),(576,736),(530,730),(524,676)]),
 ("宋",[(990,566),(1148,568),(1166,634),(1098,656),(1012,652),(972,606)]),
 ("琉球",[(1230,700),(1364,710),(1432,796),(1376,876),(1264,880),(1204,780),(1180,720),(1230,700)]),
]

rgb = np.asarray(Image.open(SRC).convert("RGB")).astype(np.uint8)
assert rgb.shape[:2] == (H, W), rgb.shape
R, G, B = rgb[:, :, 0].astype(float), rgb[:, :, 1].astype(float), rgb[:, :, 2].astype(float)
luma = 0.299 * R + 0.587 * G + 0.114 * B

barrier0 = np.zeros((H, W), bool)
barrier0[15:345, 0:148] = True
barrier0[10:205, 1380:1536] = True

sea = (B - R > 18) & (B - G > -8) & (luma < 150)
sea = ndimage.binary_closing(sea, iterations=3)

def run(T, sea_dilate, close_it):
    dark = luma < T
    b = dark | sea | barrier0
    if sea_dilate:
        b = ndimage.binary_dilation(b, iterations=sea_dilate)
    b = ndimage.binary_closing(b, iterations=close_it)
    free = ~b
    lab, ncc = ndimage.label(free, structure=np.ones((3, 3), int))
    sizes = np.bincount(lab.ravel())
    seed_cc, leaks = {}, []
    seed_info = []
    for nm, pts in POLY:
        cx = int(np.mean([p[0] for p in pts])); cy = int(np.mean([p[1] for p in pts]))
        c = int(lab[cy, cx])
        seed_info.append((nm, int(luma[cy, cx]), c))
        if c == 0:
            leaks.append((nm, "SEED_ON_BARRIER")); continue
        if c in seed_cc and seed_cc[c] != nm:
            leaks.append((nm, "SHARED_CC_WITH " + seed_cc[c]))
        seed_cc[c] = nm
    res = {nm: int(sizes[c]) for c, nm in seed_cc.items()}
    ft = int(free.sum()); assigned = sum(res.values())
    return b, lab, leaks, res, ft, ft - assigned, seed_info

for T in (60, 72, 84):
    for sd in (0, 1):
        b, lab, leaks, res, ft, un, sl = run(T, sd, 1)
        print(f"=== T={T} sea_dilate={sd} close=1 | free={ft} assigned={ft-un} unassigned={un} ({un*100//max(ft,1)}%) leaks={len(leaks)}")
        for l in leaks: print("   LEAK", l)
        print("   smallest:", sorted(res.items(), key=lambda kv: kv[1])[:5])

b, lab, leaks, res, ft, un, sl = run(72, 1, 1)
print("\nseed luma @ centroid:")
for nm, lm, c in sl: print(f"  {nm:4s} luma={lm:3d} cc={c}")
rng = np.random.default_rng(7)
pal = rng.integers(40, 240, (30, 3), np.uint8)
vis = np.zeros((H, W, 3), np.uint8)
cc2rid = {}
for rid, (nm, pts) in enumerate(POLY, 1):
    cx = int(np.mean([p[0] for p in pts])); cy = int(np.mean([p[1] for p in pts]))
    c = int(lab[cy, cx])
    if c: cc2rid[c] = rid
for c, rid in cc2rid.items(): vis[lab == c] = pal[rid % 30]
ov = rgb.copy()
m = vis.sum(2) > 0
ov[m] = (ov[m] * 0.45 + vis[m] * 0.55).astype(np.uint8)
ov[b] = (ov[b] * 0.3 + np.array([20, 20, 20]) * 0.7).astype(np.uint8)
Image.fromarray(ov).save("_seed-tmp/seg-vis.png")
Image.fromarray((b * 255).astype(np.uint8)).save("_seed-tmp/seg-barrier.png")
print("\nsaved _seed-tmp/seg-vis.png / seg-barrier.png")
