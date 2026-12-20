# 《日月将沉：崇祯元年》逆向分析 · 总报告

> 分析对象：`日月将沉-ref/`（根目录，253 文件，CDN build v243 / 版本 2.0.43 / 2026-09-23 全量克隆）
> 分析定位：为《群雄》提供同类 H5 回合制策略游戏的架构、玩法与数据建模参考。**纯参考，非运行依赖**（`FILE_INDEX.md` §5）。
> 产出方式：REA 技能路由判定——目标是**未混淆的完整源码工程**，按 REA 规则不启用反编译引擎，改用常规仓库工具（Grep + 分段 Read + 并行探索代理）分析。
> 证据口径：结论附 `文件:行号`；未能实测/未验证项单独标注。

---

## 1. 工程概况

| 项 | 值 | 证据 |
|---|---|---|
| 来源 | TapTap 即时游戏，app_id=898213 | `日月将沉-ref/README.md:3` |
| 构建 | v243 / 2.0.43 / 2026-09-23 | `日月将沉-ref/version.json`、`index.html:86` |
| 技术栈 | 原生 JS，**无框架/无构建/无依赖** | `index.html:57-83` 手排 27 个 `<script>` |
| 主逻辑 | `game.js` 22,528 行 / 458 个顶层函数 / 1,272 行注释 / 1.75MB | 行数点算 |
| 数据/内容 | `data.js` 366KB、`mifu2.js` 351KB、`mapfuxian.js` 265KB、`nanming.js` 124KB、`mapdata.js` 99KB | 文件清单 |
| 资源 | 立绘 181、插画 20、BGM 5、音效 8、底图 2.9/3.1MB | `README.md:11-16` |
| 分段标记 | 仅 4 处版本段（v85 军需工业 L21745 / v104 忠奸有报 L22080 / v153 官员特长 L22407） | grep `^/\* =+` |

**脚本加载序**（`index.html:57-83`）：mapdata → mapfuxian → mapborders → map-hit → fuxian → data → nanming → tianxia → game.js → armychips → frontier → dufu → warzone → zei → junchen → dialogue → guanzhi → marriage → nmrival → shiguan → haifen → zhishi → mifu → mifu2 → arcs → ad → achievements。

> 对比《群雄》：群雄是「9 规则模块 + qx-core 门面」的**显式装配**（params→util→territory→events→save→economy→ai→settle→turnflow→core）；日月将沉是「核心 + 25 个内容包软挂载」。两种哲学见 §8。

---

## 2. 架构总览：全局单状态 + 季度脊柱 + 软挂载

- **一个全局 `S`**（`game.js:3` `let S = null`），由 `newState()` 构造（`game.js:205-247`）。
- **季度为唯一时间粒度**，一季 = 一回合；`qName=['春','夏','秋','冬']`（`game.js:212`）。
- **季末结算是一条 40+ 节点的串行脊柱**，所有玩法模块以软挂载方式挂上去（§4.2）。
- **内容包与主逻辑解耦**：模块是否加载决定功能有无，主循环零硬依赖。

---

## 3. 状态模型（`S` 字段）

`newState()`（`game.js:205-247`）构造，核心字段分组：

| 组 | 字段 | 说明 | 行号 |
|---|---|---|---|
| 元 | `runId` | 一世一籍（`Date.now().toString(36)+Math.random`），防读档反复领奖 | L210 |
| 难度 | `diff/diffName/disasterRate/enemyRate` | 难度倍率硬编码 | L211 |
| 时间 | `year/quarter/qName` | 1627 起 | L212 |
| 财政 | `treasury`/`neichu`/`grain`/`gold` | 国库/内帑/漕粮/宝源局黄金 | L213-214,236 |
| 民心 | `people/wenguan/eunuch/xungui/army/gentry/harem/foreign/fanbu` | 9 维，0-100 量级 | L215-216 |
| 皇权 | `authority/intel/energy/age` | 皇威/厂卫耳目/精力/年齿 | L217-218 |
| 朝会 | `courtDone/firstCourt/courtSnap` | 朝会门槛与快照 | L219 |
| 人事 | `officials`（深拷贝 OFFICIALS + 难度调整贪墨）、`liubu/liubuShi`、`haremLadies`、`princes` | L220-225,240-243 |
| 版图 | `provinces`（深拷贝 PROV_DATA 入档）、`fuData`、`dominions`（藩属） | L226,234,239 |
| 军事 | `forces`（深拷贝 FORCES_INIT）、`arms{jia,huo,ma}`、`ships{sha,fu,pj,jb}`、`recruitQueue/marchQueue`、`garrisons`、`viceroys`、`tiqis`、`expedition/expedition2/wars` | L228,230-233,235,237,246 |
| 科技/天赋 | `tech{points,tree}`、`talents` | L227,218 |
| 元游戏 | `stats{relief,war,warWin,jinshi,tech,barter,appoint,graft}`、`log`、`flags`、`wei`、`shaanxi`、`fogLift` | L218,233,244-245 |

