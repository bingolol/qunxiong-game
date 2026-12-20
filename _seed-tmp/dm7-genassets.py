"""阶段2 · 生成主页面运行时资产（file:// 安全，无 fetch/CORS）

产出到 qunxiong-main-ui.design/assets/：
  qx-map-terrain.png   中性米黄宣纸地形层（含海岸线、题款框），无国色国名
  qx-map-glyphs.png    66 项字形图集（白墨 alpha），一张图
  qx-map-data.js       清单：图集矩形 / rid / 文字 / 布局 / 国界段 / 国色

要点：
- 不引用 B 目录，运行期只依赖本目录相对路径（file:// 下 img/script 可直接加载）。
- 字形图集是**白墨 + alpha**，运行时用 destination-in 染成墨色或归属色。
- 地形层取阶段1 已验证的「先抹文字再算纹理」结果，旧国名不可能回渗。
"""
import base64
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

R = Path(r"C:\Users\Administrator\Desktop\qunxiong")
PREV = R / "qunxiong-main-ui.design" / "preview" / "dynamic-map"
ASSETS = R / "qunxiong-main-ui.design" / "assets"
GLYPH = PREV / "labels-b" / "glyphs"

W, H = 1536, 1024
rid = np.array(Image.open(R / "mask.png"))[:, :, 0]
names = json.loads(re.search(r"MASK_NAMES\s*=\s*(\[.*?\]);",
                             (ASSETS / "map-mask.js").read_text("utf-8"),
                             re.S).group(1))
LAB = json.loads((PREV / "labels-integrated.json").read_text("utf-8"))
BR = json.loads((PREV / "borders.json").read_text("utf-8"))

PAPER = np.array([0.929, 0.898, 0.827], np.float32)
SEA = np.array([0.588, 0.741, 0.769], np.float32)
INK = np.array([0.114, 0.110, 0.102], np.float32)
QING = np.array([0.42, 0.45, 0.45], np.float32)
MOAN = np.array([0.55, 0.50, 0.44], np.float32)
LAND = rid != 0

# ═══ 1. 地形层（与阶段1 渲染同参，保证视觉一致） ═══════════════
base = np.array(Image.open(ASSETS / "无错.png").convert("RGB")).astype(np.float32) / 255
lum = (base[:, :, 0] * .2126 + base[:, :, 1] * .7152 + base[:, :, 2] * .0722)

erase = np.zeros((H, W), bool)
boxes = ([v["bbox"] for v in LAB["nations"].values()]
         + [p["bbox"] for v in LAB["places_by_rid"].values() for p in v]
         + [s["bbox"] for s in LAB["sea"]]
         + [LAB["title"][0]["bbox"]])
for b in boxes:
    erase[b[1]:b[3], b[0]:b[2]] = True

# 关键：先把文字框从亮度图抹掉再算纹理，否则国名笔画边缘梯度会被当成山脊画回
lum_g = lum.copy()
for b in boxes:
    x0, y0, x1, y1 = b
    sub = lum_g[max(0, y0 - 4):y1 + 4, max(0, x0 - 4):x1 + 4]
    if sub.size:
        lum_g[y0:y1, x0:x1] = float(np.median(sub))

gy, gx = np.gradient(ndimage.uniform_filter(lum_g, 9))
tex = np.clip(np.hypot(gy, gx) / 0.05, 0, 1)
tex[~LAND] = 0.0
_low, _ln = ndimage.label(tex > .18)
_big = np.zeros(_ln + 1, bool)
if _ln:
    _sz = ndimage.sum(tex > .18, _low, range(1, _ln + 1))
    _big[1:][_sz >= 2500] = True
mountain = _big[_low] & LAND
_mx = ndimage.maximum_filter(tex, 3)
ridge = mountain & (tex >= _mx - 1e-6) & (tex > .30)
ridge |= mountain & (tex > .42)
terrain = ndimage.binary_closing(ridge, np.ones((3, 3), bool)) & LAND

