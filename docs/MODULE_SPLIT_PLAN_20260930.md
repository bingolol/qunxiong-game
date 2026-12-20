# 《群雄》模块拆分方案（MODULE_SPLIT_PLAN_20260930）

> 建立：2026-09-30（opencode · 拆分规划会话）。**状态：规划稿，只读盘点产出；尚未实施任何拆分。**
> 授权：用户已明确建议「拆分文件后多会话提高进度」，Codex 负责调度与验收，本会话**先出可派发方案，不改生产文件**。
> 硬约束（方案全文遵守）：① 保留**经典 `<script>`** 以维持 `file://` 直开；② **不引入** `fetch` / `import()` / `type="module"` / 打包器 / 构建步骤；③ **不新建第二套状态源**（归属唯一真相源仍是 `QX.ownerOf(state, rid)` / `state.territory.owner`，游戏状态仍是 `QX` 单例）；④ **生成物不手拆**（见 §6）；⑤ 每批必须**行为不变**，并附快照 `MANIFEST` + dry-run 还原入口。
> 相关制度：[`docs/PROJECT_MANAGEMENT_SYSTEM.md`](PROJECT_MANAGEMENT_SYSTEM.md) §12「复杂度与拆分制度」。本方案是那套制度的**首个实施对象**。

---

## 0. 一页结论

| 结论 | 内容 |
| --- | --- |
| 为什么现在拆 | 4 个手写生产文件已合计 **5,636 行 / 279 KB**（见 §1 表），超过制度 800–1000 行审查线；三个会话已因独占同一批文件互相排队（`_AGENT_SYNC.md` 顶部多条「不动 `qx-core.js` / `qx-ui.js` / `pages/game-shell.html`」） |
| 最大收益 | 把 **1 个超大文件（`game-shell.html` 2090 行）与 3 个 JS** 拆成 **1 个薄壳 + 9 个单职责模块**，让「地图 / UI / 规则」三条线可以**同时**由不同会话推进而不再争抢同一文件 |
| 最大风险 | ① **跨脚本 `let`/`const` 的全局词法作用域**语义（§4.2 已实测两个真实坑）；② **`boot()` 的时序耦合**（`boot()` 在内联脚本里被同步调用，而 `qx-ui.js` 在其后解析，只能靠 mask 异步解码"顺带"等到它）；③ **双向依赖环**（§4.3） |
| 建议第一批 | **只拆 `qx-core.js`**（2041 行 → 6 个模块），**不碰 `game-shell.html`**。理由：规则层有 485 项测试兜底，是唯一"拆错了能立刻测出来"的文件；而壳层的双向依赖环需要先定事件总线（§4.3），风险收益比差 |
| 并行前提 | **依赖就绪才允许并行**：第一批的 6 个模块中，只有「`qx-core` 集成会话」能改 `qx-core.js` 与 `pages/game-shell.html`；其余会话各自独占新文件，**任何会话都不得同时切原大文件** |
| 预计行数分布 | 拆分后每个模块 **200–600 行**，均在制度审查线以下；唯一仍超过的是薄壳 `game-shell.html`（目标 ≤400 行，第二批） |

---

## 1. 现状盘点（2026-09-30 实测，只读）

| 文件 | 行 | 字节 | 性质 | 加载方式 |
| --- | --- | --- | --- | --- |
| `qunxiong-main-ui.design/pages/game-shell.html` | **2090** | 90,130 | 手写（HTML+CSS+内联 JS） | `file://` 直接打开 |
| `qunxiong-main-ui.design/assets/qx-core.js` | **2041** | 108,965 | 手写（纯规则层，UMD） | `<script src>` L423 |
| `qunxiong-main-ui.design/assets/qx-ui.js` | **946** | 54,118 | 手写（UI 接线层，IIFE） | `<script src>` L1252 |
| `qunxiong-main-ui.design/assets/qx-map.js` | **559** | 26,801 | 手写（动态地图渲染器） | `<script src>` L425 |
| `assets/qx-map-data.js` | — | 200,362 | **生成物**（`dm4-merge.py`→`dm7-genassets.py`） | `<script src>` L424 |
| `assets/qx-map-terrain.png` / `qx-map-glyphs.png` | — | 443,040 / 78,783 | **生成物**（data: URI 内联进 data.js） | 间接 |
| `assets/无错.png` `map-mask.js` `map-borders.js` `qx-ui.css` | — | — | 源图 / 旧链产物 / 样式 | 相对路径 |

**现行加载顺序（`game-shell.html` 内，勿随意改动）**

```
L99-100  CDN: @tailwindcss/browser@4.3.1, lucide@1.8.0
L196     <link rel=stylesheet ../assets/qx-ui.css>
L421     <script src=../assets/map-mask.js>       → 全局词法 const MASK_B64, MASK_NAMES
L422     <script src=../assets/map-borders.js>    → 全局词法 const MAP_BORDERS
L423     <script src=../assets/qx-core.js>       → window.QX（UMD，同时 module.exports）
L424     <script src=../assets/qx-map-data.js>   → 全局词法 QXMAP_DATA
L425     <script src=../assets/qx-map.js>        → window.QXMAP
L426-1251  <script> 内联（壳：地图交互 / 导航 / 消息 / 面板壳 / 缩放 / 主题 / boot）
L1252    <script src=../assets/qx-ui.js>         → window.QXUI
```

---

## 2. `qx-core.js` 职责与可抽离模块（按实际函数，非按想象）

UMD 包装（L1–15：`root.QX` + `module.exports`）内 88 个顶层函数、约 15 个模块级常量。**全部纯函数、无 DOM、无 window 依赖**（唯一外部接触是 `nextRand` 用状态里的 `rngState`，不碰全局随机源）——这是它能安全拆分的根本原因。

| # | 段落（实测行区间） | 职责 | 顶层函数 | 外部依赖 | 可否独立抽离 |
| --- | --- | --- | --- | --- | --- |
| C1 | L17–258 | 版本号 / 常量 / **`PARAMS` 演示参数** / `NATION_SEED` 32 国种子 | — | 无 | ✅ 叶子（被所有模块依赖） |
| C2 | L260–539 | **领土归属**（唯一真相源） | `isRegionRid` `isSeaRid` `buildInitialTerritory` `ownerTable` `ownerOf` `coerceRid` `regionOwnerMap` `nationRegions` `nationRegionCount` `unownedRegions` `isExtinct` `extinctNationIds` `livingNationIds` `homeRidOf` `territoryLog` `describeTerritory` `checkRegionArg` `checkNationArg` `validateTerritory` `setRegionOwner` `annexRegions` `withInitialTerritory` | 仅 C1 | ✅ |
| C3 | L541–599 | **存档版本迁移** | `versionRank` `compareVersion` `migrateState` `deserialize` `migrateSaveString`（`SAVE_MIGRATIONS` L547） | C1、C2 | ✅ |
| C4 | L601–918 | **事件数据契约 `qx-event/1`** | `normalizeEventDef` `commanderyNames` `nationIds` `inList` `validateEventDef` `validateEventDefs` `optionToRuntimeEff` `eventToRuntime`（`EVENT_CONTRACT` L614）+ `TERRITORY_FEATURE_FLAGS` L900 + `AI_ACTIONS` L907 | C1 | ✅ |
| C5 | L919–936 | 基础工具 | `clone` `has` `round1` `clamp` `max0` `nextRand` `pick` | 无 | ✅ 叶子 |
| C6 | L937–1103 | 国家/玩家状态构造 | `nationName` `findNation` `qin` `totalPop` `nobleAvg` `foreignAvg` `buildNation` `makeInitialDeliberations` `buildSnapshot` `newGame` `snapshotRes` | C1、C2、C5 | ✅ |
| C7 | L1104–1217 | **政策**（提出 / 表态 / 推进 / 效果下一季） | `policyDef` `effectiveStance` `discussionOf` `proposePolicy` `enactPolicy` `deferPolicy` `policyMods` | C1、C5、C6 | ✅ |
| C8 | L1218–1256 | **经济** | `computeEconomy` `playerEconomy` | C1、C5 | ✅ |
| C9 | L1257–1390 | **主动行动**（预览 / 执行 / ≤0 拦截 / 人口） | `actionDef` `previewAction` `queueAction` `applyPop` | C1、C5、C6、C7、C8 | ✅ |
| C10 | L1391–1484 | 朝议 + 终局 + 结算闸门 | `pendingDeliberations` `resolveDeliberation` `checkGameOver` `canSettle` | C1、C4、C5、C6 | ✅ |
| C11 | L1485–1553 | **他国 AI** | `aiAffordable` `aiFallbackChain` `firstAffordable` `aiChoose` `applyAiAction` | C1、C5、C6 | ✅ |
| C12 | L1554–1588 | 季报 | （内嵌于 `settleTurn` 的局部逻辑） | — | ⚠ 暂不动 |
| C13 | L1589–1911 | **`settleTurn` / `enterNextSeason`**（世界统一结算） | `settleTurn` `makeDeliberation` `risksOf` `yearLabel` `enterNextSeason` `previewEconomy` | C1–C11 | ⚠ **枢纽**，最后拆 |
| C14 | L1912–1939 | 序列化 / 存读档 | `serialize` `saveTo` `loadFrom` `hasSave`（`SAVE_KEYS` L1915） | C1、C3 | ✅ |
| C15 | L1940–1960 | 便捷流程 `flow` | `flow.newGame/advance/saveManual/loadManual/loadAuto` | 全部 | ⚠ 枢纽 |
| C16 | L1961–2041 | **API 门面**（`return {...}` 78 个键 + `TERRITORY` 等） | — | 全部 | ✅ 变成薄门面 |

