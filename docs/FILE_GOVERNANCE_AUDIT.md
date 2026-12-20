# 群雄 · 文件归属与文档治理审计

---

## 2026-10-17 追加 · `MODULE_SPLIT_TURNFLOW_20261017` + `RETIRED_ASSETS_ARCHIVE_20261017`

> 会话：opencode · 2026-10-17 · 独占写入 `qunxiong-main-ui.design/assets/**`、`pages/game-shell.html`、`tests/test-qx-map.js`、`docs/**`、`FILE_INDEX.md`、`AGENTS.md`、`_AGENT_SYNC.md`、`preview/module-split-20261017/**`、`_archive/retired-assets-20261017/**`。
> 证据方式：`Get-FileHash` sha256 逐条比对 · 60 源引用扫描 · **块注释状态机**逐行复核 · Node 等价证明 25/25 · 四组规则测试 549/549 · `vm.Script` 语法闸。

### 本轮新增文件归属（已验证）

| 位置 | 用途 |
|---|---|
| `qunxiong-main-ui.design/assets/qx-turnflow.js` | **生产运行依赖**。第 7 个规则模块，进行逻辑。20,087 B，`game-shell.html:367` 引用 |
| `preview/module-split-20261017/` | 拆分证据与脚本目录（生成器、等价证明、依赖分析、浏览器验收脚本、部署产物、对照沙箱、快照 + MANIFEST + RESTORE） |
| `_archive/retired-assets-20261017/` | **可逆归档**：12 个非运行时资产 / 3,803,188 B + MANIFEST + RESTORE |
| `docs/MODULE_SPLIT_MAP_20261017.md` | 代码模块地图（详版） |
| `preview/agent-sync-repair-20261017/` | `_AGENT_SYNC.md` 损坏清理的快照 + 抢救档 + MANIFEST + RESTORE + `AGENTS.md` 坑列表撤回前快照 |

### 移动 / 删除记录（已验证，可逆）

| 源 → 归档 | 字节 | 判定依据 |
|---|---:|---|
| `assets/shell-themes.css` | 18,889 | README 已登记「已孤儿」；唯一文本命中是 `shell-global-theme-layout.css:44` 的注释 |
| `assets/舆图-绢本.png` | 1,169,848 | README 已登记「非运行时」 |
| `assets/舆图-绢本-辨识.png` | 1,145,174 | 同上 |
| `assets/舆图-绢本-克制.png` | 1,158,138 | 同上 |
| `assets/ui-visual-20261005/scripts/v6/v6-plaque.js` | 8,322 | `game-shell.html:397` `<!-- Retired button decorator -->` |
| `assets/ui-visual-20261005/scripts/v6/v6-delib-bind.js` | 21,980 | `game-shell.html:399` 同上 |
| `assets/ui-visual-20261005/styles/v6-plaque.css` | 6,871 | `game-shell.html:107` `<!-- Retired button presentation -->` |
| `assets/ui-visual-20261005/styles/v6-frame.css` | 17,191 | `game-shell.html:108` 同上 |
| `assets/ui-visual-20261005/styles/v6-btnsrc.css` | 32,428 | `game-shell.html:109` 同上 |
| `assets/ui-visual-20261005/styles/v6-buttons-complete.css` | 17,350 | `game-shell.html:114` 同上 |
| `assets/ui-visual-20261005/styles/v6-paper-cinnabar.css` | 156,449 | `game-shell.html:116` 同上 |
| `assets/ui-visual-20261005/styles/v6-delib-bind.css` | 50,548 | `game-shell.html:118` 同上 |

**合计 3,803,188 B / 12 个文件。**

### 引用扫描证据（已验证 · 真孤儿 = 0）

- 扫描源 **60 个** = `pages/game-shell.html` + 其 61 个 `script`/`link` 路径解析出的真实 js/css。
- 12 个待归档文件名全文搜索 → **13 条命中**（3 张 PNG 零命中）。
- 13 条**逐条打开并用块注释状态机判定**：8 条在 `game-shell.html` 的 `<!-- Retired … -->` 注释内；5 条在 CSS/JS 块注释内（`shell-global-theme-layout.css:44`、`qx-bold-weights.css:7`、`v6-materials.css:66`、`v6-tokens.css:63`、`preview-v6.js:2`）。
- **无一条为代码引用** → 判定「真孤儿为 0」，这批是**有意退役 / 已登记非运行时**，不是未知垃圾。

### ⚠ 判据修正（本轮自身纠错，留档）

初判曾写成「9 个孤儿、330 KB、治理缺陷」，**该结论是错的**。两处错因：

1. **只扫 `<script src>` / `<link href>` 标签**，漏了 CSS 的 `url()` 与 JS 里的字符串引用 —— 曾误判 `无错.png`（`game-shell.html:280` 有 `<image href>`）、`ui-unified-frame.svg`（`ui-unified.css` 的 `border-image: url()`）、`qx-map-terrain.png`（走 `QXMAP_DATA.terrain` 的 data: URI）为孤儿。
2. **未区分「文本命中」与「代码引用」** —— `v6-*` 的命中全是退役注释。

正确的判定必须**三层**：标签引用 → 被引用文件内容（两层）→ **打开命中行确认是代码还是注释**（第三层）。前两层只能证「有文本命中」，不能证「有引用」。

### 已更正的历史事实（待确认项转已验证）

- §C3 的「`assets/shell-themes.css` 需设计裁决」→ **已裁决并归档**（上表第 1 行）。
- README 目录说明里的「非运行时：舆图-绢本*.png ×3」与「`shell-themes.css`（已孤儿）」→ **已归档**，README 该段待同步。

### 仍待处理（别当已完成）

- **真实浏览器 `file://` 实测未跑成**：Edge headless 本机启动即退；Chrome 155 可启动、CDP attach 成功（13 ms）但卡在 `Page.navigate`（页面依赖 `cdn.jsdelivr.net` / `unpkg.com` 两个 CDN）。脚本 `preview/module-split-20261017/verify-browser.mjs` 已备好（21 项断言、零外部依赖）。
- `verify/qx-gameplay-verify.mjs` 跑不起来：缺 `playwright-core`。**既有环境问题，非本轮引入**。
- `qx-navkeys.js:1` 的自述「CANDIDATE，未接入正式页面」**已过时**（它已被 `game-shell.html:388` 引用），未改。
- **本轮自身违反 `AGENTS.md` L208「中文一律用 ripgrep/`grep`，不用 `Select-String`」** —— 已记录，见回复；后续以 `grep` 工具为准。

---

## 0. 历史结论（2026-09-30 · `[file-governance:2026-09-30]`，保留供追溯）

> 会话：`[file-governance:2026-09-30]` · relay `file-governance` · session `ses_f11e8e86effe8AZ8OPC0jThv8i` · 独占写入 `AGENTS.md` / `FILE_INDEX.md` / `README.md` / 本文件 / `_AGENT_SYNC.md` 自身段落。
> **本轮零移动、零重命名、零删除**。所有结论按「已验证」/「待确认」分列。
> 证据方式：`rg` 引用扫描、`Get-ChildItem` 清单与体积、`Get-Process` 进程核查、文件字节头检查、Python `zipfile` 校验、文件 mtime。

---

## 0. 一句话结论

生产链、主页面依赖、玩法 Demo、测试/验证/QA 的归属**清晰且与 `AGENTS.md` 一致，无需改动**；真正的问题集中在三处：
① `FILE_INDEX.md` / `README.md` 对主页面依赖和「待裁决项」的描述**落后于 2026-09-26 的玩法切片**；
② 项目根目录有 **4 个与本项目无关或已损坏的文件**（共约 22.7 MB）；
③ **本项目不受 git 跟踪**，一切"可逆"必须靠「先复制再移动 + MANIFEST」，不能指望 git 回滚。

---

## 1. 活跃会话与禁动范围（已验证）

`opencode-relay/.runtime/*.json` 中 `phase=working` 的登记 + `Get-Process` 交叉核查：

| 会话 | session | PID | 进程 | 独占范围 | 本轮处理 |
| --- | --- | --- | --- | --- | --- |
| `file-governance`（本会话） | `ses_f11e8e86…` | 31052 | **ALIVE** | 5 个治理文档 | 写入 |
| `gameplay-skeleton`（玩法骨架） | `ses_f11eeb5c4…` | 5192 | **ALIVE**（09-30 00:48 起） | `assets/qx-core.js`、`tests/**`、`docs/DEMO_PARAMS.md`、将新建 `docs/GAMEPLAY_STATE_SCHEMA.md`、`tests/test-qx-territory.js` | **禁动** |
| `management-system`（管理制度） | `ses_f11ddd6e0f…` | 30756 | **ALIVE**（09-30 01:06 启动，本轮核查期间新增） | 新建 `docs/PROJECT_MANAGEMENT_SYSTEM.md`、`docs/templates/**` | **禁动**（其 prompt 明确「不要改 README、FILE_INDEX；索引调整列为交接事项给文件治理会话」→ 无冲突） |
| `dynamic-map-labels`（文字校对） | `ses_f12572c41…` | 6172 | DEAD | `preview/dynamic-map-labels/**` | **不操作**（Codex 未验收，目录仍被 09-30 登记列为禁动） |
| 动态地图 阶段1 | `ses_f17751d62…` | 无 runtime 记录 | 无 | `preview/dynamic-map/**`、`_seed-tmp/dm*.py` | **不操作**（Codex 未派阶段2） |

**进行中取证**：`tests/test-qx-territory.js`（09-30 01:02 新建）与 `tests/test-qx-event-contract.js`（01:06 新建）、`assets/qx-core.js`（01:05）、`tests/test-qx-core.js`（01:07）、`tests/fixtures/*`（00:50）——全部在核查期间被写入，证实 `gameplay-skeleton` 正在实时产出。`docs/GAMEPLAY_STATE_SCHEMA.md` 在本轮结束时**仍不存在**——这是**该会话尚未完成**，不是失效引用，**不得据此判定为断链**。

**独立佐证**：`management-system` 会话的 prompt 自身写明「项目本身没有独立 .git，Git 根在 `C:\Users\Administrator`」，与本轮 §8.1 的实测一致。

`opencode-relay/.runtime/`（含 `connection.json` 的 db/wal、`logs/`、`work/`）为运行态，本轮只读目录名，未读内容、未清理。

---

## 2. 现行主页面真实依赖（已验证）

`qunxiong-main-ui.design/pages/game-shell.html`（86,174 B，mtime 09-27 08:55）的全部外部引用：

| 类型 | 目标 | 归属 |
| --- | --- | --- |
| `<script src>` | `https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.3.1/…` | CDN |
| `<script src>` | `https://unpkg.com/lucide@1.8.0/…` | CDN |
| `<script src>` | `../assets/map-mask.js` | 生产资源 |
| `<script src>` | `../assets/map-borders.js` | 生产资源 |
| `<script src>` | `../assets/qx-core.js` | **玩法规则层** |
| `<script src>` | `../assets/qx-ui.js` | **玩法界面层** |
| `<link rel=stylesheet>` | `../assets/qx-ui.css` | **玩法样式** |
| SVG `<image href>` | `../assets/无错.png` | 底图 |

**共 2 条 CDN + 6 个 `assets/` 本地依赖，根目录零引用**（此结论与 `FILE_INDEX.md` §1.1 的旧注「无任何 `<link>`」不符，已在 `FILE_INDEX.md` 更正）。

### 2.1 `assets/` 内的非运行时文件（已验证）

| 文件 | 大小 | mtime | 是否被主页面引用 | 谁在读 |
| --- | --- | --- | --- | --- |
| `舆图-绢本.png` | 1,169,848 | 09-29 18:53 | **否** | `_seed-tmp/gen-map-ink.py`（写）、`gen-map-ink-v2.py`、`probe_map_aesthetic.py`、`probe_crops.py`、`probe_compare.py` |
| `舆图-绢本-辨识.png` | 1,145,174 | 09-29 19:05 | **否** | 同上（`舆图-绢本` 关键词命中） |
| `舆图-绢本-克制.png` | 1,158,138 | 09-29 19:05 | **否** | 同上 |
| `shell-themes.css` | 18,889 | 09-25 12:32 | **否** | 仅 `game-shell.html:1247` 的**注释**提到 `css/shell-themes.css`；主题变量已内联进主页面。`theme-picker.html` 已归档 |

- 前 3 项属动态地图审美会话的产物，**在禁动范围内**，仅记录。
- `shell-themes.css` 是 mimo 主题工作的遗留，**已成孤儿**。注意 `AGENTS.md` 写「运行依赖放 `assets/`」——它现在放在「运行依赖」目录里但不是运行依赖，是本轮发现的**归属错位**。**未动**（mimo 会话虽已结束，但删除/移动 CSS 属设计资产决定，按「不修改主页面游戏设计」约束上收）。

---

## 3. 地图生产链（已验证，路径全部保持原位）

`AGENTS.md` 要求的固定链路与实际一致：

```
_seed-tmp/seg_v2.py → gen-map-mask.py → gen-borders.py → probe.py
```

| 环节 | 读 | 写 |
| --- | --- | --- |
| `seg_v2.py` | 根 `无错.png`（绝对路径 `…\qunxiong\无错.png`） | `_seed-tmp/mask_v2.png`、`_seed-tmp/map-mask-v2.js`、`_seed-tmp/debug-labels-v2.png` |
| `gen-map-mask.py` | `_seed-tmp/mask_v2.png` | 根 `mask.png`、根 `map-mask.js` |
| `gen-borders.py` | 根 `mask.png` + 根 `无错.png` + `_seed-tmp/kingdom_paths_v3.json` | 根 `map-borders.js` |
| `probe.py` | 根 `mask.png`、根 `map-mask.js`、根 `map-borders.js` | 无（只校验） |

### 3.1 已更正的 `FILE_INDEX.md` 事实错误

`FILE_INDEX.md` §1.1 原写「`无错.png`（根） ← `_seed-tmp/seg_v2.py` / `gen-map-mask.py` / `probe.py`」——**后两者不读底图**（`gen-map-mask.py:14` 读 `mask_v2.png`；`probe.py:17` 读 `mask.png`）。真实读取方是 `seg_v2.py:11` 与 `gen-borders.py:29`（另加历史脚本 `borders_v4.py:26` / `borders_v4_1.py:26`）。已更正。

同理，根 `map-borders.js` / `map-mask.js` 原注「根目录地图页归档后不读」不准确：`probe.py:46` / `probe.py:56` **仍读这两个文件**做契约校验。二者是「生成链产物 + 验收探针输入」，不是死文件。已更正。

### 3.2 `_seed-tmp/` 实际规模（已验证，数字已更新）

| 项 | `FILE_INDEX.md` 旧值 | 实际值 |
| --- | --- | --- |
| `.py` 脚本 | 30（含 `seg_v2.py`） | **56**（+3 在子目录，共 59）。新增 5 个 `dm*.py` + 17 个 `probe_*.py`（09-29/30 审美会话） |
| 根级 `.png` | 23 | **23** ✓ 且全部 mtime ≤ 09-25（无新增） |
| 数据文件 | 7（3 json + 4 js） | **7** ✓ |
| `preview/` | 120 张 / 92.5 MB | **120 张 / 97,002,717 B = 92.5 MiB** ✓ |
| `cdp-profiles/` | 「陈旧调试档案」（未记体积） | **2,007 文件 / 529,993,885 B ≈ 505 MiB** ← 旧值严重低估 |

---

## 4. 「六资源 / 崇祯待裁决」——**已解决**（已验证）

`FILE_INDEX.md` §5.2 与 `_AGENT_SYNC.md:211` 都记着「主页面顶栏 6 资源位（帑藏/内帑/粮储/兵马/威望/人心）+ 大明·崇祯1年，与四资源 + 战国纪年不一致，待用户裁决」。

**该待裁决项已在 2026-09-26 玩法切片中落地，本轮实测确认已消失：**

- `game-shell.html:206-209` → `战国 · 秦` / `孝公元年` / `春`（不再是「大明·崇祯1年」）
- `game-shell.html:213-236` → 顶栏 6 个资源位为 `银两 / 粮仓 / 兵力 / 名望`（四存续资源）+ `行动力`（chip，独立分区）+ `人口`（is-aux，背景量），`res-sep` 分隔四资源与后两者
- `game-shell.html:1372` 注释显式写明分层意图
- `game-shell.html:1100-1102` 内嵌说明「顶栏四资源 … 任一归零 → 秦灭亡」「行动力 … 耗尽只结束本季」
- `verify/qx-gameplay-report.md` 检查项 3、4 均 PASS（60/60，2026-09-27T01:11Z）

→ `FILE_INDEX.md` §5.2 已从「待裁决」改写为「已解决 + 证据」。**注意区分**：「4 存续资源 + 行动力 + 人口」共 6 个显示位，与 `GAMEPLAY_DECISIONS.md` 的「四资源 + 行动力」并不矛盾——人口在该文中明确为「状态，不另列为可花费资源」。

---

## 5. 根目录逐项判定（已验证）

| 名称 | 大小 | mtime | 引用扫描 | 判定 |
| --- | --- | --- | --- | --- |
| `AGENTS.md` `FILE_INDEX.md` `README.md` `_AGENT_SYNC.md` | — | 09-30 | 协作文件 | 保留（治理面） |
| `无错.png` | 2,310,714 | 09-25 00:23 | `seg_v2.py` `gen-borders.py` `borders_v4*.py` | **生产链输入，禁动** |
| `mask.png` `map-mask.js` `map-borders.js` | 28,270 / 38,018 / 99,263 | 09-25 03:32 | `gen-*.py` 写，`probe.py` 读 | **生产链产物，禁动** |
| `gen-borders.py` `gen-map-mask.py` `probe.py` | 8,392 / 2,647 / 2,751 | 09-25 | 链路入口 | **禁动** |
| `docs/` `qa/` `tests/` `tools/` `verify/` `_archive/` `_seed-tmp/` | — | — | 归属目录 | 禁动 |
| `qunxiong-main-ui.design/` | — | 09-29 | 主页面 + assets + preview | 禁动 |
| `日月将沉-ref/` | 253 文件 | 09-26 | 参考克隆 | 保留（建议外置，见 §8） |
| `opencode-relay/` | — | 09-30 | 活跃设施，`.runtime` 有 ALIVE pid | **禁动** |
| `OpenCode多会话自动接力可行性报告.md` | 7,314 | 09-25 01:02 | 被 `FILE_INDEX.md` / `_AGENT_SYNC.md` / 归档 MANIFEST 引用；**第 5 行含相对链接 `[接力工具说明](opencode-relay/README.md)`** | **必须留根**（移动需同步改链接）——与 §8.7 结论一致，已验证 |
| **`mpt.zip`** | **21,889,024** | 09-26 21:09 | **全项目 0 引用** | ⚠ **损坏归档**：字节头 `50 4B 03 04`（合法 ZIP 起始），但 `rfind(b'PK\x05\x06') = -1` → **无中央目录，文件被截断**；Python `zipfile` 抛 `BadZipFile`，.NET 抛 `InvalidDataException`。**内容不可恢复** |
| **`x_video.mp4`** | 758,248 | 09-26 23:06 | **全项目 0 引用**；字节头 `… ftypisom` = 合法 MP4 | ⚠ **违反桌面视频下载约定**：应存 `C:\Users\Administrator\Desktop\视频下载\YYYYMMDD_作者_handle_主题_时长.mp4`，不在项目根 |
| **`pelican-bicycle.svg`** | 10,172 | 09-27 07:44 | **全项目 0 引用**；`<title>鹈鹕骑自行车</title>`，800×600 纯 CSS 动画 SVG | ⚠ **与本项目无关**（非地图/玩法/设计资产，疑为其他任务的遗留测试件） |
| `qunxiong-main-ui.design/qunxiong-main-ui.design` | 1,322 | 09-26 08:54 | **0 引用** | ⚠ 无扩展名 JSON，内容为设计工具的 `page-game-shell` 画板导出（`sourceHash`/`layoutSnapshot`）。设计工具副产物，**无归属说明** |

---

## 6. 文档一致性核查（已验证）

| 文件 | 状态 | 处理 |
| --- | --- | --- |
| `AGENTS.md` | 与实际一致；用户提供的**桌面视频下载约定**完整保留 | 仅增补审计落点一句 |
| `FILE_INDEX.md` | §1.1 生产表缺 `qx-*` 3 项、CDN/link 注过时、根 `无错.png`/`map-*.js` 引用者错、§1.6 未记 relay 报告留根原因、§1.3 数字过时（56 py / 505 MiB cdp）、§5.2 已过时、§5.3 脚本数偏低 | **本轮已更正** |
| `README.md` | 目录树缺 `tools/ tests/ verify/ qa/ qunxiong-main-ui.design/preview/`；文档表缺 `GAMEPLAY_DECISIONS.md` / `DEMO_PARAMS.md`；「assets 仅 3 项」「仅依赖 2 条 CDN」过时 | **本轮已更正** |
| `docs/GAMEPLAY_DECISIONS.md` | 2026-09-26 现行决定，**准确**，与主页面实现不矛盾（其 §90 明说主页面"尚无完整多国状态/季度结算/存档"，是设计文档而非实现说明） | 未改 |
| `docs/DEMO_PARAMS.md` | **被 `gameplay-skeleton` 独占写入中** | 禁动 |
| `docs/PRODUCT.md` `DESIGN.md` `HISTORY.md` | 无路径/状态断言过期问题 | 未改 |
| `docs/FOUNDATION.md:42` | ⚠ **过时**：「当前 `game-shell.html` 是 32 国地图和可操作的局部按钮，但顶栏仍保留"大明·崇祯"、银/内帑等占位资源，存档与多数导航面板也未连成回合玩法」——这句在 2026-09-26 已全部落地 | **记待办**（不在本会话独占范围，且文件头已有「以 `GAMEPLAY_DECISIONS.md` 为准」的免责说明） |
| `qa/demo-acceptance/README.md:40` | ⚠ **落后一轮**：§四 标称最新为 `20260926-213203`，实际 `reports/` 下有 9 个 run，最新为 **`20260927-085901`**（同规模 21 文件）。另有空目录 `reports/_probe/` | **记待办**（`qa/**` 只读） |
| `tools/event-workbench/README.md` + `verify/report.*` | 2026-09-26 交付，`EVENT_WORKBENCH_ACCEPTANCE_FIXED`，自洽 | 未改 |
| `verify/qx-gameplay-report.md` | 2026-09-27T01:11Z，60/60 PASS，自洽 | 未改 |
| `_archive/legacy-game-2026-09-26/` | `MANIFEST.json` schema `qunxiong.legacy-archive/1`，`moved=8 failed=0`，`pending=3`；`restore.ps1` 用绝对路径 + `skip if exists` 守卫，**可执行** | 未改，仅复核 |

---

## 7. 待办候选清单（本轮**未操作**）

> 全部已通过引用扫描 + 进程核查。**没有一项被移动或删除。**
> 处置需要 Codex 按活跃会话排期，并遵守 §9 的可逆要求。

### C1 · 根目录杂散件（4 项，合计 ≈ 22.7 MB）— 优先级最高

