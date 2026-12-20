# 2026-10-17 当前模块地图（MODULAR_PARALLEL）

本节优先于下方保留的历史说明。唯一入口仍是 `qunxiong-main-ui.design/pages/game-shell.html`；后续按 [模块协作边界](PARALLEL_MODULE_WORKFLOW.md) 分配写入范围。

| 正式assets文件 | 当前行数 | 字节数 |
| --- | ---: | ---: |
| `qx-params.js` | 273 | 16305 |
| `qx-util.js` | 46 | 2209 |
| `qx-territory.js` | 390 | 23526 |
| `qx-events.js` | 352 | 21981 |
| `qx-save.js` | 171 | 10037 |
| `qx-economy.js` | 35 | 1853 |
| `qx-ai.js` | 102 | 5581 |
| `qx-settle.js` | 678 | 32591 |
| `qx-turnflow.js` | 400 | 20087 |
| `qx-core.js` | 145 | 6915 |
| `qx-ui-governance.js` | 226 | 14052 |
| `qx-ui-foreign-military.js` | 138 | 9614 |
| `qx-ui-reports.js` | 164 | 10569 |
| `qx-ui.js` | 523 | 26118 |

## 装配与行为契约

- 规则经典脚本加载序为 params→util→territory→events→save→economy→ai→settle→turnflow→core；CommonJS也由各loader显式require同级依赖。QX71键、SETTLE26键均保持原顺序与同引用转发。
- economy只计算基础收支；playerEconomy仍在settle聚合人口、政策与豪绅修正。ai依赖economy，不反向依赖settle，避免环。
- UI三个工厂全局为QXUIGovernance、QXUIForeignMilitary、QXUIReports；由qx-ui显式注入QX与原格式化helper。15个迁移方法直接装配回原对象，this调用方式不变，保留全部41键/37方法/4字段。
- 原始HTML、所有旧script相对顺序、样式、地图及图片保持；只新增5条script标签。boot握手仍由shell/14-bootstrap与15-startup-ready完成。
- 基线与逐函数迁移行号/SHA证据：`../qunxiong-main-ui.design/preview/modular-parallel-20261017/{ui,rules}/MIGRATION.json`。完整等价/扫描门禁与限制见同目录REPORT。

## 当前串行写入区

玩家行动/政策共享qx-settle，启动/点击/存档共享qx-ui；这些宿主不能被两个任务同时编辑。独立模块修改通过现有接口集成，不新增QX公开键。

---

# 以下为本轮之前的结构与验收历史

旧行号、7模块/946行UI等数字仅供追溯，不代表当前文件。

# 《群雄》代码模块地图

> 会话：opencode · 2026-10-17 · **只读梳理**，生产 `assets/**` 与 `pages/**` **零改动**。
> 口径：每条结论挂 `文件:行号` 或实测值；无法挂证据的标「未验证」。
> 本文只描述**当前真实结构**，不描述计划。计划类内容在 `docs/MODULE_SPLIT_PLAN_20260930.md`。
> 冲突时以 `docs/GAMEPLAY_DECISIONS.md`（已定规则）> `docs/GAMEPLAY_STATE_SCHEMA.md`（状态契约）为准。

---

## 0. 一句话

规则层已拆成 **7 模块 + 1 纯装配门面**并**已接入生产**（2026-10-17 起 7 个）：**进行逻辑层已独立为 `qx-turnflow.js`**；显示层分 4 个子层。三处历史待办已于 2026-10-17 全部完成，见 §6。

---

## 1. 三层总图

```
┌─ C 显示层 ────────────────────────────────────────────┐
│ game-shell.html 骨架(421行/60个script+link标签)         │
│ ui-visual-20261005/scripts 外壳行为(26个,24个被引用)   │
│ qx-ui.js 规则→DOM(946行) · qx-map.js 归属渲染(567行)   │
│ 23 个 CSS + ui-unified.css + ui-unified-frame.svg      │
└───────────────┬────────────────────────────────────────┘
                │ 只读调用 QX.xxx(state) → 拿新 state
┌───────────────▼────────────────────────────────────────┐
│ qx-core.js  纯装配门面 · 71 键 · 零业务 · 141 行          │
└───────────────┬────────────────────────────────────────┘
                │
┌─ B 进行逻辑层 ── ✅ 已独立为 qx-turnflow.js ─────────┐
│ qx-turnflow.js (401行/5导出)                          │
│ settleTurn · enterNextSeason · previewEconomy         │
└───────────────┬────────────────────────────────────────┘
                │
┌─ A 游戏逻辑层（规则与状态 · 零 DOM）───────────────────┐
│ params · util · territory · events · save · settle     │
└────────────────────────────────────────────────────────┘
```

