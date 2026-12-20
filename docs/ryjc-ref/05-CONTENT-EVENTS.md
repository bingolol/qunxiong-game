# 内容与事件（分册 05）

> 覆盖文件：`日月将沉-ref/arcs.js`、`mifu.js`、`mifu2.js`、`dialogue.js`、`achievements.js`、`tianxia.js`、`ad.js`
> 上层总报告：`docs/ryjc-ref/00-OVERVIEW.md`（§7 数据建模与内容包、§10 分册索引）
> 说明：本分册只做「读码取证」，所有结论附 `文件:行号`；`mifu2.js`（351KB）与 `mifu.js`（102KB）按「先读头部结构、再抽样」方式分析，未整读。凡无法确证处标「未验证」。

---

## 1. 子系统职责

《日月将沉：崇祯元年》的内容层由 7 个独立脚本构成，彼此通过**全局单状态 `S`** 与 **`window` 松挂载**（`if(typeof zsTick==='function')`）耦合。核心引擎在 `game.js`，这 7 个文件是「内容包 / 表现层 / 埋点层」：

| 文件 | 角色 | 是否含引擎 |
|---|---|---|
| `arcs.js` | 剧情链：上一季的选择挂旗，后季按旗出幕 | 含（`arcTick` / `arcCourtItems`） |
| `mifu.js` | 微服私访**引擎 + 主内容池** | 含（`_mfDraw` / `mifuGo` / `mifuDo`） |
| `mifu2.js` | 微服私访**内容扩容包**（任务/奇货/鬼市/斗诗/夜市/海捕/奇遇/批次事件） | 无（依赖 mifu.js 开放的内功） |
| `dialogue.js` | 对话引擎 B：人格外推 + 台词矩阵 + 召对/廷辩 | 含（`zhaodui` / `tryTingbian`） |
| `achievements.js` | TapTap 成就埋点（静默容错） | 含（本地态 + SDK 转发） |
| `tianxia.js` | 天下事随机事件库（**纯数据，无引擎**） | 无 |
| `ad.js` | TapTap 激励视频广告封装 + 游戏内奖励挂钩 | 含（`RYJC_ADS.rewarded`） |

关键分工原则：
- **`arcs.js` 的头部注释明确其三段定位**——「镜一 定场 / 镜二 过滤 / 镜三 剧情链」（`arcs.js:1-4`）。它是「选择有下文」的机制载体，不生产文案池。
- **`mifu.js` 与 `mifu2.js` 是「引擎 / 内容」两层**：`mifu.js` 头部定义引擎与主池（`mifu.js:1-4`），脚本末尾把内功暴露给第二部（`mifu.js:896-898`）：
  ```js
  G._mf = _mf; G._mfCtx = _mfCtx; G._mfKnow = _mfKnow; G._mfCity2 = _mfCity; G._mfSee = _mfSee; G._mfModal = _mfModal;
  G._mfCodexGet = _mfCodexGet; G._MFU_CODEX = MFU_CODEX; G._mfBg = _mfBg; G._ZONE_ILLU = ZONE_ILLU; G._ZONE_NAME = ZONE_NAME;
  ```
  `mifu2.js` 头部亦自陈「依赖 mifu.js 开放的 window._mf 系列内功」（`mifu2.js:1-5`）。
- **`tianxia.js` 纯数据、引擎在 `game.js`**：实测该文件仅 272 行、只含 `const TIANXIA_EVENTS` / `HUANGMING_TASKS` / `SHENGXIN` 等数据表，无 `tryTianxia` 之类的抽取函数（季抽去重见 §2.5）。
- **`ad.js` 是「可插拔变现层」**，其头部「设计约法（永不违反）」声明：广告只给予「向前的资源」，永不读取/撤销/改写任何已做出的历史决策（`ad.js:1-4`）。

---

## 2. 逐文件分析

### 2.1 `arcs.js`：剧情弧（镜三 剧情链）

**条目结构**：`ARCS` 为数组，每项 `{ id, cond:()=>bool, tick:(st,report,cur)=>{...}, steps:[{mem:(st,cur)=>({id,from,title,text,choices:[{t,hint,fn}]})}] }`（定义见 `arcs.js:53-178`）。`steps[].mem` 在**到幕之季**被渲染成一份「奏折」（`arcCourtItems`），`tick` 则每季做「持续效果」（`arcTick`）。

**条目数量**：实测 **6 个剧情弧**（`arcs.js:55` `arc_jin`、`arcs.js:77` `arc_jin2`、`arcs.js:88` `arc_lx`、`arcs.js:115` `arc_gb`、`arcs.js:132` `arc_kh`、`arcs.js:155` `arc_hz`）。grep `{ id:'arc_` 全文件 = **20**（6 弧 + 14 个 step 内嵌 `mem` 的 `id`，如 `arc_jin0`、`arc_jin1`）。逐弧：
| id | 主题 | cond 触发条件（`arcs.js`） |
|---|---|---|
| `arc_jin` | 晋商通虏 | `S.flags.jinEventAt && !jinClosed && !liaoRetaken`（L56） |
| `arc_jin2` | 晋商案·余波 | `jinClosed && !S.arcs.arc_jin`（L78） |
| `arc_lx` | 辽饷之累 | `!liaoRetaken && !jianzhouFallen && year>=1629`（L89） |
| `arc_gb` | 国本之议 | `year>=1630 && !taiziNJ && !gbOut`（L116） |
| `arc_kh` | 开海之后 | `(S.seaOpen||1)>=3`（L133） |
| `arc_hz` | 海战链（v232） | `(S.seaOpen||1)>=2 && year>=1632`（L156） |

