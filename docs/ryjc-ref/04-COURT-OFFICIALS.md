# 朝政与人物（分册 04）

> 覆盖文件：`日月将沉-ref/junchen.js`（35,719 B）、`guanzhi.js`（20,988 B）、`marriage.js`（8,234 B）、`shiguan.js`（12,059 B）、`haifen.js`（9,080 B）、`nmrival.js`（11,224 B），以及 `game.js` 中官员/朝会相关段。
> 上层总报告：`docs/ryjc-ref/00-OVERVIEW.md`（§5.3 朝政与人物）。
> 证据口径：结论附 `文件:行号`；无法实测者标「未验证」。`game.js` 22,528 行未整读，仅 grep 定段。

---

## 1. 子系统职责

本分册覆盖六个"内容包"软挂载模块（均以 `(function(){...})()` 立即执行、向全局 `G=window` 挂函数），加 `game.js` 中的官员数据与朝会引擎。它们在 `index.html:57-83` 的加载序中位于 `game.js` 之后：

`… game.js → junchen → dialogue → guanzhi → marriage → nmrival → shiguan → haifen …`（`00-OVERVIEW.md:22`）。

| 文件 | 性质判定 | 玩法职责 | 挂载点 |
|---|---|---|---|
| `junchen.js` | **君臣博弈包（一期 v213 + v214）** | 君臣相疑、粉饰奏报、廷推无人、哭穷捐输、考成法、风闻弹劾、请托人情网 | `endSeason` 调 `jcTick(report)`（`junchen.js:462`，注释 `:12` 称在 `zeiTick` 之后） |
| `guanzhi.js` | **官制包（v187）** | 都察院堂官（左都/左副都/佥都御史）、三大营（协理戎政/监枪内臣）、按察使/都指挥使季效 | `endSeason` 调 `gzTick`；厂卫页/五军府页插 UI 行（`guanzhi.js:10`） |
| `marriage.js` | **联姻与后宫大选（v187）** | 蒙古联姻、藩属赐婚、后宫大选 | 外国/藩属/后宫面板按钮；`endSeason` 挂 `mrgTick`（`marriage.js:6`） |
| `shiguan.js` | **史馆包（v187 + v213）** | 史载灰条（省/藩/外国面板史笔）、史馆集换（12 卡 4 部）、方舆故实 | 各面板渲染函数；入口【史馆】（`shiguan.js:5`） |
| `haifen.js` | **海氛简案（v187）** | 红毛窥海（台湾未复）、倭患消长 | `endSeason` 调 `haifenTick`（`haifen.js:8`） |
| `nmrival.js` | **南明敌体活人化（v187）** | 敌体（隆武行朝/鲁监国）有兵、趁火打劫、招降纳叛、通好乞粮、躁进称尊、穷蹙降清 | `game.js nmTick` 敌体段调 `nmRivalTick`（`nmrival.js:9`） |

> 文件名辨析：`shiguan.js` 是「**史馆**」（`shǐ guǎn`），非「士馆/世官/史官」。自述 `史载灰条 shizaiLine + 史馆集换`（`shiguan.js:1-5`），入口文案「史馆」（`shiguan.js:134`）。

---

## 2. 逐文件分析

### 2.1 junchen.js（君臣博弈，模块自述 `junchen.js:1-12`）

自述七小节：①君臣相疑 ②粉饰奏报 ③廷推无人 ④哭穷捐输 ⑤考成法 ⑥风闻弹劾 ⑦请托。

**（a）君臣相疑 —— `S.courtTrust` 0~100，开局 72**

```
G.courtTrust = ()=> (S.courtTrust===undefined?72:S.courtTrust);            // :19
G.courtShift = d=>{ ... S.courtTrust = clamp(before+d) ... };              // :20-26
G.courtEff = ()=>{ const t=courtTrust(); return t>=80?1.05 : t>=60?1 : t>=40?0.95 : t>=20?0.88 : 0.8; };  // :32
```