# ── 必须剔除「原图旧国界/州界」────────────────────────────────
# 同名残影那一类问题的**国界版本**：山脊判据是「纹理梯度极大」，而原图里
# 人手描的国界线梯度同样极大 —— 于是旧国界被当成山脊线稿画进静态地形层。
# 实测：山脊线稿 14.4% 的像素里，有 28.4% 落在旧国界/州界描线带内；
# 该带内 terrain 亮度 0.651 vs 纸面 0.871（明显更暗）。
# 因为 L1 归属色只有 alpha=216（85% 不透明，为的是保住纸纹质感），
# 旧国界就会以「灰褐双层曲线」透出来 —— 尤其在**同 owner 连片内部**，
# 那里本该什么都不画，旧界却因为没有红线覆盖而最显眼。
# 修法：把旧描线从静态地形里挖掉。国界由 qx-map.js 按 owner 动态画，
# 地形层本来就不该有国界。纸纹、山脊、海岸、题款一律保留。
_bsrc = (ASSETS / "map-borders.js").read_text("utf-8")
_bmask = Image.new("L", (W, H), 0)
_bd = ImageDraw.Draw(_bmask)


def _stroke(key):
    m = re.search(r'"%s":"([^"]*)"' % key, _bsrc)
    if not m:
        return
    for chunk in m.group(1).split("M"):
        c = chunk.strip()
        if not c:
            continue
        pts = [(float(a), float(b)) for a, b in
               re.findall(r"([-\d.]+),([-\d.]+)", c)]
        if len(pts) >= 2:
            _bd.line(pts, fill=255, width=3)


_stroke("NAT_BORDER_D")
_stroke("PROV_BORDER_D")
_natband = np.array(_bmask) > 0
# 半径要够大：原图描的是**双线**，而 map-borders.js 里是简化后的单线折线，
# 两者有偏移。实测（疆域内部残影像素数 / 地形覆盖）：
#   ±2px -> 8664 / 10.33%    ±4px -> 1237 / 7.62%
#   ±6px ->    3 /  6.98%    ±8px ->   0 / 6.82%
# 取 ±6px：残影降到 3 px（-99.97%），山脊线稿仍保留近七成。
# 顺带说明：先前用「平滑暗线」「局部密度」「黑帽」三个判据都失败，正是因为
# 双线结构在 5x5 窗口里是「暗-亮-暗」，局部标准差/黑帽/密度都判成「像山体」。
# 这类判据对双线描线天然失效，只有按几何位置剔除才靠谱。
BAND_R = 6
_natband_d = ndimage.binary_dilation(_natband, np.ones((2 * BAND_R + 1,) * 2, bool))
leak_before = int((terrain & _natband_d).sum())


# 参照物：把「剔除旧国界之前」的地形层另存一份，供浏览器做同区域前后对照取证。
_ref = np.zeros((H, W, 3), np.float32)
_ref[LAND] = PAPER
_ref[~LAND] = PAPER * .60 + SEA * .40
_ts0 = np.where(terrain, np.clip((tex - .28) / .45, .22, .85), 0.0).astype(np.float32)
_ref = _ref * (1 - _ts0[..., None]) + QING[None, None, :] * _ts0[..., None]
_c0 = ndimage.binary_dilation(~LAND, np.ones((7, 7), bool)) & LAND & ~erase
_ref = _ref * (1 - (_c0.astype(np.float32) * .70)[..., None]) + INK[None, None, :] * (
    _c0.astype(np.float32) * .70)[..., None]
_tb = LAB["title"][0]["bbox"]
_pl0 = lum[_tb[1]:_tb[3], _tb[0]:_tb[2]]
_ref[_tb[1]:_tb[3], _tb[0]:_tb[2]] = np.where((_pl0 > .45)[..., None], INK[None, None, :],
                                              PAPER[None, None, :])
for _sl in (_ref[_tb[1]:_tb[1] + 2, _tb[0]:_tb[2]],
            _ref[_tb[3] - 2:_tb[3], _tb[0]:_tb[2]],
            _ref[_tb[1]:_tb[3], _tb[0]:_tb[0] + 2],
            _ref[_tb[1]:_tb[3], _tb[2] - 2:_tb[2]]):
    _sl[:] = MOAN
Image.fromarray((np.clip(_ref, 0, 1) * 255).round().astype(np.uint8)).save(
    PREV / "terrain-with-old-borders.png")
print("参照地形层（含旧国界）已写出，供前后对照")

terrain &= ~_natband_d
terrain &= ~erase
leak_after = int((terrain & _natband_d).sum())

