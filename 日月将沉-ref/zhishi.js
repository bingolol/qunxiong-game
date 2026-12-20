/* ================= v228 治世包（zhishi.js） =================
   老板亲定六大方向 + 建议池：
   一、士绅抗税——打破「有钱=万能」；二、敌人学习机制——同一套战阵连胜三次，敌出对策；
   三、流寇游击升级——忽视之省建「大顺」根据地，化整为零劫掠州县（建基几率从重）；
   四、中后期治世题——江南逋赋、海寇、勋贵占田，各有反噬；五、藩属动乱叛离（几率从重）
       + 兵力外派太多则内地哗变/入塞概率升；六、天灾人祸加码——明末本乱世，无太平日子。
   附：微服私访（五十事件池）、邸报密折、五年史话、皇子党争、军心四档、饷银分档。 */
(function(){
'use strict';
const G = typeof window!=='undefined' ? window : globalThis;
const qk = ()=> (S.year||1627)*10+(S.quarter||1);
/* 压力系数：太平天子0.7 / 中兴之主1.0 / 日月将沉1.4 / 铁案1.8 —— 新机制皆以此伸缩 */
G.diffZK = ()=>{ const d=(S&&S.diff)||'normal'; return d==='easy'?0.7 : d==='hard'?1.4 : d==='iron'?1.8 : 1.0; };
const _ZK = ()=>G.diffZK();
const _prov = n=>(S.provinces||{})[n];
const _govProvs = ()=>Object.keys(S.provinces||{}).filter(n=>{
  const d=S.provinces[n];
  if(!d||d._dominion||d.lostTo||d.lostAtStart||d.occupied||d.offmap||d.parent||d.daxi) return false;
  if(typeof nmProvBlock==='function' && nmProvBlock(n)) return false;
  return true;
});
const _richProvs = ['京师(北直隶)','南直隶','浙江','江西','湖广','福建','山东','广东','河南'];

/* ================= 一、士绅抗税 =================
   富省缙绅集体抗税：硬征则民心崩、生员闹事；让步则国库见底、他省效尤。
   解法在政治（分化、拿办刺头、换巡抚），不在砸钱。 */
const STRIKE_TXT = {
  '南直隶':'江南缙绅，田连阡陌而巧于规避——寄庄、飞洒、诡寄，黄册上的田，十亩只完三亩的粮。',
  '浙江':'浙中士绅，半在朝班——催科之使一到县门，说情的帖子已到了部院。',
  '江西':'江右缙绅素称难治，抗粮不完，反诬官府「操切」。',
  '湖广':'湖广熟，天下足——然赋册之粮，岁岁逋欠，皆在势要之家。',
  '福建':'闽中海利丰厚，士绅以海防捐输为名，行抗赋之实。',
  '山东':'东省孔孟之乡，圣贤之后亦逋国赋——衍圣公府的田，向例不丈。',
  '广东':'粤东缙绅，以「烟瘴之地」自解，正赋十逋其四。',
  '河南':'中州缙绅，乘乱废法，催科之吏不敢入其庄。',
  '京师(北直隶)':'畿辅之地，勋戚庄田棋布——皇庄之外，皆称「乞免」。'
};
/* v236：抗税四策提成公共函数——事发弹窗与省面板常驻入口同走此路（玩家在案：抗税找不到对应措施入口） */
G.zsStrikeAct = (n, mode)=>{
  const d = _prov(n);
  if(!d || !d.strike){ tip('此地并无抗税之案。'); return false; }
  if(mode==='hard'){
    d.strikeHard = 2; d.unrest=Math.min(95,(d.unrest||30)+10); d.morale=Math.max(0,(d.morale===undefined?50:d.morale)-12);
    S.people=Math.max(0,(S.people||50)-3); S.gentry=Math.max(0,(S.gentry||50)-4);
    if(Math.random()<0.4){ const nb=_govProvs().filter(x=>x!==n); if(nb.length){ const n2=nb[Math.floor(Math.random()*nb.length)]; _prov(n2).unrest=Math.min(95,(_prov(n2).unrest||30)+6); tip(n2+'生员闻风鼓噪，抗税之势延及邻省！', 4200); } }
    S.log.push('遣御史监催'+n+'逋赋'); tip('御史赍旨监催——'+n+'锁拿抗粮缙绅十余人，正赋渐复（两季事平）。然怨声载道，民心思乱。', 4600);
  } else if(mode==='split'){
    if((S.authority===undefined?65:S.authority)<50){ tip('皇威不足五十——缙绅谓朝廷可欺，分化无从谈起。'); return false; }
    if(S.treasury<8){ tip('国库不足八万两——犒赏、宴劳皆须使费。'); return false; }
    S.treasury-=8; delete d.strike; S.gentry=Math.max(0,(S.gentry||50)-2);
    S.log.push('分化'+n+'抗税缙绅'); tip('密谕该省有司：分别良莠，抚其胁从，孤其倡首——旬月之间，抗税之盟自解。正赋复登。', 4600);
  } else if(mode==='nab'){
    if((S.intel===undefined?15:S.intel)<55){ tip('厂卫不足五十五——倡首者何人、庄田何处，皆不摸底，缇骑无从下手。'); return false; }
    delete d.strike; S.wenguan=Math.max(0,(S.wenguan||50)-4); S.partyHeat=Math.min(100,(S.partyHeat===undefined?20:S.partyHeat)+4);
    S.gentry=Math.max(0,(S.gentry||50)-5); d.unrest=Math.max(5,(d.unrest||30)-5);
    S.log.push('厂卫缉拿'+n+'抗税首恶'); tip('缇骑夜入'+n+'，锁拿倡首缙绅三人下诏狱——逋赋立复。清议大哗：「朝廷以缉捕治国耶？」', 4600);
  } else if(mode==='yield'){
    delete d.strike; d.strikeYield = 1; d.strikeYieldQ = qk(); S.gentry=Math.min(100,(S.gentry||50)+3); S.flags._strikeYield = qk();
    S.log.push('缓征'+n+'逋赋'); tip('缓征之旨下，'+n+'缙绅额手称庆——然户部叫苦：他省闻之，逋赋之渐自此多矣。', 4600);
  }
  clamp(); save(); checkStory();
  return true;
};
G._strikeTick = report=>{
  if(S.nmMode) return;
  S.flags = S.flags||{};
  /* 进行中的抗税：每季 turmoil；硬征监催两季而结，迁就缓征一年而满——勿令永悬（v228b 修「抗税一成即永不解」之案） */
  _govProvs().forEach(n=>{
    const d = _prov(n);
    if(d.strikeHard){   // 硬征在办：锁拿监催两季，事平赋复
      d.strikeHard--;
      if(d.strikeHard<=0){ delete d.strike; delete d.strikeHard; report.push(n+'逋赋案结——御史监催之力，正赋复登；然缙绅衔怨，隐忧未消。'); }
    }
    if(d.strikeYield && qk()-(d.strikeYieldQ||0)>=4){   // 缓征一年为限——限满正赋如旧
      delete d.strikeYield; delete d.strikeYieldQ;
      report.push(n+'缓征限满，正赋复登——户部稍舒。');
    }
    if(!d.strike) return;
    d.unrest = Math.min(95, (d.unrest||30)+2);
    if(Math.random()<0.2*_ZK()) report.push('<span class="warn">'+n+'抗税未解：缙绅闭门不应，催科之吏被逐——逋赋愈积，民心思变。</span>');
  });
  /* 新发抗税：富省皆有此疾——常赋之年亦偶发（十有四五岁一见），加派愈重则愈频，士绅离心则乘之（v228b 修「常赋则抗税绝迹」：向者税档<3且士绅≥40即闸死，普通难度整局不发） */
  const taxRate = S.taxRate===undefined?2:S.taxRate;
  const cands = _govProvs().filter(n=>_richProvs.indexOf(n)>=0 && !_prov(n).strike && (_prov(n).unrest||30)<80);
  if(!cands.length) return;
  let p = (0.04 + (taxRate>=3?0.06:0) + (taxRate>=4?0.03:0) + ((S.gentry||50)<40?0.06:0) + ((S.gentry||50)<25?0.04:0)) * _ZK();
  /* v236：预防落到实处——皇威、厂卫、地方官清廉能吏皆压抗税率（玩家梦及深海在案：全拉满了还抗税，等于治理没意义） */
  { const _au=(S.authority===undefined?65:S.authority);
    if(_au>=70) p*=0.45; else if(_au>=55) p*=0.7;
    const _iv=(S.intel===undefined?15:S.intel);
    if(_iv>=50) p*=0.55; else if(_iv>=35) p*=0.8; }
  if(Math.random()>=p) return;
  /* 官清且能之省，缙绅不敢轻动——按在任官质量加权剔选 */
  const cands2 = cands.filter(n=>{
    const offs=(S.officials||[]).filter(o=>!o.dead&&!o.jailed&&o.post===n);
    if(!offs.length) return true;
    const q=offs.reduce((a,o)=>a+(o.ability||50)*0.5+(100-(o.graft||0))*0.5,0)/offs.length;
    return q<78 || Math.random()<0.08;
  });
  if(!cands2.length) return;
  const n = cands2[Math.floor(Math.random()*cands2.length)];
  const d = _prov(n);
  /* v240 抗税挂钩大族存量：大族既摧，缙绅失其渠帅——无复合谋抗税之能，惟余零星民变（玩家「大族都平了还抗税」之案）；
     族势二十五以下永绝抗税，四十以下减半；六十以上豪右方张，反稍炽 */
  const clan = d.clan===undefined?50:d.clan;
  if(clan<25 || (clan<40 && Math.random()<0.5)){
    d.unrest = Math.min(95,(d.unrest||30)+6);
    report.push('<span class="warn">'+n+'饥民窃发，旋即扑灭——大族既摧，缙绅失其渠帅，抗税不复成势，惟余零星民变耳。</span>');
    S.log.push(n+'零星民变（大族已摧，抗税不兴）');
    return;
  }
  d.strike = 1; d.strikeQ = qk();
  S.log.push(n+'缙绅抗税');
  const xf = (S.officials||[]).find(o=>!o.dead&&!o.jailed&&o.post===n&&o.postRole==='巡抚');
  if(typeof memorial==='function') memorial({tag:'户部 · 逋赋', title:n+'缙绅抗税，正赋不登',
    body:`<div class="report">${STRIKE_TXT[n]||'此地缙绅，倚势抗粮。'}<br><br>${n}本季正赋竟无分毫起解——${xf?('巡抚 <b>'+xf.name+'</b> 奏称「势不可激，激则生变」'):'该省巡抚阙员，州县观望，无人敢问'}。<br><br>硬征，则生员鼓噪、民心崩解；迁就，则太仓无米下锅，他省闻风景从。陛下何以处之？</div>`,
    choices:[
      {t:'硬征——遣御史监催，欠粮即锁拿', hint:'国库仍有所入 · 该省民心-12、动乱+10 · 两季后事平；然生员闹事或延及邻省', fn:()=>{ G.zsStrikeAct(n,'hard'); }},
      {t:'分化瓦解——抚其首鼠两端者，孤其倡首', hint:'皇威须≥50 · 国库-8 · 事平而士绅-2 · 最稳妥', fn:()=>{ G.zsStrikeAct(n,'split'); }},
      {t:'拿办刺头——着厂卫缉其倡首者', hint:'厂卫须≥55 · 文官-4 · 清议哗然，然逋赋立复', fn:()=>{ G.zsStrikeAct(n,'nab'); }},
      {t:'且迁就之——缓征一年', hint:'本岁正赋无望 · 士绅+3 · 然他省闻风景从，来年抗税益多', fn:()=>{ G.zsStrikeAct(n,'yield'); }}
    ]});
  else { tip('<span class="warn">'+n+'缙绅抗税，正赋不登！</span>赴朝会或该省处置。', 4200); }
};
/* 抗税/根据地之省：税入折扣（_calcSeasonIncome 调用） */
G.zsProvTaxK = (n,d)=>{
  let k = 1;
  if(d.base==='dashun') k = 0;          // 大顺根据地：正赋尽入贼手
  else if(d.strike) k = 0.25;          // 抗税：十不登三
  else if(d.strikeYield) k = 0.5;      // 迁就之年：减半
  return k;
};

/* ================= 二、大顺根据地 =================
   流寇久踞不管之省，建「大顺」老营：有稳定税源兵源，化整为零分股劫掠，
   须耗兵力清剿，根绝之后四境乃安。建基几率从重——忽视必生大患。 */
G._dashunTick = report=>{
  if(S.nmMode) return;
  const rebels = (S.forces&&S.forces.rebels)||{};
  /* 已立老营之省：养兵、四掠 */
  Object.keys(S.provinces||{}).forEach(n=>{
    const d = _prov(n);
    if(!d || d.base!=='dashun') return;
    const rb = rebels[n] = rebels[n]||{name:n+'流寇', leader:'老营权将军', men:2, supply:50, support:45, note:'大顺老营所辖贼兵——设官分职，征粮募兵，俨然敌国。'};
    rb.men = Math.min(18, +(rb.men+0.5*_ZK()).toFixed(1));   // 老营税源兵源自足
    d.unrest = Math.min(98, (d.unrest||30)+1);
    /* 化整为零：不再会战，分股劫掠邻省 */
    const nb = _govProvs().filter(x=>x!==n);
    for(let i=0;i<2;i++){
      if(!nb.length) break;
      const n2 = nb[Math.floor(Math.random()*nb.length)];
      const d2 = _prov(n2);
      d2.unrest = Math.min(95, (d2.unrest||30)+2);
      const rb2 = rebels[n2] = rebels[n2]||{name:n2+'流寇', leader:'老营制将军', men:0, supply:45, support:40, note:'自'+n+'老营分出之流贼——化整为零，劫掠州县。'};
      rb2.men = Math.min(6, +(rb2.men+0.2).toFixed(1));
    }
    if(Math.random()<0.35) report.push('<span class="warn">'+n+'大顺老营：贼设官分职、征粮募兵，俨然敌国——分股四出劫掠，邻境州县告急。（须【清剿老营】，勿使成势）</span>');
    /* 老营八年不除，建国称帝——天下震动 */
    d.baseAge = (d.baseAge||0)+1;
    if(d.baseAge===8*4 && typeof memorial==='function'){
      memorial({tag:'八百里加急', title:'贼于'+n+'僭号称帝',
        body:`<div class="report">塘报：流贼于${n}建国号「大顺」，改元永昌，设官分职，铸印颁历——<br><br>「从今天起，咱也是朝廷了！」<br><br>流民闻之，从者如归市。此非疥癣之疾，乃心腹之患！老营一日不捣，天下一日不安。</div>`,
        choices:[{t:'朕必亲讨之', hint:'军心-4、民心-4——贼势大张；老营贼兵+3', fn:()=>{
          S.army=Math.max(0,(S.army||50)-4); S.people=Math.max(0,(S.people||50)-4);
          rb.men=Math.min(20,rb.men+3); S.log.push(n+'贼僭号大顺'); tip('贼既僭号，四方流民影从——速图之！', 4200); clamp(); save(); checkStory(); }}]});
    }
  });
  /* 新立老营：动乱极炽、贼兵已厚、玩家长期未清剿之省——几率从重（v232：兵 3→2.5 万即结、几率 0.12→0.2） */
  const cands = _govProvs().filter(n=>{
    const d = _prov(n), rb = rebels[n];
    return !d.base && (d.unrest||0)>=68 && rb && (rb.men||0)>=2.5;
  });
  if(!cands.length) return;
  if(Math.random()>=0.2*_ZK()) return;
  const n = cands[Math.floor(Math.random()*cands.length)];
  const d = _prov(n);
  d.base='dashun'; d.baseAge=0;
  S.log.push(n+'流寇建大顺老营');
  if(typeof memorial==='function') memorial({tag:'急报 · 流寇', title:n+'流贼立「老营」，割据之势成',
    body:`<div class="report">${n}流贼不再流窜——择险筑寨，立「老营」蓄粮募兵，胁从数万，设「权将军」「制将军」等伪号。<br><br>有识者忧之：贼有巢穴，则进可以战、退可以守，散则为盗、聚则为寇——此李自成、张献忠之故智也。<br><br>化整为零，分股劫掠，邻省自此无宁日。趁其立足未稳，速发兵【清剿老营】！</div>`,
    choices:[
      {t:'即日发兵清剿', hint:'赴该省行【清剿老营】——宜速不宜迟', fn:()=>{ closeModal(); if(typeof selectProv==='function') selectProv(n); }},
      {t:'知道了', hint:'暂缓——老营日固，贼兵日增', fn:()=>{ tip('老营既立，养痈成患——邻省劫报将不绝于途。', 4200); clamp(); save(); checkStory(); }}
    ]});
  else tip('<span class="warn">'+n+'流贼立「老营」，割据之势成——速赴该省【清剿老营】！</span>', 4600);
};
/* 清剿老营：省面板按钮（见 pingpan 弹窗注入） */
G.doJiaomie = prov=>{
  const d = _prov(prov);
  if(!d || d.base!=='dashun'){ tip('此地并无老营。'); return; }
  /* 本省驻军：驻于该省之经制诸军（与平叛弹窗同一口径） */
  const units = ((S.forces&&S.forces.ming)||[]).filter(m=>m.prov===prov);
  const gar = units.reduce((a,m)=>a+(m.men||0),0);
  const rb = ((S.forces&&S.forces.rebels)||{})[prov]||{men:3};
  if((S.treasury||0)<15){ tip('国库不足十五万两——清剿之费，犒赏、粮运皆在其中。'); return; }
  if((S.energy||0)<5){ tip('精力不济（须5）。'); return; }
  S.treasury-=15; S.energy-=5;
  /* 胜败系于驻军厚薄 vs 老营贼兵 */
  const win = gar >= rb.men*0.8 || (gar >= rb.men*0.5 && Math.random()<0.5) || Math.random()<0.15;
  const loss = Math.max(0.3, +(Math.min(Math.max(gar,1), rb.men)*0.25).toFixed(1));
  if(gar>0) units.forEach(m=>{ const l=+(loss*((m.men||0)/gar)).toFixed(2); m.men=Math.max(0.1,+(m.men-l).toFixed(2)); });
  if(typeof syncTroops==='function') syncTroops();
  if(win){
    delete d.base; d.baseAge=0;
    if(S.forces&&S.forces.rebels&&S.forces.rebels[prov]) S.forces.rebels[prov].men = +(rb.men*0.2).toFixed(1);
    d.unrest = Math.max(20, (d.unrest||30)-22);
    S.people = Math.min(100,(S.people||50)+3); S.army = Math.min(100,(S.army||50)+2);
    bump('warWin'); S.log.push('捣'+prov+'大顺老营');
    const _qiJ = (typeof G._zeiQiLoss==='function') ? G._zeiQiLoss(3, '捣'+prov+'大顺老营') : false;   // v240：捣大顺老营扣气数三
    tip('王师捣'+prov+'老营——焚其积聚，斩其伪官，贼大溃四散！动乱大减，民心稍定。（折兵 '+loss+' 万）'+(_qiJ?'——<b style="color:#b8862a">贼势气数已尽！</b>余党不复结营蔓生，伪号瓦解，廓清在望。':''), 5600);
  } else {
    rb.men = Math.min(20, rb.men+1);
    d.unrest = Math.min(98, (d.unrest||30)+6);
    S.army = Math.max(0,(S.army||50)-2);
    S.log.push(prov+'清剿失利');
    tip('<span class="warn">清剿失利——贼据险死战，王师折 '+loss+' 万而还。老营贼势益张！增驻兵马，再图之。</span>', 5200);
  }
  clamp(); save();
  if(typeof selectProv==='function') selectProv(prov);
};

/* ================= 三、藩属动乱叛离 + 外派反噬 =================
   v228b 嫁接：离心只作积累层，叛旗之判、裂土之失一仍 settleDominions 旧制（勿使两套叛乱并行——
   向者 zhishi 自立 rebel 标，裂土不去、岁贡照收，叛离徒有虚名）。alien 深则化民乱：动乱炽、民心离，
   崩至阈值（动乱85·民心35，赐婚者92·28）自有叛旗之举；两季不救，裂土而去。 */
G._dominionUnrestTick = report=>{
  const doms = S.dominions||{};
  const names = Object.keys(doms).filter(n=>{ const d=doms[n]; return d && d.status!=='integrated' && d.status!=='port'; });
  if(!names.length) return;
  /* 离心消长：国库空虚、军心不振、大军远征在外，藩属皆生异志 */
  names.forEach(n=>{
    const d = doms[n];
    d.alien = d.alien||0;
    let drift = 0.4*_ZK();
    if((S.treasury||0)<80) drift += 0.3;
    if((S.army||50)<40) drift += 0.4;
    if(S.expedition) drift += 0.5;      // 王师远征，藩邦窥我虚实
    if(d.wed) drift -= 0.25;            // 翁婿之亲，稍系人心
    if(d.governor && (d.governor.ability||0)>=70) drift -= 0.15;   // 贤巡抚镇之
    d.alien = Math.max(0, Math.min(100, d.alien + drift));
    /* 离心既深，化为民乱——动乱愈炽、民心愈离，崩至阈值自有叛旗 */
    if(d.alien>=80){ d.unrest = Math.min(98, (d.unrest||50)+3*_ZK()); d.morale = Math.max(5, (d.morale===undefined?45:d.morale)-2*_ZK()); }
    else if(d.alien>=60){ d.unrest = Math.min(98, (d.unrest||50)+1.5*_ZK()); d.morale = Math.max(5, (d.morale===undefined?45:d.morale)-1*_ZK()); }
    if(d.alien>=60 && !d._alienWarned){
      d._alienWarned = 1;
      S.log.push(n+'离心');
      if(typeof memorial==='function') memorial({tag:'藩部 · 警讯', title:n+'离心已著，藩邦生变',
        body:`<div class="report">${n}贡使渐稀、边民私通敌国——${S.expedition?'正乘王师远征、内地空虚':'窥朝廷虚实'}，已有不臣之心。<br><br>离心既积，则民乱随之：彼地动乱日炽、民心日离——崩坏至极，叛旗一举，裂土而去！宜早图之。</div>`,
        choices:[
          {t:'遣使申谕，羁縻勿绝', hint:'国库-6 · 离心大减（-35）· 该地动乱-6、民心+4', fn:()=>{
            if(S.treasury<6){ tip('国库不足六万两——币帛之费无着。'); return; }
            S.treasury-=6; d.alien=Math.max(0,(d.alien||0)-35); d.unrest=Math.max(5,(d.unrest||50)-6); d.morale=Math.min(90,(d.morale===undefined?45:d.morale)+4);
            S.log.push('遣使羁縻'+n); tip('使臣赍敕抚谕，'+n+'畏威怀德，边烽稍戢。', 4200); clamp(); save(); checkStory(); }},
          {t:'陈兵问罪', hint:'以兵威慑之——赴地图兴问罪之师', fn:()=>{ closeModal(); tip('点地图 '+n+' 兴问罪之师——破其国，再定藩服。', 4600); }},
          {t:'置之不问', hint:'他藩闻之，离心益甚（诸藩离心+10）', fn:()=>{
            names.forEach(n2=>{ if(n2!==n) doms[n2].alien = Math.min(100,(doms[n2].alien||0)+10); });
            tip(n+'离心置而不问——诸藩闻之，皆轻朝廷。', 4200); clamp(); save(); checkStory(); }}
        ]});
      else tip('<span class="warn">'+n+'离心已著——叛形将成，宜早图之！</span>', 4600);
    }
    else if(d.alien>=60 && Math.random()<0.2) report.push('<span class="warn">'+n+'离心日深——边民私通敌国，贡使不至，叛形已著（动乱日炽、民心日离）。</span>');
    else if(d.alien>=45 && Math.random()<0.15) report.push('<span class="warn">'+n+'岁贡渐稀、使者倨傲——藩邦已有离心（叛离之渐）。</span>');
  });
  /* 外派反噬：大军远征在外，内地戍薄——入塞/哗变概率升 */
  if(S.expedition && Math.random()<0.10*_ZK()){
    const inProvs = _govProvs().filter(n=>['山西','陕西','河南','京师(北直隶)','山东'].indexOf(n)>=0);
    if(inProvs.length && Math.random()<0.5){
      const n = inProvs[Math.floor(Math.random()*inProvs.length)];
      _prov(n).unrest = Math.min(95,(_prov(n).unrest||30)+7);
      report.push('<span class="warn">王师远征在外，'+n+'戍备空虚——游骑乘虚阑入，劫掠州县，请速回师或增戍。</span>');
    } else {
      const ex = S.expedition;
      if(ex && Math.random()<0.6){
        ex.men = Math.max(1, +(ex.men-0.3).toFixed(1));
        report.push('<span class="warn">远征军中饷道不继，士卒怨望，小有哗变——逃散三千。饷银、军心，不可不恤。</span>');
      }
    }
  }
};

/* ================= 四、天灾人祸加码 =================
   明末本乱世：旱蝗之外，河决、瘟疫、矿盗、漕漂、兵变——无太平日子。 */
const CALAMITY_POOL = [
  {id:'hejue', t:'河决', f:()=>{ const n='河南'; const d=_prov(n); if(!d) return null; d.unrest=Math.min(95,(d.unrest||30)+8); d.disaster=d.disaster||'河决'; d.disasterLv='轻';
      return '黄河决口，'+n+'数县成泽国——庐舍漂没，流民载道。'; }},
  {id:'wenyi', t:'大疫', f:()=>{ const ps=_govProvs(); if(!ps.length) return null; const n=ps[Math.floor(Math.random()*ps.length)]; const d=_prov(n); d.popN=Math.max(10,(d.popN||100)*0.97); d.unrest=Math.min(95,(d.unrest||30)+5);
      S.flags=S.flags||{}; S.flags._plagueY=S.year; d._plagueY=S.year;   // v243 B1：疫年记在档——百官寿数之厄随之
      return n+'大疫——死者相藉，村落为墟，户口衰减。'; }},
  {id:'huang', t:'蝗灾', f:()=>{ const ps=_govProvs().filter(n=>['陕西','山西','河南','山东','京师(北直隶)'].indexOf(n)>=0); if(!ps.length) return null; const n=ps[Math.floor(Math.random()*ps.length)]; const d=_prov(n); d.disaster=d.disaster||'蝗'; d.disasterLv=d.disasterLv||'轻'; S.grain=Math.max(0,(S.grain||0)-15);
      return n+'蝗虫蔽天——所过禾稼立尽，漕粮-15万石。'; }},
  {id:'kuangdao', t:'矿盗', f:()=>{ const ps=_govProvs().filter(n=>['江西','湖广','福建','广东','浙江'].indexOf(n)>=0); if(!ps.length) return null; const n=ps[Math.floor(Math.random()*ps.length)]; const d=_prov(n); d.unrest=Math.min(95,(d.unrest||30)+6);
      return n+'矿徒啸聚——禁山之令久弛，亡命依山铸钱，官兵莫敢近。'; }},
  {id:'caopiao', t:'漕船漂没', f:()=>{ if((S.grain||0)<20) return null; S.grain=Math.max(0,(S.grain||0)-12);
      return '漕河风涛大作，粮船漂没数十艘——漕粮-12万石。运军溺毙者众。'; }},
  {id:'bingbian', t:'兵变', f:()=>{ const ms=(S.forces&&S.forces.ming||[]).filter(m=>(m.men||0)>=1&&(m.supply===undefined||m.supply<55)); if(!ms.length) return null; const m=ms[Math.floor(Math.random()*ms.length)]; m.men=Math.max(0.2,+(m.men-0.4).toFixed(1)); m.morale=Math.max(10,(m.morale===undefined?40:m.morale)-10); S.army=Math.max(0,(S.army||50)-2);
      return m.name+'缺饷哗变——士卒噪于辕门，索饷不得，溃散四千。将官弹压仅免。'; }},
  {id:'hanzai', t:'大旱', f:()=>{ const ps=_govProvs(); if(!ps.length) return null; const n=ps[Math.floor(Math.random()*ps.length)]; const d=_prov(n); if(d.disaster) return null; d.disaster='旱'; d.disasterLv='轻';
      return n+'大旱——赤地数十里，井泉皆竭，麦苗尽槁。'; }},
  {id:'dongzhi', t:'冬蛰大饥', f:()=>{ if((S.quarter||1)!==4) return null; S.people=Math.max(0,(S.people||50)-2); const ps=_govProvs(); if(!ps.length) return null; const n=ps[Math.floor(Math.random()*ps.length)]; _prov(n).unrest=Math.min(95,(_prov(n).unrest||30)+4);
      return '冬月奇寒，'+n+'道殣相望——老弱填沟壑，壮者散为盗。'; }},
];
G._calamityTick = report=>{
  if(S.nmMode) return;
  S.flags = S.flags||{};
  const p = 0.16*_ZK();
  if(Math.random()>=p) return;
  const seen = S.flags._calSeen = S.flags._calSeen||{};
  const pool = CALAMITY_POOL.filter(c=>!seen[c.id] || qk()-seen[c.id]>16);   // 同祸四年内不再——免复读
  if(!pool.length) return;
  const c = pool[Math.floor(Math.random()*pool.length)];
  const msg = c.f();
  if(msg){ seen[c.id]=qk(); report.push('<span class="warn">'+c.t+'：'+msg+'</span>'); S.log.push(c.t+'：'+msg.slice(0,20)); }
};

/* ================= 五、民间/官员随机事件池（五十事） =================
   微服私访自其中抽三，季间亦自发一二——每件有冷却，玩家难遇重复。 */
/* 民间之事：effect 于所在省；morale/unrest/popN/grain/treasury/people 皆直改 */
const MINJIAN_EVENTS = [
 {id:'mj_lanjia', tag:'拦驾喊冤', t:'有老农拦驾，哭诉其子被征为驿卒，三年无饷，鬻其妻女。', fx:(n,d)=>{ d.morale=Math.max(0,(d.morale||50)-4); return '你默然良久——裁驿之政，省力小而遗害大。'; }},
 {id:'mj_zhouyu', tag:'粥厂', t:'城郊设粥厂，饥民扶老携幼就食，厂前竟有饿殍。', fx:(n,d)=>{ d.unrest=Math.max(5,(d.unrest||30)-4); S.people=Math.min(100,(S.people||50)+1); return '你命中使加厚粥糜——活人无算。'; }},
 {id:'mj_tianqi', tag:'佃客抗租', t:'大庄主之佃客数百人抗租不纳，庄主请官兵往剿。', fx:(n,d)=>{ d.unrest=Math.min(95,(d.unrest||30)+3); return '佃客之困亦民之困——你饬地方官两平之。'; }},
 {id:'mj_gufu', tag:'孤儿', t:'荒村之中，父母双亡之孤儿兄妹乞于市，里正收而养之者寥寥。', fx:(n,d)=>{ if(S.treasury>=3){S.treasury-=3;} d.morale=Math.min(100,(d.morale||50)+3); return '你出帑银三万，饬州县收恤孤幼——民闻之感泣。'; }},
 {id:'mj_xiaolian', tag:'孝行', t:'乡有孝子，刲股疗亲，里人欲为之请旌。', fx:(n,d)=>{ d.morale=Math.min(100,(d.morale||50)+2); return '你准其请旌——旌善所以风俗。'; }},
 {id:'mj_shuilu', tag:'义渡', t:'大河无桥，渡夫索重资，行人苦之；有义士捐田设义渡。', fx:(n,d)=>{ d.morale=Math.min(100,(d.morale||50)+2); return '你嘉其义，赐匾「利济」——好义者闻风而起。'; }},
 {id:'mj_nvyong', tag:'女讼', t:'有烈女击登闻鼓，讼豪强夺其田、逼嫁其孤。', fx:(n,d)=>{ d.morale=Math.min(100,(d.morale||50)+1); S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+1); return '你亲批其状，豪强伏法——天下称快。'; }},
 {id:'mj_shufang', tag:'书坊', t:'坊间刻《辽东战报》《剿贼方略》风行一时，士子争购。', fx:(n,d)=>{ S.people=Math.min(100,(S.people||50)+1); return '民知国事，亦是好事——你了解民风所向。'; }},
 {id:'mj_xiangyue', tag:'乡约', t:'乡民自举乡约，息讼弭盗，一境晏然。', fx:(n,d)=>{ d.unrest=Math.max(5,(d.unrest||30)-5); return '王道始於乡遂——你下旨褒之。'; }},
 {id:'mj_huozi', tag:'火佃', t:'山中火佃流民垦荒自给，官府欲驱之，恐激为盗。', fx:(n,d)=>{ d.popN=(d.popN||100)*1.01; d.unrest=Math.min(95,(d.unrest||30)+2); return '你令编户收籍，授田而税之——流民得所。'; }},
 {id:'mj_yinziqian', tag:'印子钱', t:'城中泼皮放印子钱，滚剥小民，债主自经者数见。', fx:(n,d)=>{ d.unrest=Math.min(95,(d.unrest||30)+3); return '你饬有司严禁重利盘剥——然利之所在，禁之难绝。'; }},
 {id:'mj_liangtian', tag:'丈量之诉', t:'小民聚于县门，称清丈之吏受贿，以熟作荒、以上作下。', fx:(n,d)=>{ d.morale=Math.max(0,(d.morale||50)-3); return '清丈本是善政，吏缘为奸——你命复查。'; }},
 {id:'mj_yishi', tag:'义士', t:'有壮士任侠，乡里争讼皆就平之，官府忌其名。', fx:(n,d)=>{ d.unrest=Math.max(5,(d.unrest||30)-2); return '侠以武犯禁，亦以义服人——你令善抚之。'; }},
 {id:'mj_jinhan', tag:'禁河', t:'河工官吏卖放闸夫，漕船壅塞，商贾怨嗟。', fx:(n,d)=>{ S.grain=Math.max(0,(S.grain||0)-5); return '漕政之弊在吏——你饬漕司严核。'; }},
 {id:'mj_sengsi', tag:'寺产', t:'大寺占田千顷不纳赋，僧众不法，民讼之官。', fx:(n,d)=>{ if(S.treasury!==undefined)S.treasury+=4; return '你饬丈其田、勒令输赋——国库+4万，寺僧稍敛。'; }},
 {id:'mj_xiaojing', tag:'孝子坊', t:'县为新寡节妇建坊，邻里称颂，风俗为之一振。', fx:(n,d)=>{ d.morale=Math.min(100,(d.morale||50)+2); return '旌表节孝，化民成俗。'; }},
 {id:'mj_yeji', tag:'夜集', t:'夜间有无为教聚众烧香，愚民趋之若狂。', fx:(n,d)=>{ d.unrest=Math.min(95,(d.unrest||30)+4); return '邪教惑众，盗之萌也——你饬密查其首。'; }},
 {id:'mj_duzhuang', tag:'赌坊', t:'城中赌坊栉比，良家子倾家荡产，绿林多出其门。', fx:(n,d)=>{ d.unrest=Math.min(95,(d.unrest||30)+3); return '赌为盗媒——你令封闭赌坊，然利重难绝。'; }},
 {id:'mj_yilu', tag:'义冢', t:'疫后暴骨遍野，有善士敛而葬之，乡人感其德。', fx:(n,d)=>{ d.morale=Math.min(100,(d.morale||50)+2); return '掩骼埋胔，王政所先——你赐金褒之。'; }},
 {id:'mj_kengke', tag:'科派', t:'县里借「辽饷」之名，私派小民「火耗」「脚价」，数倍于正。', fx:(n,d)=>{ d.morale=Math.max(0,(d.morale||50)-4); return '加派之苦，苦在胥吏层层加码——你切责该管。'; }},
 {id:'mj_dujun', tag:'都君庙', t:'乡民为去任廉吏立生祠，香火甚盛。', fx:(n,d)=>{ d.morale=Math.min(100,(d.morale||50)+3); return '金杯银杯不如百姓口碑——你记下了这个官的名字。'; }},
 {id:'mj_maishi', tag:'马市', t:'边地马市，民以茶布易马，颇有羡余，而官吏苛求。', fx:(n,d)=>{ if(S.treasury!==undefined)S.treasury+=3; return '市易通有无——你饬关吏毋得苛索，国库+3万。'; }},
 {id:'mj_shantun', tag:'山屯', t:'流民入山结屯自守，不纳赋亦不为盗，官府谓之「山贼」。', fx:(n,d)=>{ d.popN=(d.popN||100)*1.01; return '穷民无告，入山求活耳——你令抚而不剿。'; }},
 {id:'mj_shuili', tag:'水利', t:'乡绅捐修陂塘，溉田千亩，一乡称便。', fx:(n,d)=>{ d.morale=Math.min(100,(d.morale||50)+2); return '你嘉其急公——兴修水利者闻风而起。'; }},
 {id:'mj_kuji', tag:'苦役', t:'驿递苦累，马户赔贴，岁破十数家。', fx:(n,d)=>{ d.morale=Math.max(0,(d.morale||50)-3); return '驿政之弊，民不堪命——你记于起居，徐图改之。'; }},
 {id:'mj_liumin', tag:'流民图', t:'有匠人绘《流民图》卖于市，见者无不动容。', fx:(n,d)=>{ S.people=Math.max(0,(S.people||50)-1); return '图中所绘，皆陛下赤子——你默然收于袖中。'; }},
 {id:'mj_yibang', tag:'义仓', t:'大姓出粟立义仓，凶岁赖以不饥。', fx:(n,d)=>{ d.unrest=Math.max(5,(d.unrest||30)-3); return '积贮者天下之大命——你赐额褒之。'; }},
 {id:'mj_fengsu', tag:'奢靡', t:'城中婚丧僭越，锦衣玉食，俭德渐亡。', fx:(n,d)=>{ d.morale=Math.max(0,(d.morale||50)-1); return '奢靡之风自上倡之——你下敦俭之诏，然知积重难返。'; }},
 {id:'mj_guanbing', tag:'关兵', t:'关津戍卒勒索商旅，名为盘诘，实同劫掠。', fx:(n,d)=>{ d.morale=Math.max(0,(d.morale||50)-2); return '卒骄而横，皆将不恤下之故——你饬该管约束。'; }},
 {id:'mj_haohan', tag:'好汉', t:'市集有拳勇之徒卖艺，围观者堵，少年争拜其为师。', fx:(n,d)=>{ d.unrest=Math.max(5,(d.unrest||30)-1); return '乱世重拳勇——尚武之气，可用亦可虑。'; }},
];
/* 官员之事：多得贪腐实证、察吏之材 */
const GUANYUAN_EVENTS = [
 {id:'gy_cangli', tag:'仓吏', t:'仓吏以糠秕掺漕粮，上舱足额，下舱尽土。', fx:(n,d)=>{ S.grain=Math.max(0,(S.grain||0)-6); return '你记下该仓大使之名——此等蠹吏，留着便是实证。'; }},
 {id:'gy_yinxian', tag:'县丞', t:'某县丞居官清廉，一钱不取，县人称「青天」。', fx:(n,d)=>{ d.unrest=Math.max(5,(d.unrest||30)-3); return '循吏在野而不知，吏部失察——你记其名于屏。'; }},
 {id:'gy_shouling', tag:'寿礼', t:'知府做寿，属官馈遗下至衙役皆须「孝敬」，合城骚然。', fx:(n,d)=>{ d.morale=Math.max(0,(d.morale||50)-3); return '生辰成了收钱的由头——实证在此，可交都察院。'; }, graft:true},
 {id:'gy_songsi', tag:'讼师', t:'有讼师包揽词讼，勾结书吏，曲直以钱为断。', fx:(n,d)=>{ d.morale=Math.max(0,(d.morale||50)-2); return '法度坏於刀笔——你饬按察使拿问。'; }},
 {id:'gy_baihua', tag:'白话告示', t:'新到知县以白话写告示，俚语真切，小民皆能读。', fx:(n,d)=>{ d.morale=Math.min(100,(d.morale||50)+2); return '官话老百姓听不懂——此人可用。'; }},
 {id:'gy_xunfang', tag:'巡按未到', t:'巡按御史按期当至此地，至今未到，闻在邻省饮宴。', fx:(n,d)=>{ return '巡按成了巡宴——风宪之官自坏风宪，你记下一笔。'; }, graft:true},
 {id:'gy_qianliang', tag:'钱粮师爷', t:'绍兴师爷掌钱谷，册上功夫炉火纯青，知县反为所制。', fx:(n,d)=>{ return '幕友之权重于官——此弊非一日矣。'; }},
 {id:'gy_baojia', tag:'保甲', t:'知县力行保甲，十家为牌，奸宄无所容，境内夜不闭户。', fx:(n,d)=>{ d.unrest=Math.max(5,(d.unrest||30)-4); return '保甲得法，盗源自清——你通饬各省仿行。'; }},
 {id:'gy_nishou', tag:'溺守', t:'河防同知日日饮于河上，堤埽失修，险工迭出。', fx:(n,d)=>{ d.unrest=Math.min(95,(d.unrest||30)+3); return '河防关乎百万生灵，此辈尸位——可参！'; }, graft:true},
 {id:'gy_jianyu', tag:'监狱', t:'县狱狱卒索「灯油钱」，无钱者锁在秽湿之处，瘐毙数人。', fx:(n,d)=>{ d.morale=Math.max(0,(d.morale||50)-3); return '囹圄之惨，惨於盗贼——你切责该管。'; }, graft:true},
 {id:'gy_duliang', tag:'度量', t:'税关用大斗收、小斗出，一出一入，商民两损。', fx:(n,d)=>{ d.morale=Math.max(0,(d.morale||50)-2); return '度量衡皆可为奸——吏治之坏，无孔不入。'; }, graft:true},
 {id:'gy_qingguan', tag:'清官', t:'某通判布衣蔬食，夫人亲织，衙中称「苦行僧」。', fx:(n,d)=>{ d.morale=Math.min(100,(d.morale||50)+2); return '清官苦至此，国家之幸，亦是朝廷之羞。'; }},
 {id:'gy_maizhi', tag:'卖职', t:'吏员之缺，暗中有价：典史八百两、巡检一千两。', fx:(n,d)=>{ return '吏途成了买卖——实证记下，整饬铨政时一并算帐。'; }, graft:true},
 {id:'gy_wenshen', tag:'文深', t:'推官断狱深文周纳，锻炼成案，已致二人死於杖下。', fx:(n,d)=>{ d.morale=Math.max(0,(d.morale||50)-3); return '酷吏舞文，草菅人命——可下法司议。'; }, graft:true},
 {id:'gy_shanzhang', tag:'擅长', t:'某主簿精於算学，钱粮出入一清如水。', fx:(n,d)=>{ return '簿书之才亦不可少——你记其名。'; }},
 {id:'gy_huyou', tag:'护佑', t:'劣绅横行乡里，皆因县中某官为之后台。', fx:(n,d)=>{ d.morale=Math.max(0,(d.morale||50)-2); return '官绅勾结，民无所诉——实证在此。'; }, graft:true},
 {id:'gy_junxu', tag:'军需', t:'兵备道采买军需，以朽木充炮车，以絮纸充甲叶。', fx:(n,d)=>{ S.army=Math.max(0,(S.army||50)-1); return '军国之器也敢做假——此等人不杀，何以立威！'; }, graft:true},
 {id:'gy_kujuan', tag:'苦捐', t:'州县借「捐输」之名勒派富民，得银半入私囊。', fx:(n,d)=>{ d.morale=Math.max(0,(d.morale||50)-2); return '捐输本义举，吏缘为利——你饬禁之。'; }, graft:true},
 {id:'gy_qinlian', tag:'勤政', t:'知县五鼓即起视事，案无留牍，民间称「活包公」。', fx:(n,d)=>{ d.unrest=Math.max(5,(d.unrest||30)-3); return '勤之一字，吏治之要——你通令褒之。'; }},
 {id:'gy_tianfang', tag:'田房', t:'田房书吏盗卖官契，民间一产两契，争讼连年。', fx:(n,d)=>{ d.unrest=Math.min(95,(d.unrest||30)+2); return '契券皆可为奸——你令重造税契底册。'; }, graft:true},
];
G.MINJIAN_EVENTS = MINJIAN_EVENTS; G.GUANYUAN_EVENTS = GUANYUAN_EVENTS;
/* 季间自发的民间事（季报一二行）——有冷却，不重样 */
G._minjianTick = report=>{
  if(S.nmMode) return;
  if(Math.random()>=0.55*_ZK()) return;
  S.flags = S.flags||{};
  const seen = S.flags._mjSeen = S.flags._mjSeen||{};
  const pool = MINJIAN_EVENTS.concat(GUANYUAN_EVENTS).filter(e=>!seen[e.id] || qk()-seen[e.id]>24);
  if(!pool.length) return;
  const ev = pool[Math.floor(Math.random()*pool.length)];
  const ps = _govProvs(); if(!ps.length) return;
  const n = ps[Math.floor(Math.random()*ps.length)];
  const msg = ev.fx(n, _prov(n));
  seen[ev.id] = qk();
  report.push(ev.tag+'（'+n+'）：'+ev.t+(msg?('<br><span style="color:#8a6a3a">'+msg+'</span>'):''));
};

/* ================= 六、微服私访 =================
   内府入口：轻车简从巡一省，亲历民间二三事——真知灼见，非奏报粉饰可比。 */
G.showWeifu = ()=>{
  if(S.nmMode){ tip('行朝播越，万乘之尊岂可轻出——微服之事，待还都之日。'); return; }
  if((S.energy||0)<8){ tip('精力不济（须8）——微服出巡，风尘劳顿。'); return; }
  if((S.treasury||0)<5){ tip('国库不足五万两——轻车简从，亦须盘缠。'); return; }
  const cd = S.flags&&S.flags._weifuCD||{};
  const rows = _govProvs().map(n=>{
    const ok = !cd[n] || qk()-cd[n]>=8;   // 每省两年一巡
    return `<div class="choice-btn" ${ok?`onclick="doWeifu('${n}')"`:''} style="${ok?'':'opacity:.45;cursor:default'}">
      ${n}<span class="hint">${ok?'轻车简从，巡其田野市井':'今年已巡过——民不可屡扰'}</span></div>`;
  }).join('');
  modal(`<h2>微服私访</h2>
    <p class="pp-desc">奏报是官员写的，天下是百姓过的。轻车简从，只带两三亲信——看看真实的民间：贪官现形、灾荒实情、拦驾喊冤，皆亲见亲闻。<br><span style="color:#8a6a3a">精力-8 · 国库-5 · 每省两年一巡；所见民间二三事，或有贪腐实证可交都察院。</span></p>
    ${rows}
    <div style="text-align:center;margin-top:8px"><button class="btn small ghost" onclick="closeModal()">且不出巡</button></div>`, 'wide-modal');
};
G.doWeifu = prov=>{
  const d = _prov(prov); if(!d) return;
  S.flags = S.flags||{}; S.flags._weifuCD = S.flags._weifuCD||{};
  if(S.flags._weifuCD[prov] && qk()-S.flags._weifuCD[prov]<8){ tip('今年已巡过此地。'); return; }
  S.flags._weifuCD[prov] = qk();
  S.energy = Math.max(0,(S.energy||0)-8); S.treasury -= 5;
  /* 抽二三事（民间为主，官员占三之一）——有全局冷却，免重复 */
  const seen = S.flags._mjSeen = S.flags._mjSeen||{};
  const pool = MINJIAN_EVENTS.concat(GUANYUAN_EVENTS).filter(e=>!seen[e.id] || qk()-seen[e.id]>20);
  const picks = [];
  const n1 = 2+(Math.random()<0.5?1:0);
  while(picks.length<n1 && pool.length){ picks.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]); }
  const parts = []; let graftHit = 0;
  picks.forEach(ev=>{
    const msg = ev.fx(prov, d);
    seen[ev.id] = qk();
    if(ev.graft) graftHit++;
    parts.push(`<div style="margin:6px 0"><b>【${ev.tag}】</b>${ev.t}<br><span style="color:#8a6a3a">${msg||''}</span></div>`);
  });
  /* v232：亲见实证按图拿人——锁定本省贪墨最著者，密录名姓在册，厂卫/都察院可径直拿问（玩家在案） */
  let mfNames = [];
  if(graftHit>0){
    const cands = (S.officials||[]).filter(o=>!o.dead && !o.jailed && o.post===prov)
      .sort((a,b)=>(b.graft||0)-(a.graft||0)).slice(0, graftHit);
    if(cands.length){
      S.flags.miFangIds = S.flags.miFangIds||[];
      cands.forEach(o=>{ if(S.flags.miFangIds.indexOf(o.id)<0) S.flags.miFangIds.push(o.id); });
      mfNames = cands.map(o=>o.name+(o.post?('（'+o.post+'）'):''));
    }
  }
  /* 亲见之益：民心稍亲、动乱稍察 */
  d.morale = Math.min(100,(d.morale||50)+4);
  d._graftSeen = 1;   // 亲见实证——该省贪墨迷雾为陛下亲揭
  S.people = Math.min(100,(S.people||50)+1);
  S.log.push('微服巡'+prov);
  modal(`<h2>微服 · ${prov}</h2>
    <div class="report">你布衣葛巾，杂于行人——${prov}的田野市井，与奏报上写的，是两回事。<br><br>${parts.join('')}</div>
    ${graftHit?`<div class="report" style="color:#a03a2a">亲见贪腐实证 ${graftHit} 桩${mfNames.length?`——密录在册者：<b>${mfNames.join('、')}</b>`:''}——可赴【都察院】或【厂卫】按图拿人。</div>`:''}
    <div class="report" style="color:#8a6a3a">一行之后：${prov}民心+4——「圣天子竟知民间疾苦」。该省虚实，陛下已亲见（贪墨奏报无所遁形）。</div>
    <div style="text-align:center;margin-top:8px"><button class="btn small" onclick="closeModal()">回 銮</button></div>`, 'wide-modal');
  clamp(); save();
};