**依赖单向**：规则层零 DOM 引用 —— `qx-settle.js:37` 明文「依赖解包：只从形参取，不读 window / globalThis（§7.1.3 R-3）」。
显示层不回写规则状态。
**归属唯一真相源**是 `QX.ownerOf` —— `qx-map.js:3-4` 自声明「归属的唯一真相源是 `QX.ownerOf(state, rid)` / `state.territory.owner`。本文件**不保存任何归属状态**」。

---

## 2. A 层 · 游戏逻辑（7 模块 + 1 门面）

| 模块 | 行 | 导出键 | 职责 | 关键锚点 |
|---|---:|---:|---|---|
| `qx-params.js` | 273 | 10 | **纯常量**：32 国 `NATION_SEED`、四资源 `RES_KEYS`、存档版本 `VERSION` | `VERSION="qx-core/2"` L20 · `SEASONS` L22 · `RES_KEYS` L23 · `PARAMS` L30 · `NATION_SEED` L224 · `PLAYER_RID=17`（秦）L258 |
| `qx-util.js` | 46 | 7 | **纯算术**：`round1/clamp/max0` + 确定性 `nextRand`（xorshift，**非** `Math.random`） | L19–34（`clone/has/round1/clamp/max0/nextRand/pick`） |
| `qx-territory.js` | 390 | 26 | **归属唯一真相源**。写操作全走 `clone(state)` 返回新对象 | `ownerOf` L115 · `regionOwnerMap` L127 · `nationRegions` L133 · `isExtinct` L148 · `validateTerritory` L221 · `setRegionOwner` L275 · `annexRegions` L303 · `withInitialTerritory` L350 · key 只收正整数 L92 |
| `qx-events.js` | 352 | 6 | **事件 schema 契约 + 校验**，不触发事件 | `EVENT_CONTRACT` L51 · `normalizeEventDef` L86 · `validateEventDef` L167 · `optionToRuntimeEff` L308 · `eventToRuntime` L328 |
| `qx-save.js` | 171 | 11 | **存档信封 + 版本迁移** | `KNOWN_SAVE_VERSIONS=["qx-core/1","qx-core/2"]` L82 · `migrateState` L95 · `deserialize` L106 · `serialize` L129 · `saveTo` L138 · `loadFrom` L143 |
| `qx-settle.js` | **769** | 26 | **规则计算**（C6–C12 + AI + `canSettle`/`checkGameOver`） | `newGame` L164 · `canSettle` L609 · `checkGameOver` L594 |
| `qx-turnflow.js` | **401** | 5 | **进行逻辑**（2026-10-17 新拆出，见 §3.0） | `settleTurn` · `enterNextSeason` · `previewEconomy` · `flow` · `yearLabel` |
| `qx-core.js` | 141 | 71 | **纯装配门面，零业务** | 守卫主体 L49–52（缺任一模块 → `console.error` + `return null`，loader **不挂 QX**；注释在 L41） · `TERRITORY` 门面自建三字段 L73–77 |

**门面纪律**：`E-5 不新增任何公开键`。`clone/has/round1/clamp/max0/nextRand/pick/SAVE_VERSION_RE/PLAYER_INDEX/findNation` 一律不外露。
`TERRITORY` 聚合对象是门面**自建**的三字段（`SEA_RID`/`REGION_COUNT`/`FEATURE_FLAGS`），不是 `qx-territory.js` 的导出。

**生产接入状态**：6 模块 + 门面**已接入生产**，`game-shell.html:361-367` 按固定顺序加载
（`qx-params → qx-util → qx-territory → qx-events → qx-save → qx-settle → qx-core`）。
`assets/qx-core.js` 现为门面本体（6,618 B / 141 行），**不再是**历史 108,965 B 单体。

---

## 3. B 层 · 进行逻辑（2026-10-17 已独立为 `qx-turnflow.js`；下方行号是**拆分前** `qx-settle.js` 的原始位置，仅作历史参照）

### 3.1 状态机（只有两态）

