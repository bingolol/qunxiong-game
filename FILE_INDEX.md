## 2026-10-20 · STYLE_REF_IMPROVE_20261020 · Phase B已接入，用户负责画面验收

正式改6文件：assets/ui-unified.css；assets/ui-visual-20261005/styles/{v6-tokens.css,v6-panels.css,v6-narrow.css}；同scripts/shell/{12-nav-tools-resource-fx.js,13-theme.js}（相对qunxiong-main-ui.design）。保留共用红框+真实内容；用户取消按钮反馈，原反馈CSS逐字节保留。整理既有功能色、恢复资源警告色、图例改深墨、海洋衬底#f6e5c7、矮窗口正文滚动/底部按钮保留、文字更新不摧毁内部节点。未改入口HTML、地图JS、规则、字体或图片。

证据和非运行文件：preview/style-ref-improve-20261020/phase-b/REPORT.md与SOURCE_LINES.md、protected-before/final-scan/cascade-production/regression及日志；backup/为6有效快照+MANIFEST+RESTORE.ps1（默认dry-run，显式-Apply）；旧HTML快照/候选只取证不恢复。candidate/是6已接入文件候选及已取消HTML候选；phase-b/intermediate保存图例调整前JS。新增tests/test-qx-style-ref.js为185项集成检查；verify/style-ref-improve-20261020/{inventory.mjs,cascade.py,final_scan.py}为全量模板/样式/哈希验收脚本。AGENTS.md顶部记录用户“不做按钮反馈”等决定，其原件备份在phase-b/AGENTS.before.md。

最终检查：规则四组549/0、parity6264、文字185、样式23931/0（18分支/22朝议/9尺寸/17CSS）；64本地引用存在、47JS语法通过；参考253文件/全部字体图片SHA不变。719文件采样中另外4项为地图会话B2/B3变化，单列未覆盖。用户实页验收，未据静态检查报浏览器通过。

## 2026-10-20 · STYLE_REF_IMPROVE_20261020 · Phase A 样式差距报告

`qunxiong-main-ui.design/preview/style-ref-improve-20261020/`：非运行依赖，仅审计报告。GAP_ANALYSIS.md含七项三段式对照、D0–D10裁决表、已知缺口与未验证项；INLINE_STYLE_INVENTORY.md/.json为120个HTML/386块全量清单与顺序；INLINE_CASCADE_CANDIDATES.md/.json为7011条静态同选择器异值候选（正式页4条，非实页失败数）；CSS_INVENTORY.json为15张V6 CSS计数，另正式加载qx-ui/ui-unified合计17张；SOURCE_LINES.md为源行及SHA；READ_ONLY_BASELINE.json/READ_ONLY_FINAL_HASHES.json/READ_ONLY_VERIFICATION.json记录719文件采样、参考253文件不变及6个外部地图文件漂移。本会话生产、字体、图片、生成链与参考原件零写入。2026-10-20用户已确认D0：保留现在共用一个红框、按钮内容单独填写的做法；不恢复旧图片接线，旧资产保留。D1–D10仍待决定，Phase B未启动。未进行实页视觉或游戏回归，不把旧报告当本轮验收。

## 2026-10-20 · MAP_REF_IMPROVE_20261020 · Phase A 差距分析 + Phase B 实施（均已交付）

**Phase A**（只读产报告）：`qunxiong-main-ui.design/preview/map-ref-improve-20261020/GAP_ANALYSIS.md`（332 行 / 35,462 B / sha256 `B14AD646…F28`）——基于 `docs/ryjc-ref/02-MAP.md` 对照群雄地图七项必查 + 5 项顺带发现，全部结论附行号证据，含裁决清单 P1—P9。

**Phase B**（用户裁决「按照日月将沉的做法做」，已实施 P1—P6 + P9，P7 清理项与 P8 郡层未做——P8 为玩法硬禁令）：
- P1 tip 内容重建仅 region 变化时做 + moveTip 只挪位置；P2 frameCache/dropFrameCache（300ms TTL + 按下/滚轮/resize 作废）+ `toMap` 三级回退（自算→CTM→手算，修正旧兜底缺相机反解）；P3 吸附容差屏幕化（SNAP 按屏素语义，满缩放与旧行为逐点等价）；P4 mctx 补 `willReadFrequently`；P5 两套掩膜（05/qx-map.js）各抽 R 通道进 Uint8Array（消费点 06/ocean/qx-map.js 同步，qx-map.js L358 旧「缺 *4 读错通道」bug 顺带修正）；P6 05 buildIndex 顺带算 REGION_BBOX + 06 buildHighlight 按 bbox±2 限扫。
- 改动生产文件 7：`05/06/07/08/10-*.js`、`qx-ocean-ochre.js`、`qx-map.js`；P9 勘误 4 处（本文件 L179/L180/L502 + MODULE_SPLIT_MAP L271：`D.terrain` 实为文件路径，仅 atlas/mask 内联 data: URI）。
- 验证：vm 语法闸 7/7；`node tests/test-qx-{core,territory,event-contract,map}.js` = 184/146/96/123 全 0 失败（549/549）；`test-qx-modular-parity.js` EXIT=0（6264 通过）；行为冒烟 `preview/map-ref-improve-20261020/verify/behavior-check.js` 18/18（真实 mask R 通道数据：R 抽取逐点一致、REGION_BBOX 全量比对、ocean 计数一致、toMap 7 组相机往返闭合 <1e-6、regionAt 满缩放逐点等价 1524 点、s=0.5 只放宽 1659/反向 0、zm=2 只收窄 1335/反向 0）。**真实浏览器视觉/交互仍未覆盖**（本机 Browser Use 拒 file://，历史限制未变）。
- 可逆快照：`preview/map-ref-improve-20261020/backup/`（9 文件改前版 + MANIFEST.json 含 sha256 + RESTORE.ps1 默认 dry-run；改后 dry-run 实测 would-OVERWRITE 9 / no-op 0）。未动任何生成物与 `_seed-tmp/` 生成器（P6 用运行时 bbox 方案）；`日月将沉-ref/` 严格只读。
**Phase B3**（用户实测「死丝滑了，但点击选国左栏弹出还有一点卡」后追加，2026-10-20）：点击卡点 = #hitHighlight 仍是 1536×1024 的 SVG image data URI，每次换国（含悬停跨国的 mousemove）都触发整幅解码+栅格化（PERF_MAP 点击 130–168ms 主构成；syncLeft 本身实测仅 2–3ms）。修法（B2 预告的下一候选）：① game-shell.html L288 `#hitHighlight` 由 `<image>` 改 `<g>`；② 06 paintHighlight 矢量模式改**直嵌 SVG path 片段**（radialGradient qxHlGlow + 内深线 + 外亮线，与旧 image 版逐属性一致），换国只重绘该国 bbox 小块，同国重复 hlShownId 零开销；位图回退在 g 内包 `<image>`。MutationObserver 联动已核（path/defs 被 tagName 守卫挡住、位图串不在 V.images 表不二次替换）；composition-adapter 的 insertBefore 对 g 同样成立。改动 2 文件（game-shell.html 28,001B + 06）。验证：语法 OK、四组 549/549、parity 6264、行为冒烟 **26/26**（新增 W 组：位图回退在 g 下写入/换国写入/清空）。快照 `backup-r3/`（RESTORE-R3.ps1 dry-run would=2）。**请用户实测：点选国家→左栏弹出是否即时**。已知边界：老 QA 设施 qa/demo-acceptance/lib/page-ops.js 的 sel().highlight 字段读 href，新结构下为空（历史 QA 工具非运行依赖，如实标注不伪装兼容）。

**Phase B4**（用户实测 B3 后「光标移到其他国家疆域时选中框延迟很大」+授权「检查一下优化整个地图的性能」，2026-10-20）：B3 剩余热路径 = paintHighlight 每次换国仍 innerHTML 全量重建（几百 KB 大 d parse + DOM 重建 + 渐变 defs 重建）+ radialGradient 大面积逐像素插值栅格化 + mousemove 无节流（120Hz 鼠标跨国扫过时每个中间国都重建一遍）。三改：**P10** 矢量高亮改**预建 path 池**——每国 `<g>`（双 stroke path）建一次后 display:none 常驻，paintHighlight 只切 display；启动 600ms 后 hlPrewarmTick 每帧预建一国（32 帧铺满），QXMAP_VECTOR_DATA 未就绪 400ms 轮询；位图回退改常驻 `<image>` 节点（href/display 切换，同串不重写 href），池 g 与 image 共存零重建。**P11** 高亮填充 radialGradient → 纯色暖光 `rgba(255,224,168,.18)`（对齐日月将沉纯色做法；金边双线逐属性保留；视觉差异：中心亮光变均匀暖光——用户若裁决保留渐变观感，单跑 backup-r4 回退）。**P12** 悬停 mousemove 改 rAF 节流（每帧至多一次悬停检测；中间国合并跳过；mouseleave/拖动起始丢弃挂起事件）。改动 2 文件：`06-tint-highlight.js`（改后 10,787B / sha256 `A8E54ECA…8BB5`）+ `10-tip-detail-map-input.js`（改后 8,047B / sha256 `FEB8C530…96A3`）。验证：语法闸 3/3；四组 549/549；parity 6264；行为冒烟 **35/35**（W 组改写为常驻 image 断言 4 项 + 新增 X 组池行为断言 8 项：建池/换国 display 切换/切回复用/同国 no-op/清空保留池/惰性补建/两模式共存）。快照 `backup-r4/`（RESTORE-R4.ps1 dry-run would=2；回滚四级：backup-r4→backup-r3→backup-r2→backup）。**请用户实测：光标快速跨国扫过时选中框是否跟手**；顺带观察 P11 纯色暖光观感（不喜欢可只回退观感项）。已知边界：behavior-check 不加载 10，P12 节流由语法闸+代码审读覆盖；预热期（启动后前 32 帧）悬停到未预建国仍惰性建一次，之后永远 display 切换。

**Phase B2**（用户实测反馈「很卡一点都不丝滑」后追加，2026-10-20）：根因链 = `qx-map-vector.js` 的 MutationObserver 把地形/归属/海洋全部 href 替换为 15MB 巨型 SVG data URI（矢量模式），而相机走 SVG attribute transform（每帧全量重绘）且无 rAF 合并——与 PERF_MAP_20261017 trace 一致（地图点击中位 155.7ms、RasterTask 墙钟 113ms/CPU 仅 0.7ms=纯等栅格化）。按日月将沉 v175 + game.js:2357-2362 做法修：① applyZoom 相机改 **CSS 合成层**（`.map-zoom` transform，CSS 预留的 transform-origin:0 0 + will-change:transform 生效；qxCamera 保持恒等，toMap 公式两种相机同构无需改）；② **rAF 合并** scheduleZoomCommit（拖动/滚轮/键盘 repeat 每帧只提交一次，`window.__qxDiag` 计数供离线断言）；③ wheel 锚点走 frameCache、去掉无谓作废（frame 布局只随 resize/左栏宽窄变）；④ 06 paintHighlight 同串跳过。改动 3 文件：07/10/06。验证：语法闸 3/3、四组 549/549、parity EXIT=0（6264）、行为冒烟 **23/23**（新增 V 组：4 schedule→1 commit、相机串含 translate+scale+正确 zm）。快照 `backup-r2/`（B2 起点 + MANIFEST + RESTORE-R2.ps1，dry-run would=3；`backup/RESTORE.ps1` 仍可全套回滚至 B 前）。**丝滑度与静止后清晰度需用户实页手感验收**；若静止后模糊或观感异常，单跑 `backup-r2\RESTORE-R2.ps1 -Apply` 只回滚 B2。

## 2026-10-17 · 领域词汇表与 ADR（DOMAIN_GLOSSARY_20261017）

本条登记域建模会话新增的两份治理文档。未改任何生产文件、规则模块或资产；`pages/`、`assets/`、生成物零触碰。

| 范围 | 归属与用途 |
| --- | --- |
| `GLOSSARY.md` | 根级领域词汇表（新建）：国家/领土/事件三族 16 词条的正式词义与禁用词；含总称「待决事项」与另立的「局势」。讨论、文档与新代码用词以此为唯一权威，与 `docs/GAMEPLAY_DECISIONS.md`（玩法决定）互补不重复。 |
| `docs/adr/0001-nation-id-is-name.md` | 架构决定记录（新建，首条 ADR）：国家标识 = 国名字符串；含被否选项（数字 id / slug）与存档兼容后果。 |

## 当前模块边界（MODULAR_PARALLEL_20261017）

本条优先于下方历史数字。正式唯一入口仍为 `qunxiong-main-ui.design/pages/game-shell.html`。运行规则模块为9个加门面：params/util/territory/events/save/economy/ai/settle/turnflow → core；规则门面71键同序。

- 新运行模块5项：`assets/qx-economy.js`（基础收支）、`assets/qx-ai.js`（非玩家决策与成本）、`assets/qx-ui-governance.js`（7个内政视图/helper）、`assets/qx-ui-foreign-military.js`（4个邦交军务视图）、`assets/qx-ui-reports.js`（4个季报终局视图/helper）。均被正式入口显式加载。
- 原宿主仍为 `assets/qx-settle.js`（玩家规则与聚合）和 `assets/qx-ui.js`（启动、点击、存档、顶栏与左栏接线）；QXUI为实测41键/37方法/4字段，键序不变。不能安排多人同时写这两个共享宿主。
- 并行写入边界和接口见 `docs/PARALLEL_MODULE_WORKFLOW.md`；模块与锚点见 `docs/MODULE_SPLIT_MAP_20261017.md`。不改玩法、数值、存档结构、地图、样式或图片。
- 新测试 `tests/test-qx-modular-parity.js`：冻结本轮原件的新旧完整行为对照；正常执行测试正式assets，环境变量 `QX_MODULAR_CANDIDATE_DIR` 可选候选目录。备份是本测试的历史对照输入，须保留。
- 本轮证据/候选/快照：`qunxiong-main-ui.design/preview/modular-parallel-20261017/**`。正式恢复统一走该目录 `RESTORE.ps1`，默认dry-run，显式 `-Apply` 才覆盖；还原后新模块保留为未加载文件。
- 既有根目录 `preview/module-split-20261017/**` 是上轮turnflow证据，勿与本轮formal preview混淆。没有删除或移动旧资产。