# ── 可复现的「同 owner 内部残影」指标 ─────────────────────────
# 口径：模拟「秦吞楚/晋/郑/蜀」，在五个同 owner 陆块内、排除文字框后，
# 数地形层里比纸面基准暗一截的像素。这是 Codex 2026-09-30 指出的那类残影。
_QIN = [15, 17, 19, 20, 23]
_inside = np.isin(rid, _QIN) & LAND & ~erase
ghost_ratio = float((terrain & _inside).sum()) / max(1, int(_inside.sum()))
_GHOST = {
    "terrainCoverage": round(float(terrain.mean()), 4),
    "sameOwnerTerrainRatio": round(ghost_ratio, 4),
    "bandRadiusPx": BAND_R,
    "leakInBand": leak_after,
    "note": "同 owner 内部地形占比；剔除旧国界前为 0.0647（见 MERGE/QA 报告）",
}
print("同 owner 内部地形占比 = %.4f（应≈0）；地形覆盖 %.1f%%；排除带半径 ±%dpx"
      % (ghost_ratio, 100 * terrain.mean(), BAND_R))
print("旧国界带剔除：剔除前 %d px 落在山脊里 -> 剔除后 %d px" % (leak_before, leak_after))
Image.fromarray((_natband_d * 255).astype(np.uint8)).save(
    PREV / "stage2" / "old-border-band.png") if (PREV / "stage2").exists() else None
(ASSETS / "qx-map-old-border-band.png").write_bytes(b"")  # 占位，避免误认为产物
(ASSETS / "qx-map-old-border-band.png").unlink()

L0 = np.zeros((H, W, 3), np.float32)
L0[LAND] = PAPER
L0[~LAND] = PAPER * .60 + SEA * .40
_ts = np.where(terrain, np.clip((tex - .28) / .45, .22, .85), 0.0).astype(np.float32)
L0 = L0 * (1 - _ts[..., None]) + QING[None, None, :] * _ts[..., None]
coast = ndimage.binary_dilation(~LAND, np.ones((7, 7), bool)) & LAND & ~erase
_k = (coast.astype(np.float32) * .70)[..., None]
L0 = L0 * (1 - _k) + INK[None, None, :] * _k

# ═══ MAP_INTERIOR_CAPITAL_QI_20260930 · 疆域内部水墨细节 ═══════════
# 目标：让空旷的陆地有地理与生活气息，但**不喧宾夺主**，且**绝不烙死归属**。
# 三条硬约束（本轮设计的核心）：
#   1. 只画**中立地理**：水系、驿道、皴点。绝不画国色、绝不画国名 ——
#      因为领土会被动态吞并，烙死的归属会立刻变成假信息。
#   2. 一切细节都裁到陆地内（入海即剪掉），并避开旧国界描线带（±BAND_R）
#      —— 否则会重新制造上一轮刚修掉的「同 owner 内部旧界残影」。
#   3. 强度远低于海岸线(0.70)与山脊，且避开所有文字框，城邑 ⊙ 圆点必须留白。
#
# 之所以不用「更浓的皴法」：上一轮已证明，双线状描边在局部窗口里与山脊无法
# 区分；这里改用**点状/虚线**语言（点、虚线、单细线），与「边界」在形态上
# 天然可区分，即使被误读也不会读成国界。

_det_detail = {}
_rng = np.random.default_rng(20260930)   # 固定种子，保证可复现


def _snap_land(px, py, maxr=34):
    """把点吸到最近的陆地上；已经在陆地则原样返回。"""
    if LAND[py, px]:
        return px, py
    for r in range(2, maxr, 2):
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                if max(abs(dx), abs(dy)) != r:
                    continue
                nx, ny = px + dx, py + dy
                if 0 <= nx < W and 0 <= ny < H and LAND[ny, nx]:
                    return nx, ny
    return px, py


def _catmull(pts, n=14):
    """Catmull-Rom 插值，让水线自然蜿蜒而不是折线。"""
    if len(pts) < 2:
        return list(pts)
    P = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for i in range(len(P) - 3):
        p0, p1, p2, p3 = P[i], P[i + 1], P[i + 2], P[i + 3]
        for k in range(n):
            t = k / float(n)
            t2, t3 = t * t, t * t * t
            x = .5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t
                      + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2
                      + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3)
            y = .5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t
                      + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2
                      + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
            out.append((int(round(x)), int(round(y))))
    out.append(pts[-1])
    return out


