/* ================= v186 主菜 · 敌方活人化（zei.js） =================
   学反叛公司：所有敌方有活人感、有随机感、每局不一样。
   一、流寇心智档案 S.zeiMind：渠帅性格三轴（凶悍/狡黠/志量）+ 记仇账 grudge + 欲望四阶段；
      雪球循环 生→扰→据→蔓→强（老营封顶按难度）；韧性五律：击溃≠消灭（蛰伏复聚）/
      旗号不灭（新酋登坛）/治本弭平（献俘太庙）/智能规避（敌进我退）/两线联动（后金入塞则寇炽）。
   二、后金智能 S.qingMind：皇太极看破绽入塞（虚镇/主力在野/太仓空/京营薄/漕粮竭），
      你强他递国书求和（缓兵厉马），你弱他连年来；历史大入之年烈度加倍（warzone 已有，此处调战略层 enemyRate）。
   三、蒙古墙头草 S.mgLean：金强附金（引虏入塞+索赏）、明强附明（献马为障）。
   四、他国记仇 S.foreignMind：被伐而未服者，岁发国书——嘴贱或阳奉，视其受创深浅。
   文案三账：嘴贱账（血压）/夸功账（爽感）/记忆账（记仇）——每格 4~6 条轮换，白话古风。
   挂载：endSeason 调 zeiTick（warzoneTick 之后）；doPingpan 剿败大股调 zeiOnRout。 */