| `preview/module-split-20261017/` | **2026-10-17 新增**（`MODULE_SPLIT_TURNFLOW_20261017`）。qx-turnflow 拆分的证据与脚本目录：`extract-turnflow.js`（逐字搬运生成器，默认 dry-run）· `verify-equivalence.js`（新旧等价 25/25）· `check-deps.js`（依赖差集分析）· `verify-browser.mjs`（真实浏览器 21 项断言，**尚未跑成**）· `out/`（4 个部署产物）· `sandbox/{old,new}/`（对照环境）· `backup/`（3 个被覆写文件的快照）+ `MANIFEST.json` + `RESTORE.ps1`（默认 dry-run） |
| `_archive/retired-assets-20261017/` | **2026-10-17 新增**（`RETIRED_ASSETS_ARCHIVE_20261017`）。12 个非运行时资产 / 3,803,188 B 的可逆归档：8 个已 Retired 的 `v6-*` + `舆图-绢本*.png` ×3 + `shell-themes.css`。**真孤儿为 0**。含 `MANIFEST.json` + `RESTORE.ps1`（默认 dry-run，目标已存在且哈希不同则拒绝覆盖） |## 2026-10-16 · 当前正式 UI 已收敛为统一展示层

本条优先于下文旧按钮素材接线状态。唯一正式入口仍为 `qunxiong-main-ui.design/pages/game-shell.html`，现 27307 bytes / SHA256 `125b9d1637e979b8626ae60f99b557ea6e064044461ffbc205f191a428d84e9c`。

- 新增正式运行依赖3项：`assets/ui-unified.css`、`assets/ui-unified-controls.js`、`assets/ui-unified-frame.svg`。统一朱砂红框、真实 DOM 文字、尺寸组与面板/表格/提示样式；朝议标题不再按整列2:1放大。
- 生成源：`_seed-tmp/dm9-ui-frame.py`，只读输入为既有 button-004-normal.png；SVG 不手改。原PNG未改。
- 停用正式页的6张旧按钮CSS与2个旧装饰/文字图绑定脚本；原文件保留作历史/潜在预览依赖，未清理或移动。旧 full/gap 图片不再当作本页按钮文字的唯一来源；其归档需另核引用与进程。
- 预览/快照/验收：`qunxiong-main-ui.design/preview/ui-unification-20261016/**`，含 REPORT、MANIFEST、RESTORE、backup、真实模板清单、级联与依赖检查。正式入口未复制到第二个可玩的index。
- 已验证：17面板/分支、144去重控件、真实朝议22/22、四宽度级联 50834/0；依赖与键盘模块隔离检查 67/0；原有468资产SHA未变、地图DOM相同。**这些不是实页像素验收；浏览器视觉/原生交互仍未验证。**
- 前两轮目录 `preview/map-xianyang-20261016/**`（地图默认咸阳与矢量展示；用户明确暂保留）和 `preview/ui-button-repair-20261016/**`（局部修补，现被本轮展示接线取代）均保留，不能将其旧报告冒作本轮证据。

# 群雄项目文件索引与整理说明

## 2026-10-05 当前：正式主界面地图已接入

本条优先于下文旧“仅预览/正在实施/入口未改”历史状态。人工明确“接入进去”后已完成实际正式接入。唯一正式入口 `qunxiong-main-ui.design/pages/game-shell.html` 当前26992B/SHA256 `6451e2bc93d9bf60f4cc4a326cf69f97a37ff64299967d21ca1525d050974358`，整Buffer等已审预备包；不再是仅预览或仍施工状态。正式 `assets/ui-visual-20261005/**` 已新增425运行文件（21CSS/27JS/377PNG），16既有模块与底图复用不覆盖。暖黄海洋#f6e5c7、题签、现按钮、DOM字重/字号及既有玩法保原样。

一次性会话 ses_ef61f867bffec7z32H1jdtT7Yp 已ready msg_109f4e44d001fhbVdlt23ZLM60，独立核精确actor0，写范围释放，结束不复用。根独立run 20261005T024757788Z-e2545e19：442映射实际source/正式target SHA和整Buffer一致，新增namespace恰为425；22CSS/40本地JS引用存在、40语法通过，455CSS图引用/22朝议×5状态/两山两浪/mapBg/terrain规范并集379PNG与映射零差集。完整strict有限19启动场景及55导航断言各0失败；两个真正CWD默认RESTORE exit0/would_restore=1，独立列明输入前后SHA/bytes不变。以上口径分开，不当浏览器全量绿。

原92890B入口已复制到本轮backup，SHA `ebafb796242bf42a28bacf7198fdf13fc8a731ef5130356730a90d50628718e2`。backup/MANIFEST外部SHA匹配；RESTORE.ps1只恢复该一HTML，默认只读、显式-Apply才写，新增425资源保留不用自动删除。正式目录没有执行Apply；作者Temp sandbox已实际Apply，执行范围偏差见独立审查。

实际文件接入已交付；真实整页观感/computed/原生键鼠焦点/CTM/三视口及实际QXUI地图Canvas加载仍未覆盖。最新人工已知限制授权文件接入，旧真实页面前置门禁被覆盖，不据此假报实页验收。禁止browser/CDP/localhost/换会话页面等绕先前工具拒绝。行楷独立实验不阻主交付，郡县取消、80资料完成且招募未实现；不新增风格/玩法范围。

| 范围 | 归属与用途 |
| --- | --- |
| `qunxiong-main-ui.design/pages/game-shell.html` | 正式唯一游戏入口，本轮已接入的新主界面地图。 |
| `qunxiong-main-ui.design/assets/ui-visual-20261005/**` | 正式实际运行依赖，21CSS/27JS/377PNG；不含QA、报告或runs。 |
| `qunxiong-main-ui.design/preview/ui-formal-production-20261005/backup/**`、`RESTORE.ps1` | 本轮原正式入口可逆快照、外部SHA与固定HTML还原；非运行资产。 |
| `qunxiong-main-ui.design/preview/ui-formal-production-20261005/runs/**`、`codex-review/**` | 本轮部署、自查和独立有限验收证据；不是游戏加载依赖。 |
| `opencode-relay/.runtime/ui-formal-production-20261005.*` | 一次性任务送达、根串行登记与独立核对驱动；调度设施。 |

## 2026-10-05 当前新增任务（优先于下文“当前唯一”历史状态）

人工要求新会话全局检查交互按钮与排版、加载 GitHub 前端 skill，并准备正式接入。启动失败补核已经交回并通过限定独立验收，当前仅全局审查仍在执行；不部署生产，不把静态审查当整页视觉验收。

| 文件或范围 | 用途、引用与当前状态 |
| --- | --- |
| `.opencode/skills/web-design-guidelines/**` | 项目级 OpenCode 前端审查 skill，Vercel 官方原文 SKILL.md（commit 063bee94c3f4df8453406c830b0a7df0f2860278）；含已审规则副本和 SOURCE.json。实际 OpenCode debug skill 已发现此路径，新会话原生 skill 工具 completed 于 msg_107b8e0f80016wUewbIF1BnPti，官方规则 webfetch 也 completed；不是游戏运行资产，不改全局 provider/身份/权限。 |
| `preview/ui-global-interaction-layout-audit-20261005/**` | 新一次性会话“群雄全局按钮排版审查与接入准备·一次性20261005”ses_ef8472159ffeaOt6DBfP4IoOI3 已实际收到 msg_107b8df10001ZuuGHa39FfItmg/PID39804。唯一报告/证据写入范围；按钮族接线与状态、排版源码风险、真实运行引用闭包及正式接入方案待交回。所有产品、生产和共享治理只读。 |
| `opencode-relay/.runtime/ui-global-interaction-layout-audit-20261005.*` | 本轮 skill 安装驱动、任务单、防重复新建驱动与真实送达记录；调度设施，非游戏依赖。创建驱动第一次设置检查在 intent/launch 之前停止，修正为读取真实最新 assistant 设置后才创建，未重复创建或派发。 |

原启动失败补核 ses_ef85982d0ffet7zWTs2ekSfY1c 已 ready msg_107cd8d640019MFZx6r3QaGtd4，原精确 PID33004/实际 title 与 --session 关联实施者0、独占释放不复用。14-bootstrap.js 现6340B/SHA43e1d586e6400e51ca5e078d0746be83eaa419ad18c03c015e08db25eb0f6e03，现行 SHA 以 mask-failure-guard/MANIFEST 覆盖旧主清单14历史值。根实际原三QA复跑24检查/19启动用例/39导航断言各0失败、四处反向全字节等修前基准、另23模块保持；附加早期受控读取错误也停止无初始化。一个非阻塞诊断末句对 loaded=true 的假设过窄已记录，不另造返修任务。当前审查读取已接受补丁版本，仍需完整审查和真实页面验收。

| 新完成证据 | 用途与限制 |
| --- | --- |
| `preview/ui-map-modular-startup-fix-20261004/codex-review/20261004T171351699Z-c635efea/MASK_FAILURE_GUARD_REVIEW_20261005.md`、同名JSON | 根限定独立失败保护验收与诊断/计数勘误。Node完整strict15文件加小stub，真实页面/真实QXUI地图六层未覆盖，非正式交付。 |
| `.runtime/codex-mask-failure-review-20261005.mjs`、同名run目录、`codex-mask-failure-close-20261005.*` | 原三QA仅I/O适配副本与真实输出、额外受控失败、actor归属预检及sync自有段字节保护；调度/验收证据，非游戏资产。 |

## 2026-10-04 当前补记（优先于下文历史会话状态）

主界面地图视觉与导航已交回，最新限定接受仍为`preview/ui-map-nav-parity-20261004/index.html`。拆分版及启动修正版均已交回；正常四加载间隙、缓存、真正依赖晚到及重复启动已独立通过。受控绘图失败仍被当成成功初始化，最后一个新会话只写现启动包14-bootstrap.js与新的mask-failure-guard证据目录，不改入口、样式或其他模块；原源和生产只读。真实页面与正式接入未完成，行楷隔离实验不阻塞现有按钮的主交付。

| 文件或范围 | 用途、引用与当前状态 |
| --- | --- |
| `preview/ui-map-modular-selfcheck-20261004/**`、`opencode-relay/.runtime/ui-map-modular-selfcheck-20261004.*` | 拆分任务已ready msg_1071d26f0001afTukWlIpA0YyO，ses_ef94c7480ffe2bqjMLTpZ5TuHI精确actor0、撤独占不复用。入口29659B/bb7d2b5d…f4e0，9CSS/14JS；46inventory/49来源/23块抽取根独立匹配，但启动时序未过，暂不接受作者154绿。原件历史只读。 |
| `preview/ui-map-modular-selfcheck-20261004/codex-review/20261004T140055772Z-c1cc8367/**`、`.runtime/codex-modular-review-20261004.mjs` | 根独立完整strict脚本时序探针与SHA；含受损sync原字节副本847516B/07ae27d9…f1d9、REVIEW.json和限定裁决。非游戏依赖；不把小stub冒真实页面，不删证据。 |
| `preview/ui-map-modular-startup-fix-20261004/**`、`.runtime/ui-map-modular-startup-fix-20261004.*` | ses_ef8c48059ffe6LbZFOMeCZNKE2已ready msg_1077f50120019FWG7G64Rb4a12，精确actor0、撤独占不复用。入口29874B/7df710ef…1328、9CSS/15JS；根四原QA实际exit0/24模块与21原样/49来源成立，正常启动核心局部接受。原主MANIFEST的14 SHA b490550d…0f36为本轮失败保护补丁前历史，补丁交回以后按下行新清单优先，不覆盖旧件。 |
| `preview/ui-map-modular-startup-fix-20261004/codex-review/20261004T155634420Z-a1a830c7/**`、`.runtime/codex-startup-fix-review-20261004.mjs` | 根四段实际重放与11受控探针，真正晚到成功；绘图失败loaded=true/maskFailed=true仍启动，不能全绿。含STARTUP_FIX_REVIEW_20261004.md、独立JSON及原QA仅I/O改写副本，非游戏依赖。 |
| `preview/ui-map-modular-startup-fix-20261004/scripts/14-bootstrap.js`、同包`mask-failure-guard-20261004/**`与`.runtime/ui-map-modular-mask-failure-guard-20261004.*` | 当前唯一ses_ef85982d0ffet7zWTs2ekSfY1c实际收到msg_107a67db3001nJ5pi7eWNk5JO3/PID33004，waiting。只先maskFailed停止/清timer、超时补具体mask原因；新baseline/清单/QA记录此次14覆盖条目，index/其余模块/旧报告与QA只读。OpenCode不写sync，根代登记。 |
| `docs/HISTORICAL_OFFICERS_80.md` | 80名春秋战国真实人物资料，QXH001—080唯一编号；背景、别称、古籍来源与任职方向建议。设计资料，生产零引用，非80人招募系统已实现。 |
| `docs/OFFICER_RECRUITMENT_DISCUSSION.md` | 求贤、荐举、来投与任用的讨论稿，互链80人资料；规则未确认，不改现有六演示官员、岗位或存档。 |
| `docs/research/officers-80-20261003/CHECK.md` | 本批文档结构、计数、链接与范围检查记录；不是学术定论或运行时验收。 |
| `docs/GAME_PROGRESS_AND_ROADMAP.md` | 游戏进度、任务依赖与维护规划；本轮同步新视觉任务及80人资料准备，不替代现行玩法决定。 |
| `preview/ui-map-combined-20261002/**`、`preview/button-text-lab-20261002/**` | 原组合与单图叠字隔离实验，已交回，仅预览。原会话释放独占、不复用；真实整页与输入未覆盖，导航对齐及实验小缺陷见独立REVIEW。 |
| `preview/ui-map-combined-20261002/codex-review-20261003/REVIEW.md` | Codex独立只读审查，记录SHA、离线图证据、dry-run及未通过/未覆盖项；非游戏依赖。 |
| `preview/ui-map-ochre-bold-20261003/**`、`preview/button-xingkai-lab-20261003/**` | 海洋参考暖黄与题签修正已独立离线64/0并看图局部通过，index09fef093…fff9a/modulecc8fc1f5…305c；非整页或生产。旧题签覆盖FAIL为修前历史。DOM字重有限源规则已独立70/0，54项作者/初始值、16项依赖UA建模；真实可见性与样本数字口径仍未覆盖，行楷待选择。当前产品只读；目录尾分隔符/卷根归一独立通过，默认两真实CWD零写，五实际CLI负例通过；未Apply，非整页验收。字重源审计和新组合导航离线验收结束；当前没有实施会话，真实页面验收与行楷选择仍待办。 |
| `preview/ui-map-ochre-bold-20261003/codex-review-20261003/**` | Codex独立审查及真实模块重放唯一证据，REVIEW.md区分通过/失败/未覆盖；用户参考PNG与COLOR_PICK记录代表底色#f6e5c7。交付后辅助证据，不计旧created清单，不是运行依赖。 |
| `preview/ui-map-ochre-bold-20261003/ocean-reference-yellow-fix-20261003/**` | 海洋修正已交回结束；43项created/2backups/180顶层来源清单匹配。颜色及题签离线层局部通过，旧RESTORE仍未满足完整Apply合同，不使用其删除路径；旧材料/QA保持历史，完整独立限制见Codex YELLOW_FIX_REVIEW。 |
| `preview/ui-map-ochre-bold-20261003/codex-review-20261003/YELLOW_FIX_REVIEW.md`、`replay-yellow-fix.mjs`与唯一重放run目录 | 独立真实模块64/0、颜色/题签离线图及还原合同不足；两重定向适配失败run保留，非产品失败。辅助证据不是运行依赖。 |
| `preview/ui-map-ochre-bold-20261003/ocean-two-file-restore-contract-20261003/**` | 已交回释放独占，默认两CWD与备份绑定独立局部通过；Apply的stage/log/history归属和冲突守卫不足，不Apply不全验通过。旧包历史保留。 |
| `opencode-relay/.runtime/ui-ochre-bold-xingkai-20261003.aborted.*`、`ui-ochre-bold-recovery-20261003.*`、`ui-ochre-bold-human-retry1-20261003.*`、`ui-ochre-bold-human-retry2-20261003.*` | 旧中断/403及retry2交付记录；均结束释放，仅保历史。调度设施，不是游戏资源，不复用结束会话。 |
| `opencode-relay/.runtime/ui-ocean-reference-parchment-title-fix-20261003.*` | 海洋修正结束，ready msg_10106cd02001w96g41X4npK0vU，PID28332/marker0，不复用；保调度历史。 |
| `opencode-relay/.runtime/ui-ocean-two-file-restore-contract-20261003.*` | 已ready msg_1015bc073001hbNPh2ND7MmMvs，PID47120/marker0，独占释放，不复用；调度历史。 |
| `preview/ui-map-ochre-bold-20261003/ocean-two-file-restore-output-guard-20261003/**`、`opencode-relay/.runtime/ui-ocean-restore-output-guard-20261003.*` | 已ready msg_101ac7a910012NZBbT36CaxquQ，PID47180/marker0，释放不复用；固定输出/默认及链接拒绝独立局部通过，目录尾分隔符/卷根范围未通过。旧包历史，未Apply。 |
| `preview/ui-map-ochre-bold-20261003/ocean-two-file-restore-normalized-path-20261003/**`、`opencode-relay/.runtime/ui-ocean-restore-path-normalization-20261003.*` | 已结束释放，最新通知ready msg_101f4e0c1001AVW3Ltx62nDDJD，PID8992/marker0；43430B RESTORE/bbce8270…23521独立核包/源码合同/两CWD及五CLI负例通过。作者164项不冒独立全量，实际Apply未覆盖；历史原件与沙盒保留，非运行依赖，不复用。 |
| `preview/ui-map-ochre-bold-20261003/codex-review-20261003/RESTORE_NORMALIZED_PATH_REVIEW.md`、`opencode-relay/.runtime/codex-normalized-path-acceptance-20261003.*` | 根Codex独立裁决、四报告勘误与sync原字节保护证据；此次路径归一通过，实际恢复/整页未覆盖。非运行依赖。 |
| `preview/ui-map-ochre-bold-20261003/font-weight-cascade-audit-20261003/**`、`opencode-relay/.runtime/ui-font-weight-cascade-audit-20261003.*` | 原任务已ready msg_104efe2020016bHB16TWgQMEei，PID23168/相关writer0、独占释放，不复用。根同源脚本独立重放70/0仅有限字重核心通过；作者60/10与15夹具勘误为54/16和16夹具，hidden_samples62不作真实可见性。原脚本/JSON/REPORT保历史，76KB审计非运行依赖，不继续扩通用引擎。 |
| `preview/ui-map-ochre-bold-20261003/codex-review-20261003/FONT_CASCADE_REVIEW_20261004.md`、`font-cascade-independent-20261004/**`、`opencode-relay/.runtime/codex-font-acceptance-nav-*-20261004.*` | 根独立同源重放run20261004T035618Z-7316d81e、四固定b/动态span源匹配与分类勘误，字号/字体源候选保持；仅局部，不是computed/全页验收。sync原字节保护、串行治理与导航交接辅助证据，不是运行依赖。 |
| `preview/ui-map-nav-parity-20261004/**`、`opencode-relay/.runtime/ui-map-nav-parity-preview-20261004.*` | 一次性ses_efae45f5dffegIPNGfldZ36MnU已ready msg_1054012ff0017V6I9AMhZhkqzC，原实施者结束、独占释放，不复用。新入口104278B/73d69275…8308只预览；根实际同源QA77/0、六正式段逆向整Buffer等原暖黄源、12原包/20来源前后保持。只接线/逻辑局部接受，真实全页/键鼠/CTM/三视口未覆盖，未生产部署。 |
| `preview/ui-map-nav-parity-20261004/codex-review/**`、`opencode-relay/.runtime/codex-nav-parity-*-20261004.*` | 根独立复跑run20261004T051338Z-572a4a83、NAV_PARITY_REVIEW_20261004限定裁决、原包/来源SHA与sync治理证据。保留作者原QA/报告/清单；不跟随其另派浏览器或直接删除的建议。非运行依赖。 |

