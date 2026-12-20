/* ================= v187 海氛简案（haifen.js） =================
   红毛与倭寇不再是静态标签：
   一、红毛窥海：台湾未复，荷舶时掠闽粤——水师厚则驱之（军心+），水师薄则地方受损；
      市开而外夷亲，则遣使求市——许则岁有商利而台益难复，拒则掠海益甚。
   二、倭患消长 S.seaMind.wokou：「市通则寇转为商，市禁则商转为寇」——
      海禁严、沿海乱、外夷冷则炽；开海市、水师振、沿海安则息。
      炽则入犯（动乱+粮损），大炽则大入犯 memorial（进剿/严守/招抚三选）。
   挂载：endSeason 调 haifenTick。 */
(function(){
'use strict';
const G = typeof window!=='undefined' ? window : globalThis;
const COAST = ['福建','浙江','广东','山东','南直隶','琼州'];

function _shuiMen(){
  return (S.forces&&S.forces.ming||[]).filter(u=>u.kind==='shui').reduce((a,u)=>a+(u.men||0),0);
}
function _taiwanOurs(){
  return !!(S.flags && (S.flags.taiwanRetaken || S.flags._war_taiwanw))
      || (typeof _warFinished==='function' && _warFinished('taiwanw'));
}

G.haifenTick = report=>{
  if(!S || S.dead) return;
  S.flags = S.flags||{};
  S.seaMind = S.seaMind||{wokou:15};
  const sm = S.seaMind;
  const qk = (S.year||1627)*10+(S.quarter||1);
  const sea = S.seaOpen||1;                     // 1月港 2开海 3大開
  const fo = S.foreign===undefined?30:S.foreign;
  const shui = _shuiMen();
  const hard = S.diff==='hard';
  const coastUnrest = COAST.reduce((a,n)=>{ const d=S.provinces&&S.provinces[n]; return a+((d&&!d._dominion)?(d.unrest||30):0); },0)/COAST.length;

  /* ---------- 二、倭患消长：市通则寇转为商，市禁则商转为寇 ---------- */
  let dw = 0;
  if(sea<=1) dw += 3;                           // 海禁严——商转为寇
  else if(sea>=2) dw -= 2;                      // 开海市——寇转为商
  if(fo<35) dw += 2;                            // 外夷冷，海舶绝
  if(fo>=55) dw -= 1;
  if(coastUnrest>=60) dw += 2;                  // 沿海多故，亡命入海
  if(coastUnrest<35) dw -= 1;
  if(shui>=2.5) dw -= 2;                        // 舟师既振，海上有备
  else if(shui<0.8) dw += 1;
  if(typeof hasTech==='function' && hasTech('shuishi')) dw -= 1;   // 水师复振
  sm.wokou = Math.max(0, Math.min(100, (sm.wokou===undefined?15:sm.wokou)+dw));

  /* 倭患入犯 */
  if(sm.wokou>=60 && Math.random()<(hard?0.3:0.2)){
    const tgt = COAST.filter(n=>{ const d=S.provinces&&S.provinces[n]; return d&&!d._dominion&&!d.occupied&&!d.lostTo&&!d.daxi; });
    if(tgt.length){
      const n = tgt[Math.floor(Math.random()*tgt.length)];
      const d = S.provinces[n];
      const garr = (S.forces&&S.forces.ming||[]).filter(u=>u.prov===n).reduce((a,u)=>a+(u.men||0),0);
      if(garr>=1.5){
        sm.wokou = Math.max(0, sm.wokou-4);
        S.army = Math.min(100,(S.army||50)+1);
        report.push('倭奴窥【'+n+'】海，守军邀击于洋面，斩其首数十，余众遁去——海防得人，此其效也。（倭患-4、军心+1）');
        S.log.push(n+'守军却倭');
      } else {
        d.unrest = Math.min(95,(d.unrest||30)+5);
        S.grain = Math.max(0, +(S.grain-3).toFixed(1));
        S.people = Math.max(0,(S.people||50)-1);
        report.push('<span class="warn">倭奴数十艘突入【'+n+'】海，登岸焚掠，渔民扶老携幼入城——'+n+'动乱+5、粮-3万石。海无坚城，寇来如入无人之境：宜复水师、固海防。</span>');
        S.log.push('倭犯'+n);
      }
    }
  }
  /* 大入犯（一年至多一回） */
  if(sm.wokou>=85 && (S.flags._wokouBigQ||0)<qk-4){
    S.flags._wokouBigQ = qk;
    memorial({tag:'⚡ 海疆八百里加急', title:'倭寇大入犯',
      body:`<div class="report">倭船连樯蔽海，犯我东南——${hard?'锋锐甚于往岁，':''}登岸劫掠，直逼城下。沿海抚按飞章告急：「倭患十余年未之有也！」<br><br>昔者嘉靖倭乱，赖俞、戚诸将荡平——今日之事，陛下何以应之？</div>`,
      choices:[
        {t:'命水师出海进剿', hint:'水军≥1.5万方可——胜则倭患-25、军心+3；不足则败，海疆糜烂', fn:()=>{
          if(shui<1.5){ tip('水军不足一万五千——出海浪战，徒资寇粮。先募舟师。'); return; }
          sm.wokou=Math.max(0,sm.wokou-25);
          S.army=Math.min(100,(S.army||50)+3);
          S.log.push('水师出海剿倭，大捷');
          tip('舟师出海，焚其大舰三——倭奴胆落，浮尸蔽海。自此海波不扬者数年。（倭患-25、军心+3）', 4600);
          clamp(); save(); closeModal(); checkStory(); }},
        {t:'严守海岸，坚壁清野', hint:'国库-6（修寨募丁）· 倭患-10——稳当之策，然寇患不绝', fn:()=>{
          if((S.treasury||0)<6){ tip('国库不足六万。'); return; }
          S.treasury-=6; sm.wokou=Math.max(0,sm.wokou-10);
          S.log.push('严守海岸却倭');
          tip('沿海增修墩台、编练乡兵——倭奴掠无所获，旬日自去。然海波暂平，根株未除。（倭患-10）', 4200);
          clamp(); save(); closeModal(); checkStory(); }},
        {t:'诏开海市，化寇为商', hint:'须开海（市舶既通）——倭患-20、外夷+3；未开海则此策无从谈', fn:()=>{
          if((S.seaOpen||1)<2){ tip('海禁未开——商舶不通，寇无可化之路。先赴【新政】推行市舶。'); return; }
          sm.wokou=Math.max(0,sm.wokou-20);
          S.foreign=Math.min(100,(S.foreign||30)+3);
          S.log.push('开海市化倭为商');
          tip('海市既开，昔日之寇解剑跪市口，以硫磺易瓷器——「市通则寇转为商」，古人诚不我欺。（倭患-20、外夷+3）', 4600);
          clamp(); save(); closeModal(); checkStory(); }},
      ]});
  }

  /* ---------- 一、红毛窥海（台湾未复） ---------- */
  if(!_taiwanOurs() && !S.nmMode){
    /* 掠海：水师薄则闽粤受损 */
    if(Math.random()<(hard?0.22:0.14)){
      if(shui>=2){
        S.army=Math.min(100,(S.army||50)+1);
        report.push('红毛夹板船窥澎湖，水师出战——夷炮虽利，不敢近岸，扬帆远遁。海上有备，红毛亦知畏。（军心+1）');
      } else {
        const n = Math.random()<0.6?'福建':'广东';
        const d = S.provinces && S.provinces[n];
        if(d && !d._dominion){ d.unrest=Math.min(95,(d.unrest||30)+3); }
        if(sea>=2) S.treasury=Math.max(0,S.treasury-2);
        report.push('<span class="warn">红毛夷舶游弋【'+n+'】洋面，截我商艘、窥我汛地'+(sea>=2?'——商舶胆落，市舶之课大减（国库-2）':'')+'。大员之夷不驱，海疆终无宁日。</span>');
      }
    }
    /* 求市：开海且外夷亲，则遣使上门（两年至多一回） */
    if(sea>=2 && fo>=45 && (S.flags._helAskQ||0)<qk-8 && Math.random()<0.25){
      S.flags._helAskQ = qk;
      memorial({tag:'市舶 · 红毛来使', title:'红毛酋遣使求市',
        body:`<div class="report">红毛夷馆遣使至，献自鸣钟、千里镜，词极恭顺——乞许其商舶入港互市，岁愿纳税十万。<br><br>廷臣有争：或曰「夷舶入市，利归太仓」；或曰「红毛据我大员，筑城而不奉正朔——许其市，是认其据台也！」</div>`,
        choices:[
          {t:'许其互市', hint:'每季市舶+银3 · 外夷+4——然其据台益固（后日驱夷之战愈难）', fn:()=>{
            S.flags.helMarket=1;
            S.foreign=Math.min(100,(S.foreign||30)+4);
            S.log.push('许红毛互市');
            tip('红毛商舶自此入港——白银滚滚入太仓，然使者临走那句「大员商馆照常营业」，听着总不是滋味。（市舶季利+3、外夷+4）', 4600);
            clamp(); save(); closeModal(); checkStory(); }},
          {t:'正色拒之：大员乃明土', hint:'外夷-3 · 皇威+2——其恼羞，掠海或甚', fn:()=>{
            S.foreign=Math.max(0,(S.foreign||30)-3);
            S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+2);
            S.flags.helAngry=1;
            S.log.push('却红毛求市');
            tip('「大员乃我大明之地，尔筑城其上，尚敢言市？」——使者怫然去。朝野闻之，皆称天子正气。（皇威+2、外夷-3——恐其纵舶泄愤，海防宜备。）', 4600);
            clamp(); save(); closeModal(); checkStory(); }},
        ]});
    }
    /* 许市之利与据台之固 */
    if(S.flags.helMarket){ const _v=3; S.treasury+=_v; }
    /* 拒市之怒：掠海概率暗增（以 wokou 杂寇之外，红毛自纵） */
    if(S.flags.helAngry && Math.random()<0.12){
      const d=S.provinces['福建']; if(d&&!d._dominion){ d.unrest=Math.min(95,(d.unrest||30)+3); }
      report.push('<span class="warn">红毛衔被拒之恨，纵舶掠【福建】海——焚我渔船，掳我渔民。拒市易，制夷难：不驱大员之夷，此患终不止。</span>');
    }
  }
};
})();
