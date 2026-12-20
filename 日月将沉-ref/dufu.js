/* ================= 督抚 + 内廷（v173） =================
   文督：两江/闽浙/湖广/两广/云贵/四川总督——辖省钱粮民政（与九边军镇之军督相别）。
   巡抚：行省新职（员额一），总理一省——税稍增、动乱渐戢。
   内廷：司礼监掌印/秉笔、锦衣卫指挥使、提督东厂——批红代劳、耳目缉事。 */
(function(){
const G = typeof window!=='undefined' ? window : globalThis;
const $off = id=>(S.officials||[]).find(o=>o.id===id);
const alive = o=>o && !o.dead && !o.jailed;
/* 督抚+内廷占用查重（供九边/外放互斥） */
G.dufuBusy = oid=> Object.values(S.govGen||{}).includes(oid) || Object.values(S.neiting||{}).includes(oid);
/* 实任职位名（供官员调度页显示） */
G.dufuPostOf = oid=>{
  const gg=S.govGen||{};
  for(const id in gg) if(gg[id]===oid){ const v=(G.CIV_VICS||[]).find(x=>x.id===id); return v?v.name:'总督'; }
  const nt=S.neiting||{};
  for(const k in nt) if(nt[k]===oid){ const sl=(typeof NT_SLOTS!=='undefined'?NT_SLOTS:[]).find(x=>x.k===k); return sl?sl.name:'内廷职'; }
  return '';
};
const frontierBusyOf = oid=> (typeof G.frontierBusy==='function') ? G.frontierBusy(oid) : false;

/* ---------- 文督数据 ---------- */
const CIV_VICS = [
  {id:'liangjiang', name:'两江总督', provs:['南直隶','江西'], desc:'财赋甲天下——督江南、江西钱粮漕务。'},
  {id:'minzhe', name:'闽浙总督', provs:['浙江','福建'], desc:'督浙闽——海疆、市舶、倭备系焉。'},
  {id:'huguang', name:'湖广总督', provs:['湖广'], desc:'天下粮仓——督湖广，弹压郧襄流民。'},
  {id:'liangguang', name:'两广总督', provs:['广东','广西'], desc:'督两广——岭海烟瘴，瑶僮土司杂处。'},
  {id:'yungui', name:'云贵总督', provs:['云南','贵州'], desc:'督云贵——万里边徼，土司之政在抚。'},
  {id:'sichuan', name:'四川总督', provs:['四川'], desc:'督四川——天府殷富，西南之藩屏。'}
];
G.CIV_VICS = CIV_VICS;

/* ---------- 督抚面板 ---------- */
G.showDufu = ()=>{
  if(S.nmMode){ tip('残局地蹙，督抚之置且从缓——当前惟军机光复。'); showWar(); return; }
  guideOnce('dufu','【督抚】巡抚总理一省（钱粮+2万/季·动乱渐戢）——空缺点【廷推巡抚】直接拜官，不惬点【调换】：新命既下，旧人自解任回候选池，无须先罢再任。总督于此廷推，亦可调换。');
  S.govGen = S.govGen||{};
  // 文督卡
  const vicCards = CIV_VICS.map(v=>{
    const o = $off(S.govGen[v.id]); const ok = alive(o);
    const provTxt = v.provs.map(pv=>{
      const pd = S.provinces[pv];
      const lost = pd && (pd.lostTo || pd.occupied);
      return pv + (lost?'<span class="warn">（陷）</span>':'');
    }).join('、');
    return `<div class="force-card">
      <div class="fc-head">${v.name}<span class="fc-men">${ok?o.name:'缺 官'}</span></div>
      <div class="fc-note">${v.desc}<br><span style="color:#8a6a3a">辖：${provTxt} · 辖省各钱粮+1万/季${ok&&o.ability>=78?' · 才优，动乱再戢':''}</span></div>
      ${ok?`<div class="fc-row"><span class="fc-k">才${o.ability} · 忠${o.loyalty===undefined?'—':o.loyalty}</span>
           <span><button class="btn small" onclick="dufuPick('${v.id}')" title="替：廷推新人直换——旧督解印回候选池，无须先召还">调 换</button><button class="btn small ghost" onclick="dufuRecall('${v.id}')">召 还</button><button class="btn small ghost" onclick="dufuDismiss('${v.id}')">罢 黜</button></span></div>`
         :`<div style="margin-top:6px"><button class="btn small" onclick="dufuPick('${v.id}')">廷推总督</button></div>`}
    </div>`;
  }).join('');
  // 巡抚现状一览——空缺廷推、不惬调换（替），皆不出此页
  const xfRows = Object.keys(S.provinces||{}).filter(n=>{
    const d=S.provinces[n]; return d && !d._dominion && !d.lostAtStart && !d.lostTo && !d.occupied && n!=='台湾' && n!=='台湾府';   // v240：台湾以藩镇辖之，不预巡抚之选
  }).map(n=>{
    const o = (S.officials||[]).find(x=>alive(x) && x.post===n && x.postRole==='巡抚');
    return `<tr><td>${n}</td><td>${o?`<b>${o.name}</b>（才${o.ability}）`:'<span style="color:#8a6a3a">缺</span>'}</td>
      <td style="text-align:right">${o?`<button class="btn small" onclick="dufuXfPick('${n}')" title="替：廷推新人直换——旧抚解任回候选池">调 换</button> <button class="btn small ghost" onclick="dufuXfRecall('${n}')">召还</button>`:`<button class="btn small" onclick="dufuXfPick('${n}')">廷推巡抚</button>`}</td></tr>`;
  }).join('');
  modal(`<h2>督 抚</h2>
    <p class="pp-desc">督抚之设，所以一事权、泽民隐。<b>巡抚</b>总理一省：钱粮+2万/季 · 动乱渐戢 · 才≥75者民心渐附；<b>总督</b>辖省：省钱粮各+1万/季，才≥78再戢动乱。皆自朝臣中廷推，宦寺不得与。<b>【调换】者，替也——新命既下，旧人自解任回候选池，省却先罢后任之烦。</b></p>
    <div class="pp-sec">诸总督</div>${vicCards}
    <div class="pp-sec">诸省巡抚</div>
    <table class="pp-table">${xfRows}</table>
    <div style="text-align:right;margin-top:8px"><button class="btn small ghost" onclick="closeModal()">收起</button></div>`);
};
let _dufuPick = null;
G.dufuPick = vid=>{
  /* v208：封疆大吏须三品以上（尚书/侍郎/阁臣之俦）——四品布政使遽总督数省，资序不合（玩家在案）；
     三品不足四员，方以四品才望卓著者充，榜上加注「资序稍逊」 */
  const _base = o=>alive(o) && (o.faction||'').indexOf('宦')<0 && (o.ability||0)>=72
      && !/革职闲住|逆案|流戍|致仕归田/.test(o.pos||'')   // v228：黜落废员不预封疆之选
      && !(typeof _isWuOfficial==='function' && _isWuOfficial(o))   // 封疆以文臣充——行伍不与
      && !Object.values(S.govGen||{}).includes(o.id) && !frontierBusyOf(o.id)
      && !(Object.values(S.neiting||{}).includes(o.id));
  const _pin = o=>(typeof pinOf==='function'?pinOf(o):(o.pin||5));
  let pool = (S.officials||[]).filter(o=>_base(o) && _pin(o)<=3)
    .sort((a,b)=>(b.ability||0)-(a.ability||0));
  let relaxed = false;
  if(pool.length<4){
    relaxed = true;
    pool = pool.concat((S.officials||[]).filter(o=>_base(o) && _pin(o)===4)
      .sort((a,b)=>(b.ability||0)-(a.ability||0)));
  }
  pool = pool.slice(0,8);
  if(!pool.length){ tip('朝中无才望可任总督者。'); return; }
  _dufuPick = vid;
  const rows = pool.map(o=>{ const _p=_pin(o); return `<tr><td><b>${o.name}</b><br><span style="font-size:12px;color:#8a6a3a">${(typeof effPos==='function'?effPos(o):'')||o.pos||''}${_p>=4?' <span style="color:#a03a2a">（四品·资序稍逊）</span>':''}</span></td>
    <td>才<b>${o.ability}</b> · 忠<b>${o.loyalty===undefined?'—':o.loyalty}</b></td>
    <td style="text-align:right"><button class="btn small" onclick="dufuAppoint('${o.id}')">任 命</button></td></tr>`; }).join('');
  modal(`<h2>廷推 · ${(CIV_VICS.find(v=>v.id===vid)||{}).name}</h2>
    <p class="pp-desc">总督辖数省钱粮民政——封疆之任，非才望兼备不授。<b>阁臣、尚书、侍郎在列者，拜总督以「加衔出镇」：部阁之任遥领如故，人去而职不空</b>；侯任无职者则专任总督。${relaxed?'<br><span style="color:#a03a2a">三品以上才望不足，姑以四品才臣充数——资序稍逊，清议或讥。</span>':''}</p>
    <table class="pp-table">${rows}</table>
    <div style="text-align:right;margin-top:8px"><button class="btn small ghost" onclick="showDufu()">返回督抚</button></div>`);
};
G.dufuAppoint = oid=>{
  const vid = _dufuPick; _dufuPick = null;
  const o = $off(oid); if(!vid || !alive(o)){ showDufu(); return; }
  /* v215 调换（替）：此督有旧人，新命既下，旧人自解印回候选池——加衔者归部阁本任，无衔者候任京师 */
  const oldG = $off((S.govGen||{})[vid]);
  if(oldG && oldG.id!==oid){
    if(oldG.jiaxian){ oldG.pos = oldG.jiaxian.split('、')[0]; delete oldG.jiaxian; }
    else oldG.pos = '候任京师';
    oldG.loyalty = Math.max(0,(oldG.loyalty||50)-1);
    if(typeof G.cvAdd==='function') G.cvAdd(oldG, '督印奉调，回朝候任');
    S.log.push(oldG.name+'解督印回朝（调换）');
  }
  /* v208 加衔出镇：阁臣/尚书/侍郎拜总督——部阁之任遥领如故（衔随身走，职不空悬）；
     外任、军职、边镇仍一人一职务必解清。罢黜则加衔并夺；召还则解督印归部阁 */
  const keepBu = Object.keys(S.liubu||{}).filter(k=>S.liubu[k]===oid);
  const keepShi = Object.keys(S.liubuShi||{}).filter(k=>S.liubuShi[k]===oid);
  const wasShoufu = S.neigeId===oid, wasYuan = (S.neigeYuan||[]).indexOf(oid)>=0;
  const left = (typeof G.vacateOffice==='function') ? G.vacateOffice(oid) : '';   // 一人一职：先解旧任
  if(keepBu.length || keepShi.length || wasShoufu || wasYuan){
    keepBu.forEach(k=>{ S.liubu[k]=oid; });
    keepShi.forEach(k=>{ S.liubuShi[k]=oid; });
    if(wasShoufu){ S.neigeId=oid; S.neigeYuan=(S.neigeYuan||[]).filter(x=>x!==oid); }   // v222：首辅不入群辅列——修「加衔拜总督后，次辅之名变成其人」之案（玩家在案）
    else if(wasYuan){ S.neigeYuan=S.neigeYuan||[]; if(S.neigeYuan.indexOf(oid)<0) S.neigeYuan.push(oid); }
    o.jiaxian = keepBu.map(k=>k+'部尚书').concat(keepShi.map(k=>k+'部侍郎'), wasShoufu?['首辅']:(wasYuan?['阁臣']:[])).join('、');
  } else delete o.jiaxian;
  S.govGen[vid] = oid;
  const v = CIV_VICS.find(x=>x.id===vid);
  o.pos = v.name;   // v184g：档衔随任——拜总督则档书总督，勿使官员栏仍冠旧衔（玩家：任命后仍显示巡抚）
  o.loyalty = Math.min(100, (o.loyalty||50)+3);
  S.log.push(`以${o.name}为${v.name}${o.jiaxian?`（加衔出镇，${o.jiaxian}遥领如故）`:''}${left?`（解其${left}任）`:''}`);
  if(typeof G.cvAdd==='function') G.cvAdd(o, '拜'+v.name+(o.jiaxian?'（加衔出镇）':''));
  tip(`${o.name} 拜${v.name}${o.jiaxian?`，加衔出镇——${o.jiaxian}之任遥领如故`:''}${left?`，解其${left}任`:''}——敕书既下，即日驰驿赴镇。`);
  if(typeof save==='function') save();
  showDufu();
};
G.dufuDismiss = vid=>{
  const o = $off((S.govGen||{})[vid]);
  if(S.govGen) delete S.govGen[vid];
  /* v208：加衔出镇者罢黜——督印与部阁遥领之任并夺 */
  if(o && o.jiaxian && typeof G.vacateOffice==='function') G.vacateOffice(o.id);
  if(o){ delete o.jiaxian; o.pos='革职闲住'; o.loyalty = Math.max(0,(o.loyalty||50)-4); S.log.push(`夺${o.name}总督职`); }
  tip(o?`${o.name} 奉诏回籍。`:'已罢。');
  if(typeof save==='function') save();
  showDufu();
};
/* 召还入朝：解督印而不夺官——加衔者归部阁本任，无衔者候任京师，可另铨他职（v183/v208） */
G.dufuRecall = vid=>{
  const o = $off((S.govGen||{})[vid]);
  if(S.govGen) delete S.govGen[vid];
  let backTo = '';
  if(o){
    if(o.jiaxian){ backTo = o.jiaxian; o.pos = o.jiaxian.split('、')[0]; S.log.push(`召${o.name}入朝——解督印，${o.jiaxian}本任如故`); delete o.jiaxian; }
    else { o.pos='候任京师'; S.log.push(`召${o.name}入朝——候任京师`); }
    o.loyalty = Math.max(0,(o.loyalty||50)-1);
  }
  tip(o?(backTo?`${o.name} 奉诏入朝——解督印，${backTo}本任如故。`:`${o.name} 奉诏入朝——候任京师，可另铨他职。`):'已召还。');
  if(typeof save==='function') save();
  showDufu();
};

/* ---------- v215 巡抚直任 / 调换（替）——不出督抚页而毕铨政（玩家：地方任命来回跳转太烦） ---------- */
G.dufuXfPick = prov=>{
  const old = (S.officials||[]).find(x=>alive(x)&&x.post===prov&&x.postRole==='巡抚');
  const _pin = o=>(typeof pinOf==='function'?pinOf(o):(o.pin||5));
  const list = (S.officials||[]).filter(o=>alive(o)
    && (o.faction||'').indexOf('宦')<0                                    // 封疆不以貂珰
    && !/革职闲住|逆案|流戍|致仕归田/.test(o.pos||'')                     // v228：黜落废员不预巡抚之选
    && !(typeof _isWuOfficial==='function' && _isWuOfficial(o))            // 巡抚以文臣充
    && !o.post && !o.genProv && !o.genDom && !o.xianDom && !o.campaign     // 在朝闲员
    && S.neigeId!==o.id && (S.neigeYuan||[]).indexOf(o.id)<0               // v240：阁臣佐天子理阴阳，不出镇巡抚（尚书/侍郎可加衔出抚）
    && !Object.values(S.govGen||{}).includes(o.id) && !frontierBusyOf(o.id)
    && !(Object.values(S.neiting||{}).includes(o.id))
    && _pin(o)<=4 && (o.ability||0)>=55);
  if(!list.length){ tip('朝中无合例之员——巡抚须四品以上、才具五十五以上之在朝文臣（阁臣不出镇）。'); return; }
  officialPick({
    title:prov+' · 廷推巡抚',
    desc:'巡抚总理一省：钱粮+2万/季 · 动乱渐戢 · 才≥75者民心渐附（每省一员，精力-2）。'+(old?('<br><b>现任 '+old.name+'（才'+old.ability+'）在任</b>——此谓「替」：新命既下，旧人自解任回京候旨，无须先罢。'):''),
    list,
    hint:o=>(o.pos||'候任')+' · 才'+(o.ability===undefined?50:o.ability)+' · 忠'+(o.loyalty===undefined?50:o.loyalty)+' —— 赴任即效：钱粮+2/季'+((o.ability||0)>=75?' · 民心渐附':''),
    onPick:id=>dufuXfAppoint(prov, id),
    back:"showDufu()"
  });
};
G.dufuXfAppoint = (prov, oid)=>{
  const o = $off(oid); if(!alive(o)){ showDufu(); return; }
  if((S.energy||0)<2){ tip('精力不济，铨选难行。'); return; }
  S.energy -= 2;
  /* 替：旧抚解任回候选池（旧档若有重籍之误，一并清之）；加衔者归部阁本任 */
  let old=null;
  (S.officials||[]).forEach(x=>{ if(x.id!==oid && alive(x) && x.post===prov && x.postRole==='巡抚'){
    if(!old) old=x;
    x.post=null; x.postRole=null;
    if(x.jiaxian){ x.pos=x.jiaxian.split('、')[0]; delete x.jiaxian; } else x.pos='候任京师';
    x.loyalty=Math.max(0,(x.loyalty||50)-2);
    if(typeof G.cvAdd==='function') G.cvAdd(x, '巡抚任上调回'+(x.pos==='候任京师'?'候任':'归部'));
    S.log.push(x.name+'解'+prov+'巡抚任，回京'+(x.pos==='候任京师'?'候旨':'归部阁本任')); } });
  /* v240 官职/差事两层：尚书、侍郎拜巡抚——以「加衔巡抚」出镇，部务遥领如故（人去而职不空）；
     阁臣不出镇（廷推时已不预）；其余朝署之任仍一人一职务必解清 */
  const hadNeige = S.neigeId===oid || (S.neigeYuan||[]).indexOf(oid)>=0;
  const keepBu = Object.keys(S.liubu||{}).filter(k=>S.liubu[k]===oid);
  const keepShi = Object.keys(S.liubuShi||{}).filter(k=>S.liubuShi[k]===oid);
  if(hadNeige){ if(S.neigeId===oid) S.neigeId=null; S.neigeYuan=(S.neigeYuan||[]).filter(x=>x!==oid);
    if(!S.neigeId && typeof neigeSuccession==='function') neigeSuccession('其人去任'); }
  if(keepBu.length || keepShi.length){
    o.jiaxian = keepBu.map(k=>k+'部尚书').concat(keepShi.map(k=>k+'部侍郎')).join('、');
  } else delete o.jiaxian;
  o.pos = prov+'·巡抚'; o.post = prov; o.postRole = '巡抚';
  o.loyalty = Math.min(100,(o.loyalty||50)+3);
  const d = S.provinces[prov]; if(d) d.unrest = Math.max(5,(d.unrest||30)-6);
  if(typeof G.cvAdd==='function') G.cvAdd(o, '拜'+prov+'巡抚'+(o.jiaxian?'（加衔出抚）':''));
  S.log.push(o.name+'廷推拜'+prov+'巡抚'+(o.jiaxian?`（加衔出抚，${o.jiaxian}遥领如故）`:''));
  tip(o.name+' 拜'+prov+'巡抚'+(o.jiaxian?`，加衔出抚——${o.jiaxian}之任遥领如故`:'')+'——敕书既下，驰驿赴任：钱粮+2万/季、动乱渐戢'+(old?('；'+old.name+' 奉诏回京'):'')+'。（精力-2）', 4600);
  if(typeof save==='function') save();
  showDufu();
};
G.dufuXfRecall = prov=>{
  const o = (S.officials||[]).find(x=>alive(x)&&x.post===prov&&x.postRole==='巡抚');
  if(!o){ tip('此省巡抚已缺。'); return; }
  /* 召还：正主回朝——旧档若有重籍之误，一并清之；加衔出抚者归部阁本任（v240） */
  (S.officials||[]).forEach(x=>{ if(alive(x)&&x.post===prov&&x.postRole==='巡抚'){
    x.post=null; x.postRole=null;
    if(x.jiaxian){ x.pos=x.jiaxian.split('、')[0]; delete x.jiaxian; } else x.pos='候任京师';
    x.loyalty=Math.max(0,(x.loyalty||50)-1);
    if(typeof G.cvAdd==='function') G.cvAdd(x, '召还入朝'+(x.pos==='候任京师'?'候任':'归部'));
    S.log.push('召'+x.name+'自'+prov+'入朝'+(x.pos==='候任京师'?'':'——归部阁本任')); } });
  tip(o.name+' 奉诏入朝——'+(o.pos!=='候任京师'?(o.pos+'本任如故。'):'候任京师，可另铨他职。'));
  if(typeof save==='function') save();
  showDufu();
};

/* ---------- 内廷面板（司礼监 · 锦衣卫 · 东厂） ---------- */
const NT_SLOTS = [
  {k:'zy', name:'司礼监掌印太监', eu:true, minAb:50, desc:'内相之首，掌批红之印——宦官渐附，耳目渐密；才高而皇威替，则批红之权渐重。'},
  {k:'bb1', name:'司礼监秉笔太监', eu:true, minAb:45, desc:'随堂秉笔——大朝会有「交司礼监代批」之选，圣躬稍暇。'},
  {k:'bb2', name:'司礼监秉笔太监', eu:true, minAb:45, desc:'随堂秉笔——与上同，二员迭相代。'},
  {k:'jinyi', name:'锦衣卫指挥使', eu:false, minAb:55, desc:'掌缇骑诏狱，正三品——才≥60则耳目逐季渐密；心怀叵测者居之，反为腹心之患。'},
  {k:'dongchang', name:'提督东厂', eu:true, minAb:55, desc:'东厂缉事——才≥60则厂卫行动冷却渐减。'}
];
/* 旁路授职/旧档对齐：pos 有其实而 neiting 无其缺者，补占之；死狱出缺即清（v182c）
   旧档修复：槽主若仍挂外任册（post/genProv/genDom），清之并同步省将册（v183） */
G.syncNeiting = ()=>{
  S.neiting = S.neiting||{};
  const nt = S.neiting;
  NT_SLOTS.forEach(sl=>{ const o=nt[sl.k]&&$off(nt[sl.k]);
    if(nt[sl.k] && (!o || o.dead || o.jailed)) delete nt[sl.k]; });
  NT_SLOTS.forEach(sl=>{
    const o = nt[sl.k] && $off(nt[sl.k]);
    if(o && alive(o)){
      if(o.genProv){ const gd=S.provinces&&S.provinces[o.genProv]; if(gd&&gd.general&&gd.general.name===o.name) gd.general=null; delete o.genProv; }
      if(o.genDom){ const gd=S.dominions&&S.dominions[o.genDom]; if(gd&&gd.general&&gd.general.name===o.name) gd.general=null; delete o.genDom; }
      if(o.post){ o.post=null; o.postRole=null; }
    }
  });
  const aliveOffs = (S.officials||[]).filter(o=>alive(o));
  const dc = aliveOffs.find(o=>/东厂/.test(o.pos||''));
  if(dc){
    const cur = nt.dongchang && $off(nt.dongchang);
    if(!nt.dongchang || !alive(cur) || !/东厂/.test(cur.pos||'')) nt.dongchang = dc.id;
  }
  aliveOffs.filter(o=>/司礼监秉笔/.test(o.pos||'')).forEach(o=>{
    if(nt.bb1!==o.id && nt.bb2!==o.id){ if(!nt.bb1) nt.bb1=o.id; else if(!nt.bb2) nt.bb2=o.id; }
  });
};
G.showNeiting = ()=>{
  guideOnce('neiting','【内廷】司礼监掌印/秉笔代批奏章、分圣躬之劳；锦衣卫指挥使掌缇骑，东厂提督主缉事。皆天子私人——用得其人则耳目密、圣躬暇；非其人则尾大不掉。');
  S.neiting = S.neiting||{};
  G.syncNeiting();
  const cards = NT_SLOTS.map(sl=>{
    const o = $off(S.neiting[sl.k]); const ok = alive(o);
    return `<div class="force-card">
      <div class="fc-head">${sl.name}<span class="fc-men">${ok?o.name:'缺 官'}</span></div>
      <div class="fc-note">${sl.desc}</div>
      ${ok?`<div class="fc-row"><span class="fc-k">才${o.ability} · 忠${o.loyalty===undefined?'—':o.loyalty}${(o.graft||0)>=50?' · <span class="warn">有墨声</span>':''}</span>
           <span><button class="btn small ghost" onclick="neitingRecall('${sl.k}')">召 还</button><button class="btn small ghost" onclick="neitingDismiss('${sl.k}')">罢 黜</button><button class="btn small ghost" onclick="neitingKill('${sl.k}')">赐 死</button></span></div>`
         :`<div style="margin-top:6px"><button class="btn small" onclick="neitingPick('${sl.k}')">任命</button></div>`}
    </div>`;
  }).join('');
  modal(`<h2>内 廷</h2>
    <p class="pp-desc">司礼监、锦衣卫、东厂——天子之耳目股肱也。秉笔既设，大朝会可「交司礼监代批」省精力；指挥使得人，缇骑行事愈密。</p>
    ${cards}
    <div class="pp-sec">补 人</div>
    <button class="choice-btn" onclick="jianbaEunuch('nt')" ${(S.neichu||0)<3?'disabled':''}>简拔内侍<span class="hint">内帑−3 · 文官−1 → 于小火者中简拔一员入内廷听用（与【军务▾→厂卫】所办同一件事）——拔得人手，再点上方诸职「任命」补阙</span></button>
    <div style="text-align:right;margin-top:8px"><button class="btn small ghost" onclick="closeModal()">收起</button></div>`);
};
let _ntPick = null;
G.neitingPick = k=>{
  const sl = NT_SLOTS.find(x=>x.k===k); if(!sl) return;
  const pool = (S.officials||[]).filter(o=>alive(o)
      && (sl.eu ? (o.faction||'').indexOf('宦')>=0 : (o.faction||'').indexOf('宦')<0)
      && !/革职闲住|逆案|流戍|致仕归田/.test(o.pos||'')   // v228：黜落废员不预内廷诸职
      && (o.ability||0)>=sl.minAb
      && !Object.values(S.neiting||{}).includes(o.id)
      && !frontierBusyOf(o.id) && !Object.values(S.govGen||{}).includes(o.id))
    .sort((a,b)=>{
      if(!sl.eu){ const am=a.faction==='军门'?1:0, bm=b.faction==='军门'?1:0; if(am!==bm) return bm-am; }   // 缇帅以军门人物为先
      return (b.ability||0)-(a.ability||0);
    }).slice(0,16);
  if(!pool.length){ tip(sl.eu?'内廷无堪任之宦。':'朝中无堪任此职者。'); return; }
  _ntPick = k;
  const rows = pool.map(o=>`<tr><td><b>${o.name}</b><br><span style="font-size:12px;color:#8a6a3a">${o.pos||''}</span></td>
    <td>才<b>${o.ability}</b> · 忠<b>${o.loyalty===undefined?'—':o.loyalty}</b>${(o.graft||0)>=50?' · <span style="color:#a03a2a">墨</span>':''}</td>
    <td style="text-align:right"><button class="btn small" onclick="neitingAppoint('${o.id}')">任 命</button></td></tr>`).join('');
  modal(`<h2>任命 · ${sl.name}</h2><p class="pp-desc">${sl.desc}</p>
    <table class="pp-table">${rows}</table>
    <div style="text-align:right;margin-top:8px"><button class="btn small ghost" onclick="showNeiting()">返回内廷</button></div>`);
};
G.neitingAppoint = oid=>{
  const k = _ntPick; _ntPick = null;
  const o = $off(oid); if(!k || !alive(o)){ showNeiting(); return; }
  const sl = NT_SLOTS.find(x=>x.k===k);
  const left = (typeof G.vacateOffice==='function') ? G.vacateOffice(oid) : '';   // 一人一职：先解旧任
  o._ntPrev = o._ntPrev || o.pos || '';
  o.pos = sl.name;
  S.neiting[k] = oid;
  o.loyalty = Math.min(100, (o.loyalty||50)+4);
  S.eunuch = Math.min(100, (S.eunuch||50)+1);
  S.log.push(`以${o.name}为${sl.name}${left?`（解其${left}任）`:''}`);
  tip(`${o.name} 拜${sl.name}${left?`，解其${left}任`:''}——叩谢天恩，即入直。`);
  if(typeof save==='function') save();
  showNeiting();
};
G.neitingDismiss = k=>{
  const o = $off((S.neiting||{})[k]);
  if(S.neiting) delete S.neiting[k];
  if(o){
    o.pos = o._ntPrev && o._ntPrev.indexOf('司礼监')<0 && o._ntPrev.indexOf('锦衣卫')<0 && o._ntPrev.indexOf('东厂')<0 ? o._ntPrev : '内廷候任';
    o.loyalty = Math.max(0,(o.loyalty||50)-5);
    S.log.push(`夺${o.name}内廷职`);
  }
  S.eunuch = Math.max(0,(S.eunuch||50)-1);
  tip(o?`${o.name} 罢归——内廷缺员，批红事繁，宜早补。`:'已罢。');
  if(typeof save==='function') save();
  showNeiting();
};
/* 召还入朝候任（v183） */
G.neitingRecall = k=>{
  const o = $off((S.neiting||{})[k]);
  if(S.neiting) delete S.neiting[k];
  if(o){ o.pos='候任京师'; o.loyalty = Math.max(0,(o.loyalty||50)-1); S.log.push(`召${o.name}入朝候任`); }
  tip(o?`${o.name} 入朝候任——内廷之缺，须另简人补。`:'已召还。');
  if(typeof save==='function') save();
  showNeiting();
};
/* 赐死·除珰患（v183）：文官称快，宦官寒心 */
G.neitingKill = k=>{
  const o = $off((S.neiting||{})[k]); if(!o || o.dead) return;
  const sl = NT_SLOTS.find(x=>x.k===k);
  uiConfirm('赐死·除珰患', '赐死'+o.name+'？文官称快（文官+4），宦官股栗（宦官−6），余珰离心。', '赐死', ()=>{
    if(S.neiting) delete S.neiting[k];
    o.dead = true; o.pos = '赐死';
    S.wenguan = Math.min(100,(S.wenguan||50)+4);
    S.eunuch = Math.max(0,(S.eunuch||50)-6);
    S.authority = Math.min(100,(S.authority===undefined?65:S.authority)+1);
    (S.officials||[]).forEach(x=>{ if(!x.dead && (x.faction||'').indexOf('宦')>=0) x.loyalty = Math.max(0,(x.loyalty||50)-4); });
    S.log.push(`赐${sl?sl.name:'内廷职'}${o.name}死`);
    tip(`${o.name} 赐死——余珰股栗，外廷称快。`);
    if(typeof save==='function') save();
    showNeiting();
  });
};

/* ---------- 季结 ---------- */
G.dufuTick = report=>{
  if(!S || S.nmMode) return;
  S.govGen = S.govGen||{};
  // 亡故/系狱出缺
  CIV_VICS.forEach(v=>{ const oid=S.govGen[v.id]; const o=oid&&$off(oid);
    if(oid && !alive(o)){ report.push(`${v.name}${o?o.name:''}${o&&o.jailed?'系狱':'病卒'}——督印出缺，辖省群龙无首。`); delete S.govGen[v.id]; } });
  let tax = 0, xfN = 0; const calm = [];
  (S.officials||[]).forEach(o=>{
    if(!alive(o) || o.postRole!=='巡抚' || !o.post) return;
    const pd = S.provinces[o.post]; if(!pd || pd._dominion || pd.lostTo || pd.occupied || pd.daxi) return;
    xfN++; tax += 2;
    pd.unrest = Math.max(0, (pd.unrest||30)-1);
    if((o.ability||0)>=75){ pd.morale = Math.min(100,(pd.morale||50)+0.5); }
    calm.push(o.post);
  });
  CIV_VICS.forEach(v=>{
    const o = $off(S.govGen[v.id]); if(!alive(o)) return;
    v.provs.forEach(pv=>{
      const pd = S.provinces[pv]; if(!pd || pd._dominion || pd.lostTo || pd.occupied || pd.daxi) return;
      tax += 1;
      if((o.ability||0)>=78) pd.unrest = Math.max(0,(pd.unrest||30)-1);
    });
  });
  // 府士绅骄横（府数据卡联动）：省均士绅≥70 且无强巡抚/缇骑弹压 → 动乱渐长
  if(typeof ensureFuData==='function' && typeof FU_META==='object'){
    const byProv = {};
    Object.keys(FU_META).forEach(f=>{
      const m = FU_META[f]; if(!m.parent || !S.provinces[m.parent]) return;
      const own = (S.fuOwn&&S.fuOwn[f]) || (typeof PROV_PATHS!=='undefined'&&PROV_PATHS[m.parent]?'ming':'');
      if(own!=='ming') return;
      const fd = ensureFuData(f); if(!fd) return;
      (byProv[m.parent] = byProv[m.parent] || []).push(fd.gentry);
    });
    Object.keys(byProv).forEach(pv=>{
      const pd = S.provinces[pv]; if(!pd || pd.lostTo || pd.occupied || pd.daxi) return;
      const avg = byProv[pv].reduce((a,b)=>a+b,0)/byProv[pv].length;
      if(avg < 70) return;
      const hasXf = (S.officials||[]).some(o=>alive(o)&&o.post===pv&&o.postRole==='巡抚'&&(o.ability||0)>=75);
      const hasTq = (S.tiqis||[]).some(t=>{ const m=FU_META[t.fu]; return t.kind==='watch' && m && m.parent===pv; });
      if(hasXf || hasTq) return;
      pd._gentryFrac = (pd._gentryFrac||0)+0.5;
      if(pd._gentryFrac>=1){ pd._gentryFrac-=1; pd.unrest = Math.min(100,(pd.unrest||30)+1); }
    });
  }
  if(tax>0) S.treasury = (S.treasury||0)+tax;
  if(xfN>0) report.push(`督抚考成：诸巡抚${xfN}员宣力地方，钱粮+${tax}万——${calm.slice(0,4).join('、')}${calm.length>4?'等':''}政务渐理。`);
  else if(tax>0) report.push(`总督辖省钱粮+${tax}万。`);
};

G.neitingTick = report=>{
  if(!S) return;
  const nt = S.neiting||{}; S.neiting = nt;
  const hold = k=>{ const o = nt[k] && $off(nt[k]); return alive(o) ? o : null; };
  // 出缺清理
  NT_SLOTS.forEach(sl=>{ const oid=nt[sl.k]; const o=oid&&$off(oid);
    if(oid && !alive(o)){ report.push(`${sl.name}${o?o.name:''}${o&&o.jailed?'系狱':'病故'}——内廷出缺。`); delete nt[sl.k]; } });
  const zy = hold('zy');
  if(zy){
    S._ntFrac = (S._ntFrac||0)+0.5;
    if(S._ntFrac>=1){ S._ntFrac-=1; S.eunuch = Math.min(100,(S.eunuch||50)+1);
      if((zy.ability||0)>=65) S.intel = Math.min(100,(S.intel===undefined?15:S.intel)+1); }
    if((zy.ability||0)>=70 && (S.authority===undefined?65:S.authority)<55){
      S.wenguan = Math.max(0,(S.wenguan||50)-1);
      if(Math.random()<0.3) report.push(`<span class="warn">外廷私语：司礼监${zy.name}批红之权渐重，票拟多出其手——皇威不张，恐成隐忧。</span>`);
    }
  }
  ['bb1','bb2'].forEach(k=>{ const o=hold(k); if(o) S.energy = Math.min(100,(S.energy||0)+2); });
  const jy = hold('jinyi');
  if(jy){
    if((jy.ability||0)>=60) S.intel = Math.min(100,(S.intel===undefined?15:S.intel)+1);
    if((jy.loyalty===undefined?50:jy.loyalty)<40 && Math.random()<0.35)
      report.push(`<span class="warn">锦衣卫指挥使${jy.name}行迹跋扈，缇骑渐为私人——宜早更易，勿使腹心成患。</span>`);
  }
  const dc = hold('dongchang');
  if(dc && (dc.ability||0)>=60 && S.flags && (S.flags.cwCd||0)>0) S.flags.cwCd = Math.max(0, S.flags.cwCd-1);
};
})();