(function(){
'use strict';
const G = typeof window!=='undefined' ? window : globalThis;
const qk = ()=> (S.year||1627)*10+(S.quarter||1);
const _reb = n=> S.forces && S.forces.rebels && S.forces.rebels[n];
const _localMen = n=> ((S.forces&&S.forces.ming)||[]).filter(m=>m.prov===n).reduce((a,m)=>a+(m.men||0),0);

/* ---------- 难度三档参数（v190 全面上调：玩家普遍反映太简单——流寇须旋灭旋起、愈剿愈悍） ---------- */
function _DP(){
  const d = S.diff||'normal';
  if(d==='easy') return {soilT:82, campMax:2, mockK:0.5, growK:0.85, breachK:0.75, name:'太平'};
  if(d==='hard') return {soilT:60, campMax:3, mockK:1.45, growK:1.65, breachK:1.6, name:'日月将沉'};
  if(d==='iron') return {soilT:52, campMax:3, mockK:1.8, growK:1.9, breachK:1.85, name:'铁案'};
  return {soilT:72, campMax:2, mockK:1, growK:1.2, breachK:1.1, name:'中兴'};
}
/* ---------- 渠帅池：旗号+性格（每局随机，历史只定区间不定剧本） ---------- */
const CHIEFS = [
  {name:'高迎祥', title:'闯王'}, {name:'李自成', title:'闯将'}, {name:'张献忠', title:'八大王'},
  {name:'罗汝才', title:'曹操'}, {name:'马守应', title:'老回回'}, {name:'贺一龙', title:'革里眼'},
  {name:'王嘉胤', title:'紫金梁'}, {name:'王大梁', title:'大梁王'}, {name:'蝎子块', title:''},   // v232：其名即绰号，史失本名——绰号栏留空，免「蝎子块蝎子块」叠字
];
/* v213 诨号生成器：史册渠魁与旧诨号俱诛之后，余党另立旗号——
   前缀×后缀组合数百，一世之内绝不重名（用过的入 S.flags.usedRebNames），
   死者之名入 deadRebels 者更不还魂。玩家长评「同一叛逆砍了又现十数次」之修。 */
const ALIAS_PRE = ['混天','塌天','扫地','满天','过江','入云','出山','撞塌','九条','一盏灯','黑云','白袍','铁脚','飞天','卷地','震山','翻江','立地','穿山','白日','隔沟','托天','摇天','滚地','钻山','镇山','顺水','独行','拦马','夺魂'];
const ALIAS_SUF = ['龙','虎','豹','猴','狼','雕','星','王','蛟','鹞','彪','罴','虬','太岁','金刚','夜叉','罗刹','阎君','先锋','大王'];
G.rebAliasName = function(){
  S.flags = S.flags||{}; S.flags.usedRebNames = S.flags.usedRebNames||{};
  const used = S.flags.usedRebNames, dead = S.flags.deadRebels||{};
  for(let i=0;i<200;i++){
    const nm = ALIAS_PRE[Math.floor(Math.random()*ALIAS_PRE.length)] + ALIAS_SUF[Math.floor(Math.random()*ALIAS_SUF.length)];
    if(!used[nm] && !dead[nm]){ used[nm]=1; return nm; }
  }
  return '余党'+Math.floor(Math.random()*9000+1000);   // 组合俱竭之兜底（实际上一世用不完）
};
function _newChief(deadMap){
  const pool = CHIEFS.filter(c=>!(deadMap&&deadMap[c.name]));
  let c;
  if(pool.length){ c = pool[Math.floor(Math.random()*pool.length)]; }
  else {
    const alias0 = ['塌天猴','混世王','扫地王','满天星','不沾泥','撞塌天','一字王','紫金梁']
      .filter(nm=>!(deadMap&&deadMap[nm]) && !((S.flags||{}).usedRebNames||{})[nm]);
    c = alias0.length ? {name:alias0[Math.floor(Math.random()*alias0.length)], title:'新魁'}
      : {name:G.rebAliasName(), title:'新魁'};
    if(S.flags){ S.flags.usedRebNames = S.flags.usedRebNames||{}; S.flags.usedRebNames[c.name]=1; }
  }
  return { name:c.name, title:c.title,
    fer:1+Math.floor(Math.random()*5), cun:1+Math.floor(Math.random()*5), amb:1+Math.floor(Math.random()*5),
    ab:55+Math.floor(Math.random()*30) };
}
/* v240 贼之气数：流寇非韭菜——玩家「斩了又起、终无弭平之期」之诉。
   斩渠魁−1、捣老营−2、捣大顺老营−3；气数尽则：贼不复结营、不复蔓生、不建国号、新酋不登坛，
   蛰伏残部复聚迟缓，弭平之判只看大股与活营——终局可致。 */
function _qiMax(){ const d=S.diff||'normal'; return d==='easy'?8:d==='hard'?12:d==='iron'?14:10; }
function _zeiInit(){
  if(S.zeiMind) return;
  S.zeiMind = { chief:_newChief(S.flags&&S.flags.deadRebels), grudge:{shaJiang:0, fuErJiao:0, fangGuo:0},
    desire:1, camps:[], dormant:[], mocked:{}, dynasty:0, calmQ:0, pacified:0, qi:_qiMax() };
}
/* 扣气数：silent 时自唤「气数已尽」之奏（并入他奏者用静默）。返回是否恰于此击气数方尽 */
G._zeiQiLoss = function(n, why, silent){
  try{
    _zeiInit(); const z = S.zeiMind;
    if(z.qi===undefined) z.qi = _qiMax();
    if(z.qi<=0) return false;
    z.qi = Math.max(0, z.qi-(n||1));
    if(z.qi>0){ S.log.push('贼气数损至 '+z.qi+(why?('（'+why+'）'):'')); return false; }
    if(z._qiGone) return false;
    z._qiGone = 1;
    const hadDyn = z.dynasty; z.dynasty = 0;
    S.authority = Math.min(100,(S.authority===undefined?65:S.authority)+5);
    S.log.push('贼势气数已尽'+(why?('（'+why+'）'):''));
    if(!silent){
      memorial({tag:'贼情 · 天机', title:'贼势气数已尽',
        body:`<div class="report">谶纬之士言：流贼气数，系于渠魁之旗、老营之巢。今渠魁屡诛、老营尽拔——<b>贼之气数，尽矣！</b><br><br>塘报纷至：余党闻之胆裂，不复推新渠登坛，化整为零、散入山林；${hadDyn?'伪号瓦解，「均田免赋」之檄没人再信；':''}残部虽或潜伏，复聚迟缓，再无结营蔓生之能。<br><br>自此荡平可期——乘胜搜剿残部、赈抚灾荒，则弭平献俘之日不远。<br><br>皇威+5——天意人心，皆归朝廷。</div>`,
        choices:[{t:'乘胜廓清 · 诏诸军搜剿', fn:()=>{ closeModal(); clamp(); save(); showMain(); }}]});
    }
    return true;
  }catch(e){ console.error('zeiQiLoss', e); return false; }
};

/* ---------- 嘴贱账文案库（每格 4~6 条，按性格微调味） ---------- */
const MOCK = {
  camp:[ // 结老营
    '官军老爷们又来送粮了？弟兄们，锅支起来——朝廷的米，养咱的人！',
    '这山寨好啊，进可攻退可守。朱家的江山，咱先借一角住住。',
    '告诉你们皇上：咱在这扎下了。有本事，叫他来剿——来一回，咱肥一回！',
    '饥民日日来投，拦都拦不住。崇祯小儿，你加一两饷，咱多一千兵！',
    '传下去：附近几个县，都是咱的粮仓。官兵敢来，叫他有来无回。'],
  regroup:[ // 蛰伏复聚
    '官军走了？哈哈哈哈——弟兄们，从山里出来，接着干！',
    '想剿灭咱？春风吹又生！咱的人藏在村村寨寨，你剿得完吗？',
    '躲了这阵风头，咱又是一条好汉。官兵的粮饷，白烧了吧？',
    '他剿他的，咱躲咱的。他兵一撤，这地方还是咱的天下。',
    '卷土重来未可知！告诉弟兄们：官军累了，该咱出来了。'],
  routWin:[ // 击溃官军
    '就这？就这？官军也配叫兵？回去告诉你们皇上：龙椅坐着硌屁股不？',
    '官兵的铠甲不错，扒下来弟兄们分了吧——多谢朝廷赏军械！',
    '又打跑一路！官军老爷跑得比兔子还快，哈哈哈哈哈！',
    '杀了咱几个弟兄，赔了他几百条命——这买卖，值！',
    '官军越剿，咱越壮。他们送来的不只是粮，还有兵——降卒都说咱这管饱！'],
  taxHike:[ // 加派三饷
    '加！可劲加！你加一两饷，咱多一千兵——谢皇上赏的兵源！',
    '辽饷剿饷练饷，好得很哪！老百姓活不下去，只能来投咱——崇祯真是咱的大恩人。',
    '朝廷替咱征兵呢！加派一到，咱营里又多了几百条好汉。',
    '收吧收吧，把最后一口粮都收走——饥民没饭吃，咱管饭！',
    '这诏书一下，咱又得扩营了。朱由检啊朱由检，你到底是哪头的？'],
  dynasty:[ // 建国号
    '奉天倡义大元帅在此！北京城的崇祯小儿，洗干净脖子等着！',
    '从今天起，咱也是朝廷了！大顺永昌——朱家的气数，到头了！',
    '十八子主神器，谶语都应验了！天命在咱，不在朱家！',
    '传檄天下：均田免赋！开城门，迎闯王——闯王来了不纳粮！'],
  askFu:[ // 招抚要价
    '抚？好啊。先送三十万两安家费来——咱弟兄们也不是不讲理的人。',
    '想招安？封咱个总兵当当，再拨十万两饷——不然免谈。',
    '招抚可以，诚意呢？钱粮先来，朝廷的诚意咱得掂量掂量。',
    '上回招抚的弟兄，坟头草都三尺高了——这次，得加钱！'],
  qingArrogant:[ // 后金倨傲国书
    '大金皇帝致书南朝：尔疆尔界，皆我先世之故土——识时务者，当早定和局。',
    '南朝君臣，文恬武嬉——朕以十万之众临江，尔等尚自党争不休，可笑可叹。',
    '朕闻南朝皇帝宵衣旰食——可惜啊，勤政救不了烂摊子。不如早递降表，免生民涂炭。',
    '尔国流贼遍地、太仓空虚，尚敢称兵？朕之师一出，尔九边如纸糊耳。'],
  qingPeace:[ // 后金求和（缓兵）
    '大金皇帝遣使致书：兵凶战危，两国民生皆苦——愿与南朝罢兵言和，互市于边。',
    '朕无意南侵久矣。若南朝肯开马市、岁输币帛，朕当约束诸部，秋毫无犯。',
    '和则两利，战则两伤。南朝宜深思之——朕之耐心，亦非无限。'],
  mgAsk:[ // 蒙古索赏
    '大汗有令：今岁市赏当加倍——不然，俺答之孙的刀，可不认什么九边。',
    '草原的雪大，部众缺粮。南朝若念旧好，赏赉从厚；若不然……长城也没多高。',
    '市赏几时到？部里的娃子们等米下锅——再等，可别怪马队自己去取。'],
  mgToJin:[ // 蒙古附金告警
    '林丹汗已受大金封号——察哈尔的马队，往后给建州人带路了。',
    '草原上的人说：明朝的赏，不如大金的刀。诸部已有多半，附了建虏。',
    '朵颜诸部引虏骑由喜峰口入——这条道，本是他们带的路！'],
  mgToMing:[ // 蒙古附明
    '察哈尔诸部献马称臣：天朝赏赉既厚，俺等愿为陛下守此北门。',
    '大汗遣使献良马千匹：建虏屡遣人诱降，皆被俺答之孙斩使以谢——草原记得天朝的好。'],
};
function _mock(kind){
  const arr = MOCK[kind]||[]; if(!arr.length) return '';
  const z = S.zeiMind; const key = kind+'@'+Math.floor(qk()/2);
  if(z && z.mocked[key]) return '';
  if(z) z.mocked[key] = 1;
  return arr[Math.floor(Math.random()*arr.length)];
}

/* ---------- 生贼土壤（全接现有数值） ---------- */
function _soil(n){
  const dd = (S.provinces||{})[n]; if(!dd || dd.lostTo || dd._dominion) return 0;
  let s = (dd.unrest||30)*0.9 + (dd.disaster?(dd.disasterLv==='严重'?26:dd.disasterLv==='中等'?20:12):0) + ((dd.disasterYrs||0)>=1?8:0) + ((S.taxRate||2)>=3?((S.taxRate||2)-2)*8:0);   // v191：重灾连旱，生贼尤速——没有天灾，哪来的农民军
  s -= ((dd.morale||50)-50)*0.4;
  if(dd.governor && (dd.governor.ability||50)>=70) s -= 8;
  if(_localMen(n)>=2) s -= 10;
  return Math.round(s);
}

/* ---------- 主循环 ---------- */
G.zeiTick = function(report){
  if(!S || S.dead || S.nmMode) return;
  try{ _zeiInit(); }catch(e){ return; }
  const z = S.zeiMind, DP = _DP(), cur = qk();
  z.camps = z.camps||[]; z.dormant = z.dormant||[];
  if(z.qi===undefined) z.qi = _qiMax();   // v240：旧档懒补气数
  const kouRim = ['陕西','山西','河南','四川','湖广'];

  /* 欲望演进：无营求财求活，有营求名，建国问鼎 */
  z.desire = z.dynasty?4 : z.camps.length?3 : (Object.values((S.forces&&S.forces.rebels)||{}).some(r=>(r.men||0)>=2)?2:1);

  /* 一、据：盘踞同省三季（men≥1.5）→ 结老营 */
  kouRim.forEach(n=>{
    const rb = _reb(n); if(!rb) return;
    if((rb.men||0)>=1.5) rb._hold=(rb._hold||0)+1; else rb._hold=0;
    if((rb._hold||0)>=3 && (z.qi===undefined||z.qi>0) && z.camps.length<DP.campMax && !z.camps.find(c=>c.prov===n)){   // v240：气数尽则不复结营
      z.camps.push({prov:n, since:cur, str:1});
      rb.men = +(rb.men + 0.5*DP.growK).toFixed(2);
      if(G._wzFlipFu) G._wzFlipFu(n, 'lost', 1, report);
      report.push('<span class="warn">'+n+'贼盘踞既久，竟结<b>老营</b>——'+(z.chief.title||'')+z.chief.name+'立寨屯粮，裹挟日众！不捣其巢，终成燎原。</span>');
      const m = _mock('camp'); if(m) report.push('<span class="texi">贼酋 '+z.chief.name+' 扬言：<i>「'+m+'」</i></span>');
      S.log.push(n+'贼结老营');
    }
  });
  /* 二、蔓：老营满两季，向外分股 */
  z.camps.forEach(c=>{
    if(c.dead) return;
    if((z.qi===undefined||z.qi>0) && cur-c.since>=2 && Math.random()<0.38*DP.growK){   // v190：老营蔓生提速——不捣其巢，流毒四蔓；v240：气数尽则不蔓
      const adj = (PROV_ADJ[c.prov]||[]).filter(p=>kouRim.includes(p)&&S.provinces[p]&&!S.provinces[p].lostTo);
      if(adj.length){
        const tgt = adj[Math.floor(Math.random()*adj.length)];
        const add = +(0.4+Math.random()*0.4).toFixed(2);
        S.forces.rebels = S.forces.rebels||{};
        const r0 = _reb(c.prov);
        S.forces.rebels[tgt] = S.forces.rebels[tgt]||{name:tgt+'流寇', leader:z.chief.name, men:0, supply:45, support:40, note:'自'+c.prov+'老营分出之流贼——裹挟饥民，其势方张。'};
        S.forces.rebels[tgt].men = +(S.forces.rebels[tgt].men+add).toFixed(2);
        if(r0) r0.men = Math.max(0.5, +(r0.men-add*0.5).toFixed(2));
        const dd2 = S.provinces[tgt]; if(dd2) dd2.unrest=Math.min(95,(dd2.unrest||30)+4);
        report.push('<span class="warn">'+c.prov+'老营分出贼股，窜入【'+tgt+'】——老营不捣，流毒四蔓！</span>');
        S.log.push('老营分股入'+tgt);
      }
    }
    /* 老营盘踞愈久愈强（封顶+0.3/季，至 str 4） */
    if(cur-c.since>=2 && (c.str||1)<4 && Math.random()<0.4){ c.str=+((c.str||1)+0.5).toFixed(1); }
    /* v241：野贼虽散、老营巍然——点名指路（玩家「平叛打没了叛军，老营还在，找不到怎么打」之诉，在案） */
    const _rbC = _reb(c.prov);
    if((!_rbC || (_rbC.men||0)<0.5) && !c._quiet){ c._quiet=1; report.push('<span class="warn">'+c.prov+'在野贼众虽散，<b>老营</b>巍然尚在——点开该省【平叛】，内有【攻毁老营】：本省驻军≥2万即可兴师捣巢，寨势连破则毁。巢不拔，贼终将复聚。</span>'); }
    if(_rbC && (_rbC.men||0)>=0.5) c._quiet = 0;
  });
  /* 三、强：老营合计 str≥4 或失陷府≥6 → 建国号（一次） */
  const lostFuN = Object.keys(S.fuOwn||{}).filter(f=>S.fuOwn[f]==='lost'||S.fuOwn[f]==='daxi').length;
  const strSum = z.camps.reduce((a,c)=>a+(c.str||1),0);
  if(!z.dynasty && (z.qi===undefined||z.qi>0) && (strSum>=4 || lostFuN>=6) && kouRim.some(n=>{const r=_reb(n); return r&&(r.men||0)>=3;})){   // v240：气数尽则无复建国之能
    z.dynasty = 1;
    report.push('<span class="warn"><b>天崩地裂——'+z.chief.name+'僭建国号，称「奉天倡义大元帅」！</b>传檄均田免赋，饥民影从如云。自此流贼非复草寇，乃与朝廷争天下之势！</span>');
    report.push('<span class="texi">伪诏传遍数省：<i>「'+(_mock('dynasty')||'闯王来了不纳粮！')+'」</i></span>');
    S.log.push('流寇建国号');
    S.authority = Math.max(0,(S.authority===undefined?65:S.authority)-3);
  }
  /* 建国后攻城更烈：失土概率暗增（接 8555 既有失土逻辑，以敌情系数体现） */
  /* 四、蛰伏复聚：残部藏于深山，兵撤则复聚（v240：气数尽则复聚迟缓、声势难成） */
  const _qiDead = (z.qi!==undefined && z.qi<=0);
  z.dormant = z.dormant.filter(dm=>{
    const dd = (S.provinces||{})[dm.prov]; if(!dd) return false;
    const garrison = _localMen(dm.prov);
    if(garrison>=3) return true;                       // 大军驻着，蛰伏不动
    dm.men = +(dm.men + 0.18*DP.growK*(_qiDead?0.4:1)).toFixed(2);   // v190：残部复聚提速——溃而不灭，春风吹又生
    if(dm.men>=(_qiDead?1.5:1) && garrison<1.5){
      S.forces.rebels = S.forces.rebels||{};
      const rb = _reb(dm.prov) || (S.forces.rebels[dm.prov]={name:dm.prov+'流寇', leader:z.chief.name, men:0, supply:45, support:45, note:'蛰伏深山之残部——官兵一撤，死灰复燃。'});
      rb.men = +(rb.men + dm.men).toFixed(2);
      dd.unrest = Math.min(95,(dd.unrest||30)+5);
      report.push('<span class="warn">'+dm.prov+'溃贼死灰复燃——蛰伏残部 '+dm.men.toFixed(1)+' 万复聚成军！击溃而不捣老营、不治灾荒，贼终不灭。</span>');
      const m = _mock('regroup'); if(m) report.push('<span class="texi">贼酋扬言：<i>「'+m+'」</i></span>');
      S.log.push(dm.prov+'溃贼复聚');
      return false;
    }
    return true;
  });
  /* 五、智能规避：大军压境则散入邻省蛰伏（敌进我退，拖垮军费） */
  kouRim.forEach(n=>{
    const rb = _reb(n); if(!rb || (rb.men||0)<1.5) return;
    if(_localMen(n)>=3 && Math.random()<0.35){
      const flee = +(rb.men*0.4).toFixed(2);
      rb.men = +(rb.men-flee).toFixed(2);
      z.dormant.push({prov:n, men:+(flee*0.5).toFixed(2)});
      const adj = (PROV_ADJ[n]||[]).filter(p=>S.provinces[p]&&!S.provinces[p].lostTo);
      if(adj.length){
        const tgt = adj[Math.floor(Math.random()*adj.length)];
        S.forces.rebels[tgt] = S.forces.rebels[tgt]||{name:tgt+'流寇', leader:z.chief.name, men:0, supply:45, support:40, note:'避官军兵锋，自'+n+'转掠而来。'};
        S.forces.rebels[tgt].men = +(S.forces.rebels[tgt].men + flee*0.5).toFixed(2);
      }
      report.push('塘报：'+n+'贼闻大军云集，避我兵锋，散入山林邻疆——敌进我退，官军驻剿空糜粮饷。非多路合围、捣其老营，不能竟功。');
      S.log.push(n+'贼避锋流窜');
    }
  });
  /* 六、两线联动：后金入塞之岁，中原空虚，寇炽 */
  const qAlive = S.forces && S.forces.qing && (S.forces.qing.men||0)>=3 && !(S.flags&&S.flags.jianzhouFallen);
  if(qAlive && (S.enemyRate||0.5)>=0.75 && Math.random()<0.3*DP.growK){
    const big = kouRim.filter(n=>{const r=_reb(n); return r&&(r.men||0)>0.5;});
    if(big.length){
      const n = big[Math.floor(Math.random()*big.length)];
      _reb(n).men = +(_reb(n).men + 0.3).toFixed(2);
      report.push('<span class="warn">虏警频传，九边请饷告急——中原剿饷东移，'+n+'贼乘隙裹挟，势复炽！两线受敌，陛下须擘画先后。</span>');
    }
  }
  /* 七、加派嘴贱：三饷加派则贼笑纳兵源 */
  if((S.taxRate||2)>=3 && z._lastTax!==undefined && z._lastTax<3){
    const m = _mock('taxHike'); if(m) report.push('<span class="texi">加派之诏方下，贼酋 '+z.chief.name+' 闻之拊掌：<i>「'+m+'」</i></span>');
  }
  z._lastTax = S.taxRate||2;
  /* 八、弭平判定：无大股、无老营、无蛰伏，土壤连安六季 → 献俘太庙
     v240：气数既尽则不问蛰伏与土壤——无大股、无活营即是廓清（玩家「斩了又起、终无弭平之期」之诉） */
  const anyBig = Object.values((S.forces&&S.forces.rebels)||{}).some(r=>(r.men||0)>=0.5);
  const soilMax = Math.max.apply(null, kouRim.map(_soil).concat([0]));
  const _noCamp = !z.camps.filter(c=>!c.dead).length;
  if(!anyBig && _noCamp && (_qiDead || (!z.dormant.length && soilMax<DP.soilT-10))){
    z.calmQ = (z.calmQ||0)+1;
  } else z.calmQ = 0;
  if((z.calmQ||0)>=6 && !z.pacified){
    z.pacified = 1;
    S.authority = Math.min(100,(S.authority===undefined?65:S.authority)+8);
    S.army = Math.min(100,(S.army||50)+5);
    S.people = Math.min(100,(S.people||50)+4);
    S.stats = S.stats||{}; S.stats.zeiPacified = 1;
    memorial({tag:'盛典', title:'献俘太庙 · 流寇弭平',
      body:`<div class="report">十七年来，秦豫楚蜀赤地千里，今一旦廓清——<b>流寇弭平，天下无贼！</b><br><br>太常奏请：献俘太庙，告列祖列宗之灵。陛下亲捧玉帛，太庙钟鼓齐鸣——<i>「陛下之功，光于二祖列宗！十七年宵衣旰食，今日始告成功！」</i><br><br>史官秉笔：是岁，四海无烽燧之警，田里无析骸之炊。舆图之上，昔年贼薮诸府，皆标<b style="color:#b8862a">金色</b>以志圣武。<br><br>皇威+8 · 军心+5 · 民心+4——此万世之功也。</div>`,
      choices:[{t:'告庙毕 · 大赦天下', hint:'动乱诸省皆安——此功当铭于太学之碑', fn:()=>{
        Object.values(S.provinces||{}).forEach(dd=>{ if(dd&&!dd._dominion) dd.unrest=Math.max(8,(dd.unrest||30)-10); });
        tip('大赦诏下，天下欢欣——流寇之患，自此绝于陛下之世！', 4800);
        closeModal(); clamp(); save(); showMain();
      }}]});
    S.log.push('流寇弭平·献俘太庙');
    if(typeof sgUnlock==='function') sgUnlock('sg_miping');
  }

  /* ============ 后金智能（皇太极节奏） ============ */
  try{
    if(qAlive){
      S.qingMind = S.qingMind||{persona:Math.random()<0.5?'隐忍':'骄狂', stance:'战', peaceTill:0};
      const qm = S.qingMind, q = S.forces.qing;
      /* 破绽评估：虚镇 + 主力在野 + 太仓空 + 京营薄 + 漕粮竭 + 内地多乱 */
      let breach = 0;
      if(typeof FRONTIER_TOWNS!=='undefined'){
        breach += FRONTIER_TOWNS.filter(tw=>{
          if(tw.needLiao && !(S.flags&&S.flags.liaoRetaken)) return false;
          const g=(S.garrisons||{})[tw.id]||{}; const zb=g.zb&&(S.officials||[]).find(o=>o.id===g.zb);
          return !(zb&&!zb.dead);
        }).reduce((a,tw)=>{   // 镇无总兵而兵备道在任——文臣坐镇，虏窥其虚减半（v187 兵备道）
          const g=(S.garrisons||{})[tw.id]||{}; const bd=g.bd&&(S.officials||[]).find(o=>o.id===g.bd);
          return a + ((bd&&!bd.dead&&!bd.jailed)?0.5:1);
        },0);
      }
      if((S.expedition&&S.expedition.tid)||(S.expedition2&&S.expedition2.tid)) breach += 3;      // 主力远征在野
      if((S.treasury||0)<60) breach += 2;
      const jy = (S.forces.ming||[]).find(m=>m.id==='jingying');
      if(!jy || (jy.men||0)<2) breach += 1.5;
      if((S.grain||0)<80) breach += 1;
      const chaos = Object.values(S.provinces||{}).filter(d=>d&&!d._dominion&&(d.unrest||0)>=65).length;
      if(chaos>=3) breach += 1;
      /* 和战转换：破绽小则递国书求和（缓兵厉马）；破绽大则磨刀 */
      if(qm.stance==='和'){
        if(qk() >= (qm.peaceTill||0)){ qm.stance='战'; report.push('<span class="texi">边报：建虏焚毁和市——厉兵秣马既久，终露獠牙。所谓和议，不过缓兵之计！</span>'); qm.stance='战'; }
        else q.men = Math.min((G._qingCap?G._qingCap():30), +(q.men+0.3).toFixed(1));   // 和期厉兵秣马
      } else {
        /* v188⑥ 戰时亦缮甲休兵：八旗渐长，随年而强——皇太极非久居人下者（玩家：后金数值偏低，不够打）
           v190：缮甲提速——其治军严整，岁月蹉跎则益不可制 */
        q.men = Math.min((G._qingCap?G._qingCap():30), +(q.men + 0.16*DP.growK).toFixed(1));
      }
      if(qm.stance!=='和' && breach<=2.5 && (q.men||0)>=10 && (S.year||1627)>=1630 && !S.flags.qingPeace && (z._qhCd||0)<cur && Math.random()<0.18){
        z._qhCd = cur;
        const line = _mock('qingPeace')||'愿与南朝罢兵言和。';
        memorial({tag:'边报 · 国书', title:'皇太极遣使请和',
          body:`<div class="report">建虏遣使赍国书至：<i>「${line}」</i><br><br>廷议汹汹：或曰此缓兵之计，彼厉兵秣马，和期一至必再入塞；或曰边事方殷，许之可纾东顾之忧。陛下圣裁。</div>`,
          choices:[
            {t:'许和 · 边市羁縻', hint:'两季不入塞 · 然虏借机厉兵（其兵+0.3/季）· 文官讥弹', fn:()=>{
              qm.stance='和'; qm.peaceTill=qk()+2;
              S.enemyRate=Math.max(0.05,(S.enemyRate||0.5)-0.25);
              S.wenguan=Math.max(0,(S.wenguan||50)-3);
              tip('和议成，边墙暂安——然探报虏营打造器械不休：此和不过缓兵之计耳。', 4200);
              S.log.push('许后金之和'); clamp(); save(); closeModal(); checkStory(); }},
            {t:'却其使 · 严兵备之', hint:'虏闻之怒（入塞之意+8%）· 军心+2', fn:()=>{
              S.enemyRate=Math.min(0.95,(S.enemyRate||0.5)+0.08);
              S.army=Math.min(100,(S.army||50)+2);
              tip('却其使于会同馆——虏闻之怒，边报恐其秋后大举。', 3800);
              S.log.push('却后金和议'); clamp(); save(); closeModal(); checkStory(); }},
          ]});
      }
      /* 战略层 enemyRate 朝破绽收敛（铁案/困难看破绽更毒） */
      const tgt = Math.max(0.08, Math.min(0.9, 0.2 + breach*0.05*DP.breachK));
      S.enemyRate = +((S.enemyRate||0.5)*0.7 + tgt*0.3).toFixed(3);
      /* 倨傲嘴贱：破绽大且其兵盛，岁致国书辱我 */
      if(breach>=5 && (q.men||0)>=12 && (z._qaCd||0)<cur-4 && Math.random()<0.2*DP.mockK){
        z._qaCd = cur;
        const line = _mock('qingArrogant');
        if(line) report.push('<span class="texi">建虏致书，辞气倨傲：<i>「'+line+'」</i>朝臣闻之，无不愤懑。</span>');
      }
    }
  }catch(e){ console.error('qingMind', e); }

  /* ============ 蒙古墙头草 ============ */
  try{
    const chaharGone = (S.dominions&&S.dominions['察哈尔部']) || (S.flags&&S.flags.chaharDone);
    if(qAlive && !chaharGone && !S.nmMode){
      S.mgLean = S.mgLean===undefined?0:S.mgLean;
      const qStr = (S.forces.qing.men||0)>=14, mingWin = (S.stats&&S.stats.warWin||0)>0;
      if(qStr) S.mgLean = Math.max(-100, S.mgLean-3);
      if(mingWin && Math.random()<0.4) S.mgLean = Math.min(100, S.mgLean+4);
      if(S.qingMind&&S.qingMind.stance==='和') S.mgLean = Math.min(100, S.mgLean+1);
      if(S.mgLean<=-50){
        S.enemyRate = Math.min(0.95,(S.enemyRate||0.5)+0.05);
        if((z._mgCd||0)<cur-3 && Math.random()<0.25){
          z._mgCd = cur;
          if(Math.random()<0.5){
            const line = _mock('mgAsk');
            if(line) report.push('<span class="texi">塞北来使，词色甚倨：<i>「'+line+'」</i>——市赏若迟，恐引虏入寇。</span>');
          } else {
            const line = _mock('mgToJin');
            if(line) report.push('<span class="warn">'+line+'</span>');
          }
        }
      } else if(S.mgLean>=50){
        S.enemyRate = Math.max(0.05,(S.enemyRate||0.5)-0.04);
        if((z._mgCd||0)<cur-3 && Math.random()<0.15){
          z._mgCd = cur;
          const line = _mock('mgToMing');
          if(line){ report.push('<span class="texi">'+line+'</span>'); S.arms.ma = Math.min(40,+((S.arms&&S.arms.ma||0)+0.2).toFixed(1)); }
        }
      }
    }
  }catch(e){ console.error('mgMind', e); }

  /* ============ 他国记仇：伐而未服，岁发国书 ============ */
  try{
    if(!S.nmMode && (S.quarter||1)===4 && typeof WAR_TARGETS!=='undefined'){
      S.foreignMind = S.foreignMind||{};
      const beaten = Object.keys(S.wars||{}).filter(tid=>{
        if(S.dominions && S.dominions[tid]) return false;
        const w = S.wars[tid]; return w && (w.stage||0)>0;
      });
      if(beaten.length && Math.random()<0.3){
        const tid = beaten[Math.floor(Math.random()*beaten.length)];
        const t = WAR_TARGETS.find(x=>x.id===tid); if(t){
          const lines = ['「天朝以兵威加我，小国虽弱，未敢忘也——来日方长，各看手段。」',
            '「败军之辱，举国铭心。十年生聚，十年教训，再会于疆场。」',
            '「大皇帝雄兵既盛，何不再来？敝国枕戈以待久矣。」'];
          report.push('<span class="texi">'+t.name+'国书至，阳为恭顺、辞多骨鲠：<i>'+lines[Math.floor(Math.random()*lines.length)]+'</i>——伐而未服，其怨未解。</span>');
        }
      }
    }
  }catch(e){ console.error('foreignMind', e); }
};

/* ---------- 剿败大股接线：击溃≠消灭 + 旗号不灭（doPingpan 调） ---------- */
G.zeiOnRout = function(prov, before, leader, wiped){
  try{
    _zeiInit();
    const z = S.zeiMind;
    if((before||0)>=1.5){
      z.dormant = z.dormant||[];
      z.dormant.push({prov, men:+Math.max(0.4, before*0.3).toFixed(2)});
    }
    /* 老营所在省受重剿：营寨受损，连破则毁 */
    const camp = (z.camps||[]).find(c=>c.prov===prov && !c.dead);
    if(camp && (before||0)>=1){
      camp.str = +((camp.str||1)-1).toFixed(1);
      if(camp.str<=0){
        camp.dead = 1;
        S.authority = Math.min(100,(S.authority===undefined?65:S.authority)+3);
        const _qiJust = (typeof G._zeiQiLoss==='function') ? G._zeiQiLoss(2, '捣毁'+prov+'老营', true) : false;   // v240：捣巢扣气数（静默，并入大捷之奏）
        memorial({tag:'军务 · 大捷', title:'捣毁老营 · 献俘阙下',
          body:`<div class="report">王师奋击，${prov}贼<b>老营</b>一鼓而破——焚其积聚，拔其栅寨，俘馘数千！邸报号外驰传天下，九边各镇贺表连至。<br><br>皇威+3——然残部星散入山，世道不改，死灰尚可复燃：赈灾安民，方为治本。${_qiJust?'<br><br><b style="color:#b8862a">贼势气数已尽</b>——渠巢俱丧，余党不复结营、不复蔓生，伪号瓦解。乘胜廓清，弭平在望！（皇威再+5）':''}</div>`,
          choices:[{t:'献俘毕 · 诏天下咸知', fn:()=>{ closeModal(); clamp(); save(); showMain(); }}]});
        S.log.push('捣毁'+prov+'老营');
        if(typeof sgUnlock==='function') sgUnlock('sg_laoying');
      }
    }
    /* 旗号不灭：渠魁授首 → 新酋登坛（性格重摇，可能更强）；v240：气数尽则群龙无首，无复登坛者 */
    if(wiped && leader && (S.zeiMind.chief||{}).name===leader){
      S.flags = S.flags||{}; S.flags.deadRebels = S.flags.deadRebels||{};
      S.flags.deadRebels[leader] = S.year;   // v213：易帜之酋同入已诛册——旧名绝不顶名复起
      S.flags.slainChief = {name:leader, prov:prov, yr:S.year};   // v217⑧：饥馑未解之地，两年内新渠继起
      const _qiWasGone = !!z._qiGone;
      const _hadDyn = !!z.dynasty;
      const _qiJust2 = (typeof G._zeiQiLoss==='function') ? G._zeiQiLoss(1, '渠魁'+leader+'授首', true) : false;
      if((z.qi||0)>0){
        const dead = S.flags.deadRebels;
        const nc = _newChief(dead);
        const stronger = nc.ab > (z.chief.ab||60);
        z.chief = nc;
        memorial({tag:'贼情', title:'新酋登坛',
          body:`<div class="report">${leader}虽诛，贼旗不倒——余党推 <b>${nc.title||''}${nc.name}</b> 为新渠，登坛誓众。探报其人${stronger?'<b style="color:#a03a2a">才略更胜前任</b>，恐为劲敌':'威望未立，诸股观望——正宜乘势进剿'}。</div>`,
          choices:[{t:'知道了', fn:()=>{ closeModal(); }}]});
        S.log.push('新酋'+nc.name+'登坛');
      } else if(_qiJust2 || _qiWasGone){
        if(_qiJust2){
          memorial({tag:'贼情 · 天机', title:'渠魁授首 · 贼势气数已尽',
            body:`<div class="report"><b>${leader}</b> 授首，传首九边！余党闻之胆裂——谶纬之士言：渠魁之旗、老营之巢，流贼气数所系；今旗折巢毁，<b>贼之气数，尽矣！</b><br><br>自此贼不复结营、不复蔓生${_hadDyn?'、伪号瓦解':''}，蛰伏残部复聚迟缓，无复推新渠登坛者。乘胜搜剿残部、赈抚灾荒——弭平献俘，指日可待。<br><br>皇威+5——天意人心，皆归朝廷。</div>`,
            choices:[{t:'乘胜廓清 · 诏诸军搜剿', fn:()=>{ closeModal(); clamp(); save(); showMain(); }}]});
        }
        S.log.push('渠魁'+leader+'授首——群龙无首，无复登坛者');
      }
    }
  }catch(e){ console.error('zeiOnRout', e); }
};

/* ---------- v241 攻毁老营：营在省而野无贼，亦可兴师捣巢（玩家「老营一直打不下来」之诉，在案） ---------- */
G.zeiCampAssault = function(prov){
  try{
    if(!S || S.nmMode) return;
    _zeiInit();
    const z = S.zeiMind;
    const camp = (z.camps||[]).find(c=>c.prov===prov && !c.dead);
    if(!camp){ tip('此省已无老营。'); return; }
    const costT=20, costG=14, costE=4;
    if((S.treasury||0)<costT){ tip('国库不足二十万——兴师攻寨，粮饷先行。'); return; }
    if((S.grain||0)<costG){ tip('漕粮不足十四万石。'); return; }
    if((S.energy||0)<costE){ tip('精力不济。'); return; }
    const lm = ((S.forces&&S.forces.ming)||[]).filter(m=>m.prov===prov);
    const localMen = lm.reduce((a,m)=>a+(m.men||0),0);
    if(localMen<2){ tip('攻寨非儿戏——本省驻军须≥2万（现仅 '+localMen.toFixed(1)+' 万）。先【移防】调兵入省，再行捣巢。'); return; }
    S.treasury-=costT; S.grain-=costG; S.energy-=costE;
    /* 折兵：仰攻坚寨，先登者伤亡不免（新军训练有素，折兵减半） */
    let lose = +(0.2 + (camp.str||1)*0.1).toFixed(2);
    lm.forEach(m=>{ if(lose<=0) return; const cut=Math.min(Math.max(0,m.men-0.2), lose); if(cut>0){ m.men=+(m.men-(m.id==='xinjun'?+(cut*0.5).toFixed(2):cut)).toFixed(1); lose=+(lose-cut).toFixed(1); } });
    if(typeof syncTroops==='function') syncTroops();
    /* 胜负系于驻军厚薄与寨势深浅 */
    const winK = localMen/(2+(camp.str||1)*2);
    if(Math.random() < Math.min(0.92, 0.35+winK*0.4)){
      camp.str = +((camp.str||1)-1).toFixed(1);
      if(camp.str<=0){
        camp.dead = 1;
        S.authority = Math.min(100,(S.authority===undefined?65:S.authority)+3);
        const _qiJust = (typeof G._zeiQiLoss==='function') ? G._zeiQiLoss(2, '捣毁'+prov+'老营', true) : false;
        const _capMen = (typeof G.reserveAdd==='function') ? G.reserveAdd('bu', 0.5) : 0;
        memorial({tag:'军务 · 大捷', title:'捣毁老营 · 献俘阙下',
          body:`<div class="report">王师奋击，${prov}贼<b>老营</b>一鼓而破——焚其积聚，拔其栅寨，俘馘数千！邸报号外驰传天下，九边各镇贺表连至。${_capMen>0?'<br><br>俘中精壮 '+_capMen+' 万弃械归命，槛送<b>京师预备营</b>屯训——练成可【拔补】诸军。':''}<br><br>皇威+3——然残部星散入山，世道不改，死灰尚可复燃：赈灾安民，方为治本。${_qiJust?'<br><br><b style="color:#b8862a">贼势气数已尽</b>——渠巢俱丧，余党不复结营、不复蔓生，伪号瓦解。乘胜廓清，弭平在望！（皇威再+5）':''}</div>`,
          choices:[{t:'献俘毕 · 诏天下咸知', fn:()=>{ closeModal(); clamp(); save(); showMain(); }}]});
        S.log.push('捣毁'+prov+'老营');
        if(typeof sgUnlock==='function') sgUnlock('sg_laoying');
      } else {
        tip('攻寨得手——'+prov+'老营栅寨毁过半，寨势大损（余势「'+['','小','固','坚','磐'][Math.min(4,Math.max(1,Math.round(camp.str)))]+'」）。乘胜再攻，连破则毁！', 4200);
        S.log.push('攻'+prov+'老营，寨势受损');
      }
    } else {
      tip('攻寨失利——贼据险死守，仰攻伤亡枕藉，将士且退。增调援军入省，整兵再来。', 4200);
      S.log.push('攻'+prov+'老营失利');
    }
    clamp(); save(); closeModal(); if(typeof selectProvince==='function') selectProvince(prov); else showMain();
  }catch(e){ console.error('zeiCampAssault', e); }
};

/* ---------- 省份面板「盗氛」行（耳目定精度 · v188⑥ 缇骑侦查可立探） ---------- */
G.zeiFenRow = function(n){
  try{
    if(!S || S.nmMode) return '';
    _zeiInit();
    const z = S.zeiMind;
    const rb = _reb(n), soil = _soil(n);
    const camp = (z.camps||[]).find(c=>c.prov===n && !c.dead);
    const dorm = (z.dormant||[]).find(d=>d.prov===n);
    if(!rb && !camp && !dorm && soil < _DP().soilT-15) return '';
    const intel = S.intel===undefined?15:S.intel;
    const scouted = ((z.scouted||{})[n]||0) > qk();
    const eye40 = intel>=40 || scouted, eye50 = intel>=50 || scouted;
    let txt, cls='';
    if(camp){ txt='⚠ 贼结<b>老营</b>于此（盘踞 '+Math.max(1,qk()-camp.since)+' 季 · 寨势 '+['','小','固','坚','磐'][Math.min(4,Math.round(camp.str||1))]+'）——不捣其巢，流毒四蔓'; cls='warn'; }
    else if(rb && (rb.men||0)>=0.5){ txt = eye40 ? ('匪踪：在册贼众约 '+rb.men.toFixed(1)+' 万'+(rb.leader?'，渠魁 '+rb.leader:'')) : '传闻有匪踪——厂卫 '+intel+'/40，耳目不周，虚实未探'; if((rb.men||0)>=2) cls='warn'; }
    else if(dorm){ txt = eye50 ? ('溃贼蛰伏深山约 '+dorm.men.toFixed(1)+' 万——兵撤则复燃，宜速追剿') : '山中有溃贼蛰伏之传闻（厂卫 '+intel+'/50）'; }
    else txt = '盗氛'+(['','渐起','日炽','燎原'][Math.min(3,Math.floor(soil/30))]||'渐起')+'（灾乱相加，民心思乱——宜赈抚以绝盗源）';
    /* 侦查与追剿：耳目不周则遣缇骑；蛰伏可踪则督军追剿 */
    let act = '';
    if(camp){   // v241：老营在——指路攻营（玩家「找不到怎么打老营」之诉，在案）
      act += ' <button type="button" class="btn small danger" style="padding:1px 8px;font-size:12px" onclick="showPingpan(\''+n+'\');event.stopPropagation()" title="兴师捣巢——开平叛弹窗，内有【攻毁老营】：本省驻军≥2万可攻，寨势连破则毁">攻营除根</button>';
    }
    if(!scouted && !eye40 && ((rb&&(rb.men||0)>=0.5)||dorm||camp)){
      act += ' <button type="button" class="btn small ghost" style="padding:1px 8px;font-size:12px" onclick="zeiScout(\''+n+'\');event.stopPropagation()" title="缇骑星夜入境——贼众多寡、老营所在，四季之内尽在掌握">遣缇骑侦查 · 银4·精2</button>';
    }
    if(dorm && !camp && _localMen(n)>=2){
      act += ' <button type="button" class="btn small ghost" style="padding:1px 8px;font-size:12px;color:#8a5a20;border-color:#a8894f" onclick="zeiPursue(\''+n+'\');event.stopPropagation()" title="溃贼蛰伏，正宜穷追——督本省驻军入山搜剿，一鼓荡平（粮6·精3）">督军追剿 · 粮6·精3</button>';
    } else if(dorm && !camp){
      act += ' <span style="font-size:12px;color:#8a6a3a">（蛰伏可追剿——须本省驻军≥2万）</span>';
    }
    /* v240 贼之气数明示：玩家须知「终局可致」——斩渠魁、捣老营则气数渐尽 */
    let qiLine = '';
    if(rb || camp || dorm){
      const _qm = _qiMax(), _qv = Math.max(0, z.qi===undefined?_qm:z.qi);
      qiLine = '<div style="font-size:12px;color:#8a6a3a;margin-top:2px">贼之气数 <b>'+_qv+'</b>/'+_qm+(_qv>0?'——斩渠魁−1、捣老营−2、捣大顺老营−3；气数尽则贼不复结营蔓生，新酋不登坛':'——<b style="color:#b8862a">气数已尽</b>：贼不复起，廓清在望')+'</div>';
    }
    return '<tr><td>盗氛</td><td class="'+cls+'">'+txt+(scouted?' <span style="font-size:11px;color:#4a6a3a">（缇骑侦伺中）</span>':'')+qiLine+(act?'<div style="margin-top:3px">'+act+'</div>':'')+'</td></tr>';
  }catch(e){ return ''; }
};
/* ---------- v188⑥ 缇骑侦查：耳目不周之地，遣缇骑立探——四季之内贼情尽知 ---------- */
G.zeiScout = function(n){
  try{
    if(!S || S.nmMode) return;
    _zeiInit();
    const z = S.zeiMind; z.scouted = z.scouted||{};
    const cur = qk();
    if((z.scouted[n]||0) > cur){ tip('缇骑已在此省侦伺——贼情尽在掌握。'); return; }
    if((S.treasury||0)<4){ tip('国库不足四万——缇骑出差，盘缠先行。'); return; }
    if((S.energy||0)<2){ tip('精力不济。'); return; }
    S.treasury -= 4; S.energy -= 2;
    z.scouted[n] = cur+3;   // 连侦四季（含当季）
    S.log.push('缇骑入'+n+'侦贼情');
    tip('缇骑星夜入'+n+'——贼众多寡、老营所在、蛰伏之地，四季之内尽在掌握。（厂卫 '+((S.intel===undefined?15:S.intel))+'：恒修厂卫，则不假遣使）', 4200);
    clamp(); save();
    if(typeof selectProvince==='function') selectProvince(n);
  }catch(e){ console.error('zeiScout', e); }
};
/* ---------- v188⑥ 督军追剿：击溃≠消灭——穷追蛰伏残部，一鼓荡平（学反叛公司：追残方能竟功） ---------- */
G.zeiPursue = function(n){
  try{
    if(!S || S.nmMode) return;
    _zeiInit();
    const z = S.zeiMind;
    const di = (z.dormant||[]).findIndex(d=>d.prov===n);
    if(di<0){ tip('此省已无蛰伏可追——或已复燃，或已远窜。'); return; }
    if(_localMen(n)<2){ tip('本省驻军不足二万——穷寇入山，兵少反为所乘。先移防驻军，再言追剿。'); return; }
    if((S.grain||0)<6){ tip('漕粮不足六万石——入山搜剿，粮道先行。'); return; }
    if((S.energy||0)<3){ tip('精力不济。'); return; }
    S.grain = +(S.grain-6).toFixed(1); S.energy -= 3;
    const intel = S.intel===undefined?15:S.intel;
    const scouted = ((z.scouted||{})[n]||0) > qk();
    const rate = 0.45 + Math.min(0.25, (_localMen(n)-2)*0.08) + (intel>=40||scouted?0.15:0);
    const dm = z.dormant[di];
    if(Math.random()<rate){
      z.dormant.splice(di,1);
      /* 追剿小损：搜山亦有伤亡 */
      const loc = (S.forces.ming||[]).filter(m=>m.prov===n);
      if(loc.length){ const m0=loc[Math.floor(Math.random()*loc.length)]; m0.men=Math.max(0.3,+(m0.men-0.2).toFixed(2)); }
      S.authority = Math.min(100,(S.authority===undefined?65:S.authority)+1);
      S.log.push('追剿'+n+'蛰伏残部，尽歼之');
      memorial({tag:'军务 · 捷报', title:'追剿奏凯 · '+n+'肃清',
        body:'<div class="report">王师入山搜剿，'+n+'蛰伏溃贼 <b>'+dm.men.toFixed(1)+' 万</b>一鼓尽歼——枭其渠首，余众星散为民，不敢复聚。<br><br>邸报驰传：'+n+'境内肃清！皇威+1。<br><span style="color:#8a6a3a">击溃而不追，残贼必复聚——今日方知穷追之功。</span></div>',
        choices:[{t:'诏天下咸知', fn:()=>{ closeModal(); clamp(); save(); showMain(); }}]});
      if(typeof sgUnlock==='function') sgUnlock('sg_zhuijiao');
    } else {
      /* 追剿失利：残部闻讯远窜邻省 */
      z.dormant.splice(di,1);
      const adj = (PROV_ADJ[n]||[]).filter(p=>S.provinces[p]&&!S.provinces[p].lostTo);
      const tgt = adj.length? adj[Math.floor(Math.random()*adj.length)] : null;
      if(tgt) z.dormant.push({prov:tgt, men:dm.men});
      const dd = S.provinces[n]; if(dd) dd.unrest = Math.min(95,(dd.unrest||30)+3);
      const loc = (S.forces.ming||[]).filter(m=>m.prov===n);
      if(loc.length){ const m0=loc[Math.floor(Math.random()*loc.length)]; m0.men=Math.max(0.3,+(m0.men-0.3).toFixed(2)); m0.morale=Math.max(5,(m0.morale||45)-3); }
      S.log.push('追剿'+n+'失利，残贼远窜'+(tgt||''));
      tip('追剿失利——残贼闻风先遁，'+(tgt?('窜入【'+tgt+'】'):'散入深山')+'。官军小挫（士气−3），'+n+'动乱+3。耳目不周则贼先觉——遣缇骑侦查、振厂卫，再剿不难。', 4800);
    }
    clamp(); save();
    if(typeof selectProvince==='function') selectProvince(n);
  }catch(e){ console.error('zeiPursue', e); }
};

/* ============ v215 压力曲线：敌之反向进化 / 危机连环 / 威加海内 ============
   玩家评测：「后金压迫感不足、流程偏公式化、简单困难区别不大」——
   一、皇太极年齿：1632/1636 后八旗扩编再提速——岁月蹉跎则益不可制；
   二、危机连环：赤地千里（荒→流→变）三步链，每步有解，步步恶化；
   三、威加海内：大捷之后两季，四方纳款、动乱自戢——中后期的爽感须配得上难度。 */
G.yaliTick = function(report){
  if(!S || S.dead || S.nmMode) return;
  try{ _zeiInit(); }catch(e){ return; }
  const DP = _DP();
  S.flags = S.flags||{};
  let _memoShown = false;   // v217：一季一折——modal 之制后窗掩前窗，同季两折则先至者无声被吞，故诸警递相避让

  /* 一、皇太极年齿：八旗扩编，随年加码（与 zeiTick 内既有缮甲并行——彼为常速，此为年齿） */
  try{
    const qAlive = S.forces && S.forces.qing && (S.forces.qing.men||0)>=1 && !(S.flags&&S.flags.jianzhouFallen) && !(S.flags&&S.flags.liaoRetaken);
    if(qAlive){
      const q = S.forces.qing, y = S.year||1627;
      if(y>=1636) q.men = Math.min((G._qingCap?G._qingCap():30), +(q.men + 0.10*DP.growK).toFixed(1));
      else if(y>=1632) q.men = Math.min((G._qingCap?G._qingCap():30), +(q.men + 0.05*DP.growK).toFixed(1));
      if(y===1636 && (S.quarter||1)===1) report.push('<span class="texi">边报：皇太极称帝，国号大清——其志不在小，扩编八旗、铸炮募丁，此后辽事益棘。</span>');
    }
  }catch(e){ console.error('yaliQingAge', e); }

  /* 二、危机连环「赤地千里」：荒（警告）→ 流（流民啸聚）→ 变（揭竿而起）。每步有解，步步恶化 */
  try{
    const diffK2 = ({easy:0.5, normal:1, hard:1.5, iron:1.8})[S.diff||'normal']||1;
    const c = S.flags.crisis;
    if(c && c.id==='drought'){
      const dd = S.provinces[c.prov];
      if(!dd || dd.lostTo){ S.flags.crisis=null; }
      else {
        c.step++;
        if(c.step===1){   // 流：流民啸聚，延及邻疆
          _memoShown = true;
          dd.unrest=Math.min(100,(dd.unrest||40)+10);
          if(dd.popN) dd.popN=Math.max(10,+(dd.popN*0.95).toFixed(1));
          (PROV_ADJ[c.prov]||[]).slice(0,2).forEach(p=>{ const a=S.provinces[p]; if(a&&!a.lostTo) a.unrest=Math.min(95,(a.unrest||30)+4); });
          memorial({tag:'荒政 · 流', title:c.prov+'流民啸聚',
            body:`<div class="report">${c.prov}饥民流徙载道，聚为饿莩之众——州县申报：流民不下数万，劫粮市、阻官道，邻疆亦渐不靖。<br><br>此时发赈，犹可解散归农；再迟，则为流寇之资矣。</div>`,
            choices:[
              {t:'发仓赈济，编遣归农', dis:()=>(S.grain||0)<20?'漕粮不足二十万石':'', hint:'漕粮-20 · 其省动乱-12、民心+3 · 此患遂解', fn:()=>{
                S.grain-=20; dd.unrest=Math.max(5,(dd.unrest||40)-12); dd.morale=Math.min(100,(dd.morale||50)+3);
                S.flags.crisis=null; S.log.push('赈'+c.prov+'流民，编遣归农');
                closeModal(); tip('诏发仓粟二十万石，设粥厂、给路引——流民得食，渐散归农（动乱-12、民心+3）。', 4600); clamp(); save(); }},
              {t:'驱回原籍，毋令久聚', hint:'皇威-2 · 五成遣散，五成激变——省钱粮，然赌运气', fn:()=>{
                S.authority=Math.max(0,(S.authority===undefined?65:S.authority)-2);
                if(Math.random()<0.5){ S.flags.crisis=null; dd.unrest=Math.max(5,(dd.unrest||40)-4);
                  closeModal(); tip('有司驱遣，流民鬻妻卖子，踉跄就道——十之五六竟散（动乱-4），然道路怨嗟，皇威-2。', 4600);
                } else { closeModal(); tip('驱之愈急，聚之愈坚——流民殴杀胥吏，夺械而起！', 4200); }
                S.log.push('驱'+c.prov+'流民'); clamp(); save(); }},
              {t:'库粮不济，且顾眼前', hint:'任其自流——下季恐揭竿', fn:()=>{
                closeModal(); tip('陛下未置一词。塘报日急：流民已聚至数万，有饥民渠帅者出入其间……', 4200); clamp(); save(); }},
            ]});
        } else {   // 变：揭竿而起，官军须剿
          S.forces.rebels = S.forces.rebels||{};
          const rb = S.forces.rebels[c.prov] = S.forces.rebels[c.prov]||{name:c.prov+'流寇', leader:'饥民渠帅', men:0, supply:45, support:40};
          rb.men = +(rb.men + 2).toFixed(2);
          dd.unrest=Math.min(100,(dd.unrest||40)+8);
          S.authority=Math.max(0,(S.authority===undefined?65:S.authority)-3);
          if(G._wzFlipFu) G._wzFlipFu(c.prov, 'lost', 1, report);
          S.flags.crisis=null;
          S.log.push(c.prov+'饥民揭竿');
          report.push('<span class="warn">'+c.prov+'饥民揭竿而起——渠帅登高一呼，饿殍皆为贼兵（寇+2万、皇威-3）！赤地之警既发而失救，遂至于此。速赴【军务】进剿。</span>');
        }
      }
    } else if(!S.flags.crisis && (S.year||1627)>=1630 && Math.random()<0.10*diffK2){
      const cands = Object.keys(S.provinces||{}).filter(n=>{ const d=S.provinces[n]; return d&&!d._dominion&&!d.lostTo&&!d.occupied&&(d.disaster||(d.unrest||0)>=68); });
      if(cands.length){
        const n = cands[Math.floor(Math.random()*cands.length)];
        S.flags.crisis = {id:'drought', prov:n, step:0};
        _memoShown = true;
        const dd = S.provinces[n];
        memorial({tag:'荒政 · 警', title:n+'赤地千里',
          body:`<div class="report">${n}巡按急奏：彼处${dd.disaster?('苦'+dd.disaster+'，'):''}禾稼尽枯，赤地千里——小民剥树皮、掘观音土，老弱已渐填沟壑，壮者流徙四方。<br><br>此患初起，速赈则解；若置之，则流为饿莩、变为贼兵——<b>荒→流→变，史之覆辙也。</b></div>`,
          choices:[
            {t:'立发赈恤，毋使一夫失所', dis:()=>((S.grain||0)<15&&(S.treasury||0)<12)?'粮库两绌':'', hint:'漕粮-15（不足则以国库-12采买）· 其省动乱-8、民心+2 · 患消于萌', fn:()=>{
              if((S.grain||0)>=15) S.grain-=15; else S.treasury=Math.max(0,(S.treasury||0)-12);
              dd.unrest=Math.max(5,(dd.unrest||40)-8); dd.morale=Math.min(100,(dd.morale||50)+2);
              if(dd.disaster && Math.random()<0.5){ dd.disaster=null; dd.disasterLv=null; }
              S.flags.crisis=null; S.log.push('赈'+n+'大灾于萌');
              closeModal(); tip('赈使星驰，粥厂四设——'+n+'之民得活，山呼万岁（动乱-8、民心+2）。患消于萌芽，此善政也。', 4600); clamp(); save(); }},
            {t:'责成地方，就地劝赈', hint:'不费分毫 · 五成而解，五成而流——看彼处父母官了', fn:()=>{
              if(Math.random()<0.5){ S.flags.crisis=null; dd.unrest=Math.max(5,(dd.unrest||40)-3);
                closeModal(); tip('地方缙绅捐粟设棚，竟尔弭平——'+n+'稍安（动乱-3）。然此等侥幸，可一不可再。', 4600);
              } else { closeModal(); tip('地方官回奏「劝捐无成」——灾黎已渐聚于野。', 4000); }
              S.log.push('责'+n+'地方劝赈'); clamp(); save(); }},
            {t:'军兴方殷，无暇顾及', hint:'记档候办——下季流民啸聚', fn:()=>{
              closeModal(); tip('奏折留中。通政使私下叹道：「此本一压，只怕下季送来的就是变报了。」', 4200); clamp(); save(); }},
          ]});
      }
    }
  }catch(e){ console.error('yaliCrisis', e); }

  /* 三、威加海内：大捷之后两季，四方纳款、乱者自戢——爽感须配得上难度 */
  try{
    S.stats = S.stats||{};
    const ww = S.stats.warWin||0;
    if(ww > (S.flags._wwLast||0)){ S.flags._wwLast=ww; S.flags.weijia={left:2}; }
    if(S.flags.weijia && (S.flags.weijia.left|0)>0){
      S.flags.weijia.left--;
      S.treasury = (S.treasury||0)+6;
      const hot = Object.keys(S.provinces||{}).filter(n=>!S.provinces[n]._dominion&&!S.provinces[n].lostTo&&!S.provinces[n].occupied)
        .sort((a,b)=>((S.provinces[b].unrest||0)-(S.provinces[a].unrest||0)))[0];
      if(hot) S.provinces[hot].unrest = Math.max(5,(S.provinces[hot].unrest||30)-3);
      report.push('大捷之音遍传海内：远人纳款（太仓+6）'+(hot?('，'+hot+'莠民敛迹（动乱-3）'):'')+'，商旅复行于道——<b>威加海内</b>，四方始知天兵不可当。');
      if(S.flags.weijia.left<=0) S.flags.weijia=null;
    }
  }catch(e){ console.error('yaliWeijia', e); }

  /* ============ v217 绞索包五件：中期之后的紧箍——事事有预警、有抉择、有反制；easy 减半、hard/iron 加码 ============ */
  /* 四、大入塞：1636 称帝之后，虏隔年秋入，绕边扑畿辅——入卫则损减，坐视则残破、皇威大挫 */
  try{
    const qAlive2 = S.forces && S.forces.qing && (S.forces.qing.men||0)>=1 && !S.flags.jianzhouFallen && !S.flags.liaoRetaken;
    if(qAlive2 && !_memoShown && (S.year||1627)>=1636 && (S.year%2)===0 && (S.quarter||1)===3 && S.flags._drsYr!==S.year){
      S.flags._drsYr = S.year; _memoShown = true;
      const dd = S.provinces && (S.provinces['京师(北直隶)']||S.provinces['北直隶']);
      const jw = _localMen('京师(北直隶)') + _localMen('北直隶') + _localMen('京师');
      const weak = jw < 3;
      memorial({tag:'⚡ 虏变', title:'大入塞 · 虏骑薄畿辅',
        body:`<div class="report">九边急递：虏骑绕开辽西坚城，自长城隘口大入，直扑畿辅——烽火彻于通州，京师戒严！${weak?'<br><br><span class="warn">京营单薄（畿内驻军不足三万）——虏知虚实，若不急援，辇毂之下饱掠而去，皇威必大挫！</span>':'<br><br>畿内宿卫尚整——然虏势方张，亦不可轻忽。'}</div>`,
        choices:[
          {t:'急诏各镇入卫勤王', dis:()=>((S.grain||0)<10||(S.treasury||0)<10)?'粮帑两绌':'', hint:'漕粮-10 · 国库-10 · 精力-3 → 入卫师集，虏掠大减（动乱+4、皇威-2）', fn:()=>{
            S.grain=+(S.grain-10).toFixed(1); S.treasury-=10; S.energy=Math.max(0,(S.energy||0)-3);
            if(dd) dd.unrest=Math.min(95,(dd.unrest||30)+4);
            S.authority=Math.max(0,(S.authority===undefined?65:S.authority)-2);
            S.log.push('诏各镇入卫，虏掠边堡即还');
            closeModal(); tip('勤王之师云集畿辅——虏知有备，饱掠边堡数处即引去（北直隶动乱+4、皇威-2）。', 4800); clamp(); save(); }},
          {t:'闭城坚守，任彼饱掠', hint:'不费兵粮 → 畿辅残破：户口、太仓、漕粮皆损'+(weak?'，皇威大挫':'，皇威受损'), fn:()=>{
            if(dd){ dd.unrest=Math.min(95,(dd.unrest||30)+10); if(dd.popN) dd.popN=Math.max(10,+(dd.popN*0.96).toFixed(1)); }
            S.treasury=Math.max(-50, S.treasury-Math.round(16*DP.breachK)); S.grain=Math.max(0, +(S.grain-8).toFixed(1));
            S.authority=Math.max(0,(S.authority===undefined?65:S.authority)-(weak?8:5));
            if(weak) S.people=Math.max(0,(S.people||50)-2);
            S.log.push('虏大入塞，饱掠畿辅');
            closeModal(); tip('虏骑纵横畿甸月余，焚村堡、掠丁口，饱载出塞——京师城头望见烟火者无不股栗。'+(weak?'辇毂受辱，皇威大挫（-8）、民心-2。':'皇威-5。'), 5200); clamp(); save(); }},
        ]});
    }
  }catch(e){ console.error('jsDaRuSai', e); }

  /* 五、三饷俸欠：加派之政而太仓连季空虚 → 百官俸欠，廉者难存、贪者愈肥——内帑补俸可解 */
  try{
    if((S.taxRate===undefined?2:S.taxRate)>=3 && (S.treasury||0)<20) S.flags._fqStreak=(S.flags._fqStreak||0)+1;
    else S.flags._fqStreak=0;
    if((S.flags._fqStreak||0)>=2 && !_memoShown){
      S.flags._fqStreak=0; _memoShown = true;
      memorial({tag:'⚡ 饷政', title:'百官俸欠 · 朝廷枵腹',
        body:`<div class="report">三饷叠加而太仓连季空虚——户部回奏：百官俸薪已两季无出，部院胥吏典当度日，怨声载道。俸欠不已，则廉者不能自存，贪者愈思自肥——吏治之坏，自此而始。</div>`,
        choices:[
          {t:'发内帑补俸，以全臣节', dis:()=>(S.neichu||0)<15?'内帑不足十五万':'', hint:'内帑-15 → 俸欠立解，群臣感奋（文官+1）', fn:()=>{
            S.neichu-=15; S.wenguan=Math.min(100,(S.wenguan||50)+1);
            S.log.push('发内帑补百官俸');
            closeModal(); tip('内帑发银十五万，百官俸薪补给——群臣免冠谢恩：「陛下体臣等至矣！」（文官+1）', 4400); clamp(); save(); }},
          {t:'国用如此，唯期诸臣共体时艰', hint:'不费 → 百官忠-2、贪墨暗长、文官-2、皇威-1——廉吏难做清官', fn:()=>{
            const lk = (S.diff==='easy')?1:2;
            (S.officials||[]).forEach(x=>{ if(!x.dead && !x.jailed){ x.loyalty=Math.max(0,(x.loyalty===undefined?50:x.loyalty)-lk); x.graft=Math.min(100,(x.graft||0)+1); } });
            S.wenguan=Math.max(0,(S.wenguan||50)-2); S.authority=Math.max(0,(S.authority===undefined?65:S.authority)-1);
            S.log.push('百官俸欠，吏治渐坏');
            closeModal(); tip('俸欠如故——堂官衙役皆有怨色。自此廉者不能自存，贪者愈思自肥（百官忠-'+lk+'、贪墨+1、文官-2、皇威-1）。', 5000); clamp(); save(); }},
        ]});
    }
  }catch(e){ console.error('jsFengQian', e); }

  /* 六、察哈尔之变：1634-35 林丹汗败亡——结好漠南者无恙，未结好则蒙古倒清，入塞愈频、八旗益强 */
  try{
    const chaharGone2 = (S.dominions&&S.dominions['察哈尔部']) || S.flags.chaharDone;
    const qAlive3 = S.forces && S.forces.qing && (S.forces.qing.men||0)>=1 && !S.flags.jianzhouFallen;
    if(qAlive3 && !chaharGone2 && !S.flags._chhBian && !_memoShown && ((S.year===1634)||(S.year===1635)) && (S.quarter||1)===2){
      S.flags._chhBian=1; _memoShown = true;
      if((S.mgLean||0)>=30){
        report.push('<span class="texi">塞北报：察哈尔林丹汗为清所逐，败亡西海——漠南诸部震惧。我以市赏结好在前，朵颜诸部仍为我屏障，虏终不敢越塞而西。（结好漠南之效）</span>');
      } else {
        memorial({tag:'⚡ 塞变', title:'察哈尔之变 · 蒙古倒清',
          body:`<div class="report">塞北急报：清兵逐林丹汗于西海，察哈尔举部而降，献传国玺——漠南蒙古自此尽折而入于清！虏得蒙古骑卒为向导，此后入塞之路愈宽、来去愈频。<br><br>若早以重金市赏结好，诸部或可为吾屏障——事至今日，犹可急抚余部。</div>`,
          choices:[
            {t:'急遣使携金抚漠南余部', dis:()=>(S.treasury||0)<25?'国库不足二十五万':'', hint:'国库-25 → 挽回余部观望，入塞之势稍缓', fn:()=>{
              S.treasury-=25; S.mgLean=0; S.enemyRate=Math.min(0.95,(S.enemyRate||0.5)+0.02);
              S.log.push('察哈尔降清，急抚漠南余部');
              closeModal(); tip('使臣携金币出塞，漠南余部受抚观望——虽未为我用，亦未尽为虏用（入塞之势稍缓）。', 4600); clamp(); save(); }},
            {t:'蛮夷反复，不足虑也', hint:'不费 → 蒙古尽折入清：入塞率+5%、八旗+1万', fn:()=>{
              S.mgLean=-60; S.enemyRate=Math.min(0.95,(S.enemyRate||0.5)+0.05);
              if(S.forces&&S.forces.qing) S.forces.qing.men=Math.min((G._qingCap?G._qingCap():30), +(S.forces.qing.men+1).toFixed(1));
              S.log.push('察哈尔举部降清');
              closeModal(); tip('传国玺入于沈阳，漠南尽为清之向导——此后虏骑入塞，道路愈熟、来去愈频（入塞率+5%、八旗+1万）。', 5000); clamp(); save(); }},
          ]});
      }
    }
  }catch(e){ console.error('jsChahar', e); }

  /* 七、1639-1643 大灾群：史实年份天灾络绎，概率逐年阶梯——赈抚稍迟，饥民皆为贼资 */
  try{
    const dy = S.year||1627;
    const lad = ({1639:0.06, 1640:0.10, 1641:0.14, 1642:0.12, 1643:0.08})[dy];
    if(lad){
      const dk3 = ({easy:0.5, normal:1, hard:1.4, iron:1.7})[S.diff||'normal']||1;
      if(Math.random() < lad*dk3){
        const pool = ['大旱','蝗灾','河决'];
        if(dy===1641||dy===1642){ pool.push('大疫'); pool.push('大疫'); }
        const cands = Object.keys(S.provinces||{}).filter(n=>{ const d=S.provinces[n]; return d&&!d._dominion&&!d.lostTo&&!d.occupied&&!d.disaster; });
        if(cands.length){
          const n = cands[Math.floor(Math.random()*cands.length)];
          const dd = S.provinces[n];
          dd.disaster = pool[Math.floor(Math.random()*pool.length)]; dd.disasterLv='严重';
          dd.unrest = Math.min(95,(dd.unrest||30)+5);
          report.push('<span class="warn">'+n+'急奏：'+dd.disaster+'（重）——赤地相望，流殍渐兴。此数年天灾络绎，非一隅之灾：赈抚稍迟，则饥民皆为贼资。（赴行省面板赈灾/蠲免）</span>');
        }
      }
    }
  }catch(e){ console.error('jsDisasterWave', e); }

  /* 八、流寇二代：渠帅虽诛，饥馑未解之地两年内新渠继起——斩渠不赈饥，如割韭复生 */
  try{
    const sc = S.flags.slainChief;
    if(sc && (S.quarter||1)===1){
      const age = (S.year||1627) - (sc.yr===undefined?S.year:sc.yr);
      if(age>2){ S.flags.slainChief=null; }
      else {
        const dd = S.provinces && S.provinces[sc.prov];
        const famine = dd && !dd.lostTo && (dd.disaster || (dd.unrest||0)>=65);
        if(famine){
          S.forces.rebels = S.forces.rebels||{};
          const rb = S.forces.rebels[sc.prov] = S.forces.rebels[sc.prov]||{name:sc.prov+'流寇', leader:'', men:0, supply:45, support:40};
          const nm2 = (typeof G.rebAliasName==='function') ? G.rebAliasName() : '新渠帅';
          const dead2 = S.flags.deadRebels||{};
          if(rb.leader && dead2[rb.leader]!==undefined) rb.leader='';   // 旧渠已授首：名册让位，绝不顶名复起
          rb.leader = rb.leader || nm2; rb.men = +(rb.men+1.5).toFixed(2);
          dd.unrest = Math.min(95,(dd.unrest||30)+4);
          S.log.push(sc.prov+'新渠'+rb.leader+'继起');
          report.push('<span class="warn">'+sc.prov+'饥馑未解，'+sc.name+'虽诛而盗源未绝——饥民复推 <b>'+rb.leader+'</b> 为渠，啸聚又起（寇+1.5万）！斩渠而不赈饥，如割韭复生——赈抚其地，方绝后患。</span>');
        } else if(dd && !dd.lostTo){
          report.push('<span class="texi">'+sc.prov+'疮痍渐复——'+sc.name+'既诛，余党无饥可乘，渐散为良民。赈抚之效，正在于此。</span>');
          S.flags.slainChief=null;
        }
      }
    }
  }catch(e){ console.error('jsSecondReb', e); }

  /* ================= v219 朝堂包（崇祯朝限定） =================
     大案倒阁 / 红丸落水疑案 / 贪腐窝案与陋规 / 土地兼并——
     总纲：预警→抉择→兑现；事事有反制、反制有爽感；与大折同遵一季一折；easy 减半、iron 加码。 */
  if(!S.nmMode){ try{
    const qk9 = (S.year||1627)*10+(S.quarter||1);
    const yr9 = S.year||1627;
    const heat9 = S.partyHeat===undefined?20:S.partyHeat;
    const intel9 = S.intel===undefined?15:S.intel;
    const dk9 = DP.mockK;   // 太平0.5 / 中兴1 / 日月将沉1.45 / 铁案1.8

    /* 九、大案倒阁：烈度炽则科道合疏攻首辅——彻查可倒阁洗牌，留中养痈，各打三十两伤 */
    const sf9 = (S.officials||[]).find(o=>o.id===S.neigeId && !o.dead && !o.jailed);
    if(sf9 && heat9>=60 && !_memoShown && (S.flags._dgYr||0)<yr9 && Math.random()<0.22*dk9){
      S.flags._dgYr = yr9; _memoShown = true;
      const fac9 = sf9.faction||'其党';
      memorial({tag:'都察院 · 弹章', title:'科道合疏攻首辅',
        body:`<div class="report">六科十三道合疏弹劾首辅 <b>${sf9.name}</b>（${fac9}）——列款十二：专票拟之柄、植门生之党、箝言路之口。疏入，举朝屏息。烈度 ${heat9}，门户已成——陛下朱笔一颤，各党都在记账。</div>`,
        choices:[
          {t:'彻查到底，倒此阁', hint: intel9>=45?'耳目既周——首辅罢、其党势衰：烈度-12 · 皇威+3 · 国本-4':'耳目不足45——恐查无实据，反受其噬', fn:()=>{
            if(intel9>=45){
              sf9.loyalty=Math.max(0,(sf9.loyalty||50)-15); S.neigeId=null;
              (S.officials||[]).forEach(o=>{ if(!o.dead&&!o.jailed&&o.faction===fac9) o.loyalty=Math.max(0,(o.loyalty||50)-4); });
              S.partyHeat=Math.max(0,heat9-12); S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+3);
              S.guoben=Math.max(0,(S.guoben===undefined?80:S.guoben)-4);
              S.log.push('倒阁：'+sf9.name+'罢');
              closeModal(); tip(sf9.name+'冠带褫尽出京——'+fac9+'门生故吏一夕屏息。朝廷换了一副心肠，然国本亦伤（烈度-12、皇威+3、国本-4）。新首辅赴【官员·内阁】廷推。', 5200);
            } else {
              S.partyHeat=Math.min(100,heat9+6); S.guoben=Math.max(0,(S.guoben===undefined?80:S.guoben)-2);
              S.log.push('倒阁不成，言官被杖');
              closeModal(); tip('厂卫回报：查无实据——首辅当廷喊冤，反坐言官构陷宰辅，为首者廷杖二十。弹章烧成灰，怨气埋进土（烈度+6、国本-2）。', 5200);
            }
            clamp(); save(); }},
          {t:'留中不发，温谕首辅', hint:'首辅感戴（其党忠+3）· 清议哗然：烈度+4 · 国本-3', fn:()=>{
            sf9.loyalty=Math.min(100,(sf9.loyalty||50)+10);
            (S.officials||[]).forEach(o=>{ if(!o.dead&&!o.jailed&&o.faction===fac9) o.loyalty=Math.min(100,(o.loyalty||50)+3); });
            S.partyHeat=Math.min(100,heat9+4); S.guoben=Math.max(0,(S.guoben===undefined?80:S.guoben)-3);
            S.log.push('弹章留中，首辅感戴');
            closeModal(); tip('弹章压于御案——'+sf9.name+'入谢，涕泗横流。清议却炸了窝：「皇上护着他！」（其党忠+3、烈度+4、国本-3）', 4800); clamp(); save(); }},
          {t:'两造各杖三十，都给我闭嘴', hint:'烈度-4 · 文官-2 · 两造俱怨——和稀泥的账，青史记着', fn:()=>{
            S.partyHeat=Math.max(0,heat9-4); S.wenguan=Math.max(0,(S.wenguan||50)-2);
            (S.officials||[]).forEach(o=>{ if(!o.dead&&!o.jailed) o.loyalty=Math.max(0,(o.loyalty||50)-1); });
            S.log.push('弹章两罚');
            closeModal(); tip('言官挨杖，首辅罚俸——朝堂上终于安静了，安静得能听见磨牙声（烈度-4、文官-2、百官忠-1）。', 4800); clamp(); save(); }},
        ]});
    }

    /* 十、红丸落水疑案：圣躬之侧，步步杀机——彻查揪指使，扈卫消隐患，斥妄则病来 */
    if(!_memoShown && yr9>=1630 && (S.flags._hyYr||0)<yr9-1 && Math.random()<0.16*dk9){
      S.flags._hyYr = yr9; _memoShown = true;
      const sus = S.flags._hySus||0;
      const isPill = Math.random()<0.5;
      memorial({tag:'太医院 · 密奏', title: isPill?'红丸之疑':'西苑画舫之疑',
        body:`<div class="report">${isPill?'太医令密奏：御前进奉之丹丸，配药太监形迹可疑，几味药引来路不明——「红丸」二字，先朝可是死过人的。':'西苑太液池画舫，被人夜间凿损船底——若非老太监睡前多看了一眼，陛下昨日泛舟，便又是一桩「落水」疑案。'}<br><br>${sus>0?'<b style="color:#a03a2a">这已不是头一回了。</b> ':''}宫闱之深，步步杀机——查，还是不查？</div>`,
        choices:[
          {t:'下诏彻查，宁错勿纵', hint: intel9>=50?'耳目既周——揪出指使，其党一人下狱：烈度-10 · 皇威+4':'耳目不足50——恐打草惊蛇', fn:()=>{
            if(intel9>=50){
              const bigF = ['东林','清流','浙党','阉党','勋贵','宦官'].map(fx=>({fx, n:(S.officials||[]).filter(o=>!o.dead&&!o.jailed&&o.faction===fx).length})).sort((a,b)=>b.n-a.n)[0];
              let jailedOne = null;
              if(bigF && bigF.n>0){ jailedOne = (S.officials||[]).filter(o=>!o.dead&&!o.jailed&&o.faction===bigF.fx).sort((a,b)=>(b.graft||0)-(a.graft||0))[0];
                if(jailedOne){ jailedOne.jailed=true; jailedOne.crime='谋逆嫌疑（'+(isPill?'红丸':'凿船')+'案）'; } }
              S.partyHeat=Math.max(0,heat9-10); S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+4);
              S.flags._hySus=0; S.log.push(isPill?'红丸案破':'凿船案破');
              closeModal(); tip('缇骑夜出，三日而案白——'+(jailedOne?bigF.fx+' '+jailedOne.name+'锁拿下狱':'指使之人闻风自缢')+'。满朝这才想起：天子不是不能杀人（烈度-10、皇威+4）。', 5200);
            } else {
              S.flags._hySus = sus+1; S.partyHeat=Math.min(100,heat9+3);
              closeModal(); tip('查了半月，只拿到两个小太监——正主早把痕迹抹净了。暗处的人笑出了声（耳目不足，隐患+1）。', 4800);
            }
            clamp(); save(); }},
          {t:'秘不发丧，加密扈卫', hint:'内帑-8 ——隐患尽消，睡个安稳觉（精力+5）', fn:()=>{
            if((S.neichu||0)<8){ tip('内帑不足八万。'); return; }
            S.neichu-=8; S.flags._hySus=0; S.energy=Math.min(100,(S.energy||0)+5);
            S.log.push('加密扈卫，隐患消弭');
            closeModal(); tip('御前伺候的换了一茬生面孔，丹丸改由太医当面试药——当夜睡了登基以来第一个整觉（隐患消、精力+5）。', 4800); clamp(); save(); }},
          {t:'妄言！太医杖逐', hint:'分文不费——然暗处之人，胆子更肥', fn:()=>{
            S.flags._hySus = sus+1;
            if(S.flags._hySus>=2 && Math.random()<0.5){
              S.energy=Math.min(S.energy||0,5); S.authority=Math.max(0,(S.authority===undefined?65:S.authority)-5);
              S.flags._hySus=0; S.log.push('圣躬违和，朝会辍一季');
              closeModal(); tip('当夜陛下忽然病倒——太医会诊三日，只说是「惊悸入里」。辍朝一季，京师谣言满天飞（精力跌至5、皇威-5）。宫闱之事，斥为妄言是要还的。', 5600);
            } else {
              closeModal(); tip('太医被杖出午门——没人再敢多嘴了。只是夜里御膳房的灯，看着总像鬼火（隐患+1）。', 4600);
            }
            clamp(); save(); }},
        ]});
    }

    /* 十一、贪腐窝案：耳目既周则窝案可破——一锅端、择首恶、压下，三笔账三种后账 */
    if(!_memoShown && intel9>=55 && (S.flags._waYr||0)<yr9-1 && Math.random()<0.18*dk9){
      const grafters = (S.officials||[]).filter(o=>!o.dead&&!o.jailed&&(o.graft||0)>=40).sort((a,b)=>(b.graft||0)-(a.graft||0)).slice(0,3);
      if(grafters.length>=2){
        S.flags._waYr = yr9; _memoShown = true;
        const names = grafters.map(o=>o.name).join('、');
        memorial({tag:'厂卫 · 窝案', title:'户部某司窝案爆发',
          body:`<div class="report">东厂番役卧于漕仓半载，一朝收网——账册、分赃单俱在：${names} 等 ${grafters.length} 员，上下其手、雁过拔毛，漕粮过手三分去一。<br><br>牵连之广，半朝侧目。此案怎么办，百官都在看。</div>`,
          choices:[
            {t:'一锅端，一个不留', hint: grafters.length+'员俱下狱 · 抄银+'+(grafters.length*8)+'万 · 皇威+3 · 百官自危（忠-3） · 烈度+5', fn:()=>{
              grafters.forEach(o=>{ o.jailed=true; o.crime='窝案分赃'; o.loyalty=0; });
              S.treasury=+(S.treasury+grafters.length*8).toFixed(1);
              S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+3);
              S.partyHeat=Math.min(100,heat9+5);
              (S.officials||[]).forEach(o=>{ if(!o.dead&&!o.jailed) o.loyalty=Math.max(0,(o.loyalty||50)-3); });
              S.log.push('窝案一锅端');
              closeModal(); tip(grafters.length+'员同日出班、同日入诏狱——抄没现银入库，百官上朝的脚步都轻了。贪者胆寒，廉者亦自危（抄银+'+(grafters.length*8)+'、皇威+3、百官忠-3、烈度+5）。', 5400); clamp(); save(); }},
            {t:'诛首恶一人，余者罚俸', hint:'首恶下狱 · 抄银+8 · 皇威+1——雷声大，雨点也不小', fn:()=>{
              const head = grafters[0]; head.jailed=true; head.crime='窝案首恶'; head.loyalty=0;
              grafters.slice(1).forEach(o=>{ o.graft=Math.max(0,(o.graft||0)-10); o.loyalty=Math.max(0,(o.loyalty||50)-5); });
              S.treasury=+(S.treasury+8).toFixed(1);
              S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+1);
              S.log.push('窝案诛首恶');
              closeModal(); tip(head.name+'论罪下狱，余者罚俸一年、戴罪办公——朝堂上人人整理衣冠，几日之内，孝敬的规矩全改了（抄银+8、皇威+1）。', 5000); clamp(); save(); }},
            {t:'压下不发，账册封存', hint:'厂卫寒心（耳目-5）· 贪者愈纵——今日不办，明日更难办', fn:()=>{
              S.intel=Math.max(0,intel9-5);
              grafters.forEach(o=>{ o.graft=Math.min(100,(o.graft||0)+5); });
              S.log.push('窝案压下');
              closeModal(); tip('账册锁进内库——经手的番役赏了封口银。只是东厂上下看陛下的眼神，淡了几分（耳目-5，涉案诸员贪墨+5）。', 4800); clamp(); save(); }},
          ]});
      }
    }

    /* 十一（附）、陋规三态：火耗冰敬，禁与厘之间——每岁首户部一议，三态逐季生效 */
    if((S.quarter||1)===1 && !_memoShown && yr9>=1630 && Math.random()<0.5){
      _memoShown = true;
      const cur = S.flags.lougui||'默';
      memorial({tag:'户部 · 岁议', title:'陋规之议：火耗、冰敬、炭敬',
        body:`<div class="report">户部岁议陋规——火耗、冰敬、炭敬，名为规礼，实为官俸之外第二本账。今之制：<b>${cur==='厘'?'厘定归公（陋规定额入太仓）':cur==='禁'?'厉行禁绝（违者拿问）':'因循仍旧（睁一眼闭一眼）'}</b>。<br><br>禁之则官不聊生、政多掣肘；厘之则国库得润、清议有亏；循之则百姓暗耗、贪风日长。陛下何以处之？</div>`,
        choices:[
          {t:'厘定归公：定额入太仓', hint:'每季国库+2 · 国本间或-1——把潜规则摆到明面上', fn:()=>{ S.flags.lougui='厘'; S.log.push('陋规厘定归公'); closeModal(); tip('火耗额定、冰敬造册——陋规自此入太仓正课。言官骂了三天「与胥吏分赃」，户部的算盘却越打越响（每季国库+2、清议暗损）。', 5000); clamp(); save(); }},
          {t:'厉行禁绝：违者拿问', hint:'每季国库-1（赔垫公务）· 贪墨渐抑——清官额手，猾吏束手', fn:()=>{ S.flags.lougui='禁'; S.log.push('厉禁陋规'); closeModal(); tip('诏下：收受规礼者以赃论——都察院颔首，地方官叫苦。清苦的好官终于能直起腰（每季国库-1、贪墨渐抑）。', 5000); clamp(); save(); }},
          {t:'因循仍旧，不作更张', hint:'无盈亏——贪风暗长，民怨暗积', fn:()=>{ S.flags.lougui='默'; closeModal(); tip('陛下批了「知道了」三个字——规礼照旧收，耗羡照旧加。账面上无波无澜，账本外暗流涌动。', 4200); clamp(); save(); }},
        ]});
    }
    /* 陋规逐季之效 */
    const lg = S.flags.lougui;
    if(lg==='厘'){ S.treasury=+(S.treasury+2).toFixed(1); if(Math.random()<0.5) S.guoben=Math.max(0,(S.guoben===undefined?80:S.guoben)-1); }
    else if(lg==='禁'){ S.treasury=Math.max(0,+(S.treasury-1).toFixed(1));
      const g3 = (S.officials||[]).filter(o=>!o.dead&&!o.jailed&&(o.graft||0)>10).sort((a,b)=>(b.graft||0)-(a.graft||0)).slice(0,3);
      g3.forEach(o=>{ o.graft=Math.max(0,o.graft-1); }); }

    /* 十二、土地兼并：隐田日蚀税基——清丈可夺还，然缙绅勋贵侧目，烈度炽时恐反噬 */
    const ownProvs = Object.keys(S.provinces||{}).filter(n=>{ const d=S.provinces[n]; return d && !d._dominion && !d.lostTo && !d.occupied; });
    if((S.quarter||1)===1){
      const magnates = (S.officials||[]).filter(o=>!o.dead&&!o.jailed&&(o.faction==='勋贵'||o.faction==='缙绅')).length;
      ownProvs.forEach(n=>{ const d=S.provinces[n]; d.jiantian=Math.min(90,(d.jiantian||0)+2+(magnates>=6?1:0)); });
    }
    const jTotal = ownProvs.reduce((a,n)=>a+(S.provinces[n].jiantian||0),0);
    if(jTotal>0) S.treasury=Math.max(0,+(S.treasury - Math.min(4, jTotal/300)).toFixed(1));   // 隐田蚀税
    const jWorst = ownProvs.map(n=>({n, j:S.provinces[n].jiantian||0})).sort((a,b)=>b.j-a.j)[0];
    if(jWorst && jWorst.j>=50 && !_memoShown && (S.flags._qzYr||0)<yr9 && Math.random()<0.3*dk9){
      S.flags._qzYr = yr9; _memoShown = true;
      const wn = jWorst.n;
      memorial({tag:'户部 · 田赋', title:'【'+wn+'】隐田过半，税基日蚀',
        body:`<div class="report">户部查${wn}黄册：在册之田较国初已少四成——非田没了，是田「隐」了：缙绅寄庄、勋贵投献、豪强飞洒，一亩不纳粮的田，比纳粮的还多。<br><br>兼并度 ${jWorst.j}/100。清丈之议，张居正做过——成了国库充盈，得罪的是全天下的体面人。</div>`,
        choices:[
          {t:'遣御史赴'+wn+'清丈', hint:'精力-5——成则隐田夺还（国库+15、兼并度大降、民心+2），缙绅勋贵忠-5；烈度炽时恐遭反噬', fn:()=>{
            if((S.energy||0)<5){ tip('精力不足五——清丈是磨人的差事，缓一缓。'); return; }
            S.energy-=5;
            if(heat9>=75 && Math.random()<0.35){
              S.partyHeat=Math.min(100,heat9+3); S.wenguan=Math.max(0,(S.wenguan||50)-3);
              S.log.push('清丈御史被劾');
              closeModal(); tip('御史到任未及一月，弹章已至——「苛扰地方、罗织富民」，只好灰头土脸召回（烈度+3、文官-3）。门户不除，张居正也做不成。', 5200);
            } else {
              S.provinces[wn].jiantian=10;
              S.treasury=+(S.treasury+15).toFixed(1);
              S.people=Math.min(100,(S.people||50)+2);
              S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+2);
              (S.officials||[]).forEach(o=>{ if(!o.dead&&!o.jailed&&(o.faction==='勋贵'||o.faction==='缙绅')) o.loyalty=Math.max(0,(o.loyalty||50)-5); });
              S.log.push('清丈'+wn+'田亩');
              closeModal(); tip('清丈竣：'+wn+'清出隐田七万余亩，逋赋尽复——小民减派，欢声载道；寄庄的缙绅老爷们则把御史的名字刻在了心里（国库+15、民心+2、皇威+2、缙绅勋贵忠-5）。', 5400);
            }
            clamp(); save(); }},
          {t:'罢议——动谁的田，谁跟朕拼命', hint:'相安无事——兼并依旧，税基日削', fn:()=>{
            closeModal(); tip('清丈之议束之高阁——户部尚书欲言又止，最终只是叹了口气。田还在隐，税还在蚀。', 4200); clamp(); save(); }},
        ]});
    }
  }catch(e){ console.error('jsChaotang219', e); } }
};
})();
