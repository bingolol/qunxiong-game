# 《群雄》游戏状态与数据契约（GAMEPLAY STATE SCHEMA）

> 更新：2026-09-30。本文描述 `qunxiong-main-ui.design/assets/qx-core.js` 里**现行可运行**的状态结构、
> 领土归属骨架、存档迁移与事件数据契约。
> 规则条文以 `docs/GAMEPLAY_DECISIONS.md` 为准；演示数值以 `docs/DEMO_PARAMS.md` 为准。
> **本文只描述已实现的部分**；未实现的一律在 §4 明说，不用「看起来能用」的东西糊过去。

## 0. 本轮的边界（先说没做什么）

本轮只补**骨架**：状态字段 + 纯函数 + 纯校验 + 迁移 + 文档。

- **没有**重写或复制第二套状态源。领土归属的唯一真相源是新加的 `state.territory.owner`；
  季度结算、32 国 AI、朝议、政策、关系、经济数值**一行未改**。
- **没有**改动 `pages/game-shell.html`、`assets/qx-ui.js`、`assets/qx-ui.css`、地图资产与生成链。
- **没有**扩写事件内容（`PARAMS.events` 仍是 6 项硬编码朝议，仍然可玩）。
- **没有**把任何文本当代码执行（全仓 `qx-core.js` 无 `eval` / `new Function` / 定时器，见 E6 测试）。
- 详见 §4「暂未实现清单」。

---

## 1. 状态字段

### 1.1 顶层结构（`qx-core/2`）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `version` | `string` | 存档版本，现行 `"qx-core/2"`。读档时据此决定迁移。 |
| `seed` / `rngState` | `number` | 整数种子与随机状态。`rngState` 随档保存，是「同档同决策必得同一结果」的基础。 |
| `turn` / `seasonIdx` / `yearIdx` | `number` | 季序（1 起）、季节下标（0 春 1 夏 2 秋 3 冬）、年次。 |
| `phase` | `"season" \| "report"` | 季节阶段 / 季报阶段。 |
| `nations` | `array[32]` | 32 国记录，**顺序不可变**（`nations[i]` 对应 `rid = i+1`）。 |
| `territory` | `object` | **本轮新增**：领土归属（见 §2）。 |
| `conflicts` | `array` | 边境冲突演示（抽象持续事件，**不改疆界**）。 |
| `deliberations` | `array` | 朝议/被动事件队列，含 `resolved`。 |
| `report` / `gameOver` | `object \| null` | 季报与终局信息。 |
| `player` | `object` | 秦：`ap`/`commanderies`/`nobles`/`officials`/`foreign`/`intel`/`activePolicies`/`pendingPolicies`/`boons`/`seasonLog`/`openRes`。 |
| `snapshot` | `object` | 季初快照，供 32 国两阶段 AI 选择使用。**当前不含 `territory`**（还没有 AI 规则要读它，见 §4.3）。 |
| `stats` | `object` | `seasonsSettled` 等统计。 |

### 1.2 单个 nation

| 字段 | 说明 |
| --- | --- |
| `id` | **稳定 nation id**（现行等于国名，如 `"秦"`）。归属表的键与外键都用它，**与地图无关**。 |
| `name` / `kind` | 显示名与分类标签（`prov` / `tribe`）。 |
| `rid` | **只是显示索引**：该国本土色块的位置（`PLAYER_RID = 17` 即秦）。 |
| `silver` / `grain` / `troops` / `pop` / `prestige` | 四项存续资源 + 人口 + 名望。 |
| `neutral` | 是否中立邦。 |
| `crisis` | `silver` / `grain` / `disarmed` 危机标记（危机 ≠ 死亡）。 |
| `lastAction` | 上季行动标签（供情报分层显示）。 |

> ⚠ **`nations[].rid` 不再表示「该国拥有的那一块」。** 它是本土显示索引。
> 吞并后秦可能同时持有 `15/17/19/20/23/32`，而 `rid` 仍是 17。
> 任何归属判断都必须走 `state.territory.owner`（或 §2 的查询函数），**不得**读 `nations[].rid`。
> 这样就不会出现两套状态源互相打架。