### 2.1 目标目录与接口（第一批）

```
qunxiong-main-ui.design/assets/core/            ← 新增目录（全部新文件，无人独占冲突）
├── qx-params.js        C1   → window.QXPARAMS = { PARAMS, NATION_SEED, PLAYER_RID, PLAYER_INDEX,
│                                    SEASONS, RES_KEYS, RES_NAME, RES_UNIT, VERSION, SAVE_VERSION_RE }
├── qx-util.js          C5   → window.QXUTIL = { clone, has, round1, clamp, max0, nextRand, pick }
├── qx-territory.js     C2   → window.QXTERR = { …22 个归属函数, TERRITORY_FEATURE_FLAGS?（见注） }
├── qx-events.js        C4   → window.QXEVT   = { EVENT_CONTRACT(), normalizeEventDef, validateEventDef,
│                                                  validateEventDefs, optionToRuntimeEff, eventToRuntime }
├── qx-save.js          C3+C14 → window.QXSAVE = { KNOWN_SAVE_VERSIONS, versionRank, compareVersion,
│                                                  migrateState, deserialize, migrateSaveString,
│                                                  serialize, saveTo, loadFrom, hasSave, SAVE_KEYS }
└── qx-settle.js        C6–C13+C15+C16 → window.QXSETTLE = { newGame, qin, totalPop, …, settleTurn,
                                                          enterNextSeason, flow, … }
```

**注入方式（⚠ 本段已被 §7.1.3 取代，保留原文仅作历史记录）**：~~每个模块写成经典 IIFE，只读前置全局（`window.QXPARAMS` 等），缺依赖时 `console.error` + `return`（照抄 `qx-ui.js:11` 的既有做法）。~~ —— 该写法在 **Node 下不可用**（`root.QXPARAMS` 未定义，需先手动 `require` params 造成全局副作用，也无法单独 require 单个模块），**已作废**。现行唯一有效写法见 **§7.1.3 的标准 UMD loader**。

`qx-core.js` **保留为门面**：78 个导出键**键名与取值语义不改**，只改为从各子模块装配。`tests/*.js` 的 `require("../qunxiong-main-ui.design/assets/qx-core.js")` **不用改**——因为门面在 Node 下**自己 require 六个模块**（`module.exports` 仍在门面上）。这是本方案能「行为不变」的关键。

> ⚠ `TERRITORY_FEATURE_FLAGS`（L900）在原文件里**与 C4 事件契约同段**，但语义属于领土；拆时归 `qx-territory.js`，需同步改 `QX.TERRITORY.FEATURE_FLAGS` 的取值路径。`AI_ACTIONS`（L907）归 `qx-settle.js`（AI 段）。

---

## 3. `qx-ui.js` 职责与可抽离模块

IIFE（`window.QXUI = QXUI` L945）。946 行里有 **14 个面板视图函数**（每个都是一坨纯 HTML 字符串拼接），彼此只通过 `this.state` + `$()` 取数，互不调用 → **天然可按面板切分**。

| # | 段落 | 职责 | 函数 |
| --- | --- | --- | --- |
| U0 | L8–83 | 依赖握手 + 小工具 | `QX=window.QX` `LS` 内存退化 `$` `esc` `fmt` `signed` `amtCls` `fmtAmt` `safe` `say` `logMsg` `openPanelSafe` `bump` `resOf` `diffRes` `linesText` `TITLES` `WIDE` |
| U1 | L92–116 | **`boot`**（读档 → 新局 → 绑定 → 渲染） | `boot` |
| U2 | L118–185 | 顶栏 / 全局渲染 / 导航装饰 | `renderAll` `renderTop` `decorateNavbar` `seasonLabel` |
| U3 | L186–320 | 渲染分发 + 大朝会 / 官员 / 国政 / 行动卡 | `renderPanel` `viewCourt` `viewOfficials` `voicesHtml` `viewState` `actionCard` |
| U4 | L354–561 | 情报 / 邦交 / 军备 / 军务 / 关市 / 新政 | `viewIntel` `viewDiplo` `viewArmy` `viewWar` `viewTrade` `viewReform` |
| U5 | L562–707 | 结算 / 季报 / 终局 | `viewSettle` `toolbarHtml` `viewReport` `viewGameOver` |
| U6 | L708–865 | **事件绑定 + 全部玩家动作**（耗 AP、政策、存读档） | `bindBody` `bindTools` `doDelib` `doAct` `doPropose` `doEnact` `doDefer` `doSettle` `doNext` `doRestart` `save` `loadManual` `loadAuto` |
| U7 | L866–931 | 左栏情报接线 | `enrichLeftCurrent` `enrichLeft` |
| U8 | L932–946 | tip 附加 | `tipExtra` |

### 3.1 目标目录与接口（第二批，**第一批完成后才开工**）

```
assets/ui/
├── qx-ui-boot.js     U1+U2  → window.QXUI_BOOT = { boot, renderAll, renderTop, decorateNavbar, seasonLabel }
├── qx-ui-panels-a.js U3     → window.QXUI_PANELS_A = { viewCourt, viewOfficials, viewState, actionCard, voicesHtml }
├── qx-ui-panels-b.js U4     → window.QXUI_PANELS_B = { viewIntel, viewDiplo, viewArmy, viewWar, viewTrade, viewReform }
├── qx-ui-report.js   U5     → window.QXUI_REPORT = { viewSettle, toolbarHtml, viewReport, viewGameOver }
├── qx-ui-actions.js  U6     → window.QXUI_ACTIONS = { bindBody, bindTools, doDelib, …, loadAuto }
├── qx-ui-left.js     U7+U8  → window.QXUI_LEFT = { enrichLeftCurrent, enrichLeft, tipExtra }
└── qx-ui-shared.js   U0     → window.QXUI_SHARED = { $, esc, fmt, signed, amtCls, fmtAmt, safe, say,
                                                logMsg, openPanelSafe, bump, resOf, diffRes, linesText,
                                                TITLES, WIDE, LS }
```

`QXUI.renderPanel` 的分发表（L186–216）改为查表合并；**`renderPanel` 与 `openPanel` 的所有权必须留在一个文件**（否则 §4.3 的环会被放大）。

---

## 4. `game-shell.html` 内联脚本职责与可抽离模块（第三批，风险最高）

内联脚本 L426–1251，含 **30 个顶层函数**、27 个 `addEventListener`（click 16 / mousemove 2 / mouseleave 1 / wheel 1 / mousedown 1 / mouseup 1 / dblclick 1 / resize 1 / keydown 1 / storage 1 / message 1）、92 个 markup id、46 个 `$("#id")` 触点。

| # | 段落（实测行） | 职责 | 函数 |
| --- | --- | --- | --- |
| S0 | L426–470 | 常量与基元 | `W`/`H` `el` `mkCanvas` `toast` `fmtN` `NATIONS`(L473) |
| S1 | L562–619 | 导航 / 消息框 | `initNavbar` `initMessages` `pushMsg` |
| S2 | L620–662 | **mask 装载**（异步、TDZ 敏感） | `buildIndex` `startMask` |
| S3 | L660–817 | **地图交互**：命中、染色、高亮、缩放、坐标换算 | `idAt` `paintTint` `buildHighlight` `paintHighlight` `minZoom` `clampPan` `applyZoom` `toMap` `regionAt` |
| S4 | L818–861 | 归属与标签同步 | `ownerOfRid` `syncMapLabels` `domLabel` `domTag` `esc0` `barCls` `barW` |
| S5 | L863–951 | 左栏 | `syncLeft` `refreshOcc` `expandLeft` `collapseLeft` |
| S6 | L952–1053 | tip / 详情面板 | `showTip` `openDetail` `closeDetail` |
| S7 | L1054–1168 | 面板壳 / 日志 / 资源跳动 | `openPanel` `closePanel` `pushLog` `guessChannel` `bumpRes` |
| S8 | L1169–1205 | **`boot` + 启动** | `boot`（L1204 同步调用） |
| S9 | L1206–1251 | 主题 | `applyShellTheme` `THEMES` |