**引擎 `arcTick`**（`arcs.js:181-193`）：
```js
window.arcTick = function(report){
  if(!S || S.dead || S.nmMode || S.nanming) return;
  S.arcs = S.arcs||{};
  const cur = (S.year||1627)*10+(S.quarter||1);
  ARCS.forEach(a=>{
    try{
      const st = S.arcs[a.id];
      if(st && st.done) return;
      if(!st){ if(a.cond()) S.arcs[a.id] = {step:0, dueQ:cur}; return; }
      if(a.tick) a.tick(st, report, cur);
    }catch(e){ console.error('arcTick', a.id, e); }
  });
};
```
逻辑：**首季只「建档挂旗」**（`cond()` 为真则写入 `S.arcs[a.id]={step:0,dueQ:cur}`），**在建档后才逐季调 `tick`**——即「上一季的选择挂旗，后季按旗出幕」。

**到幕渲染 `arcCourtItems`**（`arcs.js:195-211`）：对未完成弧取 `a.steps[st.step]`，按 `st.dueQ`/`st.shownQ` 判「是否到本季且未展示」，到幕即 `out.push(step.mem(st,cur))` 汇入御前朝会。

**完整条目示例（`arc_jin`，`arcs.js:55-75`，节选）**：
```js
{ id:'arc_jin',
  cond:()=> !!(S.flags&&S.flags.jinEventAt) && !S.flags.jinClosed && !S.flags.liaoRetaken,
  tick:(st, report, cur)=>{
    if(S.flags.jinClosed){ st.done=1; return; }
    const q=S.forces&&S.forces.qing; if(q && (q.men||0)<(window._qingCap?window._qingCap():30)) q.men=+(q.men+0.3).toFixed(1);   // 通虏未绝，虏势暗长
    if((S.quarter||1)===1 && !st.done) report.push('<span class="warn">厂卫岁报：晋商通虏未绝——建虏军中铁器粮布，半出张家口驼队。案悬不结，是为养痈。</span>');
  },
  steps:[
    { mem:(st,cur)=>({ id:'arc_jin0', from:'东厂', title:'晋商愈肆 · 缇骑再报',
      text:'缇骑出张家口回报：范氏等见朝廷迟迟不动，以为得计——驼队夜行愈肆……厂卫请旨：收网否？',
      choices:[
        {t:'即日收网，抄没问罪', hint:'国库+90 · 士绅−8 · 厂卫−4 · 虏势大挫（兵−1.5万）', fn:()=>{ /* 设 S.flags.jinClosed=true; S.arcs.arc_jin.done=1; */ }},
        {t:'仍羁縻之，徐图后举', hint:'国库+12 · 然虏得接济益壮，后必有悔', fn:()=>{ /* st.dueQ=cur+4; 延后四季再出 */ }},
      ]})},
    ...
  ]},
```
要点：**选择直接改写 `S.flags`（如 `jinClosed`）与全局数值（`treasury/gentry/authority/forces.qing.men`）**，并可用 `st.dueQ=cur+N` **把下一幕推迟 N 季**（`arcs.js:67,73`），形成真正的「多幕时间轴」。

### 2.2 `mifu.js`：微服私访（引擎 + 主池）

**性质判定：微服私访，不是「密疏」**。三条硬证据：
1. 头部标题明写「**名城微服**（v233）：**朱老五逛京师**」（`mifu.js:2`）；
2. `const ALIAS = '朱老五'`（`mifu.js:7`）——皇帝化名；
3. 进街过渡语含「你换上青布直裰，粘上短须，从东华门溜出来」（`mifu.js:664`），出宫提示见 `mifu.js:839` 附近。

**季限**：头部注释 v233 写「每季三次」（`mifu.js:3`），但引擎实测为 **每季五趟**——`function _mfLeft(){ return Math.max(0, 5-_mf().used); } // v234：每季五趟`（`mifu.js:36`）。**头部注释为旧值，引擎为准（5 趟）**。

**状态字段**（`_mf()`，`mifu.js:12-35`）：`used/trip/know(相识度)/fan(繁华)/qi(民气)/seen/npc/codex/rumors/chains/goods/tasks/renyi/yanluo/wen/wanted/qihuo`。季序键 `_qk = year*10+quarter`，每季清零 `used`（`mifu.js:15`）。

