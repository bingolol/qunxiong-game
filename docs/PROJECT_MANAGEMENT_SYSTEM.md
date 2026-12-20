# 《群雄》项目管理制度（初稿）

> 建立：2026-09-30（opencode · 制度会话）。**状态：初稿，未经用户批准。**
> **事实校正轮 1（2026-09-30，Codex 独立验收后）**——修正了 4 处已过时的实时状态（玩法骨架已完工、动态地图阶段 1 已整合并初验、阶段 2 接入中、13 处旧框与三国名缺失已在合并产物修复），并明确「第一周强制」不追溯、Codex 不写项目文件、索引由 OpenCode 文件治理会话维护。
> **事实校正轮 2（2026-09-30，阶段 2 独立验收后）**——动态地图阶段 2 **已通过 Codex 独立验收**：四组测试 **485/485**、浏览器 `file://` 回归 **63/63**、原图可逆回退、琉球易主、秦吞并后内部旧界清理均有可复现证据。校正 §7.2 `CODE-04..07` 状态、§9.2 阶段 2 条目、§4.1 旧基线，并区分**正式资源**与**生成物**。**两轮校正均未改任何代码、测试、README、FILE_INDEX。**
> **事实校正轮 3（2026-09-30，恢复快照状态闭合）**——恢复入口已统一为 `stage2-backup/RESTORE.ps1`（`-Layer L1|L2`、**默认 dry-run**、`-Apply` 才写入、经 `$PSScriptRoot` 自寻项目根故**与 CWD 无关**），Codex 在项目工作目录独立跑 L1/L2，**11 条清单条目（L1 `files.length=3` + L2 `files.length=8`）sha256 全部通过**。真实快照只有两层：**L1 = 接入前**、**L2 = M2 浏览器测试修正后且内部旧边界修正前**；**不存在「M2 修正前」快照**。同时修正 §9.2/§9.3 中「无浏览器自动化回归脚本」与本文 §4.1 的 63/63 自相矛盾之处。
> ⚠ **旧数字勿引用**（阶段 2 残影修复前的基线）：`test-qx-map` **54** 项（现行 **59**）、四组合计 **480**（现行 **485**）、浏览器回归 **60**（现行 **63**）。
> **本文件含「实时状态快照」，有时效。** 快照基准时间：**2026-09-30**。凡带日期的行都是快照，不是常驻事实；**引用前先看 `_AGENT_SYNC.md` 顶部最新登记与 `FILE_INDEX.md` 的现行数字表**，与快照冲突时以它们为准，并顺手更新本文。
> 适用范围：`C:\Users\Administrator\Desktop\qunxiong` 项目全部并行会话。
> 配套模板：[`docs/templates/`](templates/) 四件套（`WORK_ITEM.md` / `ACCEPTANCE.md` / `ASSET_RECORD.md` / `BALANCE_REPORT.md`）。
> 与既有文件的关系：本文件**不替代** `AGENTS.md`（归属铁律）、`FILE_INDEX.md`（资产索引）、`_AGENT_SYNC.md`（协作登记）、`docs/FILE_GOVERNANCE_AUDIT.md`（治理证据）。它只补三件事：**任务怎么闭环、变更要跑什么、资产和数值怎么记**。
> 本文件不产生任何玩法规则。规则唯一出处仍是 `docs/GAMEPLAY_DECISIONS.md`；本文件里所有数字都标了「记录值」或「建议（未经用户批准）」。

---

## 0. 三条底线

1. **玩法与审美的方向权在用户。** 任何「已定 / 草案 / 暂缓」级别的改变、以及任何数值「定稿」，都不得由 agent 自行宣布。agent 可以提建议，必须标「建议」。
2. **一个主题只有一个权威文件。** 见 §2。发现第二套规则源就合并回去，不并行维护。
3. **没有证据的改动等于没做完。** 改动必须落在已登记的独占范围内，并附一条可复跑命令与其输出（§3、§4）。

---

## 1. 角色与决策权

| 角色 | 决定什么 | 不决定什么 | 交付物 |
| --- | --- | --- | --- |
| **用户** | 玩法方向、审美取舍、数值是否定稿、要不要做某功能、git 等不可逆动作的授权 | 不写代码、不跑实现 | 裁决（在 `_AGENT_SYNC.md` 记一条） |
| **Codex** | 设计、拆任务、分配独占文件范围、**独立验收**、代答一般性问题、排期与归档调度、提出「需改哪个文件」的要求 | **不承担项目文件的具体写入**（不改代码/测试/文档正文，索引由文件治理会话执行）；不代替用户做审美/玩法决定；不与实现会话共用「同一份测试输出」当验收证据 | 任务单（§3 步骤 1–2）、验收结论（§3 步骤 5–6）、给文件治理会话的**索引待办清单**（不是代改后的文件） |
| **OpenCode 会话** | 具体实现、跑测试、写 `verify/` `qa/` 报告、生成资产与预览；**文件治理会话**另负责 `FILE_INDEX.md` / `README.md` / `AGENTS.md` 的索引与文档事实维护 | 不自行扩范围、不改别人独占文件、不宣布规则定稿 | 代码 + 证据（§3 步骤 4）+ 完成标记 |

> **写权限归属（2026-09-30 明确）**：Codex 的产出是**要求、判据、验收结论、排期**；落到 `README.md` / `FILE_INDEX.md` / `AGENTS.md` / `docs/FILE_GOVERNANCE_AUDIT.md` 的实际写入由 **OpenCode 文件治理会话**执行。Codex 不应直接改这些文件（避免出现「验收者兼改被验收索引」）。

**并行会话规则**（沿用 `AGENTS.md` 与 `_AGENT_SYNC.md`，不新增流程）：

- 开工前读 `docs/GAMEPLAY_DECISIONS.md`、`FILE_INDEX.md`、`_AGENT_SYNC.md`；**新登记一律加在 `_AGENT_SYNC.md` 顶部**。
- 登记四要素：谁 / 独占写哪些路径 / 明确不动的路径 / 状态。
- 同一路径同时只能有一个持有者。`opencode-relay` 的文件租约（`dispatch_lease_acquire`）已可用，抢不到就**先停手**，发 `question` 给持有者，不要两边同时改。
- 别人的独占文件只读；发现了要写进「交接事项」，不要抢写。

**代答边界**：事实核查、风险提示、引用既有决定回答问题 → Codex 或任一 agent 可直接答。玩法、审美、定稿级别 → 只能回用户。

---

## 2. 单一真实来源

| 主题 | 唯一权威 | 现状（2026-09-30 实测） | 冲突时 |
| --- | --- | --- | --- |
| 已定玩法规则 | `docs/GAMEPLAY_DECISIONS.md` | 更新 2026-09-26，分「已定／草案／暂缓」 | 优先于 `FOUNDATION.md` / `HISTORY.md` / `PRODUCT.md` / 任何会话记忆 |
| 暂定数值 | `docs/DEMO_PARAMS.md` ↔ `assets/qx-core.js` 的 `QX.PARAMS` | 数值唯一运行时定义在 `QX.PARAMS`；人读说明在 `DEMO_PARAMS.md` | 两者**必须同一次改动一起更新**；文档不得反向覆盖规则条文 |
| 状态 / 事件数据契约 | `docs/GAMEPLAY_STATE_SCHEMA.md` | **2026-09-30 已完工**（`GAMEPLAY_SKELETON_READY`）：§3 存档版本迁移 / §4 **未实现清单** / §5 事件契约 `qx-event/1`；`tests/test-qx-event-contract.js` 按其 §5 写断言 | 契约变更必须同步改测试断言；**§4 标「未实现」的项不得被文档或代码当作已实现** |
| 唯一游戏入口 | `qunxiong-main-ui.design/pages/game-shell.html` | 快照 2026-09-30：**10 条外部引用 = 2 条 CDN（Tailwind browser 4.3.1、Lucide 1.8.0）+ 8 个 `assets/` 本地项**（`map-mask.js` `map-borders.js` `qx-core.js` `qx-ui.js` `qx-ui.css` `无错.png` + 阶段 2 新增 `qx-map.js` `qx-map-data.js`）+ 1 段内联脚本；**根目录 0 引用**。阶段 2 已接入并通过 Codex 独立验收，入口路径未变 | 旧入口已归档，不得复活 |
| 唯一状态源 | `assets/qx-core.js`（`QX.*`） | **`qx-core/2` 已完工并经独立复验**：新增 `state.territory.owner`（唯一归属真相源，`QX.ownerOf(state, rid)`）；`qx-ui.js` 与地图渲染层只读它 | 界面层与渲染层**不得自建第二套归属/状态**（`tests/test-qx-map.js` M2/M10 对此有源码级断言） |
| 改动前恢复快照 | `qunxiong-main-ui.design/preview/dynamic-map/stage2-backup/`（16 文件，含 `followup-20260930/`、两份 `MANIFEST.json`、`RESTORE.ps1`、两份 `RESTORE.txt`、`RESTORE-BORDER-FIX.txt`） | **本项目无独立 Git 下的唯一回退点**。恢复入口**统一为 `stage2-backup/RESTORE.ps1`**：`-Layer L1\|L2`、`-File <单文件>`、**默认 dry-run（只列动作，不写盘）**、必须 `-Apply` 才覆盖；经 `$PSScriptRoot` 向上自寻项目根（认 `qunxiong-main-ui.design` + `AGENTS.md`）故**与 CWD 无关**。快照基准前会逐一比对备份 sha256 与 `MANIFEST.json`，任一不符即**跳过且不碰该文件**。**现状：Codex 在项目工作目录独立跑 L1/L2，11 条清单条目哈希全部通过（L1 `files.length=3`，3 项将覆盖；L2 `files.length=8`，其中 6 项已与目标一致、2 项将覆盖）**。层级语义：**L1 = 接入生产前**（3 个文件）；**L2 = M2 浏览器测试修正后、内部旧边界修正前**（8 个目标）；**不存在「M2 修正前」快照**。⚠ 计数口径：**3 + 8 = 11 条清单条目**，其中 `game-shell.html` / `qx-ui.js` / `qx-ui.css` 三个路径在两份清单里各出现一次，故**唯一目标路径为 8 个，但校验条目为 11 条**——引用时别把 11 误写成 8 或 10 |
| 资产归属 | `FILE_INDEX.md`（索引）＋ `docs/templates/ASSET_RECORD.md`（台账模板） | 索引已有生产/非运行时/预览/归档四类；**台账实例尚未建立** | 新增资产先登记再引用 |
| 治理证据与待清理候选 | `docs/FILE_GOVERNANCE_AUDIT.md` | 2026-09-30 首轮；每轮完工追加 | 结论分「已验证 / 待确认」 |
| 协作登记 | `_AGENT_SYNC.md` | 762 行 / 115 KB（本会话登记前实测；登记后 788 行） | 顶部追加；历史段落不改写、不删除 |
| 制度与模板 | 本文件 + `docs/templates/**` | 本轮新建 | 与 `AGENTS.md` 冲突时以 `AGENTS.md` 为准，并把冲突列交接 |

**禁止第二套规则源——本项目已出现过的四种形态**（都是真实教训）：

1. **事件**：`tools/event-workbench/` 导出 `qx-event-draft/1` 草稿 → 必须过 `node tests/test-qx-event-contract.js`（目标白名单、`eff` 白名单、不把文本当代码）→ 才可并入 `QX.PARAMS.events`（运行时标记 `qx-event/1`）。草稿 ≠ 规则。
2. **存档**：`tests/fixtures/save-v1-*.json` 是**测试夹具**（改动前真实序列化出的 `qx-core/1` 档），不是第二套状态定义。领土/事件/关系字段只在 `QX` 内存在。
3. **界面 / 地图渲染**：`qx-ui.js` 渲染 `QX` 状态；动态地图渲染层（`assets/qx-map.js`）只经 `QX.ownerOf(state, rid)` 读归属，**不存任何归属状态**（`tests/test-qx-map.js` M2/M10 已把这条钉成断言）；`preview/**` 的成果在 Codex 验收前不冒充正式资源。
4. **魔法数**：写在 `game-shell.html` 内联脚本、`verify/` 脚本、`qa/` 脚本里的常量必须注明出处（`QX.PARAMS` 键名 / 测试常量 / 硬编码 UI 尺寸），否则后续无法判断它是规则还是测试假设。

---

## 3. 工作流

七步。每步给最小交付物、状态与退出条件——**不满足退出条件不进入下一步**。

