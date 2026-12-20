/* ================= v213 君臣博弈一期（junchen.js） =================
   明末之难，不止女真与义军——更在皇帝与大臣的博弈。玩家有上帝视角，故外患难制；
   此卷把「天眼」蒙上一半：你看到的世界，是大臣想让你看到的。
   一、君臣相疑 S.courtTrust（0~100，开局72）：廷杖/抄家/滥爵/兴狱则疑，大捷/推恩/纳谏则洽。
       疑则能臣称病、任事敷衍；洽则政令畅行。条在主界面侧栏可见，点开知损益。
   二、粉饰奏报：行省主官贪高忠低则奏报失真——灾区报丰收、鼎沸报粗安。
       面板数据皆标来源（📝奏报 / ✓厂卫核实 / ⚠与密报不符）；耳目高则起疑，缇骑/巡按至则见真。
       太平无粉饰，中兴大贪方粉饰，日月将沉/铁案普遍粉饰。被粉饰坑了，事后必有言官揭穿复盘。
   三、廷推无人：党争炽而皇威坠，除书难下——廷臣相推，无人肯往。
   四、哭穷捐输：太仓将竭，廷臣户户称罄——温言得零头，核产见真钱（拷饷之镜）。
   五、考成法：岁末课六部殿最——数字好看了，地方可能烂掉了。
   挂载：endSeason 调 jcTick(report)（zeiTick 之后）；地方面板调 jcView(name)。 */