# ── 1. 水系：三条河，单细线，明显淡于海岸线 ────────────────────
# 河流**允许跨越国界**（河不认国界，这是地理而非政治）。这与上一轮剔除
# 旧描线并不矛盾：旧描线是**沿边界走的双线**，形态上就是边界；河流是蜿蜒
# 单线，且运行时红色动态陆界会画在它上面，交汇处读作「河过界」而非「界」。
_river_paths = [
    # 北河：自西向东，穿中原腹地后入渤海
    [(232, 296), (330, 318), (420, 300), (520, 330), (610, 306), (700, 336),
     (800, 312), (900, 344), (1000, 318), (1105, 350), (1200, 330), (1275, 356)],
    # 南河：自西向东，经巴蜀—荆楚入海
    [(452, 512), (540, 546), (630, 524), (720, 560), (810, 536), (900, 572),
     (990, 548), (1080, 580), (1170, 556), (1240, 592)],
    # 西河：西北内陆的支流
    [(300, 372), (360, 404), (424, 386), (486, 420), (548, 402)],
]
_riv = Image.new("L", (W, H), 0)
_rd = ImageDraw.Draw(_riv)
for path in _river_paths:
    pts = [_snap_land(x, y) for (x, y) in path]
    _rd.line(_catmull(pts), fill=255, width=2, joint="curve")
_riv = _riv.filter(ImageFilter.GaussianBlur(0.55))
_river = np.array(_riv) > 30

# ── 2. 驿道：城邑之间的虚线路网（点状语言，不会读成边界）─────────
# 节点 = 各都城/城镇地名所在处；每点连最近 3 个邻居。
_nodes = []
for _rid_, _lst in LAB["places_by_rid"].items():
    for _p in _lst:
        _bx0, _by0, _bx1, _by1 = _p["bbox"]
        _nodes.append((int((_bx0 + _bx1) / 2), int((_by0 + _by1) / 2), _p["text"]))