| 位置 | 赋值 | 含义 |
|---|---|---|
| `qx-settle.js:192` | `phase: "season"` | 新局进入季内 |
| `qx-settle.js:955` | `s.phase = "report"` | 季末结算完成，等玩家看季报 |
| `qx-settle.js:1021` | `s.phase = "season"` | 季初复位 |

`qx-ui.js:104` 据此决定启动落哪个面板：`gameOver` 或 `phase==="report"` → `settle` 面板；否则有待决朝议 → `court`。

### 3.2 推进主流程 `flow.advance`（`qx-settle.js:1064-1071`）

```
settleTurn(state)
  ├─ !r.ok        → 直接返回，★失败结算不覆盖自动档（:1066）
  ├─ r.state.gameOver → 停（:1067）
  └─ 否则 → enterNextSeason(r.state) → saveTo(storage, s, "auto")（:1068-1069）
```

### 3.3 双门闸

- `canSettle` L609 — 结算准入，返 `{ok, reasons[]}`
- `checkGameOver` L594 — 终局判定
- `settleTurn` 第一步即闸：`if (!gate.ok) return {ok:false, error:gate.reasons.join("；"), ...}` L730–731
- 另有一道：`if (state.phase !== "season") return {ok:false, error:"本季已结算"}` L732

### 3.4 `settleTurn`（L729–960，**323 行，全项目最长函数**）6 段流水线

| 段 | 行 | 要点 |
|---|---|---|
| 1a 32 国按**季初快照**选行动 | 742–748 | 只选不执行 → **消除先手顺序偏差** |
| 1b 统一执行已存选择 | 749–760 | 执行期再验全成本，不可行则退合法替代（`aiFallbackChain` L634 / `firstAffordable` L645） |
| 2 边境冲突 | 762–809 | L805 原文自证：**抽象演示事件，不涉及地图疆界变动** |
| 3 经济入库 | 811–856 | 银/粮拆到「基数·季节倍率·豪绅·政策」四行 |
| 4–5 声望 / 风险 / 朝议生成 / 季报 | – | `makeDeliberation` L961 · `risksOf` L969 · `yearLabel` L991 |
| 6 `enterNextSeason` | 997–1029 | 见 §3.5 |

### 3.5 `enterNextSeason`（L997–1029）季初 6 件事

1. `turn+1` / `seasonIdx` 循环 / `seasonIdx===0` 时 `yearIdx+1`（L1001-1003）
2. AP 重置为 `PARAMS.apPerSeason`（L1004）
3. **`pendingPolicies` → `activePolicies`，本季开始生效**（L1006-1017）
4. `pendingPolicyDiscussion = null` + `seasonLog` 清空（L1018-1019）
5. `openRes` 重取（L1020）
6. **强制保证本季至少一项必须回应的朝议**（L1024-1027）

### 3.6 确定性契约

- RNG 走 `state.rngState`，**不碰 `Math.random`**：`qx-settle.js:735-736`
- 函数注释自证：`qx-settle.js:728`「季末结算（纯函数：同档同决策结果必相同）」
- 纯函数返回形态：全部 `clone(state)` 后返回 `{ok, state}`，**无外部可变状态**

### 3.7 AI（规则型，无学习）

`aiAffordable` L625 · `aiFallbackChain` L634 · `firstAffordable` L645 · `aiChoose` L652 · `applyAiAction` L672
`AI_ACTIONS` 表 L49–59（`trade/idle/cutArmy/beggar` 等）。
AI 也走季初快照（L746）→ 与玩家同口径，无先手偏差。

### 3.8 其余进行逻辑函数（`qx-settle.js` 真实行号）

| 函数 | 行 | 用途 |
|---|---:|---|
| `previewAction` | L391 | 行动预览（不落状态） |
| `queueAction` | L448 | 行动入队并执行 |
| `pendingDeliberations` | L525 | 待决朝议 |
| `resolveDeliberation` | L528 | 解决单条朝议 |
| `checkGameOver` | L594 | 终局判定 |
| `canSettle` | L609 | 结算准入门闸 |
| `discussionOf` | L245 | 某政策的朝议 |
| `proposePolicy` | L270 | 提出政策 |
| `enactPolicy` | L288 | 确认推行 |
| `deferPolicy` | L320 | 搁置 |
| `policyMods` | L326 | 政策效果汇总 |
| `computeEconomy` | L348 | 通用经济（秦与他国共用） |
| `playerEconomy` | L367 | 玩家经济 |
| `previewEconomy` | L1032 | 结算前收支预览 |
| `estimate` | L692 | 情报估计（只给粗粒度区间/分类，不泄露内部精确状态） |
| `yearLabel` | L991 | 年号文案 |

