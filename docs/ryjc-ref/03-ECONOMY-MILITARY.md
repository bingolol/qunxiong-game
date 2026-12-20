# 经济与军事（分册 03）

> 覆盖文件：`日月将沉-ref/game.js`（经济军事段）、`日月将沉-ref/armychips.js`（190 行）、`日月将沉-ref/zei.js`（1034 行）、`日月将沉-ref/dufu.js`（435 行）
> 上层总报告：`docs/ryjc-ref/00-OVERVIEW.md`（§5.1/§5.2/§5.4）
> 分析对象：`日月将沉-ref/`（CDN build v243 / 2.0.43，**未混淆完整源码**）
> 证据口径：每条结论附 `文件:行号`；关键公式贴源码（每段 ≤20 行）；无法实测/确认者标「未验证」。
> `game.js` 共 22,528 行，本册**未整读**，全部经 Grep 定位 + 分段 Read。

---

## 1. 子系统职责

| 子系统 | 承载文件 | 核心职责 | 关键入口 |
|---|---|---|---|
| 财政收支 | `game.js` | 田赋实收、军费/官俸/宗禄/宫廷支出、双货币 | `_calcSeasonIncome` `_seasonPay` |
| 建设与工业 | `game.js` v85 段 | 屯田/粮仓/书院/卫所/市集/河工/敖仓/兵仗局/牧马监/船坞 | `BUILDINGS` `settleBuildings` |
| 征兵与军队 | `game.js` | 兵种、征募队列、移防队列、卫所↔野战军调拨/裁汰、武备库存 | `KIND_META` `recruitQueue` `marchQueue` `arms` |
| 战力与战斗 | `game.js` | 明军总战力、单场胜率、阶段制战役推进 | `mingPower` `pOf` `warApplyResult` |
| 敌军心智 | `zei.js` | 流寇雪球、后金破绽、蒙古墙头草、他国记仇、压力曲线 | `zeiTick` `yaliTick` |
| 军队可视化 | `armychips.js` | 地图覆盖层兵牌/进军箭头/战役气泡（纯 UI） | `_refreshChips` `_syncChips` |
| 督抚人事 | `dufu.js` | 总督/巡抚任免与季效、内廷（司礼监/锦衣卫/东厂） | `dufuTick` `neitingTick` |

**架构定位**：经济军事**没有独立模块**，经济结算与军事逻辑绝大多数内联在 `game.js`，作为季末结算脊柱（`endSeason`）的固定节点；`zei.js`/`dufu.js` 是软挂载内容包（`typeof xxTick==='function'` 守卫），`armychips.js` 是纯显示层。

---

## 2. 逐文件分析

### 2.1 `game.js` 经济段

**双货币**：`treasury`（国库/公款）与 `neichu`（内帑/私帑）。面板自述「国库是公款、内帑是体己——赈赏用内帑直达不招清议」（`game.js:8150`）。开局字段 `treasury`/`neichu`/`grain`/`gold` 见 `game.js:213-214,236`。

**一、田赋实收 `_calcSeasonIncome()`（`game.js:8012-8084`）**

流程：逐省累加税基 `taxBase`，再乘一连串全局系数，最后乘税档 `taxK`。

- 逐省折扣（`game.js:8016-8060`）：失土/藩属/南明敌体省直接 `return` 不入；户口系数 `popN/popN0`；动乱 >70 打 0.6、>55 打 0.85；灾伤按 `disasterLv` 0.45/0.65/0.8 并连灾再 ×0.7；兵燹 `ruin`、虏掠 `_raidTax`、永平之踞、土司未归流 ×0.3、土地兼并、财赋省 ×1.08、流寇蹂躏折档（`men≥3 → ×0.25`）等。
- 求和与基础项：

```js
// game.js:8059-8067
    taxBase += taxN * f;
  });
  let income = Math.round(taxBase*0.08) + Math.round(S.gentry*0.28) + (tlv('cang')>=2?5:0) + (tlv('cang')>=4?8:0);
  if(hasTech('yibian')) income = Math.round(income*1.12);
  const huShang = _liubuBest('户');
  if(huShang){
    const add = huShang.o.ability>=80?6:huShang.o.ability>=70?3:1;
    income += Math.round(add * huShang.w);
  } else income = Math.max(40, income-4);
```

- 全局折损三系数 + 难度 + 税档（**士绅 `gentryCut` / 忠诚 `loyCut` / 贪墨 `graftCut`**）：

```js
// game.js:8068-8075
  const graftCut = 1 - avgGraft()/250;
  const g0 = Math.max(0, Math.min(100, S.gentry===undefined?50:S.gentry));
  const gentryCut = g0 >= 40 ? 1 : (0.55 + 0.45*(g0/40));
  const loyCut = avgLoyalty() < 40 ? 0.88 : (avgLoyalty() < 55 ? 0.95 : 1);
  const diffK = S.diff==='easy' ? 1.1 : (S.diff==='hard' ? 0.90 : (S.diff==='iron' ? 0.85 : 1.02));
  income = Math.round(income * graftCut * gentryCut * loyCut * diffK);
  const taxK = [0.72, 0.88, 1, 1.18, 1.38][S.taxRate===undefined?2:S.taxRate];   // 赋税五档：轻徭/减赋/常赋/加派/横征
  income = Math.round(income * taxK);
```

- 尾项（`game.js:8076-8083`）：盐课 `saltIncome()`（`4 + saltLv*4`，见 `game.js:8129`）、清丈/裁冗新政 +4/+2、弘光旧线 ×0.6、南明里程碑 ×1.15。
- 返回 `{income, graftCut, gentryCut, loyCut, taxK}`（`game.js:8083`）。

**二、支出 `_seasonPay()`（`game.js:7394-7437`）**

```js
// game.js:7396-7406（军饷与口粮）
  let payTroops=0, ration=0, bu=0, qi=0, shui=0, pao=0, localMen=0;
  (S.forces&&S.forces.ming||[]).forEach(m=>{
    const k=m.kind||'bu';
    const wPay = m._local?0.22:1, wGr = m._local?0.35:1;        // 卫所额设：银折三成、粮折四成弱
    const meta=KIND_META[k]||KIND_META.bu;
    const cavK = k==='qi' ? (m.cavType==='zhong'?1.3:0.9) : 1;   // v241 重骑饷厚、轻骑饷薄
    payTroops += m.men*meta.pay*wPay*cavK;
    ration += m.men*meta.grain*wGr*cavK;
    if(m._local) localMen += m.men;
    ...
```

- 三/六部户兵尚书能力可省 3~6%（`game.js:7417-7422`）；`zsPayK()` 治世包饷银分档（`game.js:7423`）。
- 基础支出 `payBase = 40 + round(S.army*0.3)`（`game.js:7424`）。
- **宗禄 `clanPay`**：与季入挂钩，约为季入一成、随 `clanBloat` 孽增、议裁每级大减：