**主内容池（本文件）**：
- `MFU_ZONES` **7 热区**（`mifu.js:58-66`）：`chaguan/jiuguan/liuli/tianqiao/zhengyang/badahu/shuntian`（茶馆/酒肆/琉璃厂/天桥/正阳门外/八大胡同/顺天府前）。
- `MFU_RUMORS` **11 条**（`mifu.js:69-81`），`real:1` 真报 / `real:0` 讹传，约三成讹传（头部注释 `mifu.js:68`）。
- `MFU_CODEX` **60 条**（`mifu.js:114` 起）：分类 `吃食25 + 风物节令15 + 本朝成就20`（grep 计数：`cat:'吃食'`=25、`cat:'风物节令'`=15、`cat:'本朝成就'`=20）。分类表 `MFU_CODEX_CATS` 共 6 类（`mifu.js:113`），其余三类在 mifu2 补入（见 §2.3）。
- `MFU_EVENTS` **50 条**（`mifu.js:237` 起声明 + `mifu.js:396` 追加）：`mj01–mj25`（民生疾苦 25）+ `bs01–bs25`（市井百态 25），grep `\{id:'(mj|bs)\d`=50。
- `MFU_CHAINS` **15 条链式后账**（`mifu.js:557-592`），键形如 `'laojun:reported'`、`'mainv:saved'`。

**单条目结构**（`mifu.js:237` 头部注释给出上下文契约）：
```js
/* C: {zone, call, tier, npc(id,name), chain(key,val,dueQ), codex(id), know(n), city(df,dq)} */
{id:'mj01', zone:['tianqiao','zhengyang'], w:9, cond:()=>(S.year>=1632||_seasonCold()),
 txt:C=>`隆冬的风跟刀子似的。城墙根下蹲着个冻僵的老军……`,
 choices:[
  {t:'扶他去暖处，给他一锭银子', hint:'内帑−1 · 民心+2——你背上一个老人', fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-1); S.people=Math.min(100,(S.people||50)+2); C.npc('laojun','冻倒的老军'); return '老军捧着银子……'; }},
  {t:'记下他的姓名卫所，回宫着有司存问', hint:'相识度+1', fx:C=>{ C.know(1); C.chain('laojun','reported',2); return '……（两季后有下文）'; }},
 ]},
```
即：`zone`（可出没热区）+ `w`（权重）+ `cond`（触发条件）+ `txt(C)`（正文）+ `choices[{t,hint,fx(C)}]`；效果通过上下文 `C` 调用 `C.know/C.city/C.npc/C.chain/C.codex`，直接改 `S` 各键。多幕事件用 `nodes:{start:{txt,choices:[{...,next}]}}`（引擎 `_mfRenderNode`，`mifu.js:765`）。

**抽取引擎 `_mfDraw`**（`mifu.js:613-658`），优先级链：
```
① 事件链到期优先 _mfChainDue()            → mifu.js:616
② 茶馆/酒肆 35% 撞传闻 _mfRumor()         → mifu.js:618
③ 街坊所托 window._mfTaskHere(zone)（mifu2）→ mifu.js:623
④ 夜市走夜池 window.MFU_NIGHT_EVENTS       → mifu.js:626
⑤ 身份暴露 window._mfExposeDraw(zone)      → mifu.js:642
⑥ 主池 + MFU_EXTRA_EVENTS + MFU_EVENT_UPGRADE 合并加权抽取 → mifu.js:645-657
```
第⑥步把 `MFU_EVENTS.concat(_extra)`，再用升级表 `Object.assign({},e,_up[e.id])` **把旧事件替换为多幕升级版**（`mifu.js:647`）。池空返回 `{id:'quiet'}`（`mifu.js:653`）。

**上下文与暴露**：`_mfCtx(zone)`（`mifu.js:605-612`）构造 `{zone,call,tier,know,city,npc,chain}`；`mifu.js:896-898` 把 `_mf/_mfCtx/_mfKnow/_mfCity2/_mfSee/_mfModal/_mfCodexGet/_MFU_CODEX/_mfBg/_ZONE_ILLU/_ZONE_NAME` 暴露给 mifu2。

**广告点**：`G.mifuAdStroll/mifuAdTea/mifuAdStory`（`mifu.js:847-883`）各自调 `RYJC_ADS.rewarded(...)`。

### 2.3 `mifu2.js`：微服私访·第二部（内容扩容包）

**分工**：不含引擎，全部挂到 `window` 供 mifu.js 的 `_mfDraw` 调用。头部自陈覆盖 11 类扩展（`mifu2.js:1-5`）：「残页弹窗、街坊所托、奇货铺与鬼市、斗诗酒令、海捕文书、奇遇、夜市、节令、身份暴露、名声两途、旧事件多幕升级」。

