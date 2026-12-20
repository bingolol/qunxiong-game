# 数据建模（分册 06）

> 覆盖文件：`日月将沉-ref/data.js`（3411 行 / 366KB）、`日月将沉-ref/nanming.js`（1062 行 / 124KB）、`日月将沉-ref/zhishi.js`（782 行 / 45KB）。
> 涉及关联：`mapdata.js`（PROV_DATA 所在地）、`game.js`（消费方）。
> 上层总报告：`docs/ryjc-ref/00-OVERVIEW.md`（§7 为本分册的任务来源）。
> 证据口径：条目数均为 **node vm 沙箱实点**（2026-10-20 执行：载入源码后取 `.length` / `Object.keys().length`；IIFE 内部不可导出的表用分段行计数，口径随注）；结论附 `文件:行号`；代表条目贴源码。

---

## 1. 子系统职责

| 文件 | 加载序（index.html:57-83） | 职责 | 纯度 |
|---|---|---|---|
| `data.js` | 第 6 位（mapdata → mapfuxian → mapborders → map-hit → fuxian → **data**） | 崇祯本纪剧本的**全部静态内容**：人物、兵马、省份数值、事件池、科技树、结局等 55 个顶层 `const` | 基本纯数据（唯三例外见 §6） |
| `nanming.js` | 第 7 位（data 之后） | 南明残局剧本的**平行全套内容**：`NM_` 前缀 15 表，与主剧本完全隔离 | 纯数据（`.push` 扩充同 data.js） |
| `zhishi.js` | 第 21 位（game.js 之后、mifu 之前） | v228 治世包：六大方向的**运行时系统**（tick + 弹窗 + 数值伸缩） | 数据+逻辑混装（IIFE） |

关键事实：**省份底版 `PROV_DATA` 不在 data.js，而在 `mapdata.js:65`**（超长单行）；邻接表 `PROV_ADJ` 更是搬进了 `game.js:3929`。数据层的物理切分是「内容=data.js、地理=mapdata.js、邻接=game.js」三处分散。

---

## 2. data.js 顶层表清单（含实点条目数）

文件头注释：`/* ========== 《日月将沉：崇祯元年》数据层 ========== */`（data.js:1）。grep `^const [A-Z_]+ =` 命中 55 处，全部经 node 沙箱实点：

### 2.1 人物类

| 表 | 行号 | 条目数 | 单条字段（实测并集） |
|---|---|---|---|
| `OFFICIALS` | L29 | **76** | `id/name/pos/faction/persona/ability/loyalty/graft/bio`（+`born` 仅 6 人） |
| `HIST_FIGURES` | L2317 | **27** | `id/name/years/tag/title/inGame/bio`（名臣图鉴，`inGame` 映射到可玩官员 id） |
| `PRINCES` | L2376 | **16** | `id/name/years/fate/title/bio`（**宗藩诸王传**：弘光/绍武/鲁王/周王/楚王…，非开局皇子） |
| `GENERALS` | L1782 | **67** | 纯名字符串数组（崇祯朝武将名池，跨多行） |
| `GENERALS_NM` | L1787 | **16** | 名字数组（南明诸将，「残局方登场」，data.js:1786 注释） |
| `QING_GENS` | L1791 | **8** | `name/ab/note`（虏营汉将池，v160 俘虏劝降用） |
| `KEJU_ROSTER` | L2612 | **60**（6 科 × 10 人：1628/1631/1634/1637/1640/1643） | `n/ab/f/t`（部分含 `g` 贪墨、`l` 忠诚、`b` 生年） |
| `KEJU_YIXIAN` | L2687 | **12** | `n/ab/f/t/b`（部分 `l`）——遗贤名士池（黄宗羲/顾炎武/王夫之等，data.js:2688-2700） |
| `KEJU_YIZHU` | L3136 | **3** | 同上结构（科举遗珠） |
| `KEJU_WU_FIRST` | L2734 | **3** | `n/ab/t`（武举一甲） |
| `KEJU_WU_YIZHU` | L2739 | **1** | `n/ab/t` |
| `KEJU_WU_POOL` | L2740 | **31** | `n/ab/t`（部分 `g`/`l`） |
| `PRINCE_HIST` | L3125 | **3** | 皇子历史原型 |
| `PRINCE_PERSONA` | L3133 | **4** | `['仁厚','英武','聪慧','平庸']` |

### 2.2 事件类

| 表 | 行号 | 条目数 | 单条字段（实测并集） |
|---|---|---|---|
| `MEMORIALS` | L443 | **151** | `id/from/title/text/choices[{t,hint,effect,loy?,fn?}]/if`；含 L2426 起「中后期朝会议题」等文件内 `.push` 扩充 |
| `SEASON_EVENTS` | L1147 | **55** | 季抽事件 |
| `MINOR_EVENTS` | L1209 | **41** | 小事件 |
| `URGENTS` | L1311 | **13** | `from/title/text/choices/urgent/if/pool` |
| `STORY_EVENTS` | L1945 | **32** | `id/y/q/title/from/if/text/choices/flags`（史实剧情，如「大凌河急报」y:1631 q:3） |
| `COURT_STORMS` | L188 | **23** | `id/title/text/choices/once/who/if`（朝堂风波） |
| `FIRST_COURT` | L1290 | **3** | 登基首政六部轮奏（京察/太仓/逆案） |
| `ZHISHI_EVENTS` | L394 | **4** | 治世危机（V44）：残清扰边/勋贵坐大/开海与士绅之争/黄河再决口 |
| `HAREM_EVENTS` | L355 | **6** | 后宫事件 |
| `HEAVEN_BAD` | L2822 | **9** | 天象凶 |
| `HEAVEN_REGIONAL` | L2864 | **5** | 地方灾异 |
| `HEAVEN_GOOD` | L2911 | **4** | 天象吉 |
| `HEAVEN_MODAL` | L2924 | **5** | 特殊天象 |
| `YEAR_OMENS` | L2813 | **5** keys | 年景 `han/feng/ping/xiong/daxiong` |

