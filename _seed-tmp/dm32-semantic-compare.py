# -*- coding: utf-8 -*-
"""MAP_CAPITAL_SEMANTIC_AUDIT_20260930 · 8 处地名的 BEFORE/AFTER 同视口对照图。

前后两图由 verify/dynamic-map/qi3-capture.mjs 用**同一段代码、同一窗口**
渲染，只换地图数据源（生产 vs stage2-backup/qi3-semantic-20260930 快照），
地图框几何实测一致（1056x822），故可直接上下并排比较。
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

R = Path(__file__).resolve().parent.parent
OUT = R / "verify" / "dynamic-map"

REGIONS = [
    ("qi3-10-占城", "占城", "占城城 → 真腊 → 新州", "真腊 = 高棉 Chenla，在占城之南的**另一个政权**"),
    ("qi3-11-闽", "闽", "闽越（族群名）→ 东冶", "《史记·东越列传》「都东冶」，即今福州冶城"),
    ("qi3-12-东胡", "东胡", "东胡城 → 乌丸 → 柳城", "乌丸是**部族名**，不能是一座城；柳城为辽西郡治"),
    ("qi3-13-天竺", "天竺", "华氏城 → 王舍城", "华氏城是**安息**之城，非天竺；王舍城为摩揭陀国都"),
    ("qi3-14-大夏", "大夏", "大夏城 → 朔方 → 蓝市", "朔方是**汉朝**朔方郡；他国行政区名，已弃"),
    ("qi3-15-扶余", "扶余", "扶余城 → 沃野 → 农安", "沃野是汉朔方郡属县，在乌桓/匈奴地，非扶余"),
    ("qi3-16-狮子国", "狮子国", "狮子城 → 金洲 → 象城", "金洲是泛称区域；象城为**架空**（已注明）"),
    ("qi3-17-郑", "郑", "郑城 → 新郑（保留）", "用户点名保留；《郑世家》都新郑"),
]

SC = 2
f_t = ImageFont.truetype("C:/Windows/Fonts/simhei.ttf", 15)
f_s = ImageFont.truetype("C:/Windows/Fonts/simhei.ttf", 12)
f_h = ImageFont.truetype("C:/Windows/Fonts/simhei.ttf", 20)

tiles = []
for base, nation, chain, why in REGIONS:
    b = Image.open(OUT / (base + "-BEFORE.jpeg"))
    a = Image.open(OUT / (base + "-AFTER.jpeg"))
    # 统一成同一尺寸，否则左右两列的贴图高度不一致，文字基线也参差不齐
    size = (max(b.width, a.width), max(b.height, a.height))
    if b.size != size:
        b = b.resize(size, Image.LANCZOS)
    if a.size != size:
        a = a.resize(size, Image.LANCZOS)
    tiles.append((base, nation, chain, why, b, a))

CW = max(t[4].width for t in tiles) * SC
CH = max(t[4].height for t in tiles) * SC
PAD_X, PAD_TOP = 30, 172
ROW = CH + 126
H = PAD_TOP + len(tiles) * ROW + 26
W = PAD_X * 2 + CW * 2 + 40

# 说明文字里的 ** 是给 Markdown 读者看的强调，成图里要还原成真下划线效果，
# 直接打印会露出星号 —— 这里去掉星号、换成书名号式括注。
def plain(s):
    for a,b in [("**另一个政权**","【另一个政权】"),("**部族名**","【部族名】"),
                ("**安息**","【安息】"),("**汉朝**","【汉朝】"),("**架空**","【架空】")]:
        s = s.replace(a,b)
    return s.replace("**","")


img = Image.new("RGB", (W, H), (246, 243, 236))
d = ImageDraw.Draw(img)
d.text((PAD_X, 20), "都城名语义审查 · 8 处 BEFORE / AFTER 同视口对照", font=f_h, fill=(18, 18, 18))
d.text((PAD_X, 50),
       "两图由同一段脚本、同一窗口渲染，地图框几何实测一致（1056x822）；唯一差别是地图数据源。",
       font=f_s, fill=(80, 80, 80))
d.text((PAD_X, 70),
       "地形层与渲染器 qx-map.js 已核实与快照【字节级一致】（605da2ba / 0104a551），差异只可能来自地名数据本身。",
       font=f_s, fill=(80, 80, 80))
d.text((PAD_X, 94), "左列 BEFORE（本轮之前）", font=f_t, fill=(150, 60, 40))
d.text((PAD_X + 300, 94), "右列 AFTER（本轮之后）", font=f_t, fill=(30, 90, 50))
d.text((PAD_X, 118), "注：BEFORE 里的新楷体明显偏灰 —— 那正是 Codex 在 qi2-30 上指出的问题；"
                     "AFTER 已做风格自校准（见 qi3-20 字形风格对比）。", font=f_s, fill=(95, 95, 95))
d.line([(PAD_X, PAD_TOP - 14), (W - PAD_X, PAD_TOP - 14)], fill=(210, 202, 188))

for i, (base, nation, chain, why, b, a) in enumerate(tiles):
    y = PAD_TOP + i * ROW
    d.text((PAD_X, y - 28), "%s · %s" % (nation, chain), font=f_t, fill=(18, 18, 18))
    for j, (im, lab) in enumerate(((b, "BEFORE"), (a, "AFTER"))):
        x = PAD_X + j * (CW + 40)
        big = im.resize((im.width * SC, im.height * SC), Image.LANCZOS)
        img.paste(big, (x, y))
        d.rectangle([x - 1, y - 1, x + big.width, y + big.height], outline=(205, 197, 182))
        d.text((x + 4, y + big.height + 4), lab, font=f_s,
               fill=(150, 60, 40) if lab == "BEFORE" else (30, 90, 50))
    d.text((PAD_X, y + CH + 10), plain(why), font=f_s, fill=(95, 95, 95))

out = OUT / "qi3-30-地名改名-8处前后对照.png"
img.save(out)
print("前后对照:", out, img.size)