**主要子系统与行号**：
| 模块 | 行号 | 规模 |
|---|---|---|
| 名声两途（仁义/阎罗）`_mfFame` | `mifu2.js:14-25` | 2 途 |
| 残页弹窗链 `_mfAfterDo`（覆盖 mifu.js 退化版） | `mifu2.js:28-49` | — |
| 街坊所托 `MFU_TASK_NPCS`(7名)/`MFU_TASK_TPL`(4类) | `mifu2.js:56-107` | 4 类模板(find/word/solve/visit) |
| 奇货铺 `MFU_SHOP_POOL` | `mifu2.js:163` | 14 件（`real:false` 膺品混入） |
| 鬼市 `MFU_GHOST_POOL` | `mifu2.js:224` | 8 件 |
| 斗诗 `MFU_POEMS` | `mifu2.js:372` | 50 条 |
| 灯谜 `MFU_RIDDLES` | `mifu2.js:451` | 12 条 |
| 海捕 `MFU_WANTED` | `mifu2.js:490` | 6 名 |
| 奇遇 `MFU_EXTRA.push`（含 `haibu_enc_*`循环） | `mifu2.js:500-565` | 6+ 奇遇链 |
| 夜池 `MFU_NIGHT` | `mifu2.js:620` | 专属夜事件 |
| 身份暴露 | `mifu2.js:766` | — |
| 第一批扩容 `MFU_EXTRA.push` | `mifu2.js:787-1092` | **+49 件**（注释 v235：七区铺满，各 7 件） |
| 旧事件多幕升级 `MFU_UPGRADE` | `mifu2.js:1098-1252` | 10 件（注释「10件示范」） |
| 第二批扩容 `EX.push(pk2_*)` | `mifu2.js:1275+` | **+220 件** |

**图鉴追加**：`mifu2.js:1254-1260` 向 `MFU_CODEX` push **5 条**（`fw_guci/cs_huntunye/fw_guishi/fw_doushi/qh_jianbao`，grep `cat:'` = 5）。故**图鉴合计 = 60(主库) + 5 = 65**。
> 注：分册起草时曾用组合正则 `{id:'(cs_|fw_|cj_)` 在 mifu.js 得到 75，与逐类直读（25+15+20=60）冲突；以**逐类直读为准（60）**，75 记为坏正则，已弃用。

**第二批分区（`mifu2.js:1266-1277` 注释）**：茶馆28 / 酒馆28 / 琉璃厂26 / 天桥34 / 正阳门30 / 八大胡同20 / 顺天府22 / 通用多区20 + 夜市12 + 链式后账7。`pk2_` 前缀 grep = **220**。

**暴露给引擎**（`mifu2.js:1093-1098,1252`）：`G.MFU_EXTRA_EVENTS / MFU_NIGHT_EVENTS / MFU_GHOST_POOL / MFU_EVENT_UPGRADE`。

**条目计数**：grep `^\s*\{id:'` 全文件 = **299**（含主池扩容、任务、海捕、多幕升级等结构；非去重后的「可抽事件」数）。

### 2.4 `dialogue.js`：对话引擎 B（人格外推 + 台词矩阵）

**人格外推 `dlgPersona(o)`**（`dialogue.js:17-25`）：**不加新字段**，由 `忠心/贪墨/才能` 三字段推出**六型**：
```js
if(loy<30) return 'yuan';    // 怨望
if(gr>=55) return 'jian';    // 奸猾
if(gr<20 && ab>=68) return 'gang';  // 亢直
if(loy>=70) return 'zhong';  // 忠谨
if(ab<45) return 'yong';     // 庸懦
return 'chang';              // 常人
```
`PERSONA_TXT` 给出中文名（`dialogue.js:26`）。

**台词矩阵 `DLG`**（`const DLG` 于 `dialogue.js:29`）。**基础 16 场景**：`appoint/dismiss/zd_open/zd_ctx/zd_wen/zd_chi/zd_tan/zd_nuo/promise_kept/promise_broken/tb_a/tb_b/impeach/deathbed/mem_grace/mem_grudge`（键行号 L31/40/49/58/67/76/85/94/103/107/111/120/130/139/148/151）。**二期追加 4 场景**（`DLG.xxx=`）：`sendoff/return_win/return_lose/court_memo`（`dialogue.js:368/376/384/392`）。**共 20 场景**，每格每型 **4 条轮换**。`promise_kept/promise_broken/mem_grace/mem_grudge` 用 `any` 键（不分人格）。

**变量填充与防重**：
- `_fill(t,o,ctx)`（`dialogue.js:157-164`）替换 `${name}/${prov}/${ill}/${trouble}/${promise}/${fac}/${facB}/${nameA}`；
- `dlgSay(scene,o,ctx)`（`dialogue.js:165-173`）：`o._dlgLast[scene]` 记上次台词，**同人同景不重复**——先从 cell 过滤掉上次那句，再从剩余池随机取。

