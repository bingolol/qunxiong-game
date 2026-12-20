# 引擎核心（分册 01）

> 覆盖文件：`日月将沉-ref/game.js`（主线，22,528 行 / 1.75MB）、`日月将沉-ref/index.html`（启动链）
> 上层总报告：`docs/ryjc-ref/00-OVERVIEW.md`
> 证据口径：结论附 `日月将沉-ref/文件:行号`；未能静态确认者标「未验证」。分析均为源码直读，未实机运行。

---

## 1. 子系统职责

`game.js` 是本作的**唯一主逻辑载体**：单文件承载状态构造、季度结算脊柱、经济军事数值、存档、全部 UI 视图（`innerHTML` 字符串模板 + modal）。其余 25 个 `.js` 是**内容包**，以软挂载方式（`typeof xxTick==='function'`）接入主循环，不加载即静默跳过。

- 入口与装配：`index.html:57-83` 手排 27 个 `<script>`，`game.js` 在 `data.js/nanming.js/tianxia.js` 之后、其余内容包之前加载（`index.html:65`）。
- 全局单一状态：`let S = null`（`game.js:3`），由 `newState()` 构造（`game.js:206`）。
- 时间粒度：**一季 = 一回合**，`qName=['春','夏','秋','冬']`（`game.js:213`）。
- 结算脊柱：`window.endSeason`（`game.js:16668`），40+ 节点串行，向同一 `report[]` 文本数组推季报（`game.js:16672`），收支行经 `finIdx` 置顶（`game.js:16673-16674`）。

**加载序（`index.html:57-83`）**：mapdata → mapfuxian → mapborders → map-hit → fuxian → data → nanming → tianxia → **game.js** → armychips → frontier → dufu → warzone → zei → junchen → dialogue → guanzhi → marriage → nmrival → shiguan → haifen → zhishi → mifu → mifu2 → arcs → ad → achievements。

---

## 2. 状态模型

### 2.1 源码片段（`newState` 主体，`game.js:206-220`）

```js
function newState(diff, talents){
  const d = DIFFICULTY[diff];
  if(window.RYJC_ACH) RYJC_ACH.track('ach_start');
  try{ localStorage.removeItem('ryjc_rewind'); }catch(e){}   // v183 回溯档随世而毁
  const s = {
    runId: Date.now().toString(36)+Math.random().toString(36).slice(2,8),  // 一世一籍：防读档反复领奖
    diff, diffName:d.name, disasterRate:d.disaster, enemyRate:d.enemy,
    year:1627, quarter:1, qName:['春','夏','秋','冬'],
    treasury:d.treasury + (talents.some(t=>t.id==='yize')?80:0),
    neichu:60, grain:400, troops:Math.round(FORCES_INIT.ming.reduce((a,m)=>a+m.men,0)),
    people: talents.some(t=>t.id==='renhe')?60:55,
    wenguan:50, eunuch:55, xungui:50, army:55, gentry:50, harem:50, foreign:30, fanbu:45,
    energy:100, age:16,
    talents, wei:'pending', shaanxi:0, intel: talents.some(t=>t.id==='ercong')?45:38,
    courtDone:false, firstCourt:true,
    /* …（后略，见下表）*/
```

### 2.2 完整字段表（`newState` 构造，`game.js:206-324`）