分档文案 `相得/尚洽/相猜/相疑/水火`（`:27-30`）。`courtEff` 是「部务效率折扣系数（0.8~1.05）」供他处取用（`:31-32`）。`jcTick` 中自然演化：>62 每季−0.6、<38 每季+0.6（向中缓归，`:466-468`）。

**（b）粉饰奏报** —— 由主官贪墨触发，面板标来源。

```
function jcGate(){ const d=S.diff||'normal';
  if(d==='easy') return 999; if(d==='hard') return 42; if(d==='iron') return 32; return 60; }  // :66-72
G.jcSugarOn = ()=> avgGraft()>=((S.diff==='hard'||S.diff==='iron')?30:45) || ...;                 // :73
```

- 粉饰幅度 `nerve=min(0.4, (graft-gate)/120 + max(0,55-loyalty)/250 + 0.12)`，封顶四成（`:89`）；产出 `dd._rpt={morale,unrest,disaster,by}`（`:90-98`）。
- 核实来源：`S.intel>=62` 全局得真，或缇骑驻其府（`S.tiqis` + `FU_META.parent`），或巡按所至 `_verified` 季度戳（`:102-112`）。
- 面板取数 `jcView`：未核实 → `sugar`；`S.intel>=46` → `suspect`（「⚠与密报不符」）；核实 → `verified`（`:114-121`）。
- 水落石出 `jcExpose`：被粉饰之省真动乱 ≥68 且未被揭穿 → 言官风闻揭穿，皇威−2、`courtShift(-2)`（`:138-152`）。

**（c）廷推无人** —— 党争炽 + 皇威坠 → 除书难下（`:154-183`）。

```
if(ph < 62 || au > 58) return;                                             // :159
if(Math.random() > 0.16 + (ph-62)/300 + (58-au)/400) return;               // :160
```
三选：①严旨责成吏部（皇威−2/党争−4/相疑+3）②温谕勉勖（君臣+3/党争+2）③冷置不问（党争+5/相疑+2）（`:167-181`）。

**（d）哭穷捐输** —— 太仓 <70 且年 ≥1629，一年一回（`:186-190`）。四选：温言劝捐（+15~30、士绅−1）/严旨摊派（+50~80、文官−4）/厂卫核产按赃起捐（min(220, 60+gra*2+bigWigs*12)、文官−8、相疑+8、12% 激变）/罢议（君臣+2）（`:196-228`）。

**（e）考成法** —— 开：须皇威 ≥45（`:47,52`）；季效：`courtShift(-1)` + 两省 `unrest+2`（`:471-475`）；岁末六部殿最（户/刑/兵/吏/礼/工，判据 `tresOk / avgUn<52 / warWin>0 / avgGraft<=42 / true / buildQ<=4`，`:239-247`），催科入帑 `12+rand(10)`（`:250-251`）。

**（f）风闻弹劾** `jcImpeach` —— 冷却二季（`:316`），言路既塞则概率衰减 `0.18/(1+yan*0.4)`（`:318`）；真赃概率：贪 ≥45 则 60%，否则 20%（`:326`）；彻查须精力−3 且 **耳目 ≥46** 方辨真伪（`:335-357`）。三选：下厂卫彻查 / 留中不报 / 斥言官（言路渐塞 `S.flags.yanlu+1`，`:365-372`）。

**（g）请托** `jcQingtuo` —— 0.20 概率，三类：门生求缺 / 乡党请免赋 / 子弟求荫；**一季两允** 则党争+2（「私臣」物议，`:384-392`）。

### 2.2 guanzhi.js（官制包，自述 `guanzhi.js:1-10`）

四块：都察院堂官、三大营、按察使/都指挥使省职季效、风闻弹章。