### 4.1 目标目录（第三批）

```
assets/shell/
├── qx-shell-boot.js     S8+S9  → window.QXSHELL_BOOT = { boot, applyShellTheme, THEMES }
├── qx-shell-mask.js     S2     → window.QXSHELL_MASK = { buildIndex, startMask, isLoaded(), … }
├── qx-shell-map.js      S3+S4  → window.QXSHELL_MAP = { idAt, paintTint, …, syncMapLabels }
├── qx-shell-panels.js   S5+S6+S7 → window.QXSHELL_PANELS = { syncLeft, refreshOcc, showTip, openDetail, openPanel, … }
├── qx-shell-nav.js      S0+S1  → window.QXSHELL_NAV = { el, mkCanvas, toast, fmtN, NATIONS, initNavbar, initMessages, pushMsg }
└── qx-shell-bus.js      新增   → window.QXSHELL_BUS = { on(name,fn), emit(name,payload) }  ← 断环用，见 §4.3
```

### 4.2 已实测的两个真实语义坑（拆之前必须知道）

1. **`let`/`const` 顶层是「全局词法作用域」，不是 `window` 属性。**
   `game-shell.html:755` 是 `let hoverRid=0,detailRid=0,leftRid=17;`（缩进 0）。因此：
   - `qx-ui.js:867` 的 `typeof window.leftRid === "number"` **恒为 false**；该行下面 L868 的注释已经承认这点，改用 DOM 反查 `#pName` + `NATIONS`。
   - 而 `NATIONS`（`const`，L473）**能被** `qx-ui.js:873` 以裸标识符读到（经典脚本共享全局词法环境），只是不在 `window` 上。
   → **拆分禁忌**：把壳层 `let` 改成 `var`、或把某变量挂上 `window`，都会**改变可见性**，从而改变行为（例如 `enrichLeftCurrent` 会突然走数值分支而跳过 DOM 反查）。**这属于"顺手修 bug"，必须单独立项、单独验收，不能混在行为不变的拆分里。**
2. **`MASK_B64` / `MAP_BORDERS` 同样只在全局词法作用域**，`map-mask.js` 的 `const` 不会出现在 `window` 上——`qx-map.js:40` 的注释已记录此事，并因此让清单自带 `D.mask`。**任何"顺手改成 window.MASK_B64"的重构都会静默破坏 `qx-map.js`。**

### 4.3 唯一的双向依赖环（第三批必须先断）

```
内联壳 (S7 openPanel / S1 pushMsg / S5 syncLeft / S8 boot)
   ──调用──▶  QXUI.renderPanel / QXUI.decorateNavbar / QXUI.enrichLeft / QXUI.tipExtra / QXUI.boot
QXUI (U0 safe() / U6 存读档)
   ──调用──▶  壳的 toast / openPanel / bumpRes（经 safe() 晚绑定）
```

现有代码**已经用晚绑定 `safe("toast")` 规避了一部分**，所以这不是"坏循环"，但是拆分后会成为硬约束：若把 `openPanel` 放进 `qx-shell-panels.js` 而 `QXUI.renderPanel` 在 `qx-ui-*.js`，两边都会在加载期引用对方。
**方案**：第三批开工前先落 `qx-shell-bus.js`（极小的 `on/emit`），把 `QXUI.renderPanel(...)`、`QXUI.enrichLeft(...)` 这类**壳→UI 的下行调用**改成 `QXSHELL_BUS.emit("ui:renderPanel", {key})`，由 `qx-ui-boot.js` 订阅；`QXUI→壳` 的 `say()/openPanelSafe()` 保留 `safe()` 晚绑定（已验证可行）。**这一步本身是一个独立的、可先行的批次**。

### 4.4 `boot()` 时序耦合（实测）

`boot()` 在内联脚本 **L1204 被同步调用**，但 `qx-ui.js` 的 `<script>` 在 **L1252**。`boot()` 之所以能拿到 `QXUI`，全靠 L1170–1173：mask 未就绪时 `setTimeout(boot, 50)` 轮询，直到 `loaded=true` 才继续——**mask 的异步解码"顺带"给了 `qx-ui.js` 解析时间**。
→ **拆分禁忌**：不要把 `boot()` 的调用点提前，也不要改成 `DOMContentLoaded` 之外的时序；若某次拆分让 mask 变成同步就绪（例如清单内联后不再走 `Image.onload`），**`QXUI` 会静默缺失**，页面只报 `[game-shell] QXUI 未加载`。第三批必须保留 L640–658 那段 `maskImg.complete` / `onload` 双重触发与 50ms 轮询的语义，或改为显式的 `defer` 初始化序列并在验收里断言"QXUI 必存在"。

---

## 5. 循环依赖与加载顺序风险总表

| 风险 | 现状 | 拆分后 | 处置 |
| --- | --- | --- | --- |
| 壳 ⇄ UI 双向调用 | `safe()` 晚绑定已缓解 | 模块间硬引用 | §4.3 事件总线（第三批前置） |
| `qx-core` 门面 ⇄ 子模块 | 不存在 | 门面只装配、不反向引用 | 子模块只读 `window.QX*`；**禁止**子模块 `require`/`引用 QX 门面`（避免环） |
| 加载顺序 | 固定 script 顺序 | 新增 6+7+6 个 script | **每批都要更新 `game-shell.html` 的 script 列表，且这一处由集成会话独占** |
| `qx-map.js` 早于内联脚本 | 已成立（L425 < L426） | 若壳层模块被 qx-map 依赖会 TDZ | `qx-map.js` **只允许依赖 `QX` 与 `QXMAP_DATA`**，已满足 |
| TDZ（`const` 先用后声明） | 已在 `map-mask.js` 踩过（`maskImg.src` 曾在 const 之前） | 模块化后同样存在 | 每个新模块顶部统一 `var`（不用 `let/const`），或严格保证声明在前 |
| `file://` 下 `fetch`/CORS | 硬约束：不引入 | — | 一律相对路径 `<script src>` / `<img src>` / `data:` URI |

---

## 6. 生成物：**禁止手拆**

以下**不可**由任何会话拆改，只能改生成脚本后重跑：

| 文件 | 生成器 | 处置 |
| --- | --- | --- |
| `assets/qx-map-data.js`（200 KB） | `_seed-tmp/dm4-merge.py` → `dm7-genassets.py` | **禁止手改**。它把 66 项字形、1507 国界段、掩膜/地形/图集以 `data:` URI 内联；拆分渲染逻辑不等于拆分清单 |
| `assets/qx-map-terrain.png` / `qx-map-glyphs.png` | `dm7-genassets.py` | **禁止手改**（`BAND_R` 改动顺序是残影可逆还原的依据） |
| 根 `mask.png` / `map-mask.js` / `map-borders.js` | `gen-map-mask.py` / `gen-borders.py` | **禁止手拆**（`probe.py` 按固定路径读它们） |
| `tests/fixtures/save-v1-*.json` | 一次性生成器 | **只读夹具**，迁移回归依赖其字节 |

**判据**：一个文件若能被某个脚本完整重生成，它就是生成物；手改会在下次生成时静默丢失（这正是 §7 每批必须留快照的原因）。

---

## 7. 批次与任务单（可派发）

### 通用规则（每批都适用）

1. **行为不变**：本方案**不包含任何功能变更**。发现 bug 一律记录到 `docs/FILE_GOVERNANCE_AUDIT.md`，单独立项。
2. **快照先行**：动 `qx-core.js` / `game-shell.html` 前，先 `Copy-Item` 到 `qunxiong-main-ui.design/preview/module-split/b<N>-backup/`，写 `MANIFEST.json`（每项 sha256 + bytes + `protected_untouched`）+ **`RESTORE.ps1`（默认 dry-run、`-Apply` 才写、`$PSScriptRoot` 自寻项目根、与 CWD 无关、逐项校验 sha256 不符即跳过）**——直接照抄 `stage2-backup/RESTORE.ps1` 的四条规范（制度 §7.3 铁律 5）。
3. **回归集（最低门槛，缺一不可）**：
   - L1 规则：`node tests/test-qx-core.js`（基线 **184**）
   - L1 领土：`node tests/test-qx-territory.js`（基线 **146**）
   - L1 事件契约：`node tests/test-qx-event-contract.js`（基线 **96**）
   - L1 地图契约：`node tests/test-qx-map.js`（基线 **121**，2026-10-01 实测；此前写的 59 是 11:07 之前的旧值）
   - L2 浏览器：`node verify/qx-gameplay-verify.mjs`（基线 **63/63**，含 `M2` 动态地图接管 / `M2b` 归属层有内容 / `M5b` 原图完好 / `M5c` 原图可逆回退 / `M4` 静态国界层让位）