| # | 步骤 | 谁 | 最小交付物 | 退出条件 |
| --- | --- | --- | --- | --- |
| 0 | 预读 | 全体 | 读完 `AGENTS.md`、`GAMEPLAY_DECISIONS.md`、`FILE_INDEX.md`、`_AGENT_SYNC.md` 顶部 | 能说出本任务的规则依据与禁动范围 |
| 1 | 提案 | Codex | 一段 `docs/templates/WORK_ITEM.md`（含**不做什么**） | 用户/Codex 认可目标与边界；涉及玩法则已获用户确认 |
| 2 | 定义验收 | Codex | 一段 `docs/templates/ACCEPTANCE.md`：可执行判据 + 跑法 + 证据落点 | 判据能在改代码前写成断言（不是「看起来对」） |
| 3 | 分配独占范围 | Codex | `_AGENT_SYNC.md` 顶部新登记：独占写 / 不动 / 状态 | 无路径与他人在册登记重叠；必要时加文件租约 |
| 4 | 实现 + 证据 | OpenCode | 改动 + **证据三件套**：① 跑的命令 ② 输出摘要（PASS/FAIL 计数或退出码）③ 落点文件路径 | §4 变更门槛对应的最小测试集全绿 |
| 5 | 独立复验 | 非实现者的会话 | 复跑命令 + 自己的结论（不得只引用实现者的 PASS 文本） | 复验者的结论与验收判据逐条对齐 |
| 6 | 接受 / 退回 | Codex | 接受：完成标记（`*_READY`）+ **索引待办清单**<br>退回：**三段**——哪条判据不成立 / 最短复现 / 期望结果 | 接受则进 7；退回则回到 4 或回到 1（范围错就回 1） |
| 7 | 索引与归档 | **OpenCode 文件治理会话**（Codex 只给待办清单，不代写） | 更新 `FILE_INDEX.md`（归属）/ `README.md`（对外事实）/ 必要时 `AGENTS.md`；动过归属的追加 `FILE_GOVERNANCE_AUDIT.md`；必要时可逆归档 | 别人能只靠索引找到新文件；归档有 `MANIFEST` + 幂等恢复脚本 |

**几条硬约束**

- **先定验收再实现**。判据写不出来，说明提案没想清楚，回步骤 1。
- **证据三件套缺一不可**；截图只是辅助，不算通过依据。已有反例：`qa/demo-acceptance/` 首轮 4 项失败**全部是测试脚本错误**，若只看「有报告」就会误判。
- **不退化为弱化断言**。为了让测试变绿而把断言改成「只要不报错就算过」，等于没测（`qa/demo-acceptance/README.md` 已明写此规则）。
- **完成标记命名**：沿用现状惯例 `*_READY` / `*_FIXED`（`GAMEPLAY_SKELETON_READY`、`DYNAMIC_MAP_STAGE1_READY`、`EVENT_WORKBENCH_ACCEPTANCE_FIXED`、`GAMEPLAY_QA_FOG_READY`、`FILE_GOVERNANCE_AUDIT_READY`）。标记只是名字，**必须同时给出文件路径**。
- **同时并行多个会话时**：每会话一份登记，不合并；冲突按步骤 3 停手处理。

---

## 4. 测试分层与变更门槛

### 4.1 现有可跑入口（Node v24.14.1；测试计数为 2026-09-30 快照）

| 层 | 命令 | 覆盖 | 结果与来源 |
| --- | --- | --- | --- |
| L1 规则单测 | `node tests/test-qx-core.js` | 17 组：三季连跑 / 秋冬产粮 / 朝议阻止结算 / 政策下季生效 / 资源 ≤0 拦截 / 确定性 / 存读档 / 32 国统一结算 / 秦归零终局 / 外国关系不进钱粮 / 自动档恢复 / AI 付全成本 / 情报粗粒度 / 领土跨切面回归 | **184/184**（2026-09-30，Codex 独立复跑 + 本会话复跑一致） |
| L1 领土 + 存档迁移 | `node tests/test-qx-territory.js` | T1–T11：32 国初始归属逐块核对 / 一国多块 / 飞地 / 吞并 / 非法 rid / 幂等 / 批量原子 / 输入不可变 / 3 个真实 `qx-core/1` 档迁移 / 未来版本与损坏档拒读不覆档 / 结算 8 季归属零变化 | **146/146**（同上，Codex 独立复跑 + 本会话复跑一致） |
| L1 事件契约 | `node tests/test-qx-event-contract.js` | E1–E7：现行 6+2 项朝议全过契约 / ID·选项·成本效果·目标范围 / 注入串不当代码 / 声明形↔运行时 `eff` 无损往返 | **96/96**（同上，Codex 独立复跑 + 本会话复跑一致） |
| L1 动态地图契约 | `node tests/test-qx-map.js` | M1–M10：清单结构完整（66 项字形）/ **清单无第二套归属源** / `file://` 安全（无 fetch·XHR·import）/ 字形图集内联 data: URI / 国界段只引用合法 rid 且无合成补段 / 朱砂只给玩家 / geo 为 text 前缀 / 低接触对不画红线 / rid↔名称一致 / 渲染器只读 `ownerOf`；**M12a–M12e 残影守门**（同 owner 内部不残留旧双线国界） | **59/59**（残影修复后新增 5 项守门断言；**旧 54 项为修复前基线，勿引用**）。本会话 2026-09-30 复跑 59 全绿，与文件治理/Codex 数字一致 |
| L2 浏览器 `file://` 玩法 | `node verify/qx-gameplay-verify.mjs` | 启动 / 朝议闸门 / 地图与题款 / **动态归属地图接管（M2 + M2b）/ 原图完好（M5b）与可逆回退（M5c）/ 静态国界层让位（M4）/ 命中多国 / 顶栏六项** / 资源行动与政策 / 三季闭环与秋季 ×1.5 / 情报隐私（FG1–FG4）/ 存读档与损坏档 / 终局接线 / 窄屏 | **63/63**，`verify/qx-gameplay-report.{md,json}`（报告时间 2026-09-29T19:33:10Z = 本地 2026-09-30 03:33）+ `shots/` 15 张。**已不再是过时基线**；旧 60 项为残影修复前（M2 修正前）基线，勿引用 |
| L3 黑盒验收 | `node qa/demo-acceptance/run.mjs` | 20 用例，仅通过真实浏览器 UI 操作，不读内部状态 | `total=20 pass=18 fail=0 waiting=0 manual=2`，**最新 run 仍为 `20260927-085901`**（早于 `qx-core/2` 与阶段 2）→ **属过时基线，本轮未重跑**；`qa/demo-acceptance/README.md:40` 仍写 `20260926-213203`，落后两轮（已记审计 §6） |
| L4 地图契约 | `python probe.py` | 32/32 形心 / 海点 / 契约键 / `PROV` 空 / `NAMES` 对齐 | 归档轮 EXIT=0。⚠ **它会写 `mask.png` / `map-*.js`**，只在动**旧**生成链时跑；阶段 2 走新链 `_seed-tmp/dm1..dm18`（`dm4-merge.py` / `dm7-genassets.py` 等），**不经过 `probe.py`** |
| L5 独立预览自验 | `node tools/event-workbench/verify/run.mjs`；`preview/<任务>/` 内自验脚本 | 事件工坊 55 项；动态地图各阶段自校验 | 工坊 **55/55**（连续 2 次 exit 0）；动态地图阶段 1 已被 `dm5-signoff.py` 逐项签认并经 Codex 检查预览、初步通过 |
| L6 阶段 2 视觉与验收证据 | `verify/dynamic-map/QA-STAGE2.md` + 22 个文件（QA 报告 + 同视口截图/前后对照） | 开局 / 秦吞楚晋郑蜀 / 琉球易主 / 旧 `qx-core/1` 档读入 / 窄屏 900px / 残影修复前后同视口对照 | **已通过 Codex 独立验收**（2026-09-30，`DYNAMIC_MAP_STAGE2_READY` + `DYNAMIC_MAP_STAGE2_GHOSTFIX_20260930`）：四组 485/485、浏览器 63/63、0 页面错误 0 控制台错误 0 本地资源失败，**原图可逆回退、琉球易主、秦吞并后内部旧界清理均有可复现证据** |

> **快照基准 2026-09-30（现行）**：四组 L1 = `184 + 146 + 96 + 59` = **485/485**（Codex 独立复跑 + 文件治理会话复跑 + 本会话复跑三方一致）；L2 = **63/63**（`verify/qx-gameplay-report.md`，2026-09-30 03:33 本地）。**L3 仍是 2026-09-27 的 20 用例基线，尚未在 `qx-core/2` + 阶段 2 之上重跑**——这是当前唯一未刷新的测试层。

### 4.2 变更类型 → 必跑最小集

| 变更 | 必跑 | 条件性追加 |
| --- | --- | --- |
| 结算 / AI / 规则逻辑（`qx-core.js`） | L1 三件 + L2 | 破坏性改动 + L3；动存档字段 + 迁移用例 |
| 领土归属（`state.territory` / `ownerOf`） | `test-qx-territory` + `test-qx-map` | 改归属真相应同时跑 L2（渲染与结算都要过） |
| 动态地图渲染（`assets/qx-map*.js`、页面地图段） | `test-qx-map` + L2 | 视觉改动 + 同视口截图对照（`verify/dynamic-map/` 范式）；**吞并/易主类改动必须让 M12a–M12e 残影守门与 L2 的 M4/M5c 通过** |
| 动态地图**生成物**（`qx-map-data.js` / `qx-map-terrain.png` / `qx-map-glyphs.png`） | 改生成器 `_seed-tmp/dm*.py` 后重跑 + `test-qx-map` + L2 | 生成器改动须保留 `preview/dynamic-map/terrain-with-old-borders.png` 这个逐像素还原点 |
| 数值参数（`QX.PARAMS`） | L1 + L2 + 一份 `BALANCE_REPORT`（§6） | 改动季节倍率或关系权重 + 三情境重跑 |
| UI 展示 / 布局 / 交互 | L2 | 窄屏相关 + L3 的 `narrow-screen`；触及面板结构 + L3 |
| **纯文案 / 排版修正（不改数字、不改结构、不改判据）** | L2 即可；**不新增镜像断言** | 若文案改变玩家对规则的误解（如把「行动力耗尽不结束」写反）→ 升级为规则级变更 |
| 地图 / 边界 / mask / 底图（旧链） | L4 `probe.py` + L2 的地图前两项 | 视觉改动 + `preview/` 内自验；接入主页面另需 Codex 验收 |
| 存档 schema（`VERSION`） | L1 领土/迁移（含 `tests/fixtures/`）+ L2 存读档项 | 新增迁移路径必须加旧档 fixture |
| 事件 / 内容导入 | L1 事件契约 + 工坊自验 | 并入 `QX.PARAMS.events` 后再跑 L1 全量 + L2 |
| 资产移动 / 归档 / 重命名 | 引用扫描 + 进程核查 + 归档后校验（`FILE_GOVERNANCE_AUDIT.md` §9 五步） | 碰旧生成链 + L4；碰新生成链 + `tests/test-qx-map.js` |

### 4.3 Bug 门槛

修一个 bug 必须同时留下三样：**最短重现步骤**（在哪个文件/哪条命令）、**会失败的断言**、**修复后仍绿的回归断言**。三者写在同一个测试文件里。**没有回归测试的修复不算完成。**

例外（避免制度变成形式主义）：错别字、颜色微调、间距、纯装饰删减——不制造镜像测试，只需在交付里说明改了什么、为什么不需要新断言。

### 4.4 任何交付的最低门槛（**自本制度生效后的新交付起适用，不追溯**）

1. 改动落在 `_AGENT_SYNC.md` 已登记的独占范围内；
2. 至少一条与变更类型匹配的可跑命令，及其输出摘要；
3. 证据落点路径（报告/截图/fixture）；
4. 完成标记 + 明确列出**未做**的部分。

**不追溯原则（重要）**：本制度 2026-09-30 生效时**已在进行中**的工作项（玩法骨架、动态地图阶段 1/2、文件治理首轮等）**不要求回头补齐新格式**；它们按各自已登记的范围与当时约定的证据交付即可。本制度只对**生效后新开工**的工作项生效，已有历史登记不回头改写、不追加「本应补某文件」的追责。

---

## 5. 文档层级

| 层 | 载体 | 负责人 | 更新触发点 | 优先级 / 冲突规则 |
| --- | --- | --- | --- | --- |
| 1 玩家可读玩法说明 | **缺**：目前只有页面内「图例」模态（`game-shell.html:1095-1107`） | Codex 起草 → 用户定范围 → 文件治理会话写入 | 规则「已定项」变化或数值定稿 | 不得夹带未定方案；面向玩家，不写实现细节 |
| 2 设计决定 | `docs/GAMEPLAY_DECISIONS.md` | 用户决定、Codex 记录 | 每次讨论形成新决定 | **最高**。与旧文档冲突以此为准 |
| 3 数值参数 | `docs/DEMO_PARAMS.md`（+ `QX.PARAMS`） | 规则层会话（`gameplay-skeleton` 已于 2026-09-30 完工；后续改动另开工单） | 与 `QX.PARAMS` 同一次改动 | 保留「演示数值，尚未定稿」字样，直到用户定稿 |
| 4 状态 / 事件契约 | `docs/GAMEPLAY_STATE_SCHEMA.md`（**已完工**，2026-09-30） | 规则层作者 | 状态字段、事件 `eff`、目标白名单变化 | 是 L1 断言的依据；测试与契约必须同步；**§4「未实现」清单是判断「能不能说已做」的唯一依据** |
| 5 开发运行说明 | `README.md`（上手）、`AGENTS.md`（归属铁律）、`FILE_INDEX.md`（逐文件归属） | 文件治理会话 / 各会话 | 对外事实变化（入口、命令、目录树、归属） | `AGENTS.md` 是归属唯一权威，README 只做导航 |
| 6 测试报告 | `verify/*.md\|json`、`verify/dynamic-map/**`、`qa/**/report.*`、`tests/**` | 各会话自产 | 每次跑测 | **报告是记录值，不是规则**；不得用报告里的数字改规则；引用时必须带报告名与时间 |
| 7 资产登记 | `FILE_INDEX.md` + `docs/templates/ASSET_RECORD.md` | 地图/审美会话 + 文件治理 | 资产新增 / 移动 / 接入 / 归档 | 登记先于引用 |
| 8 版本变更记录 | **缺**：目前散在各会话的「完工登记」与报告头 | Codex 排期 → 文件治理会话写入 | 有版本号变更时 | 待办：后续汇总到 `docs/CHANGELOG.md`（本轮不建） |