唯一正式入口仍为 `qunxiong-main-ui.design/pages/game-shell.html`。下文郡层候选条目只作历史：用户已取消郡县，不继续实现、测试或接入。旧B1/nav已正式交付，不重复部署。监督已合为automation-7，每40分钟，无变化静默。

> 持续维护规则见 `AGENTS.md`。每项开发或验收任务结束时检查新文件归属、实际引用和文档同步；当前并行工作中的文件不移动。

> 建立：2026-09-25（long · 按用户指令做的归类整理）
> 原则：不动运行依赖、不改功能代码、不删任何文件；只移动「经引用分析证明不被运行时/脚本按固定路径读取」的辅助产物。

> 后续开发与验收的主页面：`qunxiong-main-ui.design/pages/game-shell.html`（2026-09-26 起，替代根目录 `game-shell.html`）。
> 旧入口与旧 UI 共 8 项已于 2026-09-26 可逆移入 `_archive/legacy-game-2026-09-26/`（未删除，`restore.ps1` 可还原）。详见 `_AGENT_SYNC.md` 顶部的用户最新指示。

> ⚠ **2026-09-30 治理轮已核实本文件并更正过时条目**（生产依赖表、根级文件引用者、`_seed-tmp` 数字、「六资源/崇祯待裁决」项、失效脚本数）。逐条证据与全部待清理候选见 **[`docs/FILE_GOVERNANCE_AUDIT.md`](docs/FILE_GOVERNANCE_AUDIT.md)**。本轮**未移动、未重命名、未删除任何文件**。
> ⚠ **本项目不受 git 跟踪**（`git ls-files Desktop/qunxiong` = 0 条）——归档的可逆性只能靠「先复制再移动 + MANIFEST」，不要指望 git 回滚。

## 当前新增目录归属（2026-09-30 · 阶段2 接入后复核）

| 位置 | 归属与状态 |
| --- | --- |
| `assets/qx-core.js`、`qx-ui.js`、`qx-ui.css` | 玩法 Demo 的正式规则/界面/样式代码；不属于旧归档。`qx-core.js` 曾由玩法骨架会话独占改写，该会话已交付 `docs/GAMEPLAY_STATE_SCHEMA.md`（09-30 01:09）。 |
| **`assets/qx-params.js`、`qx-util.js`、`qx-territory.js`、`qx-events.js`、`qx-save.js`、`qx-settle.js`** | **B1 模块拆分 · 已接入生产**（2026-09-30）。六个玩法模块与 `qx-core.js`（装配门面）**同级**放在 `assets/`（不是 `assets/core/`）。生成源与全部验收证据：`preview/module-split/b1-production-backup-20260930/`，状态 `DEPLOYED__NEVER_RESTORE_APPLIED`。⚠ `qx-util.js` 是**刻意不挂到 `QX`** 的私有工具（E-5），它只作为前置依赖被 `qx-core.js` 的工厂闭包消费。 |
| **`assets/qx-map.js`、`qx-map-data.js`、`qx-map-terrain.png`、`qx-map-glyphs.png`** | **动态归属地图 · 已接入生产**，正式入口仍是 `pages/game-shell.html`。Codex 于 2026-09-30 分三轮独立验收：阶段2 接入（`DYNAMIC_MAP_STAGE2`）→ 疆域内部细节（`MAP_INTERIOR_CAPITAL_QI_20260930`）→ **都城名语义审查（`MAP_CAPITAL_SEMANTIC_AUDIT_20260930`，最新一轮，语义与字形均已接受）**。后两项与 `qx-map-data.js` 同为**生成物**。 |
| `preview/dynamic-map/` | **阶段1 独立预览 + 阶段2 生成源与证据，仍保留**（**220 文件 / ≈14.9 MB**）。含 `labels-b/`（B 成果本地副本）、`stage2-backup/`（版本快照，**49 文件 / 5 层**，见 §8.3）、`terrain-with-old-borders.png`（残影修复前的地形原件，**唯一的逐像素还原点**）。 |
| `preview/dynamic-map-labels/` | **B 文字校对源数据仍保留**（234 文件 / ≈23.3 MB），66 项字形与证据。会话独占源，不得移动。含 `fallback-kaiti/`（**证明同一管线可用系统楷体渲染任意文本**，`dm28` 换字形的依据）。 |
| `verify/dynamic-map/` | 动态地图全部验收证据：**80 文件** = 70 张图 + 7 份 md + 3 个代码/复现页。3 个完成标记（`MAP_INTERIOR_CAPITAL_QI_READY.md` / `MAP_CAPITAL_NAMES_REVISION_READY.md` / **`MAP_CAPITAL_SEMANTIC_AUDIT_READY.md`**）+ 3 份命名审查（`QI-NAMING-REVIEW.md` 与 `QI2-NAMING-REVIEW.md` **均已加作废横幅**，现行是 `QI3-SEMANTIC-AUDIT.md`）。⚠ `s2-F2` 是 ±2px 中间版本，**报告已声明作废，勿引用为修复证据**。 |
| `tests/test-qx-map.js` | 动态地图规则/资产测试（**121 项**：M12 残影守门 / M13 命名 / **M16 语义分类** / **M17 字形墨色** / M14 内部细节 / M15 落点）。`tests/` 另有 `test-qx-core.js` 184、`test-qx-territory.js` 146、`test-qx-event-contract.js` 96。 |
| `docs/PROJECT_MANAGEMENT_SYSTEM.md` + `docs/templates/*.md` | 2026-09-30 由管理制度会话写入的制度初稿与 4 个模板（`WORK_ITEM` / `ACCEPTANCE` / `ASSET_RECORD` / `BALANCE_REPORT`）。**正文由该会话所有**，本轮只加导航链接，不改正文。 |
| `assets/舆图-绢本.png`、`舆图-绢本-辨识.png`、`舆图-绢本-克制.png` | **非运行时**（主页面不引用）。审美会话的底图变体，由 `_seed-tmp/gen-map-ink*.py` / `probe_*` 读写。 |
| `assets/shell-themes.css` | **已成孤儿**：主题变量已内联进 `pages/game-shell.html`，仅该文件 `:1247` 的注释提到它。保留备查（见审计 §7 C3）。 |
| `qunxiong-main-ui.design/validation-report.json`、`colors_and_type.css`、`qunxiong-main-ui.design`（无扩展名） | 设计工具/校验副产物，**主页面零引用**。归属未定，见审计 §7 C1/C2。 |
| `tools/event-workbench/` | 独立事件草稿工具；其导出内容须经校验后才进入游戏规则。 |
| `preview/sea-parchment-20260930/production-backup-nav-20260930/` | **本轮两目标接入的快照 + 测试证据目录，非运行时游戏资产**。含 `candidate/`（已核候选）、`backup/`（接入前快照）、`MANIFEST.json`（15 保护 hash + 两目标 before/candidate/backup）、`RESTORE.ps1` + `drill_restore.ps1`（还原契约演练）、**Codex 新 QA runner** `codex-nav-visual-proof.mjs` 与 **`_navkeys_qa_fixed.json`**（沙箱候选页 17 项）、其 **`shots/codex-nav-candidate-home.png`**（已核候选基准视觉）、**还原隔离 proof 目录** `codex-restore-proof-36fb456b33424cad97969f164b3fcad9/`（含 `sandbox-evil/` 同前缀越界根拒绝证据）、以及正式页复核派生的 `verify_navkeys_production.mjs` + `_navkeys_qa_production.json` + `shots/production-nav-home.png`（**与候选基准视觉逐字节一致**）。`integrate_two_files.py` 为本轮唯一落盘脚本（含前置闸门与 diff 形状校验）。 |
| `preview/sea-parchment-20260930/jun-production-candidate-20261001/` | **郡层候选（2026-10-01）· 仅候选，未部署，不是运行时游戏资产**。隔离镜像 = `baseline/game-shell.html`（当前正式页原样，`ebafb796…`）+ `candidate/game-shell.html`（`807f76fc…`，**7 块 / +27 −0、零删除、零资产路径改写**：新增 `<g id="junHost">` 层 + `renderJun()` 薄接线 + 两个模块 `<script>`）+ `candidate/layers/commanderies.js`（`8a288f1d…`，QXCMD_DATA/QXLAB_BLOCKS，**生成物，源 `preview/sea-parchment-20260930/generator/build_commanderies.py`，勿手改**）+ `candidate/jun-layer.js`（`54bd1693…`，QXJUN 只读渲染）+ `assets`（**目录联接** → 正式 assets，只读，使候选页可原样用 `../assets/…`）+ `verify/capture_jun_candidate.mjs` 与 `verify/evidence/`（22 项 QA json + 1/1.5/2/3/4x 截图）。**未部署、待独立视觉验收**；生产 `pages/`、`assets/`、地图生成器全程只读未动。 |
| `tests/`、`verify/`、`qa/` | 分别为规则测试、浏览器验证、独立人工验收；不是运行时游戏资源。 |
| `docs/GAMEPLAY_DECISIONS.md`、`docs/DEMO_PARAMS.md` | 现行玩法决定与 Demo 演示参数；前者优先，具体数值未定稿。 |
| `docs/GAMEPLAY_STATE_SCHEMA.md` | 2026-09-30 玩法骨架会话新建的**状态契约**（领土归属 / 存档迁移 / 事件数据）。 |
| `docs/FILE_GOVERNANCE_AUDIT.md` | 治理审计：归属核查、引用扫描证据、待清理候选、可逆规范。每轮任务完工在此追加。 |

### 当前活跃会话与禁动范围（2026-09-30 11:4x 实测）