| 组 | 字段 | 类型 | 量纲 / 初值 | 行号 |
|---|---|---|---|---|
| 元 | `runId` | string | 一世一籍指纹（`Date.now().toString(36)+Math.random`） | L211 |
| 难度 | `diff` | string | 难度键 | L212 |
| 难度 | `diffName` / `disasterRate` / `enemyRate` | string / number / number | 名称 / 天灾倍率 / 敌势倍率（取自 `DIFFICULTY[diff]`） | L212 |
| 时间 | `year` / `quarter` / `qName` | number / number / array | 起 1627 / 1–4 / `['春','夏','秋','冬']` | L213 |
| 财政 | `treasury` | number | 太仓公款（万两），受天赋 `yize`/`cang` 加成 | L214 |
| 财政 | `neichu` | number | 内帑（万两），初 60 | L215 |
| 财政 | `grain` | number | 漕粮（万石），初 400 | L215 |
| 财政 | `gold` | number | 宝源局黄金（万两），初 0 | L237 |
| 军事 | `troops` | number | 天下兵马总数（万），由 `FORCES_INIT.ming` 求和 | L215 |
| 民心 | `people` | number | 民心 0–100，初 55（天赋 `renhe` 60） | L216 |
| 民心 | `wenguan` / `eunuch` / `xungui` / `army` / `gentry` / `harem` | number | 文官/宦官/勋贵/军心/士绅/后宫好感，各初 50–55 | L217 |
| 民心 | `foreign` / `fanbu` | number | 四夷/藩部好感，初 30 / 45 | L217 |
| 皇权 | `energy` | number | 精力 0–100，初 100 | L218 |
| 皇权 | `age` | number | 年齿，初 16 | L218 |
| 皇权 | `intel` | number | 厂卫耳目 0–100，初 38（天赋 `ercong` 45） | L219 |
| 皇权 | `authority` | number | 皇权威严 0–100，初 65 | L230 |
| 元游戏 | `talents` | array | 本局天命天赋列表 | L219 |
| 元游戏 | `wei` | string | 阉党案状态，初 `'pending'` | L219 |
| 元游戏 | `shaanxi` | number | 陕乱累积量，初 0 | L219 |
| 朝会 | `courtDone` / `firstCourt` | bool | 本季是否已开大朝会 / 是否首次 | L220 |
| 人事 | `officials` | array | 深拷贝 `OFFICIALS`，困难难度叠加贪墨上浮（`graft×1.25+4`） | L221-226 |
| 人事 | `liubu` / `liubuShi` | object | 六部尚书 / 侍郎：部名→官员 id | L241-242 |
| 人事 | `haremLadies` / `princes` | array | 后宫（深拷贝 `HAREM_LADIES`）/ 皇子 | L243-244 |
| 人事 | `neigeYuan` | array | 内阁群辅，初 `['qianLongxi','liBiao']` | L233 |
| 版图 | `provinces` | object | 深拷贝 `PROV_DATA`（行省动态状态入档） | L227 |
| 版图 | `fuData` / `dominions` | object | 府级数据卡 / 藩属·新附 | L235, L240 |
| 军事 | `forces` | object | 深拷贝 `FORCES_INIT`（ming/qing/rebels…） | L229 |
| 军事 | `arms` | object | `{jia,huo,ma}` 武库（甲仗/火器/战马，单位万）初 24/6/5 | L236 |
| 军事 | `ships` | object | `{sha,fu,pj,jb}` 战船（沙船/福船/炮舰/夹板）初 24/14/0/0 | L238 |
| 军事 | `recruitQueue` / `marchQueue` | array | 征兵在途 / 移防在途队列 | L231-232 |
| 军事 | `garrisons` / `viceroys` | object | 九边军镇 / 总督 | L233 |
| 军事 | `tiqis` / `fogLift` | array / object | 缇骑驻府 / 异国虚实探查 | L234 |
| 军事 | `govGen` / `neiting` | object | 文督 / 内廷诸职 | L235 |
| 军事 | `expedition` / `expedition2` / `wars` | null / null / object | 王师出征（新档必净） | L247 |
| 工程 | `buildQ` | array | 在建工程（≤5 处） | L239 |
| 科技 | `tech` | object | `{points:1, tree:{}}` 单局科技树 | L228 |
| 元游戏 | `stats` | object | `{relief,war,warWin,jinshi,tech,barter,appoint,graft}` 盖棺点统计 | L245 |
| 元游戏 | `log` / `flags` | array / object | 日志 / 旗标（铁人模式置 `{ironman:1}`） | L246 |
| 追加 | `omenCur` | string | 本年景，初 `'han'`（元年北方亢旱） | L292 |
| 追加 | `omenNext` / `omenFore` | string | 来年真实年景 / 入冬预报（70% 命中） | L293-294 |

**开局写入但不属于 `newState` 声明的派生字段**（运行时按需追加，`S.xxx = S.xxx || 默认` 兜底）：`taxRate`（`endSeason` L16738）、`waiqi`（L16692）、`guoben`、`partyHeat`、`policies`（L16872）、`clanBloat`（L17186）、`tire`/`bodyTier`（L17335-17336）、`usedSeasonEv`/`usedMinorEv`/`texiSeen`（L16916, L16927, L16936）、`grandEvent`/`grandCase`、`mapView` 等。

**开局后处理链**（`game.js:249-323`）：认领六部尚/侍郎（正则匹配 `o.pos`，L250-255）→ `seedLocalOfficials(s)` 补地方官（L256）→ 履历起档 `o.cv`（L257）→ 困难/铁案难度落差（民心军心 −10、清军补给支持 +8/+5，L259-266）→ 京师兵仗局预置（L268-271）→ 天赋开局加成硬写（`tlv('cang')` 等，L272-290）→ 年景/渠魁/开局天象随机（L292-308）→ 秘宝阁旧藏启封（`loadMeta`，L310-323）。

**量纲与取整**：`clamp()`（`game.js:338-360`）统一定界——9 维民心四舍五入到 0–100（L339），`treasury` 下界 −200 保留 1 位小数（L340），`grain`/`troops`/`neichu` 均保留 1 位小数。

