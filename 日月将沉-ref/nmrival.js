/* ================= v187 南明敌体活人化（nmrival.js） =================
   敌体（隆武行朝/鲁监国）不再是静态色块：
   一、敌体有兵 S.nmRivalMind.troops——据地养兵，兵厚则生心；
   二、趁火打劫：交恶则袭我边省，其地易帜（可赴军务争正统夺回）；
   三、招降纳叛：以高官厚禄诱我疆臣——锁拿/笼络/反间三选；
   四、通好乞粮：关系稍洽则遣使上门——予粮、峻拒、约其会猎；
   五、躁进称尊：鲁王一脉或行称帝之实——名分大事，三选；
   六、穷蹙降清：其地殆尽、交恶既深，竟剃发降清——正朔归一，天下震动。
   挂载：game.js nmTick 敌体段调 nmRivalTick。 */
(function(){
'use strict';
const G = typeof window!=='undefined' ? window : globalThis;

const NBR = {'浙江':['福建','江西','南直隶'],'福建':['浙江','江西','广东'],'江西':['浙江','福建','湖广','广东','南直隶'],
             '南直隶':['浙江','江西','湖广'],'湖广':['江西','南直隶'],'广东':['福建','江西']};

function _mind(){
  S.nmRivalMind = S.nmRivalMind || {persona: Math.random()<0.5?'隐忍':'躁进', troops: 0};
  const m = S.nmRivalMind;
  if(!m.troops){ m.troops = +(_rivalProvs().length*1.5).toFixed(1); }
  return m;
}
function _rivalProvs(){
  return Object.keys(S.provinces||{}).filter(n=>{ try{ return nmOwnerOf(n)==='rival'; }catch(e){ return false; } });
}
function _rn(){ return (typeof NM_RIVAL!=='undefined' && NM_RIVAL[S.nmRival]) ? NM_RIVAL[S.nmRival].name : '敌体'; }

G.nmRivalTick = report=>{
  if(!S || !S.nmMode || S.dead) return;
  const rv = S.nmRival; if(!rv) return;
  S.flags = S.flags||{};
  if(S.flags.nm_rivalDead) return;
  const m = _mind();
  const rps = _rivalProvs();
  const hasLand = rps.length>0;
  const exile = !hasLand;   // 其地尽陷而未亡——泛海舟山、依人檐下，犹行招降称尊之事
  const rel = S.nmRivalRel===undefined?0:S.nmRivalRel;
  const RN = _rn();
  const qk = (S.year||1645)*10+(S.quarter||1);

  /* 一、据地养兵：其治下省数养其兵；泛海则残部不增 */
  m.troops = Math.min(14, +( m.troops + 0.12*rps.length ).toFixed(1));

  /* 六、穷蹙降清：其地殆尽、交恶既深——竟剃发降清（先于其他行为判定） */
  if(rps.length<=1 && rel<=-50 && Math.random()<0.3){
    S.flags.nm_rivalDead = 1;
    rps.forEach(n=>{ const d=S.provinces[n]; if(d){ d.occupied=1; delete d.nmOwner; } });
    S.zhengtong = Math.min(100,(S.zhengtong||50)+4);
    S.people = Math.max(0,(S.people||50)-3);
    S.log.push(RN+'降清，正朔归一');
    if(typeof sgUnlock==='function') sgUnlock('sg_guiyi');
    report.push('<span class="warn"><b>【'+RN+'降清】</b>穷蹙之余，竟剃发易服、奉表北庭——江南最后一面「明」字旗，是自己人亲手扯下来的。天下正统，自此系于行在一脉（正统+4）；然遗民闻之，椎心泣血（民心-3）。史笔至此，犹不忍书。</span>');
    return;
  }

  /* 二、趁火打劫：交恶则袭我边省（泛海残部无力为之） */
  if(!exile && rel<=-15 && m.troops>=4 && Math.random()<0.18){
    const cands = [...new Set(rps.flatMap(n=>NBR[n]||[]))].filter(n=>{
      const d=S.provinces[n]; if(!d) return false;
      try{ return nmOwnerOf(n)==='own' && !d.occupied && !d.daxi; }catch(e){ return false; }
    });
    if(cands.length){
      const n = cands[Math.floor(Math.random()*cands.length)];
      const myGarr = (S.forces&&S.forces.ming||[]).filter(u=>u.prov===n).reduce((a,u)=>a+(u.men||0),0);
      if(myGarr>=3){
        m.troops = Math.max(1, +(m.troops-0.8).toFixed(1));
        report.push('<span class="warn">'+RN+'遣兵袭【'+n+'】——守军闭门死拒，鏖战竟日，彼知难而退（其兵-0.8万）。同室操戈，清军在北岸看笑话。驻守得人之效，正在今日。</span>');
      } else {
        S.provinces[n].nmOwner='rival';
        S.provinces[n].unrest=Math.min(95,(S.provinces[n].unrest||30)+10);
        m.troops = Math.max(1, +(m.troops-0.3).toFixed(1));
        S.zhengtong = Math.max(0,(S.zhengtong||50)-2);
        S.log.push(RN+'袭取'+n);
        report.push('<span class="warn"><b>【'+RN+'袭取'+n+'！】</b>彼趁我边备空虚，遣兵入据——'+n+'易帜，赋税遂绝（正统-2）。彼檄文犹称「同为明室，代陛下守土」——好一个代守！【军务·争正统】可兴师夺回。</span>');
      }
      return;
    }
  }

  /* 三、招降纳叛：以高官厚禄诱我疆臣 */
  if(rel<=-40 && Math.random()<0.22 && (S.flags._nmrBaitQ||0)<qk-2){
    const tgt = (S.officials||[]).filter(o=>!o.dead&&!o.jailed&&o.post&&(S.provinces[o.post]&&(nmOwnerOf(o.post)==='own')))
      .sort((a,b)=>(a.loyalty||50)-(b.loyalty||50))[0];
    if(tgt){
      S.flags._nmrBaitQ = qk;
      memorial({tag:'厂卫 · 密报', title:RN+'遣使诱'+tgt.name,
        body:`<div class="report">缇骑截得${RN}致<b>${tgt.name}</b>（${tgt.post}）密书：许以${rv==='longwu'?'总督闽浙':'尚书衔'}，诱其举城归附。${tgt.name}尚未复书——是忠是奸，只在陛下一念。</div>`,
        choices:[
          {t:'密拿进京勘问', hint:'宁可错勘——其官系狱 · 文官-2 · 敌体衔恨（关系-5）', fn:()=>{
            tgt.jailed=true; tgt.crime='通敌嫌疑（'+RN+'密书）';
            if(tgt.post){ tgt.post=null; tgt.postRole=null; }
            S.wenguan=Math.max(0,(S.wenguan||50)-2);
            S.nmRivalRel=Math.max(-100,(S.nmRivalRel||0)-5);
            S.log.push('密拿'+tgt.name);
            tip(tgt.name+'锁拿进京——沿途士民指点：「这就是要卖城的那位？」勘不勘得实，这名声是洗不净了。', 4200);
            clamp(); save(); closeModal(); checkStory(); }},
          {t:'温旨笼络，赐金慰之', hint:'内帑-5 · 其忠+12——使之愧而效死', fn:()=>{
            if((S.neichu||0)<5){ tip('内帑不足。'); return; }
            S.neichu-=5; tgt.loyalty=Math.min(100,(tgt.loyalty||50)+12);
            S.log.push('赐金慰'+tgt.name);
            tip('敕使赍金至'+tgt.post+'，但言「朕知卿」三字——'+tgt.name+'捧诏北向痛哭，焚其书。', 4200);
            clamp(); save(); closeModal(); checkStory(); }},
          {t:'佯许之，行间', hint:'须厂卫耳目≥25 —— 使其伪降，敌体兵-1、得其实情', fn:()=>{
            if((S.intel===undefined?15:S.intel)<25){ tip('厂卫耳目不足（须≥25）——行间无人，弄假成真。'); return; }
            m.troops=Math.max(1,+(m.troops-1).toFixed(1));
            S.nmRivalRel=Math.max(-100,(S.nmRivalRel||0)-5);
            S.log.push('以'+tgt.name+'行间'+RN);
            tip(tgt.name+'复书佯许——'+RN+'以精兵千人迎之，伏发，尽为我擒。彼折兵又折面子，密函互诋自此愈毒。', 4600);
            clamp(); save(); closeModal(); checkStory(); }},
        ]});
      return;
    }
  }

  /* 四、通好乞粮：关系稍洽则遣使上门 */
  if(rel>=10 && Math.random()<0.2 && (S.flags._nmrAskQ||0)<qk-3){
    S.flags._nmrAskQ = qk;
    memorial({tag:'外藩 · 来使', title:RN+'遣使乞粮',
      body:`<div class="report">${RN}遣使至，言辞卑屈：其地春荒，军饥民流，乞粮十五万石以济——「同为高皇帝子孙，忍视饿殍乎？」</div>`,
      choices:[
        {t:'予粮十五万石', hint:'粮-15 · 关系+15 · 其兵+0.5——彼兵亦御清', fn:()=>{
          if((S.grain||0)<15){ tip('粮不足。'); return; }
          S.grain=+(S.grain-15).toFixed(1);
          S.nmRivalRel=Math.min(100,(S.nmRivalRel||0)+15);
          m.troops=Math.min(14,+(m.troops+0.5).toFixed(1));
          S.log.push('济'+RN+'粮');
          tip('粮船南下——'+RN+'廷臣有愧色：「争名分争了半辈子，救命的倒是行在的粮。」', 4200);
          clamp(); save(); closeModal(); checkStory(); }},
        {t:'峻拒之', hint:'关系-8 · 彼益切齿', fn:()=>{
          S.nmRivalRel=Math.max(-100,(S.nmRivalRel||0)-8);
          tip('使臣怫然去——「他日行在有事，勿望浙东/闽中一粟！」', 3600);
          clamp(); save(); closeModal(); checkStory(); }},
        {t:'粮可为助，兵须会猎', hint:'约其出兵共御清——军心+2 · 关系+5 · 其兵-0.5（出扰清军侧翼）', fn:()=>{
          S.nmRivalRel=Math.min(100,(S.nmRivalRel||0)+5);
          S.army=Math.min(100,(S.army||50)+2);
          m.troops=Math.max(1,+(m.troops-0.5).toFixed(1));
          S.log.push('与'+RN+'约会猎');
          tip('两家定约：'+RN+'出兵扰清军侧翼——虽非同袍，好歹刀口朝着同一个方向。', 4200);
          clamp(); save(); closeModal(); checkStory(); }},
      ]});
    return;
  }

  /* 五、躁进称尊：鲁王一脉行称帝之实（名分大事，一次） */
  if(m.persona==='躁进' && rel<=-30 && !S.flags.nm_rivalClaim && (S.year||1645)>=1646 && Math.random()<0.25){
    S.flags.nm_rivalClaim = 1;
    const claiming = rv==='luwang';
    S.zhengtong = Math.max(0,(S.zhengtong||50)-4);
    S.nmRivalRel = Math.max(-100, rel-15);
    memorial({tag:'⚡ 名分剧变', title: claiming ? '鲁王即皇帝位于绍兴！' : RN+'郊天称帝，颁诏四方',
      body:`<div class="report">${claiming?'探马飞报：鲁王已于绍兴即皇帝位，改元纪年，封拜百官——一国之内，二帝并立！':'彼于城中郊天祭地，大赦改元，诏书直称「诏告天下臣民」——僭伪之迹，已不遮掩。'}<br><br>清议汹汹，皆瞩目行在：陛下何以处之？</div>`,
      choices:[
        {t:'颁诏讨其僭伪', hint:'划清界限——正统+2 · 关系-15 · 两家自此死敌', fn:()=>{
          S.zhengtong=Math.min(100,(S.zhengtong||50)+2);
          S.nmRivalRel=Math.max(-100,(S.nmRivalRel||0)-15);
          S.log.push('颁诏讨'+RN+'之僭');
          tip('诏曰：「神器至重，岂容窥窃！」——檄文所至，彼廷百官亦有不自安者。', 4200);
          clamp(); save(); closeModal(); checkStory(); }},
        {t:'隐忍不问，先御清', hint:'民心-2 · 文官-2——天下谓陛下气短', fn:()=>{
          S.people=Math.max(0,(S.people||50)-2); S.wenguan=Math.max(0,(S.wenguan||50)-2);
          tip('陛下置其诏于案下——左右皆愤：「此而不问，纲纪何存！」你只看着地图上的清军旗号。', 4200);
          clamp(); save(); closeModal(); checkStory(); }},
        {t:'遣使往贺，约为兄弟', hint:'关系+25 · 正统-3——两帝并尊，天下窃笑，然内斗暂息', fn:()=>{
          S.nmRivalRel=Math.min(100,(S.nmRivalRel||0)+25);
          S.zhengtong=Math.max(0,(S.zhengtong||50)-3);
          S.log.push('贺'+RN+'称尊');
          tip('贺表北去，彼廷大悦，互市复通——遗老闻之，有碎冠于市者：「二帝并立，成何大明！」', 4600);
          clamp(); save(); closeModal(); checkStory(); }},
      ]});
  }
};
})();