### 2.3 军政地理类

| 表 | 行号 | 条目数 | 说明 |
|---|---|---|---|
| `FORCES_INIT` | L1422 | 3 keys | 天下兵马（详 §3.4） |
| `WAR_TARGETS` | L1475 | **32** | 征伐目标（初始 5 + L1513 `.push` 四裔战役 27）；字段 `id/name/foe/need/desc/stages/enemy/onWinStage/onFinal/nanming/sea/storm/finalFx` |
| `WAR_STAGE_FU` | L1570 | 11 keys | 各战役的战区府（liao/jianzhou/korea/chahar/nihon…） |
| `PUNISH_WARS` | L1585 | 19 keys | 四裔征伐（土默特部…奥斯曼） |
| `FRONTIER_TOWNS` | L3383 | **9** | 九边重镇 `id/name/seat/provs/war/needLao?/desc` |
| `FRONTIER_VICEROYS` | L3403 | **2** | 三边/蓟辽总督 `id/name/towns/desc` |
| `FRONTIER_PAY` | L3410 | 5 keys | 缺俸 `{zb:2,fb:1,nc:1,bd:1,du:3}`（万/季） |
| `TRADE_ROUTES` | L1444 | **13** | 市舶航线 `id/name/goods/need/base/desc/cond?` |
| `DIPLO_ACTS` | L1618 | **12** | 外交动作 |
| `JISI_STAGES` | L1671 | 5 keys | 祭祀阶段 `alarm/man/jian/zud/after` |
| `WAR_EULOGY` | L2777 | 29 keys | 战役凯歌文本 |
| `REGIONS` | L1256 | **15** | 舆图势力（大明/后金/蒙古/朝鲜…泰西诸国）`id/name/cls/desc/layers` |

### 2.4 元游戏与杂项

| 表 | 行号 | 条目数 | 说明 |
|---|---|---|---|
| `TALENTS` | L2 | **13** | 开局天赋（天 1 + 地 3 + 玄 5 + 黄 4，weight 总 100） |
| `GRADE_NAME` | L18 | 4 keys | 天/地/玄/黄 |
| `DIFFICULTY` | L20 | 4 keys | `easy/normal/hard/iron`（太平天子/中兴之主/日月将沉/铁案），含 `treasury/disaster/enemy/graftK/ironman` 数值 |
| `TALENT_TREE` | L1704 | 8 分支 × 5 级 | 跨局元进度（帝本/太仓/五军/耳目…），每级 `{cost,name,desc}` |
| `TECH_TREE` | L1806 | 6 分支共 **90** 项 | 单局格致（神机/富民/…），`TECH_INDEX`（L1940）实点 90 keys |
| `TECH_INDEX` | L1940 | 90 keys | **文件内唯一构建逻辑**：一行 `Object.entries(TECH_TREE).forEach(...)` 生成 id→[分支,级,序] 索引 |
| `ENDINGS` | L2278 | **40** | `id/name/verse/hint`（民变燎原/甲申国殇/日月重光…） |
| `TEXI_NEWS` | L1764 | **14** | 泰西闻见 |
| `FOREIGN_POP` | L2414 | 31 keys | 四裔人口（万人）：`'后金':80,'日本':2000,'莫卧儿':10000…` |
| `TREASURY_TABLE` | L1415 | 2 keys | 开局财政 `income` 4 行 / `expense` 5 行 |
| `HAREM_LADIES` | L338 | **6** | 后宫妃嫔 |
| `HAREM_NAME_POOL` | L348 | **12** | 妃嫔名池 |
| `WEI_REPORTS` | L423 | **4** | 魏忠贤案四派系汇报 |
| `WEI_CHOICES` | L430 | **3** | 魏案三选（kill/press/keep） |

**注意**：`WAR_AT`（四战区地图落点）在 `game.js:10827`、`PROV_LABELS`/`PROV_DATA` 在 `mapdata.js:61/65`——均不在 data.js。

---

## 3. 官员/省份/势力建模

### 3.1 官员（OFFICIALS，76 员）

字段注释即设计文档（data.js:27-28）：