(function(){
'use strict';
const G = typeof window!=='undefined' ? window : globalThis;
const qk = ()=> (S.year||1627)*10+(S.quarter||1);

/* ---------- 一、君臣相疑 ---------- */
G.courtTrust = ()=> (S.courtTrust===undefined?72:S.courtTrust);
G.courtShift = d=>{
  if(S.nmMode) return;
  const before = courtTrust();
  S.courtTrust = Math.max(0, Math.min(100, +(before + d).toFixed(1)));
  if(d<=-6) S.log.push('君臣之际益疑（'+(d)+'）');
  else if(d>=6) S.log.push('君臣之际渐洽（+'+d+'）');
};
G.courtTrustWord = v=>{
  v = v===undefined?courtTrust():v;
  return v>=80?'相得' : v>=60?'尚洽' : v>=40?'相猜' : v>=20?'相疑' : '水火';
};
/* 相疑之报：任事敷衍——朝会办事、部务效率的折扣系数（0.8~1.05），供他处取用 */
G.courtEff = ()=>{ const t=courtTrust(); return t>=80?1.05 : t>=60?1 : t>=40?0.95 : t>=20?0.88 : 0.8; };
G.junchenPanel = ()=>{
  const t = courtTrust();
  const gra = Math.round(avgGraft());
  modal(`<h2>君臣 · 朝堂晴雨</h2>
    <div class="report">君臣之际：<b>${courtTrustWord(t)}</b>（${Math.round(t)}/100）
      <div class="favor-bar" style="margin:6px 0"><i style="width:${Math.round(t)}%"></i></div>
      <span style="color:#8a6a3a">廷杖、抄家、兴狱、滥爵——皆伤朝堂之信；大捷、推恩、纳谏、赈抚得当——渐收其心。<br>
      相疑则诸事壅滞：部务效率 ${Math.round(courtEff()*100)}%，能臣或请告归里；相得则政令畅行，百司用命。</span></div>
    <div class="report">天下虚实：贪墨均 <b>${gra}</b> · 厂卫耳目 <b>${S.intel===undefined?15:S.intel}</b><br>
      <span style="color:#8a6a3a">${jcSugarOn()? '四方奏报或有粉饰——地方面板数据旁注「📝奏报」者，乃地方官所报，未必是实；耳目渐高则见其疑（⚠），缇骑驻府、巡按分道则得其真（✓）。':'眼下奏报尚实（本难度不启粉饰，或天下贪墨未炽）。'}</span></div>
    <div class="pp-sec">考成法${S.flags&&S.flags.kaocheng?'（施行中）':'（未行）'}</div>
    <p class="pp-desc">张居正旧法：岁末课六部殿最，及格者赏、不及格者问责。<b>其利</b>：百官不敢磨洋工，太仓岁入稍增；<b>其弊</b>：部臣为交差而催科，地方动乱暗长，君臣之际渐疑（每季-1）。</p>
    ${(S.flags&&S.flags.kaocheng)
      ? `<button class="choice-btn" onclick="jcKaocheng(0)">罢考成法<span class="hint">还政于宽——催科之扰即止，然朝臣自此知陛下法不恒定</span></button>`
      : `<button class="choice-btn" onclick="jcKaocheng(1)" ${(S.authority===undefined?65:S.authority)<45?'disabled':''}>行考成法<span class="hint">皇威须≥45——立考成簿，岁末课吏；此法一行，不易轻罢</span></button>`}
    <div style="text-align:center;margin-top:8px"><button class="btn small ghost" onclick="closeModal();showMain()">退下</button></div>`);
};
G.jcKaocheng = on=>{
  S.flags = S.flags||{};
  if(on && (S.authority===undefined?65:S.authority)<45){ tip('皇威未孚——考成之法，非威不能行。'); return; }
  S.flags.kaocheng = on?1:0;
  if(on){ S.flags.kcYear = S.year; S.flags.kcBase = S.treasury;
    S.log.push('诏行考成法');
    tip('诏下考成法：六部诸司，各立考成簿——岁终课其殿最。百司悚然，办事较前勤快了；然催科之檄亦随之四出。', 4800);
  } else {
    S.log.push('罢考成法');
    tip('考成簿付之一炬——百司称颂皇仁，办事却依旧拖沓起来。', 4200);
  }
  clamp(); save(); junchenPanel();
};

/* ---------- 二、粉饰奏报 ---------- */
/* 难度门槛：主官贪墨达此数方粉饰。太平无粉饰；中兴唯大贪；将沉/铁案普遍粉饰 */
function jcGate(){
  const d = S.diff||'normal';
  if(d==='easy') return 999;
  if(d==='hard') return 42;
  if(d==='iron') return 32;
  return 60;
}
G.jcSugarOn = ()=>{ if(S.nmMode) return false; return avgGraft() >= (S.diff==='hard'||S.diff==='iron'?30:45) || jcGate()<999 && (S.officials||[]).some(o=>!o.dead&&o.post&&(o.graft||0)>=jcGate()); };
/* 该省主官（布政/巡抚，外任官员中贪墨最高者——粉饰演他为主） */
function jcGovernor(name){
  const offs = (S.officials||[]).filter(o=>!o.dead && !o.jailed && o.post===name);
  if(!offs.length) return null;
  return offs.sort((a,b)=>((b.graft||0)+((100-(b.loyalty===undefined?50:b.loyalty))*0.3)) - ((a.graft||0)+((100-(a.loyalty===undefined?50:a.loyalty))*0.3)))[0];
}
/* 季末刷新粉饰底账：dd._rpt = {morale, unrest, disaster, by} */
function jcRefresh(){
  if(S.nmMode) return;
  const gate = jcGate();
  Object.keys(S.provinces||{}).forEach(n=>{
    const dd = S.provinces[n]; if(!dd || dd.lostTo || dd.occupied || dd._dominion) { if(dd) dd._rpt=null; return; }
    const gov = jcGovernor(n);
    if(!gov || (gov.graft||0) < gate){ dd._rpt = null; return; }
    /* 粉饰幅度：贪愈甚、忠愈薄，胆愈大。封顶四成——过犹则不问可知其伪 */
    const nerve = Math.min(0.4, ((gov.graft||0)-gate)/120 + Math.max(0,(55-(gov.loyalty===undefined?50:gov.loyalty)))/250 + 0.12);
    const r = {
      by: gov.name,
      morale: Math.min(96, Math.round((dd.morale===undefined?50:dd.morale) * (1+nerve*0.8) + nerve*22)),
      unrest: Math.max(3, Math.round((dd.unrest===undefined?30:dd.unrest) * (1-nerve) - nerve*18)),
      disaster: (dd.disaster && nerve>0.22 && (S.diff==='hard'||S.diff==='iron')) ? null : (dd.disaster||null),
      disasterLv: dd.disasterLv,
    };
    if(r.disaster===null && dd.disaster) r.hidDis = dd.disaster;
    dd._rpt = r;
  });
}
/* 核实来源：耳目≥62 全局起疑得真 / 缇骑驻其府 / 巡按所至（_verified 季度戳） */
function jcVerified(name){
  if((S.intel===undefined?15:S.intel) >= 62) return true;
  const dd = (S.provinces||{})[name];
  if(dd && (dd._verified||0) >= qk()) return true;
  try{
    if((S.tiqis||[]).length && typeof FU_META==='object'){
      for(const t of S.tiqis){ const fm = FU_META[t.fu]; if(fm && fm.parent===name) return true; }
    }
  }catch(e){}
  return false;
}
/* 面板取数：有粉饰且未核实→奏报版；耳目渐高（≥46）则注「与密报不符」 */
G.jcView = name=>{
  const dd = (S.provinces||{})[name]; if(!dd) return null;
  const r = dd._rpt;
  if(!r || S.nmMode) return {morale:dd.morale, unrest:dd.unrest, disaster:dd.disaster, src:'real'};
  if(jcVerified(name)) return {morale:dd.morale, unrest:dd.unrest, disaster:dd.disaster, src:'verified', by:r.by};
  const suspect = (S.intel===undefined?15:S.intel) >= 46;
  return {morale:r.morale, unrest:r.unrest, disaster:r.disaster, hidDis:r.hidDis, src:suspect?'suspect':'sugar', by:r.by};
};
/* 首遇粉饰的教学弹——让玩家懂规则，而不是觉得游戏耍赖 */
let _tutFired = false;
G.jcTutor = name=>{
  if(_tutFired || (S.flags&&S.flags._jcTutor)) return;
  const dd = (S.provinces||{})[name]; if(!dd || !dd._rpt) return;
  if(jcVerified(name)) return;
  const gap = Math.abs((dd._rpt.unrest||0)-(dd.unrest||0)) + Math.abs((dd._rpt.morale||0)-(dd.morale||0));
  if(gap < 12) return;
  _tutFired = true; S.flags = S.flags||{}; S.flags._jcTutor = 1;
  setTimeout(()=>{
    memorial({tag:'厂卫 · 密报', title:'奏报与密报',
      body:`<div class="report">缇骑自${name}回，密呈一事：彼处奏折称「岁稔民安」，实则民情另有隐情——<b>地方官所报，未必是实</b>。<br><br>自今，地方面板数据皆注来源：<b>📝 奏报</b>（地方官所报，贪墨重者或加粉饰）、<b>⚠ 与密报不符</b>（耳目渐高，觉其有诈）、<b>✓ 厂卫核实</b>（缇骑/巡按查实之数）。<br><br>振厂卫、遣缇骑驻府、命都察院巡按——耳目所及，方见真天下。崇祯爷在平台对大学士言：「朕非亡国之君，事事皆亡国之象——<i>朕所听所见，尽是骗朕的</i>。」</div>`,
      choices:[{t:'朕知道了——耳目不可不振', fn:()=>{ closeModal(); save(); }}]});
  }, 600);
};
/* 水落石出：被粉饰之省真动乱逾68，言官风闻揭穿——复盘教学+该省立见真 */
function jcExpose(report){
  if(S.nmMode) return;
  Object.keys(S.provinces||{}).forEach(n=>{
    const dd = S.provinces[n]; if(!dd || !dd._rpt) return;
    if((dd.unrest||0) >= 68 && !dd._exposed){
      dd._exposed = 1; dd._verified = qk()+2;   // 揭穿后三季内此省见真
      S.authority = Math.max(0,(S.authority===undefined?65:S.authority)-2);
      report.push('<span class="warn"><b>水落石出</b>——'+n+'前奏「地方粗安」（'+dd._rpt.by+'所报），今科道风闻入告：彼处实已鼎沸（动乱 '+dd.unrest+'）！陛下为奸吏所蒙。皇威-2——'+dd._rpt.by+'欺君之罪，厂卫可密访坐实。</span>');
      S.log.push(n+'粉饰败露');
      if(typeof courtShift==='function') courtShift(-2);
    }
    /* 真乱既平，粉饰自止（下季 jcRefresh 重算时若真数回落则无碍），揭穿标记随之清零 */
    if((dd.unrest||0) < 50) dd._exposed = 0;
  });
}

/* ---------- 三、廷推无人 ---------- */
function jcTuiyan(report){
  if(S.nmMode) return;
  const ph = S.partyHeat===undefined?20:S.partyHeat;
  const au = S.authority===undefined?65:S.authority;
  if(ph < 62 || au > 58) return;
  if(Math.random() > 0.16 + (ph-62)/300 + (58-au)/400) return;
  if((S.flags._jcTuiyanQ||0) >= qk()) return;
  S.flags._jcTuiyanQ = qk();
  const posts = ['总督','经略','巡抚','赈灾钦差'];
  const p = posts[Math.floor(Math.random()*posts.length)];
  memorial({tag:'铨政 · 风波', title:'廷推无人',
    body:`<div class="report">${p}有缺，廷推三日，竟无定议——甲党所举，乙党必攻；乙党所荐，甲党誓阻。群臣于朝房相揖相推，皆言「另择贤能」，实则<b>无人肯往</b>。<br><br>阁臣密奏：今之任事者，功成则妒集，事败则罪归——诸臣但求无过，谁肯任事？<br><span style="color:#8a6a3a">史曰：崇祯一朝十七年，易相五十人——任事者率不令终，宜其相推也。</span></div>`,
    choices:[
      {t:'严旨责成吏部，克期复命', hint:'皇威-2、党争-4、君臣相疑+3——雷霆之下，缺得以补，然诸臣益自危', fn:()=>{
        S.authority=Math.max(0,(S.authority===undefined?65:S.authority)-2);
        S.partyHeat=Math.max(0,(S.partyHeat===undefined?20:S.partyHeat)-4);
        courtShift(-3); S.log.push('廷推风波：严旨责成');
        closeModal(); tip('严旨切责，吏部三日而复命——缺是补上了，朝房里却更安静了。', 4200); clamp(); save(); }},
      {t:'温谕勉勖，许以「任事者不苛求小过」', hint:'君臣+3、党争+2——以德化之，然缺口仍须旬日', fn:()=>{
        courtShift(3);
        S.partyHeat=Math.min(100,(S.partyHeat===undefined?20:S.partyHeat)+2);
        S.log.push('廷推风波：温谕勉勖');
        closeModal(); tip('陛下亲谕「任事者不苛求小过」——朝臣稍安，亦有二三人肯自陈听用了。', 4200); clamp(); save(); }},
      {t:'冷置不问——看他们推到几时', hint:'党争+5、君臣相疑+2——缺悬一季，政事壅滞', fn:()=>{
        S.partyHeat=Math.min(100,(S.partyHeat===undefined?20:S.partyHeat)+5);
        courtShift(-2); S.log.push('廷推风波：冷置不问');
        closeModal(); tip('陛下拂袖——那一缺，竟悬了一季。', 3600); clamp(); save(); }},
    ]});
}

/* ---------- 四、哭穷捐输 ---------- */
function jcDonate(report){
  if(S.nmMode) return;
  if((S.treasury||0) >= 70) return;
  if((S.year||1627) < 1629) return;
  if((S.flags._jcDonateY||0) >= (S.year||1627)) return;   // 一年至多一回
  S.flags._jcDonateY = S.year;
  const gra = Math.round(avgGraft());
  const bigWigs = (S.officials||[]).filter(o=>!o.dead&&!o.jailed&&(o.graft||0)>=50).length;
  memorial({tag:'国用 · 告竭', title:'太仓将竭 · 廷臣捐输',
    body:`<div class="report">太仓仅存 <b>${S.treasury}</b> 万——户部堂官免冠顿首，请行捐输。<br><br>诏下之日，满朝哭声一片：勋臣称「田亩薄收」，阁臣称「家徒四壁」，连贪名在外者也捧出两件旧衣，说「此乃全副家当」。<br><span style="color:#8a6a3a">今在册贪墨逾五十者 ${bigWigs} 员、天下贪墨均 ${gra}——他们有钱没有钱，厂卫心里有本账。<br>史曰：甲申之岁，闯贼拷饷，自勋戚百官家得银七千万两——城破之前，人人都说自己是清官。</span></div>`,
    choices:[
      {t:'温言劝捐，观其人臣之心', hint:'所得有限（太仓+15~30）· 士绅-1——情面两全，然杯水车薪', fn:()=>{
        const g = 15+Math.floor(Math.random()*16);
        S.treasury=(S.treasury||0)+g; S.gentry=Math.max(0,(S.gentry||50)-1);
        S.log.push('劝捐得银 '+g+' 万');
        closeModal(); tip('劝捐旬日，计得 '+g+' 万两——武清侯捐了五百两，还上了一道「捐输已尽，阖家啜粥」的折子。', 4600); clamp(); save(); }},
      {t:'严旨摊派，按品起数', hint:'太仓+50~80 · 文官-4 · 士绅-3 · 君臣相疑+4——体面不再，然能济燃眉', fn:()=>{
        const g = 50+Math.floor(Math.random()*31);
        S.treasury=(S.treasury||0)+g;
        S.wenguan=Math.max(0,(S.wenguan===undefined?50:S.wenguan)-4);
        S.gentry=Math.max(0,(S.gentry||50)-3);
        courtShift(-4);
        S.log.push('摊派捐输得银 '+g+' 万');
        closeModal(); tip('严旨按品摊派，计得 '+g+' 万两。诸臣缴银之日，朝房里没人抬头看陛下。', 4600); clamp(); save(); }},
      {t:'厂卫核产 · 按赃起捐', hint:'按贪墨起数（太仓+'+Math.min(220, 60+gra*2+bigWigs*12)+' 上下）· 文官-8 · 士绅-6 · 君臣相疑+8 · 一成激变——要钱，还是要人', fn:()=>{
        const g = Math.min(220, 60+gra*2+bigWigs*12);
        S.treasury=(S.treasury||0)+g;
        S.wenguan=Math.max(0,(S.wenguan===undefined?50:S.wenguan)-8);
        S.gentry=Math.max(0,(S.gentry||50)-6);
        courtShift(-8);
        (S.officials||[]).forEach(o=>{ if(!o.dead&&(o.graft||0)>=50) o.graft=Math.max(10,(o.graft||0)-6); });
        S.log.push('厂卫核产起捐 '+g+' 万');
        let extra = '缇骑持册按门，核产起捐——旧衣尽数不见，真金白银抬出 '+g+' 万两。哭穷的嗓子，一夜之间都哑了。';
        if(Math.random()<0.12){
          const pvs = Object.keys(S.provinces||{}).filter(n=>!S.provinces[n].lostTo&&!S.provinces[n].occupied);
          if(pvs.length){ const pn=pvs[Math.floor(Math.random()*pvs.length)];
            S.provinces[pn].unrest=Math.min(95,(S.provinces[pn].unrest||30)+10);
            extra += '<br><span class="warn">然'+pn+'缙绅鼓噪，煽动佃户抗缴——彼处动乱+10。</span>'; }
        }
        closeModal(); tip(extra, 5600); clamp(); save(); }},
      {t:'罢了——朕不做这恶人', hint:'太仓如故 · 君臣+2——诸臣额手，颂陛下仁厚', fn:()=>{
        courtShift(2); S.log.push('捐输之议遂寝');
        closeModal(); tip('捐输之议遂寝——诸臣出得朝门，脚步都轻快了三分。', 4000); clamp(); save(); }},
    ]});
}

/* ---------- 五、考成法 · 岁末殿最 ---------- */
function jcKaochengYear(report){
  if(S.nmMode || !(S.flags&&S.flags.kaocheng)) return;
  if((S.flags.kcYear||0) >= (S.year||1627)) return;
  S.flags.kcYear = S.year;
  const results = [];
  /* 户：岁入增否（对行法之初的底账）；刑：天下动乱；兵：战功；吏：贪墨消长 */
  const tresOk = (S.treasury||0) >= (S.flags.kcBase||0);
  results.push({bu:'户', ok:tresOk, txt: tresOk?'帑藏稍充':'帑藏愈绌'});
  const avgUn = (()=>{ const ks=Object.keys(S.provinces||{}).filter(n=>!S.provinces[n].lostTo&&!S.provinces[n].occupied); return ks.length? ks.reduce((a,n)=>a+(S.provinces[n].unrest||30),0)/ks.length : 50; })();
  results.push({bu:'刑', ok:avgUn<52, txt:'天下动乱均 '+Math.round(avgUn)});
  results.push({bu:'兵', ok:(S.stats&&S.stats.warWin||0)>0 || ((S.forces&&S.forces.qing&&S.forces.qing.men||0)<=0), txt:(S.stats&&S.stats.warWin||0)>0?'频有捷音':'师久无功'});
  results.push({bu:'吏', ok:Math.round(avgGraft())<=42, txt:'贪墨均 '+Math.round(avgGraft())});
  results.push({bu:'礼', ok:true, txt:'典礼无阙'});
  results.push({bu:'工', ok:(S.buildQ||[]).length<=4, txt:'大工如程'});
  const bad = results.filter(r=>!r.ok);
  S.flags.kcBase = S.treasury;
  /* 考成之效：催科增入 */
  const bonus = 12+Math.floor(Math.random()*10);
  S.treasury = (S.treasury||0)+bonus;
  let body = `<div class="report">岁终考成，六部殿最如左：<br>${results.map(r=>`——${r.bu}部：${r.ok?'<b style="color:#5a7a3a">及格</b>':'<b class="warn">不及格</b>'}（${r.txt}）`).join('<br>')}<br><br>考成征比，太仓增 <b>${bonus}</b> 万；然考成簿上每多一分颜色，地方便多一分催科之苦。`;
  const choices = [];
  if(bad.length){
    body += `<br><br>${bad.map(r=>r.bu).join('、')}部不及格——如何发落，陛下圣裁。`;
    choices.push({t:'问责：夺俸半年，部堂记过', fn:()=>{
      bad.forEach(r=>{ const id=(S.liubu||{})[r.bu]; const o=(S.officials||[]).find(x=>x.id===id);
        if(o){ o.loyalty=Math.max(0,(o.loyalty===undefined?50:o.loyalty)-4); cvAdd(o, S.year+'年考成不及格，夺俸记过'); } });
      courtShift(-3); S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+2);
      S.log.push('考成问责'+bad.map(r=>r.bu).join('、')+'部');
      closeModal(); tip('问责之旨下，被责诸臣免冠谢罪——百官愈加勤勉，也愈加畏葸。皇威+2，君臣相疑+3。', 4600); clamp(); save(); }});
    choices.push({t:'宽宥：下不为例', fn:()=>{
      S.authority=Math.max(0,(S.authority===undefined?65:S.authority)-2);
      courtShift(2);
      S.log.push('考成宽宥');
      closeModal(); tip('陛下朱笔一批「下不为例」——被宥诸臣感泣，然考成簿的分量，自此轻了一半。皇威-2，君臣+2。', 4600); clamp(); save(); }});
  } else {
    body += '<br><br>六部俱及格——百司用命，此考成之效也。';
    choices.push({t:'榜示午门，以励百司', fn:()=>{
      courtShift(2); S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+1);
      S.log.push('考成六部俱及格');
      closeModal(); tip('考成榜张于午门——及部堂官俱有赏赐，百司耸动。皇威+1，君臣+2。', 4200); clamp(); save(); }});
  }
  memorial({tag:'吏治 · 考成', title:'岁终考成 · 六部殿最', body:body+'</div>', choices});
}