**建新文档的门槛**：先回答「为什么不能放进现有某一层」。现存 `HISTORY.md` / `FOUNDATION.md` 已是历史稿——**只标过时、不再维护、不复制内容**（`FOUNDATION.md:42` 的过时描述待有独占权时修，见 §9）。

**关于 `preview/dynamic-map/stage2-backup/`（阶段 2 恢复快照）**：

- 性质：它是**恢复快照**，不是预览草稿，也不是可清理的临时目录。**本项目无独立 Git**（git 根在 `C:\Users\Administrator`，本项目 0 跟踪文件），因此它是**当前唯一能让生产文件回到接入前状态的凭据**——快照基准由 `_seed-tmp/dm6-backup.py` 生成，`MANIFEST.json` 记 sha256 并列出 `protected_untouched` 白名单。
- 结构：快照 2026-09-30 共 16 个文件 = `stage2-backup/`（`game-shell.html` `qx-ui.js` `qx-ui.css` + `MANIFEST.json` + `RESTORE.ps1` + `RESTORE.txt`）＋ `followup-20260930/`（8 个目标对应的备份 + `MANIFEST.json` + `RESTORE.txt` + `RESTORE-BORDER-FIX.txt`）。
- **恢复入口已统一**：`.\RESTORE.ps1`（位于 `stage2-backup/`，**两个层级共用**）。用法：`-Layer L1`（默认）/ `-Layer L2`、可加 `-File <路径>` 只还原单个文件；**默认 dry-run，只打印「将做什么」，不写任何文件**；确认后才加 `-Apply`。脚本从 `$PSScriptRoot` 向上寻找项目根，**从任何工作目录执行都可用**。两份 `RESTORE.txt` 现只作人类导读，**其中的旧 `Copy-Item` 命令已标注失效，不要照抄**。
- **哈希纪律**：执行前脚本逐一比对备份与 `MANIFEST.json` 的 sha256，不符即**跳过且不动该文件**；`-Apply` 后再回读校验并打印 applied / no-op / skipped。**Codex 已在项目工作目录独立跑 L1 与 L2 的 dry-run，11 条清单条目（L1 3 + L2 8）`SRC_OK` 全为 `True`，无警告**。
- **层级语义（勿再写错）**：**L1 = 接入生产前**；**L2 = M2 浏览器测试修正后、内部旧边界修正前**。`followup-20260930/MANIFEST.json` 的 `NOT_taken_before` 字段明确记录：**不存在「M2 修正前」的快照**——M2 是在 M2 修正**之后**才拍的 L2 快照。
- 同级 `preview/dynamic-map/terrain-with-old-borders.png` 是**残影修复前地形的唯一逐像素还原点**（`dm7-genassets.py` 第 140 行写出、第 143 行才做旧描线带剔除），L2 清单用 `backup_abs` 指向它，同样不得清理。

---

## 6. 数值分析

### 6.1 参数台账（唯一权威 = `QX.PARAMS`；本表是人读索引）

「建议范围」列**全部是建议，未经用户批准**；「来源」写清是哪条规则或哪段代码。

| 参数 | 单位 | 现值 | 建议范围（未经批准） | 来源 | 影响 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| `apPerSeason` | 点/季 | 3 | 2–3 | 决定「每季 2–3 点」已定；切片取 3 | 限制主动行动数，耗尽不终局 | 演示（方向已定） |
| 开局银两 / 粮仓 / 兵力 / 名望 | 万两 / 万石 / 万 / 无 | 480 / 400 / 24 / 60 | 待观察后定 | 演示参数 | 初始缓冲决定失败速度 | 演示 |
| `seasonGrainMul` | 倍 | 1.0 / 1.0 / 1.5 / 0.6 | 冬季不宜 <0.5 | 决定「秋高冬低、四季皆有产出」已定 | 粮入库 | 演示（方向已定） |
| `income.silverFlat` / `silverPerPop` | 万两；万两/万人 | 6 / 0.115 | — | 银＝基数＋人口＋政策（关系**不进**公式，已定） | 银岁入 | 演示 |
| `income.grainFlat` / `grainPerPop` | 万石；万石/万人 | 10 / 0.155 | — | 同上 | 粮入库 | 演示 |
| `upkeep.silverPerTroop` / `silverPerPop` | 万两/季 | 1.05 / 0.032 | — | 常备军耗银已定 | 银支出 | 演示 |
| `upkeep.grainPerTroop` / `grainPerPop` | 万石/季 | 1.55 / 0.045 | — | 同上 | 粮支出 | 演示 |
| `nobleGrainPerPoint` | 倍/点 | 0.002（相对 50） | — | 关系只影响相关事务（已定） | 粮产微调 | 演示 |
| 冲突损耗 | 万兵、万两/强度/季/方 | 兵 1.2、银 3；西戎强度 2、匈奴 1 → 秦合计 **3.6 万兵 / 9 万两 每季** | 观察窗建议 ≥12 季 | 演示（不涉疆界变动） | 兵与银的持续压力 | 演示（**待复核**） |
| 募兵 | AP/银/粮/兵 | 1 / −8 / −6 / +3 | — | 主动行动切片 | 兵与豪绅 | 演示 |
| 赈济 | AP/粮 | 1 / −15（人口 +1、名望 +3、豪绅 +4） | — | 同上 | 人口与名望 | 演示 |
| 派使者 / 派探报 | AP/银/关系 | 1 / −6 / +8；1 / −5 / −3（25% 概率再 −1） | — | 情报层级 0/1/2 已定 | 情报与邦交 | 演示（⚠ 关系基数 −3 未写进 `DEMO_PARAMS.md` §3 表，见 §9） |
| 情报档宽 | 万人/档 | 使者：兵 10 / 人口 20；探报：兵 5 / 人口 10 | 不得细到可反推 | 「只给估计」已定 | 他国信息 | 已定（粒度）/ 演示（数值） |
| 政策 3 项 | 万两 | 奖励耕战 30（粮 +10%）、军功爵 20（募兵耗银 −30%、耗粮 −20%）、平准关市 25（银 +12%） | — | 政策下季生效已定 | 三季后的产出结构 | 演示 |
| 反对系数 | 倍 / 每季万两 | 成本 ×(1+0.6·opp)；效果 ×(1−0.25·opp)；另 +4·opp 万两/季 | — | 「反对可有代价」已定 | 政策实际收益 | 演示 |
| `popBound` / `popMin` | 万人 | 20 / 5 | — | 单项人口效果上限 / 地板 | 赈济、灾害、占领 | 演示 |
| `seed` | 整数 | 20260926 | 固定 | 确定性 RNG（存档含 `rngState`） | 同档同决策同结果 | 已定（机制） |

### 6.2 观察方法（可复现）

1. **固定种子**：`QX.PARAMS.seed = 20260926`；结算内消费顺序固定（先各国 AI 按 nation index，再冲突，再事件/纪事）→ 同档同决策必得同结果（`DEMO_PARAMS.md` §9）。
2. **同一决策脚本**：把「玩家怎么做」写成一份可复跑脚本并写进报告——每季固定顺序：处理全部朝议 → 按固定优先级选 ≤ `apPerSeason` 个主动行动 → 政策按固定节奏提出/推进。**三套脚本**：
   - `worst` 最差：只被动应付，不主动行动；
   - `typical` 典型：银粮偏紧时赈济、边患重时募兵、有余量时提政策；
   - `best` 乐观：早期变法 + 扩军 + 通商。
3. **时长**：至少 **4 季完整春夏秋冬**；再跑到 **≥20 季（约 5 年）**，必要时 40 季。
4. **每季记录**：银两 / 粮仓 / 兵力 / 名望 / 人口；政策生效与 `opp`；三类关系的要点；AI 国危机与兵力；天下纪事条目数；预览与季报是否提前告知了关键因果。
5. **判定三问**（每套脚本都要回答）：
   - 失败原因**是否可被玩家提前看见**？
   - 是否存在**不可逆死局**（本季某动作之后任何后续都无法翻身）？
   - 玩家能否用自己的语言**解释收支变化**（对照季报明细 vs 实际结算）？
6. **已知观察（记录值，来自 `qa/demo-acceptance/WHITEBOX_REVIEW.md` 与 `qa/demo-acceptance/README.md`，本轮未复跑）**：不募兵时秦约第 **8 季**兵力归零；粮触底约需 **28 季**；开局压力集中在**兵**而非粮（两条冲突合计 3.6 万兵/季）。→ **建议（未经批准）**：最差情境观察窗设为 12 季，典型/乐观各跑 20 季。
7. **产出落点**：`docs/templates/BALANCE_REPORT.md`；报告目录建议 `verify/balance/<YYYYMMDD>-<seed>/` —— **该目录归属待文件治理 / Codex 确认**，本轮只给模板，不新建目录、不抢写索引。
8. **谁能改状态**：数值从「候选」变「已定」**只能由用户确认**。agent 不得自行删掉 `DEMO_PARAMS.md` 的「演示数值，尚未定稿」字样。

---

## 7. 固定资产 / 数字资产管理

### 7.1 先分清两个词

- **项目固定资产** = 本仓库里的图片、地图数据、字体、音频、代码生成物、报告与截图（**本节管**）。
- **游戏内银粮资源** = §6 的数值抽象（**不在台账里**，也不进版本控制）。

### 7.2 现状台账首版（一物一 ID；字段格式见 `docs/templates/ASSET_RECORD.md`；快照 2026-09-30）

| ID | 文件 / 目录 | 角色 | 当前引用方 | 状态 |
| --- | --- | --- | --- | --- |
| `MAP-SRC-01` | `无错.png`（根，1536×1024） | 底图**源图** | `_seed-tmp/seg_v2.py:11`、`gen-borders.py:29`（历史 `borders_v4*.py`） | 源（禁覆盖） |
| `MAP-MASK-01` | `mask.png`（根） | R=rid 领土掩膜 | `gen-borders.py:28`、`probe.py:17` | 生成链产物（旧链） |
| `MAP-JS-01` | `map-mask.js`（根） | mask base64 + `MASK_NAMES` | `gen-map-mask.py` 写 / `probe.py:56` 读 | 生成链产物（旧链） |
| `MAP-JS-02` | `map-borders.js`（根） | 国界 SVG path | `gen-borders.py` 写 / `probe.py:46` 读 | 生成链产物（旧链） |
| `APP-ASSET-01..03` | `assets/{无错.png, map-mask.js, map-borders.js}` | 运行时本地依赖 | 主页面 | 正式 |
| `CODE-01..03` | `assets/{qx-core.js, qx-ui.js, qx-ui.css}` | 规则层 / 界面层 / 样式 | 主页面 | 正式（`qx-core.js` = `qx-core/2` 已完工；`qx-ui.js/css` 于 2026-09-30 被阶段 2 改过） |
| `CODE-04` | `assets/qx-map.js`（≈18.7 KB） | **正式（手写）** 动态归属地图渲染器：`QXMAP.init/render`，运行时把 `#mapBg` 的 href 换成地形层；归属一律走 `QX.ownerOf(state, rid)`，渲染器不存归属状态 | 主页面 `<script>`；`tests/test-qx-map.js:87` 存在性校验 | **正式 · 已通过 Codex 独立验收**（2026-09-30） |
| `CODE-05` | `assets/qx-map-data.js`（≈200 KB） | **生成物 · 勿手改** 动态地图清单：66 项字形 + 1507 国界段 + 内联字形图集/掩膜/地形 `data:` URI。改它等于改生成器输出 | 主页面 `<script>`（消费方 `qx-map.js`） | **正式 · 已验收**；生成器 `_seed-tmp/dm4-merge.py`（整合 B 成果）→ `dm7-genassets.py`（写出）。含 `owners`/`dominion`/`territory` 字段计数 = **0**（已核实） |
| `ASSET-04..05` | `assets/qx-map-terrain.png`（≈443 KB）、`assets/qx-map-glyphs.png`（≈79 KB） | **生成物 · 勿手改**，且**主页面不直接引用**：`file://` 下不能用 `fetch`，故两者在生成阶段被内联成 `data:` URI 写进 `qx-map-data.js`（消费点 `qx-map.js:410`）。**它们不在 HTML 的 8 条引用内，不要当「可单独替换的引用」** | `qx-map.js:410` 消费 / `dm7-genassets.py` 写 / `dm13-locate.py` 读 / `tests/test-qx-map.js:87` 存在性校验 | **正式 · 已验收**；地形层旧手绘双线国界已按 `BAND_R=6` 剔除（M12a–M12e 守门 + L2 的 M2/M2b/M4/M5c 覆盖） |
| `PREVIEW-DM-01` | `preview/dynamic-map/**`（79 文件 / ≈10.4 MB） | 阶段 1 独立预览 + **阶段 2 的生成源与证据**，仍保留 | 无运行时引用；被 `dm4-merge.py` / `dm7-genassets.py` 等新生成链读取 | 预览（**阶段 2 已接入并通过 Codex 独立验收**；阶段 1 成果已进生产 `qx-map*`）。内含 `labels-b/`（B 成果本地副本）、`stage2-backup/`（恢复快照）、`terrain-with-old-borders.png`（残影修复前唯一逐像素还原点）、`DYNAMIC_MAP_STAGE1_READY.md` / `DYNAMIC_MAP_STAGE2_READY.md` / `QA-STAGE2.md` |
| `SNAP-01` | `preview/dynamic-map/stage2-backup/**`（16 文件） | **恢复快照**：接入生产前（L1）与「M2 修正后 / 内部旧界修正前」（L2）两层的生产文件备份 + 两份 `MANIFEST.json`（sha256 + `protected_untouched`）+ 统一入口 `RESTORE.ps1` + 两份导读 `RESTORE.txt` + `RESTORE-BORDER-FIX.txt` | `dm6-backup.py` 写；`RESTORE.ps1` 从 `$PSScriptRoot` 自寻项目根，按 `MANIFEST` 校验后还原 | **不可清理**（本项目无独立 Git 的唯一回退点）。**恢复入口已统一为 `RESTORE.ps1`（默认 dry-run、与 CWD 无关）**，Codex 在项目工作目录实跑 L1/L2 dry-run：**11 条清单条目哈希全通过（L1 3 + L2 8）**。**不存在「M2 修正前」快照** |
| `PREVIEW-LAB-01` | `preview/dynamic-map-labels/**` | 66 项字形与校对源数据（**已整合进阶段 1/2 产物**；B 的 13 处旧框错误与三国名缺失在**合并产物中已修复**） | `preview/dynamic-map/labels-b/` 副本 → `dm4-merge.py` | 预览（目录仍属 B 会话禁动范围；其历史 `labels.json` 数据问题**不再是待裁定项**，仅作历史留档） |
| `DES-INK-01..03` | `assets/舆图-绢本*.png` | 底图变体，**主页面零引用** | `_seed-tmp/gen-map-ink*.py`、`probe_*.py` | 预览（审美会话禁动范围） |
| `DES-THEME-01` | `assets/shell-themes.css` | 主题变量已成孤儿（已内联进页面） | 仅该文件自身注释 | 归档待裁决（审计 C3） |
| `FONT-01` | **无自有字体文件**（系统字体栈） | 正文/标题 | 页面 CSS | 现状；候选 `fallback-kaiti/` 在 `PREVIEW-LAB-01` 内 |
| `AUDIO-00` | **无音频资产**（「乐·开」是占位） | — | — | 缺口，不得编造 |
| `TOOL-EVT-01` | `tools/event-workbench/**` | 事件草稿工具 | 人工 | 工具（非游戏资产） |