- **都察院四堂官 `S.ducha={dy,fdy,qdz,qdy}`**：左都御史·正二品（才 ≥65）/ 左副都御史·正三品（≥60）/ 左右佥都御史·正四品（≥55）（`DUCHA_META` `:34-39`）。廷推守资序：dy 须三品、fdy 四品、佥都五品（`:43`），「风宪之官，清者居先」（按贪墨升序、才降序，`:45`）。
- 季效（`gzTick` `:211-254`）：dy 在任 → 巡按察吏（随机一府 `graft-2`）；fdy 在任 → 动乱最甚三省各 `unrest-1`；xieli → 京营 `supply+(才≥75?3:2)`；jianqiang 内臣 → 墨珰（贪 ≥55）`supply-4`、否则 `morale+1`。
- **按察使/都指挥使**：本省 `unrest-1/季`；按察使另清府县墨吏（`ensureFuOff` 每府 `graft-1`），都指挥使压流寇（`rebels[省].men*=0.97`）（`:215-230`）。二者 `postRole` 是省职，任免在 `game.js` 任命流，`guanzhi.js` 只管季效（`:8-9`）。
- `_gzBusy(o)`（`:17-29`，v240 修「廷推刷出总兵」）：有 `post/jingShuai/genProv/genDom/xianDom/campaign`、六部/内阁/内廷/都察院/京营任者，皆视为有职事，不得再被廷推。

### 2.3 marriage.js（联姻与后宫大选，自述 `marriage.js:1-6`）

- **蒙古联姻 `marryAct(name,way)`**：一部一次（`S.flags['wed_'+name]`）。`chu`（宗女下嫁）须 `fanbu>=35` 且内帑 ≥6 → 藩部+8、`mgLean+15`、勋贵+2、文官−1；`nadie`（纳格格）须 `fanbu>=30` → 藩部+6、`mgLean+12`、后宫−2，并 push 一位 `博尔济吉特氏` 贵人（`:13-49`）。
- **藩属赐婚 `domWed(name)`**：`d.status==='vassal'`、国库 ≥4、一次（`d.wed`）→ 外夷+3、文官+1、其地 `unrest-10`（`:52-66`）。
- **后宫大选 `haremGrand`**：三年一举（`grandSelAt`）、精力 ≥4、内帑 ≥8；三家世（文官/勋贵/富商/民间，`XIU_FAM` `:69-74`）三选一，各给不同维度加成（`:76-108`）。
- **季结 `mrgTick`**：联姻部数 → `mgLean` 微归（`:115-118`）；已婚藩属岁末「加贡」国库+该数（`:120-123`）。

### 2.4 shiguan.js（史馆，自述 `shiguan.js:1-5`）

三块：

1. **史载灰条 `shizaiLine(name,kind)`**：按省实况分池（`qing/kou/daxi/reb/dis/unrest/peace/normal/foreign/dominion`，`SZ` `:11-22`），用 `_hash(name+era)` 稳定取句（`:23,48`）。
2. **方舆故实 `shiguLine(name)`**（v213）：16 个关键省各系一条真实典故（`SG_STORY` `:53-70`，如陕西王二揭竿、辽东萨尔浒），`S.nmMode` 时不显（`:71-75`）。
3. **史馆集换 `sgUnlock / showShiguan`**：12 卡分武功/文治/宫闱/邦交四部（`SG_CARDS` `:78-93`），集齐一部给一部之赏（皇威+5·军心+3 / 文官+4 / 后宫+4 / 外夷+4·藩部+4，`SG_CAT_REWARD` `:94-99`）。**注意**：这是"成就/集换"层，不是官制/人物层。

### 2.5 haifen.js（海氛简案，自述 `haifen.js:1-8`）