```js
/* 官员：persona=死节型martyr / 能臣型able / 文官型scholar / 宦官eunuch
   loyalty 忠诚, ability 能力, faction 派系 */
const OFFICIALS = [
  {id:'sun', name:'孙承宗', pos:'原辽东督师（在籍）', faction:'东林', persona:'martyr', ability:90, loyalty:85, graft:8,
   bio:'孙承宗，字稚绳，号恺阳，北直高阳人。生于嘉靖四十二年（1563），万历三十二年进士第二。天启朝官至兵部尚书、东阁大学士，自请督师蓟辽，筑宁远、锦州防线……十一年，清军破高阳，承宗率家人登陴拒守，城陷，望阙叩头自缢，子六人、孙十一人暨阖门百余口皆殉，年七十六。'},
```
（data.js:29-31，bio 有删节）

- **能力三围值域**（node 实点）：`ability[45..90]`、`loyalty[25..95]`、`graft[2..80]`。
- **faction 取值域 8 种**：`东林 / 中立 / 东林·外围 / 浙党 / 军门 / 宦官 / 阉余 / 勋贵`。
- **persona 4 型**：`martyr / able / scholar / eunuch`。
- **生年**：结构化 `born` 字段仅 6 人（曹文诏 1583 / 韩爌 1566 / 熊文灿 1575 / 朱大典 1581 / 曹变蛟 1609 / 瞿式耜 1590，node 实点）；其余人生卒**埋在 bio 文本里**（「生于万历十二年（1584）」），史限执行时由 `HIST_DEATH.b` 兜底（见 §3.2）。
- **静态表无 `post/postRole/pin/exp/cv`**（node 字段并集证实）——这些是 game.js 开局生成的运行时字段（`officials: OFFICIALS.map(...)`，game.js:221），存档时 bio 反向瘦身（game.js:882）。

### 3.2 史实大限（HIST_DEATH，27 人）

```js
const HIST_DEATH = [
 {n:'徐光启',y:1633,b:1562,c:'病故',note:'卒于位——农政历算，身后无人继之'},
 {n:'孙承宗',y:1638,b:1563,c:'殉国',foe:'qing',note:'高阳城破，阖门殉国'},
 {n:'孙传庭',y:1643,b:1593,c:'殉国',foe:'kou',note:'潼关败殁——传庭死，而明亡矣'},
 ...
```
（data.js:2703-2713，v243 A4 注释见 L2701-2702）

- 字段：`n/y/b/c/foe?/note`；`c` 取值 4 种（node 实点）：`病故 / 殉国 / 暴亡 / 伏诛`；`foe`：`qing`（清）/`kou`（流寇）。
- **同名闸**是这套数据的精髓（game.js:89-98）：

```js
function _histDeathOf(o){
  if(!o || typeof HIST_DEATH==='undefined') return null;
  const h = HIST_DEATH.find(x=>x.n===o.name); if(!h) return null;
  if(!o.born && h.b) o.born = h.b;                      // 名臣生年无档者，依史载钉其春秋
  if(o.born && (h.y - o.born) < 30) return null;        // 卒年-生年<30 → 必非其人，史限不施
  return h;
}
```
（game.js:92-98；注释 L89-91 记载「ddj『官员年齿29，桑榆榜却标大限约1633年』之案」）

- 消费点：季初病故结算 game.js:13694、官员面板 game.js:15569/15584、**大限前一年太医密奏预警** game.js:20926-20931（`_diming` 驻颜延寿、`_chimu` 赐药改命可推迟 y）。

### 3.3 省份（PROV_DATA，18 省份，在 mapdata.js:65）

单行超长对象，键为省名，字段实测（以陕西/辽东为例）：

```js
"陕西": {"pop": "1000万", "morale": 38, "unrest": 93, "fort": 7,
  "disaster": "旱灾", "disasterLv": "严重", "tax": "95万石",
  "troops": "三边秦军 6万", "desc": "西北重镇……连年大旱，民变一触即发。……"},
"辽东": {"pop": "80万", "morale": 45, "unrest": 55, "fort": 8, "tax": "薄",
  "troops": "光复后方可编伍", "desc": "……", "offmap": false, "lostAtStart": true},
```
（mapdata.js:65，节选）

| 字段 | 类型/值域 | 备注 |
|---|---|---|
| `pop` | 中文字符串 `"1200万"` | 展示优先，数值化在运行时（如 `popN` 由 zhishi.js L286 写入） |
| `morale` | 数值 38-72 | 民心 |
| `unrest` | 数值 18-93（陕西 93 最高） | 民变 |
| `fort` | 数值 2-9 | 城防 |
| `disaster` / `disasterLv` | `null` 或 `"旱灾"`/`"严重"` | 仅陕西开局带灾 |
| `tax` | 字符串 `"85万石"` / `"薄"` / `"属广东计"` / `"无"` | 税基（game.js:3545 `parseFloat((PROV_DATA[name]||{}).tax)` 运行时解析） |
| `troops` | 字符串 `"京营三大营 10万（缺额过半）"` | 驻军额（game.js:4186 `_parseProvTroopChunks` 解析） |
| `offmap` | 布尔 | 台湾府 `true`：不入版图实控 |
| `lostAtStart` | 布尔 | 辽东 `true`：开局属后金失地（game.js:4052 `lostAtStart && !flags.liaoRetaken` 则非明土） |
| `parent` | 省名 | 琼州 `"广东"`：治权归广东，图上单列可点 |