---

## 4. C 层 · 显示（4 个子层）

### C-1 静态骨架 `pages/game-shell.html`（421 行 / 27,307 B / **60 个真实 script+link 标签**）

| 行 | 区块 | 主锚点 |
|---|---|---|
| L129 | 顶栏（纯数据） | `era` L132 · `res` L139（6 个显示位） |
| L168 | 左明细栏（窄/宽两态） | `leftPanel` L169 · `leftMini` L171 · `leftScroll` L193 |
| L273 | 中地图 | `mapPane` L274 · `qxMapError` L276 · `mapZoom` L277 |
| L309 | 右三消息框 | `msgCourt` L311 · `msgBorder` L315 · `msgPalace` L319 |
| L324 | 底导航（10 入口） | `navbar` L325 · `navItems` L326 |
| L340 | 弹窗 | `modal` L340 · `mSub` L343 · `mBody` L344 |
| L353 | toast | `toasts` L353 |

另有 `tip` L293 · `detail` L295 · `app` L127（`data-viewport-mode="app-shell"`）。

### C-2 外壳行为 `assets/ui-visual-20261005/scripts/`（26 个脚本，**24 个被真实标签引用**）

- **`shell/` 15 个**，按序 `01-shell-core.js` → `15-startup-ready.js`
  - **唯一启动握手 = `shell/14-bootstrap.js`**：四条件（mask 成功 ∧ 依赖解析 ∧ `QXUI.boot` ∧ `QXMAP.init` 齐备）才**一次**初始化导航/消息/QXUI/地图（L2、L17、L24、L31）
  - **`QXMAP.init(...)` 的实际调用在 `shell/14-bootstrap.js:88`**
- **`layers/` 6 个**：`wash-v2` · `wash-b2-overlay.landonly` · `terrain-decor.data` · `terrain-decor-layer` · `sea_waves_asset` · `composition-adapter`
- **`ocean/` 1 个**：`qx-ocean-ochre.js`
- **`v5/` 2 个**：`tier-sync.js` · `msg-entry.js`；**`v6/` 1 个**：`preview-v6.js`

导航元数据在 `shell/03-navbar-config-init.js`：`NAV_ITEMS` L11（10 项：大朝会/官员/国政/探报/邦交/军备/军务/关市/新政/季末结算）+ `PANEL_TITLES` L23 + `initNavbar()` L30。
**徽章由 qx-ui 画** —— 该文件 L46 显式委托 `QXUI.decorateNavbar`。

### C-3 规则 → DOM `qx-ui.js`（946 行 / 54,121 B）

| 位置 | 内容 |
|---|---|
| L92–109 | `boot`：auto 档 → manual 档 → `QX.flow.newGame` 三级回退 |
| L118–130 | `renderAll`：`renderTop` → `decorateNavbar` → `renderPanel` → `enrichLeftCurrent` → **`QXMAP.render(this.state)` L128** |
| L124–126 | 注释自证：归属签名缓存让「归属没变时是空操作」 |
| L131–162 | `renderTop`：6 显示位 + 危险/警告阈值表 L145（`silver[50,20] grain[60,25] troops[8,4] prestige[30,15]`） |
| L163–183 | `decorateNavbar`：3 类徽章（待决朝议/政策待决/季报待看） |
| L186–203 | `renderPanel`：**10 面板 switch** |
| L713 | `body.addEventListener("click", ...)` — **事件委托只绑一次**（`bodyBound` L89） |
| L865 / L932 | `syncLeft` 左栏接线 · `showTip` 情报行 |
| L13 | 存储降级：`localStorage` 不可用（隐私模式/file 例外）时退化为内存 |

12 视图函数真实行号（`qx-ui.js`）：

| 行 | 函数 | 面板 |
|---:|---|---|
| L217 | `viewCourt` | 大朝会（朝议） |
| L258 | `viewOfficials` | 官员 |
| L295 | `viewState` | 国政（主动行动 + 收支预览） |
| L354 | `viewIntel` | 探报（情报层级） |
| L378 | `viewDiplo` | 邦交 |
| L414 | `viewArmy` | 军备 |
| L445 | `viewWar` | 军务 |
| L483 | `viewTrade` | 关市 |
| L499 | `viewReform` | 新政（政策切片） |
| L562 | `viewSettle` | 季末结算面板 |
| L597 | `viewReport(rep)` | 季报（渲染 `settleTurn` 返回的 `report` 结构） |
| L689 | `viewGameOver` | 终局 |