/* ---------- 相疑之果：能臣请告 ---------- */
function jcResign(report){
  if(S.nmMode) return;
  const t = courtTrust();
  if(t >= 35) return;
  if(Math.random() > (35-t)/90) return;
  if((S.flags._jcResignQ||0) >= qk()) return;
  const cands = (S.officials||[]).filter(o=>!o.dead&&!o.jailed&&!o.post&&(o.ability||0)>=70&&(o.loyalty===undefined?50:o.loyalty)<70&&!neigeHasSafe(o.id));
  if(!cands.length) return;
  S.flags._jcResignQ = qk();
  const o = cands[Math.floor(Math.random()*cands.length)];
  memorial({tag:'君臣 · 请告', title:o.name+' 疏请致仕',
    body:`<div class="report">${o.name}（才 ${Math.round(o.ability)}）上疏乞骸骨，其辞甚哀：<i>「臣数见同列或以杖死，或以赃败——臣非畏事，畏不能事陛下以令终也。」</i><br><br>君臣之际既疑（${courtTrustWord(t)}），能者思退——准则失一臂，留则须示之以诚。<br><span style="color:#8a6a3a">史曰：崇祯朝大臣以「平安着陆」为上策——刘宗周一年三疏乞归，非不忠也，畏也。</span></div>`,
    choices:[
      {t:'温旨慰留，手诏褒勉', hint:'君臣+4——陛下低头，士为知己者留', fn:()=>{
        courtShift(4); o.loyalty=Math.min(100,(o.loyalty||50)+6);
        cvAdd(o, '疏请致仕，温旨慰留');
        S.log.push('慰留'+o.name);
        closeModal(); tip('手诏褒勉，亲洒宸翰——'+o.name+'捧诏涕零，遂留。', 4200); clamp(); save(); }},
      {t:'准其致仕，赐金驰驿', hint:'失一能臣 · 君臣+2——好聚好散，朝中反少怨谤', fn:()=>{
        o.pos='致仕'; o.dead=0; o.retired=1;
        courtShift(2);
        S.log.push(o.name+'致仕归里');
        closeModal(); tip(o.name+'拜阙而出——临行回望宫城，深深一揖。', 4200); clamp(); save(); }},
      {t:'留中不允——国家多故，岂容高卧', hint:'其忠-8 · 君臣相疑+2——人是留下了，心是凉的', fn:()=>{
        o.loyalty=Math.max(0,(o.loyalty===undefined?50:o.loyalty)-8);
        courtShift(-2);
        S.log.push('留中不允'+o.name+'致仕');
        closeModal(); tip('疏上三次，俱留中不报——'+o.name+'自此入朝不语，遇事唯唯。', 4200); clamp(); save(); }},
    ]});
}
function neigeHasSafe(id){ try{ return typeof neigeHas==='function' && neigeHas(id); }catch(e){ return false; } }