- 18 keys：两京十三省 + `辽东` + `台湾府` + `琼州`（node 实点）。
- **相邻关系不在数据文件**：`PROV_ADJ` 在 `game.js:3929-3949`，18 省邻接表（如 `'河南':['京师(北直隶)','山东','山西','陕西','南直隶','湖广']`，L3934）。消费见 `routForcesFrom`（省陷军溃退邻省，game.js:3952-3977）、zei.js:197/255/609 等。
- **地图锚点**：`PROV_LABELS` 16 省名 `[x,y]`（mapdata.js:61）；`FOREIGN_LABELS` 31 外国（L63）；`CITY_PTS` 仅京师/南京两点（L70）；省界 `PROV_PATHS`（L60）、外国 `FOREIGN_PATHS`（L62）、`FOREIGN_INFO`（L64，`desc/ruler/strength/relation/color`）、`MAP_REGION_BBOX` 47 keys（小岛吸附兜底）。
- **入档**：`provinces: JSON.parse(JSON.stringify(PROV_DATA))`（game.js:227）；读档兜底 `P(name)` 回退 PROV_DATA（game.js:1237）；全局底版不可改的告诫见 game.js:4637 注释（v200：复辽改全局常量会污染同会话新档）。

### 3.4 势力与军队（FORCES_INIT，data.js:1422-1439）

```js
const FORCES_INIT = {
  ming: [
    {id:'guanning', name:'关宁军', kind:'qi', men:6, supply:56, morale:60, prov:'京师(北直隶)',
     note:'辽人守辽土，天下精兵之最——欠饷四个月了。……'},
    {id:'jingying', name:'京营', kind:'bu', men:9, supply:50, morale:42, prov:'京师(北直隶)', note:'三大营额兵二十万，实九万，半是老弱……'},
    {id:'sanbian', name:'三边秦军', kind:'qi', men:6, supply:52, morale:55, prov:'陕西', note:'榆林劲旅……'},
    {id:'dongjiang', name:'东江军', kind:'shui', label:'岛营', men:2.5, supply:36, morale:45, prov:'山东', note:'毛文龙部……'},
  ],
  qing: {name:'后金八旗', leader:'皇太极', men:14, supply:72, support:58, note:'……'},
  rebels: { '陕西': {name:'流民军', leader:'王嘉胤', men:1.0, supply:32, support:56, note:'……'} }
};
```
（data.js:1422-1439，note 有删节；kind 注释 L1421：bu 步军 / qi 边骑 / shui 水军）

- 结构三态：**明军是数组**（4 军，每军 `id/name/kind/men(万)/supply/morale/prov/note`），**清军/流寇是单对象**（`leader/support` 替代 `morale`）。
- 消费：开局 `troops` 汇总（game.js:215）、深拷贝入档（L229）、十余处 `if(!S.forces) S.forces = JSON.parse(JSON.stringify(FORCES_INIT))` 兜底（L4174/4228/4377/4499/6066/7439/7571/7833/7904/7949/10143/14485）、兵源上限回查初始额（L6982/7315）。
- 外国势力静态档案：`REGIONS` 15（L1256）、`FOREIGN_INFO` 31（mapdata.js:64）、`FOREIGN_POP` 31（data.js:2414）。

### 3.5 征伐目标（WAR_TARGETS，32 条）

唯一「带函数的数据表」——`enemy` 是引用运行时 `S` 的闭包：

```js
{id:'liao', name:'辽东之役', foe:'后金/清', need:'精锐十万、粮饷充足',
 stages:['广宁之役','锦州之役','松山之役','辽阳之役','沈阳决战'],
 enemy:()=>{ const q=S.forces.qing; const w=(S.wars&&S.wars.liao)||{stage:0};
   return +(q.men*(1.9+0.35*w.stage)+(S.year<1632?12:S.year<1638?5:0)).toFixed(1); },
 onWinStage:'敌军受创，锐气渐折。',
 onFinal:'沈阳克复，辽左重光！……'},
```
（data.js:1476-1484；L1479-1482 含 v190 注释：早期八旗方张、岁久 additive 渐衰）

四裔战役 27 条由 `WAR_TARGETS.push(...)` 追加（data.js:1513 起）；`beifa`（北伐复京）带 `nanming:true`（L1503-1507），是 data.js 中唯一感知南明剧本的字段（game.js:10605 按 `t.nanming ? !!S.nanming : true` 过滤）。战役地图落点 `WAR_AT` 在 game.js:10827（`{liao:[1075,330], chahar:[1000,300], korea:[1202,402], beifa:[1000,371]}`，v171 校正注）。

---

## 4. 剧本差量（nanming）

**结论：nanming.js 是「平行全量」的第二剧本内容包，不是对 data.js 的差量覆盖。** 证据链：

1. **零触碰主表**：grep `\b(OFFICIALS|MEMORIALS|URGENTS|FORCES_INIT|PROV_DATA|...)\b` 在 nanming.js 全文仅命中 L230 一处**注释**：「南明奏疏库——与崇祯朝 MEMORIALS 完全隔离」。无任何重赋值或 push。
2. **自述隔离**（nanming.js:2-5）：「与正式版完全隔离：独立事件池、独立人物、独立存档键。挂接点见 game.js——搜『NM_』」。
3. **独立开局构造** `newNanmingState(regimeId, ironman)`（game.js:19579-19639）：`officials` 取 `R.officials`（NM_REGIMES）、`forces` 取 `R.forces + NM_QING`、`year:1645 quarter:3`、`diff:'nm'`、`zhengtong` 正统值、`nmRival` 对立政权。
4. **独立存档键**（game.js:447-455）：

