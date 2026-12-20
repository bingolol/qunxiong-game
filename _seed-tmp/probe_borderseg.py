"""边界段两侧 rid 的离线预计算（NAT_BORDER_D → 分段 + (ridA, ridB)）
只用 顶点坐标 + mask.png，不描边、不手工标注。

算法
  对每条子路径的每段 (p_i, p_i+1)：
    中点 m、线段法向 n（由相邻三点算出，避免折角处抖动）
    沿 ±n 偏移 k∈[2,6]，各取一小窗多数票得到左右 rid
    两侧都 ∈[2,33] 且互异 → 这是「陆地国界」，记 (a,b)
    任一侧是 0/1（海）→ 海岸线段，丢弃
    取不到稳定值 → unresolved

输出  border-segments.json（独立文件，供审阅）
"""
import json
import math
import re
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
ASSETS = ROOT / "qunxiong-main-ui.design" / "assets"
OUT = Path(r"C:\Users\Administrator\AppData\Local\Temp\opencode\ownership-demo")
OUT.mkdir(parents=True, exist_ok=True)

rid = np.array(Image.open(ROOT / "mask.png"))[:, :, 0]
H, W = rid.shape
LAND = rid >= 2
sea = (rid == 0) | (rid == 1)

src = (ASSETS / "map-borders.js").read_text("utf-8")
d = re.search(r'"NAT_BORDER_D":"([^"]*)"', src).group(1)
subpaths = []
for chunk in d.split("M"):
    chunk = chunk.strip()
    if not chunk:
        continue
    pts = [(float(a), float(b)) for a, b in re.findall(r"([-\d.]+),([-\d.]+)", chunk)]
    if len(pts) >= 2:
        subpaths.append(pts)


def rid_at(x, y, r=1):
    x0, y0 = int(round(x)), int(round(y))
    if not (0 <= x0 < W and 0 <= y0 < H):
        return 0
    patch = rid[max(0, y0 - r):y0 + r + 1, max(0, x0 - r):x0 + r + 1]
    if patch.size == 0:
        return 0
    v = Counter(patch.ravel().tolist()).most_common(1)[0][0]
    return int(v)


segs, unresolved, coast_drop = [], 0, 0
for si, pts in enumerate(subpaths):
    n = len(pts)
    for i in range(n - 1):
        ax, ay = pts[i]
        bx, by = pts[i + 1]
        px, py = pts[i - 1] if i > 0 else pts[i]
        nx2, ny2 = pts[i + 2] if i + 2 < n else pts[i + 1]
        # 法向：由前后方向差求平均，避开折角
        v1 = (bx - ax, by - ay)
        v2 = (nx2 - px, ny2 - py)
        tx, ty = v1[0] + v2[0], v1[1] + v2[1]
        L = math.hypot(tx, ty) or 1.0
        nx, ny = -ty / L, tx / L
        mx, my = (ax + bx) / 2.0, (ay + by) / 2.0
        left, right = [], []
        for k in (2, 3, 4, 5, 6):
            left.append(rid_at(mx + nx * k, my + ny * k))
            right.append(rid_at(mx - nx * k, my - ny * k))
        cl = Counter(left).most_common(1)[0][0]
        cr = Counter(right).most_common(1)[0][0]
        if cl <= 1 or cr <= 1:
            coast_drop += 1
            continue
        if cl == cr:
            unresolved += 1
            continue
        a, b = sorted((cl, cr))
        segs.append({"si": si, "i": i, "a": int(a), "b": int(b),
                     "x1": ax, "y1": ay, "x2": bx, "y2": by})

# ── 验收 ────────────────────────────────────────────────────
covered = len(segs) + unresolved + coast_drop
print("段总数 %d = 陆地国界 %d + 海岸丢弃 %d + 未定 %d"
      % (covered, len(segs), coast_drop, unresolved))
print("陆地国界占比 %.2f%%   未定占比 %.3f%%"
      % (100 * len(segs) / covered, 100 * unresolved / covered))

# 1) 每段两侧必须是不同且合法的陆块
bad = [s for s in segs if not (2 <= s["a"] <= 33 and 2 <= s["b"] <= 33 and s["a"] != s["b"])]
print("验收1 非法段（应 0）: %d" % len(bad))

# 2) 覆盖完整性：path 推出的邻接对 ⊆ mask 推出的邻接对
path_pairs = {(s["a"], s["b"]) for s in segs}
adj = set()
ys, xs = np.nonzero(LAND)
rr = rid[ys, xs]
sh = np.roll(rr, 1)
m = (rr != sh) & (sh >= 2) & (rr >= 2)
for a, b in zip(rr[m].tolist(), sh[m].tolist()):
    adj.add(tuple(sorted((a, b))))
print("验收2 path 邻接对 %d / mask 邻接对 %d   path 越界对 %d"
      % (len(path_pairs), len(adj), len(path_pairs - adj)))
missing = adj - path_pairs
print("      mask 有而 path 无的邻接对 %d 个" % len(missing))

# 3) 三国交点：统计每条子路径的端点（应为海岸或交点）
ends = []
for si, pts in enumerate(subpaths):
    ends.append((si, rid_at(*pts[0]), rid_at(*pts[-1])))
trib = sum(1 for _, a, b in ends if a >= 2 and b >= 2 and a != b)
print("验收3 子路径端点数 %d（起点-终点同为陆块且不同 = 可能的三国交点 %d）"
      % (len(ends), trib))

# 4) 岛屿：整条子路径若两侧都是海 -> 全部丢弃
isl = [si for si, pts in enumerate(subpaths)
       if all(rid_at((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2) <= 1
              for i in range(min(len(pts) - 1, 40)))]
print("验收4 完全被判定为海岸的子路径 %d 条（岛屿/飞地）" % len(isl))

# 5) 每对邻国的段数分布，找异常
cnt = Counter((s["a"], s["b"]) for s in segs)
print("验收5 邻接对段数 最少/最多 = %d / %d"
      % (min(cnt.values()) if cnt else 0, max(cnt.values()) if cnt else 0))

# 6) 反查：某 rid 是否完全没出现在任何段里
appear = set()
for s in segs:
    appear.add(s["a"]); appear.add(s["b"])
allr = set(range(2, 34))
print("验收6 未出现在任何边界段里的 rid: %s" % sorted(allr - appear))

(OUT / "border-segments.json").write_text(
    json.dumps(segs, ensure_ascii=False), encoding="utf-8")
print("\nsaved", OUT / "border-segments.json", len(segs), "段")