| 会话 | 状态 | 禁动范围 |
| --- | --- | --- |
| `gameplay-skeleton`（玩法骨架） | **已交付**（`GAMEPLAY_SKELETON_READY`；`docs/GAMEPLAY_STATE_SCHEMA.md` 01:09、`tests/test-qx-*` 01:02–03:12） | 历史独占已释放；`tests/**`、`docs/DEMO_PARAMS.md` 本轮仍只读 |
| 动态地图（阶段2 → 内部细节 → 命名 → **语义审查**，四轮） | **全部已交付 + Codex 逐轮独立验收通过**（最新 `MAP_CAPITAL_SEMANTIC_AUDIT_READY`，09-30 11:4x 确认「本轮地图语义与字形可接受」） | 历史独占已释放；本轮**仅文档收尾**，地图资产/生成器/测试一律只读 |
| `management-system`（管理制度） | **已交付**（`MANAGEMENT_SYSTEM_DRAFT_READY`；正文 02:14、模板 01:14–02:13） | `docs/PROJECT_MANAGEMENT_SYSTEM.md`、`docs/templates/**` 正文本轮不改 |
| `file-governance`（治理会话） | **已交付**（`FILE_GOVERNANCE_STAGE2_INDEX_READY` 等）；其对 `FILE_INDEX.md` / 治理审计的改动已成为本文件现行基线 | — |
| **`main-ui-aesthetic-20260930`（主界面优化）** | **⚠ 进行中**。V6 预览（**非正式入口**）：`preview/main-ui-aesthetic-20260930/v6-bronze-cinnabar/` 为当前预览页；本轮新增/变更登记：<br>· `v6-bronze-cinnabar/assets/button-complete/small-load-normal-v2.png` —— **同一张完整位图**同时供读档 `#btn-load` 与主题 `#btn-theme` 的 **normal** 复用（1860×846 AR 2.1986，源/副本 sha256 `c27820dd…a57fe` 一致，未复制第二份）<br>· `v6-bronze-cinnabar/assets/button-complete/court-card-normal-v1.png` —— 朝议 normal（1774×887，sha256 `59a27934…f81b5`）<br>· `v6-bronze-cinnabar/assets/button-complete/court-card-hover-v1.png` —— **朝议 hover 候选，视觉未通过、未接入**（两轮 alpha bbox 与 normal 不一致）<br>· 规则写在 `v6-bronze-cinnabar/v6-btnsrc.css`；证据在 `preview/main-ui-aesthetic-20260930/evidence/{court-card,load-verify,load-live-fixture,small-v2-proof,small-normal-proof}/` | **`preview/main-ui-aesthetic-20260930/**` 与正式页面 `pages/game-shell.html` 均为禁动**；本轮已按此执行，0 触碰 |

下文 2026-09-25/26 的移动清单是**历史记录**；涉及「主页面尚未接入玩法」「四资源待裁决」等旧描述已被 2026-09-26 玩法切片推翻，涉及「动态地图尚未接入主页面」已被 2026-09-30 阶段2 推翻。以当前文件和 `docs/GAMEPLAY_DECISIONS.md` 为准。

---

## 一、分类总览

### 1. 现行生产代码 / 资源（严禁移动/改名）

> 引用关系最近一次核实：2026-09-30（动态地图阶段2 接入后）。此前 2026-09-30 首轮的更正同样保留。

| 文件 | 用途 | 被谁引用 |
|------|------|----------|

| `assets/qx-navkeys.js` | **纯键盘地图导航模块（2026-10-01 已接入生产，4,767 B，`sha256=fd82574a…`）**：只注册 `keydown`；不绑 wheel、不绑指针拖动、不自持视口状态，经 `window.__qxNav` 薄封装驱动既有 `zm/zx/zy`，与键鼠共用同一条 clamp + applyZoom 路径 | 主页面 `<script>`（排在 `qx-core.js` 与地图链之后、`qx-ui.js` 之前） |

> **两目标来源（MAP_NAV_TWO_FILE_PRODUCTION_INTEGRATE_20261001）**：本轮唯一正式写入 = `pages/game-shell.html`（覆盖）+ `assets/qx-navkeys.js`（新增）。二者均来自 `preview/sea-parchment-20260930/production-backup-nav-20260930/` 内 Codex 独立核准备通过的候选，hash 与该目录 `MANIFEST.json` 逐位相等。写入方式为**把已核 diff 应用到最新正式页**（8 个变更块 / +38 −3 行，块内容仅导航与无障碍接线，无颜色、布局、CSS、数值、归属逻辑改动），非整页复制旧页。可逆快照 = 同目录 `backup/` + `MANIFEST.json` + `RESTORE.ps1`（默认真实只读 dry-run；正式 Apply 需 `-Apply` 且 `-AllowProduction`，本轮**未 Apply**）。MANIFEST 记录的 **15 个保护文件接入前后全部不变**。
| `assets/qx-core.js` | **玩法装配门面（B1 接入后）**：不再含实现，只按固定顺序组装 6 个模块并以唯一全局 `QX` 导出 71 键（原为 108,965 B 单体规则层） | 主页面 `<script>`（**排在 6 个模块之后**） |
| `assets/qx-params.js` | 玩法模块 1/6：常量表 `QXPARAMS`（`PARAMS` / `NATION_SEED` / 赛季与朝议常量）→ 10 键 | 主页面 `<script>`（`qx-core.js` 之前第 1 个） |
| `assets/qx-util.js` | 玩法模块 2/6：`QXUTIL` 纯函数工具（克隆 / RNG / 数值钳制）。**刻意不挂到 `QX` 上**（E-5 私有工具不外露） | 主页面 `<script>`（第 2 个） |
| `assets/qx-territory.js` | 玩法模块 3/6：`QXTERR` 34 个地块的掩膜质心/水域判定、`regionOwnerMap` / `ownerOf` / `annexRegions` 等领土规则，并汇总出 `QX.TERRITORY` | 主页面 `<script>`（第 3 个） |
| `assets/qx-events.js` | 玩法模块 4/6：`QXEVT` 事件契约唯一产出（`eventContract` / `validateEventDef(s)`） | 主页面 `<script>`（第 4 个） |
| `assets/qx-save.js` | 玩法模块 5/6：`QXSAVE` 存档序列化 / 迁移 / `hasSave` | 主页面 `<script>`（第 5 个） |
| `assets/qx-settle.js` | 玩法模块 6/6：`QXSETTLE` 统一季结算 `settleTurn` + AI 行动表等，28 键 | 主页面 `<script>`（第 6 个） |
| `assets/qx-ui.js` | 玩法界面层（面板渲染、存读档、情报接线、顶栏；末尾调 `QXMAP.render`） | 主页面 `<script>` |
| `assets/qx-ui.css` | 玩法样式 | 主页面 `<link rel=stylesheet>` |
| `assets/qx-map.js` | **动态归属地图渲染器**（阶段2 接入；`QXMAP.init/render`，运行时把 `#mapBg` 的 href 换成地形层） | 主页面 `<script>` |
| `assets/qx-map-data.js` | **动态地图清单 · 生成物**（66 项文字 + 1507 国界段 + 内联字形图集/掩膜的 `data:` URI；`terrain` 为文件路径。含 `semantic_audit` 与 `glyph_style` 两张审计表）。**勿手改**，改 `_seed-tmp/dm4-merge.py` → **`dm28-capital-names.py`** → `dm7-genassets.py` 重生成 | 主页面 `<script>` |
| `assets/qx-map-terrain.png` | **动态地图地形层 · 生成物**（中性米黄宣纸地形 + 海岸线 + 题款；旧手绘双线国界已按 `BAND_R=6` 剔除）。**主页面不直接引用**，由 `qx-map-data.js` 的 `D.terrain` **文件路径**（`../assets/qx-map-terrain.png`）提供——地形只做 `<image href>` 不进 canvas，故走文件路径；`atlas`/`mask` 才因进 canvas（file:// 防污染）内联为 data: URI（MAP_REF_IMPROVE_20261020 Phase A 勘误，旧文误称 terrain 亦为 data: URI） | `qx-map.js` init 段消费 / `_seed-tmp/dm7-genassets.py` 写 / `dm13-locate.py` 读 / `tests/test-qx-map.js:87` 存在性校验 |
| `assets/qx-map-glyphs.png` | **66 项字形图集 · 生成物**（白墨 alpha）。**主页面不直接引用**，同理由 data: URI 内联 | `dm7-genassets.py` 读写 / `tests/test-qx-map.js:87` 存在性校验 |
| `assets/无错.png` | 底图源图（1536×1024） | 主页面 `#mapBg` 初始 href + **`qx-map.js:378` 动态地图回退/卸载时还原的 href** → 仍是真实运行依赖 |
| `assets/map-mask.js` | mask base64 + MASK_NAMES | 主页面 |
| `assets/map-borders.js` | 国界 SVG path（PROV 空 + NAT 红线） | 主页面；动态地图接管后对应 `borderLayer` 置 `display:none` |
| `map-borders.js`（根） | 生成链产物（主页面 assets 副本的源） | `gen-borders.py` 写 / **`probe.py:46` 读（契约校验）** / 历史 `borders_v4*.py` |
| `map-mask.js`（根） | 生成链产物 | `gen-map-mask.py` 写 / **`probe.py:56` 读（NAMES 对齐）** |
| `mask.png` | R=rid 的 1536×1024 领土掩膜 | `gen-borders.py:28` / `probe.py:17` |
| `无错.png`（根） | 底图源图 | **`seg_v2.py:11`**（绝对路径）/ **`gen-borders.py:29`** / 历史 `borders_v4.py:26`、`borders_v4_1.py:26` |

> **主页面外部引用实测（2026-09-30 B1 模块拆分接入后）**：**16 条 = 2 条 CDN（Tailwind browser 4.3.1、Lucide 1.8.0）+ 14 个 `assets/` 本地依赖**
> （`map-mask.js` `map-borders.js` **`qx-params.js` `qx-util.js` `qx-territory.js` `qx-events.js` `qx-save.js` `qx-settle.js`** `qx-core.js` `qx-map-data.js` `qx-map.js` `qx-ui.js` `qx-ui.css` `无错.png`）+ 1 个内联 `<script>`。**根目录零引用。**
> **玩法层固定加载顺序（R-5，硬约束）**：`qx-params → qx-util → qx-territory → qx-events → qx-save → qx-settle → qx-core`。六模块均为 UMD，`QX` 只由最后的 `qx-core.js` 产出一次。
> **`qx-map-terrain.png` / `qx-map-glyphs.png` 不在这 14 条里**——file:// 下不能用 `fetch`，故它们在生成阶段被内联成 `data:` URI 写进 `qx-map-data.js`。它们是**生成物**，不是可直接替换的独立引用。
> **归属单一真相源已核实**：`qx-map-data.js` 中 `owners` / `dominion` / `territory` 字段计数 = **0**（`rg -c` 无命中），渲染器不存归属状态，归属一律走 `QX.ownerOf(state, rid)`。
> `assets/` 内另有 4 个**非运行时**文件（`舆图-绢本*.png` ×3、`shell-themes.css`），见 §「当前新增目录归属」。

### 2. 生成脚本（生产链路，保持根目录固定路径）

| 脚本 | 角色 |
|------|------|
| `_seed-tmp/seg_v2.py` | **mask 源头**：根 `无错.png` → `_seed-tmp/mask_v2.png` + `map-mask-v2.js` + `debug-labels-v2.png`（EXCLUDE=(0,8,93,298)） |
| `gen-map-mask.py` | `_seed-tmp/mask_v2.png` → 生产 `mask.png` + `map-mask.js`（**不读底图**） |
| `gen-borders.py` | `mask.png` + 根 `无错.png` + `_seed-tmp/kingdom_paths_v3.json` → 生产 `map-borders.js` |
| `probe.py` | 全量验收探针（32/32 形心 / 海点 / 契约 / NAMES 对齐），读 `mask.png` / `map-mask.js` / `map-borders.js` |

串行顺序：`seg_v2.py → gen-map-mask.py → gen-borders.py → probe.py`（见 `_AGENT_SYNC.md`）。
`_seed-tmp/` 内其余 `.py` 为**历史/专项生成与诊断脚本**，全部保持原位：它们之间存在同目录相对路径互引（如 `borders_v4_1.py` 读 `map-borders-v4_1.js`），移动会破坏其可复跑性。数量 2026-09-30 **11:4x 实测**：`_seed-tmp/` **根级 82** 个 `.py`（含 `seg_v2.py`，其中 `dm*.py` 31 个）+ 子目录 3 个 = **85**。⚠ 本索引此前写的「69 / 56」均为旧值，已作废。

### 2.1 动态地图生成链（`dm1`–`dm32`，2026-09-30 新增，**不改旧链**）

> 与上面的地图生产链**并行且独立**：旧链产出 `mask.png` / `map-mask.js` / `map-borders.js`（国家轮廓与国界）；新链产出 `assets/qx-map-*`（地形层、字形图集、动态归属清单）。两链共用 `mask.png` 与底图，但**互不覆盖**。
> 序号 `dm19` 空缺（未使用）；`dm1`–`dm18` 为阶段2，`dm20`–`dm32` 为后续三轮（内部细节 / 命名 / 语义审查）新增。

**生产三段链（改生产只改这三个）**

| 脚本 | 角色 |
| --- | --- |
| `_seed-tmp/dm4-merge.py` | 整合 `dynamic-map-labels/`（B 会话）的 66 项校对成果 → `labels-integrated.json`。**同时是都城名与语义分类的唯一源头**：`CAPITAL_RENAMES` / `KEPT_RENAMES`（改名，带 B 源字锚点）、`SEMANTIC`（30 条类型+依据）、`KIND_FIXES`（`capital`→`court`）。**硬闸**：任一条被标 `region`/`ethnicity`/`polity` 即终止 |
| **`_seed-tmp/dm28-capital-names.py`** | **现渲 14 个新字形**（系统 `simkai.ttf` → 墨迹 alpha，**生成期**，运行期零字体依赖），并做**墨色自校准**：目标统计量从真实原贴片量出 → SS=8 超采样 → 亚像素膨胀 → gamma 压深 → **逐字形搜索**；结果 `glyph_style` 落库供测试断言 |
| `_seed-tmp/dm7-genassets.py` | **资产生成器**：`qx-map-terrain.png`、`qx-map-glyphs.png`、`qx-map-data.js`（含 `semantic_audit` / `glyph_style`）。**第 140 行先写 `terrain-with-old-borders.png`（残影修复前原件），第 143 行才做旧描线带剔除（`BAND_R=6`），第 189 行写出生产地形** —— 这三行的顺序是残影可逆还原的依据 |

**诊断 / 证据脚本（不改生产，可随时复跑）**

