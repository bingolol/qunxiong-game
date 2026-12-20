/* ================= 九边防务 + 缇骑驻府（v172） =================
   九边军镇：镇守总兵 / 协守副总兵 / 镇守太监 三缺，两总督（三边·蓟辽）辖数镇。
   季结：镇将弹压地方、补给驻军；镇守太监密报边情；俸禄按缺支销。
   缇骑驻府：驻明府=监察贪腐弹压地方；驻敌境=细作探报，解锁彼国虚实。 */
(function(){
const G = typeof window!=='undefined' ? window : globalThis;

const $off = id=>(S.officials||[]).find(o=>o.id===id);
const TOWNS = ()=>(typeof FRONTIER_TOWNS!=='undefined' ? FRONTIER_TOWNS : []);
const VICS  = ()=>(typeof FRONTIER_VICEROYS!=='undefined' ? FRONTIER_VICEROYS : []);
const townOf = tid=>TOWNS().find(t=>t.id===tid);
const PAY = ()=>Object.assign({zb:2,fb:1,nc:1,bd:1,du:3}, typeof FRONTIER_PAY!=='undefined' ? FRONTIER_PAY : {});

/* 某省隶何镇（兵牌联动/季结同用） */
G.townOfProv = prov=>{
  let hit = null;
  TOWNS().forEach(t=>{ if(!hit && t.provs.indexOf(prov)>=0) hit = t; });
  return hit;
};

function slotHolder(oid){
  const g = S.garrisons||{};
  for(const tid in g){ const s=g[tid]||{}; for(const k of ['zb','fb','nc','bd']) if(s[k]===oid) return true; }
  const v = S.viceroys||{};
  for(const vid in v) if(v[vid]===oid) return true;
  return false;
}
G.frontierBusy = slotHolder;   // 供督抚/内廷/外放查重（v173）
/* 督抚+内廷占用（定义在 dufu.js；此处防未载时容错） */
const dufuBusyOf = oid=> (typeof G.dufuBusy==='function') ? G.dufuBusy(oid) : false;
function vicCovering(tid){ return VICS().find(v=>v.towns.indexOf(tid)>=0) || null; }
function vicAlive(vid){ const o = $off((S.viceroys||{})[vid]); return (o && !o.dead && !o.jailed) ? o : null; }

/* 候选池 */
function poolOf(slot){
  const ok = o=>!o.dead && !o.jailed && !slotHolder(o.id) && !dufuBusyOf(o.id) && !/革职闲住|逆案|流戍|致仕归田/.test(o.pos||'');   // v228：黜落废员不预镇任——非经恩诏起复不得与选
  if(slot==='nc') return S.officials.filter(o=>ok(o) && (o.faction||'').indexOf('宦')>=0)
    .sort((a,b)=>(b.ability||0)-(a.ability||0));
  const isWu = o=>(typeof _isWuOfficial==='function') ? _isWuOfficial(o) : ((o.faction||'').indexOf('军')>=0);
  if(slot==='du'){
    /* v222：总督节制数镇，封疆之任须三品以上资序（与文督廷推同闸）——七品编修遽督数镇、
       一朝躐至三品之弊永绝；三品不足四员，方以四品才臣充数 */
    const _pin = o=>(typeof pinOf==='function' ? pinOf(o) : (o.pin||5));
    const base = o=>ok(o) && (o.faction||'').indexOf('宦')<0 && !isWu(o) && (o.ability||0)>=70;
    let pool = S.officials.filter(o=>base(o) && _pin(o)<=3).sort((a,b)=>(b.ability||0)-(a.ability||0));
    if(pool.length<4) pool = pool.concat(S.officials.filter(o=>base(o) && _pin(o)===4).sort((a,b)=>(b.ability||0)-(a.ability||0)));
    return pool;   // 总督节制数镇——明制以文臣充任，行伍不与
  }
  if(slot==='bd') return S.officials.filter(o=>ok(o) && (o.faction||'').indexOf('宦')<0 && !isWu(o)
    && !o.post && !o.postRole   // v216：在任外官不预——封疆巡抚就四品兵备，崇卑失序（玩家在案）
    && (o.ability||0)>=55 && (typeof pinOf==='function' ? pinOf(o) : 9)>=4 && (typeof pinOf==='function' ? pinOf(o) : 9)<=5)
    .sort((a,b)=>(b.ability||0)-(a.ability||0));   // 兵备道：明制以按察副使、佥事充——四五品文臣整饬兵备、督理粮台，方合班次
  const minAb = slot==='zb' ? 68 : 55;
  const wuBase = o=>(o.faction==='军门' || isWu(o));   // 总兵副将：行伍之缺——文臣不预
  return S.officials.filter(o=>ok(o) && wuBase(o)
    && ((o.ability||0)>=minAb || (o.ability||0)>=(slot==='zb'?80:72) || (o.persona==='martyr'&&(o.ability||0)>=60)))
    .sort((a,b)=>{ const am=a.faction==='军门'?1:0, bm=b.faction==='军门'?1:0; if(am!==bm) return bm-am;   // 军门人物为先——总兵之任，行伍为本
      return (b.ability||0)-(a.ability||0); });
}

const SLOT_NAME = {zb:'镇守总兵', fb:'协守副将', nc:'镇守太监', bd:'整饬兵备道', du:'总督'};
/* 实任职位名（供官员调度页显示） */
G.frontierPostOf = oid=>{
  const g=S.garrisons||{};
  for(const tid in g){ const s=g[tid]||{}; for(const k of ['zb','fb','nc','bd']) if(s[k]===oid){ const t=townOf(tid); return (t?t.name:'边镇')+'·'+SLOT_NAME[k]; } }
  const v=S.viceroys||{};
  for(const vid in v) if(v[vid]===oid){ const vv=VICS().find(x=>x.id===vid); return vv?vv.name:'总督'; }
  return '';
};

/* ---------- 任命 / 罢黜 ---------- */
let _pick = null;
G.frontierPick = (tid, slot)=>{
  const pool = poolOf(slot).slice(0,30);   // v216：16→30——在朝候任武进士被截断出不来之诉（玩家在案），榜下皆可简拔
  if(!pool.length){ tip(slot==='nc'?'内廷无可使之宦。':'朝中无堪任之将——可俟廷推、军功简拔得人后再放。'); return; }
  _pick = {tid, slot};
  const rows = pool.map(o=>`<tr>
    <td><b>${o.name}</b><br><span style="font-size:12px;color:#8a6a3a">${o.pos||''}</span></td>
    <td>才<b>${o.ability}</b> · 忠<b>${o.loyalty===undefined?'—':o.loyalty}</b>${(o.graft||0)>=40?' · <span style="color:#a03a2a">有墨声</span>':''}</td>
    <td style="text-align:right"><button class="btn small" onclick="frontierAppoint('${o.id}')">任 命</button></td></tr>`).join('');
  modal(`<h2>廷推 · ${SLOT_NAME[slot]}</h2>
    <p class="pp-desc">${slot==='nc'?'镇守太监代天巡军——密报边情，然侵夺将权、文官侧目。':slot==='du'?'总督节制数镇，事权綦重——非才望兼备者不可畀。':slot==='bd'?'兵备道以文臣整饬兵备、督理粮台——防区动乱渐戢、驻军补给稍足；镇虽无将，有兵备道在，虏亦难窥其虚。':'总兵官镇守一方：弹压地方、整饬营伍；协守副将佐之，主将缺则摄其事。'}</p>
    <table class="pp-table">${rows}</table>
    <div style="text-align:right;margin-top:8px"><button class="btn small ghost" onclick="showFrontier()">返回九边</button></div>`);
};
G.frontierAppoint = oid=>{
  if(!_pick) return;
  const o = $off(oid); const {tid, slot} = _pick; _pick = null;
  if(!o || o.dead || o.jailed || slotHolder(oid)){ tip('此人已不可使。'); showFrontier(); return; }
  /* v240 军督加衔出镇（与文督同制）：阁臣/尚书/侍郎拜九边总督——部阁之任遥领如故，人去而职不空 */
  const keepBu = slot==='du' ? Object.keys(S.liubu||{}).filter(k=>S.liubu[k]===oid) : [];
  const keepShi = slot==='du' ? Object.keys(S.liubuShi||{}).filter(k=>S.liubuShi[k]===oid) : [];
  const wasShoufu = slot==='du' && S.neigeId===oid, wasYuan = slot==='du' && (S.neigeYuan||[]).indexOf(oid)>=0;
  const left = (typeof G.vacateOffice==='function') ? G.vacateOffice(oid) : '';   // 一人一职：先解旧任
  if(keepBu.length || keepShi.length || wasShoufu || wasYuan){
    keepBu.forEach(k=>{ S.liubu[k]=oid; });
    keepShi.forEach(k=>{ S.liubuShi[k]=oid; });
    if(wasShoufu){ S.neigeId=oid; S.neigeYuan=(S.neigeYuan||[]).filter(x=>x!==oid); }
    else if(wasYuan){ S.neigeYuan=S.neigeYuan||[]; if(S.neigeYuan.indexOf(oid)<0) S.neigeYuan.push(oid); }
    o.jiaxian = keepBu.map(k=>k+'部尚书').concat(keepShi.map(k=>k+'部侍郎'), wasShoufu?['首辅']:(wasYuan?['阁臣']:[])).join('、');
  } else if(slot==='du') delete o.jiaxian;
  if(slot==='du'){ S.viceroys = S.viceroys||{}; S.viceroys[tid] = oid; }
  else { S.garrisons = S.garrisons||{}; S.garrisons[tid] = S.garrisons[tid]||{}; S.garrisons[tid][slot] = oid; }
  const where = slot==='du' ? (VICS().find(v=>v.id===tid)||{}).name : (townOf(tid)||{}).name;
  /* v195：拜将即书其衔——九边之任向不登档，pos 滞留「在籍」旧衔（孙传庭镇蓟镇仍挂六品之案，玩家在案）；
     官衔栏随实任刷新，品级、文武之辨自此有据 */
  o.pos = slot==='du' ? (where||'总督') : ((where||'边镇')+'·'+SLOT_NAME[slot]);
  o.loyalty = Math.min(100, (o.loyalty||50)+3);   // 受命边镇，感荷殊恩
  S.log.push(`以${o.name}为${where||''}${SLOT_NAME[slot]}${o.jiaxian?`（加衔出镇，${o.jiaxian}遥领如故）`:''}${left?`（解其${left}任）`:''}`);
  if(typeof G.cvAdd==='function') G.cvAdd(o, '拜'+(where||'')+SLOT_NAME[slot]+(o.jiaxian?'（加衔出镇）':''));
  S.army = Math.min(100, (S.army||50)+1);
  tip(`${o.name} 拜${where||''}${SLOT_NAME[slot]}${o.jiaxian?`，加衔出镇——${o.jiaxian}之任遥领如故`:''}——望阙叩谢，即日赴镇。`);
  if(typeof save==='function') save();
  showFrontier();
};
G.frontierDismiss = (tid, slot)=>{
  const oid = slot==='du' ? (S.viceroys||{})[tid] : ((S.garrisons||{})[tid]||{})[slot];
  const o = oid && $off(oid);
  if(slot==='du'){ if(S.viceroys) delete S.viceroys[tid]; }
  else if(S.garrisons && S.garrisons[tid]) S.garrisons[tid][slot] = null;
  /* v240：加衔出镇者罢黜——督印与部阁遥领之任并夺（与文督同制） */
  if(o && slot==='du' && o.jiaxian && typeof G.vacateOffice==='function') G.vacateOffice(o.id);
  if(o){ delete o.jiaxian; o.pos='革职闲住'; o.loyalty = Math.max(0, (o.loyalty||50)-5); S.log.push(`夺${o.name}${SLOT_NAME[slot]}职`); }
  S.army = Math.max(0, (S.army||50)-1);
  tip(o ? `${o.name} 奉诏回籍——边镇缺官，须早补授。` : '已罢。');
  if(typeof save==='function') save();
  showFrontier();
};
/* 召还入朝候任（v183）：解边任而不夺官，可另铨他职；v240：加衔出镇者归部阁本任 */
G.frontierRecall = (tid, slot)=>{
  const oid = slot==='du' ? (S.viceroys||{})[tid] : ((S.garrisons||{})[tid]||{})[slot];
  const o = oid && $off(oid);
  if(slot==='du'){ if(S.viceroys) delete S.viceroys[tid]; }
  else if(S.garrisons && S.garrisons[tid]) S.garrisons[tid][slot] = null;
  let backTo = '';
  if(o){
    if(slot==='du' && o.jiaxian){ backTo = o.jiaxian; o.pos = o.jiaxian.split('、')[0]; delete o.jiaxian; S.log.push(`召${o.name}入朝——解督印，${backTo}本任如故`); }
    else { o.pos='候任京师'; S.log.push(`召${o.name}入朝——候任京师`); }
    o.loyalty = Math.max(0, (o.loyalty||50)-1);
  }
  tip(o ? (backTo ? `${o.name} 奉诏入朝——解督印，${backTo}本任如故。` : `${o.name} 奉诏入朝——候任京师，可另铨他职。`) : '已召还。');
  if(typeof save==='function') save();
  showFrontier();
};

/* ---------- 面板 ---------- */
G.showFrontier = ()=>{
  if(S.nmMode){ tip('残局偏安，九边旧事不堪提——当前惟军机光复一途。'); showWar(); return; }
  guideOnce('jiubian','【九边】各镇置总兵镇守、副将协守；镇守太监代天巡军、密报边情。镇得其人：地方渐安、营伍补给日足，兴师该方亦多得胜算。缺俸按季支销，总督另计。');
  S.garrisons = S.garrisons||{}; S.viceroys = S.viceroys||{};
  const pay = PAY();
  const vicCards = VICS().map(v=>{
    const o = vicAlive(v.id);
    const tnames = v.towns.map(t=>(townOf(t)||{}).name||t).join('、');
    return `<div class="force-card">
      <div class="fc-head">${v.name}<span class="fc-men">${o?o.name:'缺 官'}</span></div>
      <div class="fc-note">${v.desc}<br><span style="color:#8a6a3a">辖：${tnames} · 俸 ${pay.du}万/季</span></div>
      ${o?`<div class="fc-row"><span class="fc-k">才${o.ability} · 忠${o.loyalty===undefined?'—':o.loyalty}</span>
          <span><button class="btn small ghost" onclick="frontierRecall('${v.id}','du')">召 还</button><button class="btn small ghost" onclick="frontierDismiss('${v.id}','du')">罢 黜</button></span></div>`
        :`<div style="margin-top:6px"><button class="btn small" onclick="frontierPick('${v.id}','du')">廷推总督</button></div>`}
    </div>`;
  }).join('');
  const townCards = TOWNS().map(t=>{
    const locked = t.needLiao && !(S.flags && S.flags.liaoRetaken);
    const g = S.garrisons[t.id]||{};
    const vic = vicCovering(t.id), vicO = vic && vicAlive(vic.id);
    const slotOf = slot=>{
      const o = g[slot] && $off(g[slot]);
      const live = o && !o.dead && !o.jailed;
      if(locked) return `<td><span style="color:#8a6a3a">—</span></td>`;
      return `<td><b>${SLOT_NAME[slot]}</b>：${live?`${o.name}（才${o.ability}）`:'<span class="warn">缺</span>'}
        ${live?`<button class="btn small ghost" onclick="frontierRecall('${t.id}','${slot}')">还</button><button class="btn small ghost" onclick="frontierDismiss('${t.id}','${slot}')">罢</button>`
              :`<button class="btn small" onclick="frontierPick('${t.id}','${slot}')">任命</button>`}</td>`;
    };
    return `<div class="force-card${locked?'':''}">
      <div class="fc-head">${t.name} <span style="font-size:12px;color:#8a6a3a;font-weight:normal">${t.seat}</span>
        <span class="fc-men">${locked?'未复':vicO?('属 '+vicO.name):''}</span></div>
      <div class="fc-note">${t.desc}<br><span style="color:#8a6a3a">防区：${t.provs.join('、')}${t.war?' · 当 '+({liao:'辽事',chahar:'察哈尔',korea:'东征',beifa:'北伐'}[t.war]||'')+' 之冲':''}</span></div>
      ${locked?`<div class="fc-note warn">辽东未复，此镇未开——兴师复辽，而后置将。</div>`
        :`<table class="pp-table" style="margin-top:4px"><tr>${slotOf('zb')}</tr><tr>${slotOf('fb')}</tr><tr>${slotOf('nc')}</tr><tr>${slotOf('bd')}</tr></table>`}
    </div>`;
  }).join('');
  // 现役缺俸合计
  let totK=0, totN=0;
  TOWNS().forEach(t=>{ const g=S.garrisons[t.id]||{}; const lock=t.needLiao&&!(S.flags&&S.flags.liaoRetaken); if(lock) return;
    ['zb','fb','nc','bd'].forEach(k=>{ const o=g[k]&&$off(g[k]); if(o&&!o.dead&&!o.jailed){ if(k==='nc') totN+=pay.nc; else totK+=pay[k]; } }); });
  VICS().forEach(v=>{ if(vicAlive(v.id)) totK+=pay.du; });
  modal(`<h2>九边防务</h2>
    <p class="pp-desc">镇将得人，则边尘不惊——<b>动乱渐戢 · 营伍补给日足 · 兴师该方胜算稍增</b>。镇守太监密报边情（耳目渐长），然其人多墨，或反扰地方；文官亦恶之。现任诸缺季俸：国库 <b>${totK}</b> 万 · 内帑 <b>${totN}</b> 万。</p>
    <div class="pp-sec">督 师</div>${vicCards}
    <div class="pp-sec">九 镇</div>${townCards}
    <div style="text-align:right;margin-top:8px"><button class="btn small ghost" onclick="closeModal()">收起</button></div>`);
};

/* ---------- 季结 ---------- */
G.garrisonTick = report=>{
  if(typeof FRONTIER_TOWNS==='undefined' || !S || S.nmMode) return;
  S.garrisons = S.garrisons||{}; S.viceroys = S.viceroys||{};
  const pay = PAY(); let totK=0, totN=0;
  const lines = [];
  // 亡故/系狱者自动出缺
  TOWNS().forEach(t=>{ const g=S.garrisons[t.id]; if(!g) return;
    ['zb','fb','nc','bd'].forEach(k=>{ const o=g[k]&&$off(g[k]);
      if(g[k] && (!o || o.dead || o.jailed)){
        lines.push(`${t.name}${SLOT_NAME[k]}${o?o.name:''}${!o?'':o.dead?'病卒于镇':'系诏狱'}——其缺待补。`);
        g[k]=null; } }); });
  VICS().forEach(v=>{ const oid=S.viceroys[v.id]; const o=oid&&$off(oid);
    if(oid && (!o || o.dead || o.jailed)){ lines.push(`${v.name}${o?o.name:''}${!o?'':o.dead?'卒于军':'系狱'}——督师出缺，边事孔棘，宜早廷推。`); delete S.viceroys[v.id]; } });
  // 各镇季效
  TOWNS().forEach(t=>{
    const g = S.garrisons[t.id]; if(!g) return;
    if(t.needLiao && !(S.flags && S.flags.liaoRetaken)) return;
    const zb = g.zb && $off(g.zb), fb = g.fb && $off(g.fb), nc = g.nc && $off(g.nc), bd = g.bd && $off(g.bd);
    const zbL = zb && !zb.dead && !zb.jailed, fbL = fb && !fb.dead && !fb.jailed, ncL = nc && !nc.dead && !nc.jailed, bdL = bd && !bd.dead && !bd.jailed;
    if(!zbL && !fbL && !ncL && !bdL) return;
    if(zbL) totK+=pay.zb; if(fbL) totK+=pay.fb; if(ncL) totN+=pay.nc; if(bdL) totK+=pay.bd;
    if(bdL){   // 兵备道：文臣督理粮台、整饬营伍——防区动乱渐戢，驻军补给稍足
      t.provs.forEach(pv=>{
        const pd = S.provinces && S.provinces[pv]; if(!pd || pd.lostTo || pd.occupied || pd.daxi) return;
        pd.unrest = Math.max(0, (pd.unrest||30)-1);
      });
      (S.forces.ming||[]).forEach(u=>{ if(t.provs.indexOf(u.prov)>=0 && (u.men||0)>0){ u.supply=Math.min(100,(u.supply||50)+1); } });
    }
    const vic = vicCovering(t.id), vicO = vic && vicAlive(vic.id);
    const chief = zbL ? zb : (fbL ? fb : null);   // 主将缺则副将摄事（半效）
    const half = zbL ? 1 : 0.5;
    t.provs.forEach(pv=>{
      const pd = S.provinces && S.provinces[pv]; if(!pd || pd.lostTo || pd.occupied || pd.daxi) return;
      if(chief){
        const k = (chief.campaign ? 0.5 : 1) * half;
        let dUn = chief.ability>=75 ? 2 : 1;
        if(vicO && vicO.ability>=78) dUn += 1;
        pd.unrest = Math.max(0, (pd.unrest||30) - Math.max(1, Math.round(dUn*k)));
      }
      if(ncL && (nc.graft||0)>=55) pd.unrest = Math.min(100, (pd.unrest||30)+1);   // 墨珰扰地方
    });
    if(chief){
      const k = (chief.campaign ? 0.5 : 1) * half;
      const sup = Math.round((chief.ability>=75?4:2)*k) + (vicO?1:0);
      (S.forces.ming||[]).forEach(u=>{ if(t.provs.indexOf(u.prov)>=0 && (u.men||0)>0){
        u.supply = Math.min(100, (u.supply||50)+sup);
        u.morale = Math.min(100, (u.morale||50)+1);
      }});
    }
  });
  VICS().forEach(v=>{ if(vicAlive(v.id)) totK+=pay.du; });
  // 镇守太监密报：耳目渐长；文官衔之
  const ncN = TOWNS().reduce((a,t)=>{ const g=S.garrisons[t.id]||{}; const o=g.nc&&$off(g.nc);
    return a + ((o&&!o.dead&&!o.jailed)?1:0); }, 0);
  if(ncN>=2){
    S.intel = Math.min(100, (S.intel===undefined?15:S.intel)+1);
    S._ncFrac = (S._ncFrac||0)+0.5; if(S._ncFrac>=1){ S._ncFrac-=1; S.wenguan = Math.max(0,(S.wenguan||50)-1); }
  }
  if(totK>0) S.treasury = (S.treasury||0)-totK;
  if(totN>0) S.neichu = (S.neichu||0)-totN;
  if(lines.length) report.push(lines.slice(0,2).join('；')+(lines.length>2?'……':''));
  if(totK>0 || totN>0) report.push(`九边缺俸：国库−${totK}万 · 内帑−${totN}万——各镇将弁弹压地方、整饬营伍。`);
};

/* ---------- 出征胜算联动 ---------- */
G._frontierWarBonus = tid=>{
  if(!S || S.nmMode) return 0;
  let b = 0;
  TOWNS().forEach(t=>{
    if(t.war!==tid) return;
    if(t.needLiao && !(S.flags&&S.flags.liaoRetaken)) return;
    const g = (S.garrisons||{})[t.id]; if(!g) return;
    const zb = g.zb && $off(g.zb);
    if(zb && !zb.dead && !zb.jailed && !zb.campaign) b += 0.02 + (zb.ability>=80?0.01:0);
  });
  VICS().forEach(v=>{
    const covers = v.towns.some(x=>{ const tt=townOf(x); return tt && tt.war===tid; });
    if(covers && vicAlive(v.id)) b += 0.03;
  });
  return Math.min(0.09, b);
};

/* v192：三边总督在任——秦地剿寇（平叛/进剿）得其擘画：御套虏、剿流寇，事权一于阃外。
   三边诸镇无对外战事（war 皆 null），_frontierWarBonus 沾不到剿寇——别立此助 */
G._sanbianVicBonus = ()=>{
  if(!S || S.nmMode) return 0;
  if(!VICS().some(x=>x.id==='sanbian')) return 0;
  const o = vicAlive('sanbian'); if(!o) return 0;
  return 0.03 + ((o.ability||0)>=80 ? 0.01 : 0);
};

/* ================= 缇骑驻府 ================= */
const TIQI_CAP = 5;
G.tiqiCap = ()=>TIQI_CAP;
G.tiqiOf = fu=>(S.tiqis||[]).find(t=>t.fu===fu) || null;

G.tiqiSend = (fu, kind)=>{
  const m = (typeof FU_META==='object'&&FU_META&&FU_META[fu]); if(!m) return;
  S.tiqis = S.tiqis||[];
  if(tiqiOf(fu)){ tip('此地已有缇骑驻札。'); return; }
  if(S.tiqis.length>=TIQI_CAP){ tip(`缇骑五队俱在外——厂卫人手止于此，遣新须先撤旧。`); return; }
  const cost = kind==='scout'?4:3;
  if((S.neichu||0)<cost){ tip(`内帑不足 ${cost} 万——缇骑出入，皆内廷经费。`); return; }
  if(kind==='scout' && (S.intel||0)<20){ tip('厂卫耳目未密（须≥20）——越境遣细作，先振厂卫。'); return; }
  S.neichu -= cost;
  S.tiqis.push({fu:fu, kind:kind, q:(S.year||1627)*10+(S.quarter||1)});
  if(kind==='scout'){ S.fogLift = S.fogLift||{}; S.fogLift[m.parent] = 1; }
  S.log.push(`遣缇骑驻${m.disp||fu}${kind==='scout'?'（渡海越境为细作）':''}`);
  tip(kind==='scout'
    ? `缇骑暗渡${m.parent}——彼国虚实，自此逐季来报（季费内帑1万）。`
    : `缇骑驻札${m.disp||fu}——监察守令、弹压地方（季费内帑1万）。`);
  if(typeof save==='function') save();
  if(typeof showFuZhi==='function') showFuZhi(fu);
};
G.tiqiRecall = fu=>{
  const i = (S.tiqis||[]).findIndex(t=>t.fu===fu); if(i<0) return;
  const t = S.tiqis[i]; const m = FU_META[fu]||{};
  S.tiqis.splice(i,1);
  if(t.kind==='scout' && S.fogLift){ delete S.fogLift[m.parent]; }
  S.log.push(`撤回驻${m.disp||fu}缇骑`);
  tip(`缇骑奉诏回京——${m.disp||fu} 驻札已撤。`);
  if(typeof save==='function') save();
  if(typeof showFuZhi==='function' && document.querySelector('.modal')) showFuZhi(fu);
};

G.tiqiTick = report=>{
  if(!S || !S.tiqis || !S.tiqis.length) return;
  S.fogLift = S.fogLift||{};
  let up = 0; const gone = [];
  S.tiqis = S.tiqis.filter(t=>{
    const m = FU_META[t.fu]; if(!m) return false;
    if(t.kind==='watch'){
      const own = (S.fuOwn&&S.fuOwn[t.fu]) || (typeof PROV_PATHS!=='undefined'&&PROV_PATHS[m.parent]?'ming':'');
      if(own!=='ming'){ gone.push(m.disp||t.fu); return false; }   // 此地已非明土——缇骑撤还
      const pd = S.provinces && S.provinces[m.parent];
      if(pd && (pd.lostTo || pd.occupied)){ gone.push(m.disp||t.fu); return false; }   // 母省沦陷，缇骑立不住
      if(pd){
        pd.unrest = Math.max(0, (pd.unrest||30)-1);
        if(typeof ensureFuOff==='function'){
          const o = ensureFuOff()[t.fu];
          if(o && o.trait==='贪'){ o.graft = Math.max(0,(o.graft||0)-3); }
        }
        /* v241：缇骑驻府兼压缙绅——族势每季渐戢，省势随府俱下（玩家"驻好几季不下降"之诉，在案） */
        if(typeof ensureFuData==='function'){
          const fd = ensureFuData(t.fu);
          if(fd) fd.gentry = Math.max(5, (fd.gentry===undefined?50:fd.gentry)-2);
          if(typeof fuClanSync==='function') fuClanSync(m.parent);
        }
      }
      up += 1; return true;
    } else {
      S.fogLift[m.parent] = 1;
      S._intelFrac = (S._intelFrac||0)+0.4;
      if(S._intelFrac>=1){ S._intelFrac-=1; S.intel = Math.min(100,(S.intel===undefined?15:S.intel)+1); }
      up += 1; return true;
    }
  });
  if(gone.length) report.push(`缇骑来报：${gone.join('、')}已非明土，驻札缇骑撤还。`);
  S.neichu = (S.neichu||0)-up;
  if(S.neichu<0){
    S.neichu = 0;
    S.tiqis = []; S.fogLift = {};
    report.push('<span class="warn">内帑告竭——缇骑马费无出，驻外诸队尽数撤回，边情复黯。</span>');
  }
};

/* 厂卫面板用：缇骑列表 */
G.tiqiListHtml = ()=>{
  const list = S.tiqis||[];
  if(!list.length) return '<p class="pp-desc" style="color:#8a6a3a">缇骑未出——可赴舆图点开府县（放大至府界可见）遣驻：驻明府监察守令，驻敌境为细作。</p>';
  const rows = list.map(t=>{
    const m = FU_META[t.fu]||{};
    return `<tr><td>${m.disp||t.fu} <span style="font-size:12px;color:#8a6a3a">${m.parent||''}</span></td>
      <td>${t.kind==='scout'?'<span style="color:#7a5a20">细作·探彼虚实</span>':'驻札·监察守令'}</td>
      <td style="text-align:right"><button class="btn small ghost" onclick="tiqiRecall('${t.fu}')">撤回</button></td></tr>`;
  }).join('');
  return `<table class="pp-table">${rows}</table>
    <p class="pp-desc" style="color:#8a6a3a;margin-top:4px">在外缇骑 ${list.length}/${TIQI_CAP} 队 · 季费内帑 ${list.length} 万</p>`;
};
})();