### 7.3 铁律

1. **源文件不可覆盖**：源图与生成链产物在覆盖前先复制到 `_archive/<日期>-<原因>/` 并写 `MANIFEST`。
2. **未核引用不得移动**：引用扫描（`rg`）+ 进程核查 + `opencode-relay/.runtime/` 会话声明，三者齐了才动；操作规范沿用 `docs/FILE_GOVERNANCE_AUDIT.md` §9（清单 → 扫描 → 进程 → 恢复方式 → 校验）。
3. **运行时目录只放实际引用**：`assets/` 只放主页面真正引用的文件（`AGENTS.md` 已有此条）；现 `assets/` 有 4 项非运行时遗留，属审计 C1–C3，**记待办不擅自清理**。
4. **预览不得冒充正式**：`preview/**` 与 `qx-*` 资产不互换；接入要 Codex 验收 + 更新 `FILE_INDEX.md`（由文件治理会话执行）。**「验收中」不得写成「已通过」**；反之，验收通过后也应把「验收中」措辞改掉（阶段 2 两条记录就是这样被接力的）。
5. **归档必须可逆**：`MANIFEST.json`（`moved` / `failed` / `kept` / `pending`，本项目现行做法再加 `sha256` / `protected_untouched`）+ 幂等还原入口（范本：`_archive/legacy-game-2026-09-26/restore.ps1`、`stage2-backup/RESTORE.ps1`）。**本项目不受 git 跟踪，可逆性只能靠「先复制再移动 + MANIFEST」**；因此 `preview/dynamic-map/stage2-backup/` 这类改动前快照是当前**唯一**回滚手段，不得当垃圾清理。**还原入口本身也是资产**：必须满足①**单一入口**（不要让几份手写 `Copy-Item` 说明并存）、②**与 CWD 无关**（从 `$PSScriptRoot` 定位，别依赖「先 `cd` 到某目录」）、③**默认 dry-run + 显式 `-Apply`**、④**执行前逐项校验备份哈希，不符即跳过**。范本 `RESTORE.ps1` 四条齐备。
6. **正式资源 ≠ 生成物**：`qx-map.js` 是手写正式代码（改它要跑测试）；`qx-map-data.js` / `qx-map-terrain.png` / `qx-map-glyphs.png` 是**生成物**，改它们等于改生成器输出——必须回到 `_seed-tmp/dm*.py` 重跑，否则下次生成即丢失。**「在 `assets/` 里」不等于「可以手改」**，登记时必须写清这一列。
7. **来源与许可**：外部素材必须记来源与许可；许可未知记「待确认」，不得进运行时。
8. **校验值**：关键资产（源图、`map-mask.js`、`map-borders.js`、`qx-map-data.js`）记录 sha256/字节数，防「同名不同内容」的静默覆盖（范本：`preview/dynamic-map/stage2-backup/MANIFEST.json`）。

---

## 8. 版本、存档与发布

### 8.1 三个版本号，互不替代

| 版本 | 现状 | 规则 |
| --- | --- | --- |
| **代码版本** | **不存在**。项目无独立 git：`git rev-parse --show-toplevel` = `C:/Users/Administrator`，`git ls-files Desktop/qunxiong` = 0 条 | 建议在项目根 `git init` + `.gitignore`（排除 `opencode-relay/.runtime/`、`_seed-tmp/preview/`、`_seed-tmp/cdp-profiles/`、`node_modules/`、`_archive/**/shots/`）。**本轮不执行**，等用户/Codex 授权 |
| **内容版本** | `QX.PARAMS`（无独立版本号，靠 `DEMO_PARAMS.md` 文字声明）；事件 schema：运行时 `qx-event/1`，工坊草稿 `qx-event-draft/1` | 数值改动必须同改 `DEMO_PARAMS.md`；草稿进规则前必须过契约测试 |
| **存档 schema** | `VERSION = "qx-core/2"`，**2026-09-30 已完工**（`GAMEPLAY_SKELETON_READY`）；`KNOWN_SAVE_VERSIONS = ["qx-core/1","qx-core/2"]`；`qx-core/1 → /2` 唯一语义变化 = 新增 `state.territory`（结算/AI/朝议/政策/关系/经济**未变**） | 旧档必须能读入并补初始归属；**未来版本与损坏档拒绝且不静默覆盖**；每次 schema 变更加旧档 fixture（现 3 个真实 v1 档在 `tests/fixtures/`） |

### 8.2 槽位与回退

- `localStorage` 两个键：`qx-save-manual` / `qx-save-auto`。每季**开始**写自动档；终局**不写**自动档；失败结算**不覆盖**季初档；命令下达后本季不可撤回。
- **导出/导入存档文件尚未实现**（`qx-core.js` / `qx-ui.js` 无 Blob / download 路径），`GAMEPLAY_DECISIONS.md` 也记为未定稿 → **不得对外宣称可导出存档**。

### 8.3 `file://` + localStorage 的兼容风险（外部依据 + 我们的兜底）

MDN《Window: localStorage》原文：

> For documents loaded from `file:` URLs … the requirements for localStorage behavior are **undefined and may vary among different browsers**. In all current browsers, localStorage seems to return a different object for each `file:` URL … But there are **no guarantees** about that behavior … some browsers have changed their handling for it over time.

并且当 origin 不是有效的 scheme/host/port 组合（`file:`、`data:` 即属此列）时可能抛 `SecurityError`。

对本项目的推论（**不得对外说「跨浏览器通用」**）：

- 换浏览器、浏览器升级、清缓存、隐私模式、页面路径变化，都可能导致**读不到旧档**。
- 现有兜底：`qx-ui.js` 启动时探测 `__qx_probe__`，`localStorage` 不可用时**退化为内存存储**（当次可玩，不持久）。这是已知行为，不是 bug。
- 备份方案（**未实现，属待办**）：① 现阶段靠人工——每若干季复制存档 JSON 到项目外目录；② 后续实现「导出/导入存档文件」（需用户同意页面写外部文件的能力）。在实现前，**不要**在任何文档里写「存档可备份」。

### 8.4 发布前检查清单

1. 固定资产清单与校验（§7.2 + sha256）；
2. `file://` 直开：无 JS 错误、无本地 404、地图与题款完整；
3. **断网 / 拦截 CDN 时**的降级表现（页面依赖 Tailwind browser 4.3.1 + Lucide 1.8.0 两条 CDN）。⚠ **本轮未实测**，`qa/demo-acceptance/README.md` §五已记「离线降级行为未验证」；
4. 存档 schema 与 `tests/fixtures/` 一致，旧档可读；
5. 证据齐全（`verify/` 报告 + 截图 + 关键测试输出）；
6. 回退方式写清（`MANIFEST` + 还原命令；若将来有 git，则 `git revert`）。

---

## 9. 近期落地顺序与简化原则

### 9.1 落地顺序（只统一口径，不做自动化；**不追溯已在跑的任务**）

| 序 | 事项 | 负责人 |
| --- | --- | --- |
| 1 | ~~把本文件 + 4 个模板挂进 `FILE_INDEX.md` / `README.md` 文档表~~ | **OpenCode 文件治理会话** —— ✅ 已完成（`FILE_GOVERNANCE_STAGE2_INDEX_20260930`）；`AGENTS.md` 加「开工先读本制度」一句仍待办 |
| 2 | 之后**新开工**的交付改用 `WORK_ITEM` / `ACCEPTANCE` 两段式，不再自由格式 | 各会话 |
| 3 | 新改动 `qx-core.js` / `qx-ui.js` / `assets/qx-map*` 的交付强制附对应 L1 + L2 记录 | 各会话，Codex 验收时查 |
| 4 | 建资产台账首版：按 §7.2 的条目逐条填 `ASSET_RECORD`（含阶段 2 的正式资产与生成物） | 文件治理 / 地图会话 |
| 5 | 重跑 **L3** 黑盒验收（`qa/demo-acceptance`），替换 2026-09-27 基线（L1/L2 已刷新为 485 / 63） | 任一 `verify` / `qa` 会话 |
| 6 | 跑一次 `BALANCE_REPORT`（三情境、≥20 季）作为数值基线；阈值只标「建议」 | 规则层会话或新会话 |

**简化原则**：能用一条命令验证的不写流程；不为覆盖率写测试；表格优先于长文；每个模板 ≤30 行；**制度只在有真实卡点时增补，不预先设计流程**；**不为已完成的旧工作补流程账**。

### 9.2 当前缺口（优先级 / 负责人 / 状态；快照 2026-09-30）

| 优先级 | 缺口 | 负责人 | 状态 |
| --- | --- | --- | --- |
| P0 | 项目级版本控制（`git init` + `.gitignore`） | 用户 / Codex 决定，文件治理会话执行 | **未执行**（等授权）。当前唯一回滚手段是各会话自建快照（如 `stage2-backup/`） |
| P0 | 玩家向玩法说明缺失（只有页面内「图例」） | Codex 起草 → 用户定范围 → 文件治理会话写入 | 未建 |
| P0 | 存档导出/导入缺失（`file://` 下唯一持久化是 localStorage，行为未定义） | 用户同意后由规则层会话实现 | 未实现 |
| P0 | 离线 / CDN 失败降级未实测（2 条 CDN 依赖） | 任一 `verify` 会话可补 | 未实测（`verify` 报告 `warnings` 有 Tracking Prevention 拦截 CDN 存储的记录，**未验证拦截后 UI 是否仍完整**） |
| P1 | **L3 黑盒验收基线过时**：`qa/demo-acceptance/reports/` 最新仍是 `20260927-085901`，早于 `qx-core/2` 与阶段 2（L1/L2 已刷新为 485 / 63） | 任一 `verify` / `qa` 会话重跑 | 未重跑 |
| P1 | 数值基线报告缺失（无 `BALANCE_REPORT` 实例） | 规则层会话 | 未做 |
| P1 | 资产台账未落地：只有模板 + §7.2 草表（草表已含阶段 2 正式资产与生成物，**逐条 `ASSET_RECORD` 登记仍未做**） | 文件治理 / 地图会话 | 未做（`FILE_INDEX.md` 侧归属已由文件治理会话补齐；本表是**流程台账**，仍缺） |
| P1 | `qa/demo-acceptance/README.md:40` 与 `docs/FOUNDATION.md:42` 描述过时 | 各待有独占权时修（审计 §6） | 记待办 |
| P1 | 变更记录散在 `_AGENT_SYNC.md`（快照 875 行），无汇总 | Codex 排期 → 文件治理会话写入 | 未做 |
| P2 | 事件内容入库无版本化流水线登记（草稿 → 契约校验 → 并入） | 规则层 | 流程未成文（契约测试已就位） |
| P2 | 中文字体资产化（当前只有系统栈） | 审美会话 | 未做 |
| P2 | 阶段 2 已验收，但**遗留产品级缺口**（不影响验收结论）：灭国无「已灭」标记（`GAMEPLAY_STATE_SCHEMA.md` §4.4 未定稿）、`borders.json` 仍是离线资产未成规则层邻接输入、色板按地理成片致个别相邻国撞色 | 地图会话 / 用户定优先级 | 已列在 `verify/dynamic-map/QA-STAGE2.md` §六与文件治理审计；重绘 90–130ms 已用归属签名缓存缓解 |
| P2 | **细粒度动态地图场景的浏览器端自动化用例仍缺**。⚠ 先纠正一个易犯的措辞错误：自动化**并非不存在** —— `node verify/qx-gameplay-verify.mjs` **63/63** 已覆盖「玩法 + 地图接线」（M2 动态地图接管、M2b 归属层确有内容、M5b 原图完好、M5c 原图可逆回退与复原、M4 静态国界层让位），`node tests/test-qx-map.js` **59/59** 含 M12a–M12e 残影守门。**真正缺的是「逐国易主 / 飞地 / 灭国序列」这类多场景浏览器自动化**，目前靠 `verify/dynamic-map/` 的同视口截图人工对照 | 地图会话 / 用户定优先级 | 未做 |
| P3 | `DEMO_PARAMS.md` §3 表未写明派探报的**关系基数 −3**（`qx-core.js:77` `rel:{foreign:-3}`，`:1347-1355` 累加并夹取 −40..50，25% 概率再 −1） | 文档层与代码需对齐 | 记待办，**本轮未改**（该文件当时属玩法骨架会话独占；该会话现已完工，可排期修） |
| P3 | `DYNAMIC_MAP_LABELS_READY` 标记仍挂「未验收」字样（事实已由 `dm5-signoff.py` 逐项签认 + Codex 初验） | 文件治理会话同步 `_AGENT_SYNC`/索引 | 记待办，**本轮未改他人登记段** |