- `S.seaMind={wokou:15}`。
- **倭患消长**：`dw` 合成——海禁严（`seaOpen<=1`）+3、开海（>=2）−2、外夷冷（foreign<35）+2、沿海乱（`coastUnrest>=60`）+2、水师厚（≥2.5 万）−2、水师薄（<0.8）+1、有 `shuishi` 科技 −1（`:34-45`）。
- 倭患 ≥60 且掷中 → 入犯（守军 ≥1.5 万退敌、否则动乱+5/粮−3）；倭患 ≥85 且一年一回 → 大入犯 memorial（出海进剿/严守/开海化寇，`:69-95`）。
- **红毛窥海**（台湾未复）：14~22% 掠海概率，水师 ≥2 则军心+1，否则闽/粤 `unrest+3`；开海且外夷 ≥45 → 红毛遣使求市（许市季利+3·外夷+4 / 拒绝外夷−3·皇威+2，`:98-140`）。

### 2.6 nmrival.js（南明敌体活人化，自述 `nmrival.js:1-9`）

仅在南明模式（`S.nmMode`）生效。`S.nmRivalMind={persona(隐忍/躁进), troops}`，troops 由治下省数养兵（`min(14, troops+0.12*省数)`，`:42`）。六种行为（`:44-170`）：

1. 穷蹙降清（省 ≤1 且关系 ≤−50）→ 正统+4、民心−3、`nm_rivalDead`（`:45-53`）。
2. 趁火打劫（关系 ≤−15、troops ≥4）→ 袭我边省易帜（`nmOwner`→`rival`，正统−2）（`:57-77`）。
3. 招降纳叛（关系 ≤−40）→ 诱我疆臣，三选：密拿/温旨笼络（内帑−5 忠+12）/佯许行间（须耳目 ≥25）（`:81-112`）。
4. 通好乞粮（关系 ≥10）→ 予粮/峻拒/约其会猎（`:116-141`）。
5. 躁进称尊（persona 躁进、关系 ≤−30、年 ≥1646）→ 名分三选（颁诏讨僭/隐忍/遣使往贺）（`:145-169`）。
6. 关系度量 `S.nmRivalRel`（−100~100）、正统 `S.zhengtong`。

### 2.7 game.js 官员相关段

- 官员对象与种子：见 §3。
- 名臣史限 `HIST_DEATH`：见 §3（寿数）。
- 朝会引擎：见 §4（朝会流程）。
- 党争 `settleParty`（`game.js:14886-…`）与党争局 `showParty`（`game.js:14754`）：见 §4。
- 忠奸之报 `loyTick`（`game.js:22085`）、功勋 `settleMerit`（`:15832`）、勋臣 `settleNobles`（`:6649`）等属 03/05 分册范围，本册仅点名。

---

## 3. 官员数据模型与状态机

### 3.1 字段（`game.js:190-193` 种子 + `game.js:221-226` 深拷贝 + `data.js:30-35` 数据源）

`data.js` `OFFICIALS` 每条原始字段（`data.js:30-35`）：`id / name / pos / faction / persona / ability / loyalty / graft / bio`。

`newState` 中 `officials: OFFICIALS.map(o=>({...o}))`（`game.js:221-226`），逐档调 `graft`（hard×1.25+4、easy×0.85）。随后补 `cv` 履历（`game.js:257`）。

运行时完整字段（合并结论）：

| 字段 | 含义 | 来源 |
|---|---|---|
| `id` | 唯一键（种子官 `lg{seq}_{rand}`、命官语义 id 如 `sun`） | `game.js:190`、`data.js:31` |
| `name` | 姓名 | 同上 |
| `pos` | 当前所显示职衔/状态（如 `陕西·巡抚`、`原辽东督师（在籍）`、`革职闲住`、`致仕`、`候任`） | `game.js:191/297/414` |
| `post` | 所任**省份**（地方官）；京师官为 null | `game.js:191` |
| `postRole` | 所任**职名**（巡抚/布政使/知府/知县/按察使/都指挥使/总兵…） | `game.js:191`、`guanzhi.js:218/225` |
| `faction` | 派系（东林/浙党/阉余/中立/宦官/勋贵/军门，含 `东林·外围`） | `data.js:31`、`game.js:14739` |
| `persona` | 性格（`martyr`死节/`able`能臣/`scholar`文官/`eunuch`宦官） | `data.js:28-29` |
| `ability` | 才（0~90+） | `data.js:31` |
| `loyalty` | 忠（0~100，默认按 50 兜底） | `data.js:31` |
| `graft` | 贪墨（0~95） | `data.js:31` |
| `pin` | 品级（1~9，数小者品高）；**惰性钉档**，`pinOf` 依 `pos` 现算并回写 | `game.js:14052-14060`、`seedLocalOfficials` `game.js:191` |
| `exp` | 历练（0~100，四品以下满百由吏部自迁） | `game.js:191,14137` |
| `cv` | 履历数组（迁转封爵黜革，`cvAdd` 写，上限 14 条） | `game.js:257,13986-13991` |