| 源 | 目标 | 引用扫描 | 恢复方式 |
| --- | --- | --- | --- |
| `pelican-bicycle.svg` | `C:\Users\Administrator\Desktop\视频下载\` ❌ → 建议移出项目到 `C:\Users\Administrator\Desktop\_scratch\pelican-bicycle.svg`（**非游戏资产，不入 `_archive/`**） | 0 引用（全项目 `rg -l` 无命中） | 单文件 copy-back |
| `x_video.mp4` | 按桌面约定移至 `C:\Users\Administrator\Desktop\视频下载\`，重命名 `YYYYMMDD_作者_handle_主题_时长.mp4`（**作者/主题/时长需用户或 Codex 确认后才能命名**） | 0 引用 | 单文件 copy-back |
| `mpt.zip` | **建议直接删除**（截断损坏、中央目录缺失、内容不可恢复、无引用） | 0 引用 | 不可恢复 → 若用户仍想留证，先复制到 `_archive/quarantine-2026-09-30/mpt.zip.corrupt` |
| `qunxiong-main-ui.design/qunxiong-main-ui.design` | `_archive/design-tool-export-2026-09-30/` | 0 引用 | 单文件 copy-back |

### C2 · `qunxiong-main-ui.design/` 根级副产物（2 项）— 中优先级

- `validation-report.json`（5,089 B，09-26 08:26）：校验 `colors_and_type.css` 的报告，被归档 `STATIC-CHECK.json` / `MANIFEST.json` 记录。**无归属说明**。
- `colors_and_type.css`（3,545 B，09-25 21:05）：**仅被 `validation-report.json` 引用**，主页面不引用。设计规范草稿。
- 建议：同归 `_archive/design-tool-export-2026-09-30/`，或在 `FILE_INDEX.md` 补一行归属（"设计规范草稿，未接入运行时"）。**本轮已在 `FILE_INDEX.md` 记录归属，未移动。**

### C3 · `assets/shell-themes.css`（18,889 B）— 需设计裁决

已成孤儿（主题变量已内联）。但它记录了 mimo 的 E 素宣主题定义，**属设计资产而非垃圾**。建议：移入 `_archive/legacy-game-2026-09-26/css/`（那里已有同源的 `shell-themes.css` 副本，可先比对哈希确认是否同一份），或在 `AGENTS.md` 里把 `assets/` 定义细化为「运行依赖 + 明确标注的设计源」。

### C4 · `_seed-tmp/cdp-profiles/`（**2,007 文件 / 505 MiB**）— 体积最大收益

`.cdp-verify/`、`.cdp-zoom/` 两个陈旧 Edge 调试 profile。引用扫描 0 命中（无脚本读取），但**需先确认无 Edge 进程持有**——本轮发现 8 个 `msedge` 进程在跑（09-29 11:43 × 7、09-30 12:44 × 1），**未逐一核对其 `--user-data-dir`**。→ **待确认，不可直接删**。建议移出项目到 `%TEMP%` 保留 7 天后清理，回收约 505 MiB。

### C5 · `qa/demo-acceptance/reports/` 的 8 个历史 run（约 30 MB 截图）

`20260926-200237` … `20260927-085901` 共 9 个目录，其中 8 个是被后续 run 取代的中间结果（同一批 `02-map-crop.png` 等在多轮间**字节完全相同**，已验证 `02-map-crop.png` 8 份皆 326,185 B）。建议保留最新 2 轮（`20260926-213203`、`20260927-085901`）+ 报告里点名的 `20260926-200257`（首轮失败归因证据），其余 6 轮归档。**`qa/**` 只读，记待办。**

### C6 · 失效引用（只记，不改脚本）

`_seed-tmp/` 下 **22 个**脚本（另 `backup_v4/` 内 2 个）引用已删除的 `群雄争霸边界版.png`（全项目已无此文件，**已验证**）：`analyze.py` `cc_check.py` `cc_red.py` `diag_sea2.py` `diag_yue.py` `gen-borders-v2.py` `make_grid.py` `probe_fix.py` `probe_ink.py` `probe_labels.py` `probe_red.py` `probe_sea.py` `probe_seeds.py` `probe_seg.py` `probe_watershed.py` `probe_ws2.py` `probe_ws3.py` `scan_colors.py` `seg_v3.py` `seg_v4.py` `seg_v5.py` `seg_v6.py`。
→ `FILE_INDEX.md` §5.3 原写「约 18 个」，**实际 22 个**，已更正。这些脚本**不在生产链**，复跑前需改路径。**未改任何脚本。**

### C7 · 仍在推进中，暂不判定

- `docs/GAMEPLAY_STATE_SCHEMA.md`、`tests/test-qx-territory.js` — `gameplay-skeleton` 正在写（PID 5192 ALIVE）。
- `preview/dynamic-map-labels/**`（234 文件 / 24.5 MB）— 进程已死但 Codex 未验收，`DYNAMIC_MAP_LABELS_READY` 仍挂「未验收」。
- `preview/dynamic-map/**`（161 文件 / 9.8 MB）— 阶段2 未派发。

---

## 8. 长期建议（已验证的前提，供 Codex 决策）

1. **本项目不受 git 跟踪**：`git -C C:\Users\Administrator\Desktop\qunxiong rev-parse --show-toplevel` → `C:/Users/Administrator`；`git -C C:\Users\Administrator ls-files Desktop/qunxiong` → **0 条**。桌面目录下无 `.gitignore`。→ **当前没有任何版本控制兜底**。强烈建议在项目根 `git init` + 首次提交（先写 `.gitignore` 排除 `opencode-relay/.runtime/`、`_seed-tmp/preview/`、`_seed-tmp/cdp-profiles/`、`node_modules/`）。在此之前，所有归档必须「先复制、后移动、再校验」。
2. `AGENTS.md` 的 `assets/` 定义应补一句「只放主页面实际引用的文件」，以免再次出现 `shell-themes.css` / `舆图-绢本*.png` 这类"在运行依赖目录里但不是运行依赖"的情况。
3. `日月将沉-ref/`（253 文件）纯参考，建议发布/入库时排除或外置。
4. `_AGENT_SYNC.md` 已 745 行 / 115 KB，**新登记一律加在顶部**（现有惯例），并考虑把 2026-09-24/25 的 `mimo` / `long` 段整体标为「历史」后迁入 `_archive/`——但该文件被 3 个活跃设施引用，**需 Codex 排期**。
5. `qa/demo-acceptance/README.md` 与 `docs/FOUNDATION.md` 的过时描述（§6）应在下一次有独占权限的会话里修掉。

---

## 9. 若确需移动：可逆操作规范（本轮**未执行**）

Codex 排期任何移动时，每批必须齐备：

1. **源/目标逐项清单**（绝对路径，源必须存在、目标必须不存在）。
2. **引用扫描**：`rg -l -F <name> <root>` 命中数 = 0（并单独确认 `opencode-relay/.runtime/` 无绑定）。本文件每个候选都已附扫描结果。
3. **进程核查**：`Get-Process` 确认相关 pid 不持有；`.runtime/*.json` 中无 `phase=working` 的会话声明该路径。
4. **恢复方式**：优先 `Copy-Item` 到目标 + 校验哈希 + 再 `Remove-Item` 源（**可回滚**）；确实需要 `Move-Item` 时（如 `restore.ps1` 那样）必须同时产出 `MANIFEST.json`（含 `moved` / `failed` / `kept` / `pending`）+ 幂等还原脚本。
5. **校验**：移动后重跑 `probe.py`（若碰生成链）与相关 `node` 测试（若碰 `qx-core`），并在 `FILE_INDEX.md` 记录完成标记。

---

## 10. 本轮改动文件（完成标记 `FILE_GOVERNANCE_AUDIT_READY`）

| 文件 | 动作 |
| --- | --- |
| `docs/FILE_GOVERNANCE_AUDIT.md` | **新建**（本文件） |
| `FILE_INDEX.md` | 更正 §1.1 生产依赖表与 CDN/link 注、更正根级文件引用者、更新 §1.3 数字、新增 §1.8 审计与活跃会话、新增根目录逐项判定、把 §5.2 从待裁决改为已解决、更正 §5.3 脚本数、历史清单显式标为历史 |
| `README.md` | 补全目录树（`tools/ tests/ verify/ qa/ preview/`）、补文档表（`GAMEPLAY_DECISIONS.md` `DEMO_PARAMS.md` `FILE_GOVERNANCE_AUDIT.md`）、更正「assets 3 项 / 仅 2 条 CDN」、新增根目录待清理提示与只读核查说明 |
| `AGENTS.md` | 增补一句审计落点与"assets 只放实际引用文件"；**原有项目协作规则与桌面视频下载约定逐字保留** |
| `_AGENT_SYNC.md` | 追加本会话登记段落（仅自身段落） |

**未触碰**（只读核查）：`qunxiong-main-ui.design/**`（含 `preview/dynamic-map*/**`、`assets/**`、`pages/**`）、`assets/qx-core.js`、`tests/**`、`docs/DEMO_PARAMS.md`、`docs/GAMEPLAY_DECISIONS.md` 及其他 `docs/*`、`verify/**`、`qa/**`、`tools/**`、`_archive/**`、`_seed-tmp/**`、`日月将沉-ref/**`、`opencode-relay/**`（含 `.runtime/**`）、根目录全部 `.py` / `.png` / `.js` / `.zip` / `.mp4` / `.svg`。

**移动/重命名/删除次数：0。**

---

## 11. 交付检查清单（供 Codex 后续指派 · 每轮任务完工可复用）

### 11.1 本轮自检（已完成）

- [x] 读完 `AGENTS.md` / `FILE_INDEX.md` / `README.md` / `docs/GAMEPLAY_DECISIONS.md` / `_AGENT_SYNC.md`，按**实际文件**核实而非照抄
- [x] 用 `Get-Process` + `.runtime/*.json` 交叉确认活跃会话，得出禁动范围
- [x] 逐条核实主页面全部外部引用（`rg` + 逐 tag 提取）
- [x] 逐条核实生成链 4 环节的读/写（`rg -n 'SRC|open\(|save\('`）
- [x] 根目录 21 个条目逐项判定（引用扫描 + 字节头 + `zipfile` 校验）
- [x] 文档一致性核查 12 份（`docs/` 6 + 3 根 md + qa/verify/tools README）
- [x] 确认 `_archive/legacy-game-2026-09-26/` 的 `MANIFEST.json` 与 `restore.ps1` 仍可执行
- [x] 确认版本控制状态（无 git 兜底）
- [x] 索引与 README 的过时描述已按实测更正；历史清单显式标注为历史
- [x] 候选全部附引用扫描证据，且区分「已验证」/「待确认」
- [x] **未移动、未重命名、未删除任何文件**；未触碰任何他会话独占路径

### 11.2 每轮任务完工可复用的 8 条检查

1. 新增/改动文件是否落在 `AGENTS.md` 规定的归属目录（入口 / assets / preview / docs / tests / verify / qa / `_archive`）？
2. 该文件是否**被真实引用**？用 `rg -l -F <名> <root>` 求证，不靠命名推断。
3. 是否落进「运行依赖目录」却不是运行依赖？（`assets/` 已两次出现此错：`shell-themes.css`、`舆图-绢本*.png`）
4. 引用了**不存在**的文件？（区分「他会话正在建」与「真断链」——看 `.runtime` 与 mtime）
5. 报告 / 截图 / 完成标记是否落在所属任务目录，而不是根目录？
6. 文档里的「当前状态」断言是否与代码实测一致？（`FOUNDATION.md:42`、qa README 都是反面教材）
7. 是否在**他会话的独占范围**内？（先查 `_AGENT_SYNC.md` 顶部 + `.runtime/*.json`）
8. 完工标记与证据是否写进 `docs/FILE_GOVERNANCE_AUDIT.md`？

### 11.3 交回 Codex 的决策项（我未自行处置）

| # | 事项 | 我的建议 | 需要谁定 |
| --- | --- | --- | --- |
| 1 | 根目录 3 个杂散件（`pelican-bicycle.svg` / `x_video.mp4` / `mpt.zip`）处置 | 前两项移出项目；`mpt.zip` 损坏不可恢复，可删 | 用户 / Codex |
| 2 | `x_video.mp4` 的规范重命名 | 需先知道来源作者与主题才能填 `YYYYMMDD_作者_handle_主题_时长.mp4` | 用户 |
| 3 | `qunxiong-main-ui.design/{validation-report.json, colors_and_type.css, qunxiong-main-ui.design}` | 归入 `_archive/design-tool-export-2026-09-30/`，或在索引补一行归属 | Codex |
| 4 | `assets/shell-themes.css` | 移入 `_archive/.../css/`（先比对是否与归档内同名文件同一份） | 需设计裁决 |
| 5 | `_seed-tmp/cdp-profiles/`（505 MiB） | 移出到 `%TEMP%` 保留 7 天后清理 | Codex（需先核对 Edge 进程） |
| 6 | `qa/demo-acceptance/reports/` 6 个被取代的 run | 保留最新 2 轮 + `20260926-200257` 归因证据 | Codex |
| 7 | `docs/FOUNDATION.md:42` 与 `qa/demo-acceptance/README.md:40` 过时描述 | 下次有独占权限时修 | 排期给对应会话 |
| 8 | 是否 `git init` | **建议做**。先写 `.gitignore` 排除 `.runtime/`、`_seed-tmp/preview/`、`_seed-tmp/cdp-profiles/` | 用户 |
| 9 | `AGENTS.md` 的 `assets/` 定义 | 已加「只放实际引用文件」；是否进一步区分「运行依赖 / 设计源」 | 用户 |

### 11.4 移动方案（**本轮未执行，等 Codex 排期**）

以 #1 批次为例，完整可逆模板（其余候选同构）：

```
【批次 A：根目录杂散件 · 全部 0 引用 · 不碰任何他会话范围】
源 → 目标
  pelican-bicycle.svg  → C:\Users\Administrator\Desktop\_scratch\pelican-bicycle.svg
  x_video.mp4          → C:\Users\Administrator\Desktop\视频下载\<需确认命名>.mp4
  mpt.zip              → 删除（先复制到 _archive/quarantine-2026-09-30/mpt.zip.corrupt 留证）

引用扫描   rg -l -F <名> <root>  =  0 命中（已实测，含 .py/.js/.html/.css/.md/.json/.ps1/.mjs）
进程核查   无 opencode/Edge 持有以上路径（.runtime 中无会话声明它们）
恢复方式   1) 三项目标目录先 mkdir
           2) Copy-Item 源 → 目标
           3) 逐个比对 SHA256 一致
           4) 确认无误后 Remove-Item 源
           5) 写 _archive/quarantine-2026-09-30/MANIFEST.json（moved/failed/kept/pending + 哈希）
前置条件   ① 目标目录不存在同名文件  ② 用户已确认 #1/#2  ③ 无新会话在 30 分钟内启动并声明这些路径
```

**未满足前置条件 → 不动。** 这也是 `AGENTS.md` 的要求。

---
---

# 第二轮：阶段2 接入后的索引复核（2026-09-30 · `FILE_GOVERNANCE_STAGE2_INDEX_20260930`）

> 本轮性质：**索引/导航更新**，仍为 **0 移动 / 0 重命名 / 0 删除**。
> 范围：只写 `AGENTS.md` / `FILE_INDEX.md` / `README.md` / 本文件 / `_AGENT_SYNC.md` 自身段落。
> 触发：Codex 独立验收动态地图阶段2（`DYNAMIC_MAP_STAGE2_READY` + 复查轮残影根治）。

## 12. 验收声明的逐条复核（已验证）

| Codex/地图会话的声明 | 本轮只读核对 | 结论 |
| --- | --- | --- |
| 四组测试 184+146+96+59=485 全绿 | **亲自复跑 4 个进程**，输出「通过 184/146/96/59 项，失败 0」，4 个 EXIT 均为 0 | ✅ 一致 |
| `node verify/qx-gameplay-verify.mjs` 63/63 | `verify/qx-gameplay-report.md:6` = 「**63 通过 / 0 失败**」，`:4` 页面 = `…/qunxiong-main-ui.design/pages/game-shell.html`，`:3` 时间 2026-09-29T19:33:10Z（本地 03:33） | ✅ 一致 |
| 浏览器 file:// 0 脚本/资源错误 | 报告「结果」行无失败项；本轮**未重跑**（会启 Edge + 写 `verify/shots/`，属他人独占） | ⚠ 采信报告，未独立复现 |
| 秦吞并后旧双线国界残影已清 | 采信 `_AGENT_SYNC` 复查轮 2 的 BAND_R=6 方案 + `ghost-metric.json` + `s2-F1/F3/F4` 对照；`tests/test-qx-map.js` 复跑 59 项含 M12a–M12e 守门断言 | ✅ 断言层可证，观感层采信 |
| 阶段2 正式入口仍是 `pages/game-shell.html` | 该文件 mtime 09-30 01:36，**仍为唯一主入口**；无新增入口 | ✅ 一致 |
| 新增 4 个 assets | `qx-map.js`(19,436/02:27) `qx-map-data.js`(200,362/03:12) `qx-map-terrain.png`(258,777/03:12) `qx-map-glyphs.png`(78,783/03:12) **实存** | ✅ 一致 |
| 快照与 MANIFEST 在 `preview/dynamic-map/stage2-backup/` | **15 文件**（首轮 3+MANIFEST+RESTORE；`followup-20260930/` 9 文件含 `MANIFEST.json`/`RESTORE.txt`/`RESTORE-BORDER-FIX.txt`） | ✅ 一致 |
| 证据在 `verify/dynamic-map/` | **22 文件**（`QA-STAGE2.md` + 21 图） | ✅ 一致 |
| 新增 `tests/test-qx-map.js` | 11,009 B / 09-30 03:12 实存，59 项 | ✅ 一致 |
| 制度初稿与 4 模板已写入 | `docs/PROJECT_MANAGEMENT_SYSTEM.md`（45,866 B，§0–§11）+ `docs/templates/` 4 份 | ✅ 一致 |
| 阶段1 预览与 B 文字源仍保留 | `preview/dynamic-map/` 179 文件 ≈10.4 MB（含 `labels-b/`、`terrain-with-old-borders.png`；**收口轮后 180**）；`preview/dynamic-map-labels/` 234 文件 ≈23.3 MB | ✅ 一致 |

**旧数字识别（不得当作现行）**：`test-qx-map` **54** 项、四组合计 **480**、浏览器 **60** 项 —— 均为残影修复前 / M2 修正前的旧基线。`_AGENT_SYNC.md` 阶段2 段落内 `:21` 是 485/59（现行），`:32`/`:40` 仍写 480/54（首轮旧值）。本轮在 `FILE_INDEX.md` §四 顶部加「现行基线」表并显式声明旧值作废；**不修改他会话自己的段落**。

## 13. 阶段2 带来的归属变更（已验证）

### 13.1 主页面依赖 8 → 10 条

`pages/game-shell.html`（90,130 B）外部引用 = **2 CDN + 8 个 `assets/` 本地项**：

```
map-mask.js  map-borders.js  qx-core.js  qx-map-data.js  qx-map.js  qx-ui.js  qx-ui.css  无错.png
```

**关键治理点（本轮新发现）**：`qx-map-terrain.png` 与 `qx-map-glyphs.png` **不在这 8 条里**。原因是 file:// 下不能用 `fetch`/XHR，`dm7-genassets.py` 在生成阶段把它们内联为 `data:` URI 写进 `qx-map-data.js`（`qx-map-data.js` 内 `data:image/png;base64` 命中）。实际消费链：

```
dm7-genassets.py ──写──▶ assets/qx-map-terrain.png / qx-map-glyphs.png
                      └─读+内联─▶ assets/qx-map-data.js (D.terrain / 字形图集)
                                          │ <script src>
                                          ▼
                                    qx-map.js:410  loadImg(D.terrain) → #mapBg.setAttribute("href", D.terrain)
```

→ **归属结论**：这两个 PNG 与 `qx-map-data.js` 同属**生成物**，`assets/` 里的「文件存在」≠「主页面直接引用」。已在 `FILE_INDEX.md` §1.1 与 `AGENTS.md` 双处标注「改生成器不手改产物」。

### 13.2 `无错.png` 未退役（易误判项）

`qx-map.js:378` 在动态地图回退/卸载时把 `#mapBg` 的 href **还原为 `../assets/无错.png`** → 它仍是**真实运行依赖**（初始值 + 回退路径），且 `verify` 的 `M5b` 断言其可解码。**不得**因动态地图接入而把它降级为「历史图」。

### 13.3 归属单一真相源核实通过

`rg -c 'owners|dominion|territory' assets/qx-map-data.js` → **无命中**。确认清单内无归属字段，渲染器不存归属状态，与「归属唯一走 `QX.ownerOf(state, rid)`、前端不建第二套 owners」的声明一致。这是**制度初稿 §2「单一真实来源」**在代码层的落地证据。

### 13.4 新增第二条生成链（不改旧链）

`_seed-tmp/dm1`–`dm18`（**18 个** .py，09-30 02:48–03:20 集中新增），`_seed-tmp` 根级 .py 由 56 → **69**。核心是 `dm7-genassets.py`：

```
第 140 行  写出 terrain-with-old-borders.png   ← 此刻 terrain 仍含旧手绘双线国界
第 143 行  terrain &= ~_natband_d (BAND_R=6)   ← 此后才剔除
第 189 行  写出 assets/qx-map-terrain.png      ← 修复后
```

**这三行的顺序就是残影可逆还原的依据**——参照图与生产资产只差一步几何裁剪，故 `preview/dynamic-map/terrain-with-old-borders.png`（443,369 B）与「修复前生产资产」逐像素等价。等效替代路径：把 `BAND_R` 从 6 改回 2 重跑。

### 13.5 版本快照成为「无 git 下唯一回退点」

`preview/dynamic-map/stage2-backup/`（2 层 / 15 文件）的结构与 `MANIFEST.json` 已逐项核对：

- 首轮 `MANIFEST.json`：3 项 sha256 + `protected_untouched` 白名单（`qx-core.js` / `无错.png` / `map-mask.js` / `map-borders.js` / `test-qx-core.js` / `DEMO_PARAMS.md` / `dynamic-map-labels/**`）
- 复查轮 `MANIFEST.json`：结构化 `{snapshot, purpose, taken_before, files[7], extra_references[3]}`，其中 `terrain-with-old-borders.png` 与 `dm7-genassets.py` 标 `in_backup: false` 但记 sha256 + 还原说明

→ **归属判定**：这是**版本快照**不是归档。文件仍在生产位置，快照只是副本，**不得当作可删除的旧文件**。已在 `FILE_INDEX.md` 新增 §8 专章。

## 14. 本轮新发现（待确认，**均未改动**）

1. ⚠ **两个 `RESTORE.txt` 的还原命令工作目录不明确** ——
   `stage2-backup/RESTORE.txt` 写「在项目根目录执行」，但命令源路径是 `game-shell.html\game-shell.html`；`followup-20260930/RESTORE.txt` 源写 `"game-shell.html"`。**两者都只在 CWD = 对应快照目录时成立**，从项目根执行必失败（父级会因目标已存在而 `-Force` 覆盖，静默失败风险低但易误操作）。建议改绝对路径或补 `Set-Location`。属 `preview/**` → **交接地图会话**。
2. ⚠ **`docs/PROJECT_MANAGEMENT_SYSTEM.md:219` 状态过时** —— `CODE-04..07`（4 个新运行资产）仍标「**正式但验收中**… Codex 独立验收进行中」，而 Codex 已完成验收。属该会话正文 → **交接**。另建议其 §2 补上 `stage2-backup/` 作为「无 git 下的唯一回退点」。
3. ℹ **`_AGENT_SYNC.md` 内部并存两套测试数**（§12 已述）——属地图会话自己段落，**不代改**，已在 `FILE_INDEX.md` §四声明以 485/59 为准。
4. ℹ **`assets/` 现有 14 个文件，只有 8 个被主页面直接引用**：另 2 个是内联生成物、4 个非运行时（`舆图-绢本*.png`×3 + `shell-themes.css`）。首轮的「归属错位」问题在阶段2 后**扩大到 6 个**（新增 2 个内联生成物），但它们是**必要**的，故真正需要处置的仍只有 4 个非运行时文件。

## 15. 首轮候选的状态（本轮全部**维持待确认，未操作**）

| 候选 | 首轮判定 | 本轮状态 |
| --- | --- | --- |
| `mpt.zip`（21.9 MB，损坏） | 0 引用，建议删 | **仍在根目录，字节数与损坏判定不变**（`rfind('PK\x05\x06') = -1`） |
| `x_video.mp4` | 0 引用，违反视频下载约定 | **仍在根目录** |
| `pelican-bicycle.svg` | 0 引用，与项目无关 | **仍在根目录** |
| `qunxiong-main-ui.design/qunxiong-main-ui.design` | 0 引用，设计工具导出 | **仍在原位** |
| `validation-report.json` / `colors_and_type.css` | 0 引用 | **仍在原位** |
| `assets/shell-themes.css` | 已孤儿 | **仍在 `assets/`** |
| `_seed-tmp/cdp-profiles/`（≈505 MiB） | 需先核对 Edge `--user-data-dir` | **仍 2,007 文件，未动** |
| `qa/demo-acceptance/reports/` 6 个被取代 run | 建议归档 | **未动** |
| `docs/FOUNDATION.md:42` / `qa/README.md:40` | 描述过时 | **未动**（非本会话范围） |
| 建议 `git init` | 需用户决定 | **未执行**（且不得以 Git 回滚为任何处置的依据） |

> 根目录条目 25 → **25**（首轮后本会话新增 0、删除 0）；`preview/dynamic-map/` 161 → **179**（收口轮 180）、`preview/dynamic-map-labels/` 234、`tests/` 5 → **9**、`verify/` 3 项 → **4 项 + `dynamic-map/`(22)**、`docs/` 6 → **13**、`assets/` 11 → **14** —— 全部由其他会话产出，本会话只读。

## 16. 本轮改动文件

| 文件 | 动作 |
| --- | --- |
| `FILE_INDEX.md` | §1.1 生产表加 4 个 `qx-map-*` 并标注生成物、更新为「10 条 = 2 CDN + 8 本地」、新增 §2.1 动态地图生成链、新增 §8 版本快照专章、§「当前新增目录归属」全面改写（动态地图标生产已接入 + 制度/模板导航）、活跃会话表更新、§四 加「现行基线」表 + 本轮核查 10 条、§五 新增 11–15 项 |
| `README.md` | 目录树按 `assets/` 三类重画（引用/生成物/非运行时）、新增 `verify/dynamic-map/` 与 `dm1..dm18`、文档表加 `PROJECT_MANAGEMENT_SYSTEM.md` + `templates/` + `GAMEPLAY_STATE_SCHEMA.md` + 优先级说明、玩法段改「已接入」、技术段改 8 本地依赖 + 两条生成链 + 485/63 |
| `AGENTS.md` | 第 3 行加制度与模板入口；文件放置段加「生成物不要手改」与「改生产文件前先做快照」两条（**原协作规则与桌面视频下载约定逐字保留**） |
| `docs/FILE_GOVERNANCE_AUDIT.md` | 本第二轮（§12–§16） |
| `_AGENT_SYNC.md` | 仅本会话段落 |

**未触碰**：`qunxiong-main-ui.design/**`（`pages/` `assets/` `preview/**`）、`assets/qx-core.js`、`tests/**`、`verify/**`（含 `dynamic-map/`）、`docs/GAMEPLAY_STATE_SCHEMA.md` / `docs/DEMO_PARAMS.md` / `docs/PROJECT_MANAGEMENT_SYSTEM.md` / `docs/templates/**`、`qa/**`、`tools/**`、`_archive/**`、`_seed-tmp/**`、`日月将沉-ref/**`、`opencode-relay/**`、根目录全部生成脚本与图像数据。**本会话未运行任何写盘脚本**（仅 `node tests/*`，已确认 4 个测试文件无写盘调用）。

---
---

# 第三轮：恢复说明收口（2026-09-30 · `GOVERNANCE_RESTORE_RECOVERY_20260930`）

> 本轮性质：把「恢复路径尚待校正」从**待办**改为**已验证事实**。**0 移动 / 0 重命名 / 0 删除 / 0 次 `-Apply`**。
> 写：`FILE_INDEX.md` / `README.md` / `AGENTS.md`（仅第 12 行指向）/ 本文件。
> **未触碰**：生产游戏文件、`preview/**`（含备份目录本身）、`tests/**`、`verify/**`、制度正文、`_AGENT_SYNC.md`（**含本会话自己先前的段落**）。

## 17. 待办 → 已验证事实

| 上一轮记为「待确认/待修」 | 现状 | 结论 |
| --- | --- | --- |
| `stage2-backup/RESTORE.txt` 写「在项目根执行」但源路径是 `game-shell.html\game-shell.html`（把文件名当目录名） | 已在该文件开头声明**已作废**，统一改为调用 `RESTORE.ps1` | ✅ **已解决** |
| `followup-20260930/RESTORE.txt` 源写 `"game-shell.html"`，隐含 CWD = 快照目录 | 同上，已声明作废 | ✅ **已解决** |
| `RESTORE-BORDER-FIX.txt` 的「还原步骤」给相对路径 `复制 preview/… → assets/…`，且绕过哈希校验 | 已声明作废；改为 `RESTORE.ps1 -Layer L2`，由脚本按 `backup_abs` 取源并逐条校验 | ✅ **已解决** |
| 坏备份告警「从不触发」 | 逻辑已修正为 `$rows \| Where-Object { -not $_.SrcOk }` | ✅ **已解决** |
| L2 快照的真实取点未澄清（原按 `taken_before` 字面记为「M2 修正前」） | 清单已拆出 `NOT_taken_before` 显式否掉 M2；三份说明同步更正 | ✅ **已解决，且是本轮最重要的事实更正** |

## 18. 只读核对证据（已验证）

### 18.1 `RESTORE.ps1` 全文核对（167 行，7,946 B，**带** UTF-8 BOM）

| 断言 | 证据 |
| --- | --- |
| 以 `$PSScriptRoot` 定位，与 CWD 无关 | `:53` `$Root = Find-ProjectRoot $PSScriptRoot`；`:39-51` 向上逐级找 `qunxiong-main-ui.design` + `AGENTS.md` 同存处，找不到则 `throw` |
| **默认只读，仅 `-Apply` 覆盖** | `:33` `[switch] $Apply`；`:136-141` `if (-not $Apply) { … 'DRY-RUN: nothing was written…' ; return }`；`:146-153` 落盘循环仅在 `-Apply` 之后 |
| 覆盖前强制校验备份 sha256 | `:96-98` `$srcOk = $srcExists -and ($srcSha -eq $e.sha256)`；`:147` `if (-not $r.SrcOk) { $skipped++; continue }` |
| 落盘后复核 | `:158-166` 逐条 `Get-Sha` 复核，不符报 `post-copy verification FAILED`；并给 applied/no-op/skipped 计数 |
| **坏备份告警已修复** | `:124` `$bad = @($rows \| Where-Object { -not $_.SrcOk })`（单 filter、单 `$_`）。`:118-123` 注释如实记录旧缺陷：`$r_` 未定义 → `$null` → `-not $null` 为 True 但 `$null -eq $false` 为 False → 整式恒 False → 告警永不触发（安全性当时未破，因落盘循环另有兜底） |
| 快照目录外文件可消费 | `:90` `$src = if ($e.PSObject.Properties.Name -contains 'backup_abs') { $e.backup_abs } else { Join-Path $SnapDir $e.backup }` |
| 支持单文件还原 | `:30` `[string] $File`；`:87` 匹配过滤；`:112` 无匹配则 `throw` |
| 编码方向相反、不可统一 | `:12-15` 注释 + 实测：`RESTORE.ps1` 首字节 `EF BB BF`（有 BOM）；两份 `MANIFEST.json` 首字节 `7B 0D 0A 20`（**无 BOM**） |
| 宿主兼容 | `:65-73` 注释 + 实现：弃用 `Get-FileHash`，改用 `[System.Security.Cryptography.SHA256]` |

### 18.2 本轮独立 dry-run（从**项目工作目录**运行，默认只读）

**L1（`L1-pre-integration`）** — `mode: DRY-RUN (read-only)`：

```
game-shell.html   SRC_OK=True   OVERWRITE
qx-ui.js          SRC_OK=True   OVERWRITE
qx-ui.css         SRC_OK=True   OVERWRITE
DRY-RUN: nothing was written.
This project is NOT under git; -Apply is not reversible except by re-copying.
```

**L2（`L2-post-M2-pre-borderfix`）** — `mode: DRY-RUN (read-only)`：

```
assets/qx-map-terrain.png        SRC_OK=True   OVERWRITE
tests/test-qx-map.js             SRC_OK=True   OVERWRITE
pages/game-shell.html            SRC_OK=True   no-op (target already identical)
assets/qx-ui.js                  SRC_OK=True   no-op
assets/qx-ui.css                 SRC_OK=True   no-op
assets/qx-map.js                 SRC_OK=True   no-op
assets/qx-map-data.js            SRC_OK=True   no-op
verify/qx-gameplay-verify.mjs    SRC_OK=True   no-op
DRY-RUN: nothing was written.
```

→ **11 条备份 sha256 全部通过**（L1 3 + L2 8），无任何告警。L2 干跑输出与该层 `MANIFEST.json` 的 `caveats` **逐行一致**（只有 `qx-map-terrain.png` 与 `tests/test-qx-map.js` 漂移，其余 6 条 no-op）。

### 18.3 三个还原层次（真实取点 · 本轮更正）

| 想要的还原点 | 可行性 | 证据 |
| --- | --- | --- |
| ① 恢复首版（动态地图**接入前**） | ✅ `-Layer L1` | L1 清单 `snapshot: "L1-pre-integration"`、`taken: "before stage2 dynamic-map integration"`；3 条全 `OVERWRITE` |
| ② 恢复浏览器回归 **M2 修正前** | ❌ **项目内不存在该快照** | **L2 干跑中 `verify/qx-gameplay-verify.mjs` = `no-op (target already identical)`** → 快照内该文件与生产 sha256 同为 `396838028c1d…` ⇒ **M2 修正早于快照**，此层退不回 M2。清单 `NOT_taken_before` 字段已写明同一结论 |
| ③ 恢复**内部边界修正前** | ✅ `-Layer L2` | L2 清单 `snapshot: "L2-post-M2-pre-borderfix"`、`taken: "after the M2 browser-regression fix, before the internal-border fix"`；`taken_before` 只列「BAND_R 2→6」与「M12a–M12e 断言」两项 |

> **本轮更正的历史错误**：第二轮我在 `FILE_INDEX.md` §8 依 L2 清单 `taken_before` 的字面把该层记作「M2 修正前」——**方向错了**（`taken_before` 实为「L2 拍于这两项改动之前」，而当时清单尚未用 `NOT_taken_before` 排除 M2）。本轮已按真实取点改写。

### 18.4 快照结构现状

`stage2-backup/` 实测 **16 个文件**（第二轮记录为 15，新增 `RESTORE.ps1`）：

```
stage2-backup/                                ← L1 = 接入前，6 文件
├ game-shell.html / qx-ui.js / qx-ui.css        3 份备份
├ MANIFEST.json   (无 BOM, 2,007 B)  snapshot=L1-pre-integration
├ RESTORE.txt     (无 BOM, 8,007 B)  已声明旧命令作废
└ RESTORE.ps1     (有 BOM, 7,946 B)  统一还原器
followup-20260930/                             ← L2 = M2 修正后/内部边界修正前，10 文件
├ game-shell.html / qx-ui.js / qx-ui.css
├ qx-map.js / qx-map-data.js                    8 份备份
├ qx-gameplay-verify.mjs / test-qx-map.js
├ MANIFEST.json          (无 BOM, 4,271 B)  snapshot=L2-post-M2-pre-borderfix
│                                                files[8]（含 backup_abs 一条）
│                                                taken_before[2] + NOT_taken_before[1]
├ RESTORE.txt            (无 BOM, 8,972 B)
└ RESTORE-BORDER-FIX.txt (无 BOM, 7,136 B)  专项补充，不提供独立入口
```

`qx-map-terrain.png` 的还原点 `terrain-with-old-borders.png`（443,369 B）**不在快照目录内**，由 L2 清单 `backup_abs` 指向 `preview/dynamic-map/terrain-with-old-borders.png`；脚本 `:90` 优先取该字段，**无需手工复制**。它已从 `extra_references` 升级为 `files` 一等条目（第二轮时还原器无法消费）。

## 19. 保留的限制与警示（不因本轮收口而移除）

1. ⚠ **本项目不受 git 跟踪**（`git ls-files Desktop/qunxiong` = 0 条；`management-system` 会话独立确认）。脚本自身也在 dry-run 结尾打印 `This project is NOT under git; -Apply is not reversible except by re-copying.`。**不得以 Git 回滚为任何处置的依据。**
2. ⚠ **`-Apply` 从未实际执行过** —— Codex 与本会话都只跑了 dry-run。**落盘 + 落盘后复核这条写路径在实践中未被验证**。本索引 §8 与 `README.md` 只引用 dry-run 结果；真要回退时先自行确认。
3. ⚠ **L1 不会删除 `assets/qx-map-*.js|png`** —— 还原后它们成为无人引用的孤儿文件（不影响运行），本快照不含新增资产故无法自动清理。
4. ℹ **CWD 无关性只覆盖了「从项目工作目录运行」这一种实测情形**：上轮尝试从 `C:\` 根目录运行以验证另两种工作目录，触发 `external_directory` 自动拒绝，已放弃该验证路径（未再触碰 C 盘根）。因此「从 `C:\`、桌面、`_seed-tmp` 三处实测一致」是**地图会话在自己文件中记录的声明**，本会话**只独立验证了项目工作目录一种情形**；CWD 无关这一**属性**依据脚本实现（`$PSScriptRoot` + 向上查找 + `throw` 兜底）判断成立。
5. ℹ **观察（属备份目录，本会话只读、未改）**：父级 `RESTORE.txt` 第五节写「两层共 **10** 个备份条目」，实测为 **11** 条（L1 3 + L2 8）。不影响任何结论，仅记录。

## 20. 本轮改动文件

| 文件 | 动作 |
| --- | --- |
| `FILE_INDEX.md` | §8 重写为「唯一入口 `RESTORE.ps1` + 三个真实还原层次 + L2 2/8 会变表 + 保留限制」；§三 表内快照行改「16 文件 / 2 层」；§四 阶段2 条目第 7 点同步 16 文件；§五 第 10 条由待办改为**已解决**、并新增「恢复说明收口」小节（含 10 条实测） |
| `README.md` | 目录树注脚补回退命令块与 L1/L2/无-M2 三层表 |
| `AGENTS.md` | 仅第 12 行：由「参考 `RESTORE-BORDER-FIX.txt` 的写法」改为「**还原统一走 `RESTORE.ps1`（默认只读 dry-run，只有显式 `-Apply` 才覆盖），不要手写 `Copy-Item` 相对路径命令**」。**原协作规则与桌面视频下载约定逐字保留** |
| `docs/FILE_GOVERNANCE_AUDIT.md` | 本第三轮（§17–§20） |

**移动 / 重命名 / 删除 / `-Apply` 次数：全部为 0。**


---

## 21. 动态地图语义审查后的文档收尾（`MAP_QI3_DOC_INDEX_20260930`）

> 代码中标记 `MAP_CAPITAL_SEMANTIC_AUDIT_20260930`。Codex 已独立复跑
> `test-qx-map.js` 121/0、`test-qx-core.js` 184/0、`qi-verify.mjs` 34/0，并目视检查
> 开局 / 吞并 / 旧档 / 8 处改名前后图，结论「本轮地图语义与字形可接受」，
> 并要求**只做文档治理**。

### 21.1 已验证（本轮实测，非引用旧记录）

| 事项 | 实测结果 |
| --- | --- |
| 只改文档 | 改动 3 个：`FILE_INDEX.md`、`docs/FILE_GOVERNANCE_AUDIT.md`（追加）、`_AGENT_SYNC.md`（顶部登记）。**0 移动 / 0 重命名 / 0 删除 / 0 次 `-Apply`** |
| 生产文件与测试未触碰 | `pages/game-shell.html`、`assets/qx-map-*.js\|png`、`_seed-tmp/dm*.py`、`tests/**` mtime 均早于本轮开始（已逐条对照） |
| 其他会话预览未触碰 | `preview/main-ui-aesthetic-20260930/**` 在 **11:40 仍在被写入**（`tools/v3-final.mjs` / `index.html` / `REVISION.md` / `shots/v3-h-768-qin.png`）→ 确认该会话**进行中**，已列为禁动，本轮 0 触碰 |
| 文档快照层已建 | `stage2-backup/qi3-docs-20260930/`（3 条 + `MANIFEST-DOCS.json` + `RESTORE-QI3-DOCS.ps1`）；dry-run 实测 **3/3 `SRC_OK=True`**、全部 `no-op`、**未执行 `-Apply`**。⚠ 该层**只含文档**，与同目录地图资产层性质不同，勿混为一层 |
| 路径真实存在 | 本轮写入文档的 **31 条路径**（文档/证据/生成器/快照/清单）逐条 `Test-Path`，**缺失 0** |
| 快照总量与层数已重清 | `stage2-backup/` 实测 **49 文件 / 5 层**（L1、L2、qi-20260930、qi-names-20260930、qi3-semantic-20260930）+ 父级 6 个入口文件；备份条目合计 **41** 条（L1 3 + L2 8 + QI 8 + QI-names 8 + QI3 11 + DOCS 3） |
| `qi3-semantic` 层自共 | dry-run 11/11 `SRC_OK=True`，其中 `qx-map.js` 与 `qx-map-terrain.png` 显示 `no-op` → **语义审查轮只改数据与字形、未动地形与渲染器**（交叉验证，非假设） |
| 名称审查作废链已标注 | `QI-NAMING-REVIEW.md`（第一轮「13 条隐藏成点」）与 `QI2-NAMING-REVIEW.md`（第二轮「可读但语义错」）均已加**作废横幅**并指向现行 `QI3-SEMANTIC-AUDIT.md`；按 AGENTS.md「历史保留但标注过时」未删除 |
| `docs/GAMEPLAY_DECISIONS.md` 未改 | 已读：其中无与本轮地图命名/字形相关的玩法决定变更（其「不凭空绘制未确认的郡县边界」与本轮无冲突），故**未改** |
| **行尾本转换已自拥并修复** | 追加审计文档时用 Python `Path.write_text()` 写入，**平台默认把 `\n` 转成 `\r\n`**，把本为 LF 的 `FILE_GOVERNANCE_AUDIT.md` 整个文件改成 CRLF（531 行 → 583 行、多 583 B）。对比快照定位后已回写为 LF（使用二进制写入，避免再次被转换），现三份文档行尾与快照一致、均无 BOM。右两份文档（`FILE_INDEX.md` LF、`_AGENT_SYNC.md` CRLF）未受影响 |

### 21.2 待确认（本轮新增，均未处理）

1. **无 git 兜底仍未解决**（沿用上优项）—— `git ls-files Desktop/qunxiong` = 0。本轮又新增了一层快照，**可逆性仍完全依赖副本 + MANIFEST**。建议 `git init` 与本项一并决定。
2. **`-Apply` 落盘路径仍未实际验证**：本轮与前三轮**均只做 dry-run**。真要回退时先自行确认（不要把本文的 dry-run 记录当成已验证的落盘）。
3. **写入本项目前先备份不是项目规定**：`AGENTS.md` 只强制要求改 `pages/game-shell.html` 或 `assets/` 生产文件前做快照，**未要求改 `docs/**`、`FILE_INDEX.md` 前备份**。本轮自行做了（并建了 `qi3-docs` 层），但**这是本轮的自主行为，不是已有规则**→ 待推为规则或明确仅限“修改治理文档”。
4. **`stage2-backup/` 开始承载了不同性质的快照**：前两层是地图资产，新增的 `qi3-docs` 层是**纯文档**；且 `qi3-semantic` 层混入了 `verify/dynamic-map/QI2-NAMING-REVIEW.md`。目录名 `stage2-backup` 已不能准确描述内容。待确认是否拆出一个与地图无关的通用快照根目录。
5. **统一入口覆盖不完整**：`RESTORE.ps1` 只分派 L1/L2，后三轮各有自己的 `RESTORE-*.ps1`。回退时容易误用统一入口。待确认是否将 `RESTORE.ps1` 扩展为按目录自动发现。
6. **`qi3-before.html` 是副本而非生产页**：它改指了本地资产路径，供前后对照用。它不被任何生产页引用，但会被“遍历 `pages/` 就当主入口」的工具误拍。待确认是否需要在文档里明确排除。
7. **`_seed-tmp` 成员负载越来越多**：实测根级 `.py` 已 **82** 个（其中 `dm*` 31），且本文件历史上存在 **56 / 68 / 69** 三个相互矛盾的旧值。本轮已统一为一处，但 `无效历史脚本`（读已删图片的 22 个）仍需单独清理。
8. **主界面优化会话仍在运行**：本轮已把它写入活跃会话表并列禁动，但**它的预览目录里还会继续增文件**，本轮因此**无法给出它的文件总数**，待它交付后再补记。

### 21.3 本轮对 `FILE_INDEX.md` 的更正明细（防止后人引用过时数字）

| 条目 | 旧值 | 现行值 |
| --- | --- | --- |
| `test-qx-map.js` 项数 | 59 | **121** |
| 四组单测合计 | 485 | **547** |
| 动态地图专项回归 | 未收录 | **34 / 0**（`qi-verify.mjs`） |
| `preview/dynamic-map/` | 180 文件 / 10.4 MB | **220 文件 / ≈14.9 MB** |
| `stage2-backup/` | 16 文件 / 2 层 | **49 文件 / 5 层** |
| `verify/dynamic-map/` | 22 文件 | **80 文件**（70 图 + 7 md + 3 代码/复现页） |
| 动态地图生成链 | `dm1`–`dm18` / 18 个 | **`dm1`–`dm32`（`dm19` 空缺）/ 31 个** |
| `_seed-tmp` `.py` | 68 / 69 / 56（三处矛盾） | **根级 82 + 子目录 3 = 85** |
| `qx-map-data.js` 重生成方式 | `dm4` / `dm7` | **`dm4` → `dm28` → `dm7`** |
| `_AGENT_SYNC.md` 体量 | 850 行 / 143,831 B | **1021 行 / 192,031 B** |

**移动 / 重命名 / 删除 / `-Apply` 执行均为 0。**

---

## 22. B1 玩法模块拆分 · 正式生产接入（2026-10-01 · `B1_PRODUCTION_INTEGRATION_20260930`）

> 结论区分：**已验证** = 本轮实测并留下可复跑证据；**待确认** = 需他方或后续轮次处理。

### 22.1 归属变更（已验证）

- `assets/qx-core.js` 的角色从「玩法规则层单体（108,965 B）」变为「**装配门面（6,618 B）**」，**文件名未变、路径未变**，所以引用它的地方（主页面 `<script>`、`tests/test-qx-core.js`、`tests/test-qx-territory.js`、`tests/test-qx-event-contract.js`、`verify/qx-gameplay-verify.mjs`）**无需改动即继续可用**——这是选择「同级七文件 + 门面」而不是新建子目录的主要原因。
- 新增 6 个同级生产文件：`qx-params.js` / `qx-util.js` / `qx-territory.js` / `qx-events.js` / `qx-save.js` / `qx-settle.js`。**`assets/core/` 子目录方案已作废，生产不存在该目录。**
- `pages/game-shell.html` 只增 6 行 `<script>`（90,130 → 90,417 B，无 BOM，CRLF 2,090 → 2,096），原 `qx-core.js` 那一行原样保留。外部引用 10 → **16** 条。
- 生成源与全部证据集中在 `preview/module-split/b1-production-backup-20260930/`；原单体快照 `backup/assets/qx-core.js` 与原页面 `backup/pages/game-shell.html` **保持只读**，是唯一的回滚源与等价基准。

### 22.2 可逆性实测（已验证）

- `MANIFEST.json` = `DEPLOYED__NEVER_RESTORE_APPLIED`，8 个目标的 `actual_deployed_sha256` 与 `expected_sha256_after_deploy` **逐一相等**；`restore_applied=false`。
- 接入后跑 `RESTORE.ps1` **默认 dry-run**：`EXIT=0`，合计 8 项 = **2 would-OVERWRITE + 6 would-DELETE**，未知 0 / 缺失 0 / 冲突 0，末行 `DRY-RUN: nothing was written`。**全程未执行 `-Apply`。**
- 14 个 `protected_untouched` 哈希在接入前后完全一致（地图资产、`qx-ui.js` / `qx-ui.css`、测试、文档、根目录生成链产物等）。
- 两次自检中止都发生在**写页面之前**、且都由闸门触发：一次是候选锚点不唯一（根因：六行误用 bare LF），一次是反向校验下标错位。**中止即零副作用**，说明「先校验候选、后写页面」的次序是有效的。

### 22.3 引用扫描实测（已验证）

真实 `file://` 打开正式页面（headless + 原生 CDP）时：16 个 `file://` 响应全部 `200`、无 4xx/5xx、无本地加载失败；7 个 `qx-*.js` 的**浏览器实收字节与磁盘字节逐一相等**；页面内 script 顺序实测 = R-5 固定顺序且 `qx-core.js` 在最后；`QX` 为唯一全局对象、**71 键**、首 `VERSION` 末 `yearLabel`，无 `default`/`module` 包装层。

### 22.4 本轮新增的两类待办（待确认）

1. **`docs/**` 与 `FILE_INDEX.md` 仍未纳入快照惯例**：本轮只按 `AGENTS.md` 的硬性要求快照了 `pages/game-shell.html` 与 `assets/`，两个治理文档是**原地改写、无副本**。若后续要动 `FILE_INDEX.md`，建议先复制一份（沿用 `qi3-docs` 那种纯文档层的做法），否则等于在无 git 兜底的项目里原地覆盖索引。**是否推为正式规则待定。**
2. **`qx-util.js` 的「不外露」是设计决定，不是疏漏**：它作为前置依赖被门面工厂闭包消费，**刻意不挂到 `QX` 上**（E-5）。后续若有人按「模块都要挂全局」去补 `QXUTIL` 的键，会破坏 71 键契约与 `test-qx-core.js` 的键序断言。已在 `FILE_INDEX.md` 就地标注。

**本轮 移动 / 改名 / 删除 / `-Apply` 执行 均为 0。**

## 2026-10-01 MAP_NAV_TWO_FILE_PRODUCTION_INTEGRATE_20261001（纯键盘导航两目标正式接入）

**本轮唯一正式写入 = 2 个目标**（Codex 单独授权，用户已全权交由 Codex）：

| 目标 | 动作 | 接入前 | 接入后 | sha256 |
| --- | --- | --- | --- | --- |
| `qunxiong-main-ui.design/pages/game-shell.html` | 覆盖 | `4e749dbe…` / 90,417 B | **92,890 B** | `ebafb796242bf42a28bacf7198fdf13fc8a731ef5130356730a90d50628718e2` |
| `qunxiong-main-ui.design/assets/qx-navkeys.js` | **新增** | 不存在 | **4,767 B** | `fd82574ab09ac9f73594d2c6d31725cc0fb4ff9952eaf339c48766d4e5bd6d25` |

两 hash 均与快照 `MANIFEST.json` 逐位相等；正式页与已核候选同 hash。

### 已验证（证据）

1. **前置闸门 21/21**：接入前 page 仍 `4e749dbe`/90,417 B、navkeys 不存在、**MANIFEST 15 个保护文件全部 MATCH**、
   候选双 hash == MANIFEST == Codex 报告、备份 == `before_sha256` == `backup_sha256` == 正式现盘。
   任一不符即停（本轮实际触发过一次中止，见下）。
2. **写前双 cwd 干跑**：默认真实只读 dry-run 在 3 个 cwd（项目根 / design 根 / Temp）均 exit 0、
   `mode=production`、两目标列出、`state=pre-deploy` 与 `state=not-deployed`、全部 preflight 通过、零写。
3. **写入方式 = 应用 diff，非整页复制**：对**当前正式页**套用候选 diff（**8 个变更块 / +38 −3 行**），
   逐块内容为 svg `tabindex/role/aria-label`、拖动 5px 阈值（`DRAG_TOL`/`dragMoved`/`suppressClick`）、
   `window.__qxNav` 薄封装、`click` 吞掉一次、拖动起止三处、`qx-navkeys.js` 的 `<script>`。
   **无颜色 / 布局 / CSS / 数值 / 归属逻辑改动**；`patch(正式页+diff)` 断言等于候选 hash 后才落盘。
4. **接入后 RESTORE 默认只读 dry-run**：3 个 cwd 均 exit 0、`mode=production`、
   两目标均 `state=post-deploy`（还原契约正确识别已部署态）。**全程未 Apply。**
5. **正式页真实 CDP 复核 17/17 exit=0**（`verify_navkeys_production.mjs`，派生自 Codex runner，断言未改）：
   方向键 1.5/2/3/4x 均**实测 10.02%** 可见宽（CTM 逆矩阵独立测量，非复算实现公式）；
   `+/-` 连续缩放 + 钳制 `[minZoom,4]`；`Home` 复位；边缘钳制停在边界；**拖动 >5px 松手不误选国**且平移发生；
   **普通点击仍可选国**；`Tab` 第 19 次聚焦地图（原生 outline，未加 CSS）；
   焦点在按钮上时方向键不劫持地图；**页面 JS 错误 0 条**。
6. **视觉无额外变化**：正式页截图 `shots/production-nav-home.png` 与 Codex 已核候选基准视觉
   `shots/codex-nav-candidate-home.png` **逐字节一致**（同为 `sha256=1c8c410b…`，1,204,811 B）。
7. **未破坏 B1 与地图链**：主页面 script 顺序仍为
   `map-mask → map-borders → qx-params → qx-util → qx-territory → qx-events → qx-save → qx-settle → qx-core
   → qx-map-data → qx-map → qx-navkeys → qx-ui`；B1 七模块齐全，navkeys 位于 `qx-core.js` 之后。
   **未重部署 B1、未改地图生成器。**

### 待确认 / 未覆盖（如实标注，不夸大）

- **滚轮（F1）仍未覆盖**：本机 headless 下 CDP `mouseWheel` 对 `#mapPane` **送达 0 次**
  （含 hover 预置与两步 delta 两种派发）。「模块未接管 wheel」由 **A1/A2 静态审计**证明
  （模块只注册 `keydown`，wheel/mousedown 仅存于内联控制器，无双绑），**非滚轮实测通过**。
- **不声称全地图完成**：本轮只接入导航交互，未做全地图巡检。
- **玩法涌现式易主仍未覆盖**（首版无占领机制），与本轮无关但仍是开放项。

### 本轮实际中止过一次（记录在案）

落盘闸门首跑**中止（exit 3）**：我在脚本里把 diff 形状期望写成 `+38/−3`，但计数代码有 bug
（新增行误用旧侧区间 `o[2]-o[1]`，正确应为新侧 `o[4]-o[3]`），导致真实 `+38/−3` 被算成 `+3/−3` 而被误判不符。
**修正计数器后 diff 形状为 8 块 / +38 / −3，与已核值一致**，才允许落盘。
→ 再次印证 AGENTS.md 与治理要求：**校验断言必须独立于被测数据**，且**中止比假通过更可取**。

### 归属登记

- 两运行资产来源 → `FILE_INDEX.md`（主入口行改写 + `assets/qx-navkeys.js` 运行资产行 + 来源块）。
- Codex 新 QA runner / 还原 proof 目录 / 正式页复核产物 → `FILE_INDEX.md` 明确登记为
  **测试与证据，属 sea 预览目录，不是运行时游戏资产**。
- 脚本 `integrate_two_files.py`（唯一落盘脚本，含前置闸门 + diff 形状校验 + 落盘后自证）留在快照目录。

### 本轮 移动 / 改名 / 删除 / `-Apply` 执行 均为 0。

旧外目录 `preview/production-backup-nav-20260930/` **保持只读历史、未修复、未删除**；
未触碰任何其他会话文件。


## 2026-10-01 MAP_POST_NAV_JUN_CANDIDATE_PREPARE_20261001（郡层候选准备 · **未部署**）

**范围**：只准备郡层候选，**正式生产零写入**。导航阶段生产写权**已于本任务开始时撤回**。

### 已验证（22/22 exit=0，`verify/evidence/_jun_candidate_qa.json`）

- **候选页 diff = 7 块 / +27 −0**：零删除、**零资产路径改写**。内容仅：`<g id="junHost">` 层
  （插在 `#dominionTint` 之后、`#hitHighlight` 之前）、`renderJun()` 薄接线
  （挂 `applyZoom()` 末尾 + 既有 3 处 `leftRid` 赋值点）、两个模块 `<script>`。
- **不引第二控制器**：缩放全程只经既有 `__qxNav.setScale/reset → applyZoom`；
  郡层零输入监听（静态审计 `注册=[]`），wheel/鼠标/键盘无双绑。
- **阈值与实画**：1x 郡线 0；1.5x 郡线 1、郡名 0；2/3/4x 郡线 1 + 郡名 2。
  （LINE≥1.2、NAME≥2、full≥3 逐档核对）
- **郡名字号**：屏幕 **13px**（目标带 12~14），四档一致；**落点不撞国名/城名字框**（命中 0）。
- **数据不变量**：有部 **10** 国 / 无郡 **22** 国；每国 **2–3** 郡，合计 **23**；
  无郡小国 `append` 返回 `false`（不画郡）；`count == len(jun)`。
- **32 国动态归属未受影响**：`QXMAP.ownerMapOf` 与 `QX.ownerOf` **逐 rid 一致（不一致=0）**；
  郡只按 `QXCMD_DATA[rid]` 取数，**不持有 owner 状态**。
- **导航未回归**：方向键单步 **10.00%**（`124.40px / 1244px`，4 次真实按键），
  交叉印证可见图宽 ≈768 单位 ≈1536/2。
- **JS 错误 0 条**。

### 待决差异（阻塞视觉验收，未自行绕过）

1. **【结构性】朱砂国界与 owner 色被光栅化进同一张位图，无中间层可插。**
   `qx-map.js` 的 `render()` 把「L1 owner 平色 + 陆界红线(`RED=[216,64,47]`) + 全部国名/城名/都城名」
   一起画进**同一张 canvas**，再赋给 `#dominionTint` 的 `href`。
   DOM 顺序实测 `["mapBg","borderLayer","dominionTint","junHost","hitHighlight"]`，
   **不存在「owner 色之上、朱砂国界之下」的插入点**。
   要求「郡在 owner 色上 / 朱砂国界下」因此**无法在不改 `qx-map.js` 合成结构的前提下满足**。
   本轮**没有**擅自拆分该 canvas（那会改动地图合成与既有观感，超出「只新增两个原样模块 + 薄调用」授权）。
2. **截图未能看到郡层 —— 视觉验收仍未完成。**
   DOM 断言成立（郡线 1 条、郡名 2 个、13px），但在 `zx=zy=0`、3x 下视口落在地图左上，
   rid 17 的郡锚点不在画面内，故 5 张截图里**看不到**郡线与「北岭/南原」。
   需要用 `QXJUN.fitBox(rid)` 取景后再截图，才能给出真实观感证据。**故不宣称视觉通过。**
3. **`QXLAB_BLOCKS` 与生产动态国名位置无法互校。**
   该遮罩由旧 preview 的标签布局生成；生产国名落点由 `qx-map.js` 运行时按
   「最大连片领土重心 + 避让」动态算出，且 `QXMAP.stats.labels` 只暴露
   `{own,home,inside,clear,scale}`，**不含 x/y**，因此无法用生产接口核对遮罩是否仍对齐。

### 测试方法学自查（本轮修正了 5 处自己的错，均记录在案）

- **截图曾全部是弹窗**：`#modal`（大朝会）在页面上可见且铺满视口（`display:flex` / 1576×1208），
  导致 `elementFromPoint` 一律返回 `modal`、合成点击到不了 svg。**先收弹窗再截图**并加断言。
- **`getScreenCTM()` 不含 `#mapZoom` 的 CSS 变换**：据此算出的「可见宽度」恒为 1536，等于没测缩放。
  改用对**已变换**地图窗宽度的测量。
- **1x 下测平移是错的测试**：`clampPan` 在整图可见时强制 `zx=zy=0`，平移本就不可能动。
- **量纲混用**导致 12.44% 的假读数（拿「用户单位位移」除以「每 1000px 的用户单位数」）。
- **`setScale(2)` 后误接 `reset()`** 把缩放又拨回 1。

### 归属与权限

- 归属已登记 `FILE_INDEX.md`（**仅 preview 候选，明确标注非运行资产、未部署**）。
- 生产 `pages/`、`assets/`、`_seed-tmp/` 生成器**全程只读**：page 仍 `ebafb796…`、
  `qx-navkeys.js` 仍 `fd82574a…`、15 个保护文件全部不变、`qx-map.js`/`qx-map-data.js` 未动。
- **本轮 移动/改名/删除/生产 Apply 均为 0。**


## 2026-10-01 MAP_MOUNTAIN_SHIFT_PREVIEW_INTEGRATE_20261001（预览内永久落实 · 11/11）

**范围**：仅 `preview/sea-parchment-20260930/mountain-proof-20261001/` 隔离预览 adapter。
正式 `pages/`、`assets/`、`_seed-tmp/` 生成器、`qx-map.js` **零改动**；无郡；未混 wave/wash/glyph；
未拆 owner；无双 controller；**无快照、无生产接入**。

- **part-a `x 336→348`**（最小平移；y/w/h/op 不变），part-b 原样；
  层序永久改为 `g.terrain-decor` 在 `#dominionTint` 之后、`#hitHighlight` 之前
  （B 档；A/B 实测已证 A 会被 0.82 不透明度的整幅归属色压死）。
- **生成源 `layers/terrain-decor.js` 逐字节未改**（`d6555dec…`）；
  仅 adapter（`766256c6…`）复制对象并**覆盖 x**、把 `src` 改指副本。
- 候选页 `5341732f…` / 94,987 B，**diff 1 块 / +38 / −0，正式路径改写 0**；
  正式 page `ebafb796…`、nav `fd82574a…` **未变**。
- **检测（当前位图口径）**：文字（中性深墨）含 **±4 图单位 buffer** **0 相交**；
  朱砂陆界 **0 相交**；两框**吐蕃 100%**、海 0、其他国 0。JS 错误 0、资源加载失败 0。
- **实图**：`shots-final/FIN-full-{1,2,3}x.png`（1x CTM.a 0.80990；2x 1.61979 zx−79 zy−498；3x 2.42969 zx−430 zy−1025）。
- **modal 记录分开**：夹具恢复动作已执行（`data-qafix` 移除、三项内联样式清除、`style`/`hidden`/`aria-hidden`
  按原属性有无处理）；`hidden`/`aria-hidden` 与原一致；**`hasStyle` false→true 单独归因为业务自身重开并重写
  内联 style（外部变化）**，不计入夹具恢复结果。弹窗功能仍 uncovered。

**如实未覆盖 / 限制**

1. **annexRegions 隔离项强度不足**：调用成功但 `owner 变化=false`（rid21 仍吐蕃），
   等于在**未变更**归属下重跑同一检测，**不等于真实动态易主场景**，标 uncovered。
2. 墨分类**只覆盖当前 `#dominionTint` 位图**，**不声称对未来动态 label（归属变更导致文字重排）安全**。
3. **3× 下 part-b 在画面外**（屏 rect 左缘 −339.1 px，取景按 part-a 居中），故 3× 实图看不到 part-b。
4. part-b 落点 `x=2` 贴地图左缘（1×/2× 左内缩仅 1.6 / 3.2 px），按指示本轮**未改**。
5. **不报地图整体完成**：本轮仅两处吐蕃山组的预览落实，全图未完成。

**归属**：`FILE_INDEX.md` 已登记本预览为**非运行资产、未部署**；本条为治理审计自有条目。

**V6 第四十一轮（`UI_THEME_WHOLE_NORMAL_INTEGRATE_20261001`，2026-10-01，main-ui-aesthetic 会话）**
新增/变更（**已验证**）：`preview/main-ui-aesthetic-20260930/v6-bronze-cinnabar/assets/button-complete/small-load-normal-v2.png`
（2248969B，sha256 `c27820dd…a57fe`，与源逐字节一致）——被 `#btn-load` 与 `#btn-theme` 两个 selector 的
**normal** 复用，**同一张图、未复制第二份**；规则写在同目录 `v6-btnsrc.css` 的两个独立块，均只作用于各自单一 selector。
证据归属 `preview/main-ui-aesthetic-20260930/evidence/{theme-fixture,theme-verify,load-verify,load-live-fixture,small-v2-proof,small-normal-proof,court-card}/`。
未触碰生产 `pages/game-shell.html`、`assets/qx-map-*`、生成器 `_seed-tmp/dm*.py`；0 越界写入。
**待确认**（不得当已完成）：`#btn-theme` 与朝议 `.qx-opt` 的 hover/active/focus/disabled 完整位图仍缺；
`.qx-opt` hover 断言仍 FAIL（`v6-regress` 37/38）。原生 `:focus-visible` 仅为可达性，不计素材态。

**V6 第四十三轮（`UI_HELP_WHOLE_NORMAL_INTEGRATE_20261001`，2026-10-01，main-ui-aesthetic 会话）**
变更（**已验证**，EXIT 0）：`v6-btnsrc.css` 新增第三个独立块，只作用于 `button#btn-help`（84.4×38.4、whole contain、
原「❖ 图例」12px/18px 居中、清旧材质与生成盒伪元素、保留原生焦点）。**不新增图**：
`assets/button-complete/small-load-normal-v2.png` 现被 `#btn-load` / `#btn-theme` / `#btn-help` 三个 selector 的
**normal** 复用（同一张 sha256 `c27820dd…a57fe`）。runner `tools\_help-verify.mjs`，
证据 `evidence/help-verify/`。未触碰生产 `pages/game-shell.html`、`assets/qx-map-*`、生成器；0 越界写入。
**待确认**（不得当已完成）：这三个控件的 hover/active/focus/disabled 完整位图仍缺；朝议 `.qx-opt` hover 断言仍 FAIL
（`v6-regress` 37/38）；原生 `:focus-visible` 仅可达性，不计素材态。

**V6 第四十五轮（`UI_ORIENT_WHOLE_NORMAL_INTEGRATE_20261001`，2026-10-01，main-ui-aesthetic 会话）**
变更（**已验证** EXIT 0）：`v6-btnsrc.css` 新增第四个独立块，只作用于 `button#btn-orient`（84.4×38.4、whole contain、
DOM 12/18 居中、清旧材质与生成盒伪元素、保留原生焦点、`.on` 态不生成任何材质）。**不新增图**：
`assets/button-complete/small-load-normal-v2.png` 现被 `#btn-load` / `#btn-theme` / `#btn-help` / `#btn-orient`
四个 selector 的 **normal** 共用（同一 sha256 `c27820dd…a57fe`）。runner `tools\_orient-verify.mjs`，
证据 `evidence/orient-verify/`。未触碰生产 `pages/game-shell.html`、`assets/qx-map-*`、生成器；0 越界写入。
**待确认/缺口**：① **实际横竖布局切换未实现**（原 handler 只改 class+文字+toast，地图几何不变）—— 属玩法缺口，未修；
② 这四个控件的 hover/active/focus/disabled 完整位图仍缺；③ 朝议 `.qx-opt` hover 断言仍 FAIL（37/38）；
④ 原生 `:focus-visible` 仅可达性，不计素材态。

**V6 第四十七轮（`UI_AUDIO_WHOLE_NORMAL_INTEGRATE_20261001`，2026-10-01，main-ui-aesthetic 会话）**
变更（**已验证** EXIT 0，PASS 30/FAIL 0）：`v6-btnsrc.css` 新增第五个独立块，只作用于 `button#btn-audio`
（84.4×38.4、whole contain、DOM 12/18 居中、清旧材质与生成盒伪元素、保留原生焦点）。**不新增图**：
`assets/button-complete/small-load-normal-v2.png` 现被五个 selector（`#btn-load`/`#btn-theme`/`#btn-help`/
`#btn-orient`/`#btn-audio`）的 **normal** 共用（同一 sha256 `c27820dd…a57fe`）。runner `tools\_audio-verify.mjs`，
证据 `evidence/audio-verify/`。未触碰生产 `pages/game-shell.html`、`assets/qx-map-*`、生成器；0 越界写入。
**待确认/缺口**：① **音乐发声未实现**（handler 无音频调用、全页无音频实现）—— 未新增功能、不得称播放通过；
② `this.textContent=...` 会摧毁内层 `span.plaque-face` 包装（theme/orient 同款），属**原 handler 既有问题**，未改；
③ 五个控件的 hover/active/focus/disabled 完整位图仍缺；④ 朝议 `.qx-opt` hover 断言仍 FAIL（37/38）。

**V6 第五十轮（`UI_LOAD_SECONDARY_FIVE_STATE_PREVIEW_20261001`，2026-10-01，main-ui-aesthetic 会话）**
变更（**已验证** EXIT 0，PASS 44/FAIL 0）：`v6-btnsrc.css` 中 `button#btn-load` 由单张
`small-load-normal-v2` 改为 **已认可 secondary 完整五态原图**（normal/hover/pressed/focus/disabled），
盒 84.4x42.2（AR 2.0000）、整幅 contain、DOM 12/18；状态优先级 disabled>active>focus-visible>hover>normal 已实测
（含 focus+active 同命中显示 pressed、原生 outline 保留）。**未新增任何图**（复用 save 既已认可的同一套五态），
未重绑 handler、未改存档、未动 save/其余四控件/父布局。runner `tools\_load-five-verify.mjs`，
证据 `evidence/load-five-verify/`。未触碰生产 `pages/game-shell.html`、`assets/qx-map-*`、生成器；0 越界写入。
**待确认/缺口**：① **真实读档业务 uncovered**（刻意只计数不执行）；② normal 与 pressed 在 1× 下仍较近似（如实保留）；
③ theme/help/orient/audio 四态缺、save 未动；④ 朝议 `.qx-opt` hover 断言仍 FAIL（37/38）；⑤ 整 UI 未完成。

**V6 第五十二轮（`UI_THEME_SECONDARY_FIVE_STATE_PREVIEW_20261001`，2026-10-01，main-ui-aesthetic 会话）**
变更（**已验证** EXIT 0，PASS 56/FAIL 0）：`v6-btnsrc.css` 中 `button#btn-theme` 由单张
`small-load-normal-v2` 改为 **secondary 完整五态原图**（normal/hover/pressed/focus/disabled），盒 84.4x42.2（AR 2.0000）、
整幅 contain、DOM 12/18；优先级 disabled>active>focus-visible>hover>normal 已实测（focus+active 同命中显示 pressed、
原生 outline 3px solid 保留）。**未新增任何图**（与读档共用同一套五态），未改 handler、未动 save/load/help/orient/audio、父布局。
runner `tools\_theme-five-verify.mjs`，证据 `evidence/theme-five-verify/`。未触碰生产、`assets/qx-map-*`、生成器；0 越界写入。
**待确认/缺口**：① help/orient/audio 四态仍缺；② 朝议 `.qx-opt` hover 断言仍 FAIL（37/38）；③ 整 UI 未完成；
④ 原 handler `this.textContent=` 会拍平内层 `span.plaque-face`（既有行为，未改）。

## 2026-10-03 · Codex文档与组合独立审查收尾

**已验证**：原组合/按钮实验会话已ready、原PID28312不存在、独占释放；根Codex只读审查及默认RESTORE dry-run完成，报告位于`preview/ui-map-combined-20261002/codex-review-20261003/REVIEW.md`。27/17创建hash匹配、实际删除0；单状态装配与离线四样本成立，不是整页视觉、真实键盘或三视口通过。原lab的normal镜像误disabled、bbox端点多算1、报告旧指标和只读源路径问题已交新变体任务，原件保留。正式导航对齐缺口独立待办。

用户新任务已实际送达一次性OpenCode会话`ses_f02549cb2ffe5HEUadP5kVVCG6`，只写`ui-map-ochre-bold-20261003/**`及`button-xingkai-lab-20261003/**`；来源、生产与素材只读。10月3日文档收尾时inspect遭spawn EPERM，本记录只采用最后成功的waiting事实，不声称当前仍执行或已完成，不绕限制。

新增`docs/HISTORICAL_OFFICERS_80.md`（44305B）、`docs/OFFICER_RECRUITMENT_DISCUSSION.md`（8917B）和`docs/research/officers-80-20261003/CHECK.md`。人物80/80编号连续且唯一，身份/背景/游戏方向/来源均存在，37来源定义无悬空引用；独立只读review核常见别称不重复、现有六名演示官员描述与生产一致。生产pages/assets HTML/JS/CSS引用扫描无匹配。这些是设计资料，无运行依赖；人物不等席位，招募未实施、跨时代共存仍待讨论。

本轮串行更新FILE_INDEX、README最小导航、GAME_PROGRESS_AND_ROADMAP及自己sync，均由根Codex完成，新实现者明确禁写这些文档。未移动、重命名、删除其他文件；未改生产、地图生成物、玩法、存档或郡县。郡县取消仍有效，旧郡层索引仅历史。

**待确认**：外部字体真实授权与行楷可用文件、新视觉变体交付、原组合导航对齐、合规真实页面验收；人物资料的精确年代与争议专题不作学术定论。80资料库未生成运行时人物数据或画像，求贤/荐举/来投是讨论方案而非确认规则。唯一automation7当前文件为40分钟ACTIVE，旧静态监督不恢复。

## 2026-10-03 13:25—13:28 · Codex中断恢复与归属转移

**已验证**：权限恢复后只读inspect原视觉会话仍waiting，精确PID19656与会话/marker匹配执行进程均0；两个目标目录不存在，原日志末写为2026-10-02T17:34:39Z。waiting不等于进程仍在工作。已复制原日志、保存完整导出与退出/产物证据到`opencode-relay/.runtime/ui-ochre-bold-xingkai-20261003.aborted.*`，撤销旧独占，不删除旧记录、不复用会话。

唯一恢复会话`ses_effc45bf4ffe1n03rl0wsKGR2t`实际marker/user消息`msg_1003ba474001qYtmGpKe0CaTcW`已核，PID14924；创建记录`ui-ochre-bold-recovery-20261003.create.json` phase=sent。只接管两空preview目录和自己登记，其他文件只读。官方automation_update已成功把现有automation7改为监督新会话，保持40分钟，不新建监督。根Codex串行最小更新索引、进度和自己的sync；未改任何产品文件、玩法、生成物或素材，未移动/重命名/删除文件。

**待确认**：真实行楷在Windows Fonts、HKLM/HKCU和项目均未找到；simkai实际KaiTi。字体替代已交用户选择，未答前不自动换。新预览仍待交付和独立验收，原导航对齐、真实整页/键盘/三视口仍未覆盖。用户对一般审批的授权不把实质风格、玩法或范围选择变成自动决定，也不解除已拒绝页面工具的边界。

### 同轮后续 · 13:32恢复模型失败与撤独占

恢复会话已送达后opencode/space-bunny-free返回APIError 403、isRetryable=false，原文“OpenCode's free tier can only be used from within OpenCode”。这不是用户未授权，也不是页面工具拒绝；不改变客户端身份或绕服务限制。根Codex独立核PID14924与marker进程0、两目录仍不存在，无产品实施。完整导出/log复制与精确过程证据保存在`opencode-relay/.runtime/ui-ochre-bold-recovery-20261003.failed.*`；create记录保留真实送达字段，另标执行失败。该会话独占撤销，不复用、不重试免费模型。

已把“Codex直接实施或指定其他OpenCode模型”交用户选择；字体另待选择。automation7已再次官方更新当前等待状态、每40分钟，无变化静默、不轮询结束会话。索引与进度同步失败事实，不能沿用13:28送达时的waiting当现在仍施工；无文件移动、删除或生产写入。

### 14:03—14:04 · 人工明确一次重试，仍同403

用户明确“重试一下”，按原模型/agent只重试一次，新干净会话`ses_effa39905ffewD9vmZ5Kw14sbt`实际送达`msg_1005c6772001sJUicpVu86hCSc`/PID30400。未改身份、header、服务配置或实现范围；仍APIError403/isRetryable=false，同免费服务限制。精确/marker进程均0、两目标目录仍不存在，未实施，独占已撤销；导出/log复制与进程证据`ui-ochre-bold-human-retry1-20261003.failed.*`保留。本轮不连续重试、不复用结束会话。

独立只读子会话核原组合97516B、隔离20775B、底图1360210B、正式页92890B及四SHA均匹配。根Codex仅写调度证据、最小状态与自己的sync，未改产品、素材、生成器、玩法或存档，未移动/重命名/删除文件。官方更新automation7到最新失败/待选择状态，仍40分钟、不新增。用户重试没有答复实施路线或字体选择，不能代为决定。

### 15:01 · 人工再次要求重试，服务实际工具响应恢复

最新“你再试试”只授权原配置再调用一次；前会话最新终态仍失败、user消息未变，精确/marker进程0、独占已释放、两目标无产物。三预览源SHA写前守卫全匹配。新干净会话`ses_eff6e90c9ffel7cXI5Ow3la9qp`实际收到`msg_100916faa001I2SpOm6nJT6r2r`/PID11888，唯一创建记录`ui-ochre-bold-human-retry2-20261003.create.json`。实际模型/agent未变，未改客户端身份/header/服务配置；当前inspect waiting，dispatch_register_agent/bash已经完成读取，不能沿用旧403称此次失败。仅原两preview与自己的sync施工，未交付未验收。

官方把唯一40分钟automation7监督目标更新为当前会话；根Codex串行最小更新索引、进度与自己的登记，旧failed/aborted原件保留，无移动、删除或产品/素材/玩法改动。字体选择仍待用户，不自动替代。下轮ready须核实际产物与证据，不能把读取工具成功当视觉完成。

### 2026-10-03 · retry2独立审查与参考暖黄局部交接

已验证：retry2已ready `msg_100c1cab3001SPUzDVkn1z3T2d`，PID11888及marker执行0、独占释放。两名干净只读审查者与根Codex核两包64项清单SHA/路径全匹配，4次RESTORE默认dry-run exit0未写；原组合、lab、blank及生产SHA不变。根实际执行真实旧海洋QA30/0，将三个输出重定向唯一目录而未覆盖历史；QA自行process.exit，末尾REPLAY.json未生成，报告如实区分。

独立未通过：全rid0=380663含主海域353691、烘入左上题签26970、孔洞2；离线前后图确认题签3041个墨像素被覆盖，属于原保护要求实现缺陷。字重QA9新权重null、级联未充分核；样本楷体参照400→700却称+100、页面旧度量/字体探测/REPORT未同步。旧RESTORE的Apply缺created路径归属/只读冲突守卫且删除后才核只读，不能凭默认dry-run称恢复安全。继承CSS一处plaque缺图保待办。具体证据 `preview/ui-map-ochre-bold-20261003/codex-review-20261003/REVIEW.md`；不把源码或离线当真实全页、键盘、三视口通过。

最新人工参考图按字节复制到Codex review，SHA `b154055eb32c57d1145269b029873a60aa20400c0be5e73375207c1d4e211547`；仅只读Pillow取色，ROI海域主要色RGB246,229,199取#f6e5c7，COLOR_PICK.json记录算法与计数。旧#b08a3e过时，不采纳参考海盗图案、文字、版式，不生成替代素材。

先核真实旧终态、原输入SHA与无进程，再创建唯一干净一次性会话“群雄参考暖黄海洋与题签修正·一次性20261003” `ses_eff292213ffe5F0qy3qhvnbFmG`，实际用户消息 `msg_100d6de62001ZJrhZzabIq28xn` / PID28332，模型/agent沿用原配置，最新waiting。记录 `opencode-relay/.runtime/ui-ocean-reference-parchment-title-fix-20261003.*`：提示词/创建驱动、前ready导出、意图、PID/log与实际送达。仅两海洋产品文件与新修正证据包授权；字重CSS/按钮/旧证据/生产/素材/生成器/玩法/存档/郡县与共享治理只读。新快照RESTORE要求先完整守卫再显式Apply，当前不Apply。

根Codex本轮只新增review/取色/调度辅助文件，串行维护自己的sync、索引、审计、进度，并官方替换现有automation7状态为新任务，仍40分钟、不新增监督。未移动、删除、归档其他文件；未打开浏览器或绕工具拒绝；未改产品、生产或招募。未来产品两文件修后旧MANIFEST保修前历史，新修正清单负责现行SHA。行楷字体待用户选择，未擅自替代。

### 2026-10-03 · 参考暖黄离线局部验收及两文件还原维护

前海洋任务ready `msg_10106cd02001w96g41X4npK0vU`，精确PID28332与marker实施0，独占释放。两个一次性只读审查者分别核源码/字节及清单/恢复，根Codex看真实离线地形和题签图，并实际重放原QA到独立新证据目录，最终64/0 exit0。主海域353691新RGB246/229/199、非主26972透明、陆地/题签差异0、题签3041墨像素保留、墨覆盖0。当前index SHA09fef093…fff9a、modulecc8fc1f5…305c。两先前重放适配失败run保留，都是证据路径重定向问题；原产品/QA算法未改，作者历史未覆盖。具体 `codex-review-20261003/YELLOW_FIX_REVIEW.md`。

独立核修正包43文件/2备份/180顶层采样项及非空SHA匹配，默认RESTORE两CWDexit0未写；不是递归所有目录保护，不是Apply完整通过。仍缺：恰好两目标白名单、实际复制backup逐目标SHA绑定、父链/backup链接拒绝、读写删相交守卫；created5项nullSHA口径需准确。真实目录未Apply，旧临时沙箱曾Apply；根本轮未执行任何Apply。QA色卡绘图仅288像素，不作观感证据，boot断言未再调用仍报告限度。原REPORT建议另派可开浏览器会话不采纳，不绕已拒绝页面限制。

同类恢复合同前后两轮失败，已改路线为仅恢复两个白名单产品，取消created/报告/证据删除。新干净一次性会话“群雄海洋两文件还原合同·一次性20261003” `ses_efecc5cc1ffeGsFJ5Z47f0cXfh`，真实user `msg_10133a3e8001n070TDaPl1Y5PN`/PID47120，当前waiting。唯一记录 `ui-ocean-two-file-restore-contract-20261003.create.json`；写入仅新 `preview/ui-map-ochre-bold-20261003/ocean-two-file-restore-contract-20261003/**`与自己sync，当前所有产品/旧包/证据/来源/生产/生成器/玩法/郡/共享治理只读。真实和sandbox均默认dry-run，不Apply；docs/索引允许Codex合法更新，不作永久还原freeze依赖。

根本轮新增自己的独立review/重放证据/runtime调度，维护自己登记、索引、审计与进度，官方替换同一40分钟automation7；无生产/产品/素材/玩法写入，无移动/删除/归档。治理文档此后的合法变化须与执行期间180采样一致的历史时点分开，不能冒它们永久字节不变。旧清单/旧Restore不覆盖，当前恢复合同等新维护包验收；整页、computed、键盘、三视口仍未覆盖，字体/按钮待办与行楷依赖仍未完成，未正式接入。


## 2026-10-03 两文件还原合同独立核对（Codex，局部通过/一处退回）

ready msg_1015bc073001hbNPh2ND7MmMvs，PID47120/marker0，独占释放。实际10项inventory/2backup/345只读SHA匹配；366保护记录只有276独立路径。真实默认两CWD exit0，329项文件/目录及来源前后不变；stage/history不存在，未Apply。源码两目标合同局部通过，但新增stage/log/history没有相同归属/只读冲突守卫，完整Apply未通过。旧qa/01两个弱判据及runs实际15而报告13已独立记录，不改旧结果冒绿。新review属于Codex辅助证据，零运行引用；所有产品和旧包保留。下一仅新输出守卫包，不归档/删历史、不生产接入。


### 输出守卫一次性新会话实际接管

当前干净一次性会话“群雄还原输出路径补核·一次性20261003” ses_efe831f6effev0aeyuLTgnguEj，实际 user msg_1017ce101001lJJ80GAhRqWALx/PID47180，marker UI_OCEAN_RESTORE_OUTPUT_GUARD_20261003，唯一 create 记录 phase sent；新会话正常交接后等待实施，不复用旧会话。 新包范围与root _AGENT_SYNC/索引/进度稿串行登记；旧精确PID与marker0及六输入SHA由驱动再核，前ready导出保存。仅新包恢复工具，无产品写入，不Apply；任务归属文件不是运行资产。


## 2026-10-03 还原辅助输出独立核对（Codex）

已ready退出释放。实际10inventory、两备份、312保护记录匹配；默认两CWD/425项树零变，重放两个真实联接负例exit2/树与外部目标零变。源码七固定输出和旧两目标块局部成立；但AST实际11路径复核目录尾正/反斜线及卷根只读范围0/11，无尾11/11，为同一核心合同真实阻断。Apply未执行。REPORT旧清单SHA、qa/01大小写run判据、qa/03 foreach弱判据准确记RESTORE_OUTPUT_GUARD_REVIEW；旧原件不改。近800行维护脚本仅作两函数限定复杂度审查，不是游戏运行依赖，不盲目大重构或归档。下一最小新包，产品/生产不动。


### 目录路径归一新会话实际接管

当前一次性会话“群雄还原目录路径归一·一次性20261003” ses_efe389c46ffefyDZ6eJmypRfa9，实际user msg_101c76426001byPFTMibL4uFmd/PID8992，marker UI_OCEAN_RESTORE_PATH_NORMALIZATION_20261003，唯一create记录phase sent。 驱动再核旧精确PID/marker0及六输入SHA，保存前ready导出，唯一新包写入已登记，不重建重复任务、不Apply。


## 2026-10-03 目录归一验收与游戏字重审计交接（Codex）

**已验证**：原ses_efe389c46ffefyDZ6eJmypRfa9已结束，PID8992/marker0、独占释放。新包RESTORE43430B、SHA bbce8270d9e0e05eb43f1c427c6fa22735c33ea9fbcc658b208c9f97a1f23521；五项清单及两备份匹配。两个干净只读审查者分别核AST/字符合同和默认CLI/实际沙盒。两真正CWD默认exit0，预览273树项和生产pages/assets零变化；五实际尾斜线/卷根/兄弟范围负例通过，保留沙盒123对象不变；真实11路径/P7b与14幂等/10边界独立成立。只三处执行逻辑改变，相关头注释另变；7写调用均在默认退出后，无删除/移动。此次路径返修接受并关闭。作者164项只作历史，未独立全量重跑；Apply及整页未覆盖。四报告勘误在新RESTORE_NORMALIZED_PATH_REVIEW，旧REPORT/QA和五沙盒run原件不改不删。

**归属**：新包与根独立review/runtime证明均非运行依赖。同步文件尾GBK追加与原UTF8混合，根本轮只Buffer替换自己的有效段，prefix/suffix字节原样，原始SHA证据在codex-normalized-path-acceptance-20261003.json；不转码别人历史。后续执行者仅UTF8原字节追加自己登记，不整文件解码重写。一般治理文档合法修改不按旧MANIFEST永久冻结。

**实际交接**：当前唯一一次性会话“群雄游戏字重级联审查·一次性20261003” ses_efdf4899affe52Vxew2h07XT9S，实际user msg_1020b76d3001Znjflt1YDBAEs1/PID23168，marker UI_FONT_WEIGHT_CASCADE_AUDIT_20261003，唯一create记录phase sent；旧精确PID8992/marker0、独占已释放。 创建驱动再核五输入SHA及旧精确进程0，保前完整导出与初始/最新人工消息区别。新字重QA仅所属新目录/自己登记，所有产品及旧材料/生产/玩法/治理只读；沿用人工最新variant max，未改服务身份。唯一automation7已替换现状态，仍40分钟，无重复监督。根串行更新索引/进度/审计，未写生产、产品、素材、生成器或玩法，无移动、删除、归档。

**未覆盖**：实际恢复写入、Apply/stage/log/history回归、新包链接负例重跑、真实computed/全页/键盘/三视口；不绕拒绝，不据作者级联发布。行楷依赖与样本口径、导航后续另排，郡县取消不恢复，招募未实现。


## 2026-10-04 字重限定验收与新组合导航交接（Codex）

**已验证**：旧字重任务ready msg_104efe2020016bHB16TWgQMEei，最新人工继续msg_104bdb2ed001Nc3gVQ1pVtgwDC，原PID23168及node/python/opencode相关实施者0、独占释放，不复用。76172B原脚本8b50a4cb…33c9、3701354B原JSON2b2ffa1e…7fda、31245B原REPORT5755be2a…29c字节/SHA实际匹配，根只内存重定向RUNS执行同源3.8秒/exit0，run20261004T035618Z-7316d81e真实70/0。重放期211来源和三原产物不变；字号/字体源候选70相同、modal消息600→700/右栏500→600与朝议来源吻合。四直连/包装固定b和动态span源检查通过。根未写产品、生产或旧QA、未安装依赖或移动删除任何文件。

**限定/勘误**：有效继承链54作者/初始值与16依赖UA建模，非作者60/10；实际16fixture非15。原hidden_samples62未过滤媒体且祖先透明覆盖判据不充分，默认关闭元素和辅助夹具不能冒可见运行覆盖；前后候选相同不等computed。原报告无移动措辞与移探针到TEMP冲突，只记事实、不清历史。76KB/1858行审计为非运行QA复杂度例外，本次收敛限定结论，不扩通用CSS引擎。根review与独立证据属于自己的codex-review目录，新证据不倒填旧MANIFEST，也不把合法治理文件变化冻结为旧来源SHA依赖。

**真实交接**：当前唯一一次性会话“群雄组合地图导航对齐·一次性20261004” ses_efae45f5dffegIPNGfldZ36MnU，实际user msg_1051ba105001HTweJZDMOf1G8k/PID18252，marker UI_MAP_NAV_PARITY_PREVIEW_20261004，唯一create记录phase sent。旧字重会话ready msg_104efe2020016bHB16TWgQMEei，原PID23168及相关writer0、独占释放。 派发前五实际产品/正式来源SHA与旧精确进程0再核，唯一create记录phase sent，marker真实已接收。沿用人工最新space-bunny-free/build/max；唯一写新preview/ui-map-nav-parity-20261004/**和本人UTF8追加，既有正式nav只读。新入口补svg焦点/API/script/拖动点击阈值，精确逆patch等原源，有限Node vm逻辑不冒浏览器。根串行维护索引/进度/自己sync段，唯一automation7现目标已替换，保持40分钟，不新增监督。

**归属及未覆盖**：新导航范围为预览施工，未正式接入；根字重证据/driver/proof非游戏运行依赖。所有生产pages/assets、旧预览材料、字体按钮lab、生成器、玩法、存档、郡县只读。真正全页/computed/鼠标键盘/三视口、行楷字体及按钮实验真实呈现仍未覆盖，禁止替代渠道绕先前工具拒绝。位图字未加粗、当前按钮暂保。前还原路径维护已关闭，Apply/stage/log/history实际执行未覆盖，不派理论维护新任务。郡县取消不恢复、80资料已完招募未实现。


## 2026-10-04 组合地图导航独立离线验收（Codex）

**已验证**：ses_efae45f5dffegIPNGfldZ36MnU已ready msg_1054012ff0017V6I9AMhZhkqzC，独占释放不复用，原任务msg_1051ba105001HTweJZDMOf1G8k。原PID18252曾重用为无关git.exe、创建时间晚于原任务，未终止；根最终相关writer与精确PID0。新104278B入口SHA73d692759d5ed34db56e3e66d6281db1a1957350785138ef14fc6d2c89ae8308，baseline逐字节等100146B暖黄源09fef093…fff9a。根从真实正式351/765—768/815—839/1040—1041/1066—1079/1290—1292六段各唯一撤回并去说明块，整Buffer等原暖黄源，不只复述作者boolean。20列明只读来源与12原包文件实际字节/SHA匹配、复跑前后保持，未冒全部旧目录递归保护。根实际执行同源QA仅两I/O适配至自己的run20261004T051338Z-572a4a83，exit0/77 PASS/0 FAIL，新JSON f86b2d4a…18a。没有build/make-manifest覆盖、旧QA写入、移动删除、安装或Apply。

**限定**：Node vm真函数/真实nav模块/handler+微小stub的1x/3x请求100/60CSSpx、倍率/上下限/Home、焦点修饰未知键、repeatboot、5px普通click/6px一次抑制成立。1x实际平移可被钳回0；真实全页/computed/CTM主路径/鼠标键盘/焦点像素/三视口/Tailwind未覆盖。原行diff块数仅辅助，强判据为源整字节重建及根逆向。作者另派可开浏览器会话建议不采纳，禁止换会话页面绕拒绝。原MANIFEST撤回文字口径不一致、sync实际BOM后UTF8插入11058B而非合同尾追加均记NAV_PARITY_REVIEW；字节后缀保持但位置不符，不转码重写作者登记或擅自删除包。

**归属**：preview/ui-map-nav-parity-20261004/**是新组合导航候选，正式入口仍pages/game-shell.html；原正式nav只读不重部署。作者12文件和根codex-review、.runtime独立证据分别登记，后者非运行依赖；根新辅助不倒填旧created清单。根串行补FILE_INDEX、进度、治理和自己Buffer当前段，其他sync原字节原样。唯一automation7改为已结束专项/待真实证据与字体选择，仍40分钟，不新增任务或监督。

**后续**：当前没有实施会话。现按钮、海洋、字重源、六层、owner与玩法不改，郡县取消。行楷选择与隔离样本数字/尺寸报告口径仍待小闭环；合规真实页面证据未具备时不伪绿或接生产。前还原路径维护关闭，实际Apply写入未覆盖；80人物资料已完、招募未实现。本轮导航接线/离线局部接受，整体UI/map仍未正式交付。

### 2026-10-04 · 人工核对完工状态后的口径修正

最新会话只读inspect仍ready msg_1054012ff0017V6I9AMhZhkqzC；最新组合104278B/SHA73d692759d5ed34db56e3e66d6281db1a1957350785138ef14fc6d2c89ae8308与正式入口92890B/SHAebafb796242bf42a28bacf7198fdf13fc8a731ef5130356730a90d50628718e2实际核对匹配。本轮主界面地图实施已交回，缺最终真实页面验收与正式接入，不称仍在施工。行楷是独立按钮实验，按人工现有按钮暂保的范围，不作为主界面地图交付前置条件。

本次只修进度入口及依赖口径、根自己sync段并替换现有40分钟监督状态；不新建实施任务、不重跑已接受专项、不改产品或生产。真实整页/键鼠/三视口仍未覆盖，未因“实施完工”改成正式验收通过。保留所有历史原件。

### 2026-10-04 · 人工新任务：组合界面拆分与自查

**实际交接**：人工要求“叫opencode先拆分然后自查问题”。根先读协作/规则/索引与拆分制度，旧导航inspect仍ready msg_1054012ff0017V6I9AMhZhkqzC；旧独占释放、实际关联opencode/node/python实施者0，无旧范围继续写入。入口104278B/SHA73d69275…8308、正式92890B/ebafb796…18e2、navkeys fd82574a…6d25、海洋cc8fc1f5…305c及字重2529f263…5c42五SHA派发前实际匹配。沿用真实space-bunny-free/build/max，未改身份/header。

新一次性会话“群雄组合界面拆分与自查·一次性20261004”ses_ef94c7480ffe2bqjMLTpZ5TuHI，独有marker UI_MAP_MODULAR_SELFCHECK_PREVIEW_20261004实际送达msg_106b38be0001uFkvtr98E3pf1j/PID18156；create记录phase sent。最新inspect waiting，已工具读取源与协作记录，不冒完成。唯一产品写新preview/ui-map-modular-selfcheck-20261004/**，对所有旧源、生产、素材/生成器/玩法/存档/字体实验/郡县只读。

**路线与验收**：先职责盘点与baseline SHA，再提取普通CSS与classic JS、保base和原样式顺序；重点mask冷/热/失败、跨脚本TDZ与boot/QXUI加载、一份状态和导航，必要最小启动修正单列。随后实际新引用/语法/有限按序vm自查；拆分新问题在新范围修，旧源问题列清单不越权。禁止已拒浏览器等替代渠道，不以离线自查代整页验收。本次不新泛还原包、不Apply/移动/删除/联接/装依赖。

**根维护**：新增.runtime任务与防重复创建驱动/记录，Buffer只替换根当前有效段并实际断言其他全部原字节不变；索引/README/进度已串行更新，唯一automation-7替换监督目标仍40分钟，不创建重复任务。新产物尚待交回与独立验收，正式入口保持。

**阅读入口补记**：根README新增最新导航候选及限定审查链接，明确仅预览、离线77项和真实验收未覆盖；原正式入口和生产引用不变。本补记是文档维护，不将导航候选冒充正式资源。


### 2026-10-04 · 拆分交回独立复核与启动单闭环修正

**已验证**：旧拆分ready msg_1071d26f0001afTukWlIpA0YyO，原精确PID18156与所属marker进程0，无停止无关PID；create保原真实送达，补RETURNED_NOT_ACCEPTED与scopeReleased。根run20261004T140055772Z-c1cc8367独立46inventory/49来源SHA与23模块逐字抽取匹配，baseline104278B与旧nav源全字节相同。完整含strict的14真实文件在小stub受控执行，正常冷图控制成功；05/06间image.onload得到paintTint ReferenceError与maskFailed=true，13/14及先timer后QXUI两用例UI/map初始化0，重复boot导航10→30。未把catch无外抛当成功。作者154绿剥新strict且同步加载后才onload、late先install后drain，不能说明这几种真实加载调度无差异，拆分暂不接受。

**协作事故**：作者确认整UTF8重编码替换mixed GBK原字节；根现损坏快照847516B/SHA07ae27d95286c847eee3d8af0a14adba8a6c37528e91a9dcfc95589e5d33f1d9/2155 U+FFFD保在本run。两发现快照6616B、192031B不覆盖当前，不证明没有任何外部备份；无原字节不得声称无损恢复，亦不得把有效GBK认作原本乱码。不重建/转码别人历史、不拿过时副本覆盖；根Buffer只换自己唯一当前段，读回断言其他字节不变。后续本实施者sync完全只读，根代登记，正常relay回复交付。

**实际新交接**：新一次性“群雄拆分启动时序修正·一次性20261004”ses_ef8c48059ffe6LbZFOMeCZNKE2，marker UI_MAP_MODULAR_STARTUP_FIX_PREVIEW_20261004实际送达msg_1073b8019001koDfVW85hPPHMk/PID11616，create phase sent/最后waiting。旧scope已撤、新独占仅preview/ui-map-modular-startup-fix-20261004/**。五实际产品/正式来源SHA启动前核对；只新05/14+末尾15触发与入口路径，9CSS及其余JS原样，保所有外部加载顺序、单状态/导航/视觉。任务明确真正间隙事件与先timer后依赖、一次启动和失败停止，仅最小有限QA；不扩还原任务、CSS引擎或业务。

**归属及限制**：旧拆分与root codex-review为历史预览/独立证据，.runtime驱动为调度非游戏依赖；新变体待交付不冒接受。正式pages/assets、旧素材地图生成链玩法存档郡县全部只读，不Apply/移动删除/联接/安装；郡取消，现按钮保留，行楷不阻主交付。真实全页/computed/原生键鼠/CTM/三视口仍未覆盖，不绕拒绝、不据小stub接生产。根串行补索引/README/进度、唯一automation7替换目标仍40分钟，不新增监督，旧记录作为历史保留。


### 启动修正独立复核与单文件失败保护补核（Codex）

**实际独立结果**：ses_ef8c48059ffe6LbZFOMeCZNKE2 ready msg_1077f50120019FWG7G64Rb4a12，精确PID11616/所属actor0、旧独占撤销。根run20261004T155634420Z-a1a830c7实际四原QA仅outDir/harness导入I/O适配，exit0/0/0/0，17启动例与55nav断言；24真实模块/21原样/3baseline/49列明来源、入口撤15归一整Buffer及sync前后均成立。完整strict受控四间隙、缓存、真正15后依赖undefined先timer再注入和重复启动均一次；旧三主要启动缺口局部接受。未调用run-all/build/make-manifest或写原QA/runs。

**剩余一个已复现判据**：在小Canvas stub真实tctx.putImageData受控抛错，buildIndex已loaded=true、catch置maskFailed=true；boot仅!loaded里查失败，实际仍bootDone=true/nav10/court4/UI1/map1。不是声称浏览器已发生此异常，是已有失败合同未被尊重。mask永未完成超时报错只有空依赖原因。作者vm两个late选项先install再timer的安排与文案不符；根真late证明正常修正，历史QA不改。还原文案重复顺序只记限定，不开展还原任务或删除。

**实际交接**：一个新干净会话“群雄启动失败保护补核·一次性20261004”ses_ef85982d0ffet7zWTs2ekSfY1c实际收到marker UI_MAP_MODULAR_MASK_FAILURE_GUARD_20261004、msg_107a67db3001nJ5pi7eWNk5JO3/PID33004，create phase sent/waiting。只14-bootstrap.js与同包mask-failure-guard证据目录独占，先maskFailed停/清timer及超时具体mask原因，原400×50ms工程上限不需用户玩法选择；其他23运行模块/入口/旧QA清单报告、sync与生产全只读。新清单以后按14单条覆盖，旧b490550d…0f36 SHA为修前历史不覆盖原主MANIFEST。根runtime与独立codex-review为调度证据非游戏资产。

**根维护与限制**：只Buffer替换自己的当前sync段，保其他原字节，根代登记释放；索引/README/进度及唯一automation7真实新目标串行更新，仍40分钟不另建监督。真正地图六layers/海洋/QXUI/map/core本轮未执行，所有小stub/Node源码非computed/整页/原生键鼠/CTM/三视口，不绕先前拒绝、不接生产。海洋/字体/按钮/owner/玩法保持，郡取消、招募未实现、行楷不阻主交付。不Apply/移动删除/归档/联接/安装/理论RESTORE维护。


### 2026-10-05 · 全局按钮排版审查、GitHub skill 与正式接入准备

**已验证**：人工要求一个新干净OpenCode会话，产品只读审查与现有14-bootstrap失败补核写入范围不相交，无接管/停止/撤销现任务。Vercel官方web-design-guidelines原文装到项目.opencode/skills，pin063bee94c3f4df8453406c830b0a7df0f2860278，SHA f4647ca866a3accf763777f83e7682954f0187cd6bea7eea0399796652414e8f；官方规则副本pin e3d624baaf29dc1fc645aff3e38f03e564d2d6b1/SHA5a775e6411f790f518dbc9c1fa7c50a89e6873502d9a3530a6eb223a590bcfe8。只下载已读Markdown，无上游安装脚本/依赖/服务身份/header/权限修改，全局opencode.jsonc前后SHA相同；OpenCode debug skill实际发现项目路径。SOURCE.json记录版本、来源和README的MIT声明，API license为空未造LICENSE。

**实际交接**：“群雄全局按钮排版审查与接入准备·一次性20261005”ses_ef8472159ffeaOt6DBfP4IoOI3已收到msg_107b8df10001ZuuGHa39FfItmg/PID39804，phase sent；原生skill工具真实completed msg_107b8e0f80016wUewbIF1BnPti，官方command.md webfetch completed msg_107b9bacf001QCNNCTt1e2H2yu，限定证明加载/读取，不是检查完成。仅新preview/ui-global-interaction-layout-audit-20261005/**写报告/小探针/引用闭包与接入方案，所有产品/配置/共享治理/sync只读。首次驱动在intent/launch前检查waiting设置读取方式不匹配而停止，修正后仅一次实际新建与派发，未绕不确定投递防重复。

**待交回/待确认**：全局真实按钮族和动态模板接线/状态/可访问名称、布局源码风险与最短复现、生产实际引用文件SHA/assets映射、接入顺序和剩余验收条件。并行14合法变化要按时点记录，最后正式候选依赖其根独立验收；准备不等于部署，生产保持不变。源码/Node有限探针不得冒全页computed/原生键鼠/三视口；保持已拒本地页面工具边界，不以skill或新会话绕过。用户风格/按钮/郡取消/单状态均保持，不批量替换、不移动删档、不Apply或新造还原工程。

**根维护**：FILE_INDEX与进度入口新增本轮用途，sync仅UTF8 Buffer追加及自有段替换，实际断言所有他人原字节保持；送达/工具证据落.runtime本轮handoff.json。统一automation7仍40分钟，改为监督两个分离范围，正常/无变化静默，交回后根独立验收。

### 2026-10-05 · 启动失败保护独立验收关闭，保留全局审查

**已验证**：ses_ef85982d0ffet7zWTs2ekSfY1c已ready msg_107cd8d640019MFZx6r3QaGtd4；原PID33004不存在，精确实际run title/--session关联actor0，释放独占不复用。宽泛marker查找曾命中新审查PID39804，因为其提示正文引用旧任务；该进程属于新全局审查，未停止、不算旧实施者。本次归属检查按身份而非数字或任意正文匹配。

根run20261004T171351699Z-c635efea实际复跑三原QA，仅重定向输出和原harness绝对导入：inventory24检查/0、startup19用例/0、nav39断言/0，三exit0；不是“82统一口径断言”。14现6340B/SHA43e1d586e6400e51ca5e078d0746be83eaa419ad18c03c015e08db25eb0f6e03，四编辑反向逐字节等4537B/b490550d…0f36；另23模块、入口29874B/7df710ef…1328与正式92890B/ebafb796…18e2保持。695列明只读文件在根实际复跑前后SHA/bytes相同，去重数见JSON，不扩大为所有目录递归保护。sync本次根执行期间整Buffer保持，不倒推作者期间根没有合法更新。旧主MANIFEST14的历史SHA保留，现值按补包清单优先。

真实完整strict15文件受控paint失败loaded=true/maskFailed=true后不初始化、清50ms队列，三图片失败/400次具体mask超时、真正先timer再到依赖、四间隙/缓存/重复均成立；附加mctx.getImageData在置loaded前抛错也停止。限定失败保护接受，源码只一处产品有变化。独立review/JSON在preview/ui-map-modular-startup-fix-20261004/codex-review/20261004T171351699Z-c635efea/；原QA副本、输出和重放JSON在.runtime/codex-mask-failure-review-20261005/该run，非运行资产。

**非阻塞勘误/未覆盖**：bootMaskFailReason末句固定声称loaded=true/索引已建立，早期读取错误实际loaded=false；原始异常仍保留，停止逻辑正确，记后续合理产品修复合批，不单派日志返修。mtime不能证明写入身份，QA两根登记检查仅集合/类型记账，不采为独立全量保护证据。真实六layers/海洋/核心数据/UI/map本轮未执行；真实页面/computed/原生键鼠/CTM/三视口与正式接入未覆盖，未Apply/移动删除/联接/安装或开浏览器。

**当前安排**：只剩全局按钮排版审查ses_ef8472159ffeaOt6DBfP4IoOI3正常工具进展，产品只读，未插话重派。根串行补索引、进度与两个自有sync段，Buffer实断言其余原字节保持；旧执行create补独占释放与限定接受，40分钟统一监督移除旧轮询目标。正式入口未改，用户方向/郡取消/行楷隔离保持。


### 2026-10-05 · 全局审查限定复核与正式接入预备包

**已验证**：旧审查ready msg_107faf1cb001cOwz7MLpE2lAib，原PID39804检查无actor，实际opencode session/title查询0，独占释放。根run20261004T175815037Z-82351a54重放6作者小探针只I/O/runId适配，closure5检查exit1唯一缺历史plaquePNG；real-labels5/imagelayers4/mapbitmaps4/buttonstates2/formal-page1检查各exit0。原算法和弱判据不改，明确其PASS不能证明复合状态/全图/全部事件可达。43清单SHA/bytes实际匹配，149列明只读文件复跑前后不变；作者包32文件、11探针，final称9勘误。

**限定裁决**：原39条作为源风险候选而非独立实页缺陷；真实HTML末尾唯一15与原方案01..15再15矛盾，CSS新增21而9+13有误；绝对URL搬CSS仍指原址，实际问题是可移植/旧preview依赖。缺plaque source被data-v6=on更高important border-image:none覆盖，不换风格或启用nomat；terrain现外部PNG正常保留、更正文档，不改生成器。CSS URL、实际22×5表、两山两浪规范源并集377PNG/583966562B，另外mapBg/terrain；497估算和约126死图不可直接删包。plaque observer及路径缓存比较为待验证线索，不冒所有启动必坏。14失败保护已接受，不再依旧报告挂未闭。GLOBAL_AUDIT_REVIEW/CLASSIFICATION/INDEPENDENT_REPLAY与原输出在所属codex-review，非运行依赖。

**实际新交接**：一个新干净会话“群雄正式接入预备包·一次性20261005”ses_ef7e657bcffexKkkGl7tiE0Dp6，marker UI_FORMAL_INTEGRATION_STAGING_PREVIEW_20261005实际收到msg_10819a8b60016TPEGNpHHJldQ6/PID46540。首轮hasMarker因#标题未识别而uncertain，随后导出全文明确仅外层quote和两个inner quote转义，归一后全字符等任务原件；不删除锁、不换ID、没有重复launch或补消息。原生skill completed msg_10819aaa10011o7GpoqT4306Mt/call_01a1081a23c17705811443d6，实际规则webfetch和读取进行。唯一写preview/ui-formal-integration-staging-20261005/**，源码/生产/配置/sync治理只读，根代登记。

**已定路线/待交回**：pages/assets镜像，48新界面代码+14既有生产运行代码只读镜像、每消费者到相对路径及逐图SHA映射；保持源DOM/CSS顺序/classic状态/启动与玩法，仅新副本移除已遮蔽source声明。复用生产文件与未来新增部署分别标，不整旧图/QA/runs复制，不联接/移动删档/安装/生产或Apply。PNG引用数量仅核对非硬门禁，真实路径解析/反向字节/有限strict启动冷缓存晚到失败重复/nav判别为必要自查。原问题留后续复现，不扩大成通用引擎或还原安全工程。

**根维护**：Buffer只替自己原全局审查当前段和追加新的预备任务，实际断言所有他人原字节保持；索引/进度插入当前段保持旧原字节，治理串行追加。.runtime落送达完整raw/proof，不将调度设施作assets。唯一automation7替换有效目标仍40分钟，旧结束会话不巡查；真实全页/computed/键鼠/CTM/三视口仍未覆盖、不以离线绿部署。郡取消、行楷独立实验不阻主交付，正式入口SHA实际保持。


## 2026-10-05 正式接入预备包独立验收与归属登记

预备包已交回，当前监督实施任务结束。实际入口26992B/6451e2bc93d9bf60f4cc4a326cf69f97a37ff64299967d21ca1525d050974358，仅preview；正式92890B/ebafb796242bf42a28bacf7198fdf13fc8a731ef5130356730a90d50628718e2保持。根独立52引用/语法检查、19失败启动场景、55导航断言各0失败；48代码和入口反向整Buffer等源、441映射SHA及379图消费者集合成立。917列明文件复跑前后不变。

清单466行有1条自身旧SHA不匹配，465其他行成立；原计划preview目标与“另开浏览器会话”不得照抄。根外部清单、正式442目标计划和限定勘误在`qunxiong-main-ui.design/preview/ui-formal-integration-staging-20261005/codex-review/20261004T195849890Z-a93306a5`。实际工具证据证明作者曾在只读source写1个run/JSON、随后移动及删除，还删自身stage02；已保记录，不能称施工全程零写或失败历史完整。

下一依赖是真实页面合规验收及已复现问题闭环；没有工具渠道就未覆盖，不据离线绿接生产、不为心跳重复QA或新建会话。行楷独立实验不阻保持现按钮的主UI；郡县取消、80资料已完招募未实现。

已验证：镜像441映射、48代码与HTML反向整字节、实际379图引用集合、复跑52/19/55专项和917列明SHA前后保护。作者MANIFEST自身错误未修改，根独立实际清单为后续读值依据；限定接受运行寻址，未通过真实页面或正式交付。

边界事件：导出completed msg_10849651000101es7773nRiryF实际Move-Item/Remove-Item只读source的srcA测试记录；msg_108211982001v5TK2Fszq802U7删除stage02过程证据。事实记录在AUTHOR_OUTPUT_SCOPE_EVIDENCE，源最终SHA及mtime不能证明从未写入，也不能证明所有失败历史完整。根本轮不重复任何移动/删除或清理其他任务文件。

新增`qunxiong-main-ui.design/preview/ui-formal-integration-staging-20261005/codex-review/20261004T195849890Z-a93306a5`属于非运行验收证据，.runtime驱动/输出是调度设施。正式pages/assets无写；442目标计划中仅425NEW和1入口是未来写候选，16复用不覆盖。真实验收、生产最新基线差异、可逆快照与默认RESTORE预演仍待后续；本轮未Apply。治理和sync仅根串行维护，sync其余原字节Buffer断言保持。


## 2026-10-05 正式接入授权与交接 · UI_FORMAL_PRODUCTION_INTEGRATION_20261005

人工最新明确“接入进去”，授权本轮实际正式文件接入；此前等待真实页面再接入的流程门禁由此指令覆盖。真实画面/原生键鼠/CTM/三视口仍未覆盖，禁止绕页面工具拒绝；不把文件接入冒充完整视觉验收。

新干净一次性OpenCode“群雄主界面地图正式接入·一次性20261005” ses_ef61f867bffec7z32H1jdtT7Yp，真实送达 msg_109e07a31001qG2ZdQUbDYdcBw，PID35864，phase sent，正常实施。旧预备包会话已ready/精确actor0/释放，不复用。独占仅正式pages/game-shell.html、assets/ui-visual-20261005下425NEW及preview/ui-formal-production-20261005证据；16复用生产文件与其他范围全部只读，OpenCode禁写sync/治理。

派发前已核442映射sourceSHA、16复用正式SHA、425NEW目标不存在和正式旧92890B/ebafb796…18e2。采用根FORMAL_TARGET_MAP，不用旧作者清单自SHA或错误preview目标。先一HTML固定backup/MANIFEST/RESTORE默认两CWD零写预演，后复制425资源逐SHA核，最后入口替换为26992B/6451e2bc…74358；其后真实正式路径闭包/JS语法/有限19启动场景和55导航断言回归。没有新风格或玩法变更，不夹行楷，不删除新增资源或任何历史证据。最终以实际文件和独立复验登记。

根仅Buffer替换自己的当前登记并保其余字节；派发实际送达后更新同一监督。此条是授权/派发与预检事实，不预先宣布部署完成。


## 2026-10-05 正式文件接入交付 · UI_FORMAL_PRODUCTION_INTEGRATION_20261005

人工明确“接入进去”后已完成实际正式接入。唯一正式入口 `qunxiong-main-ui.design/pages/game-shell.html` 当前26992B/SHA256 `6451e2bc93d9bf60f4cc4a326cf69f97a37ff64299967d21ca1525d050974358`，整Buffer等已审预备包；不再是仅预览或仍施工状态。正式 `assets/ui-visual-20261005/**` 已新增425运行文件（21CSS/27JS/377PNG），16既有模块与底图复用不覆盖。暖黄海洋#f6e5c7、题签、现按钮、DOM字重/字号及既有玩法保原样。

一次性会话 ses_ef61f867bffec7z32H1jdtT7Yp 已ready msg_109f4e44d001fhbVdlt23ZLM60，独立核精确actor0，写范围释放，结束不复用。根独立run 20261005T024757788Z-e2545e19：442映射实际source/正式target SHA和整Buffer一致，新增namespace恰为425；22CSS/40本地JS引用存在、40语法通过，455CSS图引用/22朝议×5状态/两山两浪/mapBg/terrain规范并集379PNG与映射零差集。完整strict有限19启动场景及55导航断言各0失败；两个真正CWD默认RESTORE exit0/would_restore=1，独立列明输入前后SHA/bytes不变。以上口径分开，不当浏览器全量绿。

原92890B入口已复制到本轮backup，SHA `ebafb796242bf42a28bacf7198fdf13fc8a731ef5130356730a90d50628718e2`。backup/MANIFEST外部SHA匹配；RESTORE.ps1只恢复该一HTML，默认只读、显式-Apply才写，新增425资源保留不用自动删除。正式目录没有执行Apply；作者Temp sandbox已实际Apply，执行范围偏差见独立审查。

实际文件接入已交付；真实整页观感/computed/原生键鼠焦点/CTM/三视口及实际QXUI地图Canvas加载仍未覆盖。最新人工已知限制授权文件接入，旧真实页面前置门禁被覆盖，不据此假报实页验收。禁止browser/CDP/localhost/换会话页面等绕先前工具拒绝。行楷独立实验不阻主交付，郡县取消、80资料完成且招募未实现；不新增风格/玩法范围。

已验证：实际正式文件/映射SHA、namespace、备份外部SHA、有限语法/引用/启动/导航与默认只读还原。待确认：真实全页与原生交互/三视口，RESTORE实际覆盖回归。不得将未覆盖项记绿或删除闲置资源。独立核对见 `qunxiong-main-ui.design/preview/ui-formal-production-20261005/codex-review/20261005T024757788Z-e2545e19`。


## 2026-10-05 · UI_BUTTON_VISUAL_PARALLEL_AUDIT_20261005 · 实际五会话送达

用户明确逐个按钮检查，Codex先制定视觉标准并拆为多个OpenCode会话，已真实送达5个并行任务。只审查不改正式产品；正式主界面已接入事实不变。权威标准 qunxiong-main-ui.design/preview/ui-button-visual-audit-20261005/VISUAL_ACCEPTANCE_STANDARD.md；BUTTON_REGISTRY.json初始148条源实例/标签/控件=A17/B33/C83/D15，不是同时可见数，继续查动态遗漏。E跨族复核。SOURCE_BASELINE.json列明446文件已实际核SHA；正式26992B/6451e2bc…74358保持。

- A：群雄逐按钮检查A·导航工具·20261005；ses_ef5da75dbffei3bAK9gkT31zrK；实际用户消息 msg_10a258b360015cpy5Rt5ly22A2；独占 qunxiong-main-ui.design/preview/ui-button-visual-audit-20261005/navigation-tools/**。
- B：群雄逐按钮检查B·朝议政策·20261005；ses_ef5da7627ffeV7503Oon6KBQ0T；实际用户消息 msg_10a258a940011S96ppnZHUJxk1；独占 qunxiong-main-ui.design/preview/ui-button-visual-audit-20261005/court-policy/**。
- C：群雄逐按钮检查C·侧栏行动邦交·20261005；ses_ef5da75ebffexeDwlxMdCrDaw5；实际用户消息 msg_10a258adf0014Xpz1yoi94YpZb；独占 qunxiong-main-ui.design/preview/ui-button-visual-audit-20261005/side-actions-diplomacy/**。
- D：群雄逐按钮检查D·消息存档弹窗·20261005；ses_ef5da75b4ffewA6rhRbeBPR0RB；实际用户消息 msg_10a258b51001xIQPOG6vGOG8nj；独占 qunxiong-main-ui.design/preview/ui-button-visual-audit-20261005/messages-system-dialog/**。
- E：群雄逐按钮检查E·全局颜色排版·20261005；ses_ef5da75fbffeSR53sGdRjgzvzb；实际用户消息 msg_10a258b18001B89RH5EBnbB0fm；独占 qunxiong-main-ui.design/preview/ui-button-visual-audit-20261005/visual-consistency/**。

各组只写本组报告和必要小probe，所有OpenCode禁写sync/共享治理/产品/其他组和根标准，模型沿人工最新space-bunny-free/build/max。标准要求每按钮功能/源码样式/原PNG资产/实页视觉/原生键盘分列；真实页面证据无合规渠道保持未验，不用源码可运行冒视觉合格，禁止绕先前页面工具拒绝。问题区分已复现和源码风险，根串行合并owner及新增控件、独立读证据，不凭自报绿。现在为审查进行中，非检查完成或全绿。唯一automation-7已更新5实际目标，不新建监督。


## 2026-10-05 · UI_BUTTON_VISUAL_PARALLEL_AUDIT_20261005 · 当前有效状态

正式页面已接入，本轮只审查不改产品；入口26992B/6451e2bc…74358，446列明基线本轮实际均匹配。视觉标准/148初始种子保持只读，不把E横切148行当A-D全功能验收。

B朝议政策33主行、D消息存档15主行、E全148横切已ready，精确session/title actor0、范围已释放，停止巡查、不复用。根独立限定裁决 qunxiong-main-ui.design/preview/ui-button-visual-audit-20261005/codex-review/20261005T044149261Z-65276ebc/BUTTON_BDE_REVIEW.md；实际B同源8季29选项/22标签、26PNG、22metadata复跑；24B/28D/37E来源及130B/373E资产SHA匹配。各口径不合并成全页绿。

仍有效任务：A ses_ef5da75dbffei3bAK9gkT31zrK（群雄逐按钮检查A·导航工具·20261005，ready），只navigation-tools/**；C新 ses_ef5a69be3ffeMU3yTRt39jUfxd（群雄逐按钮检查C·项目内收窄接续·20261005，实际送达msg_10a59648b001La5AdERax5xlq0，waiting），只side-actions-diplomacy-project-only/**。两任务模型space-bunny-free/build/max。旧C ses_ef5da75ebffexeDwlxMdCrDaw5因OpenCode自动拒绝external_directory(C:\*)停止，精确actor0/已撤独占；不重复被拒目录或改权限，失败与部分输出保留、不再巡查。

实证：057文字高度元数据434vs原图中性暗像素316；014-disabled原图包含上下两块牌（单状态合同失败但真实disabled可达未验）；筛选selected作者样式被更高规则覆盖、go039选择器不匹配真实header，源码证据成立。B wrapped disabled低对比强结论漏color规则被根纠正；E alpha>0边界含稀疏杂点，不当实际框跳动，限定20原图灵敏度核回。未修产品，不裁拼重绘，不选全图重生成方案。

根额外源实例/装饰节点分列ROOT_ADDITIONAL_REGISTER，冻结seed仍148，未把6开局子实例/容器/伪元素硬加为同时可见按钮。B删除本组中间输出与稳定runId覆盖事实留记录，不称失败历史完整或仅凭SHA证明全程只读。根两次BOM/CSS路径I/O适配失败保留，不产品失败。

所有OpenCode禁写正式pages/assets、其他组、旧preview、共享治理/sync/.opencode；root串行自有字节段。真实整页/computed/原生键鼠/CTM/三视口无合规证据仍未验，禁止browser/CDP/localhost/换会话页面/隔离样本等绕先前拒绝。正常waiting不插话重发；needs-question授权内代答；只监督两当前目标，ready读真实产物独立核，新范围修复需另授权/最新可逆快照，不本轮自动修。

归属审计补充：本轮根只新增自身review/runtime调度文件与替换上述自有状态段；不移动删除或修改正式资产。C旧自动权限拒绝记录保留，新任务不访问C盘根、不开页面。所有其他原字节保留的断言与SHA在当前review ROOT_GOVERNANCE_PROOF。原有mixed GBK损坏未修复或抹除。


### Codex 2026-10-05 A组结束限定裁决

A17源登记/35代码与列明资产核回，ready且精确执行者0，独占释放。根纠正主题无成品图误报；实际theme019-023存在，五个主题hover/focus/active/disabled各重复声明，后写disabledURL胜出，源码state碰撞留待修。徽章必须按包装时点区分，E全安全/A必吞均不能冒真实视觉。A有限review:qunxiong-main-ui.design/preview/ui-button-visual-audit-20261005/codex-review/20261005T044149261Z-65276ebc/A_LIMITED_REVIEW.md。正式/素材不改，只剩C项目内收窄任务施工，其他A/B/D/E结束不再巡查。


### Codex 2026-10-05 逐按钮五组归并结束 · 20261005T055140196Z-eefcb4e0

已验证：A17/B33/C83/D15种子逐ID齐全及E148横切，446列明源前后SHA/bytes保持，C41源实际匹配。真实完整strict UI/规则内存模板与62目标委托有限382检查0失败；15原图阈值灵敏度及三normal原件直接查看，非实页视觉。根汇总 qunxiong-main-ui.design/preview/ui-button-visual-audit-20261005/codex-review/20261005T055140196Z-eefcb4e0/FINAL_AUDIT_SUMMARY.md；实例/交互路径/装饰分列不改冻结seed。

归属失败：C新会话实际write/edit/bash输出旧side-actions-diplomacy，不是新唯一范围，工具证据保存，精确actor0/范围释放，不移动删除或覆盖作者文件。B既有删除中间证据/稳定输出覆盖事实保留，不称所有失败历史完整。根初次导出字段I/O适配错误保留、次run成功，非产品失败。

待确认：全部真实页面rect/computed/原生键鼠/三视口/Canvas/CTM/CDN；颜色/位置风险不冒复现。晚capture误报排除，disabled对比规范豁免与项目合同分开；旧占领不恢复。仅新root review/runtime与root自有文档段，所有其他原字节保护断言见ROOT_FINAL_GOVERNANCE_PROOF；没有生产改动/移动删除。当前无施工，不继续轮询结束会话。


## 2026-10-05 · 已确认按钮问题修复派发

根先读玩法/索引/协作，核旧actor0并释放，建立 qunxiong-main-ui.design/preview/ui-button-confirmed-fixes-20261005 两生产文件正常路径SHA副本、MANIFEST及PSScriptRoot固定RESTORE默认预演exit0，未Apply。新会话按两个生产文件分工，各自证据目录不重叠，sync与共享治理只root Buffer追加保旧字节；后续交回独立验收再seal目标SHA。源图片保持，不删除014历史坏图，不清旧作者越界报告。


## 2026-10-05 · 朝议057元数据修复独立接受

根实际22原PNG重算、单数值与两注释逆向整Buffer、完整strict模块38/0；正式JS21948B/fe35edd5…5184。精确actor0/范围释放，当前styles仍施工。本轮listed输入窗口仅合法CSS并行允许，其余不变；非全项目递归或全过程写身份。旧表生成器只输出三qa文件，不直接回写产品，旧口径历史保留。只sealJS/外部manifest，未执行RESTORE或移删，等CSS交回后联合默认预演。根Buffer替换自己治理段保全部其他原字节，proof在 qunxiong-main-ui.design/preview/ui-button-confirmed-fixes-20261005/codex-review/20261005T110824630Z-e67f4605。


## 2026-10-05 · 六项已确认按钮源修复交付

正式CSS156449B/SHAac800d67ffcdc5d0616c134b892160a55dfca920e5803cda910a0b280075ea0e；正式朝议JS21948B/SHAfe35edd59175d14218cdcbb92b4935c162271923467e0122b3e0f4a6a4d75184；唯一正式入口26992B/6451e2bc…4358保持。原namespace部署425文件仍保留，但014-disabled已不被运行源码引用，应列保留历史图，不再说全部425都是当前消费。

权威CSS审查 qunxiong-main-ui.design/preview/ui-button-confirmed-fixes-20261005/codex-review/20261005T115237574Z-e08443f2/STYLES_REVIEW.md；metadata审查 qunxiong-main-ui.design/preview/ui-button-confirmed-fixes-20261005/codex-review/20261005T110824630Z-e67f4605/METADATA_REVIEW.md。CSS根七原探针实际exit0/81原判据（含恒真OR不采），另五项精确变换全500条规则有序匹配，472列明输入复验窗口SHA/bytes相同；metadata22真实normal原PNG重算、单数值及两注释整Buffer逆向、完整strict模块38/0已接受，各口径不加总为全页绿。

两文件改前快照在 qunxiong-main-ui.design/preview/ui-button-confirmed-fixes-20261005/backup。根已seal两项acceptedAfterSha256并更新外部MANIFEST.sha256，RESTORE在项目根与正式pages两个真正CWD默认预演均exit0/would_restore2/writes0，列明目标/备份/清单/脚本前后SHA字节不变。未Apply、无移动删除或清理，实际恢复覆盖未执行，不扩还原工程。

根首轮精确消费者串漏type属性，七探针及五变换完成后读适配exit1，原失败与修正证据保留，未重跑大QA。作者450主题行是媒体/挂载模式模型，不是三视口页面；014标签原OR恒真改由根直核。作者三层窄框说法不成立：真实JS产plaque-xs而旧窄框要求.plaque.xs，一般plaque框和paper面还在，既有差异列待验不夹重设计；DOM字距回原1px为收窄052后的真实文本结果，观感待实页。历史build-table仅三个QA输出，不直接回写正式模块，不新派生成器修复。

当前无实施者，两精确actor0/范围释放，产品六项源修复接受不等实页全绿。根本轮未移删、Apply、安装或改图片。仅Buffer替换根自己治理段/追加，原历史字节保持，ROOT_FINAL_GOVERNANCE_PROOF在 qunxiong-main-ui.design/preview/ui-button-confirmed-fixes-20261005/codex-review/20261005T115237574Z-e08443f2。


## 2026-10-05 · 正式页面视觉验收原渠道重试被拒

2026-10-05 人工已允许原页面工具重试。根绑定现有正式页面 tab 3 时，Browser Use 再次明确拒绝 file:// 协议（仅允许 http/https），并禁止间接执行、其他浏览器/CDP/localhost等绕行。已停止，未查看实页、未完成视觉验收、未改产品；六项正式源修复仍保持。原文证据：qunxiong-main-ui.design/preview/ui-button-confirmed-fixes-20261005/codex-review/20261005T140146670Z-page-access-retry/PAGE_ACCESS_REJECTION.json。截图可供画面审查，但不替代原生交互与三视口验收。

已验证：现有正式tab身份和工具拒绝原文；没有绕行或产品写入。待确认：真实页面颜色、位置、尺寸、交互及三视口。无移动、删除、清理或还原Apply。


## 2026-10-05 · 已有正式截图交回任务派发

最新人工要求OpenCode交回正式全图和问题按钮局部图。根原页面工具安全拒绝继续有效：本任务只收集已有截图、核来源版本，不新开浏览器/服务器/截图程序，不通过执行者绕行。当前唯一一次性任务：群雄已有正式截图交回·一次性20261005，独占 qunxiong-main-ui.design/preview/ui-existing-page-screenshot-handoff-20261005/**；所有生产及旧截图只读。已有六项正式修复保持，两旧修复会话精确actor0且释放，不复用。交付SCREENSHOT_INDEX/REPORT/源SHA及少量原件全字节复制；缺当前图照实交回，不能把旧版/资产图冒最新页面。
已验证：三正式文件最新SHA保持、旧精确actor0/独占释放。待确认：有无对应修复后版本的真实截图。只报告/既有截图复制，无产品写、移动删除或Apply。


## 2026-10-05 · 已有截图交回限定闭合

截图交回任务已结束：ses_ef37d254effeCtc8OVw6p1h0nm ready msg_10c91bcf9001x9wKQFc40zPonn，精确session/title执行者0、独占释放，不再巡查或复用。根已实际核13张原件/复制SHA与整字节相同，其中6旧正式视口图、5旧预览按钮图、2素材裁片；亲看8张代表图。没有可证明对应当前修复后正式三文件版本的页面截图，当前视觉验收未完成。旧图不是当前全页或真实交互证据。三个正式文件保持已接受版本，六项修复不回退。本轮没有浏览器、新截图、产品修改、移动删除或清理。当前无运行实施者；等待新合规实页证据或具体人工反馈，不为心跳重复派发。权威根审查：qunxiong-main-ui.design/preview/ui-existing-page-screenshot-handoff-20261005/codex-review/20261005T150915585Z-screenshot-review/INDEPENDENT_SCREENSHOT_REVIEW.md；直接视检记录ROOT_VISUAL_OBSERVATIONS.json。

已验证：13原件和复制全字节/PNG尺寸匹配，三正式SHA保持；八图直接视检均为旧页面或资产，不能视觉接受当前版。待确认：修复后正式页面截图与原生交互。作者报告“全页”应为视口，报告时间不是逐图捕获时刻，素材同SHA不是页面同版本，057旧“未修”描述过时；根纠正优先，作者原件不改。根首次索引分组读适配exit1保留，后续读取修正exit0；不冒所有历史失败证据完整。已结束执行者0，范围撤销，无全项目穷尽扫描或全过程零写声明。


## 2026-10-16 · UI_UNIFICATION_20261016

**已验证**：唯一入口与3个新增依赖已登记 FILE_INDEX；SVG 生成源 `_seed-tmp/dm9-ui-frame.py`；任务证据 `qunxiong-main-ui.design/preview/ui-unification-20261016/**`。入口改前备份、MANIFEST SHA、默认只读 RESTORE 与写后复核齐全。真实DOM朝议全集22无差集；17分支144控件；级联50834/0、引用及键盘模块隔离检查67/0。468个原有资产字节未改，地图DOM完整一致。没有移动/重命名/删除文件。

**正式引用调整**：6个旧按钮CSS和2个旧按钮装饰/图片绑定JS从正式HTML实际link/src中移除，文件保留。旧图片目录及这些模块仅列为后续归属审计候选；不能只据正式页不加载就说全项目无引用。SVG的只读生成输入仍在既有assets内，勿按“未直接引用”删除。

**待确认**：真实浏览器视觉、实际像素位置、原生键鼠，以及旧模块/素材是否被其他预览或进程使用。没有运行绕过既有URL策略的浏览器替代路线。frame-asset-proof是资产渲染，不能作实页截图。前两轮因工具中断未登记的地图/局部修补目录已在本轮索引注明历史归属；地图用户选择暂保留，旧局部修补现被本轮正式接线取代。


## 2026-10-17 MODULAR_PARALLEL · 模块抽取与正式接入

**已验证**：用户授权按orchestrate-batch-refactor并行拆分。三个只读分析者结束后，独立UI实现、规则实现、QA三个一次性执行者在不交叠的候选/测试范围工作；生产仅root集成。OpenCode服务未接管/未发消息；派工前只读核两个项目会话末条idle/failed/pending=[]，部署前对源SHA守卫。

**运行归属**：新增正式assets/qx-economy.js、qx-ai.js、qx-ui-governance.js、qx-ui-foreign-military.js、qx-ui-reports.js，正式pages/game-shell.html恰新增5条显式script。原qx-ui和qx-settle被改；其余458/460既有assets全量SHA相同，无移动/删除。地图/图片/CSS/存档结构/数值均未改。QX71键/SETTLE26键/QXUI41键与37方法保持原序；UI函数源码逐字同源。新模块均有实际入口消费者。

**验收证据**：本轮root复跑既有549/0；独立QA编写后root候选与正式复跑各6264/0，全12视图/95视图调用、36helper、288左栏国家、32操作、24委托路由、4种子、96补给长跑季、26自然季与4自然终局、72行动、12政策、24开局与540后续朝议选项。3个故意注入缺陷均被拒。全真实入口64本地script/link引用、实际脚本语法、加载顺序、HTML非script字节等检查594/0。各计数是不同门禁，不相加冒全页视觉通过。

**任务归属**：qunxiong-main-ui.design/preview/modular-parallel-20261017/**含backup/MANIFEST/RESTORE、candidate、ui/rules迁移器与逐函数SHA、qa独立报告与mutant隔离对照、集成器、全资产扫描、最终REPORT。它是证据与候选，不是第二个正式游戏入口。tests/test-qx-modular-parity.js为可复现测试，其冻结原件位于该任务backup必须保留。docs/PARALLEL_MODULE_WORKFLOW.md为并行文件归属和接口；MODULE_SPLIT_MAP/AGENTS模块摘要/FILE_INDEX/README同步现行指引。既有根preview/module-split-20261017为上轮turnflow历史证据，本轮未动。

**自检修正**：分析初报UI43键/39方法为计数错误，写候选前断言拦下，root独立VM核为41/37并保留完整逐键等价判据。根集成检查初版把本地script与含远程script的旧序列相比、且Windows路径分隔符口径不一；两处验证器口径在部署前修正，改为新旧所有script全序列比较与统一路径，不放宽产品判据。

**待确认/未做**：真实浏览器像素、computed style、原生键鼠和Canvas未验证，DOM stub不得冒视觉通过。玩家行动/政策仍共享qx-settle、控制器/存档共享qx-ui，后续分派须单文件独占。旧素材/预览/生成链/调度设施未清理，无待清理删除动作。


## 2026-10-18 · PERF_MAP_20261017

已验证：诊断目录全量文件登记于ASSET-MANIFEST.json；四份trace全量解析到TRACE-SUMMARY.json。对正式pages与assets扫描perf-map-20261017引用为0（rg无命中、退出1）。无生产写入、移动、删除或归档；治理原件备份before-report-*。原始trace是历史证据，不等于重启后测量。

待确认：重启后响应、单独缩放帧时间、具体GPU/栅格化/合成瓶颈、运行页与当前磁盘版本对应、DevTools截图偏好及临时阴影恢复状态。详见诊断REPORT.md。


## 2026-10-18 22:03 · PERF_MAP_REBOOT

已验证：桌面Trace-20261018T220343.json.gz原件SHA4f6ed311…078175，复制逐字节相等；104400事件/9click/4wheel全量分析。新增reboot-20261018子目录只作诊断与A/B预览，130本地标签依赖存在、JS语法通过；候选单处赋值与提示框合成提示不写生产。原始trace/治理备份/拒收副本保留，无移动删除归档。

待确认：提示框是否导致地图重绘、层118的真实DOM对应、A/B实际帧与响应改善、驱动/合成具体因素。新记录已有6个>50ms页面主线程任务，与旧样本不同；不沿用旧“无长任务”的结论。详见子目录REPORT/REBOOT-SUMMARY/INPUTS。


## 2026-10-18 · PERF_MAP_HANDOFF

已验证：新增reboot-20261018/HANDOFF.md，交接包含真实文件入口、已测与未验证边界、复核命令和恢复要求。交接时正式HTML和地图输入JS与INPUTS.json的SHA匹配，桌面trace与证据副本一致。诊断目录Python客户端进程查询无匹配；本轮独占释放。更新索引/本条/会话状态；治理修改前文件存handoff-governance-before，清单统一更新。没有生产写入、移动删除或归档。

待确认：A/B实页收益、缩放帧时间、layer118对应、根因、当前浏览器实际权限与临时偏好恢复，均明确交给接手者。


## 2026-10-20 · RYJC_REF_ANALYSIS_20261018

已验证：新增 `docs/ryjc-ref/` 共 8 个逆向分析文档（00-OVERVIEW 166 行、01-ENGINE-CORE 256、02-MAP 296、03-ECONOMY-MILITARY 509、04-COURT-OFFICIALS 206、05-CONTENT-EVENTS 282、06-DATA-MODELING 319、07-FRONTEND-ASSETS 192，合计 2226 行），对象为 `日月将沉-ref/` 静态源码，纯参考非运行依赖；`FILE_INDEX.md` §5 加行、`_AGENT_SYNC.md` 顶部登记并更新为完成态。写入仅限 `docs/ryjc-ref/**` 与两登记文件；`日月将沉-ref/` 原件、正式入口、规则模块、生成物、地图、CSS 零改动。全部结论附源码 `文件:行号`；Phase 1 遗留四项（存档迁移/寿数公式/p0 公式/软挂载守卫）已由分册销账并回填总报告 §11，四项勘误（`PROV_BORDER_D` 实名、`PROV_DATA` 在 mapdata.js、`_treasuryFlavorRows` 为展示表、nanming 为平行全量剧本）同步标注。另修复 `_AGENT_SYNC.md` 中 Codex PERF_MAP 交接段落误插于其条目标题之前的问题：原文一字未改，仅移至 PERF_MAP 标题之下。

待确认：各分册末节自报的静态分析边界项（02 册 `MAP_ID_CHANNEL` 定义存在但未见运行引用、06 册 `DIBAO_YIWEN` 42 条为正则计数口径、`FU_META.c` 字段消费未坐实等）；全部为源码静态阅读，无浏览器实测，不影响文件归属与引用结论。


## 2026-10-20 · HY_MEMORY_RESEARCH_20261020

已验证：本任务新增研究文档1份 `docs/research/HY_MEMORY_RESEARCH_20261020.md`，官方固定提交与本机脱敏只读核查分开列证。文档SHA256：eb6cd6a744cc1e6ddebaa5fb2197cee107ea2eaa788b056a0a08872e14a18e46。新增文件用途全量登记到FILE_INDEX；无生产写入、文件移动、重命名、删除或配置变更。

待确认：Windows Codex Hooks实际支持、增量自动采集/重试/去重、跨新会话自动召回与coding版本链均未实测；不是本任务完成项。


## 2026-10-20 · MAP_REF_IMPROVE_20261020（Phase A）

已验证：新增分析报告 1 份 `qunxiong-main-ui.design/preview/map-ref-improve-20261020/GAP_ANALYSIS.md`（332 行 / 35,462 B，sha256 `B14AD646…F28`，写盘后读回复验 + 尾部完整性核验），属预览/分析证据、非运行依赖；已在 `FILE_INDEX.md` 顶部与 `_AGENT_SYNC.md` 顶部登记。写入仅限该 preview 目录与三个登记文件；`日月将沉-ref/` 原件严格只读（本会话直读核对 map-hit.js 483 行全文、fuxian.js 466 行全文、mapdata.js L1-85、mapfuxian.js 头部，`02-MAP.md` 所引行号 100% 属实）、`pages/`、`assets/`、`_seed-tmp/`、`tests/` 零改动，0 移动/0 重命名/0 删除/0 次 Apply。核心结论均附行号：群雄命中链（05-mask-index/08-regionAt/07-viewport/toMap/10-input）、双份 RGBA 掩膜、SNAP 28/18 固定图素吸附、`QX.ownerOf` 唯一真相源执行达标（`dominion` 死表全项目零写入、`qx-map-data.js` owners/dominion 字样计数 0，Node 解析实测 14 顶层键）。

待确认：① 小邦/岛链点空发生率、mousemove 路径毫秒开销、触摸设备行为均无浏览器实测（GAP_ANALYSIS §3 七项未验证清单）；② 文档勘误待修——`FILE_INDEX.md` L176-177 与 `docs/MODULE_SPLIT_MAP_20261017.md` L271 称 `D.terrain` 为 data: URI，实测为文件路径（仅 atlas/mask 内联），本轮未改此两处；③ Phase B 裁决清单 P1—P9 全部未实施，待用户逐项勾选。


## 2026-10-20 · MAP_REF_IMPROVE_20261020（Phase B 实施）

已验证：用户裁决「按照日月将沉的做法做」后实施 P1—P6+P9（P7 清理/P8 郡层未做，P8 为玩法硬禁令）。改动生产文件恰 7：shell `05/06/07/08/10-*.js` + `ocean/qx-ocean-ochre.js` + `qx-map.js`（全部先快照后写，vm 语法闸 7/7，逐文件 Edit 后回读核验）；P9 勘误 4 处（FILE_INDEX L179/L180/L502 + MODULE_SPLIT_MAP L271，phase A 遗留勘误全部销账）。验证全绿：四组规则测试 184/146/96/123 全 0 失败（549/549），`test-qx-modular-parity.js` EXIT=0（6264 项，冻结对照输入未清理）；新增行为冒烟 `preview/map-ref-improve-20261020/verify/behavior-check.js` 18/18——用真实 mask R 通道 raw（PowerShell 导出，修正 LockBits BGRA 字节序坑：R 在 +2 非 +0）在 vm 沙箱按真实加载序拼接 7 模块执行：R 抽取 2008 抽样逐点一致、REGION_BBOX 全图 1.57M 像素包含性比对、ocean guard/铺色计数与 raw 一致、toMap 自算 7 组相机往返闭合 <1e-6 且与旧兜底公式恒等、regionAt 满缩放 1524 点新旧逐点等价、s=0.5 只放宽 1659/反向 0、zm=2 只收窄 1335/反向 0（方向性穷举）。顺带发现并修正既有 bug：qx-map.js 粗网格距离变换采样旧缺 *4（RGBA 下多读 G/B 的 0 值字节，`og` 近全 0、最深内点从未实际生效、靠 tryAt 兜底；R 单字节化后下标自动变正确，已在源码注明）。内存收益：两套掩膜 12MB RGBA → 3MB Uint8Array。

待确认：① 真实浏览器 file:// 视觉/交互验收仍未覆盖（本机 Browser Use 拒绝 file:// 协议，历史限制未变，本轮未尝试绕行）；② 屏幕化容差在小窗/深放大的手感、tip 不重建后的视觉表现、拖动流畅度改善幅度均无实页实测；③ 与并行 STYLE_REF_IMPROVE_20261020 会话零写入冲突（其只读基线记录到本轮 7 个地图文件的「漂移」属预期，它对 `docs/ryjc-ref/` 只读无碰撞）；④ P7（dominion 死表清理）与发现 B（拖动 rAF 合并，待 PERF_MAP 根因）仍为未做项。可逆性：`preview/map-ref-improve-20261020/backup/`（9 文件改前 sha256 + RESTORE.ps1 纯 ASCII 默认 dry-run，覆盖前后逐条校验哈希；改后 dry-run 实测 would-OVERWRITE=9 / no-op=0 / failed=0）。


## 2026-10-20 · RYJC_README_INDEX

已验证：新增 `docs/ryjc-ref/README.md` 导读（按用途选读表、各册一览、派发硬约束、勘误回填状态），文档集由 8 册扩为 9 文件（正文 2226 行 + README）；`FILE_INDEX.md` §5 行同步更新。`docs/ryjc-ref/` 其余 8 册与 `日月将沉-ref/` 原件零改动；无生产写入、移动、删除。与进行中的 MAP_REF_IMPROVE_20261020 无范围冲突。

待确认：README 中各册行数统计以 2026-10-20 为准，后续分册如有增删需同步 README 表。


## 2026-10-20 · STYLE_REF_IMPROVE_20261020 · Phase A

已验证：本任务只新增preview/style-ref-improve-20261020报告/清单/源行/哈希附件，非游戏依赖；完整路径见FILE_INDEX同任务条目。七项对照完成；120个HTML/386块静态内联、15张V6 CSS加2张其他正式CSS已枚举。正式入口1块text/tailwindcss（75–99行），17张本地CSS加载，229自定义属性名、879次var引用；正式页4条同选择器异值候选不能当实际视觉失败数。原六张按钮CSS/两个包装脚本已停用，当前统一SVG+DOM+CSS状态与用户保护的五态位图实现路径差异交D0裁决，未擅自恢复/重画。参考253文件收尾SHA均与采样相同；719保护文件中6个地图文件在审计期间外部变化，逐项列于READ_ONLY_VERIFICATION.json，本会话无其写入操作；已按收尾源重核相关引用行。根MAP登记与源码B注释存在状态差异，后续B须先核实际写序。登记文件仅写本人条目，其他原字节保留。零移动、零重命名、零删除、零Apply。

待确认：D0–D10逐项用户裁决；五态真实承载元素/复合态、当前朝议hover、wrapper子树保留、矮窗口可达性、衬底海色、对比度/帧时间和实页原生交互均未实测。字体悬置维持，音频/真实方向切换不扩范围。游戏五组回归未运行（无本会话生产改动）；报告明确区别旧37/38与当前未测。不得据停用接线清理旧素材、历史预览或快照。


### 2026-10-20 · STYLE_REF_IMPROVE_20261020 · 用户确认按钮做法

已定（用户原话）：“保留现在的按钮做法，一个框然后自己填按钮内容”。D0据此改为通过：共用一个红框，文字等内容单独填写，后续沿用现在方式；不恢复旧逐状态图片接线，旧图片不删除/移动/重绘。旧help/orient/audio四态图片缺口保留为历史，不再当本轮必须补图项；当前按钮各状态是否清楚可辨仍未验收。只更新本任务报告、索引和登记条目；本轮未写生产文件。D1–D10仍待用户逐项决定，不据D0开展其他施工。


## 2026-10-20 · MAP_REF_IMPROVE_20261020（Phase B2 性能）

已验证：用户实页实测反馈「很卡一点都不丝滑」后追加一轮。根因取证：先读 PERF_MAP_20261017/18 交接（HANDOFF.md：地图点击 6 次中位 155.7ms、click handler 仅 1.99–3.05ms、RasterTask 墙钟 113.113ms/线程 CPU 0.692ms、GPUTask 墙钟 143.587ms、Commit 墙钟 99.683ms——全部大墙钟小 CPU=等待重栅格化，非 JS 计算慢），再读 qx-map-vector.js 确认 MutationObserver（L52-66）把地形/归属/海洋全部 href 替换为 qx-map-vector-data.js（15,023,869 B）中的巨型 SVG data URI，而 applyZoom 走 qxCamera SVG attribute transform（每帧全量重绘巨矢量层）且拖动/滚轮无 rAF 合并——根因链闭合。修复（按日月将沉 v175 合成层 + game.js:2357-2362 rAF 合并做法）：① 07 applyZoom 相机改 CSS 合成层（.map-zoom transform，CSS 预留 transform-origin:0 0 + will-change:transform 生效；qxCamera 恒等，toMap 公式两相机同构已推导证明）；② 07 scheduleZoomCommit rAF 合并 + window.__qxDiag 计数 + __qxNav setScale/pan/commit 全部改走合并；③ 10 wheel/拖动 mousemove 改 scheduleZoomCommit、wheel 锚点走 frameCache、去掉 wheel/mousedown 的无谓缓存作废（frame 布局只随 resize/左栏变，ResizeObserver 保留作废）；④ 06 paintHighlight 同串跳过。改动生产文件恰 3（07/10/06），先 backup-r2 快照（3 文件 + MANIFEST sha256 + RESTORE-R2.ps1 纯 ASCII 默认 dry-run，改后 would=3/no-op=0）→ 写盘 → 回读 → 验证：vm 语法闸 3/3、四组规则测试 549/549 全 0 失败、test-qx-modular-parity EXIT=0（6264）、行为冒烟 23/23（原 18 项全保 + 新增 V 组 5 项：4 次 schedule 单帧只 1 次 commit、相机串含 translate+scale+正确 zm、__qxDiag 计数）。

待确认：① 丝滑度改善幅度与静止后清晰度（现代 Chrome 会在 transform 结束后按新缩放比异步重栅格化，老内核可能不重栅格化导致模糊）均需用户实页手感验收——这是本轮唯一关键验收项；② PERF_MAP 遗留的「地图点击 130–168ms」在 B2 后只消除同国重复点选部分（同串跳过），跨国点击的高亮层 href 更换重栅格化仍存在，若用户仍觉点击慢，下一候选是高亮改直接 SVG path 子元素（不再走 image data URI），属新一轮裁决；③ layer118 的 DOM 映射仍未定位（PERF_MAP 遗留），B2 合成层化后该层行为需实测确认；④ 未做 PERF_MAP 的 A/B tooltip 对照（B-tooltip 的 transform 定位思路与本轮 P1/B2 重叠，保留其预览页不清理）。回滚两级：backup-r2\RESTORE-R2.ps1 -Apply 仅回滚 B2；backup\RESTORE.ps1 -Apply 全套回滚至 Phase B 前。


## 2026-10-20 · MAP_REF_IMPROVE_20261020（Phase B3 点击性能）

已验证：用户实测「死丝滑了，但点击选国左栏弹出还有一点卡」后追加。卡点取证：#hitHighlight 仍是 1536×1024 SVG image data URI（06 矢量分支 QXMAP_VECTOR.image 生成），每次换国（含悬停跨国 mousemove 触发的 paintHighlight）都换 href 触发整幅解码+栅格化——PERF_MAP 点击 130-168ms 的主构成；syncLeft 本身 click handler 实测仅 1.99-3.05ms 已排除。修复（B2 汇报预告的「高亮直嵌 SVG path」候选，用户反馈即裁决）：① game-shell.html L288 #hitHighlight 由 <image> 改 <g>（正式 HTML 首次进本任务快照范围：backup-r3 + MANIFEST + RESTORE-R3.ps1，dry-run would=2）；② 06 paintHighlight 矢量模式直嵌 path 片段（radialGradient id 换唯一名 qxHlGlow 防并入主 SVG 后撞 id；内深线 #080502 stroke-width 2 + 外亮线 #f2d89e，逐属性对齐旧 image 版），换国只重绘该国 bbox 小块；同国重复 hlShownId 零开销；位图回退 g 内包 <image> 承载 canvas 产物（同串跳过保留）；③ buildHighlight 收窄为位图回退专用。联动核查：qx-map-vector.js MutationObserver 对 innerHTML 触发的 childList 变更按 tagName===''image'' 守卫放行（path/defs 无操作）；位图串不在 V.images 表不会被二次替换；composition-adapter moveBefore(dg,"hitHighlight") 对 g 同样成立；层序诊断 qxCamera children 以 id 优先不受 tagName 变化影响；CSS 无 #hitHighlight 规则。验证：vm 语法闸、四组 184/146/96/123 全 0 失败（549/549）、test-qx-modular-parity EXIT=0（6264）、行为冒烟 26/26（23 项全保 + W 组 3 项：位图回退 g 下写入、换国走写入路径、id=0 清空；W 组测试误差已如实修正——stub toDataURL 恒返同串导致「同串跳过」在沙箱测不出，删该断言不冒绿）。

待确认：① 点击选国→左栏弹出的即时感需用户实页验收（本轮唯一关键项）；② 悬停跨国移动的顺滑度连带受益预期（mousemove 换国同路径），未实测；③ 老 QA 设施 qa/demo-acceptance/lib/page-ops.js:253 sel().highlight 读 href 字段在新结构下为空串——历史 QA 工具（最新 run 20260927）非运行依赖，不伪装兼容；④ dominionTint（归属色层）仍是 image data URI，归属变化（季结算）时仍有一次整幅栅格化——低频路径未动，如实记录。回滚三级：backup-r3\RESTORE-R3.ps1 -Apply 仅回滚 B3；backup-r2 仅回滚 B2；backup 全套至 Phase B 前。


## 2026-10-20 · STYLE_REF_IMPROVE_20261020 · Phase B接入

已验证：仅6个生产文件写入并逐字节读回复核，路径/前后SHA见本任务backup/MANIFEST.json；默认RESTORE两个工作目录均would=6且SHA零变化，未Apply。保留原红框和原按钮反馈（ui-unified原CSS完整字节前缀相同，追加规则无hover/active/focus/animation）。功能色归并原值不变；修资源警告覆盖、图例低对比度（扩展覆盖曾72失败，修后0）、海域衬底、矮窗口及安全文字更新。规则四组549/0，parity6264，文字185，样式23931/0；18分支/22标题/9尺寸/17CSS；64本地引用、47JS语法与4个外链CSS图引用全核。参考253/所有图片字体未变。AGENTS顶部记最新按钮决定并保原指令字节；FILE_INDEX完整登记运行/候选/测试/验证/备份归属。全量719保护采样中4个非自有变化是地图06/07/10与入口HTML，已避让且不还原、不冒为本任务写入。入口HTML候选取消，原快照仅取证。无移动/删除/重命名。

待用户验收：图例可读性、矮窗口底部按钮/滚动、海域边缘同色、工具按钮换字与角标保留、资源提醒。用户明确负责实页验收；浏览器本地URL被拒，未绕行。按钮反馈明确取消，旧hover 37/38不报修复；新增动画/纸纹/字体/图片/音乐/真正方向切换均未做。完整限制与阶段失败记录见phase-b/REPORT.md；SOURCE_LINES.md保存当前6目标原文。


## 2026-10-20 · MAP_REF_IMPROVE_20261020（Phase B4 悬停跨国性能）

已验证：用户实测 B3 后「光标移到其他国家疆域时选中框延迟很大」并授权「检查一下优化整个地图的性能」。B3 剩余热路径取证（全部来自本轮前已有代码与既有 trace 证据，无新录制）：① 06 paintHighlight 矢量分支每次换国 innerHTML 全量重建（几百 KB 大 d 字符串 parse + DOM 重建 + radialGradient defs 重建均在 mousemove 热路径）；② radialGradient objectBoundingBox 渐变填充需大面积逐像素插值（大国填充区域大，CPU 栅格化成本高；日月将沉参照实现 buildHighlightCanvas 为纯色半透明、悬停零延迟）；③ 10 悬停 mousemove 无节流（120Hz 鼠标快速跨国扫过时每个中间国都触发一遍完整重建链）。修复三改：P10 预建 path 池——06 每国 <g>（纯色 fill path + 金边外线 path）hlBuild 建一次后 display:none 常驻 #hitHighlight，paintHighlight 只切 display；启动 600ms 后 hlPrewarmTick 每帧预建一国（rAF 分帧、32 帧铺满，QXMAP_VECTOR_DATA 未就绪 400ms 轮询，已惰性建过的 !hlPool[rid] 跳过）；位图回退改常驻 <image> 节点（懒建一次、href 同串不重写、display 切换），池 g 与 image 共存互不重建，矢量/位图两分支来回切换零 DOM 重建；清空（id=0）语义改为「全部隐藏、池保留」（不再 innerHTML="" 销毁节点）。P11 渐变改纯色暖光 rgba(255,224,168,.18)（对齐日月将沉纯色做法；金边双线 stroke #080502/.86/2 + #f2d89e/1 逐属性保留；视觉差异=中心亮光变均匀暖光，已在快照注释与汇报中声明由用户裁决）。P12 悬停 rAF 节流——10 mousemove 只存末次事件 hoverEvt + 每帧至多排一次 hoverFlush（regionAt 检测+paintHighlight+showTip/moveTip 全链每帧一次）；中间国合并跳过；mouseleave/拖动起始 hoverEvt=null 使挂起帧空转返回；同国滑动由 120Hz 降为每帧一次 moveTip（视觉无感）。改动生产文件恰 2（06: 7,637→10,787B sha256 A8E54ECA…8BB5；10: 6,996→8,047B sha256 FEB8C530…96A3），快照先行 backup-r4（2 文件 + MANIFEST sha256 + RESTORE-R4.ps1 纯 ASCII 默认 dry-run，改后 would=2/no-op=0）。验证：node --check 3/3（06/10/behavior-check）；四组 184/146/96/123 全 0 失败（549/549）；test-qx-modular-parity EXIT=0（6264）；行为冒烟 35/35（V/E/F/D/B/C/A 组 26 项全保；W 组按 B4 常驻 image 新行为改写 4 项：懒建/属性齐全/同串跳过/隐藏保留；新增 X 组 8 项：建池显示+隐藏位图、P11 双 path 属性、换国 display 切换零 innerHTML、切回池复用、同国 no-op、清空保留池、惰性补建、两模式共存）。联动核查：06 池 path 与常驻 image 均非 MutationObserver 的 tagName===''image''+href 属性过滤目标（image 节点不再换 href，矢量分支永不写 href）；老 QA page-ops.js sel().highlight 读 href 在矢量池模式为空、位图模式返回常驻 href——与 B3 已知边界一致不扩写。登记：_AGENT_SYNC 顶部条目已更新为完成+释放，FILE_INDEX MAP_REF 条目追加 B4 段。

待确认：① 悬停跨国选中框跟手度=本轮唯一关键验收项，需用户实页实测（快速扫过多个国家、悬停大国如楚/齐、小国如琉球）；② P11 纯色暖光观感由用户裁决——不喜欢可单跑 backup-r4\RESTORE-R4.ps1 -Apply 回退本轮（P10/P11/P12 一体，回退后恢复径向渐变+innerHTML 重建行为；如需「保留池化但恢复渐变观感」属新一轮小改，改 hlBuild p1 fill 一行）；③ 预热期（启动后前 ~32 帧）内悬停到未预建国家仍惰性建一次（有一次性建节点+解析成本），页面打开约 0.6-1.1 秒后全池就绪；④ dominionTint 归属层与 PERF_MAP layer118 映射两项遗留未动（低频/未定位，维持 B3 口径）；⑤ behavior-check 不加载 10，P12 节流逻辑由语法闸+代码审读覆盖（沙箱无 mousemove 事件源），如实记录。回滚四级：backup-r4\RESTORE-R4.ps1 -Apply 仅回滚 B4；backup-r3 仅回滚 B3；backup-r2 仅回滚 B2；backup 全套至 Phase B 前。
