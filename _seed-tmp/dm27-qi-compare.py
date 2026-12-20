# -*- coding: utf-8 -*-
"""QI 前后对照拼版（BEFORE / AFTER 同视口截图）。

用法：python -X utf8 _seed-tmp/dm27-qi-compare.py
输出：verify/dynamic-map/qi-30-前后对照-全图.png
      verify/dynamic-map/qi-31-前后对照-局部.png（齐 / 郑 / 占城 三组）
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

R = Path(r"C:\Users\Administrator\Desktop\qunxiong")
V = R / "verify" / "dynamic-map"
PAD, GAP, BAR = 14, 18, 30

PAIRS_FULL = [("qi-00-BEFORE-全图-开局.jpeg", "qi-10-AFTER-全图-开局.jpeg")]
PAIRS_ZOOM = [
    ("qi-01-BEFORE-齐字位置.jpeg", "qi-11-AFTER-齐字位置.jpeg", "齐：原落在西北窄颈、紧贴燕界 → 移到半岛腹地"),
    ("qi-02-BEFORE-郑城叠词.jpeg", "qi-12-AFTER-郑城去叠词.jpeg", "郑：国名「郑」+ 都城「郑城」叠字 → 只留国名 + 城邑点"),
    ("qi-03-BEFORE-占城城叠词.jpeg", "qi-13-AFTER-占城城去叠词.jpeg", "占城：国名「占城」+ 都城「占城城」三重叠字 → 只留国名 + 城邑点"),
]


def font(sz):
    for p in (r"C:\Windows\Fonts\msyh.ttc", r"C:\Windows\Fonts\simhei.ttf"):
        if Path(p).exists():
            return ImageFont.truetype(p, sz)
    return ImageFont.load_default()


def sheet(pairs, out, w_each=None):
    ims = []
    for a, b, *rest in pairs:
        ia, ib = Image.open(V / a).convert("RGB"), Image.open(V / b).convert("RGB")
        if w_each:
            h = int(ia.height * w_each / ia.width)
            ia = ia.resize((w_each, h), Image.LANCZOS)
            ib = ib.resize((w_each, h), Image.LANCZOS)
        ims.append((ia, ib, rest[0] if rest else ""))
    w = max(i[0].width for i in ims) + max(i[1].width for i in ims) + GAP
    rowh = max(max(i[0].height for i in ims), max(i[1].height for i in ims))
    H = len(ims) * (rowh + BAR + PAD) + PAD
    S = Image.new("RGB", (w + PAD * 2, H), (22, 22, 25))
    d = ImageDraw.Draw(S)
    f = font(19)
    y = PAD
    for ia, ib, cap in ims:
        d.text((PAD, y), cap, font=f, fill=(235, 225, 205))
        d.text((PAD, y + 22), "BEFORE", font=font(15), fill=(235, 120, 110))
        d.text((PAD + ia.width + GAP, y + 22), "AFTER", font=font(15), fill=(140, 215, 155))
        S.paste(ia, (PAD, y + BAR))
        S.paste(ib, (PAD + ia.width + GAP, y + BAR))
        d.rectangle([PAD - 1, y + BAR - 1, PAD + ia.width, y + BAR + ia.height],
                    outline=(120, 55, 50), width=2)
        d.rectangle([PAD + ia.width + GAP - 1, y + BAR - 1,
                     PAD + ia.width + GAP + ib.width, y + BAR + ib.height],
                    outline=(55, 115, 70), width=2)
        y += rowh + BAR + PAD
    S.save(out)
    print("%s  %dx%d" % (out.name, S.width, S.height))


sheet(PAIRS_FULL, V / "qi-30-前后对照-全图.png")
sheet(PAIRS_ZOOM, V / "qi-31-前后对照-局部.png")