运行时动态加挂（非种子字段）：`dead / deathCause / jailed / retired / crime / graftAcc / merit / milRank / rank / postSince / qinchai / qcUntil / born / zi / jiguan / trait / yin / jue / nanjing / xianDom / genProv / genDom / postFu / postXian` 等（散见 `game.js`）。

### 3.2 `seedLocalOfficials`（`game.js:165-204`）—— 开局"地方有官"

```
const caps = {'布政使':1,'巡抚':1,'知府':2,'知县':4};                                   // :179
const graftOf = ()=>{ const r=Math.random(); return r<0.2?(5+rand(12)) : r<0.6?(22+rand(27)) : (50+rand(31)); };  // :184
provs.forEach(pv=>{
  if(pv==='陕西'||pv==='河南'||pv==='山西') put(pv,'巡抚',3,62,75);                     // :196-197
  put(pv,'布政使',4,62,74); put(pv,'知府',5,52,68); put(pv,'知县',7,42,62); });          // :198-200
```

- 名臣"即其"实任：5 位名臣挂印到省（傅宗龙巡抚北直隶、汪乔年山东知府等，`:174-178`）。
- 图外之地/隶他省者（台湾府、琼州）开局不设官（`:181-182`，v208 修「台湾开局有布政使」）。
- 设计注释：v191「开局清官什二、大蠹几半」（`:184`），v188「贤贪相半，考成法……自此有用武之地」（`:165`）。

### 3.3 官职体系、品级、铨补（`game.js:13993-14230`、`guanzhi.js`）

- `_pinOfRaw / pinOf`（`game.js:13993-14068`）：`pos` 正则 → 品级。特例：内廷缠衔不动外朝品级（`:13997`）；九边实任先于旧衔（`:13998-14008`）；逆案 `p=9` 永不叙用（`:14010`）；革职/在籍/致仕按原衔定品但即任即视（`:14011-14024`）。左迁实贬记 `_pinPenalty` 叠于衔级之上（`:14062-14067`，v230）。
- `PIN_GATE`（`game.js:14072-14076`）：布政使须四品、巡抚四品、总兵六品、知府五品（且禁三品以下屈就——`min:3`）、知县七品、按察使五品、都指挥使五品、尚书三品、侍郎五品、阁臣三品。`pinGateTip` 输出「资序未合」（`:14077-14082`）。
- `PIN_TXT`（`:13984`）九品文本；`officialTier`（`:100-105`）三档（青袍/绯袍/蟒玉）。
- 服色/像：`FAC_POOLS`（阵营×年齿通用像库）+ `_hashIdx` 稳定哈希落像（`:110-125`）。
- 考满：四品以下 `exp` 满百由吏部自迁（`:14089-14160`）；`特擢`（`:14171-14177`）破格进品、清议侧目。

### 3.4 职位状态机

以 `pos` + `post` + 旗标表达：

```
候任/在朝候任/候用·待补  →  在任(pos=省·role 或 部衙衔)
在任 → 革职闲住(game.js:16054, post=null) → 起复
在任 → 系狱(jailed=true, crime) → 诏狱/瘐死(game.js:9689,13227)
在任 → 致仕(pos='致仕', retired=1)(junchen.js:297)
在任 → 钦差暂署(qinchai=true, qcUntil=年+2)(game.js:21003-21020)
在任 → 考满入朝·候升(game.js:20993) → 内召
在任 → 殉国/病故/寿终/降贼/降虏/弃市(dead=true, deathCause)(game.js:20978, deathTag 13323-13334)
```