> **已从缺口表移除**：
> 1. （校正轮 1）`preview/dynamic-map-labels` 的 13 处旧框错误（北狄/日本/扶余/占城/狮子国/楼兰/密须/单于庭/郑城/夜郎城/巫都/南海等）与**扶余·占城·狮子国三国名缺失**——已在阶段 1 合并产物（`dm4-merge.py` + B 的 66 项字形）中修复，并由 `dm5-signoff.py` 逐项签认。仍属未决的只有设计层问题（都城整词保留、`fallback-kaiti` 是否采用，见 §9.3）。
> 2. （校正轮 2）**动态地图阶段 2 独立验收**——Codex 已于 2026-09-30 完成验收：四组测试 **485/485**、浏览器 `file://` 回归 **63/63**、原图可逆回退 / 琉球易主 / 秦吞并后内部旧界清理均有可复现证据；`FILE_INDEX.md` 与 `README.md` 已由文件治理会话同步（`FILE_GOVERNANCE_STAGE2_INDEX_20260930`）。**旧数字 54 / 480 / 60 是残影修复前基线，勿再引用。**
> 3. （校正轮 3）**恢复快照还原入口已闭合**——统一入口 `stage2-backup/RESTORE.ps1`（`-Layer L1\|L2`、默认 dry-run、`-Apply` 才写、CWD 无关），Codex 在项目工作目录实跑 L1/L2 dry-run，**11 条清单条目备份 sha256 全通过（L1 `files.length=3` + L2 `files.length=8`）**；**不存在「M2 修正前」快照**（真实层级只有 L1 接入前、L2 M2 修正后且内部旧界修正前）。

### 9.3 交接事项（本制度会话不写，等对应会话）

| 事项 | 交给谁 | 状态 |
| --- | --- | --- |
| ~~`FILE_INDEX.md` / `README.md` 加制度与模板条目、补 `qx-map-*` / `tests/test-qx-map.js` / `verify/dynamic-map/**` 归属~~ | OpenCode 文件治理会话 | **✅ 已完成**（`FILE_GOVERNANCE_STAGE2_INDEX_20260930`；其中还把本文件 §7.2 的过时状态交回本会话，现已校正） |
| `AGENTS.md` 是否加「开工先读 `docs/PROJECT_MANAGEMENT_SYSTEM.md`」 | 文件治理会话 | 待办 |
| 是否 `git init`（含 `.gitignore` 方案） | 用户 / Codex 决定 → 文件治理会话执行 | 待授权 |
| ~~**`stage2-backup/` 两个 `RESTORE*.txt` 的还原命令校正**~~（改绝对路径或加 `Set-Location` 前置说明） | 地图会话 | **✅ 已完成**（校正轮 3：统一为 `RESTORE.ps1`，默认 dry-run、CWD 无关、11 条清单条目哈希全通过） |
| 动态地图**设计层**未决项：都城是否整词保留（除 `郢都→郢`）、`楼兰/密须` 归属是否与地图位置分离、`fallback-kaiti/` 是否采用 | 用户 / Codex | 待裁决 |
| 阶段 2 **遗留产品级缺口**是否排期（灭国「已灭」标记、撞色、`borders.json` 成规则层邻接输入、浏览器自动化回归脚本） | 用户定优先级 → 地图会话 | 待排期 |
| 重跑 L3 黑盒验收（`qa/demo-acceptance`），刷新 2026-09-27 基线 | 任一 `qa` / `verify` 会话 | 待办 |
| `_AGENT_SYNC.md` 历史段落整体标「历史」并迁入 `_archive/`（该文件被 3 个活跃设施引用） | Codex 排期 → 文件治理会话 | 待排期 |
| 战争与领土的规则层缺口（真实战争公式、吞并后国名标签、灭国显示、邻接数据来源） | 玩法骨架会话列出的 5 项待裁决 | **由用户/Codex 裁决后才开工** |

---

## 10. 外部参考（一手资料；只提供方法，不凌驾于已定规则）

- **MDN《Window: localStorage》** — https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
  引用要点（§8.3 已逐字引用两段）：`file:` URL 行为要求未定义、各浏览器可能不同、无保证、可能抛 `SecurityError`。
- **web.dev《Simple asset management for HTML5 games》（Seth Ladd, 2011）** — https://web.dev/articles/assetmanager
  可借用的三点：① 声明式清单（我们对应 `§7.2` 台账）；② **失败也要计入「完成」并可查**（我们对应 L2 的 `localFails` / 外部失败统计）；③ 全部就绪后再回调启动（我们对应主页面 boot 前置）。
  ⚠ 该文假设「资源经 HTTP 下载」；本项目是 `file://` 直接打开，**其下载/并行/域名分片部分不适用**，不要照搬。
- **GitHub Docs《About the repository README file》** — https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes
  可借用的两点：README 只放「上手必需」，长文另放 docs；**相对链接优于绝对链接**（我们 `README.md` 的相对链接因此保持不动）。
- **GitHub Docs《Using templates to encourage useful issues and pull requests》** — https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests
  模板的用途是「标准化提交者必须提供的信息」。本项目没有 GitHub issue 流程，`docs/templates/` 四件套是等价的手工替代；**不引入 `.github/` 目录**（本项目不跟踪 git）。

**优先级声明**：以上资料只提供方法论。玩法与数值的一切结论以 `docs/GAMEPLAY_DECISIONS.md` 与用户确认为准；本文件中的「建议」未经批准。

---

## 12. 复杂度与拆分制度（2026-09-30 新增 · 触发背景：用户提出「拆分文件以提高多会话进度」）

> 制度目的：**让文件长度成为可测量的触发条件，而不是靠人感觉"这个文件太大了"**。触发审查 ≠ 强制拆分；拆分是审查后的可选动作之一。
> 首个实施对象：[`docs/MODULE_SPLIT_PLAN_20260930.md`](MODULE_SPLIT_PLAN_20260930.md)（批次 1 = 拆 `qx-core.js`）。

### 12.1 复杂度红线：800–1000 行触发审查（非硬限）

| 规则 | 内容 |
| --- | --- |
| **触发线** | 任一**手写**文件 **≥ 800 行** → 触发**复杂度审查**；**≥ 1000 行** → 触发**拆分提案**（必须写 `docs/MODULE_SPLIT_PLAN_*.md` 一类的方案，或写明「不拆的理由」并交 Codex 记录） |
| **性质** | **不是硬性上限**。分号压缩、生成式代码、表格数据、协议常量表可以合法超过；**审查看的是"一个会话要同时理解多少件事"**，不是行数本身 |
| **审查四问**（触发时必答） | ① 这个文件有几种**不相关**的职责？② 两个人要改它会不会打架（独占排期）？③ 出问题能不能靠**一条命令**定位到文件？④ 它的**失败模式**是否互相干扰（一处崩全崩）？ |
| **四问都答不出问题 → 不拆**，只在 `FILE_INDEX.md` 记一行「已审查，决定不拆 + 理由」，避免为拆而拆 |
| **不适用** | 见 §12.3 例外清单 |

**当前实测（2026-09-30）**：`game-shell.html` **2090 行**、`qx-core.js` **2041 行** 已远超 1000 行；`qx-ui.js` 946 行、`qx-map.js` 559 行在带内。→ 前两个**已触发拆分提案**，即 `MODULE_SPLIT_PLAN_20260930.md`。

### 12.2 新代码放哪（位置原则，按优先级从上到下）
1. **能放进现有正式文件的，就放进现有文件**——不要为每个小功能开一个新文件（避免 §7.3 铁律 6 那种"文件多到没人知道谁负责"）。
2. **需要新文件时**，落在**离消费者最近、语义最明确**的位置：
   - 规则层新模块 → `qunxiong-main-ui.design/assets/core/`（纯函数、无 DOM）
   - 界面层新模块 → `qunxiong-main-ui.design/assets/ui/`
   - 壳层新模块 → `qunxiong-main-ui.design/assets/shell/`
3. **每个文件只能有一个"门面"**：对外暴露的全局只有一个（`QX` / `QXUI` / `QXMAP`），门面只做装配、不含逻辑、不反向依赖子模块。
4. **新文件必须同时提交**：① 它属于哪个主题（§12.4）② 唯一消费者是谁 ③ 在 `FILE_INDEX.md` 的哪一节登记。**三样缺一不算交付。**
5. **旧文件缩到门面后不要删历史**：门面里保留原导出键名（即使值改为从子模块取），让既有测试与验收脚本零改动。
6. **新文件先落 staging，生产目录只在集成阶段接入**：开发期的新模块写在 `preview/module-split/<批次>-staging/**`；**只有集成会话**可在同一批次内把它复制进 `assets/…` 并同时加 `<script src>`。**严禁**出现"文件已进 `assets/` 但无人引用"（那等于制造第二套源，见 §2）。

### 12.2.1 重构的验收口径（**不要用"测试总数不变"当行为不变论据**）

拆分 / 重构类任务的"行为不变"必须这样证明：

| 判据 | 做法 | 不合格的样子 |
| --- | --- | --- |
| **既有用例零删除** | 基线测试的**用例与断言不可删除、不可改写、不可放宽**。这比数字重要 | 靠删用例或把断言改成"不报错就算过"变绿 |
| **新增分计数** | 允许新增有意义用例，报告写成 `基线 184/184 + 新增 N/N`（Codex 2026-09-30 明确） | 拿总数对不上当借口说"行为变了"，或把新增混进基线不区分 |
| **语义等价证明（主证据）** | ① 同种子 + 同一动作/朝议/政策序列连跑多季，**逐季** dump 关键状态（资源/人口/政策/关系/领土/`rngState`）逐字段比对；② `serialize` 逐字节比对（含旧档迁移往返）；③ 领土 `ownerOf` 逐块比对 + 吞并/易主/飞地后的结果与变更日志比对 | 只做"导出键名相同"就说行为不变 |
| **静态等价只是必要条件** | `Object.keys(门面).sort()` diff 为空 —— 键集相同**不能**推出取值相同 | 用它代替上面三条 |
| **跨实现不比较对象引用** | 新旧实现是两套不同对象图，`旧QX.PARAMS === 新QXPARAMS.PARAMS` **恒为 false**，既不是判据也不是障碍。跨实现一律**深值/序列化等价**（规范化 JSON 后比对）；**对象引用 `===` 只用于「新实现内部」**：门面与子模块必须共享同一份 `PARAMS`/工具对象，若不等就说明拆分时做了拷贝或多实例 | 拿引用相等当新旧对比依据 |
| **判据不得依赖原接口没有的键** | 验收判据若必须新增公开键才能验证（例如「`QX.clone === util.clone`」而原门面**没有** `clone`），说明判据本身在要求改 API → **直接判不合格**，不是"顺手加上" | 为了让判据能跑而给门面对外新增函数/常量 |
| **搬运必须可核对** | 逐字搬运的段落记**来源 sha256**（文件级 + 行区间级），集成时**用同一算法**重算比对。注意行连接符必须写清楚（本项目源文件为 **CRLF**：CRLF 连接 + 末尾一个 CRLF） | "顺手优化"过：改 `var`、调判断顺序、删空行 |

> 首例：`docs/MODULE_SPLIT_PLAN_20260930.md` §7.1.8（E1–E6）与 §7.1.4（来源哈希）。

### 12.2.1b 多环境模块的加载契约（本项目 `file://` 约束下的固定写法）

拆出的模块要同时在 **Node（测试）** 与 **浏览器经典脚本（`file://` 直开）** 下工作，因此：

