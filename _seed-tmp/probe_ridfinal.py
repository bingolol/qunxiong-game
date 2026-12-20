import json
import re
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
A = ROOT / "qunxiong-main-ui.design" / "assets"
names = json.loads(re.search(r"MASK_NAMES\s*=\s*(\[.*?\]);",
                             (A / "map-mask.js").read_text("utf-8"), re.S).group(1))
rid = np.array(Image.open(ROOT / "mask.png"))[:, :, 0]
# 目视从 labels-review.png 读到的字心坐标
GLYPH = {"晋": (846, 330), "曹": (995, 412), "秦": (652, 410), "楚": (938, 632),
         "燕": (1063, 283), "齐": (1215, 350), "鲁": (1183, 452), "天竺": (220, 660),
         "吐蕃": (255, 455), "宋": (1108, 512), "吴": (1290, 545), "越": (1378, 632),
         "扶余": (1372, 145), "东胡": (1215, 148), "匈奴": (925, 180)}
out = ["目视字心 -> 实际 rid -> names[rid]", ""]
for g, (x, y) in GLYPH.items():
    r = int(rid[y, x])
    out.append("  %-4s (%4d,%4d)  rid=%-3d  names[rid]=%s   names[rid-1]=%s"
               % (g, x, y, r, names[r] if r < len(names) else "<越界>",
                  names[r - 1] if 0 < r < len(names) else "-"))
Path(r"C:\Users\Administrator\AppData\Local\Temp\opencode\rid_final.txt").write_text(
    "\n".join(out), encoding="utf-8")
print("ok")
