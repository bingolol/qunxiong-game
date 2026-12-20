# 《群雄》玩法 Demo · 验收运行报告

- 运行编号：20260926-212103
- 时间：2026-09-26T13:21:03.748Z → 2026-09-26T13:21:17.856Z（14s）
- 被测页面：C:\Users\Administrator\Desktop\qunxiong\qunxiong-main-ui.design\pages\game-shell.html
- 浏览器：msedge.exe · headless=true
- 隔离存档目录：C:\Users\Administrator\AppData\Local\Temp\opencode\qx-qa-demo-acceptance-profile
- Node v24.14.1 · win32 10.0.26200

## 汇总

| 状态 | 数量 |
| --- | --- |
| 通过 | 14 |
| 失败 | 4 |
| 等待实现 | 0 |
| 待白盒/人工 | 2 |
| 跳过 | 0 |
| **合计** | **20** |

## 明细

| # | 用例 | 分组 | 状态 | 说明 |
| --- | --- | --- | --- | --- |
| 1 | boot-load · file:// 加载就绪 · 本地资源无缺失 · 无脚本异常 | 加载 | **通过** | 导航 10 项；本地资源失败 0；外部资源失败 0（CDN，离线环境仅记录）；控制台错误 0；控制台消息共 1 条 |
| 2 | topbar-era · 四项资源 / 行动力 / 总人口 / 纪年显示正确，无旧朝残留文案 | 顶栏 | **通过** | 银 480 · 粮 400 · 兵 24 · 望 60 · AP 3/3 · 人口 480 · 战国 · 秦 孝公元年 春 · 標題「群雄争霸」 |
| 3 | map-image · 地图整图加载（1536×1024 · meet 完整显示）与题款 | 地图 | **待白盒/人工** | 底图 1536×1024，viewBox 0 0 1536 1024，preserveAspectRatio xMidYMid meet；左上题款候选区墨色比 0.3988（std 70）/ 对照区 0.5801，比值 0.69；裁图证据见 shots/02-map-crop.png |
| 4 | select-qin · 秦国点选选中 + 高亮描边 + 左栏展开显示本国准确值 | 地图 | **通过** | 扫描 954 次命中（553,268）；高亮 href 长度 1015546；情报层级「本国 · 准确值」，兵员「24 万」，动向「银 480 · 粮 400 · 名望 60」 |
| 5 | select-other-intel · 他国点选只给估计值，不显示精确银两/粮仓 | 情报 | **通过** | 楚 · 层级「风闻」· 兵员「兵势可观」· 动向「风闻有异动（详情未详）」· 税粮「未详」 |
| 6 | intel-table · 探报表 32 国齐全，且无他国精确银两/粮仓列 | 情报 | **通过** | 32 行；表头 ["国","情报","兵员","人口/形势","上季动向","状况"]；出现过的层级 ["风闻","本国"]；低情报国（风闻）31 个 → 供季报/纪事/军务隐私断言使用 |
| 7 | settle-gate-blocked · 朝议未处理时禁止季末结算 | 回合流程 | **通过** | 待决朝议 2 项（未点选项按钮 6 个）；提示「不能结算：尚有 2 项必须回应的朝议未处理去「大朝会」处理朝议」；结算按钮 disabled；点击被拒（disabled） |
| 8 | resolve-court · 朝议全部处理后放行结算 | 回合流程 | **通过** | 已处理 2 项朝议（固定取首项）：整军备边银 −10 · 兵力 +2 · \| 开仓赈济粮 −12 · 人口 +1 · |
| 9 | policy-propose-enact · 政策提出→推进，状态为「已推行 · 下季生效」 | 政策 | **通过** | 「奖励耕战」讨论中→已推行 · 下季生效；AP 3→2；银 470→431（推行费 39 万两，含反对成本上升）；表态 4 席 |
| 10 | action-costs · 主动行动按成本扣减四资源与行动力 | 行动 | **通过** | 募兵：银 431→423、粮 388→382、兵 26→29、AP 2→1；赈济：粮 382→367、望 63→66、AP 1→0；募兵卡头「募兵AP 1银 −8粮 −6」 |
| 11 | ap-zero-block · 行动力耗尽后主动行动被拦截 | 行动 | **通过** | AP=0 时募兵/赈济/通商均 disabled 且文案含「行动力不足（余 0 点）」，点击无效，资源不变 |
| 12 | report-season1 · 季末结算出季报：四资源 · 收支 · 天下纪事 · 低情报国隐私（无确切行动表/精确资源值） | 回合流程 | **失败** |  ⚠ Cannot read properties of null (reading '0') |
| 13 | next-season-policy-active · 进入下一季：季节推进 · 政策转为已施行 · 写季初自动档 | 回合流程 | **失败** |  ⚠ 进入下一季失败：{"ok":false,"why":"missing: [data-qx=\"next\"]"} |
| 14 | auto-save-intact · 季初自动档不被季内行动与失败结算覆盖，刷新后恢复季初状态 | 存档 | **失败** |  ⚠ 季内行动失败：{"ok":false,"why":"disabled","text":"执 行"} |
| 15 | manual-save-load · 手动存档 / 读档可往返恢复状态 | 存档 | **失败** |  ⚠ 读档点无待决朝议，无法验证往返 |
| 16 | determinism · 同档同决策结果一致（存档→决策序列→季报全等） | 存档 | **通过** | 决策序列：；季报「第1季 · 孝公元年 春 · 季报」两 run 全等（四资源 ["433.3","391.8","25.4","67"]、明细 23 行、纪事 8 条、32 国 2 行） |
| 17 | three-seasons · 至少推进三季并各出季报 | 回合流程 | **通过** | 本步季报 ["第1季 · 孝公元年 春 · 季报","第2季 · 孝公元年 夏 · 季报","第3季 · 孝公元年 秋 · 季报"]；全程见过第 [1,2,3] 季；已结算 3 季；当前 战国 · 秦 孝公元年 冬 |
| 18 | narrow-screen · 窄屏（900×700）下顶栏/导航/地图/面板可操作 | 适配 | **通过** | 900×700：overflowX=false、scrollW=900、资源栏 {"w":562,"h":26,"x":328,"y":8}、导航 {"w":492,"h":35,"x":12,"y":661}、地图 {"w":808,"h":602,"x":86,"y":48}；768×900（参考）：overflowX=false、scrollW=768 |
| 19 | zero-resource-block · 资源将归零的主动行动被拦截（≤0 铁律行） | 行动 | **待白盒/人工** | 新局四行动均可用（recruit可用、relief可用、trade可用、envoy可用、scout可用）；实测 1 季净变化：粮 388→374.2（Δ-13.8）、兵 26→22.4（Δ-3.6）、银 470→483.7；推算触「粮 ≤15（赈济单次成本）」需 28 季，触「兵 ≤0 终局」需 8 季 |
| 20 | console-network-final · 全程控制台与网络汇总（本地零失败） | 加载 | **通过** | 控制台消息 2 条（error 0）；本地资源失败 0；外部资源失败 0：[] |