`renderPanel`（L186–203）的 switch 只派发前 10 个；`viewReport` / `viewGameOver` 由季末结算路径单独调用，不在导航 switch 内。

### C-4 地图渲染

`qx-map.js`（567 行 / 27,227 B）：

| 行 | 内容 |
|---|---|
| L3–4 | 归属唯一真相源声明；不保存第二套 owners |
| L31 | `wash(pig)` — 印章/晕圈绘制 |
| L43 | `buildMask(cb)` — 掩膜构建 |
| L65–66 | `find` / `union` — **并查集** |
| L68 | `buildComponents` — 算同 owner 连通块 |
| L119 / L128 | `ownerMap(state)` / **`sigOf(om)`（归属签名缓存）** |
| L136 / L145 / L153 | `buildHome` / `pigFor` / `itemByKind` — 归属色与图元分类 |
| L168 / L188 | `drawGlyph` / `inkRect` — 字形与墨块绘制 |
| L197 | `render(state)` |
| L247 / L251 | `boxOf`（字框） / `hits(b)`（命中测试） |
| L486 | `clearanceAt(...)`（字形避让） |
| L506 / L512 | `fail` / `fallback` — **失败降级到静态原图并在 `#qxMapError` 显示原因** |
| L526 / L530 | `init(cb)` / `step()` — 分步初始化 |
| L543 | `loadImg(src, onok)` |
| L549 / L554 | `loadImg(D.terrain, …)` / `loadImg(D.atlas, …)` — atlas/mask 走 `QXMAP_DATA` 的 data: URI；**terrain 实为文件路径**（`../assets/qx-map-terrain.png`，只做 `<image href>` 不进 canvas——MAP_REF_IMPROVE_20261020 Phase A 勘误，旧文误称 terrain 亦为 data: URI） |
| L517 | 回退：`bg.setAttribute('href','../assets/无错.png')` |

配套：`qx-map-vector.js`（3,481 B）+ `qx-map-vector-data.js`（15,023,869 B，含 5 段 data:image）。
`qx-navkeys.js`（116 行）纯键盘模块，**已被 `game-shell.html:388` 引用**。

### C-5 样式

- `assets/qx-ui.css`（11,221 B）
- `ui-visual-20261005/styles/` 20 个 CSS（其中 14 个被标签引用）
- `ui-unified.css`（12,059 B）+ `ui-unified-frame.svg`（2,051,575 B，被 `ui-unified.css` 的 `border-image: url(...)` 引用）
- `ui-unified-controls.js`（555 B）
- 加载序：`game-shell.html` L100–L122（先 V3 分级层 L104，后 V6 覆盖层 L106–L112），L400–L405（shell 系列），L406（ui-unified，最后压）

---

## 5. 实测（2026-10-17 本机 Node 运行）

| 命令 | 拆分前（2026-10-17 上午） | **拆分后（当前）** |
|---|---|---|
| `node tests/test-qx-core.js` | 184 / 0 | **184 / 0** |
| `node tests/test-qx-territory.js` | 146 / 0 | **146 / 0** |
| `node tests/test-qx-event-contract.js` | 96 / 0 | **96 / 0** |
| `node tests/test-qx-map.js` | 120 / **1 失败** | **123 / 0** |
| 合计 | 546 / 547 | **549 / 549 全绿** |

**等价证明**（`preview/module-split-20261017/verify-equivalence.js`，沙箱 old/new 对照）：**25 / 25 全绿，EXIT=0**。
**语法闸**：三个 js + 页面内联 script 全部通过 `vm.Script`。
**⚠ 真实浏览器 `file://` 实测未跑成**（见 §6-A 的未完成项）。

复现：`Set-Location C:\Users\Administrator\Desktop\qunxiong; node tests\test-qx-core.js`（其余三个同理）。

---

> ⚠ 本节记录 **2026-10-17 已完成的三项**。**下个会话不要重复排查。**
> 证据目录：`preview/module-split-20261017/`（拆分）· `_archive/retired-assets-20261017/`（归档）

## 6-A. ① 拆出 `qx-turnflow.js` —— ✅ 已完成并接入生产