**与事件的关系**：对话不自己触发事件，而是被**召对 / 廷辩 / 任免**三类流程调用，并回写与事件同源的全局状态：
- `zhaodui(id)`（`dialogue.js:201`）：官员卡「召对奏事」，四柄（温谕/斥责/试探/许诺）→ `zdAct`（`dialogue.js:232`）；
- `zdPromise/zdFulfill`（`dialogue.js:277/291`）+ `zdTick(report)`（`dialogue.js:304`）季结查约；
- `tryTingbian`（`dialogue.js:325-361`）党争炽时两党魁当廷互劾，陛下左袒/右袒/各罚/廷杖；
- `dlgMark(o,kind,n)`（`dialogue.js:413-421`）写 `_grace/_grudge` **恩怨记忆网**（「一恩销一怨」），`dlgMemEcho`（`dialogue.js:424`）、`dlgSayAs`（`dialogue.js:401`）按恩怨覆盖人格复用台词；
- `_jiaoa`（`dialogue.js:179`）/`_dangyuN`（`dialogue.js:184`）：v232「名臣姿态·桀骜难驯」，才高心未附者温谕/践约收效减半。

### 2.5 `tianxia.js` + `game.js`：天下事 / 皇命（纯数据 + 外置引擎）

**`tianxia.js` 纯数据**（272 行）：
- `TIANXIA_EVENTS`（`tianxia.js:4-213`）：grep `{cat:'` = **60**。头部注释「50条」（`tianxia.js:1`），实测 60（原始 50 + V95 增补 10）。分类：灾异8 / 祥瑞7 / 民瘼8 / 士林7 / 边事8 / 宫廷6 / 市井6 = 50，另加边报/异闻/海疆等 10。
  **单条结构**：`{cat, title, text, ok:S=>bool, ch:[{t, fx:{key:val}, log}]}`（`tianxia.js:6-9`）。**边事示例**（`tianxia.js:115-140`）：蒙古诸部来市 / 西番入贡马 / 红毛夷泊澎湖 / 倭船飘至 / 番僧求入贡 / 边将杀降 / 海寇掠福建 / 土司争袭——每条均给三选一（或多选），效果走 `applyEffect` 键（`people/treasury/grain/fanbu/foreign/authority…`）。
- `HUANGMING_TASKS`（`tianxia.js:218-254`）：grep `{id:'hm_` = **35**。**头部注释「30条」为过时值，实测 35**。结构 `{id,title,text,ck:S=>bool,rw,rwTxt}`。
- 名池：`FANGXIAN_NAMES` **40 名**（`tianxia.js:257`）、`FANGXIAN_TRAITS` **16 条**（`tianxia.js:258`）、`CAOZE_TRAITS` **12 条**（`tianxia.js:260`）。
- `SHENGXIN`（`tianxia.js:263-272`）：**8 类** `war/poor/rich/crisis/calm/victory/late/young`，逐类实测计数 10/8/5/8/10/6/8/4 = **59 条**（头部注释「60条」，实测 59）。

**引擎在 `game.js`**：
- `tryTianxia()`（`game.js:11203-11226`）：`Math.random()<0.35` 跳过本季；**去重用 `S.flags.txUsed`**；池空则 `S.flags.txUsed=[]` 重置（**抽干洗牌**）；命中后 `memorial({tag:'天下事 · '+ev.cat, ...})`，选项效果走 `applyEffect(c.fx,true)`。
- `huangmingTick(report)`（`game.js:11229-11249`）：验旧命 → 每季换新命，去重用 `S.flags.hmUsed`，同样**抽干洗牌**。
- `shengxinLine()`（`game.js:11187-11200`）按局势取 `SHENGXIN` 一类；`S.huangming` 用于顶栏显示（`game.js:2887`）。

### 2.6 `achievements.js`：TapTap 成就埋点（全读，82 行）

**静默容错**：头部声明「无 SDK 环境一律跳过」（`achievements.js:2`）。本地态存 `localStorage['ryjc_ach']`（`achievements.js:6,9-10`）。

**`manager()`**（`achievements.js:12-26`）：经 `tap.createAchievementManager({toastEnable:true})` 取管理器，并 `registerListener(onAchievementSuccess/Failure)`。

**`STEP_MAX`（分步阈值）**（`achievements.js:29`）：
```js
const STEP_MAX = { ach_vassal3: 3, ach_zhixia3: 3, ach_jinyi: 5 };
```

**`pushProgress(id,n)`**（`achievements.js:31-42`）：依次尝试 `updateAchievement / setAchievementProgress / incrementAchievement / updateAchievementProgress`，**皆无则到阈值一次性 `unlock`**。

**`unlock(id)`**（`achievements.js:44-50`）：写 `state.done[id]=true` + `persist()` + `m.unlockAchievement({achievementId:id})` + `checkPerfect()`。

**`ALL` 清单**（`achievements.js:52-54`）：**23 项**——`ach_start, ach_first_win, ach_liaodong, ach_mie_jin, ach_japan, ach_mongol, ach_vassal3, ach_zhixia3, ach_keju, ach_treasury, ach_jinyi, ach_heir, ach_1644, ach_ending, nm_start, nm_m1, nm_m2, nm_m3, nm_dzx, nm_beifa1, nm_lianlu, nm_10y, nm_jiangyin_fall`（后半 9 项为「南明九成就」）。`checkPerfect()`（`achievements.js:55-62`）在 `ALL.every(done)` 时解锁隐藏成就 **`ach_perfect`（全勤）**，故**可解锁总数 = 24**。