---

## 3. 季度结算管线

**入口**：`window.endSeason = ()=>{…}`（`game.js:16668`），**闭合**于 `game.js:17452`。

**前置门槛**：`if(!S.courtDone){ tip('尚未举行大朝会，朝政不可废弛。'); return; }`（`game.js:16669`）——**必须先开大朝会才能推进**。随后 `sfx('gengu',0.5)`、`if(S.courtSnap) delete S.courtSnap`（L16670-16671）。

**季报聚合**：`let report=[]`（L16672）；`finIdx=[]` 与 `const fin=s=>{…}`（L16673-16674）把收支行**插到 report 顶部**，末尾以 `finIdx`/`finSet` 分区渲染（L17423, L17443）。

### 3.1 逐节点顺序清单（按实际执行次序编号）

| # | 调用 | 行号 | 调用方式 | 一句话职责 |
|---|---|---|---|---|
| 1 | `nmSeasonTick(report)` | L16675 | `try/catch` + `S.nmMode` 守卫 | 南明残局演进时钟 |
| 2 | `syncLiubu(report)` | L16676 | 直接调用 | 六部阙员 / 认职 |
| 3 | `resolveRecruitQueue(report)` | L16677 | 直接 | 上季征兵本季入伍 |
| 4 | `resolveMarchQueue(report)` | L16678 | 直接 | 移防人马抵达 |
| 5 | `resolveHaremBirths(report)` | L16679 | 直接 | 后宫喜讯入季报 |
| 6 | `resolvePrinceLessons(report)` | L16680 | 直接 | 皇子傅教季课 |
| 7 | `settleHuangdian(report)` | L16681 | 直接 | 皇店内帑三桩生意盈亏 |
| 8 | `settleBuildings(report)` | L16682 | 直接 | 工期推进 + 兵仗局/牧马监/船坞产出 |
| 9 | `heavenSeasonCheck(report)` | L16683 | 直接 | 天象灾异（落到行省） |
| 10 | `maybeGrandEvent(report)` | L16684 | 直接 | 连年大役（黄河/大疫）起报 |
| 11 | `policyFollowup(p)`（对到期 `policyTrack` 逐条） | L16689 | 直接 | 往季政策回奏：臣才忠奸毕露 |
| 12 | `settleGrandEvent(report)` | L16690 | 直接 | 大役遗祸逐季耗 |
| 13 | `mobeiRaidCheck(report)` | L16693 | 直接 | 漠北残部秋掠 |
| 14 | `liaoCounterCheck(report)` | L16694 | 直接 | 辽西反扑（新复府戍薄则虏反噬） |
| 15 | `warzoneTick(report)` | L16695 | **软挂载** | 战争纵深：虏骑入边/流寇窜扰 |
| 16 | `zeiTick(report)` | L16696 | **软挂载** | 流寇雪球 / 后金破绽 / 蒙古墙头草 |
| 17 | `yaliTick(report)` | L16697 | **软挂载** | 压力曲线（皇太极年齿 / 危机连环） |
| 18 | `jcTick(report)` | L16698 | **软挂载** | 君臣博弈：粉饰奏报 / 廷推无人 / 考成殿最 |
| 19 | `zdTick(report)` | L16699 | **软挂载** | 召对践约查期 |
| 20 | `tryTingbian()` | L16700 | **软挂载** | 党争炽则两党当廷互劾 |
| 21 | `gzTick(report)` | L16701 | **软挂载** | 官制包：按察/都指/都察院/三大营季效 |
| 22 | `mrgTick(report)` | L16702 | **软挂载** | 联姻：姻娅渐深、婿藩加贡 |
| 23 | `haifenTick(report)` | L16703 | **软挂载** | 海氛：倭患消长 / 红毛窥海 |
| 24 | `arcTick(report)` | L16704 | **软挂载** | 剧情链链幕启动与持续 |
| 25 | `captiveSeasonCheck(report)` | L16705 | 直接 | 被俘诸将季末了局（骂贼殉国 / 事敌） |
| 26 | `princeSeasonDrift(report)` | L16706 | 直接 | 东宫人望消长 |
| 27 | `settleDominions(report)` | L16707 | 直接 | 新附/藩属岁贡与治乱 |
| 28 | `settleMerit(report)` | L16708 | 直接 | 功勋消长 · 尾大不掉 · 都察院巡按 |
| 29 | `settleNobles(report)` | L16709 | 直接 | 勋臣出镇 / 袭爵 / 守土殉逃 |
| 30 | `settleLocal(report)` | L16710 | 直接 | 土司 / 大族 / 百工 / 军器锈蚀 |
| 31 | `fuSeasonTick(report)` | L16711 | **软挂载** | 府驻军弹压地方 |
| 32 | `garrisonTick(report)` | L16712 | **软挂载** | 九边：镇将弹压 / 整饬营伍 / 缺俸 |
| 33 | `_fiefSeason(report)` | L16713 | **软挂载** | 藩府：怨望上书 / 亲谊自缓 |
| 34 | `zsTick(report)` | L16714 | **软挂载** | 治世包：士绅抗税 / 大顺老营 / 藩属叛离 / 天灾人祸 |
| 35 | `duodiTick(report)` | L16715 | **软挂载** | 夺嫡事件链：派系互讦 / 妖书 / 梃击 |
| 36 | `tiqiTick(report)` | L16716 | **软挂载** | 缇骑驻府：监察 / 细作季效 |
| 37 | `dufuTick(report)` | L16717 | **软挂载** | 督抚：巡抚/文督钱粮弹压 + 府士绅骄横 |
| 38 | `neitingTick(report)` | L16718 | **软挂载** | 内廷：司礼监 / 锦衣卫 / 东厂季效 |
| 39 | `settleFriction(report)` | L16719 | 直接 | 边境摩擦：小警→边衅；烧荒遣使可纾 |
| 40 | `loyTick(report)` | L16720 | 直接 | 忠奸之报：动摇者怠政，怨望者或叛或逃 |
| 41 | `worksTick(report)` | L16721 | 直接 | 大工程既成之效（漕运/治黄/边墙） |
| 42 | `zhaoyuTick(report)` | L16722 | 直接 | 诏狱：久系瘴疠 / 派系衔恨 |
| 43 | `_calcSeasonIncome()` | L16726 | 直接 | 田赋正额（省税基×税档×贪墨×士绅×忠诚×难度） |
| 44 | `_seasonPay()` | L16732 | 直接 | 季度支出（九边军费/文武俸/宗禄/宫廷/杂项） |
| 45 | `avgGraft()` / `_liubuBest('户')` | L16729, L16772 | 直接 | 贪墨均值 / 户部尚书进言税则 |
| 46 | `_buffK()` / `hasTech(...)`（新政永久化岁利段） | L16804, L16808-16831 | 直接 | 新政/互市逐季余泽 |
| 47 | `settleChangwei(report)` | L16882 | 直接 | 厂卫震慑 · 贪墨消长 · 忠心伤威 |
| 48 | `settleLiubu(report)` | L16883 | 直接 | 六部考成：阙员荒废 · 堂官才效 |
| 49 | `settleFuOff(report)` | L16884 | 直接 | 府官：知府贤否见于郡县治乱 |
| 50 | `officialsExpSeason(report)` | L16885 | 直接 | 官员 2.0：在任积历练 · 四品以下考满自迁 |
| 51 | `settleWujun(report)` | L16887 | 直接 | 五府署理军心 / 亲军宿卫皇威 |
| 52 | `settleParty(report)` | L16888 | 直接 | 党争：门户消长 · 烈度遗祸 |
| 53 | `settleDominance(report)` | L16889 | 直接 | 独大反噬：三级遗祸 |
| 54 | `settleGuoben(report)` | L16890 | 直接 | 国本：党争之账季季清算 |
| 55 | `_fanpuTick(report)` | L16891 | 直接 | 抄家余波：其党衔恨，交章反扑 |
| 56 | `settleMinistryPolicies(report)` | L16911 | 直接 | 六部部务：政策逐季见效 |
| 57 | `applyEffect(eff,true)`（季事 / 闾巷杂报） | L16924, L16932 | 直接 | 应用季事/杂报效果 |
| 58 | `updateForces(report)` | L17294 | 直接 | 兵力/补给/E 更新 |
| 59 | `settleTrade(report)` | L17295 | 直接 | 互市/贸易结算 |
| 60 | `driftAuthority(report)` | L17317 | 直接 | 皇威漂移 |
| 61 | `factionPower()`（派系怨望） | L17322 | 直接 | 派系力量分布 |
| 62 | `huangmingTick(report)` | L17411 | 直接 | 皇命：验旧命、悬新命 |
| 63 | `newYearHooks(report)`（`quarter===1`） | L17409 | 条件直接 | 新正：行年景、史实皇子降生 |
| 64 | `yearForecast(report)`（`quarter===4`） | L17410 | 条件直接 | 入冬：钦天监预报来年 |
| 65 | `shengxinLine()` | L17446 | 直接 | 季末圣心旁白 |
| 66 | `clamp()` / `save(true)` | L17412 | 直接 | 定界 + 季末强制落盘 |