/* ---------- 六、风闻弹劾 · 弹劾连环（v214） ----------
   弹章只露派系线索，不露真假——彻查须耗精力，耳目（S.intel≥46）则真伪立辨，不逮则两头结怨。
   斥言官可换一时安静，然言路渐塞（S.flags.yanlu）：此后弹章渐稀，赃吏弹冠。 */
function jcImpeach(report){
  if(S.nmMode) return false;
  S.flags=S.flags||{};
  if((S.flags._jcImpQ||0)+2 > qk()) return false;                    // 冷却二季
  const yan=S.flags.yanlu||0;
  if(Math.random() > 0.18/(1+yan*0.4)) return false;                 // 言路既塞，弹章渐稀
  const cands=(S.officials||[]).filter(o=>!o.dead&&!o.jailed);
  if(cands.length<4) return false;
  S.flags._jcImpQ=qk();
  cands.sort((a,b)=>(b.graft||0)-(a.graft||0));
  const pool=cands.slice(0, Math.max(3, Math.ceil(cands.length/2))); // 贪名在外者易招弹章
  const o=pool[Math.floor(Math.random()*pool.length)];
  const ph=S.partyHeat===undefined?20:S.partyHeat;
  const real=(o.graft||0)>=45 ? Math.random()<0.6 : Math.random()<0.2;   // 真赃六成（贪≥45）；余多风闻
  const framed=!real;
  const intel=S.intel===undefined?15:S.intel;
  const clue=framed
    ? (ph>=55?'细究其辞，多坐风闻，殊少实迹——背后隐隐有党争的影子（党争炽则构陷多）。':'细究其辞，多坐风闻，殊少实迹。')
    : '弹章历数其罪，月日、过付之人，言之凿凿。';
  memorial({tag:'都察院 · 风闻', title:'科道弹章：劾 '+o.name,
    body:`<div class="report">监察御史风闻入告，劾 ${o.name}「${real?'纳贿鬻爵、侵帑剥军':'交通关节、把持铨政'}」——${clue}<br><br>风闻言事，向无定谳：是真赃，还是构陷？（厂卫耳目 ${intel}——耳目 ≥46 者彻查可辨真伪；耳目不逮，查亦徒然。）${yan>0?`<br><span style="color:#8a6a3a">言路渐塞（${yan}）——科道弹章已稀，朝野噤声，贪墨者弹冠。</span>`:''}<br><span style="color:#8a6a3a">史曰：晚明弹章如飞蝗，真赃构陷参半——陛下每一笔朱批，都在给朝局定风向。</span></div>`,
    choices:[
      {t:'下厂卫彻查，务得水落石出', dis:()=>(S.energy||0)<3?'精力不济（须精力≥3）':'', hint:'精力-3 · 耳目≥46 则真伪立辨（真赃坐实追赃 / 构陷反坐言官）· 耳目不逮则两头结怨', fn:()=>{
        S.energy=Math.max(0,(S.energy||0)-3);
        if(intel>=46){
          if(real){
            o.graft=Math.max(5,(o.graft||0)-15); o.loyalty=Math.max(0,(o.loyalty===undefined?50:o.loyalty)-6);
            S.treasury=(S.treasury||0)+8; S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+1);
            courtShift(-1); cvAdd(o, '科道论劾，厂卫坐实，追赃八万');
            S.log.push('弹劾坐实：'+o.name);
            closeModal(); tip('缇骑三日夜，尽得其过付之迹——'+o.name+'罪状坐实，追赃八万入帑（贪墨-15、忠-6、皇威+1）。满朝知陛下耳目非虚。', 5200);
          } else {
            o.loyalty=Math.min(100,(o.loyalty===undefined?50:o.loyalty)+4);
            S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+1);
            S.wenguan=Math.max(0,(S.wenguan===undefined?50:S.wenguan)-1);
            S.partyHeat=Math.max(0,ph-2);
            S.log.push('弹劾昭雪：'+o.name);
            closeModal(); tip('厂卫遍查无间然——原是构陷！陛下降旨还 '+o.name+' 清白，反坐言官一人（其忠+4、皇威+1、党争-2），科道气焰稍戢。', 5200);
          }
        } else {
          o.loyalty=Math.max(0,(o.loyalty===undefined?50:o.loyalty)-4);
          courtShift(-1);
          S.log.push('弹劾彻查无据：'+o.name);
          closeModal(); tip('厂卫耳目不逮，旬日而报「查无实据」——真赃构陷，真伪莫辨。'+o.name+'白白受了一遭嫌（忠-4），言官也怨陛下信厂卫过科道。', 5200);
        }
        clamp(); save(); }},
      {t:'留中不报——且看风向', hint:real?'其贪墨+3 · 君臣相疑+1——赃吏弹冠，言官寒心':'其忠-2——无故被弹，留中亦非回护', fn:()=>{
        if(real){ o.graft=Math.min(95,(o.graft||0)+3); courtShift(-1);
          closeModal(); tip('弹章留中——'+o.name+'闻之，弹冠相庆，手脚愈发大了（贪墨+3）。科道诸臣相顾失色：陛下连风闻都不听了么（君臣相疑+1）。', 4800);
        } else { o.loyalty=Math.max(0,(o.loyalty===undefined?50:o.loyalty)-2);
          closeModal(); tip('弹章留中——'+o.name+'虽得无恙，然无端被污，心下耿耿（忠-2）。', 4200); }
        S.log.push('弹劾留中：'+o.name); clamp(); save(); }},
      {t:'斥言官「沽名讦奏」，弹章掷还', hint:'文官-2 · 君臣+1 · 言路渐塞+1——诸臣感陛下回护，然此后敢言者稀', fn:()=>{
        S.wenguan=Math.max(0,(S.wenguan===undefined?50:S.wenguan)-2);
        S.flags.yanlu=(S.flags.yanlu||0)+1;
        courtShift(1);
        const realWarn=real?'，真赃者暗自庆幸（其贪墨+2）':'';
        if(real) o.graft=Math.min(95,(o.graft||0)+2);
        S.log.push('斥言官：'+o.name+'之狱遂寝');
        closeModal(); tip('陛下掷还弹章，斥言官「沽名讦奏，摇撼人心」——'+o.name+'感陛下回护，诸臣亦觉天恩（君臣+1）。然科道自此噤声（言路渐塞+1）'+realWarn+'。', 4800);
        clamp(); save(); }},
    ]});
  return true;
}