**开局天赋树加成**硬写在 `newState` 里（`tlv('cang')>=3 → treasury+50` 等，`game.js:273-289`）——天赋是元进度（跨局），存于 `loadMeta()`。

---

## 4. 核心引擎

### 4.1 UI 骨架

- 入口 `startIntro()`（`game.js:1673`）→ 标题/剧本选择 → `showMain()`（`game.js:2853`）。
- 渲染为 **innerHTML 字符串拼 HTML + createElement 弹 modal**（`game.js:1327-1330`），全量重绘风格。

### 4.2 季度结算管线（`endSeason`，`game.js:16668`）

**前置门槛**：`if(!S.courtDone){ tip('尚未举行大朝会…'); return; }`（L16669）——必须先开大朝会才能推进。然后 40+ 节点严格串行，全部向 `report[]` 推季报文本行，收支行 `finIdx` 置顶。

按实际顺序（节选，行号见 `game.js:16675-16770+`）：

```
南明时钟 nmSeasonTick → 六部认职 syncLiubu → 征兵入伍 resolveRecruitQueue
→ 移防抵达 resolveMarchQueue → 后宫喜讯 → 皇嗣季课 → 皇店盈亏 settleHuangdian
→ 建设工期 settleBuildings → 天象灾异 heavenSeasonCheck → 大役起报 maybeGrandEvent
→ 往季政策回奏 policyFollowup → 大役遗祸 settleGrandEvent → 外戚消长
→ 漠北秋掠 mobeiRaidCheck → 辽西反扑 liaoCounterCheck
→ warzoneTick(战争纵深) → zeiTick(流寇雪球/后金破绽/蒙古墙头草)
→ yaliTick(压力曲线) → jcTick(君臣博弈) → zdTick(召对践约) → tryTingbian(廷辩)
→ gzTick(官制包) → mrgTick(联姻) → haifenTick(海氛) → arcTick(剧情链)
→ 俘虏了局 → 东宫漂移 → 藩属岁贡 → 功勋 settleMerit → 勋臣 settleNobles
→ 地方 settleLocal → 府驻军 fuSeasonTick → 九边 garrisonTick → 藩府 _fiefSeason
→ zsTick(治世包) → duodiTick(夺嫡链) → 缇骑 tiqiTick → 督抚 dufuTick
→ 内廷 neitingTick → 边境摩擦 settleFriction → 忠奸之报 loyTick
→ 大工程 worksTick → 诏狱 zhaoyuTick
→ 财政结算(_calcSeasonIncome − _seasonPay) → 赋税五档季效 → 户口消长 → 漕粮折算
```

**软挂载写法**：`if(typeof zsTick==='function') zsTick(report);`（`game.js:16714` 等 20+ 处）——模块文件未加载则静默跳过。

**季报聚合**：所有系统写同一 `report[]` 文本数组，`finIdx` 把收支行插到顶部（L16673-16674）。

### 4.3 存档

- 本地：`_saveRaw/_loadRaw` = `JSON.stringify(S)` → localStorage，读取时校验年份与 officials 数组（`game.js:479-497`）。
- 云：TapTap 用户目录文件镜像 + `ryjc_auto/ryjc_auto_b` 双槽轮换、季末 `_cloudMaybeAuto()` 自动上传（`game.js:538-595, 990-1039`）。
- 版本迁移：搜 `migrate` 未获集中式方案，属逐版内联兼容（**待细查，02 分册补**）。

### 4.4 随机数

