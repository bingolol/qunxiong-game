/* ================= v187 史载灰条 + 史馆集换（shiguan.js） =================
   一、史载灰条 shizaiLine(name)：省/藩/外国面板一行灰色史笔——
      据其地实况（沦陷/贼据/灾荒/民乱/承平）落史官之语，每地各异。
   二、史馆集换：大事既成，史官录为典藏——卡片十二，分武功/文治/宫闱/邦交四部；
      集齐一部，有一部之赏。入口：朝堂▾【史馆】。 */
(function(){
'use strict';
const G = typeof window!=='undefined' ? window : globalThis;

/* ---------- 一、史载灰条 ---------- */
const SZ = {
  qing:['史载：虏骑所至，城郭为墟，丁壮尽驱以北。','史载：是岁地陷于虏，衣冠南渡，十室九空。','史载：胡笳动地，城头易帜——遗民日夜南望而泣。'],
  kou:['史载：流寇陷其城，伪署官吏，闾阎涂炭。','史载：贼据其地，焚征籍、发仓粟，良民裹胁从之。'],
  daxi:['史载：献贼伪号窃据，苛法如虎，蜀人谈之色变。','史载：伪旗既插，府库尽为空——民之憔悴，未有甚于此者。'],
  reb:['史载：是岁群盗蜂起，据险啸聚，官军岁讨不能定。','史载：饥民从贼如归市，郡县昼闭，行旅断绝。','史载：大股过境，所至焚掠——地方官飞章告急。'],
  dis:['史载：大祲。野无青草，道殣相望，人相食。','史载：河决，漂没庐舍无算——幸存者鬻子易食。','史载：疫。阖门相枕藉，村落几绝人烟。'],
  unrest:['史载：催科峻急，民不堪命，聚而噪于县庭。','史载：岁歉而赋不减，流亡载道，几致大变。','史载：地方多故，奸民乘机窃发，人心汹汹。'],
  peace:['史载：是岁大熟，米斗三钱，道不拾遗。','史载：政通人和，囹圄空虚——行旅讴歌于道。','史载：风调雨顺，桑麻被野，有吏民同乐之风。'],
  normal:['史载：户口之数，登耗相半——地方之政，在中人而已。','史载：是岁无大水旱，亦无大政事，相安而已。','史载：吏治平，民生平，天下大势之一隅也。'],
  foreign:['史载：化外之地，其俗殊方——圣王不治夷狄，来者不拒。','史载：荒服之国，或贡或不贡，羁縻而已。'],
  dominion:['史载：新附之地，夷夏杂处——抚之有道，则渐次向化。','史载：王化所被，椎髻之民亦知向风。']
};
function _hash(s){ let h=0; for(let i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))&0x7fffffff; return h; }
function _era(){
  if(!S) return '';
  if(S.nmMode && typeof NM_REGIMES!=='undefined'){ const r=NM_REGIMES[S.nmRegime]; return r?r.eraName+Math.max(1,(S.year||1645)-1644)+'年':''; }
  if(S.nanming) return '弘光'+Math.max(1,(S.year||1644)-1643)+'年';
  return '崇祯'+Math.max(1,(S.year||1627)-1627+1)+'年';
}
G.shizaiLine = (name, kind)=>{
  if(!S) return '';
  let pool;
  if(kind==='foreign') pool=SZ.foreign;
  else if(kind==='dominion') pool=SZ.dominion;
  else{
    const d = S.provinces && S.provinces[name];
    const reb = S.forces && S.forces.rebels && S.forces.rebels[name];
    if(d && d.occupied) pool=SZ.qing;
    else if(d && (d.lostTo==='qing')) pool=SZ.qing;
    else if(d && d.lostTo) pool=SZ.kou;
    else if(d && d.daxi) pool=SZ.daxi;
    else if(reb && (reb.men||0)>0.5) pool=SZ.reb;
    else if(d && d.disaster) pool=SZ.dis;
    else if(d && (d.unrest||0)>=65) pool=SZ.unrest;
    else if(d && (d.unrest||30)<30 && (d.morale||50)>=60) pool=SZ.peace;
    else pool=SZ.normal;
  }
  const line = pool[_hash(name+(_era()||''))%pool.length];
  return `<div style="color:#8d8474;font-size:12px;border-left:2px solid #c9bda4;padding:2px 0 2px 8px;margin:4px 0">${line.replace('史载：','史载·'+_era()+'：')}</div>`;
};

/* ---------- 三、方舆故实（v213）：关键省各系一条真实典故——文字游戏，寓教于乐 ---------- */
const SG_STORY = {
  '陕西':'故实：崇祯元年，澄城民王二聚饥民杀知县，揭竿于白水——十七年之乱，自此省始。米脂李自成、安塞高迎祥、延安张献忠，皆起于是。',
  '京师(北直隶)':'故实：永乐迁都于此，曰「天子守国门」。城有九门，外罗内城——崇祯十七年三月十九日，城破于彰义门。',
  '山西':'故实：表里山河，晋商之乡。张家口茶马互市通塞外——后有八大皇商以资虏论罪，即此辈也。',
  '河南':'故实：中原四战之地。崇祯十三年大旱，蝗飞蔽天，人相食——李岩劝闯王「均田免赋」，饥民从之如流水。',
  '湖广':'故实：湖广熟，天下足。左良玉拥兵八十万于武昌，号为勤王，实畏贼如虎——将骄卒惰，楚事不可问。',
  '四川':'故实：天府之国，剑阁雄关。甲申后张献忠入蜀，立大西国——蜀人百年之后，犹谈「八大王剿四川」而色变。',
  '南直隶':'故实：留都南京，太祖孝陵在焉。六部俱全而不管事——谓之「养老堂」。甲申之变，江南半壁即以此为行在。',
  '浙江':'故实：东南财赋之薮，东林讲学之地。崇祯二年，徐光启以礼部尚书兼文渊阁大学士，于此译《几何原本》——泰西之学，自此入中国。',
  '福建':'故实：月港开海，舶来白银岁百万。郑芝龙起于海上，受抚而雄踞闽粤——后来隆武一朝，兴废系于此人。',
  '辽东':'故实：辽沈旧壤，自萨尔浒一败，尽为建州所有。毛文龙据皮岛牵制其后——崇祯二年，袁崇焕矫诏斩之，边事益坏。',
  '山东':'故实：孔孟之乡，运河咽喉。崇祯十一年，济南陷于虏，德王被执——畿辅震动，天下始知虏不可敌。',
  '江西':'故实：文章节义之邦。白鹿洞书院在庐山——明亡之后，江西士子殉国者最多。',
  '广东':'故实：岭海之滨，红毛、佛郎机互市于此。澳门一城，葡人租居——火炮入华，多从此门。',
  '云南':'故实：沐氏世镇之地，自黔国公沐英始，与明相终始。后为永历行在——明祚最后一缕，断于昆明篦子坡。',
  '贵州':'故实：水西土司之地。天启间安邦彦反，围城十月，贵阳人相食——奢安之乱，耗明国力无算。',
  '广西':'故实：狼兵素称骁勇，妇人行军亦持兵仗。后来永历播迁，瞿式耜守桂林，死之。',
};
G.shiguLine = name=>{
  if(!S || S.nmMode) return '';
  const s = SG_STORY[name]; if(!s) return '';
  return `<div style="color:#9a7b45;font-size:12px;border-left:2px solid #d8c49a;padding:2px 0 2px 8px;margin:4px 0">${s}</div>`;
};

/* ---------- 二、史馆集换 ---------- */
const SG_CARDS = [
  {id:'sg_miping', cat:'武功', name:'献俘太庙', txt:'流寇弭平，献俘于太庙——十七年宵衣旰食，今日始告成功。', hint:'尽平流寇，献俘太庙'},
  {id:'sg_laoying',cat:'武功', name:'捣营献捷', txt:'捣其老营，妻孥辎重尽获——贼失其所依，自此瓦解。', hint:'捣毁流寇老营'},
  {id:'sg_zhuijiao',cat:'武功', name:'穷寇务尽', txt:'溃贼蛰伏深山，王师入山搜剿，一鼓尽歼——击溃而不追，贼必复聚。', hint:'督军追剿，尽歼蛰伏残部'},
  {id:'sg_shouxiang',cat:'武功', name:'受降班师', txt:'彼邦顿首请降，称藩纳贡——王者之师，受降如受敌。', hint:'征伐之中受其请降'},
  {id:'sg_liaoting',cat:'武功', name:'犁庭扫穴', txt:'王师出塞，犁其庭、扫其穴——建州之患，自此而绝。', hint:'竟犁庭之役'},
  {id:'sg_tingbian',cat:'文治', name:'廷辩折冲', txt:'两党当廷互劾，陛下片言折之——庙堂之上，亦有刀兵。', hint:'党争炽时亲历廷辩'},
  {id:'sg_tanzhang',cat:'文治', name:'风闻弹章', txt:'都察院风闻言事，弹章直上——墨吏闻风股栗。', hint:'任左都御史，风闻弹章上达'},
  {id:'sg_jinnuo', cat:'文治', name:'金口玉言', txt:'平台召对，一诺既出，驷马难追——臣下感泣图报。', hint:'召对许下诺言，践约而成'},
  {id:'sg_daxuan', cat:'宫闱', name:'三年大选', txt:'淑女停午门外待旨，陛下亲笔点之——外家之籍，亦系朝局。', hint:'下诏大选，册封淑女'},
  {id:'sg_gege',  cat:'宫闱', name:'草原凤凰', txt:'蒙古格格携草原之风入宫——骑射娴熟，眉目英爽。', hint:'纳蒙古格格入宫'},
  {id:'sg_heqin', cat:'邦交', name:'宗女出塞', txt:'宗女出塞，笳鼓相送——台吉亲迎于帐下，约为婚姻。', hint:'以宗女下嫁蒙古台吉'},
  {id:'sg_cihun', cat:'邦交', name:'翁婿之亲', txt:'宗女下嫁藩王，其王拜表称婿——誓世守藩篱。', hint:'赐婚宗女于藩属国王'},
  {id:'sg_guiyi', cat:'邦交', name:'正朔归一', txt:'敌体穷蹙，江南最后一面「明」字旗落下——天下正统，定于一尊。', hint:'南明敌体消亡（降清/克定）'},
  {id:'sg_wenke', cat:'文治', name:'文王演易', txt:'每日一占，十二卦尽集——文王拘羑里而演周易，陛下勤政之余不废卜筮。', hint:'文王课集齐十二卦'}
];
const SG_CAT_REWARD = {
  '武功':()=>{ S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+5); S.army=Math.min(100,(S.army||50)+3); return '皇威+5 · 军心+3——武功既昭，三军用命'; },
  '文治':()=>{ S.wenguan=Math.min(100,(S.wenguan||50)+4); return '文官+4——文治既兴，清议归心'; },
  '宫闱':()=>{ S.harem=Math.min(100,(S.harem===undefined?50:S.harem)+4); return '后宫+4——宫闱既穆，六宫无怨'; },
  '邦交':()=>{ S.foreign=Math.min(100,(S.foreign||30)+4); S.fanbu=Math.min(100,(S.fanbu===undefined?45:S.fanbu)+4); return '外夷+4 · 藩部+4——四裔向化，远人归心'; }
};
G.sgUnlock = (id, report)=>{
  if(!S || S.dead) return;
  const card = SG_CARDS.find(c=>c.id===id); if(!card) return;
  S.shiguan = S.shiguan||[];
  if(S.shiguan.indexOf(id)>=0) return;
  S.shiguan.push(id);
  S.log.push('史馆新藏：《'+card.name+'》');
  if(report && report.push) report.push('<span class="texi">史馆新藏：《<b>'+card.name+'</b>》——'+card.txt+'</span>');
  else tip('史馆新藏：《'+card.name+'》——'+card.txt, 4200);
  /* 集部之赏 */
  S.sgCatDone = S.sgCatDone||{};
  const cat = card.cat;
  const all = SG_CARDS.filter(c=>c.cat===cat).every(c=>S.shiguan.indexOf(c.id)>=0);
  if(all && !S.sgCatDone[cat]){
    S.sgCatDone[cat]=1;
    const rw = SG_CAT_REWARD[cat] ? SG_CAT_REWARD[cat]() : '';
    tip('史馆《'+cat+'》部集齐——'+rw+'。', 5200);
    S.log.push('史馆《'+cat+'》部集齐');
  }
};
G.showShiguan = ()=>{
  S.shiguan = S.shiguan||[];
  const cats = ['武功','文治','宫闱','邦交'];
  const sec = cats.map(cat=>{
    const cards = SG_CARDS.filter(c=>c.cat===cat).map(c=>{
      const got = S.shiguan.indexOf(c.id)>=0;
      return got
        ? `<div class="force-card"><div class="fc-head">${c.name}<span class="fc-men">${cat}</span></div><div class="fc-note">${c.txt}</div></div>`
        : `<div class="force-card" style="opacity:0.55;border-style:dashed"><div class="fc-head">？？？<span class="fc-men">${cat}</span></div><div class="fc-note">${c.hint}——史馆虚位以待。</div></div>`;
    }).join('');
    const got = SG_CARDS.filter(c=>c.cat===cat&&S.shiguan.indexOf(c.id)>=0).length;
    const tot = SG_CARDS.filter(c=>c.cat===cat).length;
    return `<div class="pp-sec">${cat} · ${got}/${tot}${S.sgCatDone&&S.sgCatDone[cat]?'（已集齐）':''}</div><div class="force-grid">${cards}</div>`;
  }).join('');
  modal(`<h2>史 馆</h2>
    <p class="pp-desc">国可灭，史不可灭——陛下在位之大事，史官逐一秉笔，藏之金匮石室。已藏 <b>${S.shiguan.length}</b> / ${SG_CARDS.length} 卷；集齐一部，有一部之赏。</p>
    ${sec}
    <div style="text-align:right;margin-top:8px"><button class="btn small ghost" onclick="closeModal()">收起</button></div>`);
};
})();
