# 群雄

项目协作及新增文件归属见 [AGENTS.md](AGENTS.md) 与 [FILE_INDEX.md](FILE_INDEX.md)；每项任务交付时同步索引，预览成果验收前不接入正式页面。

**现行玩法决定**：[docs/GAMEPLAY_DECISIONS.md](docs/GAMEPLAY_DECISIONS.md)。后续开发前先读此文件；旧的 `docs/FOUNDATION.md`、`docs/HISTORY.md` 中若有冲突，以现行决定为准。

**文件归属审计**：[docs/FILE_GOVERNANCE_AUDIT.md](docs/FILE_GOVERNANCE_AUDIT.md)（2026-09-30 首轮 + 阶段2 索引复核：引用扫描证据、待清理候选、可逆操作规范；后续每轮任务完工在此追加）。

**协作与验收制度**：[docs/PROJECT_MANAGEMENT_SYSTEM.md](docs/PROJECT_MANAGEMENT_SYSTEM.md) + [docs/templates/](docs/templates/)。

**当前进度与后续任务**：[游戏进度与规划](docs/GAME_PROGRESS_AND_ROADMAP.md)。**人物资料准备**：[80名春秋战国人物](docs/HISTORICAL_OFFICERS_80.md) + [获得与任用讨论稿](docs/OFFICER_RECRUITMENT_DISCUSSION.md)；尚未接入招募玩法，80人物不等80岗位，郡县已取消。

**最新正式界面（2026-10-05，已接入）**：[打开正式游戏入口](qunxiong-main-ui.design/pages/game-shell.html)。已接入拆分后的主界面、参考图暖黄海洋、DOM字重与地图导航，现有按钮和玩法保留。文件映射、资源引用、40份JS语法、有限19启动场景/55导航断言及两个CWD默认还原预演已独立通过；[交付核对](qunxiong-main-ui.design/preview/ui-formal-production-20261005/codex-review/20261005T024757788Z-e2545e19/FORMAL_INTEGRATION_REVIEW_20261005.md)保留证据。真实整页、原生键鼠/焦点、CTM与三视口尚未实测，不能把有限离线核对当作完整视觉验收。行楷按钮实验独立，不阻主界面接入。

架空历史诸侯争霸模拟器。纯前端单页游戏，电脑浏览器直接打开即可游玩。

**当前唯一主页面**：`qunxiong-main-ui.design/pages/game-shell.html`。后续功能开发和验收以它为准，可在浏览器中打开：

```
file:///C:/Users/Administrator/Desktop/qunxiong/qunxiong-main-ui.design/pages/game-shell.html
```

旧的根目录入口（`game-shell.html` / `index.html` / `map-demo.html` / `theme-picker.html` / `css/` / `js/` / `design-previews/` / `shots/`）已于 2026-09-26 整体归档，见下。主页面**不是原型**：2026-09-26 起已接入 `qx-core.js` 规则层与 `qx-ui.js` 界面层，可进行完整季度回合、政策提出与推进、朝议处理、存读档与终局判定；2026-09-30 再接入 `qx-map.js` 动态归属地图。

---

## 目录