**对外接口 `window.RYJC_ACH`**（`achievements.js:64-81`）：
- `track: unlock`——一次性解锁；
- `step(key,n)`——设进度 n，达 `STEP_MAX` 即解锁，否则 `pushProgress` 上云；
- `add(key)`——**跨局累计 +1**，同样达阈解锁（用于 `ach_vassal3/ach_zhixia3/ach_jinyi` 这类累计型）。

### 2.7 `ad.js`：TapTap 激励视频广告（可插拔变现层）

**性质判定：TapTap 小游戏平台的「激励视频广告」封装**，非插屏、非 banner。证据：头部「广告位：Tap 小游戏用平台固定激励位（**横屏 1054323 / 竖屏 1054324**）」（`ad.js:8`）；核心 API 为 `tap.createRewardedVideoAd` / `wx.createRewardedVideoAd`（`ad.js:45-46`）。浏览器无 `tap` 时回退 demo（5 秒模拟，`ad.js:7,219`）。

**接口面 `window.RYJC_ADS`**（`ad.js:13-26`）：
```js
window.RYJC_ADS = {
  provider: 'taptap', mediaId: '1105498',
  adUnitId: '1054323',   // 横屏默认；竖屏用 1054324
  adUnitIdPort: '1054324',
  _adUnit(){ /* 按 portrait-mode / orientPref() 选竖屏位 */ },
  rewarded(slot, cb){ /* cb(ok, reason), reason:'ended'|'closed'|'fail'|'busy' */ },
  _taptapRewarded(slot, cb){ ... }
};
```
- `rewarded(slot,cb)`（`ad.js:29-42`）：**观片前先 `save(true)` 落盘**（防全屏时 webview 被回收），`cb(ok,reason)` 的 `reason ∈ {ended, closed, fail, busy}`；成功后若弹窗犹存则 `_modalRefresh()` 重绘（`ad.js:34-36`）。
- `_taptapRewarded`（`ad.js:44+`）：三重兜底——**总看门狗 90s**（`ad.js:84-91`）、**加载挂起狗 25s**（`ad.js:94-101`）、**首挫重载一次 + 换广告位兜底一次**（`ad.js:102-113`）；用毕即弃、下次重建（`ad.js:74-77`）。
- `_resumeGuard`：前台恢复时按墙钟 `_t0` 判悬置时长强解锁（`ad.js:66-67`）。
- 组件未载时 `_adUnavailable()` 明示「请刷新或重启，赏格不失」（`ad.js:11-12`）。

**游戏内奖励挂钩点（`window.watchAd*`，仅列接口不深挖）**——`ad.js` 内定义 **20 个**（含 1 个别名）：

| 函数 | 广告位 slot | 行号 |
|---|---|---|
| `watchAdSeason` | 季末邸报·内帑贴补 | L292 |
| `watchAdReroll3` / `watchAdReroll`(别名) | 天命掷签·再得三掷 | L310 / L322 |
| `watchAdRerollGood` | 天命掷签·必出上签 | L325 |
| `watchAdPickTalent` | 天命掷签·定向改签 | L338 |
| `watchAdRevive` | 崇祯驾崩·南明继统 | L348 |
| `watchAdBailout` | 皇商捐输·救急钱粮 | L363 |
| `watchAdJunxu` | 军需急征·漕粮济军 | L390 |
| `watchAdTribute` | 万国来朝·加倍笑纳 | L408 |
| `watchAdConquest` | 奏凯·普天同庆 | L431 |
| `watchAdTalent` | 先帝托梦·天赋点 | L452 |
| `watchAdKeju` | 殿试·重核朱卷 | L468 |
| `watchAdBattleSave` | 败军之际·收拢残兵 | L488 |
| `watchAdLoot` | 军前献纳·缴获翻倍 | L507 |
| `watchAdExpress` | 加急塘报·先机 | L523 |
| `watchAdForge` | 军械局·开炉赶造 | L551 |
| `watchAdHarvest` | 季末彩蛋·丰岁润色 | L571 |
| `watchAdWenKe` | 文王课·再占一签 | L702 |
| `watchAdMutiny` | 哗变加饷·内帑济军 | L718 |
| `watchAdSuppress` | 诏抚弹压·持节安民 | L741 |

另在 `mifu.js` 内有 3 个微服广告点：`mifuAdStroll(机会+2)` / `mifuAdTea(精力+20)` / `mifuAdStory(必得有效传闻+图鉴)`（`mifu.js:847-883`）。

---

## 3. 事件/剧情/对话三层的分工与调用链

三层内容各司其职，通过全局 `S` 与「挂旗—到幕」机制串联：

**① 剧情层（`arcs.js`，长线）**：跨季记忆的主角。一季的选择写 `S.flags.*`（如 `jinClosed` / `lxLevy` / `gbOut`），触发条件 `cond()` 检查这些旗标；`arcTick` 每季扫描，**首次建 `S.arcs[id]` 档案（dueQ 定时）**，到期由 `arcCourtItems` 生成「到幕之折」汇入朝会。选择可 `st.dueQ=cur+N` 推迟后续幕，形成多幕时间轴。