1. **用标准 UMD，环境分支只在最外层 loader**：
   - Node：`module.exports = factory(require("./同级模块"), …)` —— **模块自己 require 同级依赖**；
   - 浏览器：`root.全局名 = factory(root.前置全局, …)`。
   - **工厂体是同一份**，两环境共用；**禁止**两份业务实现、**禁止**把 `if (isNode)` 写进业务体。
2. **Node 侧不得有全局副作用**：不许为供依赖而写 `globalThis.X = …`，也不要求调用方按顺序手动 require。**单文件 `require()` 必须能独立工作。**
3. **Node 侧门面自己 require 子模块**：这样既有测试 `require("qx-core.js")` **一行不用改**。Node 模块缓存保证门面与子模块拿到同一实例。
4. **browser 侧靠固定 `<script src>` 顺序**（写进验收判据，含确切插入位置）。
5. **依赖缺失即整体失效**：工厂入口校验入参，缺则 `throw`；门面缺模块则不挂全局。不允许半残加载。
6. **门面的导出键只允许「重新挂载子模块既有导出」**，**不得新增**。若某个验证判据需要新增公开键才能通过，那是判据错了（见 §12.2.1）。

> 反面教材（2026-09-30 Codex 评审拦下）：曾在方案里写 `factory(root.QXPARAMS, root.QXUTIL)` + 只在末尾挂 `root.QXTERR`——**Node 下 `root.QXPARAMS` 永远 undefined**，导致该模块既不能单独 require、也污染了既有「只 require 门面」的测试约定。详见 `MODULE_SPLIT_PLAN_20260930.md` §7.1.3。

### 12.2.2 拆分不得夹带的行为改动

「顺手修 bug」是拆分任务最常见的污染源。三条硬规则：

1. 拆分类任务**只做平移**：`let/const/var` 声明形式、函数内部顺序、判断写法**一律不动**——尤其**跨脚本 `let/const` 的可见性**（见 §12.6 第 4 条），改了就是改了行为。
2. 发现 bug **只记录**（`docs/FILE_GOVERNANCE_AUDIT.md` 或任务单的「已知问题」段），**单独立项**、单独验收。
3. 门面的**导出键名与取值语义**保持不变；新增导出可以，但要在任务单里显式列出（否则变成"顺便加了功能"）。
4. **允许的最小偏离：私有副本**。若拆分造成双向依赖，可为**无状态纯 helper**（不改传入对象、不写模块级变量）做一份**私有逐字副本**并注明来源行号与来源 sha256，**且不得导出**。**有状态/会改数据的函数一律禁止复制**，必须走注入或改分段。

### 12.3 例外：生成物与历史日志**不适用**复杂度红线

| 例外 | 为什么 | 判定方法 |
| --- | --- | --- |
| **生成物** | 行数由脚本决定，与人读复杂度无关；手改即失效（§7.3 铁律 6） | 能被某个脚本完整重生成 → 生成物。例：`qx-map-data.js`（200 KB）、`qx-map-terrain.png`、根 `mask.png` / `map-mask.js` / `map-borders.js`、`tests/fixtures/save-v1-*.json` |
| **历史日志** | 越久越长是它的**职责**，删了就是删证据。例：`_AGENT_SYNC.md`（已 800+ 行）、`qa/demo-acceptance/reports/**` 历史 run、`_archive/**` | 按"是否只追加、是否记录已发生的事实"判定。**处置办法是加索引/归档，不是缩短**（见 §12.4） |
| **参考资料** | `日月将沉-ref/**`、`_seed-tmp/preview/**` | 非本项目产物，只读 |

**对例外的唯一要求**：生成物必须**登记生成器**（`ASSET_RECORD.md` 的「生成链」字段）；历史日志必须**顶部可索引**（新登记加顶部，见 `AGENTS.md`）。

### 12.4 文档按主题分卷 + 索引

1. **一个主题一份主文档**，其余是它的分卷；分卷之间**互相引用，不复制内容**。
2. **超过 1000 行的主题 → 必须拆卷**，卷与卷之间靠一张**索引表**串联（每卷写清「本卷回答什么 / 不回答什么 / 与其它卷的边界」）。
3. **索引放主题主文档的头部**，格式：卷名 → 一句话职责 → 权威级别。
4. **本项目现役分卷**（示例，说明方法）：

| 主题 | 主文档（权威） | 分卷 |
| --- | --- | --- |
| 玩法规则 | `GAMEPLAY_DECISIONS.md`（最高） | `DEMO_PARAMS.md`（数值）、`GAMEPLAY_STATE_SCHEMA.md`（状态/事件契约） |
| 文件治理 | `FILE_INDEX.md`（索引） | `FILE_GOVERNANCE_AUDIT.md`（证据）、`templates/ASSET_RECORD.md`（台账模板） |
| 工程制度 | 本文件（流程） | `MODULE_SPLIT_PLAN_20260930.md`（复杂度实施）、`templates/*`（四件套） |
| 协作 | `_AGENT_SYNC.md`（追加式日志） | — |
| 历史底色 | `PRODUCT.md` / `DESIGN.md` / `HISTORY.md` / `FOUNDATION.md` | 已标过时，只读不维护 |

5. **禁止**：同一主题出现两份"都像权威"的文档（旧稿要么标注过时，要么移入 `_archive/`）。

### 12.5 经验条目：区分「已验证」与「猜测」，并带根因/修法/回归

项目里最贵的东西是"踩过的坑"。经验必须**可复用、可验证、不重复堆积**。因此：

1. **每条经验三段固定结构**：`现象 → 根因 → 修法 → 回归（哪条测试/命令守住它）`。
2. **必须标级别**：
   - **【已验证】** = 有实测证据（复现命令 + 输出，或浏览器实测），且**有回归测试或守门断言**兜住；
   - **【猜测】** = 合理推断但未复现。**猜测不得当作约束写进代码或验收判据**，只能作为待验证项留在方案里。
3. **落点**：单点经验写进**相关主文档**的对应小节；跨主题的通用坑（例如 `file://` 的 `let/const` 可见性）进本节 §12.6。**不要建"踩坑日志.md"这种只增不减的堆**。
4. **一条经验只留一份**：发现别处已有同一条，**改引用**，不复制。
5. **升级/降级**：猜测被复现 → 升为已验证并补回归；已验证的条件变化（如浏览器升级）→ 降级为猜测重测。

#### 12.6 已验证经验（节选，来自本项目实测）

| 现象 | 根因 | 修法 | 回归守门 |
| --- | --- | --- | --- |
| 旧国名被当成山脊画回，地图出现灰块鬼影 | 从原图亮度取通道时，**烙在像素里的旧国名**参与了纹理计算 | 先抹掉文字框再算纹理；不要"按 owner 补涂矩形" | `preview/dynamic-map/dm3-verify.py` 的 C3/C4 形状判据 |
| 秦吞并后相邻块之间仍透出旧双线国界 | 壳启动时 `mountBorders()` **无条件**画全部邻界，动态地图接管后未让位 | 动态接管时 `borderLayer` 设 `display:none` | `test-qx-map.js` **M12a–M12e** 残影守门 + `verify` 的 **M4** |
| 拿底图画布 `toDataURL` 抛 `SecurityError` | `file://` 下把本地图画进 canvas 会**污染画布** | 字形图集内联成 `data:` URI；地形只做 `<image href>` | `test-qx-map.js` **M3**（无 fetch/XHR/import）+ **M4**（字形已内联） |
| `window.MASK_B64` 为 `undefined` | 经典脚本里 `const` 是**全局词法绑定，不是 window 属性** | 清单自带 `D.mask`，不依赖 `window.MASK_B64` | `test-qx-map.js` **M3/M4** |
| `qx-ui.js` 读 `window.leftRid` 恒为 `null` | 同上：`game-shell.html:755` 是顶层 `let` | 已改用 DOM 反查（`#pName` + `NATIONS`）；**拆模块时不得顺手改 `let/var`** | 尚无专门断言 → 见 §9.2（**待补**） |
| `probe.py` 在本机运行即报错 | 本机 `Get-FileHash` 不可用（PS 5.1 环境差异） | 改用 `[System.Security.Cryptography.SHA256]` 直算 | `stage2-backup/RESTORE.ps1` / `MANIFEST.json` 逐项校验 |
| 地图引用 JSON 解析失败 | `MANIFEST.json` 无 BOM 的 UTF-8 被 PS 5.1 按 ANSI 读 | 读时**必须** `-Encoding UTF8`；`.ps1` 脚本本身**必须**带 BOM | 同上 |
| 经典脚本之间 `window.X` 读不到另一文件的 `const`/`let` | 顶层 `let/const` 进的是**全局词法环境**，不是 `window` 属性；裸标识符跨脚本可见，`window.X` 不可见 | 要么用裸标识符，要么显式挂 `window`（并知道这是行为改动） | `qx-map.js` 的 `D.mask`（清单自带掩膜，注释已记录）；`qx-ui.js:867-868` 的 DOM 反查回退 |

#### 12.7 猜测（**不得当作约束**，仅待验证）

| 猜测 | 为什么还没验证 | 怎么验证 |
| --- | --- | --- |
| 移动 mask 加载方式会让 `Image.onload` 与 `complete` 同时触发造成重入 | 未构造出触发用例 | 加计数器断言 `startMask` 只生效一次（`maskStarted` 已有，需专门用例） |
| 拆成多模块后 `performance.now()` 计时口径会变（多一次函数边界） | 未实测跨脚本调用开销 | 拆完后对比 `QXMAP.stats.lastMs` 分布 |
| 事件总线会改变事件派发顺序从而影响 tip 首次显示 | 未实现 | B3-0 完成后加顺序断言 |

---

## 13. 变更记录

### 13.1 事实校正轮（2026-09-30，Codex 独立验收后）

**只改本文件**（`docs/templates/**` 无需改）。修正的过时状态：

| 位置 | 原写法（过时） | 现写法（校正后） |
| --- | --- | --- |
| §2 状态/事件契约 | 「由 `gameplay-skeleton` 会话新建中」 | **已完工**（`GAMEPLAY_SKELETON_READY`），并标注 §4 未实现清单的判据作用 |
| §2 唯一入口 | 8 条外部引用（6 个本地项） | **10 条**（8 个本地项，含阶段 2 新增 `qx-map.js` / `qx-map-data.js`）——本轮重新扫描 `src`/`href` 实测 |
| §2 唯一状态源 | 仅标 `VERSION` | 补「`qx-core/2` 已完工并独立复验」+ 归属真相源 `QX.ownerOf` |
| §4.1 测试表 | core 160/160；territory、event-contract「文件已存在」；L2/L3 无过时标注 | **184 / 146 / 96**（Codex 独立复跑 + 本会话复跑一致）＋ 新增 **L1 地图 54/54**、**L6 阶段 2 证据**；L2/L3 明确标为 **09-27 过时基线**；L4 补注阶段 2 走新链不经 `probe.py` |
| §4.1 说明段 | 「本轮不重跑 L1，因 `qx-core.js` 正被独占改写（PID 5192 ALIVE）」 | 删除（前提已不成立）；改为快照基准说明 + 本轮复跑结果 |
| §4.2 变更矩阵 | 缺领土/动态地图两行 | 新增「领土归属」与「动态地图渲染」两行 |
| §4.4 标题 | 「第一周强制」 | 改为「**自生效后新交付起适用，不追溯**」+ 不追溯原则段 |
| §5 文档层级 3/4 | 负责人写「现 `gameplay-skeleton`」/「已存在」 | 改为「**已完工**」+ 后续改动需另开工单 |
| §7.2 台账 | `qx-core.js`「独占改写中」；`preview/dynamic-map`「Codex 未复验」；`labels`「未验收」 | 新增 `CODE-04..07`（`qx-map*` 四项，标「正式但**验收中**」）＋ `stage2-backup` 不可清理 ＋ B 成果已合并、13 处旧框与三国名缺失**已修复** |
| §7.3 铁律 | 7 条 | 8 条（新增「生成物不得手改」；第 5 条补「快照是唯一回滚手段」；第 4 条补「验收中≠已通过」） |
| §8.1 存档 schema | 未标完工 | 标「已完工（`GAMEPLAY_SKELETON_READY`）」+ 3 个真实 v1 档 |
| §9.1 | 「第一周 D1–D5」表格 | 改为**不追溯**的 6 步顺序表，负责人全部归到**文件治理会话**（Codex 不代写） |
| §9.2 缺口表 | P2「`labels.json` 13 处数据问题与三国名缺失仍待裁定」 | **删除该行**，新增「已从缺口表移除」说明段；新增 P1「L2/L3 基线过时」「阶段 2 未取得 Codex 验收结论」「阶段 2 剩余风险」、P3「`DYNAMIC_MAP_LABELS_READY` 标记仍挂未验收字样」 |
| §9.3 | 含已解决的 D1–D13 交接项 | 改为**只留设计层未决项**（都城整词保留 / 楼兰密须归属 / fallback-kaiti），并补阶段 2 风险与战争领土 5 项待裁决 |
| 全文 | 隐含 Codex 会写索引 | §1 角色表 + §3 步骤 6/7 + §9 明确「Codex 只给待办清单，不写项目文件；索引由 OpenCode 文件治理会话执行」 |