4. **回归判定规则（2026-09-30 修正，不再用"总数不变"当行为不变论据）**：
   - **基线既有用例与断言不可删除、不可改写、不可放宽**。这是硬约束，比数字重要。
   - **允许新增有意义用例**，但必须**分计数**：报告里写成 `基线 184/184 + 新增 N/N`（B1 的 N 属于 §8.4 的新模块契约测试）。总数因此会变，**这本身不构成"行为变了"**。
   - **行为不变靠语义等价证明，不靠数字相等证明**。必须逐项成立（见 §7.1.8 的 E1–E6），任一项不成立即判行为已变，无论测试是否全绿。
   - 反之：**基线用例被删/被改成"不报错就算过"= 立即判不合格**，即使总数对得上。
5. **独占规则**：`game-shell.html` 与 `qx-core.js` 门面**只能由该批的集成会话改**；其余会话只写 staging 与各自的新测试。**任何时候不允许两个会话同时切同一个原大文件。**
6. **`preview/dynamic-map/**` 与 `preview/dynamic-map-labels/**` 禁写**（分别属地图会话与 B 会话）。B1 自己的 staging/快照目录是 `qunxiong-main-ui.design/preview/module-split/**`，不与他人重叠。

---

## 7.1 批次 1 可执行契约（B1 · 拆 `qx-core.js`）

> 本节由 Codex 评审后重写：原版缺 `qx-settle.js` 负责人、未定义 Node/classic 两环境接口、把 C3 误当无依赖。下文是**可派发**版本。

### 7.1.1 唯一状态源与「同一实例」判据（2026-09-30 修正）

1. **游戏状态唯一源仍是 `QX` 单例**（门面 `qx-core.js` 持有）。新模块**不得**持有状态副本、不得缓存 `PARAMS` 的拷贝。
2. **同一实例 = 同一对象引用**，但**只在"新实现内部"比较**（这是唯一有效的判据）：

   ```js
   // 新实现内部 · 用既有公开 API 判定（不得为判定新增公开接口）
   var QX = require('.../assets/qx-core.js');
   QX.PARAMS === require('.../assets/core/qx-params.js').PARAMS   // 必须 true
   QX.eventContract() !== require('.../assets/core/qx-events.js').eventContract()  // 函数可同源，每次返回新副本
   ```

   ⚠ **原 `QX` 门面的 78 个导出键里没有 `clone` / `has` / `round1` / `clamp` / `max0` / `nextRand` / `pick`，也没有 `SAVE_VERSION_RE` / `PLAYER_INDEX`**（B1-A 实测）。因此 **不得为了做 E6 而把 `clone` 加进门面**——那会改变公开 API。

   **内部依赖同实例的验证策略**（不新增公开接口）：
   - **加载缓存**：Node 下 `require` 同一文件只执行一次 → 门面与子模块拿到同一实例。验证用**加载缓存事实**（如 `require.cache` 中 `qx-params.js` 的 `exports` 与门面内引用同源），不暴露新键。
   - **源码注入绑定**：需要更强的证明时，把 `QXPARAMS`/`QXUTIL` 作为**可选注入**传给门面工厂（B1-E 内部行为，不加公开键），再断言绑定对象是同一引用。
   - **确定性行为证明**：无法从引用层面证明的（如 `clone` 在闭包内被捕获），用**可观察行为**证明同源——例如 `QX.eventContract()` 返回值与 `QXPARAMS` 内 `EVENT_CONTRACT` 的深值一致、同一 seed 下 64 次 `nextRand` 序列与基线一致（沿用 B1-A 的 A5b/D5 口径）。

3. **❌ 不得跨实现比较对象引用**。新旧实现是两套不同的对象图，`旧QX.PARAMS === 新QXPARAMS.PARAMS` **永远为 false**，它既不是通过条件也不是判据。
   → **新旧对比一律用深值 / 序列等价**（`JSON.stringify` 规范化后比对，见 §7.1.8 的 E1b/E3）。
4. **模块之间不得互相 `require` 门面 `qx-core.js`**（会成环）。依赖只通过 §7.1.3 的工厂形参与前置全局传递。

### 7.1.2 各模块的自由标识符与供给来源（逐段实测，注释已剔除）

> 方法：取 `qx-core.js` 指定行区间，**剔除注释与本段自有声明**后，扫描剩余自由标识符。

| 段 | 行区间 | 段内自有 | **段外自由标识符（唯一真相）** |
| --- | --- | --- | --- |
| **C1** 参数/常量 | L17–258 | `VERSION` `SAVE_VERSION_RE` `SEASONS` `RES_KEYS` `RES_NAME` `RES_UNIT` `PARAMS` `NATION_SEED` `PLAYER_RID` `PLAYER_INDEX` | **无**（真叶子） |
| **C5** 基础工具 | L919–936 | `clone` `has` `round1` `clamp` `max0` `nextRand` `pick` | **无**（真叶子） |
| **C2** 领土归属 | L260–539 | `SEA_RID` `REGION_COUNT` `TERRITORY_RID_KEY_RE` + 22 个归属函数 | `PARAMS`（L274/275/383）、`NATION_SEED`（L286）、`SEASONS`（L476/520）、`VERSION`（L409/410）、`clone`、`has`、**`findNation`（见下方「已观察依赖修正」）** |
| **C4** 事件契约 | **L601–L897**（见下方范围修正） | `EVENT_CONTRACT` `EVENT_*` 字段表 + 10 个契约函数 + `eventContract()` | `PARAMS`、`NATION_SEED`、`RES_KEYS`、`has`、**`clone`（见下方「已观察依赖修正」）** |
| **C3** 存档迁移 | L541–599 | `SAVE_MIGRATIONS` `KNOWN_SAVE_VERSIONS` `versionRank` `compareVersion` `migrateState` `deserialize` `migrateSaveString` | `VERSION`、`SAVE_VERSION_RE`、`clone`、**`buildInitialTerritory`（L555，来自 C2）**、**`validateTerritory`（L552/591，来自 C2）** |
| **C14** 序列化/存读档 | L1912–1939 | `SAVE_KEYS` `serialize` `saveTo` `loadFrom` `hasSave` | `VERSION`、`clone`、`versionRank`、`migrateState`、`deserialize`（来自 C3）、**`withInitialTerritory`（来自 C2）**、`validateTerritory`（来自 C2） |
| **C6–C13 + C15** 结算/国家/政策/经济/行动/朝议/AI/季报/结算/`flow` | L937–1103、L1104–1217、L1218–1256、L1257–1390、L1391–1484、L1485–1553、L1554–1588、L1589–1911、L1940–1960 | 全部本段函数 | C1/C2/C3/C4/C5 的一切导出 |

**已观察依赖修正（2026-09-30，B1-A/B/C 实测发现）**

| 修正项 | 原表（错） | 实际 | 处置 |
| --- | --- | --- | --- |
| **C2 漏 `findNation`** | C2 段外只列 6 项 | C2 实际调用 **`findNation`**（C6 源 L939–942），用于 `isExtinct`(L334) / `homeRidOf`(L356) / `checkNationArg`(L398) | **已批准**：B1-B 在 `qx-territory.js` 内做**私有逐字副本**（**不导出、不进 `QX`**），来源 L939–942、来源 sha256 `4630b21a933471f455539ee8dfd68adf057e2f125f8ced728139c4b6072ed1e1`。理由：C6→C2 与 C2→C6 会成双向依赖，而 `findNation` 是**无状态纯查询 helper**，副本是安全的 |
| **禁止重复复制有状态函数** | 未规定 | — | **硬规则**：只有**无状态纯 helper**（不改传入对象、不写模块级变量）可做私有副本；**任何有状态/会改数据的函数不得复制**，必须走注入或改分段 |
| **C4 漏 `clone`** | C4 段外只列 4 项 | C4 实际还需 **`clone`（U）**，供 `eventContract()` 深拷贝 `EVENT_CONTRACT` | 已纳入 `factory(P, U)`；`eventContract()` **由 `QXEVT` 唯一产出**（原 C16 L2005 是一次包装，搬迁后不再保留第二份实现） |
| **C4 真实搬运范围** | 写作 L601–918 | 实测拆为 **L601–L897**；`L899–904` = `TERRITORY_FEATURE_FLAGS`（归 B1-B）、`L906–917` = `AI_ACTIONS`（归 B1-E）、`L898/L905/L918` = 空行/横幅 | 采用 **L601–L897**，并在 §7.1.4 补该范围哈希 |