/* ================= 七、邸报 · 天下闻见 =================
   季末附一页邸报：邻省/藩属/外国动态——价值在预警，让聪明人提前三步。 */
/* 邸报附页 · 天下趣事——据崇祯朝前后实录时事与江南风物编成，随年而至，寓史于闻 */
const DIBAO_YIWEN = [
  {y:1628, t:'天下趣闻：秦中大旱，澄城王二、府谷王嘉胤揭竿而起——饥民从者如市，此流寇之始也。'},
  {y:1628, t:'天下趣闻：米脂驿卒李自成，以裁驿失业，亡命投军——识者忧之：裁驿省帑几何，驱狡黠者入贼矣。'},
  {y:1629, t:'天下趣闻：去岁虏骑自龙井关入塞，薄都城下，是为己巳之变——督师袁崇焕下诏狱，天下冤之。'},
  {y:1630, t:'天下趣闻：张溥、张采合应社诸君为复社，盟于苏州——「承东林之志」，幼主新立，清议自此复振。'},
  {y:1630, t:'天下趣闻：孙承宗督师，复遵化、永平四城——辽人传檄相庆，谓「关门有孙公，虏不敢饮马」。'},
  {y:1631, t:'天下趣闻：大凌河城被围数月，粮尽援绝，祖大寿佯降，逸归锦州——边将之智，边将之哀。'},
  {y:1632, t:'天下趣闻：辽人孔有德叛于吴桥，回戈登莱，所过糜烂——毛文龙旧部之火器精兵，自此资敌。'},
  {y:1633, t:'天下趣闻：郑芝龙会闽师于料罗湾，大破红夷与刘香——自闽海以及东瀛、吕宋，商舶皆挂郑氏令旗。'},
  {y:1633, t:'天下趣闻：徐光启卒于京——西法历算、《几何原本》之译，皆出其手；《农政全书》稿藏于家，未及梓行。'},
  {y:1634, t:'天下趣闻：清兵入塞宣大，游骑掠于居庸之侧——边墙之固，固在人心，不在砖石。'},
  {y:1635, t:'天下趣闻：流贼陷凤阳，焚皇陵享殿——上素服避殿，下诏罪己：「倚任非人，遂致猖獗」。'},
  {y:1636, t:'天下趣闻：辽东急报——皇太极称帝于沈阳，建国号「大清」，改元崇德：自此不复以「汗」称矣。'},
  {y:1636, t:'天下趣闻：华亭董其昌卒——书画一代宗匠，其墨价，身后一纸直数十金。'},
  {y:1637, t:'天下趣闻：分宜宋应星著《天工开物》梓行——耒耜机杼、陶冶舟车，备载百工之巧，书肆争售。'},
  {y:1637, t:'天下趣闻：清兵临江华岛，朝鲜王李倧出降于三田渡——五百年属国，自此事清；皮岛旋破，沈世魁死之。'},
  {y:1638, t:'天下趣闻：督师卢象升战殁于巨鹿贾庄，身被四矢三刃——天下闻之，识与不识皆流涕。'},
  {y:1638, t:'天下趣闻：张献忠谷城受抚，实则秣马厉兵于房竹之间——熊文灿主抚，朝野皆知其必叛。'},
  {y:1639, t:'天下趣闻：杨嗣昌请加征「练饷」七百三十万——辽饷、剿饷之外又益其一，民间谓之「三饷」。'},
  {y:1639, t:'天下趣闻：《农政全书》由陈子龙整理梓行——徐文定公身后之名，与稻粱桑麻俱传。'},
  {y:1640, t:'天下趣闻：汤若望奉命于内府督造西式大炮——红夷之法，虏得我法以攻我，我师学之未精也。'},
  {y:1641, t:'天下趣闻：李自成陷洛阳，执福王——王富甲天下而不肯出一金犒士，卒以此亡身，洛人谚曰「王金库不如闯王府」。'},
  {y:1641, t:'天下趣闻：张献忠轻骑陷襄阳，襄王被执——杨嗣昌忧惧呕血，寻卒于军中。'},
  {y:1641, t:'天下趣闻：徐霞客卒于家——三十余年杖履遍天下，游记遗稿数十卷，季梦良为辑而成书。'},
  {y:1641, t:'天下趣闻：钱谦益筑绛云楼，迎柳如是于松江——白发红颜，江左传为「佳话」，清议颇讥之。'},
  {y:1642, t:'天下趣闻：松山城破，洪承畴降清——上初闻其殉国，辍朝赐祭十六坛，祭文已成而真人已剃发矣。'},
  {y:1642, t:'天下趣闻：吴县吴又可著《温疫论》——南北大疫，死者相藉，其书辨疫非伤寒，活人甚众。'},
  {y:1642, t:'天下趣闻：河决开封——官军与贼争掘堤，汴梁百万户尽为鱼鳖，周王仅以身免。'},
  {y:1642, t:'天下趣闻：兵部尚书陈新甲弃市——与清议和事泄，上尽委其过，朝臣无敢言「和」字者。'},
  {y:1643, t:'天下趣闻：清兵入塞，自墙子岭南下，破府州县城八十有奇，掳人畜数十万，出塞自若。'},
  {y:1643, t:'天下趣闻：督师孙传庭败殁于柿园，潼关遂陷——陕人谣曰：「传庭死，而明亡矣。」'},
  {y:1643, t:'天下趣闻：李自成据襄阳，称新顺王——设官分职，改襄阳为襄京，其志不在流寇矣。'},
  {y:1644, t:'天下趣闻：正月朔，李自成建国西安，号大顺，改元永昌——檄文传布远近，畿辅震动。'},
  {y:1629, t:'天下趣闻：汤若望入钦天监，与徐光启同修历法——西洋推步之术，密合天行，钦天监为之夺气。'},
  {y:1629, t:'天下趣闻：闽人始多种番薯——其物耐旱耐瘠，一亩可活数口，漳泉之民呼为「救命粮」。'},
  {y:1630, t:'天下趣闻：晋商驼帮出张家口，货通漠北——茶布往，皮货来，张家口堡外列肆数十里。'},
  {y:1631, t:'天下趣闻：松江棉布衣被天下，苏松机杼之声昼夜不绝——而机户空忙，织妇寒饥，利归巨室。'},
  {y:1633, t:'天下趣闻：澳门佛郎机人岁输地租二万金——濠镜一澳，番舶云集，西洋货物自此入华。'},
  {y:1635, t:'天下趣闻：《拍案惊奇》《古今小说》书坊风行——冯梦龙、凌濛初之笔，闾巷争诵，官禁之不止。'},
  {y:1636, t:'天下趣闻：景德镇御窑停烧，民窑益盛——青花五彩自海舶远销西洋，番人呼为「china」。'},
  {y:1638, t:'天下趣闻：刘宗周讲学蕺山，从者数百——讲「慎独」之学，谓天下之乱，乱在人心。'},
  {y:1640, t:'天下趣闻：秦淮灯船之盛，甲于天下——江南士大夫竞尚豪奢，不知辽左之鼙鼓已急。'},
  {y:1641, t:'天下趣闻：诸暨陈洪绶画人物，一幅值数金——其笔高古奇骇，见者谓「三百年无此笔墨」。'}
];
G._dibao = report=>{
  const items = [];
  /* 将乱之省：动乱 55~75 者预警 */
  const hot = _govProvs().filter(n=>{ const u=_prov(n).unrest||30; return u>=58 && u<78; });
  if(hot.length) items.push('邸报：'+hot.slice(0,3).join('、')+'一带民气浮动，谲谣四起——久则生变，宜早抚之。');
  /* 藩属离心 */
  Object.keys(S.dominions||{}).forEach(n=>{ const d=S.dominions[n]; if((d.alien||0)>=45 && d.status!=='annexed' && d.status!=='integrated') items.push('邸报：'+n+'贡使神色倨傲，馆中颇闻怨望之语——藩邦离心之渐。'); });
  /* 老营将成 */
  const rebels=(S.forces&&S.forces.rebels)||{};
  _govProvs().forEach(n=>{ const d=_prov(n); if(!d.base && (d.unrest||0)>=62 && (rebels[n]||{}).men>=2.5) items.push('邸报：'+n+'流贼屯聚不散，伐木筑寨——此老营之渐，速剿为幸！'); });
  /* 虏情 */
  const qm = (S.forces&&S.forces.qing&&(S.forces.qing.men||0))||0;
  if(qm>=16 && Math.random()<0.5) items.push('邸报：辽左侦骑来言，虏酋大阅诸旗，粮车络绎——秋冬之交，恐有入塞之举。');
  /* 外国 */
  if(S.seaOpen>=2 && Math.random()<0.35) items.push('邸报：市舶司报，佛郎机商舶岁至十余艘，白银内流——海利所在，红毛亦眈眈焉。');
  if(items.length) report.push('<span style="color:#6a5a3a">'+items.slice(0,2).join('<br>')+'</span>');
  /* 附一页天下趣事：随年而至，寓史于闻——看过即录，不重出 */
  try{
    S.flags = S.flags||{}; const seen = S.flags._ywSeen = S.flags._ywSeen||{};
    const y = S.year||1627;
    let pool = DIBAO_YIWEN.filter((x,i)=>!seen[i] && y>=x.y-1 && y<=x.y+4);
    if(!pool.length) pool = DIBAO_YIWEN.filter((x,i)=>!seen[i]);
    if(pool.length && Math.random()<0.75){
      const pick = pool[Math.floor(Math.random()*pool.length)];
      seen[DIBAO_YIWEN.indexOf(pick)] = 1;
      report.push('<span style="color:#7a6a4a">'+pick.t+'</span>');
    }
  }catch(e){}
};