| 脚本 | 角色 |
| --- | --- |
| `_seed-tmp/dm5-signoff.py` | 文字签核 |
| `_seed-tmp/dm6-backup.py` | 接入生产前快照（落 `preview/dynamic-map/stage2-backup/`） |
| `_seed-tmp/dm8-patch-shell.py` | 给 `pages/game-shell.html` 接入 2 个新 `<script>` 与 `#qxMapError` |
| `_seed-tmp/dm9-scenarios.py` … `dm18-comparison.py` | 阶段2 场景构造与逐层诊断（layerprobe / discriminator / locate / stdsep / density / blackhat / bandwidth / comparison） |
| `_seed-tmp/dm20-qi-audit.py` … `dm25-char-inventory.py` | 疆域内部细节轮：bbox/落点审计、字形字符清单 |
| `_seed-tmp/dm26-qi-snapshot.py` / `dm29-names-snapshot.py` | 造 `qi-20260930` / `qi-names-20260930` 快照层（sha256 + RESTORE 脚本） |
| `_seed-tmp/dm27-qi-compare.py` / `dm30-qi2-compare.py` | 前后对照图成图 |
| `_seed-tmp/dm31-glyph-style-sheet.py` | **字形等倍率风格对比** → `verify/dynamic-map/qi3-20-字形风格-等倍率对比.png` |
| `_seed-tmp/dm32-semantic-compare.py` | **8 处改名前后对照** → `verify/dynamic-map/qi3-30-地名改名-8处前后对照.png` |

> 共 **31** 个 `dm*.py`。修改 `BAND_R` 即可复现残影修复前的地形（±2px：残影 8,664 px、地形覆盖 10.33%）。
> 浏览器侧复现：`verify/dynamic-map/qi3-capture.mjs`（**同时截 BEFORE 与 AFTER**：BEFORE 走
> `verify/dynamic-map/qi3-before.html`，即 game-shell 的副本、地图数据源指向 `qi3-semantic-20260930` 快照，
> 两页同一窗口且地图框几何实测一致，故前后可比）。

### 3. 临时过程产物

| 位置 | 内容 | 说明 |
|------|------|------|
| `_seed-tmp/preview/` | **120 张调试/预览 PNG（97,002,717 B ≈ 92.5 MiB）** ← 2026-09-25 移入 | 逐轮分割/叠加/瓦片图。无任何脚本以读取方式引用 |
| `_seed-tmp/cdp-profiles/` | `.cdp-verify/`、`.cdp-zoom/` ← 2026-09-25 移入 | 陈旧 Edge 调试浏览器档案；**2026-09-30 实测 2,007 文件 / 529,993,885 B ≈ 505 MiB**（旧记录严重低估）。无脚本引用；**但本轮未逐个核对在跑的 8 个 `msedge` 进程的 `--user-data-dir` → 删除前须确认，见审计 §7 C4** |
| `_seed-tmp/*.png`（23 张，原位） | 活链路产出 + 脚本读取 + 阶段 mask | 全部 mtime ≤ 09-25，无新增；见下方「保持原位」 |
| `_seed-tmp/*.json`（3）+ `*.js`（4） | `kingdom_paths_v3.json/.js`（gen-borders 读）、`kingdom_polys.json`/`kingdom_paths.json`（seg 读）、`map-borders-v4*.js`、`map-mask-v2.js` | 数量与旧记录一致 ✓ |
| `preview/dynamic-map/stage2-backup/` | **动态地图全部可逆快照 + 本项目无 git 的唯一回退点**，**49 文件 / 5 层**（L1 / L2 / QI / QI-names / **QI3-semantic**，另加父级 6 个统一入口文件）。**不是「归档」**——文件仍在生产位置，快照只是副本，不得当作可删除的旧文件 | 层次见 §8（L1/L2）与 **§8.3**（后三轮 + 文档层，各有独立还原脚本）；⚠ 目录名 `stage2-backup` 已不贴合其内容，待确认是否拆分（审计 §21.2） |

### 4. 已归档（2026-09-26，见下方 §1.7 可逆归档）

- `shots/`（33 张）与旧入口 4 个 HTML、`css/`、`js/`、`design-previews/` 已整体移入 `_archive/legacy-game-2026-09-26/`，保留原相对路径。
- ⚠ `_AGENT_SYNC.md` 仍提及 6 个**已被用户裁决删除**的旧截图（borders-*/theme-*/theme-picker*/v5-file 等之部分）——属历史叙述，勿按图索骥
- 2026-09-30 复核：归档目录齐全，`MANIFEST.json` `moved=8 / failed=0 / pending=3`，`restore.ps1` 用绝对路径 + `skip if exists` 守卫，**可执行**。

### 5. 参考资料

| 位置 | 说明 |
|------|------|
| `日月将沉-ref/` | 日月将沉 H5 参考克隆（253 文件，CDN v243 全量）。纯参考，非运行依赖 |
| `docs/ryjc-ref/` | 日月将沉逆向分析文档集（RYJC_REF_ANALYSIS_20261018 产出）：`README.md` 导读 + `00-OVERVIEW.md` 总报告 + 子系统分册 `01..07`。纯参考，非运行依赖 |
| `docs/` | 现行规则与状态契约：`GAMEPLAY_DECISIONS.md`（**已定规则，最高优先**）、`GAMEPLAY_STATE_SCHEMA.md`（状态/存档/事件数据契约）、`DEMO_PARAMS.md`（**演示数值，未定稿**）、`PROJECT_MANAGEMENT_SYSTEM.md`（制度初稿）+ `templates/`（4 模板）。设计与历史底色：`PRODUCT.md` / `DESIGN.md` / `HISTORY.md` / `FOUNDATION.md`（2026-09-25 讨论稿，**部分描述已过时**）。治理：`FILE_GOVERNANCE_AUDIT.md` |
| `docs/templates/` | 4 个短模板：`WORK_ITEM.md`（任务单）/ `ACCEPTANCE.md`（验收）/ `ASSET_RECORD.md`（资产登记）/ `BALANCE_REPORT.md`（数值分析）。由管理制度会话所有 |

### 6. 说明与协作文件

| 文件 | 说明 |
|------|------|
| `_AGENT_SYNC.md` | 多 agent 协作便签（登记、裁决、变更日志）——**动文件前先读+登记**。新登记一律加在**顶部**。**2026-10-17 清理损坏段**：21 行 / 2155 个 U+FFFD → 0，886,331 B/6953 行 → **875,764 B/6937 行**，sha256 `75F56269…`；完整快照 + 抢救档 + 往返实测见 `preview/agent-sync-repair-20261017/` |
| `README.md` | 项目自述 |
| `AGENTS.md` | 归属与协作规则（**含桌面视频下载约定**）——每轮开工先读。**2026-10-17 新增「代码结构速查（模块地图）」一节**（L25–191），指针指向 `docs/MODULE_SPLIT_MAP_20261017.md`。自检坑列表**保持用户原 8 条未动** |
| `docs/MODULE_SPLIT_MAP_20261017.md` | **2026-10-17 新增**。现行代码模块地图：A 游戏逻辑 / B 进行逻辑 / C 显示 三层拆解，逐条带 `文件:行号`，含 2026-10-17 实测（546/547）与 3 处待处理。**只读梳理，生产零改动**。计划类内容仍在 `docs/MODULE_SPLIT_PLAN_20260930.md`，两者不冲突 |
| `OpenCode多会话自动接力可行性报告.md` | 接力工具报告。**2026-09-30 已验证**：第 5 行含相对链接 `[接力工具说明](opencode-relay/README.md)`，故**必须留根**；如移入 `docs/` 须同步改该链接 |
| `opencode-relay/` | **活跃的多会话接力基础设施**（`.runtime/` 内有 ALIVE pid、db/wal、logs、work）——勿动、勿清理 |
| `FILE_INDEX.md` | 本文件 |

### 6.1 根目录杂散件（2026-09-30 新增 · 全部 0 引用 · **尚未处置**）