### 1.3 `state.territory`（本轮新增）

```js
territory: {
  owner: {            // 唯一真相源：rid（字符串键） → nation id
    "1": "北狄", "2": "月氏", /* … */ "17": "秦", "20": "楚", /* … */ "32": "琉球"
  },
  log: [              // 追加式易主审计（非真相源，可空、可重放核对）
    { turn: 2, seasonIdx: 0, season: "春", rid: 20, from: "楚", to: "秦", reason: "吞并" }
  ]
}
```

- 键只接受 `1..32` 的十进制整数字符串（`TERRITORY_RID_KEY_RE`）。
- **`rid 0` 是海域，永不出现在 `owner` 里**（`MAP_BORDERS.NAMES[0] = "海"`）。
- 允许同一 nation 持有多块；允许「无主地」（`owner` 里缺某 rid，查询时视为 `null`）。
- `log` 是审计用，**不参与**任何归属判定；缺失时按空数组处理。
- `PARAMS.territory.maxRegionsPerNation = 0` 表示**不限**（0 = 不设上限），
  这是「不得把一个国家永远只有一块写死」在参数层的显式表达。

---

## 2. 领土归属 API

全部为**纯函数**。改写类一律 `clone(state)` 后返回 `{ ok, state, ... }`；
失败时**原样返回输入 state（同一引用）**，调用方可直接比较以证明输入未被改写。
不抛异常（查询侧对非法输入宽容返回 `null` / 空数组）。

### 2.1 查询

| 函数 | 返回 | 说明 |
| --- | --- | --- |
| `QX.TERRITORY.SEA_RID` | `0` | 海域 rid。 |
| `QX.TERRITORY.REGION_COUNT` | `32` | 陆域块数。 |
| `QX.TERRITORY.FEATURE_FLAGS` | `{realWar, commanderyPrecision, adjacency}` | 全 `false`，见 §4。 |
| `QX.isRegionRid(rid)` | `boolean` | 是否合法陆域 rid（1..32 的整数）。容忍数字字符串 `"20"`。 |
| `QX.isSeaRid(rid)` | `boolean` | 是否海域 rid（0）。 |
| `QX.ownerOf(state, rid)` | `nationId \| null` | 查归属。海域 / 越界 / 无主 / 无 territory → `null`。 |
| `QX.regionOwnerMap(state)` | `{rid: nationId}` | **副本**，改它不影响状态。 |
| `QX.nationRegions(state, nationId)` | `number[]` | 该国名下全部 rid（升序）。 |
| `QX.nationRegionCount(state, nationId)` | `number` | 块数。 |
| `QX.unownedRegions(state)` | `number[]` | 无主 rid。 |
| `QX.isExtinct(state, nationId)` | `boolean` | 灭国＝名下 0 块。未知国家返回 `false`（不误判）。 |
| `QX.extinctNationIds(state)` / `QX.livingNationIds(state)` | `string[]` | 灭国 / 在世列表。 |
| `QX.homeRidOf(state, nationId)` | `number` | 该国**本土显示索引**。 |
| `QX.territoryLog(state)` | `array` | 易主日志。 |
| `QX.describeTerritory(state)` | `object` | 汇总：`{ok, regionCount, ownedCount, unowned, living, extinct, multiRegion, enclaveCandidates, logLength, note}`。 |
| `QX.validateTerritory(state)` | `{ok, errors[], warnings[], checked}` | 结构自检，不修改。 |

`enclaveCandidates` 列出「非本土块」（`remote`）。⚠ **它不是连通性判定** ——
本轮没有邻接数据（§4.3），所以只作结构层面的飞地提示，不声称「这些块与本土不相邻」。

### 2.2 改写

#### `QX.setRegionOwner(state, rid, nationId, opts?) → {ok, changed, code, rid, from, to, extinct[], state, note}`