/* ================= 八、密折 · 厂卫暗访 =================
   厂卫≥60：随机呈一省真实贪腐/民心暗数——与奏报对照，方知谁在粉饰。 */
G._mizheTick = report=>{
  if(S.nmMode) return;
  const intel = S.intel===undefined?15:S.intel;
  if(intel<60 || Math.random()>=0.3) return;
  const _all = _govProvs();
  const _unseen = _all.filter(n=>!_prov(n)._graftSeen);
  /* 亲见过之省亦可再报（微服「按图拿人」正赖此折）——惟优先未亲见者，免重复耳目之劳 */
  const ps = _unseen.length && Math.random()<0.6 ? _unseen : _all;
  if(!ps.length) return;
  const n = ps[Math.floor(Math.random()*ps.length)];
  const d = _prov(n);
  const offs = (S.officials||[]).filter(o=>!o.dead&&!o.jailed&&o.post===n);
  const fat = offs.filter(o=>(o.graft||0)>=45).sort((a,b)=>(b.graft||0)-(a.graft||0))[0];
  const unrest = Math.round(d.unrest||30), morale = Math.round(d.morale===undefined?50:d.morale);
  if(typeof memorial==='function') memorial({tag:'密折 · 厂卫暗访', title:n+'暗访实报',
    body:`<div class="report">厂卫番役自${n}暗访回奏——<br><br>该省<b>真实动乱 ${unrest}</b> · <b>民心 ${morale}</b>${fat?`；<br><b>${fat.name}</b>（${fat.pos||'在任'}）贪墨之迹已实（墨 ${Math.round(fat.graft||0)}）——纳贿、鬻狱、侵帑，皆有佐证`:''}。<br><br><span style="color:#8a6a3a">奏报里的${n}「官清民安」，与密折对照，陛下心里该有数了。</span></div>`,
    choices:[
      {t:fat?('着厂卫密拿 '+fat.name):'知道了', hint:fat?'锁拿下狱勘问——文官-1':'该省虚实已明', fn:()=>{
        if(fat){ fat.jailed=true; fat.crime='贪墨（厂卫密折实证）'; if(fat.post){fat.post=null;fat.postRole=null;} S.wenguan=Math.max(0,(S.wenguan||50)-1);
          tip(fat.name+' 锁拿下狱——密折之力，贪官无所遁形。', 4200); }
        clamp(); save(); checkStory(); }},
      {t:'记下，且观其后', hint:'不动——该省虚实已入目（奏报粉饰难欺陛下）', fn:()=>{ d._graftSeen=1; tip('密折留中——'+n+'的虚实，你已了然于胸。', 3600); clamp(); save(); checkStory(); }}
    ]});
  else { d._graftSeen=1; tip('厂卫密折：'+n+'真实动乱 '+unrest+' · 民心 '+morale+(fat?(' · '+fat.name+'贪墨已实'):'')+'——奏报粉饰，陛下明鉴。', 4600); }
};

