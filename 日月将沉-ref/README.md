# 日月将沉 参考资源（本地完整克隆）

来源: TapTap 即时游戏「日月将沉」(app_id=898213, miniapp_id=tapmcph2nkwbdmqhuj)
CDN: https://ma-h5-al.tapimg.com/h/20260923/67372/  (build v243, version 2.0.43, 2026-09-23)
首抓: 2026-09-24（229 文件）／补全: 2026-09-26（253 文件，约 18.5MB）

## 用法
直接用浏览器打开 `index.html` 即可**离线完整运行**（`file://` 或本地静态服务均可）。
布阵原型页：`zhanzhen.html`；本地预览服务器：`node serve.js`（默认 127.0.0.1:7100）。

## 完整性验收（2026-09-26）
- 253 个文件逐一 HEAD 核对 CDN，**全部 200**（唯一不在 CDN 的是本目录自撰 `README.md`）
- `ryjc_cloud.json` / `ryjc_meta_cloud.json` / `ryjc_mirror.json` 为运行时云存档，CDN 本无，属正常
- 清单对账：`PORTRAIT_EXISTS` 181/181、别名与回退池 98/98、`SFX_FILES` 8/8、BGM 5/5、插画 `assets/illu` 20/20，代码字面量引用缺失 0
- Edge headless 实测：`index.html` 启动 `booted=true, build=v243`，`zhanzhen.html` 正常，**0 个 4xx/5xx、0 个 JS 异常**（报告 `Temp/opencode/ryjc-verify.json`）

## 结构
- index.html / style.css     入口与样式
- zhanzhen.html              布阵推演原型（自带 BGM chuzheng.mp3）
- serve.js / version.json    本地预览服务器与构建号
- game.js                    主逻辑 (约 1.7MB)
- data.js / nanming.js / …   王朝、南明、天下、志士等数据模块
- mapdata.js / mapborders.js / map-hit.js / mapfuxian.js / fuxian.js  地图数据
- assets/map-asia-*.png      底图与 region id/mask
- assets/keyart-sunset.webp / title_bg.webp   标题图
- assets/portraits/*.webp    立绘头像 181 张（PORTRAIT_EXISTS 清单）
- assets/illu/*.webp         事件插画横幅 20 张（ILLU_MAP / ZONE_ILLU / illuOfTag / illuBanner 全链路）
- assets/audio/*.mp3         BGM 5 首（fengyu / linchao / meishan / qinzheng / chuzheng）
- assets/audio/sfx/*.mp3     音效 8 个 (SFX_FILES)

## 与 map-demo 的关系
- 本游戏同为「日月将沉」题材地图策略 H5，可作交互/数据结构参考。
- map-demo.html 的 mask/罩影方案独立，勿直接混用本目录 mask 文件（本目录无独立 mask.js）。