| 情形 | `ok` | `changed` | `code` |
| --- | --- | --- | --- |
| 正常易主 | `true` | `true` | `"transfer"` |
| 占领无主地 | `true` | `true` | `"acquire"` |
| **同 owner 重复设置** | `true` | **`false`** | `"noop_same_owner"` —— 幂等空操作：不改状态、不写日志 |
| 原主失去最后一块 | `true` | `true` | `"transfer"`，且 `extinct: [原主]` |
| `rid === 0` | `false` | — | `"sea_region"` |
| 非法 rid（越界 / 非整数 / 非数字） | `false` | — | `"bad_region"` |
| nation id 非字符串 / 空 | `false` | — | `"bad_nation"` |
| nation id 不在本局 32 国 | `false` | — | `"unknown_nation"` |
| 状态缺 `territory` | `false` | — | `"no_territory"` |
| 状态本身无效 | `false` | — | `"bad_state"` |

`opts.reason` 写进日志（默认 `"领土易主"` / `"并入无主地"`）。

#### `QX.annexRegions(state, fromNationId, toNationId, rids?, opts?) → {ok, code, rids[], from, to, extinct[], state, note}`

批量转移（吞并）。**原子语义：先全量校验，任一不合法则整批拒绝，状态一位不改。**

- `rids` 省略 ＝ 转移 `fromNationId` 名下**全部**地块。
- `fromNationId` 省略（`null`）＝ 任意指定块易主到 `toNationId`。
- 错误码：`bad_region` / `sea_region` / `dup_region`（列表内重复） /
  `not_owned`（块不属于来源国） / `noop_same_owner`（块已属目标 → **整批拒绝**，
  避免「一半生效」的混合语义；单块重复设置则是幂等成功，两者的区别是刻意的） /
  `same_nation`（同国吞并自身） / `nothing_to_annex`（无可转地块） /
  `unknown_nation` / `bad_nation` / `no_territory`。
- 成功码：`annex`（来源国尚存领土）或 `annex_extinct`（来源国灭国）。

#### `QX.withInitialTerritory(state) → state`

给手工拼装／外部导入的旧状态补上初始归属（幂等；已有 `territory` 则原样返回副本）。
`serialize()` 内部也会用它兜底，保证「内存里拼的状态」也能存出可读档。

### 2.3 已验证的骨架行为

- 开局 32 块各归本国（`rid i ↔ NATION_SEED[i-1]`），逐块核对 32/32。
- **秦吞楚/晋/郑/蜀** → 秦名下 `15,17,19,20,23`，楚晋郑蜀灭国。
- **琉球易主**（`setRegionOwner(32, "秦")`）→ 秦 6 块，琉球灭国；32 与本土 17 相距极远，构成飞地候选。
- 一国多块、飞地、吞并、灭亡、读档往返全部成立；**未实现**真实战争（§4.1）。

---

## 3. 存档与版本迁移

### 3.1 版本

- 现行：`qx-core/2`。
- 已知旧版：`qx-core/1`（已登记为可迁移）。
- `qx-core/1 → qx-core/2` 的**唯一**语义变化：新增 `state.territory`。
  结算 / AI / 朝议 / 政策 / 关系 / 经济数值**零改动**，
  所以读旧档后继续玩，结果与旧版逐位一致（`tests/test-qx-territory.js` T8 逐位比对证明）。

### 3.2 读档链路

```
deserialize(str)
  → JSON.parse                      （失败 → 「存档不是合法 JSON（损坏）」，抛错）
  → app / state 结构检查            （不过 → 「非法存档」，抛错）
  → migrateState(state)
       · version 匹配 /^\d+$ 且已知 → 执行对应迁移
       · version 高于现行           → 「存档版本较新，拒绝静默覆盖」，抛错
       · version 低于现行但未登记   → 「存档版本不兼容：X」，抛错
       · version 非法/缺失          → 「存档缺少合法版本标记」，抛错
  → validateTerritory               （不通过 → 「存档领土归属校验失败（已拒绝读入，未写回存储）」，抛错）
  → clone(state)
```

