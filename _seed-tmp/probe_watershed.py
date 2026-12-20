# -*- coding: utf-8 -*-
"""试验 2：cv2 分水岭。marker=多边形腐蚀后腹地亮色核，barrier=梯度+海水。"""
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

# 多边形光栅
poly_img = Image.new("L", (W, H), 0)
dd = ImageDraw.Draw(poly_img)
for rid, (_, pts) in enumerate(POLY, 1):
    dd.polygon(pts, fill=rid)
poly_rid = np.array(poly_img)

# 海水
sea = (B - R > 18) & (B - G > -8) & (luma < 150)
sea = ndimage.binary_closing(sea, iterations=3)
sea = ndimage.binary_fill_holes(sea)
# 海向外膨胀一点吃海岸线
sea = ndimage.binary_dilation(sea, iterations=2)

# 标题牌/图例强制海（背景）
sea[15:345, 0:148] = True
sea[10:205, 1380:1536] = True

def make_markers(erode_px, luma_thr):
    markers = np.zeros((H, W), np.int32)
    markers[sea] = 1  # 背景=1
    ok = []
    for rid, _ in enumerate(POLY, 1):
        m = poly_rid == rid
        me = ndimage.binary_erosion(m, iterations=erode_px)
        core = me & (luma > luma_thr)
        core = ndimage.binary_opening(core, iterations=1)
        lab, n = ndimage.label(core)
        if n == 0:
            ok.append((rid, 0)); continue
        sizes = np.bincount(lab.ravel())
        sizes[0] = 0
        best = sizes.argmax()
        markers[lab == best] = rid + 1  # +1 因为背景占 1
        ok.append((rid, int(sizes[best])))
    return markers, ok

# 梯度图（对明度+色度联合求梯度，casing 是深色脊）
hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
lf = luma.astype(np.float32)
gx = cv2.Sobel(lf, cv2.CV_32F, 1, 0, ksize=3)
gy = cv2.Sobel(lf, cv2.CV_32F, 0, 1, ksize=3)
grad = np.hypot(gx, gy)
sat = hsv[:, :, 1].astype(np.float32)
gx2 = cv2.Sobel(sat, cv2.CV_32F, 1, 0, ksize=3)
gy2 = cv2.Sobel(sat, cv2.CV_32F, 0, 1, ksize=3)
grad = grad + 0.6 * np.hypot(gx2, gy2)
grad = cv2.GaussianBlur(grad, (5, 5), 0)
grad_n = cv2.normalize(grad, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)
grad_bgr = cv2.cvtColor(grad_n, cv2.COLOR_GRAY2BGR)

for er, lt in ((8, 100), (6, 100), (8, 120)):
    markers, ok = make_markers(er, lt)
    missing = [POLY[r-1][0] for r, s in ok if s < 30]
    ws = markers.copy()
    cv2.watershed(grad_bgr, ws)
    # ws: 1=海/背景, 2..30 = rid+1；-1=分水岭线
    lab = np.where(ws >= 2, ws - 1, 0).astype(np.uint8)
    lab[ws == 1] = 0
    cov = {}
    for rid, (nm, _) in enumerate(POLY, 1):
        cov[nm] = int((lab == rid).sum())
    print(f"=== erode={er} luma>{lt} | missing cores={missing}")
    print("   smallest:", sorted(cov.items(), key=lambda kv: kv[1])[:6])
    print("   total land:", int((lab > 0).sum()))

# 出一档调试图
markers, ok = make_markers(8, 100)
ws = markers.copy()
cv2.watershed(grad_bgr, ws)
lab = np.where(ws >= 2, ws - 1, 0).astype(np.uint8)
lab[ws == 1] = 0
rng = np.random.default_rng(7)
pal = rng.integers(40, 240, (30, 3), np.uint8)
vis = np.zeros((H, W, 3), np.uint8)
for rid in range(1, 30): vis[lab == rid] = pal[rid]
ov = rgb.copy()
m = lab > 0
ov[m] = (ov[m] * 0.45 + vis[m] * 0.55).astype(np.uint8)
ov[ws == -1] = [255, 255, 255]
Image.fromarray(ov).save("_seed-tmp/ws-vis.png")
mk = np.zeros((H, W, 3), np.uint8)
for rid in range(1, 30): mk[markers == rid+1] = pal[rid]
mk[sea] = [40, 60, 90]
Image.fromarray(mk).save("_seed-tmp/ws-markers.png")
print("saved _seed-tmp/ws-vis.png / ws-markers.png")