```js
// game.js:7427-7430
  const _clanInc = _calcSeasonIncome().income;
  const _clanBase = Math.max(10, Math.min(80, Math.round(_clanInc*0.09*(1+(S.clanBloat||0)))));
  const clanPay = Math.max(2, Math.round(_clanBase * [1, 0.55, 0.22][Math.min(2,clanCut)]));
  payBase += clanPay;
```

- 辽事既定/边患大减则九边常费缓（`game.js:7432-7433`）；总支出 `pay = payBase + payTroops`（`game.js:7434`），返回 `{pay, ration, men, payTroops, payBase, clanPay}`（`game.js:7436`）。

> **口径区分（重要）**：`_treasuryFlavorRows()`（`game.js:8085-8094`）返回的是**面板展示用的固定行**（九边 229 / 官俸 62 / 宗禄 116 / 宫廷 20 / 杂项 28，见 `game.js:8092`），**不是实算公式**；实算只看 `_calcSeasonIncome().income − _seasonPay().pay`（`openTreasury` 里 `realInc`/`realOut`，`game.js:8155-8158`）。

**三、税档 ↔ 民心/户口联动（`game.js:16737-16769`）**

```js
// game.js:16740-16748
  const _popK = [1.003,1.001,1,0.999,0.997][S.taxRate];
  if(_popK!==1){
    Object.keys(S.provinces||{}).forEach(n=>{
      const d=S.provinces[n];
      if(!d||d._dominion||d.lostTo||(d.lostAtStart&&!(S.flags&&S.flags.liaoRetaken))||d.occupied||d.daxi) return;
      if(!d.popN) return;
      if(_popK>1 && (d.unrest||30)>=60) return;
      d.popN=+(d.popN*_popK).toFixed(1);
    });
  }
```

- 税档 0/1 民心 +2/+1；税档 3 民心 −1、3 省动乱 +1；税档 4 民心 −3、士绅 −1、5 省动乱 +1、随机 3 名官员贪墨 +2（`game.js:16750-16769`）。
- 年度税档差 4（0↔4）：户口每季 ×1.003 vs ×0.997，即年化 +1.2% vs −1.2%（**未验证**：是否另有户口自然增长项，本册未定位到）。

### 2.2 `game.js` 军事段

**一、兵种 `KIND_META`（`game.js:7286-7291`）**

```js
// game.js:7286-7291
const KIND_META = {
  bu:   {name:'步军', pay:2.1, grain:1.0, tip:'州县卫所步卒，征剿守城通用'},
  qi:   {name:'边骑', pay:2.8, grain:1.4, tip:'北地马军，耗饷更巨，野战冲锋'},
  shui: {name:'水师', pay:3.0, grain:0.85, tip:'沿海舟师（东江诸岛驻防之师亦属之）…'},
  pao:  {name:'炮军', pay:3.2, grain:1.1, tip:'红衣炮队，攻坚摧城无双；然挽运迟缓，涉海无用'},
};
```

> 总报告 §5.2 写 `KIND_META` 在 L7280，**实际在 L7286**（L7280-7285 是上一函数尾与常量池/沿海沿边省表 `COAST_PROVS`/`FRONTIER_PROVS`）。

- 兵种准入 `_provKinds()`（`game.js:7293-7300`）：步军处处可募；边骑限沿边/辽东/蒙古各部；水师限沿海；炮军需 `hasTech('hongyi')`。
- 骑分轻重：`cavType` 重骑（甲骑具装，远征营/三边）饷 ×1.3、轻骑 ×0.9（`game.js:7401,7309-7310`）。

**二、`forces` 三阵营结构**

- `S.forces.ming` = 明军花名册数组（每军 `{id,name,kind,men,supply,morale,prov,_local,_garrison,equip,vet,ghost,cavType}`）；`S.forces.rebels[省名]` = 流寇；`S.forces.qing` = 后金（单对象 `{men}`）。开局由 `FORCES_INIT` 深拷贝（`game.js:228`、`data.js:1422`）。
- 后金兵势上限 `_qingCap()`：`min(54, 36+max(0,y-1632)*2)`，铁案 ×1.25 / 困难 ×1.12 / 简易 ×0.85（`game.js:6841-6847`）。

**三、征兵：`_recruitPreview()`（`game.js:7504-7540`）**

```js
// game.js:7513-7527
  const base = [0, 0.55, 0.9, 1.25][intensity] || 0.55;
  let k = 1;
  k *= 0.65 + auth/200;
  k *= 0.7 + localM/200;
  k *= 0.75 + people/250;
  k *= Math.max(0.45, 1 - graft/180);
  k *= Math.min(1.15, 0.7 + Math.max(0,S.treasury)/280);
  if(unrest>65) k *= 0.7;
  if((S.troops||0) >= _recruitSoftCap()) k *= 0.55;
  ...
  let men = Math.max(0.2, +(base * k).toFixed(1));
  men = Math.min(men, intensity===3?1.6:intensity===2?1.2:0.9);
```

- 户口闸：每季征募 ≤ 本省户口 0.5%（`popCap = popN*0.005`，`game.js:7530`）。
- 计价 `unitS={bu:6,qi:12,shui:10,pao:15}`、`unitG={bu:4,qi:6,shui:3,pao:5}`；`silver=(加档+men*unitS)*(国库<80?1.15:1)`（`game.js:7532-7535`）。
- 募法三档 `RECRUIT_METHODS`（勾军/常募/厚饷，`game.js:7634-7638`）——勾军省费但士气 −8、动乱 +3；厚饷费银倍六但士气 +8、补给 +5。
- 队列：`S.recruitQueue.push({prov,men,kind,cavType,silver,grain,orderedKey})`（`game.js:7745-7751`），**下季入伍**（`resolveRecruitQueue`，`game.js:7813-7900`；在途上限 `RECRUIT_MAX_PENDING=3`，`game.js:7282`）。入伍时按 `1-graft/220` 折损实得（`game.js:7842`）。
- 兵力上限：`_recruitHardCap()=max(28, round(天下户口*0.0045*(1+0.03*qingou)))`（`game.js:1263`），软上限 ×0.8（`game.js:1264`）。
- 武库闸：成军需甲仗 ≥ 半数，否则不可征（`game.js:7736`）；骑兵需马、炮军需火器（`game.js:7738-7739`）。

**四、移防 `marchQueue` 与成本 `_marchCost()`（`game.js:4121-4139`）**