> 表中 66 项为 `endSeason` 内**可静态确认的调用**；其中 #15–24、#31–38 共 18 项为 `typeof xxTick==='function'` 软挂载。此外函数体内还夹有大量**内联数值段**（税档五档季效 L16737-16770、漕粮折算 L16777-16802、新政永久化 L16813-16832、陈粮腐耗 L16833-16844、外戚/人口消长 L17017-17053、入塞预警与会战 L17088-17161、流寇攻围 L17187-17210、难档三劫 L17211-17288、好感漂移 L17296-17316、龙体/死亡判定 L17334-17395、精力回血 L17396-17402），它们不是独立函数而是脊柱内联逻辑。

### 3.2 管线尾部与出线

- **落盘与回溯**：季末 `clamp(); save(true);`（L17412），并把季初状态存 `ryjc_rewind` 供「观片花回溯」（L17415）。
- **表账找平**：`_mend()` 把考成罚没/军赏等季内收支差额折入「杂项」，使「净额+结存」自洽（L17426-17441）。
- **出线两张门**：`modal('季末结算…')` 展示总览（L17445-17451）→ 玩家点「知道了」触发 `seasonReportDone()`（L17455）→ `closeModal(); showMain();` 后转 `checkStory()` 或 `afterSeason()`（L17456-17467）。若 `afterSeason` 抛错，战报链在岗则 `warChainRescue()` 收束续走（L17465-17466）——**防止大军悬于塞外**。
- **死亡短路**：`dead` 为真则 `showGameOver(deadWhy, deadEid); return;`（L17413）。

