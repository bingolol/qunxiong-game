/* ============ v177 剧情联动：朝会定场 · 进行时过滤 · 战时奏折 · 剧情链 ============
   镜一 定场：每季朝会一句时局，世界应声；
   镜二 过滤：王师在野/会战在即，不合时宜之折不上；
   镜三 剧情链：上一季的选择挂旗，后季按旗出幕——选择真正有下文。 */
(function(){
'use strict';

/* —— 镜一 · 朝会定场 —— */
window.courtStageLine = function(){
  if(!S || S.dead || S.nmMode) return '';
  const f = S.flags||{};
  if(f.huizhan) return '虏骑大入，廷议汹汹——今日之朝，文武皆言战守。';
  const ex = S.expedition;
  if(ex){ const t=(typeof WAR_TARGETS!=='undefined'?WAR_TARGETS:[]).find(x=>x.id===ex.tid); return '王师方鏖于【'+((t&&t.name)||'前线')+'】——饷道、援兵，今日之折多带烟尘气。'; }
  const cur=(S.year||1627)*10+(S.quarter||1);
  if(f._lastWarWin && cur-f._lastWarWin<=1) return '新捷之气盈于朝堂，百官颇有进取之议。';
  if(S.grandEvent) return S.grandEvent.id==='huanghe' ? '黄河未塞，折子多带哭声——河防赈济，廷议嚣然。' : '大疫未息，各衙门告病者众——今日之折，多是医政赈政。';
  const rebels = (S.forces&&S.forces.rebels)?Object.values(S.forces.rebels).some(r=>(r.men||0)>2):false;
  if((S.shaanxi||0)>=1 || rebels) return '秦地烽烟未靖——今日之折，多是剿与抚的争执。';
  if((S.treasury||0)>500 && (S.people||0)>70) return '海内粗安，太仓渐盈——今日之折多是请益新政，少见哭声。';
  if((S.treasury||0)<80) return '太仓见底，户部的折子最先递上来——通朝都在谈一个「饷」字。';
  return '';
};

/* —— 镜二 · 进行时过滤：不合时宜者不上（挂入 openCourt 抽池） —— */
window.ongoingTopic = function(m){
  const key = (m.title||'')+(m.id||'');
  const ex = S && S.expedition;
  if(ex && (ex.tid==='liao'||ex.tid==='jianzhou'||ex.tid==='chahar') && /虏骑压境|请援|丁卯|入塞犯|辽左告急/.test(key)) return true;   // 王师方问罪于彼，何能南牧
  if(S && S.flags && S.flags.huizhan && /虏骑压境|游骑|小警/.test(key)) return true;   // 大敌当前，小警让位
  return false;
};

/* —— 战时奏折：王师在野，朝议皆兵（督师自专者军前自断，不烦廷议） —— */
window.buildWarMems = function(){
  const ex = S && S.expedition; if(!ex || ex.dushi) return [];
  const t = (typeof WAR_TARGETS!=='undefined'?WAR_TARGETS:[]).find(x=>x.id===ex.tid); if(!t) return [];
  S.flags = S.flags||{};
  const cur = (S.year||1627)*10+(S.quarter||1);
  if(S.flags._warMemQ===cur) return [];
  S.flags._warMemQ = cur;
  const stName = t.stages[(S.wars&&S.wars[ex.tid]||{stage:0}).stage]||'决胜';
  return [{
    id:'warconvo', from:'兵部', title:'军前饷道之奏',
    text:'督师 '+ex.genName+' 军报：大军顿兵【'+stName+'】，粮台转输维艰，日费万金。兵部议：发帑八万以济军前，则士气可用、胜算可增；不允，则军心难解，恐误师期。',
    choices:[
      {t:'发帑八万济军', hint:'国库−8 · 来季胜算+3% · 诸营士气+2', fn:()=>{ if(S.treasury<8){ tip('国库不继，帑银难发。'); return; } S.treasury-=8; ex.p=Math.min(0.95,(ex.p||0.5)+0.03); (S.forces.ming||[]).forEach(m=>{ m.morale=Math.min(95,(m.morale||45)+2); }); S.log.push('发帑济军前'); tip('饷银连夜起运——军中闻之，士气一振。', 3600); }},
      {t:'国库艰难，着其自措', hint:'胜算−2% · 主帅忠−2', fn:()=>{ ex.p=Math.max(0.05,(ex.p||0.5)-0.02); const o=(S.officials||[]).find(x=>x.id===ex.genId); if(o) o.loyalty=Math.max(0,(o.loyalty===undefined?50:o.loyalty)-2); S.log.push('谕军前自措粮饷'); tip('旨下军前：「着其自措」——军士闻之，颇有嗟怨。', 3600); }},
    ]}];
};

/* —— 镜三 · 剧情链引擎 —— */
const ARCS = [
  /* 晋商通虏·后文：案而不结，虏得铁粮暗长；结而未善，士绅反扑 */
  { id:'arc_jin',
    cond:()=> !!(S.flags&&S.flags.jinEventAt) && !S.flags.jinClosed && !S.flags.liaoRetaken,
    tick:(st, report, cur)=>{
      if(S.flags.jinClosed){ st.done=1; return; }
      const q=S.forces&&S.forces.qing; if(q && (q.men||0)<(window._qingCap?window._qingCap():30)) q.men=+(q.men+0.3).toFixed(1);   // 通虏未绝，虏势暗长
      if((S.quarter||1)===1 && !st.done) report.push('<span class="warn">厂卫岁报：晋商通虏未绝——建虏军中铁器粮布，半出张家口驼队。案悬不结，是为养痈。</span>');
    },
    steps:[
      { mem:(st,cur)=>({ id:'arc_jin0', from:'东厂', title:'晋商愈肆 · 缇骑再报',
        text:'缇骑出张家口回报：范氏等见朝廷迟迟不动，以为得计——驼队夜行愈肆，铁器火药络绎于道，建虏营中竟有晋商掌柜往来如入己门。厂卫请旨：收网否？',
        choices:[
          {t:'即日收网，抄没问罪', hint:'国库+90 · 士绅−8 · 厂卫−4 · 虏势大挫（兵−1.5万）', fn:()=>{ S.treasury+=90; S.gentry=Math.max(0,(S.gentry||50)-8); S.intel=Math.max(0,(S.intel===undefined?15:S.intel)-4); const q=S.forces&&S.forces.qing; if(q) q.men=Math.max(1,+(q.men-1.5).toFixed(1)); S.flags.jinClosed=true; S.arcs.arc_jin.done=1; S.log.push('晋商案收网'); tip('缇骑四出，范氏等八家同日就擒——建虏铁粮之济遂绝！', 4200); }},
          {t:'仍羁縻之，徐图后举', hint:'国库+12 · 然虏得接济益壮，后必有悔', fn:()=>{ S.treasury+=12; const q=S.forces&&S.forces.qing; if(q) q.men=Math.min(window._qingCap?window._qingCap():30,+(q.men+0.5).toFixed(1)); st.dueQ=cur+4; S.log.push('晋商案再缓'); tip('旨意「羁縻」二字——边墙之下，驼队依旧夜行。', 3600); }},
        ]})},
      { mem:(st,cur)=>({ id:'arc_jin1', from:'锦衣卫', title:'铁证如山 · 不得不决',
        text:'锦衣卫指挥使呈上密册：建虏军中新铸之炮，其铁与大同铁矿同源；沈阳市上，晋商之票号竟可汇兑军饷。满朝皆知，独朝廷装聋——言官已备弹章，此事再难拖了。',
        choices:[
          {t:'断然收网，虽激变亦为之', hint:'国库+120 · 士绅−10 · 皇威−2 · 虏兵−2万', fn:()=>{ S.treasury+=120; S.gentry=Math.max(0,(S.gentry||50)-10); S.authority=Math.max(0,(S.authority===undefined?65:S.authority)-2); const q=S.forces&&S.forces.qing; if(q) q.men=Math.max(1,+(q.men-2).toFixed(1)); S.flags.jinClosed=true; S.arcs.arc_jin.done=1; S.log.push('晋商案断然收网'); tip('旨出如山：缇骑尽发，八家就擒，抄没一百二十万两——天下称快。', 4200); }},
          {t:'装聋作哑，且顾眼前', hint:'皇威−5 · 文官−4 · 虏得铁粮如故', fn:()=>{ S.authority=Math.max(0,(S.authority===undefined?65:S.authority)-5); S.wenguan=Math.max(0,(S.wenguan||50)-4); st.dueQ=cur+6; S.log.push('晋商案装聋'); tip('弹章留中不发——然天下之口，岂能尽塞？', 3600); }},
        ]})},
    ]},
  /* 晋商案·余波：既结之后，山西士绅反扑 */
  { id:'arc_jin2',
    cond:()=> !!(S.flags&&S.flags.jinClosed) && !(S.arcs&&S.arcs.arc_jin),
    steps:[
      { mem:(st,cur)=>({ id:'arc_jin2_0', from:'都察院', title:'山西士绅弹劾「操切」',
        text:'晋商案既定，山西缙绅交章弹劾厂卫「操切生事、鱼肉乡里」——抄没之家，多有朝野故旧。折子字字带刺，其意不在晋商，在戒陛下勿轻动缙绅。',
        choices:[
          {t:'令缇骑拿问为首者', hint:'皇威+3 · 士绅−5 · 厂卫−2——威福自操，怨亦归之', fn:()=>{ S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+3); S.gentry=Math.max(0,(S.gentry||50)-5); S.intel=Math.max(0,(S.intel===undefined?15:S.intel)-2); st.done=1; S.log.push('拿问劾厂卫之绅'); tip('为首者缇骑锁拿下狱——弹章顿稀，然缙绅侧目。', 3600); }},
          {t:'温旨化解，两相安慰', hint:'精力−4 · 文官+3——天子做和事佬', fn:()=>{ S.energy=Math.max(0,(S.energy||0)-4); S.wenguan=Math.min(100,(S.wenguan||50)+3); st.done=1; S.log.push('温旨慰晋绅'); tip('温旨既下，风波渐平——陛下亲自做了这和事佬。', 3600); }},
        ]})},
    ]},
  /* 辽饷之累：加派则民怨，停派则饷绌——崇祯朝第一死结 */
  { id:'arc_lx',
    cond:()=> !S.flags.liaoRetaken && !S.flags.jianzhouFallen && (S.year||1627)>=1629 && !S.nanming && !S.nmMode,
    tick:(st, report)=>{
      if(S.flags.lxLevy){ S.treasury+=12; if((S.quarter||1)===2) report.push('户部报：辽饷新派入库十二万——然催科之吏四出，闾阎颇有怨声。'); }
      if(S.flags.liaoRetaken || S.flags.jianzhouFallen){ if(S.flags.lxLevy){ S.flags.lxLevy=0; report.push('辽左既复，辽饷新派停征——天下稍苏。'); } st.done=1; }
    },
    steps:[
      { mem:(st,cur)=>({ id:'arc_lx0', from:'户部', title:'三饷之议 · 户部叫苦',
        text:'户部尚书面陈：辽事日棘，军费日增，旧饷已竭——剿饷、练饷之外，议再加辽饷新派，每亩加银，天下匀摊。然百姓已疲，再加一分便多一分怨。加与不加，陛下自裁。',
        choices:[
          {t:'准其加派，先济军需', hint:'每季国库+12 · 民心−3 · 秦地动乱+2——后必有民怨之折', fn:()=>{ S.flags.lxLevy=1; S.people=Math.max(0,(S.people||50)-3); const sx=S.provinces&&S.provinces['陕西']; if(sx) sx.unrest=Math.min(100,(sx.unrest||30)+2); st.step=1; st.dueQ=cur+4; S.log.push('加派辽饷'); tip('加派之旨一下，各省催科之吏四出——军需暂济，民怨渐积。', 4200); }},
          {t:'不忍加派，另辟蹊径', hint:'军心−3——军费从别处省出来', fn:()=>{ S.army=Math.max(0,(S.army||50)-3); st.done=1; S.log.push('罢辽饷加派之议'); tip('陛下曰「民亦吾赤子」——加派之议遂寝，户部另想门路。', 3600); }},
        ]})},
      { mem:(st,cur)=>({ id:'arc_lx1', from:'河南巡抚', title:'豫楚民怨 · 催科之报',
        text:'河南、湖广巡按连章入告：催科急迫，有司鞭扑加于逋赋之民——卖儿贴妇，所在多有。舆情汹汹，皆言「辽饷」二字。若再催逼，恐生变故。',
        choices:[
          {t:'减派苏民，军费另筹', hint:'停征新派 · 军心−2——民为邦本', fn:()=>{ S.flags.lxLevy=0; S.army=Math.max(0,(S.army||50)-2); st.done=1; S.log.push('减派苏民'); tip('减派之旨驰传四方，豫楚之民焚香叩谢——军费虽绌，邦本得固。', 4200); }},
          {t:'照旧催科，军需为重', hint:'民心−2——后季恐有变故', fn:()=>{ S.people=Math.max(0,(S.people||50)-2); st.step=2; st.dueQ=cur+4; S.log.push('照旧催科'); tip('「军需为重」四字朱批下去——催科之吏，鞭扑愈急。', 3600); }},
        ]})},
      { mem:(st,cur)=>({ id:'arc_lx2', from:'巡按御史', title:'催科激变 · 民变蜂起',
        text:'急报：秦晋之民不堪催科，啸聚山林者日众——「迎闯王，不纳粮」之谣，已传于村野。巡按御史顿首：此非盗贼，实饥民也！',
        choices:[
          {t:'痛减加派，抚民为先', hint:'停征 · 军心−3 · 秦晋动乱−6——知错能改', fn:()=>{ S.flags.lxLevy=0; S.army=Math.max(0,(S.army||50)-3); ['陕西','山西'].forEach(n=>{ const d=S.provinces&&S.provinces[n]; if(d) d.unrest=Math.max(0,(d.unrest||30)-6); }); st.done=1; S.log.push('痛减加派'); tip('罪己之意随减派之旨同下——秦晋民怨稍解。', 4200); }},
          {t:'刁民敢尔，严饬镇压', hint:'民心−3 · 党争+5 · 动乱仍炽', fn:()=>{ S.people=Math.max(0,(S.people||50)-3); S.partyHeat=Math.min(100,(S.partyHeat===undefined?20:S.partyHeat)+5); ['陕西','山西'].forEach(n=>{ const d=S.provinces&&S.provinces[n]; if(d) d.unrest=Math.min(100,(d.unrest||30)+4); }); st.dueQ=cur+4; S.log.push('严饬镇压催科之乱'); tip('严旨弹压——棍棒之下，怨声愈高。', 3600); }},
        ]})},
    ]},
  /* 国本之议：太子出阁，迟则争国本 */
  { id:'arc_gb',
    cond:()=> (S.year||1627)>=1630 && !S.flags.taiziNJ && !S.flags.gbOut && !S.nanming && !S.nmMode,
    steps:[
      { mem:(st,cur)=>({ id:'arc_gb0', from:'礼部', title:'言官请太子出阁讲学',
        text:'给事中率同官伏阙上言：皇长子渐长，当出阁讲学、亲近儒臣，以端国本。储位者，天下之根本——根本正则枝叶自安。陛下春秋渐高，此议不可再缓。',
        choices:[
          {t:'准奏，择吉出阁', hint:'文官+3 · 国本渐固——太子年长后监国耗帑减半', fn:()=>{ S.flags.gbOut=1; S.wenguan=Math.min(100,(S.wenguan||50)+3); st.step=1; st.dueQ=cur+6; S.log.push('太子出阁讲学'); tip('册使持节，太子出阁——儒臣环侍，经筵日讲，朝野称庆。', 3600); }},
          {t:'储君冲幼，且缓图之', hint:'文官−2——言官不会就此罢休', fn:()=>{ S.wenguan=Math.max(0,(S.wenguan||50)-2); st.count=(st.count||0)+1; st.dueQ=cur+6; S.log.push('缓太子出阁之议'); tip(st.count>=2?'「缓」字再出，言官大哗——争国本之议，已见端倪。':'出阁之议暂寝——然言官之折，还会再来。', 3600); if(st.count>=2){ S.partyHeat=Math.min(100,(S.partyHeat===undefined?20:S.partyHeat)+8); S.authority=Math.max(0,(S.authority===undefined?65:S.authority)-2); } }},
        ]})},
      { mem:(st,cur)=>({ id:'arc_gb1', from:'詹事府', title:'东宫人望 · 渐有所闻',
        text:'太子出阁以来，进学甚勤，应对儒臣，进止有度——东宫人望，渐闻于外。詹事府请：或加意栽培，广置僚属；或听其自然，不预其事。',
        choices:[
          {t:'加意栽培，广置僚属', hint:'精力−3 · 民心+2——他日监国，名正言顺', fn:()=>{ S.energy=Math.max(0,(S.energy||0)-3); S.people=Math.min(100,(S.people||50)+2); S.flags.gbGroom=1; st.done=1; S.log.push('加意栽培东宫'); tip('东宫僚属一新——太子之望日隆，社稷之福也。', 3600); }},
          {t:'听其自长，不必过扰', hint:'无得失——事毕', fn:()=>{ st.done=1; S.log.push('东宫听其自长'); tip('圣意「不必过扰」——詹事府唯唯而退。', 3000); }},
        ]})},
    ]},
  /* 开海之后：海商、番舶、海寇——梯航之下，暗流亦有 */
  { id:'arc_kh',
    cond:()=> (S.seaOpen||1)>=3 && !S.nanming && !S.nmMode,
    steps:[
      { mem:(st,cur)=>({ id:'arc_kh0', from:'市舶司', title:'海商干政 · 有司密报',
        text:'市舶司密报：海商巨室以重贿结纳沿海守令，求免舶税、私开港汊——有司受其金者，已非一人。海利既厚，饕餮随之，请旨区处。',
        choices:[
          {t:'拿问纳贿之吏', hint:'皇威+2 · 罚没+10 · 外夷−2——海商胆寒', fn:()=>{ S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+2); S.treasury+=10; S.foreign=Math.max(0,(S.foreign||50)-2); st.step=1; st.dueQ=cur+4; S.log.push('拿问纳贿海吏'); tip('缇骑下海，纳贿之吏锁拿入京——海商闻之胆寒，舶税肃然。', 3600); }},
          {t:'优容海商，责其自新', hint:'外夷+2 · 士绅−2 · 党争+3——清议必哗然', fn:()=>{ S.foreign=Math.min(100,(S.foreign||50)+2); S.gentry=Math.max(0,(S.gentry||50)-2); S.partyHeat=Math.min(100,(S.partyHeat===undefined?20:S.partyHeat)+3); st.step=1; st.dueQ=cur+4; S.log.push('优容海商'); tip('优容之旨下，海商感泣——清议则哗然：「市利乱政！」', 3600); }},
        ]})},
      { mem:(st,cur)=>({ id:'arc_kh1', from:'礼部', title:'番舶纠纷 · 月港之讼',
        text:'月港市舶：唐船与番舶争泊，械斗伤人，番使诣阙投诉，沿海商民亦群情汹汹。礼部请旨：抚恤番人，抑或严惩滋事者？一发之动，系于市舶大局。',
        choices:[
          {t:'抚恤番人，以安远商', hint:'国库−8 · 外夷+4——市舶愈通', fn:()=>{ S.treasury=Math.max(0,S.treasury-8); S.foreign=Math.min(100,(S.foreign||50)+4); st.step=2; st.dueQ=cur+4; S.log.push('抚恤番舶'); tip('抚恤既厚，番使感泣而去——市舶愈通，海舶云集。', 3600); }},
          {t:'严惩滋事，明正典刑', hint:'皇威+2 · 外夷−4——法不可枉', fn:()=>{ S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+2); S.foreign=Math.max(0,(S.foreign||50)-4); st.step=2; st.dueQ=cur+4; S.log.push('严惩月港滋事者'); tip('滋事者明正典刑——法度既明，番商亦知敬畏。', 3600); }},
        ]})},
      { mem:(st,cur)=>({ id:'arc_kh2', from:'兵部', title:'海寇劫掠 · 月港告急',
        text:'急报：海寇乘潮劫掠月港，焚舶伤民，市舶司请兵——海上有利，则海上亦有盗。舟师若盛，一鼓可平；舟师若寡，徒增笑耳。',
        choices:[
          {t:'遣水师剿之', hint:'水军≥2万则胜算大——胜则皇威+3，败则军心−2', fn:()=>{ const sh=(typeof _mingMenByKind==='function')?_mingMenByKind().shui:0; if(sh>=2){ S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+3); S.log.push('水师剿平海寇'); tip('舟师出海，乘风纵击——海寇授首，月港复靖，皇威+3。', 4200); } else { S.army=Math.max(0,(S.army||50)-2); S.log.push('剿寇失利'); tip('舟师寡弱，剿之不克，反丧舟楫——军心−2。宜先练水军。', 4200); } st.done=1; }},
          {t:'悬赏购其魁首', hint:'国库−6——寇患渐弭，非长远策', fn:()=>{ S.treasury=Math.max(0,S.treasury-6); st.done=1; S.log.push('悬赏购海寇'); tip('赏格一出，寇党自相疑贰，劫掠渐稀——然海防之虚，终须舟师。', 3600); }},
        ]})},
    ]},
  /* v232 海战链：海氛未靖，倭寇联艘犯浙闽——水师出海决胜，郑氏献俘请赏，红毛观衅而动 */
  { id:'arc_hz',
    cond:()=> (S.seaOpen||1)>=2 && !S.nanming && !S.nmMode && (S.year||1627)>=1632,
    steps:[
      { mem:(st,cur)=>({ id:'arc_hz0', from:'浙闽水师', title:'海氛告警 · 倭寇联艘入犯',
        text:'急报：海寇联倭船数十艘，乘风入犯浙闽洋面，焚渔舟、劫商舶，锋甚锐。水师请将：或出海邀击，或收港严防。兵部又言：郑芝龙久在海上，侦其动静，可使为先锋。',
        choices:[
          {t:'命水师出海邀击', hint:'水军≥2.5万则可与之一战——来季大放洋，决胜于海上', fn:()=>{ const sh=(typeof _mingMenByKind==='function')?_mingMenByKind().shui:0; if(sh>=2.5){ st.step=1; st.dueQ=cur+1; S.log.push('水师出海邀击倭寇'); tip('水师升帆出海——大放洋之期，来季决胜于海上。', 3800); } else { S.army=Math.max(0,(S.army||50)-2); st.done=1; S.log.push('水师寡弱，巡海失利'); tip('舟师寡弱，出海遇敌辄避，反丧数舟——军心−2。水师不盛，海上门户终是虚设。', 4200); } }},
          {t:'收港严防，勿与浪战', hint:'市舶稍滞（国库−6 · 外夷−2）——保全舟师', fn:()=>{ S.treasury=Math.max(0,S.treasury-6); S.foreign=Math.max(0,(S.foreign||50)-2); st.done=1; S.log.push('收港严防海氛'); tip('收舟入港，严守汊口——寇掠饱则自去，然商舶裹足，市舶稍滞。', 3800); }},
          {t:'命郑芝龙为先锋进剿', hint:'海氛可靖（外夷+2）——然郑氏之势益大', fn:()=>{ const ok=(typeof zhengInMin==='function')?zhengInMin():false; if(ok){ S.foreign=Math.min(100,(S.foreign||50)+2); const z=(S.officials||[]).find(x=>x.id==='zheng'); if(z){ z.loyalty=Math.min(100,(z.loyalty||45)+3); z.merit=Math.min(100,(z.merit||0)+6); } st.done=1; S.log.push('郑芝龙剿平海氛'); tip('郑芝龙率家丁纵海奋击，旬月之间海氛渐靖——外夷+2，然海上但知有郑氏矣（其勋望+6）。', 4200); } else { tip('郑芝龙已不为朝廷所用。', 3200); } }},
        ]})},
      { mem:(st,cur)=>({ id:'arc_hz1', from:'水师提督', title:'大放洋 · 海上决胜',
        text:'水师追寇至外洋，敌联艘结阵，乘潮而来。提督请令：乘风纵火，以火舟冲其联艘，一战可溃之——然风涛难测，利钝半之；或稳结水寨，与彼相持，待其粮尽自溃。',
        choices:[
          {t:'乘风纵火，一战溃之', hint:'水军≥3万则大捷——胜：国库+20 · 皇威+3 · 外夷+2；败：折舟军心−3', fn:()=>{ const sh=(typeof _mingMenByKind==='function')?_mingMenByKind().shui:0; if(sh>=3){ S.treasury+=20; S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+3); S.foreign=Math.min(100,(S.foreign||50)+2); S.army=Math.min(100,(S.army||50)+3); st.done=1; S.log.push('大放洋海战大捷'); tip('火舟乘风突入敌阵，联艘尽焚——寇溺死者千计，俘其魁，辎重尽入官：国库+20、皇威+3、外夷+2、军心+3。此国初以来未有之海捷也！', 5200); } else { S.army=Math.max(0,(S.army||50)-3); ((S.forces&&S.forces.ming)||[]).forEach(m=>{ if(/^shui_/.test(m.id||'')||m.kind==='shui'){ m.men=Math.max(0.3,+(m.men-0.3).toFixed(1)); m.morale=Math.max(10,(m.morale||45)-6); } }); try{ syncTroops(); }catch(e){} st.done=1; S.log.push('大放洋海战失利'); tip('风势忽转，火舟反灼己阵——折舟数艘，敛兵还港（军心−3、水师稍损）。海战之险，一至于斯。', 4800); } }},
          {t:'稳结水寨，待其自溃', hint:'无大胜亦无大损——外夷+1，事了', fn:()=>{ S.foreign=Math.min(100,(S.foreign||50)+1); st.done=1; S.log.push('水寨相持，寇饥自溃'); tip('水寨深沟，与彼相持旬月——寇粮尽，乘夜散走，洋面复靖（外夷+1）。', 4000); }},
        ]})},
      { mem:(st,cur)=>({ id:'arc_hz2', from:'福建巡抚', title:'红毛观衅 · 夹板船游弋',
        text:'海氛既靖，红毛夹板船三五艘游弋闽海，炮声震野，名为护商，实观我虚实。抚臣请旨：遣水师耀兵以慑之，抑或听其自去？',
        choices:[
          {t:'耀兵慑之，示以海上有备', hint:'水军≥2万：外夷−1 · 皇威+2——红毛识趣远扬', fn:()=>{ const sh=(typeof _mingMenByKind==='function')?_mingMenByKind().shui:0; if(sh>=2){ S.foreign=Math.max(0,(S.foreign||50)-1); S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+2); S.log.push('耀兵慑红毛'); tip('水师联舳出洋，旌旗蔽海——红毛识趣，扬帆远扬，不敢复窥汛地（皇威+2）。', 4200); } else { S.authority=Math.max(0,(S.authority===undefined?65:S.authority)-2); S.log.push('耀兵不成，红毛哂之'); tip('舟师寥寥，红毛于船上指笑——耀兵不成，反露虚实（皇威−2）。', 4200); } st.done=1; }},
          {t:'听其自去，毋生事端', hint:'外夷+1——市舶大局为重', fn:()=>{ S.foreign=Math.min(100,(S.foreign||50)+1); st.done=1; S.log.push('红毛游弋，听其自去'); tip('谕沿海将吏：毋生事端。红毛巡行数日，自去——市舶如常（外夷+1）。', 3600); }},
        ]})},
    ]},
];