- **全原生 `Math.random`**：开局官员生成（L167-203）、天象/流寇渠魁/年景（L290-307）均裸掷。
- **无确定性种子**，无 RNG 状态序列化。→ **回放/同档同结果不可复现**。

> **对《群雄》**：群雄的 `state.rngState` 确定性方案（GAMEPLAY_DECISIONS.md:79 「同档同决定须得相同结算」）**明显优于本作**，应保持，勿参考此处的裸掷。

---

## 5. 玩法系统

### 5.1 经济

- 田赋：按省税基 × 五档税率 `taxK=[0.72,0.88,1,1.18,1.38]` × 贪墨 × 士绅 × 忠诚 × 难度（`game.js:8051-8083`）。
- 支出结构：九边军费/文武官俸/宗室俸禄/宫廷用度/杂项（`_treasuryFlavorRows`，L8085-8093）。
- 双货币：`treasury`（公款）+ `neichu`（私帑），顶栏说明在 L2591-2599。
- **税档 ↔ 民心/户口强联动**：税档 0（轻徭）民心+2、户口滋生 `_popK=[1.003,1.001,1,0.999,0.997]`；税档 4（横征）民心−3、五省动乱、墨吏贪墨暗长（L16737-16769）。

### 5.2 军事

- 兵种 `KIND_META`：步军/边骑/水师/炮军（`game.js:7280-7299`）；水师限沿海、炮军需科技。
- 卫所额设 ↔ 野战军：可调拨补充、可裁汰，留戍底（`game.js:4143-4255`）。
- 战力 `mingPower()`：兵种 × 士气 × 补给 × **精锐/填线分层** × 实兵 × 军心 × 格致（`game.js:10583-10598`）。
- **战役为每季一战的阶段制**：胜则深入、败则损兵滞师（`game.js:10631-10640`）。
- 单场胜率 `p0` 由兵种构成、城防/攻城、装备满足度、将帅、方略、情报、党争、难度、海战/风暴修正合成（`game.js:10881-10922`）。

### 5.3 朝政与人物

- 官员对象字段：`id/name/pos/post/postRole/faction/persona/ability/loyalty/graft/pin/exp/cv(履历)`（`game.js:190-220, 256`）。
- 党争三指标：`authority`（皇威）/`partyHeat`（党争烈度）/`intel`（厂卫）（`junchen.js:20-52`）。
- 弹章链：风闻弹章 → 厂卫调查 → 追赃/反坐言官（`junchen.js:325-354`、`guanzhi.js:108-110`）。
- 廷辩四选：左袒/右袒/和稀泥/廷杖（`dialogue.js:340-356`）。
- 铨政廷推无人（`junchen.js:165-180`）、致仕赐金驰驿（`junchen.js:288-303`）。
- 官员寿数曲线：五十起病故、疫年加倍；名臣按生年核验史限（`version.json:4`；公式源码已坐实，`game.js:20966-20976`，详见 04 分册 §3.4）。

### 5.4 贼寇

- 渠魁池 李自成/张献忠/罗汝才/老回回，开局随机、死不复用（`game.js:3773-3791`）。
- 平叛交互：卫所弹压/调军进剿/剿抚并用/攻毁老营（`game.js:3761-3860`）。
- 忽视之省滚动出「大顺」根据地（`zhishi.js` 治世包，注释自述「老板亲定六大方向」`zhishi.js:1-7`）。

---

## 6. 地图系统（对《群雄》最直接相关）

坐标系：`MAP_VB='0 0 1536 1024'`，`MAP_W=1536 MAP_H=1024`（`mapdata.js:5-6`）。

### 6.1 命中：mask 通道取色（非几何）

- `MAP_HIT_MODE='mask'`；`map-region-mask.png` 绘制到 canvas 后**逐像素取 R 通道 = region id**（`map-hit.js:22-61`）。
- 小微岛屿/列岛用 `MAP_REGION_BBOX` **最近 bbox 吸附**防点空（`map-hit.js:73-98`）。
- 客户端坐标→地图坐标三级回退：SVG `_view` → `getScreenCTM` → 手动解析 letterbox/transform（`map-hit.js:133-192`）。

### 6.2 府级细化三层（走查链）