| 文件 | 大小 | 判定 | 建议 |
|------|------|------|------|
| `mpt.zip` | 21,889,024 | **损坏**：字节头 `50 4B 03 04` 合法，但**无中央目录**（`rfind('PK\x05\x06') = -1`），`zipfile` 抛 `BadZipFile` → 截断下载，内容不可恢复 | 建议删除（需用户/Codex 确认） |
| `x_video.mp4` | 758,248 | 合法 MP4（`ftypisom`），但**违反桌面视频下载约定**（应存 `C:\Users\Administrator\Desktop\视频下载\`） | 移出项目；重命名需先确认作者/主题/时长 |
| `pelican-bicycle.svg` | 10,172 | `<title>鹈鹕骑自行车</title>`，800×600 动画 SVG，**与本项目无关** | 移出项目（不入 `_archive/`） |
| `qunxiong-main-ui.design/qunxiong-main-ui.design` | 1,322 | 无扩展名 JSON，设计工具 `page-game-shell` 画板导出，0 引用 | 归档到 `_archive/design-tool-export-2026-09-30/` |

处置方案与可逆要求见 `docs/FILE_GOVERNANCE_AUDIT.md` §7 与 §9。**本轮未动。**

### 7. 可逆归档（2026-09-26）

| 位置 | 内容 |
|------|------|
| `_archive/legacy-game-2026-09-26/` | 旧入口 8 项：`game-shell.html`、`index.html`、`map-demo.html`、`theme-picker.html`、`css/`、`js/`、`design-previews/`、`shots/` |
| ├ `MANIFEST.json` | 迁移清单（schema `qunxiong.legacy-archive/1`）：moved=8 / failed=0 / kept / pending / 每项的引用扫描结论 |
| ├ `MANIFEST.md` | 人读版清单 + 还原说明 |
| ├ `restore.ps1` | 还原脚本（UTF-8 BOM，按原路径移回根目录） |
| ├ `STATIC-CHECK.json` | 静态校验结果（52 项，OVERALL PASS） |
| └ `verify/` | 新主页面 file:// 验收：`verify-report.json` + 3 张截图 |

**归档后仍引用旧入口的唯一已知项**：`_seed-tmp/dump_nations.py`（按绝对路径读根目录 `map-demo.html`，非生产链，列 MANIFEST pending，未改脚本）。还原 `map-demo.html` 即可恢复。归档后旧页相对引用（如 `map-borders.js`）在归档内不解析，还原即恢复。

### 8. 版本快照（2026-09-30 · 动态地图阶段2）

> 本项目**无 git**，这类快照是唯一回退手段。**它不是「归档」**——文件仍在生产位置，快照只是副本，不得当作可删除的旧文件。
> 目录实测 **49 个文件**（父级 6 个统一入口文件 + 4 个子层 43 个文件）。
> **统一入口 `RESTORE.ps1` 只覆盖 L1 / L2 两层**（它按 `-Layer` 分派）；
> 后三轮（QI / QI-names / QI3-semantic）各有**自己的还原脚本**，见 §8.3。

### 8.4 `_AGENT_SYNC.md` 损坏清理快照（2026-10-17 · `AGENT_SYNC_REPAIR_20261017`）

> 本目录是**协作登记文件**的完整快照 + 损坏抢救档。**不要当垃圾清** —— 里面的
> `SALVAGE.md` 抢救了重度损坏行里唯一还能读的东西（sha256 / 字节数 / QA 数字）。
> 与 §8 的地图快照无关，单独一节。

| 文件 | bytes | 说明 |
|---|---:|---|
| `_AGENT_SYNC.md.before` | 886,331 | **完整快照**，sha256 `843D5763…5FB147A`，与损坏态原文件逐字节相同 |
| `SALVAGE.md` | 17,059 | **抢救档**：16 条重度损坏行的原文（U+FFFD 处以 `[LOST]` 标记缺失字符）+ 逐行抽出的可读 ASCII 证据；5 条轻度行改前改后对照；从 ASCII 反推的关键结论 |
| `MANIFEST.json` | 1,958 | 无 BOM；含修复前后 sha256/bytes/lines、损坏行号清单、`protected_untouched` 范围 |
| `RESTORE.ps1` | — | **还原入口**。默认 dry-run 一个字节不写；`-Apply` 才覆盖 `$PSScriptRoot` 上溯两级的 `_AGENT_SYNC.md`；覆盖前逐条校验 sha256，不符即 `exit 1` 拒绝 |
| `AGENT_SYNC_REPAIR_20261017.ps1` | — | 修复脚本，可重跑。默认 dry-run；自行重算损坏行号（不信硬编码）；断言未损行逐字节相同；一次写盘后读回复验 |
| `salvage-template.md` | — | 抢救档模板（CJK 放这里而非 `.ps1`，见下） |
| `_AGENT_SYNC.md.candidate` | 875,764 | 候选产物，sha256 = 修复后目标值 |

**已实测往返**：`RESTORE.ps1 -Apply` → 886,331 B / U+FFFD=2155 → 修复脚本 → 875,764 B / U+FFFD=0，
sha256 `75F562694703A0FA0C27914AFDDC8913D0750022D4723D66C88CB77917C510F9`，与首次修复逐字节一致。

> ⚠ **本目录两个 `.ps1` 都刻意写成纯 ASCII**。含 CJK 的 `.ps1` 在本机会触发乱码
> `ParserError` + 级联 `MissingEndCurlyBrace`，**加 UTF-8 BOM 也复现**。中文一律放
> UTF-8 数据/模板文件。**另**：PowerShell 变量名**不区分大小写**，局部循环变量别用
> `$r` 之类短名覆盖 `$R` 这类全局常量。

| 位置 | 内容 |
|------|------|
| `preview/dynamic-map/stage2-backup/` | **L1 层 `L1-pre-integration` = 阶段2 接入之前**。3 条备份（`game-shell.html` `qx-ui.js` `qx-ui.css`）+ `MANIFEST.json` + `RESTORE.txt` + **`RESTORE.ps1`（统一还原器）** |
| `preview/dynamic-map/stage2-backup/followup-20260930/` | **L2 层 `L2-post-M2-pre-borderfix` = M2 修正之后、内部边界修正之前**。8 条备份 + `MANIFEST.json` + `RESTORE.txt` + `RESTORE-BORDER-FIX.txt` |
| `preview/dynamic-map/terrain-with-old-borders.png` | 残影修复前的地形原件（443,369 B）。**不在快照目录内**，由 L2 清单的 `backup_abs` 字段指向，脚本自动取源。`dm7-genassets.py` 第 140 行写出、第 143 行才剔除 → 逐像素等价。等效替代：`BAND_R` 6→2 重跑 |

#### 8.1 唯一入口：`RESTORE.ps1`（2026-09-30 已验证）

| 特性 | 事实 |
| --- | --- |
| **与 CWD 无关** | 用 `$PSScriptRoot` 起向上查找 `qunxiong-main-ui.design` + `AGENTS.md` 同时存在处作为项目根 |
| **默认只读** | 不加 `-Apply` **一个字节都不写**，只算备份 sha256 并打印「会做什么」；只有显式 `-Apply` 才 `Copy-Item` 覆盖 |
| **覆盖前校验** | 逐条比对备份 sha256 与 `MANIFEST.json`；不一致或缺失则**跳过不复制**并 `Write-Warning` 逐条列出原因 |
| **落盘后复核** | 结束时报 applied / no-op / skipped 计数，对不上则报 `post-copy verification FAILED` |
| **坏备份告警** | 逻辑已修正：旧写法 `Where-Object { -not $r_.SrcOk -and $r_.SrcOk -eq $false }` 用了未定义变量 `$r_`（`$null`），表达式恒为 False → **告警从不触发**；现为 `Where-Object { -not $_.SrcOk }` |
| **可单文件还原** | `-File <相对项目根路径>` |
| **编码（方向相反，勿统一处理）** | `RESTORE.ps1` **带** UTF-8 BOM（无 BOM 的含 CJK `.ps1` 会被 PS 5.1 按 ANSI 解码而 ParseError）；两份 `MANIFEST.json` **必须保持无 BOM**（否则破坏 Python 侧 `json.load`） |
| 宿主兼容 | `Get-FileHash` 在本机 PS 5.1 不可解析，脚本改用 `[System.Security.Cryptography.SHA256]` 直接算 |

三份 `RESTORE.txt` / `RESTORE-BORDER-FIX.txt` 中的旧 `Copy-Item` **相对路径命令已全部声明作废**（源路径把文件名当目录名、或隐含「CWD = 快照目录」），统一改为调用 `RESTORE.ps1`。

#### 8.2 三个还原层次（真实取点 · 2026-09-30 更正）

| 想要的还原点 | 可行性 | 说明 |
| --- | --- | --- |
| ① 恢复首版（动态地图接入前） | ✅ `RESTORE.ps1 -Layer L1` | 本层 `L1-pre-integration`，3 条 |
| ② 恢复浏览器回归 **M2 修正前** | ❌ **做不到** | **项目内不存在 M2 修正前的快照** |
| ③ 恢复**内部边界修正**前 | ✅ `RESTORE.ps1 -Layer L2` | 本层 `L2-post-M2-pre-borderfix`，8 条 |

**② 为何做不到（已验证的证据）**：L2 快照里的 `verify/qx-gameplay-verify.mjs` 的 sha256 `396838028c1d…` 与今天生产**完全一致** ⇒ M2 修正**早于**快照，该层退不回 M2；要退只能手工反向改 M2/M2b/M5b/M5c 与 M4 断言。L2 清单已把误写的 `taken_before` 拆成 `taken_before`（真实）+ **`NOT_taken_before`**（明确否掉 M2）。此前 `FILE_INDEX.md` 依 `taken_before` 字面把 L2 记作「M2 修正前」，**是错的，已更正**。

**L2 的 8 条中只有 2 条真会变**（其余 6 条目标与备份 sha256 相同，还原是 no-op）：

| 备份 | 目标 | 是否有变化 |
| --- | --- | --- |
| `terrain-with-old-borders.png` | `assets/qx-map-terrain.png` | ✅ **会变**（116,993 px 旧描线被剔除的正是这个） |
| `test-qx-map.js`（9,418 B，54 项版） | `tests/test-qx-map.js`（现 **121 项**） | ✅ **会变**（+M12 残影守门，随后又 +M13/M14/M15/M16/M17） |
| `game-shell.html` / `qx-ui.js` / `qx-ui.css` / `qx-map.js` / `qx-map-data.js` / `qx-gameplay-verify.mjs` | 对应生产文件 | no-op |

> ⚠ **L1 不会删掉 `assets/qx-map-*.js|png`**：还原后它们变成无人引用的孤儿文件（不影响运行），本快照不含这些新增资产，故无法自动清理，要彻底清掉需另行归档。
> ⚠ **未实际执行过 `-Apply`**（L1/L2 与后三轮**全部**如此）：本索引与治理审计只引用**只读 dry-run** 的结果。`-Apply` 的落盘与落盘后复核路径**在实践中未被验证过**，真要回退时先自行确认。
> 明确**不还原 / 不应被任何人改动**的文件（两层清单一致）：`assets/qx-core.js`、`assets/无错.png`、`assets/map-mask.js`、`assets/map-borders.js`、根 `mask.png`、`tests/test-qx-core.js`、`docs/DEMO_PARAMS.md`、`preview/dynamic-map-labels/**`、`README.md`、`FILE_INDEX.md`。
> ℹ 观察（属该备份目录，本会话只读、未改）：父级 `RESTORE.txt` 第五节写「两层共 **10** 个备份条目」，实测为 **11** 条（L1 3 + L2 8）。不影响任何结论。

#### 8.3 后三轮的独立快照层（QI / QI-names / QI3-semantic，**统一入口脚本不覆盖**）

> `RESTORE.ps1` 的 `-Layer` 只分派 L1/L2。后三轮各有自己的 `MANIFEST-*.json` + `RESTORE-*.ps1`，
> **入口与前两层不同**，回退时不要用 `RESTORE.ps1` 去找这三层。三者串联可回到任意时点：
> `qi-20260930`（QI 轮之前）→ `qi-names-20260930`（QI 轮之后、命名修订之前）→ `qi3-semantic-20260930`（命名修订之后、语义审查之前）。

| 层 | 目录（文件数） | 清单条目 | 还原脚本 | 层含义 |
| --- | --- | --- | --- | --- |
| QI | `qi-20260930/`（10） | `MANIFEST-QI.json` 8 条 | `RESTORE-QI.ps1` | 疆域内部细节轮**之前** |
| QI-names | `qi-names-20260930/`（10） | `MANIFEST-QI.json` 8 条 | `RESTORE-QI-NAMES.ps1` | 内部细节轮**之后**、都城改名**之前** |
| **QI3-semantic** | **`qi3-semantic-20260930/`（13）** | **`MANIFEST-QI3.json` 11 条** | **`RESTORE-QI3-SEMANTIC.ps1`** | 都城改名**之后**、语义审查**之前**（最新一层） |
| **QI3-DOCS** | **`qi3-docs-20260930/`（3 文件 + 清单 + 脚本）** | **`MANIFEST-DOCS.json` 3 条** | **`RESTORE-QI3-DOCS.ps1`** | ⚠ **只含文档**（`FILE_INDEX.md` / `docs/FILE_GOVERNANCE_AUDIT.md` / `_AGENT_SYNC.md`），**不含任何地图资产**；文档收尾轮之前的状态 |

- **备份条目合计**：L1 3 + L2 8 + QI 8 + QI-names 8 + QI3-semantic 11 + QI3-DOCS 3 = **41 条**（父级 6 个入口文件另计）。
- **已验证**：四层 `RESTORE-*.ps1` 全部 `$PSScriptRoot` 定位、**默认 dry-run**、逐条 sha256 校验；本轮 dry-run 实测 `qi3-semantic` 11/11 `SRC_OK=True`（其中 `qx-map.js` 与 `qx-map-terrain.png` 显示 `no-op` —— 佐证语义审查轮**只改数据与字形、未动地形与渲染器**）。**四层均未执行过 `-Apply`**。
- **编码约定同上**：还原脚本带 UTF-8 BOM，`MANIFEST-*.json` 必须无 BOM。

---

## 二、历史移动清单（2026-09-25）—— ⚠ **历史记录，勿据以判断当前状态**

> 本节只记录 2026-09-25 那一次移动的**事实**，不代表现在的归属判断。2026-09-26 的入口归档见 §1.7，2026-09-30 的审计见 `docs/FILE_GOVERNANCE_AUDIT.md`。

**移入 `_seed-tmp/preview/`（120 张 PNG，全部无脚本读取引用）**，按前缀分组：

- 网格/瓦片：`g00-g35`（24）、`grid_q00-q11`（4）、`grid-seeds`、`wc_00-12`（6）、`v2_tl..v2_mr`（9）、`newmap_tl..newmap_br`（9）
- 区域裁图：`crop_bl/br/mid/tl/tr`、`z_ne/north/south/south2/corner_ll`、`zz_baimo/cao/jj_state/jj_state2`
- 4x/放大验证：`b4x_*`（6）、`poly4x_*`（6）、`zoom_east/huanan/islands/zhongyuan`
- 红线/V4.1 叠图：`r41_*`（6）、`red-border`、`red-border-dim`、`red_full_v41`、`red_overlay_full_v41`、`red_overlay_v41`、`border_overlay_v4`、`border_overlay_full_v4`
- 分割调试：`seg-barrier`、`seg-vis`、`seg_labels`、`seg_v4_overlay`、`poly_clean`、`poly_overlay_full_v3`、`base_full`、`ink-debug`、`cc_debug`、`cc_debug_yue`、`barrier_debug`、`label_sea_ov/yue`、`sea_v2/yue`、`mask_hainan`、`src_hainan`
- watershed/其他：`ws-markers`、`ws-vis`、`ws2-*`、`ws3-*`（5）

**移入 `_seed-tmp/cdp-profiles/`**：`.cdp-verify/`、`.cdp-zoom/`

**新增**：`FILE_INDEX.md`（本文件）

## 三、保持原位及原因（未移动）

> 数量已按 2026-09-30 实测更新。

| 文件/目录 | 原因 |
|-----------|------|
| 现行生产资源（根 `无错.png`/`mask.png`/`map-mask.js`/`map-borders.js` + `qunxiong-main-ui.design/assets/` **7 项**，含 `qx-core.js`/`qx-ui.js`/`qx-ui.css`） | 生成链读写 + 主页面引用（禁动清单） |
| 根目录 `gen-*.py`、`probe.py`、`_seed-tmp/seg_v2.py` | 生产链路入口，`_AGENT_SYNC.md` 按固定路径记载 |
| `_seed-tmp` 全部 **82** 个 `.py`（根级；子目录另 3 个） | 脚本间同目录相对引用，移动即破坏可复跑 |
| `_seed-tmp` 23 张 PNG | ① 活链路：`mask_v2.png`、`debug-labels-v2.png`；② 被脚本字面量读取：`crop_yue`、`crop_min_liu`、`mask_new`、`poly_fill`、`poly_preview(_4x)`；③ 阶段 mask/预览（保守保留）：`mask_pure*`、`mask_v3-v6`、`seg_v3..v6 preview/sbs` |
| `_seed-tmp` 7 个数据文件 | `kingdom_paths_v3.json/.js`（gen-borders 读）、`kingdom_polys.json`/`kingdom_paths.json`（seg 读）、`map-borders-v4*.js`、`map-mask-v2.js`（相邻脚本读） |
| `日月将沉-ref/`、`docs/`、`opencode-relay/`、三个说明 md | 参考/文档/活跃设施，归属明确不需移动（`OpenCode多会话自动接力可行性报告.md` 因内含 `opencode-relay/README.md` 相对链接必须留根） |
| `_seed-tmp/backup_v4/`、`backup_v5/` | V4/V5 阶段生产备份（可追溯成果） |
| `preview/dynamic-map/**`、`preview/dynamic-map-labels/**` | 审美/校对会话的独占范围，Codex 未验收 |
| `tools/event-workbench/**` | 独立事件草稿工具，导出物需校验后才进规则层 |

> 2026-09-25 记录的 `shots/` 与「生产资源 8 项 + css/js」保持原位的条目**已被 2026-09-26 归档取代**，见上方 §1.7。

## 四、验证结果

> 只记**当前**数字。历史数字一律标注轮次，不与现行混排。

### 现行基线（2026-09-30 · 动态地图四轮收口后 · `MAP_CAPITAL_SEMANTIC_AUDIT_20260930`）

| 验证 | 命令 / 证据 | 结果 |
| --- | --- | --- |
| 规则单测 | `node tests/test-qx-core.js` | **184 / 0 失败** |
| 领土归属 | `node tests/test-qx-territory.js` | **146 / 0 失败** |
| 事件数据契约 | `node tests/test-qx-event-contract.js` | **96 / 0 失败** |
| 动态地图 | `node tests/test-qx-map.js` | **121 / 0 失败** |
| **单测合计** | 四组 | **547 / 547** |
| 浏览器 file:// 通用回归 | `node verify/qx-gameplay-verify.mjs` | **63 / 0 失败**（`verify/qx-gameplay-report.md` + `verify/shots/` 15 张） |
| **动态地图专项回归** | `node verify/dynamic-map/qi-verify.mjs` | **34 / 0 失败** |
| 动态地图证据成图 | `node verify/dynamic-map/qi3-capture.mjs` + `dm31` / `dm32` | 开局 / 吞并 / 旧档三场景截图 + 8 处前后对照 + 字形等倍率对比 |
| 动态地图阶段2 证据 | `verify/dynamic-map/QA-STAGE2.md` + 取证图 | Codex 独立验收通过（首轮） |
| 地图生成链契约 | `python probe.py` | 2026-09-26 结果 EXIT=0。**此后未复跑**（属禁动生产链，会写 `mask.png` / `map-*.js`） |
| 页面 JS 错误 / 资源加载失败 | 上述浏览器回归 | **0 / 0** |

> ⚠ **旧数字勿引用**：`test-qx-map` 的 **54**（残影修复前）与 **59**（阶段2 收口）、四组合计 **480**/**485**、浏览器回归 **60**（M2 修正前）均为**历史基线**。`_AGENT_SYNC.md` 各段落内仍以「首轮/上轮」措辞并存，**以本表为现行**。

### 2026-10-01 · B1 玩法模块拆分正式生产接入（`B1_PRODUCTION_INTEGRATION_20260930`）

**范围：恰好 8 个生产文件 + 本文件 B1 条目 + 治理审计 §22 + sync 自己条目。0 移动 / 0 改名 / 0 删除 / 0 次 `-Apply`。**

| 验证 | 命令 / 证据 | 结果 |
| --- | --- | --- |
| 四组既有单测（require 的是**生产门面**） | `node tests/test-qx-core.js` / `test-qx-territory.js` / `test-qx-event-contract.js` / `test-qx-map.js` | **184 / 146 / 96 / 121，失败 0**（合计 **547**，与上表一致） |
| Node 冷启动 | `node -e "require('./qunxiong-main-ui.design/assets/qx-core.js')"` | **71 键**（首 `VERSION` / 末 `yearLabel`），全局泄漏 **0** |
| **接入后等价复验** | `node preview/module-split/b1-production-backup-20260930/qa/E/post-deploy-equivalence.js` | **48 / 0 失败**（固定时钟 serialize 含 `savedAt` 逐字节 + 3 个真实 v1 夹具 × 2 槽位 + 六步领土 + E2 八季行为序列，对照只读备份旧基线） |
| **接入后真实页面浏览器回归** | `node preview/module-split/b1-production-backup-20260930/qa/E/post-deploy-browser.mjs` | **39 / 0 失败**（0 未捕获异常 / 0 console.error / 0 本地资源失败 / 0 4xx；地图点选走页面真实 `regionAt`→`syncLeft`） |
| 既有浏览器通用回归 | `node verify/qx-gameplay-verify.mjs` | **63 / 0 失败** |
| 部署幂等 | 再次 `node .../qa/E/deploy-production.py` | `EXIT=0`，8 个文件哈希**零变化**，页面判「锚点已在 6 行内，无需写入」 |
| 回滚守卫 | `powershell -File preview/module-split/b1-production-backup-20260930/RESTORE.ps1 -Verbose` | **dry-run `EXIT=0`** = 2 `would-OVERWRITE` + 6 `would-DELETE`，0 未知/缺失/冲突，`DRY-RUN: nothing was written`。**全程未 `-Apply`** |