```js
// game.js:4132-4138
  const grain = Math.round(men * (5 + hops*3.5) * (kind==='qi'?1.15:kind==='shui'?0.9:1) * (farDom?1.1:1));
  const silver = Math.round(men * (2.5 + hops*1.5) * (farDom?1.1:1));
  const energy = Math.min(12, 2 + hops + (men>=3?2:0));
  const seasons = hops>=4 ? 2 : 1;
  const unrestPeak = _marchPathUnrest(from, to);
  const attrition = unrestPeak>70 ? 0.12 : unrestPeak>55 ? 0.06 : 0.02;
  return {hops, grain, silver, energy, seasons, attrition, unrestPeak};
```

- 常量军（京营/关宁/三边/东江/新军）留基干 0.5 万不可调（`_coreForceRemnant`，`game.js:4140-4142`）；移防在途上限 2 路（会师 5 路，`game.js:4377-4380`）。
- 抽空本省（余 <1.5 万且动乱 >45）→ 本省动乱 +6（`game.js:4347-4351`）。

**五、卫所↔野战军调拨（`game.js:7181-7216`）**

`forceGarTransferAsk`：自 `_garrison`（额设卫所）抽军户之丁补入同兵种**非卫所**经制军，原地留戍底 0.3 万，费从屯田（本省有屯田省力一半）；甲械按比例随迁。

**六、裁汰/撤编**

- 裁军 `forceDisbandAll`（`game.js:6872-6905`）：每军裁 `min(men-floor, men*0.15)`，`refund = want*meta.pay*2.2`，士气 −3、民心 −2、军心 −1；被裁兵丁转业安置（归农或为盗，`game.js:6869`）。
- 单军裁 `forceDisbandOne`（`game.js:6906-6938`）：`refund = want*meta.pay*2.5`，比例缴械回库（`game.js:6918-6922`）。
- 卫所裁 `forceDisbandGar`（`game.js:7218+`）：每季每军一行，裁 0.2 万，留戍底 0.3。
- 撤编 `forceDisbandFull`（`game.js:6941+`）：除名军册、退饷较厚、**不可复聚**；核心五镇不可撤。
- 基干底线 `_disbandRemnant`：五镇 1.5 万、余 0.5 万（`game.js:6835-6838`）。

**七、`arms{jia,huo,ma}` 与 `ships`**

```js
// game.js:21747-21752
function armsInit(){
  if(!S.arms) S.arms = {jia:24, huo:6, ma:5};
  if(!S.ships) S.ships = {sha:24, fu:14, pj:0, jb:0};
  if(!S.buildQ) S.buildQ = [];
  return S.arms;
}
```

- 每军可自带精养 `m.equip{jia,huo,ma}`，配比随兵种 `_equipRatio`（步 1/0.35/0.15、骑重 1.2/0.1/1.2、水 0.6/0.45/0，`game.js:21906-21908`）。
- 空饷 v207③：册载 ≠ 实兵，`realMen = men*(1-ghost)`；`ghost` 默认京营 0.25、东江 0.22、卫所 0.3、新军 0（`game.js:22482-22499`）；逐季 +0.004~0.012 上浮（`ghostQuarter`，`game.js:22500-22510`）。

### 2.3 `armychips.js`（军队卡片 UI，纯显示层）

**是什么**：地图**覆盖层**（HTML overlay 贴在 `.map-safe-matte` 上，与 SVG 同盒裁切），绘制三类元素——明军兵牌、叛军灰黑牌、进军箭头 + 战役气泡。文件头自述 v171（`armychips.js:1-4`）。

**职责与接口（对外零规则依赖）**：
- 数据归集 `collect()`（`armychips.js:36-83`）：读 `S.forces.ming`（卫所额设未起募者不上图，`armychips.js:43`）、`S.forces.rebels`、`S.marchQueue`（移防虚线箭头）、`S.expedition/expedition2`（进军箭头 + 气泡）；**纯读**，不写 `S`。
- 两个对外函数：`window._refreshChips()`（数据变才重建 DOM，`armychips.js:88-127`）与 `window._syncChips()`（逐帧只写 transform/path，`armychips.js:130-184`）。
- 坐标换算用 `MapHit.frameOf` + `svg._view` + `MapHit.sliceK`（`mapToMatte`，`armychips.js:13-21`）——与总报告 §6 的 mask 命中同源；性能上有帧缓存（`svg._frameC`，`armychips.js:137`）与「一帧一次 gBCR」防抖。
- **判定**：`armychips.js` **不含**任何战力/经济规则，只是军事状态的呈现层。气泡显示 `ex.p`（胜算）（`armychips.js:107-110`）。

### 2.4 `zei.js`（敌军活人化，1034 行，软挂载）

**定位**（文件头 `zei.js:1-11`）：学「反叛公司」——敌方有活人感、每局不同。四大块：流寇心智 `S.zeiMind`、后金 `S.qingMind`、蒙古 `S.mgLean`、他国 `S.foreignMind`。挂载：`endSeason` 调 `zeiTick`（warzoneTick 之后，`game.js:16696`）+ `yaliTick`（`game.js:16697`）。

**一、难度参数 `_DP()`（`zei.js:20-26`）**

```js
// zei.js:20-26
function _DP(){
  const d = S.diff||'normal';
  if(d==='easy') return {soilT:82, campMax:2, mockK:0.5, growK:0.85, breachK:0.75, name:'太平'};
  if(d==='hard') return {soilT:60, campMax:3, mockK:1.45, growK:1.65, breachK:1.6, name:'日月将沉'};
  if(d==='iron') return {soilT:52, campMax:3, mockK:1.8, growK:1.9, breachK:1.85, name:'铁案'};
  return {soilT:72, campMax:2, mockK:1, growK:1.2, breachK:1.1, name:'中兴'};
}
```

**二、数据结构**

- `S.zeiMind`（`zei.js:66-70`）：`{chief:{name,title,fer,cun,amb,ab}, grudge:{shaJiang,fuErJiao,fangGuo}, desire, camps:[{prov,since,str,dead}], dormant:[{prov,men}], mocked:{}, dynasty, calmQ, pacified, qi}`。
- 渠帅性格三轴 `fer`凶悍/`cun`狡黠/`amb`志量 + `ab` 才略，每局随机（`_newChief`，`zei.js:47-61`）；渠魁池 `CHIEFS`（高迎祥/李自成/张献忠/罗汝才/马守应/贺一龙/王嘉胤/王大梁/蝎子块，`zei.js:28-32`）；死后入 `S.flags.deadRebels` 不还魂，诨号生成器组合数百（`rebAliasName`，`zei.js:38-46`）。
- **贼之气数 `qi`**（v240，`zei.js:62-91`）：上限 `_qiMax()` 简易 8/中 10/困难 12/铁案 14（`zei.js:65`）；斩渠魁 −1、捣老营 −2、捣大顺老营 −3；`qi≤0` 后：不复结营、不复蔓生、不建国号、新酋不登坛、蛰伏复聚迟缓（×0.4）。

**三、生贼土壤 `_soil(n)`（`zei.js:159-166`）**