1. **数据层** `mapfuxian.js`（5 行超长行，注释「生成器产出勿手改」）：`FU_PATHS`（府 SVG 边界，点位经 **TPS 经纬度标定**、府界在母省蒙版内生成「物理不可出省」）+ `FU_SEED`（府治种子点）+ `FU_META`（含 `parent` 母省）。
2. **交互层** `fuxian.js`：`fuPolys()` 解析路径→多边形；`inPoly()` 射线法；`fuAtPoint()` **命中多边形 ∪ 邻近种子(≤10) 取种子最近者**（防手绘重叠误判，`fuxian.js:24-40`）；**容差按屏幕像素折算**（v197 修「指尖点空」，`fuxian.js:35-40`）。
3. **边界层** `mapborders.js`：`PROV_BORDER_D`（省界）/`NAT_BORDER_D`（国界）/`FU_FRONTIER`（战线府→邻国），像素路径存储（`mapborders.js:2-11`；实表名带 `_D` 后缀，02 分册勘误）。

> **对《群雄》**：群雄现行「mask/罩影」方案与 `map-hit.js` 同源；**府级细化三层（生成器→路径+种子→点内判断+屏幕化容差）可直接移植**，尤其「容差屏幕化」和「命中∪种子取最近」两条是已验证的实战补丁。

---

## 7. 数据建模与内容包

- `data.js`：`OFFICIALS`（`id/name/pos/faction/persona/ability/loyalty/graft/bio`，L27-35）、`FORCES_INIT` 初始天下兵马（L1422）。**开局即深拷贝进存档，数据文件本身不变**。
- 剧本隔离：`nanming.js` 南明残局独立事件池/人物/存档键（`NM_` 前缀、弘光/隆武开局参数，`nanming.js:2-5,42-87`）。
- 事件池：`tianxia.js` 天下大势季抽（蒙古互市/红毛夷/倭船/土司争袭，`tianxia.js:114-139`）。
- 剧情弧 `arcs.js`：条目 `{id, cond, tick, steps}`，每季 `arcTick` 推进（`arcs.js:52-57,180-190`）。
- 微服私访 `mifu/mifu2`：事件池 + 图鉴 `MFU_CODEX`（`mifu.js:112-178`）。
- 治世包 `zhishi.js`（v228）：士绅抗税/敌人学习（连胜三次出对策）/流寇游击升级（建大顺根据地）/藩属叛离/天灾加码；压力系数 `diffZK` 按难度 0.7/1.0/1.4/1.8 伸缩（`zhishi.js:12-13`）。
- 成就 `achievements.js`（`RYJC_ACH.track/step/add`）；广告 `ad.js`（TapTap SDK 封装）；布阵原型 `zhanzhen.html`（URL 参数驱动、可嵌入）。

---

## 8. 工程亮点（可借鉴）

1. **启动兜底三件套**（`index.html:20-56`）：`error` / `unhandledrejection` / 9 秒超时，各给玩家人话提示，避免白屏无解释。
2. **触诊台**（`index.html:109-129`）：版本号 2 秒内连点 5 下显「启动报错 + 触摸日志 + 云能力探测」，让玩家截图报障。
3. **版本号注释文化**：每个功能带 v 号与玩家案例（如「宋子昂顶满桂盔之案」`game.js:54`、「谢道长『界面突出』之诉」`version.json:4`）。
4. **生成器哲学**：`mapfuxian.js` 标注「生成器产出勿手改」——与群雄 `_seed-tmp` 生成链（`AGENTS.md` 条）同构。
5. **季报 `report[]` 聚合**：40+ 系统推同一文本数组、收支置顶，玩法可读性统一。

---

## 9. 对《群雄》的参考价值结论