/* 季末：启动新链 + 持续效果 */
window.arcTick = function(report){
  if(!S || S.dead || S.nmMode || S.nanming) return;
  S.arcs = S.arcs||{};
  const cur = (S.year||1627)*10+(S.quarter||1);
  ARCS.forEach(a=>{
    try{
      const st = S.arcs[a.id];
      if(st && st.done) return;
      if(!st){ if(a.cond()) S.arcs[a.id] = {step:0, dueQ:cur}; return; }
      if(a.tick) a.tick(st, report, cur);
    }catch(e){ console.error('arcTick', a.id, e); }
  });
};
/* 朝会：到幕之折必达御前 */
window.arcCourtItems = function(){
  if(!S || S.dead || S.nmMode || S.nanming) return [];
  const cur = (S.year||1627)*10+(S.quarter||1);
  const out = [];
  S.arcs = S.arcs||{};   // 首季朝会先于此档案初始化——防空读报错
  ARCS.forEach(a=>{
    try{
      const st = S.arcs[a.id];
      if(!st || st.done) return;
      const step = a.steps[st.step]; if(!step){ st.done=1; return; }
      if(st.dueQ>cur || st.shownQ===cur) return;
      st.shownQ = cur;
      out.push(step.mem(st, cur));
    }catch(e){ console.error('arcCourt', a.id, e); }
  });
  return out;
};
})();