**本轮核对依据（只读）**：`node tests/test-qx-{core,territory,event-contract,map}.js` 实跑 184/146/96/54 全绿；`game-shell.html` 外部引用重新扫描（10 条）；`assets/` 与 `tests/` 目录实测（含 `qx-map*.js|png`、`test-qx-map.js`）；`preview/dynamic-map/stage2-backup/` 4 项 + `MANIFEST.json` + `RESTORE.txt` 实存；`_AGENT_SYNC.md` 顶部 5 条登记（阶段 2 接入、玩法骨架完工、文件治理首轮）。

**本轮未改**：`README.md`、`FILE_INDEX.md`、`AGENTS.md`、任何代码、任何测试、`docs/FILE_GOVERNANCE_AUDIT.md`、`_AGENT_SYNC.md` 中他人登记段。

### 13.2 阶段 2 验收状态校正轮（2026-09-30）

**只改本文件 + 本会话自己的 `_AGENT_SYNC.md` 登记**。文件治理会话已更新 `FILE_INDEX.md` / `README.md` 并把本文件的过时状态交回本会话。

| 位置 | 原写法（过时） | 现写法（校正后） |
| --- | --- | --- |
| 头部 | 只有校正轮 1 | 加**校正轮 2** + **旧数字勿引用**提示（54 / 480 / 60 → 现行 59 / 485 / 63） |
| §2 单一来源 | 入口「阶段 2 新增」但未标验收；无恢复快照行 | 入口标「阶段 2 已接入并通过 Codex 独立验收」；**新增「改动前恢复快照」行**：`stage2-backup/` = 本项目无独立 Git 下的唯一回退点，15 文件，⚠ 还原命令工作目录不明确、**尚由地图会话校正中** |
| §4.1 L1 地图 | 54/54 | **59/59**，注明 M12a–M12e 残影守门、**旧 54 勿引用** |
| §4.1 L2 | 60/60 标为过时基线 | **63/63**（报告 2026-09-30 03:33 本地），列出 M2/M2b/M5b/M5c/M4 新增覆盖；**旧 60 勿引用** |
| §4.1 L3 | 与 L2 一并标过时 | 单独说明：**L3 仍是 2026-09-27 基线，是当前唯一未刷新的测试层**；README 落后两轮 |
| §4.1 L4 | 阶段 2 走 `dm4-merge.py → dm7-genassets.py` | 改为新链全貌 `_seed-tmp/dm1..dm18`，不经过 `probe.py` |
| §4.1 L6 | 「验收中，不写已通过」 | **已通过 Codex 独立验收**（`DYNAMIC_MAP_STAGE2_READY` + `DYNAMIC_MAP_STAGE2_GHOSTFIX_20260930`），列出 485/63 与三项可复现证据 |
| §4.1 快照基准 | 426 + 54；L2/L3 未刷新 | **485 = 184+146+96+59**（三方一致）+ L2 63/63；仅 L3 未刷新 |
| §4.2 矩阵 | 动态地图行 | 增列「生成物」行：改 `dm*.py` 后重跑 + `test-qx-map` + L2，并要求保留 `terrain-with-old-borders.png` 还原点；吞并/易主类改动点名 M12a–M12e + M4/M5c |
| §5 文档层级 | 无快照说明 | **新增「关于 `stage2-backup/`」段**：恢复快照性质（无 Git 下唯一回退点）、15 文件构成、**还原命令校正中不可照抄**、`terrain-with-old-borders.png` 为逐像素还原点 |
| §7.2 | `CODE-04..07` 一行，状态「正式但验收中」 | 拆成 **`CODE-04`（手写正式代码）/ `CODE-05`（生成物）/ `ASSET-04..05`（生成物且不直接被 HTML 引用，内联 data: URI）**，全部标「已通过 Codex 独立验收」，并给出消费点与生成器 |
| §7.2 | `PREVIEW-DM-01` 兼作回滚快照 | 拆出独立 ID **`SNAP-01`**（恢复快照，不可清理，还原命令校正中）；`PREVIEW-DM-01` 标为生成源与证据（79 文件 / ≈10.4 MB） |
| §7.3 铁律 | 8 条 | 仍是 8 条，但第 4/5/6 条重写：补「验收后也要改措辞」「**还原命令本身是资产，不自洽即视为不可用回退凭据**」「**正式资源 ≠ 生成物，在 `assets/` 里不等于可手改**」 |
| §9.1 | 序号表 | 序号 5 改为「在 `qx-core/2` + 阶段 2 之上重跑 L2/L3」→ 现改为只重跑 L3（L2 已刷新） |
| §9.2 | P1「阶段 2 未取得验收结论」「L2/L3 基线过时」 | 两条均删；L2 更新到 63/63，只留 **L3 过时**；新增 **P2「恢复快照还原命令目前不可直接照抄执行」**（地图会话）与「阶段 2 遗留产品级缺口」；「已移除」段加第 2 条 |
| §9.3 | 6 条 | 改 3 列表（加状态列）；`FILE_INDEX`/`README` 交接标 ✅ 已完成；新增「RESTORE 校正」「L3 重跑」两行 |
| §11 | 两节 | 插入本节，初稿轮顺延为 11.3 |

**本轮事实来源**：① 本会话实跑四组测试 = `184 / 146 / 96 / **59**`（合计 **485**，全绿）；② `verify/qx-gameplay-report.json` 实测 `pass 63 / fail 0`、报告时间 `2026-09-29T19:33:10Z`（本地 2026-09-30 03:33），检查项含 M2/M2b/M5b/M5c；③ `FILE_INDEX.md`（35,617 B，03:42）现行数字表与 §1.1/§2.1 归属、`README.md`（9,959 B，03:42）；④ `_AGENT_SYNC.md` 顶部文件治理登记 `FILE_GOVERNANCE_STAGE2_INDEX_20260930`（含 485/485、63/63、旧数字勿引用、RESTORE 待校正、把我的 §7.2 交回）；⑤ `preview/dynamic-map/stage2-backup/` 实测 15 文件、`verify/dynamic-map/` 实测 22 文件、`terrain-with-old-borders.png` 与 `DYNAMIC_MAP_STAGE2_READY.md` 实存；⑥ `qx-map-data.js` 内 `owners`/`dominion`/`territory` 计数 0（文件治理已核）。

**本轮未改**：代码、测试、`README.md`、`FILE_INDEX.md`、`AGENTS.md`、`docs/FILE_GOVERNANCE_AUDIT.md`、`_AGENT_SYNC.md` 他人登记段。移动 / 重命名 / 删除 = 0。**初稿状态与「建议阈值未获批准」标记保持不变**（§6 全部阈值仍标「建议（未经用户批准）」，`DEMO_PARAMS.md` 的「演示数值，尚未定稿」字样未被触碰）。

### 13.3 恢复快照状态闭合轮（2026-09-30）

**只改本文件**（未动代码、测试、`README.md`、`FILE_INDEX.md`、`_AGENT_SYNC.md` 或任何他人文件）。

| 位置 | 原写法（过时／自相矛盾） | 现写法（校正后） |
| --- | --- | --- |
| 头部 | 只有校正轮 1、2 | 加**校正轮 3**：统一入口 `RESTORE.ps1`、默认 dry-run、**11 条清单条目（L1 3 + L2 8）**哈希全通过、**不存在 M2 修正前快照** |
| §2 恢复快照行 | 「两个 `RESTORE.txt` 工作目录不明确、尚由地图会话校正中」；15 文件 | **统一入口 `RESTORE.ps1`**（`-Layer L1\|L2`、`-File`、默认 dry-run、`-Apply` 才写、`$PSScriptRoot` 自寻项目根 → **与 CWD 无关**、执行前逐项验 sha256 不符即跳过）；16 文件；**Codex 在项目工作目录独立跑 L1/L2，11 条清单条目 `SRC_OK` 全为 `True`**，并注明「3+8=11 条、唯一目标路径 8 个」的口径；层级语义 **L1 = 接入前**、**L2 = M2 修正后且内部旧界修正前**、**无 M2 修正前快照** |
| §5 快照说明段 | 「还原命令工作目录不明确，校正中不可照抄」 | 改为**已闭合**：单一入口 + 用法 + 哈希纪律 + `NOT_taken_before` 明确无 M2 修正前快照；两份 `RESTORE.txt` 现只是导读、**旧 `Copy-Item` 命令已标注失效** |
| §7.2 `SNAP-01` | 15 文件；「还原命令工作目录不明确，尚在校正中」 | 16 文件（含统一入口 `RESTORE.ps1`）；「恢复入口已统一…**11 条清单条目哈希全通过（L1 3 + L2 8）**…**不存在 M2 修正前快照**」 |
| §7.3 铁律 5 | 以现行两个 `RESTORE.txt` 为反例，暗示回退凭据不可用 | 改为**通则化的可逆性四条**（单一入口 / 与 CWD 无关 / 默认 dry-run + 显式 `-Apply` / 执行前逐项校验哈希），并指出 `RESTORE.ps1` 为合规范本 |
| §9.2 | P2「恢复快照还原命令目前不可直接照抄执行（地图会话校正中）」 | **删除该行**，并在「已从缺口表移除」加第 3 条 |
| §9.2 | P2 阶段 2 遗留缺口写「**无浏览器自动化回归脚本**」——与本文 §4.1 的 `verify` **63/63** 自相矛盾 | 拆成两条：① 遗留产品级缺口只留灭国标记 / `borders.json` 邻接输入 / 撞色；② 新增「**细粒度动态地图场景的浏览器端自动化用例仍缺**」，并**先纠正措辞**：自动化已覆盖玩法 + 地图接线（63/63 的 M2·M2b·M5b·M5c·M4，59/59 的 M12a–M12e），缺的是逐国易主 / 飞地 / 灭国序列这类多场景浏览器用例，目前靠同视口截图人工对照 |
| §9.3 | 「`RESTORE*.txt` 还原命令校正」= 进行中 | 划线并标 **✅ 已完成**（指向校正轮 3 的结论） |

**本轮只读核查依据**：

1. `stage2-backup/RESTORE.ps1` 实存（UTF-8 BOM），读源码确认：`Find-ProjectRoot` 从 `$PSScriptRoot` 向上找 `qunxiong-main-ui.design` + `AGENTS.md` → **与 CWD 无关**；`[switch] $Apply` 缺省即 **dry-run**；执行前用 `[System.Security.Cryptography.SHA256]` 逐项比对备份与 `MANIFEST.json`，不符则 `skipped` 且不写；`-Apply` 后回读校验并打印 applied / no-op / skipped；`-File` 支持单文件还原。
2. **本会话在工作目录 `C:\Users\Administrator\Desktop\qunxiong` 实跑两次 dry-run**（只读，未加 `-Apply`）：`-Layer L1` → **3 行** `SRC_OK=True`（game-shell.html / qx-ui.js / qx-ui.css，would OVERWRITE）；`-Layer L2` → **8 行** `SRC_OK=True`（6 项 no-op、2 项 OVERWRITE：`qx-map-terrain.png` 与 `tests/test-qx-map.js`）；**无任何 hash 警告**。两次合计 **11 行 = 11 条校验条目**，与 Codex 结论一致。
3. 两份 `MANIFEST.json` 读出：`snapshot` 分别为 **`L1-pre-integration`**（taken: before stage2 dynamic-map integration，**`files.length = 3`**）与 **`L2-post-M2-pre-borderfix`**（taken: after the M2 browser-regression fix, before the internal-border fix，**`files.length = 8`**）；后者 `NOT_taken_before` 字段明写**不取 M2 修正前快照**（因此不存在该层快照）。⚠ **计数更正**：3 + 8 = **11 条校验条目**；因 `game-shell.html` / `qx-ui.js` / `qx-ui.css` 三条路径在两份清单中各出现一次，**唯一目标路径只有 8 个**——此前本文把总数写成 10 属算术错误，已在本轮统一改为 11。
4. 两份 `RESTORE.txt` 读出：均声明旧 `Copy-Item` 命令**已失效**、统一入口为 `RESTORE.ps1`，并复述 dry-run 默认与哈希全通过状态。
5. 目录实测 `stage2-backup/` 共 **16 个文件**（根 6 + `followup-20260930/` 10）。

**按指令保持原样的部分**：§9.2 的 **P0 / P1 未实现清单**（项目级 git、玩家向说明、存档导出导入、CDN 离线降级、L3 基线过时、数值基线报告、资产台账、两处过时描述、变更记录汇总）**一字未动**；§6 全部**建议阈值**与「建议（未经用户批准）」标记、`DEMO_PARAMS.md` 的「演示数值，尚未定稿」字样**未触碰**；制度仍标**初稿、未经用户批准**。

### 13.5 复杂度制度与拆分方案轮（2026-09-30）

**新建** `docs/MODULE_SPLIT_PLAN_20260930.md`；**本文件新增 §12 复杂度与拆分制度**，并把变更记录由 §11 顺延为 §13（原 11.1–11.3 已改号为 13.1–13.3）。