```js
// zei.js:159-166
function _soil(n){
  const dd = (S.provinces||{})[n]; if(!dd || dd.lostTo || dd._dominion) return 0;
  let s = (dd.unrest||30)*0.9 + (dd.disaster?(dd.disasterLv==='严重'?26:dd.disasterLv==='中等'?20:12):0) + ((dd.disasterYrs||0)>=1?8:0) + ((S.taxRate||2)>=3?((S.taxRate||2)-2)*8:0);
  s -= ((dd.morale||50)-50)*0.4;
  if(dd.governor && (dd.governor.ability||50)>=70) s -= 8;
  if(_localMen(n)>=2) s -= 10;
  return Math.round(s);
}
```

> 核心设计：「**没有天灾，哪来的农民军**」——土壤四源 = 动乱 + 灾伤烈度 + 连灾 + **加派三饷**（税率 ≥3 每档 +8）。

**四、`zeiTick(report)` 主循环（`zei.js:169-303`）——八段**

`流寇雪球`：生→扰→据→蔓→强五步 + 韧性五律。

1. **据**（`zei.js:180-192`）：本省寇 `men≥1.5` 连踞 3 季 → 结老营 `camps.push({prov,since,str:1})`，寇 +0.5；受 `qi>0`、`camps.length<DP.campMax` 双闸。
2. **蔓**（`zei.js:193-217`）：老营满 2 季且 `rand<0.38*growK` → 向邻省分股（`PROV_ADJ` ∩ 寇域五省陕西/山西/河南/四川/湖广，`zei.js:175`）；老营 `str` 封顶 +0.3/季至 4。
3. **强/建国**（`zei.js:218-227`）：老营 `strSum≥4` 或失陷府 ≥6 且某寇 `men≥3` → 建国号（一次），皇威 −3。
4. **蛰伏复聚**（`zei.js:229-247`）：`dormant` 残部 `men += 0.18*growK*(气数尽?0.4:1)`；驻军 <1.5 万且 `men≥1` → 死灰复燃成军，动乱 +5。
5. **智能规避**（`zei.js:248-264`）：本省驻军 ≥3 万且 `rand<0.35` → 寇散 40% 入邻省蛰伏（敌进我退，拖垮军费）。
6. **两线联动**（`zei.js:265-274`）：后金 `men≥3` 且 `enemyRate≥0.75` 且 `rand<0.3*growK` → 中原寇 +0.3。
7. **加派嘴贱**（`zei.js:275-279`）：税档跨越到 ≥3 时触发一段「谢皇上赏的兵源」文案。
8. **弭平判定**（`zei.js:280-303`）：无大股、无活营、（气数尽 或 无蛰伏且土壤 < soilT−10）→ `calmQ++`；`calmQ≥6` → 献俘太庙（皇威 +8/军心 +5/民心 +4）。

**五、后金智能（`zei.js:305-367`）——破绽评估**

```js
// zei.js:311-328（破绽累加）
      let breach = 0;
      if(typeof FRONTIER_TOWNS!=='undefined'){
        breach += FRONTIER_TOWNS.filter(tw=>{ ... }).reduce((a,tw)=>{
          const g=(S.garrisons||{})[tw.id]||{}; const bd=g.bd&&(S.officials||[]).find(o=>o.id===g.bd);
          return a + ((bd&&!bd.dead&&!bd.jailed)?0.5:1);
        },0);
      }
      if((S.expedition&&S.expedition.tid)||(S.expedition2&&S.expedition2.tid)) breach += 3;      // 主力远征在野
      if((S.treasury||0)<60) breach += 2;
      const jy = (S.forces.ming||[]).find(m=>m.id==='jingying');
      if(!jy || (jy.men||0)<2) breach += 1.5;
      if((S.grain||0)<80) breach += 1;
      const chaos = Object.values(S.provinces||{}).filter(d=>d&&!d._dominion&&(d.unrest||0)>=65).length;
      if(chaos>=3) breach += 1;
```

- 和战转换：破绽 ≤2.5 且兵 ≥10 且年 ≥1630 → 递国书求和（玩家许和则 `enemyRate−0.25`，虏借和厉兵 +0.3/季，`zei.js:338-355`）。
- 战略层 `enemyRate` 向破绽收敛：`tgt = clamp(0.2 + breach*0.05*breachK, 0.08, 0.9)`，`enemyRate = enemyRate*0.7 + tgt*0.3`（`zei.js:357-359`）。
- 常态缮甲：`q.men += 0.16*growK`（`zei.js:336`）；另 `yaliTick` 年齿加码：≥1636 每季 +0.10、≥1632 +0.05（`zei.js:640-641`）。

**六、蒙古墙头草（`zei.js:369-399`）**

`S.mgLean` ∈ [-100,100]：金强（`qing.men≥14`）每季 −3；明有胜绩且 `rand<0.4` → +4；金求和 → +1。`≤-50` → `enemyRate+0.05` 并可能引虏入塞；`≥50` → `enemyRate−0.04` 并献马 ±0.2 万匹（`zei.js:374-396`）。

**七、他国记仇（`zei.js:401-420`）**：每年 Q4，被伐未服之国会发一封国书（`rand<0.3`）。

**八、剿败接线（非 tick，事件驱动）**

- `zeiOnRout`（`zei.js:423-473`）：大股 ≥1.5 万被击溃 → 30% 入蛰伏；老营所在省受重剿 → `camp.str−1`，`≤0` 则毁营（扣气数 2）；渠魁授首 → 新酋登坛（可能更强），气数尽则不登坛。
- `zeiCampAssault`（`zei.js:476-519`）：**攻毁老营**——耗国库 20/粮 14/精力 4，需本省驻军 ≥2 万；折兵 `0.2+str*0.1`（新军减半）；胜率 `rand < min(0.92, 0.35+ (localMen/(2+str*2))*0.4)`（`zei.js:496-497`）。
- `zeiFenRow`（`zei.js:522-560`）：省份面板「盗氛」行，按厂卫 `intel` 分精度（≥40 见实数、≥50 见蛰伏）；`zeiScout`（`zei.js:562-578`）花 4 银 2 精连侦四季；`zeiPursue`（`zei.js:580-621`）追剿蛰伏，胜率 `0.45 + min(0.25, (localMen-2)*0.08) + (情报?0.15)`。
- `yaliTick`（`zei.js:628+`）：压力曲线——皇太极年齿扩编 / 危机连环（荒→流→变）/ 威加海内。

**九、大顺老营**：由 `zhishi.js` 治世包承载（总报告 §5.4/§7 已述），`zei.js` 侧通过 `_zeiQiLoss(3,'捣大顺老营')` 扣气数呼应（`zei.js:63` 注释）。

### 2.5 `dufu.js`（督抚 + 内廷，435 行，软挂载）

