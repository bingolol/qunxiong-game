# -*- coding: utf-8 -*-
"""试验 4：领区内禁止海水背景；深色 casing 抬升；逐国填洞。"""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
import cv2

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
R, G, B = rgb[:, :, 0].astype(float), rgb[:, :, 1].astype(float), rgb[:, :, 2].astype(float)
luma = 0.299 * R + 0.587 * G + 0.114 * B

poly_img = Image.new("L", (W, H), 0)
dd = ImageDraw.Draw(poly_img)
for rid, (_, pts) in enumerate(POLY, 1):
    dd.polygon(pts, fill=rid)
poly_rid = np.array(poly_img)

sea = (B - R > 18) & (B - G > -8) & (luma < 150)
sea = ndimage.binary_closing(sea, iterations=3)
sea = ndimage.binary_fill_holes(sea)
sea = ndimage.binary_dilation(sea, iterations=1)
sea[15:345, 0:148] = True
sea[10:205, 1380:1536] = True

D = 26
claim = np.zeros((H, W), bool)
for rid in range(1, 30):
    claim |= ndimage.binary_dilation(poly_rid == rid, iterations=D)

markers = np.zeros((H, W), np.int32)
markers[sea & ~claim] = 1
markers[~claim & ~sea] = 1
for rid in range(1, 30):
    m = poly_rid == rid
    me = ndimage.binary_erosion(m, iterations=8)
    core = me & (luma > 100)
    core = ndimage.binary_opening(core, iterations=1)
    lab0, n = ndimage.label(core)
    if n:
        sizes = np.bincount(lab0.ravel()); sizes[0] = 0
        markers[lab0 == sizes.argmax()] = rid + 1

hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
lf = luma.astype(np.float32); sf = hsv[:, :, 1].astype(np.float32)
grad = np.hypot(cv2.Sobel(lf, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(lf, cv2.CV_32F, 0, 1, ksize=3))
grad += 0.6 * np.hypot(cv2.Sobel(sf, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(sf, cv2.CV_32F, 0, 1, ksize=3))
grad = cv2.GaussianBlur(grad, (5, 5), 0)
# 深色国界线抬升为强坝
grad = grad + 220.0 * (luma < 78).astype(np.float32)
grad = cv2.GaussianBlur(grad, (3, 3), 0)
grad_n = cv2.normalize(grad, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)
ele = cv2.cvtColor(grad_n, cv2.COLOR_GRAY2BGR)

ws = markers.copy()
cv2.watershed(ele, ws)
lab = np.where(ws >= 2, ws - 1, 0).astype(np.uint8)
lab[ws == 1] = 0
lab[~claim] = 0

# 领区内残余 0：最近邻标签回填（限 18px）
zero = (lab == 0) & claim
if zero.any():
    dist, idx = ndimage.distance_transform_edt(lab == 0, return_indices=True)
    cand = lab[idx[0], idx[1]]
    fill = zero & (dist <= 18) & (cand > 0)
    lab[fill] = cand[fill]

# 逐国填小洞（文字/图标造成的内核空洞），大洞(>1500px，如无主盆地)保留
for rid in range(1, 30):
    m = lab == rid
    holes = ndimage.binary_fill_holes(m) & ~m
    hl, hn = ndimage.label(holes)
    if hn:
        hs = np.bincount(hl.ravel())
        small = np.isin(hl, [i for i in range(1, hn + 1) if hs[i] <= 1500])
        lab[small] = rid

# 强海水扣除：高置信海色 + 连通图像边界（保护内陆江河/湖泊不被挖）
sea_conf = (B - R > 22) & (luma < 140)
sea_conf = ndimage.binary_opening(sea_conf, iterations=1)
sl, sn = ndimage.label(sea_conf)
border_ids = set(np.unique(np.concatenate([sl[0, :], sl[-1, :], sl[:, 0], sl[:, -1]]))) - {0}
sea_conf = np.isin(sl, list(border_ids))
lab[sea_conf] = 0
# 再填洞：内陆江河/湖泊/文字洞（被本国包围的 0 全部回填；连通外海的海湾保持 0）
for rid in range(1, 30):
    m = lab == rid
    lab[ndimage.binary_fill_holes(m) & ~m] = rid

# 指标
worst = []
print("nation  core-hit%  area_px")
for rid, (nm, _) in enumerate(POLY, 1):
    core = ndimage.binary_erosion(poly_rid == rid, iterations=4)
    labc = lab[core]
    hit = (labc == rid).mean() * 100 if labc.size else 0
    worst.append((hit, nm))
    print(f"{nm:4s} {hit:6.1f}  {int((lab==rid).sum()):8d}")
print("worst:", [(n, round(h,1)) for h, n in sorted(worst)[:8]])
edge = np.zeros((H, W), bool)
edge[:-1, :] |= (lab[:-1] != lab[1:]) & (lab[:-1] > 0) & (lab[1:] > 0)
edge[:, :-1] |= (lab[:, :-1] != lab[:, 1:]) & (lab[:, :-1] > 0) & (lab[:, 1:] > 0)
darkd = ndimage.binary_dilation(luma < 80, iterations=1)
print(f"edge px={int(edge.sum())} on-casing={(edge & darkd).sum()*100//max(1,int(edge.sum()))}%")

rng = np.random.default_rng(7)
pal = rng.integers(40, 240, (30, 3), np.uint8)
vis = np.zeros((H, W, 3), np.uint8)
for rid in range(1, 30): vis[lab == rid] = pal[rid]
ov = rgb.copy()
m = lab > 0
ov[m] = (ov[m] * 0.45 + vis[m] * 0.55).astype(np.uint8)
Image.fromarray(ov).save("_seed-tmp/ws3-vis.png")
Image.fromarray(lab).save("_seed-tmp/ws3-label.png")

# 仅边界线叠加（精确核对国界贴合度）
edge0 = np.zeros((H, W), bool)
edge0[:-1, :] |= (lab[:-1] != lab[1:]) & ((lab[:-1] > 0) | (lab[1:] > 0))
edge0[:, :-1] |= (lab[:, :-1] != lab[:, 1:]) & ((lab[:, :-1] > 0) | (lab[:, 1:] > 0))
edge0 = ndimage.binary_dilation(edge0, iterations=1)
line = rgb.copy()
line[edge0] = [255, 40, 40]
Image.fromarray(line).save("_seed-tmp/ws3-lines.png")
print("saved ws3-vis.png / ws3-lines.png")