```
qunxiong/
├── qunxiong-main-ui.design/   ★ 现行主页面
│   ├── pages/game-shell.html  唯一主入口（file:// 打开）
│   ├── assets/                8 个主页面直接引用 + 2 个内联生成物 + 4 个非运行时
│    │ ├ 引用：qx-core.js（门面）· qx-turnflow.js（进行逻辑）· qx-ui.js · qx-ui.css
│ │ ＋ 6 个规则模块 qx-params / qx-util / qx-territory / qx-events / qx-save / qx-settle
│   │   │       qx-map.js（动态地图渲染器）· qx-map-data.js（清单·生成物）
│   │   │       map-mask.js · map-borders.js · 无错.png（底图 + 回退底图）
│   │   ├ 生成物（主页面不直接引用，data: URI 内联于 qx-map-data.js）
│   │   │       qx-map-terrain.png（地形层）· qx-map-glyphs.png（66 项字形图集）
│   │   └ 非运行时（**2026-10-17 已归档**到 `_archive/retired-assets-20261017/`）：舆图-绢本*.png ×3 · shell-themes.css · 8 个已 Retired 的 v6-*
│   ├── preview/               独立方案与验收图（生成源 + 证据，仍保留）
│   │   ├── dynamic-map/           阶段1 预览 + 阶段2 快照 stage2-backup/ + 证据
│   │   └── dynamic-map-labels/    66 项文字校对源（B 会话独占）
│   ├── colors_and_type.css / validation-report.json   设计规范草稿与校验报告（未接入运行时）
├── 无错.png                   底图源图（seg_v2.py / gen-borders.py 读取）
├── mask.png                   R=rid 的 1536×1024 领土掩膜（生成链产物）
├── map-mask.js / map-borders.js   生成链产物（gen-*.py 写，probe.py 读）
├── gen-map-mask.py / gen-borders.py / probe.py   地图轮廓生成链（根目录，固定路径）
├── _seed-tmp/seg_v2.py        轮廓链 mask 源头（另有 68 个历史/专项脚本 + 中间数据 + 预览）
│   └── dm1..dm18.py           动态地图链（生成 qx-map-* 资产，不改旧链）
├── tools/event-workbench/     独立事件草稿工具（file:// 双击打开）
├── tests/                     规则测试（node，**4 组共 549 项**）+ 存档 fixtures
├── verify/                    浏览器 file:// 验证脚本、报告、截图
│   └── dynamic-map/           动态地图阶段2 专项证据（QA-STAGE2.md + 21 张取证图）
├── qa/demo-acceptance/        人工/黑盒验收 harness 与历史报告
├── docs/                      项目文档（含制度、模板与治理审计）
├── 日月将沉-ref/              参考资料（非运行依赖）
├── _archive/retired-assets-20261017/  2026-10-17 归档的 12 个非运行时资产（3,803,188 B）+ MANIFEST + RESTORE
├── preview/module-split-20261017/    qx-turnflow 拆分证据与脚本（等价证明 25/25 + 四组测试 549/549）
├── opencode-relay/            多会话接力设施（活跃，勿动，含 .runtime/）
├── _archive/legacy-game-2026-09-26/   旧游戏入口与旧 UI（可逆归档）
├── _AGENT_SYNC.md             多 agent 协作便签（动文件前先读+登记）
├── AGENTS.md                  归属与协作规则
├── FILE_INDEX.md              文件索引与整理说明
├── OpenCode多会话自动接力可行性报告.md   接力工具报告（含 opencode-relay 相对链接，须留根）
└── README.md                  本文件
```

> 归档目录内含 `MANIFEST.json` / `MANIFEST.md` / `restore.ps1`，一条命令可把 8 项按原路径移回根目录。
> 根目录另有 4 个与本项目无关或已损坏的文件（`mpt.zip` 截断损坏、`x_video.mp4`、`pelican-bicycle.svg`、设计工具导出），**尚未处置**，见 `docs/FILE_GOVERNANCE_AUDIT.md` §5 与 §7。
> **本项目不受 git 跟踪**。除 `_archive/` 外，动态地图另有版本快照 `qunxiong-main-ui.design/preview/dynamic-map/stage2-backup/`（16 文件 / 2 层），是阶段2 的唯一回退点。

**回退操作（2026-09-30 已验证，默认只读）**：

```powershell
# 从项目目录或任何目录运行都可以——脚本用 $PSScriptRoot 自定位
& "…\qunxiong-main-ui.design\preview\dynamic-map\stage2-backup\RESTORE.ps1" -Layer L1   # 只读校验，不写盘
& "…\stage2-backup\RESTORE.ps1" -Layer L2 -Apply                                          # 真正覆盖（不可逆）
```

| 层 | 还原点 | 条目 |
| --- | --- | --- |
| `L1` | 阶段2 动态地图**接入之前** | 3 |
| `L2` | M2 修正**之后**、内部边界修正**之前** | 8（其中只有 2 条真会变） |
| — | 浏览器回归 **M2 修正之前** | ❌ **项目内无此快照**（已验证：L2 的 `qx-gameplay-verify.mjs` sha256 与生产一致） |

不加 `-Apply` **一个字节都不写**；覆盖前逐条校验 sha256，不一致即跳过并告警。**`-Apply` 至今未实际执行过**，回退前请自行确认。

---

## 文档