**定位**（文件头 `dufu.js:1-5`，v173）：封疆人事 + 内廷三衙。挂载：`endSeason` 调 `dufuTick`（`game.js:16717`）与 `neitingTick`（`game.js:16718`）。

**一、总督数据 `CIV_VICS`（`dufu.js:22-29`）**：6 个总督辖区，各带 `provs[]` 与职责描述：

```js
// dufu.js:22-29
const CIV_VICS = [
  {id:'liangjiang', name:'两江总督', provs:['南直隶','江西'], desc:'财赋甲天下——督江南、江西钱粮漕务。'},
  {id:'minzhe', name:'闽浙总督', provs:['浙江','福建'], desc:'督浙闽——海疆、市舶、倭备系焉。'},
  {id:'huguang', name:'湖广总督', provs:['湖广'], desc:'天下粮仓——督湖广，弹压郧襄流民。'},
  {id:'liangguang', name:'两广总督', provs:['广东','广西'], desc:'督两广——岭海烟瘴，瑶僮土司杂处。'},
  {id:'yungui', name:'云贵总督', provs:['云南','贵州'], desc:'督万里边徼，土司之政在抚。'},
  {id:'sichuan', name:'四川总督', provs:['四川'], desc:'督四川——天府殷富，西南之藩屏。'}
];
```

**二、数据结构**：总督任免记于 `S.govGen[id]=官员id`（`dufu.js:361`）；巡抚为**官员本体字段** `o.post===省 && o.postRole==='巡抚'`（`dufu.js:367`）；内廷记于 `S.neiting{k:id}`，槽位 `NT_SLOTS`（`dufu.js:228`）。

**三、任免规则**：总督须三品以上（`pinOf≤3`），四品才望卓著者「资序稍逊」充数（`dufu.js:70-85`）；加衔出镇（阁臣/尚书遥领如故，`dufu.js:109-113`）；调换=替，旧人自解印回候选池（`dufu.js:100-101`）。

**四、季效 `dufuTick(report)`（`dufu.js:359-406`）**

```js
// dufu.js:366-373（巡抚季效）
  (S.officials||[]).forEach(o=>{
    if(!alive(o) || o.postRole!=='巡抚' || !o.post) return;
    const pd = S.provinces[o.post]; if(!pd || pd._dominion || pd.lostTo || pd.occupied || pd.daxi) return;
    xfN++; tax += 2;
    pd.unrest = Math.max(0, (pd.unrest||30)-1);
    if((o.ability||0)>=75){ pd.morale = Math.min(100,(pd.morale||50)+0.5); }
    calm.push(o.post);
  });
```

- 巡抚：每省钱粮 +2 万/季、动乱 −1、才 ≥75 民心 +0.5。
- 总督：辖省各 +1 万/季（`tax += 1`），才 ≥78 动乱 −1（`dufu.js:374-381`）。
- **府士绅骄横联动**（`dufu.js:382-402`）：省均府士绅 ≥70 且无强巡抚（才 ≥75）或无缇骑驻府 → 动乱每 2 季 +1。
- 税入 `S.treasury += tax`（`dufu.js:403`）。

**五、`neitingTick`（`dufu.js:408-434`）**：司礼监（`zy`）每 2 季宦官 +1、才 ≥65 厂卫 +1；才 ≥70 且皇威 <55 → 文官 −1（批红权渐重之隐忧）。锦衣卫 → 厂卫 +1、忠 <40 则跋扈。东厂 → 递减诏狱冷却。两班房（`bb1/bb2`）每季精力 +2。

---

## 3. 关键公式汇编

### 3.1 季入（田赋）`_calcSeasonIncome` —— 见 §2.1（`game.js:8012-8084`）

**结构**：
```
income = Σ_省( 税基 × 省折扣f ) × 0.08            // 田赋主体
       + S.gentry × 0.28                            // 士绅捐输
       + tlv('cang') 加成 (+5/+8)
       [+ 户部尚书才具加成]
       × 1.12(hasTech yibian)
       × graftCut(贪墨) × gentryCut(士绅) × loyCut(忠诚) × diffK(难度)
       × taxK[税档]                                  // [0.72,0.88,1,1.18,1.38]
       + 新政/盐课/太子南巡等尾项
```
`taxK=[0.72,0.88,1,1.18,1.38]` 已确证于 `game.js:8074`（与总报告 §5.1 一致）。

### 3.2 季出（军费+官俸+宗禄+宫廷）`_seasonPay` —— 见 §2.2（`game.js:7394-7437`）

**结构**：
```
payTroops = Σ军 men × KIND_META[k].pay × wPay(经制1/卫所0.22) × cavK(重1.3/轻0.9)
ration    = Σ军 men × KIND_META[k].grain × wGr(经制1/卫所0.35) × cavK
payBase   = 40 + round(S.army × 0.3)
          + clanPay (≈ 季入×0.09×(1+clanBloat)，议裁折 1/0.55/0.22)
          [− 复辽14 / − 边患缓6]
pay       = payBase + payTroops × 部省折 + zsPayK(治世包)
```
面板展示行（九边 229/官俸 62/宗禄 116/宫廷 20/杂项 28）为固定表 `_treasuryFlavorRows`，**非实算**（`game.js:8085-8094`）。

### 3.3 明军总战力 `mingPower(forSea)`（`game.js:10584-10598`）

```js
// game.js:10584-10597
function mingPower(forSea){
  if(!S.forces) return 10;
  _migrateForceKinds();
  let p = S.forces.ming.reduce((a,m)=>{
    const k = m.kind||'bu';
    const kindK = forSea
      ? (k==='shui'?1.35:k==='qi'?0.75:1)
      : (k==='qi'?(m.cavType==='zhong'?1.22:1.04):k==='shui'?0.72:1);
    const tierK = (typeof _armyTier==='function') ? _armyTier(m).mult : 1;
    const real = (typeof realMen==='function') ? realMen(m) : m.men;
    return a + real*(0.6+m.morale/250)*(0.6+m.supply/250)*kindK*tierK;
  }, 0);
  return +(p + S.army/8 + tec('jun')*1.5).toFixed(1);
}
```

即总战力 = Σ(实兵 × (0.6+士气/250) × (0.6+补给/250) × 兵种系数 × 分层系数) + 军心/8 + 格致科技×1.5。

### 3.4 单场胜率 `p0`（`pOf`，`game.js:10874-10923`）—— **完整公式**