缺员清理由 `vacateOffice`（`game.js` 多处调用，如 `junchen.js:297`、`guanzhi.js:69`）与各页「懒清」（`duchaRows`/`jingPostsHtml` 里 `亡故/系狱自出缺`，`guanzhi.js:92,202`）共同完成。

### 3.5 寿数与死亡

**寿数曲线公式（已拿到，`game.js:20966-20976`）**：

```
const age = S.year - o.born;                          // :20966
const _plague = !!(S.flags && S.flags._plagueY===S.year);   // :20969
let p=0;
if(age>=80) p=0.30;                                    // :20971
else if(age>=70) p=Math.min(0.22, 0.10+(age-70)*0.012);  // :20972
else if(age>=60) p=0.05;                               // :20973
else if(age>=50) p=0.02;                               // :20974
if(_plague) p*=2;                                      // :20975
if(o.post && S.provinces[o.post] && S.provinces[o.post]._plagueY===S.year) p*=1.5;  // :20976
```

- 掷中 → `dead=true; deathCause=_plague?'疫殁':'寿终'`（`:20978`）。
- 75/80 岁发「太医随诊」预警（`:20977`）。
- **史限优先**：`_histDeathOf`（`game.js:92-98`）查 `HIST_DEATH`（`data.js:2703`，每条 `{n,y,b,c,foe?,note}`，如徐光启 y1633/b1562 病故、孙承宗 y1638 殉国 foe:'qing'）；史限在身者不受常例寿数扰动（`:20964-20965`）。带 `foe` 者若未统兵在外则宽限 4 年、期满转「寿终」（`:20940-20952`）；敌既平则殉国转寿终（`:20954-20957`）。
- 死因标签 `deathTag`（`game.js:13323-13334`）：伏诛/杖毙/瘐死/降贼/汉奸/叛逃/病故/寿终，默认「殉国」。
- 疫年机制：大役「大疫」置 `_plagueY`（`game.js:17251-17269`）。

---

## 4. 党争三指标与事件链

### 4.1 指标（真实字段，`junchen.js` + `game.js`）

| 指标 | 字段 | 初值 | 区间 | 主要增减源 |
|---|---|---|---|---|
| 皇威 | `S.authority` | 65 | 0~100 | 廷杖/抄家/兴狱/滥爵减，大捷/推恩/纳谏/赈抚增（`junchen.js:39`） |
| 党争烈度 | `S.partyHeat` | 20 | 0~100 | 独大（占比 ≥38%）+4/季、群龙无首 ≤33% −2/季（`game.js:14892`）；调解−12、扶植+8、京察+10（`game.js:14786/14831/14931`） |
| 君臣相疑 | `S.courtTrust` | 72 | 0~100 | `courtShift` 增减（`junchen.js:20-26`） |
| 厂卫耳目 | `S.intel` | 38（天赋 `ercong` 45） | 0~100 | 粉饰核实阈值 62、弹章辨伪阈值 46、攻讦密报 +3（`game.js:219,14917`） |
| 国本 | `S.guoben` | 80 | 0~100 | 烈度 ≥75 每季−2、<30 每季+1（`game.js:14762`） |

> 上层总报告 §5.3 称"党争三指标 authority/partyHeat/intel（`junchen.js:20-52`）"；实测 `courtTrust/courtShift` 亦在 `junchen.js`，`guoben` 与 `partyHeat` 的季度消长在 `game.js:14754-14935`（该段并非 `junchen.js`）。

### 4.2 派系

`PARTY_LIST`（`game.js:14739`）：`东林/浙党/阉余/中立/宦官/勋贵/军门`（各带色）。南明模式 `NM_PARTY_LIST`：`清流/军门/粤党/中立`（`:14741`）。`partyStat()` 统计各党 `n/loy/graft`（`:14747`）。