**C4 范围哈希（本次新增，2026-09-30 实测）**

| 范围 | 行 | 行数 | sha256 |
| --- | --- | --- | --- |
| C4 全段（参照值） | L601–918 | 318 | `9b49801586b9c9387c3fae8b4dbd1de3ddd5891321e0f27445aafb54c33d52b6` |
| **C4 实际搬运范围** | **L601–897** | **297** | **`b52501af5634498ee40c4ba8c5557485f886d02614a2492e9edb031b075dfb27`** |

> C1–C897 内 `grep TERRITORY_FEATURE_FLAGS` 与 `grep AI_ACTIONS` 命中数 = **0 / 0**（B1-C 实测），故 L601–897 **不含**这两块数据。

**由此得到的依赖图（无环，单向）**

```
C1(qx-params) ─┬─▶ C2(qx-territory) ─┬─▶ C3(qx-save) ─┐
               │   （私有 findNation）  │                 ├─▶ C6(qx-settle)
C5(qx-util) ───┴─▶ C4(qx-events) ─────┴─────────────────┘
```

- **C3 确实依赖 C2**（Codex 指出正确）：`buildInitialTerritory` / `validateTerritory` / `withInitialTerritory` 是领土段的导出。
- **C4 不依赖 C2**：契约里的 `TERRITORY_FEATURE_FLAGS` / `AI_ACTIONS` 只是**数据字面量**，且已移出 C4 范围。→ C4 可与 C2 **并行**。
- **C2 ↛ C6**：`findNation` 用私有副本断开，避免环。

### 7.1.3 统一加载契约（标准 UMD：环境分支只在**外层 loader**）

**现行唯一有效写法（Codex 2026-09-30 统一）**。工厂体**同一份**；`typeof module` 分支**只允许出现在最外层 loader 里**；**禁止**任何"为了 Node 预置全局"或"两套业务实现"。

```js
/* qx-territory.js —— 逐字拆自 qx-core.js L260-539（源哈希见 §7.1.4）
   依赖注入签名：factory(P, U)  ← P = qx-params.js 导出；U = qx-util.js 导出 */
(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module && module.exports) {
    /* Node：自己 require 同级模块，不要求调用方先 require，也不写 globalThis */
    module.exports = factory(
      require("./qx-params.js"),
      require("./qx-util.js")
    );
  } else {
    /* 浏览器经典脚本：按固定 script 顺序读前置全局 */
    root.QXTERR = factory(root.QXPARAMS, root.QXUTIL);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (P, U) {
  "use strict";
  /* ↓↓↓ 唯一的工厂体，两环境共用这一份 ↓↓↓ */
  var PARAMS = P.PARAMS, NATION_SEED = P.NATION_SEED, SEASONS = P.SEASONS,
      VERSION = P.VERSION, clone = U.clone, has = U.has;
  /* 以下为 L260-539 的逐字搬运，逻辑一行不改 */
  ...
  return { isRegionRid: isRegionRid /* …22 个，键名与 qx-core.js 门面一致 */ };
});
```

**门面的 Node 侧要求（关键）**：`qx-core.js` 自己在 Node 分支里 require 六个模块，再装配 78 键。因此：

- `tests/*.js` 现有的 `require(".../assets/qx-core.js")` **一行不用改**；
- `require(".../assets/core/qx-territory.js")` **单独 require 即可工作**（它自己 require params/util），**不要求调用方先按顺序 require，也不污染 `globalThis`**；
- Node 的模块缓存保证：**门面与各模块拿到的是同一批实例**（这才是"同一实例"的真判据，见 §7.1.1）。

**六条硬规则**

| 规则 | 内容 |
| --- | --- |
| **R-1 环境分支只在 loader** | `typeof module === "object" && module.exports` 判断**只能**出现在最外层 IIFE 的 loader 里；工厂体**不得**出现任何环境判断。 |
| **R-2 同一份工厂** | Node 与 classic 走**同一个文件、同一段 `factory`**。**禁止**两份实现、禁止 `if (isNode)` 分支写在业务体里。 |
| **R-3 依赖来源** | Node：`require("./同级模块")`；browser：`root.QXPARAMS` 等前置全局。**工厂体只从形参 `P` / `U` 取值**，不直接读 `window`/`globalThis`。 |
| **R-4 Node 不预置全局** | **禁止**为供依赖而写 `globalThis.QXPARAMS = …`，**禁止**要求调用方手动按序 require。模块自身负责解析依赖。 |
| **R-5 加载顺序** | **classic script 固定顺序**（B1-E 插在现 `qx-core.js` L423 之前，其余不动）：`qx-params` → `qx-util` → `qx-territory` → `qx-events` → `qx-save` → `qx-settle` → `qx-core`。**Node 无顺序要求**：由各模块的 `require` 自解析。 |
| **R-6 缺依赖即整体失效** | 工厂入口 `if (!P \|\| !U) throw new Error("[qx-territory] 缺少依赖")`；门面侧缺任一模块即 `console.error` 且**不挂 `QX`**，不允许半残加载（与 `qx-ui.js:11` 既有做法一致）。 |

**导出签名与公共参数名（本次唯一确定的内容，不扩其他重构）**

| 模块 | factory 形参 | 形参含义 | 导出全局 / Node |
| --- | --- | --- | --- |
| `qx-params.js` | `()` | 无依赖 | `QXPARAMS` |
| `qx-util.js` | `()` | 无依赖 | `QXUTIL` |
| `qx-territory.js` | `(P, U)` | params、util | `QXTERR` |
| `qx-events.js` | `(P, U)` | params、util | `QXEVT` |
| `qx-save.js` | `(P, U, T)` | params、util、**territory** | `QXSAVE` |
| `qx-settle.js` | `(P, U, T, E, V)` | params、util、territory、events、save | `QXSETTLE` |
| `qx-core.js`（门面） | — | 装配 | `QX` |

形参名 `P`/`U`/`T`/`E`/`V` 固定不变，实现时只允许在这五个名字上取依赖。

**模块清单与唯一负责人**（Codex 要求 `qx-settle.js` 有主）：

| 模块 | 内容段 | 全局名 / Node 导出 | **唯一负责人任务** |
| --- | --- | --- | --- |
| `qx-params.js` | C1 | `QXPARAMS` | **B1-A** |
| `qx-util.js` | C5 | `QXUTIL` | **B1-A** |
| `qx-territory.js` | C2 | `QXTERR` | **B1-B** |
| `qx-events.js` | C4 | `QXEVT` | **B1-C** |
| `qx-save.js` | C3 + C14 | `QXSAVE` | **B1-D** |
| **`qx-settle.js`** | **C6–C13 + C15** | **`QXSETTLE`** | **B1-E（与集成同会话，不可再分）** |
| `qx-core.js`（门面，改写） | C16 装配 | `QX` | **B1-E** |

> **为什么 `qx-settle.js` 与集成同会话**：它需要 C1–C5 全部注入，且它的搬出结果直接决定门面的 78 个键怎么装配；拆给第四个会话会立刻产生"门面等 settle"的循环依赖与两份改动同一门面的冲突。**B1 的并行度是 4 个新模块会话 + 1 个 settle+集成会话 = 5**，仍然高于现状（1 个会话独占 2041 行）。

### 7.1.4 来源哈希与只读基准

**原文件只读基准**（`qx-core.js`，拆分全程**只读**；唯一可写副本是快照）：

| 项 | 值 |
| --- | --- |
| 路径 | `qunxiong-main-ui.design/assets/qx-core.js` |
| sha256 | `f13f6440f68f2d30394ae3bd6dba4b2b83457eb683168b1f758cb6d638192d57` |
| bytes / lines | 108,965 / 2,041 |
| mtime | 2026-09-30 01:11:47 |

**各段来源哈希**（**实测算法：以 CRLF 连接行并在末尾追加一个 CRLF**，即
`sha256( utf8("\r\n".join(lines[a-1:b]) + "\r\n") )`；
用于证明「逐字搬运」而非重写。⚠ 此前正文误写为 LF 拼接——A/B/C 三方实测**按 CRLF 计算，7 段与下表全部一致**，故下表有效，**仅连接符描述作废**）：