| 维度 | 日月将沉 | 群雄现状 | 结论/建议 |
|---|---|---|---|
| RNG | `Math.random` 裸掷、无种子 | `state.rngState` 确定性 | **群雄更优，保持**；勿学裸掷 |
| 回合管线 | 40+ tick 软挂载串行 + 季报聚合 | settle/turnflow 显式装配 | 借鉴 **`report[]` 季报聚合**的可读性 |
| 回合门槛 | 必须先开大朝会 | 有朝议 | 同款「朝议前置」节奏已被实战验证 |
| 地图命中 | region-id R 通道 + 府多边形种子吸附（容差屏幕化） | mask/罩影方案 | **府级细化三层可直接移植** |
| 防 SL | `runId` 一世一籍 | — | 跨局元进度时可引入 |
| 经济 | 双货币 + 9 维民心 + 税档联动 | 有 economy 模块 | 「士绅抗税解法在政治不在砸钱」设计理念可借鉴 |
| 软挂载 | `typeof xxTick` 判断 | 固定加载序 | 群雄显式装配更稳，**不必学** |
| 存档 | localStorage + 云双槽 | 有 save 模块 | 云双槽轮换可参考（若做云存档） |

**一句话**：单人作者 200+ build 迭代出的「季度脊柱 + 内容包软挂载 + 生成器双层地图」架构；架构上最值得群雄吸收的是**府级细化数据链**与**季报聚合管线**；群雄自身的确定性 RNG 与显式装配更严谨，应保持。

---

## 10. 子系统分册索引（Phase 2）

| 分册 | 覆盖文件 | 状态 |
|---|---|---|
| `01-ENGINE-CORE.md` | `game.js` 主线（状态/管线/存档/UI）、`index.html` 启动链 | 已落盘（256 行） |
| `02-MAP.md` | `mapdata.js`、`mapfuxian.js`、`mapborders.js`、`map-hit.js`、`fuxian.js`、`frontier.js`、`warzone.js` | 已落盘（296 行） |
| `03-ECONOMY-MILITARY.md` | `game.js` 经济军事段、`armychips.js`、`zei.js`、`dufu.js` | 已落盘（509 行） |
| `04-COURT-OFFICIALS.md` | `junchen.js`、`guanzhi.js`、`marriage.js`、`shiguan.js`、`haifen.js`、`nmrival.js` | 已落盘（206 行） |
| `05-CONTENT-EVENTS.md` | `arcs.js`、`mifu.js`、`mifu2.js`、`dialogue.js`、`achievements.js`、`tianxia.js`、`ad.js` | 已落盘（282 行） |
| `06-DATA-MODELING.md` | `data.js`、`nanming.js`、`zhishi.js` | 已落盘（319 行） |
| `07-FRONTEND-ASSETS.md` | `style.css`、`zhanzhen.html`、`serve.js`、`version.json`、`assets/` | 已落盘（192 行） |

---

## 11. 证据与未验证项

**已验证（附行号）**：§3 状态字段、§4.2 管线顺序、§4.3 存档、§6 地图命中与府级三层——均来自源码直读或并行代理带行号回报。

**Phase 1 遗留四项，已由分册全部销账（2026-10-20）**：
- 存档版本迁移：**无集中式 SCHEMA，逐版内联幂等补丁**（`_continueGameInner`，`game.js:20603+`；01 分册 §4）。
- 官员寿数曲线公式：已拿到（`game.js:20966-20976`，80+→0.30 / 70+→0.10+(age-70)×0.012 / 60+→0.05 / 50+→0.02，疫年×2、疫省×1.5；04 分册）。
- 战斗 `p0` 完整公式：已贴全（`pOf`，`game.js:10874-10923`，含 11 项修正清单；03 分册 §3）。
- 软挂载准入守卫：**纯 `typeof` 判断，无版本/依赖校验**（01 分册 §6）。

**新增勘误（分册复核纠正总报告初稿）**：
- 边界表实名 `PROV_BORDER_D`/`NAT_BORDER_D`（带 `_D` 后缀，02 分册）。
- `PROV_DATA`（18 省）在 `mapdata.js:65` 而非 data.js；邻接表 `PROV_ADJ` 在 `game.js:3929`（06 分册）。
- `_treasuryFlavorRows` 的收支行是**面板展示固定表，非实算公式**；实算只看 `_calcSeasonIncome().income − _seasonPay().pay`（03 分册）。
- `nanming.js` 是**平行全量第二剧本，非差量覆盖**——全文对主剧本表零引用，仅共用地理底版（06 分册）。

**各分册自身的未验证项**：见各分册末节（如 02 分册的 `MAP_ID_CHANNEL` 未引用之谜、06 分册的 DIBAO_YIWEN 正则计数口径等），均为静态源码分析边界，无影响主结论者。