_road_img = Image.new("L", (W, H), 0)
_wd = ImageDraw.Draw(_road_img)
for i, (ax, ay, _) in enumerate(_nodes):
    d = sorted(((abs(ax - bx) + abs(ay - by), bx, by) for j, (bx, by, _) in enumerate(_nodes) if j != i))
    for dist, bx, by in d[:3]:
        if dist < 40 or dist > 300:
            continue
        pts = _catmull([(ax, ay), ((ax + bx) // 2, (ay + by) // 2 - 16), (bx, by)], n=10)
        for k in range(0, len(pts) - 1, 2):     # 虚线：隔段取点
            _wd.line(pts[k:k + 2], fill=255, width=2)
_road_img = _road_img.filter(ImageFilter.GaussianBlur(0.4))
_road = np.array(_road_img) > 30

# ── 3. 皴：短笔触肌理（真水墨语言），不是圆点 ─────────────────
# 先试过「随机圆斑」，结果是像霉斑/迷彩，典型的「花到喧宾夺主」——已弃。
# 改用**短皴笔**：4–13px 的细短线，角度略带随机但整体近水平，这是皴法的
# 真实语言。短笔触在形态上不可能被读成边界（边界是长而连贯的线）。
_rng2 = np.random.default_rng(20260930)
_cun = Image.new("L", (W, H), 0)
_cd = ImageDraw.Draw(_cun)
_free = LAND & ~erase & ~_natband_d
_cand = np.argwhere(_free)
if len(_cand):
    _pick = _cand[_rng2.choice(len(_cand), size=min(3400, len(_cand)), replace=False)]
    for (sy, sx) in _pick:
        _ang = _rng2.normal(0.0, 0.48)          # 近水平，略带角度抖
        _len = float(_rng2.uniform(3, 10))
        _dx, _dy = np.cos(_ang) * _len, np.sin(_ang) * _len
        _cd.line([(sx, sy), (sx + _dx, sy + _dy)], fill=255, width=1)
_cun = _cun.filter(ImageFilter.GaussianBlur(0.5))
_stipple = np.array(_cun) > 30

# ── 3b. 纸纹：程序化纸纹，**不取自原图** ──────────────────────
# 「疆域内部太素」的病根是 L0[LAND] 被填成了**常数** PAPER。这里补回纸的肌理。
#
# 为什么不用原图的高频（连踩三坑，如实记录）：
#  1) 直接取 lum 的高频 → 把原图上**画着的国名/地名笔画**一起取回来，地形层
#     出现一排排幽灵文字。那些是静态的，该国被吞并后就成了假国名 ——
#     正是本轮明令禁止的「把国名烙进底图」。
#  2) 改用 lum_g（文字框被填成中位值）→ 框内高频变 0，等于在每个文字框位置
#     留下一块**没有纹理的平台**；原先陆地是平看不出来，给别处加纹后就成了
#     刺眼的浅色方块（⊙ 圆点四周最明显）。
#  3) 再改成「扩散修补」→ 平台没了，但修补区变成一片柔化的浅色晕斑。
# 结论：只要纹理源自那张**画着国名**的原图，就一定会带进国名或它的残迹。
# 所以改用与原图无关的**程序化纸纹**：均匀、无方向、不含任何地理/政治信息，
# 天然不可能带出国名，也不可能有平台或晕斑。
_rngp = np.random.default_rng(20260930)
_tooth = _rngp.normal(0.0, 1.0, (H, W)).astype(np.float32)
_tooth = ndimage.gaussian_filter(_tooth, 1.1)          # 细纸纹
_tooth /= max(1e-6, float(_tooth.std()))
_tooth = ndimage.gaussian_filter(_tooth, 7.0) * 0.9     # 叠一层很淡的大尺度不匀
_tooth /= max(1e-6, float(_tooth.std()))
_gm = np.clip(_tooth * 0.050, -0.062, 0.062) * (LAND | ~LAND)   # 陆地与海都要纸纹
L0 = np.clip(L0 + _gm[..., None], 0, 1)

# ── 统一裁剪：陆地内、避开文字框；水系/驿道另避开城邑 ⊙ ──────
# 注意：只有「皴」需要避开旧国界带（水系刻意跨界，见上）。
# ⊙ 保护只给**水系与驿道**（它们是会读成"线"的东西，容易和 ⊙ 圈叠在一起）；
# 皴是小短笔触，落在 ⊙ 旁边反而自然，硬挖反而会留下方形亮斑（实测过）。
_protect_line = erase.copy()
for _rid_, _lst in LAB["places_by_rid"].items():
    for _p in _lst:
        _bx0, _by0, _bx1, _by1 = _p["bbox"]
        _cx = int((_bx0 + _bx1) / 2)
        _protect_line[max(0, _by0 - 14):_by0 + 2, max(0, _cx - 11):min(W, _cx + 11)] = True

_keep = LAND & ~_protect_line
_river &= _keep
_road &= _keep
_stipple &= LAND & ~erase & ~_natband_d

# 驿道不许压到水系上（避免两种线叠成一条粗痕）
_road &= ~_river

# ── 4. 城邑点缀：给 30 个地名点位加一枚中性小城点 ─────────────
# 为什么必须补：原图里每个都城/城镇旁都有一枚**彩色**小点（属原图美术层），
# 动态底图把陆地重铺成纸面 + 山脊 + 海岸，那些点自然全丢了 ——
# 实测确认：当前 terrain 里咸阳/临淄一带**没有任何城邑标记**。
# 而本轮把 13 个「与国名重复」的都城名（BEFORE 里的 占城城 / 郑城…）改为不出字，
# 若不补城点，这 13 国就既没有都城名、也没有都城标记，等于丢了都城。
# 城点是**地理**不是**归属**：谁统治它都会保留，故不违反「不烙死归属」。
_city = Image.new("L", (W, H), 0)
_cid = ImageDraw.Draw(_city)
_city_n = 0
for _rid_, _lst in LAB["places_by_rid"].items():
    for _p in _lst:
        _bx0, _by0, _bx1, _by1 = _p["bbox"]
        _cx = int((_bx0 + _bx1) / 2)
        _cy = int(_by0) - 7                     # 落在地名正上方（同原图习惯）
        if not (0 <= _cx < W and 0 <= _cy < H) or not LAND[_cy, _cx]:
            continue
        _cid.ellipse([_cx - 3, _cy - 3, _cx + 3, _cy + 3], outline=255, width=1)
        _cid.ellipse([_cx - 1, _cy - 1, _cx + 1, _cy + 1], fill=255)
        _city_n += 1
_city = _city.filter(ImageFilter.GaussianBlur(0.35))
_citym = np.array(_city) > 30
_citym &= LAND

# 强度：城点要看得见（它是本轮抑制都城名后的唯一都城标识），但仍**低于海岸线
# 0.70** —— 海岸是地图轮廓，必须强于任何内部细节（中途误设 0.90 造成层级倒置）。
A_CITY = 0.62
_w = (_citym.astype(np.float32) * A_CITY)[..., None]
L0 = L0 * (1 - _w) + INK[None, None, :] * _w

# 强度：注意运行时 L1 归属色是 **alpha=216（85% 不透明，为保纸纹）**，
# 所以底图细节只剩约 15% 透出来。第一版按「远低于海岸线 0.70」来定强度
# （0.11~0.20），在页面上几乎看不见 —— 数值上克制、视觉上等于没做。
# 现按「透出后仍可读」反推，但**海岸线 0.70 是上限**：它是地图的轮廓，必须
# 比任何内部细节都强。中途把城点定到 0.90，结果城点比海岸线还重，层级反了，
# 已被 M14d 断言挡住并改回。
A_RIVER, A_ROAD, A_STIP = 0.55, 0.45, 0.30
for _m, _a in ((_stipple, A_STIP), (_road, A_ROAD), (_river, A_RIVER)):
    _w = (_m.astype(np.float32) * _a)[..., None]
    L0 = L0 * (1 - _w) + INK[None, None, :] * _w

_det_detail = {
    "riverPx": int(_river.sum()), "roadPx": int(_road.sum()),
    "stipplePx": int(_stipple.sum()), "cityDotPx": int(_citym.sum()),
    "cityDots": _city_n,
    "alpha": {"river": A_RIVER, "road": A_ROAD, "stipple": A_STIP, "city": A_CITY},
    "roadNodes": len(_nodes),
    "note": "全部裁到陆地内并避开旧国界带与文字框；不含任何国色/国名，"
            "故吞并后依然成立（地理不随归属改变）",
}
print("疆域内部细节：水系 %d px / 驿道 %d px（%d 节点）/ 皴点 %d px / 城点 %d 枚"
      % (_river.sum(), _road.sum(), len(_nodes), _stipple.sum(), _city_n))

# 指标文件最后写：这样 interiorDetail 也在里面（tests/test-qx-map.js 的 M12 消费它）
_GHOST["interiorDetail"] = _det_detail
(PREV / "ghost-metric.json").write_text(
    json.dumps(_GHOST, ensure_ascii=False, indent=1), encoding="utf-8")

# 题款「春秋争霸」：黑底白字 -> 纸面墨字 + 淡赭框 + 朱砂印（品牌题款，静态保留）
x0, y0, x1, y1 = LAB["title"][0]["bbox"]
pl = lum[y0:y1, x0:x1]
L0[y0:y1, x0:x1] = np.where((pl > .45)[..., None], INK[None, None, :], PAPER[None, None, :])
for sl in (L0[y0:y0 + 2, x0:x1], L0[y1 - 2:y1, x0:x1],
           L0[y0:y1, x0:x0 + 2], L0[y0:y1, x1 - 2:x1]):
    sl[:] = MOAN
seal = (((base[y0:y1, x0:x1, 0] - base[y0:y1, x0:x1, 1])
         * (1 - base[y0:y1, x0:x1, 2]) > .18) & (base[y0:y1, x0:x1, 0] > .30))
L0[y0:y1, x0:x1][seal] = np.array([0.847, 0.251, 0.184], np.float32)

Image.fromarray((np.clip(L0, 0, 1) * 255).round().astype(np.uint8)).save(
    ASSETS / "qx-map-terrain.png")
print("qx-map-terrain.png  地形 %.0f%%" % (100 * terrain.mean()))

# ═══ 2. 字形图集（白墨 alpha，shelf 打包） ═════════════════════
items = []
for r_, v in sorted(((int(k), v) for k, v in LAB["nations"].items())):
    items.append({"kind": "nation", "rid": r_, "name": v["name"],
                  "text": v["text"], "layout": v["layout"],
                  "src": v["glyph"], "bbox": v["bbox"]})
for r_, lst in sorted((int(k), v) for k, v in LAB["places_by_rid"].items()):
    for p in lst:
        # MAP_INTERIOR_CAPITAL_QI_20260930：与国名重复的都城名不再出字。
        # 原图的 ⊙ 城邑圆点属于底图，本就不经过这里，故抑制文字后圆点仍在 ——
        # 「国名 + ⊙」正是古地图表达都城的常规手法。
        if p.get("suppress"):
            continue
        items.append({"kind": p["kind"], "rid": r_, "text": p["text"],
                      "layout": "row", "src": p["glyph"], "bbox": p["bbox"],
                      **({"geo": p["geo"]} if p.get("geo") else {}),
                      **({"render": p["render"]} if p.get("render") else {}),
                      **({"shape": p["shape"]} if p.get("shape") else {}),
                      # MAP_CAPITAL_SEMANTIC_AUDIT_20260930：语义类型与依据
                      # 必须进运行时清单，否则测试只能验证「名字」，验证不了
                      # 「这个名字到底是不是一座城」。
                      **({"sem_type": p["sem_type"]} if p.get("sem_type") else {}),
                      **({"sem_basis": p["sem_basis"]} if p.get("sem_basis") else {}),
                      **({"sem_note": p["sem_note"]} if p.get("sem_note") else {}),
                      **({"style": p["style"]} if p.get("style") else {}),
                      **({"text_was": p["text_was"]} if p.get("text_was") else {})})
for s in LAB["sea"]:
    items.append({"kind": "sea", "rid": 0, "text": s["text"],
                  "layout": s["layout"], "src": s["glyph"], "bbox": s["bbox"]})
items.append({"kind": "title", "rid": None, "text": LAB["title"][0]["text"],
              "layout": LAB["title"][0]["layout"],
              "src": LAB["title"][0]["glyph"], "bbox": LAB["title"][0]["bbox"]})

AW = 1024
PAD = 2
x = y = rowh = 0
for it in items:
    a = np.load(PREV / it["src"]).astype(np.float32)
    a = (a > .5).astype(np.float32)
    th, tw = a.shape
    if x + tw + PAD > AW:
        x = 0
        y += rowh + PAD
        rowh = 0
    it["_w"], it["_h"] = int(tw), int(th)
    it["_x"], it["_y"] = int(x), int(y)
    x += tw + PAD
    rowh = max(rowh, th)
AH = y + rowh + PAD
atlas = np.zeros((AH, AW, 4), np.uint8)
atlas[:, :, 3] = 255
for it in items:
    a = np.load(PREV / it["src"]).astype(np.float32)
    al = np.clip(a, 0, 1)
    gx0, gy0 = it["_x"], it["_y"]
    gh, gw = it["_h"], it["_w"]
    tile = atlas[gy0:gy0 + gh, gx0:gx0 + gw]
    tile[:, :, 0:3] = 255
    tile[:, :, 3] = (al * 255).round().astype(np.uint8)
Image.fromarray(atlas, "RGBA").save(ASSETS / "qx-map-glyphs.png")
# file:// 下每个文件都是独立源：把 file:// 图片 drawImage 进 canvas 会**污染**画布，
# 之后 toDataURL 会抛 SecurityError。地形层只做 <image href>，不碰画布，可以走文件路径；
# 但字形图集必须进 canvas，所以内联成 data: URI（data: 不污染画布）。
ATLAS_B64 = base64.b64encode(
    (ASSETS / "qx-map-glyphs.png").read_bytes()).decode("ascii")
print("qx-map-glyphs.png   %dx%d  %d 项（并内联为 data: URI）" % (AW, AH, len(items)))

# 掩膜也内联：map-mask.js 用 const 声明 MASK_B64，那是**全局词法绑定**、
# 不是 window 的属性，运行时读不到；用 eval 去读又违反本仓「不把文本当代码」
# 的铁律（core 的 E6 测试就在盯这个）。所以直接自带一份掩膜，零依赖、零 eval。
MASK_B64 = base64.b64encode((R / "mask.png").read_bytes()).decode("ascii")
print("mask.png            内联为 data: URI（%.0f KB base64）" % (len(MASK_B64) / 1024))

# ═══ 3. 清单 JS ═══════════════════════════════════════════════
# 归属色板。DESIGN.md 印章 Rule：朱砂 ≤10%，只给玩家（秦）。
# 其余 31 国用低饱和淡彩，且**按地理成片**（北方草原淡墨、东南石绿、
# 西北/西域藤黄、中原石青），这样相邻国仍能分辨又不吵。
PIG = {"朱砂": [200, 74, 56], "石青": [104, 138, 160], "石绿": [136, 160, 132],
       "藤黄": [206, 184, 134], "淡墨": [150, 150, 146],
       "黛": [110, 118, 138], "苔": [150, 166, 124], "赭": [186, 156, 124],
       "黛蓝": [122, 142, 170], "缃叶": [204, 190, 138]}
NATION_PIG = {
    17: "朱砂",                                     # 秦 = 玩家，全图唯一朱砂
    18: "藤黄", 9: "石青", 8: "石青", 20: "石青", 16: "缃叶", 15: "赭",
    19: "赭", 11: "苔", 10: "苔", 12: "石绿", 13: "石绿", 23: "石绿",
    24: "苔", 27: "苔", 30: "石绿", 31: "石绿", 32: "藤黄", 14: "黛",
    2: "藤黄", 3: "藤黄", 21: "赭", 22: "缃叶", 25: "赭", 26: "缃叶",
    1: "淡墨", 4: "淡墨", 5: "淡墨", 6: "淡墨", 7: "黛", 28: "苔", 29: "黛蓝",
}
assert len(NATION_PIG) == 32, "归属色板必须覆盖 32 国，实际 %d" % len(NATION_PIG)

# 国界段：压成扁平数组，省体积
segs = BR["segments"]
flat = []
for s in segs:
    flat += [s["a"], s["b"], round(s["x1"], 1), round(s["y1"], 1),
             round(s["x2"], 1), round(s["y2"], 1)]

manifest = {
    "size": [W, H],
    # 运行时由 pages/game-shell.html 加载，资产在 ../assets/ —— 必须带 ../ 前缀，
    # 否则相对页面解析会 404（实测 ERR_FILE_NOT_FOUND）。
    "atlas": "data:image/png;base64," + ATLAS_B64,
    "mask": "data:image/png;base64," + MASK_B64,
    "terrain": "../assets/qx-map-terrain.png",
    "atlasSize": [AW, AH],
    "names": names,
    "pigments": PIG,
    "nationPig": NATION_PIG,
    "downgrade": LAB["downgrade"],
    # MAP_CAPITAL_NAMES_REVISION_20260930：把「改名/修正记录」带进运行时清单，
    # 测试与 verify 要能核对「哪些改了名、从什么改成什么、为什么」。
    # 注意：上一轮曾用 suppressed_redundant_capitals（把都城名藏成城点），
    # 那套做法已被 Codex 验收否决 —— 本轮不再抑制任何地名，30 条全部出字。
    "renamed_capitals": LAB.get("renamed_capitals", []),
    # MAP_CAPITAL_SEMANTIC_AUDIT_20260930：把「语义类型 + 依据」和「字形风格实测」
    # 一并带进运行时清单 —— 测试与浏览器回归要能直接核对**类型**与**墨色**，
    # 不能只靠文档承诺「看起来对」。
    "semantic_audit": LAB.get("semantic_audit", {}),
    "glyph_style": LAB.get("glyph_style", {}),
    "items": [{k: v for k, v in it.items() if k not in ("src", "bbox")} | {
        "ax": it["_x"], "ay": it["_y"], "aw": it["_w"], "ah": it["_h"],
        "bx": it["bbox"][0], "by": it["bbox"][1],
        "bw": it["bbox"][2] - it["bbox"][0], "bh": it["bbox"][3] - it["bbox"][1]}
        for it in items],
    "borders": {"flat": flat, "count": len(segs)},
}
js = ("/* 由 _seed-tmp/dm7-genassets.py 生成 —— 请勿手改。\n"
      "   数据源：preview/dynamic-map/labels-integrated.json（B 会话 66 项校对）\n"
      "   + borders.json。file:// 安全：不含 fetch / import。 */\n"
      "window.QXMAP_DATA=" + json.dumps(manifest, ensure_ascii=False,
                                        separators=(",", ":")) + ";\n")
(ASSETS / "qx-map-data.js").write_text(js, encoding="utf-8")
print("qx-map-data.js      %d 项 / %d 国界段 / %.0f KB"
      % (len(items), len(segs), len(js) / 1024))