| 段 | 行区间 | sha256 |
| --- | --- | --- |
| C1 | L17–258 | `1aa9b8d4d528efa7d88c2299c3aeb9743e46c4da5c97558df3a12a502caa34c6` |
| C2 | L260–539 | `8939e4e1cf1e8f51d1060ef167ea91f7ce0f59f994384ad9708dd236ff9b2fc0` |
| C3 | L541–599 | `b2ea31e639486a7d0c3fbbabad2909f7ca99066fc06f3394447636cd27cd463c` |
| C4（全段，参照） | L601–918 | `9b49801586b9c9387c3fae8b4dbd1de3ddd5891321e0f27445aafb54c33d52b6` |
| **C4（实际搬运）** | **L601–897** | **`b52501af5634498ee40c4ba8c5557485f886d02614a2492e9edb031b075dfb27`** |
| C5 | L919–936 | `0b857bf3ee484ac9a4ec4d51ce31cf096969668ea6cf8e0c2ce1b57647945e28` |
| C14 | L1912–1939 | `020912bad995d3b3d3d1a7c5c4f84769ac40a2e343f44c6daf64ebe6943cf5fa` |
| C16 | L1961–2041 | `cb2ebfda7b9c9beb796750dc68920c9988c8718f18c94d199dbfdf45f3dbe2c1` |
| **C6 局部（`findNation` 私有副本来源）** | **L939–942** | **`4630b21a933471f455539ee8dfd68adf057e2f125f8ced728139c4b6072ed1e1`** |

**验收用法**：集成会话用同一算法（CRLF）重算各段哈希，与上表比对；**不一致即说明搬运时被改过**，不接受"顺手优化"。

### 7.1.5 新模块先落 staging，正式 `assets/` 只在集成阶段接入

> Codex 要求：**不能把没有引用的模块提前塞进生产 `assets/`**（会造成"文件在跑但没人引"的第二套源风险）。

| 阶段 | 位置 | 允许写的人 | 规则 |
| --- | --- | --- | --- |
| **开发期** | `qunxiong-main-ui.design/preview/module-split/b1-staging/*.js` | B1-A…B1-E 各自只写自己那几个 | 生产 `assets/` **零新增**。staging 里的模块用 `node -e "require('./preview/module-split/b1-staging/qx-params.js')"` 单独加载自测 |
| **接入期** | `qunxiong-main-ui.design/assets/core/*.js` | **仅 B1-E** | B1-E 把 staging 文件**复制**进 `assets/core/`（同批次内 `Copy-Item` + 校验哈希），**同时**加 `<script src>`，**同一提交内完成**；不允许出现"已复制但未加 script"或"已加 script 但文件不在" |
| **禁动** | `preview/dynamic-map/**`、`preview/dynamic-map-labels/**` | — | 属地图 / B 会话 |

### 7.1.6 关于 `game-shell.html` 的自相矛盾修正

初版同时写了「B1 不碰 `game-shell.html`」和「任务 E 要加 `<script>`」，二者冲突。现明确：

- **B1-A…B1-D 完全不碰 `game-shell.html`**（也完全不碰 `assets/**`）。
- **只有 B1-E 会改 `game-shell.html`，且改动仅限一件事**：在现有 `<script src="../assets/qx-core.js">`（现 L423）**之前**插入 6 行 `<script src="../assets/core/qx-*.js">`。**HTML 结构、CSS、内联脚本、92 个 id、27 个事件绑定一律不动。**
- 因此准确表述是：**「B1 不做壳层拆分」≠「B1 不碰这个文件」**；B1 对该文件的改动是**加 6 行 script 标签**，可逐行 diff 验证。

### 7.1.7 B1 任务单（可派发）

| 任务 | 独占写（staging + 测试） | 交付 | 退出条件 |
| --- | --- | --- | --- |
| **B1-A 参数 + 工具** | `qunxiong-main-ui.design/preview/module-split/b1-staging/qx-params.js`、`qx-util.js`、`tests/test-qx-split-params.js` | C1、C5 逐字搬运（源哈希须对上） | 新测试绿；**`require` 该文件单独可加载**（不预置全局、无需手动排序）；与基线 `QX.PARAMS` 用 **深值/序列化等价**比对（**不得用 `===` 跨实现比较**，见 §7.1.1 第 3 条） |
| **B1-B 领土** | `.../qx-territory.js`、`tests/test-qx-split-territory.js` | C2 逐字搬运（**`TERRITORY_FEATURE_FLAGS` 归此**） | 新测试绿；`test-qx-territory` 基线 146 全绿（**用例零删除**） |
| **B1-C 事件契约** | `.../qx-events.js`、`tests/test-qx-split-events.js` | C4 逐字搬运（`AI_ACTIONS` **不搬**，归 B1-E） | 新测试绿；`test-qx-event-contract` 基线 96 全绿（**用例零删除**） |
| **B1-D 存档迁移 + 存读档** | `.../qx-save.js`、`tests/test-qx-split-save.js` | C3 + C14 逐字搬运（含 `SAVE_KEYS`）；`factory(P, U, T)` 第三参 `T` = territory（C3 依赖 `buildInitialTerritory`/`validateTerritory`/`withInitialTerritory`） | 新测试绿；**`require` 该文件单独可加载**（loader 自 require territory）；3 个 `tests/fixtures/save-v1-*.json` 迁移用例全绿（**fixture 字节不得改**） |
| **B1-E 结算 + 装配/集成**（唯一改生产） | `.../qx-settle.js`、`qunxiong-main-ui.design/assets/qx-core.js`、`pages/game-shell.html`（仅 6 行 script）、`assets/core/**`、`qunxiong-main-ui.design/preview/module-split/b1-backup/**` | **两阶段**（见 §7.1.10 ④）：**E-2 先在 staging 做装配与等价证明，不接生产**；**E-3 生产接入须 Codex 单独放行**。搬运 C6–C13 + C15（`factory(P,U,T,E,V)`）；门面装配 C16，78 键名与取值语义不变、**不得新增公开键**，Node 分支自己 require 六模块，`module.exports` 保留；复制 staging → `assets/core/`；加 6 行 script；写快照 `MANIFEST.json` + `RESTORE.ps1` | §7.1.8 的 **E1–E6 全部成立**（含 E6 用既有公开 `QX.PARAMS ===` 判定，**不得为此加 `clone`**） |

**派发顺序（B1-A/B/C 已完成，B1-D 执行中）**：A/B/C 已于 2026-09-30 交付（Codex 复跑 54/54、120/120、90/90）。**B1-D 继续执行、不打断**；**B1-E 的前置未满足**（四份证据未收齐 + 未放行生产接入，见 §7.1.10 ④ E-1/E-3）。历史上 B1-A 与 B1-B、B1-C、B1-D 曾同时开工（互不重叠）；B1-D 依赖 B1-B 的 `QXTERR` 接口，按 B1-B 当日登记的签名注入。

### 7.1.8 行为不变的证明方式（E1–E6，替代"数字不变"）

**比对口径**：新旧实现是两套不同对象图，**一律用深值 / 序列化等价**，不用 `===` 比对象引用（§7.1.1 第 3 条）。下面凡写"逐字段比对"均指**规范化 JSON 后逐值比对**（键序无关、数值 `round1` 后比对）。

| # | 判据 | 做法 | 判不合格的条件 |
| --- | --- | --- | --- |
| **E1 门面键集等价** | 拆分前后各生成一份 `Object.keys(QX).sort()`，diff | 只证明**键集**，**不单独充分**（Codex 指出） | 键集有任何增减 |
| **E1b 门面参数深值等价** | `JSON.stringify(sortKeys(QX.PARAMS))` 拆分前后比对（含嵌套数组与对象） | 补上"新 params 与旧 PARAMS 是不同对象图"的缺口 | 深值任一处不等 |
| **E2 同种子行为序列等价** | 固定 `seed`，同一串动作/朝议选择/政策推进序列（如"处理全部朝议 → 募兵 → 派使者 → 推进政策 → 结算"连跑 8 季），**逐季** dump `{turn, seasonIdx, 四资源, 人口, territory.owner 全表, policyMods, rngState}`，拆分前后**规范化后逐值**比对 | **这才是主要证据** | 任一季任一字段不等 |
| **E3 存档等价** | ① `serialize(newGame)` **逐字节**比对；② 3 个 `save-v1-*.json` 经 `loadFrom`/`deserialize` 后 `serialize` 再比对；③ 同档同决策 3 季后 `serialize` 比对 | 覆盖迁移链与确定性 | 字节不等 |
| **E4 领土结果等价** | 对 `rid 1..32` 逐块比对 `ownerOf`；再做一组 `annexRegions`（秦吞楚晋郑蜀 + 琉球易主 + 飞地）后逐块比对；比对 `territory.log` 全条 | 覆盖唯一状态源 | 任一块 owner 不等或 log 不等 |
| **E5 用例完整性** | 基线 184/146/96/121/63 **零删除、零改写、零放宽**；新增用例**分计数**报告（`基线 184/184 + 新增 N/N`） | 防止"靠删测试变绿" | 有任何基线用例被删或被弱化 |
| **E6 新实现内部同实例**（唯一用 `===` 的地方，**不得为它新增公开 API**） | ① `QX.PARAMS === require('core/qx-params.js').PARAMS`（既有公开 API，必须 `true`）；② 闭包内绑定（`clone` 等未公开的工具）用**加载缓存 / 源码注入绑定**证明同源；③ 无法从引用证明的用**确定性行为**兜底（同 seed `nextRand` 64 序列、`eventContract()` 深值一致） | 证明拆分后**没有第二份参数/工具对象** | ① 为 `false`（说明门面做了拷贝或多实例）；或**为了让 ① 通过而把 `clone` 等加进门面**（= 改了公开 API，直接判不合格） |

