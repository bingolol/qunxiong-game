# 战国玩法 Demo 浏览器验证报告

- 时间：2026-09-30T20:11:26.832Z
- 页面：`file:///C:/Users/Administrator/Desktop/qunxiong/qunxiong-main-ui.design/pages/game-shell.html`
- 环境：Edge headless（独立 profile，CDP）+ playwright-core；视口 1600×1000 → 900×700
- 结果：**63 通过 / 0 失败**

| # | 检查 | 结果 | 详情 |
|---|------|------|------|
| 1 | 加载后 QXUI 新局就绪 | PASS | turn=1 phase=season |
| 2 | 开屏自动打开「大朝会」且待决朝议 ≥1 | PASS | modal=true title=大朝会 待决=2 |
| 3 | 顶栏时代=战国·秦 · 孝公元年 · 春 | PASS | 战国 · 秦 孝公元年 春 |
| 4 | 顶栏 6 资源键 silver/grain/troops/prestige/ap/pop | PASS | silver,grain,troops,prestige,ap,pop |
| 5 | 顶栏数值=状态真实值 | PASS | 银480 粮400 兵24 望60 AP3/3 |
| 6 | 季初自动存档已写入 | PASS | qx-save-auto=true |
| 7 | 导航 10 项战国面板且无明代旧项 | PASS | ▣大朝会2/◇官员/◈国政/◉探报/✉邦交/⚔军备/⚒军务/☗关市/⚙新政/▤季末结算 |
| 8 | 朝议未决 → 结算按钮禁用 | PASS | disabled=true reasons=尚有 2 项必须回应的朝议未处理 |
| 9 | 闸门文案给出「不能结算」与去向 | PASS | 不能结算：尚有 2 项必须回应的朝议未处理去「大朝会」处理朝议 |
| 10 | mask 数据与索引就绪（32 国） | PASS | regions=32 maskData=true |
| 11 | 动态归属地图可见：QXMAP 就位 + 地形层与归属层均为 1536×1024 且整图落在地图框内 | PASS | ready=true failed=false err="null" href=../assets/qx-map-terrain.png \| 地形=1536x1024 归属层=1536x1024 \| bbox=true inFrame= |
| 12 | 归属层真的画了内容（字形数 > 0，归属色板已应用） | PASS | 字形=65 归属层字节=520326 |
| 13 | 命中采样多国且找到秦 | PASS | 采样命中=9093 样本=北狄/东胡/琉球/扶余/月氏/匈奴 |
| 14 | 红色陆上国界可见：动态地图接管时由 qx-map 画异 owner 红线，静态国界层让位隐藏 | PASS | 动态接管：静态层隐藏=true 遗留路径(衬1/面1) 归属层红线=true |
| 15 | 题款随整图完整可见（meet 整图在框内 + 图 bbox=1536×1024） | PASS | bboxOk=true |
| 16 | 原图资产仍完好可解码（回退路径依赖它，1536×1024） | PASS | probe=1536x1024 |
| 17 | 原图可逆回退：触发 fallback 后静态原图回来 + 国界层恢复 + 错误条提示；再初始化可复原 | PASS | 回退时 href=../assets/无错.png 边界层=null tint已清=true 错误条=true \| 复原=true href=../assets/qx-map-terrain.png 字形=65 |
| 18 | 无横向溢出（宽屏） | PASS | 1600 <= 1600 |
| 19 | 点击秦 → 左栏选中且情报=本国准确值 | PASS | name=秦 intel=本国 · 准确值 |
| 20 | 占领按钮保持停用（首版无占领机制） | PASS |  |
| 21 | 导航点击打开「探报」且含 32 国表 | PASS | title=探报 rows=33 |
| 22 | 情报面板声明不泄露他国精确值 | PASS |  |
| 23 | 朝议全部处理（点击 N 次） | PASS | 点击=2 待决=0 |
| 24 | 处理后闸门放行且显示「本季已决」 | PASS | done=2 |
| 25 | 募兵执行：AP −1 且顶栏同步 | PASS | AP 3→2 顶栏=2 |
| 26 | 兵力较执行前上升 | PASS | 26→29 |
| 27 | 赈济后总人口 +1 且左栏 #pPop 与顶栏 #res-pop 一致（当前状态非静态） | PASS | 人口 481→482 #pPop=482万 #res-pop=482 |
| 28 | 左栏分郡明细显示当前值（含当前内史、无过期静态值） | PASS | note 含当前内史=true 含过期静态值=false |
| 29 | 政策 提出→表态→推进（确认入待生效队列、费用含反对溢价已扣） | PASS | 提出「奖励耕战」支持2/反2 → pending=1 active=0 银462→423（含反对溢价） |
| 30 | 重复推进被拒绝（ok=false、状态不变、UI 不再显示推进按钮） | PASS | err=「奖励耕战」已确认推行（待下一季生效），不可重复推进 unchanged=true pending=1 uiEnact=true |
| 31 | 结算预估显示本季（春 ×1.0）且按钮可用 | PASS | 朝议已全部处理，可以进入季末结算。结算预估本季（春 ×1）银 +15.5 · 粮 +19.3期末大致银 438.5 ·  |
| 32 | 季报呈现（4 项资源+收支明细+下一季按钮） | PASS | label=第1季 · 孝公元年 春 |
| 33 | 季报工具栏含「读取季初自动档」且无「邦交关系影响」入账行 | PASS | loadauto=true noRelLine=true |
| 34 | 白盒：report.nationActions 仍为完整 32 国真实行动标签 | PASS | len=32 real=true |
| 35 | UI 季报无 32 国全表：仅本国行＋风闻汇总行，风闻国精确行动行不可见 | PASS | rows=3 self=true agg=true lvl0=31 leak=[] wind=5 leakW=0 known=0 rowTexts=[国本季行动情报 \|\| 秦 本国玩家已决（国政）准确 \|\| 其余 31 国据风闻有异 |
| 36 | estimate 粗粒度：无小数±、无裸精确值、无原始字段、三层可分 | PASS | 风闻=兵势可观 使者=约 20–30 万 探报=约 20–25 万 bad=[] |
| 37 | 军务：仅涉秦冲突给确切损耗，他国行无精确数字，明示不涉疆界 | PASS | qin=true other=2 leak=0 note=true |
| 38 | 进入第 2 季 · 夏（新朝议随季初呈上） | PASS | turn=2 夏 待决=1 |
| 39 | 政策于下一季初转入已施行（效果下一季生效） | PASS | pending=0 active=1 施行=[奖励耕战] |
| 40 | 第 2 季闭环完成 → 第 3 季 · 秋（含使者行动 AP−1） | PASS | turn=3 秋 AP重置=3 使者AP−1=true（3→2） |
| 41 | 第 2 季结算前闸门放行 | PASS |  |
| 42 | 秋季结算预估显示 ×1.5（谷季） | PASS | season=秋 mul=1.5 |
| 43 | 季报粮仓行含「季节倍率（秋 ×1.5）」 | PASS | 田赋入库（基数＋人口） / 季节倍率（秋 ×1.5） / 地方豪绅关系影响 / 政策影响 / 常备军粮（20.6万） / 官府仓廪 |
| 44 | 满 3 季闭环 → 第 4 季 · 冬（第 1 年） | PASS | turn=4 冬 孝公元年 |
| 45 | 同 seed 同决策两次运行完全一致 | PASS |  |
| 46 | 不同 seed 结果不同（随机源生效） | PASS |  |
| 47 | 复现修复：西戎银0粮1不选增戍、不凭空增兵、资源不为负、危机不即死 | PASS | label=苟安自保 noFree=true alive=true |
| 48 | 两阶段：选择读同一快照（快照穷不选增戍）+ 执行期再验全成本（现役穷不截断得兵） | PASS | 快照穷→苟安自保 现役穷→苟安自保 |
| 49 | 足额可执行：增戍全成本入账（银95 粮96 兵11.5） | PASS | 增戍边地 95/96/11.5 |
| 50 | 手动存档写入 qx-save-manual | PASS | turn=4 |
| 51 | 刷新后从自动档恢复第 4 季（断点续玩） | PASS | turn=4 冬 phase=season |
| 52 | 刷新后无控制台/页面错误 | PASS | console=0 page=0 |
| 53 | 窄屏 900px 无横向溢出 | PASS | 900 <= 900 |
| 54 | 窄屏地图仍可见（右栏收起） | PASS | frame=808x566 rightHidden=true |
| 55 | 窄屏资源项可见 ≥4 | PASS | visible=6 |
| 56 | 「读取本季季初自动档」恢复状态+刷新面板，且不覆盖自动档 | PASS | btn=true stateIsAuto=true mutated=true auto未覆盖=true title=大朝会 |
| 57 | 损坏自动档读取失败：报错且当前状态与存储均不被改动 | PASS | 状态不变=true 存储未改=true |
| 58 | 终局面板展示（秦灭亡 + 资源标红） | PASS | 秦 灭 亡名望归零（0），秦国覆亡 —— 四项国家存续资源任一归零立即结束游戏。银两450.1终值粮仓506.3终值兵力20.6终值名望0终 |
| 59 | 秦覆亡后「读取季初自动档」恢复可玩（状态回到季初、面板刷新、自动档不被覆盖） | PASS | btn=true gameOver=null turn=4 stateIsAuto=true title=大朝会 |
| 60 | 无页面脚本错误 | PASS |  |
| 61 | 无控制台报错 | PASS |  |
| 62 | 无本地资源加载失败 | PASS |  |
| 63 | 无 4xx/5xx 响应 | PASS |  |

## 错误收集

- 页面脚本错误：无
- 控制台报错：无
- 本地资源失败：无
- 4xx/5xx：无
- 外部 CDN 失败（仅提示）：无

## 截图

- ![](shots/01-boot-court.png)
- ![](shots/02-settle-blocked.png)
- ![](shots/03-map-qin-selected.png)
- ![](shots/04-court-resolved.png)
- ![](shots/05-state-recruited.png)
- ![](shots/06-reform-policy.png)
- ![](shots/07-settle-preview-s1.png)
- ![](shots/08-report-s1.png)
- ![](shots/08b-fog-report.png)
- ![](shots/09-report-autumn.png)
- ![](shots/10-resumed-after-reload.png)
- ![](shots/11-narrow-state-panel.png)
- ![](shots/12-gameover.png)
- ![](shots/13-loadauto.png)
- ![](shots/14-gameover-recovered.png)