```js
// game.js:10874-10923
  const pOf = (men,ab,strat)=>{
    const mkAll = _mingMenByKind();
    const pick = window._war && window._war.pick || {};
    let mk = {qi:0, shui:0, pao:0, all:0};
    (S.forces.ming||[]).forEach(m=>{
      if(pick[m.id]===false) return;
      const k=m.kind||'bu'; mk[k]=(mk[k]||0)+m.men; mk.all+=m.men;
    });
    if(mk.all<=0) mk = {qi:mkAll.qi, shui:mkAll.shui, pao:mkAll.pao||0, all:mkAll.all};
    const tot = Math.max(1, mk.all||S.troops||1);
    const siege = !t.sea && ((t.id==='liao' && w.stage>=1) || t.id==='beifa');
    const kindBoost = t.sea
      ? 1 + Math.min(0.28, (mk.shui/tot)*0.55)
      : 1 + Math.min(0.18, (mk.qi/tot)*0.4) + (siege?Math.min(0.15,((mk.pao||0)/tot)*0.5):0);
    const frac = men/Math.max(1,tot);
    const _ex = {jia:0,huo:0,ma:0};
    (S.forces.ming||[]).forEach(m=>{ if(pick[m.id]===false||!m.equip) return; _ex.jia+=m.equip.jia||0; _ex.huo+=m.equip.huo||0; _ex.ma+=m.equip.ma||0; });
    const eq = _equipAssess(men, {qi:(mk.qi||0)*frac, pao:(mk.pao||0)*frac}, {jia:+(_ex.jia*frac).toFixed(1), huo:+(_ex.huo*frac).toFixed(1), ma:+(_ex.ma*frac).toFixed(1)});
    window._war.eq = eq;
```

（紧接同函数下半段，`game.js:10898-10922`）：
```js
    const mp = men*1.9*kindBoost + S.army/8 + tec('jun')*1.5 + (ab-70)/25;
    let p0 = 0.5+(mp-ep)/(mp+ep) + ({steady:-0.05, rush:0.1, fire:0.08}[strat]||0) + intelBias
      + (typeof _frontierWarBonus==='function' ? _frontierWarBonus(t.id) : 0)   // 九边良将/总督
      + (typeof _warzoneEncircleBonus==='function' ? _warzoneEncircleBonus(t.id) : 0)   // 诸军合围
      + (typeof zsAdaptPenalty==='function' ? zsAdaptPenalty(t.id) : 0)   // 敌人学习
      + (S.diff==='easy'?0.07:S.diff==='hard'?-0.07:0);
    { const _w = window._war;
      const _gn = _w && _w.gens ? _w.gens[_w.gi] : null;
      const _gf = _gn && _gn.official ? _gn.official.faction : null;
      if(_gf && _gf!=='中立' && (S.guoben===undefined?80:S.guoben)<20){
        p0 -= 0.04;
        const bossJailed = (S.officials||[]).some(o=>o.jailed && !o.dead && (o.faction||'').split('·')[0]===_gf);
        const grudge = S.flags && S.flags['grudge_'+_gf] && (S.year*10+S.quarter) <= S.flags['grudge_'+_gf];
        if(bossJailed || grudge){ p0 -= 0.05; _w.partyPenalty = 0.09; }
        else _w.partyPenalty = 0.04;
      } else if(_w) _w.partyPenalty = 0;
    }
```

（同函数末段，`game.js:10910-10922`）：
```js
    p0 *= (0.55+0.45*eq.sat);
    const ratio = mp/Math.max(1, ep);
    if(ratio<0.8) p0 = Math.min(p0, 0.05+ratio*0.4);
    if(t.sea){ const shK = Math.min(1, _shipPower()/Math.max(1,men*4)); window._war.shipK = +shK.toFixed(2); p0 *= (0.6+0.4*shK); }
    if(t.storm) p0 -= 0.12;
    if(t.sea && mk.shui<1.5) p0 -= 0.08;
    return Math.max(0.05, Math.min(0.95, p0));
  };
```

**`p0` 修正项全清单**（自上而下）：
1. 基础对抗项 `0.5 + (mp−ep)/(mp+ep)`，`mp = men×1.9×kindBoost + S.army/8 + tec('jun')×1.5 + (ab−70)/25`。
2. 兵种构成加成 `kindBoost`：海战看水军占比 ×0.55（封顶 +0.28）、陆战看边骑 ×0.4（封顶 +0.18）、攻坚看炮军 ×0.5（封顶 +0.15）。
3. 方略：持重 −0.05 / 疾进 +0.1 / 火攻 +0.08。
4. 情报 `intelBias`：厂卫 ≥70 → +0.06；30~70 → 0；<30 → −0.08（`game.js:10873`）。
5. 九边良将 `_frontierWarBonus`、诸军合围 `_warzoneEncircleBonus`、敌人学习 `zsAdaptPenalty`（三处外部函数，本期未展开）。
6. 难度：简易 +0.07 / 困难 −0.07。
7. **军队党争化**：非中立主帅且国本 <20 → 基础 −0.04；党魁系狱/怀恨者再 −0.05。
8. **武备满足度** `eq.sat` → `p0 ×= (0.55+0.45×sat)`。
9. **以寡击众闸**：`mp/ep<0.8` → `p0 ≤ 0.05+ratio×0.4`。
10. 海战船力 `shK = _shipPower()/(men×4)` → `p0 ×= (0.6+0.4×shK)`；风暴 −0.12；水军不足 1.5 万 −0.08。
11. 输出夹取 `[0.05, 0.95]`。

> **与总报告 §5.2 的口径**：总报告称 p0 段为「L10881-10922」——实际 `pOf` 函数自 `game.js:10874` 起，公式主体在 L10898-10922；**不冲突，仅为行号区间略窄**。

### 3.5 单场胜负落账 `warApplyResult`（`game.js:12678-12763`）

- 胜：`w.stage++`（阶段推进），`ex.men *= (1−lossPct)`，皇威 +`min(10,3+stage)`、军心 +`min(8,2+stage)`、`enemyRate−0.03`、缴获 `2+stage*2` 万入太仓；`stage≥stages.length` → `warFinal`（`game.js:12683-12725`）。
- 败：`lossStreak++`，按累计战损分档（小挫 tier0 / 败绩 tier1 / 大衄 tier2 / 覆军 tier3，`game.js:12734-12742`），大衄以上主帅或殁（`game.js:12747`），全军覆没则 `warReturn`（`game.js:12748-12756`）。
- **阶段制战役推进**：`endSeason` 里 `warReport()` → 每季一战；显示层进度条/气泡见 `exCardOf`（`game.js:10624-10636`）。胜则克地深入、败则损兵滞师（`game.js:10630-10632` 文案）。**发起时**快门胜率 `p = p0`，辽役粮道不固再 −0.15（`game.js:11080-11085`）。

### 3.6 建设 `BUILDINGS` 清单与数据结构（`game.js:21753-21764`）