```js
const NM_SAVE_MAIN = 'ryjc_nm_save';
const NM_SAVE_BACKUP = 'ryjc_nm_save_bak';
const NM_SAVE_BAK2 = 'ryjc_nm_save_bak2';
const NM_SAVE_SLOTS = ['ryjc_nm_slot_1','ryjc_nm_slot_2','ryjc_nm_slot_3'];
function _kMain(){ return _nmOn() ? NM_SAVE_MAIN : SAVE_MAIN; }
```
（game.js:447-452）

5. **运行时分流**（game.js 内 40+ 处 `NM_` 引用）：朝会池 `S.nmMode ? NM_MEMORIALS : MEMORIALS`（L18378-18397）、党争 `NM_PARTY_LIST`（清流/军门/粤党/中立，L14741-14742）、后宫 `NM_HAREM`（L11959）、妃位 `NM_HAREM_LADDER`（L12086-12088）、大案 `NM_GRAND_CASES`（L15095/16894/16903）、清将 `NM_QING_GENS`（L17732）、外情覆盖 `Object.assign({}, d, NM_FOREIGN_INFO[name])`（L5442）、迷失省 `NM_LOST_PROVS = ['陕西','山西','京师(北直隶)','山东','河南']`（L18124，开局批量 `occupied=true`，L18223）。
6. **唯一共用的是地理底版**：`provinces: JSON.parse(JSON.stringify(PROV_DATA))`（game.js:19593）——与主剧本同一份 mapdata.js 底版，再叠加 `NM_PROV_STATE` 占领格局（occupied/watcher/daxi/holland + `note1645`，L19614-19621）与 `nmOwner` 归属（own/rival/nominal，L19623-19630）。

### 4.1 NM_ 表清单（15 表，node 实点）

| 表 | 行号 | 条目数（实点口径） | 说明 |
|---|---|---|---|
| `NM_SCROLL` | L8 | **6** | 开局长卷（煤山→弘光→扬州十日→剃发令→江阴→双王并立） |
| `NM_REGIMES` | L42 | 2 keys | **longwu 14 员官 + 3 军 / luwang 13 员官 + 3 军**（node 实点 officials/forces 长度） |
| `NM_QING` | L136 | 单对象 | 清军 `{name,leader,men:22,supply:78,support:60,note}` |
| `NM_PROV_STATE` | L140 | **10** 省 | occupied 8 / watcher 1（湖广）/ daxi 1（四川）/ holland 1（台湾府） |
| `NM_QING_GENS` | L154 | **5** | 清方将帅，含 `defectable:'南直隶'` 策反字段（L161-163） |
| `NM_HAREM` | L167 | 2 keys | 后宫（longwu 2 / luwang 2） |
| `NM_FOREIGN_INFO` | L182 | **12** 国 | 1645 年诸国实况（朝鲜已事清、台湾荷据） |
| `NM_BAISHI` | L197 | **80** | 稗史图鉴（初始 12 + L452 `.push` 68，分段行计数合计 80=12+68） |
| `NM_RIVAL` | L213 | 2 keys | 对立朝廷（未选的一方成对手） |
| `NM_MILESTONES` | L219 | **4** | 胜利四阶（稳住阵脚→偏安有成→饮马长江→大中兴） |
| `NM_TIEAN_TIP` | L227 | 字符串 | 铁案规则说明 |
| `NM_FIRST_COURT` | L234 | 2 keys | 登基首政（longwu 3 + luwang 3，如「兵饷皆出郑门，何以亲政」L236） |
| `NM_MEMORIALS` | L277 | **96** | 初始 24（L277-417）+ push 49（L526-800）+ 1（L882-927）+ 22（L947-1061），分段行计数合计 96，与 node 终值一致 |
| `NM_URGENTS` | L418 | **14** | 初始 5 + push 9（`{from:` 行计数） |
| `NM_GRAND_CASES` | L929 | **6** | 南明限时大案（伪敕案/名分之狱/冒饷案/通海案/荐福之讦/黄册舞弊案） |

### 4.2 两政权开局参数（NM_REGIMES，node 实点）

| 项 | longwu 隆武朝 | luwang 鲁监国 |
|---|---|---|
| 帝/年号 | 朱聿键 / 隆武（baseYear 1645） | 朱以海 / 监国 |
| 行在 / 实控 | 福州 / 福建+江西 | 绍兴 / 浙江 |
| 遥领 | 广东/广西/云南/贵州/琼州 | 无 |
| 国库/内帑/漕粮 | 55 / 20 / 150 | 28 / 10 / 70 |
| 皇威/民心/正统 | 45 / 48 / **55** | 38 / 52 / **45** |
| 官员/军队 | 14 员 / 3 军（郑氏舟师 8 万水师等） | 13 员 / 3 军（浙东义旅等） |

（nanming.js:42-133；pitch 文案自评「起家厚，掣肘深」vs「起家薄，筋骨硬」）

