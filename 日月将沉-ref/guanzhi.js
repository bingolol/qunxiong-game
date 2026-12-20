/* ================= v187 官制包（guanzhi.js） =================
   玩家请：府州县佐贰首领官、都察院实体、三大营详职、兵备道——择其要者实体化：
   一、都察院堂官 S.ducha={dy 左都御史, fdy 左副都御史}：院有其主，巡按有方——
      dy 在任：巡按察吏益力（府县贪墨每季多清）、风闻弹章上达（劾墨吏之折）；
      fdy 在任：巡按所至，动乱最甚三省渐戢。堂官阙则巡按如旧，不罚旧档。
   二、三大营 S.jingPosts={xieli 协理京营戎政, jianqiang 监枪内臣}：
      协理文臣：京营补给季增；监枪内臣：京营士气季增，墨珰则克扣（补给反损）。
   三、按察使/都指挥使（省职，角色在 game.js 任命流）：此处只管季效——
      按察使：本省动乱-1/季、府县墨吏渐清；都指挥使：本省动乱-1/季、流寇难炽。
   挂载：endSeason 调 gzTick；厂卫页/五军府页插 UI 行。 */
(function(){
'use strict';
const G = typeof window!=='undefined' ? window : globalThis;
const qk = ()=> (S.year||1627)*10+(S.quarter||1);
const $off = id=> (S.officials||[]).find(o=>o.id===id);
const _alive = o=> o && !o.dead && !o.jailed;
function _gzBusy(o){
  if(o.post || o.jingShuai) return true;
  /* v240 修：在外总兵/藩属巡抚/县镇总兵/出征在途者，亦是有职事在身——廷推堂官不得刷出行伍（玩家「廷推刷出总兵」之案） */
  if(o.genProv || o.genDom || o.xianDom || o.campaign) return true;
  if(Object.values(S.liubu||{}).includes(o.id) || Object.values(S.liubuShi||{}).includes(o.id)) return true;
  if(typeof neigeHas==='function' && neigeHas(o.id)) return true;
  if(typeof frontierBusy==='function' && frontierBusy(o.id)) return true;
  if(typeof dufuBusy==='function' && dufuBusy(o.id)) return true;
  if(Object.values(S.neiting||{}).includes(o.id)) return true;
  if(S.ducha && (S.ducha.dy===o.id || S.ducha.fdy===o.id || S.ducha.qdz===o.id || S.ducha.qdy===o.id)) return true;
  if(S.jingPosts && (S.jingPosts.xieli===o.id || S.jingPosts.jianqiang===o.id)) return true;
  return false;
}
G.gzBusy = _gzBusy;

/* ---------- 一、都察院堂官 ---------- */
let _dcPick = null;
const DUCHA_META = {
  dy: {name:'左都御史', pin:'正二品', desc:'都察院之长，风宪之总——在任：御史巡按察吏益力（府县贪墨每季多清），风闻弹章时上御前。', needAb:65},
  fdy:{name:'左副都御史', pin:'正三品', desc:'副都御史协理院事——在任：巡按所至，动乱最甚三省每季渐戢。', needAb:60},
  qdz:{name:'左佥都御史', pin:'正四品', desc:'佥都御史佐理院事——在任：风闻弹章益频（劾墨之折更易上达）。', needAb:55},
  qdy:{name:'右佥都御史', pin:'正四品', desc:'佥都御史佐理院事——在任：风闻弹章益频（劾墨之折更易上达）。', needAb:55}
};
G.duchaPick = slot=>{
  const meta = DUCHA_META[slot]; if(!meta) return;
  /* v226c 修：风宪之官亦守资序——左都御史须三品以上、副都四品、佥都五品（旧惟论才，七品知县一步青云拜左都御史即正二品，玩家「都察院青云线」之案） */
  const _pinNeed = {dy:3, fdy:4, qdz:5, qdy:5}[slot]||5;
  const pool = (S.officials||[]).filter(o=>_alive(o) && (o.faction||'').indexOf('宦')<0 && !_gzBusy(o) && !(typeof _isWuOfficial==='function' && _isWuOfficial(o)) && !/革职闲住|逆案|流戍|致仕归田/.test(o.pos||'') && (o.ability||0)>=meta.needAb && (typeof pinOf!=='function' || pinOf(o)<=_pinNeed))
    .sort((a,b)=>((a.graft||0)-(b.graft||0)) || ((b.ability||0)-(a.ability||0))).slice(0,12);   // 风宪之官，清者居先
  if(!pool.length){ tip('朝中无堪任'+meta.name+'之员——风宪之职，须才品资序俱合（才≥'+meta.needAb+'、'+(typeof PIN_TXT!=='undefined'?PIN_TXT[_pinNeed].replace(' ',''):_pinNeed+'品')+'以上、无职事在身）。资序未及者，可先【特擢】其品。'); return; }
  _dcPick = slot;
  const rows = pool.map(o=>`<tr>
    <td><b>${o.name}</b><br><span style="font-size:12px;color:#8a6a3a">${o.pos||''}</span></td>
    <td>才<b>${o.ability}</b> · 忠<b>${Math.round(o.loyalty===undefined?50:o.loyalty)}</b> · ${(o.graft||0)<20?'<span style="color:#3a7a4a">清名</span>':(o.graft||0)>=55?'<span style="color:#a03a2a">有墨声</span>':'寻常'}</td>
    <td style="text-align:right"><button class="btn small" onclick="duchaAppoint('${o.id}')">任 命</button></td></tr>`).join('');
  modal(`<h2>廷推 · ${meta.name}</h2>
    <p class="pp-desc">${meta.desc}<br><span style="color:#8a6a3a">风宪之官，以清者居先——墨者掌院，巡按徒具其形。</span></p>
    <table class="pp-table">${rows}</table>
    <div style="text-align:right;margin-top:8px"><button class="btn small ghost" onclick="showDucha()">返回都察院</button></div>`);
};
G.duchaAppoint = oid=>{
  const slot = _dcPick; _dcPick = null; if(!slot) return;
  const o = $off(oid); if(!_alive(o)) return;
  S.ducha = S.ducha||{dy:null,fdy:null,qdz:null,qdy:null};
  /* v228 修「调换官员失踪」：旧任未出衔即被覆盖——其人档上犹挂堂官之衔而院中无其位，
     朝班无类可归，遂「人间蒸发」。拜新之前，先为旧任出衔还朝。 */
  const _old = $off(S.ducha[slot]);
  if(_old && _old.id!==oid){
    if(_old.pos===DUCHA_META[slot].name) _old.pos='在朝候任';
    _old.loyalty=Math.max(0,(_old.loyalty||50)-2);
    S.log.push(_old.name+'解'+DUCHA_META[slot].name+'之印，回朝候任');
  }
  if(typeof vacateOffice==='function'){ const left = vacateOffice(oid); if(left) S.log.push(o.name+'解'+left+'，入主都察院'); }
  S.ducha[slot]=oid;
  o.pos = DUCHA_META[slot].name;   // v208：拜院即更档——简历页不再空挂「候任」，品级随职而定（pinOf 识都御史衔）
  o.loyalty = Math.min(100,(o.loyalty===undefined?50:o.loyalty)+4);
  S.wenguan = Math.min(100,(S.wenguan||50)+1);
  if(typeof G.cvAdd==='function') G.cvAdd(o, '拜'+DUCHA_META[slot].name);
  S.log.push('命'+o.name+'为'+DUCHA_META[slot].name);
  tip(o.name+' 拜'+DUCHA_META[slot].name+'——台谏有人，风宪稍振。（文官+1）'+(typeof dlgSay==='function'?'<br><br>'+dlgSay('appoint',o,{}):''), 4600);
  clamp(); save(); if(typeof G.showDucha==='function') G.showDucha(); else showChangwei();
};
G.duchaDismiss = slot=>{
  S.ducha = S.ducha||{dy:null,fdy:null,qdz:null,qdy:null};
  const o = $off(S.ducha[slot]); if(!o) return;
  S.ducha[slot]=null; o.loyalty=Math.max(0,(o.loyalty||50)-3);
  if(o && o.pos===DUCHA_META[slot].name) o.pos='在朝候任';   // v208：解印即出衔——档随任走
  tip(o.name+'解'+DUCHA_META[slot].name+'之印，回朝候任。'); save();
  if(typeof G.showDucha==='function') G.showDucha(); else showChangwei();
};
G.duchaRows = ()=>{
  S.ducha = S.ducha||{dy:null,fdy:null,qdz:null,qdy:null};
  const filled = ['dy','fdy','qdz','qdy'].filter(k=>S.ducha[k] && _alive($off(S.ducha[k]))).length;
  return ['dy','fdy'].map(slot=>{
    const meta = DUCHA_META[slot]; const o = $off(S.ducha[slot]);
    if(S.ducha[slot] && !_alive(o)) S.ducha[slot]=null;   // 懒清：亡故/系狱自出缺
    return `<div style="margin:4px 0"><b>${meta.name}</b>：${S.ducha[slot]&&$off(S.ducha[slot])?(()=>{ const h=$off(S.ducha[slot]); return h.name+'（才'+h.ability+'·忠'+Math.round(h.loyalty===undefined?50:h.loyalty)+'） <button class="btn small ghost" style="padding:1px 8px" onclick="duchaDismiss(\''+slot+'\')">解印</button>'; })():'<span style="color:#a03a2a">阙</span> <button class="btn small" style="padding:1px 8px;margin-left:4px" onclick="duchaPick(\''+slot+'\')">廷推</button>'}</div>`;
  }).join('') + `<p class="pp-desc" style="margin-top:2px">院有堂官，则巡按有方：左都御史察吏益力、风闻上达；左副都御史所至靖乱；佥都御史佐之，弹章益频。堂官阙，巡按仅如旧例。<br><button class="btn small" style="margin-top:4px" onclick="showDucha()">都察院衙门<span class="hint">堂官 ${filled}/4 员——品级序列、风宪之详，尽在此衙</span></button></p>`;
};
/* 风闻弹章：左都御史在任，岁有劾墨之折 */
G.tryDuchaImpeach = ()=>{
  S.ducha = S.ducha||{dy:null,fdy:null,qdz:null,qdy:null};
  const dy = $off(S.ducha.dy); if(!_alive(dy)) return false;
  if(S.flags && S.flags._dcImpCD && qk()<S.flags._dcImpCD) return false;
  const qdN = (_alive($off(S.ducha.qdz))?1:0)+(_alive($off(S.ducha.qdy))?1:0);   // 佥都佐院，弹章益频（v188④）
  if(Math.random() > 0.35 + qdN*0.1) return false;
  const fat = (S.officials||[]).filter(o=>_alive(o) && o.id!==S.ducha.dy && (o.graft||0)>=58 && (o.faction||'').indexOf('宦')<0);
  if(!fat.length) return false;
  const tgt = fat[Math.floor(Math.random()*fat.length)];
  S.flags._dcImpCD = qk()+2;
  if(typeof sgUnlock==='function') sgUnlock('sg_tanzhang');
  memorial({tag:'都察院 · 风闻弹章', title:'左都御史劾 '+tgt.name,
    body:`<div class="report">左都御史 <b>${dy.name}</b> 风闻言事，弹章直上御前——<br><br>「<b>${tgt.name}</b>（${tgt.pos||'在朝'}）居官贪墨，囊橐日丰，民怨沸腾。臣职在风宪，不敢不劾。伏乞陛下勘问。」<br><br>${tgt.name}闻之，${(tgt.loyalty||50)<40?'冷笑置之':'惶惶待罪'}。</div>`,
    choices:[
      {t:'下诏狱勘问', hint:'厂卫鞫之——若赃证具在，抄没入库；'+tgt.name+'系狱待罪。文官-2（台谏逢君之恶？）', fn:()=>{
        tgt.jailed=true; tgt.crime='贪墨（都察院劾发）';
        if(tgt.post){ tgt.post=null; tgt.postRole=null; }
        S.wenguan=Math.max(0,(S.wenguan||50)-2);
        S.log.push('都察院劾'+tgt.name+'，下诏狱');
        tip(tgt.name+' 锁拿下诏狱——都察院弹章之力。其罪虚实，诏狱鞫之。'); clamp(); save(); checkStory(); }},
      {t:'留中不发，且观其后', hint:'不勘不问——'+tgt.name+'逃此劫（贪墨如故）；'+dy.name+'怏怏（忠-3），台谏气沮', fn:()=>{
        dy.loyalty=Math.max(0,(dy.loyalty||50)-3);
        tip('弹章留中。'+dy.name+'退朝时长叹——风宪之官，自此缄口者渐多。'); clamp(); save(); checkStory(); }},
      {t:'温旨解之，两全其美', hint:'精力-2 · 召两人入宫和解——'+tgt.name+'感恩（忠+4）、'+dy.name+'体面（忠+2）；贪墨-8（其人自敛）', fn:()=>{
        if((S.energy||0)<2){ tip('精力不济。'); return; }
        S.energy-=2; tgt.loyalty=Math.min(100,(tgt.loyalty||50)+4); tgt.graft=Math.max(0,(tgt.graft||0)-8); dy.loyalty=Math.min(100,(dy.loyalty||50)+2);
        tip('你温谕两人：朝廷用人，责实不责名。'+tgt.name+'退而自敛，'+dy.name+'亦觉体面。'); clamp(); save(); checkStory(); }}
    ]});
  return true;
};

/* ---------- 都察院衙门（独立成页，v188④） ----------
   堂官四员之品级序列：左都御史·正二品 / 左副都御史·正三品 / 左右佥都御史·正四品；
   十三道监察御史巡按天下（常驻差遣，不占廷推）。 */
G.showDucha = ()=>{
  S.ducha = S.ducha||{dy:null,fdy:null,qdz:null,qdy:null};
  const rows = ['dy','fdy','qdz','qdy'].map(slot=>{
    const meta = DUCHA_META[slot]; let o = $off(S.ducha[slot]);
    if(S.ducha[slot] && !_alive(o)){ S.ducha[slot]=null; o=null; }   // 懒清：亡故/系狱自出缺
    return `<tr>
      <td><b>${meta.name}</b><br><span style="font-size:12px;color:#8a6a3a">${meta.pin}</span></td>
      <td>${o?`<b>${o.name}</b>（才${o.ability}·忠${Math.round(o.loyalty===undefined?50:o.loyalty)}·${o.faction}）<br><span style="font-size:12px;color:#6b5330">${meta.desc}</span>`:`<span style="color:#a03a2a">阙</span><br><span style="font-size:12px;color:#6b5330">${meta.desc}</span>`}</td>
      <td style="text-align:right;white-space:nowrap">${o?`<button class="btn small ghost" onclick="duchaDismiss('${slot}')">解印</button>`:`<button class="btn small" onclick="duchaPick('${slot}')">廷推</button>`}</td></tr>`;
  }).join('');
  modal(`<h2>都 察 院</h2>
    <p class="pp-desc">都察院，风宪之衙——纠劾百司、巡按天下。堂官之品级：左都御史正二品，左副都御史正三品，左右佥都御史正四品，与六部相埒。院有其主，则巡按有方；台谏得人，则墨吏知惧。</p>
    <div class="pp-sec">堂官 · 品级序列</div>
    <table class="pp-table">${rows}</table>
    <div class="pp-sec" style="color:#a03a2a">密录在册（微服亲闻 · 按图拿问）</div>
    ${(()=>{
      const mfIds=(S.flags&&S.flags.miFangIds)||[];
      const mf=mfIds.map(id=>(S.officials||[]).find(o=>o.id===id)).filter(o=>o&&!o.dead&&!o.jailed);
      if(!mf.length) return '<p class="pp-desc">暂无密录——陛下微服亲闻之赃证、缇骑辑报点破者，皆录于此。</p>';
      return mf.map(o=>`<button class="choice-btn danger" onclick="graftAct('${o.id}')">${o.name} · ${o.pos}${o.post?'（'+o.post+'）':''}<span class="hint">贪墨 ${o.graft} · 赃证在册——御史拟弹章，缇骑即往拿</span></button>`).join('');
    })()}
    <div class="pp-sec">十三道监察御史${(S.flags&&S.flags.duchaXun>0)?`（巡按在外，余 ${S.flags.duchaXun} 季）`:''}</div>
    <div class="report">十三道监察御史百有一人，分道巡按天下——察吏治、录囚徒、清军伍。其任免考课，吏部、本院共主之，不劳陛下亲点。<br>· 左都御史在任：府县贪墨每季多清，风闻弹章（劾墨之折）时上御前<br>· 左副都御史在任：巡按所至，动乱最甚三省每季渐戢<br>· 佥都御史在任：弹章益频——蠹国之臣，无所匿其迹<br>· 厂卫「缇骑驻府」与巡按相为表里：缇骑密查，御史明劾</div>
    <button class="choice-btn" onclick="duchaSend()" ${(S.flags&&S.flags.duchaXun>0)||S.treasury<6||(S.energy||0)<2?'disabled':''}>遣御史巡按天下<span class="hint">国库−6 · 精力−2 → 十三道御史分道察吏，凡四季：百官贪墨逐季渐减，不伤朝堂好感——治本之缓图，与缇骑之快刀相须为用</span></button>
    <div style="text-align:right;margin-top:8px"><button class="btn small ghost" onclick="closeModal()">收起</button></div>`, 'wide-modal');
};
/* ---------- 二、三大营：协理戎政 / 监枪内臣 ---------- */
let _jyPick = null;
const JING_META = {
  xieli: {name:'协理京营戎政', desc:'文臣佐提督理营务——在任：京营补给季增（才优者益甚）。', eunuch:false, needAb:60},
  jianqiang: {name:'监枪内臣', desc:'内臣监军器火药——在任：京营士气季增；然墨珰克扣，则补给反损。', eunuch:true, needAb:0}
};
G.jingPick = slot=>{
  const meta = JING_META[slot]; if(!meta) return;
  const pool = (S.officials||[]).filter(o=>_alive(o) && !_gzBusy(o)
    && (meta.eunuch ? (o.faction||'').indexOf('宦')>=0 : (o.faction||'').indexOf('宦')<0 && (o.ability||0)>=meta.needAb && !(typeof _isWuOfficial==='function' && _isWuOfficial(o))))
    .sort((a,b)=>(b.ability||0)-(a.ability||0)).slice(0,12);
  if(!pool.length){ tip(meta.eunuch?'内廷无可遣之宦——先【简拔内侍】。':'朝中无堪任之员（才≥'+meta.needAb+'、无职事在身）。'); return; }
  _jyPick = slot;
  const rows = pool.map(o=>`<tr>
    <td><b>${o.name}</b><br><span style="font-size:12px;color:#8a6a3a">${o.pos||''}</span></td>
    <td>才<b>${o.ability}</b> · 忠<b>${Math.round(o.loyalty===undefined?50:o.loyalty)}</b>${(o.graft||0)>=55?' · <span style="color:#a03a2a">有墨声</span>':''}</td>
    <td style="text-align:right"><button class="btn small" onclick="jingAppoint('${o.id}')">任 命</button></td></tr>`).join('');
  modal(`<h2>简任 · ${meta.name}</h2>
    <p class="pp-desc">${meta.desc}</p>
    <table class="pp-table">${rows}</table>
    <div style="text-align:right;margin-top:8px"><button class="btn small ghost" onclick="showWujun()">返回五军府</button></div>`);
};
G.jingAppoint = oid=>{
  const slot = _jyPick; _jyPick = null; if(!slot) return;
  const o = $off(oid); if(!_alive(o)) return;
  S.jingPosts = S.jingPosts||{xieli:null,jianqiang:null};
  if(typeof vacateOffice==='function'){ const left = vacateOffice(oid); if(left) S.log.push(o.name+'解'+left+'，入京营'); }
  S.jingPosts[slot]=oid;
  o.loyalty = Math.min(100,(o.loyalty===undefined?50:o.loyalty)+3);
  if(typeof G.cvAdd==='function') G.cvAdd(o, '拜'+JING_META[slot].name);
  S.log.push('命'+o.name+'为'+JING_META[slot].name);
  tip(o.name+' 拜'+JING_META[slot].name+'——京营之事，自此有人分任。'+(typeof dlgSay==='function'?'<br><br>'+dlgSay('appoint',o,{}):''), 4600);
  clamp(); save(); showWujun();
};
G.jingDismiss = slot=>{
  S.jingPosts = S.jingPosts||{xieli:null,jianqiang:null};
  const o = $off(S.jingPosts[slot]); if(!o) return;
  S.jingPosts[slot]=null; o.loyalty=Math.max(0,(o.loyalty||50)-2);
  tip(o.name+'解'+JING_META[slot].name+'之任。'); save(); showWujun();
};
G.jingPostsHtml = ()=>{
  S.jingPosts = S.jingPosts||{xieli:null,jianqiang:null};
  const shuai = (S.officials||[]).find(o=>o.jingShuai && !o.dead && !o.jailed);
  const rows = ['xieli','jianqiang'].map(slot=>{
    const meta = JING_META[slot]; const o = $off(S.jingPosts[slot]);
    if(S.jingPosts[slot] && !_alive(o)) S.jingPosts[slot]=null;   // 懒清
    return `<div style="margin:4px 0"><b>${meta.name}</b>：${S.jingPosts[slot]&&$off(S.jingPosts[slot])?(()=>{ const h=$off(S.jingPosts[slot]); return h.name+'（才'+h.ability+'·忠'+Math.round(h.loyalty===undefined?50:h.loyalty)+'） <button class="btn small ghost" style="padding:1px 8px" onclick="jingDismiss(\''+slot+'\')">解任</button>'; })():'<span style="color:#a03a2a">阙</span> <button class="btn small" style="padding:1px 8px;margin-left:4px" onclick="jingPick(\''+slot+'\')">简任</button>'}</div>`;
  }).join('');
  return `<div class="pp-sec">三大营 · 京营戎政</div>
    <div class="report">总督京营戎政：${shuai?('<b>'+shuai.name+'</b>（提督京营，于其页授之）'):'<span style="color:#a03a2a">阙——于勋臣/大臣页面【提督京营】</span>'}<br>协理戎政佐之，监枪内臣监军器——营务得人：京营补给、士气季增；墨珰监枪，则克扣军资、补给反损。</div>
    ${rows}`;
};

/* ---------- 三、季效总汇 ---------- */
G.gzTick = report=>{
  if(S.nmMode) { /* 南明行在官制从简——院营之任不预 */ }
  S.ducha = S.ducha||{dy:null,fdy:null,qdz:null,qdy:null}; S.jingPosts = S.jingPosts||{xieli:null,jianqiang:null};
  /* 按察使 / 都指挥使：省职季效 */
  (S.officials||[]).forEach(o=>{
    if(!_alive(o) || !o.post || !S.provinces[o.post]) return;
    const d = S.provinces[o.post];
    if(o.postRole==='按察使'){
      d.unrest = Math.max(0,(d.unrest||30)-1);
      if(typeof ensureFuOff==='function' && typeof FU_META==='object' && FU_META){
        const fo = ensureFuOff();
        Object.keys(FU_META).forEach(f=>{ if(FU_META[f] && FU_META[f].parent===o.post && fo[f] && (fo[f].graft||0)>5) fo[f].graft -= 1; });
      }
    }
    if(o.postRole==='都指挥使'){
      d.unrest = Math.max(0,(d.unrest||30)-1);
      const reb = S.forces && S.forces.rebels && S.forces.rebels[o.post];
      if(reb && (reb.men||0)>0.2) reb.men = +(reb.men*0.97).toFixed(2);   // 卫所屯戍牵制，流寇难炽
    }
  });
  /* 都察院：巡按之佐 */
  const dy = $off(S.ducha.dy), fdy = $off(S.ducha.fdy);
  if(_alive(dy) && S.flags && S.flags.duchaXun>0 && typeof ensureFuOff==='function' && typeof FU_META==='object' && FU_META){
    const fo = ensureFuOff(); const ks = Object.keys(FU_META).filter(f=>fo[f]);
    if(ks.length){ const f = ks[Math.floor(Math.random()*ks.length)]; if((fo[f].graft||0)>5) fo[f].graft -= 2; }   // 风宪有主，察吏益力
  }
  if(_alive(fdy) && S.flags && S.flags.duchaXun>0){
    Object.keys(S.provinces||{}).filter(n=>!S.provinces[n].lostTo && !S.provinces[n].occupied)
      .sort((a,b)=>(S.provinces[b].unrest||0)-(S.provinces[a].unrest||0)).slice(0,3)
      .forEach(n=>{ S.provinces[n].unrest = Math.max(0,(S.provinces[n].unrest||30)-1); });
  }
  /* 三大营 */
  const jy = (S.forces&&S.forces.ming||[]).find(m=>m.id==='jingying');
  if(jy){
    const xl = $off(S.jingPosts.xieli), jq = $off(S.jingPosts.jianqiang);
    if(_alive(xl)) jy.supply = Math.min(100,(jy.supply||50)+(xl.ability>=75?3:2));
    if(_alive(jq)){
      if((jq.graft||0)>=55){ jy.supply = Math.max(0,(jy.supply||50)-4); }   // 墨珰克扣军资甚重——纵有协理营务，补给亦反损
      else jy.morale = Math.min(100,(jy.morale||50)+1);
    }
  }
  /* 风闻弹章 */
  tryDuchaImpeach();
};
})();