/* ================= 九、五年史话 =================
   每五年一篇：带年号点评这五年的得失——做对了什么，埋下了什么祸根。 */
const SHIHUA_GOOD = {
  war:'用兵有功——辽左之捷、流寇之平，史官必大书一笔。',
  relief:'屡发大赈，活人无数——仁政之实，百姓口碑可证。',
  treasury:'府库渐充，国用稍舒——理财之效，见于太仓。',
  people:'民心渐附，四海晏然——本固则邦宁。',
  sea:'市舶大开，白银内流——海利之兴，亘古未有。'
};
const SHIHUA_BAD = {
  lost:'疆土有失，边尘未靖——此史官所不忍书，而不能不书者。',
  rebellion:'叛乱频仍，烽火处处——治国之失，在养痈成患。',
  graft:'吏治不饬，贪墨成风——蠹国者不在外寇，而在萧墙。',
  party:'党争日炽，门户深固——诸臣但知有党，不知有国。',
  poor:'府库空虚，左支右绌——财用之竭，皆由出多入少。'
};
G._shihuaTick = report=>{
  if(S.nmMode) return;
  const y = S.year||1627;
  if(y<1632 || (y-1627)%5!==0 || (S.quarter||1)!==1) return;
  S.flags = S.flags||{};
  if(S.flags._shihuaY===y) return;
  S.flags._shihuaY = y;
  const nian = '崇祯'+['','元','二','三','四','五','六','七','八','九','十','十一','十二','十三','十四','十五','十六','十七'][Math.min(17,Math.max(1,y-1626))]+'年';
  const st = S.stats||{};
  const goods = [], bads = [];
  if((st.warWin||0)>=2) goods.push(SHIHUA_GOOD.war);
  if((st.relief||0)>=8) goods.push(SHIHUA_GOOD.relief);
  if((S.treasury||0)>=300) goods.push(SHIHUA_GOOD.treasury);
  if((S.people||50)>=65) goods.push(SHIHUA_GOOD.people);
  if((S.seaOpen||1)>=2) goods.push(SHIHUA_GOOD.sea);
  const lostN = Object.keys(S.provinces||{}).filter(n=>S.provinces[n].lostTo).length;
  if(lostN>=2) bads.push(SHIHUA_BAD.lost);
  if(Object.keys(S.provinces||{}).some(n=>S.provinces[n].base==='dashun')) bads.push(SHIHUA_BAD.rebellion);
  if(typeof avgGraft==='function' && avgGraft()>45) bads.push(SHIHUA_BAD.graft);
  if((S.partyHeat===undefined?20:S.partyHeat)>=55) bads.push(SHIHUA_BAD.party);
  if((S.treasury||0)<60) bads.push(SHIHUA_BAD.poor);
  const verdict = bads.length===0 && goods.length>=2 ? '天下粗安，朝政渐理——史官曰：斯五年也，陛下其有志于中兴矣。'
    : bads.length>=3 ? '国事蜩螗，内忧外患交迫——史官曰：斯五年也，祸胎已结，救之宜亟。'
    : '得失相半，大局犹可为——史官曰：斯五年也，可为者为之，可戒者戒之。';
  if(typeof memorial==='function') memorial({tag:'史馆 · 五年史话', title:nian+'·天下大势评',
    body:`<div class="report">起居注馆进《五年史话》——<br><br>${goods.length?('<b>其功：</b><br>'+goods.map(g=>'· '+g).join('<br>')+'<br><br>'):''}${bads.length?('<b>其失：</b><br>'+bads.map(g=>'· '+g).join('<br>')+'<br><br>'):''}<b>评曰：</b>${verdict}</div>`,
    choices:[{t:'留中细读', hint:'得失自鉴——五年之后再评', fn:()=>{ tip('史话一卷收于御案——五年之后，再看这一页写什么。', 4200); clamp(); save(); checkStory(); }}]});
};