---

## 5. 治世包（zhishi.js，v228）

文件头注释即需求书（zhishi.js:1-7）：「老板亲定六大方向 + 建议池：一、士绅抗税……二、敌人学习……三、流寇游击升级……四、中后期治世题……五、藩属动乱叛离……六、天灾人祸加码。附：微服私访（五十事件池）、邸报密折、五年史话、皇子党争、军心四档、饷银分档。」

### 5.1 结构与压力系数

两个 IIFE：主段（L8-763，六大方向+附件+`zsTick` 主入口）、附段（L766-781，饷银分档弹窗）。所有数据表是 **IIFE 内部 const**（外部不可见），通过 `G.xxx`（28 个导出，grep 实点）挂到全局供 game.js 软挂载调用。

**压力系数**（一切新机制的难度伸缩器）：

```js
G.diffZK = ()=>{ const d=(S&&S.diff)||'normal'; return d==='easy'?0.7 : d==='hard'?1.4 : d==='iron'?1.8 : 1.0; };
```
（zhishi.js:13；注释 L12：太平天子 0.7 / 中兴之主 1.0 / 日月将沉 1.4 / 铁案 1.8）

### 5.2 六大方向

**一、士绅抗税**（解法在政治不在砸钱，L24-132）：
- 数据：`STRIKE_TXT` 9 富省风土文本（L27-37，_richProvs 9 省名单 L22）。
- 四策公共函数 `G.zsStrikeAct(n, mode)`（L39-63，v236 提成公共——玩家在案「抗税找不到对应措施入口」）：

| mode | 策 | 代价/门槛 | 效果 |
|---|---|---|---|
| `hard` | 遣御史监催 | 无 | `strikeHard=2` 两季事平；民心-3 士绅-4 动乱+10；40% 延及邻省（L42-46） |
| `split` | 分化瓦解 | 皇威≥50 + 国库≥8 万 | `delete d.strike` 立解，士绅-2（L47-51） |
| `nab` | 拿办刺头 | 厂卫≥55 | 立解；文官-4 党争+4 士绅-5（L52-56） |
| `yield` | 缓征一年 | 无 | `strikeYield` 四季后限满复发他省效尤（L57-59） |

- 发案 tick `G._strikeTick`（L64-124）：基础率 `0.04 + 税档≥3(+0.06) + ≥4(+0.03) + 士绅<40(+0.06) + <25(+0.04)`，乘 `_ZK()`；皇威≥70 ×0.45、厂卫≥50 ×0.55 压制（L86-91）；在任官质量≥78 的省剔选（L94-99）；v240 挂钩大族存量 `clan<25` 永绝抗税（L103-111）。
- 税收挂钩 `G.zsProvTaxK`（L126-132）：大顺根据地 k=0 / 抗税中 k=0.25 / 缓征年 k=0.5。

**二、大顺根据地（流寇游击升级）**（L134-220）：`G._dashunTick`（L137-186）——动乱≥68 且贼兵≥2.5 万的省 20%×ZK 几率立「老营」（`d.base='dashun'`）；老营每季 `men+0.5×ZK` 自养、化整为零分股劫掠邻省两省（L148-156）；八年（32 季）不除则 `memorial` 僭号称帝（L158-166）。清剿 `G.doJiaomie`（L188-220）：国库 15 万 + 精力 5，胜败由驻军 vs 贼兵比值判定（L199）。

**三、藩属叛离 + 外派反噬**（L222-）：`G._dominionUnrestTick`（L226 起）——离心积累层嫁接 settleDominions 旧制（L223-225 注释：勿使两套叛乱并行）；国库空虚/军心不振/大军远征皆催 alien。

**四、中后期治世题**：落地在 **data.js `ZHISHI_EVENTS` 4 条**（L394-419：残清扰边/勋贵坐大/开海与士绅之争/黄河再决口）+ 本包抗税系统（江南逋赋）。

**五、天灾人祸加码**：`CALAMITY_POOL` 8 条（L283-301，河决/大疫/蝗灾/矿盗/漕船漂没/兵变/大旱/冬蛰大饥，每条 `{id,t,f}`——**f 是直接改省状态的闭包**）；`G._calamityTick`（L302-313）：`0.16×ZK` 概率、同祸四年冷却（`qk()-seen>16`）。

**六、敌人学习**（L675-703）：`G.zsFormationSig` 兵种签名（前三种排序拼接，L677-680）→ `G.zsFormationResult`（L681-693）同阵连胜 3 次置 `S.flags._foeAdapt = {tid, q:qk()+12, sig}`——一年内该敌对我旧阵 `zsAdaptPenalty` 返回 **-0.08 胜率**（L694-698），并弹「兵无常形，宜变阵以误之」警示（L691）。

### 5.3 附件六项