## 失败项

- **report-season1**：Cannot read properties of null (reading '0')
- **next-season-policy-active**：进入下一季失败：{"ok":false,"why":"missing: [data-qx=\"next\"]"}
- **auto-save-intact**：季内行动失败：{"ok":false,"why":"disabled","text":"执 行"}
- **manual-save-load**：读档点无待决朝议，无法验证往返

## 待人工 / Codex 白盒确认

- **map-image**：底图 1536×1024，viewBox 0 0 1536 1024，preserveAspectRatio xMidYMid meet；左上题款候选区墨色比 0.3988（std 70）/ 对照区 0.5801，比值 0.69；裁图证据见 shots/02-map-crop.png
  - 题款「群雄争霸」四字需人工/Codex 视觉核对裁图（黑盒无法 OCR）
- **zero-resource-block**：新局四行动均可用（recruit可用、relief可用、trade可用、envoy可用、scout可用）；实测 1 季净变化：粮 388→374.2（Δ-13.8）、兵 26→22.4（Δ-3.6）、银 470→483.7；推算触「粮 ≤15（赈济单次成本）」需 28 季，触「兵 ≤0 终局」需 8 季
  - 白盒待审 · 资源为零拦截：黑盒无法在合理步数内构造该前置状态。实测证明——秦开局即背负两线冲突（固定损兵约 3.6 万/季），若靠持续赈济（每季 3 次 = −45 粮）耗粮，兵力会先归零触发终局，「执行后粮仓将 ≤0」一行来不及出现（见 detail 的两个推算季数）。「主动行动费用为零」一侧已由 action-costs（AP=0）黑盒覆盖。请 Codex 复核：① qx-core.js previewAction 中 ≤0 铁律（约 619–622 行）与单测 tests/test-qx-core.js:136–140 是否与当前实现同步且持续通过；② 是否应提供数值实验开关（直接构造低粮/低银）以便黑盒回归。

## 诊断

- 页面脚本异常：无
- 本地资源失败：0 项
- 外部资源失败（CDN/离线，仅记录）：0 项
- 控制台错误：0 条

## 证据

- shots/01-topbar.png
- shots/02-map-crop.png
- shots/02-map.png
- shots/03-select-qin.png
- shots/04-select-other.png
- shots/05-intel-table.png
- shots/06-settle-gate.png
- shots/07-policy-pending.png
- shots/08-ap-zero.png
- shots/13-determinism-report.png
- shots/14-three-seasons.png
- shots/15-narrow-900.png
- shots/16-narrow-768.png
- shots/17-zero-block-probe.png

## 无法用黑盒证明、需代码审查的性质

见同目录 `WHITEBOX_REVIEW.md`。本报告不把未覆盖的性质记为已验证。
