"""三版并排：现图(认可) / 克制版 / 辨识版 —— 全图 + 关键细部"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
A = ROOT / "qunxiong-main-ui.design" / "assets"
TMP = Path(r"C:\Users\Administrator\AppData\Local\Temp\opencode")

COLS = [("现图 v1", A / "舆图-绢本.png", (60, 60, 60)),
        ("克制版", A / "舆图-绢本-克制.png", (40, 80, 140)),
        ("辨识版", A / "舆图-绢本-辨识.png", (140, 70, 30))]
imgs = [(t, np.array(Image.open(p).convert("RGB")), c) for t, p, c in COLS]

Z = 0.46                      # 全图缩放
fw = int(1536 * Z)
full = [np.array(Image.fromarray(im).resize((fw, int(1024 * Z)), Image.LANCZOS)) for _, im, _ in imgs]
strip = np.concatenate(full, axis=1)
head = np.full((34, strip.shape[1], 3), 250, np.uint8)
dh = ImageDraw.Draw(Image.fromarray(head))
for (t, _, c), x in zip(imgs, [0, fw, fw * 2]):
    dh.rectangle([x + 4, 8, x + 4 + 7 * len(t), 26], fill=c)
    dh.text((x + 16, 11), t, fill=(40, 40, 40))
top = np.concatenate([np.array(Image.fromarray(head)), strip], axis=0)

CROPS = [("① 海域名可读性", 1300, 480, 1536, 720, 2.2),
         ("② 北方雪山抢信息", 0, 0, 620, 320, 1.0),
         ("③ 相邻同色", 960, 290, 1420, 640, 1.6),
         ("④ 秦焦点 vs 邻国", 420, 300, 920, 660, 1.5)]

rows = []
for title, x0, y0, x1, y1, z in CROPS:
    panels = []
    for t, im, c in imgs:
        cr = im[y0:y1, x0:x1]
        cr = np.array(Image.fromarray(cr).resize((int((x1 - x0) * z), int((y1 - y0) * z)),
                                           Image.LANCZOS))
        lab = np.full((24, cr.shape[1], 3), 250, np.uint8)
        ImageDraw.Draw(Image.fromarray(lab))
        panels.append(cr)
    w = sum(p.shape[1] for p in panels)
    row = np.full((panels[0].shape[0] + 28, w, 3), 250, np.uint8)
    x = 0
    for p, (t, _, c) in zip(panels, imgs):
        row[28:28 + p.shape[0], x:x + p.shape[1]] = p
        d = ImageDraw.Draw(Image.fromarray(row))
        d.rectangle([x + 4, 6, x + 11, 20], fill=c)
        d.text((x + 16, 8), t, fill=(40, 40, 40))
        x += p.shape[1]
    rows.append((title, row))

H = top.shape[0] + sum(r.shape[0] + 30 for _, r in rows) + 10 * (len(rows) - 1)
sheet = np.full((H, max(top.shape[1], max(r.shape[1] for _, r in rows)), 3), 250, np.uint8)
sheet[:top.shape[0], :top.shape[1]] = top
y = top.shape[0] + 6
for title, row in rows:
    lab = np.full((22, row.shape[1], 3), 255, np.uint8)
    d = ImageDraw.Draw(Image.fromarray(lab))
    d.text((4, 5), title, fill=(180, 40, 40))
    block = np.concatenate([lab, row], axis=0)
    sheet[y:y + block.shape[0], :block.shape[1]] = block
    y += block.shape[0] + 8

Image.fromarray(sheet).save(TMP / "compare-v2.png")
print("saved", TMP / "compare-v2.png", sheet.shape)
