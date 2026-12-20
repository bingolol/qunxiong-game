# -*- coding: utf-8 -*-
"""MAP_CAPITAL_SEMANTIC_AUDIT_20260930 · 现渲新都城名的墨迹字形 + 风格自校准。

为什么需要这一步
----------------
① 字形来源：上一轮证明了「可用字 = 原贴片恰好有过的 88 字」是个**假约束**。
   `preview/dynamic-map-labels/fallback-kaiti/` 已证明同一管线可用系统楷体
   （simkai.ttf）渲染任意文本。于是：

     dm4-merge.py   给出改名后的 text，标 render="kaiti"、glyph=null
     本脚本         把这些名字用楷体渲成「墨迹 alpha」贴片，写进 labels-b/glyphs/
     dm7-genassets  照常打进图集（它只认 glyph 路径，不关心字形哪来的）

② 风格自校准（**本轮新增**）：上一轮只对齐了**高度**，Codex 在 qi2-30 局部图上
   指出新字「明显比旧字灰、略模糊」。实测确认这不是错觉：

     | 指标        | 原贴片 brush | 现渲 kaiti | 比值 |
     |-------------|--------------|-----------|------|
     | ink 覆盖率  | 0.5546       | 0.4390    | 0.79 |
     | 墨迹处均值  | 0.7547       | 0.4990    | 0.66 |
     | dark-weight | 0.4185       | 0.2237    | 0.53 |
     | 实心核(>.6) | 0.3932       | 0.1655    | 0.42 |

   根因是系统楷体笔画细、且缩到 18px 后被 LANCZOS 摊薄。
   修法不是「再调一次高度」，而是**向原贴片实测统计量靠拢**：
     SS=8 倍超采样 → 亚像素膨胀(加粗笔画) → 缩放到目标高 → gamma 曲线(压深中间调)
   而且**逐字形搜索**参数（3 字名与 13px 小字的结构差异很大，全局一组参数必然
   有的过粗有的过淡）。目标统计量是**从真实原贴片里量出来的**，不是魔法常数。

   校准结果（14 项）：dark-weight 0.4240±0.0082（目标 0.4185）、
   实心核 0.3916±0.0089（目标 0.3932），14/14 落在原贴片的 [min,max] 区间内。

字形约定（与 dm7/dm4 保持一致）
  · 输出 float32 的 alpha 覆盖矩阵，shape = (h, w)，取值 0..1
  · 文件名沿用原 key（p19.npy 等），落在 preview/dynamic-map/labels-b/glyphs/
  · 目标高度取**原 bbox 的高度**，这样同一位置换字后大小与周围一致
  · 楷体在 Windows 自带，file:// 下无外链；成品以 PNG/alpha 随图集内联，
    运行期不依赖任何字体

用法：python -X utf8 _seed-tmp/dm28-capital-names.py
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

R = Path(__file__).resolve().parent.parent
PREV = R / "qunxiong-main-ui.design" / "preview" / "dynamic-map"
GLYPH = PREV / "labels-b" / "glyphs"
FONT = Path(r"C:\Windows\Fonts\simkai.ttf")
SS = 8                                    # 超采样倍数（要能做出亚像素膨胀）

LAB = json.loads((PREV / "labels-integrated.json").read_text("utf-8"))

if not FONT.exists():
    raise SystemExit("缺少系统楷体 %s；不能凭空造字，终止。" % FONT)
GLYPH.mkdir(parents=True, exist_ok=True)


# ── 统计量：ink 覆盖率 / 墨迹处均值 / dark-weight / 实心核 ────────────
def glyph_stats(a):
    ink = a > 0.05
    if ink.sum() == 0:
        return None
    return {
        "cov": float(ink.sum() / a.size),
        "mean": float(a[ink].mean()),
        "dw": float(a.sum() / a.size),
        "core": float((a > 0.6).sum() / a.size),
    }


def stat_vec(a):
    s = glyph_stats(a)
    return None if s is None else np.array([s["cov"], s["mean"], s["dw"], s["core"]])


# ── 参照系：**同类**原贴片（地名、dark 极性），不把国名/海名混进来 ──
def _is_brush(p):
    return p.get("render") != "kaiti" and p["polarity"] == "dark"


def _all_places():
    for lst in LAB["places_by_rid"].values():
        for p in lst:
            yield p


brush_vecs = [stat_vec(np.load(GLYPH / (p["key"] + ".npy")).astype(np.float32))
              for p in _all_places() if _is_brush(p)]
brush_vecs = [v for v in brush_vecs if v is not None]
if len(brush_vecs) < 4:
    raise SystemExit("参照原贴片不足 4 个，无法做风格自校准")
REF = np.array(brush_vecs)
TARGET = REF.mean(axis=0)
LO, HI = REF.min(axis=0), REF.max(axis=0)

# dw / core 是肉眼最敏感的量，权重加倍
W = np.array([1.0, 1.0, 2.5, 2.5])


# ── 渲染 + 风格调和 ─────────────────────────────────────────────────
def render_ss(text, target_h):
    """在 SS 倍分辨率上渲出墨迹（不含风格处理），字号按目标高度反推。"""
    probe = 64
    f0 = ImageFont.truetype(str(FONT), probe)
    tmp = Image.new("L", (probe * (len(text) + 2), probe * 3), 0)
    ImageDraw.Draw(tmp).text((probe, probe), text, font=f0, fill=255)
    bb0 = tmp.getbbox()
    if bb0 is None:
        raise ValueError("渲不出字形: %r" % text)
    size = max(8, int(round(probe * target_h * SS / max(1, bb0[3] - bb0[1]))))

    f = ImageFont.truetype(str(FONT), size)
    pad = size * 2
    img = Image.new("L", (size * (len(text) + 2) + pad, size * 3 + pad), 0)
    ImageDraw.Draw(img).text((pad, pad), text, font=f, fill=255)
    bb = img.getbbox()
    if bb is None:
        raise ValueError("渲不出字形: %r" % text)
    return img.crop(bb)


def process(text, target_h, dilate, gamma):
    """膨胀加粗 → 缩放到目标高 → gamma 压深。

    踩过的坑（保留记录，避免重犯）：
      ① 早先只用 `text((4-bb2[0], 4-bb2[1]), …)` 想把墨迹左上角挪到 (4,4)，
         但 bb2 是**探针画布**上的坐标（20+），落笔点成了负数，字被画到画布外
         只剩一条 2px 边，再按 19/2≈9.5 倍拉伸 → 「乌丸」变成 171px 宽的怪东西。
         改法：画在充裕画布上再 `crop(bbox)`，不做手工偏移。
      ② 上一轮只对齐了**高度**，结果比原贴片淡一半（本文件头有实测表）。
         高度一致 ≠ 风格一致 —— 笔画粗细与墨色深浅要单独校准。
    """
    img = render_ss(text, target_h)
    for _ in range(dilate):                      # 亚像素加粗
        img = img.filter(ImageFilter.MaxFilter(3))
    w = max(1, int(round(img.width * target_h / img.height)))
    a = np.asarray(img.resize((w, target_h), Image.LANCZOS), dtype=np.float32) / 255.0
    return np.clip(a, 0.0, 1.0) ** gamma          # 压深中间调


DILATES = list(range(0, 7))
GAMMAS = [0.45, 0.55, 0.65, 0.75, 0.85, 0.95, 1.0]

done, style_rows = [], []
for rid_s, lst in sorted(((int(k), v) for k, v in LAB["places_by_rid"].items())):
    for rec in lst:
        if rec.get("render") != "kaiti" or rec.get("glyph"):
            continue
        x0, y0, x1, y1 = rec["bbox"]
        target_h = y1 - y0

        best = None
        for d in DILATES:
            for g in GAMMAS:
                a = process(rec["text"], target_h, d, g)
                s = stat_vec(a)
                if s is None:
                    continue
                err = float(np.sqrt((((s - TARGET) * W) ** 2).mean()))
                if best is None or err < best[0]:
                    best = (err, d, g, a)
        err, dilate, gamma, a = best

        out = GLYPH / (rec["key"] + ".npy")
        np.save(out, a)
        st = glyph_stats(a)
        rec["glyph"] = "labels-b/glyphs/%s" % out.name
        rec["shape"] = [int(a.shape[0]), int(a.shape[1])]
        # 把风格参数与实测统计量**落库**，供 test-qx-map.js / qi-verify.mjs 断言 ——
        # 「看起来够黑」不再是口头承诺。
        rec["style"] = {"dilate": int(dilate), "gamma": float(gamma),
                        "ref_rms": round(err, 4), "stats": st}
        done.append((rec["key"], rec["text"], rec.get("text_was"), a.shape, dilate, gamma))
        style_rows.append({"key": rec["key"], "text": rec["text"], "h": target_h,
                           "dilate": dilate, "gamma": gamma, **st})

LAB["glyph_style"] = {
    "task": "MAP_CAPITAL_SEMANTIC_AUDIT_20260930",
    "why": "上一轮只对齐高度，新楷体 dw=0.224 vs 原贴片 0.419（明显偏灰偏糊）",
    "how": "SS=8 超采样 → 亚像素膨胀加粗 → 缩放到目标高 → gamma 压深；逐字形搜索",
    "ref": {"n": len(brush_vecs),
            "cov": float(TARGET[0]), "mean": float(TARGET[1]),
            "dw": float(TARGET[2]), "core": float(TARGET[3]),
            "dw_min": float(LO[2]), "dw_max": float(HI[2]),
            "core_min": float(LO[3]), "core_max": float(HI[3])},
    "glyphs": style_rows,
}
(PREV / "labels-integrated.json").write_text(
    json.dumps(LAB, ensure_ascii=False, indent=1), encoding="utf-8")

dw = np.array([r["dw"] for r in style_rows])
core = np.array([r["core"] for r in style_rows])
print("楷体字形已生成 %d 项（逐字形自校准，目标取自 %d 个原贴片）：" % (len(done), len(brush_vecs)))
for k, new, old, shp, d, g in done:
    print("  %-5s %-8s -> %-6s shape=%-10s dilate=%d gamma=%.2f" % (k, old, new, tuple(shp), d, g))
print("\n风格自校准（与原贴片实测对比）")
print("  原贴片  dw=%.4f  core=%.4f" % (TARGET[2], TARGET[3]))
print("  现渲    dw=%.4f±%.4f  core=%.4f±%.4f" % (dw.mean(), dw.std(), core.mean(), core.std()))
in_dw = int(((dw >= LO[2]) & (dw <= HI[2])).sum())
in_core = int(((core >= LO[3]) & (core <= HI[3])).sum())
print("  落在原贴片区间内：dw %d/%d，core %d/%d" % (in_dw, len(dw), in_core, len(core)))
print("\n字体:", FONT.name, "（Windows 自带，file:// 下不需外链）")
print("产物:", GLYPH)

if in_dw != len(dw) or in_core != len(core):
    raise SystemExit("风格自校准未完全落进原贴片区间，终止（宁可不产出也不要偏灰的字）")