| 附件 | 数据结构 | tick/入口 | 行号 |
|---|---|---|---|
| 微服五十事件池 | `MINJIAN_EVENTS` **30** + `GUANYUAN_EVENTS` **20**（正则分段实点，正合注释「五十事」） | `G._minjianTick` 季间自发；`G.showWeifu/doWeifu` 微服入口 | L318-349 / L351-452 / L373（挂 G）/ L375 / L392-407 |
| 邸报 | `DIBAO_YIWEN` **42** 条 `{y,t}`（1628-1643 编年趣闻，正则 `{y:16` 实点） | `G._dibao`：动乱预警/藩属离心/老营将成/虏情 + 每季 0.75 概率出一条当年趣闻（不重出） | L453-556 / L497-525 |
| 密折 | 无独立表（读省真实贪腐暗数） | `G._mizheTick`：厂卫≥60、30% 概率呈一省实情「与奏报对照，方知谁在粉饰」 | L529-539 |
| 五年史话 | `SHIHUA_GOOD` 5 / `SHIHUA_BAD` 5（`war/relief/treasury/people/sea` vs `lost/rebellion/graft/party/poor`） | `G._shihuaTick`：每逢五之年春季，按 stats 拼功过两栏+三档评语，以 `memorial` 呈「史馆·五年史话」 | L557-570 / L571-598 |
| 皇子党争 | 无静态表（运行时择主） | `G._princeFactionTick`：6 岁以上皇子≥2 则东林/浙党/宦官各拥其主互讦 | L602-610 |
| 军心四档 + 饷银分档 | `PAY_GRADE` 3 档：低 0.75/常 1.0/厚 1.35（`{n,k,target,note}`） | `G.zsMoraleTier`（L645-648）：涣散<30/稳固<50/振奋<75/决死；`G.setPayGrade/zsPayK/_payMoraleTick`（L654-673）：军心逐季向饷档 target 渐移；弹窗 `G.showPayGrade`（L769-780，第二 IIFE） | L649-653 |

另有：**后话十二档** `G.zsHouhua`（L707-728，结局后按治绩拟「汉光武之比」至「隋炀帝之比」盖棺定论）、**厂卫被动** `G._changweiPassive`（L745-760，耳目≥35 缇骑自密录墨吏）。

### 5.4 主入口（软挂载点）

```js
G.zsTick = report=>{
  try{ G._strikeTick(report); }catch(e){ console.error('strike',e); }
  try{ G._dashunTick(report); }catch(e){ console.error('dashun',e); }
  ...
  try{ G._changweiPassive(report); }catch(e){ console.error('cwPassive',e); }
};
```
（zhishi.js:731-743，11 个子 tick 各自 try/catch 串行——一个子系统抛错不拖垮整个季结算）

game.js 挂接：`if(typeof zsTick==='function') zsTick(report);`（game.js:16714，endSeason 季末脊柱节点）；RNG 全部 `Math.random` 裸掷（如 L45/80/92/174/306），无种子。

---

## 6. 数据与逻辑的边界

### 6.1 「数据即配置」的三个例外（data.js 并非绝对纯数据）

1. **L1940 一行索引构建**：`const TECH_INDEX = {}; Object.entries(TECH_TREE).forEach(...)`——加载即执行的派生逻辑。
2. **表内闭包**：`WAR_TARGETS[].enemy`、`CALAMITY_POOL[].f`、各事件 `if:S=>...` / `fn:S=>...` 均为引用运行时全局 `S` 的函数——数据文件无法脱离引擎独立校验/序列化。
3. **文件内 `.push` 扩充**：`MEMORIALS.push`（data.js:2426 起）、`WAR_TARGETS.push`（L1513 起）、nanming.js 同款（L452/526/802/835/882/947）——同一张表的定义分散文件多处，grep 计数必须含 push 段。

### 6.2 game.js 消费点（数据与逻辑的实际边界）

| 表 | 消费点（game.js 行号） | 用法 |
|---|---|---|
| `OFFICIALS` | L221 | 开局 `OFFICIALS.map(...)` 深拷贝+难度调整贪墨 |
| `OFFICIALS` | L882 | 存档瘦身：静态表已有者删 `bio` |
| `FORCES_INIT` | L215 / L229 / L4174 等 12 处 | troops 汇总 / 深拷贝入档 / `!S.forces` 兜底重建 |
| `PROV_DATA` | L227 / L1237 / L4051-4058 / L4183-4186 | 入档 / `P()` 读档回退 / 大明版图过滤（lostAtStart） / troops 字符串解析 |
| `PROV_ADJ` | L3903 / L3963 / L4016 / L4067；zei.js:197/255/609 | 邻接查询（军溃退避、流寇流窜） |
| `MEMORIALS` | L8737 / L8758 / L8783 / L8960 / L18378-18397 | 朝会抽池（nmMode 分流 NM_ 表） |
| `SEASON_EVENTS` | L16918-16919 | 季抽（用尽重置） |
| `WAR_TARGETS` | L1385 / L4734 / L5627 / L10605 / L10830 等 15+ 处 | 战役查表（`t.nanming` 过滤） |
| `DIFFICULTY` | L207 / L1696 / L9406 | 难度参数（graftK 贪墨系数） |
| `TRADE_ROUTES` | L5960 / L10488 | 市舶界面与季结算 |
| `TECH_TREE` | L1271 / L20257 / L20292 | 科技读档与渲染 |
| `KEJU_ROSTER` | L17475 | 科举按年取榜 |
| `FRONTIER_TOWNS` | L17085 | 九边缺官统计 |
| `HIST_DEATH` | L92-98 / L13694 / L15584 / L20926-20931 | 史限闸与病故结算 |