> 说明：`qx-map.js`（动态归属）在本批**不改动**，因此 L1 地图 121 与 L2 63 只作为**回归闸门**存在，不参与 E1–E6 的等价证明。

### 7.1.9 事件总线与批次 3：暂不实施（Codex 要求降级）

- **本轮不引入事件总线**。`qx-shell-bus.js` 从 B1/B2 的前置条件中**移除**。
- 现有 `qx-ui.js:52-59` 的 `safe(name)` **晚绑定**（`typeof window[name] === "function" ? window[name] : null`）已能承载壳 ⇄ UI 的双向调用，**先评估是否够用**，不够再另立项。
- **批次 3（拆壳）本轮不实施、不排期**。§7 的批次 3 内容保留为「未来可选」，**不作为当前交付**。

### 批次 2（第一批完成后）· 拆 `qx-ui.js` → `assets/ui/`

**依赖就绪判定**：批次 1 已完成**生产接入**（E 的 E3 阶段放行）且 §7.1.8 的 E1–E6 全部成立。**前置额外要求**：`QXUI.renderPanel` 的分发表归属已定（单一文件），`safe()` 晚绑定**保持原样**（本轮不引入事件总线）。

| 任务 | 独占写 | 备注 |
| --- | --- | --- |
| B2-A `qx-ui-shared.js` + `qx-ui-boot.js` | `assets/ui/**`（U0/U1/U2） | 含 `LS` 内存退化（`__qx_probe__` 探测，制度 §8.3 引用过） |
| B2-B `qx-ui-panels-a.js` | `assets/ui/qx-ui-panels-a.js`（U3） | |
| B2-C `qx-ui-panels-b.js` | `assets/ui/qx-ui-panels-b.js`（U4） | |
| B2-D `qx-ui-report.js` | `assets/ui/qx-ui-report.js`（U5） | |
| B2-E `qx-ui-actions.js` | `assets/ui/qx-ui-actions.js`（U6） | 玩家动作入口，**测试最敏感** |
| B2-F 集成 | `assets/qx-ui.js`、`pages/game-shell.html` | `QXUI` 门面键名不变（`boot` `renderAll` `viewXxx` `doXxx` `enrichLeft` …） |

**并行上限**：A–E 可并行（各写各的新文件），F 最后。**回归判定按 §7 通用规则第 4 条**（基线用例零删除 + E1–E6 等价证明 + 新增分计数），另建议加跑 `node qa/demo-acceptance/run.mjs`（L3，20 用例，同样零删除）。

### 批次 3 · 拆壳（本轮**不实施、不排期**，仅存档备查）

> ⚠ Codex 评审结论：**批次 3 当前不派发**；事件总线也**不是必需项**。以下内容保留为「未来可选方案」，**不作为当前交付**，不占用任何会话。
> 若将来重启，前置条件是：先**单独评估现有 `safe()` 晚绑定是否够用**；只有评估结论是"不够"时，才引入 `qx-shell-bus.js`，并作为独立任务验收。

**（存档）前置候选**：B3-0 事件总线 —— 仅在 `safe()` 评估不通过时才做。

### 7.1.10 已观察契约对齐（2026-10-01 · B1-A/B/C 已交付后的实测修正）

**状态**：B1-A / B1-B / B1-C **已交付 staging + 自测**（Codex 独立复跑 **54/54、120/120、90/90 均 exit 0**）；**B1-D 仍在执行**。**本轮不是整批集成通过。**

#### ① 本节修正的 5 处真实遗漏

| # | 遗漏 | 修正 | 落点 |
| --- | --- | --- | --- |
| 1 | **段哈希算法描述错误** —— 正文写「UTF-8、按行切片、行尾统一 `\n`」 | 实测为 **CRLF 连接 + 末尾追加一个 CRLF**：`sha256( utf8("\r\n".join(lines[a-1:b]) + "\r\n") )`。**7 段数值在 CRLF 下全部与 §7.1.4 一致**（A/B/C 三方独立复算一致），故**只作废连接符描述，数值保留** | §7.1.4 |
| 2 | **C2 漏 `findNation`** | C2 实际调用 C6 源的 `findNation`（L939–942）。**已批准** B1-B 做**私有逐字副本、不导出**（断 C2↔C6 环）；来源 sha256 `4630b21a…`。**并立硬规则：只有无状态纯 helper 可复制；有状态函数一律禁止复制** | §7.1.2「已观察依赖修正」 |
| 3 | **C4 漏 `clone`** | C4 的 `eventContract()` 需要 `U.clone`；`eventContract` 由 **`QXEVT` 唯一产出**（原 C16 L2005 的包装不再保留第二份实现） | §7.1.2 / §7.1.3 签名表 |
| 4 | **C4 范围写错** | 实际搬运 **L601–897**（`L899–904`=旗标→B、`L906–917`=`AI_ACTIONS`→E）。补范围哈希 `b52501af…`；实测 L601–897 内 `grep TERRITORY_FEATURE_FLAGS` / `grep AI_ACTIONS` = **0 / 0** | §7.1.2「C4 范围哈希」 |
| 5 | **E6 要求原 `QX` 没有的公开键** | 原 78 键**不含** `clone`/`has`/`round1`/`clamp`/`max0`/`nextRand`/`pick`（也含 `SAVE_VERSION_RE`/`PLAYER_INDEX`）。**禁止为做 E6 而新增公开 `clone`**；改用「既有公开 `QX.PARAMS ===` + 加载缓存/源码注入绑定 + 确定性行为证明」 | §7.1.1 第 2 条 / §7.1.8 E6 |

#### ② 两条基线数字更正（本轮实跑）

| 测试 | 本文此前写的基线 | **实测基线** | 说明 |
| --- | --- | --- | --- |
| `node tests/test-qx-map.js` | 59 | **121** | 该文件 11:07 被地图会话扩充（27,330 B），59 是旧值 |
| `node tests/test-qx-core.js` | 184 | **184** ✅ | 未变 |
| `node tests/test-qx-territory.js` | 146 | **146** ✅ | 未变 |
| `node tests/test-qx-event-contract.js` | 96 | **96** ✅ | 未变 |
| `node verify/qx-gameplay-verify.mjs` | 63 | 63（未重跑） | L2 未在本轮重跑 |

合计 L1 基线 **547**（184+146+96+121）。B1-C 报告「基线 96/96 + 新增 90/90」是**分计数**的正确范例，予以采纳为 §7 通用规则第 4 条的执行口径。

#### ③ staging 实际路径（与本文此前写法不同）

实际交付在 **`qunxiong-main-ui.design/preview/module-split/b1-staging/`**，**不是项目根 `preview/`**。本轮已把全文路径改正。B1-E 的快照目录同理：`qunxiong-main-ui.design/preview/module-split/b1-backup/`。

#### ④ E 阶段（装配/集成）的前置约束 — **当前不生产接入**

| # | 约束 |
| --- | --- |
| **E-1** | **B1-D 未交付前不得开工 E**。A/B/C/D **四份证据收齐**（各自 `qa/*/REPORT.md` + 测试输出 + 范围哈希）才排 E。**本轮不打断 D。** |
| **E-2** | **E 先做 staging 装配，不接生产**：在 `b1-staging/` 内先做「六模块 + 临时门面」的装配自测（E1b/E2/E3/E4/E6 的**等价证明**在此阶段完成），**不动** `assets/**` 与 `pages/game-shell.html`。 |
| **E-3** | **生产接入（复制到 `assets/core/` + 加 6 行 `<script src>` + 改 `qx-core.js`）是 E 的第二阶段**，需 Codex 在看到 E2 阶段的等价证明后**单独放行**。当前**不生产接入**。 |
| **E-4** | E-2 的临时门面必须使用与生产门面**同一份装配代码路径**，只允许"是否 require 六个模块"这一处差异由 loader 分支承担；否则 E2 的结论不能迁移到 E3。 |
| **E-5** | **不得为通过 E6 而扩充公开 API**（见 §7.1.1）。装配只允许把各模块**既有**导出重新挂到 C16 的 78 个键上。 |

#### ⑤ 两份 `_AGENT_SYNC.md` 的归属核查（**只读，未移动、未删除、未修改**）