/* ---------- 七、请托 · 人情网（v214） ----------
   允之则人情网渐密：门生故吏、乡党子弟，盘根错节——其忠易结，然朝局渐成私门。
   同一人一季两允，则朝中皆言「某为陛下私臣」，党争暗长。 */
const QT_SUR=['赵','钱','孙','李','周','吴','郑','王','冯','陈','褚','卫','蒋','沈','韩','杨'];
const QT_GIVEN=['世泽','国桢','之屏','嗣徽','家骏','士彦','梦麟','汝楫','弘图','维城','祚昌','承恩'];
function _qtName(sn){ return (sn||QT_SUR[Math.floor(Math.random()*QT_SUR.length)])+QT_GIVEN[Math.floor(Math.random()*QT_GIVEN.length)]; }
function _qtFavor(o){   // 私臣之渐：一季两允则物议沸腾
  if(o._qtQ!==qk()){ o._qtQ=qk(); o._qtN=0; }
  o._qtN++;
  if(o._qtN>=2){
    S.partyHeat=Math.min(100,(S.partyHeat===undefined?20:S.partyHeat)+2);
    return '<br><span class="warn">朝中皆言 '+o.name+' 为陛下「私臣」——请托辄准，物议沸腾（党争+2）。</span>';
  }
  return '';
}
function jcQingtuo(report){
  if(S.nmMode) return false;
  S.flags=S.flags||{};
  if((S.flags._jcQtQ||0)+2 > qk()) return false;
  if(Math.random() > 0.20) return false;
  const cands=(S.officials||[]).filter(o=>!o.dead&&!o.jailed&&o.post);
  if(!cands.length) return false;
  S.flags._jcQtQ=qk();
  const o=cands[Math.floor(Math.random()*cands.length)];
  const kind=['que','fu','yin'][Math.floor(Math.random()*3)];
  if(kind==='que'){
    memorial({tag:'请托 · 关节', title:o.name+' 为门生求缺',
      body:`<div class="report">${o.name}夤缘求见，屏人而言：其门生某，十年场屋，才具中平，然「于臣有知己之分」——伏乞陛下赏一缺。<br><br>允之，则 ${o.name} 感戴（忠+5），门生入候任（才具平平）；然朝廷名器，渐成私门之馈（文官-1）。<br><span style="color:#8a6a3a">史曰：晚明「门生故吏遍天下」——座主门生，相为援引，朝廷之缺，半出私门。</span></div>`,
      choices:[
        {t:'允之——一个缺，结一段人心', fn:()=>{
          const nm=_qtName();
          S.officials.push({id:'qt_'+Date.now()+Math.floor(Math.random()*9999), name:nm, pos:'候任', ability:30+Math.floor(Math.random()*17), loyalty:55+Math.floor(Math.random()*16), graft:15+Math.floor(Math.random()*26), faction:o.faction||'中立'});
          o.loyalty=Math.min(100,(o.loyalty===undefined?50:o.loyalty)+5); o.graft=Math.min(95,(o.graft||0)+3);
          S.wenguan=Math.max(0,(S.wenguan===undefined?50:S.wenguan)-1);
          const x=_qtFavor(o);
          S.log.push('准'+o.name+'请托：门生'+nm+'入候任');
          closeModal(); tip('诏下：'+nm+'入候任册。'+o.name+'顿首感戴（忠+5），其门生故吏又多一人（其贪墨+3、文官-1）。'+x, 5200); clamp(); save(); }},
        {t:'名器不可假人——婉言辞却', hint:'其忠-3', fn:()=>{
          o.loyalty=Math.max(0,(o.loyalty===undefined?50:o.loyalty)-3);
          S.log.push('却'+o.name+'请托');
          closeModal(); tip('陛下温言却之——'+o.name+'退朝时，背影有些佝偻（忠-3）。', 4200); clamp(); save(); }},
      ]});
  } else if(kind==='fu'){
    memorial({tag:'请托 · 乡党', title:o.name+' 为乡党请免赋',
      body:`<div class="report">${o.name}进言：其乡去岁薄收，乡绅联名请蠲——「桑梓之谊，臣不敢不言」。<br><br>允之，则乡党感皇恩（士绅+2），${o.name} 有颜面（忠+4）；然太仓少此一赋（国库-10）。<br><span style="color:#8a6a3a">史曰：江南缙绅，一蠲再蠲——朝廷的恩免，多半免在了有门路的乡党头上。</span></div>`,
      choices:[
        {t:'特旨蠲免其乡一季之赋', hint:'国库-10 · 士绅+2 · 其忠+4', fn:()=>{
          S.treasury=Math.max(0,(S.treasury||0)-10);
          S.gentry=Math.min(100,(S.gentry===undefined?50:S.gentry)+2);
          o.loyalty=Math.min(100,(o.loyalty===undefined?50:o.loyalty)+4);
          const x=_qtFavor(o);
          S.log.push('准'+o.name+'请托：蠲其乡赋');
          closeModal(); tip('特旨蠲免——'+o.name+'之乡欢然（士绅+2、其忠+4、国库-10）。'+x, 4800); clamp(); save(); }},
        {t:'天下处处告灾，独蠲其乡，何以服众', hint:'士绅-1 · 其忠-2', fn:()=>{
          S.gentry=Math.max(0,(S.gentry===undefined?50:S.gentry)-1);
          o.loyalty=Math.max(0,(o.loyalty===undefined?50:o.loyalty)-2);
          S.log.push('却'+o.name+'蠲赋之请');
          closeModal(); tip('陛下未允——'+o.name+'唯唯而退，乡党不免失望（士绅-1、其忠-2）。', 4200); clamp(); save(); }},
      ]});
  } else {
    const nm=_qtName((o.name||' ')[0]);
    memorial({tag:'请托 · 恩荫', title:o.name+' 为子弟求荫',
      body:`<div class="report">${o.name}伏奏：臣犬马之劳，无所酬报——惟幼子 ${nm}，伏乞陛下念臣微劳，赐一官半职。<br><br>允之，则 ${o.name} 一门感戴（忠+6）；然荫官之才，不问可知（文官-2）。<br><span style="color:#8a6a3a">史曰：恩荫之滥，至晚明而极——「朝廷待勋臣以荫，荫至则官滥」。</span></div>`,
      choices:[
        {t:'念其微劳，特予恩荫', hint:'荫官入候任（才具平庸、贪墨恐深）· 其忠+6 · 文官-2', fn:()=>{
          S.officials.push({id:'qt_'+Date.now()+Math.floor(Math.random()*9999), name:nm, pos:'候任', ability:20+Math.floor(Math.random()*17), loyalty:60+Math.floor(Math.random()*16), graft:30+Math.floor(Math.random()*21), faction:o.faction||'中立', yin:o.name});
          o.loyalty=Math.min(100,(o.loyalty===undefined?50:o.loyalty)+6);
          S.wenguan=Math.max(0,(S.wenguan===undefined?50:S.wenguan)-2);
          const x=_qtFavor(o);
          S.log.push('准'+o.name+'请托：荫'+nm);
          closeModal(); tip('诏荫 '+nm+' 入候任册——'+o.name+'率其子叩阙谢恩（忠+6、文官-2）。'+x, 5200); clamp(); save(); }},
        {t:'荫叙自有定制，不可轻启幸门', hint:'其忠-2', fn:()=>{
          o.loyalty=Math.max(0,(o.loyalty===undefined?50:o.loyalty)-2);
          S.log.push('却'+o.name+'求荫之请');
          closeModal(); tip('陛下以祖制却之——'+o.name+'不敢再言（忠-2）。', 4000); clamp(); save(); }},
      ]});
  }
  return true;
}