- **读档路径全程纯读**：`deserialize` / `loadFrom` / `migrateSaveString` 都不写存储。
  未知未来版本与损坏档一律留在原处，**不会被静默改写或覆盖**。
- 调用方（`qx-ui.js`）现有 `try/catch` 逻辑照旧工作；迁移成功后旧档能被正常读入。

### 3.3 迁移函数

| 入口 | 用途 |
| --- | --- |
| `QX.migrateState(state)` | 就地迁移一个已解析对象；不合法时抛错。 |
| `QX.migrateSaveString(str)` | 纯读迁移：返回 `{ok, state, from, to}`，不写盘。 |
| `QX.versionRank(v)` / `QX.compareVersion(a, b)` | 版本比较（`qx-core/10` 能正确排在 `qx-core/2` 之后）。 |
| `QX.KNOWN_SAVE_VERSIONS` | `["qx-core/1","qx-core/2"]`。 |

### 3.4 继续成立的不变量

- 手动档（`qx-save-manual`）与季初自动档（`qx-save-auto`）照旧。
- **同档同决策 → 结果必相同**（`rngState` 随档保存，随机消费顺序未变）。
- **失败结算不覆盖季初自动档**；终局不写自动档。
- 读档不能靠反复重试刷新随机结果。

### 3.5 旧档 fixture

`tests/fixtures/` 内 3 个文件是**改动前用真实 `qx-core/1` 代码**序列化出的存档
（`save-v1-newgame.json` / `save-v1-manual-midseason.json` / `save-v1-auto-turn2.json`），
`MANIFEST.json` 记录来源与摘要。回归测试直接读它们，不依赖任何旧版代码继续存在。

---

## 4. 暂未实现清单（不要误以为已经能用）

### 4.1 真实战争 / 疆界变动 —— **未实现**

- `settleTurn` **完全不调用**领土模块。8 季连跑后归属逐位不变、易主日志为空（T11 已钉住）。
- `PARAMS.conflicts` 仍是抽象的持续冲突事件：每季扣钱粮、扣兵、改名望、写纪事，
  **不产生任何地块变动**，纪事文本里明写「此为抽象演示事件，不涉及地图疆界变动」。
- 「谁打谁、谁赢、割哪块地」的判定公式未定稿（依赖邻接与地形数据）。
- 接入前必须先决定：战争如何在**同一季初快照**上两阶段结算（与现有 AI 契约一致）、
  割地比例怎么算、飞地是否允许产生、灭国后该国在 AI 名单里如何处理。

### 4.2 郡县精度 —— **未实现，且不得凭空造**

- 当前地图 rid 就是 32 个国家级色块，**没有郡县边界**。
- 秦的 6 个「演示分郡」（内史/雍/栎阳/陇西/北地/上郡）**只是文字展示**，
  它们与 `rid` 没有映射关系，也不参与疆界计算。
- 不得为「看起来更细」而绘制未经确认的郡界。

### 4.3 邻接 / 飞地连续性 —— **未实现**

- 没有邻接表，所以 `describeTerritory().enclaveCandidates` 只列「非本土块」，
  **不判定连续性**。要真正判定「飞地」，需要邻接数据（见 §4.2 的来源问题）。
- `borders.json` 里的离线边界段属于渲染资产，尚未成为规则层的邻接输入。

### 4.4 领土变更的其它未决点

- **显示索引何时搬家**：吞并后该国国名标签画在本土还是迁到新地，属渲染层决定，本模块不代答。
- 灭国国家的标签显示（如「已灭」水印）、遗民与复国、流亡朝廷：全部未定稿。
- 战争是否影响敌国人口 / 钱粮 / 名望的细分公式：未定稿。
- `snapshot` 是否要含 `territory`：等真有 AI 规则读它时再加，避免现在做无用状态。

---

## 5. 事件数据契约（`qx-event/1`）

给 `tools/event-workbench` 未来接入留的**最小契约**：事件是**纯 JSON 数据**，
校验器只读结构，**从不执行文本**。