守卫风格：数据表消费普遍带 `typeof X!=='undefined'` / `X||{}` 防御（如 game.js:4051、13694），与 tick 软挂载同哲学——**数据文件缺位不崩主循环**。

### 6.3 反例：zhishi.js 是「带数据的逻辑」

事件表（MINJIAN/GUANYUAN 的 `fx:(n,d)=>{...}`、CALAMITY 的 `f()`）直接内嵌改状态代码，且 tick、弹窗 UI（`modal(...)` L776）、`tip/save/clamp` 调用全在数据旁边——配置与逻辑没有分层。对比 data.js 的事件 `effect:{treasury:-30}` 仍是**声明式数值**（由 game.js 统一解释），两文件的「数据纯度」差一档。

---

## 7. 对《群雄》的参考点

1. **静态底版 + 深拷贝入档**：data.js/mapdata.js 文件永不变，`S` 内演化，`P()` 读档回退底版（game.js:1237）——与群雄「开局深拷贝」惯例一致，可继续沿用。
2. **多剧本模式的最小成本模板**：nanming 证明了「平行全量表 + 运行时 `S.nmMode` 分流 + 独立存档键 + 共用地理底版」四件套即可隔离两个剧本，无需 fork 引擎。群雄若做新剧本（如楚汉/隋唐），照此结构加 `XY2_` 前缀表即可；**但要注意**：game.js 里 40+ 处 `nmMode ? NM_X : X` 三目分流是隐形维护成本，群雄显式装配风格更适合「剧本表作参数传入装配工厂」。
3. **史限的同名闸**：`h.y - o.born < 30 → 不施`（game.js:96）——群雄历史人物若有随机生成的同名者（科举/招募），此闸是防「新秀误套古人死期」的现成方案。
4. **数据表内嵌闭包是双刃剑**：`enemy()` 让战役强度随战局演化，表达力强；代价是数据不可 JSON 序列化、不可脱离引擎测试。群雄若追求「规则层零 DOM + 可测工厂」，应把这类动态强度留在规则模块，数据文件只存静态基线。
5. **`.push` 尾部扩充的版本哲学**：新内容在文件尾追加段，不碰原表——diff 可读性好；但同一表定义分散，工具链必须「定义+全部 push 段」合并统计（本分册即按此口径实点）。
6. **中文字符串数值（"85万石"/"京营三大营 10万"）**：展示即数据、运行时再 parse（game.js:3545/4186）——好处是策划直写文本，坏处是数值口径分散。群雄应保持「数值字段 + 展示层格式化」分离。
7. **治世包的难度伸缩器 `diffZK`**：所有新增机制统一乘一个难度系数（0.7/1.0/1.4/1.8），而非每机制各写难度分支——群雄加新系统时可引入同款全局系数，避免难度逻辑碎片化。
8. **子 tick 各自 try/catch**（zhishi.js:731-743）：一个内容包崩溃只损失自身功能不炸季结算。群雄 turnflow 显式装配更严，但「装配节点级容错 + 季报降级」值得吸收。
9. **RNG 警示**：zhishi 全部 `Math.random` 裸掷（L45/80/92/174/306 等），同档同决策不可复现——群雄 `state.rngState` 必须保持（00-OVERVIEW §4.4 同结论）。

---

## 8. 未验证项

- `SEASON_EVENTS`(55)/`MINOR_EVENTS`(41)/`DIPLO_ACTS`(12)/`HAREM_LADIES`(6) 等表**条目数已实点**，但单条字段结构未逐条展开（本分册仅贴了 URGENTS/STORY_EVENTS/COURT_STORMS/ENDINGS 的字段并集）。
- `WAR_STAGE_FU`/`PUNISH_WARS`/`JISI_STAGES`/`WAR_EULOGY` 仅点 keys 数，条目内部格式未抽样核对。
- `NM_REGIMES` 两政权 officials 14+13、forces 3+3 为 node 实点，但每员的 `nm:{zheng:{loyalty,ambition}}` 等剧本专属字段的完整消费链（game.js nmZheng 双轨系统）属 04 分册范围，本册未追。
- `KEJU_YIXIAN`(12)/`KEJU_YIZHU`(3)/`KEJU_WU_*` 池在 game.js 科举/武举系统的具体录取流程未追（属 03/05 分册）。
- `ENDINGS` 40 条的触发判定（game.js 中 `checkEnding` 类逻辑）未追。
- `DIBAO_YIWEN` 42 条按正则 `\{y:16` 计数，假设无 1627 年以前或注释行误报；年份覆盖密度（是否每年都有）未逐项核对。
- `_dominionUnrestTick` 只读头 20 行（L226-246），离心→叛旗的完整阈值（动乱 85·民心 35 等，见 L224-225 注释自述）未贴源码逐行核对。
- zhishi.js 与 mifu.js 微服系统的分工边界（`G.showWeifu/doWeifu` 在 zhishi，图鉴 `MFU_CODEX` 在 mifu）未深查，属 05 分册。
- data.js 是否在别处被 `window.XXX=XXX` 式显式导出未查——实测浏览器全局可直接访问（game.js 裸引用），推断靠 `<script>` 顺序全局共享，无需导出（**推断，未逐字验证**）。