---

## 4. 存档与随机数

### 4.1 存档键族（`game.js:443-455`）

| 键 | 常量 | 用途 |
|---|---|---|
| `ryjc_save` | `SAVE_MAIN`（L443） | 崇祯朝主档 |
| `ryjc_save_bak` / `ryjc_save_bak2` | `SAVE_BACKUP`（L444）/ `SAVE_BAK2`（L514） | 主备 / 前备（双备份） |
| `ryjc_slot_1..3` | `SAVE_SLOTS`（L445） | 手动槽 |
| `ryjc_nm_save(_bak/_bak2)` | `NM_SAVE_MAIN` 等（L447-449） | **南明残局独立键族，与正式版互不覆盖** |
| `ryjc_hist` / `ryjc_hist_ls` | —（L542/L550） | 季季留影（镜像 16 季 / 本地 4 季） |
| `ryjc_rewind` | —（L209/L17415） | 结局回溯档（新世即毁） |

### 4.2 读 / 写核心

- `_saveRaw(key,obj)`（`game.js:479`）：`JSON.stringify` → localStorage；限额满则先舍 `ryjc_hist_ls` 再试（L484），并镜像到 TapTap 用户目录文件（`_fileMirror`，L486）。
- `_saveRawStr(key,str)`（L516）：同上但直传字符串，供「主档退备」轮换用。
- `_loadRaw(key)`（L491）：**双轨比新**——本地 `localStorage` 与文件镜像两轨各解析，`bad()` 校验（`year∈(1600,1700)` 且 `officials` 为数组），取 `savedAt` 较新者（L492-497）。
- `save()`（L570）：`force` 为假则 0.4 秒合笔落盘（L575-580）；强制落盘时日志截断至 200 条（L583）、写 `savedAt`（L584）、**换季把上一笔主档退为备份** `_rotateBackups`（L587）、`_histPush` 季季留影（L592-594）、`_cloudMaybeAuto()` 静默云同步（L595）。`pagehide`/`visibilitychange` 兜底落盘（L598-599）。
- `loadSave(nm)`（L604）：逐级回退 主档 → 近备 `_bak` → 前备 `_bak2` → 手动槽 → **季季留影最新残影**（L608-620）。

### 4.3 云存档（TapTap 小游戏）

- 键名 `CLOUD_NAME='ryjc_auto'`、`CLOUD_NAME_B='ryjc_auto_b'`（`game.js:992`）——**双槽轮换（只添不减）**：`cloudUpload(manual)`（L1008）在 ≤2 槽时顶替**较旧一档**或补第二槽（L1021-1031），保证新档永存、云档不一朝尽没。
- 频控：手动上传每分钟 1 次（L1011）；`_cloudMaybeAuto()`（L1035）以 `year*4+quarter` 为键，**一季至多自动同步一回**。
- 回取：`_cloudFetch(item)`（L1040）下载后校验 `year/officials`，写回本地主/备档（L1050）再 `continueGame(true)`。
- 能力探测：`_cloudOK()` 要求 `tap.getCloudSaveManager && getFileSystemManager && env.USER_DATA_PATH`（L994），宿主无 `tap`（浏览器/沙盒）则全程静默。

### 4.4 版本迁移——**逐版内联兼容，无集中式 SCHEMA**