### 5.1 事件定义（池条目）

```js
{
  id: "refugees",              // 稳定唯一 ID，须匹配 ^[a-z0-9][a-z0-9._-]{0,63}$
  title: "边民来附",            // 1..40 字，纯文本
  text: "陇西边民千余来附…",    // 1..400 字，纯文本（永不执行）
  kind: "event",               // "event" | "court"（缺省 "event"）
  requiresResponse: true,      // 缺省 true = 必须回应的被动事件
  consumesAp: false,           // 契约锁死：恒为 false
  trigger: { … },              // 可选，见 §5.3
  options: [ /* 2..4 个 */ ]   // 见 §5.2
}
```

### 5.2 选项

```js
{
  id: "a",                       // 事件内唯一
  label: "开仓纳之",              // 1..40 字
  desc: "粮 −10 · 人口 +3",       // 1..120 字（玩家可见的代价/后果说明，必填）
  cost:    { silver: 8 },        // 可选：付出的资源，0..100 的数字，键 ⊂ 四资源
  effects: {                     // 可选：结算变动
    silver: -8, grain: 0, troops: 0, prestige: 2,
    pop: 3,                      // ±1..20 的整数（万）
    cmd: "陇西",                  // 人口落点：必须是已存在的郡
    noble: 2,                    // 地方豪绅，|值| ≤ 100（对全部郡生效）
    rel: { "楚": 6 },             // 外国关系：键必须是本局 32 国的 nation id，|值| ≤ 20
    reason: "纳边民入塞"          // 记入纪事的说明文字（≤40 字，非代码）
  }
}
```

- **效果字段白名单**（严格对齐 `resolveDeliberation` 真正会施加的字段）：
  `silver, grain, troops, prestige, pop, cmd, noble, rel, reason`。
  出现白名单外的键（如 `fn` / `script` / `code`）→ **报错**。
- 允许的两种写法：声明形 `cost` + `effects`；或 v1 内联形 `eff`（`cost` 由 `eff` 的负值自动折出，
  同一笔负向变动同时留在 `effects` 里）。`normalizeEventDef` 统一归一化。

### 5.3 触发器

```js
trigger: {
  seasons: [2, 3],          // 允许触发的季节，0春1夏2秋3冬
  minTurn: 2, maxTurn: 8, firstTurn: 1,   // ≥1 的整数
  chance: 0.35,             // 0..1
  once: false,              // 布尔
  conditions: [             // 白名单类型 + 白名单比较符
    { type: "resource", key: "grain", op: ">=", value: 50 },
    { type: "nation",   key: "楚",    op: "==",  value: 1  },
    { type: "flag",     key: "prestige", op: "<=", value: 80 },
    { type: "pop",      key: "pop",    op: ">=",  value: 300 },
    { type: "policy",   key: "gengzhan",   value: 1 },
    { type: "action",   key: "lastAction", op: "==", value: "扩军" },
    { type: "region",   key: "20",    op: "!=",  value: 1 },
    { type: "deliberation", key: "id", op: "==", value: "refugees" }
  ]
}
```

- `type` 白名单：`nation, region, resource, pop, action, policy, deliberation, flag`。
- `op` 白名单：`>=, <=, ==, !=`（**没有**正则、没有字符串表达式）。
- 条件字段只允许 `type, key, op, value`；出现契约外字段直接报错
  （防止可执行内容借道混进数据层）。
- `value` 有 `op` 时必填，且只能是数字或数字数组。
- `resource` / `pop` / `flag` 的 `key` 必须是已知资源 key（`silver/grain/troops/prestige/pop`）。

### 5.4 纯校验入口