**② 随机事件层（`tianxia.js` + `game.js`，短线）**：`tryTianxia()` 每季以 35% 概率跳过、否则抽 1 件，用 `S.flags.txUsed` 去重、抽干洗牌；`huangmingTick` 同法出「皇命」。这类事件**一次性**，效果直接过 `applyEffect`，不留旗标。

**③ 微服层（`mifu.js` + `mifu2.js`，沉浸线）**：「朱老五逛京师」把随机事件做成**带上下文与人情账的街市遭遇**。`_mfDraw` 优先级：链到期 > 传闻 > 街坊所托 > 夜市 > 身份暴露 > 主池。选项可写链旗 `C.chain(key,val,dueQ)`，到期由 `MFU_CHAINS` 兑现为「后账」——与 `arcs.js` 的「挂旗—到幕」**同构**，但周期短（数季）、对象是市井 NPC 而非朝堂。

**④ 对话层（`dialogue.js`，覆盖全层）**：不产生新事件，而是为上述三层（尤其是**朝会召对、任免、党争**）提供「活人感」台词。调用链为 `zhaodui → zdAct(四柄) → 写 _grace/_grudge → zdTick 季结查约`，或 `tryTingbian → 两党魁 tb_a/tb_b`。`dlgMark` 的恩怨账使同一个官员在不同场合说出**带历史记忆**的话（`dlgSayAs` 按恩怨覆盖人格）。

**⑤ 表现/变现层（`ad.js` / `achievements.js`）**：`ad.js` 在剧情/战争/结算各处提供「向前资源」的激励视频点（20 个 `watchAd*`）；`achievements.js` 在关键里程碑（开国/灭金/南明九成就/全勤）埋点。两者都**只读不改历史决策**（`ad.js:2-4` 的设计约法）。

**共享脊柱**：所有内容层都挂在 `game.js` 的**季末 `endSeason` 串行 tick 链**上，向同一个 `report[]` 文本数组推字；`arcTick`、`tryTianxia`、`huangmingTick`、`zdTick` 均为该链上的节点（分册 04 与总报告 §4.2 有管线位置）。

---

## 4. 内容规模统计表

| 文件 | 统计项 | 数量 | 取证方式（文件:行号 / grep） |
|---|---|---|---|
| `arcs.js` | 剧情弧 `ARCS` 条目 | **6** | grep `{ id:'arc_`=20；直读 6 弧（L55/77/88/115/132/155） |
| `arcs.js` | step 内嵌 `mem` id | 14 | 20 − 6 |
| `mifu.js` | 热区 `MFU_ZONES` | **7** | L58-66 |
| `mifu.js` | 传闻 `MFU_RUMORS` | **11** | L69-81 |
| `mifu.js` | 风物图鉴 `MFU_CODEX`（主库） | **60** | L114 起；grep `cat:'吃食'`=25 / `风物节令`=15 / `本朝成就`=20 |
| `mifu.js` | 街市事件 `MFU_EVENTS` | **50** | grep `{id:'(mj|bs)\d`=50 |
| `mifu.js` | 链式后账 `MFU_CHAINS` | **15** | L557-592 直读键数 |
| `mifu.js` | 季限 | **5 趟/季** | L36（头部注释 v233 写「三次」为旧值） |
| `mifu2.js` | 图鉴追加 | **5** | L1254-1260；grep `cat:'`=5 |
| `mifu2.js` | 主池扩容·第一批 | **49** | 注释 L787（v235，七区铺满） |
| `mifu2.js` | 主池扩容·第二批 `pk2_` | **220** | grep `{id:'pk2_`=220；注释 L1266 |
| `mifu2.js` | 斗诗 `MFU_POEMS` / 灯谜 `MFU_RIDDLES` | **50 / 12** | L372 / L451；grep `{q:'`=62 |
| `mifu2.js` | 奇货铺 / 鬼市 / 海捕 | **14 / 8 / 6** | L163 / L224 / L490 |
| `mifu2.js` | 旧事件多幕升级 `MFU_UPGRADE` | **10** | L1098-1252 |
| `mifu2.js` | 结构条目 `{id:'`（全文件） | **299** | grep `^\s*\{id:'`=299 |
| `dialogue.js` | 对话场景 `DLG` | **20** | 基础 16（L29-154）+ 追加 4（L368/376/384/392） |
| `dialogue.js` | 人格型 | **6** | L17-25（yuan/jian/gang/zhong/yong/chang） |
| `achievements.js` | `ALL` 成就清单 | **23** | L52-54 |
| `achievements.js` | 可解锁总数（含 `ach_perfect`） | **24** | L55-62 |
| `achievements.js` | `STEP_MAX` 分步阈值 | **3** | L29 |
| `tianxia.js` | 天下事 `TIANXIA_EVENTS` | **60** | grep `{cat:'`=60（头部注释 50 为旧值） |
| `tianxia.js` | 皇命 `HUANGMING_TASKS` | **35** | grep `{id:'hm_`=35（头部注释 30 为旧值） |
| `tianxia.js` | 圣心 `SHENGXIN` | **59（8 类）** | L263-272 逐类计数（头部注释 60） |
| `tianxia.js` | 名池 `FANGXIAN_NAMES` / `FANGXIAN_TRAITS` / `CAOZE_TRAITS` | **40 / 16 / 12** | L257 / L258 / L260 |
| `ad.js` | 游戏内奖励挂钩 `window.watchAd*` | **20**（含 1 别名） | grep `^window.watchAd`=20 行 |
| `ad.js` | 微服广告点（在 mifu.js） | **3** | `mifu.js:847-883` |