grep `migrate|SCHEMA|oldSave|compat|schemaVersion|saveVer`（全仓）仅命中 18 处，**未见版本号驱动的集中迁移表**，全部是**按字段是否存在**的内联补丁：

- `migrateTech()`（`game.js:1270`）：旧档线性 `tech.tree` 数字 → 按级补 `S.tech.picks[b][lv]=[0,1]`；幂等（`if(S.tech.picks) return;`）。
- `_migrateForceKinds()`（L7301）：旧档补兵种 `kind`（关宁/三边→骑、东江/水营→水师，余步军），补 `cavType`、驻地、违禁名号清刷；在 `_mingMenByKind()` 等多处反复调用（L7321 等）。
- `migrateDominions()`（L4867）：由旧旗标（`liaoRetaken`/`chahar`/`koreaFreed`…）补建藩属、回填人口。
- **读档总迁移块**在 `window._continueGameInner`（`game.js:20603`）内内联展开：钱龙锡 id 更名（L20614）、`merit`/`taxRate`/`gold`/`baigong`/`armsQ` 补零（L20615-20621）、新增官员补入（L20625-20628）、台湾府并籍（L20642-20645）、内廷外任残留清理（L20646-20666）、`runId` 补籍（L20667-20670）、`provinces` 补建（L20671）、九边/缇骑/督抚字段补建（L20680-20682）、南明旧档补归属（L20684-20705）、`migrateTech`+`_migrateForceKinds`+`migrateDominions` 串联（L20707-20738）、出征断链自愈（L20742-20747）。
- 兼容代码散落多处（如 `_continueGameInner` 内 `// 存档兼容：…` 注释，L20613/L20615/L20617…），**判断依据一律是字段缺失，而不是 schemaVersion**。

→ **结论**：本作是**无版本号的逐版内联兼容**；无 `schemaVersion`、无迁移函数表、无迁移日志。旧档任意早版本均靠「缺则补、有则留」的幂等补丁收敛。

### 4.5 随机数——全裸掷，无种子/无状态序列化

- grep `Math.random`：**`game.js` 529 处、全仓 779 处（18 个文件）**（工具 count 模式统计）。
- **无确定性种子**：全用原生 `Math.random()`，无 `seed` / `mulberry` / `xorshift`；`state` 中亦无 RNG 序列化字段。开局官员生成、年景、渠魁、天象、季事抽签（L16918-16920）、灾异（L16970）、入塞（L17142）均裸掷。
- 后果：**同档同决策不可复现，无回放确定性**。唯一与「世」绑定的是 `runId`（L211）——它用 `Math.random` 生成但仅用于**防读档反复领奖**，不参与玩法结算。

---

## 5. 渲染与启动链

### 5.1 渲染架构——`innerHTML` 字符串模板 + 全量重绘

- **主界面全量重绘**：`app.innerHTML = \`<div class="main">…\``（`showMain` 内，`game.js:2874`），顶栏/地图/侧栏整体替换；仅地图做了 `mapSig()` 签名复用（`game.js:2872-2873`、L2907）。
- **弹窗全量注入**：`modal()` 以 `innerHTML` 注入（`game.js:1327-1330`，参考 `00-OVERVIEW.md` §4.1）；`uiConfirm`（L1279）、`tip`（L1273）同源。
- grep `innerHTML`：`game.js` 41 处（count 模式）。**无虚拟 DOM、无增量补丁**；与群雄「工厂视图 + 局部更新」哲学不同。
- **辅助**：`fmtN`/`fmt` 格式化、`ico()` 内联 SVG 图标、`esc()` 转义（L1272）。

### 5.2 主要视图函数清单（render/show/open/*Tick）

`game.js` 内以 `function` 或 `window.` 暴露的视图入口（grep `^(window\.)?(function )?(render|show|open)`，共 100+ 命中），主要分族：

