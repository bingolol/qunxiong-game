from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
TMP = Path(r"C:\Users\Administrator\AppData\Local\Temp\opencode")
BOX = (906, 598, 974, 666)      # 楚
x0, y0, x1, y1 = BOX

before = np.array(Image.open(TMP / "labelproof" / "before.png").convert("RGB"))
after = np.array(Image.open(TMP / "labelproof" / "after.png").convert("RGB"))
win = (slice(y0 - 30, y1 + 30), slice(x0 - 30, x1 + 30))

rows = []
for nm, im in [("after 窗口", after), ("before 窗口", before)]:
    crop = im[win]
    rows.append(np.array(Image.fromarray(crop).resize(
        (crop.shape[1] * 4, crop.shape[0] * 4), Image.NEAREST)))

# 数值：框内「非墨」像素占比与最暗值
for nm, im in [("before", before), ("after", after)]:
    p = im[y0:y1, x0:x1].astype(float) / 255
    lum = p[:, :, 0] * .2126 + p[:, :, 1] * .7152 + p[:, :, 2] * .0722
    print("%-7s 框内亮度 min=%.3f p5=%.3f p50=%.3f   暗于0.35占比 %.1f%%"
          % (nm, lum.min(), np.percentile(lum, 5), np.percentile(lum, 50),
             100 * (lum < .35).mean()))

sheet = np.concatenate(rows, axis=0)
Image.fromarray(sheet).save(TMP / "labelproof" / "diag.png")
print("saved diag.png", sheet.shape)
