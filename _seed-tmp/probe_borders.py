import json
import re
from pathlib import Path

s = (Path(r"C:\Users\Administrator\Desktop\qunxiong\qunxiong-main-ui.design")
     / "assets" / "map-borders.js").read_text("utf-8")
print("BORDER_MODE:", re.search(r'"BORDER_MODE":"([^"]*)"', s).group(1))
print("PROV_BORDER_D:", repr(re.search(r'"PROV_BORDER_D":"([^"]*)"', s).group(1)))
d = re.search(r'"NAT_BORDER_D":"([^"]*)"', s).group(1)
pts = re.findall(r"[ML]([-\d.]+),([-\d.]+)", d)
print("NAT_BORDER_D 顶点数:", len(pts), " 子路径数(M):", d.count("M"))
print("首点:", pts[0], " 末点:", pts[-1])