**独大判定**（`settleParty` `game.js:14886-14892`）：

```
const domN = Math.max(0, ...Object.entries(st).filter(([f])=>f!=='中立').map(([,s])=>s.n));
const dominance = domN/total;
S.partyHeat = clamp(heat + (dominance>=0.38?4 : dominance<=0.33?-2 : 0));
```

占比 ≥38% 势大、≥45% 独大、≥55% 极盛（`game.js:14769`）。炽（≥75）则政事壅滞、太仓暗损 2 万；≥50 有「攻讦密报」红利（厂卫+3、罪证在握）（`:14906-14918`）。

**御党五术**（每季一行，`game.js:14773-14778`）：调解（−12，须皇威 ≥55）/ 借京察面斥一党 / 暗中扶植一党 / 厂卫密查 / 剪其羽翼（占比 ≥38% 者）。破局三策自述见 `game.js:14763`。尽杀反噬：在朝文官 <6 → 「朝堂一空」每季皇威−2/文官−2/国本−3（`:14894-14904`）。

### 4.3 朝会流程（`game.js`）

- **门槛字段**：`courtDone:false, firstCourt:true`（`game.js:219-220`）。
- **前置硬门**：季末结算 `endSeason` 开头 `if(!S.courtDone){ tip('尚未举行大朝会，朝政不可废弛。'); return; }`（`game.js:16669`）——不批折子不能过季（教学文案见 `:1606,2650`）。
- **开朝会** `openCourt`（`game.js:8632`）：南明走 `nmCourtStart`；朝会进行中续批；登基前三季有引导奏折（`:8647-8661`）；每季 4 件（兜底 `MEMORIALS.slice(0,4)`，`:8959-8960`）。
- **快照** `S.courtSnap = {qk, idx, items:[{id,title,from}]}`（`game.js:8966-8967`）——未竟朝会存档续批；退朝 `delete S.courtSnap`（`:9027`）。
- **续批/退朝** `nextMemorial`（`:9021-9028`）：批完 → `courtDone=true; firstCourt=false`。
- **阁臣票拟** `piaoyi`（`:8991-9020`）：内阁按「效价计分」拟一策，可照准/另批/留中；玩家可选「照准拟票」不费精力（说明 `game.js:1605`）。
- **奏疏不可空点**：点遮罩视为「留中」，续走下一疏（防止断链卡死，`game.js:1331-1334,1362-1369`）。
- **朝会快照季尽销卷**：`endSeason` 中 `if(S.courtSnap) delete S.courtSnap`（`game.js:16671`，v183）。

玩家在大朝会能做的决策：对每件奏折择「照准拟票 / 另批 / 留中」，部分折带 `_heat` 影响党争（`game.js:8432,9266`）、`effect` 影响诸维（`:9373`）；另有党派势大之警折（`partyDominantMem` `:8980-8989`）。

---

## 5. 对《群雄》的参考点（64席/三类关系映射）

群雄现行框架（据 `docs/GAMEPLAY_DECISIONS.md`）：职位规模 **50—80 席、以 64 席为讨论基准**，编制草案为「中央主官6·中央属官16·地方24·军事12·外交谍报2·学派4」（`:41-46`）；关系**只记国君—地方豪绅/官员/外国三类**，不另设抽象派系关系值（`:56`）；关系只影响相关事务，不无差别套进每季钱粮（`:64`）。