**会话** `MODULE_SPLIT_TURNFLOW_20261017`

| | 拆分前 | 拆分后 |
|---|---|---|
| `qx-settle.js` | 1116 行 / 28 导出 | **769 行 / 26 导出** |
| `qx-turnflow.js` | — | **401 行 / 5 导出**（新建） |
| 门面 `QX` | 71 键 | **71 键（键集与键序一字未改，E-5 保持）** |

搬走 5 个公开符号：`settleTurn` · `enterNextSeason` · `previewEconomy` · `flow` · `yearLabel`
（外加 2 个 C13 段内私有 helper `makeDeliberation` / `risksOf`）。

**⚠ 与本文 §3 初版建议不同（实测修正，勿沿用旧说法）**：`canSettle` 与 `checkGameOver` **留在 `qx-settle.js`**，
因为留在原地的 `resolveDeliberation`（C10 函数）内部调用 `checkGameOver`。二者是规则判定（资源归零 / 结算准入），不是推进流程。

`qx-settle.js` 因此**新增 3 个内部注入导出**：`buildSnapshot` · `snapshotRes`（被留在原地的 `newGame` 用）· `findNation`（被 `settleTurn` 的边境冲突段用）。
**这 3 个键不被门面转发**，不进 `QX` —— E-5 保持，由 `verify-equivalence.js` 的 E7g 断言守住。

**依赖方向（单向，无环）**：`QXPARAMS/QXUTIL/QXSAVE` + `QXSETTLE` → `QXTURN` → `QX`。
`qx-turnflow.js` 解包 14 个 `S` 侧成员（清单由 `check-deps.js` 交叉核对得出，一个不多一个不少）。

**script 加载序**（`game-shell.html:361-368`）：`qx-params → qx-util → qx-territory → qx-events → qx-save → **qx-settle → qx-turnflow** → qx-core`

**验收**：
- 等价证明 **25/25 全绿**（`verify-equivalence.js`，沙箱 old/new 对照）：门面键集与键序逐位相同 · 24 季长跑深值序列全等 · 自然对局含终局时点全等 · 含行动与政策序列全等 · 存档序列化全等（3 夹具 × 2 槽 + 同档 3 季，固定时钟）· 领土 6 步变更全等 · 门闸/预览/年号/终局全等 · 模块导出面核对
- 四组规则测试 **549/549 全绿**（部署后复跑）
- 语法闸（`vm.Script`）三个 js + 页面内联 script 全部通过
- **逐字搬运**：7 个片段逐一与原文逐字节相同

**还原**：`preview/module-split-20261017/RESTORE.ps1`（默认 dry-run；`-Apply` 回滚 3 个覆写 + 删 1 个新建）。

### ⚠ ① 的未完成项：真实浏览器 file:// 实测**未跑成**

- Edge headless 在本机**启动即退**（`--headless=new` 进程秒退，DevTools 端口不可达）
- 改用 Chrome 155 可启动、CDP attach 成功（13 ms），但卡在 `Page.navigate` 超时 —— 页面依赖 `cdn.jsdelivr.net` 的 Tailwind 与 `unpkg.com` 的 Lucide
- 脚本已写好：`preview/module-split-20261017/verify-browser.mjs`（21 项断言，含「5 个进行逻辑键的转发来源必须是 QXTURN」「3 个内部注入键不得泄漏到 QX」「真实跑通一季」）。**换网络环境或加离线模式即可跑**

## 6-B. ② `tests/test-qx-map.js` M11d 口径过时 —— ✅ 已修

`QXMAP.init` 早已迁到 `ui-visual-20261005/scripts/shell/14-bootstrap.js:88`，但断言仍扫 `game-shell.html`。

**改成 3 条**：
- M11d 改指 `14-bootstrap.js`
- M11d2 反向断言 `game-shell.html` 不再内联 `QXMAP.init`
- M11d3 断言 `game-shell.html` 确实引入了 `14-bootstrap.js`（否则初始化脚本根本不会加载）

**实测**：`test-qx-map.js` 从 120/1 变为 **123/0**；四组合计 **546/547 → 549/549**。
三条断言均经负向对照验证（`/QXMAP_ZZZZZ_NOT_EXIST/` 对同一文件返回 False，证明正则真在扫内容）。

## 6-C. ③ 3.8 MB 非运行时资产 —— ✅ 已可逆归档