/* ================= 十、皇子党争 · 各拥其主 =================
   皇子既长，各党择主而事：此党拥长、彼党拥贤，互相攻讦——内斗亡国，于此可见。 */
G._princeFactionTick = report=>{
  const princes = (S.princes||[]).filter(p=>((S.year||1627)-(p.year||1627))>=6);
  if(princes.length<2 || S.nmMode) return;
  S.flags = S.flags||{};
  const facs = ['东林','浙党','宦官'];
  /* 各党择主：未择者择之 */
  if(!S.flags._princeBack){
    S.flags._princeBack = {};
    const elder = princes[0], other = princes[1];
    S.flags._princeBack[facs[0]] = elder.name;
    S.flags._princeBack[facs[1]] = other.name;
    S.flags._princeBack[facs[2]] = Math.random()<0.5 ? elder.name : other.name;
    S.partyHeat = Math.min(100,(S.partyHeat===undefined?20:S.partyHeat)+6);
    S.log.push('诸皇子渐长，各党择主而事');
    if(typeof memorial==='function') memorial({tag:'国本 · 暗流', title:'各党暗拥皇子，朝局生波',
      body:`<div class="report">诸皇子渐长——${princes.map(p=>'<b>'+p.name+'</b>').join('、')}。<br><br>风闻：<b>东林</b>多称「立长」，心属${elder.name}；<b>浙党</b>则扬${other.name}之贤，谓「社稷得贤主则安」；宦官窥伺两宫，各有私属。<br><br>昔年争国本，朝廷为之空——今又见其萌矣。陛下春秋方盛，而诸臣已先为身后之计！</div>`,
      choices:[
        {t:'严旨切责——朕之家事，诸臣何预', hint:'党争-6 · 然各党衔怨，攻讦转于暗处', fn:()=>{
          S.partyHeat=Math.max(0,(S.partyHeat||20)-6); S.wenguan=Math.max(0,(S.wenguan||50)-2);
          tip('切责之旨下，朝野肃然——然暗室之中，各党记账更勤了。', 4200); clamp(); save(); checkStory(); }},
        {t:'早立储贰，以绝窥伺', hint:'赴东宫册立——国本定则党争息，未得储位者一党必怨', fn:()=>{ closeModal(); tip('册立大典，赴【内府→东宫】行——储位一定，议论自息。', 4600); }},
        {t:'且冷眼观之', hint:'各党自斗，陛下收渔人之利——党争+4', fn:()=>{
          S.partyHeat=Math.min(100,(S.partyHeat||20)+4);
          tip('你且冷眼旁观——只是这盘棋上，皇子也成了别人的子。', 4200); clamp(); save(); checkStory(); }}
      ]});
    return;
  }
  /* 日常攻讦：两党借皇子互相弹劾 */
  if(Math.random()<0.14*_ZK()){
    const back = S.flags._princeBack;
    const a = facs[Math.floor(Math.random()*facs.length)];
    let b = facs[Math.floor(Math.random()*facs.length)];
    if(a===b) b = facs[(facs.indexOf(a)+1)%facs.length];
    if(!back[a] || !back[b] || back[a]===back[b]) return;
    S.partyHeat = Math.min(100,(S.partyHeat===undefined?20:S.partyHeat)+4);
    report.push('<span class="warn">'+a+'与'+b+'互讦于朝——攻其党所拥皇子之师「教读无状」，实则争国本之先机。党争烈度+4。</span>');
    /* 连累皇子之师 */
    const vic = princes.find(p=>p.name===back[b] && p.tutorId);
    if(vic && Math.random()<0.3){ const tut=(S.officials||[]).find(o=>o.id===vic.tutorId); if(tut){ tut.loyalty=Math.max(0,(tut.loyalty||50)-3); } }
  }
};

