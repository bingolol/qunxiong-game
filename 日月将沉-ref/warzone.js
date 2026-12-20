/* ============ v176 战争纵深 ============
   一、敌骑入边（泛化反扑）：后金未灭而九边虚镇（无总兵坐镇），辖境每季有被虏骑阑入劫掠之险——
       掠而不踞（己巳后历次入塞皆饱掠出关，史实为然），其报入季报：民乱钱粮受损、虏势稍长；
       镇有副将、省有驻军则多能截击小却之——虚镇无将，虏来去自如，治本是赴九边简任大将。
   二、流寇窜扰：叛军势众（在册合计逾四万）而内地未靖，则秦晋豫蜀楚边境府县遭蹂——
       民乱、损粮，季报留痕，催促早剿。
   三、诸军合围：战区之内我实控府县愈多，敌愈孤——出征胜算暗增（挂入 pOf，至多 +8%）。
   四、督师才略：相机进取之督师，才高者侦得战机（胜算暗增），才疏者或轻敌冒进（折兵挫锐）——
       皆见季报，不误莫名之胜，亦不白受无名之挫。 */
(function(){
'use strict';

const _off = id=>{ if(typeof $off==='function') return $off(id); return (S.officials||[]).find(o=>o.id===id); };

/* 三、诸军合围：战区父区之内，我实控府县比例化为胜算加成 */
window._warzoneEncircleBonus = function(tid){
  try{
    if(typeof WAR_STAGE_FU==='undefined' || typeof fuListOf!=='function') return 0;
    const cfg = WAR_STAGE_FU[tid]; if(!cfg) return 0;
    const pars = cfg.xiParents||[]; if(!pars.length) return 0;
    let tot=0, mine=0;
    pars.forEach(p=>{ (fuListOf(p)||[]).forEach(f=>{ tot++; if((S.fuOwn||{})[f]==='ming') mine++; }); });
    if(!tot) return 0;
    return +Math.min(0.08, (mine/tot)*0.12).toFixed(3);
  }catch(e){ return 0; }
};

/* 五、占府变色：敌骑/流寇陷我府县，舆图之上即易其色（虏=纹理、寇=失陷），季报留名——
   S.fuRaided 记之，读档物化（fuOwnInit）不相抹；府志可兴师克复 */
window._wzFlipFu = function(prov, holder, n, report){
  try{
    if(typeof fuListOf!=='function' || typeof FU_META!=='object' || !FU_META) return 0;
    S.fuOwn = S.fuOwn||{}; S.fuRaided = S.fuRaided||{}; S.fuCap = S.fuCap||{};
    const cands = fuListOf(prov).filter(f=> !S.fuCap[f] && S.fuOwn[f]!==holder);
    if(!cands.length) return 0;
    const got=[]; const fates=[];
    for(let i=0;i<n && cands.length;i++){
      const f = cands.splice(Math.floor(Math.random()*cands.length),1)[0];
      S.fuOwn[f]=holder; S.fuRaided[f]=holder; got.push(typeof _fuDisp==='function'?_fuDisp(f):f);
      if(typeof _fuOnLost==='function'){ const h=_fuOnLost(f, holder); if(h) fates.push(h); }   // v243 A2：守臣殉逃
    }
    if(got.length && report){
      report.push('<span class="warn">'+(holder==='qing'?'虏骑':'贼众')+'攻陷【'+got.join('、')+'】——舆图之上，其地已易其色！点开府志，本省驻军可【兴师克复】。</span>'+(fates.length?'<br><span class="warn">'+fates.join('；')+'。</span>':''));
      S.log.push(got.join('、')+'陷落');
    }
    return got.length;
  }catch(e){ console.error('wzFlip', e); return 0; }
};
/* 府志·兴师克复：本省驻军（≥1.5万）对陷府小战推演——胜则复土变色，败则折兵 */
window.fuRaidRecover = function(name){
  try{
    const m = (typeof FU_META==='object'&&FU_META)&&FU_META[name]; if(!m) return;
    const own = (S.fuOwn||{})[name]; if(own!=='qing' && own!=='lost'){ tip('此地已归王化。'); return; }
    const disp = typeof _fuDisp==='function' ? _fuDisp(name) : name;
    const prov = m.parent;
    const local = (S.forces.ming||[]).filter(x=>x.prov===prov && x.men>0);
    const men = local.reduce((a,x)=>a+x.men,0);
    if(men<1.5){ tip('本省驻军不足一万五千，不足以兴师克复——先赴【军务▾→兵马】移防增戍。', 4200); return; }
    if((S.treasury||0)<5){ tip('粮饷不继——兴师至少需国库 5 万。'); return; }
    const holder = own;
    const foe = holder==='qing' ? '建虏留守之兵' : '据城之贼';
    memorial({tag:'军务 · 克复', title:'兴师克复 · '+disp,
      body:`<div class="report">${disp}陷于${holder==='qing'?'虏':'贼'}，父老日夜北望王师。本省驻军 ${men.toFixed(1)} 万可战，耗帑 5 万——胜则复土，败则折兵。如何进止？</div>`,
      choices:[
        {t:'克日出师', hint:'国库−5 · 兵多则胜算大', fn:()=>{
          S.treasury-=5;
          const fort = ((S.provinces||{})[prov]||{}).fort||3;
          const p = Math.max(0.35, Math.min(0.92, 0.55 + Math.min(0.25, men*0.05) + fort*0.02 - (S.enemyRate||0.5)*0.1));
          if(Math.random()<p){
            S.fuOwn[name]='ming'; S.fuCap=S.fuCap||{}; S.fuCap[name]=1;
            if(S.fuRaided) delete S.fuRaided[name];
            S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+1);
            S.army=Math.min(100,(S.army||50)+1);
            S.log.push('克复'+disp);
            const _nw = (typeof _fuOnRecover==='function') ? _fuOnRecover(name) : '';   // v243 A2：克复铨补
            closeModal(); clamp(); save(); showMain();
            tip('王师一鼓而下——【'+disp+'】克复，舆图之上复我明色！皇威+1。'+(_nw?'<br>'+_nw+'。':''), 4600);
          } else {
            const u=local[0]; u.men=Math.max(0.1,+(u.men-0.3).toFixed(2)); if(typeof syncTroops==='function') syncTroops();
            S.authority=Math.max(0,(S.authority===undefined?65:S.authority)-1);
            S.log.push(disp+'克复失利');
            closeModal(); clamp(); save(); showMain();
            tip('攻城不利——'+foe+'凭城死拒，我军折兵三千，退守原防。皇威−1。', 4200);
          }
        }},
        {t:'且再图之', fn:()=>{ closeModal(); if(typeof showFuZhi==='function') showFuZhi(name); }},
      ]});
  }catch(e){ console.error('fuRaidRecover', e); }
};

/* 季末纵深时钟——挂于 endSeason 季报段，与辽西反扑同列 */
window.warzoneTick = function(report){
  if(!S || S.dead) return;
  S.flags = S.flags||{};
  const curQ = (S.year||1627)*10+(S.quarter||1);

  /* 一、敌骑入边：九边虚镇，虏骑阑入 */
  try{
    const q = S.forces && S.forces.qing;
    const qAlive = q && (q.men||0)>=3 && !S.flags.jianzhouFallen && !(S.dominions&&S.dominions['后金']);
    if(qAlive && !S.nmMode && !S.nanming && typeof FRONTIER_TOWNS!=='undefined'){
      if((S.flags._wzRaidAt||0) < curQ){   // 每季至多一路入边
        const weak = FRONTIER_TOWNS.filter(tw=>{
          if(tw.needLiao && !S.flags.liaoRetaken) return false;   // 辽东镇未开
          if(tw.war==='liao') return false;                       // 辽西一路自有反扑（liaoCounterCheck）
          const g = (S.garrisons||{})[tw.id]||{};
          const zb = g.zb && _off(g.zb);
          return !(zb && !zb.dead);                               // 无总兵或总兵已殁 → 虚镇
        });
        // v177 历史大入之年：甲戌(1634)/丙子(1636)/戊寅(1638)/壬午(1642)——虏大举措固，频率与烈度俱甚
        const _nodeYr = ({1634:1,1636:1,1638:1,1642:1})[S.year||1627] ? 1.9 : 1;
        if(weak.length && Math.random() < 0.48*_nodeYr){
          const tw = weak[Math.floor(Math.random()*weak.length)];
          S.flags._wzRaidAt = curQ;
          const prov = tw.provs[0];
          const pv = S.provinces && S.provinces[prov];
          const g = (S.garrisons||{})[tw.id]||{};
          const fb = g.fb && _off(g.fb);
          const localMen = (S.forces.ming||[]).filter(m=>m.prov===prov).reduce((a,m)=>a+(m.men||0),0);
          let mitig = 0;
          if(fb && !fb.dead) mitig += 0.3;                        // 副将在镇
          if(localMen>=2) mitig += 0.3;                           // 省有驻军
          const raid = Math.max(0.25, 1-mitig);                   // 灾情系数
          const unrestUp = Math.round(10*raid);
          const tLoss = Math.round((6 + (q.men||3)) * raid * _nodeYr);
          if(pv) pv.unrest = Math.min(100, (pv.unrest||30) + unrestUp);
          S.treasury = Math.max(0, S.treasury - Math.round(tLoss/2));
          S.grain = Math.max(0, +(S.grain - tLoss).toFixed(1));
          q.men = Math.min(30, +(q.men + 0.2).toFixed(1));        // 饱掠而还，虏势稍长
          S.authority = Math.max(0, (S.authority===undefined?65:S.authority)-2);
          if(mitig>=0.6){
            report.push('虏骑阑入【'+tw.name+'】边，'+(fb&&fb.name?fb.name+'督军':'守军')+'截击，小却之——然村堡已被焚掠，'+prov+'民乱+'+unrestUp+'、太仓-'+Math.round(tLoss/2)+'万、粮-'+tLoss+'万石。虚镇无大将，终是心腹之患：宜赴【九边】简任总兵。');
            S.army=Math.min(100,(S.army||50)+1);
            S.log.push(tw.name+'截击入边虏骑');
          } else {
            report.push('<span class="warn">虏骑自【'+tw.name+'】虚镇阑入塞，焚掠村堡，驱子女牲畜出关——'+prov+'民乱+'+unrestUp+'、太仓-'+Math.round(tLoss/2)+'万、粮-'+tLoss+'万石。'+tw.name+'久无总兵坐镇，虏来去自如——速赴【九边】简任大将！</span>');
            S.log.push(tw.name+'虚镇，虏骑入边大掠');
            // 占府变色：大入之年必陷府，常年三成——城之不守，其地易色
            const _want = _nodeYr>1 ? 1 : (Math.random()<0.3 ? 1 : 0);
            if(_want) window._wzFlipFu(prov, 'qing', 1, report);
          }
        }
      }
    }
  }catch(e){ console.error('warzoneRaid', e); }

  /* 二、流寇窜扰：贼势未衰，边境遭蹂 */
  try{
    const rbs = Object.values((S.forces&&S.forces.rebels)||{}).filter(r=>(r.men||0)>0.5);
    const rTot = rbs.reduce((a,r)=>a+(r.men||0),0);
    if(rTot>=4 && !S.nmMode && (S.flags._wzKouAt||0) < curQ && Math.random()<0.4){
      S.flags._wzKouAt = curQ;
      const rim = ['陕西','山西','河南','四川','湖广'].filter(n=>{ const d=S.provinces&&S.provinces[n]; return d && !d.lostTo; });
      if(rim.length){
        const pn = rim[Math.floor(Math.random()*rim.length)];
        const d = S.provinces[pn];
        d.unrest = Math.min(100,(d.unrest||30)+8);
        S.grain = Math.max(0, +(S.grain-4).toFixed(1));
        report.push('<span class="warn">流寇窜扰【'+pn+'】边境——焚掠堡寨，裹挟饥民，民乱+8、粮-4万石。贼势未衰（在册 '+rTot.toFixed(1)+' 万），宜早督师剿之，勿使坐大。</span>');
        S.log.push('流寇窜扰'+pn);
        // 占府变色：贼势浩大（在册逾六万）则攻陷府县，其地易色
        if(rTot>=6 && Math.random()<0.35) window._wzFlipFu(pn, 'lost', 1, report);
      }
    }
  }catch(e){ console.error('warzoneKou', e); }

  /* 四、督师才略：相机进取之督师，才略见于季报 */
  try{
    const ex = S.expedition;
    if(ex && ex.dushi && !ex.camp && (S.flags._wzDsAt||0) < curQ){
      const ab = ex.genAbility||60;
      if(ab>=80 && Math.random()<0.18){
        S.flags._wzDsAt = curQ;
        ex.p = Math.min(0.95, (ex.p||0.5)+0.04);
        report.push('督师 '+ex.genName+' 军报：侦得敌垒虚实，已潜移精兵据其要害——来季胜算暗增。良将在外，朕何忧焉。');
        S.log.push(ex.genName+'得战机');
      } else if(ab<55 && Math.random()<0.15){
        S.flags._wzDsAt = curQ;
        ex.p = Math.max(0.05, (ex.p||0.5)-0.05);
        ex.men = Math.max(0.5, +(ex.men-0.2).toFixed(1));
        (S.forces.ming||[]).forEach(m=>{ m.morale=Math.max(8,(m.morale||45)-2); });
        report.push('<span class="warn">督师 '+ex.genName+' 轻敌冒进，前锋遇伏小挫——折兵 0.2 万，诸营士气稍沮。才非将帅之选，宜赴【军务】册召回，另简良将。</span>');
        S.log.push(ex.genName+'冒进小挫');
      }
    }
  }catch(e){ console.error('warzoneDushi', e); }

  /* 五、贼绝自复（v227b）：劫掠陷府之敌既已失其根本（本省在册无贼/犁庭后残虏无援），
     义民自起逐其伪署——其地不战而复。只扫 fuRaided 在册之劫掠陷府；辽东等开局沦陷之府不在此列。
     （修「叛军已平、府仍失陷」之案——敌已灭而地不复，于理不合，玩家在案） */
  try{
    if(S.nmMode) return;                                       // 南明自有光复机制，不与此扫
    if(S.fuRaided && S.fuOwn && typeof FU_META==='object' && FU_META){
      const rbs2 = (S.forces&&S.forces.rebels)||{};
      const qAlive = !!(S.forces && S.forces.qing && (S.forces.qing.men||0)>=3 && !(S.flags&&S.flags.jianzhouFallen) && !(S.dominions&&(S.dominions['后金']||S.dominions['建州'])));
      const back = [];
      Object.keys(S.fuRaided).forEach(f=>{
        const holder = S.fuRaided[f];
        if(S.fuOwn[f]!==holder) return;                        // 已克复或另易其手
        const m = FU_META[f]; if(!m) return;
        if(holder==='lost'){
          const rb = rbs2[m.parent];
          if(rb && (rb.men||0)>=0.5) return;                   // 踞府之贼犹在，不得自复
        }else if(holder==='qing'){
          if(qAlive) return;                                   // 虏庭未犁，边府不得自复
        }else return;
        const pd = S.provinces && S.provinces[m.parent];
        if(!pd || pd.lostTo || pd.occupied || pd.daxi) return; // 母省犹陷，府不得独复
        S.fuOwn[f]='ming'; S.fuCap=S.fuCap||{}; S.fuCap[f]=1;
        delete S.fuRaided[f];
        back.push(typeof _fuDisp==='function'?_fuDisp(f):f);
        if(typeof _fuOnRecover==='function') _fuOnRecover(f);   // v243 A2：义民逐伪署，吏部铨新守
      });
      if(back.length){
        report.push('【'+back.join('、')+'】之敌失其根本——义民四起，逐其伪署，其地不战而复。舆图之上，复我明色。');
        S.log.push(back.join('、')+'不战自复');
      }
    }
  }catch(e){ console.error('wzAutoBack', e); }
};
})();