| 文件 | 规模 | 内容 | 谁在读 | 判定 |
| --- | --- | --- | --- | --- |
| **`qunxiong/_AGENT_SYNC.md`**（根） | 342,029 B / **2,338 行** / mtime 10-01 00:11 | 全项目各会话登记（含 B1 全部 5 个会话、制度会话、治理会话） | **根 `AGENTS.md:3` 明确指定**；制度 §3 步骤 3 亦指向它 | **项目级唯一权威协作登记**。任何新会话必须登记在此 |
| **`qunxiong-main-ui.design/_AGENT_SYNC.md`** | 10,304 B / 119 行 / mtime 09-30 23:59 | 10 个 `### MAP_*` 段（`MAP_HEAVY_INK_INTERIOR_COMMANDERIES` / `MAP_COMMANDERY_READABILITY_WAVE_RHYTHM` / `MAP_INTERIOR_MOUNTAIN_ASSET` / `MAP_REAL_ZOOM_IMPLEMENTATION` / `MAP_ZOOM_COUNTRY_IDENTITY_EVIDENCE` / `MAP_GLYPH_TERRAIN_PIXEL_PROOF` / `MAP_GLYPH_PROOF_FINAL_RECONCILE` / `MAP_GLYPH_RESIDUAL_VISUAL_FIX` / `MAP_CURRENT_COMPOSITION_REVIEW` / `MAP_JUN_LABEL_READABILITY`） | **无 `AGENTS.md` 指向它**；仅被 B1-C 的 `verify-scope.js` / `REPORT.md` 当作「另有一份」的证据引用 | **地图/审美线的局部登记**，仍在活跃追加 |

**风险（只读发现，不自行处置）**：在 `qunxiong-main-ui.design/` 下工作的会话**离 B 更近**，可能只读 B 而**漏读根 A** → 登记分裂、独占范围冲突不被发现。实测 B **通篇没有提到根目录那份**。

**建议（交 Codex 决定，本会话不改他人文件）**：
1. **不移动、不删除、不合并**（B 仍在活跃写入，合并会破坏在途记录）；
2. 由**地图线会话或 file-governance** 在 **B 的顶部加一行指针**：`本文件是地图/审美线的局部登记；项目级协作登记与独占范围以项目根 _AGENT_SYNC.md 为准`；
3. `FILE_INDEX.md` 补两行归属，说明「哪份何作用」；
4. 长期再评估是否把 B 的内容并入 A 末段或迁入 `_archive/`（**需排期，不在本轮**）。
| B3-5 集成（薄壳 ≤400 行） | `pages/game-shell.html`、`assets/qx-shell-boot.js` |

**批次 3 的额外断言**（必须新增，因为静默失效风险最高）：
- `QXUI` 与 `QXMAP` **必存在**（对应 §4.4 的时序坑）；
- 92 个 markup id 与 46 个 `$("#id")` 触点全部可解析（新增一个纯静态契约测试 `tests/test-qx-shell-contract.js`，断言 id 集合与 `game-shell.html` 一致）；
- `verify` 的 M2/M4/M5b/M5c 全绿（地图链路是壳层最易破坏的部分）。

### 批次 4 · 文档与索引同步（随各批完成即时做，不单列批次）

| 任务 | 独占写 |
| --- | --- |
| B4-1 归属更新 | `FILE_INDEX.md`（新增 `assets/core/**` 一节 + 逐文件归属）、`README.md`（技术段加"模块清单"小节） |
| B4-2 制度回写 | `docs/PROJECT_MANAGEMENT_SYSTEM.md` §12 补"首批实测：`qx-core.js` 2041 行拆成 6 模块，E1–E6 成立、基线用例零删除、新增 N/N"（**不写"548 零变化"**） |

> **归 `file-governance` 会话**（Codex 只提清单，不代写），与制度 §9.3 的写权限边界一致。

---

## 8. 风险登记（每条都给了「触发条件 → 症状 → 修法 → 回归」）

| # | 风险 | 触发条件 | 症状 | 修法 | 回归 |
| --- | --- | --- | --- | --- | --- |
| R1 | 跨脚本 `let`/`const` 可见性被改 | 拆分时把壳层 `let` 改 `var` 或挂 `window` | `enrichLeftCurrent` 行为漂移；`qx-map.js` 静默失效 | 拆分只做**平移**，不动 `let/const`；确需改动单独立项 | E1–E6（B1 不含壳层）+ 未来的 `test-qx-shell-contract.js` |
| R2 | `boot()` 时序 | mask 变同步就绪 / `boot()` 调用点提前 | `[game-shell] QXUI 未加载`，页面半残 | 保留 `complete`+`onload` 双触发与 50ms 轮询，或改显式初始化序列 | 新增断言：`QXUI` 必存在 |
| R3 | 双向环被放大 | 壳层 `openPanel` 与 `QXUI.renderPanel` 分居两文件 | 加载期 `undefined` 调用 | **B1 不涉及**；批次 3 暂不实施，先评估 `safe()` 晚绑定是否够用 | 不适用（批次 3 未派发） |
| R4 | 门面键集漂移 | 装配时漏键/改名 | `tests/*` 或 `verify` 直接失败 | **E1 只是必要条件**，主证据是 E1b + E2 + E3 + E4；E6 兜住"多实例" | E1 + E1b + E2 + E3 + E4 + E6 |
| R5 | TDZ | 新模块内 `const` 先用后声明 | `ReferenceError` | 新模块统一 `var`（或声明前置） | E1 + 基线 L1 |
| R6 | 加载顺序错 | 6 个新 script 插错位置（例如插到 `qx-map-data.js` 之前） | 依赖未定义 / 白屏 | §7.1.3 R-3 已写死插入位置（现 L423 之前） | E1 + 基线 L1/L2 |
| R7 | 快照不可还原 | 快照 `RESTORE` 命令依赖 CWD | 真要回滚时失败 | 照抄 `RESTORE.ps1` 四条规范 | dry-run 必过 |
| R8 | 并行踩踏 | 两个会话同时改 `qx-core.js` / `game-shell.html` | 合并冲突 / 静默覆盖 | **B1-E 独占门面与页面**；租约 + `_AGENT_SYNC` 登记 | 制度 §3 步骤 3 |
| R9 | 顺手"修 bug" | 拆着拆着改了数值或行为 | E1b/E2/E3/E4 任一不等 | 任何行为变更单独立项；搬运必须对上**源哈希** | **E1b/E2/E3/E4 + §7.1.4 段哈希** |
| R10 | 生成物被拆 | 有人去拆 `qx-map-data.js` | 下次生成丢失 | §6 禁令 + 资产台账登记 | 基线 `test-qx-map` 121 |
| **R11** | **staging 泄漏进生产** | B1-A…D 提前把模块塞进 `assets/core/` 却没加 `script` | 生产目录出现无人引用的"第二套源" | §7.1.5：开发期只在 `qunxiong-main-ui.design/preview/module-split/b1-staging/**`，接入只由 B1-E 同批次完成 | 集成后 `rg` 检查：每个 `assets/core/*.js` 都有对应 `<script src>` |
| **R12** | **搬运被改写** | 逐字搬运时"顺手优化"（改 `var`、改判断、调顺序） | 段哈希对不上，行为可能已变 | §7.1.4 段哈希 + 集成时重算比对 | 段哈希一致 + E1b/E2/E3/E4 |

---

## 9. 本方案未做的事（明确交回 Codex/用户）

- **未实施任何拆分**（只读盘点 + 规划 + 本轮契约修订）。
- **未改** `qx-core.js` / `qx-ui.js` / `qx-map.js` / `game-shell.html` / `assets/**` / `tests/**` / `verify/**`；**未创建** `assets/core/**`、**未创建** `qunxiong-main-ui.design/preview/module-split/**`。
- **未动** `README.md` / `FILE_INDEX.md` / `AGENTS.md`（属 file-governance 会话）；索引待办见批次 4。
- **事件总线不引入**；**批次 3 本轮不实施、不排期**（见 §7.1.9）。现有 `safe()` 晚绑定先评估。
- **未定**：是否把 `map-mask.js` / `map-borders.js` 迁到 `assets/core/`（**建议不动**，属旧链产物，见 §6）；是否推进批次 2。
- **需用户/Codex 裁决**：`leftRid` 词法坑、boot 时序——两者均**不在 B1 范围内**（B1 不碰壳层逻辑），需单独立项。

---

**完成标记**：`MODULE_SPLIT_PLAN_READY`（规划稿）→ 本轮修订 `MODULE_SPLIT_PLAN_CONTRACT_FIX_20260930`（B1 契约可派发；实施由 Codex 另行派发独占会话）