/* ================= 十一、军心四档 + 饷银分档 ================= */
G.zsMoraleTier = m=>{
  const v = m.morale===undefined?45:m.morale;
  return v<30 ? ['涣 散','#a03a2a'] : v<50 ? ['稳 固','#8a6a3a'] : v<75 ? ['振 奋','#4a6a3a'] : ['决 死','#2a5a8a']; // v232：军心四档易与军格「精锐/王牌」相混，改涣散/稳固/振奋/决死（玩家在案）
};
const PAY_GRADE = [
  {n:'低 饷', k:0.75, target:32, note:'饷薄则怨——军心渐趋于「涣散」，非万不得已不可用'},
  {n:'常 饷', k:1.0,  target:52, note:'经制之饷——军心渐趋「稳固」'},
  {n:'厚 饷', k:1.35, target:72, note:'饷厚则勇——军心渐趋「振奋」，耗帑加三成半'}
];
G.setPayGrade = g=>{
  S.payGrade = g;
  S.log.push('更定饷制：'+PAY_GRADE[g].n);
  tip('饷制更定：'+PAY_GRADE[g].n+'——'+PAY_GRADE[g].note+'。', 4200);
  save(); if(typeof showForces==='function') showForces();
};
G.zsPayK = ()=> PAY_GRADE[S.payGrade===undefined?1:S.payGrade].k;
G._payMoraleTick = report=>{
  const grade = S.payGrade===undefined?1:S.payGrade;
  const target = PAY_GRADE[grade].target;
  let low = 0;
  (S.forces&&S.forces.ming||[]).forEach(m=>{
    if((m.men||0)<0.3) return;
    m.morale = m.morale===undefined?45:m.morale;
    if(m.morale < target) m.morale = Math.min(target, m.morale+2);
    else if(m.morale > target+18) m.morale = Math.max(target, m.morale-2);
    if(m.morale<30) low++;
  });
  if(grade===0 && low>0 && Math.random()<0.4) report.push('<span class="warn">饷薄兵怨——'+low+' 军军心已至「涣散」，遇敌即溃之渐！</span>');
};