- **启动/标题**：`startIntro`(L1674)、`showTitle`(L1559)、`showDifficulty`(L1691)、`showTalentRoll`(L1723)、`renderTalent`(L1812)、`showWeiCase`(L1834)、`showMain`(L2853)。
- **财政经济**：`openTreasury`(L8149)、`openBarter`(L5748)、`showBarterBatch`(L5875)、`showTrade`(L5956)、`openHuangdian`(L21182)、`showFumin`(L3310)、`showRelief`(L3604)、`showHuan…`。
- **军事**：`showForces`(L6062)、`showWujun`(L6296)、`showForcePay`(L6691)、`showForceFeed`(L6686)、`showForceDisbandPick`(L6817)、`showProvRecruit`(L7593)、`showProvRecruitScale`(L7650)、`showTroopMove`(L4222)、`showMarchDest`(L4263)、`showWar`(L10599)、`showGeneralPick`(L5323)、`showArsenal`(L21966)、`showEquipAdj`(L21919)、`openFangxian`(L13492)。
- **朝政人物**：`openCourt`(L8632)、`showLiubu`(L15318)、`showChangwei`(L9449)、`showFuOffList`(L10114)、`openOfficials`(L13587)、`openOfficial`(L15466)、`showQueyuan`(L13755)、`showChaoban`(L13794)、`showNeige`(L14599)、`showParty`(L14754)、`showDiaodu`(L14194)、`showZhenbie`(L14354)、`showChuzhi`(L14527)、`showZheng`(L18767)、`showErchen`(L18968)、`showFiefs`(L14421)、`showClan`(L3549)、`showHarem`(L12005)、`openDonggong`(L21465)。
- **案件/事件**：`openGrandEvent`(L11520)、`openGrandCase`(L15094)、`openBattleEmbed`(L12378)、`showWinMemorial`(L12853)、`showWarVictoryMemorial`(L13288)、`showZhonglie`(L12821)。
- **工程/科技/地图**：`showBuild`(L21773)、`showWorks`(L22133)、`showDomBuild`(L5133)、`showDomRecruit`(L5307)、`showTech`(L20275)、`showTree`(L20186)、`showHuishi`(L4376)、`showPingpan`(L3748)、`showJingcha`(L17479)、`showWaicha`(L17513)、`showKeju`(L17548)、`showWuju`(L17719)。
- **终局**：`showAbdicate`(L19684)、`showAbdicateEnd`(L19747)、`showGameOver`(L19991)、`showFigures`(L20107)、`showEndings`(L20165)、`showVictory`(L18009)。
- **南明**：`showNmWar`(L18991)、`showNmProvRevenue`(L19490)。

（部分 `show*` 为 modal 内子视图，同一列表按 grep 命中直录，未逐一判别是否顶层入口——见 §8 未验证项。）

### 5.3 启动链（`index.html` + `game.js`）

**`index.html` 四重兜底**：

1. **载入画面**：`#ryjc-boot-splash`（`index.html:16-19`），`game.js` 就绪后由 `__ryjcSplashOff()` 撤下（L23）。
2. **`error` 监听**：未启动（`!__ryjcBooted`）则弹「浏览器内核过旧/网络不畅」人话页（L24-33）。
3. **`unhandledrejection` 监听**：Promise 未捕获同样弹错页（L34-43）。
4. **9 秒超时看门狗**：`setTimeout(…, 9000)`，若 `#app` 仍无子节点则弹「载入超时」页（L44-55）；若 `#app` 已有子节点则视为成功、置 `__ryjcBooted=true` 并撤载入画面（L46-47）。

**触诊台（`index.html:109-129`）**：版本号 `buildTag` 2 秒内连点 5 下，弹出「触诊台」——显示 build、`startIntro` 活性（`活/死`）、UA 缩写、`tap` 云端能力探测、`_bootErrs` 启动报错、`_dbgTouchLog` 触摸日志。`_bootErrs` 由页内 `error`/`unhandledrejection` 累积到 `localStorage['ryjc_boot_errs']`（L92-108）。

**`window.__ryjcBooted` 机制**：`index.html` 初始置 `false`（L22）；`game.js` **文件末尾**（`game.js:22077`）置 `window.__ryjcBooted=true;` 并调用 `__ryjcSplashOff()`（L22078）——**该赋值位于 22,528 行文件的最末段，意味着只有在整个 `game.js` 解析执行成功后才撤销兜底**。这与工作区用户规则「语法错误使脚本静默死亡」高度契合：`game.js` 若语法错误，则末尾标记不执行，`index.html` 的 error/9 秒看门狗即接手报障。

**业务启动链**：

```
game.js 末尾 → showTitle()（L20846）
  ├─ 兜底：_fmHydrate(...)→ 若在标题页则 showTitle()（L20845）
  └─ continueGame → _continueGameInner（L20603，旧档迁移）→ showMain()（L20823）

startIntro()（L1674）→ introNext 逐页 → showDifficulty()（L1691）
  → chooseDiff（L1705）→ newState() → showWeiCase()（L1712/L1835）→ showMain()（L2853）
```

`showMain()`（`game.js:2853`）收口：`document.body` 去 `on-title`、`fitOrient()`、府级战线物化 `fuOwnInit()`（L2856）、v243 名臣生年钉正（L2857-2866）、`clamp(); save();`（L2869），再全量重绘主界面（L2874）。

---

## 6. 软挂载机制

**准入守卫 = 纯 `typeof` 判断，无版本号 / 无依赖声明**。

