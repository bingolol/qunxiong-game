/* ================= v187 联姻与后宫大选（marriage.js） =================
   一、蒙古联姻 marryAct：下嫁宗女 / 纳蒙古格格——姻娅之好，mgLean 渐归、
      藩部观感大进；格格入宫则六宫侧目。每部一次，千古之事。
   二、藩属赐婚 domWed：宗女下嫁藩王——翁婿之亲，岁贡稍厚、叛离阈值更高。
   三、后宫大选 haremGrand：下诏大选淑女，三家世三选一，各有所得亦各有所失。
   挂载：外国面板/藩属面板/后宫面板按钮；endSeason 挂 mrgTick。 */
(function(){
'use strict';
const G = typeof window!=='undefined' ? window : globalThis;
const _qk = ()=> (S.year||1627)*10 + (S.quarter||1);

/* ---------- 一、蒙古联姻 ---------- */
G.marryAct = (name, way)=>{
  if(S.nmMode){ tip('行在播迁，联姻之事非其所急。'); return; }
  if(typeof MONGOL_LANDS==='undefined' || !MONGOL_LANDS.includes(name)) return;
  S.flags = S.flags||{};
  if(S.flags['wed_'+name]){ tip('已与'+name+'约为婚姻——姻娅之好，一部一次，不可渎也。'); return; }
  if(S.dominions && S.dominions[name]){ tip(name+'已归版籍，何须联姻。'); return; }
  const fb = S.fanbu===undefined?45:S.fanbu;
  if(way==='chu'){
    if(fb<35){ tip('藩部观感过冷（须≥35）——彼视天朝如无物，岂肯尚主？先互市遣使结之。'); return; }
    if((S.neichu||0)<6){ tip('内帑不足六万——宗女下嫁，妆奁不可薄。'); return; }
    S.neichu-=6;
    S.flags['wed_'+name]=_qk();
    S.fanbu=Math.min(100,fb+8);
    S.mgLean=Math.min(100,(S.mgLean===undefined?0:S.mgLean)+15);
    S.xungui=Math.min(100,(S.xungui||50)+2);
    S.wenguan=Math.max(0,(S.wenguan||50)-1);
    S.log.push('以宗女下嫁'+name+'台吉');
    if(typeof sgUnlock==='function') sgUnlock('sg_heqin');
    tip('宗女出塞，笳鼓相送——'+name+'台吉亲迎于帐下，约为婚姻：「翁婿之亲，岂敢背明！」（藩部+8、蒙古心向+15、勋贵+2、文官-1——清议惜之：「和亲非上策」。）', 5200);
  } else {
    if(fb<30){ tip('藩部观感过冷（须≥30）——彼不肯以女入侍。'); return; }
    S.flags['wed_'+name]=_qk();
    S.fanbu=Math.min(100,fb+6);
    S.mgLean=Math.min(100,(S.mgLean===undefined?0:S.mgLean)+12);
    S.harem=Math.max(0,(S.harem===undefined?50:S.harem)-2);
    const lid='hz_mg_'+name;
    S.haremLadies=S.haremLadies||[];
    if(!S.haremLadies.some(l=>l.id===lid)){
      S.haremLadies.push({id:lid, name:'博尔济吉特氏', title:'贵人', favor:28,
        bio:name+'台吉之女，携草原之风入宫——骑射娴熟，眉目英爽。六宫以其夷妆，颇有微词。'});
    }
    S.log.push('纳'+name+'格格入宫');
    if(typeof sgUnlock==='function') sgUnlock('sg_gege');
    tip(name+'送格格入侍，驼队携良马百匹为聘——册为贵人。蒙古诸部闻之，皆谓天朝不以夷狄外之。（藩部+6、蒙古心向+12、后宫-2——六宫侧目。）', 5200);
  }
  clamp(); save(); selectForeign(name); checkStory();
};

/* ---------- 二、藩属赐婚 ---------- */
G.domWed = name=>{
  const d = S.dominions && S.dominions[name]; if(!d) return;
  if(d.status!=='vassal'){ tip('非藩属之国，不可言赐婚。'); return; }
  if(d.wed){ tip('已赐婚于'+name+'——翁婿之亲，一次足矣。'); return; }
  if((S.treasury||0)<4){ tip('国库不足四万——赐婚妆奁、敕使往来，所费不赀。'); return; }
  S.treasury-=4;
  d.wed=1;
  d.unrest=Math.max(0,(d.unrest||0)-10);
  S.foreign=Math.min(100,(S.foreign||30)+3);
  S.wenguan=Math.min(100,(S.wenguan||50)+1);
  S.log.push('赐婚'+name);
  if(typeof sgUnlock==='function') sgUnlock('sg_cihun');
  tip('宗女下嫁'+name+'国王，敕使赍金册妆奁往——其王拜表称婿，誓世守藩篱。（外夷+3、文官+1、其地动乱-10——此后岁贡稍厚，叛离之念自息。）', 5200);
  clamp(); save(); selectDominion(name); checkStory();
};

/* ---------- 三、后宫大选 ---------- */
const XIU_FAM = [
  {k:'wen',  t:'文官之女',  desc:'父为部院司官，幼承庭训，通书史', favor:30},
  {k:'xun',  t:'勋贵之女',  desc:'世爵之家，将门闺秀，举止端凝',   favor:28},
  {k:'shang',t:'富商之女',  desc:'扬州盐商之女，妆奁百万，容貌冠绝', favor:32},
  {k:'min',  t:'民间淑女',  desc:'顺天良家，荆钗布裙，德容兼备',   favor:38},
];
const XIU_XING = ['王','李','张','刘','陈','杨','赵','周','吴','徐','孙','马','朱','胡','郭','何'];
G.haremGrand = ()=>{
  if(S.nmMode){ tip('行在草创，不行大选。'); return; }
  S.flags=S.flags||{};
  const cur=_qk();
  if(S.flags.grandSelAt && cur-S.flags.grandSelAt<12){ tip('大选之礼，三年一举——去岁方选，不可渎也。（'+(12-(cur-S.flags.grandSelAt))+'季后可再选）'); return; }
  if((S.energy||0)<4){ tip('精力不济。'); return; }
  if((S.neichu||0)<8){ tip('内帑不足八万——大选铺宫、赏赐秀女之家，所费不赀。'); return; }
  const fams = XIU_FAM.slice().sort(()=>Math.random()-0.5).slice(0,3);
  const cands = fams.map(f=>({ fam:f, xing:XIU_XING[Math.floor(Math.random()*XIU_XING.length)] }));
  const rows = cands.map((c,i)=>`<tr><td><b>${c.xing}氏</b>（${c.fam.t}）</td><td>${c.fam.desc}</td></tr>`).join('');
  memorial({tag:'宫闱 · 大选', title:'淑女待选',
    body:`<div class="report">礼部选进淑女三人，停午门外待旨——<table class="pp-table" style="margin:6px 0">${rows}</table>祖制：选秀重德不重色，然外家之籍，亦系朝局。陛下亲笔点之。</div>`,
    choices: cands.map((c,i)=>({
      t:'册'+c.xing+'氏（'+c.fam.t+'）',
      hint:({wen:'文官+3——清议称得贤', xun:'勋贵+3——世爵之家感奋', shang:'内帑+10（陪嫁）· 士绅-2 · 文官-1——清议讥「与商贾连姻」', min:'民心+2 · 宠眷独厚——民间称圣德'})[c.fam.k],
      fn:()=>{
        S.energy-=4; S.neichu-=8;
        S.flags.grandSelAt=cur;
        const lid='hz_xiu_'+cur+'_'+i;
        S.haremLadies=S.haremLadies||[];
        S.haremLadies.push({id:lid, name:c.xing+'氏', title:'答应', favor:c.fam.favor, bio:c.fam.desc+'——大选出身的低位女官。'});
        S.waiqi=Math.min(100,(S.waiqi===undefined?10:S.waiqi)+3);
        if(c.fam.k==='wen') S.wenguan=Math.min(100,(S.wenguan||50)+3);
        else if(c.fam.k==='xun') S.xungui=Math.min(100,(S.xungui||50)+3);
        else if(c.fam.k==='shang'){ S.neichu+=10; S.gentry=Math.max(0,(S.gentry||50)-2); S.wenguan=Math.max(0,(S.wenguan||50)-1); }
        else S.people=Math.min(100,(S.people||50)+2);
        S.harem=Math.min(100,(S.harem===undefined?50:S.harem)+2);
        S.log.push('大选册'+c.xing+'氏');
        if(typeof sgUnlock==='function') sgUnlock('sg_daxuan');
        const _famTip={wen:'文官之家颂陛下重德，清议翕然。',xun:'勋戚之家张灯相贺，五军府与有荣焉。',shang:'妆奁抬入大内，车载斗量——言官已有折子讥「与商贾连姻」。',min:'闾巷相传：皇上选了布衣家的女儿——民心大悦。'};
        tip('册'+c.xing+'氏为答应——'+(_famTip[c.fam.k]||''), 4600);
        clamp(); save(); showHarem(); checkStory();
      }}))});
};

/* ---------- 季结：姻娅渐深 ---------- */
G.mrgTick = report=>{
  if(!S || S.dead || S.nmMode) return;
  /* 联姻蒙古：姻娅之好渐深——mgLean 每季微归 */
  if(typeof MONGOL_LANDS!=='undefined'){
    const wedN = MONGOL_LANDS.filter(n=>S.flags && S.flags['wed_'+n]).length;
    if(wedN>0) S.mgLean = Math.min(100, (S.mgLean===undefined?0:S.mgLean) + wedN);
  }
  /* 赐婚藩属：翁婿之亲，岁贡稍厚（岁末随朝贡加赐） */
  if((S.quarter||1)===4 && S.dominions){
    const wedDoms = Object.keys(S.dominions).filter(n=>S.dominions[n].wed && S.dominions[n].status==='vassal');
    if(wedDoms.length){ S.treasury+=wedDoms.length; report.push('<span class="texi">婿藩'+wedDoms.join('、')+'加贡方物以贺翁岁——国库+'+wedDoms.length+'万。</span>'); }
  }
};
})();