| 函数 | 返回 |
| --- | --- |
| `QX.eventContract()` | 契约元数据副本（字段白名单、上下界、`optionsMin/Max`、`consumesAp`、实例可容忍字段…）。 |
| `QX.normalizeEventDef(def)` | `{ok, def, errors[], warnings[], legacy}`：归一化，不执行。 |
| `QX.validateEventDef(def)` | `{ok, id, kind, requiresResponse, consumesAp, trigger, optionCount, errors[], warnings[], legacy, normalized}`。**不抛异常**，返回逐项问题清单。 |
| `QX.validateEventDefs(defs)` | 上述结果数组 + 跨事件的 id 重复检测。 |
| `QX.optionToRuntimeEff(normalizedDef, optionId)` | 把声明形选项还原成 `resolveDeliberation` 认得的 v1 内联 `eff`（桥接，不新增执行路径）。 |
| `QX.eventToRuntime(normalizedDef)` | 整事件还原成 `{id, title, text, options[{id,label,desc,eff}]}`。 |

**校验层抓得到的两类真实缺陷**（`tools/event-workbench` 验收时修过，这里从数据层堵死）：

1. 未知人口落点 → 曾会经 `applyPop(p, pop, cmd || "内史")` 悄悄落到首郡。现在 `cmd` 必须是已存在的郡，否则报错。
2. 未知关系目标 → 曾会落到首个国家。现在 `rel` 的键必须在本局 32 国中，否则报错。

「省略 `cmd`」只产生**警告**（明确提示落首郡），不静默。

### 5.5 现行硬编码朝议的现状

- `PARAMS.events` 6 项 + `makeInitialDeliberations()` 2 项**全部通过契约校验**（0 错）。
  季节末生成的实例同样通过（连续 4 季实测）。
- 唯一警告是「常朝议政」的第 0 个选项无任何资源变化 —— 这是有意的「照常办事」类选项。
- 「声明形 → 运行时 `eff`」对全部 8 项**无损往返**（键序无关比对），证明桥接不丢信息。

---

## 6. 硬编码朝议 → 数据事件：逐步迁移路径

现状是**双轨但只有一条状态源**：朝议运行时走 `resolveDeliberation`，
数据事件走 `validateEventDef` 校验后经 `eventToRuntime` 折回同一个 `eff` 结构。
迁移可以分四步做，每步都可独立回滚：

1. **只加不改**（现在就能做）
   把新事件按契约写成 JSON，放进 `PARAMS.eventPool`；`settleTurn` 仍用现有 `makeDeliberation` 抽签。
   需要给新事件补 `id`/`trigger` 字段，跑 `QX.validateEventDefs` 做体检。
2. **触发条件接线**
   `settleTurn` 选事件时先按 `trigger` 过滤（季份 / minTurn / maxTurn / chance / conditions），
   再在合格池里抽。抽签仍用同一个 `rnd()`，**不新增随机消费**，确定性不变。
3. **必答队列与不耗行动力**
   `requiresResponse: true` 的事件进 `state.deliberations`，由现有
   `canSettle()` 拦「未处理不能进下一季」；`consumesAp` 在契约层恒为 `false`，
   所以被动必答天然不耗行动力。`requiresResponse: false` 的事件将来可作为「通知」不进队列。
4. **删掉硬编码的重复表达**
   只有当某个 `makeInitialDeliberations()` 条目被数据版本完全覆盖后，
   才把该条目从代码里移除。**同一条目不允许同时存在代码版与数据版**（那才是第二套状态源）。

`resolveDeliberation` / `canSettle` / `settleTurn` 的既有契约在上述四步里都不需要改；
只有第 2 步要碰 `settleTurn` 的抽签过滤，那需要单独一轮与地图会话解耦的评审。

---

## 7. 三条不可动摇的规则铁律（骨架必须继续成立）

| 铁律 | 现行实现 | 骨架如何保证 |
| --- | --- | --- |
| **被动必答事件不消耗行动力** | `resolveDeliberation` 不动 `player.ap` | 事件契约把 `consumesAp` 锁死为 `false`；写成 `true` 会被校验器报错 |
| **确认推行的政策下一季生效** | `enactPolicy` → `pendingPolicies`；`enterNextSeason` 才转 `activePolicies` | 迁移只补 `territory`，不动这两条队列；T8 用「中局待生效政策」「季初已生效政策」两个 fixture 分别钉住 |
| **已下达的本季命令不能撤回** | 政策确认后本季不可 `enact` 同 id；没有 undo 入口 | 读档/迁移都不回滚玩家命令；`state` 里没有可撤销记录，也没有「读档刷新随机」的捷径 |