- `endSeason` 内 18 个软挂载点（§3.1 #15–24、#31–38）写法统一：`if(typeof zsTick==='function') zsTick(report);`（如 `game.js:16714`）。**模块文件未加载即静默跳过，主循环零硬依赖**。
- 同款判断亦用于子调用（非 tick）：`typeof warChainRescue`（L17466）、`typeof _wzFlipFu`（L17119）、`typeof rollOmenKey`（L293）、`typeof FRONTIER_TOWNS`（L17085）、`typeof NM_GRAND_CASES`（L16894）等。
- **对照：定义在 `game.js` 自身的结算函数（`syncLiubu`/`settleHuangdian`/`settleMerit`/`loyTick`…）为直接调用**，不做 `typeof` 守卫——它们被视为主文件不可分割的一部分。
- **无准入校验扩展**：未发现针对软挂载模块的版本号比对、最小 build 要求、依赖注入或加载顺序断言。若干处仅用 `try/catch` 包裹（如 `nmSeasonTick` L16675、`fuOwnInit` L2856），以防抛错中断脊柱。
- 唯一「依赖顺序」痕迹是个别注释（如 `_continueGameInner` 中「须在 migrateDominions 之前」L20731），**属隐式约定而非代码守卫**。

---

## 7. 对《群雄》的参考点

| 维度 | 日月将沉做法（证据） | 对《群雄》的建议 |
|---|---|---|
| 季报聚合 | 40+ 系统推同一 `report[]`，收支行 `finIdx` 置顶（`game.js:16672-16674`、`17423-17443`） | **直接借鉴**：`qx-settle` 可统一「季报文本数组 + 收支置顶 + 表账找平（`_mend` L17426）」的可读性方案 |
| 回合门槛 | `endSeason` 首行强制 `S.courtDone`（L16669） | 同款「朝议前置」已被实战验证，可作为群雄回合推进的节奏锚 |
| 表账找平 | 差额折入「杂项」使「净额+结存」自洽（L17426-17441） | 群雄若做收支面板，可移植「净额与结存强制自洽」的找平口径 |
| 存档健壮性 | 双备份 + 手动槽 + 季季留影 16/4 级逐层回退（L604-620）+ 云双槽轮换（L992-1034） | 群雄 save 模块可参考「逐级回退」与「换季把主档退备」的轮换策略 |
| 启动兜底 | error/unhandledrejection/9 秒超时 + 触诊台（`index.html:24-55,109-129`）+ 末尾置 `__ryjcBooted`（`game.js:22077`） | **强烈借鉴**：与工作区规则「语法错误静默死亡先查 Sources」互补，可给群雄入口加「执行成功才撤兜底」看门狗 |
| 旧档迁移 | 无 schemaVersion，逐版「缺则补」幂等内联（L20603+） | 群雄有明确存档 schema，**应保持版本化迁移**，勿退化为隐式内联 |
| RNG | 529 处裸 `Math.random`，无种子（§4.5） | 群雄 `state.rngState` 确定性**更优，保持**,勿学裸掷 |
| 软挂载 | 纯 `typeof` 守卫，无版本/依赖校验（§6） | 群雄「9 模块显式装配」更稳，**不必学**；但可借鉴「模块未加载静默跳过」的容错边界 |

---

## 8. 未验证项

1. **`Math.random` 计数口径**：`game.js` 529、全仓 779 为 Grep **count 模式**统计值；未区分「匹配行数」与「出现次数」，若某行含多个 `Math.random` 则会低估。结论「无种子/无 RNG 序列化」为源码直读确认，与计数精度无关。
2. **视图函数清单完整性**：§5.2 按 grep 命中直录，未逐一打开确认每个 `show*` 是否顶层入口 / 是否为 modal 内子视图；函数总数（100+）为命中数，非去重后的「用户可见视图」数。
3. **软挂载模块与加载包的映射**：§3.1 未逐个把 `zsTick`/`duodiTick`/`gcTick` 等反查到具体的 `.js` 文件（`zhishi.js`/`arcs.js` 等），该映射留待 05/06 分册。
4. **`startIntro` 的触发方**：`game.js` 末尾直接调用 `showTitle()`（L20846），`startIntro` 由标题页按钮触发；标题页→`startIntro` 的具体 onclick 绑定行号未逐条核（`showTitle` 定义在 L1559，本次未通读其 body）。
5. **实机行为**：全部结论为静态源码阅读，未在真实浏览器/TapTap 容器运行验证；云端 `tap.*` 与文件镜像 `_fileMirror` 的实际写盘行为**未验证**。
6. **`save()` 与 `_saveRawStr` 的路径差异**：季末走 `_saveRawStr(_kMain())`（L589），而 `_saveRaw` 用于备份；两者对 `_fileMirror` 写入的合并时机（`_fmWrite` 延时合笔）未展开调试。