| 文档 | 看什么 |
|------|--------|
| [AGENTS.md](AGENTS.md) | **开工先读**：文件归属规则 + 桌面视频下载约定 |
| [docs/PROJECT_MANAGEMENT_SYSTEM.md](docs/PROJECT_MANAGEMENT_SYSTEM.md) | **项目管理制度初稿**：角色与决策权、单一真实来源、工作流、测试门槛、文档层级、数值分析、固定资产登记、版本存档与发布 |
| [docs/templates/](docs/templates/) | 4 个模板：`WORK_ITEM.md`（任务单）· `ACCEPTANCE.md`（验收）· `ASSET_RECORD.md`（资产登记）· `BALANCE_REPORT.md`（数值分析） |
| [docs/GAMEPLAY_DECISIONS.md](docs/GAMEPLAY_DECISIONS.md) | **现行玩法决定**（已定／草案／暂缓 分列）——冲突时以此为准 |
| [docs/GAMEPLAY_STATE_SCHEMA.md](docs/GAMEPLAY_STATE_SCHEMA.md) | 状态契约：领土归属 / 存档版本与迁移 / 事件数据格式 |
| [docs/DEMO_PARAMS.md](docs/DEMO_PARAMS.md) | 玩法 Demo 的演示数值（**未定稿**，不等于已定规则） |
| [docs/FILE_GOVERNANCE_AUDIT.md](docs/FILE_GOVERNANCE_AUDIT.md) | 文件归属审计、引用扫描证据、待清理候选与可逆操作规范 |
| [docs/PRODUCT.md](docs/PRODUCT.md) | 定位、品牌人格、设计原则、v1 做什么不做什么 |
| [docs/DESIGN.md](docs/DESIGN.md) | 色彩（印章 Rule）、字体、Do/Don't |
| [docs/HISTORY.md](docs/HISTORY.md) | 战国制度底色：七雄性格、军功爵、养士、变法、事件母题 |
| [docs/FOUNDATION.md](docs/FOUNDATION.md) | 玩法与技术地基（2026-09-25 讨论稿，**部分描述已过时**，以 `GAMEPLAY_DECISIONS.md` 为准） |
| [FILE_INDEX.md](FILE_INDEX.md) | 逐文件归属、引用关系、两条生成链、版本快照、归档与待定项 |

**文档优先级**：`GAMEPLAY_DECISIONS.md`（已定规则）> `GAMEPLAY_STATE_SCHEMA.md`（状态契约）> `DEMO_PARAMS.md`（暂定数值）；`FOUNDATION.md` / `HISTORY.md` 为讨论稿与底色，冲突时让位。详见制度初稿 §2。

---

## 玩法一句话

目标玩法：玩家固定扮演秦国君主，在**银两、粮仓、兵力、名望**（四项国家存续资源，任一归零即结束）之间做取舍，**行动力**每季 2—3 点限制主动行动（耗尽只结束本季），并处理地方事务与朝议、承受季末结算的后果。主页面已有可玩的季度 Demo；现行规则见 [玩法决定](docs/GAMEPLAY_DECISIONS.md)，演示数值见 [Demo 参数](docs/DEMO_PARAMS.md)。

主页面顶栏实为 6 个显示位：**四存续资源**（银两/粮仓/兵力/名望）｜**行动力**（独立分区）｜**人口**（背景量，按 `GAMEPLAY_DECISIONS.md` 属状态而非可花费资源）。era 为「战国 · 秦 · 孝公元年」。

**地图**：2026-09-30 起，**动态归属地图已接入主页面**（正式入口不变），由 `assets/qx-map.js` + `assets/qx-map-data.js` 渲染，归属唯一走 `QX.ownerOf(state, rid)`，前端不存第二套归属状态。已通过 Codex 独立验收。`preview/dynamic-map/`（阶段1 预览 + 阶段2 版本快照）与 `preview/dynamic-map-labels/`（66 项文字源）**仍保留**为生成源与证据。证据见 `verify/dynamic-map/QA-STAGE2.md`。

> 事件草稿用 `tools/event-workbench/index.html`（file:// 双击打开），导出内容须校验后才进规则层。

---

## 技术