完整报告与截图：`preview/module-split/b1-production-backup-20260930/qa/E/REPORT.md`（§0–7 为接入前守卫/沙箱证据，**§8 为正式接入最终结果**）、`post-deploy-page.png`、`post-deploy-map-pick.png`。

### 2026-09-30 · 动态地图语义审查后的**文档收尾**（`MAP_QI3_DOC_INDEX_20260930`）

**范围：只改文档。0 移动 / 0 重命名 / 0 删除 / 0 次 `-Apply` / 未改任何生产文件与测试。**

Codex 已独立复跑 `test-qx-map.js` 121/0、`test-qx-core.js` 184/0、`qi-verify.mjs` 34/0，并目视检查开局/吞并/旧档/8 处改名前后图，结论「本轮地图语义与字形可接受」，并要求只做文档治理。

1. **本轮改动的文档（3 个，均先备份）**：`FILE_INDEX.md`（本文件）、`docs/FILE_GOVERNANCE_AUDIT.md`（追加）、`_AGENT_SYNC.md`（顶部登记）。
2. **文档快照层已建**：`stage2-backup/qi3-docs-20260930/`（3 条 + `MANIFEST-DOCS.json` + `RESTORE-QI3-DOCS.ps1`），dry-run 实测 3/3 `SRC_OK=True`、全部 `no-op`、**未执行 `-Apply`**。⚠ 该层**只含文档**，与同目录地图资产层性质不同。
3. **本文件更正的过时条目（逐条已实测）**：
   | 条目 | 旧值 | 现行值 |
   | --- | --- | --- |
   | `test-qx-map.js` 项数 | 59 | **121** |
   | 四组单测合计 | 485 | **547** |
   | 动态地图专项回归 | 未收录 | **34 / 0**（`qi-verify.mjs`） |
   | `preview/dynamic-map/` | 180 文件 / 10.4 MB | **220 文件 / ≈14.9 MB** |
   | `stage2-backup/` | 16 文件 / 2 层 | **49 文件 / 5 层**（+ §8.3 三轮独立快照层与文档层） |
   | `verify/dynamic-map/` | 22 文件（1 md + 21 图） | **80 文件**（70 图 + 7 md + 3 代码/复现页） |
   | 动态地图生成链 | `dm1`–`dm18` / 18 个 | **`dm1`–`dm32`（`dm19` 空缺）/ 31 个**，并分出「生产三段链」与「诊断/证据脚本」 |
   | `_seed-tmp` `.py` 计数 | 68 / 69 / 56（三处互相矛盾） | **根级 82 + 子目录 3 = 85**（统一为一处） |
   | `qx-map-data.js` 重生成方式 | `dm4` / `dm7` | **`dm4` → `dm28` → `dm7`**（三段链） |
   | `_AGENT_SYNC.md` 体量 | 850 行 / 143,831 B | **1021 行 / 192,031 B** |
4. **新增归属记录**：动态地图四轮（阶段2 → 内部细节 → 命名 → 语义审查）全部交付并经 Codex 逐轮验收；命名审查的**作废链条**（`QI-NAMING-REVIEW.md` → `QI2-NAMING-REVIEW.md` → **现行 `QI3-SEMANTIC-AUDIT.md`**）与 3 个完成标记的归属。
5. **新增会话行**：**`main-ui-aesthetic-20260930` 进行中**（11:40 仍在写），其预览目录与正式页面列为**禁动**；本轮实测 0 触碰。
6. **路径存在性已核对**：本轮写入的 31 条路径（文档/证据/生成器/快照/清单）逐条 `Test-Path`，**缺失 0**。
7. **未碰**：`pages/game-shell.html`、`assets/qx-map-*`、`_seed-tmp/dm*.py`、`tests/**`、`preview/dynamic-map-labels/**`、`preview/main-ui-aesthetic-20260930/**`、`docs/GAMEPLAY_DECISIONS.md`（已读，本轮无玩法决定变更）、`docs/PROJECT_MANAGEMENT_SYSTEM.md`、`docs/templates/**`。

### 2026-09-30 治理轮 · 阶段2 索引更新（本次，只读核查）

**0 移动 / 0 重命名 / 0 删除。**

1. **主页面依赖实测**：`pages/game-shell.html`（90,130 B）= **10 条外部引用 = 2 CDN + 8 个 `assets/` 本地项**（`map-mask.js` `map-borders.js` `qx-core.js` `qx-map-data.js` `qx-map.js` `qx-ui.js` `qx-ui.css` `无错.png`），根目录 0 引用。
2. **四组单测亲自复跑**：184 + 146 + 96 + 59 = **485 全绿，4 个进程 EXIT 均为 0**（`rg` 确认 4 个测试文件**无任何写盘调用**，故复跑不改项目）。
3. **浏览器报告核对**：`verify/qx-gameplay-report.md` 头部为「63 通过 / 0 失败」，页面路径为 `qunxiong-main-ui.design/pages/game-shell.html`，时间戳 2026-09-29T19:33:10Z（本地 03:33）。
4. **新增资产引用扫描**：`qx-map-terrain.png` / `qx-map-glyphs.png` **不在 HTML 的 8 条引用内**（file:// 不能 `fetch`；**atlas/mask 进 canvas 会污染画布，故内联为 data: URI 写进 `qx-map-data.js`；terrain 只做 `<image href>` 不进 canvas，走文件路径**——MAP_REF_IMPROVE_20261020 Phase A 勘误：旧文误称 terrain 亦内联）；读取方为 `qx-map.js` init 段（消费 `D.terrain`）、`_seed-tmp/dm7-genassets.py`（写）、`dm13-locate.py`（读）、`tests/test-qx-map.js:87`（存在性校验）。
5. **归属单一真相源核实**：`rg -c 'owners|dominion|territory' assets/qx-map-data.js` → **无命中**（0 字段），确认渲染器不存归属状态，归属唯一走 `QX.ownerOf(state, rid)`。
6. **`无错.png` 仍是真实运行依赖**：除 `#mapBg` 初始 href 外，`qx-map.js:378` 在动态地图回退/卸载时把 href 还原为 `../assets/无错.png`。
7. **快照与证据实存**：`preview/dynamic-map/stage2-backup/` **16 文件**（L1 层 6 = 3 备份 + `MANIFEST.json` + `RESTORE.txt` + `RESTORE.ps1`；`followup-20260930/` L2 层 10 = 8 备份 + `MANIFEST.json` + `RESTORE.txt` + `RESTORE-BORDER-FIX.txt`）、`verify/dynamic-map/` 22 文件（`QA-STAGE2.md` + 21 图）、`tests/test-qx-map.js` 实存。
8. **阶段1 与 B 源仍保留**：`preview/dynamic-map/` 179 文件 / ≈10.4 MB（含 `labels-b/` 本地副本、`terrain-with-old-borders.png`；**收口轮后 180**，新增 `stage2-backup/RESTORE.ps1`）、`preview/dynamic-map-labels/` 234 文件 / ≈23.3 MB。
9. **制度初稿与模板实存**：`docs/PROJECT_MANAGEMENT_SYSTEM.md`（45,866 B，§0–§11）+ `docs/templates/` 4 模板。
10. **新发现（待确认，未改）**：`docs/PROJECT_MANAGEMENT_SYSTEM.md:219` 的 `CODE-04..07` 状态仍写「正式但**验收中**」，而 Codex 已验收 → **交接给该会话更新**。

### 2026-09-30 治理轮 · 恢复说明收口（`GOVERNANCE_RESTORE_RECOVERY_20260930`）

**0 移动 / 0 重命名 / 0 删除 / 0 次 `-Apply`。**