```js
// game.js:21753-21764
const BUILDINGS = {
  tuntian:  {name:'屯田',     cost:15, grain:30, q:2, max:3, desc:'…每级：粮+1.2/季'},
  liangcang:{name:'粮仓',     cost:12, grain:10, q:2, max:2, desc:'…灾时每级：动乱-1.5/季'},
  shuyuan:  {name:'书院',     cost:18, grain:0,  q:3, max:1, desc:'兴教育才——士绅渐附'},
  weisuo:   {name:'卫所城寨', cost:20, grain:15, q:3, max:2, desc:'…每级：动乱-0.5/季'},
  shiji:    {name:'市集',     cost:14, grain:0,  q:2, max:2, desc:'…每级：季税+1万两'},
  hegong:   {name:'河工',     cost:22, grain:20, q:3, max:1, desc:'疏河筑堤——水旱之患易解'},
  aocang:   {name:'敖仓',     cost:16, grain:8,  q:2, max:2, desc:'…每级减陈粮霉耗一成五（至多六成）'},
  bingzhang:{name:'兵仗局',   cost:25, grain:10, q:3, max:1, desc:'…每季甲仗+0.8万套、火器+0.3万'},
  muma:     {name:'牧马监',   cost:20, grain:25, q:3, max:1, north:true,  desc:'…每季战马+0.4万匹（惟北方）'},
  chuanwu:  {name:'船坞',     cost:30, grain:15, q:4, max:2, coast:true,  desc:'…每季成福船二艘'},
};
```

- 数据结构：省侧 `dd.bld[k]=等级`；在建队列 `S.buildQ=[{prov,type,left,dom}]`（`game.js:21818`）。
- 并兴上限 `buildCapMax()`：`min(8, 5 + floor((天下口−14300)/1500))`（`game.js:21767-21772`）。
- 兴工费：`realCost = cost + round(cost*max(0,(graft-30)/100))`（贪墨浮冒，`game.js:21813-21817`）。
- **季末产出** `settleBuildings`（`game.js:21824-21893`）：
  - 工期 `b.left--`，`≤0` 落成、`baigong +2`。
  - 屯田 `S.grain += 1.2*级`；卫所城寨 `unrest −0.5*级`；粮仓（灾时）`unrest −1.5*级、grain +1*级`；河工解水旱；书院 `gentry +0.2*级`。
  - 兵仗局：`jia += 0.8*处数（封顶80），huo += huoRate*处数（上限 8+神机数*8）；`（`game.js:21860-21868`）。
  - 牧马监 `ma += 0.4*处数（封顶40）`；船坞 `福船 += 2*处数`，官窑铸炮且 ≥2 坞 → 炮舰 `min(2, floor(处数/2))`。
  - 市集 `S.treasury += 市集总级数`（`game.js:21891`）。

### 3.7 武备满足度 `_equipAssess`（`game.js:21895-21902`）

```js
// game.js:21895-21902
function _equipAssess(men, mk, extra){
  armsInit();
  const need = {jia:+men.toFixed(1), ma:+((mk.qi||0)*0.8).toFixed(1), huo:+(((mk.pao||0)*0.6)+men*0.12).toFixed(1)};
  const ex = extra||{};
  const s=(h,w)=>w<=0?1:Math.min(1,h/w);
  const sat = Math.min(s(S.arms.jia+(ex.jia||0),need.jia), s(S.arms.ma+(ex.ma||0),need.ma), s(S.arms.huo+(ex.huo||0),need.huo));
  return {need, sat:+sat.toFixed(2)};
}
```

满足度取「甲/火/马」三短板最小值——**最短板见仗**。

### 3.8 军队分层 `_armyTier`（`game.js:22470-22477`）与实兵 `realMen`（`game.js:22499`）

```js
// game.js:22470-22477
function _armyTier(m){
  const sc = (m.morale||50)*0.55 + (m.supply||50)*0.35 + (S.armsQ===undefined?55:S.armsQ)*0.1;
  const vet = _vetOf(m);
  if(sc>=80 && vet>=3) return {k:'wang', name:'王牌', mult:1.22, color:'#6a3a8a'};
  if(sc>=72 && vet>=2) return {k:'jing', name:'精锐', mult:1.12, color:'#8a5a20'};
  if(sc>=48) return {k:'kan',  name:'堪战', mult:1.00, color:'#4a6a3a'};
  return {k:'tian', name:'填线', mult:0.85, color:'#a03a2a'};
}
```
```js
// game.js:22495-22499
function _ghostOf(m){
  if(m.ghost===undefined || m.ghost===null) m.ghost = GHOST_DEFAULT(m);
  return m.ghost;
}
function realMen(m){ return +((m.men||0)*(1-_ghostOf(m))).toFixed(2); }
```

- 战力标签 = 士气 0.55 + 补给 0.35 + 军器成色 0.1 阈值 + 军格 `vet`；军格四等 `VET_NAME=['练营','老兵','精锐','王牌']`（`game.js:22433`），**王牌天下不过八万**（`_wangpaiMen`，`game.js:22446-22449`）。

---

## 4. 数据流（季末结算中的经济军事节点）

`endSeason`（`game.js:16668`）先过门槛 `if(!S.courtDone){ tip('尚未举行大朝会…'); return; }`（`game.js:16669`），随后 40+ 节点串行，全部向同一 `report[]` 推文本。

**与本册相关节点顺序（`game.js:16677-16769`）**：

```
[16677] resolveRecruitQueue  ← 上季征募令本季末入伍
[16678] resolveMarchQueue    ← 移防抵达
[16682] settleBuildings      ← 工期推进 + 兵仗局/牧马监/船坞产出（进 S.arms / S.ships / S.grain）
[16695] warzoneTick          ← 战争纵深
[16696] zeiTick              ← 流寇雪球 / 后金破绽 / 蒙古墙头草
[16697] yaliTick             ← 压力曲线
[16712] garrisonTick         ← 九边：镇将弹压 / 缺俸
[16717] dufuTick             ← 督抚钱粮 + 府士绅骄横
[16726] _calcSeasonIncome    ← 田赋实收
[16732] _seasonPay           ← 军费+官俸+宗禄
[16734] bal = income - upkeep → (国库<0 且 tlv('cang')≥1 再 ×0.9) → S.treasury += bal
[16740] _popK 户口季息
[16750] 税档 0/1/3/4 民心与动乱季效
```

**关键衔接点**：

- 收支结果只写 `S.treasury`（`game.js:16736`），**不改 `S.grain`**（漕粮另由漕粮折算/屯田/赈济增减）。
- `_seasonPay()` 内部**回引** `_calcSeasonIncome()` 算宗禄（`game.js:7427`）——两函数互相依赖，存在耦合（`_seasonPay` 依赖季入，季入不依赖支出）。
- `zei.js` 与 `dufu.js` 的 tick 都**只读经济状态**（`S.treasury/S.grain/S.taxRate`）并写各自子对象（`S.zeiMind` / `S.govGen`），与主收支**无直接写入冲突**。
- 军事推进在结算后由 `afterSeason`（`game.js:11098`）驱动 `warReport()` → `warApplyResult`；