**会话** `RETIRED_ASSETS_ARCHIVE_20261017`

**真孤儿为 0**（60 源两层扫描 + 块注释状态机逐行复核）。12 个文件、**3,803,188 B** 已移入 `_archive/retired-assets-20261017/`：

| 类别 | 文件 | 字节 |
|---|---|---:|
| 已 Retired | `v6-plaque.css` `v6-frame.css` `v6-btnsrc.css` `v6-buttons-complete.css` `v6-paper-cinnabar.css` `v6-delib-bind.css` `v6-plaque.js` `v6-delib-bind.js` | 311,139 |
| 已知非运行时 | `舆图-绢本.png` `舆图-绢本-辨识.png` `舆图-绢本-克制.png` | 3,473,160 |
| 已知已孤儿 | `shell-themes.css` | 18,889 |

**引用复核**：60 个扫描源（`game-shell.html` + 61 个 script/link 指向的真实 js/css）全文搜文件名，得 13 条命中，**逐条打开确认全部是注释**：
8 条是 `game-shell.html:107,108,109,114,116,118,397,399` 的 `<!-- Retired … -->`；
5 条在 CSS/JS 块注释内（`shell-global-theme-layout.css:44`、`qx-bold-weights.css:7`、`v6-materials.css:66`、`v6-tokens.css:63`、`preview-v6.js:2`）。
**无一条代码引用。**

**归档后复跑四组测试 549/549 全绿。**
**还原**：`_archive/retired-assets-20261017/RESTORE.ps1`（默认 dry-run，逐条校验 sha256；目标已存在且哈希不同时拒绝覆盖）。

## 6-D. 仍待处理

- **`verify/qx-gameplay-verify.mjs` 跑不起来**：依赖 `playwright-core`，本机未安装。**既有环境问题，非本次改动引入**（B1-E 报告亦写明其刻意零外部依赖）。恢复方式：装 `playwright-core`，或改用本轮新增的 `preview/module-split-20261017/verify-browser.mjs`（零依赖）。

## 6-E. `qx-turnflow.js` 结构图

```
┌─ A 层 · 规则与状态（零 DOM）──────────────────────────────┐
│ qx-params · qx-util · qx-territory · qx-events · qx-save │
│ qx-settle  ← 规则计算 + 门闸判定                          │
└───────────────────────┬──────────────────────────────────┘
                        │ 单向注入 (P,U,V,S)
┌───────────────────────▼──────────────────────────────────┐
│ qx-turnflow  ← 进行逻辑：结算 / 季初推进 / 预览 / 流程    │
└───────────────────────┬──────────────────────────────────┘
                        │
┌───────────────────────▼──────────────────────────────────┐
│ qx-core 门面 · 71 键（键集与键序未变）                     │
└──────────────────────────────────────────────────────────┘
```

`qx-turnflow.js` 内部：`settleTurn`（323 行，6 段流水线）· `makeDeliberation` · `risksOf` · `yearLabel` · `enterNextSeason`（33 行）· `previewEconomy`（18 行）· `flow`（19 行）。

**不变式**：**不写任何外部状态**，全部 `clone(state)` 后返回；RNG 走 `state.rngState`，**不使用 `Math.random`**。

---
## 7. 复现命令

```powershell
Set-Location C:\Users\Administrator\Desktop\qunxiong

# 四组规则测试
node tests\test-qx-core.js; node tests\test-qx-territory.js
node tests\test-qx-event-contract.js; node tests\test-qx-map.js

# 引用图全量扫描（孤儿判定）：60 个 script/link 标签 → 逐文件比对标签引用 + 内容引用（含 CSS url() / JS 字符串）
```

---

## 8. 与其他文档的关系

| 文档 | 关系 |
|---|---|
| `docs/GAMEPLAY_DECISIONS.md` | 已定玩法规则；本文只描述代码结构 |
| `docs/GAMEPLAY_STATE_SCHEMA.md` | 状态契约（领土归属 / 存档版本 / 事件格式） |
| `docs/MODULE_SPLIT_PLAN_20260930.md` | **拆分计划与验收契约**（§7.1.x）；本文是拆分**落地后**的现状 |
| `qunxiong-main-ui.design/preview/module-split/b1-staging/qa/E/REPORT.md` | B1-E 交付报告；§0-A.5 是 ① 的原始登记 |
| `FILE_INDEX.md` | 逐文件归属索引 |