/* ================= 十二、敌人学习机制 =================
   同一套战阵连胜三次（如老是「车营+神机」），敌出对策：彼亦学我，常胜无常形。 */
G.zsFormationSig = selKinds=>{
  const ks = Object.keys(selKinds||{}).filter(k=>selKinds[k]>=1).sort();
  return ks.slice(0,3).join('+')||'bu';
};
G.zsFormationResult = (sig, win, tid)=>{
  S.flags = S.flags||{};
  const st = S.flags._formStreak = S.flags._formStreak||{sig:'',n:0};
  if(!win){ st.n = 0; st.sig = ''; return; }
  if(st.sig===sig) st.n++;
  else { st.sig = sig; st.n = 1; }
  if(st.n>=3){
    S.flags._foeAdapt = {tid:tid||'', q:qk()+12, sig};   // 一年之内，彼敌已识此阵
    st.n = 0;
    S.log.push('敌识破我军阵法（'+(sig||'')+'）');
    tip('<span class="warn">谍报：连番败于同一阵法，敌帅已命军中研习破解——近来我军再用「'+sig+'」老套路，胜算大减。兵无常形，宜变阵以误之。</span>', 5600);
  }
};
G.zsAdaptPenalty = tid=>{
  const a = S.flags && S.flags._foeAdapt;
  if(a && a.q>qk() && (!a.tid || a.tid===tid)) return -0.08;
  return 0;
};
G.zsAdaptNote = tid=>{
  const a = S.flags && S.flags._foeAdapt;
  if(a && a.q>qk() && (!a.tid || a.tid===tid)) return '敌已熟稔我军旧阵（'+a.sig+'）——胜算暗损，宜变换兵种构成以误之。';
  return '';
};

