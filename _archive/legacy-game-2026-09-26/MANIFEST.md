# 归档清单 · legacy-game-2026-09-26

- 生成时间：2026-09-26T09:14:26（清单更新：2026-09-26T09:17:10）
- 项目根：`C:\Users\Administrator\Desktop\qunxiong`
- 归档根：`_archive/legacy-game-2026-09-26`
- 现行主页面：`C:\Users\Administrator\Desktop\qunxiong\qunxiong-main-ui.design\pages\game-shell.html`
- 原则：**只移动、不删除、不覆盖**；保留原相对路径；地图生成链与新主页面零改动。

## 一、已移动（8 项）

| 原路径 | 归档路径 | 类别 | 字节 | 理由 | 引用核查（保留区引用方） |
|---|---|---|---|---|---|
| `game-shell.html` | `_archive/legacy-game-2026-09-26/game-shell.html` | 旧主游戏入口（原主页面） | 72641 | 新主页面已在 qunxiong-main-ui.design/pages/game-shell.html；根目录同名文件仅被归档的旧页面与历史文档引用，现行主页面 0 引用 | 保留区 **0 引用**（归档内互引 2 处） |
| `index.html` | `_archive/legacy-game-2026-09-26/index.html` | 旧独立游戏入口 | 10548 | 独立旧入口，引用 css/style.css + js/data.js + js/game.js；现行主页面与地图生成链均不读取 | 保留区 **0 引用**（归档内互引 2 处） |
| `map-demo.html` | `_archive/legacy-game-2026-09-26/map-demo.html` | 旧地图演示/对照页 | 28970 | 地图演示页，读 map-mask.js/map-borders.js/mask.png/无错.png（这些保留原位）；不在地图生成链（seg_v2→gen-map-mask→gen-borders→probe）内，现行主页面不引用 | _seed-tmp/dump_nations.py:4（归档内互引 3 处） |
| `theme-picker.html` | `_archive/legacy-game-2026-09-26/theme-picker.html` | 旧主题选型页 | 11454 | 仅为根目录 game-shell.html 选主题，随旧主页面一同归档（其指向 game-shell.html 的相对链接在归档目录内仍成立） | 保留区 **0 引用**（归档内互引 2 处） |
| `css/` | `_archive/legacy-game-2026-09-26/css/` | 旧 UI 专属样式 | 51742 | style.css + shell-themes.css，消费者只有 4 个根目录旧 HTML；现行主页面样式全部内联 + assets/shell-themes.css 独立副本 | 保留区 **0 引用** |
| `js/` | `_archive/legacy-game-2026-09-26/js/` | 旧入口专属脚本 | 68224 | game.js + data.js，唯一消费者为根目录 index.html | 保留区 **0 引用** |
| `design-previews/` | `_archive/legacy-game-2026-09-26/design-previews/` | 过期界面预览（三版水墨方案） | 5268168 | 旧 game-shell UI 的三版预览与验收产物，已被新主页面取代；内部 ../../map-borders.js 等相对引用在归档位置不解析，需移回原位才可再次运行 | 保留区 **0 引用** |
| `shots/` | `_archive/legacy-game-2026-09-26/shots/` | 过期验收截图 | 39904501 | 旧入口/主题/流程截图与 v5-v7 地图验收证据，纯静态图片，无任何运行时读取 | 保留区 **0 引用** |

> 引用核查判定方式：按相对路径解析到被移动目标才计入（pathResolvedByKeptFiles = 保留文件中相对/绝对路径能解析到被移动目标的数量（运行时或脚本级引用）；textMentionsByKeptFiles = 保留文件中的文本提及（多为文档叙述，README/FILE_INDEX/_AGENT_SYNC 顶部本轮已按新入口更新）；newMainPage = 0 表示现行主页面不引用任何被移动项。referrerInArchive=true 的引用方也在归档内。）
> 新主页面（`qunxiong-main-ui.design/pages/game-shell.html`）对以上 8 项的引用数：**0**。

## 二、保留原位（未移动）

- `qunxiong-main-ui.design/` — 现行主页面及其 assets（无错.png / map-mask.js / map-borders.js / shell-themes.css），原位零改动
- `无错.png` — 地图原图（源图），_seed-tmp/seg_v2.py 等生成链按路径读取
- `mask.png` — 生产 mask（R=rid），gen-borders.py / probe.py 读取
- `map-mask.js` — 生产 mask base64 + MASK_NAMES，地图页与生成链产出
- `map-borders.js` — 生产国界 SVG path 数据，地图页与生成链产出
- `gen-map-mask.py` — 生成链第 2 步
- `gen-borders.py` — 生成链第 3 步
- `probe.py` — 生成链验收探针（第 4 步）
- `_seed-tmp/` — mask 源头 seg_v2.py 及全部中间源文件/阶段产物/备份，地图可再生成能力
- `docs/` — 项目文档（PRODUCT/DESIGN/HISTORY/FOUNDATION）
- `日月将沉-ref/` — 参考资料克隆（253 文件）
- `opencode-relay/` — 活跃多会话接力基础设施（.runtime 有运行中 pid）
- `OpenCode多会话自动接力可行性报告.md` — 接力报告，内部链接指向 opencode-relay/README.md
- `_AGENT_SYNC.md` — 协作便签（本轮已更新顶部）
- `FILE_INDEX.md` — 文件索引（本轮已更新）
- `README.md` — 项目自述（本轮已更新）

## 三、待定（本轮不移动，仅登记）

- `_seed-tmp/dump_nations.py` — 按绝对路径读取根目录 map-demo.html；map-demo 归档后该历史诊断脚本需改路径或先还原 map-demo。不在生产链内，故不动它也不动其目标以外的东西
- `_seed-tmp/backup_v4/, _seed-tmp/backup_v5/` — V4/V5 阶段生产备份，可追溯成果，项目定稿后再议
- `OpenCode多会话自动接力可行性报告.md（是否入 docs/）` — 移动需同步改其内部相对链接，本轮不做

## 四、恢复办法

1. 一键还原：`powershell -ExecutionPolicy Bypass -File _archive\legacy-game-2026-09-26\restore.ps1`
2. 或按 `MANIFEST.json` 的 `moved[].restore` 逐条 `Move-Item` 回原位。
3. 本目录内**没有删除任何文件**；`MANIFEST.json` 为机器可读清单（`original` / `archived` / `category` / `reason` / `referencedBy` / `restore`）。

## 五、归档后已知不解析的引用（还原即恢复）

- `design-previews/ink-main/*.html` → `../../map-borders.js`、`../../map-mask.js`、`../../无错.png`（还原到项目根即可）
- 归档内旧 `game-shell.html` / `map-demo.html` → `map-borders.js`、`map-mask.js`、`无错.png`、`mask.png`（同上）
- `_seed-tmp/dump_nations.py` 按绝对路径读 `map-demo.html`（见待定项）
- `docs/*.md` 与历史登记段落中的旧路径叙述（`README.md` / `FILE_INDEX.md` / `_AGENT_SYNC.md` 顶部已按新入口更新）