**微服事件总量级（估算）**：主池 50 + 第一批 49 + 第二批 220 ≈ **319 件**（`mifu2.js` 注释自称「冲 350 总量」，`mifu2.js:1266`），另有传闻 11、链式后账 15、图鉴 65、任务/奇货/鬼市/斗诗/灯谜/海捕等子系统条目。**`mifu2.js` 结构条目 299（grep）与「319 件事件」口径不同**（299 含非事件结构），两数均如实列出，不强行统一。

---

## 5. 对《群雄》的参考点

1. **「挂旗—到幕」的时间轴协议**（`arcs.js` 的 `cond→建档（dueQ）→tick→到幕`）：把「一次性事件」升级为「跨季有后文的剧情链」。可复刻为本项目「政策/剧情多季回响」的通用机制：选择写旗标 → 首季建档定 dueQ → 到期生成奏折 → `st.dueQ=cur+N` 推迟。
2. **「抽干洗牌」去重**（`game.js:11203` `txUsed` / `mifu.js` `seen`）：本局内不重复、池空自动重置。比「加权随机」更能保证长局内的内容新鲜度，且实现极简。
3. **引擎/内容两层拆分**（`mifu.js` 引擎 + `mifu2.js` 纯追加）：第二部**只往 `window` 推数据、复用第一部的上下文内功**，新增 269 件事件不改引擎。这是本项目「模块并行、内容扩容」可直接借用的组织法——**内容包不持有引擎，只映射到已知钩子**。
4. **人格外推不加字段**（`dialogue.js:17-25`）：由既有 `loyalty/graft/ability` 三分量推出六型行为，**避免为「性格」新增状态字段**。符合本项目「归属唯一真相源、门面不加键」的约束。
5. **上下文对象 `C` 收口副作用**（`mifu.js:605-612`）：事件选项不直接摸全局，而是经 `C.know/C.city/C.npc/C.chain/C.codex`；便于埋点、随机测试与权限收束。
6. **恩怨记忆网**（`dialogue.js:413-421` `_grace/_grudge`，「一恩销一怨」）：给 NPC 加「知遇账/记恨账」，使对话与决策**带历史记忆**，是低成本「活人感」方案。
7. **广告层的硬约束**（`ad.js:2-4`）：变现点只「给予向前的资源」，**永不改写已做出的历史决策**；并有 90s 看门狗 / 25s 挂起狗 / 重试+换位 / 观片前落盘四重兜底。若本项目接广告，这套「不改历史 + 多重兜底」值得照搬。
8. **成就分步累计口径**（`achievements.js` 的 `step/add` 双通道 + `STEP_MAX`）：区分「单局一次性」（track）与「跨局累计」（add），并把后台进度接口抽象成「依次尝试四个可能 API，皆无则本地判阈」，**对 SDK 差异鲁棒**。

---

## 6. 未验证项

1. **`mifu2.js` 精确行数**：因文件 351KB 禁止整读，未取精确总行数；仅以结构 grep（`^\s*\{id:'`=299）与分区注释定位。**行数额度「未验证」**。
2. **`MFU_CODEX` 的「75」坏计数**：组合正则 `{id:'(cs_|fw_|cj_)` 在 mifu.js 得 75，与逐类直读 60 冲突；结论采信逐类直读（60），75 归因坏正则，**未再交叉验证**（标「未验证」）。
3. **圣心 `SHENGXIN` 口径**：头部注释「60条」，逐类实测 59；是注释四舍五入还是确有 1 条被合并，**未逐条比对**（标「未验证」）。
4. **`ad.js` 精确行数**：未取（因 `\n` 正则报错与整读限制）；其接口面、看门狗数值、20 个 `watchAd*` 均已按行号取证，唯**总行数「未验证」**。
5. **`mifu.js` 多幕 `nodes` 事件的完整清单**：仅抽样确认 `_mfRenderNode`（`mifu.js:765`）与若干 `nodes:{start:{...}}` 用法，**未穷举全部多幕事件条目**（标「未验证」）。
6. **`arcs.js` step 内嵌 `mem` id 的精确区分**：20 = 6 弧 + 14 step，为本报告推断口径；若存在嵌套 `mem` 的二次 `id`，拆分可能偏差（标「未验证」）。
7. **`tianxia.js` 增补 10 条的分类归属**：头部注释只列 7 类共 50，另 10 条归入「边报/异闻/海疆」，为抽样推断，**未逐条核对 `cat` 取值**（标「未验证」）。