---

## 8. 测试

| 文件 | 覆盖 | 结果 |
| --- | --- | --- |
| `tests/test-qx-core.js` | 既有 16 项必测 + 「测试17」骨架跨切面回归（版本、归属入档、事件池合契约、结算不碰疆界、旧档读入后照旧可玩、拒读不覆档） | **184 / 184** |
| `tests/test-qx-territory.js` | T1–T11：32 国初始归属、吞并楚晋郑蜀、琉球易主、飞地、非法 region/nation/海域 rid0、同 owner 幂等、批量原子性、输入不可变、新档往返、3 个真实 v1 fixture 迁移、未来/损坏档拒读不覆档、迁移后确定性、失败不覆自动档、8 季疆界零变化 | **146 / 146** |
| `tests/test-qx-event-contract.js` | E1–E7：现行朝议合契约、ID/选项数/文案边界、成本效果边界、人口与关系目标范围、触发季与条件白名单、注入串不当代码、归一化与运行时 `eff` 无损往返 | **96 / 96** |

跑法：`node tests/test-qx-territory.js` / `node tests/test-qx-event-contract.js`（纯 Node，零依赖）。

生产入口（`qunxiong-main-ui.design/pages/game-shell.html`）以 `file://` 打开实测：
QX 就位为 `qx-core/2`、`QXUI.state.territory` 32 块且自检通过、
`ownerOf(17)==="秦"`、`ownerOf(0)===null`、读自动档成功且不改动存储、
吞并 + 飞地 + 连跑两季 + 序列化往返全部正常、未来版本档被拒、**0 页面错误 0 控制台错误**。

---

## 9. 本轮做出的工程判断（理由记录）

1. **nation id 沿用国名，不另起编号。** 现有 `nations[].id` 已经是稳定标识；
   另起一套 ID 会造成两套身份源，且要重写 UI 的全部取名逻辑。`rid` 严格降级为显示索引。
2. **归属表用 `rid → nation id` 的稀疏对象，而不是「国 → rid 数组」。** 归属问题是
   「这块地归谁」，天然按块索引；反向视图（`nationRegions`）按需推导，不落盘。
   好处：无主地能自然表示，飞地/多块不需要任何特殊字段。
3. **同 owner 重复设置 = 幂等成功（`changed:false`），批量吞并含同 owner 的块 = 整批拒绝。**
   前者让读档重放 / 重复调用不会报错；后者避免「一半生效」的混合语义。
   两者刻意不同，已在 `§2.2` 写明。
4. **允许「失去最后一块」而不拦。** 灭国是规则里明确支持的终局状态（`GAMEPLAY_DECISIONS.md`：
   只有失去最后一块领土才算灭国），拦下它就等于把「一国一块」写死。
5. **不做连通性/飞地判定。** 没有邻接数据就不发明；`enclaveCandidates` 只列非本土块并注明。
6. **失败返回同一引用而不是抛异常。** 与既有 core 的 `{ok, error}` 风格一致，
   且让「输入未被改写」成为可断言的性质。
7. **`serialize` 里加了兜底迁移。** 只在内存状态缺 `territory` 或版本是合法旧版时补齐，
   已有 `territory` 的状态**一律不动**（不静默修补存档）。
8. **`snapshot` 暂不含 `territory`。** 现在没有任何 AI 规则读它，加进去只是无用状态；
   等真实战争接入时随该轮一起加。
9. **事件契约的白名单直接照抄运行时真正会施加的字段。** 不发明「将来也许用得上」的字段
   （例如 `flags`），免得契约和实现各说各话。
10. **条件只允许声明式比较（`>= <= == !=`）。** 不给正则、不给表达式字符串，
    从数据层杜绝「把文本当代码」。
