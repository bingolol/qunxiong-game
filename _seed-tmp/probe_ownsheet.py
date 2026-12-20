"""吞并前/后 并排对照图（独立预览文件）"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

D = Path(r"C:\Users\Administrator\AppData\Local\Temp\opencode\ownership-demo")
A = np.array(Image.open(D / "1-before.png").convert("RGB"))
B = np.array(Image.open(D / "2-after.png").convert("RGB"))
H, W = A.shape[:2]

Z = 0.62
w, h = int(W * Z), int(H * Z)
a = np.array(Image.fromarray(A).resize((w, h), Image.LANCZOS))
b = np.array(Image.fromarray(B).resize((w, h), Image.LANCZOS))

TOP = 96
NOTES = [
    "吞并前：32 国各守其土，红色为「不同 owner 的陆界」",
    "吞并后：秦 吞 楚(全境·楚亡) / 晋 / 曹 / 郑(连片) + 蜀(飞地)",
]
NOTE2 = [
    "楚 晋 曹 郑 蜀 旧名与旧色全部消失，无残影",
    "秦的连片疆域内部不再画界；蜀(飞地)与巴之间仍为朱线",
]
sheet = np.full((TOP + h + 58, w * 2, 3), 250, np.uint8)
sheet[TOP:TOP + h, :w] = a
sheet[TOP:TOP + h, w:] = b
d = ImageDraw.Draw(Image.fromarray(sheet))
d.text((12, 12), "《群雄》动态归属 · 四层方案验证（独立预览，未接入 game-shell）",
       fill=(20, 20, 20))
d.text((12, 34), "L0 地形静态 / L1 淡彩按 owner / L2 国界按 owner 差 / L3 国名按 owner 摆位",
       fill=(90, 90, 90))
d.text((12, 58), NOTES[0], fill=(30, 30, 120))
d.text((12, 76), NOTES[1], fill=(30, 30, 120))
d.text((w + 12, 58), NOTE2[0], fill=(150, 40, 30))
d.text((w + 12, 76), NOTE2[1], fill=(150, 40, 30))
d.rectangle([0, TOP - 1, w * 2, TOP], fill=(210, 210, 210))
d.line([w, 0, w, TOP + h], fill=(210, 210, 210))
out = D / "0-compare.png"
Image.fromarray(sheet).save(out)
print("saved", out, sheet.shape)