| 位置 | 内容 |
| --- | --- |
| §12.1 | **800 行触发复杂度审查 / 1000 行触发拆分提案**；**非硬限**；审查四问（职责是否不相关 / 独占是否打架 / 能否一条命令定位 / 失败模式是否互相干扰），四问都无问题则**不拆**并记理由 |
| §12.2 | 新代码位置五条原则：先入现有文件 → 按 `assets/core|ui|shell/` 就近 → 每类只有一个门面 → 新文件三件套（主题 / 唯一消费者 / 索引节）→ 缩成门面后**不删导出键名** |
| §12.3 | 例外：**生成物 / 历史日志 / 参考资料不适用红线**；只要求「登记生成器」「顶部可索引」 |
| §12.4 | 文档按主题分卷 + 索引表；>1000 行必须拆卷；给出本项目现役分卷示例 |
| §12.5–12.7 | 经验条目固定四段（现象 / 根因 / 修法 / 回归）+ **【已验证】/【猜测】强制分级**；猜测不得当约束；单点入主题文档、通用坑入 §12.6、一条只留一份；已列 7 条已验证 + 3 条猜测 |

**只读盘点依据**（本轮实测，**未改任何生产文件**）：`game-shell.html` **2090 行**/90,130 B、`qx-core.js` **2041 行**/108,965 B、`qx-ui.js` **946 行**/54,118 B、`qx-map.js` **559 行**/26,801 B（合计 5636 行）；`qx-core.js` **88 个顶层函数**、16 个段落区间（C1–C16）、`QX` 门面 **78 个导出键**；`qx-ui.js` **14 个面板视图 + 8 个动作函数**；内联脚本 **30 个顶层函数**、**27 个 `addEventListener`**（click 16）、**92 个 markup id**、**46 个 `$("#id")` 触点**；加载顺序 L196 / L421–425 / L426–1251 内联 / L1252。

**未改**：`qx-core.js` / `qx-ui.js` / `qx-map.js` / `game-shell.html` / `assets/**` / `tests/**` / `verify/**` / `README.md` / `FILE_INDEX.md` / `AGENTS.md`。

### 13.6 B1 契约修订轮（2026-09-30，Codex 评审后）

**只改** `docs/MODULE_SPLIT_PLAN_20260930.md`（重写 §7 为「7.1 B1 可执行契约」）与本文件 §12.2/§12.2.1/§12.2.2/§12.6。

Codex 指出的四个阻塞点，逐条处置：

| Codex 意见 | 处置 |
| --- | --- |
| `qx-settle.js` **没有独占负责人** | 明确归 **B1-E（与集成同一会话）**，并说明理由：它需要 C1–C5 全部注入、且直接决定门面 78 键如何装配，拆给第四个会话会造成"门面等 settle"的循环依赖与同一门面双写。B1 并行度 = **4 个新模块会话 + 1 个 settle+集成会话 = 5** |
| 模块写 `window` IIFE 却要求 Node `require` 单独加载，**两环境接口未定义** | 定统一模式：**UMD + 工厂显式注入**（`factory(root.QXPARAMS, root.QXUTIL)`），Node 走 `module.exports`、classic 走 `root.QX*`；模块内**只从工厂参数取依赖**，不读 `window`。四条硬规则 R-1…R-4（同一份代码 / 依赖从注入取 / 两环境加载顺序 / 缺依赖整体失效） |
| 「core 无外部依赖」不成立，**C3 依赖同闭包工具与状态构造** | 逐段实测（剔除注释与段内自有声明）后列表：`C3` 段外自由标识符 = `VERSION` `SAVE_VERSION_RE` `clone` **`buildInitialTerritory`** **`validateTerritory`**；`C14` = `VERSION` `clone` `versionRank` `migrateState` `deserialize` **`withInitialTerritory`** `validateTerritory`。据此给出单向依赖图 `C1,C5 → C2,C4 → C3 → C6–C13`，并注明 C4 与 C2 可并行 |
| 机械的「548 数字不变」不足，且 `Object.keys` 相同不充分 | 废止该论据，改为 **E1–E5**（Codex 认可的方向）：E1 键集 diff（明说只是必要条件）/ **E2 同种子动作序列逐季状态等价** / **E3 存档逐字节等价（含 v1 fixture 迁移往返）** / **E4 领土逐块 `ownerOf` + 吞并/易主/飞地结果与日志等价** / E5 基线用例零删除 + 新增分计数。同步写入制度 §12.2.1 |

另按 Codex 要求补齐：

- **来源哈希**：`qx-core.js` 文件级 sha256 `f13f6440…d192d57`（108,965 B / 2,041 行）+ C1/C2/C3/C4/C5/C14/C16 七个行区间 sha256（§7.1.4），集成时重算比对，防"顺手优化"。
- **staging 优先**：新模块先写 `preview/module-split/b1-staging/**`；**只有 B1-E** 可在同一批次内复制进 `assets/core/` 并同时加 `<script src>`；严禁"文件进生产却无人引用"（新增风险 **R11**）。搬运被改写列为 **R12**。
- **修正自相矛盾**：初版同时写「B1 不碰 `game-shell.html`」与「任务 E 要加 script」。现明确 **B1-A…D 完全不碰**；**仅 B1-E 改**，且**只加 6 行 `<script src>`**（插在现 L423 之前），HTML/CSS/内联脚本/92 个 id/27 个事件绑定一律不动，可逐行 diff 验证。
- **事件总线降级**：本轮**不引入** `qx-shell-bus.js`；现有 `qx-ui.js:52-59` 的 `safe()` 晚绑定先评估是否够用。**批次 3（拆壳）本轮不实施、不排期**，内容降级为「未来可选」存档。

**只读核查依据**：逐段自由标识符扫描（剔除注释 + 段内声明）得 C1/C5 零外部依赖、C2 五项、C4 四项、C3 五项、C14 七项；`qx-core.js` 文件与 7 个行区间 sha256 实算；`game-shell.html` 现有 script 位置 L196/L421–425/L1252 实测。

**未改**：`qx-core.js` / `qx-ui.js` / `qx-map.js` / `game-shell.html` / `assets/**` / `tests/**` / `verify/**` / `README.md` / `FILE_INDEX.md`；未创建 `assets/core/**`、未创建 `preview/module-split/**`、未建快照。

### 13.7 加载契约统一轮（2026-09-30，Codex 评审后）

**只改** `docs/MODULE_SPLIT_PLAN_20260930.md` 与本文件 §12.2.1 / §12.2.1b。

Codex 的三点阻塞，逐条处置：

| Codex 意见 | 处置 |
| --- | --- |
| 示例里 Node 依赖 `root.QXPARAMS` 前置 `require` 的**全局副作用**，不满足「单独 require 模块」与「既有测试只 require 门面无需修改」 | §7.1.3 改为**标准 UMD，环境分支只在最外层 loader**：Node `module.exports = factory(require("./qx-params.js"), require("./qx-util.js"))`，browser `root.QXTERR = factory(root.QXPARAMS, root.QXUTIL)`；**工厂体同一份**。新增硬规则 **R-4 Node 禁止预置 `globalThis`**、**禁止要求调用方按序 require**；**R-5 Node 无顺序要求**（由各模块 `require` 自解析），browser 才需固定 script 顺序。门面的 Node 分支**自己 require 六模块** → 既有 `require("qx-core.js")` 一行不用改，单模块也能单独 require。同步写入制度 §12.2.1b（含这条反面教材） |
| 新 params 与旧 `QX.PARAMS` **跨实现不能逐项 `===` 对象引用** | §7.1.1 改写：**同一实例判据只在新实现内部**用 `===`（`QX.PARAMS === require('core/qx-params.js').PARAMS`）；**禁止跨实现比较引用**（恒为 false，既不是判据也不是障碍）。跨实现一律**深值/序列化等价**。§7.1.8 相应拆为 **E1b（`PARAMS` 深值等价）+ E6（新实现内部同实例 `===`）**，并在 §7.1.8 开头写明比对口径；全文 `E1–E4` 交叉引用统一改为 `E1–E6` |
| §2.1 旧 IIFE 表述要标过时或替换，别一文两套指令 | §2.1 注入方式段**划删除线并加「已被 §7.1.3 取代」**，写明旧写法在 Node 下不可用；§2.1 其余（门面保留 78 键、测试 require 不改、`TERRITORY_FEATURE_FLAGS`/`AI_ACTIONS` 归属）继续有效 |

**另定**：导出签名与公共参数名固定为 —— `qx-params()` / `qx-util()` / `qx-territory(P,U)` / `qx-events(P,U)` / **`qx-save(P,U,T)`** / **`qx-settle(P,U,T,E,V)`**，形参名 `P`(params) `U`(util) `T`(territory) `E`(events) `V`(save) 不再变动。**本轮只定签名与参数名，未新增任何其他重构。**

**未改**：`qx-core.js` / `qx-ui.js` / `qx-map.js` / `game-shell.html` / `assets/**` / `tests/**` / `verify/**` / `README.md` / `FILE_INDEX.md`；未创建 `assets/core/**`、未创建 `preview/module-split/**`、未建快照。

### 13.8 已观察契约对齐轮（2026-10-01，B1-A/B/C 交付后）

**只改** `docs/MODULE_SPLIT_PLAN_20260930.md`（新增 **§7.1.10**）与本文件 §12.2.1 / §12.2.1b / §12.2.2。**未改** staging、生产、两个视觉预览、任一 `_AGENT_SYNC.md`。

**背景**：B1-A/B/C 已交付 staging（Codex 独立复跑 54/54、120/120、90/90 exit 0），**B1-D 执行中**；**这不是整批集成通过**。本轮只把「已观察到的真实契约」写回方案。

| 观察到的问题 | 写回方案的内容 |
| --- | --- |
| 段哈希算法描述写成 LF | 实测为 **CRLF 连接 + 末尾 CRLF**；A/B/C 三方独立复算**7 段与原值全部一致**，故只作废描述、保留数值 |
| C2 漏 `findNation` 依赖 | **已批准**私有逐字副本（不导出、断 C2↔C6 环）+ 来源 sha256；并立**硬规则：只有无状态纯 helper 可复制，有状态函数禁止复制** |
| C4 漏 `U.clone` | `eventContract()` 需 `clone`；`eventContract` 由 **`QXEVT` 唯一产出** |
| C4 范围写错 | 实际搬运 **L601–897**（旗标→B、`AI_ACTIONS`→E），补范围哈希 `b52501af…` |
| E6 要求了原 `QX` 没有的公开键 | 原 78 键**不含** `clone` 等工具 → **禁止为判定新增公开 API**；改用既有 `QX.PARAMS ===` + 加载缓存/源码注入绑定 + 确定性行为证明 |
| 基线 `test-qx-map` 写成 59 | **实测 121**（文件 11:07 被扩充）；core 184 / territory 146 / event-contract 96 未变，L1 合计 **547** |
| staging 路径写成项目根 | 实际在 **`qunxiong-main-ui.design/preview/module-split/b1-staging/`**，全文路径已改 |

**制度侧同步**：§12.2.1 增一条「**判据不得要求原接口不存在的键**——需要新公开键才能验证的判据，本身就是要求改 API，直接判不合格」；§12.2.1b 增「Node 门面的导出键**只允许**重新挂载子模块**既有**导出，**不得**新增」；§12.2.2 第 3 条补「私有副本只允许无状态纯 helper」。

**E 阶段约束（写入方案 §7.1.10 ④）**：E 分两阶段——**E-2 先在 staging 装配并完成等价证明（不接生产）**；**E-3 生产接入（复制到 `assets/core/` + 加 script + 改门面）须 Codex 单独放行**。当前 A/B/C 已交付、**D 执行中不打断**、**E 未排期**。

**两份 `_AGENT_SYNC.md` 只读核查结论（不移动、不删除、不修改）**：根 `qunxiong/_AGENT_SYNC.md`（342,029 B / 2,338 行）是**项目级唯一权威**，被根 `AGENTS.md:3` 指定；`qunxiong-main-ui.design/_AGENT_SYNC.md`（10,304 B / 119 行）是**地图/审美线的局部登记**，仍活跃追加，**无 `AGENTS.md` 指向、全文未提及根目录那份**。风险：在 design 目录下工作的会话可能漏读根登记 → 登记分裂。建议（交 Codex/地图线/file-governance，**本轮未执行**）：B 顶部加一行指向根登记、`FILE_INDEX.md` 补两行归属、长期再评估合并或归档。

### 13.4 初稿轮（2026-09-30）

**新建**：本文件（初稿，11 节）+ `docs/templates/{WORK_ITEM,ACCEPTANCE,ASSET_RECORD,BALANCE_REPORT}.md`。

**只读核查，未修改**：`AGENTS.md`、`README.md`、`FILE_INDEX.md`、`docs/*`（除本文件与 `templates/`）、`qunxiong-main-ui.design/**`、`tests/**`、`verify/**`、`qa/**`、`tools/**`、`_archive/**`、`_seed-tmp/**`、`opencode-relay/**`、根目录 `.py` / `.png` / `.js`。移动 / 重命名 / 删除 = 0；未 `git init`；未新建 `verify/balance/`。

**完成标记**：`MANAGEMENT_SYSTEM_DRAFT_READY`（初稿）、`MANAGEMENT_FACT_CORRECTIONS_20260930`、`MANAGEMENT_STAGE2_STATUS_FIX_20260930`、`MANAGEMENT_RESTORE_STATUS_CLOSURE_20260930`、`MANAGEMENT_RESTORE_COUNT_CORRECTION_20260930`、`MANAGEMENT_COMPLEXITY_SPLIT_RULES_20260930`、`MANAGEMENT_SPLIT_CONTRACT_RULES_20260930`（B1 契约配套制度）、`MANAGEMENT_UMD_LOADER_RULES_20260930`（加载契约统一）