/* ================= 十三、后话 · 史官定评 =================
   结局之后按治绩分十二档——玩家要刷的不是结局，是这句盖棺之论。 */
G.zsHouhua = ()=>{
  const st = S.stats||{};
  const y = (S.year||1627)-1627;
  const lostN = Object.keys(S.provinces||{}).filter(n=>S.provinces[n].lostTo).length;
  const annexed = Object.keys(S.dominions||{}).filter(n=>['annexed','integrated'].indexOf(S.dominions[n].status)>=0).length;
  const liao = S.flags && S.flags.liaoRetaken;
  const jianzhou = S.flags && S.flags.jianzhouFallen;
  const wars = st.warWin||0;
  /* 由劣至优十二品 */
  if(jianzhou && liao && annexed>=6 && (S.treasury||0)>=400) return {tier:12, like:'汉光武之比', txt:'拨乱反正，再造区夏，功高百王——光武中兴，不是过也。'};
  if(jianzhou && liao && annexed>=3) return {tier:11, like:'唐宪宗之比', txt:'元和中兴，削平藩镇——威令几于复振，惜乎大业未竟全功。'};
  if(jianzhou && liao) return {tier:10, like:'周世宗之比', txt:'神武雄略，混一之势已成——天假之年，燕云可复。'};
  if(liao && wars>=5) return {tier:9, like:'宋孝宗之比', txt:'锐意恢复，志不少衰——南宋诸帝，莫此为贤。'};
  if(liao) return {tier:8, like:'晋元帝之比', txt:'保有江东，王业偏安——虽曰再造，半壁而已。'};
  if(wars>=4 && lostN===0) return {tier:7, like:'汉宣帝之比', txt:'励精图治，吏称其职——中宗之世，综核名实。'};
  if(wars>=2 && y>=12) return {tier:6, like:'唐德宗之比', txt:'初政清明，粗定祸乱——然猜忌日深，终未能竟其志。'};
  if(y>=15) return {tier:5, like:'明万历之比', txt:'深居日久，庶政渐弛——幸无大溃，亦无可称。'};
  if(y>=10) return {tier:4, like:'宋理宗之比', txt:'端平有志，淳祐渐荒——始勤终怠，史所深惜。'};
  if(y>=6) return {tier:3, like:'汉桓帝之比', txt:'诛锄阉竖而任用匪人——前门去虎，后门进狼。'};
  if(y>=3) return {tier:2, like:'汉灵帝之比', txt:'卖官鬻爵，纲纪大坏——天下之乱，自此始矣。'};
  return {tier:1, like:'隋炀帝之比', txt:'虐用其民，骤亡其国——虽有富强之资，不旋踵而败。'};
};

/* ================= 主入口：季末一揽子 ================= */
G.zsTick = report=>{
  try{ G._strikeTick(report); }catch(e){ console.error('strike',e); }
  try{ G._dashunTick(report); }catch(e){ console.error('dashun',e); }
  try{ G._dominionUnrestTick(report); }catch(e){ console.error('domUnrest',e); }
  try{ G._calamityTick(report); }catch(e){ console.error('calamity',e); }
  try{ G._minjianTick(report); }catch(e){ console.error('minjian',e); }
  try{ G._dibao(report); }catch(e){ console.error('dibao',e); }
  try{ G._mizheTick(report); }catch(e){ console.error('mizhe',e); }
  try{ G._shihuaTick(report); }catch(e){ console.error('shihua',e); }
  try{ G._princeFactionTick(report); }catch(e){ console.error('princeFac',e); }
  try{ G._payMoraleTick(report); }catch(e){ console.error('payMorale',e); }
  try{ G._changweiPassive(report); }catch(e){ console.error('cwPassive',e); }   // v236：厂卫被动产出——养兵千日，不当临时工（玩家在案）
};
/* v236：厂卫耳目养到三十五以上，缇骑自有主观能动性——每季或密录墨吏、或缉报边情，不花钱亦有产出 */
G._changweiPassive = report=>{
  const iv = S.intel===undefined?15:S.intel;
  if(iv<35 || S.nmMode) return;
  S.flags = S.flags||{}; S.flags.miFangIds = S.flags.miFangIds||[];
  const roll = Math.random();
  const p = 0.25 + (iv>=60?0.2:iv>=45?0.1:0);
  if(roll>=p) return;
  /* 优先密录墨吏（赃二十五以上、未在册、未下狱者） */
  const cands=(S.officials||[]).filter(o=>!o.dead&&!o.jailed&&(o.graft||0)>=25 && S.flags.miFangIds.indexOf(o.id)<0);
  if(cands.length && Math.random()<0.65){
    const o=cands[Math.floor(Math.random()*cands.length)];
    S.flags.miFangIds.push(o.id);
    report.push('厂卫辑报：缇骑暗访'+((o.post||'京中'))+'，得 <b>'+o.name+'</b>（'+(o.pos||'官员')+'）赃证数款——<b>已密录在册</b>，可赴【厂卫】按图拿问。（耳目养得，缇骑自来报效）');
  } else {
    S.intel = Math.min(100, iv+1);
    report.push('厂卫辑报：侦骑四出，边情京情皆有斩获——耳目网愈织愈密（厂卫+1）。');
  }
};
})();

/* ================= 附：饷银分档弹窗 ================= */
(function(){
'use strict';
const G = typeof window!=='undefined' ? window : globalThis;
G.showPayGrade = ()=>{
  const cur = S.payGrade===undefined?1:S.payGrade;
  const opts = [
    {g:0, n:'低 饷', d:'军饷按七五成发——太仓稍舒，然士卒怨望，军心渐趋「涣散」。崇祯九年的边军，就是这么哗变的。'},
    {g:1, n:'常 饷', d:'经制正额——不多不少，军心渐趋「稳固」。'},
    {g:2, n:'厚 饷', d:'军饷加三成半——戚继光练戚家军，饷倍于常。军心渐趋「振奋」，然太仓之出大增。'}
  ];
  modal(`<h2>更定饷制</h2>
    <p class="pp-desc">兵之为用，在饷之厚薄。低饷省帑而兵怨，厚饷养锐而费巨——军心逐季渐移，非一日之功。<br>当前：<b>${['低饷','常饷','厚饷'][cur]}</b>。更定之后，下季按新制放饷。</p>
    ${opts.map(o=>`<div class="choice-btn" ${o.g===cur?'style="opacity:.5;cursor:default"':`onclick="setPayGrade(${o.g})"`}">${o.n}${o.g===cur?'（现行）':''}<span class="hint">${o.d}</span></div>`).join('')}
    <div style="text-align:center;margin-top:8px"><button class="btn small ghost" onclick="showForces()">返回兵马</button></div>`);
};
})();