1. **统一入口实测**：`stage2-backup/RESTORE.ps1`（7,946 B，**带** UTF-8 BOM）用 `$PSScriptRoot` 向上查找 `qunxiong-main-ui.design` + `AGENTS.md` 同存处定位项目根；`param` 提供 `-Layer L1|L2`、`-File`、`-Apply`。
2. **默认只读实测**：从**项目工作目录**跑 `-Layer L1` 与 `-Layer L2`，输出均为 `mode: DRY-RUN (read-only)` 且结尾 `DRY-RUN: nothing was written` —— **一字节未写**。
3. **备份哈希全部通过**：L1 **3/3** `SRC_OK=True`（3 条 `OVERWRITE`）；L2 **8/8** `SRC_OK=True`（**2 条 `OVERWRITE`** = `assets/qx-map-terrain.png` + `tests/test-qx-map.js`，**6 条 `no-op (target already identical)`**）。合计 **11 条全通过**，与 L2 清单 `caveats` 描述逐行一致。
4. **无 M2 修正前快照（已验证）**：L2 的 `verify/qx-gameplay-verify.mjs` 干跑结果为 `no-op (target already identical)` → 快照内该文件与生产 sha256 相同 ⇒ **M2 修正早于快照**，L2 退不回 M2。清单已用 `NOT_taken_before` 字段显式声明。
5. **坏备份告警逻辑复核**：现为 `$rows | Where-Object { -not $_.SrcOk }`（单个 filter、单个 `$_`），可触发；旧写法的 `$r_` 未定义 → `$null` → 恒 False 的缺陷已在脚本注释中如实记录。落盘循环另有 `if (-not $r.SrcOk) { continue }` 兜底。
6. **清单升级点**：`qx-map-terrain.png` 已从 `extra_references` 提升为 `files` 一等条目并带 `backup_abs`，故还原器可直接消费（脚本 `:90` 优先取 `backup_abs`）。两份清单的 `protected_untouched` 均新增 `mask.png`、`README.md`、`FILE_INDEX.md`。
7. **BOM 方向相反已核实**：`RESTORE.ps1` = 有 BOM；两份 `MANIFEST.json` = **无 BOM**（首字节 `7B`）。脚本注释明确要求「不要统一处理」。
8. **未验证项（保留限制）**：`-Apply` 的落盘与落盘后复核路径**从未实际执行**，本索引与审计只引用 dry-run 结果。
9. **本会话未触碰 C 盘根目录**：上轮验证 CWD 无关性时尝试从 `C:\` 运行被 `external_directory` 自动拒绝，已放弃该验证路径；`CWD 无关` 这一**属性依据脚本实现（`$PSScriptRoot` + 向上查找）判断**，本轮实测只覆盖「从项目工作目录运行」这一种情形。
10. **修正的历史错误**：§8 原把 L2 记作「M2 修正前」——依 L2 清单 `taken_before` 的字面推断，**方向错了**，本轮已按 `NOT_taken_before` 更正为「M2 修正之后」。

### 2026-09-30（治理轮 · 首轮）

**只读核查，未改动任何被审计文件；移动/重命名/删除 = 0。**

1. **主页面依赖实测**：`pages/game-shell.html` 共 8 条外部引用 = 2 条 CDN + 6 个 `assets/` 本地项（`map-mask.js` `map-borders.js` `qx-core.js` `qx-ui.js` `qx-ui.css` `无错.png`），**根目录 0 引用**。
2. **生成链引用实测**：`seg_v2.py:11` 读根 `无错.png`；`gen-map-mask.py:14` 读 `_seed-tmp/mask_v2.png`（**不读底图**）；`gen-borders.py:28-29` 读根 `mask.png` + 根 `无错.png`；`probe.py:17/46/56` 读 `mask.png` / `map-borders.js` / `map-mask.js`。
3. **「六资源 / 崇祯」项已解决**：主页面现为 `战国 · 秦 / 孝公元年`（`game-shell.html:206-209`），顶栏 6 位 = 四存续资源（`银两/粮仓/兵力/名望`）+ `行动力`（chip）+ `人口`（is-aux，`res-sep` 分隔）；`verify/qx-gameplay-report.md` 检查项 3/4 PASS（60/60，2026-09-27T01:11Z）。与 `GAMEPLAY_DECISIONS.md` 不矛盾（人口在该文中为状态，非可花费资源）。
4. **活跃会话实测**：`gameplay-skeleton` PID 5192 **ALIVE**（`tests/test-qx-territory.js` 于核查期间 09-30 01:00 新建出现）；`dynamic-map-labels` PID 6172 已退出但 Codex 未验收。
5. **根目录杂散件**：`mpt.zip` / `x_video.mp4` / `pelican-bicycle.svg` 全项目 0 引用；`mpt.zip` 经 `zipfile` 判定**截断损坏**。
6. **版本控制**：`git rev-parse --show-toplevel` = `C:/Users/Administrator`，`git ls-files Desktop/qunxiong` = **0 条** → **本项目无 git 兜底**。
7. **未跑 `node tests/*` 与 `probe.py`**：前者正被活跃会话改写（结果会是瞬时值），后者属禁动的生产链（避免写入 `mask.png`/`map-*.js`）。

### 2026-09-26（历史 · 旧入口归档后）

1. **静态校验 52 项 PASS**（`_archive/legacy-game-2026-09-26/STATIC-CHECK.json`）：新主页面本地引用 3/3 存在、生成链 8 文件 + 3 中间源在位、8 项已离根且归档内齐全、保留清单齐全、生成链脚本不读旧入口。
2. **主页面 file:// 验收 11/11 PASS**（`_archive/legacy-game-2026-09-26/verify/verify-report.json`，截图同目录）：无 JS 错误、无本地 404、底图 1536×1024 加载、mask 就绪、国界 2 条红线绘制、1536×1024 与 1280×800 两档视口下**地图四边与左上题款均完整在框内**、点击「秦」左栏显示「秦」且高亮已绘制（`hitHighlight` data URL ≈1MB）、悬停他国有 tip。
3. **地图生成链复跑通过**：`probe.py` EXIT=0（32/32 形心、sea OK、contract OK、PROV 空、NAT 75 条、NAMES 对齐）。
4. **归档 8 项、失败 0**（`MANIFEST.json` moved=8 / failed=0 / 新主页面引用=0）。

### 2026-09-25（历史）
1. **静态路径**：4 个入口 HTML + 2 个 CSS + 2 个 JS 共 17 条引用，**缺失 0**。
2. **运行冒烟（CDP）**：`map-demo.html` → `loaded=true, nations=32, provEmpty=true, err=0`；`game-shell.html` → `loaded=true, href=无错.png, paths=2, strokes=#6c1a10/#d8402f`（仅 favicon 404，属已知无害）。
3. **活链路文件在位**：mask.png / map-mask.js / map-borders.js / 无错.png / mask_v2.png / seg_v2.py / kingdom_paths_v3.json 等 12 项全部 OK。
4. 该次**未改任何代码、未改任何引用路径**。

## 五、待定项与后续整理建议（未执行，需用户/协作确认）

> 完整的候选清单、引用扫描证据与可逆操作规范见 [`docs/FILE_GOVERNANCE_AUDIT.md`](docs/FILE_GOVERNANCE_AUDIT.md) §7 / §9。

### 5.0 ✅ 已解决（2026-09-30 核实，从待定项移出）

- ~~**验收项「秦国四资源」与页面实际不符**（原记：顶栏 6 位帑藏/内帑/粮储/兵马/威望/人心 + era「大明·崇祯1年」，待用户裁决）~~ → **2026-09-26 玩法切片已落地**。实测 `game-shell.html` 顶栏为四存续资源 + 行动力 + 人口，era 为 `战国 · 秦 / 孝公元年`，内嵌说明与 `verify` 检查项 3/4 均 PASS。该待裁决项**关闭**。
- ~~**动态归属地图的归属、字形、地形「尚未接入主页面」**~~ → **2026-09-30 阶段2 已接入并经 Codex 独立验收**。正式入口不变（`pages/game-shell.html`），新增 4 个运行资产与 `tests/test-qx-map.js`；阶段1 预览与 B 文字源**仍保留**为生成源与证据。

### 5.1 仍待处理

1. **`_seed-tmp/dump_nations.py`**：按绝对路径读根目录 `map-demo.html`（已归档）——复跑前需先 `restore.ps1` 还原 `map-demo.html`，或改脚本路径（本次未改）。已列入 MANIFEST pending。
2. **已失效的历史脚本（数量已更正）**：`_seed-tmp/` 根级 **22 个** 脚本（旧记「约 18 个」）读取已删除的 `群雄争霸边界版.png`——全项目已无此文件（**已验证**）：`analyze.py` `cc_check.py` `cc_red.py` `diag_sea2.py` `diag_yue.py` `gen-borders-v2.py` `make_grid.py` `probe_fix.py` `probe_ink.py` `probe_labels.py` `probe_red.py` `probe_sea.py` `probe_seeds.py` `probe_seg.py` `probe_watershed.py` `probe_ws2.py` `probe_ws3.py` `scan_colors.py` `seg_v3.py` `seg_v4.py` `seg_v5.py` `seg_v6.py`；另 `backup_v4/` 内 2 个。另有 `seg.py` 指向不存在的 `ChatGPT Image 2026-09-24 19_52_42.png`。均**不在生产链**，复跑前需改路径；建议未来统一归入 `_seed-tmp/archive/` 并附 README。
3. **`_AGENT_SYNC.md` 旧截图引用**：曾按用户裁决删除 27 张，文档未同步删行；可在下次协作更新时清理该引用。该文件已 **1021 行 / 192,031 B**（2026-09-30 语义审查收口后），**新登记一律加在顶部**。各段落内**并存多套测试数**（如 485/59、526+63+23、547+63+34）——每段均已自标轮次，**以本文件 §四 现行基线表为准**。
4. **备份目录**：`backup_v4`/`backup_v5` 可在项目定稿后打包移出项目根（如 `C:\Users\Administrator\Desktop\qunxiong-backups\`）。
5. **`日月将沉-ref/`（253 文件）**：纯参考资料，若发布/入库建议排除（.gitignore 或外置）。
6. **`OpenCode多会话自动接力可行性报告.md`**：**已验证其第 5 行含相对链接 `[接力工具说明](opencode-relay/README.md)`** → 移入 `docs/` 前必须同步改该链接，否则断链。
7. **preview/ 回滚**：如某历史脚本复跑需要其旧预览图，把对应 PNG 移回 `_seed-tmp/` 根即可（脚本重跑也会原地重建）。
8. **归档回滚**：`_archive/legacy-game-2026-09-26/restore.ps1` 可一次性把 8 项按原路径移回根目录（还原后本文件 §1.7、README 主入口说明需同步回改）。**2026-09-30 复核：脚本为绝对路径 + `skip if exists` 守卫，可执行。**
9. **`_seed-tmp/cdp-profiles/`（≈505 MiB，2007 文件）**：无脚本引用，但**删除前必须确认无在跑的 Edge 进程持有这些 profile**（本轮发现 8 个 `msedge` 进程，未逐一核对 `--user-data-dir`）→ 见审计 §7 C4。
10. **`docs/FOUNDATION.md:42` 与 `qa/demo-acceptance/README.md:40` 描述过时**：前者仍写「顶栏保留大明·崇祯、银/内帑等占位资源」（2026-09-26 已落地）；后者标称最新 run 为 `20260926-213203`，实际最新是 `20260927-085901`（`reports/` 共 9 个 run，另有空目录 `_probe/`）。两文件不在本轮独占范围，**记待办**。
10. **~~恢复路径工作目录不明确~~ → ✅ 已解决（2026-09-30 05:0x 复核）**：`stage2-backup/RESTORE.ps1` 成为统一入口，用 `$PSScriptRoot` 定位项目根（与 CWD 无关），默认只读 dry-run、仅显式 `-Apply` 覆盖；三份 `RESTORE.txt` / `RESTORE-BORDER-FIX.txt` 已声明旧 `Copy-Item` 相对路径作废；坏备份告警逻辑已修正。**本索引 §8 已按真实取点（L1 接入前 / L2 M2 修正后且内部边界修正前 / 无 M2 修正前快照）改写。** 遗留限制：`-Apply` 从未实际执行过。
11. **建议 `git init`**：本项目当前无任何版本控制兜底（见 §四.6）。建议先写 `.gitignore` 排除 `opencode-relay/.runtime/`、`_seed-tmp/preview/`、`_seed-tmp/cdp-profiles/`、`_archive/**/shots/`，再做首次提交。**需用户/Codex 决定，本轮未执行。**


## 2026-10-05 · UI_BUTTON_VISUAL_PARALLEL_AUDIT_20261005 · 当前有效状态

五组已交回，限定源码/原PNG检查汇总完毕，没有运行实施者；A17/B33/C83/D15初始源控件逐ID主结果148齐全，E148横切不替代主责任。正式入口已接入，仍26992B/SHA6451e2bc93d9bf60f4cc4a326cf69f97a37ff64299967d21ca1525d050974358；本轮不修产品。冻结标准/registry不改。当前权威 CURRENT_STATE.json；汇总 qunxiong-main-ui.design/preview/ui-button-visual-audit-20261005/codex-review/20261005T055140196Z-eefcb4e0/FINAL_AUDIT_SUMMARY.md 和 MERGED_BUTTON_RESULTS.json。

C收窄ses_ef5a69be3ffeMU3yTRt39jUfxd ready msg_10a86b572001e14xD7OYGg39Ru、精确session/title/opencode/node/python actor0、独占释放。实际输出旧side-actions-diplomacy/**而非授权side-actions-diplomacy-project-only/**，归属违规工具证据C_OUTPUT_SCOPE_EVIDENCE保留，不移动/删除或伪称新目录已交。A/B/D/E及旧C均已结束，停止巡查与复用；不因心跳新建会话、重复QA或为报告路径开返修。

根本次实际446列明基线SHA/bytes前后零变，C清单41实际项匹配（作者报告38过时）。完整strict UI/真实规则+有限stub实际五种状态逐62target门禁与62委托，382有限检查零失败，非原生页面事件。15原PNG透明阈值灵敏度与三normal原件直接视检；源码文案图消费者冲突成立。初次relay导出字段读取适配失败保run后成功，非产品失败。此前B同源/PNG及A/B/D/E限定审查保历史，口径不相加冒全页绿。

优先问题：国政两路由共用探报052文字图；五主题交互状态重复选择器最终disabledURL；筛选is-on重要规则竞争；go039祖先不匹配；014-disabled上下双牌；057字高元数据不符。颜色合成、窄屏dock/modal/nav遮挡、22px触点、占位漆面语义、原图五态光学中心、焦点与滚动为精确待实页场景。C晚capture必失效误报排除；inactive的WCAG豁免与项目可辨要求分开；alpha边界非实页跳动；旧占领取消不恢复。

148是源实例/标签/控件而非同屏按钮或全功能视觉PASS。六开局子实例附表关联已登记标签族；C-narrow-open已在seed，E重复不增数；遮罩/Escape作为交互路径、容器/伪元素不计新按钮。真实整页/computed/原生键鼠/CTM/Canvas/CDN/三视口仍未验；禁止browser/CDP/localhost/换会话页面/隔离样本等绕旧拒绝，不把源码绿色当视觉合格。

新产品修复需另明确边界，先最新生产可逆快照/MANIFEST/RESTORE默认dryrun，不本轮自动修或重设计。现暖黄海洋/题签/单QX32owner六层/现按钮/字号字重及已定玩法保留，行楷实验独立待用户字体，不夹郡县或未确认招募。所有OpenCode禁写sync共享治理；root Buffer只自己段保他人原字节，旧mixedGBK损坏事实不抹掉。automation-7仍唯一，当前非行动状态静默，完整正式实页验收后才删除。



## 2026-10-05 · UI_BUTTON_CONFIRMED_FIXES_20261005 · 当前修复

2026-10-05 人工已允许原页面工具重试。根绑定现有正式页面 tab 3 时，Browser Use 再次明确拒绝 file:// 协议（仅允许 http/https），并禁止间接执行、其他浏览器/CDP/localhost等绕行。已停止，未查看实页、未完成视觉验收、未改产品；六项正式源修复仍保持。原文证据：qunxiong-main-ui.design/preview/ui-button-confirmed-fixes-20261005/codex-review/20261005T140146670Z-page-access-retry/PAGE_ACCESS_REJECTION.json。截图可供画面审查，但不替代原生交互与三视口验收。

正式界面已接入；本轮六项已确认按钮源码/资产引用问题已修进正式文件并完成根独立有限复验。当前无运行实施者，两个一次性修复会话精确actor0、范围释放，不再巡查复用。实际页面颜色/位置/整页观感尚未验收，不能把有限源码与原图检查称全部按钮视觉合格。

正式CSS156449B/SHAac800d67ffcdc5d0616c134b892160a55dfca920e5803cda910a0b280075ea0e；正式朝议JS21948B/SHAfe35edd59175d14218cdcbb92b4935c162271923467e0122b3e0f4a6a4d75184；唯一正式入口26992B/6451e2bc…4358保持。原namespace部署425文件仍保留，但014-disabled已不被运行源码引用，应列保留历史图，不再说全部425都是当前消费。

权威CSS审查 qunxiong-main-ui.design/preview/ui-button-confirmed-fixes-20261005/codex-review/20261005T115237574Z-e08443f2/STYLES_REVIEW.md；metadata审查 qunxiong-main-ui.design/preview/ui-button-confirmed-fixes-20261005/codex-review/20261005T110824630Z-e67f4605/METADATA_REVIEW.md。CSS根七原探针实际exit0/81原判据（含恒真OR不采），另五项精确变换全500条规则有序匹配，472列明输入复验窗口SHA/bytes相同；metadata22真实normal原PNG重算、单数值及两注释整Buffer逆向、完整strict模块38/0已接受，各口径不加总为全页绿。

两文件改前快照在 qunxiong-main-ui.design/preview/ui-button-confirmed-fixes-20261005/backup。根已seal两项acceptedAfterSha256并更新外部MANIFEST.sha256，RESTORE在项目根与正式pages两个真正CWD默认预演均exit0/would_restore2/writes0，列明目标/备份/清单/脚本前后SHA字节不变。未Apply、无移动删除或清理，实际恢复覆盖未执行，不扩还原工程。

保留非运行图：qunxiong-main-ui.design/assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/button-014-disabled.png，原件双牌未改；本轮运行引用为0，未删除/归档。旧QA和作者报告属于预览证据，不是正式依赖；root本轮I/O适配探针与报告只在对应codex-review/run，源未改。


## 2026-10-05 · UI_EXISTING_PAGE_SCREENSHOT_HANDOFF_20261005 · 截图交回已核

截图交回任务已结束：ses_ef37d254effeCtc8OVw6p1h0nm ready msg_10c91bcf9001x9wKQFc40zPonn，精确session/title执行者0、独占释放，不再巡查或复用。根已实际核13张原件/复制SHA与整字节相同，其中6旧正式视口图、5旧预览按钮图、2素材裁片；亲看8张代表图。没有可证明对应当前修复后正式三文件版本的页面截图，当前视觉验收未完成。旧图不是当前全页或真实交互证据。三个正式文件保持已接受版本，六项修复不回退。本轮没有浏览器、新截图、产品修改、移动删除或清理。当前无运行实施者；等待新合规实页证据或具体人工反馈，不为心跳重复派发。权威根审查：qunxiong-main-ui.design/preview/ui-existing-page-screenshot-handoff-20261005/codex-review/20261005T150915585Z-screenshot-review/INDEPENDENT_SCREENSHOT_REVIEW.md；直接视检记录ROOT_VISUAL_OBSERVATIONS.json。



## 2026-10-18 · PERF_MAP_20261017 诊断证据

`qunxiong-main-ui.design/preview/perf-map-20261017/**`：四份原始DevTools trace、截图、Windows MCP请求/结果、分析脚本、TRACE-SUMMARY、REPORT与治理备份；全部非运行依赖。已复现历史点击197.990–472.014ms；根因与重启后表现未定，未修复、未改生产。详见该目录REPORT.md；缩放帧时间与临时偏好恢复仍待确认。


## 2026-10-18 22:03 · PERF_MAP 重启后证据与独立实验

`qunxiong-main-ui.design/preview/perf-map-20261017/reboot-20261018/**`：用户原始trace逐字节复制、全量分析器/REBOOT-SUMMARY、INPUTS/REPORT、A-baseline.html/B-tooltip.html与单处位置改动candidate-map-input.js、治理备份和拒收换行副本。全部预览/诊断，非运行依赖。9次点击中6次地图130–168ms；绘制链路仍有慢任务，未修复。A/B仅静态验证、未实页验收；生产文件未改。


## 2026-10-18 · PERF_MAP 性能任务交接

权威接手入口：`qunxiong-main-ui.design/preview/perf-map-20261017/reboot-20261018/HANDOFF.md`。记录本轮实测、未定根因、A/B未验证状态、输入SHA、命令、工具限制与接手验收步骤；性能任务已交接、独占释放。文档与证据属于预览/诊断，不是运行依赖。


## 2026-10-20 · HY_MEMORY_RESEARCH_20261020

`docs/research/HY_MEMORY_RESEARCH_20261020.md`：Hy Memory README/usage、官方自动采集与 MemHub Codex 集成研究；固定官方提交8f1c4045e913566a6f40eb4451d68218b2307773，区分本机SDK/MCP、Windows未支持和未验证自动化。非游戏规则、非运行依赖，无安装或配置变更。
