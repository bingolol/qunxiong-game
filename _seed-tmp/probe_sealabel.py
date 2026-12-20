from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
A = ROOT / "qunxiong-main-ui.design" / "assets"
base = np.array(Image.open(A / "无错.png").convert("RGB")).astype(np.float32) / 255
rid = np.array(Image.open(ROOT / "mask.png"))[:, :, 0]
lum = base[:, :, 0] * .2126 + base[:, :, 1] * .7152 + base[:, :, 2] * .0722
chroma = base.max(axis=2) - base.min(axis=2)

REG = [("东海", 1440, 500, 1536, 560), ("南海", 1200, 880, 1320, 940),
       ("印度洋", 300, 860, 460, 920), ("琉球", 1420, 810, 1520, 870),
       ("狮子国岛", 215, 940, 300, 1000)]
out = []
for nm, x0, y0, x1, y1 in REG:
    p = base[y0:y1, x0:x1]
    l = lum[y0:y1, x0:x1]
    c = chroma[y0:y1, x0:x1]
    r = rid[y0:y1, x0:x1]
    white = (l > .55) & (c < .10)
    out.append("%-10s 区域 %dx%d  亮度 p50/p90 %.2f/%.2f  低彩高亮像素 %4d  "
               "亮度>0.45 像素 %4d  chroma>0.12 像素 %4d  rid范围 %s"
               % (nm, x1 - x0, y1 - y0, np.percentile(l, 50), np.percentile(l, 90),
                  int(white.sum()), int((l > .45).sum()), int((c > .12).sum()),
                  str(sorted(set(r.ravel().tolist()))[:6])))
Path(r"C:\Users\Administrator\AppData\Local\Temp\opencode\sea_probe.txt").write_text(
    "\n".join(out), encoding="utf-8")
print("ok")