| 维度 | 日月将沉实现 | 对群雄的参考 |
|---|---|---|
| **席 vs 实例** | 无固定"64席"概念。`officials` 是**实例数组**（含开局种子的地方官），职位由 `post/postRole` 承载，`caps` 控制每省每职上限（`game.js:179`） | 群雄"岗位≠官名、地方可同名多席"（`:45`）与此同构。可吸收 `caps` + `postRole` 枚举把 64 席落到实体**实例**上 |
| **三类关系** | 用 `faction`（派系）+ `partyHeat` 表达党争；关系只影响党争/铨政/情报，**不进入钱粮公式** | 群雄明确弃用抽象派系值（`:56`），但日月将沉的"派系只在朝局张力里加权、不入季报公式"正合群雄「关系仅影响相关事务」（`:64`） |
| **官员三属性** | `ability/loyalty/graft`（才/忠/贪）贯穿铨补、考成、弹章、抄家 | 可直接作为群雄官员执行能力/忠诚/清廉三属性；`graftAcc`（赃私累积）可供"抄家入库" |
| **状态机** | 候选→在任→致仕/革职/系狱/殉国/病故，`pos` 字符串 + 旗标 | 群雄 64 席需同款"在任/出缺/候补"状态机；`vacateOffice` + 懒清出缺可移植 |
| **朝议前置** | `courtDone` 不批不能过季 | 群雄已有朝议；「必须回应的朝议处理完才可下一回合」同源（群雄 GAMEPLAY_DECISIONS:33） |
| **廷推赤字** | 党争炽+皇威坠 → 无人肯任（`junchen.js:154-183`） | 群雄"政策交相关官员讨论、反对升成本"（`:34,36`）的张力放大器 |
| **考成法** | 岁末六部殿最，得钱失民心（`junchen.js:232-275`） | 群雄"政策围绕资源稀缺与治理取舍"（`:45`）的现成机制样板 |
| **派系度量** | `partyHeat` 单一标量 + 各党占比 | 群雄若保留"关系仅影响相关事务"，不宜照搬 `partyHeat` 的全局季损 |

> 切忌照搬：日月将沉的 `Math.random` 裸掷（`00-OVERVIEW.md:105`）与"派系自动流转入党/不党"（`game.js:14920-14929`）在群雄 `rngState` 确定性方案与三类关系框架下均不适用。

---

## 6. 未验证项

1. **`game.js` 未整读**：本册只对官员/朝会/党争相关段做 grep+定段 Read；`game.js` 中尚存的官员相关工厂函数（如 `appointDo`、`vacateOffice`、`openOfficials` 的完整实现）**只按调用点与注释确认存在，未逐行核对**——grep `function appointDo|function vacateOffice|function openOfficials|function showChaoban` 无命中，说明它们多以 `window.xxx =` 或内联方式定义，**未验证**其定义位置与全文。
2. **`officials` 的完整运行时字段清单**：本册列出的动态字段来自零散赋值点，**可能不完整**；未做全量字段枚举扫描。
3. **`seedLocalOfficials` 的 `pin` 与命官 `pin` 落档**：生成官在种子对象中直接写 `pin`（`game.js:191`），命官 `pin` 由 `pinOf` 惰性钉档（`game.js:14052-14060`）——两者是否在存档/读档路径中一致回灌，**未验证**（`_loadRaw` 只校验 `officials` 是否为数组，`00-OVERVIEW.md:96` 附近）。
4. **游戏内实际效果平衡**：以上概率/系数均为源码静态值，**未在真实浏览器实测**其手感与联动（如粉饰、弹章、独大阈值）。
5. **`shiguan.js` 与 `bmrival.js`/`marriage.js` 的触发完整性**：某些 `sgUnlock` 触发点散布在其他模块（如 `haifen`/`marriage`/`nmrival` 内调用 `sgUnlock`），是否覆盖全部 12 卡未逐条追踪，**未验证**。
6. **南明模式**：`nmrival.js` 依赖 `nanming.js` 的 `NM_RIVAL/NM_REGIMES/nmOwnerOf`，这些符号的定义与语义属 06 分册（`data.js/nanming.js`），本册**未展开**。
7. **群雄侧映射**：`docs/GAMEPLAY_DECISIONS.md:41-46` 自述"这是待定草案，尤其地方席位须按实际辖区校准"，故 §5 的 64 席映射属**待定对照组**，非群雄现行定稿。