- 无构建、无后端；主页面 = 2 条 CDN（Tailwind browser 4.3.1 + Lucide 1.8.0）+ **8 个 `assets/` 本地依赖**（`无错.png` `map-mask.js` `map-borders.js` `qx-core.js` `qx-ui.js` `qx-ui.css` `qx-map.js` `qx-map-data.js`），**不引用根目录任何文件**
- `qx-map-terrain.png` / `qx-map-glyphs.png` 是**生成物**：file:// 下不能用 `fetch`，故在生成阶段内联为 `data:` URI 写进 `qx-map-data.js`。**改生成器（`_seed-tmp/dm7-genassets.py`），不要手改产物。**
- SVG 地图 + DOM 界面；底图 `无错.png`（1536×1024），动态地图接管时临时换成 `qx-map-terrain.png`，回退时还原
- 两条生成链（**互不覆盖**）：① 轮廓链 `_seed-tmp/seg_v2.py → gen-map-mask.py → gen-borders.py → probe.py`；② 动态地图链 `_seed-tmp/dm4-merge.py → dm7-genassets.py`（`dm1`–`dm18`）
- 验证入口：`node tests/test-qx-core.js`（184）· `test-qx-territory.js`（146）· `test-qx-event-contract.js`（96）· `test-qx-map.js`（123）= **549 全绿**（2026-10-17 修完 M11d 断言口径）；`node verify/qx-gameplay-verify.mjs`（**63/63**）；`node qa/demo-acceptance/run.mjs`（黑盒验收）；`python probe.py`（地图契约）
- ⚠ 本项目**不受 git 跟踪**，没有版本控制兜底；归档的可逆性靠「先复制再移动 + MANIFEST」，阶段2 回滚靠 `preview/dynamic-map/stage2-backup/`（见 [docs/FILE_GOVERNANCE_AUDIT.md](docs/FILE_GOVERNANCE_AUDIT.md) §9）


## 2026-10-05 · 逐按钮视觉检查当前状态

五组限定源码与原PNG检查已汇总，148初始源控件/标签/实例均有逐ID主结果，62邦交target接线已实际有限复核。发现文案图共用、主题状态图引用、选中规则覆盖与禁用原图双牌等问题，并纠正了capture事件顺序和透明边界等误报。本轮正式页面未修改，真实整页视觉/键鼠/三视口未验，不能称全部按钮视觉合格。详见 [逐按钮检查汇总](qunxiong-main-ui.design/preview/ui-button-visual-audit-20261005/codex-review/20261005T055140196Z-eefcb4e0/FINAL_AUDIT_SUMMARY.md)。当前无施工会话，不重复已结束会话轮询；后续修复另明确范围并做最新可逆快照。


## 2026-10-05 · 六项已确认按钮问题已修复

正式界面已接入；本轮六项已确认按钮源码/资产引用问题已修进正式文件并完成根独立有限复验。当前无运行实施者，两个一次性修复会话精确actor0、范围释放，不再巡查复用。实际页面颜色/位置/整页观感尚未验收，不能把有限源码与原图检查称全部按钮视觉合格。

已修：主题交互状态颜色、筛选选中标记、“去朝议”样式绑定、国政卡片错误图字、禁用双牌引用和朝议尺寸数据。证据 qunxiong-main-ui.design/preview/ui-button-confirmed-fixes-20261005/codex-review/20261005T115237574Z-e08443f2/STYLES_REVIEW.md，两文件快照与默认还原入口 qunxiong-main-ui.design/preview/ui-button-confirmed-fixes-20261005/RESTORE.ps1。原图字体字号与地图保持，实际页面视觉验收仍未完成。


## 2026-10-17 模块并行维护

本轮新增基础经济、AI、内政视图、邦交军务视图、季报终局视图五个运行模块，并保持唯一正式入口。`qx-ui.js` 保留启动/点击/状态替换，`qx-settle.js` 保留玩家规则；QX公开71键及QXUI41键/37方法保持原序。按文件归属分配并行任务，具体见 [模块协作边界](docs/PARALLEL_MODULE_WORKFLOW.md)。

验收与恢复见 `qunxiong-main-ui.design/preview/modular-parallel-20261017/REPORT.md` 和同目录 `RESTORE.ps1`。本轮不改变玩法、图像、样式或存档schema；完整浏览器视觉与原生输入不以DOM测试冒充通过。