/* ---------- 季末总入口 ---------- */
G._jcRefresh = jcRefresh; G._jcExpose = jcExpose; G._jcTuiyan = jcTuiyan;
G._jcDonate = jcDonate; G._jcKaochengYear = jcKaochengYear; G._jcResign = jcResign;   // 沙箱回归取道
G._jcImpeach = jcImpeach; G._jcQingtuo = jcQingtuo;                                    // v214 沙箱回归取道
G.jcTick = report=>{
  try{
    if(!S || S.nmMode) return;
    /* 相疑自然演化：大捷/纳谏之喜不常驻，重罚/积怨之寒亦渐消——向中缓归 */
    const t = courtTrust();
    if(t>62) S.courtTrust = +(t-0.6).toFixed(1);
    else if(t<38) S.courtTrust = +(t+0.6).toFixed(1);
    /* 考成之价：催科四出 */
    if(S.flags&&S.flags.kaocheng){
      courtShift(-1);
      const ks = Object.keys(S.provinces||{}).filter(n=>!S.provinces[n].lostTo&&!S.provinces[n].occupied);
      for(let i=0;i<2 && ks.length;i++){ const pn=ks[Math.floor(Math.random()*ks.length)];
        S.provinces[pn].unrest=Math.min(95,(S.provinces[pn].unrest||30)+2); }
      if(report) report.push('考成法行：部臣催科急公，太仓稍裕——然郡县皆有追比之苦（君臣相疑渐长，两省动乱暗增）。');
    }
    jcRefresh();
    jcExpose(report);
    jcTuiyan(report);
    jcDonate(report);
    if((S.quarter||1)===4) jcKaochengYear(report);
    jcResign(report);
    if(!jcImpeach(report)) jcQingtuo(report);   // v214：风闻弹劾 / 请托——同季勿双弹窗
  }catch(e){ console.error('jcTick', e); }
};

})();