---

## 5. 对《群雄》的参考点

| 维度 | 日月将沉做法（证据） | 对《群雄》的建议 |
|---|---|---|
| **税档↔民心↔户口 三位一体** | `taxK[5]` 乘季入，`_popK[5]` 乘户口，民心/动乱按档分派（`game.js:8074,16740,16750-16769`） | 群雄四资源可设「税档」一个旋钮，同时牵动银两、民心、人口——**单一决策多资源后果**，比分散按钮更强 |
| **士绅折损 `gentryCut`** | 士绅 <40 → 季入 ×(0.55~1)（`game.js:8070`） | 「士绅抗税解法在政治不在砸钱」——把名望/士绅做成**收入乘数**，而非单独资源 |
| **贪墨/忠诚折损** | `graftCut=1−贪墨/250`、`loyCut=0.88~1`（`game.js:8068-8071`） | 群雄可把「吏治」折算为固定比例损耗，避免隐性随机 |
| **双货币** | `treasury` 公款 / `neichu` 私帑（`game.js:8150`） | 群雄若无内帑可**不引入**；但「内帑直达不招清议」的**政治成本差异**值得借鉴 |
| **军费=兵种×人数×卫所折** | `payTroops=Σ men×meta.pay×wPay×cavK`（`game.js:7398-7404`） | 群雄「兵力」资源可细化为军费公式，卫所/野战分层折饷（0.22 vs 1）尤其省心 |
| **宗禄与季入挂钩** | `clanPay≈季入×0.09×(1+clanBloat)`（`game.js:7427-7429`） | 「宗室俸禄随岁孽增、议裁可减」是可复用的**非线性消耗项** |
| **战力=Σ(实兵×士气×补给×兵种×分层)** | `mingPower`（`game.js:10584-10597`） | 群雄可把「兵力」值从单一数字改为**乘性叠加**，让精锐/填线同额不同战力 |
| **空饷 `ghost`** | 册载≠实兵，`realMen`（`game.js:22482-22499`） | 高价值机制：**征兵 ≠ 战力**，虚额侵蚀军饷——群雄若引入可造出「点了征兵却没战力」的戏剧张力 |
| **胜率 p0 多修正** | 11 项修正 + 夹取 `[0.05,0.95]`（`game.js:10874-10923`） | 群雄现有战斗可参考**「最短板见仗」**（`eq.sat` 取 min）与**以寡击众硬闸**（ratio<0.8） |
| **武备满足度取 min** | `_equipAssess` `sat=min(甲/火/马)`（`game.js:21895-22002`） | 群雄四资源若含「军械」，可用三短板最小值逼玩家均衡发展 |
| **贼之土壤=灾+乱+加派** | `_soil`（`zei.js:159-166`） | 「加派三饷 = 给贼送兵源」是**因果闭环**——群雄若做民变，应让税率直接喂养叛军 |
| **气数 `qi` 有限终局** | `_qiMax` + `_zeiQiLoss`（`zei.js:62-91`） | 群雄若做流寇，**必须给「终局可致」的机制**，否则玩家感到「斩了又起、永无止境」 |
| **韧性五律** | 击溃≠消灭/旗号不灭/治本弭平/智能规避/两线联动（`zei.js:1-11,423-473`） | 高价值：叛军「打而不死」的**五种复活路径**，可整体移植为群雄叛乱的底层规则 |
| **敌军破绽评估** | `breach` = 虚镇+主力在野+太仓空+京营薄+漕粮竭+内地乱（`zei.js:311-328`） | 群雄可让**外敌按玩家内部虚弱度**决定进攻时机，而非固定脚本 |
| **督抚季效** | 巡抚钱粮+2/动乱−1，总督+1，士绅骄横联动（`dufu.js:359-402`） | 群雄若做地方官，可把「治理」做成**每季被动产出 + 反弹风险** |

**明确不建议照搬**：
- `zei.js` / `_newChief` / `_soil` 等**全用 `Math.random` 裸掷**（如 `zei.js:42,50,196,199`；`warApplyResult` 也用 `Math.random()<0.55`，`game.js:12689`）。群雄的 `state.rngState` 确定性方案更严谨，**保持，勿学**（与总报告 §4.4/§9 结论一致）。

---

## 6. 未验证项

1. **户口自然增长项**：本册只定位到税档驱动的 `_popK`（`game.js:16740`），未找到独立的人口自然增长率节点；`_provPop(n)` 的具体实现未展开（疑为按年/科技重算 `popN`，**未验证**）。
2. **`_frontierWarBonus` / `_warzoneEncircleBonus` / `zsAdaptPenalty` 三函数**：`p0` 中引用但定义在 `warzone.js` / `zhishi.js`（本册覆盖范围外），其内部公式**未验证**（属 02/06 分册）。
3. **`_mingMenByKind`、`_effectiveTroops`、`_mingTotalPop`**：征兵上限与兵种统计的辅助函数，本册未逐行核对其口径，**未验证**（仅按调用点推断语义）。
4. **`TREASURY_TABLE`**（`game.js:8086` 引用）：`_treasuryFlavorRows` 展示行的数据源，未定位其定义与是否随难度变化，**未验证**。
5. **大顺老营的完整逻辑**：`zei.js` 仅通过 `_zeiQiLoss(3,'捣大顺老营')` 注释呼应（`zei.js:63`），**主体在 `zhishi.js`（治世包）**，属 06 分册，本册**未验证**其 `daxi` 标志的生成与推进。
6. **`armychips.js` 的 `PROV_LABELS`/`WAR_AT`/`PROV_ALIAS`**：依赖 `mapdata.js` 数据，本册未核对表内容，**未验证**（属 02 分册）。
7. **`dufu.js` 的 `NT_SLOTS` 槽位明细**（`dufu.js:228`）与 `vacateOffice` 的一人一职约束：未逐行核对，**未验证**。
8. **`_disbandSettle`**（裁军转业归农/为盗概率，`game.js:6869` 调用）：函数体未展开，**未验证**其随机分布。
9. **`_forceCap` / `_forceShiftMen`（抽丁溢出）**：`game.js:4345,7211` 调用，定义未逐行核对，**未验证**。

---

> **本册结论一句话**：日月将沉的经济军事是**「一条季末串行脊柱 + 若干乘性折损系数 + 活人化敌军心智」**的组合；最值得群雄吸收的不是「更多数字」，而是三样东西——①**税档作为单一旋钮同时牵动收支/民心/人口**；②**武备满足度「取最短板」与战力分层**；③**流寇「韧性五律 + 气数终局」**（既让敌人打而不死、又给玩家明确的平息路径）。同时**明确拒绝**其全裸掷的 `Math.random`，保持群雄 `state.rngState` 确定性。
