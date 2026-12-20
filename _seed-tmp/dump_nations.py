# -*- coding: utf-8 -*-
import re, json, sys
sys.stdout.reconfigure(encoding="utf-8")
s = open(r"C:\Users\Administrator\Desktop\qunxiong\map-demo.html", encoding="utf-8").read()
m = re.search(r"const NATIONS=\[(.*?)\n\];", s, re.S)
block = m.group(1)
names = re.findall(r'name:"(.*?)",kind:"(.*?)"', block)
print(len(names))
for i, (n, k) in enumerate(names, 1):
    print(i, n, k)
