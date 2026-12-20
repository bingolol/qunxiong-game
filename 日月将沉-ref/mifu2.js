/* ============================================================
   名城微服·第二部（v234）：残页弹窗、街坊所托、奇货铺与鬼市、
   斗诗酒令、海捕文书、奇遇、夜市、节令、身份暴露、名声两途、
   旧事件多幕升级。依赖 mifu.js 开放的 window._mf 系列内功。
   ============================================================ */
(function(){
const G = window;
const _qk = ()=> (S.year||1627)*10+(S.quarter||1);
const _m  = ()=> G._mf();
const _C  = zone=> G._mfCtx(zone);
const _cold = ()=>{ const q=(S.quarter||1); return q===4||q===1; };   // v235：与 mifu.js _seasonCold 同口径（IIFE 内函数取不到）
const ZN  = id=> (G._ZONE_NAME&&G._ZONE_NAME[id])||'街市';

/* ---------- 名声两途：仁义 / 阎罗 ---------- */
G._mfFame = (k, n)=>{
  const m=_m();
  if(k==='ry') m.renyi = Math.min(100, (m.renyi||0)+n);
  else m.yanluo = Math.min(100, (m.yanluo||0)+n);
};
function _fameLine(){
  const m=_m();
  if((m.yanluo||0)>=25) return '街面上背地里叫你"朱阎罗"——孩子见了你，往大人身后躲。';
  if((m.renyi||0)>=25) return '街面上都念你的好："朱五爷是善人"——有人往你手里塞煮鸡蛋。';
  return '';
}

/* ---------- 残页弹窗链（真身，覆盖 mifu.js 的退化版） ---------- */
G._mfAfterDo = next=>{
  const got = G._mifuGot||[]; G._mifuGot=[];
  const go = ()=>{ G._mfNight=false; if(next==='city'){ G.mifuCity(); } else { closeModal(); } };
  if(!got.length){ go(); return; }
  // 残页一页一页翻
  G._mfShowPage = idx=>{
    const pages = G._mfPages||[];
    if(idx>=pages.length){ G._mfPages=null; go(); return; }
    const g=pages[idx];
    try{ sfx('yinzhang', 0.5); }catch(_){}
    G._mfModal(`${G._mfBg('dianshi')}<div style="position:relative"><h2>图鉴新启 · 残页</h2>
      <div class="report" style="text-align:center;padding:14px 10px">
        <div style="font-size:17px;font-weight:bold;letter-spacing:2px">【${g.name}】</div>
        <div style="display:inline-block;margin:8px 0;padding:2px 10px;border:2px solid #a03028;color:#a03028;border-radius:4px;font-size:12px;transform:rotate(-6deg)">朱 印 · 已 历</div>
        <div style="font-size:12px;color:#8a6a3a">（${g.cat}）</div>
        <div style="font-size:13px;line-height:1.85;text-align:left;margin-top:10px">${g.txt}</div>
      </div>
      <div style="text-align:center"><button class="btn small" onclick="_mfShowPage(${idx+1})">收入囊中${idx+1<pages.length?'（还有 '+(pages.length-idx-1)+' 页）':''}</button></div></div>`, '_mfShowPage('+(idx+1)+')');
  };
  G._mfPages = got;
  G._mfShowPage(0);
};

/* ---------- 节令 ---------- */
function _fest(){ return {1:'元宵',2:'端午',3:'中秋',4:'腊月'}[S.quarter||1]; }
G._mfFest = _fest;

/* ---------- 街坊所托 ---------- */
const MFU_TASK_NPCS = ['laojun','mainv','jiaoshu','qitan','guojiang','gaitou','chaye'];
const MFU_TASK_TPL = [
  {kind:'find', mk:npc=>({desc:'他托你寻一样失物——'+(npc==='laojun'?'一枚当年的铜腰牌':'一包被顺走的药材')+'，约在'+ZN('tianqiao')+'一带。', zone:'tianqiao'})},
  {kind:'word', mk:npc=>({desc:'他托你带句话给'+ZN('jiuguan')+'的一个故旧："当年的账，两清了。"', zone:'jiuguan'})},
  {kind:'solve', mk:npc=>({desc:'他遇上难事——'+(npc==='mainv'?'闺女病了，缺一副好药':'房东要收房，需中人作保')+'，约在'+ZN('zhengyang')+'等你。', zone:'zhengyang'})},
  {kind:'visit', mk:npc=>({desc:'他说'+ZN('chaguan')+'有位老友，许久不见，托你去看看那人还好不好。', zone:'chaguan'})},
];
let _taskSeq = 0;
function _taskRoll(){
  const m=_m(), q=_qk();
  if(m.taskQ===q) return;           // 本季已掷过
  m.taskQ=q;
  m.tasks = (m.tasks||[]).filter(t=>!t.done && t.dueQ>=q);   // 过期自清
  if(m.tasks.length>=2) return;
  const npcIds=Object.keys(m.npc||{});
  if(!npcIds.length || m.know<8) return;
  if(Math.random()<0.55){
    const npc=npcIds[Math.floor(Math.random()*npcIds.length)];
    const tpl=MFU_TASK_TPL[Math.floor(Math.random()*MFU_TASK_TPL.length)];
    const body=tpl.mk(npc);
    m.tasks.push({id:'task_'+(q)+'_'+(_taskSeq++), npc, kind:tpl.kind, name:(m.npc[npc]&&m.npc[npc].name)||'旧识', desc:body.desc, zone:body.zone, dueQ:q+3, done:0});
  }
}
/* 身有所托至此地——优先触发（mifu.js _mfDraw 钩） */
G._mfTaskHere = zone=>{
  const m=_m(), q=_qk();
  const t=(m.tasks||[]).find(t=>!t.done && t.zone===zone);
  if(!t) return null;
  const evId = 'taskrun_'+t.id;
  return { id:evId, zone:[zone], know:2, nodes:{
    start:{ txt:C=>`你正走着，忽想起${t.name}所托——${t.desc}`,
      choices:[
        {t:'把这事办了', hint:'受人之托，忠人之事', next:'do', fx:C=>{ return '你拨开人堆，照着所托寻了过去——'; }},
        {t:'暂且搁下', hint:'下回再说', fx:C=>{ return '你记在心里，转身汇入人流。'; }}
      ]},
    do:{ txt:C=>({find:'你在'+ZN(t.zone)+'转了半晌，问了三四个摊贩，终于在旧货摊的角落里看见了那件东西。摊主狮子大开口。',
                    word:'你在'+ZN(t.zone)+'寻到那位故旧——一个满脸风霜的汉子。听了那句话，他愣了很久。',
                    solve:'你在'+ZN(t.zone)+'寻到他们。事情比说的还要急几分。',
                    visit:'你在'+ZN(t.zone)+'寻到那位老友。他还活着，只是老得厉害，拉着你说了一下午的话。'})[t.kind] || '你在'+ZN(t.zone)+'把事妥了。',
      choices:[
        {t:'妥为料理', hint:'碎银小事 · 仁义+2 · 相识度+2', ry:2, fx:C=>{
           t.done=1; C.know(2); S.neichu=Math.max(0,(S.neichu||0)-0);
           const r=Math.random();
           if(r<0.3){ S.intel=Math.min(100,(S.intel||50)+1); return '事妥了。'+t.name+'千恩万谢，临走压低声音，与你说了条街面上听来的要紧话。（厂卫+1）'; }
           if(r<0.6){ C.city(0,1); return '事妥了。'+t.name+'拉着你的手不放，一街的人都看见了——朱五爷办事，靠得住。（民气+1）'; }
           return '事妥了。'+t.name+'说大恩不言谢，往后但凡用得着，刀山火海。'; }},
        {t:'大手一挥，加倍周全', hint:'内帑−1 · 仁义+3 · 民气+1', ry:3, fx:C=>{
           t.done=1; S.neichu=Math.max(0,(S.neichu||0)-1); C.know(2); C.city(0,1);
           return '你出的比他求的多一倍。'+t.name+'怔在原地，半晌，深深作了个揖——这条街上，你的名号又响了一分。'; }}
      ]}
  }};
};

/* ---------- 节令注脚与城页扩展（所托/奇货/夜市入口） ---------- */
G._mfCityExtra = (m, left)=>{
  const q=_qk(), f=_fest();
  _taskRoll();
  const parts=[];
  // 节令注脚
  const festNote={1:'今日元宵——入夜灯市如昼，正阳门外最盛。',2:'端午将近——街上有艾草与粽叶的香气。',3:'中秋月圆——月饼铺子前排起了队。',4:'腊月里——年货摊子摆出来了，灶糖也上市了。'}[S.quarter||1];
  parts.push(`<div style="font-size:12px;color:#7a5a2a;margin:4px 0">${festNote}</div>`);
  // 名声注脚
  const fl=_fameLine(); if(fl) parts.push(`<div style="font-size:12px;color:#6a4a6a;margin:2px 0">${fl}</div>`);
  // 文名
  if((m.wen||0)>0) parts.push(`<div style="font-size:12px;color:#4a5a7a;margin:2px 0">文名 ${Math.round(m.wen)}${m.wen>=40?'——"朱五爷一手好诗"，士林已有所闻':''}</div>`);
  // 所托
  const tasks=(m.tasks||[]).filter(t=>!t.done);
  if(tasks.length){
    parts.push(`<div style="margin:6px 0;padding:6px 8px;border:1px dashed #b09a6a;border-radius:6px"><b style="font-size:12.5px">街坊所托（${tasks.length}）</b>` +
      tasks.map(t=>`<div style="font-size:12px;color:#5a4526;margin-top:3px">· ${t.name}：${t.desc} <span style="color:#8a6a3a">（赴${ZN(t.zone)}可办）</span></div>`).join('') + '</div>');
  }
  // 奇货铺
  _qihuoRoll();
  const qh=m.qihuo, qhLeft=qh?qh.items.filter(i=>!i.sold).length:0;
  parts.push(`<button class="choice-btn" onclick="mifuQihuo()">琉璃厂 · 奇货铺<span class="hint">本季新到 ${qhLeft} 件——刀剑书画瓷器西洋器，可自藏，亦可赐大臣</span></button>`);
  // 内库奇货
  const goods=(m.goods||[]);
  if(goods.length) parts.push(`<button class="choice-btn" onclick="mifuGoods()">内库奇货（${goods.length} 件）<span class="hint">赐人、自藏、鉴宝——<span style="color:#a03a2a">有货未遣，可赐大臣</span></span></button>`);
  // 夜市开关
  if(left>0){
    if(!G._mfNight){
      parts.push(`<button class="choice-btn" onclick="_mfNightOn()">掌灯夜游<span class="hint">${(S.quarter||1)===1?'元宵灯市正盛——灯谜、鬼市、夜里才遇得着的人':'夜市鬼集、灯影人间——夜里才遇得着的人与事'}（亦占一次）</span></button>`);
    } else {
      parts.push(`<button class="choice-btn" onclick="_mfNightOff()">趁亮回街<span class="hint">不待夜深，且回白日街市</span></button>`);
    }
  }
  return parts.join('');
};
/* v234b：掌灯/回街给足过场——点一下要有一下子的动静（老板在案：点完没有反馈） */
G._mfNightOn = ()=>{
  G._mfNight=true;
  try{ sfx('luogu', 0.25); }catch(_){}
  const line={1:'元宵的夜是灯的夜——灯山一点，半城的人都涌上了街。',2:'端午前的夜风里有粽叶香，河边的灯一盏一盏亮起来。',3:'中秋夜，月亮升起来了，饼香混着桂花香，街上全是仰头的人。',4:'腊月的夜，哈气成霜——年货摊子点起气死风灯，越冷越热闹。'}[S.quarter||1];
  G._mfModal(`${G._mfBg('dajie')}<div style="position:relative"><h2>掌 灯</h2>
    <div class="report" style="font-size:14px;line-height:1.9">更鼓声起，街面上的铺子次第点灯。${line}<br><br>白日的京师收了场，<b>夜里的京师才刚开锣</b>——鬼市的影子、灯下的谜、宵夜摊的烟火气，还有只在夜里出来走动的人。你拢了拢衣领，走进灯影里。</div>
    <div style="text-align:center"><button class="btn small" onclick="mifuCity()">走进夜色</button></div></div>`, 'mifuCity()');
};
G._mfNightOff = ()=>{
  G._mfNight=false;
  G._mfModal(`${G._mfBg('dajie')}<div style="position:relative"><h2>趁亮回街</h2>
    <div class="report" style="font-size:14px;line-height:1.9">天光还大亮着。夜有夜的热闹，白日有白日的营生——<b>买菜归家的、下值散衙的、收摊盘算的</b>，白日里的京师，是另一番人间。</div>
    <div style="text-align:center"><button class="btn small" onclick="mifuCity()">回白日街市</button></div></div>`, 'mifuCity()');
};


/* ---------- 奇货铺（琉璃厂·白日，掌柜拍胸脯，有真有假） ---------- */
/* kind：刀剑 / 书画 / 瓷器 / 金玉 / 西洋奇器 —— 投其所好用；real:false 者掌柜也咬死是真——打眼不打眼，掌过眼才知道 */
const MFU_SHOP_POOL = [
  {kind:'刀剑', name:'戚家刀（旧军遗刃）', price:1.5, real:true, blurb:'刀身起脊，血槽犹存——据说是蓟镇老卒的后人拿出来卖的。'},
  {kind:'刀剑', name:'倭式打刀', price:2, real:true, blurb:'嘉靖间倭患时的战利品，鞘上镶螺钿，锋口无损。'},
  {kind:'书画', name:'唐解元仕女图', price:1, real:false, blurb:'掌柜咬定是唐伯虎真迹："你瞧这衣纹，这笔性！"——价钱倒是客气得反常。'},
  {kind:'书画', name:'董其昌行书册页', price:2.5, real:true, blurb:'思翁晚年字，墨气淋漓，有收藏印四方。掌柜说是从世家败落户里收来的。'},
  {kind:'书画', name:'《耕织图》旧刻全帙', price:0.8, real:true, blurb:'耕图织图各二十三幅，套印精工——农桑之本，全在这几十页里。'},
  {kind:'瓷器', name:'宣德青花缠枝莲纹碗', price:2.5, real:true, blurb:'苏麻离青发色浓艳，铁锈斑沉入胎骨——宣窑真品气象。'},
  {kind:'瓷器', name:'成化斗彩小杯', price:1.5, real:false, blurb:'杯薄如纸，彩料淡雅。掌柜压低声音：这是照着宫里出来的样子收的——言下之意，你品。'},
  {kind:'瓷器', name:'德化白瓷观音', price:1.2, real:true, blurb:'象牙白釉，衣纹如流水——闽中德化窑，何朝宗一路的手法。'},
  {kind:'金玉', name:'鎏金铜香炉（宣款式）', price:1.2, real:false, blurb:'压手沉实，皮壳枣红。掌柜赌咒是宣庙老炉——宣款是否真宣，买家自断。'},
  {kind:'金玉', name:'羊脂白玉带钩', price:2, real:true, blurb:'玉质温润如凝脂，龙首钩，工是苏州工。'},
  {kind:'金玉', name:'金累丝凤簪', price:1.5, real:false, blurb:'细金累丝，凤口衔珠。问是内造还是外造，掌柜笑而不答——笑得你心里没底。'},
  {kind:'西洋奇器', name:'自鸣钟（小座钟）', price:2.5, real:true, blurb:'泰西之物，到点自鸣，满京师也数得着的稀罕。发条还走得动。'},
  {kind:'西洋奇器', name:'千里镜', price:1.5, real:true, blurb:'西洋玻璃磨成，登高一望，十里内外如在目前——军中用得上。'},
  {kind:'西洋奇器', name:'万国坤舆图（利玛窦绘本）', price:1.2, real:true, blurb:'利西泰所绘世界全图之坊刻——原来天下之大，不止九州。'},
];
function _qihuoRoll(){
  const m=_m(), q=_qk();
  if(m.qihuo && m.qihuo.q===q) return;
  const pool=MFU_SHOP_POOL.slice();
  const items=[];
  for(let i=0;i<3 && pool.length;i++){
    const idx=Math.floor(Math.random()*pool.length);
    const src=pool.splice(idx,1)[0];
    items.push({id:'qh_'+q+'_'+i, kind:src.kind, name:src.name, price:src.price, blurb:src.blurb, real:src.real!==false, ghost:false, sold:false});   // v234b：铺货亦有膺品——掌柜咬死是真，real 随货暗记
  }
  m.qihuo={q, items};
}
G.mifuQihuo = ()=>{
  const m=_m(); _qihuoRoll();
  const rows=m.qihuo.items.map((it,i)=>{
    if(it.sold) return `<div class="ec-item" style="margin:6px 0;padding:8px 10px;border:1px solid #c9b083;border-radius:6px;opacity:.5"><b>${it.name}</b> <span class="hint">已为你所得</span></div>`;
    const afford=(S.neichu||0)>=it.price;
    return `<div class="ec-item" style="margin:6px 0;padding:8px 10px;border:1px solid #8a6a3a;border-radius:6px">
      <b>${it.name}</b> <span style="font-size:11px;border:1px solid #8a6a3a;border-radius:4px;padding:0 4px;color:#8a6a3a">${it.kind}</span>
      <div style="font-size:12px;color:#5a4526;margin:4px 0">${it.blurb}</div>
      <div style="font-size:12.5px">作价 <b>${it.price}</b> 万（内帑）　${afford?`<button class="btn small" onclick="mifuBuyShop(${i})">买 下</button>`:'<span class="hint">内帑不足</span>'}</div>
    </div>`;
  }).join('');
  G._mfModal(`${G._mfBg('dianshi')}<div style="position:relative"><h2>琉璃厂 · 奇货铺 <span style="font-size:12px;color:#8a6a3a">（内帑 ${Math.round((S.neichu||0)*10)/10} 万）</span></h2>
    <div class="report" style="font-size:12.5px">掌柜的是个笑面人："爷，小店的东西，件件有来路——买贵了您骂我，买假了您砸我招牌。"<br>
    <span style="color:#8a6a3a">掌柜拍胸脯说件件真品——可琉璃厂的水有多深，行里人都懂：<b>买下之物真假未鉴</b>，自留可请老朝奉【掌眼】，赐人则受赏者眼里立见分晓——真的，人情翻倍；假的，面上须不好看。</span></div>
    ${rows}
    <div style="text-align:center;margin-top:8px">${(m.goods||[]).length?'<button class="btn small" onclick="mifuGoods()">去看内库奇货</button>':''} <button class="btn small ghost" onclick="mifuCity()">回 街</button></div></div>`, 'mifuCity()');
};
G.mifuBuyShop = i=>{
  const m=_m(), it=m.qihuo.items[i];
  if(!it || it.sold) return;
  if((S.neichu||0)<it.price){ tip('内帑不足。'); return; }
  S.neichu=+(S.neichu-it.price).toFixed(1);
  it.sold=true;
  m.goods.push({id:it.id, kind:it.kind, name:it.name, price:it.price, real:it.real!==false, ghost:true});   // v234b：铺货真假未鉴——掌眼或赐人方见分晓（老板在案）
  clamp(); save();
  try{ sfx('yinzhang', 0.4); }catch(_){}
  G._mfModal(`${G._mfBg('dianshi')}<div style="position:relative"><h2>得 货</h2>
    <div class="report" style="font-size:14px;line-height:1.85">掌柜的唱个喏，亲手替你包好：<b>【${it.name}】</b>已收入内库。<br><br>
    <span style="color:#8a6a3a">掌柜咬死这是真东西——<b>真假未鉴</b>：自留可请老朝奉【掌眼】；赐人则受赏者眼里立见分晓，真的忠心大涨，假的面子上须不好看。文臣爱书画瓷器、武将爱刀剑西洋器、内臣爱金玉洋货、后宫爱金玉书画、勋贵爱刀剑金玉。</span></div>
    <div style="text-align:center"><button class="btn small" onclick="mifuGoods()">去赐人 / 掌眼</button> <button class="btn small ghost" onclick="mifuQihuo()">再看看</button></div></div>`, 'mifuQihuo()');
};

/* ---------- 鬼市（夜·琉璃厂，真假各半） ---------- */
const MFU_GHOST_POOL = [
  {kind:'瓷器', name:'"宋瓷"汝窑洗', price:1.5, blurb:'雨过天青色，摊主赌咒是汴梁老坑里出来的。'},
  {kind:'书画', name:'"王维"雪溪图', price:1, blurb:'绢本，墨色沉得住——只是王维的真迹，天下还剩几笔？'},
  {kind:'刀剑', name:'"汉剑"八面铁剑', price:1, blurb:'锈色自然，剑格有兽面纹——是哪朝的铁，只有剑自己知道。'},
  {kind:'金玉', name:'"宣宗御赐"金册一页', price:1.5, blurb:'金字犹亮，来路说得神乎其神。'},
  {kind:'瓷器', name:'"元青花"鬼谷子下山罐', price:1.5, blurb:'青花发色浓艳，人物生动——元青花存世几只，你心里有数。'},
  {kind:'书画', name:'"苏黄米蔡"手札一通', price:1, blurb:'字是好字，是不是那四家的，天知道。'},
  {kind:'金玉', name:'"和氏遗璧"残璧', price:1, blurb:'摊主说得眼泪都快下来了：传了四十代。'},
  {kind:'西洋奇器', name:'"法兰西贡"鼻烟壶', price:0.6, blurb:'料器画珐琅，工很细——哪年哪国的工，灯下看不清。'},
];

/* ---------- 内库奇货：赐人 / 自藏 / 鉴宝 ---------- */
G.mifuGoods = ()=>{
  const m=_m(), goods=m.goods||[];
  const rows=goods.map((g,i)=>{
    const state=g.ghost?'<span style="color:#6a4a6a">未鉴（真假待考）</span>':'<span style="color:#5a6a34">已鉴真品</span>';
    return `<div class="ec-item" style="margin:6px 0;padding:8px 10px;border:1px solid #8a6a3a;border-radius:6px">
      <b>${g.name}</b> <span style="font-size:11px;border:1px solid #8a6a3a;border-radius:4px;padding:0 4px;color:#8a6a3a">${g.kind}</span> ${state}
      <div style="margin-top:4px;font-size:12.5px"><button class="btn small" onclick="mifuGiftPick(${i})">赐 人</button> <button class="btn small ghost" onclick="mifuKeepGood(${i})">${g.ghost?'自留鉴藏（掌眼）':'自藏入库'}</button></div>
    </div>`;
  }).join('');
  G._mfModal(`${G._mfBg('dianshi')}<div style="position:relative"><h2>内库奇货（${goods.length} 件）</h2>
    <div class="report" style="font-size:12.5px;color:#8a6a3a">赐人须投其所好——文臣爱书画瓷器、武将爱刀剑西洋器、内臣爱金玉洋货、后宫爱金玉书画、皇子爱书画刀剑、勋贵爱刀剑金玉。<b>未鉴之物，真假要到受赏之人手里才见分晓</b>——真的，人情翻倍；假的，面上须不好看。</div>
    ${rows||'<div class="report">库中空空。</div>'}
    <div style="text-align:center;margin-top:8px"><button class="btn small ghost" onclick="mifuCity()">回 街</button></div></div>`, 'mifuCity()');
};
G.mifuKeepGood = i=>{
  const m=_m(), g=m.goods[i]; if(!g) return;
  m.goods.splice(i,1);
  let out='';
  if(g.ghost){
    if(g.real){ out=`你寻了琉璃厂的老朝奉掌眼——老朝奉捧着看了半炷香，手都在抖："爷，这是真东西。"【${g.name}】收入内府陈设，传之后世。`; m.chenshe=(m.chenshe||[]); m.chenshe.push(g.name); G._mfCodexGet('qh_jianbao'); }
    else { out=`老朝奉只瞥了一眼，把东西推了回来，说了两个字："新的。"你哑然失笑——打眼的学费，交得值。【${g.name}】随手赏了随从小黄门。`; }
  } else {
    out=`【${g.name}】收入内府陈设——闲暇时取出来看看，亦是人间清乐。`; m.chenshe=(m.chenshe||[]); m.chenshe.push(g.name);
  }
  save(); tip(out, 4200); G.mifuGoods();
};

/* v234：官员详情页【御赐奇货】——从官员档册直接择库中一物赐之，事毕回到该员档册（老板在案：赏赐要提醒清楚） */
G.mifuGiftFor = pid=>{
  const m=_m(), goods=m.goods||[];
  const o=(S.officials||[]).find(x=>x.id===pid); if(!o) return;
  if(!goods.length){ tip('内库奇货空空——去琉璃厂鬼市或奇货铺淘换些，再来赏人。'); return; }
  G._mfGiftPid=pid;
  const rows=goods.map((g,i)=>{
    const state=g.ghost?'<span style="color:#6a4a6a">未鉴（真假难说）</span>':'<span style="color:#5a6a34">铺里真品</span>';
    return `<div class="ec-item" style="margin:6px 0;padding:8px 10px;border:1px solid #8a6a3a;border-radius:6px">
      <b>${g.name}</b> <span style="font-size:11px;border:1px solid #8a6a3a;border-radius:4px;padding:0 4px;color:#8a6a3a">${g.kind}</span> ${state}
      <div style="margin-top:4px;font-size:12.5px"><button class="btn small" onclick="mifuGiftForDo(${i})">赐与 ${o.name}</button></div>
    </div>`;
  }).join('');
  G._mfModal(`${G._mfBg('dianshi')}<div style="position:relative"><h2>御赐奇货 · 赐 ${o.name}</h2>
    <div class="report" style="font-size:12.5px;color:#8a6a3a">自内库择一物赐<b>${o.name}</b>（${o.pos||'在朝'}）——投其所好者情更厚：${/总兵|督师|经略|参将|守备|提督/.test(o.pos||'')?'武将爱刀剑、西洋奇器':(o.persona==='eunuch'||/太监|司礼|内侍|东厂|秉笔|掌印/.test(o.pos||''))?'内臣爱金玉、西洋奇器':'文臣爱书画、瓷器'}。未鉴之物，真假到其手里方见分晓。</div>
    ${rows}
    <div style="text-align:center;margin-top:8px"><button class="btn small ghost" onclick="openOfficial('${String(pid).replace(/'/g,"\\'")}')">且 收 回</button></div></div>`, "openOfficial('"+String(pid).replace(/'/g,"\\'")+"')");
};
G.mifuGiftForDo = i=>{
  const m=_m(), g=m.goods[i]; if(!g) return;
  const pid=G._mfGiftPid, o=(S.officials||[]).find(x=>x.id===pid); if(!o) return;
  m.goods.splice(i,1);
  const cat = /总兵|督师|经略|参将|守备|提督/.test(o.pos||'')?'wujiang':(o.persona==='eunuch'||/太监|司礼|内侍|东厂|秉笔|掌印/.test(o.pos||''))?'neichen':'wenchen';
  const real = g.ghost ? !!g.real : true;
  const match = ({wenchen:['书画','瓷器'], wujiang:['刀剑','西洋奇器'], neichen:['金玉','西洋奇器']})[cat]||[];
  const bonus = (real && match.indexOf(g.kind)>=0) ? 3 : 0;
  const delta = real ? (6+bonus) : -2;
  o.loyalty=Math.max(0,Math.min(100,(o.loyalty===undefined?50:o.loyalty)+delta));
  let verdict='';
  if(real){
    verdict = bonus>0
      ? `${o.name}双手接过，翻来覆去地看，爱不释手——正中下怀。当场拜谢："陛下知我。"（忠心+${delta}）`
      : `${o.name}接过细看，郑重拜谢——御赐之物，自是体面。（忠心+${delta}）`;
  } else {
    verdict = `${o.name}接过，翻来覆去看了两遍，脸色微微一僵，随即拜倒谢恩——谢得字正腔圆，滴水不漏。只是退出去时，你瞥见他把那东西递还给随从的动作，快了些。<br><span class="warn">是假的。人家门清，嘴上不说。（忠心${delta}）</span>`;
  }
  S.log=S.log||[]; S.log.push('赐【'+g.name+'】与'+o.name);
  clamp(); save();
  try{ sfx(real?'yinzhang':'luogu', 0.4); }catch(_){}
  G._mfModal(`${G._mfBg('dianshi')}<div style="position:relative"><h2>赐 物</h2>
    <div class="report" style="font-size:14px;line-height:1.85">内府捧着<b>【${g.name}】</b>（${g.kind}）送去了。<br><br>${verdict}</div>
    <div style="text-align:center"><button class="btn small" onclick="openOfficial('${String(pid).replace(/'/g,"\\'")}')">回其档册</button></div></div>`, "openOfficial('"+String(pid).replace(/'/g,"\\'")+"')");
};
/* 收礼对象：六类 */
function _giftTargets(cat){
  const out=[];
  if(cat==='hougong'){ (S.haremLadies||[]).filter(l=>!l.dead).forEach(l=>out.push({id:l.id, name:l.title+' '+l.name})); }
  else if(cat==='huangzi'){ (S.princes||[]).filter(p=>!p.dead).forEach(p=>out.push({id:p.name, name:(p.title||'皇子')+' '+p.name})); }
  else if(cat==='neichen'){ (S.officials||[]).filter(o=>!o.dead&&!o.jailed&&(o.persona==='eunuch'||/太监|司礼|内侍|东厂|秉笔|掌印/.test(o.pos||''))).slice(0,10).forEach(o=>out.push({id:o.id, name:(o.pos||'内侍')+' '+o.name})); }
  else if(cat==='wujiang'){ (S.officials||[]).filter(o=>!o.dead&&!o.jailed&&(o.postRole==='总兵'||/总兵|督师|经略|参将|守备|提督/.test(o.pos||''))).slice(0,10).forEach(o=>out.push({id:o.id, name:(o.pos||'武将')+' '+o.name})); }
  else if(cat==='wenchen'){ (S.officials||[]).filter(o=>!o.dead&&!o.jailed&&o.persona!=='eunuch'&&o.postRole!=='总兵'&&!(/总兵|督师|经略|参将|守备|提督|太监|司礼|内侍|东厂|秉笔|掌印/.test(o.pos||''))).slice(0,12).forEach(o=>out.push({id:o.id, name:(o.pos||'文臣')+' '+o.name})); }
  else if(cat==='xungui'){ (S.nobles||[]).filter(n=>!n.dead).forEach(n=>out.push({id:n.id, name:n.house+' '+n.name})); }
  return out;
}
const GIFT_CATS = [['wenchen','文 臣'],['wujiang','武 将'],['neichen','内 臣'],['hougong','后 宫'],['huangzi','皇 子'],['xungui','勋 贵']];
G.mifuGiftPick = i=>{
  const m=_m(), g=m.goods[i]; if(!g) return;
  G._mfGiftIdx=i;
  const cats=GIFT_CATS.map(c=>{ const n=_giftTargets(c[0]).length; return `<button class="choice-btn" ${n?`onclick="mifuGiftCat('${c[0]}')"`:'style="opacity:.45;cursor:default"'}>${c[1]}<span class="hint">${n?'可择 '+n+' 人':'暂无合适之人'}</span></button>`; }).join('');
  G._mfModal(`${G._mfBg('dianshi')}<div style="position:relative"><h2>赐【${g.name}】——赐予何人？</h2>
    <div class="report" style="font-size:12.5px;color:#8a6a3a">${g.ghost?'此物真假未鉴——受赏之人是会看货的：真的，人情翻倍；假的，面上须不好看。':'此物系铺里真品。'}择人而赐，投其所好者情更厚。</div>
    ${cats}
    <div style="text-align:center;margin-top:6px"><button class="btn small ghost" onclick="mifuGoods()">且 收 回</button></div></div>`, 'mifuGoods()');
};
G.mifuGiftCat = cat=>{
  const list=_giftTargets(cat);
  G._mfGiftCat=cat;
  const rows=list.map(p=>`<button class="choice-btn" onclick="mifuGiftDo('${String(p.id).replace(/'/g,"\\'")}')">${p.name}</button>`).join('');
  G._mfModal(`${G._mfBg('dianshi')}<div style="position:relative"><h2>赐与何人</h2>
    ${rows||'<div class="report">暂无合适之人。</div>'}
    <div style="text-align:center;margin-top:6px"><button class="btn small ghost" onclick="mifuGiftPick(window._mfGiftIdx)">换一类人</button></div></div>`, 'mifuGiftPick(window._mfGiftIdx)');
};
G.mifuGiftDo = pid=>{
  const m=_m(), i=G._mfGiftIdx, g=m.goods[i]; if(!g) return;
  const cat=G._mfGiftCat;
  m.goods.splice(i,1);
  const real = g.ghost ? !!g.real : true;
  const match = ({wenchen:['书画','瓷器'], wujiang:['刀剑','西洋奇器'], neichen:['金玉','西洋奇器'], hougong:['金玉','书画'], huangzi:['书画','刀剑'], xungui:['刀剑','金玉']})[cat]||[];
  const bonus = (real && match.indexOf(g.kind)>=0) ? 3 : 0;
  const delta = real ? (6+bonus) : -2;
  let who='', verdict='';
  const applyOff = (o)=>{
    o.loyalty=Math.max(0,Math.min(100,(o.loyalty===undefined?50:o.loyalty)+delta));
    who=(o.pos||'')+o.name;
  };
  if(cat==='hougong'){
    const l=(S.haremLadies||[]).find(x=>x.id===pid); if(l){ l.favor=Math.max(0,Math.min(100,(l.favor||50)+delta)); who=l.title+' '+l.name; }
  } else if(cat==='huangzi'){
    const p=(S.princes||[]).find(x=>x.name===pid); if(p){ p.qin=Math.max(0,Math.min(100,(p.qin===undefined?50:p.qin)+delta)); who=(p.title||'皇子')+' '+p.name; }
  } else if(cat==='xungui'){
    const n=(S.nobles||[]).find(x=>x.id===pid); if(n){ n.loy=Math.max(0,Math.min(100,(n.loy||50)+delta)); who=n.house+' '+n.name; }
  } else {
    const o=(S.officials||[]).find(x=>x.id===pid); if(o) applyOff(o);
  }
  if(real){
    verdict = bonus>0
      ? `${who}双手接过，翻来覆去地看，爱不释手——正中下怀。当场拜谢："陛下知我。"（${delta>0?'+':''}${delta}）`
      : `${who}接过细看，郑重拜谢——御赐之物，自是体面。（+${delta}）`;
  } else {
    verdict = `${who}接过，翻来覆去看了两遍，脸色微微一僵，随即拜倒谢恩——谢得字正腔圆，滴水不漏。只是退出去时，你瞥见他把那东西递还给随从的动作，快了些。<br><span class="warn">是假的。人家门清，嘴上不说。（${delta}）</span>`;
  }
  clamp(); save();
  try{ sfx(real?'yinzhang':'luogu', 0.4); }catch(_){}
  G._mfModal(`${G._mfBg('dianshi')}<div style="position:relative"><h2>赐 物</h2>
    <div class="report" style="font-size:14px;line-height:1.85">内府捧着<b>【${g.name}】</b>（${g.kind}）送去了。<br><br>${verdict}</div>
    <div style="text-align:center"><button class="btn small" onclick="${(m.goods||[]).length?'mifuGoods()':'mifuCity()'}">${(m.goods||[]).length?'再 赐':'回 街'}</button></div></div>`, (m.goods||[]).length?'mifuGoods()':'mifuCity()');
};

/* ---------- 斗诗酒令（唐诗宋词，三轮夺魁） ---------- */
const MFU_POEMS = [
  {q:'海日生残夜', a:'江春入旧年', w:['江清月近人','风正一帆悬']},
  {q:'无边落木萧萧下', a:'不尽长江滚滚来', w:['不尽长江日夜流','万里悲秋常作客']},
  {q:'春江潮水连海平', a:'海上明月共潮生', w:['江畔何人初见月','天涯共此时']},
  {q:'大漠孤烟直', a:'长河落日圆', w:['长河入海流','关山度若飞']},
  {q:'鸡声茅店月', a:'人迹板桥霜', w:['槲叶落山路','客行悲故乡']},
  {q:'疏影横斜水清浅', a:'暗香浮动月黄昏', w:['寒枝拣尽不肯栖','梨花院落溶溶月']},
  {q:'星垂平野阔', a:'月涌大江流', w:['江流天地外','山随平野尽']},
  {q:'山随平野尽', a:'江入大荒流', w:['月涌大江流','云生结海楼']},
  {q:'吴楚东南坼', a:'乾坤日夜浮', w:['阴阳割昏晓','气蒸云梦泽']},
  {q:'气蒸云梦泽', a:'波撼岳阳城', w:['乾坤日夜浮','江流石不转']},
  {q:'野旷天低树', a:'江清月近人', w:['江春入旧年','风鸣两岸叶']},
  {q:'明月松间照', a:'清泉石上流', w:['清泉涧底鸣','竹喧归浣女']},
  {q:'行到水穷处', a:'坐看云起时', w:['返景入深林','卧听松风起']},
  {q:'漠漠水田飞白鹭', a:'阴阴夏木啭黄鹂', w:['阴阴夏木啭黄莺','隐隐飞桥隔野烟']},
  {q:'桃李春风一杯酒', a:'江湖夜雨十年灯', w:['江湖夜雨十年心','巴山夜雨涨秋池']},
  {q:'落花人独立', a:'微雨燕双飞', w:['微雨燕双归','细雨鱼儿出']},
  {q:'细雨鱼儿出', a:'微风燕子斜', w:['微雨燕双飞','轻风蝴蝶舞']},
  {q:'沾衣欲湿杏花雨', a:'吹面不寒杨柳风', w:['隔叶黄鹂空好音','映阶碧草自春色']},
  {q:'小楼一夜听春雨', a:'深巷明朝卖杏花', w:['客舍青青柳色新','深巷清晨卖杏花']},
  {q:'纸上得来终觉浅', a:'绝知此事要躬行', w:['书到用时方恨少','少年易老学难成']},
  {q:'山重水复疑无路', a:'柳暗花明又一村', w:['峰回路转不见君','轻舟已过万重山']},
  {q:'不识庐山真面目', a:'只缘身在此山中', w:['远近高低各不同','横看成岭侧成峰']},
  {q:'欲把西湖比西子', a:'淡妆浓抹总相宜', w:['湖光山色两相和','水光潋滟晴方好']},
  {q:'竹外桃花三两枝', a:'春江水暖鸭先知', w:['春江水暖鸭先戏','萎蒿满地芦芽短']},
  {q:'等闲识得东风面', a:'万紫千红总是春', w:['百般红紫斗芳菲','万紫千红总是情']},
  {q:'问渠那得清如许', a:'为有源头活水来', w:['天光云影共徘徊','为有源头清水来']},
  {q:'不畏浮云遮望眼', a:'自缘身在最高层', w:['会当凌绝顶','一览众山小']},
  {q:'会当凌绝顶', a:'一览众山小', w:['一览众山低','众山一览小']},
  {q:'海上生明月', a:'天涯共此时', w:['天涯共此夜','江清月近人']},
  {q:'露从今夜白', a:'月是故乡明', w:['月是故乡圆','秋草独寻人去后']},
  {q:'烽火连三月', a:'家书抵万金', w:['城春草木深','白头搔更短']},
  {q:'感时花溅泪', a:'恨别鸟惊心', w:['恨别鸟惊魂','鸟鸣山更幽']},
  {q:'白头搔更短', a:'浑欲不胜簪', w:['浑欲不胜冠','拔剑四顾心茫然']},
  {q:'细草微风岸', a:'危樯独夜舟', w:['危樯独夜行','星垂平野阔']},
  {q:'江碧鸟逾白', a:'山青花欲燃', w:['山青花欲红','迟日江山丽']},
  {q:'迟日江山丽', a:'春风花草香', w:['春风花草芳','泥融飞燕子']},
  {q:'两个黄鹂鸣翠柳', a:'一行白鹭上青天', w:['一行白鹭上青云','门泊东吴万里船']},
  {q:'窗含西岭千秋雪', a:'门泊东吴万里船', w:['门泊东吴客满船','一行白鹭上青天']},
  {q:'身无彩凤双飞翼', a:'心有灵犀一点通', w:['心有灵犀半点通','春蚕到死丝方尽']},
  {q:'春蚕到死丝方尽', a:'蜡炬成灰泪始干', w:['蜡炬成灰泪始流','晓镜但愁云鬓改']},
  {q:'相见时难别亦难', a:'东风无力百花残', w:['别时容易见时难','多情自古伤离别']},
  {q:'曾经沧海难为水', a:'除却巫山不是云', w:['除却巫山不见云','取次花丛懒回顾']},
  {q:'沉舟侧畔千帆过', a:'病树前头万木春', w:['病树前头万木新','芳林新叶催陈叶']},
  {q:'芳林新叶催陈叶', a:'流水前波让后波', w:['流水前波逐后波','今人不见古时月']},
  {q:'旧时王谢堂前燕', a:'飞入寻常百姓家', w:['飞入寻常百姓门','乌衣巷口夕阳斜']},
  {q:'商女不知亡国恨', a:'隔江犹唱后庭花', w:['隔江犹唱后庭曲','烟笼寒水月笼沙']},
  {q:'黑云压城城欲摧', a:'甲光向日金鳞开', w:['山雨欲来风满楼','甲光向晚金鳞开']},
  {q:'山雨欲来风满楼', a:'溪云初起日沉阁', w:['黑云压城城欲摧','鸟下绿芜秦苑夕']},
  {q:'春潮带雨晚来急', a:'野渡无人舟自横', w:['野渡无人水自流','小舟从此逝']},
  {q:'二十四桥明月夜', a:'玉人何处教吹箫', w:['玉人何处教吹笛','烟花三月下扬州']},
];
function _poemBuildRound(ev){
  const P=G._poem, i=P.i, p=P.list[i];
  const opts=[{t:p.a,ok:1},{t:p.w[0]},{t:p.w[1]}];
  for(let k=opts.length-1;k>0;k--){ const j=Math.floor(Math.random()*(k+1)); const tmp=opts[k];opts[k]=opts[j];opts[j]=tmp; }
  ev.nodes['r'+(i+1)] = {
    txt:C=>`${i===0?'酒令官击盏一声，满座安静下来——':'<b>好！</b>'+(i===1?'酒令官来了兴致，再添一句——':'决胜之句，满座屏息——')}<br><br><b style="font-size:15px">「${p.q}」</b><br><br>请对下句。`,
    choices: opts.map(o=>({
      t:o.t, hint:'',
      fx:C=>{
        const m=_m();
        if(o.ok){
          P.win++; P.i++;
          if(P.i<3){ _poemBuildRound(ev); return ['对得好！满座轰然叫好。','妙对！连酒令官都拍了案。','一句既出，四坐皆惊。'][Math.floor(Math.random()*3)]; }
          m.wen=(m.wen||0)+15; C.know(3);
          m.goods.push({id:'mobao_'+_qk()+'_'+Math.floor(Math.random()*999), kind:'书画', name:'墨宝诗笺（'+p.a.slice(0,5)+'…）', price:0, real:true, ghost:false, poem:1});
          G._mfCodexGet('fw_doushi');
          return '三句皆中！满座起立，酒令官把令旗双手奉上："爷这肚子里，是装了全唐的！"——<b>文会夺魁</b>。主人赠<b>【墨宝诗笺】</b>一卷（已入内库奇货，可赐文臣、可自藏），逢人便夸朱五爷好才学。（文名+15 · 相识度+3）';
        }
        m.wen=(m.wen||0)+(P.win>=2?3:1);
        return '你话音落地，酒令官摇头："差矣——当是「'+p.a+'」。"满座哄笑，有人替你惋惜。斗诗输了，脸上却也不甚挂不住——这种场子，输得起才算雅士。（文名+'+(P.win>=2?3:1)+'）';
      },
      next: (o.ok && i<2) ? 'r'+(i+2) : undefined
    }))
  };
}

/* ---------- 灯谜（元宵夜市，三盏夺彩） ---------- */
const MFU_RIDDLES = [
  {q:'一口咬掉牛尾巴（打一字）', a:'告', w:['午','生']},
  {q:'皇帝新衣（打一字）', a:'袭', w:['袍','龙']},
  {q:'半部春秋（打一字）', a:'秦', w:['香','秣']},
  {q:'格外大方（打一字）', a:'回', w:['因','园']},
  {q:'需要上面，留下下面（打一字）', a:'而', w:['雷','耍']},
  {q:'十五的月亮（打一成语）', a:'正大光明', w:['花好月圆','团团圆圆']},
  {q:'鲁达当和尚（打一成语）', a:'半路出家', w:['剃发为僧','无法无天']},
  {q:'哑巴打手势（打一成语）', a:'不言而喻', w:['指手画脚','心照不宣']},
  {q:'举重比赛（打一成语）', a:'斤斤计较', w:['轻而易举','举足轻重']},
  {q:'会计（打一成语）', a:'足智多谋', w:['精打细算','明察秋毫']},
  {q:'石榴成熟（打一成语）', a:'皮开肉绽', w:['瓜熟蒂落','笑口常开']},
  {q:'炒一半，熘一半，烧一半（打一字）', a:'焱', w:['炎','燚']},
];
function _riddleBuildRound(ev){
  const P=G._riddle, i=P.i, p=P.list[i];
  const opts=[{t:p.a,ok:1},{t:p.w[0]},{t:p.w[1]}];
  for(let k=opts.length-1;k>0;k--){ const j=Math.floor(Math.random()*(k+1)); const tmp=opts[k];opts[k]=opts[j];opts[j]=tmp; }
  ev.nodes['d'+(i+1)] = {
    txt:C=>`${i===0?'灯棚下挂一排彩灯笼，摊主笑眯眯指给你看——':'<b>中了！</b>'+(i===1?'摊主又摘下一盏——':'最后一盏，夺彩在此一猜——')}<br><br><b style="font-size:15px">「${p.q}」</b>`,
    choices: opts.map(o=>({
      t:o.t, hint:'',
      fx:C=>{
        const m=_m();
        if(o.ok){
          P.win++; P.i++;
          if(P.i<3){ _riddleBuildRound(ev); return ['摊主把灯往你手里一塞："爷好心思！"','四下一片喝彩——猜得漂亮！'][Math.floor(Math.random()*2)]; }
          m.goods.push({id:'dengcai_'+_qk(), kind:'金玉', name:'元宵灯彩（走马灯）', price:0, real:true, ghost:false});
          G._mfCodexGet('fw_dengshi'); C.know(2); C.city(1,1);
          return '三谜皆中！摊主把最大的那盏<b>走马灯</b>取下来，亲手点上蜡烛递给你："灯彩归爷了——年年上元，图个好彩头！"灯影里的人都在笑。（得【元宵灯彩】· 繁华+1 · 民气+1 · 相识度+2）';
        }
        return '摊主笑道："客官，再想想？——谜底是「'+p.a+'」。"你哈哈一笑，把彩头钱搁下。灯影摇曳，猜谜图的是个乐呵。';
      },
      next: (o.ok && i<2) ? 'd'+(i+2) : undefined
    }))
  };
}

/* ---------- 海捕文书 ---------- */
const MFU_WANTED = [
  {id:'w_lyr', name:'李二麻子', crime:'劫皇杠的积年大盗，手上两条镖师人命', reward:2, zone:'tianqiao'},
  {id:'w_zk',  name:'张鹞子',   crime:'翻墙入室的大偷，专偷官宦人家', reward:1, zone:'badahu'},
  {id:'w_hg',  name:'花拐婆',   crime:'拐卖人口的拐子头，十几条命债', reward:2, zone:'zhengyang'},
  {id:'w_js',  name:'假善人周三', crime:'冒充善堂募捐，骗了半个城', reward:1, zone:'chaguan'},
  {id:'w_jd',  name:'金刀刘五', crime:'私盐巨枭，拒捕伤过捕快', reward:2, zone:'jiuguan'},
  {id:'w_ys',  name:'夜游神侯七', crime:'掘坟盗墓的贼，连藩王陵的陪葬都动过', reward:2, zone:'liuli'},
];

/* ---------- 扩展事件池：斗诗 / 海捕 / 奇遇 / 节日 / 名声 ---------- */
const MFU_EXTRA = [
  {id:'doushi', zone:['jiuguan','badahu'], w:7, know:2, nodes:{
    start:{ txt:C=>`里间一桌酒席正热闹——原来是几个落第举子与清客在<b>斗诗行令</b>，输的罚酒三杯。见你进门，为首的起身一揖："${C.call||'这位爷'}，可肯赏脸接三句？接上三句，魁首的彩头就是您的。"`,
      choices:[
        {t:'接招', hint:'三轮定胜负——全胜有大彩头', fx:C=>{ const ev=G._mifuEv; const pool=MFU_POEMS.slice(); const list=[]; for(let k=0;k<3;k++){ list.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]); } G._poem={list, i:0, win:0}; _poemBuildRound(ev); return '你掸掸袖子入座："请。"'; }, next:'r1'},
        {t:'婉拒，看会儿热闹', hint:'相识度+1', fx:C=>{ C.know(1); return '你笑着摆手，拣了个旁听的位置。听他们对了半个时辰——有人语惊四座，有人当场卡壳被罚得直灌酒，满屋子书卷气混着酒气，倒也快活。'; }}
      ]}}
  },
  {id:'haibu_post', zone:['shuntian'], w:8, know:1, noSee:1, cond:()=>!_m().wanted, nodes:{
    start:{ txt:C=>`顺天府影壁上新贴了一张<b>海捕文书</b>，浆糊还没干透。一群闲人围着指指点点——画影图形，赏格开得不小。`,
      choices:[
        {t:'上前细看', hint:'看看是哪个亡命之徒', next:'see', fx:C=>{ return '你挤进人堆，抬头看那张榜——'; }},
        {t:'不看，走吧', hint:'官差的事，官差办', fx:C=>{ return '你扫了一眼人群，转身走了。捉贼是衙门的事——只是这年头，衙门的事，办成的有几件？'; }}
      ]},
    see:{ txt:C=>{
        const w=MFU_WANTED[Math.floor(Math.random()*MFU_WANTED.length)];
        _m()._wantedPick=w.id;
        return `榜上写的明白：<b>${w.name}</b>——${w.crime}。赏格 <b>${w.reward} 万两</b>。有老者啐了一口："这东西还在外头晃，衙门是吃干饭的！"`;
      },
      choices:[
        {t:'记下这张脸', hint:'此后逛街或撞见——拿人有赏，放人结缘', fx:C=>{ const m=_m(); m.wanted=MFU_WANTED.find(x=>x.id===m._wantedPick)||MFU_WANTED[0]; delete m.seen['haibu_post']; return '你把那人的眉眼特征记在了心里。揭榜是要担干系的，你不揭——但若叫你在街面上撞见了，那就是另一回事了。'; }},
        {t:'事不关己', hint:'走吧', fx:C=>{ delete _m().seen['haibu_post']; return '你摇摇头走了。身后有人叹："世风日下，贼都拿到城门脸上了。"'; }}
      ]}}
  }
];

/* 海捕撞见：六个热区各挂一件（按榜文所指的藏身处触发） */
['chaguan','jiuguan','liuli','tianqiao','zhengyang','badahu'].forEach(z=>{
  MFU_EXTRA.push({id:'haibu_enc_'+z, zone:[z], w:9, know:2, noSee:1,
    cond:()=>{ const m=_m(); return !!(m.wanted && m.wanted.zone===z); },
    nodes:{ start:{ txt:C=>{ const w=_m().wanted; return `人群里一张脸，与海捕文书上的画影图形对上了——<b>${w.name}</b>！此人${w.crime}。他还没瞧见你。`; },
      choices:[
        {t:'喝破他，拿人！', hint:'民心+2 · 赏银入内帑 · 仁义+2', ry:2, fx:C=>{
           const m=_m(), w=m.wanted; if(!w) return '那人早已混入人群，不见了踪影。';
           m.wanted=null; delete m.seen['haibu_enc_'+z];
           S.people=Math.min(100,(S.people||50)+2); S.neichu=+((S.neichu||0)+(w.reward||1)).toFixed(1);
           return `你一声喝破，左右闲汉早看此人不顺眼，一拥而上按住了。顺天府捕快赶来，验明正身——<b>${w.name}</b>落网。赏银照格发下（内帑+${w.reward}），围观百姓拍手称快："朱五爷好眼力！"`; }},
        {t:'不动声色，放他过去', hint:'结一善缘——六季后或有后账', fx:C=>{
           const m=_m(), w=m.wanted; if(!w) return '那人早已混入人群，不见了踪影。';
           m.wanted=null; delete m.seen['haibu_enc_'+z];
           C.chain('haibu','free_'+w.id, 6); C.know(1);
           return `你侧过身，让他从你身边挤了过去。他走出十几步，忽然回头看了你一眼——那一眼里有惊、有疑，还有一点说不明白的东西。`; }}
      ]}}
  });
});
/* 海捕放走的后账：六季后，报恩或陌路 */
function _haibuChainReg(){
  const CH=G._MFU_CHAINS||{};
  MFU_WANTED.forEach(w=>{
    CH['haibu:free_'+w.id] = { id:'haibu_back_'+w.id, zone:['chaguan','jiuguan','liuli','tianqiao','zhengyang','badahu','shuntian'], know:2, nodes:{
      start:{ txt:C=>`一个汉子迎面拦住你，纳头便拜——你认出他来了：<b>${w.name}</b>。当年你放他那一马，他记到今天。`,
        choices:[
          {t:'扶他起来', hint:'江湖人，江湖义', fx:C=>{
             const r=Math.random();
             if(r<0.5){ const g={id:'xie_'+_qk(), kind:'刀剑', name:w.name.split('')[0]+'某所赠短刃', price:0, real:true, ghost:false}; _m().goods.push(g); return '"恩公！"他磕了三个头，从怀里掏出一把短刃双手奉上——"这回是正经来路，我金盆洗手了。"（得【'+g.name+'】，已入内库）'; }
             S.intel=Math.min(100,(S.intel||50)+3);
             return '"恩公，如今我洗手上岸了。"他压低声音，把这些年道上的见闻拣要紧的与你说了——哪里要乱、哪个官贪、哪路人马在聚。（厂卫+3）'; }},
          {t:'"你既重新做人，好自为之。"', hint:'仁义+2 · 相识度+2', ry:2, fx:C=>{ C.know(2); return '他重重磕了个头："恩公一句话，我记一辈子。"转身走进人堆，再没回头。'; }}
        ]}}
    };
  });
}
_haibuChainReg();

/* ---------- 奇遇（极低概率·大彩头·长链） ---------- */
MFU_EXTRA.push(
  {id:'qy_taiguan', zone:['tianqiao','zhengyang'], w:1.5, know:3, once:1, nodes:{
    start:{ txt:C=>`桥洞底下缩着个乞丐，四十来岁，面皮白净得不像要饭的。他伸手讨钱时你瞥见他的手腕——<b>虎口处一点靛青的宫花刺字</b>，那是宫里匠作监出身的记号。再听他说话，一口官话字正腔圆，尾音却下意识往上挑……你的心跳快了半拍。`,
      choices:[
        {t:'不动声色，丢下一锭银子', hint:'鱼儿咬钩，先得下饵', next:'probe', fx:C=>{ return '那人捧着银子千恩万谢，抬头看你时，眼里闪过一丝精光——是宫里练出来的察言观色。'; }},
        {t:'扭头就走', hint:'宫里逃出来的，沾不得', fx:C=>{ return '你走出十几步，回头望了一眼——那人还在原地看你，眼神说不上是失望还是讥讽。宫里的事，沾上了就是漩涡。'; }}
      ]},
    probe:{ txt:C=>`你在旁边的面摊坐下，要了两碗面，推了一碗过去。那人狼吞虎咽吃完，忽然低声道："爷不是一般人。"他自称<b>小德子</b>，乾清宫当差十年，前年内帑失窃案里替人背了锅，连夜逃出宫来。"宫里的事，没有奴才不知道的。"`,
      choices:[
        {t:'"说说看，宫里如今什么光景。"', hint:'听听另一个视角的紫禁城', next:'tell', fx:C=>{ return '小德子左右看看，压低了声音——'; }},
        {t:'亮明身份，劝他回宫自首', hint:'险着——他若嚷出去呢', next:'leak', fx:C=>{ return '你盯着他的眼睛，缓缓说出了三个字。他脸上的血色瞬间褪得干干净净。'; }}
      ]},
    tell:{ txt:C=>`小德子说了半个时辰：哪个管事的牌子在外面放高利贷、尚膳监的采买吃了几成回扣、司礼监那位最近跟谁走得近……桩桩件件，全是邸报上永远见不着的东西。你听得后背发凉，又听得如获至宝。`,
      choices:[
        {t:'厚厚赏他，让他隐姓埋名', hint:'内帑−2 · 厂卫+4 · 仁义+2', ry:2, fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-2); S.intel=Math.min(100,(S.intel||50)+4); C.npc('xiaodezi','逃宫的小德子'); C.chain('xiaodezi','gone',8); return '你推过一锭金子："出城去，往南走，别再回来。"小德子抱着金子嚎啕大哭，磕了三个头，消失在人流里。他说的那些话，够你回去查一阵子了。（厂卫+4）'; }},
        {t:'记下人证，密交厂卫', hint:'厂卫+6 · 阎罗+2——他活不过这个冬天', yl:2, fx:C=>{ S.intel=Math.min(100,(S.intel||50)+6); return '你温言稳住他，约好三日后还在这里见面。转身，你把这一切都写进了给厂卫的密谕——宫闱秘辛要紧，知秘的嘴更要紧。三日后，小德子没有等来你。（厂卫+6）'; }}
      ]},
    leak:{ txt:C=>`小德子扑通跪下，浑身筛糠："皇……"你一把捂住他的嘴。半晌，他平静下来，惨笑道："奴才这条命，本就是万岁爷的。"`,
      choices:[
        {t:'赦其罪，密遣回宫为内应', hint:'厂卫+5 · 宫里多一双耳朵', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+5); C.chain('xiaodezi','mole',10); return '"朕赦你。"你写下几个字塞进他手里，"回去，该干什么干什么——朕要知道宫里每天的风吹草动。"小德子捧着那张纸，像捧着自己的命。（厂卫+5，宫中添一耳目）'; }},
        {t:'终究不忍，赠金放他逃生', hint:'内帑−1 · 仁义+3', ry:3, fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-1); return '你叹了口气，把银子塞进他手里："就当今日没遇见过。"小德子怔怔看了你许久，忽然重重磕了个头，一句话没说，起身走了。'; }}
      ]}
  }},
  {id:'qy_jesuit', zone:['liuli','chaguan'], w:1.5, know:3, once:1, nodes:{
    start:{ txt:C=>`铺子角落里坐着个深目高鼻的<b>西洋人</b>，穿一身半旧的儒服，正捧着一卷《几何原本》与掌柜的比划。见你看他，他起身行了个标准的中式揖："在下汤若望会中兄弟，邬若瑟。从澳门来，想去京师——去看汤若望神父。"`,
      choices:[
        {t:'与他攀谈西学', hint:'泰西之学，或有用处', next:'talk', fx:C=>{ return '邬若瑟大喜，搬了凳子请你坐——'; }},
        {t:'夷人入京，盘查一下', hint:'厂卫的规矩', next:'check', fx:C=>{ return '邬若瑟倒也不恼，从容取出澳门同知发的路引。'; }}
      ]},
    talk:{ txt:C=>`邬若瑟谈起西学滔滔不绝：地圆之说、望远镜里木星的四个"月亮"、红衣大炮的瞄准之法、历法为何越来越不准……他忽然压低声音："大明的历法错了，钦天监自己也知道——汤神父正在帮你们修历。科学的历，是天的历，不是哪一国的历。"`,
      choices:[
        {t:'赠他盘缠，引荐入京', hint:'内帑−1 · 得西洋奇器 · 外夷+2', fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-1); S.foreign=Math.min(100,(S.foreign||30)+2); const g={id:'zmq_'+_qk(), kind:'西洋奇器', name:'自鸣钟（邬若瑟赠）', price:0, real:true, ghost:false}; _m().goods.push(g); G._mfCodexGet('cj_lishu'); return '邬若瑟感激莫名，解下行囊里一座小座钟相赠："它会替我报时——愿贵国的历法，早日与天合。"（得【自鸣钟】，已入内库；图鉴新启【崇祯历书】）'; }},
        {t:'听听罢了，拱手而别', hint:'相识度+1', fx:C=>{ C.know(1); return '你拱手告辞。走出去很远，耳边还是他那句话——"历法错了"。回宫之后，你盯着钦天监的牌子看了很久。'; }}
      ]},
    check:{ txt:C=>`路引、度牒、澳门同知的印信，样样俱全。邬若瑟笑问："这位爷，是官府的人？"你说是替人跑腿的。他点点头："大明的百姓，像爷这样谨慎的多一些，大明的门，就不会那么容易被推开。"`,
      choices:[
        {t:'验讫放行，赠些茶水钱', hint:'外夷+1 · 相识度+2', fx:C=>{ S.foreign=Math.min(100,(S.foreign||30)+1); C.know(2); return '你把路引还他，多留了些茶水钱。邬若瑟深鞠一躬："愿上帝保佑爷——也保佑大明。"'; }},
        {t:'不报官也不放行，赶他出城', hint:'阎罗+2 · 外夷−2', yl:2, fx:C=>{ S.foreign=Math.max(0,(S.foreign||30)-2); return '你把路引丢回他怀里，挥手让人送他出城。邬若瑟回头看了一眼这座城，摇摇头，背着他的书走了。很多年后你会想，那天被你赶走的，到底是什么。'; }}
      ]}
  }},
  {id:'qy_zongshi', zone:['zhengyang','shuntian'], w:1.5, know:3, once:1, cond:()=>(S.year||1628)>=1636, nodes:{
    start:{ txt:C=>`茶棚里有个外乡口音的中年人，绸衫洗得发白却浆得笔挺，听人谈到辽东战事时，攥着杯子的手青筋直暴。你听他结账时自称——"敝姓朱，代州人。"<b>代州，代王府的地界。</b>`,
      choices:[
        {t:'坐下来，与他攀谈', hint:'天潢贵胄，何以至此', next:'ask', fx:C=>{ return '那人警惕地看你一眼，终究没走。'; }},
        {t:'不多事，喝完茶就走', hint:'宗室落魄，自有宗人府管', fx:C=>{ return '你放下茶钱走了。身后传来那人一声长长的叹息——龙子龙孙落到这一步，这江山，是真病了。'; }}
      ]},
    ask:{ txt:C=>`他原不肯说。三杯浊酒下肚，话才出来：他是代府旁支，封地没了，禄米断了五年，一路逃难进京，想寻个袭爵的门路——"到了才知道，京里排队等袭爵的宗室，从宗人府排到了正阳门。"他苦笑："姓朱的，如今最不值钱。"`,
      choices:[
        {t:'赠银百两，劝他回乡置产', hint:'内帑−2 · 仁义+2 · 民心+1', ry:2, fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-2); S.people=Math.min(100,(S.people||50)+1); return '他捧着银子，眼泪一下子下来了："宗亲见宗亲……"他没说破你的身份，你也没说破他的来路——两个姓朱的，就这样在茶棚里告别。'; }},
        {t:'"宗室之困，朕……我知道。"', hint:'记下一笔：宗禄之事，该有个了断', fx:C=>{ S.flags._zongshiPain=1; return '你把他的情形一一记下。他临走时忽然回头："爷，你说这天下，还有救么？"你没答。风把茶棚的幌子吹得猎猎作响。（宗禄两难，已记于心——户部可议裁宗禄）'; }}
      ]}
  }}
);

/* ---------- 夜池（掌灯夜游专属） ---------- */
const MFU_NIGHT = [
  {id:'ng_guishi', zone:['liuli'], w:10, know:2, nodes:{
    start:{ txt:C=>`三更天的琉璃厂，是另一个世界——<b>鬼市</b>。灯笼都罩着黑布，人说话都压着嗓子，摊主把货摆在地上，买主蹲着看，看上了就摸袖子讲价。这里的规矩：<b>货不问来路，真假全凭眼力，出了这条街，谁也别认谁。</b>`,
      choices:[
        {t:'蹲下看货', hint:'便宜是真便宜，真假各凭造化', next:'shop', fx:C=>{ return '你蹲下身，顺着一盏半明不暗的风灯看了过去——'; }},
        {t:'这地方不宜久留', hint:'走吧', fx:C=>{ return '你拢了拢衣领离开。身后暗处，不知多少双眼睛目送你——鬼市记住了每一个生面孔。'; }}
      ]},
    shop:{ txt:C=>{
        const pool=MFU_GHOST_POOL.slice(); const items=[];
        for(let k=0;k<3 && pool.length;k++){ items.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]); }
        _m()._ghostItems = items;
        return items.map((it,i)=>`【${['一','二','三'][i]}】${it.name}——${it.blurb}（要价 ${it.price} 万）`).join('<br><br>') + '<br><br>摊主袖着手，等着你在袖子里出价。';
      },
      choices:[
        {t:'买下头一件', hint:'内帑按价 · 真假各半——受赏者眼里才见分晓', fx:C=>{ return _ghostBuy(0); }},
        {t:'买下第二件', hint:'内帑按价 · 真假各半', fx:C=>{ return _ghostBuy(1); }},
        {t:'买下第三件', hint:'内帑按价 · 真假各半', fx:C=>{ return _ghostBuy(2); }},
        {t:'一件不买，起身走人', hint:'鬼市的水，太深', fx:C=>{ return '你起身拍拍衣摆。摊主也不留，阴阳怪气来了一句："爷，好眼力。"——也不知是夸你还是骂你。'; }}
      ]}
  }},
  {id:'ng_dengmi', zone:['zhengyang'], w:9, know:2, cond:()=>(S.quarter||1)===1, nodes:{
    start:{ txt:C=>`元宵夜的正阳门外，<b>灯山如昼</b>——走马灯转着三国故事，羊皮灯画着花鸟，料丝灯亮得像一蓬一蓬的星。灯棚底下围满了人：<b>猜灯谜</b>，猜中三盏，最大的那盏走马灯就归谁。`,
      choices:[
        {t:'上前猜三盏', hint:'连中三盏有灯彩', fx:C=>{ const ev=G._mifuEv; const pool=MFU_RIDDLES.slice(); const list=[]; for(let k=0;k<3;k++){ list.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]); } G._riddle={list, i:0, win:0}; _riddleBuildRound(ev); return '你挤进人堆，仰头看灯——'; }, next:'d1'},
        {t:'只看灯，不猜谜', hint:'繁华+1 · 民气+1', fx:C=>{ C.city(1,1); G._mfCodexGet('fw_dengshi'); return '你顺着灯山走了一圈。灯下的小儿女们指指点点，笑声一片——这样的夜里，谁还记得关外有兵、中原有饥民呢。（图鉴新启【上元灯市】· 繁华+1 · 民气+1）'; }}
      ]}
  }},
  {id:'ng_mangyi', zone:['tianqiao'], w:7, know:2, nodes:{
    start:{ txt:C=>`夜市将散，一阵<b>三弦</b>声幽幽传来——盲艺人背着弦子，牵着个小丫头，在桥洞底下开了场。唱的是新编的鼓词：<b>崇祯二年的陕西大旱</b>。词儿糙得掉渣，听的人却鸦雀无声。`,
      choices:[
        {t:'驻足听完这一折', hint:'听听民间怎么唱你的天下', fx:C=>{
           G._mfCodexGet('fw_guci'); C.know(2); C.city(0,1);
           return '"……米脂的婆姨绥德的汉，如今都作了刀下鬼；万岁爷在深宫哪里知道，树皮都啃到了第三年……"你站在阴影里，从头听到尾。小丫头端着破碗过来，你往碗里放了东西——不是铜板，是一锭银子。盲艺人朝声音的方向深深弯下腰去。'; }},
        {t:'听不得这个，走', hint:'阎罗+1', yl:1, fx:C=>{ return '你转身就走。身后的三弦声追着你的脚后跟，一声一声，弹的都是你的江山。'; }}
      ]}
  }},
  {id:'ng_juzi', zone:['jiuguan'], w:7, know:2, nodes:{
    start:{ txt:C=>`宵夜摊上，一个穿旧直裰的举子喝得半醉，拍着桌子骂座："……八股！都是八股！我写了十五年，越写越不会说话了！去年会试，头名那篇是什么玩意——抄的！满朝朱紫，一半是抄出来的！"掌柜的直摆手："客官，小声，小声——"`,
      choices:[
        {t:'坐下，请他再喝一壶', hint:'落第秀才的牢骚里，有真东西', next:'drink', fx:C=>{ return '举子斜眼看你："你请我？成！酒桌上无贵贱——倒满！"'; }},
        {t:'刺耳，结账走人', hint:'阎罗+1——骂的可是你抡才的场子', yl:1, fx:C=>{ return '你撂下酒钱走了。身后那举子还在骂，骂科举，骂党争，骂首辅——骂了一圈，最后骂回他自己。'; }}
      ]},
    drink:{ txt:C=>`三壶酒下去，举子的话越来越真：哪一科的主考收了谁的礼、寒门卷子被谁顶了包、南方士子为什么越来越不愿北上赴考……骂到最后他趴在桌上哭："我不是骂朝廷，我是……我是舍不得这口书卷气啊。"`,
      choices:[
        {t:'记其姓名，暗嘱学政核查', hint:'厂卫+2 · 或得真才', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); C.npc('luodi','宵夜摊的落第举子'); C.chain('luodi','checked',5); return '你扶他回了客栈，问清姓名籍贯。走出客栈时夜风一吹，你忽然想：大明的抡才大典若真烂成这样，烂掉的是天下读书人的心。（已记其名，或有后文）'; }},
        {t:'留些碎银，让他睡个好觉', hint:'仁义+2 · 相识度+1', ry:2, fx:C=>{ C.know(1); return '你替他付了房钱酒钱。掌柜的送你出门，感慨道："爷是厚道人。这世道，厚道人少了。"'; }}
      ]}
  }},
  {id:'ng_yushi', zone:['chaguan','jiuguan','liuli','tianqiao','zhengyang','badahu','shuntian'], w:4, know:1, cond:()=>_m().know>=35, nodes:{
    start:{ txt:C=>`夜巡的灯笼队迎面过来——五城兵马司开道，居中一乘小轿，轿帘半掀，里头坐着个穿獬豸补服的：<b>巡城御史</b>。队伍在你跟前停住了。御史的目光从轿帘缝里扫出来，在你脸上停了停。`,
      choices:[
        {t:'坦然与他对视', hint:'认识朕的人多，认得"朱老五"的人少', fx:C=>{
           const r=Math.random();
           if(r<0.4){ const m=_m(); m.know=Math.max(0,m.know-8); return '御史盯了你足足三息，忽然瞳孔一缩，像是要下轿——你抢先一步，转身汇进人流。身后没有追来。你摸了摸脸上的假胡子，后背到底见了汗。（相识度−8，往后该低调些了）'; }
           C.know(1); return '御史看了你两眼，放下轿帘，队伍迤逦去了。不过是例行一瞥——京师大得能藏住所有人，包括它的主人。'; }},
        {t:'侧身避进旁边铺子', hint:'多一事不如少一事', fx:C=>{ return '你闪进旁边的干果铺，抓起一把瓜子装模作样地挑。灯笼队从门口过去了，掌柜的凑过来："爷，也是躲查夜的？"……也？你看了看掌柜的，两个人心照不宣地笑了。'; }}
      ]}
  }},
  {id:'ng_huntun', zone:['zhengyang'], w:7, know:1, nodes:{
    start:{ txt:C=>`巷口一副<b>馄饨挑子</b>，一头是锅灶柴火，一头是碗盏家什，挑子上一盏气死风灯，照亮一圈馋嘴的人。摊主手快得像耍把式：擀皮、裹馅、下锅、点猪油、撒虾皮紫菜，一气呵成。`,
      choices:[
        {t:'来一碗，加虾皮', hint:'图鉴【馄饨挑子】· 民气+1', fx:C=>{ G._mfCodexGet('cs_huntunye'); C.city(0,1); return '热汤下肚，从胃里暖到指尖。旁边拉洋车的跟你搭话："爷也来这口？这挑子三十年了，他爹挑完他挑。"你捧着粗瓷碗，忽然觉得这碗馄饨比御膳房的驼峰更有人味。'; }},
        {t:'包圆了，请这一圈人', hint:'些许碎银 · 民气+2 · 仁义+2', ry:2, fx:C=>{ C.city(0,2); G._mfCodexGet('cs_huntunye'); return '你往挑子上搁了钱："今晚这位子的，都算我的。"一圈人先是一愣，随即欢腾起来。摊主一边下馄饨一边喊："爷，您这是要发大财的做派！"'; }}
      ]}
  }},
  {id:'ng_gengfu', zone:['tianqiao'], w:6, know:1, nodes:{
    start:{ txt:C=>`梆——梆梆。<b>更夫</b>敲着梆子从暗巷里出来，灯笼上写着"小心火烛"。是老熟人了——白日里你替他垫过一个月的饷。他一眼认出你，灯笼往下一压："五爷？这个点儿还在外头？"`,
      choices:[
        {t:'与他同走一段', hint:'听他巡夜的见闻', fx:C=>{ C.know(2); const r=Math.random(); if(r<0.4){ S.intel=Math.min(100,(S.intel||50)+1); return '一路走一路聊：哪家半夜常有生人进出、哪条巷子的巡兵总脱岗、五城兵马司几号的灯笼是虚应故事……更夫的眼睛，是这座城夜里唯一醒着的东西。（厂卫+1）'; } return '一路走一路聊：哪家添了丁、哪家办了丧事、哪家的闺女许了人家——太平日子的碎屑，他如数家珍。你说"真好"。他没听懂，你也没解释。'; }},
        {t:'催他早些巡完回家', hint:'相识度+1', fx:C=>{ C.know(1); return '"家里婆娘等着呢吧？早些回。"老更夫嘿嘿一笑，梆子声渐渐远了——梆，梆梆。这声音你从小听到大，从来不知道敲梆子的人过得是什么日子。'; }}
      ]}
  }},
  {id:'ng_jiedao', zone:['badahu'], w:5, know:2, nodes:{
    start:{ txt:C=>`从八大胡同出来，巷子黑得像墨。三条人影从暗处围上来，手里的短棍在墙上磕了磕："爷，借点盘缠使使？"——<b>劫道的</b>。`,
      choices:[
        {t:'"你们知道我是谁么？"', hint:'赌一把气势（阎罗+1）', yl:1, fx:C=>{
           const r=Math.random();
           if(r<0.5){ const m=_m(); m.yanluo=Math.min(100,(m.yanluo||0)+1); return '你的声音不大，但字咬得极稳。三个人面面相觑——这年头还敢这么横的，不是疯子就是真惹不起的。为首的啐了一口，一挥手，三条人影散进黑暗里。你的手心，到底还是汗了。'; }
           S.energy=Math.max(0,(S.energy||0)-3); return '话音未落，一棍扫在你腿上——"管你是谁！"你护住头脸，亏得巡夜的灯笼远远晃过来，三条人影才骂骂咧咧地跑了。你扶着墙喘了半天：万金之躯，真的不是说说而已。（精力−3）'; }},
        {t:'把荷包丢给他们', hint:'些许碎银 · 破财免灾', fx:C=>{ return '你解下荷包抛过去。为首的掂了掂，咧嘴一笑："爷是明白人。"三条人影消失在巷口。你在原地站了一会儿——朕的子民，沦落到劫道。这账，终究要算在朕头上。'; }},
        {t:'高呼"拿贼！"', hint:'民心+1 · 或惊动巡夜', fx:C=>{ S.people=Math.min(100,(S.people||50)+1); return '你中气十足一声断喝，半条胡同的灯都亮了。三条人影撒腿就跑，巡夜兵马闻声赶来，问你可曾受伤。你说无碍，心里想的却是：京师的夜，什么时候这么不太平了。'; }}
      ]}
  }},
  {id:'ng_madai', zone:['tianqiao'], w:5, know:1, cond:()=>(_m().yanluo||0)>=20, nodes:{
    start:{ txt:C=>`走到桥洞底下，脑后忽觉风声——一只<b>麻袋</b>兜头罩下！你还没喊出声，就被人拦腰抱住。只听黑暗里有人喊："套错了！不是那个拍花子的——"麻袋猛地被掀开，几个汉子连连作揖："爷，对不住，对不住！我们蹲的是拐孩子的拍花贼……"`,
      choices:[
        {t:'"拍花贼在哪个方向？带路。"', hint:'民心+2 · 仁义+1', ry:1, fx:C=>{ S.people=Math.min(100,(S.people||50)+2); return '半个时辰后，巡夜兵马在你的指引下堵住了真正的拍花贼——褡裢里还裹着个被药哑的孩子。孩子的爹娘赶来，哭得瘫在地上。你悄悄走了，麻袋的事，谁也没再提。'; }},
        {t:'"下回看准了再套！"', hint:'一笑了之', fx:C=>{ C.know(1); return '几个汉子千恩万谢。你拍拍身上的土走了——民间自发的义愤，粗糙，但滚烫。这座城还没烂到底。'; }}
      ]}
  }},
];
/* 鬼市买货 */
function _ghostBuy(i){
  const m=_m(), items=m._ghostItems||[]; const it=items[i];
  if(!it) return '摊主收摊了。';
  if((S.neichu||0)<it.price) return '你摸了摸荷包——内帑的银子，今夜没带够。摊主嗤笑一声："爷，鬼市不赊账。"';
  S.neichu=+(S.neichu-it.price).toFixed(1);
  const real=Math.random()<0.5;
  m.goods.push({id:'gh_'+_qk()+'_'+i, kind:it.kind, name:it.name, price:it.price, real:real, ghost:true});
  G._mfCodexGet('fw_guishi');
  return '袖子里指头一掐，成交。摊主把【'+it.name+'】往你怀里一塞，吹熄了风灯——<b>货出了手，两不相干。</b>此物真假未鉴，已入内库奇货：自留可请人掌眼，<b>赐人则受赏者眼里立见分晓</b>——真的，人情翻倍；假的，面上须不好看。';
}

/* ---------- 节令事件（白日） ---------- */
MFU_EXTRA.push(
  {id:'jr_yuanxiao', zone:['zhengyang'], w:7, know:1, cond:()=>(S.quarter||1)===1, nodes:{
    start:{ txt:C=>`正月十五，正阳门外扎起了<b>鳌山灯</b>——工匠们踩着脚手架往灯山上挂灯，围观的人里三层外三层。入夜才是正日子，白日里已是人声鼎沸。`,
      choices:[
        {t:'看扎灯山，与匠人聊聊', hint:'繁华+1 · 图鉴【上元灯市】', fx:C=>{ C.city(1,0); G._mfCodexGet('fw_dengshi'); return '扎灯的把式头领满手是茧："爷，这灯山扎了六十年，我爷爷扎过嘉靖爷的。"你仰头看那一层层灯架——老百姓的年，是一盏一盏扎出来的。（图鉴新启【上元灯市】）'; }},
        {t:'给扎灯的工匠们送些酒肉', hint:'内帑−1 · 民气+2 · 仁义+1', ry:1, fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-1); C.city(0,2); return '酒肉送到脚手架上，工匠们齐声喊好。把式头领抹着嘴说："爷放心，今年这灯，保准比哪年都亮！"'; }}
      ]}
  }},
  {id:'jr_duanwu', zone:['zhengyang','tianqiao'], w:7, know:1, cond:()=>(S.quarter||1)===2, nodes:{
    start:{ txt:C=>`端午将近，街面上飘着<b>艾草与粽叶</b>的香气。妇人买五彩丝给孩子系腕，药铺门口排着买雄黄的队。金水河上要赛龙舟，两岸早早占满了看热闹的位置。`,
      choices:[
        {t:'看龙舟竞渡', hint:'繁华+1 · 民气+1 · 图鉴【端午射柳】', fx:C=>{ C.city(1,1); G._mfCodexGet('fw_duanwu'); return '鼓声如雷，龙舟似箭。两岸欢声震天，有人往水里丢粽子——丢给屈大夫，也丢给这一年所有没熬过来的人。你站在人堆里，跟着喊了两嗓子好。（图鉴新启【端午射柳】）'; }},
        {t:'买艾草菖蒲，顺路散给穷苦孩子', hint:'些许碎银 · 民气+1 · 仁义+1', ry:1, fx:C=>{ C.city(0,1); return '孩子们举着艾草满街跑，一个扎羊角辫的小丫头把最大的一束塞回你手里："给爷，辟邪！"你握着那束艾草，站在太阳底下笑了半天。'; }}
      ]}
  }},
  {id:'jr_zhongqiu', zone:['zhengyang'], w:7, know:1, cond:()=>(S.quarter||1)===3, nodes:{
    start:{ txt:C=>`中秋。月饼铺子从八月头上就开始排队，兔儿爷摊子一字排开——泥塑的兔儿爷金盔金甲，孩子们围着不肯走。今夜月圆，家家都要团圆。`,
      choices:[
        {t:'买兔儿爷，送给街边眼馋的孩子们', hint:'些许碎银 · 民气+2 · 仁义+1', ry:1, fx:C=>{ C.city(0,2); return '一排孩子人手一个兔儿爷，欢天喜地。摊主笑道："爷，您这是把月亮摘下来分给孩子们了。"'; }},
        {t:'独自登上高处，看一回月', hint:'静一静——这一年，又快过去了', fx:C=>{
           const d=(S.provinces||{})['京师']||{};
           if((d.unrest||0)>50){ return '月上中天，照着这座城。城北角楼的方向隐约有火光——又有哪家走了水。万家灯火里，不知多少家正在挨饿。你在高处站了很久，月饼一口没动。'; }
           return '月上中天，照着这座灯火通明的城。你想起宫里此刻也该摆了月光宴——可站在这里看月亮，和坐在殿里看，原来是这样不一样。'; }},
      ]}
  }},
  {id:'jr_layue', zone:['zhengyang'], w:7, know:1, cond:()=>(S.quarter||1)===4, nodes:{
    start:{ txt:C=>`进了腊月，<b>年货摊子</b>从正阳门一路摆到棋盘街：写春联的、卖门神的、糖瓜蜜供、年画窗花。再穷的人家，这几天也要割二两肉、写一副对子。`,
      choices:[
        {t:'看写春联的先生挥毫', hint:'相识度+1 · 文名+2', fx:C=>{ C.know(1); const m=_m(); m.wen=(m.wen||0)+2; return '先生笔走龙蛇："天增岁月人增寿，春满乾坤福满门。"你看着那字，忽然说："先生，替我写一副——就写「国泰民安」。"满街的人都笑了：这是最俗的春联，也是最难的。'; }},
        {t:'给买不起年货的人家散些钱', hint:'内帑−2 · 民气+3 · 仁义+2', ry:2, fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-2); C.city(0,3); return '你让随从换了铜钱，一路走一路散。有老太太攥着钱直念阿弥陀佛。这一城的人间烟火，好歹，得让它过下去。'; }}
      ]}
  }},
  /* 名声两途：仁义线——拦路送礼 */
  {id:'fame_gift', zone:['chaguan','jiuguan','liuli','tianqiao','zhengyang','badahu','shuntian'], w:5, know:1, cond:()=>(_m().renyi||0)>=25 && !G._mfNight, nodes:{
    start:{ txt:C=>`一个挎篮子的大娘当街拦住你，你还没反应过来，一双手已经把<b>一兜煮鸡蛋</b>塞进了你怀里："朱五爷！上回要不是你，我家那口子这个冬天熬不过去——拿着，别嫌寒碜！"`,
      choices:[
        {t:'收下，道声谢', hint:'民心+1 · 相识度+1', fx:C=>{ S.people=Math.min(100,(S.people||50)+1); C.know(1); return '鸡蛋还热乎着。你捧着那兜鸡蛋走在街上，路过的人都跟你打招呼——朱五爷。你在心里对自己说：看见没有，这就是朕的子民，给他们一分好，他们还你十分。'; }},
        {t:'推辞不过，回赠一锭银子', hint:'仁义+2 · 民气+1', ry:2, fx:C=>{ C.city(0,1); return '大娘死活不收，你把银子塞进她篮子里就走。身后传来她跟街坊的声音："看见没有，这就是朱五爷——"'; }}
      ]}
  }}
);

/* ---------- 身份暴露（名人档·太扎眼） ---------- */
G._mfExposeDraw = zone=>{
  const m=_m(), q=_qk();
  if((m.know||0)<70) return null;
  if(m.exposedQ===q) return null;
  if(Math.random()>=0.16) return null;
  m.exposedQ=q;
  return { id:'expose_'+q, zone:[zone], know:0, nodes:{
    start:{ txt:C=>`你正看着摊上的货，旁边一个白胡子老者忽然直勾勾盯住你，手里的拐杖当啷落地。他嘴唇哆嗦着，声音抖得不成样子："您……您这通身的气派……老朽万历年间在鸿胪寺当过差，见过……见过御驾——"周围的人，开始往这边看了。`,
      choices:[
        {t:'扶住他，低声道："老人家，认错人了。"', hint:'矢口否认——相识度−12，将信将疑', fx:C=>{
           m.know=Math.max(0,m.know-12);
           return '老者盯着你又看了半晌，忽然自己打了个寒噤，连连点头："是老朽老眼昏花，老眼昏花……"他捡起拐杖，躬着身子走了，走出三步一回头。围观的人渐渐散了，只是"朱五爷是贵人"的话，从这天起在街面上传开了。'; }},
        {t:'"老人家好眼力。"', hint:'默认了——本季微服即止，民心+3 · 皇威+1，然言官必有后话', fx:C=>{
           S.people=Math.min(100,(S.people||50)+3); S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+1);
           m.used=99; S.flags._mifuExposed=q;
           return '老者扑通跪倒，嗓子都劈了："万岁爷——"三个字出口，半条街的人齐刷刷跪了一片，有人已经开始往前挤，要看看天子微服是什么样子。随从们脸色大变，护着你且退且走——<b>今日的街，是逛不成了。</b>回宫的路上你想：明天的早朝，言官们的弹章，怕是要堆成山了。（本季微服即止 · 民心+3 · 皇威+1）'; }}
      ]}
  }};
};

/* ---------- 事件池扩容·第一批（v235：+49件，七区铺满） ---------- */
MFU_EXTRA.push(
/* ===== 茶馆（7） ===== */
{id:'pk_chajia', zone:['chaguan'], w:8, cond:()=>(S.grain||500)<350,
 txt:C=>`邻桌两个老茶客对着一碗茶汤发愁："米又贵了——通州来的粮船，一月比一月少。"另一个压低嗓子："听说南边漕渠淤了，粮船过不来。朝廷就没个章程？"`,
 choices:[
  {t:'搭话细问米价', hint:'民以食为天——粮价就是朝纲', fx:C=>{ return '"三两银子一担米啦，爷。"老茶客伸出三根枯指头，"去年才一两七。再涨下去，胡同里就该有人吃观音土了。"你默默把账记在心里——漕运、仓储，回去都得查。（粮政之弊，已记于心）'; }},
  {t:'替全茶馆的人结了茶钱', hint:'些许碎银 · 民气+1 · 仁义+1', ry:1, fx:C=>{ C.city(0,1); return '茶博士扯着嗓子一唱喏，满馆茶客齐声道谢。方才发愁的老茶客捧着碗愣了半天："这年月，还有这样的阔爷……"'; }},
 ]},
{id:'pk_shuhai', zone:['chaguan'], w:7,
 txt:C=>`说书先生一拍醒木，说的是《英烈传》——徐达破元兵，常遇春大闹采石矶。说到"胡大海不杀降"一节，满堂喝彩；角落里却有个后生冷笑："祖宗的英雄，都死在书里了。"`,
 choices:[
  {t:'坐下听完这段', hint:'繁华+1 · 民气+1', fx:C=>{ C.city(1,1); return '满茶馆的人跟着说书先生同悲同喜。你忽然觉得，老百姓要的不多——一个故事，一碗茶，一个还过得去的明天。'; }},
  {t:'寻那冷笑的后生攀谈', hint:'少年人心里有火——或可用，或可忧', fx:C=>{ C.know(1); return '后生姓李，读过书，投了三次军都没人要——"营里要的是银子打通关节，不是要会打仗的。"他眼里那点不甘，你看着眼熟。军中纳贿之弊，又添一笔。（相识度+1）'; }},
 ]},
{id:'pk_cezi', zone:['chaguan'], w:7,
 txt:C=>`一个测字先生拦住你："爷，测个字吧，不灵不要钱。"你随手写了个"國"字。先生端详半晌，脸色忽然变了："国中之'或'，或者，疑也、二心也——爷，恕小的不敢解，这钱不能收。"`,
 choices:[
  {t:'塞给他钱："但说无妨。"', hint:'听他把话说完', fx:C=>{ C.know(1); return '先生收下钱，附耳低语："或字拆开，一戈一口——国之将乱，刀兵起于萧墙，祸不在外，在内啊。"他说完背起褡裢就走，像是怕沾上什么。你坐在原地，茶都凉了。'; }},
  {t:'一笑置之', hint:'江湖术数，姑妄听之', fx:C=>{ return '你摆摆手走了。走出半条街，那"刀兵起于萧墙"五个字，却在你脑子里挥之不去。'; }},
 ]},
{id:'pk_chaoguan', zone:['chaguan'], w:8,
 txt:C=>`雅座里两个便服官员没认出你，聊得放肆："首辅近来又荐了三个同乡。""嗤，人家那是'举贤不避亲'。""贤不贤的，反正考成簿上，你我这样的，年年'称职'，岁岁不升。"`,
 choices:[
  {t:'记下这两位的相貌官署', hint:'厂卫+2——腹诽之语，亦是舆情', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '你不动声色听完。官员私议朝政，本无足怪——但"年年称职、岁岁不升"这八个字，说明铨选确实壅了。堵不如疏，该开些正途。（厂卫+2）'; }},
  {t:'起身咳嗽一声，看他们作鸟兽散', hint:'阎罗+1——吓吓他们', yl:1, fx:C=>{ const m=_m(); m.yanluo=Math.min(100,(m.yanluo||0)+1); return '你踱过去要茶，两位老爷抬眼一看你的气派，话头戛然而止，讪讪地抢着会钞走了。茶博士凑过来："爷，您这气度，官威啊。"你笑而不语。'; }},
 ]},
{id:'pk_jinshang', zone:['chaguan'], w:8,
 txt:C=>`一个山西口音的客商跟人吹嘘："……张家口外，参貂药材，什么倒腾不进来？边墙？边墙是挡要饭的，不挡爷的银子。"他同伴赶紧碰他胳膊，他嘿嘿一笑，不说了。`,
 choices:[
  {t:'凑过去讨教北边生意', hint:'记下这条线——晋商通虏，早有耳闻', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+3); S.flags._jinshangLead=1; return '客商见你气度不凡，留了三分口风："爷要做生意，张家口找范家——范家什么都有。"张家口范家。你把这五个字嚼碎了咽下去：通虏的线头，露出来了。（厂卫+3 · 晋商走私线索入册）'; }},
  {t:'使个眼色，让随从盯上他', hint:'厂卫+2 · 阎罗+1', yl:1, fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '那客商浑然不觉，还在高谈阔论。你的随从已经把他的落脚处打听清楚了——顺藤摸瓜，且看这条藤上结着多大的瓜。（厂卫+2）'; }},
 ]},
{id:'pk_caigou', zone:['chaguan'], w:6,
 txt:C=>`一个穿宫里采买服色的中年人占着上座，茶博士点头哈腰。他拍着桌子叫："今年中秋的月饼果子，都得从王家铺子走——别的家，尝都不用尝！"满茶馆的人敢怒不敢言。`,
 choices:[
  {t:'记下这采买的姓名来路', hint:'厂卫+3——宫里采买的油水，该挤挤了', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+3); return '你陪笑跟他讨教了几句"宫里的规矩"，他得意忘形，自报名号。尚膳监采买，指定商号——几成回扣，不问可知。这条线，回去交给该管的人。（厂卫+3）'; }},
  {t:'当面点破他勒索商户', hint:'阎罗+2 · 民气+1——痛快是痛快，只怕打草惊蛇', yl:2, fx:C=>{ C.city(0,1); const m=_m(); m.yanluo=Math.min(100,(m.yanluo||0)+2); return '你把茶碗一顿："哪宫哪监的？牌子拿出来看看。"那人脸色三变，撂下一句"爷是哪家多管闲事的"，灰溜溜走了。满馆叫好。但你知道——断人财路，人家记恨的是商户，不是你。'; }},
 ]},
{id:'pk_nongfu', zone:['chaguan'], w:6, cond:()=>_cold(),
 txt:C=>`一个进城的庄稼汉在茶馆门口探头探脑，被伙计往外撵。他捏着两个铜板，只为讨碗热水泡自己的干饼。你说："让他进来，茶算我的。"`,
 choices:[
  {t:'请他坐下，问问年景', hint:'农事，天下的根本', fx:C=>{ C.know(1); return '庄稼汉拘谨地捧着碗："托爷的福……不托爷的福，今年旱，麦子收了三成。"他又赶紧补一句，"饿不死，饿不死。"你看着他手上裂的口子——三成收成的年景，他说"饿不死"。'; }},
  {t:'多给些钱，让他买身棉衣', hint:'些许碎银 · 民气+1 · 仁义+1', ry:1, fx:C=>{ C.city(0,1); return '庄稼汉捧着钱直哆嗦，非要把那半块干饼留给你："爷，俺没什么谢的……"你把饼推回去，他鞠了七八个躬才走。茶馆里安静了一瞬。'; }},
 ]},
/* ===== 酒肆（7） ===== */
{id:'pk_bazong', zone:['jiuguan'], w:8,
 txt:C=>`独酌的汉子喝多了，拍着桌子哭。他原是蓟镇一个把总，欠饷十一个月，底下的兵逃的逃、卖的卖——"卖儿卖女卖刀卖甲，最后把自己卖给流寇的，都有！"他红着眼睛问满屋的人，"你说，这能怪兵么？"`,
 choices:[
  {t:'请他喝顿酒，细听军中疾苦', hint:'厂卫+2 · 军情+——欠饷之祸，甚于敌寇', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '老把总抹着泪说了一晚上：克扣的名目、空饷的数目、点卯时的花样。你说"朝廷不会不管"，他惨笑："朝廷？朝廷知道俺们还活着吗？"这话像锥子。（厂卫+2 · 欠饷实情入册）'; }},
  {t:'劝他回乡，别再当兵了', hint:'兵无战心，强留何益', fx:C=>{ return '他摇摇晃晃地摆手："不当兵，俺干啥去？俺十六岁吃粮，刀口上舔了二十年血——就会这个。"他抓起酒碗一口闷了，"爷，你说，俺们这些人，往后咋办？"你答不上来。'; }},
 ]},
{id:'pk_bailian', zone:['jiuguan'], w:7,
 txt:C=>`邻桌几个行商打扮的人说话山东口音，酒过三巡声音就大了："……闻香教的香头，村村都有，夜里烧香聚的人，比官府点卯都齐。"一个赶紧按住："噤声！这是京师！"`,
 choices:[
  {t:'侧耳细听，记下名目', hint:'厂卫+3——妖教聚众，不可不防', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+3); S.flags._bailianRumor=1; return '你装作吃酒，字字听真。白莲余孽、闻香聚徒、夜里烧香——这路数你熟，永乐年的唐赛儿就是这么起的。山东，该着人去看一看了。（厂卫+3 · 教匪之警入册）'; }},
  {t:'商人谣传，不必当真', hint:'杞人忧天者众', fx:C=>{ return '你只当是行商道听途说。可夜里回宫，那"比官府点卯都齐"一句，让你批折子的时候走了两回神。'; }},
 ]},
{id:'pk_xiucai', zone:['jiuguan'], w:7,
 txt:C=>`一个落第秀才抱着酒坛又哭又笑，把考卷铺在桌上给人看："你们看！我这破题，错在哪？错在哪啊？"酒保说他连考四科，家里的田都卖完了。`,
 choices:[
  {t:'拾起他的考卷看看', hint:'是块材料，还是活该落第？', fx:C=>{ const m=_m(); m.wen=(m.wen||0)+1; if(Math.random()<0.5){ m.talent=(m.talent||0)+1; return '你从头看到尾——破承转收，竟是一篇好文章，只是字里行间太傲，犯了忌讳。你替他点了几处，秀才酒醒了大半，纳头便拜。这样的人才，不该埋没在酒馆里。（文名+1 · 在野才俊+1）'; } return '你从头看到尾——掉书袋掉得漂亮，可问到漕河盐铁，全是空话。你叹口气放下卷子：八股取士，取的都是这样的"才"。（文名+1）'; }},
  {t:'请他喝酒："功名之外，天地还大。"', hint:'仁义+1 · 相识度+1', ry:1, fx:C=>{ C.know(1); return '秀才哭得更凶了："天地是大，可我除了读书什么都不会啊……"你给他留下些盘缠。他醉醺醺地喊："爷！下科我若中了——"你没回头：中了如何，不中又如何，这科场，困住多少读书人。'; }},
 ]},
{id:'pk_fanyi', zone:['jiuguan'], w:8,
 txt:C=>`酒保一边擦桌子一边小声骂：昨夜东厂的番役来吃酒，吃完了抹嘴就走，掌柜的赔着笑送出二里地。"一个月来八回，回回白吃。"他忽然压低声音，"爷，你说这厂卫到底是护着咱百姓的，还是吃咱百姓的？"`,
 choices:[
  {t:'替掌柜把番役欠的账结了', hint:'些许碎银 · 民气+1 · 仁义+1', ry:1, fx:C=>{ C.city(0,1); return '掌柜的千恩万谢，又提心吊胆："爷，您这是害我啊，他们回头还不得变本加厉……"你愣住——你替他结一回账，结不了他往后的日子。厂卫之横，病在根上。'; }},
  {t:'记下吃白食的番役特征', hint:'厂卫+2——自己的刀，得自己磨', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '你把那几个番役的相貌、常来的时辰一一记下。厂卫是朕的耳目——耳目要是先烂了，朕就成瞎子聋子了。回去，该整顿了。（厂卫+2）'; }},
 ]},
{id:'pk_yanshang', zone:['jiuguan'], w:7,
 txt:C=>`两个盐商喝酒谈生意，一个愁眉苦脸："盐引压在手里三年开不了支，边商只管囤着等涨价。"另一个冷笑："怪谁？怪朝廷开中法改来改去。要我说，往后谁还肯往边关运粮？"`,
 choices:[
  {t:'凑过去请教盐法', hint:'盐课是朝廷命脉——听听商人怎么说', fx:C=>{ const m=_m(); m.shang=(m.shang||0)+2; return '盐商见你懂行，话匣子打开了：开中法的利弊、盐引壅滞的苦处、边商内商的疙瘩。你听了一肚子门道——朝廷的盐策，纸上是一套，市上是另一套。（商道+2）'; }},
  {t:'商人逐利，听听就罢', hint:'相识度+1', fx:C=>{ C.know(1); return '你只当听个热闹。但"没人肯往边关运粮"这句，还是让你多饮了一杯——边军吃的粮，一半指着盐商的脚力呢。'; }},
 ]},
{id:'pk_biaoshi', zone:['jiuguan'], w:7,
 txt:C=>`一伙镖师喝得兴起，谈起路上光景：过了真定府，响马就敢白天出来"收过路钱"；河南地界，官军跟响马一个样，见着商队都要"借粮"。"如今走镖，靠的不是刀快，是各路人马的香火情。"`,
 choices:[
  {t:'敬他们一碗酒，细问路情', hint:'厂卫+2——驿路即血脉，血脉不畅则四肢皆寒', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '镖头掰着指头给你数：哪段路归哪个"杆子"管，哪处官兵跟贼是一伙的，哪县还能睡安稳觉。一幅活生生的"天下糜烂图"，就摆在这张酒桌上。（厂卫+2）'; }},
  {t:'听个热闹，不作他想', hint:'相识度+1', fx:C=>{ C.know(1); return '你跟着众人哄笑劝酒。江湖人的江湖话，七分真三分吹——但能让你夜夜安枕的，从来不是他们说的那个天下。'; }},
 ]},
{id:'pk_jinyiwei', zone:['jiuguan'], w:5, once:1,
 txt:C=>`角落里一个独酌的老者，喝完最后一盅，把一枚锈铜牌放在桌上看了很久——是<b>锦衣卫的腰牌</b>。他察觉你的目光，也不避讳："泰昌爷那年入的卫。如今老了，眼花得连公文都看不清喽。"`,
 choices:[
  {t:'陪他喝一盅，听他讲讲当年', hint:'前朝耳目，满肚子故事', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); C.npc('laojinyi','老锦衣卫'); return '老者说起万历年的旧案，条理清楚得吓人——哪件是冤的、哪件真凶没抓到、哪件的卷宗被人改过。你听得入神，起身时他忽然说："爷这气派，像俺们大帅。"你笑了笑，没接话。（厂卫+2 · 结识老锦衣卫）'; }},
  {t:'给他些养老钱', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '老者不收："卖不了命的钱，拿了烫手。"他揣起腰牌，拄着棍子走进夜色里——背影还挺得笔直。这样的人，朝廷把他忘了。'; }},
 ]},
/* ===== 琉璃厂（7） ===== */
{id:'pk_maimu', zone:['liuli'], w:8,
 txt:C=>`一个书生跪坐在铺子门口，面前摊着几卷字画，纸边都磨毛了。掌柜的探头出来啐他："说了不收！郑板……什么板桥的竹子？没听过！"书生红着眼："家母病了……这是先祖传下的，求您再给看看。"`,
 choices:[
  {t:'买下字画，让他去抓药', hint:'内帑−1 · 或得真迹，或是好心办了冤事', fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-1); const g={id:'zh_'+_qk(), kind:'书画', name:'书生祖传字画（未鉴）', price:1, real:Math.random()<0.6, ghost:true}; _m().goods.push(g); return '书生把字画郑重交到你手里，深深一揖到地："恩公高姓？"你摆摆手让他快去抓药。东西真不真，回头掌过眼才知道——但一个读书人的体面，你今日替他保住了。（得【祖传字画】，已入内库，真假未鉴）'; }},
  {t:'不买画，单给他抓药的钱', hint:'些许碎银 · 仁义+2——东西是人家祖上传的', ry:2, fx:C=>{ C.city(0,1); return '书生愣住，说什么也不肯白收。你说："画你留着，往后再难，别卖祖产。"他抱着字画，在当街哭出了声。'; }},
 ]},
{id:'pk_songban', zone:['liuli'], w:7,
 txt:C=>`古书铺深处，掌柜的捧出一函<b>宋版《史记》</b>给你掌眼："十行二十二字，蝴蝶装——您瞅瞅这纸墨。"开价八百两。旁边一个老儒直咽唾沫，又直摇头。`,
 choices:[
  {t:'买下来，送入宫中藏书', hint:'内帑−8 · 文名+3 · 图鉴【四库遗书】', fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-8); const m=_m(); m.wen=(m.wen||0)+3; G._mfCodexGet('cj_siku'); return '掌柜的欢天喜地，老儒却在门口拦住你，深深一揖："此物归了贵人，强似埋没市尘——只是……可否容老朽抄录副本？"你允了。书是用来读的，不是用来锁的。（文名+3 · 图鉴新启【四库遗书】）'; }},
  {t:'指给那老儒："你先抄，抄完我再买。"', hint:'仁义+2 · 相识度+2——成全一段士林佳话', ry:2, fx:C=>{ C.know(2); return '老儒愣住，随即老泪纵横。掌柜的哭笑不得："爷，没您这样做生意的……"满铺子的读书人看你的眼神都不一样了。琉璃厂说大不大——不出三日，这段事就传遍了。（相识度+2）'; }},
 ]},
{id:'pk_zhuanyin', zone:['liuli'], w:6,
 txt:C=>`篆刻先生摊子前摆着几方旧印。他拿起一方给你看："这方'停云'，文衡山先生当年的闲章——您看这刀法，冲切之间，像不像行书？"`,
 choices:[
  {t:'请他替你刻一方"朱五"的私印', hint:'些许碎银 · 相识度+2——往后你就是有印的人了', fx:C=>{ C.know(2); const m=_m(); m.wen=(m.wen||0)+1; return '先生眼珠一转，笑了："爷这名号，透着家常。"他选了块寿山老坑，当街奏刀，石屑纷飞。半个时辰，一方"朱五"递到你手里——从此你在这街上，算是有名有印的人了。（文名+1）'; }},
  {t:'讨教篆法', hint:'文名+1', fx:C=>{ const m=_m(); m.wen=(m.wen||0)+1; return '先生讲得兴起：冲刀、切刀、单刀、双刀。你说想刻"天下太平"，他手一顿，叹道："这四个字，石头听了都发颤。"'; }},
 ]},
{id:'pk_dayan', zone:['liuli'], w:7,
 txt:C=>`前面围了一群人——一个绸缎庄掌柜花三百两买了幅"唐伯虎"，请铺里老师傅掌眼。老师傅只看了一眼："画是好画，仿的。苏州片子，专唬外路人。"掌柜的脸都绿了。`,
 choices:[
  {t:'挤进去看热闹，顺便学两招', hint:'长眼力——往后打眼能少交点学费', fx:C=>{ const m=_m(); m.eye=(m.eye||0)+2; G._mfCodexGet('qh_jianbao'); return '老师傅当众指点：纸张的帘纹、墨色的吃透、印章的钤法。你听得津津有味——原来字画里的门道，比朝堂上的还深。（眼力+2 · 图鉴新启【鉴宝】）'; }},
  {t:'劝那掌柜宽心', hint:'相识度+1', fx:C=>{ C.know(1); return '掌柜的捶胸顿足："三百两啊！"你安慰他两句，他忽然压低声音："爷，这家店……往后您也绕着走。"你点点头：这行里，坑的就是"不怕花钱"的。'; }},
 ]},
{id:'pk_jiebiao', zone:['liuli'], w:5,
 txt:C=>`装裱铺里，老师傅正在揭一幅古画——宣纸一层层分开，薄如蝉翼。他头也不抬："这位爷，站远些，您呼出的气，都伤画。"`,
 choices:[
  {t:'屏息看他揭完这一层', hint:'文名+1——三百年的命，在他手里续着', fx:C=>{ const m=_m(); m.wen=(m.wen||0)+1; return '一层命纸揭下来，画心重新见了天日。老师傅这才抬头："这画送进来时只剩一口气——揭裱这行，就是给字画续命的。"你想起宫里库房里那些虫蛀的典籍——它们，也在等这样的手。'; }},
  {t:'问他宫里旧画可接私活', hint:'相识度+2', fx:C=>{ C.know(2); return '老师傅眼皮一跳，连连摆手："宫里的东西，小的不敢沾。"话说得怕，眼里却有光——真有好画，匠人不怕担干系，怕的是好东西落在不懂的人手里。'; }},
 ]},
{id:'pk_moyan', zone:['liuli'], w:6,
 txt:C=>`笔墨铺子里，一个穷秀才把一方墨拿起又放下，放下又拿起——那是锭好墨，顶他半月饭钱。掌柜的看不下去："程君房的墨，爷要是买不起，柜上有松烟的。"`,
 choices:[
  {t:'替他买下那锭墨', hint:'些许碎银 · 仁义+1 · 图鉴【墨缘】', ry:1, fx:C=>{ C.city(0,1); G._mfCodexGet('cs_moyu'); return '秀才涨红了脸要推辞，你说："墨是写字的，别辜负了它。"他捧着墨长揖到地。掌柜的在旁感叹："这位爷，识货，更识人。"（图鉴新启【墨缘】）'; }},
  {t:'看他如何取舍', hint:'读书人自己的体面', fx:C=>{ return '秀才最终放下好墨，买了松烟的，出门时背影挺得很直。你忽然觉得——人穷志不短，比一锭好墨金贵。'; }},
 ]},
{id:'pk_yanjing', zone:['liuli'], w:5,
 txt:C=>`一家新开的铺子，挂着"叆叇"的幌子——卖的是西洋传来的<b>眼镜</b>。掌柜的让你试戴，世界忽然清楚得吓人。他说京里的老翰林们，如今人人腰间挂一副。`,
 choices:[
  {t:'买一副带回宫去', hint:'内帑−1 · 批折子不费眼了', fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-1); return '掌柜的替你选了副水晶片的。回到宫里批折子，小字纤毫毕现——伺候笔墨的太监看得啧啧称奇。泰西的奇技淫巧，有时候，是真的好用。（眼力·批阅，皆有所得）'; }},
  {t:'奇技淫巧，不足为奇', hint:'守旧的做派', fx:C=>{ return '你摆手出了铺子。只是往后批折子到三更，眼睛酸涩的时候，你会想起那副让世界忽然清楚的小玩意儿。'; }},
 ]},
/* ===== 天桥（7） ===== */
{id:'pk_zhongfan', zone:['tianqiao'], w:7,
 txt:C=>`人圈里喝彩声震天——<b>耍中幡</b>的把式正把那三丈高的大幡竿抛向半空，用额头顶住，稳稳立住，幡面的铜铃哗啦啦响成一片。`,
 choices:[
  {t:'看完全场，打赏喝彩', hint:'繁华+1 · 民气+1 · 图鉴【天桥耍会】', fx:C=>{ C.city(1,1); G._mfCodexGet('fw_shuahui'); return '把式收了功，抱拳四顾，满身热气腾腾。你的赏钱丢进铜锣，他把式头一亮嗓子："谢爷的赏！"——天桥的热闹，就是这么一嗓子一嗓子喊出来的。（图鉴新启【天桥耍会】）'; }},
  {t:'问问把式们的生计', hint:'相识度+1', fx:C=>{ C.know(1); return '把式头抹着汗："练一天，吃一天；练不动了，就睡桥洞。"他指指旁边压腿的小徒弟，"这小子要是练出来，也算有条活路。"天桥的身手是真的，天桥的日子也是真的。'; }},
 ]},
{id:'pk_guci', zone:['tianqiao'], w:7,
 txt:C=>`茶棚里鼓板一响，唱大鼓的姑娘开了嗓——唱的是《古城会》，关云长千里走单骑。她嗓音一起，满棚的嘈杂都静了。`,
 choices:[
  {t:'听完这折，赏个满堂彩', hint:'繁华+1 · 图鉴【大鼓书】', fx:C=>{ C.city(1,0); G._mfCodexGet('fw_guci'); return '唱到"挂印封金"一节，满棚喝彩。姑娘福了一福，眼波往你这边一扫——许是看出你赏得最多。鼓板声里，忠义二字就这样唱进了听客的骨头里。（图鉴新启【大鼓书】）'; }},
  {t:'点一段《风波亭》', hint:'精忠报国——但有些故事，听不得', fx:C=>{ return '鼓声一起，满棚肃然。唱到"天日昭昭"，几个老人别过脸去抹眼睛。你坐在人堆里，忽然觉得胸口堵得慌——岳飞的故事，大明的百姓，都听懂了。'; }},
 ]},
{id:'pk_bawang', zone:['tianqiao'], w:8,
 txt:C=>`摔跤场子边上，两个横眉立目的汉子正跟艺人"收地面钱"："这块地皮是俺们顺爷罩着的，懂不懂规矩？"艺人点头哈腰，围观的人敢怒不敢言。`,
 choices:[
  {t:'出面替艺人解围', hint:'阎罗+1 · 民气+1——管，就要管得住', yl:1, fx:C=>{ C.city(0,1); const m=_m(); m.yanluo=Math.min(100,(m.yanluo||0)+1); return '你往场边一站，随从按刀上前。两个汉子正要发作，看清你的随从服色，腿肚子先软了，撂下场面话就走。艺人连连作揖。但你知道——你一走，他们还会来。地面的病根，在官府。'; }},
  {t:'记下"顺爷"这个名号', hint:'厂卫+2——顺藤摸瓜', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '你问旁边卖豆汁的："顺爷是谁？"老汉左右看看："爷，别打听——九城的地皮钱，一半进了他府上，另一半……"他指指天，不敢说。天桥的"天"，倒要先管管了。（厂卫+2）'; }},
 ]},
{id:'pk_yaren', zone:['tianqiao'], w:6,
 txt:C=>`人市口，牙婆领着一排穷苦人家的孩子站成一列，像卖牲口一样让人相看。一个妇人攥着女儿的卖身契，跟买主一文一文地争价钱。`,
 choices:[
  {t:'看不下去，替那妇人赎了契', hint:'内帑−1 · 仁义+2 · 民气+1', ry:2, fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-1); C.city(0,1); return '妇人捧着赎回来的女儿，给你磕头的力气都没了。牙婆在旁撇嘴："爷，您赎得了一个，赎得了这一街么？"你看着那一排孩子——是啊，赎不了。这才是最让人睡不着的。'; }},
  {t:'强忍着走过去', hint:'这是朝廷的账，不是一锭银子能平的', fx:C=>{ S.people=Math.max(0,(S.people||50)-1); return '你挤出人市，那妇人讨价还价的声音一直跟在你背后。你能赎一个，赎不了一街——除非，让卖儿卖女的人家，有田种、有饭吃。这是朝廷的账。（民心−1，但你记住了这笔账）'; }},
 ]},
{id:'pk_jiaoshou', zone:['tianqiao'], w:6,
 txt:C=>`跤场上，一个大汉连摔了七个挑战者，抱拳四顾："还有哪位爷赏脸？"他家班主在旁边吆喝："摔赢我们焦蛮子，彩头十两！"`,
 choices:[
  {t:'让随从下场会会他', hint:'军心+1——看看民间的好身手', fx:C=>{ S.army=Math.min(100,(S.army||50)+1); return '随从下场，三十回合，卖个破绽输了半招——全了跤场的规矩。焦蛮子拉着你随从的手不放："哥哥这身手，营里的吧？"你看着这汉子，心里一动：这样的好身手，不在行伍，可惜了。'; }},
  {t:'问他可愿从军', hint:'或得一员健卒', fx:C=>{ C.know(1); return '焦蛮子挠头："吃粮当兵？俺听人说，营里的饷，十回有八回见不着……"他嘿嘿一笑，"爷要是管发饷，俺跟爷走！"你语塞——募兵先募心，欠饷的朝廷，连跤场的好汉都招不来。'; }},
 ]},
{id:'pk_doue', zone:['tianqiao'], w:6,
 txt:C=>`戏棚里正唱《窦娥冤》，唱到"六月飞雪"一折，台下看戏的老太太哭出了声。旁边她孙女问："祖母，窦娥后来沉冤昭雪了吗？"老太太说："昭雪了——戏里昭雪了。"`,
 choices:[
  {t:'看完这出戏', hint:'戏文里的冤，戏文外的人', fx:C=>{ C.city(0,1); return '散戏了，看戏的人三三两两往外走，都在议论窦娥。你听见一个老者说："戏里有包青天，戏外呢？"没人接话。你忽然想起顺天府前那面落灰的登闻鼓。'; }},
  {t:'替全场人付了戏资', hint:'些许碎银 · 民气+1', fx:C=>{ C.city(0,1); return '班主扯着嗓子谢赏。戏台上的窦娥还在哭，戏台下的人们却因为你这点心意，多了几分笑模样——苦日子里，一点甜就值钱。'; }},
 ]},
{id:'pk_daoqing', zone:['tianqiao'], w:5,
 txt:C=>`桥洞底下，一个盲艺人抱着渔鼓唱道情："……劝世人，早回头，功名富贵水中沤——"唱的是《庄子叹骷髅》。没人给钱，他也不恼，一句一句，唱得极认真。`,
 choices:[
  {t:'放下一块碎银，静静听完', hint:'仁义+1——有人唱，就该有人听', ry:1, fx:C=>{ const m=_m(); m.renyi=Math.min(100,(m.renyi||0)+1); return '一曲终了，盲艺人朝着声音的方向拱拱手："这位爷，是懂曲儿的。"你问他怎么不去人多的地方唱，他笑："骷髅叹，叹的是看破——看破的人，不在热闹处。"'; }},
  {t:'请他唱段喜庆的', hint:'些许碎银', fx:C=>{ return '盲艺人笑笑："喜庆的也会——只是这年头，唱喜庆的，心里虚。"他还是唱了段《百鸟朝凤》，曲子是喜的，调子是凉的。'; }},
 ]},
/* ===== 正阳门外（7） ===== */
{id:'pk_douzhi', zone:['zhengyang'], w:7,
 txt:C=>`豆汁儿摊前，掌柜的吆喝："豆汁儿——焦圈儿——"灰绿的豆汁冒着酸香，外地人捏着鼻子绕着走，老北京蹲在摊前喝得脑门冒汗。`,
 choices:[
  {t:'来一碗，配俩焦圈', hint:'些许碎银 · 图鉴【豆汁儿】', fx:C=>{ G._mfCodexGet('cs_douzhi'); G._mfCodexGet('cs_jiaoquan'); return '第一口酸得你一激灵，第二口竟品出回甘。掌柜的乐了："爷是行家！这东西，爱的爱死，恨的恨死——就跟这世道似的。"（图鉴新启【豆汁儿】【焦圈】）'; }},
  {t:'看看就走——那味儿实在……', hint:'相识度+1', fx:C=>{ C.know(1); return '你皱着眉走过，掌柜的在后面笑："爷，喝不惯不要紧——豆汁儿不挑人，挑缘分。"满摊的老主顾都乐了。'; }},
 ]},
{id:'pk_tanghulu', zone:['zhengyang'], w:6,
 txt:C=>`卖糖葫芦的老汉扛着草靶子，山楂裹的糖稀在太阳底下亮晶晶的。一群孩子围着咽口水，一个穿得破的小丫头拽着娘的衣角不肯走。`,
 choices:[
  {t:'买下一整靶，散给街上的孩子', hint:'些许碎银 · 民气+1 · 图鉴【糖葫芦】', ry:1, fx:C=>{ C.city(0,1); G._mfCodexGet('cs_tanghulu'); return '孩子们一人一串，欢天喜地。那个小丫头举着糖葫芦跑到你面前，举得高高的："爷，先给你咬一口！"糖是甜的，孩子的眼睛比糖还亮。（图鉴新启【糖葫芦】）'; }},
  {t:'买一串自己尝尝', hint:'些许碎银', fx:C=>{ return '酸里裹甜，甜里带酸。你边走边吃，忽然想起自己上一次这样走在街上吃东西，是什么时候？想不起来了。'; }},
 ]},
{id:'pk_miancha', zone:['zhengyang'], w:6,
 txt:C=>`面茶摊子的大铜壶擦得锃亮。掌柜的一手托碗，一手提壶，糜子面冲得飞起，麻酱红糖淋成花——这一手"龙嘴大铜壶"，正阳门外独一份。`,
 choices:[
  {t:'来一碗面茶', hint:'些许碎银 · 图鉴【面茶】', fx:C=>{ G._mfCodexGet('cs_miancha'); return '烫嘴的面茶下肚，浑身都暖了。掌柜的得意："这套家什，打乾隆……打咱们爷爷辈传下来的！"他差点说走嘴的年号，让你心里咯噔一下——老百姓心里，年号已经换了人间。（图鉴新启【面茶】）'; }},
  {t:'看他冲壶的手艺', hint:'繁华+1', fx:C=>{ C.city(1,0); return '一壶水冲了十几碗，碗碗开花。围观的人叫好，掌柜的更来劲，铜壶耍得像活物。这样的市井手艺，宫里花多少钱也买不来。'; }},
 ]},
{id:'pk_huagao', zone:['zhengyang'], w:6, cond:()=>(S.quarter||1)===3,
 txt:C=>`重阳前后，花糕铺子支起了大案——层层枣栗、青红丝，插着五色小旗。老人买糕"步步登高"，讲究的人家还要往娘家送。`,
 choices:[
  {t:'买几盒，散给街坊老人', hint:'些许碎银 · 民气+1 · 图鉴【重阳花糕】', ry:1, fx:C=>{ C.city(0,1); G._mfCodexGet('cs_huagao'); return '老人们捧着糕连声道谢，一个老太太拉着你不撒手："好俊的后生，成家了没有？"你落荒而逃——这大概是今日最凶险的一刻。（图鉴新启【重阳花糕】）'; }},
  {t:'登高看看秋色', hint:'静一静', fx:C=>{ return '你登上城楼边的土坡，满城屋瓦在秋阳下铺到天边。登高望远，本该心旷神怡——可你看到西北角上，又一处人家在出殡。'; }},
 ]},
{id:'pk_laba', zone:['zhengyang'], w:7, cond:()=>(S.quarter||1)===4,
 txt:C=>`腊月初八，庙门口支起大锅熬<b>腊八粥</b>，粥香飘出半条街。穷人们捧着碗排成长队，庙祝一碗一碗地舀，嘴里念着佛。`,
 choices:[
  {t:'捐一笔香火，让粥熬得再稠些', hint:'内帑−1 · 民气+2 · 图鉴【腊八粥】', ry:2, fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-1); C.city(0,2); G._mfCodexGet('cs_labazhou'); G._mfCodexGet('fw_laba'); return '庙祝合十道谢，锅里又下了两斗米。排队的人群里，有人喝出粥稠了，小声说今日遇上善人了。你裹紧大氅，看那一锅白汽升腾——腊八的粥，熬的是人心。（图鉴新启【腊八粥】【腊八施粥】）'; }},
  {t:'也排进队里，喝一碗', hint:'相识度+1', fx:C=>{ C.know(1); return '你捧着粗瓷碗蹲在墙根，和脚夫、乞丐喝同一锅粥。旁边老汉跟你唠嗑："爷面生啊？"你说讨生活的。他叹气："都是讨生活的。"'; }},
 ]},
{id:'pk_huihui', zone:['zhengyang'], w:6,
 txt:C=>`一个戴白帽的回回商人摆着香料摊：胡椒、豆蔻、乳香，香味冲鼻子。他说这些货走海运到泉州，再换驼队进京，路上要走大半年。`,
 choices:[
  {t:'买些香料，听他讲讲海上的事', hint:'商道+1 · 外夷+1', fx:C=>{ S.foreign=Math.min(100,(S.foreign||30)+1); const m=_m(); m.shang=(m.shang||0)+1; return '回回商人说起海上的风浪、佛郎机的夹板船、红毛夷的火炮——"海上的生意是好做，就是海禁一紧，大家都得钻空子。"市舶开禁之利，海寇坐大之弊，都在他这几句话里。'; }},
  {t:'闻闻就走', hint:'相识度+1', fx:C=>{ C.know(1); return '乳香的烟气缭绕，你想起宫里用的也是这样的香——从海外到内廷，隔着多少人的脚力，多少层的盘剥。'; }},
 ]},
{id:'pk_xiangtan', zone:['zhengyang'], w:5,
 txt:C=>`相面摊的幡子上写着"神相许负再传"。先生拉住一个路过的后生看了半天："你呀，三十岁前有一坎，过了，一路青云；过不去……"后生急了："过不去怎样？"先生捻须一笑："给钱。"`,
 choices:[
  {t:'坐下让他也给你相相', hint:'测个字，听个乐——别当真', fx:C=>{ const m=_m(); m.wen=(m.wen||0)+1; return '先生端详你半晌，忽然站起来，掸掸袖子行了个大礼："这位爷，请恕小的不敢相——您这面相，小的这点道行，看不透。"他死活不肯收钱。你起身走了，他在后面看了很久很久。'; }},
  {t:'拆穿他骗人的把戏', hint:'阎罗+1', yl:1, fx:C=>{ const m=_m(); m.yanluo=Math.min(100,(m.yanluo||0)+1); return '你把他的套话一句句点破，先生脸上一阵红一阵白，围观的人哄堂大笑。他收了摊子灰溜溜走了。只是你心里清楚——拆穿一个相士容易，拆穿这世道让人想算命的那份不安，难。'; }},
 ]},
/* ===== 八大胡同（7） ===== */
{id:'pk_pipaji', zone:['badahu'], w:7,
 txt:C=>`半掩的门里传出琵琶声，弹的是《十面埋伏》，金戈铁马，指下生风。门口小厮说：弹琵琶的<b>云娘</b>，是这条街上曲子第一、脾气也第一的。`,
 choices:[
  {t:'递帖子求听一曲', hint:'些许花银 · 文名+1', fx:C=>{ const m=_m(); m.wen=(m.wen||0)+1; return '云娘隔着帘子弹了一曲《夕阳箫鼓》，曲终声未歇。她在帘后淡淡道："爷听曲的样子，像朝中听政的——曲里的杀气，爷听出来了吧？"你一怔：这女子，不简单。'; }},
  {t:'只听墙根，不进去', hint:'不扰清音', fx:C=>{ return '你在墙外听了半曲。琵琶声里的金戈铁马，弹得比教坊司的供奉们狠多了。这样的曲子出自这样的地方——风尘里，未必没有真豪杰。'; }},
 ]},
{id:'pk_baijia', zone:['badahu'], w:8,
 txt:C=>`一个锦衣公子搂着姑娘出门，随手把一把金瓜子撒给迎送的下人，眼睛都不眨。你听见掌柜的赔笑奉承："小公爷海量！"旁边有人啐了一口："成国公府的米，就是这样淌出去的。"`,
 choices:[
  {t:'记下这位"小公爷"', hint:'勋贵子弟如此——该管管了', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); S.flags._xunguiPlay=1; return '你问清了：成国公府的庶子，月例银子不够花，拿府里的祭田契书出去押。祖宗的爵位，后辈的销金窟——勋贵占田、子弟败家，朝野皆知，无人敢管。（厂卫+2 · 勋贵劣迹入册）'; }},
  {t:'富贵人家的消遣，随他去', hint:'相识度+1', fx:C=>{ C.know(1); return '你只当看个热闹。只是那把金瓜子的脆响，和正阳门外施粥的锅边碰勺声，在你耳朵里混成了一片。'; }},
 ]},
{id:'pk_laobao', zone:['badahu'], w:6,
 txt:C=>`一家院子门口，老鸨坐在门槛上抹眼泪：税局的、兵马司的、地皮的、保护钱的，一上午来了四拨。"姑娘们唱曲儿挣的，还不够打发这些祖宗的。"`,
 choices:[
  {t:'听她诉诉苦', hint:'风尘之地，也是营生——各方盘剥，可见一斑', fx:C=>{ C.know(1); return '老鸨掰着指头给你算：一个月唱曲进项多少，各色孝敬多少，落到姑娘们手里还剩多少。你听得皱眉——连风月场的账都这样层层剥皮，何况寻常商户人家。'; }},
  {t:'给她指条"明路"：账目留好，日后有用', hint:'厂卫+1——这些孝敬去了哪，值得查查', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '老鸨眼睛一亮，随即又慌了："爷，您是……？"你说你别管我是谁，把账本留好就是。她半信半疑，到底把话听进去了。九城盘剥的账，总有一本要算。'; }},
 ]},
{id:'pk_jushi', zone:['badahu'], w:6,
 txt:C=>`一位归隐的老翰林在这里赁了个小院养兰。他见你驻足看花，邀你进去吃茶："老朽朝堂上混了三十年，最后明白一个理——兰花不会结党。"`,
 choices:[
  {t:'讨教朝局', hint:'致仕的老臣，满肚子真话', fx:C=>{ const m=_m(); m.wen=(m.wen||0)+1; S.intel=Math.min(100,(S.intel||50)+1); return '老翰林说起党争，一针见血："东林未必皆君子，阉党未必皆小人——可怕的不是党，是事事都要先问哪一党。"他浇着兰花，头也没回，"爷，您说呢？"你说：先生说得是。（文名+1 · 厂卫+1）'; }},
  {t:'讨一盆兰花', hint:'些许花银 · 文名+1', fx:C=>{ const m=_m(); m.wen=(m.wen||0)+1; return '老翰林挑了盆最瘦的给你："这盆不香，但经活。"你捧着兰花出胡同，忽然觉得他送的不是花，是句话。'; }},
 ]},
{id:'pk_qingke', zone:['badahu'], w:6,
 txt:C=>`酒席上，一个清客正给众公子讲朝局："……辽东这一败，该杀的不是经略，是兵部那帮老爷！"公子们听得连连点头。旁边有人小声说：这位的话，比邸报还灵通。`,
 choices:[
  {t:'坐下来听他讲', hint:'清客的清谈——三分消息，七分揣摩', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '清客讲得手舞足蹈：谁的座师是谁、谁的把兄弟管着哪个衙门。消息真假掺半，但那张官场的关系网，倒是织得清楚。这些人不得意，却比得意的人更懂官场。（厂卫+1）'; }},
  {t:'议论朝政，成何体统——拂袖而去', hint:'阎罗+1', yl:1, fx:C=>{ const m=_m(); m.yanluo=Math.min(100,(m.yanluo||0)+1); return '你起身的动静大了些，满席的谈笑声戛然而止。走出院子，你听见里面有人低声问："那位什么来路？"——让他们猜去吧。'; }},
 ]},
{id:'pk_jieao', zone:['badahu'], w:5,
 txt:C=>`最大的那家院子门口，一位公子哥吃了闭门羹——姑娘传出话来："家中有客，公子请回。"公子急了："我出双倍！"丫鬟隔着门答："姑娘说了，有些客，千金也请不动。"`,
 choices:[
  {t:'打听是哪家姑娘', hint:'风尘中的傲骨，难得', fx:C=>{ C.know(1); return '茶房跟你咬耳朵：那位姑娘只接谈得来的客，公卿之子来了三回，吃了三回闭门羹。"人家说，满身铜臭的，曲子都听臊了。"你失笑——这条街上，竟还有这样挑客的。'; }},
  {t:'风尘女子，装什么清高——看罢便走', hint:'随他去', fx:C=>{ return '你摇摇头走了。只是那丫鬟"千金请不动"的话，倒让你记了一路——人活一口气，风尘里也一样。'; }},
 ]},
{id:'pk_maihua', zone:['badahu'], w:5,
 txt:C=>`胡同口，一个老婆婆守着花篮子，篮里的茉莉手串用湿布盖着。她说天不亮就去花市趸的花，"姑娘奶奶们腕子上香一天，我老婆子就有一天的嚼谷。"`,
 choices:[
  {t:'买下她篮里所有的花', hint:'些许碎银 · 仁义+1 · 民气+1', ry:1, fx:C=>{ C.city(0,1); return '老婆婆愣了半天，非要把手串给你戴上："香香手，爷这样的人物，配茉莉。"你戴着一手茉莉香走过半条街——这是今日最便宜的体己，也是最香的。'; }},
  {t:'买一串，顺便听她唠唠', hint:'相识度+1', fx:C=>{ C.know(1); return '老婆婆说这条街上谁家的姑娘心善、谁家的妈妈狠毒、哪个院子去年投了井一个……她说得平静，你听得心惊。花是香的，这胡同里的日子，不都是香的。'; }},
 ]},
/* ===== 顺天府前（7） ===== */
{id:'pk_dengwen', zone:['shuntian'], w:8,
 txt:C=>`顺天府前的<b>登闻鼓</b>，鼓面蒙了一层灰。你问门役：多久没人击鼓了？门役打个哈欠："击鼓？先过我们书吏老爷这关——状纸不合式，回去重写；没有保人，回去找保。鼓么，十年没响了。"`,
 choices:[
  {t:'记下这面蒙灰的鼓', hint:'厂卫+2——民有冤而鼓不响，要这鼓何用', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); S.flags._dengwenGu=1; return '你伸手在鼓面上抹了一把，满手的灰。设这面鼓，是让天下人有冤能申——如今鼓成了摆设，冤都咽进了肚子。顺天府的门槛，该拆了。（厂卫+2 · 登闻鼓之弊入册）'; }},
  {t:'命门役即刻掸鼓，贴在鼓旁立规', hint:'阎罗+1 · 民气+1——就从这面鼓管起', yl:1, fx:C=>{ C.city(0,1); const m=_m(); m.yanluo=Math.min(100,(m.yanluo||0)+1); return '你亮出随从腰牌，门役们吓得鸡飞狗跳，当街掸鼓的掸鼓、研墨的研墨。围观的人越聚越多，有人小声问："这位爷是哪衙门的？"——你听见有人答："管他哪衙门，是给咱办人事的衙门。"'; }},
 ]},
{id:'pk_suohui', zone:['shuntian'], w:8,
 txt:C=>`府衙门口，一个书吏把状纸往告状人怀里一摔："格式不对，回去重写！"转头对另一个塞了钱的，笑脸相迎："您这个妥了，后日过堂。"那没塞钱的，是个瘸腿的老兵。`,
 choices:[
  {t:'替老兵塞了那份钱', hint:'些许碎银 · 仁义+1——这钱花得窝囊，但管用', ry:1, fx:C=>{ C.city(0,1); return '老兵的状子递上去了，他拉着你的手直哆嗦。你却高兴不起来——你替他买的是一份"公平"。这公平要是得花钱买，还要衙门做什么？（老兵的冤状已递——但你记住了这比冤案更难治的病）'; }},
  {t:'记下书吏的嘴脸', hint:'厂卫+3——拿他的顶戴，换人人的方便', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+3); S.flags._yamenGraft=1; return '你把那书吏的姓名班次一一记清。一个小小书吏，敢在光天化日下卖"公平"——背后是府尊的失察，还是分润？这条线，值得拽到底。（厂卫+3 · 衙门索贿实证入册）'; }},
 ]},
{id:'pk_fabang', zone:['shuntian'], w:7, cond:()=>((S.year||1628)%3===0)&&(S.quarter||1)===3,
 txt:C=>`乡试发榜的日子，顺天府前人山人海。中了的披红挂彩，被报喜的围着讨赏；没中的面如死灰，有个老童生看了一遍又一遍，忽然蹲在地上嚎啕大哭——他考了四十年。`,
 choices:[
  {t:'看看今科的名字', hint:'朝廷取士，取的是谁的才', fx:C=>{ const m=_m(); m.wen=(m.wen||0)+1; return '你在榜前站了一炷香。中举的名字里，有几个你认得——是某些大人的门生故旧。也有几个寒门子弟，被同乡抬着游街。科场是天下读书人的独木桥——桥要正，路才正。（文名+1）'; }},
  {t:'劝劝那个老童生', hint:'仁义+1', ry:1, fx:C=>{ const m=_m(); m.renyi=Math.min(100,(m.renyi||0)+1); return '你蹲下来递了块帕子。老童生哭得像个孩子："四十年……我爹等到死，没见着我中……"你不知说什么好。八股这条路，成就了几个，熬干了千万个。'; }},
 ]},
{id:'pk_panwen', zone:['shuntian'], w:7,
 txt:C=>`九门提督的兵丁在盘查进城的客商，一辆粮车被拦了半个时辰——兵丁翻着粮袋，每翻一袋，车把式就往他手里塞点什么。翻到第五袋，兵丁挥手放行了。`,
 choices:[
  {t:'记下这门、这班、这人', hint:'厂卫+2——城门是京师的脸面，脸烂了', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '你在茶棚坐了半个时辰，看了八辆车：塞钱的走，不塞的翻。城门抽分，古已有之——可如今这钱，一文也到不了国库，全进了私囊。守门的是谁放的，拿的是谁的钱？查。（厂卫+2）'; }},
  {t:'多一事不如少一事', hint:'相识度+1', fx:C=>{ C.know(1); return '你喝完茶走了。只是"塞钱的走，不塞的翻"这六个字，让你想起兵部报上来的"九门禁严，奸宄莫入"——好一个禁严。'; }},
 ]},
{id:'pk_mensheng', zone:['shuntian'], w:6,
 txt:C=>`一个衣冠楚楚的中年人在衙门前徘徊，逢人便递帖子："晚生原任太仆寺丞，丁忧守制已满，特来投刺……"他的靴子磨出了边，袖口却浆洗得一丝不苟。`,
 choices:[
  {t:'接过帖子看看他的履历', hint:'在野之人——或可用，或是蠹', fx:C=>{ const m=_m(); m.talent=(m.talent||0)+1; if(Math.random()<0.5){ return '履历干净利落，问对马政，条条是道。你记下他的名字——太仆寺丞，管马政的官，如今朝廷最缺的就是懂马的。守制已满，为何三年不得补？铨选的壅滞，又误一个人才。（在野才俊+1 · 此人可访）'; } return '履历看着光鲜，细问马政，支支吾吾——是个靠门路上位的。你还了帖子。这样的人，朝里已经够多了。（在野甄别+1）'; }},
  {t:'官场钻营，不必理会', hint:'相识度+1', fx:C=>{ C.know(1); return '你侧身走过。他还在逢人递帖，腰弯得一次比一次深。你忽然觉得可悲——为官一任的本事，最后都要折算成门生帖子的厚度。'; }},
 ]},
{id:'pk_zhougan', zone:['shuntian'], w:7, cond:()=>_cold(),
 txt:C=>`顺天府设的<b>粥厂</b>前排着长队。你凑近一看，锅里的粥稀得照见人影。领粥的百姓敢怒不敢言——管粥的胥吏在旁剔着牙："就这个，爱喝不喝。"`,
 choices:[
  {t:'当场验粥：插筷不倒，才是赈粥', hint:'厂卫+2 · 民气+2——筷子立不住，人头就得落', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); C.city(0,2); return '你捡起一根筷子插进锅里——筷子应声而倒。你把锅沿一拍："顺治七年定例，赈粥插筷不倒！米呢？！"胥吏脸都白了，围观的人群炸了锅。赈粮的窟窿，捅破一层皮了。（厂卫+2 · 民气+2 · 粥厂克扣入册）'; }},
  {t:'忍下这口气，先记下来', hint:'厂卫+2——打蛇要打七寸', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '你端着那碗照见人影的粥，慢慢喝完，把米数记在心里——一锅粥几升米，朝廷拨的是多少，胥吏报的是多少。这笔账，回宫里算。（厂卫+2）'; }},
 ]},
{id:'pk_chushi', zone:['shuntian'], w:5,
 txt:C=>`衙门影壁前，一群人在看新贴的告示：某御史参某给事中"交通宦官"，被参的次日反参"挟私构陷"。看热闹的议论纷纷："狗咬狗。""嘘——人家那叫'台谏'。"`,
 choices:[
  {t:'看完两份参本', hint:'党争的火候，都在字缝里', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); const m=_m(); m.wen=(m.wen||0)+1; return '两份参本，字缝里都是刀。你从头看到尾——参的全是私德，没一件国事。言官成了咬人的犬，朝廷成了拴犬的桩。这张告示，比十份塘报更能让你看清朝局。（厂卫+1 · 文名+1）'; }},
  {t:'摇头走开', hint:'相识度+1', fx:C=>{ C.know(1); return '你挤出人群。身后有人叹："天天看他们咬，正经事谁办？"你脚步一顿——这句话，比两份参本都重。'; }},
 ]}
);

/* ---------- 导出 ---------- */
G.MFU_EXTRA_EVENTS = MFU_EXTRA;
G.MFU_NIGHT_EVENTS = MFU_NIGHT;
G.MFU_GHOST_POOL = MFU_GHOST_POOL;

/* ---------- 旧事件多幕升级（10件示范：文字加厚、分支真分岔） ---------- */
const MFU_UPGRADE = {
mj01:{ know:2, nodes:{
  start:{ txt:C=>`隆冬的风跟刀子似的。城墙根下蹲着个冻僵的老军，怀里紧紧揣着一张黄纸——你借火折子的光看清了，是三十年前戍边的告身，名字磨得快看不清了。旁边乞丐说，他在这儿蹲了三天了。`,
    choices:[
      {t:'蹲下来，与他说话', hint:'同是天涯沦落人', next:'talk', fx:C=>{ return '老军抬起浑浊的眼睛看你，往旁边挪了挪，给你让出一小块背风的墙根。'; }},
      {t:'放下点钱就走', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '你把钱放在他怀里，转身走了。走出老远回头看，他还捧着钱望着你的方向——寒冬里的一点热乎气，救得了一时，救不了一世。'; }}
    ]},
  talk:{ txt:C=>`老军缓过劲来，话也多了：万历年间在辽东当过兵，打过萨尔浒——"那一仗，弟兄们填进去多少啊。"后来裁军，军户没了着落，一路讨饭回京，想寻当年的老把总，才知道人早没了。"就剩这张纸了，"他摩挲着告身，"证明我老周头，也给大明朝站过岗。"`,
    choices:[
      {t:'替他安置：暖处、厚被、一冬的炭米', hint:'内帑−2 · 民气+2 · 仁义+3 · 结一善缘', ry:3, fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-2); C.city(0,2); C.npc('laojun','老军周头'); C.chain('laojun','warm',6); return '你唤随从把他安置进城隍庙的暖棚，又留了炭米钱。老军抱着告身给你磕头，额头碰在冻土上，一声一声。你扶他起来时，他忽然说了句："爷，边军……如今的边军，比我们那会儿还苦。朝廷可别亏了当兵的。"'; }},
      {t:'细问边军旧事', hint:'厂卫+2——老兵的话里有边情', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); C.npc('laojun','老军周头'); return '你听他讲了半个时辰：哪年哪个总兵吃了空饷、哪段边墙的墩台是样子货、军户逃亡是怎么回事……比兵部的塘报实在一百倍。临走你把他的安顿也一并交代了。（厂卫+2）'; }},
      {t:'给一锭银子，劝他寻个活路', hint:'内帑−1 · 仁义+1', ry:1, fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-1); return '老军捧着银子要磕头，你拦住他："活着。"他怔了半天，重重点头："活着。"'; }}
    ]}
}},
mj03:{ know:2, nodes:{
  start:{ txt:C=>`人市边上，一个老汉跪着，面前跪着个十来岁的闺女，头上插着<b>草标</b>——卖人的记号。闺女低着头，手把衣角拧成了麻花。围观的人叹气："辽饷一加，人就不值钱了。"`,
    choices:[
      {t:'上前问个缘由', hint:'先把事情问清楚', next:'ask', fx:C=>{ return '老汉见有人问，膝行两步迎上来——'; }},
      {t:'见不得这个，快走', hint:'阎罗+1', yl:1, fx:C=>{ return '你加快脚步走开了。可那根草标，在你眼前晃了一路——插在它上面的，是朕的子民。'; }}
    ]},
  ask:{ txt:C=>`老汉是宛平的佃户：主家加租、官府加派，去年颗粒无收，婆娘病死了，还欠着印子钱。"不是人做的事啊，"他扇自己的脸，"可卖了她，她好歹有口饭吃……"闺女忽然开口，声音细细的："爹，我不怕。"`,
    choices:[
      {t:'放钱在他手里：不卖，回去过日子', hint:'内帑−2 · 民气+2 · 仁义+3 · 结一善缘', ry:3, fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-2); C.city(0,2); C.npc('mainv','卖女的老汉'); C.chain('mainv','saved',6); return '老汉捧着钱愣了半天，嚎啕大哭。闺女忽然抬头看了你一眼——那一眼你记了很久。走出人市你想：今日救下这一个，人市上还有多少个？'; }},
      {t:'买下她，送入信得过的善堂', hint:'内帑−3 · 相识度+2——救人须救彻', fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-3); C.know(2); C.npc('mainv','卖女的父女'); C.chain('mainv','shantang',8); return '你唤随从带他们去善堂落户。闺女回头看了你三回。老汉磕头磕出了血。'; }},
      {t:'追问：印子钱是谁放的？', hint:'厂卫+2——顺着藤摸瓜', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); C.chain('mainv','loan',6); return '老汉哆哆嗦嗦说了个名号——城里专放印子钱的"阎老西"，背后是某位勋贵的外宅。你把这个名字记下了。民不聊生，从来不是没有缘由的。（厂卫+2）'; }}
    ]}
}},
mj05:{ know:2, nodes:{
  start:{ txt:C=>`人群一阵骚动——个<b>小乞儿</b>顺人荷包，被失主推倒在地，拳脚眼看要落下去。孩子也就八九岁，蜷成一团，怀里死死护着个空荷包。`,
    choices:[
      {t:'喝止众人', hint:'先问清楚再说', next:'ask', fx:C=>{ return '你一声喝住。失主见你衣着体面，悻悻收了手。孩子从胳膊缝里偷偷看你。'; }},
      {t:'报官，让官差带走', hint:'阎罗+2——王法如此', yl:2, fx:C=>{ return '官差拖着孩子走了，孩子的哭声细细的。旁边老者叹气："作孽哟，这么大点儿……"你走出半条街，那哭声还在耳朵里。'; }}
    ]},
  ask:{ txt:C=>`孩子吓坏了，问三句答一句。问到最后才挤出来：弟弟病了，烧了三天，药铺坐堂的先生说，再不吃药就熬不过这个冬——"我就偷这一回……"他把荷包递还回来，里面一文钱都没有。`,
    choices:[
      {t:'由他去，再丢点钱给孩子们买药', hint:'些许碎银 · 民气+1 · 仁义+2', ry:2, fx:C=>{ C.city(0,1); return '你装作没发觉，又多丢下几文。身后传来小声的"谢谢爷"——到底是孩子，良心还没饿没。'; }},
      {t:'跟他去看看他弟弟', hint:'看看到底是真是假', next:'home', fx:C=>{ return '孩子愣了愣，在前头一瘸一拐地带路，走进一条比夜色还深的巷子。'; }},
      {t:'"谁教你干这个的？"', hint:'孩子背后，往往有人', next:'boss', fx:C=>{ return '孩子的眼神一下子慌了，头摇得像拨浪鼓——越是不说，越是有鬼。'; }}
    ]},
  home:{ txt:C=>`窝棚里躺着个更小的孩子，脸烧得通红，气若游丝。家徒四壁，灶是冷的。小哥儿俩的爹娘，去年冬天没熬过来。`,
    choices:[
      {t:'请大夫、抓药、留一冬的米', hint:'内帑−1 · 民气+2 · 仁义+3', ry:3, fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-1); C.city(0,2); C.npc('gaier','兄弟俩'); return '大夫请到，药煎上，米倒进缸里。大孩子跪在窝棚门口给你磕头，你没拦——这一跪，是替他自己跪的，跪完了，他就还是个人。'; }},
      {t:'留下药钱，不多管', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '你把钱放在灶台就走了。身后传来大孩子带着哭腔的喊声："爷！您贵姓——"你没回头。'; }}
    ]},
  boss:{ txt:C=>`你顺着孩子的眼神找到巷口——一个横肉汉子斜着眼打量你，手底下还聚着五六个这样的孩子。<b>丐头</b>。孩子的每一分"进项"，都要过他的手。`,
    choices:[
      {t:'记下此人，回去着五城兵马司拿问', hint:'厂卫+2 · 民心+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); S.people=Math.min(100,(S.people||50)+1); C.chain('gaitou','busted',5); return '你记下他的样貌和这条巷子。三日后，五城兵马司按图拿人——只是你知道，拿了一个丐头，明天还会有新的丐头。根子不在巷子里，在朝堂上。'; }},
      {t:'当面砸他一顿，吓唬他散了这些孩子', hint:'阎罗+2 · 民气+1', yl:2, fx:C=>{ C.city(0,1); return '你随行的人动了手。丐头抱头鼠窜，孩子们作鸟兽散——散了去哪呢？你站在巷口，忽然觉得自己这顿打，打得没什么底气。'; }}
    ]}
}},
mj06:{ know:2, nodes:{
  start:{ txt:C=>`大杂院里乱成一团——<b>产妇难产</b>，已经折腾了一天一夜。稳婆叉着腰站在门口："先说好，喜钱五十两，少一个子儿，我老婆子抬腿就走！"产妇的男人蹲在门口，把头埋在两膝中间。`,
    choices:[
      {t:'钱我出，稳婆先进去', hint:'救人要紧', next:'wait', fx:C=>{ return '稳婆掂着钱，这才扭进门去。院子里静下来，静得能听见屋里的每一声呻吟。'; }},
      {t:'五十两？这是趁火打劫', hint:'先理论理论', next:'argue', fx:C=>{ return '稳婆把眼一翻："爷，两条命呢，您跟我讲价钱？"'; }}
    ]},
  argue:{ txt:C=>`产妇的男人扑过来拉住你，直摇头："爷，别跟她置气——全城的稳婆都这个价，得罪了她，没人敢接啊……"院里几个婆子也劝：人命关天，先忍这口气。`,
    choices:[
      {t:'忍气付钱，救人', hint:'些许碎银——两条命', next:'wait', fx:C=>{ return '你把银子拍在稳婆手里。她立刻换了副面孔，颠颠地进去了。'; }},
      {t:'偏不惯着：另寻稳婆，再请大夫', hint:'内帑−1 · 仁义+2', ry:2, next:'doctor', fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-1); return '你让人分头去请。那稳婆抱着胳膊看笑话："看你们能请动谁——"'; }}
    ]},
  doctor:{ txt:C=>`人请来了——是太医院退下来的老医官，恰好住在附近。老医官进门只看了一眼，就斥那稳婆胡来，亲自上手调理。`,
    choices:[
      {t:'守着，等信儿', hint:'内帑−1 · 民气+3 · 仁义+2', ry:2, fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-1); C.city(0,3); return '后半夜，屋里传出婴儿啼哭。老医官出来擦汗："母子平安。"满院子的人念起佛来。产妇的男人要给你跪下，你拦住他——这一院子的欢喜，比金殿上的山呼好听。'; }}
    ]},
  wait:{ txt:C=>`一个时辰，两个时辰。日头偏西了。忽然——屋里传出一声嘹亮的婴儿啼哭。`,
    choices:[
      {t:'再请个大夫看看产后', hint:'内帑−1 · 民气+2 · 仁义+2', ry:2, fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-1); C.city(0,2); return '稳婆出来报喜："母子平安！"大夫看后也说无碍。产妇的男人拉着半个胡同的人给你作揖。你看着襁褓里那张小脸——这个孩子生下来了，还有千千万万个孩子，生在一个什么样的天下，全看你。'; }},
      {t:'悄悄留下喜钱就走', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '你把喜钱压在窗台上，趁满院子欢喜正浓，悄悄走了。做了好事不留名——这感觉，比受朝拜还舒坦。'; }}
    ]}
}},
mj07:{ know:2, nodes:{
  start:{ txt:C=>`顺天府门前，一个<b>喊冤的老汉</b>被两个衙役往外拖，手里举着状纸喊得声嘶力竭："军田！那是我们全屯的军田啊——"状纸被踩进了泥里。围观的人敢怒不敢言。`,
    choices:[
      {t:'上前，替他把状纸捡起来', hint:'先听听什么冤情', next:'ask', fx:C=>{ return '你捡起那张泥乎乎的状纸，吹了吹。老汉像抓住救命稻草，膝行过来抱住你的腿。'; }},
      {t:'随众人叹口气，走了', hint:'管不过来的', fx:C=>{ return '你挤出人堆。身后衙役的呵斥和老汉的哭喊搅在一起——这样的戏码，顺天府前每天不知道要演几回。'; }}
    ]},
  ask:{ txt:C=>`老汉是京卫军屯的老军户：世袭的军田，去年被<b>一位侯爷的家人</b>圈占了大半，屯里几十户人家没了生计。告到卫所，卫所不敢管；告到顺天府，状子递不进去——"人家门口的石狮子，比县太爷的官威都大！"`,
    choices:[
      {t:'细问侯府名目与经手人，记下', hint:'厂卫+2——勋贵占田，正缺实证', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); C.chain('juntian','evidence',5); return '你把侯府的名号、经手的家人、圈田的亩数一一记下。老军户怔怔看你："爷……您到底是？"你说："你状纸递不上去的地方，我递得上去。"（厂卫+2，证据在案）'; }},
      {t:'给他些钱，劝别告了', hint:'内帑−1——治标不治本', fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-1); return '他接了钱，腰弯得更低了："谢爷赏。"你走出老远，听见他跟人念叨"递不上去的，都递不上去的"。'; }},
      {t:'替他写状，教他投通政司', hint:'相识度+2 · 仁义+1', ry:1, fx:C=>{ C.know(2); return '你代他另写一状，教他绕开顺天府、直投通政使司的门路。老军户捧着状子千恩万谢——能不能告赢你不知道，但至少，这条告状的路，不该被堵死。'; }}
    ]}
}},
mj13:{ know:2, nodes:{
  start:{ txt:C=>`隆福寺前的<b>粥厂</b>排着长队。你凑近一看，锅里的粥清得照见人影——官府拨的赈米，层层过手，到了锅里就剩这么点意思。排队的人捧着碗，没人言语。`,
    choices:[
      {t:'盛一碗，尝尝', hint:'亲眼看看赈灾赈成了什么样', next:'taste', fx:C=>{ return '你排进队里，领了一碗。粥是温的，米粒数得清。'; }},
      {t:'自掏腰包买米添进粥锅', hint:'内帑−2 · 民气+2 · 仁义+2', ry:2, fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-2); C.city(0,2); return '十石好米倒进锅里，粥一下子稠了。管事的愣着，你只说了一句："粥是给人吃的。"排队的人群里，有人小声问："这位爷是哪家的菩萨？"'; }},
      {t:'记下管事的名姓', hint:'厂卫+2——赈米去哪了，要个说法', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); C.chain('zhouchang','graft',4); return '你不声不响，把管事吏员的名姓、米袋上的批号都记下了。赈灾的米都敢伸手——这笔账，回宫再算。（厂卫+2）'; }}
    ]},
  taste:{ txt:C=>`碗底沉着几粒带壳的糙米。排在你前头的老汉苦笑："爷，别嫌——就这，还是托了隆福寺的福。彰义门外那个粥厂，前儿饿死人了。"`,
    choices:[
      {t:'追查赈米去向', hint:'厂卫+2 · 民心+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); S.people=Math.min(100,(S.people||50)+1); C.chain('zhouchang','graft',4); return '你顺着米袋的批号一路问下去：户部放粮、仓场转运、粥厂领米——三道手，每道都薄一层。硕鼠之名，回宫要一个个对上号。（厂卫+2）'; }},
      {t:'买米添锅，先让今天的人吃饱', hint:'内帑−2 · 民气+2 · 仁义+2', ry:2, fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-2); C.city(0,2); return '十石好米倒进锅里，粥稠了。老汉捧着第二碗，手直哆嗦："今儿这粥，是给人吃的了。"'; }}
    ]}
}},
mj19:{ know:2, nodes:{
  start:{ txt:C=>`街角，一个<b>瞎眼的妇人</b>靠给人缝补过活。她的针脚细密得惊人——看不见的人，手比谁都稳。摊子半天没开张了，她也不吆喝，只是低着头，一针，一针。`,
    choices:[
      {t:'请她缝补一件衣裳', hint:'照顾她的生意', next:'sew', fx:C=>{ return '她接过衣裳，指尖一捻料子，又状似无意地拂过你的袖口——手忽然顿了顿。'; }},
      {t:'放下钱就走，不用补', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '她摸着钱，数了三遍："爷，三文就够，三文就够……"多留的钱她死活不肯收，最后收下了一半，千恩万谢。'; }}
    ]},
  sew:{ txt:C=>`"爷这料子，是江宁织造的妆花缎。"她的声音很轻，"针脚我不敢下重了——爷这样的人，不该是我这摊子上的主顾。"你心里一惊：瞎子看不见，却比明眼人看得还清楚。`,
    choices:[
      {t:'"婶子好手感。我就是个做小买卖的。"', hint:'相识度+2', fx:C=>{ C.know(2); return '她笑了，没戳破你："小买卖好啊，小买卖安稳。"她低头缝衣，针脚又轻又匀。你们有一搭没一搭地说着话，说天气，说米价，说她那个死在边关的儿子。'; }},
      {t:'问她：眼睛还能治么', hint:'内帑−1 · 仁义+3 · 结一善缘', ry:3, fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-1); C.npc('xiafu','缝补的瞎婶'); C.chain('xiafu','eyes',6); return '她怔了怔："大夫说，是层白翳，金针拨得开——只是那得多少银子啊。"你没接话，替她约好了城里有名的眼科先生。她坐在原地，那双看不见的眼睛里，慢慢蓄满了泪。'; }}
    ]}
}},
mj23:{ know:2, nodes:{
  start:{ txt:C=>`茶馆门口，一个<b>穷教书先生</b>摆着代写书信的摊子。他写字极快，一笔行书漂亮得让人挪不开眼。来写信的多是引车卖浆之辈，他一边写一边轻声念，唯恐人家听不懂。`,
    choices:[
      {t:'请他代写一封信', hint:'试试他的才学', next:'test', fx:C=>{ return '先生铺纸研墨，抬眼问你："爷要写给谁？"'; }},
      {t:'站在旁边看他写字', hint:'相识度+1', fx:C=>{ C.know(1); return '你看了半晌。他替一个卖菜的写家信，替一个老太太写诉状，替一个赶考的润色文章——笔底有乾坤，人却穷得叮当响。'; }}
    ]},
  test:{ txt:C=>`你说随意。他提笔写了一阕小令，词意清峻，用的是辛稼轩的韵。你与他攀谈，越谈越心惊：经史子集信手拈来，于朝政得失更有一番冷峻见识。问他功名——他苦笑："七试不第。文章做得好的，考不过背得熟的。"`,
    choices:[
      {t:'延他为西席：我有个侄儿要启蒙', hint:'内帑−1 · 相识度+2 · 收一文人', fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-1); C.know(2); C.npc('jiaoshu','教书先生'); C.chain('jiaoshu','hired',5); return '先生泪流满面，长揖到地："再生之恩。"你扶住他——读书人但凡有条活路，谁愿意死？'; }},
      {t:'记下姓名籍贯，荐往国子监', hint:'或得真才（链有后文）', fx:C=>{ C.npc('jiaoshu','教书先生'); C.chain('jiaoshu','guozijian',6); return '你问清他的姓名籍贯，说京里或有门路。他不敢相信，追问了三遍。你说："大明的抡才之道若只会取背书的，那是取士瞎了眼，不是你瞎了。"'; }},
      {t:'赠银劝他回乡', hint:'内帑−1 · 仁义+1', ry:1, fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-1); return '他捧着银子，哽咽道："京师居，大不易啊。"你目送他出了茶馆，背影比来时直了些。'; }}
    ]}
}},
bs04:{ know:1, nodes:{
  start:{ txt:C=>`斗鸡场边人声鼎沸，一只<b>秃尾巴黑鸡</b>连赢三场，凶悍异常。押注的、看稀罕的、卖瓜子的一团乱。鸡主人抱着胳膊，一脸"还有谁"。`,
    choices:[
      {t:'挤进去看一场', hint:'图个乐呵', next:'watch', fx:C=>{ return '你挤到人堆前头——第四场，正开锣。'; }},
      {t:'斗鸡走狗，没什么看头', hint:'走吧', fx:C=>{ return '你摇摇头走了。身后喝彩声震天——太平年月斗鸡走狗，乱世年月，鸡的价钱比人命都稳当。'; }}
    ]},
  watch:{ txt:C=>`秃尾巴又是一阵猛啄，对手落荒而逃。满场喝彩里，一个输红了眼的汉子凑过来："爷，借二两翻本，就二两！那秃尾巴我看透了，下一场必败！"`,
    choices:[
      {t:'不借。劝他收手', hint:'相识度+1 · 仁义+1', ry:1, fx:C=>{ C.know(1); return '汉子悻悻去了，转头又跟别人借。半个时辰后，秃尾巴又赢了。你听见汉子在场边嚎——翻本翻本，多少人翻进了沟里。'; }},
      {t:'借他二两：输了不用还', hint:'些许碎银', fx:C=>{ return '汉子千恩万谢地去了。结果？秃尾巴照样赢了。汉子攥着你那二两银子的欠条，又来找你："爷，再借点，我一定……"你摇摇头走了。赌之一字，从来都是无底洞。'; }},
      {t:'"我押秃尾巴赢，你押它输，如何？"', hint:'小赌怡情——输赢皆有话说', next:'bet', fx:C=>{ return '汉子眼睛一亮："成！"'; }}
    ]},
  bet:{ txt:C=>`锣声一响，两鸡入场。秃尾巴一个飞扑——`,
    choices:[
      {t:'看结果', hint:'听天由命', fx:C=>{
         if(Math.random()<0.6){ const m=_m(); m.renyi=Math.min(100,(m.renyi||0)+0); return '秃尾巴三招之内又赢了。汉子把二两银子拍在你手里，脸色灰败。你把银子推回去："拿回去，买米。"他怔了半天，给你鞠了一躬——这一躬，比赢钱受用。'; }
         return '邪了门了——秃尾巴一个趔趄，被对手啄翻在地！满场哗然。汉子乐得直蹦，硬要分你一半彩头。鸡主人抱着他的宝贝鸡，脸比鸡冠子还绿。'; }},
      ]}
  }},
bs11:{ know:1, nodes:{
  start:{ txt:C=>`腊月初八，<b>隆福寺施粥</b>。天不亮就排起了长队，老和尚亲自掌勺，一勺一勺，不疾不徐。寒风吹着粥的热气，吹不散排队人的跺脚声。`,
    choices:[
      {t:'排一回队，领一碗', hint:'图鉴【腊八粥】· 民气+1', next:'queue', fx:C=>{ G._mfCodexGet('cs_labazhou'); G._mfCodexGet('fw_laba'); return '你裹在队伍里，跟着往前挪——'; }},
      {t:'替寺里添十石米', hint:'内帑−2 · 民气+2 · 仁义+2', ry:2, fx:C=>{ S.neichu=Math.max(0,(S.neichu||0)-2); C.city(0,2); G._mfCodexGet('cs_labazhou'); return '知客僧合掌致谢，要留你的名。你摆摆手："写「朱施主」就好。"'; }}
    ]},
  queue:{ txt:C=>`轮到你时，粥还烫。你捧着粗瓷碗蹲在墙根喝，旁边老乞丐跟你唠嗑："今儿这粥稠！爷，面生啊——头回来？"你说头回来。他咧嘴一笑："那你可赶上好年景了，去年这时候，粥里能照见人影。"`,
    choices:[
      {t:'与老乞丐多聊一会儿', hint:'听听最底下的人怎么过年景', fx:C=>{ C.know(2); return '老乞丐在这墙根蹲了二十年：哪年的粥稠、哪年的粥稀、哪年饿死了多少人、哪年来了个真放粮的好官——一部粥厂的编年史，比户部的账真实。临别他拍拍你的肩："后生，腊八节好。"'; }},
      {t:'喝完就走，顺手把碗洗了', hint:'相识度+1', fx:C=>{ C.know(1); return '你把碗洗净还到桶里。小沙弥愣了半天——领了粥还自己洗碗的，一年遇不上三个。'; }}
    ]}
}},
};
G.MFU_EVENT_UPGRADE = MFU_UPGRADE;

/* ---------- 新增图鉴词条 ---------- */
(G._MFU_CODEX||[]).push(
  {id:'fw_guci', cat:'风物节令', name:'京音鼓词', txt:'三弦一抱，盲艺人走街串巷唱鼓词——三国水浒、时事新闻，无所不唱。民间的"邸报"：哪个官倒了、哪里遭了灾，头天的事，第二天就进了唱词。词糙理直，最见民心向背。'},
  {id:'cs_huntunye', cat:'吃食', name:'馄饨挑子', txt:'一副挑子两头挑：一头锅灶柴火一头碗盏，夜深入静走街串巷。擀皮裹馅下锅一气呵成，猪油虾皮紫菜一浇——车夫更夫夜游神的救命粮。"馄饨侯"的前身，明代已在京城夜巷里挑了几十年。'},
  {id:'fw_guishi', cat:'风物节令', name:'鬼市', txt:'三更开市、天明即散，灯笼罩黑布，讲价摸袖子。货不问来路——夜里的古董、失主的财物、宫里的旧物，都在这里过手。买定离手，真假自辨，天明之后，谁也不认识谁。老北京的暗面，尽在此市。'},
  {id:'fw_doushi', cat:'风物节令', name:'斗诗酒令', txt:'文人酒宴以诗为令：出上句、对下句，错者罚酒。唐人诗句、宋人词章，皆是令中兵刃。落第举子、候补官员、清客相公，一张酒桌就是个小文坛——诗才高低，三杯立见。'},
  {id:'qh_jianbao', cat:'风物节令', name:'掌眼与打眼', txt:'古玩行话：断真伪曰"掌眼"，看走眼买了假货曰"打眼"，捡了漏曰"捡着"。琉璃厂的老朝奉，一双眼睛练了一辈子——真品看包浆看火气，假货看贼光看做旧。这一行，水比什刹海还深。'}
);
})();


/* ============================================================
   事件池扩容·第二批（v236：+220件，冲350总量）
   调子：人生百态，世道人心——有忠有奸、有暖有凉、有哭笑不得。
   写法同第一批：MFU_EXTRA_EVENTS 追加，引擎按 zone/w/cond 抽取。
   ============================================================ */
(function(){
const G = window;
const _qk = ()=> (S.year||1627)*10+(S.quarter||1);
const _m  = ()=> G._mf();
const _cold = ()=>{ const q=(S.quarter||1); return q===4||q===1; };
const EX = (G.MFU_EXTRA_EVENTS = G.MFU_EXTRA_EVENTS||[]);

/* ---------- 茶馆（28件） ---------- */
EX.push(
{id:'pk2_cg_01', zone:['chaguan'], w:8, txt:C=>`临窗一桌，两个老者拍着桌子争一件事：<b>袁崇焕</b>到底能不能五年平辽。一个说"袁蛮子是擎天柱"，一个冷笑"五年？他先把自己五年进去吧"。满座侧耳。`,
 choices:[
  {t:'坐下听个分明', hint:'相识度+1', fx:C=>{ C.know(1); return '你听了一下午。公说公有理，婆说婆有理——唯有一样相同：谁都说不准，可谁都敢拍胸脯。京师的茶馆，就是这样的地方。'; }},
  {t:'插一句："辽东的雪，比京里的大。"', hint:'语惊四座', fx:C=>{ C.know(2); return '满座静下来看你。半晌，方才拍桌的老者叹道："这位爷像是见过那边的雪。"你没再接话，呷了口茶——有些话，说多了就是祸。'; }}
 ]},
{id:'pk2_cg_02', zone:['chaguan'], w:7, cond:()=>(S.partyHeat||0)>=55, txt:C=>`角落一桌压着嗓子说话，你依稀听见"东林""阉党余孽"几个字，还有一句"早晚要清算"。见你落座，那几人立刻岔开话头，谈起了天气。`,
 choices:[
  {t:'装作没听见，喝你的茶', hint:'明哲保身', fx:C=>{ return '你低头喝茶。京城的水太深，深到茶馆里咳嗽一声都要看看四周。'; }},
  {t:'给那桌送一壶好茶', hint:'些许碎银 · 或闻党争内情', fx:C=>{
     if(Math.random()<0.6){ S.intel=Math.min(100,(S.intel||50)+2); return '茶送过去，话就活络了。你只听了个大概：两边都在攒对方的把柄，只等一个由头。你默默记下了几个名字。（厂卫+2）'; }
     return '茶送过去，那几人道了谢，却起身结账走了——他们比你想的更小心。'; }},
  {t:'朗声谈一句圣人之道，搅了他们的局', hint:'相识度+1', fx:C=>{ C.know(1); return '你大谈"君子群而不党"，声音不高不低，正好让那桌听见。那几人对了个眼色，散了。掌柜的朝你拱拱手——他最怕茶馆里谈出祸事。'; }}
 ]},
{id:'pk2_cg_03', zone:['chaguan'], w:8, txt:C=>`一个<b>相面的</b>在你对面坐下，盯着你的脸看了半晌，忽然压低声音："这位爷——骨骼清奇，是<b>帝王之相</b>啊！"旁边几桌都扭头看你。`,
 choices:[
  {t:'哭笑不得："先生这话要杀头的。"', hint:'相识度+1', fx:C=>{ C.know(1); return '相面的嘿嘿一笑："在下只相面，不相命——爷这面相，在下不敢说，也不敢收钱。"他收拾摊子就走，走了两步又回头："爷，积德。"'; }},
  {t:'赏他一两银子："借你吉言。"', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '他接过银子，神神秘秘地掐算半晌："爷记着——西北方向的火，要小心。"说完作了个揖，飘然去了。神神叨叨，也不知是真有本事还是混饭吃。'; }},
  {t:'沉下脸："胡说八道。"', hint:'吓退他', fx:C=>{ const m=_m(); m.yanluo=Math.min(100,(m.yanluo||0)+1); return '相面的被你一瞪，腿肚子转筋，连连作揖："小的眼拙，小的眼拙！"收拾摊子落荒而逃。满座茶客看你，都带了几分惧色。（阎罗+1）'; }}
 ]},
{id:'pk2_cg_04', zone:['chaguan'], w:8, txt:C=>`说书先生一拍醒木，说的是<b>万历三大征</b>：宁夏之役、朝鲜之役、播州之役。说到李如松血战碧蹄馆，满堂喝彩；说到"三大征把张太岳攒的家底打空了"，满堂又静了。`,
 choices:[
  {t:'听完这场，多给些赏钱', hint:'些许碎银 · 图鉴【万历三大征】', fx:C=>{ G._mfCodexGet('rw_sandazheng'); C.know(1); return '散场时你在笸箩里多搁了一块碎银。说书先生朝你这边深深一揖——他看出来了，你听的不只是热闹，是里头那本账。'; }},
  {t:'听完就走', hint:'图鉴【万历三大征】', fx:C=>{ G._mfCodexGet('rw_sandazheng'); return '散场的人议论纷纷：有人说先帝爷武功赫赫，有人说打仗就是打银子。你走在后头想：家底这个东西，攒起来三代人，花起来一场仗。'; }}
 ]},
{id:'pk2_cg_05', zone:['chaguan'], w:7, cond:()=>(S.grain===undefined?500:S.grain)<320, txt:C=>`茶客们都在说<b>米价</b>。"前门外的米铺，一天一个价。""陕西来的粮船断了，说是路上叫乱军截了。"角落里一个汉子攥着茶杯，手背上青筋直暴——他的家小，怕是快断顿了。`,
 choices:[
  {t:'悄悄替他结了茶钱，再留些碎银', hint:'些许碎银 · 仁义+2', ry:2, fx:C=>{ return '汉子发现茶钱被人结了，四下张望。你早就出了门。第二天掌柜的告诉你：那汉子在门口站了一炷香，朝着你走的方向作了个揖。'; }},
  {t:'细问粮路断在何处', hint:'厂卫+1 · 或得民情', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '你与他攀谈，问清截粮的地界、乱军的旗号。他知无不言——世道把人逼到墙角，墙角的动静就瞒不住了。（厂卫+1）'; }},
  {t:'只听不问', hint:'走吧', fx:C=>{ return '你又坐了一会儿。米价、粮路、饷银、灾情——茶馆就是民间的户部，只是这里的账，没人做假。'; }}
 ]},
{id:'pk2_cg_06', zone:['chaguan'], w:6, know:1, txt:C=>`一个<b>落魄秀才</b>在茶馆里替人润色文章换茶喝，写得不坏。他认出你是常客，凑过来低声道："爷，晚生有一策，可安天下——只恨无门入奏。"`,
 choices:[
  {t:'听他说完这一策', hint:'或得真才，或听空谈', next:'cg06b', fx:C=>{ return '秀才眼睛一亮，左右看看，压低声音——'; }},
  {t:'"策子留着，先把日子过好。"', hint:'相识度+1', fx:C=>{ C.know(1); return '秀才讪讪地坐了回去。你看见他袖口的补丁——治国平天下的策子人人都有，先修身齐家的却没几个。'; }}
 ],
 nodes:{ start:{ txt:C=>`一个<b>落魄秀才</b>在茶馆里替人润色文章换茶喝，写得不坏。他认出你是常客，凑过来低声道："爷，晚生有一策，可安天下——只恨无门入奏。"`,
   choices:[
    {t:'听他说完这一策', hint:'或得真才，或听空谈', next:'cg06b', fx:C=>{ return '秀才眼睛一亮，左右看看，压低声音——'; }},
    {t:'"策子留着，先把日子过好。"', hint:'相识度+1', fx:C=>{ C.know(1); return '秀才讪讪地坐了回去。你看见他袖口的补丁——治国平天下的策子人人都有，先修身齐家的却没几个。'; }}
   ]},
  cg06b:{ txt:C=>`他说的是清丈田亩、均平赋役——条条切中时弊，就是每一条都要动士绅的奶酪。说到激动处，他手指蘸着茶水在桌上画起了鱼鳞图册。`,
   choices:[
    {t:'记下此人，荐往衙门观政', hint:'相识度+2 · 结一善缘', fx:C=>{ C.know(2); C.npc('xiucai2','献策秀才'); C.chain('xiucai2','cewen',6); return '你问了他的名姓籍贯。他愣住了："爷……真有门路？"你说："门路没有，道理有——策子写得好，就该让该看的人看见。"（或有后文）'; }},
    {t:'指出他策中三处不可行', hint:'相识度+1', fx:C=>{ C.know(1); return '你逐条与他驳：清丈靠谁去量？均平靠谁去平？士绅抵触如何化解？秀才越听越惊，末了长揖到地："爷是做过官的！"你笑笑没接话——你不止做过官。'; }}
   ]}
 }},
{id:'pk2_cg_07', zone:['chaguan'], w:7, txt:C=>`茶博士提着长嘴铜壶穿梭续水，忽然在你耳边低声一句："爷，靠窗那位——<b>耳朵太支棱</b>了，谁的茶钱都偷听。留神。"`,
 choices:[
  {t:'多赏茶博士一吊钱', hint:'些许碎银 · 相识度+1', fx:C=>{ C.know(1); return '茶博士千恩万谢。街面上的眼睛，比厂卫的档子还密——只是这双眼睛，是向着街坊的。'; }},
  {t:'回头盯住那个支棱耳朵', hint:'或撞破一桩勾当', fx:C=>{
     if(Math.random()<0.5){ S.intel=Math.min(100,(S.intel||50)+2); return '那人被你盯得发毛，起身就走。你跟到门口，看他拐进了某衙门的后巷——是哪家的眼线，你心里有数了。回头你把这条巷子记了下来。（厂卫+2）'; }
     return '那人被你盯得不自在，结账走了。茶博士凑过来："走了好，走了好，这条街消停。"'; }}
 ]},
{id:'pk2_cg_08', zone:['chaguan'], w:8, cond:()=>(S.year||1628)>=1630, txt:C=>`邻桌一个<b>辽东逃回来的兵</b>，正在讲那边的雪："雪大得埋了壕沟。鞑子的马队踏雪而来，跟黑白无常似的……"讲到一半他忽然不说了，端着茶碗发呆。`,
 choices:[
  {t:'请他再添一壶，听他讲完', hint:'些许碎银 · 边情+厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '他讲了怎么突围、怎么一路讨饭回关、怎么不敢回原籍。最后他说："爷，那边的兄弟不是不能打，是饿着肚子打。"你默默把这句话记下了。'; }},
  {t:'"既然回来了，好好过日子。"', hint:'仁义+1', ry:1, fx:C=>{ return '逃兵苦笑："过日子？"他掀起衣角，肋下一道疤，"我夜夜梦见壕沟里的雪。爷，好过日子的人，是不会来茶馆说这些的。"'; }}
 ]},
{id:'pk2_cg_09', zone:['chaguan'], w:8, txt:C=>`两个老茶客为一盘<b>残局</b>争得面红耳赤。一个说该弃车保帅，一个说该双炮沉底。见你驻足，两人同时招手："这位爷，您给评评理！"`,
 choices:[
  {t:'指出一条妙手', hint:'相识度+2', fx:C=>{ C.know(2); return '你看了半晌，拈起一枚过河卒拱了一步。两人愣了半天，齐齐拍案："妙！卒子过河赛如车！"你笑笑走了——天下的棋，有时候赢在一枚没人瞧得起的卒子上。'; }},
  {t:'"我不懂棋。"', hint:'走吧', fx:C=>{ return '你摇摇头走了。身后两个老头又吵起来。茶馆里日日如此：棋盘上杀得昏天黑地，棋盘外谁也奈何不了谁。'; }}
 ]},
{id:'pk2_cg_10', zone:['chaguan'], w:6, txt:C=>`几个孩子在茶馆门口唱<b>童谣</b>："城门开，饷银来；城门闭，皇上急……"词儿不吉利，孩子不懂事，唱得欢。大人们脸色都不好看。`,
 choices:[
  {t:'给孩子们买糖，换个吉祥的唱', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '你买了一包糖，哄孩子们改唱"城门开，福气来"。孩子嘴里有糖，唱什么都行。旁边的老人们松了口气——这年头，童谣都能招祸。'; }},
  {t:'问孩子跟谁学的', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '孩子们七嘴八舌：一个货郎教的。货郎从哪来？南边。你留了个心眼——童谣这个东西，从来是大人编的。（厂卫+1）'; }}
 ]},
{id:'pk2_cg_11', zone:['chaguan'], w:7, txt:C=>`<b>朝报贩子</b>夹着一摞抄本报进门："新到的邸抄！某某尚书致仕，某某巡抚调缺——"茶客们纷纷掏钱。你想起宫里案头那摞真的邸报。`,
 choices:[
  {t:'买一份看看民间抄成了什么样', hint:'些许铜钱 · 厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '抄得七七八八，却把"致仕"抄成了"革职"，把"调缺"抄成了"锁拿"。一字之差，就是一场官场地震。难怪民间总说朝廷动荡——纸上的朝廷，本就动荡。（厂卫+1）'; }},
  {t:'提醒贩子：抄错了要担干系', hint:'相识度+1', fx:C=>{ C.know(1); return '贩子满不在乎："爷，买报的主顾要的就是热闹，谁管对错？"你一时语塞——他说得竟有些道理。'; }}
 ]},
{id:'pk2_cg_12', zone:['chaguan'], w:7, txt:C=>`一位<b>老尼姑</b>进门化缘，说是城外庵堂的屋顶塌了。茶客们有的掏钱，有的摆手，有个闲汉还说了句荤话，老尼姑只作没听见。`,
 choices:[
  {t:'替她布施，喝止那闲汉', hint:'些许碎银 · 仁义+2', ry:2, fx:C=>{ return '你把碎银放进她的钵盂，又看了那闲汉一眼。闲汉缩了脖子。老尼姑合十："施主慈悲。"她走出去很远，背影挺得笔直——乱世里的体面，都是硬撑出来的。'; }},
  {t:'问庵堂塌了几间、住几口人', hint:'仁义+1 · 相识度+1', ry:1, fx:C=>{ C.know(1); return '她说庵里收着十几个逃难来的女人孩子，屋顶塌了两间，眼看入冬。你记下庵堂的名字——有些事，记下了，就总有机会做点什么。'; }},
  {t:'不搭这个茬', hint:'走吧', fx:C=>{ return '你低头喝茶。化缘的、讨饭的、说荤话的——茶馆日日都有。你一个人，管不过来。这个念头让你心里不太舒服。'; }}
 ]},
{id:'pk2_cg_13', zone:['chaguan'], w:6, txt:C=>`一个<b>回回人</b>在卖笺纸，撒金笺、薛涛笺的仿品，做得极好。他说祖上从西域来，到大明朝已经是第五代了，"一口京片子，比您还地道"。`,
 choices:[
  {t:'买一刀笺纸', hint:'些许碎银 · 相识度+1', fx:C=>{ C.know(1); G._mfCodexGet('rw_huihui'); return '笺纸入手，果然上品。回回人很高兴，多送了你两张："爷是识货的。我们祖辈在京城做纸马香料，百年了——大明就是我们的家。"'; }},
  {t:'问他西域的行情', hint:'或闻商路之事', fx:C=>{ return '他说这些年商路断了又续、续了又断，驼队的价钱翻了几番。"太平年月，一封信能从撒马尔罕写到前门；如今嘛——"他摇摇头，没往下说。'; }}
 ]},
{id:'pk2_cg_14', zone:['chaguan'], w:7, txt:C=>`角落里一个中年人在<b>默默流泪</b>。茶客们说他儿子被抓了壮丁，一去两年没音信，昨天有人来报：死在关外了，尸首都没回来。`,
 choices:[
  {t:'替他结茶钱，再赠些盘缠', hint:'些许碎银 · 仁义+2', ry:2, fx:C=>{ return '他不肯收，你把银子搁在桌上就走了。走到门口，听见身后传来压抑的哭声。天子脚下，这样的父亲，还有千千万。'; }},
  {t:'问清他儿子在哪一营、战殁何处', hint:'军心+1', fx:C=>{ S.army=Math.min(100,(S.army||50)+1); return '你问清营哨番号、战殁年月，郑重记下。他疑惑地看着你。你说："总得有人记得他们。"——回宫后，抚恤的册子上，多了一笔该补的名字。（军心+1）'; }},
  {t:'叹口气，走吧', hint:'走吧', fx:C=>{ return '你走了。这样的哭声，辽东有，陕西有，河南有。你忽然觉得手里的茶，苦得厉害。'; }}
 ]},
{id:'pk2_cg_15', zone:['chaguan'], w:7, txt:C=>`一个<b>太监的干儿子</b>在茶馆里摆谱，八个随从占三张桌子，拍桌子要茶要点心，骂骂咧咧说掌柜的"不长眼"。满座敢怒不敢言。`,
 choices:[
  {t:'不动声色，记下他的字号', hint:'厂卫+2', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '你呷着茶，把他的随从、字号、来往人物都看在眼里。狐假虎威的东西——虎在宫里，狐在街面。这笔账，记下了。（厂卫+2）'; }},
  {t:'出面压一压他的气焰', hint:'民心+1 · 阎罗+1', fx:C=>{ const m=_m(); m.yanluo=Math.min(100,(m.yanluo||0)+1); S.people=Math.min(100,(S.people||50)+1); return '你走过去，把茶碗往他桌上一放："这位爷，天子脚下，茶钱还是要付的。"他要发作，你身后不知何时站了几个闲汉——街面上的人，早看他不顺眼了。他悻悻付了钱走了。掌柜的偷偷给你续了一壶好茶。（民心+1）'; }},
  {t:'多一事不如少一事', hint:'走吧', fx:C=>{ return '你端着茶换了张远些的桌子。满座茶客的眼神都躲着那几张桌子——躲得开的叫福气，躲不开的，就叫命了。'; }}
 ]},
{id:'pk2_cg_16', zone:['chaguan'], w:6, cond:()=>(S.partyHeat||0)>=40, txt:C=>`两个<b>不同阵营的小官</b>在茶馆偶遇，先是寒暄，再是试探，最后话里带刺，几乎要撕破脸。一个说"贵部近来动作不小"，一个说"阁下的靠山近来咳嗽得厉害"。`,
 choices:[
  {t:'旁听这场哑谜', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '你来我往十几个回合，一句脏字没有，一句实话没有，可刀光剑影都在里头。你忽然明白朝堂上为什么总吵不清楚——茶馆里尚且如此。（厂卫+1）'; }},
  {t:'劝和："同朝为官，和气生财。"', hint:'相识度+1', fx:C=>{ C.know(1); return '两人齐齐看你，又齐齐冷笑，各自拂袖。茶博士叹气："爷，劝不得的——他们不是在吵事，是在站队。站错了队，是要丢命的。"'; }}
 ]},
{id:'pk2_cg_17', zone:['chaguan'], w:8, txt:C=>`一个<b>老茶客</b>讲古：他年轻时见过戚继光的兵过境，"队列齐得跟刀切似的，过麦田，一株麦子都不倒"。讲完了他摇摇头："那样的兵，如今没喽。"`,
 choices:[
  {t:'请他细讲戚家军的练法', hint:'些许碎银 · 军心+1', fx:C=>{ S.army=Math.min(100,(S.army||50)+1); G._mfCodexGet('rw_qijiajun'); return '老人讲得眉飞色舞：鸳鸯阵怎么摆、藤牌怎么用、军纪怎么严。你听得入神——练兵之法，其实都在这些老话里。（军心+1）'; }},
  {t:'"世道变了。"', hint:'走吧', fx:C=>{ G._mfCodexGet('rw_qijiajun'); return '老人深以为然："变了。当年当兵的怕军法，如今当兵的怕没饭。军法吓人，饿肚子更吓人哪。"'; }}
 ]},
{id:'pk2_cg_18', zone:['chaguan'], w:7, txt:C=>`一个<b>南方的丝商</b>愁眉不展：运河上的钞关又加了税，"一匹丝，从杭州到北京，剥了五层皮。到京城卖这个价，还得赔本。"`,
 choices:[
  {t:'细问钞关的名目', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '他掰着指头数：正税、火耗、船料、过闸、孝敬……有些名目连收税的都说不清楚。你默默记下几座最黑的钞关。（厂卫+1）'; }},
  {t:'"生意难做，就换个营生？"', hint:'相识度+1', fx:C=>{ C.know(1); return '丝商苦笑："爷说得轻巧。一家老小几十口、织机上百张，都指着这个。难做也得做——做到做不动为止。"'; }}
 ]},
{id:'pk2_cg_19', zone:['chaguan'], w:6, know:2, txt:C=>`常跟你下棋的<b>老茶客赵翁</b>今天没来。茶博士说，赵翁昨夜去了——走得很安详，手里还攥着半局没下完的棋谱。`,
 choices:[
  {t:'去他家送一程', hint:'仁义+2 · 相识度+1', ry:2, fx:C=>{ C.know(1); return '你寻到赵翁家，一间小屋，满墙棋谱。他儿子认出了你："爹常说，茶馆有位朱五爷，棋好，人更好。"你在灵前摆了半局棋——剩下的半局，留到来世再下。'; }},
  {t:'替他把欠的茶钱还了', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '掌柜的翻账："赵翁倒不欠钱——反倒存了两吊，说是留给棋友的。"你沉默半晌，把那两吊钱换成了纸钱，烧在了他常坐的窗边。'; }}
 ]},
{id:'pk2_cg_20', zone:['chaguan'], w:7, txt:C=>`有人在茶馆<b>高声骂首辅</b>，骂得声泪俱下，从钱粮骂到兵事，从兵事骂到"蒙蔽圣听"。满座叫好。你却听出几处骂得不对——那些事，分明不是首辅的过错。`,
 choices:[
  {t:'指出他骂错的地方', hint:'相识度+1', fx:C=>{ C.know(1); return '你一条条驳他：哪笔账是户部亏空在先、哪道旨是言官逼出来的。那人哑口无言，半晌恼羞成怒："你是首辅家的清客吧！"拂袖而去。满座看你，眼神复杂——这年头，说公道话是要挨骂的。'; }},
  {t:'由着他骂', hint:'走吧', fx:C=>{ return '你喝完茶走了。骂的人解气，听的人痛快，被骂的在值房里无从申辩。茶馆里的公道，是最便宜的公道。'; }}
 ]},
{id:'pk2_cg_21', zone:['chaguan'], w:6, cond:()=>_cold(), txt:C=>`三九寒天，茶馆门口蜷着一个<b>冻僵的老汉</b>。掌柜的要撵——"客人们嫌晦气"；老汉已经说不出囫囵话了。`,
 choices:[
  {t:'把他扶进茶馆，给碗热茶', hint:'些许碎银 · 仁义+2 · 民气+1', ry:2, fx:C=>{ C.city(0,1); return '热茶下肚，老汉缓过来了，哆哆嗦嗦要给你磕头。你拦住他，问清他是城外佃户，来城里寻儿子，儿子没寻着，盘缠用尽了。掌柜的叹口气，默许他在灶边烤火。'; }},
  {t:'出钱让掌柜的收容一夜', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '掌柜的收了钱，脸色还是不好看："爷，不是我心狠——今年冬天，这样的老汉，一天能来仨。"你出了门，雪还在下。'; }},
  {t:'走开了——天下冻毙的人多了', hint:'民气-1', fx:C=>{ C.city(0,-1); return '你走了。走出十几步，回头看了一眼：掌柜的把老汉拖到了背风的墙根，嘴里骂骂咧咧，手里却扔了半块饼。'; }}
 ]},
{id:'pk2_cg_22', zone:['chaguan'], w:7, txt:C=>`一个<b>山西口音的商人</b>在打听行情，问的不是茶叶绸缎，是<b>铁锅、火药、粮秣</b>的价钱。问得很细，出手很阔。`,
 choices:[
  {t:'凑上去攀谈，套他的话', hint:'厂卫+3 · 或撞破晋商走私', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+3); return '你与他从天气聊到商路，他渐渐放松了：东西要往张家口外运，买家"出手大方，不问来路"。你不动声色，把他的骡店、伙计、出货的日子都套了出来。回宫之后，这条线该叫厂卫盯上了。（厂卫+3）'; }},
  {t:'只记下这张脸', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '你没声张，把这人的相貌口音记下了。关外的刀剑，未必都是关外打的——这个道理，今天算是亲眼见了。（厂卫+1）'; }},
  {t:'事不关己', hint:'走吧', fx:C=>{ return '你喝完茶走了。商人的算盘珠子还在响，一声一声，都算在边关将士的头上。'; }}
 ]},
{id:'pk2_cg_23', zone:['chaguan'], w:8, txt:C=>`茶博士上茶时失手，整壶热茶泼在一位<b>老者的衣襟</b>上。茶博士吓得跪地磕头——那衣料的成色，是他赔不起的。`,
 choices:[
  {t:'替茶博士解围，赔了衣料钱', hint:'些许碎银 · 仁义+1 · 相识度+1', ry:1, fx:C=>{ C.know(1); return '老者本来愠怒，见你出面，反倒笑了："这位爷好涵养。"双方作揖了事。茶博士背过身去抹眼泪——这一跪，差点跪碎的是他的饭碗。'; }},
  {t:'看老者如何处置', hint:'相识度+1', fx:C=>{ C.know(1); return '老者盯着衣襟看了半晌，忽然笑了："衣裳湿了能晾干，孩子吓哭了可哄不好。"他摆摆手让茶博士起来，还多给了茶钱。满座肃然——体面人自有体面人的样子。'; }}
 ]},
{id:'pk2_cg_24', zone:['chaguan'], w:6, txt:C=>`一个<b>盲艺人</b>抱着三弦唱鼓词，唱的是本朝的事：哪个清官被贬了，哪个贪官升了。词儿糙，可满茶馆的人都听住了。`,
 choices:[
  {t:'听完这一回，多搁赏钱', hint:'些许碎银 · 图鉴【京音鼓词】', fx:C=>{ G._mfCodexGet('fw_guci'); return '散场时你往笸箩里搁了块碎银。盲艺人循声一揖："这位爷，点一段？"你说：点一段《包公案》。他愣了愣，开嗓就唱——你听得出来，他唱的不是包公，是他心里盼着的那个世道。'; }},
  {t:'记下他唱的官名', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); G._mfCodexGet('fw_guci'); return '民间的褒贬，一日千里。哪个官在民间是什么名声，厂卫的档子未必有这把三弦准。（厂卫+1）'; }}
 ]},
{id:'pk2_cg_25', zone:['chaguan'], w:7, cond:()=>(S.year||1628)>=1632, txt:C=>`茶客们压低声音传一件事：某地的<b>举人老爷</b>投了流寇，当了"先生"。"读书人都投了贼，这世道……"说话的人摇摇头，不敢往下说。`,
 choices:[
  {t:'"读书人投贼，是贼之过，还是谁之过？"', hint:'相识度+1', fx:C=>{ C.know(1); return '一句话问得满座哑然。半晌，一个老者叹道："都有罪，都有罪啊——只是吃苦的，从来是没罪的那些人。"'; }},
  {t:'记下那举人的姓名乡贯', hint:'厂卫+2', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '姓名、乡贯、科分，你都记下了。士子投贼，比十万流民投贼更可怕——流贼有了读书人，就不再只是流贼了。（厂卫+2）'; }}
 ]},
{id:'pk2_cg_26', zone:['chaguan'], w:6, txt:C=>`一个<b>赶考的举子</b>在茶馆里温书，身边放着一床薄被——他穷得住不起店，夜里就睡在茶馆的条凳上。掌柜的睁一只眼闭一只眼。`,
 choices:[
  {t:'替他付半个月房钱', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '举子涨红了脸，不肯受。你说："不是施舍——你高中之后，请我吃杯酒。"他怔了怔，郑重收下，朝你长揖到地。'; }},
  {t:'考较他一篇文章', hint:'相识度+1', fx:C=>{ C.know(1); return '他写了篇时文，四平八稳；你请他再写一篇心里话，笔底顿时风雷激荡。你叹口气——取士取的是头一篇，可天下需要的，偏偏是第二篇。'; }},
  {t:'不惊动他', hint:'走吧', fx:C=>{ return '你放轻脚步走了。条凳上的读书人蜷成一团，怀里抱着书。这样的年轻人，大明每年有几万个——朝廷用不上几个，剩下的，都去了哪里？'; }}
 ]},
{id:'pk2_cg_27', zone:['chaguan'], w:7, txt:C=>`两个闲汉在下<b>象棋</b>，赌注是一只烧鸡。眼看要分出胜负，输的那个忽然掀了棋盘："不算不算，你方才悔棋！"两人揪着衣领要打。`,
 choices:[
  {t:'买一只烧鸡，一人一半', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '烧鸡端上来，两个人都愣住了。你说："棋是消遣，鸡是口福，为这俩伤了和气，不值。"两人讪讪地坐下分鸡，吃完居然又摆了一盘——这回，赌注改成了一句"承让"。'; }},
  {t:'看热闹', hint:'走吧', fx:C=>{ return '你站在边上看了一会儿。最后鸡归了拉架的和事佬——街面上的争端，十有八九是这么收场的。'; }}
 ]},
{id:'pk2_cg_28', zone:['chaguan'], w:6, know:1, txt:C=>`掌柜的把你拉到后堂，神秘兮兮地拿出一包<b>好茶</b>："爷，这是福建来的大红袍，宫里的公公都托人买。给您留了一包——价钱好商量。"`,
 choices:[
  {t:'买下来', hint:'内帑−1 · 可赏人', fx:C=>{ if((S.neichu||0)<1){ return '你摸了摸荷包，婉拒了。掌柜的连说不妨事。'; } S.neichu=+((S.neichu||0)-1).toFixed(1); const g={id:'tea_'+_qk(), kind:'杂物', name:'大红袍茶', price:1, real:true, ghost:false}; _m().goods.push(g); return '茶是好茶，岩骨花香。你想起宫里的贡茶也不过如此——好东西在民间，历来如此。（得【大红袍茶】，已入内库，可赏人）'; }},
  {t:'"宫里的公公？哪个宫里的？"', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '掌柜的自知失言，支支吾吾。你没逼他——宫里的东西往外流，民间的东西往里进，这条暗河，比前门大街还热闹。（厂卫+1）'; }},
  {t:'婉拒', hint:'走吧', fx:C=>{ return '你谢绝了。掌柜的也不恼，照样给你留了靠窗的好座——街面上的生意人，买卖不成仁义在。'; }}
 ]}
);
})();


/* ---------- 酒馆（28件） ---------- */
(function(){
const G = window;
const _qk = ()=> (S.year||1627)*10+(S.quarter||1);
const _m  = ()=> G._mf();
const _cold = ()=>{ const q=(S.quarter||1); return q===4||q===1; };
const EX = (G.MFU_EXTRA_EVENTS = G.MFU_EXTRA_EVENTS||[]);
EX.push(
{id:'pk2_jg_01', zone:['jiuguan'], w:8, txt:C=>`一桌<b>军汉</b>喝得满脸通红，拍着桌子骂："三个月没发饷了！老子们守着永定门，婆娘在家喝西北风！"骂完了，几个人抱头沉默，闷头灌酒。`,
 choices:[
  {t:'请他们添一桌酒菜', hint:'些许碎银 · 军心+1', fx:C=>{ S.army=Math.min(100,(S.army||50)+1); return '酒菜上桌，军汉们愣了半天，齐齐举杯敬你。为首的说："爷，就冲这桌酒，哪天永定门真有事，兄弟们的命搁那儿了。"——兵是好兵，就是饿得太久了。（军心+1）'; }},
  {t:'问清是哪一营、欠饷几个月', hint:'厂卫+2', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '营哨、欠饷月数、把总的名字，你都记下了。欠饷三个月——兵部账上可没这么说。这笔账，回宫要对一对。（厂卫+2）'; }},
  {t:'默默听完就走', hint:'走吧', fx:C=>{ return '你结了账出门。身后又传来拍桌声。守城门的兵在吃霸王酒——这座城，还能守多久？'; }}
 ]},
{id:'pk2_jg_02', zone:['jiuguan'], w:7, txt:C=>`一个<b>老镖头</b>在喝闷酒。他年轻时走镖口外，如今镖局关了——"路上全是乱兵，镖旗不如白旗管用。"他把祖传的镖旗叠得整整齐齐，压在包袱底下。`,
 choices:[
  {t:'陪他喝一杯，听镖行的故事', hint:'些许碎银 · 相识度+2', fx:C=>{ C.know(2); return '老镖头讲走镖的规矩：镖不喊沧州、过匪巢要递帖子、镖师死在路上要抬回来。"我这一辈子，没丢过一趟镖。"他拍拍包袱，"最后这趟镖，是镖局自己。没看住。"'; }},
  {t:'请他出山护送一批货', hint:'或得一江湖好手（链有后文）', fx:C=>{ C.npc('biaotou','老镖头'); C.chain('biaotou','comeback',5); return '老镖头盯着你看："爷的货，走哪条道？"你说还没定。他笑了："成。爷要用人，到南城镖局旧址寻我——我姓展，展昭的展。"'; }}
 ]},
{id:'pk2_jg_03', zone:['jiuguan'], w:7, cond:()=>(S.year||1628)>=1629, txt:C=>`几个<b>陕西口音的汉子</b>在角落喝酒，说话压着嗓子。你只听见零星的词："王左挂""不沾泥""陕北大旱"……还有一句："官逼民反，不反是死，反了也是死——横竖是个死。"`,
 choices:[
  {t:'不动声色，多听一会儿', hint:'厂卫+2', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '你听了半个时辰：他们是从陕西逃出来的，不是贼，是灾民；可老家的人，有的已经"拉杆子"了。一个汉子说："我哥投了王左挂——不投，去年冬天就饿死了。"（厂卫+2）'; }},
  {t:'给他们递个话：京师粥厂在东直门外', hint:'仁义+1 · 相识度+1', ry:1, fx:C=>{ C.know(1); return '汉子们愣了愣，为首的红着眼睛道了谢。你走出酒馆想：这些人是顺民——只是大明留给顺民的活路，越来越少了。'; }},
  {t:'避开这桌', hint:'走吧', fx:C=>{ return '你换了张桌子。有些话听了要担干系——可你心里清楚：陕西的火，已经烧起来了。'; }}
 ]},
{id:'pk2_jg_04', zone:['jiuguan'], w:7, txt:C=>`一个<b>盐商</b>包了雅间请客，席间谈论盐引："如今引价涨了七成，有引就是有钱——可引在谁手里？在老爷们手里。"满座赔笑。你注意到买单的不是盐商，是个穿官靴的。`,
 choices:[
  {t:'记下那穿官靴的相貌', hint:'厂卫+2', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '官靴、口音、随从的腰牌样式，你都记下了。盐引是国之大利，大利所在，必有大蛀。这条线，值得厂卫顺一顺。（厂卫+2）'; }},
  {t:'与盐商攀谈行情', hint:'相识度+1', fx:C=>{ C.know(1); return '盐商酒酣耳热，话就多了："爷，做盐的生意，三分靠本事，七分靠门路。没门路？两淮的盐场你都进不去。"你笑问门路值多少，他伸出一只手："这个数——一年。"'; }}
 ]},
{id:'pk2_jg_05', zone:['jiuguan'], w:8, txt:C=>`一个<b>落魄的老武将</b>独自喝酒，面前摊着一张弓。他喝多了，抚着弓喃喃自语："开得了三石弓，开不了一碗饭……"`,
 choices:[
  {t:'请他喝一坛好酒，听他讲当年', hint:'些许碎银 · 相识度+2', fx:C=>{ C.know(2); return '老武将是辽东退下来的把总，浑河血战，一营人回来十七个。他解开衣襟，伤疤纵横："爷，我不是怕死——我是怕死得没名没姓。"你把他的名姓记下了。'; }},
  {t:'问他愿不愿意再掌兵', hint:'或得良将（链有后文）', fx:C=>{ C.npc('wujiang','老把总'); C.chain('wujiang','back',5); return '老武将霍然抬头，眼睛里有了光："爷是兵部的人？"你说不是，"但我认得兵部的人"。他盯着你看了半晌，郑重一揖："爷要是真看得起我这把老骨头——刀山火海，一句话。"'; }},
  {t:'放下酒钱就走', hint:'仁义+1', ry:1, fx:C=>{ return '你把一锭银子压在他的酒壶底下，走了。回头望了一眼：老武将抱着弓，趴在桌上，肩膀一耸一耸的。'; }}
 ]},
{id:'pk2_jg_06', zone:['jiuguan'], w:6, txt:C=>`掌柜的在跟<b>酿酒的老师傅</b>吵架——老师傅坚持用三年的高粱，掌柜的要换陈米充数。"换陈米，一缸省二两银！""换陈米，我这手艺就砸您招牌上了！"`,
 choices:[
  {t:'说句公道话：手艺不能砸', hint:'相识度+1 · 仁义+1', ry:1, fx:C=>{ C.know(1); return '你帮老师傅说了话。掌柜的嘟囔了几句，终究没换。老师傅后来偷偷跟你说："爷，这条街十八家酒馆，还用好粮的，就剩三家了。"'; }},
  {t:'各打五十大板，劝他折中', hint:'相识度+1', fx:C=>{ C.know(1); return '你劝他们好酒用好粮、次酒用次粮，分档卖。两人都觉得有理。你出了门想：连一缸酒都要分三六九等——这世道，什么都分等，就是人不该分。'; }}
 ]},
{id:'pk2_jg_07', zone:['jiuguan'], w:7, cond:()=>_cold(), txt:C=>`年关将近，酒馆里一个<b>账房先生</b>喝多了哭：东家赖了他一年的工钱，"整整十二两！我娘的药、我闺女的嫁妆，全在里头啊……"`,
 choices:[
  {t:'替他写张状子，指点他去顺天府', hint:'仁义+1 · 相识度+1', ry:1, fx:C=>{ C.know(1); return '你替他写了张条理分明的状子。账房先生捧着状子直哆嗦："爷这笔字、这个理——您是讼师吧？"你笑笑没答。讼师不敢当，状子倒是批过不少。'; }},
  {t:'借他五两银子过年', hint:'些许碎银 · 仁义+2', ry:2, fx:C=>{ return '他死活要写借条。你拗不过，收下了，落款"朱五"。他把借条吹干了收进怀里，千恩万谢地走了——借条上这个债主，他这辈子是找不着了。'; }},
  {t:'工钱的事，衙门也难管', hint:'走吧', fx:C=>{ return '你喝完酒走了。欠钱的是爷、讨债的是孙——这个理，从洪武爷那会儿就没变过。'; }}
 ]},
{id:'pk2_jg_08', zone:['jiuguan'], w:7, txt:C=>`一个<b>漕工</b>喝醉了，唱起了漕船号子。唱着唱着，满酒馆的漕工都跟着和。调子苍凉，唱的是"弯弯腰，挂上缆，一步一步爬人间"。`,
 choices:[
  {t:'请这一屋漕工喝一轮', hint:'些许碎银 · 民心+1', fx:C=>{ S.people=Math.min(100,(S.people||50)+1); return '一轮酒下去，号子唱得更响了。漕工们拍着胸脯说："爷，运河上四百里，有什么事，言语一声！"你信了——漕帮的话，比官府的文书好使。（民心+1）'; }},
  {t:'听完号子就走', hint:'图鉴【漕船号子】', fx:C=>{ G._mfCodexGet('rw_caohao'); return '号子声里你听出了门道：哪段是过闸的、哪段是逆水的、哪段是祭河神的。一条大运河，养活百万人，也埋了百万人。'; }}
 ]},
{id:'pk2_jg_09', zone:['jiuguan'], w:6, txt:C=>`一个<b>马贩子</b>在吹嘘他的马："口外的走马，蒙古王爷的坐骑！"你瞟了一眼拴在门外的马——牙口老了，蹄子也磨平了，分明是军营里淘汰下来的老马。`,
 choices:[
  {t:'不动声色，问他军营的马哪来的', hint:'厂卫+2', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '马贩子酒酣，漏了底：京营里有"明白人"，老马当好马卖给他，好马……好马另有去处。营马的账，该查一查了。（厂卫+2）'; }},
  {t:'戳穿他：这是退下来的营马', hint:'相识度+1', fx:C=>{ C.know(1); return '马贩子脸一红，嘿嘿赔笑："爷是行家！行家好商量——这样，这马您牵走，交个朋友。"你没牵马，但记住了这张脸。'; }}
 ]},
{id:'pk2_jg_10', zone:['jiuguan'], w:7, txt:C=>`邻桌一个<b>书生</b>喝醉了，拍着桌子背《正气歌》，背到"时穷节乃见，一一垂丹青"，嚎啕大哭。酒保说：他投了三次清流的门子，都被撵出来了。`,
 choices:[
  {t:'劝他：节义不在门第', hint:'相识度+1 · 仁义+1', ry:1, fx:C=>{ C.know(1); return '书生哭道："爷，我不是要门第！我是想做事！可如今做事的路，都要从门子里走……"你无言以对。你给他结了酒账——有些路堵死了，不是读书人的错。'; }},
  {t:'记下他的名姓', hint:'或得可用之才（链有后文）', fx:C=>{ C.npc('shusheng','醉书生'); C.chain('shusheng','intro',6); return '你问了他的名姓籍贯，说"或许有人想读你的文章"。他酒醒了一半："爷是说真的？"你说："文章写得好的人，不该只在酒馆里背正气歌。"'; }}
 ]},
{id:'pk2_jg_11', zone:['jiuguan'], w:6, cond:()=>(S.partyHeat||0)>=50, txt:C=>`雅间里传出争吵，听得出是<b>两个官身</b>。一个说："你们东林就会清谈误国！"另一个冷笑："好过你们，抱太监的大腿抱得香！"哗啦一声，掀了桌子。`,
 choices:[
  {t:'等他们走了，问酒保是谁', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '酒保压低声音报了两个字号。党争的火烧到了酒馆雅间——朝堂上吵不完的，下了朝接着吵。你默默记下：这两个人，在邸报上都见过名字。（厂卫+1）'; }},
  {t:'进去劝架', hint:'相识度+1 · 或讨没趣', fx:C=>{ if(Math.random()<0.5){ C.know(1); return '你进去打圆场，双方看你是生面孔，各自悻悻收兵。出门时其中一个回头打量你："这位爷眼生……在哪个衙门？"你拱拱手，只说是做小买卖的。'; } return '你刚进门，一方拂袖而去，另一方把火气撒在你身上："看什么看！"你讨了个没趣——劝官场的架，比劝架还难。'; }}
 ]},
{id:'pk2_jg_12', zone:['jiuguan'], w:8, txt:C=>`一个<b>逃卒</b>被两个捕快堵在酒馆里。逃卒跪地求饶："我不是逃！营里饿死人了，我回家给娘收尸……"捕快不为所动："军法不认这个。"`,
 choices:[
  {t:'出面作保，替他补了逃籍的罚银', hint:'些许碎银 · 仁义+2 · 军心+1', ry:2, fx:C=>{ S.army=Math.min(100,(S.army||50)+1); return '你出面周旋，罚银补上，捕快拿人钱财替人消灾。逃卒给你磕了三个响头，说要回营去——"爷，营里再难，那也是我的营。"（军心+1）'; }},
  {t:'替他求个情，让他回家办完丧事再归案', hint:'仁义+1', ry:1, fx:C=>{ return '捕快本不肯，你多嘴问了一句他们的衙门和班头名姓，他们就肯了。逃卒哭着走了，说三个月后来销案。你不知道他会不会回来——但你愿意信他。'; }},
  {t:'军法如山，管不得', hint:'走吧', fx:C=>{ return '你看着他被铁链锁走。军法如山——可娘死了不能收尸的军法，守得住营盘，守得住人心吗？'; }}
 ]},
{id:'pk2_jg_13', zone:['jiuguan'], w:6, txt:C=>`一个<b>西域番僧</b>在酒馆门口化缘，众人嫌他形貌古怪，没人肯施舍。他也不恼，坐在台阶上念了一段经——梵音低沉，满街嘈杂忽然静了一瞬。`,
 choices:[
  {t:'请他进店吃顿素斋', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ G._mfCodexGet('rw_fanseng'); return '番僧汉语说得极好，说他是从撒马尔罕走了三年才到北京的。"贫僧见过了大明的繁华，也见过了路上的白骨。"他合十，"愿施主的国，早日太平。"'; }},
  {t:'给他几个铜钱', hint:'仁义+1', ry:1, fx:C=>{ G._mfCodexGet('rw_fanseng'); return '番僧合十道谢，忽然抬眼看你，看了很久。他说了一句你听不懂的梵语，又用汉语说了一遍："担着江山的人，最辛苦。"你心头一跳，回头再看，他已经走进人堆里了。'; }}
 ]},
{id:'pk2_jg_14', zone:['jiuguan'], w:7, txt:C=>`酒馆<b>老板娘</b>是个爽利人，一人支应满堂。忽然来了几个泼皮吃霸王酒，老板娘抄起擀面杖站在门口："老娘的酒馆，文喝武喝都行——不付钱，不行！"`,
 choices:[
  {t:'站出来帮她', hint:'民心+1 · 相识度+2', fx:C=>{ C.know(2); S.people=Math.min(100,(S.people||50)+1); return '你往老板娘旁边一站，泼皮们掂量了一下，骂骂咧咧地付了钱。老板娘谢你，你说："该谢的是你——这条街上，敢跟泼皮叫板的铺子不多了。"'; }},
  {t:'看她自己解决', hint:'相识度+1', fx:C=>{ C.know(1); return '泼皮们终究没敢动手，扔下钱走了。老板娘收起擀面杖，照常招呼客人，脸上一点事儿没有。你暗暗佩服——乱世里讨生活的女人，骨头比男人硬。'; }}
 ]},
{id:'pk2_jg_15', zone:['jiuguan'], w:6, know:1, txt:C=>`一个<b>老酒客</b>拉住你："朱五爷！可算逮着您了——上回您借我抓药的钱，我攒够了！"他颤巍巍掏出几钱碎银，非要还你。`,
 choices:[
  {t:'收下：让他心安', hint:'相识度+1', fx:C=>{ C.know(1); return '你收下了。老酒客如释重负，笑得满脸褶子："无债一身轻！"他请你喝了一盅，说街坊都说朱五爷仁义，"但仁义归仁义，债归债——这是两码事。"'; }},
  {t:'不收："当初就没打算要。"', hint:'仁义+1 · 相识度+1', ry:1, fx:C=>{ C.know(1); return '老酒客急了："那不成！欠债还钱，天经地义！您不要，我今晚睡不着！"你拗不过，收了钱，又添钱请他喝了一顿好的——账清了，酒也喝了，两全其美。'; }}
 ]},
{id:'pk2_jg_16', zone:['jiuguan'], w:7, txt:C=>`一个<b>辽东来的皮货商</b>喝醉了，说漏了嘴：他的货是从关外进来的，"那边的人参貂皮，便宜得跟白捡似的"。说完他酒醒了一半，死死闭了嘴。`,
 choices:[
  {t:'给他再斟一杯，接着聊', hint:'厂卫+3', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+3); return '三杯酒下肚，他又松了口：走哪条道、过哪个口子、给谁交"买路钱"……你听得心头火起，面上不动声色。关外的货源源不断进关——守口子的，喂得可真肥。（厂卫+3）'; }},
  {t:'记下他的行栈', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '你没多问，只记下了他住的行栈。通虏的买卖，抓一个商人没用——要顺着这条藤，摸出后头的瓜。（厂卫+1）'; }},
  {t:'买卖人的事，少打听', hint:'走吧', fx:C=>{ return '你喝完酒走了。皮货商心有余悸地左右张望——他知道自己说多了。'; }}
 ]},
{id:'pk2_jg_17', zone:['jiuguan'], w:6, txt:C=>`一个<b>山西走西口回来的汉子</b>在讲口外的见闻：蒙古人的毡帐、盐湖的盐、大青山的金脉。满座听得入神，有人问："外头那么好，你回来做什么？"汉子沉默了一会儿："外头是挣钱的地方，不是家。"`,
 choices:[
  {t:'敬他一碗酒', hint:'相识度+1', fx:C=>{ C.know(1); G._mfCodexGet('rw_zouxikou'); return '汉子跟你碰了碗："爷，走西口的人，十个里头回来三个——可只要回来的，都还是想家。"他喝完酒，唱起了走西口的调子，唱着唱着就哭了。'; }},
  {t:'细问口外的商路', hint:'或闻商机', fx:C=>{ G._mfCodexGet('rw_zouxikou'); return '他讲得详细：哪条路通归化、哪条路被蒙古人掐着、什么货在口外一本万利。你默默记下——口外那片天，是银子，也是刀口。'; }}
 ]},
{id:'pk2_jg_18', zone:['jiuguan'], w:7, txt:C=>`一个<b>中年太监</b>在雅间独酌，喝得满脸是泪。酒保小声说：这位公公在宫里犯了错，被撵出来了，"二十年的规矩，一出宫门，什么都不是了"。`,
 choices:[
  {t:'请他喝一壶，听他说话', hint:'些许碎银 · 相识度+2', fx:C=>{ C.know(2); return '太监拉着你说了一晚上：宫里的规矩、宫里的冷暖、宫里人出宫后的凄凉。"爷，我们在宫里是奴，出宫是废人——您说，我们这辈子图什么？"你答不上来。你给他留了些银子，他收了，说"替宫里的干儿子谢谢爷"。'; }},
  {t:'宫里的事，不好沾', hint:'走吧', fx:C=>{ return '你绕开了雅间。宫里撵出来的人，沾上了就是干系——这个道理，满酒馆的人都懂，所以满酒馆的人都绕着他走。'; }}
 ]},
{id:'pk2_jg_19', zone:['jiuguan'], w:6, txt:C=>`几个<b>厨子</b>在斗嘴，争论哪道菜才是京城第一：一个说是烤鸭，一个说是涮羊肉，一个说是炒肝。争得面红耳赤，请你评理。`,
 choices:[
  {t:'评烤鸭，说出个子丑寅卯', hint:'图鉴【京师烤鸭】· 相识度+1', fx:C=>{ C.know(1); G._mfCodexGet('cs_kaoya'); return '你说烤鸭讲究果木明火、枣红色泽、荷叶饼裹甜面酱——"金陵传来的手艺，在北京才算立住了脚。"几个厨子听得心服口服，烤鸭派的厨子非要请你吃一只。'; }},
  {t:'和稀泥：都好吃', hint:'相识度+1', fx:C=>{ C.know(1); G._mfCodexGet('cs_kaoya'); return '厨子们哄笑："爷这是谁也不想得罪啊！"笑完了照样给你评：哪家的烤鸭地道、哪家的涮肉鲜嫩——你白听了一肚子的美食经。'; }}
 ]},
{id:'pk2_jg_20', zone:['jiuguan'], w:7, txt:C=>`一个<b>老木匠</b>喝醉了，说他年轻时修过三大殿，"太和殿的金砖，是我一块块验的"。如今他老了，手艺传给了儿子，儿子却不干了——"做木匠，不如去当兵，当兵好歹有口粮。"`,
 choices:[
  {t:'敬他一碗：匠人值得敬', hint:'相识度+1 · 仁义+1', ry:1, fx:C=>{ C.know(1); return '老木匠端着碗直哆嗦："爷这话，我记一辈子——干了四十年，头一回有人说匠人值得敬。"他说三大殿的梁上有他们匠人刻的名字，"百年之后，梁还在，名字还在。"'; }},
  {t:'问他宫里修缮的行情', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '老木匠酒话连篇：宫里修一座殿，银子过手七八道，到匠人手里剩不到三成。"爷，宫里的活，是天下第一肥的差事——肥的是过手的，不是干活的。"（厂卫+1）'; }}
 ]},
{id:'pk2_jg_21', zone:['jiuguan'], w:6, cond:()=>(S.grain===undefined?500:S.grain)<350, txt:C=>`酒馆的菜价涨了，掌柜的在门口贴了张告示："米贵菜贵，小店薄利，诸君海涵。"一个老酒客盯着告示看了半天，叹口气："酒馆都涨价了——这年景，真要命。"`,
 choices:[
  {t:'跟掌柜的聊聊粮价', hint:'相识度+1', fx:C=>{ C.know(1); return '掌柜的倒苦水：米价三个月翻了一番，酒不涨价是死，涨价是等死。"爷，我做的是小本生意，赔不起——可老主顾们，我也得罪不起。"'; }},
  {t:'多给些酒钱', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '掌柜的推辞不过，收下了。他说："爷，这条街上常来常往的，都是过日子的人。日子难过，咱们互相搭把手。"'; }}
 ]},
{id:'pk2_jg_22', zone:['jiuguan'], w:7, txt:C=>`一个<b>蒙古汉子</b>牵着马在酒馆门口喝酒——他不进店，就蹲在马旁边，就着冷风喝。有人笑他，他憨憨地笑："马是我的兄弟，兄弟不能拴外头挨冻。"`,
 choices:[
  {t:'请他进店，马拴檐下避风', hint:'相识度+1 · 仁义+1', ry:1, fx:C=>{ C.know(1); return '蒙古汉子千恩万谢，请你尝他皮囊里的马奶酒。他说草原上今年的雪比往年大，"牲口死得多，明年秋天，怕是有人要南下。"你心头一凛，面上不动声色。'; }},
  {t:'问他草原上的行情', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '他说各部的情形：哪个台吉跟大明亲、哪个台吉跟建奴来往、哪里的马价涨了——草原上的风吹草动，都在他的酒话里。（厂卫+1）'; }}
 ]},
{id:'pk2_jg_23', zone:['jiuguan'], w:6, txt:C=>`一个<b>老酒鬼</b>天天泡在这家酒馆，人称"李半坛"。今天他没钱了，酒保要撵他。他抱着酒坛子不放："就差一文！就差一文！"`,
 choices:[
  {t:'替他补上这一文', hint:'些许铜钱 · 相识度+1', fx:C=>{ C.know(1); return '李半坛抱着酒坛子，忽然不喝了，盯着你看："爷，我年轻时也是体面人——跟过的主子，当过游击。"他叹了口气，把酒一饮而尽，"后来主子死了，我就成了坛子鬼。"'; }},
  {t:'劝酒保：常客，赊他一回', hint:'相识度+1', fx:C=>{ C.know(1); return '酒保给你面子，赊了。李半坛千恩万谢，临走神秘兮兮地说："爷，我喝醉了就爱说实话——这条街上的事，没有我不知道的。爷有事，问我。"'; }}
 ]},
{id:'pk2_jg_24', zone:['jiuguan'], w:7, know:1, txt:C=>`一个<b>边军的塘报兵</b>路过京城，在酒馆里换马歇脚。他浑身尘土，怀里揣着密封的塘报。他只要了一碗水，把干粮泡软了吃。`,
 choices:[
  {t:'请他吃一顿热饭', hint:'些许碎银 · 军心+1 · 仁义+1', ry:1, fx:C=>{ S.army=Math.min(100,(S.army||50)+1); return '塘报兵狼吞虎咽，吃完郑重一揖："爷，八百里加急，三个月没吃过热乎的了。"他不敢耽搁，翻身上马走了。你看着他的背影——大明四万里江山，就靠这样的马蹄子连着。（军心+1）'; }},
  {t:'问他路上的情形', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '他说沿途驿站：有的空了，有的马饿死了，有的驿卒跑光了。"爷，塘报的路快断了——信送不到，仗还怎么打？"（厂卫+1）'; }}
 ]},
{id:'pk2_jg_25', zone:['jiuguan'], w:6, txt:C=>`几个<b>混混</b>在酒馆里赌钱，出老千被人抓了个正着。眼看要动刀子，赌坊的打手们围了上来。`,
 choices:[
  {t:'赶紧避开', hint:'走吧', fx:C=>{ return '你绕道走了。身后传来掀桌子的声音。街面上的浑水，能不蹚就不蹚——你今天的身份，经不起一场斗殴。'; }},
  {t:'喊一嗓子："巡城御史来了！"', hint:'解一场围 · 相识度+1', fx:C=>{ C.know(1); return '一句话喊出去，满屋子的人作鸟兽散，连赌坊的打手都缩了。被骗的赌客趁机溜了，临走朝你拱了拱手。掌柜的松了口气："爷这招险是险，管用。"'; }}
 ]},
{id:'pk2_jg_26', zone:['jiuguan'], w:6, know:2, txt:C=>`老板娘悄悄把你拉到一边："朱五爷，有件事求您——有个<b>官老爷</b>天天来喝酒，喝完不给钱，还动手动脚。我们小本生意，惹不起……"`,
 choices:[
  {t:'问清是哪个衙门的，替你撑腰', hint:'民心+1 · 厂卫+1', fx:C=>{ S.people=Math.min(100,(S.people||50)+1); S.intel=Math.min(100,(S.intel||50)+1); return '你问清了那人的衙门和名姓。第二天他没再来——第三天也没来。老板娘不知道发生了什么，只知道从此天下太平。她把你那份酒钱，说什么也不肯收了。（民心+1）'; }},
  {t:'给老板娘出个主意：记账，攒着', hint:'相识度+1', fx:C=>{ C.know(1); return '你教她把每一笔都记下，客人名姓、时日、酒账，一笔不落。"这种人迟早出事——出了事，这本账就是护身符。"老板娘将信将疑地收下了。'; }}
 ]},
{id:'pk2_jg_27', zone:['jiuguan'], w:7, txt:C=>`一个<b>退伍的老兵</b>在酒馆门口卖艺，耍一路枪法。枪法极好，围观的人喝彩。耍完了，他捧着铜锣讨赏，赏钱却寥寥无几。`,
 choices:[
  {t:'多搁些赏钱', hint:'些许碎银 · 仁义+1 · 军心+1', ry:1, fx:C=>{ S.army=Math.min(100,(S.army||50)+1); return '老兵捧着赏钱，忽然问你："爷是练家子？"你说不是。他叹道："爷看我的枪，眼神不一样。"他把一杆枪耍得风雨不透，末了收势，"这路枪，杀过真鞑子。如今啊，杀杀空气。"（军心+1）'; }},
  {t:'请他喝碗酒暖暖', hint:'些许碎银 · 相识度+1', fx:C=>{ C.know(1); return '老兵喝完酒，话就多了：哪年入伍、哪年受伤、哪年裁的军。"裁军那年，上头说回家好好过日子——爷，我除了杀人，什么都不会。怎么过？"'; }}
 ]},
{id:'pk2_jg_28', zone:['jiuguan'], w:8, txt:C=>`酒馆角落，一个<b>算命的</b>拉住你："这位爷，印堂发亮，紫气东来——只是眉宇间有一层愁云，压得江山都重了。"`,
 choices:[
  {t:'"江山重不重，轮不到我愁。"', hint:'相识度+1', fx:C=>{ C.know(1); return '算命的嘿嘿一笑："爷说轮不到，可爷的手在抖。"你低头一看，端茶的手果然有些抖。你放下茶碗，扔了钱就走——这个瞎子，眼睛毒。'; }},
  {t:'让他算一卦', hint:'些许碎银 · 或闻谶语', fx:C=>{ const r=Math.random(); if(r<0.34) return '他掐指一算："爷这卦，是水屯之卦——云雷屯，君子以经纶。屯者，难也。熬过去，是春。"你听不懂，但他没收钱，说"这卦不收钱，收不起"。'; if(r<0.67) return '他摆开铜钱摇了六爻，脸色忽然变了，把铜钱收了回去："这卦我不解。爷，恕罪。"他起身就走，钱也没要。你坐在原地，半天没动。'; return '他算了半天，忽然笑了："虚惊一场，虚惊一场。爷的命硬，硬得硌手——命硬的人，克得住事，也克得住自己。"'; }},
  {t:'江湖术士，不信这套', hint:'走吧', fx:C=>{ return '你摆摆手走了。算命的在后头喊："爷！愁云不散，记得多晒晒太阳！"——废话，谁不知道晒太阳。可你抬头看天，天是阴的。'; }}
 ]}
);
})();


/* ---------- 琉璃厂（26件） ---------- */
(function(){
const G = window;
const _qk = ()=> (S.year||1627)*10+(S.quarter||1);
const _m  = ()=> G._mf();
const EX = (G.MFU_EXTRA_EVENTS = G.MFU_EXTRA_EVENTS||[]);
EX.push(
{id:'pk2_ll_01', zone:['liuli'], w:8, txt:C=>`一个<b>破落世家子弟</b>抱着一幅画进了一家古董铺，说是祖传的唐寅真迹。朝奉看了一眼："仿的，五十两。"子弟急了："我爷爷说是真的！"朝奉眼皮都不抬："你爷爷是叫人打了眼。"`,
 choices:[
  {t:'叫住那子弟，仔细看画', hint:'或有隐情', next:'ll01b', fx:C=>{ return '你上前搭话，子弟把画给你看。画工精妙，只是纸色太新。你多问了一句："府上，是哪家？"'; }},
  {t:'打眼的事，天天有', hint:'走吧', fx:C=>{ return '你踱过去了。琉璃厂每天都在上演这一幕：祖上传下来的"宝贝"，十件里九件是假的——可真到卖的时候，假的也是全家的指望。'; }}
 ],
 nodes:{ start:{ txt:C=>`一个<b>破落世家子弟</b>抱着一幅画进了一家古董铺，说是祖传的唐寅真迹。朝奉看了一眼："仿的，五十两。"子弟急了："我爷爷说是真的！"朝奉眼皮都不抬："你爷爷是叫人打了眼。"`,
   choices:[
    {t:'叫住那子弟，仔细看画', hint:'或有隐情', next:'ll01b', fx:C=>{ return '你上前搭话，子弟把画给你看。画工精妙，只是纸色太新。你多问了一句："府上，是哪家？"'; }},
    {t:'打眼的事，天天有', hint:'走吧', fx:C=>{ return '你踱过去了。琉璃厂每天都在上演这一幕：祖上传下来的"宝贝"，十件里九件是假的——可真到卖的时候，假的也是全家的指望。'; }}
   ]},
  ll01b:{ txt:C=>`子弟报了家门——竟是<b>某位开国功臣的后人</b>，如今穷得卖祖产。他说家里还有十几箱"宝贝"，都要卖了给母亲治病。`,
   choices:[
    {t:'出五十两买下这幅画，明说它是仿的', hint:'内帑−1 · 仁义+2 · 相识度+1', ry:2, fx:C=>{ if((S.neichu||0)<1){ return '你摸了摸荷包，终究没开口。'; } S.neichu=+((S.neichu||0)-1).toFixed(1); C.know(1); C.npc('shijia','功臣后人'); return '你按仿品的价钱给了五十两，比他问遍琉璃厂得来的都高。子弟捧着银子，眼圈红了："爷是厚道人——画是假的，您这份情是真的。"'; }},
    {t:'劝他把画留着：祖产卖一件少一件', hint:'仁义+1', ry:1, fx:C=>{ return '子弟苦笑："爷，留着它，我娘的病谁治？"你无言以对。他抱着画回了铺子，五十两，成交了。'; }}
   ]}
 }},
{id:'pk2_ll_02', zone:['liuli'], w:7, txt:C=>`一个<b>老书商</b>在收旧书，一本一本翻得极仔细。他说收书三十年，"好书都叫人买去烧火了——上个月收了一车，大半是宋版，主人当了引火纸卖"。`,
 choices:[
  {t:'把那车"引火纸"买下来', hint:'内帑−2 · 图鉴【宋版书】', fx:C=>{ if((S.neichu||0)<2){ return '你问了价，摸了摸荷包，作罢。'; } S.neichu=+((S.neichu||0)-2).toFixed(1); G._mfCodexGet('rw_songban'); return '你出了二两银子，把老书商手头那批"引火纸"包了。书页泛黄，字口如刀——一页宋版一两金，说的就是这些。你吩咐小心捆好：这些东西，烧一页，世上就少一页。'; }},
  {t:'问他民间还有多少这样的书', hint:'图鉴【宋版书】', fx:C=>{ G._mfCodexGet('rw_songban'); return '老书商叹气："多着呢。兵荒马乱，世家败落，书是最不值钱的东西——兵来了烧，荒来了卖。"他顿了顿，"爷，书这个东西，太平年月是宝，乱世里头是柴。"'; }}
 ]},
{id:'pk2_ll_03', zone:['liuli'], w:7, txt:C=>`一家铺子里，<b>两个文人</b>为一幅字争起来：一个说是米芾真迹，一个说是高手临本。争到最后，铺主出来打圆场："二位爷，真的假的，都得掏钱不是？"`,
 choices:[
  {t:'细观此字，断一句真伪', hint:'相识度+1', fx:C=>{ C.know(1); return '你看了半晌，指出跋文里一处避讳不对——乾隆爷，哦不，本朝讳字，写法错了。满座哗然，临本坐实。那文人非但不恼，反而拉着你讨教了半天。'; }},
  {t:'不掺和', hint:'走吧', fx:C=>{ return '你笑着走开了。字画的真伪，从来争不出结果——争的是面子，掏的是银子。'; }}
 ]},
{id:'pk2_ll_04', zone:['liuli'], w:7, txt:C=>`一个<b>装裱老师傅</b>在揭裱一幅古画，手稳得像磐石。他说这手艺传了五代："揭裱是救命的手艺——画烂了能救回来，揭坏一层，几百年的东西就没了。"`,
 choices:[
  {t:'看他揭完这一张', hint:'图鉴【揭裱】', fx:C=>{ G._mfCodexGet('rw_jiebiao2'); return '你看了一个时辰：温水闷、镊子挑、命纸托——每一层都跟剥蝉翼似的。老师傅说："干这行，急不得。我师父说过，揭裱匠的手，是替古人续命的。"'; }},
  {t:'问他宫里流出的东西多不多', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '老师傅压低声音："多。太监们拿出来的，什么都有——画轴、册页、连御笔都有。"他瞥你一眼，"爷，这话我只说给懂行的听。"（厂卫+1）'; }}
 ]},
{id:'pk2_ll_05', zone:['liuli'], w:6, txt:C=>`一个<b>小孩</b>蹲在铺子门口看碑帖，一看就是半天。铺伙计要撵他，他说："我不买，我就看看——我买不起。"`,
 choices:[
  {t:'给他买一本最便宜的拓本', hint:'些许碎银 · 仁义+2', ry:2, fx:C=>{ return '小孩捧着拓本，不敢相信。你说："回去好好临。字这个东西，不嫌贫爱富。"他鞠了一躬跑了，跑出老远又回头看你——那双眼睛亮得惊人。'; }},
  {t:'跟伙计说：让他看', hint:'相识度+1 · 仁义+1', ry:1, fx:C=>{ C.know(1); return '伙计给你面子，不撵了。小孩看了一下午，临走时对着碑帖拜了三拜——拜的不是帖，是帖里那一手他这辈子想学的好字。'; }}
 ]},
{id:'pk2_ll_06', zone:['liuli'], w:7, cond:()=>(_m().yanluo||0)>=20, txt:C=>`你刚走进一家古董铺，掌柜的脸色就变了，搓着手迎上来："五……五爷。小店小本生意，您……您随便看。"满铺子的客人都停了手，悄悄打量你。`,
 choices:[
  {t:'随便看看，不动他', hint:'走吧', fx:C=>{ return '你转了一圈就走了。掌柜的在门口送了老远，腰弯得像只虾米。你走在街上想：阎罗的名声，果然比圣旨好使——只是这样使出来的方便，用一次，少一分人心。'; }},
  {t:'敲他一句："听说你这儿的货，来路不正？"', hint:'厂卫+2 · 阎罗+1', fx:C=>{ const m=_m(); m.yanluo=Math.min(100,(m.yanluo||0)+1); S.intel=Math.min(100,(S.intel||50)+2); return '掌柜的腿一软，赌咒发誓，末了漏了底：他收过宫里流出的东西，经手的是个姓王的太监。你要了名姓，放过了他——这条线，比这家铺子值钱。（厂卫+2）'; }}
 ]},
{id:'pk2_ll_07', zone:['liuli'], w:7, txt:C=>`一个<b>老翰林</b>在卖自己的藏书。他蹲在自己的书摊后面，穿着洗得发白的官袍，面前的牌子上写着"糊口"两个字。`,
 choices:[
  {t:'买他几部书，多给些钱', hint:'些许碎银 · 仁义+2 · 相识度+1', ry:2, fx:C=>{ C.know(1); return '老翰林不肯多收："书有定价，人有定分。"你坚持多给，他急了："爷是可怜我？老夫还没到要可怜的地步！"你改口说是仰慕他的学问——他这才收下，送了你一方自用的小砚。'; }},
  {t:'问他为什么卖书', hint:'相识度+1', fx:C=>{ C.know(1); return '他说得罪了大僚，赋闲三年，俸禄断绝。"书是好东西——可读了一辈子书，读出个糊口。"他自嘲地笑笑，"也好，书给了我体面，如今拿体面换饭，公平。"'; }}
 ]},
{id:'pk2_ll_08', zone:['liuli'], w:6, txt:C=>`一个<b>造假画的老头</b>在铺子后院作画，仿的宋徽宗，几可乱真。他见你撞见，也不慌："爷，我这是手艺，不是骗子——买主都知道是仿的，他们买的是个念想。"`,
 choices:[
  {t:'看他画完这一张', hint:'相识度+1', fx:C=>{ C.know(1); return '老头边画边说：仿画讲究"三老"——纸老、墨老、章老，最难得是"气老"。"我仿了一辈子古人，自己的画没人要。"他笑了笑，"也好，古人养活了我。"'; }},
  {t:'问他真品都去了哪儿', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '老头压低声音："真的？真的早进了深宅大院了。外头流的，十件九假——还有一件，是宫里出来的。"他眨眨眼，不肯再说。（厂卫+1）'; }}
 ]},
{id:'pk2_ll_09', zone:['liuli'], w:7, txt:C=>`一个<b>南方人</b>在铺子里卖一方<b>端砚</b>，说是祖上传下的老坑。行家们围了一圈，都说是好东西，就是价钱谈不拢。`,
 choices:[
  {t:'出价买下来', hint:'内帑−1 · 得佳砚可赏人', fx:C=>{ if((S.neichu||0)<1){ return '你问了价，摸了摸荷包，作罢。'; } S.neichu=+((S.neichu||0)-1).toFixed(1); const g={id:'yan_'+_qk(), kind:'杂物', name:'老坑端砚', price:1, real:true, ghost:false}; _m().goods.push(g); return '砚台入手，石质细腻，呵气成珠。南方人千恩万谢——他是遇了急事才出手的。好砚落在懂它的人手里，不算辱没。（得【老坑端砚】，已入内库）'; }},
  {t:'看个热闹', hint:'图鉴【端砚】', fx:C=>{ G._mfCodexGet('rw_duanyan'); return '你听行家们讲：老坑的石头，发墨如油，"冬月研墨不结冰"。一方好砚，是读书人的半壁江山。'; }}
 ]},
{id:'pk2_ll_10', zone:['liuli'], w:6, txt:C=>`一个<b>太监模样的人</b>鬼鬼祟祟进了当铺，怀里抱着一个包袱。当铺朝奉打开看了一眼，脸色一变，把他请进了后堂。`,
 choices:[
  {t:'守在门口，看他当多少钱', hint:'厂卫+2', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '半个时辰后那人出来，怀里瘪了，腰包鼓了。你拦住朝奉聊了几句"闲话"——当的是一只汝窑的笔洗。宫里出来的。你把这条线记下了：宫里的东西往外淌，淌成了河。（厂卫+2）'; }},
  {t:'不盯这个梢', hint:'走吧', fx:C=>{ return '你踱过去了。宫墙里的东西往外流，多少年了？查得了一家当铺，查不尽天下的暗渠。'; }}
 ]},
{id:'pk2_ll_11', zone:['liuli'], w:7, txt:C=>`几个<b>文人</b>在一家书铺雅集，联句作诗。轮到一位老者，他沉吟良久，吟了一句"白骨露于野，千里无鸡鸣"。满座默然，诗会冷了场。`,
 choices:[
  {t:'接一句下联圆场', hint:'相识度+2', fx:C=>{ C.know(2); return '你接道："朱门酒肉臭，路有冻死骨——古人的诗，写的是今天的事。"老者深深看你一眼："这位爷，诗里有骨头。"那天的诗会散了，但有人把你的句子记在了纸上。'; }},
  {t:'静静听完就走', hint:'走吧', fx:C=>{ return '你在门口站了一会儿就走了。诗是好诗，只是太真了——真的东西，在雅集上是不合时宜的。'; }}
 ]},
{id:'pk2_ll_12', zone:['liuli'], w:6, txt:C=>`一个<b>书贩子</b>在卖"禁书"——说是从南边贩来的，讲的都是些"不该讲的事"。他用包袱皮包着，只给相熟的老主顾看。`,
 choices:[
  {t:'买一部看看是什么', hint:'些许碎银 · 厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '书是辽东战事的野史，写了我军的败绩，写得极详细——详细到不该是一个民间作者能知道的。这书是从哪儿流出来的？你把书贩子、书、来路都记下了。（厂卫+1）'; }},
  {t:'劝他收起来：这要担干系的', hint:'仁义+1', ry:1, fx:C=>{ return '书贩子满不在乎："爷，禁得越狠，卖得越贵——这是生意经。"你想了想，竟无法反驳。'; }}
 ]},
{id:'pk2_ll_13', zone:['liuli'], w:6, txt:C=>`一个<b>老太太</b>拿着一对银镯子进当铺，说是老伴儿的遗物，当十两给儿子娶媳妇。朝奉看了看："银是好银，给你十二两。"老太太千恩万谢。`,
 choices:[
  {t:'替她把镯子赎出来', hint:'些许碎银 · 仁义+2', ry:2, fx:C=>{ return '你悄悄加价买回了镯子，追出去还给老太太。她愣住了，捧着镯子直哭："这是我老头子成亲那年打的……"你说："留着。娶媳妇的钱，再想法子。"'; }},
  {t:'问朝奉为何多给二两', hint:'相识度+1', fx:C=>{ C.know(1); return '朝奉说："这镯子我认得——她老伴儿生前在我这儿当过三回，赎了三回。最后一回，没能赎回去。"他叹口气，"做当铺的，见惯了生离死别，手不能太黑。"'; }}
 ]},
{id:'pk2_ll_14', zone:['liuli'], w:7, cond:()=>(S.year||1628)>=1633, txt:C=>`一家书画铺门前贴着<b>歇业告示</b>。铺主在收拾东西，说兵荒马乱，南边的货源断了，"再说，谁还有心思买字画？都买米去了"。`,
 choices:[
  {t:'买下他压箱底的几件东西，帮他周转', hint:'内帑−2 · 或得真品', fx:C=>{ if((S.neichu||0)<2){ return '你问了价，摸了摸荷包，作罢。'; } S.neichu=+((S.neichu||0)-2).toFixed(1); const real=Math.random()<0.7; const g={id:'pu_'+_qk(), kind:'书画', name:'铺底旧藏书画一匣', price:2, real, ghost:false}; _m().goods.push(g); return real?'你包了他的铺底旧藏。事后细看，里头竟有两件开门见山的真东西——铺主是老实人，压箱底的没掺假。（得【铺底旧藏书画一匣】，真品，已入内库）':'你包了他的铺底旧藏。事后细看，大半是仿的——罢了，乱世里头，谁都不容易。（得【铺底旧藏书画一匣】，已入内库）'; }},
  {t:'问他打算去哪儿', hint:'走吧', fx:C=>{ return '铺主说回南边老家。"京城是待不下去了——做风雅生意的，最怕乱世。"他锁上门，回头看了一眼招牌，走了。'; }}
 ]},
{id:'pk2_ll_15', zone:['liuli'], w:6, txt:C=>`一个<b>琴师</b>在铺子里试一张古琴，弹的是《广陵散》。弹到一半，弦断了。琴师怔怔地看着断弦："嵇康临刑，弹的就是这个。"`,
 choices:[
  {t:'请他续弦再弹', hint:'些许碎银 · 相识度+1', fx:C=>{ C.know(1); return '琴师换了弦，弹完了全曲。满铺子的人都听住了。曲终，他说："《广陵散》没失传——失传的是弹琴的人心里那点东西。"'; }},
  {t:'问他此曲何来', hint:'图鉴【广陵散】', fx:C=>{ G._mfCodexGet('rw_guangling'); return '琴师说：此曲传自汉末，嵇康临刑一弹，叹"广陵散于今绝矣"——其实没绝，琴人一代代传下来了。"东西传下来不难，难的是弹琴的人，还能不能有那份心气。"'; }}
 ]},
{id:'pk2_ll_16', zone:['liuli'], w:6, txt:C=>`一个<b>刻碑的匠人</b>在赶一块墓志铭，主家催得急。匠人却不肯快："碑文是给人留一百年的，错一笔，我对不起死人。"`,
 choices:[
  {t:'敬他是条汉子', hint:'相识度+1 · 仁义+1', ry:1, fx:C=>{ C.know(1); return '匠人收了工钱，郑重擦了擦碑面。他说刻过忠臣的碑，也刻过奸臣的碑，"碑文都写得好听——可我刻过一块没人立传的，一个节妇，就八个字。那块碑，我刻得最用心。"'; }},
  {t:'问他生意好不好', hint:'走吧', fx:C=>{ return '匠人苦笑："好，太好了。"他指指碑坊里排队的石料，"这两年，刻碑的活儿做不完——爷，这不是好年景，这是死人多的年景。"'; }}
 ]},
{id:'pk2_ll_17', zone:['liuli'], w:7, know:1, txt:C=>`相熟的<b>朝奉老周</b>拉住你："五爷，最近有人拿了一批'宫里的东西'到处问价，品相太好，好得可疑。您是明白人——这东西，我收不收？"`,
 choices:[
  {t:'"不收。来路不正的东西烫手。"', hint:'厂卫+2 · 相识度+1', fx:C=>{ C.know(1); S.intel=Math.min(100,(S.intel||50)+2); return '老周依言拒了。你让他把来人的相貌、口音、落脚处都记下——宫里淌出来的东西，总要有人经手。这条线，交给厂卫慢慢捋。（厂卫+2）'; }},
  {t:'"收，压低价收——便宜不占白不占。"', hint:'内帑−1 · 或得宫物 · 阎罗+1', fx:C=>{ const m=_m(); m.yanluo=Math.min(100,(m.yanluo||0)+1); if((S.neichu||0)<1){ return '你摸了摸荷包，改口让他拒了。'; } S.neichu=+((S.neichu||0)-1).toFixed(1); const g={id:'gong_'+_qk(), kind:'瓷器', name:'宫里流出的瓷瓶', price:3, real:true, ghost:false}; _m().goods.push(g); return '东西果然是好东西，底款清清楚楚——是宫里的。老周给你办了，手脚干净。你捧着瓶子想：宫里的东西，怎么流出来的，比东西本身值钱。（得【宫里流出的瓷瓶】，已入内库）'; }}
 ]},
{id:'pk2_ll_18', zone:['liuli'], w:6, txt:C=>`一个<b>年轻书生</b>在卖自己抄的书——抄一部卖一部，字极工整。他说抄一部书要一个月，卖八百文，"比印书的便宜，比印书的体面"。`,
 choices:[
  {t:'订他抄一部《史记》', hint:'些许碎银 · 仁义+1 · 相识度+1', ry:1, fx:C=>{ C.know(1); return '书生眼睛一亮，郑重记下。一个月后你再来，书抄好了，字一笔不苟。你说："这笔字，抄书屈才了。"他笑："不屈才——书是好书，字是好字，都不辱没。"'; }},
  {t:'问他为何不刻印', hint:'走吧', fx:C=>{ return '书生说刻印要本钱，他没有。"抄书好，抄一遍，书就是我的了——印书的，印一百部，也不是他的。"这话有点道理，又有点心酸。'; }}
 ]},
{id:'pk2_ll_19', zone:['liuli'], w:6, txt:C=>`一个<b>收旧货的</b>挑着担子收字画，嘴里吆喝："旧字画旧瓷器——换灯油！"一个大娘拿出一幅画换了半勺灯油，画上分明盖着一方古印。`,
 choices:[
  {t:'拦住大娘，按市价买下那幅画', hint:'些许碎银 · 仁义+2', ry:2, fx:C=>{ return '你拦住交易，给了大娘二两银子。大娘不敢相信："这破画值二两？！"收旧货的悻悻挑担走了。画是好画——只是落在不懂的人手里，就值半勺灯油。'; }},
  {t:'不管，这是人家的营生', hint:'走吧', fx:C=>{ return '你看着大娘拿着半勺灯油欢天喜地地走了。收旧货的冲你笑笑——他也看见你盯着那方古印了。各行有各行的饭，你没搅这碗饭。'; }}
 ]},
{id:'pk2_ll_20', zone:['liuli'], w:7, txt:C=>`一个<b>裱画铺的学徒</b>偷偷拿出一张画给你看："爷，这是我偷偷临的，您看我有没有天分？"画上题着"卖身葬师"——他的师父上月病死了，丧葬钱还没有着落。`,
 choices:[
  {t:'买下这张临画，多出些钱', hint:'些许碎银 · 仁义+2 · 相识度+1', ry:2, fx:C=>{ C.know(1); return '你出了二两银子买下这张临画。学徒捧着银子跪下磕头，你拦住他："你师父教了你手艺，你把师父体面地送走，就是孝道。"他把画包了三层才给你，眼泪滴在包纸上。'; }},
  {t:'指点他临画的不足', hint:'相识度+1', fx:C=>{ C.know(1); return '你指出用笔的三处毛病，学徒如获至宝，拿出炭条当场改。铺主回来撞见，本来要骂，看了你的点评，把骂咽了回去："这孩子……爷要是肯提携，是他的造化。"'; }}
 ]},
{id:'pk2_ll_21', zone:['liuli'], w:6, cond:()=>_m().know>=30, txt:C=>`你刚走进琉璃厂，几个相熟的铺主就迎上来："五爷来了！新到了一批货，给您留着呢！"满街的人都知道你喜好字画，专收"有故事的旧东西"。`,
 choices:[
  {t:'一家家看过去', hint:'相识度+1 · 或捡一漏', fx:C=>{ C.know(1); if(Math.random()<0.4){ const g={id:'lou_'+_qk(), kind:'书画', name:'捡漏所得旧画', price:1, real:true, ghost:false}; _m().goods.push(g); return '你转了三家铺子，在一堆仿品里翻出一幅真东西——铺主看走了眼，你没说破，按仿品的价钱买了。出了门你才笑：捡漏的乐趣，不在漏，在捡。（得【捡漏所得旧画】，真品，已入内库）'; } return '你转了三家铺子，都是寻常货色。铺主们殷勤依旧——你如今是这条街上的"老主顾"，这份面子，比买什么都值。'; }},
  {t:'摆摆手，随便逛逛', hint:'走吧', fx:C=>{ return '你信步逛着。相熟的铺主隔着柜台跟你打招呼，生面孔的客人偷偷问你是谁——你在这琉璃厂，也算一号人物了。'; }}
 ]},
{id:'pk2_ll_22', zone:['liuli'], w:6, txt:C=>`一个<b>古董商</b>正跟人炫耀一只"汝窑碗"，说是雨过天青云破处的颜色。你看了一眼——釉色太亮，火气太重，是件新活。`,
 choices:[
  {t:'当场指出三处破绽', hint:'相识度+1 · 或结一怨', fx:C=>{ if(Math.random()<0.5){ C.know(1); return '你指出底款的笔锋、釉下的气泡、圈足的火石红——三处都不对。古董商脸色铁青，买主千恩万谢地走了。古董商盯着你："爷，断人财路，如杀人父母。"你笑笑："卖假货的，迟早砸招牌。"'; } return '你指出三处破绽，买主感激涕零。古董商却冷笑一声："爷是行家。行家不该在人家的铺子里行侠。"你出门时，伙计在你背后啐了一口——这条街，你结了一个对头。'; }},
  {t:'看破不说破', hint:'走吧', fx:C=>{ return '你喝你的茶，什么也没说。买主捧着"汝窑"欢天喜地地走了。古董商朝你拱拱手——他看出你是行家了。行家的沉默，就是这一行的规矩。'; }}
 ]},
{id:'pk2_ll_23', zone:['liuli'], w:7, txt:C=>`一家碑帖铺里，一个<b>老举人</b>在教孙子认字。孙子不耐烦，老举人叹道："我曾祖父中过进士，我爹是举人，我是举人——到你，连个秀才都考不上了。"`,
 choices:[
  {t:'宽慰他：读书不为功名', hint:'相识度+1', fx:C=>{ C.know(1); return '老举人苦笑："爷说得轻巧。功名这个东西，没有它，读书就是无用的——我书读得再好，如今还不是在碑帖铺里教孙子？"他摸着孙子的头，"但愿这孩子，赶上个好年景。"'; }},
  {t:'给孩子买一方好墨', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '你给孩子买了一方墨。老举人谢了又谢，让孩子给你磕头。孩子磕了头，捧着墨跑了。老举人看着孙子的背影："这方墨，比功名值钱——爷给的是个念想。"'; }}
 ]},
{id:'pk2_ll_24', zone:['liuli'], w:6, txt:C=>`一个<b>外地的暴发户</b>在铺子里扫货，不问真伪，只问价钱，一买就是一车。朝奉们围着打转，脸上的笑都堆不住了。`,
 choices:[
  {t:'提醒他：琉璃厂的水深', hint:'相识度+1', fx:C=>{ C.know(1); return '暴发户不以为然："爷，我买的就是个贵——真的假的，有这价钱撑着，它就是真的。"你一时语塞。他买的不是古董，是"我买得起古董"这六个字。'; }},
  {t:'看热闹', hint:'走吧', fx:C=>{ return '你站在边上看他扫货。朝奉们把压箱底的"好东西"都搬了出来——你扫了一眼，十件里有八件，是新做的。'; }}
 ]},
{id:'pk2_ll_25', zone:['liuli'], w:6, txt:C=>`一个<b>老书虫</b>在旧书摊翻到一册孤本，激动得手直抖。摊主不识货，要价极低。老书虫翻遍全身，差三文钱。`,
 choices:[
  {t:'替他补上这三文', hint:'些许铜钱 · 仁义+1', ry:1, fx:C=>{ return '老书虫捧着书，眼泪都下来了："三十年了，我找了它三十年……"他把书贴在胸口，给你深深一揖。三文钱，成全了一个人三十年的念想。'; }},
  {t:'问这是什么书', hint:'图鉴【抄本孤帙】', fx:C=>{ G._mfCodexGet('rw_guben'); return '老书虫如数家珍：这书的刻本早就毁了，传世只有抄本，他追着这本书的线索跑遍了大江南北。"书是有命的——它躲过了兵火、躲过了水浸，就等一个认得它的人。"'; }}
 ]},
{id:'pk2_ll_26', zone:['liuli'], w:7, know:2, txt:C=>`相熟的<b>铺主老赵</b>神色慌张地拉住你："五爷，出事了——有人拿了件'带血的货'来卖，是古墓里出来的冥器！我不想沾，可那人……那人说他认识厂卫的人。"`,
 choices:[
  {t:'让老赵稳住他，你来看看是什么货', hint:'厂卫+2 · 或牵出一桩盗墓案', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '货是前朝藩王墓里的东西，土腥气未散。卖货的一口一个"厂里有朋友"。你不动声色记下他的来路——盗墓已是重罪，攀扯厂卫，罪上加罪。（厂卫+2）'; }},
  {t:'劝老赵报官', hint:'民心+1 · 相识度+1', fx:C=>{ C.know(1); S.people=Math.min(100,(S.people||50)+1); return '老赵依言报了官。顺天府来了人，把货和人都带走了。老周拍着胸口说后怕——"五爷，往后这种烫手的买卖，我一件不沾。"（民心+1）'; }},
  {t:'这种事，躲远些', hint:'走吧', fx:C=>{ return '你劝老赵也躲远些。冥器沾阴气，盗墓沾官司，攀扯厂卫沾的是天大的干系——这种人，迟早出事。'; }}
 ]}
);
})();


/* ---------- 天桥（34件） ---------- */
(function(){
const G = window;
const _qk = ()=> (S.year||1627)*10+(S.quarter||1);
const _m  = ()=> G._mf();
const _cold = ()=>{ const q=(S.quarter||1); return q===4||q===1; };
const EX = (G.MFU_EXTRA_EVENTS = G.MFU_EXTRA_EVENTS||[]);
EX.push(
{id:'pk2_tq_01', zone:['tianqiao'], w:8, txt:C=>`一个<b>耍猴的</b>带着一只老猴子表演。猴子翻跟头、作揖、戴帽子讨钱，人猴配合了半辈子。散场后你看见：耍猴的把唯一的馒头掰了一半给猴子。`,
 choices:[
  {t:'多搁些赏钱', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '耍猴的千恩万谢，让猴子给你磕了个头。他说这猴子跟他二十年了，"比儿子贴心——儿子三年没来信了，它天天陪着我"。'; }},
  {t:'问他打算去哪儿过冬', hint:'相识度+1', fx:C=>{ C.know(1); return '耍猴的说往南走，"北边太冷，猴子受不了——其实是我受不了，我这把老骨头，比它还先扛不住"。猴子蹲在他肩上，替他挠了挠白头发。'; }}
 ]},
{id:'pk2_tq_02', zone:['tianqiao'], w:8, txt:C=>`一个<b>卖大力丸的</b>在吆喝："大力丸，大力丸！当兵的吃了能开弓，种地的吃了能犁田！"围了一圈人。你挤进去看——那人胳膊上的肌肉，倒是真的。`,
 choices:[
  {t:'戳穿他：丸子是面粉搓的', hint:'民心+1 · 相识度+1', fx:C=>{ C.know(1); S.people=Math.min(100,(S.people||50)+1); return '你抓起一颗丸子掰开——白面掺红糖。卖药的急了："爷！砸人饭碗如杀人父母！"你说："骗人钱财如谋人性命。"众人哄笑着散了，卖药的灰头土脸收了摊。（民心+1）'; }},
  {t:'买一颗尝尝', hint:'些许铜钱 · 哭笑不得', fx:C=>{ return '丸子入口，一股红糖味儿。你嚼了嚼，咽了。卖药的问："爷，感觉如何？"你说："感觉……甜。"满场哄笑——他挣他的钱，你尝你的甜，两不相欠。'; }},
  {t:'看看就走', hint:'走吧', fx:C=>{ return '你站在圈外看了一会儿。买丸子的人排着队——人人都知道是假的，可人人都想买一点"万一呢"。乱世里的指望，就是这么便宜。'; }}
 ]},
{id:'pk2_tq_03', zone:['tianqiao'], w:7, txt:C=>`一个<b>拉洋片的</b>在吆喝："看西洋景喽——外洋的城、外洋的船、外洋的红毛人！"孩子们排着队往里凑，一个铜板看三眼。`,
 choices:[
  {t:'花一个铜板看看', hint:'图鉴【西洋景】', fx:C=>{ G._mfCodexGet('rw_xiyangjing'); return '你凑着眼孔看：画片上是澳门的教堂、吕宋的帆船、红毛人的火炮。拉洋片的说："爷，海的那边，老大一个世界——咱们的船，已经很久不出海喽。"'; }},
  {t:'请全场的孩子都看一遍', hint:'些许碎银 · 仁义+1 · 民气+1', ry:1, fx:C=>{ C.city(0,1); G._mfCodexGet('rw_xiyangjing'); return '孩子们欢呼着排成队。拉洋片的受宠若惊，把压箱底的画片都拿了出来。孩子们的眼睛贴在眼孔上，一个一个，亮晶晶的——那里面装着一个他们没见过的大世界。'; }}
 ]},
{id:'pk2_tq_04', zone:['tianqiao'], w:7, txt:C=>`一个<b>变戏法的</b>在变"仙人摘豆"，三个碗五颗豆，翻来翻去，围观众人看得眼花缭乱。一个小孩子忽然喊："我看见啦！在他袖子里！"`,
 choices:[
  {t:'替艺人圆场', hint:'相识度+1 · 仁义+1', ry:1, fx:C=>{ C.know(1); return '你笑着说："袖子里？你再看——"艺人顺势一变，豆子全没了。小孩看傻了。艺人朝你感激地一拱手——戏法这个东西，戳破了就什么都没了；留着一层窗户纸，就留着一门饭碗。'; }},
  {t:'看个究竟', hint:'相识度+1', fx:C=>{ C.know(1); return '你盯着看了半天，看出三分门道：手法快、眼神引、话头岔。艺人下场后跟你聊："爷是明白人——戏法七分嘴三分手，说到底，是哄人开心的营生。"'; }}
 ]},
{id:'pk2_tq_05', zone:['tianqiao'], w:8, txt:C=>`一个<b>拔牙的游医</b>在摆摊，面前一字排开几十颗拔下来的牙，说是"祖传神技，手到病除"。一个汉子疼得直打滚，被他按住，老虎钳一夹——牙下来了，血也下来了。`,
 choices:[
  {t:'看得头皮发麻，走吧', hint:'走吧', fx:C=>{ return '你没敢看完。那汉子捂着腮帮子，眼泪直流，却还作揖道谢——牙疼不是病，疼起来真要命，拔掉一颗是一颗。'; }},
  {t:'问他这些牙的来历', hint:'相识度+1', fx:C=>{ C.know(1); return '游医说这些牙是他三十年拔下来的，"每一颗都是一个人、一段疼"。他指着最大的一颗："这是大关，一个总兵的——他牙疼三天，骂了三天，拔完给我磕了个头。"'; }}
 ]},
{id:'pk2_tq_06', zone:['tianqiao'], w:7, txt:C=>`一个<b>说笑话的</b>在讲段子，讲县官断案糊涂、讲怕老婆的汉子、讲抠门的财主。满场笑声不断，一个老头笑得直不起腰："多少年没这么笑过了！"`,
 choices:[
  {t:'听完这一场，多搁赏钱', hint:'些许碎银 · 民气+1', fx:C=>{ C.city(0,1); return '散场时你多搁了赏钱。说笑话的拱手："谢爷赏！笑一笑，十年少——这年头，能让大伙儿笑一场，比升官发财积德。"'; }},
  {t:'问他段子哪来的', hint:'相识度+1', fx:C=>{ C.know(1); return '他说段子都是街面上听来的："哪个衙门糊涂、哪个财主抠门，老百姓心里有杆秤——我就是把那杆秤，说成大实话。"'; }}
 ]},
{id:'pk2_tq_07', zone:['tianqiao'], w:7, cond:()=>_cold(), txt:C=>`一个<b>乞儿</b>缩在墙角，怀里抱着一只冻僵的小狗。他自己冻得嘴唇发紫，却把小狗裹在唯一的破袄里。`,
 choices:[
  {t:'给他买两个热馒头', hint:'些许铜钱 · 仁义+2', ry:2, fx:C=>{ return '乞儿捧着馒头，先掰了一半喂狗。你说人还没吃饱呢。他说："它跟我一样，没人要——我不喂它，它就死了。"你把买棉袄的钱塞给他，他愣了半天，抱着狗给你磕了个头。'; }},
  {t:'问他爹娘呢', hint:'仁义+1', ry:1, fx:C=>{ return '乞儿说爹娘死在逃荒路上，他带着妹妹讨饭，妹妹上个月也没了。"就剩它了。"他抱紧了小狗，"它是我的家人。"'; }},
  {t:'给几个铜钱就走', hint:'仁义+1', ry:1, fx:C=>{ return '乞儿道了谢，把钱揣好，先给小狗买了半根肠。你走出老远回头看——一人一狗，缩在墙角，分着半根肠。'; }}
 ]},
{id:'pk2_tq_08', zone:['tianqiao'], w:7, txt:C=>`一个<b>摔跤的</b>摆开场子叫阵："哪位爷下场赐教？摔赢了我，赏钱翻倍！"一个壮汉下场，三招之内被放倒。又下场一个，又被放倒。`,
 choices:[
  {t:'赏他一个"好"字，多搁赏钱', hint:'些许碎银 · 相识度+1', fx:C=>{ C.know(1); return '摔跤的拱手道谢。他说自己是善扑营退下来的，"营里裁了，一身把式没处使——天桥赏饭吃，天桥是好人"。'; }},
  {t:'问他善扑营的事', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '他讲了善扑营的兴衰：当年何等威风，如今裁的裁、散的散。"营里的弟兄，一半去了镖局，一半……落草了。"他说最后两个字的时候，声音低了下去。（厂卫+1）'; }}
 ]},
{id:'pk2_tq_09', zone:['tianqiao'], w:6, txt:C=>`一个<b>顶缸的艺人</b>顶着一口大缸，缸上还坐着个孩子。围观的人喝彩。艺人满脸是汗，青筋暴起，一声不吭。`,
 choices:[
  {t:'多搁赏钱', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '艺人谢了赏。他说缸上坐着的是他儿子，"爷，我顶的不是缸，是一家三口的嚼裹"。孩子从缸上下来，给你作了个揖——小小年纪，已经学会讨生活了。'; }},
  {t:'看他表演完', hint:'走吧', fx:C=>{ return '你看完了全场。艺人放下缸的时候，腿一软差点跪了，孩子赶紧扶住。喝彩声里，父子俩捧着铜锣转圈讨赏——锣里的钱，叮当响，没几个。'; }}
 ]},
{id:'pk2_tq_10', zone:['tianqiao'], w:7, txt:C=>`一个<b>相士</b>拦住你："这位爷，印堂发亮，紫气冲天——只是这紫气太重，重得压人。爷，您这面相，贫道不敢细看。"`,
 choices:[
  {t:'"不敢看就别看。"', hint:'走吧', fx:C=>{ return '相士躬身退开，走了两步又回头："爷，命太重的人，要小心身边的人。"你脚步没停——这句话，你早就知道。'; }},
  {t:'让他把话说完', hint:'些许碎银', fx:C=>{ return '相士掐算半晌，压低声音："爷的命格，是「抱薪救火」——薪不尽，火不灭。可爷还是要抱。"你问他何解，他摇头："天机就这么多。"说完收拾摊子走了，钱也没收。'; }}
 ]},
{id:'pk2_tq_11', zone:['tianqiao'], w:6, txt:C=>`一个<b>卖鸟的老汉</b>守着一排鸟笼，画眉、百灵、靛颏，叫得此起彼伏。他说这些鸟是他一只一只调教出来的，"鸟通人性——你对它好，它给你唱；你饿它，它给你死"。`,
 choices:[
  {t:'买一只百灵', hint:'些许碎银 · 相识度+1', fx:C=>{ C.know(1); G._mfCodexGet('rw_niaoshi'); return '你挑了一只百灵。老汉嘱咐了半天怎么喂、怎么遛、怎么"压口"。临别他说："爷，养鸟是养心——心烦的时候听听它叫，就知道这世上还有干净东西。"'; }},
  {t:'问他鸟的价钱', hint:'图鉴【提笼架鸟】', fx:C=>{ G._mfCodexGet('rw_niaoshi'); return '老汉掰着指头：好画眉值十两，好百灵值二十两，"比人值钱"。他叹口气："爷，人不如鸟的年月，可不是好年月。"'; }}
 ]},
{id:'pk2_tq_12', zone:['tianqiao'], w:7, txt:C=>`一个<b>卖蛐蛐的</b>在跟人讨价还价。一只"青麻头"要卖二两银子，买家嫌贵，卖家急了："这是常胜将军！斗过十七场，没败过！"`,
 choices:[
  {t:'看一场蛐蛐斗', hint:'相识度+1', fx:C=>{ C.know(1); G._mfCodexGet('rw_ququ'); return '两只蛐蛐放进斗盆，触须一探，即刻厮杀。围观的人喊声震天。你忽然想：满京城的男人斗蛐蛐、斗鸡、斗鸟——一身的力气和火气，都撒在这些小东西身上了。'; }},
  {t:'问他蛐蛐的讲究', hint:'图鉴【促织】', fx:C=>{ G._mfCodexGet('rw_ququ'); return '卖蛐蛐的如数家珍：什么品相是王、什么品相是将，怎么养、怎么斗、怎么"贴铃"。"爷，别小看这虫子——宣宗皇帝就爱这个，「促织天子」的名号，传到今儿。"'; }}
 ]},
{id:'pk2_tq_13', zone:['tianqiao'], w:7, txt:C=>`一个<b>缝穷的妇人</b>坐在街角给人缝补衣裳。她的手冻得通红，针线却飞快。一个车夫递上一件破棉袄，她三针两线就补好了，只收一文钱。`,
 choices:[
  {t:'请她补一件衣裳，多给些钱', hint:'些许铜钱 · 仁义+1', ry:1, fx:C=>{ return '妇人补得极仔细，针脚比原来还结实。你多给了钱，她执意只收一文："爷，手艺人挣手艺钱——多给的，是赏，我受不起。"'; }},
  {t:'问她一天的进项', hint:'相识度+1', fx:C=>{ C.know(1); return '妇人算给你听：一文两文地攒，一天最多三十文，"够买两升米，娘儿俩喝稀的，饿不死"。她说"饿不死"三个字的时候，语气很平静，像在说今天的天气。'; }}
 ]},
{id:'pk2_tq_14', zone:['tianqiao'], w:6, txt:C=>`一个<b>剃头匠</b>挑着挑子走街串巷，一头是板凳，一头是热水。他给人剃头，嘴里不停："剃头匠的规矩——头上一炷香，人间百事忙，听我给您讲……"`,
 choices:[
  {t:'剃个头，听他讲古', hint:'些许铜钱 · 相识度+1', fx:C=>{ C.know(1); G._mfCodexGet('rw_titou'); return '剃头匠一边剃一边讲：他给大官剃过头，给死囚剃过头，给庙里的和尚剃过头。"爷，脑袋这个东西，剃到最后都一样——圆的，光的，谁也不比谁多一根。"'; }},
  {t:'问他给死囚剃头的事', hint:'走吧', fx:C=>{ G._mfCodexGet('rw_titou'); return '剃头匠压低声音："死囚的头最不好剃——有的哭，有的骂，有的吓瘫了。有一个不哭不骂，剃完了跟我说「师傅，手艺好」。那是个忠臣。"他叹了口气，"那头，我剃得手抖。"'; }}
 ]},
{id:'pk2_tq_15', zone:['tianqiao'], w:7, txt:C=>`一个<b>吞剑的艺人</b>在表演，一柄长剑从嘴里吞进去，只剩剑柄。围观的人倒吸凉气。表演完，艺人咳了半天，嘴角有一丝血。`,
 choices:[
  {t:'多搁赏钱，劝他换个营生', hint:'些许碎银 · 仁义+2', ry:2, fx:C=>{ return '艺人咳着笑了："爷，换了营生，吃什么？"他撩起衣襟，肋下全是疤。"我们这行，拿命换钱——早知道这么疼，当初不学。可不学，早饿死了。"'; }},
  {t:'问他师从何人', hint:'相识度+1', fx:C=>{ C.know(1); return '艺人说他师父是宫里大驾卤簿出身，师父的师父给先帝爷演过。"传到我，就剩天桥这块地了。"他咳了一声，"到我儿子——我不让他学。这门手艺，到我为止。"'; }}
 ]},
{id:'pk2_tq_16', zone:['tianqiao'], w:6, txt:C=>`一个<b>卖唱的母女</b>在唱小曲，母亲弹琵琶，女儿唱。唱的是《挂枝儿》："送情人直送到丹阳路……"女儿嗓子极好，眼睛却哭得红肿。`,
 choices:[
  {t:'多搁赏钱，问她的难处', hint:'些许碎银 · 仁义+2', ry:2, fx:C=>{ return '母亲收了钱，泣不成声：她们是从河南逃难来的，丈夫死在乱军里，母女俩靠卖唱过活。"爷，我女儿才十四——若不是实在没法子，谁舍得让她抛头露面？"'; }},
  {t:'听完这一支曲子', hint:'走吧', fx:C=>{ return '你听完了整支曲子。女儿唱得极好，只是字字都在抖。围观的人里，有人别过了头——这曲子唱的哪是情人，分明是她们自己。'; }}
 ]},
{id:'pk2_tq_17', zone:['tianqiao'], w:7, cond:()=>_cold(), txt:C=>`雪后初晴，一个<b>卖炭的老翁</b>推着炭车摔倒在泥水里，炭撒了一地。路人绕行，只有一个小孩帮着他捡。`,
 choices:[
  {t:'上去帮忙，买下他剩下的炭', hint:'些许碎银 · 仁义+2 · 民气+1', ry:2, fx:C=>{ C.city(0,1); return '你帮着把炭捡回车上，又把整车的炭都买了。老翁不敢相信，哆嗦着问："爷，您府上要炭？"你说："要了。"他推着空车走了，走几步回头看一眼，走几步回头看一眼。'; }},
  {t:'帮着捡炭', hint:'仁义+1 · 相识度+1', ry:1, fx:C=>{ C.know(1); return '你和那小孩帮着老翁把炭捡回车上。老翁千恩万谢，说要送你们一人一块炭。小孩高兴坏了，你也要了一块——回宫的路上，你的袖子黑了，心里却暖和。'; }}
 ]},
{id:'pk2_tq_18', zone:['tianqiao'], w:6, txt:C=>`一个<b>卖糖人的</b>在吹糖人，一坨糖稀在他手里一吹一捏，变成孙猴子、大公鸡、小兔子。孩子们围了一圈，眼睛都看直了。`,
 choices:[
  {t:'买一串糖人，分给围观的孩子们', hint:'些许铜钱 · 仁义+1 · 民气+1', ry:1, fx:C=>{ C.city(0,1); G._mfCodexGet('cs_tangren'); return '孩子们欢呼雀跃，一人一个糖人。有个最小的孩子把糖人举到你面前："爷，您也吃。"你咬了一口猴子的尾巴——甜的。这年头，甜的东西不多了。（图鉴【吹糖人】）'; }},
  {t:'看他吹完一整场', hint:'图鉴【吹糖人】', fx:C=>{ G._mfCodexGet('cs_tangren'); return '你看他吹了一整套：十二生肖、西游记、三国人物。糖稀在他手里是活的。他说这手艺是"吹一口气，成一个活物"——乱世里的孩子们，就靠这口甜气活着。'; }}
 ]},
{id:'pk2_tq_19', zone:['tianqiao'], w:7, txt:C=>`一个<b>算卦的瞎子</b>在摆卦摊。一个妇人哭着问丈夫的生死——丈夫被抓了壮丁，三年没有音信。瞎子摸了半天铜钱，说："人还在，南边，别等了。"妇人哭着走了。`,
 choices:[
  {t:'问瞎子：你怎么知道人还在', hint:'相识度+1', fx:C=>{ C.know(1); return '瞎子低声说："爷，我不知道——可我得给她一个说法。说人死了，她当场就死在这儿；说人能回来，她能再撑三年。"他叹口气，"我算的不是卦，是让人活下去的念想。"'; }},
  {t:'给瞎子几个铜钱', hint:'些许铜钱 · 仁义+1', ry:1, fx:C=>{ return '瞎子收了钱，忽然说："这位爷，您印堂发亮，可头顶有一片乌云——您操心的不是自己的事。"你心头一凛，转身走了。瞎子看不见，却比谁都看得清楚。'; }}
 ]},
{id:'pk2_tq_20', zone:['tianqiao'], w:6, txt:C=>`一个<b>抖空竹的</b>在表演，空竹在他手里上下翻飞，嗡嗡作响。一个老头看得入神，说："我年轻时也抖这个——那时候天桥是金的，如今是土的。"`,
 choices:[
  {t:'问他天桥当年什么样', hint:'图鉴【天桥旧忆】', fx:C=>{ G._mfCodexGet('rw_tianqiao'); return '老头讲：当年的天桥，茶园戏棚几十家，名角儿都来这儿拜码头。"人挤人，人挨人，一天的铜钱用簸箕收。"他看着如今的空场子，"如今啊，人还在，钱没了。"'; }},
  {t:'多搁些赏钱', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '抖空竹的谢了赏，表演得更卖力了。空竹嗡嗡地飞，围观的人越来越多——天桥还是天桥，只要还有人卖艺，还有人看。'; }}
 ]},
{id:'pk2_tq_21', zone:['tianqiao'], w:7, txt:C=>`一个<b>卖膏药的</b>在吆喝："祖传膏药，专治跌打损伤！"一个老汉买了贴腰上，当场就能直起腰了——人群里有人小声说："那老汉是托，天天在这儿'腰疼'。"`,
 choices:[
  {t:'戳穿这个局', hint:'民心+1 · 相识度+1', fx:C=>{ C.know(1); S.people=Math.min(100,(S.people||50)+1); return '你当场指出那"老汉"昨天还在三条街外卖大力丸。人群哄笑起来，卖膏药的收摊就走。被骗的老太太拉住你直道谢——她的棺材本差点就没了。（民心+1）'; }},
  {t:'记下这两张脸', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '你没声张，把卖药的和托的相貌都记下了。江湖骗术千千万，拆穿一个还有十个——可记住一张脸，就少一个人上当。（厂卫+1）'; }},
  {t:'江湖把戏，随他去', hint:'走吧', fx:C=>{ return '你绕过去了。天桥的局，一环套一环，你拆得完吗？有人上当，有人发财，有人看热闹——这就是天桥。'; }}
 ]},
{id:'pk2_tq_22', zone:['tianqiao'], w:6, txt:C=>`一个<b>拉硬弓的</b>在表演，一张三石的硬弓拉得满圆。他喊："哪位爷试试？拉得开，赏钱全归您！"几个壮汉试了，弓纹丝不动。`,
 choices:[
  {t:'下场试试', hint:'或露一手，或露怯', fx:C=>{ if(Math.random()<0.6){ S.army=Math.min(100,(S.army||50)+1); return '你接过弓，沉腰坐马，缓缓拉开——弓弦满圆！满场喝彩。拉弓的艺人呆了："爷！您这是练家子！"你放下弓，把赏钱搁下了。艺人在后头喊："爷！您这身力气，该去当兵！"——你心想：我管的兵，比你见过的都多。（军心+1）'; } return '你接过弓，使足了劲——弓只弯了三分。满场善意地笑了。你悻悻放下弓，多搁了赏钱。艺人安慰你："爷，这弓三年没人拉开过了——包括我。"'; }},
  {t:'问他这弓的来历', hint:'相识度+1', fx:C=>{ C.know(1); return '艺人说这弓是他师父传下来的，弓身是老柘木，弦是鹿筋。"我师父能开五石的弓——他去了辽东，没回来。"他把弓擦了又擦，"弓还在，人没了。"'; }}
 ]},
{id:'pk2_tq_23', zone:['tianqiao'], w:7, txt:C=>`一个<b>说评书的</b>在讲《三国》，讲到关羽走麦城，满场寂静。一个老兵忽然放声大哭："关老爷忠义一生，落得如此下场——我们这些当兵的，还有个好？"`,
 choices:[
  {t:'劝慰那老兵', hint:'相识度+1 · 仁义+1', ry:1, fx:C=>{ C.know(1); return '你劝老兵：关老爷败了，可庙里供了两千年；多少赢了的，名字都没留下。老兵抹着眼泪点头："爷说得对——当兵的图什么？图个死后有人记得。"'; }},
  {t:'听完这一回书', hint:'走吧', fx:C=>{ return '你听完了走麦城。说书先生一拍醒木："关老爷死了，可忠义没死——各位看官，咱们下回分解。"人群散去，还有人站在原地抹眼泪。'; }}
 ]},
{id:'pk2_tq_24', zone:['tianqiao'], w:6, txt:C=>`一个<b>卖假古董的</b>拦住你："爷，刚出土的宝贝，唐三彩！"他神神秘秘地掀开布——一匹三彩马，釉色鲜艳，新得晃眼。`,
 choices:[
  {t:'"刚出土的？土呢？"', hint:'相识度+1', fx:C=>{ C.know(1); return '卖古董的一愣，随即笑了："爷是行家！行家好商量——这样，这马您拿去玩，交个朋友。"你没拿，但记住了这张脸。天桥的骗子，比天桥的艺人还多。'; }},
  {t:'问他这马怎么卖', hint:'看他能编多圆', fx:C=>{ return '卖古董的编得有鼻子有眼：哪座坟、哪个村、怎么挖的、怎么运的。你听得直想笑——故事讲得比评书还圆。你说"考虑考虑"，他立马说"给您留着"——这一留，就是留给下一个冤大头。'; }}
 ]},
{id:'pk2_tq_25', zone:['tianqiao'], w:7, know:1, txt:C=>`你路过天桥，一个<b>老艺人</b>认出了你："五爷！您可有日子没来了！"他张罗着要给你摆凳子，周围的艺人都围过来打招呼——你在这天桥，竟成了熟客。`,
 choices:[
  {t:'坐下听一段', hint:'相识度+2 · 民气+1', fx:C=>{ C.know(2); C.city(0,1); return '艺人们轮番上阵，把看家本领都拿出来了。你看得高兴，赏钱搁得也痛快。散场时老艺人说："五爷，您常来——您一来，天桥就有主心骨。"'; }},
  {t:'摆摆手，看看就走', hint:'相识度+1', fx:C=>{ C.know(1); return '你转了一圈就走了。身后艺人们还在议论你："五爷这人，仁义。""是啊，从来不白看。"你走在人堆里，忽然觉得这"朱五爷"三个字，比圣旨还暖和。'; }}
 ]},
{id:'pk2_tq_26', zone:['tianqiao'], w:6, txt:C=>`一个<b>卖风筝的</b>在试飞一只大蜈蚣风筝，几十节，摇头摆尾，上了天。孩子们仰着头看，脖子都酸了。`,
 choices:[
  {t:'买一只风筝', hint:'些许碎银 · 相识度+1', fx:C=>{ C.know(1); G._mfCodexGet('rw_fengzheng'); return '卖风筝的教你：风筝讲究"扎、糊、绘、放"，这只蜈蚣做了他半个月。"爷，风筝这个东西，线在手里，心在天上——放风筝的人，都是想飞又飞不了的人。"'; }},
  {t:'问他生意好不好', hint:'图鉴【扎风筝】', fx:C=>{ G._mfCodexGet('rw_fengzheng'); return '卖风筝的叹气："不好。往年这时候，一天卖十几只；今年，三天卖一只——大人都顾着吃饭了，谁还给孩子买风筝？"'; }}
 ]},
{id:'pk2_tq_27', zone:['tianqiao'], w:7, txt:C=>`一个<b>走方的郎中</b>在给一个病人看病。他号脉良久，脸色越来越沉："老哥，你这病，我治不了——去城里找好大夫吧。"病人哭了："我没钱啊。"`,
 choices:[
  {t:'出钱让病人去城里看大夫', hint:'些许碎银 · 仁义+2', ry:2, fx:C=>{ return '你给了病人银子，让他去城里找好大夫。郎中对你深深一揖："爷是菩萨。"你说："我不是菩萨——我就是看不得有人因为穷，把命拖没了。"郎中叹道："可这天下的穷人，拖没的还少吗？"'; }},
  {t:'问郎中这病怎么回事', hint:'相识度+1', fx:C=>{ C.know(1); return '郎中说这是痨病，拖不得也急不得。"我行医三十年，看得最多的不是病，是穷——穷病，无药可医。"他收拾药箱走了，背影佝偻。'; }}
 ]},
{id:'pk2_tq_28', zone:['tianqiao'], w:6, txt:C=>`一个<b>老乞丐</b>在讲他年轻时的故事：他中过秀才，当过师爷，后来东家犯了事，他跟着受了牵连，流落至此。"爷，我给人写过最好的状子——如今连自己的名字，都写不动了。"`,
 choices:[
  {t:'请他吃一顿饱饭', hint:'些许碎银 · 仁义+2', ry:2, fx:C=>{ return '老乞丐捧着饭碗，手直抖。他说他最怕的不是饿，是忘——"我把四书五经都忘光了，就记得一句话：「穷则独善其身」。"他苦笑着扒饭，"我连独善其身都做不到喽。"'; }},
  {t:'问他怎么沦落的', hint:'相识度+1', fx:C=>{ C.know(1); return '老乞丐讲完了他的故事：一场文字狱，一场冤案，一场大火。三个"一场"，一个秀才就成了乞丐。"爷，人的命啊，比纸还薄——风一吹，就不知道刮到哪儿去了。"'; }}
 ]},
{id:'pk2_tq_29', zone:['tianqiao'], w:7, txt:C=>`一个<b>卖大力丸的和卖膏药的</b>在抢地盘，眼看要打起来。围观的人起哄，没人劝架。`,
 choices:[
  {t:'出面调解，给他们划地界', hint:'相识度+1 · 民心+1', fx:C=>{ C.know(1); S.people=Math.min(100,(S.people||50)+1); return '你出面说合：一个在东边摆摊，一个在西边摆摊，井水不犯河水。两人都给你面子，各自收摊换地方。围观的人起哄："五爷断案，比顺天府还公道！"'; }},
  {t:'看热闹', hint:'走吧', fx:C=>{ return '你站在边上看了一会儿。最后两人各退一步——天桥的地盘，从来是打出来的，也是让出来的。这就是江湖。'; }}
 ]},
{id:'pk2_tq_30', zone:['tianqiao'], w:6, txt:C=>`一个<b>卖唱的盲翁</b>在唱《叹五更》，唱的是人间疾苦。唱到"五更天，命归天，一声儿一声女一声娘"，满街的人都停了脚。`,
 choices:[
  {t:'听完这一支，多搁赏钱', hint:'些许碎银 · 仁义+1 · 民气+1', ry:1, fx:C=>{ C.city(0,1); return '盲翁收了赏钱，忽然说："这位爷，我唱了一辈子叹五更，可我心里不苦——我把苦唱出去了，就剩甜了。"他抱着三弦，朝你的方向深深一躬。'; }},
  {t:'问他这曲子谁教的', hint:'相识度+1', fx:C=>{ C.know(1); return '盲翁说是他娘教的。"我娘也是瞎子——她说，眼睛瞎了，耳朵就亮了；耳朵亮了，心就明了。"他顿了顿，"爷，这世上最苦的不是看不见，是看不见人心。"'; }}
 ]},
{id:'pk2_tq_31', zone:['tianqiao'], w:7, cond:()=>_cold(), txt:C=>`年关将近，一个<b>卖年画的</b>在摆摊。年画上的胖娃娃抱着鲤鱼，红红火火。可看的人多，买的人少——年难过，画难卖。`,
 choices:[
  {t:'买几张年画，让摊主过个好年', hint:'些许碎银 · 仁义+1 · 民气+1', ry:1, fx:C=>{ C.city(0,1); G._mfCodexGet('fw_nianhua'); return '你买了五张年画。摊主千恩万谢，多送你一张"灶王爷"。"爷，灶王爷上天言好事——但愿今年，他老人家能多言几件好事。"'; }},
  {t:'问他年画的路数', hint:'图鉴【木版年画】', fx:C=>{ G._mfCodexGet('fw_nianhua'); return '摊主是杨柳青来的，讲年画的讲究：版要梨木、色要矿物、娃娃要"开脸"。"我爷爷的画版传到我，三代了——今年要是卖不出去，明年就得把版劈了烧火。"'; }}
 ]},
{id:'pk2_tq_32', zone:['tianqiao'], w:6, txt:C=>`一个<b>口技艺人</b>在表演：学百鸟叫、学婴孩哭、学大火烧房子的声音。学到救火的人喊"水来了"，满场的人都站了起来，真以为着火了。`,
 choices:[
  {t:'多搁赏钱', hint:'些许碎银 · 相识度+1', fx:C=>{ C.know(1); return '口技艺人谢了赏。他说这门手艺叫"隔壁戏"，一张嘴就是一台戏。"爷，我学了四十年，就学了一句话：声音这个东西，比眼睛诚实。"'; }},
  {t:'问他怎么练的', hint:'相识度+1', fx:C=>{ C.know(1); return '他说冬天含冰练、夏天含火炭练——不对，是含着热炭灰练。"练得嘴里全是泡。可一开口，百鸟朝凤——值了。"'; }}
 ]},
{id:'pk2_tq_33', zone:['tianqiao'], w:7, know:1, txt:C=>`一个<b>老把式</b>拉住你："五爷，我有个徒弟，天生神力，就是性子直，总惹事。您人脉广——能不能给他寻个正经出路？别让他埋没了。"`,
 choices:[
  {t:'见见这个徒弟', hint:'或得可用之才（链有后文）', fx:C=>{ C.npc('tuli','天生神力的徒弟'); C.chain('tudi','intro',5); return '徒弟来了，果然虎背熊腰，一拳能打碎石碾子。你问他想做什么，他说："想当兵，杀鞑子！"你记下了他的名姓——这样的人，不该在天桥埋没。'; }},
  {t:'婉拒：我不过是个闲人', hint:'相识度+1', fx:C=>{ C.know(1); return '老把式失望地叹了口气，随即又笑了："也是，爷是清净人——是我老糊涂了。"他拍拍徒弟的肩膀："走吧，回天桥，咱们的地盘。"'; }}
 ]},
{id:'pk2_tq_34', zone:['tianqiao'], w:8, txt:C=>`一个<b>卖茶汤的</b>在吆喝："热茶汤——杏仁的、菱角的、桂圆的！"他的大铜壶擦得锃亮，冲茶汤的手艺是一绝：壶嘴一扬，滚水划出一道弧线，一滴不洒。`,
 choices:[
  {t:'喝一碗杏仁茶汤', hint:'些许铜钱 · 图鉴【茶汤】', fx:C=>{ G._mfCodexGet('cs_chatang'); return '茶汤入口，杏仁香浓，甜而不腻。卖茶汤的说："爷，我这手艺是宫里传出来的——当年御膳房的师傅，是我师爷。"他拍拍铜壶，"宫里的东西，如今也在天桥喽。"'; }},
  {t:'问他一天卖多少碗', hint:'相识度+1', fx:C=>{ C.know(1); G._mfCodexGet('cs_chatang'); return '卖茶汤的算账：一碗三文，一天卖百十碗，"够一家老小嚼裹"。他笑得很满足："爷，小本生意，不亏心——这壶里冲出来的，都是良心。"'; }}
 ]}
);
})();


/* ---------- 正阳门（30件） ---------- */
(function(){
const G = window;
const _qk = ()=> (S.year||1627)*10+(S.quarter||1);
const _m  = ()=> G._mf();
const _cold = ()=>{ const q=(S.quarter||1); return q===4||q===1; };
const EX = (G.MFU_EXTRA_EVENTS = G.MFU_EXTRA_EVENTS||[]);
EX.push(
{id:'pk2_zy_01', zone:['zhengyang'], w:8, txt:C=>`正阳门瓮城根下，一群<b>进城的灾民</b>被守门兵丁拦着盘查。领头的是个抱孩子的妇人，孩子饿得哭声都哑了。兵丁要"查验钱"——每人二十文。`,
 choices:[
  {t:'替他们付了查验钱', hint:'些许碎银 · 仁义+2 · 民心+1', ry:2, fx:C=>{ S.people=Math.min(100,(S.people||50)+1); return '你替这一队灾民垫了钱。妇人给你磕头，你拦住她："进城先奔东直门粥厂。"兵丁收了钱放人，回头看你一眼——他认不出你是谁，但他知道这不是善茬。'; }},
  {t:'问兵丁：查验钱是谁定的规矩', hint:'厂卫+2', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '兵丁支支吾吾："上头……上头的规矩。"哪个上头？他说不清。进城还要买路钱——这道门，是大明的脸面，脸面烂了，里头呢？（厂卫+2）'; }},
  {t:'绕行进城', hint:'走吧', fx:C=>{ return '你从另一边的门洞进了城。身后传来妇人的哀求和兵丁的呵斥。这样的场景，九门天天有——你管得了一个，管不了全天下的门。'; }}
 ]},
{id:'pk2_zy_02', zone:['zhengyang'], w:7, txt:C=>`城门洞里，一个<b>老轿夫</b>在等生意。他说他抬了四十年轿，"抬过阁老，抬过钦差，抬过杀头的犯人——轿子这个东西，上去的是人，下来的是命"。`,
 choices:[
  {t:'雇他的轿子走一段', hint:'些许碎银 · 相识度+1', fx:C=>{ C.know(1); return '老轿夫抬得极稳。他边走边讲：哪个阁老上轿时叹气、哪个钦差下轿时腿软、哪个犯人一路上唱着戏。"爷，轿帘一遮，里头的人就不是人了——是官、是囚、是债。"'; }},
  {t:'问他见过最有意思的乘客', hint:'相识度+1', fx:C=>{ C.know(1); return '老轿夫想了想："一个老太监，出宫荣养。一路上掀着帘子看街，看什么都新鲜——他在宫里关了四十年。"他叹口气，"爷，有人一辈子想进宫，有人一辈子想出宫。"'; }}
 ]},
{id:'pk2_zy_03', zone:['zhengyang'], w:7, cond:()=>(S.quarter||1)===1, txt:C=>`大年初一，正阳门外<b>爆竹声震天</b>。孩子们捂着耳朵又笑又跳，家家户户在换桃符。城门口的兵丁也换了新衣，抱着长枪打瞌睡。`,
 choices:[
  {t:'给守门的兵丁送些年货', hint:'些许碎银 · 军心+1', fx:C=>{ S.army=Math.min(100,(S.army||50)+1); G._mfCodexGet('fw_chunjie'); return '你把糕点和碎银塞给兵丁："大过年的，辛苦了。"兵丁愣住了，随即眼圈红了："爷，十年了，头一回有人给守门的送年货。"'; }},
  {t:'在人群里挤一挤，沾沾年气', hint:'民气+1 · 图鉴【元日】', fx:C=>{ C.city(0,1); G._mfCodexGet('fw_chunjie'); return '你在人堆里挤了一遭。卖糖葫芦的、舞狮子的、磕头拜年的——天大的难处，过年这一天，都要笑。这就是老百姓：日子再苦，年照过。'; }}
 ]},
{id:'pk2_zy_04', zone:['zhengyang'], w:7, txt:C=>`城门口贴着<b>新告示</b>：加征剿饷，每亩九分。围观的人越聚越多，有人念着念着就哭了："九分？我家三亩地，缴了饷，吃什么？"`,
 choices:[
  {t:'听听百姓的议论', hint:'民心+1 · 相识度+1', fx:C=>{ C.know(1); S.people=Math.min(100,(S.people||50)+1); return '议论声里什么都有：骂的、哭的、算的、叹的。一个老农掰着指头："辽饷、剿饷、练饷——饷饷要命。"你默默站着，听了很久。这些话，朝堂上听不到。（民心+1）'; }},
  {t:'挤出去，不看也罢', hint:'走吧', fx:C=>{ return '你挤出人群。告示上的字是你批过的，告示前的眼泪是你没见过的。纸上的一笔，落到地上，就是一个农户的一年。'; }}
 ]},
{id:'pk2_zy_05', zone:['zhengyang'], w:6, txt:C=>`一个<b>外放离京的官员</b>在城门口上轿，几十个同僚故交相送。他掀帘回望京城，久久不语。有人劝："外放也是前程。"他苦笑："前程？这一去，能不能活着回来，天知道。"`,
 choices:[
  {t:'上前送一程', hint:'相识度+1', fx:C=>{ C.know(1); return '官员受宠若惊，与你攀谈。他说外放的地方连年灾荒，"去就是填坑的"。你说："填坑的人，朝廷记得住。"他深深一揖："借爷吉言。"轿子出城了，送的人散了，情义也散了。'; }},
  {t:'看这场送行', hint:'走吧', fx:C=>{ return '你看完了整场送行。送出城门的同僚们，转身就开始议论他的空缺归谁——京城的官场，人还没走远，茶就凉了。'; }}
 ]},
{id:'pk2_zy_06', zone:['zhengyang'], w:7, txt:C=>`一队<b>镖车</b>进城，车轮碾着石板路，镖师们骑在马上，目光警惕。最后一辆车上插着镖旗，旗角绣着"忠义"两个字。`,
 choices:[
  {t:'让路，看镖车进城', hint:'走吧', fx:C=>{ return '镖车隆隆进城。镖师们的手始终按在刀柄上——这是走惯了刀口的习惯。你看着镖旗想：忠义两个字，在镖旗上是生意，在庙堂上，是什么？'; }},
  {t:'问镖头这趟镖走哪条道', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '镖头警惕地看你一眼，报了条官道。你说那条道上有劫道的，他脸色一变："爷怎么知道？"你说："猜的——这年头，哪条官道没有劫道的？"（厂卫+1）'; }}
 ]},
{id:'pk2_zy_07', zone:['zhengyang'], w:7, cond:()=>_cold(), txt:C=>`大雪天，城门口的<b>乞丐头目</b>在分派地盘：谁守东头、谁守西头、谁去粥厂排队。分得井井有条，比官府排班还利索。`,
 choices:[
  {t:'给头目一吊钱，让他照应老的小的', hint:'些许碎银 · 仁义+2', ry:2, fx:C=>{ return '头目接了钱，郑重其事地作揖："爷放心，老的小的，一个冻不着。"他转头就开始分派，谁去买饼、谁去占背风的墙根——乞丐的江湖，也有江湖的道义。'; }},
  {t:'问他手下多少人', hint:'相识度+1', fx:C=>{ C.know(1); return '头目掰着指头："正经讨饭的，四十多个；逃难来的，一百多——还在涨。"他看你一眼，"爷，往年这时候，城门口没这么多人。今年……"他没说完。'; }}
 ]},
{id:'pk2_zy_08', zone:['zhengyang'], w:6, txt:C=>`一个<b>报晓的更夫</b>收了梆子，蹲在城根下啃干粮。他说他打了三十年更，"五更三点，从没错过"。`,
 choices:[
  {t:'跟他聊一更天', hint:'些许碎银 · 相识度+1', fx:C=>{ C.know(1); G._mfCodexGet('rw_gengfu'); return '更夫讲夜里的事：哪条巷子闹贼、哪家的灯总亮着、哪年宵禁抓了多少人。"爷，夜里的北京城是另一座城——白天的规矩，夜里都不算数。"'; }},
  {t:'问他夜里最怕什么', hint:'图鉴【更鼓】', fx:C=>{ G._mfCodexGet('rw_gengfu'); return '更夫想了想："最怕安静。太安静了，就是出事了——要么有贼，要么……有更大的事。"他压低声音，"上个月有一夜，安静得吓人，第二天，西直门外就发现了死人。"'; }}
 ]},
{id:'pk2_zy_09', zone:['zhengyang'], w:7, txt:C=>`一个<b>赶大车的</b>在城门口排队验车。他的车上装着粮食，是山西来的。他骂骂咧咧："一路过来，过闸要钱、过桥要钱、进城还要钱——这车粮，一半是运费！"`,
 choices:[
  {t:'细问一路的关卡', hint:'厂卫+2', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '赶大车的掰着指头数：哪道关谁收钱、哪个卡谁放行、哪段路有"土皇帝"。你默默记下——这一路的关卡，就是大明的血管上的瘤子。（厂卫+2）'; }},
  {t:'安慰他几句', hint:'相识度+1', fx:C=>{ C.know(1); return '赶大车的叹口气："爷，我不怕苦，就怕没路走。这条道我跑了二十年，关卡一年比一年多——再这么下去，粮车就不进北京了。"'; }}
 ]},
{id:'pk2_zy_10', zone:['zhengyang'], w:6, txt:C=>`一个<b>京官新上任</b>，轿子进城，排场极大。轿子里的官员掀帘看了一眼京城，得意洋洋。路边的老人撇嘴："又来一个——来了刮三年，走了骂三年。"`,
 choices:[
  {t:'问老人这话怎么讲', hint:'相识度+1', fx:C=>{ C.know(1); return '老人说："爷，我在正阳门根下住了六十年，见过的官比您见过的米都多。来的时候排场大，走的时候骂声大——六十年，就出了两个清官，您说少不少？"'; }},
  {t:'看这排场，记下这人的排场', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '你记下了这顶轿子的排场：八抬、鸣锣、开道。新官上任的排场，从来不是自己掏的钱——这笔账，有的是人记着。（厂卫+1）'; }}
 ]},
{id:'pk2_zy_11', zone:['zhengyang'], w:7, txt:C=>`一个<b>菜农</b>拉着一车白菜进城，被守门的兵丁踢了两脚，嫌他的车挡了道。白菜滚了一地，菜农跪在地上捡，一边捡一边赔笑。`,
 choices:[
  {t:'帮他捡白菜', hint:'仁义+2 · 民气+1', ry:2, fx:C=>{ C.city(0,1); return '你蹲下来帮他捡。兵丁看傻了，菜农也傻了。你拍拍手上的土，对兵丁说："一脚下去，踢的是白菜，伤的是人心。"兵丁讪讪地走了。菜农要送你两颗白菜，你收了一颗——另一颗，让他带回家给孩子。'; }},
  {t:'呵斥那兵丁', hint:'民心+1 · 阎罗+1', fx:C=>{ const m=_m(); m.yanluo=Math.min(100,(m.yanluo||0)+1); S.people=Math.min(100,(S.people||50)+1); return '你喝住兵丁，问他的名字和营哨。兵丁吓得腿软——他看不出你是谁，但看得出你不好惹。菜农拉着你的袖子直谢，你摆摆手走了。（民心+1）'; }}
 ]},
{id:'pk2_zy_12', zone:['zhengyang'], w:6, cond:()=>(S.quarter||1)===3, txt:C=>`中秋将至，城门口<b>卖月饼的</b>排了一溜。孩子们围着看兔儿爷，大人们掐着指头算：今年买得起几斤月饼？`,
 choices:[
  {t:'买几盒月饼，分给守门的兵丁', hint:'些许碎银 · 军心+1 · 仁义+1', ry:1, fx:C=>{ S.army=Math.min(100,(S.army||50)+1); G._mfCodexGet('fw_zhongqiu'); return '兵丁们捧着月饼，手足无措——守城门十年，头一回有人给他们送节礼。为首的老兵咬一口月饼，含糊不清地说："爷，中秋快乐。"'; }},
  {t:'买一只兔儿爷', hint:'些许铜钱 · 图鉴【中秋兔儿爷】', fx:C=>{ G._mfCodexGet('fw_zhongqiu'); return '兔儿爷泥塑彩绘，威风凛凛。卖月饼的说："爷，兔儿爷管治病——过去闹瘟疫，家家供兔儿爷。"你捧着兔儿爷想：老百姓的神，都是苦出来的。'; }}
 ]},
{id:'pk2_zy_13', zone:['zhengyang'], w:7, txt:C=>`一个<b>老门卒</b>在跟新兵讲守门的规矩："什么人拦、什么人放、什么钱能收、什么钱烫手——这里头的讲究，比兵部的条例还多。"`,
 choices:[
  {t:'听老门卒传经验', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '老门卒讲得详细：哪种车要查、哪种人不能惹、哪种"孝敬"拿了要命。新兵听得直点头。你站在旁边也听了——这道城门，是大明的脸面，也是大明的筛子。（厂卫+1）'; }},
  {t:'问他守了几年门', hint:'相识度+1', fx:C=>{ C.know(1); return '老门卒说："三十年。"他指着城楼上的砖，"哪块砖松了、哪块砖裂了，我都知道。"他拍拍城墙，"爷，这城老了，我也老了——可只要我还站着，这道门就还得像个门。"'; }}
 ]},
{id:'pk2_zy_14', zone:['zhengyang'], w:6, txt:C=>`一队<b>进香的香客</b>从城门口经过，敲锣打鼓，往妙峰山去。领头的老太太举着香，一路走一路拜，说是为儿子求平安——儿子在辽东当兵。`,
 choices:[
  {t:'给老太太添些香火钱', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '老太太接了钱，非要给你也上一炷香。香烟袅袅里，她念叨着："保佑我儿子，保佑这位爷，保佑天下的当兵的都回家。"你没躲开这炷香——这一炷，烧得你心里发酸。'; }},
  {t:'问她儿子在哪一营', hint:'军心+1', fx:C=>{ S.army=Math.min(100,(S.army||50)+1); return '老太太报了营哨。你记下了——回宫之后，辽东的抚恤名册，你会多看一眼。一个兵背后，就是一炷香、一个老娘。（军心+1）'; }}
 ]},
{id:'pk2_zy_15', zone:['zhengyang'], w:7, txt:C=>`城门口的<b>告示栏</b>前，一个识字的老先生在给围观的百姓念告示。念完一条，解释一遍；解释完一条，叹一口气。`,
 choices:[
  {t:'听他念完今天的告示', hint:'相识度+1 · 民心+1', fx:C=>{ C.know(1); S.people=Math.min(100,(S.people||50)+1); return '老先生念了半个时辰，口干舌燥。你递上一碗茶。他谢了，说："爷，告示这个东西，贴出来是给人看的——可百姓不识字，等于白贴。我念了十年，就当积德。"（民心+1）'; }},
  {t:'问他告示里百姓最关心什么', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '老先生想也不想："税。"他说："别的告示，念一遍就散；税的告示，念十遍还有人问——爷，百姓不怕死，怕的是不明不白地穷死。"（厂卫+1）'; }}
 ]},
{id:'pk2_zy_16', zone:['zhengyang'], w:6, txt:C=>`一个<b>外乡人</b>在城门口迷了路，操着一口听不懂的方言问路。没人搭理他，他急得直转圈，怀里还抱着一个包袱。`,
 choices:[
  {t:'帮他指路', hint:'相识度+1 · 仁义+1', ry:1, fx:C=>{ C.know(1); return '你连比划带猜，弄明白他要去投亲——亲戚在崇文门内开染坊。你给他画了条道。外乡人千恩万谢，从包袱里掏出一块腊肉非要塞给你——那是他带的全部盘缠里最好的东西。'; }},
  {t:'让守门的兵丁帮他', hint:'仁义+1', ry:1, fx:C=>{ return '你把外乡人领到兵丁那儿，叮嘱好生指路。兵丁难得地没要钱——也许是看在你的面子上。外乡人一步三回头地走了。'; }}
 ]},
{id:'pk2_zy_17', zone:['zhengyang'], w:7, cond:()=>(S.year||1628)>=1631, txt:C=>`城门口贴出<b>新的皇榜</b>：某地大捷，斩首多少级。百姓围观，有人叫好，有人撇嘴："大捷？前年也大捷，去年也大捷——怎么越捷，鞑子越近？"`,
 choices:[
  {t:'听百姓的议论', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '议论声里，有人问："斩首千级，首级在哪儿？"没人答得上来。你站在人群里，脸上发烧——捷报是真的还是假的，你心里比谁都清楚。（厂卫+1）'; }},
  {t:'挤出去', hint:'走吧', fx:C=>{ return '你挤出人群。皇榜上的墨迹未干，百姓的疑心已经起来了。骗得了一时，骗不了一世——这个道理，做皇帝的最该懂。'; }}
 ]},
{id:'pk2_zy_18', zone:['zhengyang'], w:6, txt:C=>`一个<b>老石匠</b>在修城墙根下的排水沟。他说这沟是永乐年间修的，"五百年了，比什么衙门都耐用"。`,
 choices:[
  {t:'跟他聊城墙的事', hint:'图鉴【京城城墙】', fx:C=>{ G._mfCodexGet('rw_chengqiang'); return '老石匠讲城墙的讲究：哪段是永乐爷修的、哪段是正统爷补的、哪段在瓦剌围城时挨过炮。"爷，这城墙看着结实——可再结实的墙，也挡不住人心散了。"'; }},
  {t:'问他工钱多少', hint:'相识度+1', fx:C=>{ C.know(1); return '老石匠伸出两根手指："一天二十文。"他自嘲地笑，"修的是皇城的墙，挣的是叫花子的钱——可爷，我不亏心。这沟修好了，下雨不淹，淹不着老百姓。"'; }}
 ]},
{id:'pk2_zy_19', zone:['zhengyang'], w:7, txt:C=>`一个<b>赶考的举人</b>在城门口跟家人告别。老母拉着他的手不肯放，妻儿跪在路边哭。举人硬着心肠上了马车，掀帘喊了一句："等我回来！"`,
 choices:[
  {t:'祝他高中', hint:'相识度+1', fx:C=>{ C.know(1); return '举人从车窗里探出头拱手："谢爷吉言！"马车走了，老母还站在原地。你走过去劝她："天冷了，回吧。"她擦着眼泪："爷，他不是去赶考——是去赌命。考不上，这个家就散了。"'; }},
  {t:'看这场离别', hint:'走吧', fx:C=>{ return '你站在城门口看完了这场离别。天下的举人年年赶考，考上的百里挑一——剩下的九十九个，连人带家，都押在了这条路上。'; }}
 ]},
{id:'pk2_zy_20', zone:['zhengyang'], w:6, txt:C=>`一队<b>囚车</b>从城门口经过，囚车里的人蓬头垢面，围观的人扔菜叶。押车的衙役呵斥着，挥鞭开路。`,
 choices:[
  {t:'问衙役囚的是什么人', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '衙役说是一伙劫道的强人。囚车里一个汉子忽然抬头喊冤："我们是活不下去的灾民！"衙役一鞭子抽过去。你站在人堆里，分不清谁是贼、谁是民——这年头，贼和民，就差一顿饭。（厂卫+1）'; }},
  {t:'让开路，别溅一身菜叶', hint:'走吧', fx:C=>{ return '你让到路边。囚车辘辘而过，菜叶横飞。囚车里的人低着头，看不清脸——也许真有劫道的，也许真有冤的。这个世道，谁说得清？'; }}
 ]},
{id:'pk2_zy_21', zone:['zhengyang'], w:7, txt:C=>`一个<b>老皮匠</b>在城根下摆修鞋摊。他说这摊子摆了五十年，"皇上都换了四个，我这摊子没动窝"。`,
 choices:[
  {t:'修一双鞋', hint:'些许铜钱 · 相识度+1', fx:C=>{ C.know(1); return '老皮匠修得极仔细，锥子、麻线、猪皮胶，一样不含糊。他边修边说："爷，鞋这个东西，修好了能再穿三年——人也一样，病治得好，能再活三年。"'; }},
  {t:'问他五十年见过什么', hint:'相识度+1', fx:C=>{ C.know(1); return '老皮匠眯着眼数：见过大婚、见过驾崩、见过围城、见过大赦。"爷，五十年，什么样的场面没见过？最吓人的是有一年，城门口一个兵都没有——那回，是真出事了。"'; }}
 ]},
{id:'pk2_zy_22', zone:['zhengyang'], w:6, cond:()=>(S.quarter||1)===2, txt:C=>`端午将至，城门口<b>卖粽子的</b>、卖艾草的、卖五彩线的挤了一排。孩子们手腕上缠着五彩线，跑来跑去。`,
 choices:[
  {t:'买一串粽子', hint:'些许铜钱 · 图鉴【端午角黍】', fx:C=>{ G._mfCodexGet('fw_duanwu'); return '粽子是江米小枣的，蘸白糖吃。卖粽子的老太太说："爷，端午吃粽子，是纪念屈原——屈大夫投江，老百姓心疼他，往江里扔粽子，让鱼别咬他。"'; }},
  {t:'买一束艾草', hint:'些许铜钱 · 民气+1', fx:C=>{ C.city(0,1); G._mfCodexGet('fw_duanwu'); return '艾草有股子药香。卖艾草的说："爷，端午挂艾草，驱邪避瘟——今年这世道，邪气太重，得多挂几束。"'; }}
 ]},
{id:'pk2_zy_23', zone:['zhengyang'], w:7, know:1, txt:C=>`你在城门口遇到<b>上次那个灾民妇人</b>。她认出了你，扑通跪下："恩公！我男人在城里找到活计了，孩子有饭吃了！"`,
 choices:[
  {t:'扶她起来，问孩子的病好了没', hint:'仁义+2 · 相识度+2', ry:2, fx:C=>{ C.know(2); return '妇人说孩子的病好了，男人在搬运队扛包，"一天能挣三十文"。她从怀里掏出两个煮鸡蛋，非要塞给你："恩公，自家鸡下的，干净。"你收下了——这两个鸡蛋，比什么山珍海味都重。'; }},
  {t:'给她些钱，让她给孩子买点肉', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '妇人死活不肯收："恩公已经救了我们一家，不能再要了！"你硬塞给她，转身就走。身后传来她的哭声——是高兴的哭。'; }}
 ]},
{id:'pk2_zy_24', zone:['zhengyang'], w:6, txt:C=>`一个<b>守城门的兵丁</b>偷偷把一个逃荒的孩子放进城，被把总撞见，要军棍伺候。孩子吓得直哭。`,
 choices:[
  {t:'出面说情', hint:'民心+1 · 军心+1', fx:C=>{ S.people=Math.min(100,(S.people||50)+1); S.army=Math.min(100,(S.army||50)+1); return '你出面周旋：孩子孤苦，兵丁是好心，军棍免了，下不为例。把总掂量了你的气度，给了面子。兵丁背过身去抹眼泪——这一棍没挨，比挨了更让他记一辈子。（民心+1，军心+1）'; }},
  {t:'不管这事', hint:'走吧', fx:C=>{ return '你走开了。身后传来军棍落在肉上的闷响，一下，两下。孩子哭得更厉害了——他不知道为什么，给他开门的人要挨打。'; }}
 ]},
{id:'pk2_zy_25', zone:['zhengyang'], w:7, txt:C=>`一个<b>西域商人</b>牵着骆驼进城，驼背上驮着香料和玉石。守门的兵丁没见过骆驼，围着看稀奇。商人用半生不熟的汉话说："走了八个月，从撒马尔罕来的。"`,
 choices:[
  {t:'帮他跟兵丁沟通', hint:'相识度+1 · 仁义+1', ry:1, fx:C=>{ C.know(1); G._mfCodexGet('rw_hushang'); return '你帮商人办完了进城的手续。商人感激不尽，送你一小包胡椒："这个，在你们大明，比金子贵。"他说一路上死了三峰骆驼、两个伙计——"可只要到了北京，就值了。"'; }},
  {t:'问他路上的见闻', hint:'图鉴【西域商路】', fx:C=>{ G._mfCodexGet('rw_hushang'); return '商人讲了一路：沙漠、雪山、强盗、驿站。"八个月，骆驼死了三峰。"他拍拍骆驼的脖子，"可这条道，我们的祖先走了两千年——只要北京还在，就有人走。"'; }}
 ]},
{id:'pk2_zy_26', zone:['zhengyang'], w:6, txt:C=>`一个<b>老轿夫</b>瘫坐在城根下，说抬不动了。他的轿子破旧不堪，杠子都磨秃了。他说："抬了一辈子人，如今连个抬我的人都没有。"`,
 choices:[
  {t:'给他些钱养老', hint:'些许碎银 · 仁义+2', ry:2, fx:C=>{ return '老轿夫捧着钱，老泪纵横："爷，我抬过阁老、抬过钦差——没人给过我养老钱。"他挣扎着要起来给你磕头，你按住他："坐着吧，该歇歇了。"'; }},
  {t:'问他以后怎么办', hint:'相识度+1', fx:C=>{ C.know(1); return '老轿夫茫然地摇头："不知道。儿子死了，婆娘病了，我这把老骨头，还能抬几天？"他拍拍那顶破轿子，"这顶轿子跟了我四十年——它烂了，我也烂了。"'; }}
 ]},
{id:'pk2_zy_27', zone:['zhengyang'], w:7, txt:C=>`一个<b>卖报的</b>在吆喝："看报看报！朝廷开海禁了，南洋的银子滚滚来！"围观的人议论纷纷，有人信，有人笑他吹牛。`,
 choices:[
  {t:'买一份看看怎么写的', hint:'些许铜钱 · 厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '报上写得天花乱坠：南洋的香料、白银、大船。你知道这是添油加醋——可你也知道，百姓需要这个。日子太苦了，苦到需要一点假的好消息。（厂卫+1）'; }},
  {t:'问他消息哪来的', hint:'相识度+1', fx:C=>{ C.know(1); return '卖报的压低声音："爷，茶楼里的官人说的。"他眨眨眼，"真的假的不要紧，要紧的是有人买——这年头，好消息比粮食还好卖。"'; }}
 ]},
{id:'pk2_zy_28', zone:['zhengyang'], w:6, txt:C=>`一个<b>老和尚</b>在城门口化缘，说是要修一座桥。他说桥塌了三年了，没人管，"桥那边有三个村子，一千多口人，绕路要多走二十里"。`,
 choices:[
  {t:'给他一笔修桥的钱', hint:'内帑−2 · 仁义+2 · 民气+2', ry:2, fx:C=>{ if((S.neichu||0)<2){ return '你问了数目，摸了摸荷包，作罢。'; } S.neichu=+((S.neichu||0)-2).toFixed(1); C.city(0,2); return '老和尚捧着银子，颤巍巍地给你磕头。你扶起他："桥修好了，给桥起个名。"老和尚想了想："就叫「平安桥」——乱世里头，平安就是最大的福气。"'; }},
  {t:'记下这座桥，回头让工部管', hint:'民心+1', fx:C=>{ S.people=Math.min(100,(S.people||50)+1); return '老和尚报了桥的位置和村名。你记下了——朝廷的银子，就该花在这种地方。老和尚合十："阿弥陀佛，施主是活菩萨。"（民心+1）'; }}
 ]},
{id:'pk2_zy_29', zone:['zhengyang'], w:7, txt:C=>`一个<b>老门卒</b>在教新兵认字："守门的不光要有力气，还得识字——告示得念得出来，文书得看得明白。"新兵笨嘴拙舌，一个字认半天。`,
 choices:[
  {t:'夸老门卒教得好', hint:'相识度+1 · 军心+1', fx:C=>{ C.know(1); S.army=Math.min(100,(S.army||50)+1); return '老门卒笑了："爷，当兵的识字，就不容易被人糊弄。"新兵憨憨地笑。你想：大明的兵要是都识字，这天下会不会不一样？（军心+1）'; }},
  {t:'问他为什么这么教', hint:'相识度+1', fx:C=>{ C.know(1); return '老门卒说："我年轻时被文书糊弄过——人家写什么我信什么，差点丢了命。"他拍拍新兵的肩膀，"教会他，就是救他。"'; }}
 ]},
{id:'pk2_zy_30', zone:['zhengyang'], w:8, txt:C=>`傍晚，城门口<b>关门的鼓声</b>响了。进出的人加快了脚步，挑担的、赶车的、步行的，都在抢着最后的时间进城。守门兵丁开始关城门，沉重的门轴吱呀作响。`,
 choices:[
  {t:'站在城门口看关门', hint:'走吧', fx:C=>{ return '你站在城门口看完了关门。城门合拢的一瞬，城里城外成了两个世界——城里的安全了，城外的，就交给天了。你忽然想：这座城，还能关多久？'; }},
  {t:'帮一个赶不上进城的老人说情', hint:'仁义+1 · 民心+1', ry:1, fx:C=>{ S.people=Math.min(100,(S.people||50)+1); return '老人背着包袱跑不动了，眼看城门要关。你跟兵丁说了一声，门留了一条缝。老人进城后，跪在地上给你磕头——你赶紧扶起他："快回家吧，家里等着呢。"（民心+1）'; }}
 ]}
);
})();


/* ---------- 八大胡同（20件，风雅不逾矩） ---------- */
(function(){
const G = window;
const _qk = ()=> (S.year||1627)*10+(S.quarter||1);
const _m  = ()=> G._mf();
const EX = (G.MFU_EXTRA_EVENTS = G.MFU_EXTRA_EVENTS||[]);
EX.push(
{id:'pk2_bd_01', zone:['badahu'], w:8, txt:C=>`一座小院里传出<b>琵琶声</b>，弹的是《十面埋伏》。琴声中透着杀伐之气，弹的人是个女子——门口的清客说，这是当年教坊司的名家，如今清倌人，只陪茶酒清谈。`,
 choices:[
  {t:'进去听一曲', hint:'些许碎银 · 相识度+1', fx:C=>{ C.know(1); G._mfCodexGet('rw_jiaofang'); return '一曲终了，满座无声。女子起身福了一福："献丑了。"她说这曲子弹了二十年，"当年在教坊司，给贵人弹；如今在这儿，给知音弹——知音比贵人少，也比贵人真。"'; }},
  {t:'门口听一会儿就走', hint:'走吧', fx:C=>{ G._mfCodexGet('rw_jiaofang'); return '你在门口听完了一曲。琵琶声里有金戈铁马，也有说不出的悲凉——弹的是楚霸王，叹的是自己。'; }}
 ]},
{id:'pk2_bd_02', zone:['badahu'], w:7, txt:C=>`几个<b>文人</b>在一座楼里办诗会，请来了两位清倌人弹唱助兴。席间有人吟诗轻薄，被一位女子当场顶了回去："爷的诗，不如爷的银子。"满座大笑。`,
 choices:[
  {t:'为那女子喝彩', hint:'相识度+1 · 仁义+1', ry:1, fx:C=>{ C.know(1); return '你抚掌叫好。那女子看你一眼，福了一福。清客们起哄让你也作一首——你推说不才，心里却想：这女子的骨头，比满座的文人都硬。'; }},
  {t:'旁听这场诗会', hint:'相识度+1', fx:C=>{ C.know(1); return '你听了一场诗会。诗好的少，酒好的多；才情少的多，银钱多的更多。散场时那女子送你一句："爷是明白人——明白人难得来这种地方。"'; }}
 ]},
{id:'pk2_bd_03', zone:['badahu'], w:7, txt:C=>`一个<b>老鸨</b>在门口跟人哭诉：她收留的一个孤女病了，高烧三天，请大夫要二两银子。"这孩子是逃难来的，爹娘都死了——我不能眼睁睁看她死啊。"`,
 choices:[
  {t:'出这二两银子', hint:'些许碎银 · 仁义+2', ry:2, fx:C=>{ return '老鸨捧着银子，老泪纵横："爷，我这行当脏，可孩子是无辜的。"她千恩万谢地走了。你站在原地想：这地方的人，也有自己的良心。'; }},
  {t:'问她为什么会收留孤女', hint:'相识度+1', fx:C=>{ C.know(1); return '老鸨叹气："我也是逃难出来的——四十年前，我也是这么个孩子。有人救了我，我活了；没人救她，她就死了。"她擦擦眼泪，"爷，这世道，总要有人做点不是买卖的事。"'; }}
 ]},
{id:'pk2_bd_04', zone:['badahu'], w:6, txt:C=>`一个<b>戏班子</b>在堂会上唱《牡丹亭》，唱到"原来姹紫嫣红开遍"，台下的女客们都听哭了。`,
 choices:[
  {t:'听完这一折', hint:'图鉴【牡丹亭】', fx:C=>{ G._mfCodexGet('rw_mudanting'); return '你听完了整折《游园》。杜丽娘为情而死、为情而生——台下的女子们哭的不是戏，是自己。你忽然明白为什么这出戏屡禁不止：禁得住戏台，禁不住人心。'; }},
  {t:'问班主这戏还敢唱吗', hint:'相识度+1', fx:C=>{ C.know(1); G._mfCodexGet('rw_mudanting'); return '班主压低声音："官府禁过——说诲淫。可越禁越多人听。"他苦笑，"爷，汤显祖写的是情，不是淫。可官府分不清，咱们也说不清。"'; }}
 ]},
{id:'pk2_bd_05', zone:['badahu'], w:7, txt:C=>`一个<b>过气的名妓</b>坐在窗前梳头，对着镜子看了很久。她年轻时名动京师，如今门可罗雀。丫鬟说，她还留着当年的诗扇，每天都擦一遍。`,
 choices:[
  {t:'登门拜访，请她讲讲当年', hint:'些许碎银 · 相识度+1', fx:C=>{ C.know(1); return '她请你喝了盏茶，讲当年的盛况：王孙公子排队送诗扇，她一开口，满堂都静。"如今老了，没人来了。"她摸着诗扇，"爷，红颜这个东西，是最不禁花的。"'; }},
  {t:'远远看一眼就走', hint:'走吧', fx:C=>{ return '你远远看了一眼就走了。美人迟暮，比英雄末路更惨——英雄好歹留过名字，美人只留下一把诗扇。'; }}
 ]},
{id:'pk2_bd_06', zone:['badahu'], w:6, txt:C=>`一个<b>小丫鬟</b>跑出来买胭脂，钱不够，被伙计奚落。她涨红了脸，把胭脂放回去，低着头往回走。`,
 choices:[
  {t:'替她付了钱', hint:'些许铜钱 · 仁义+1', ry:1, fx:C=>{ return '小丫鬟捧着胭脂，不敢相信。你说："姑娘家，爱美是天性。"她眼睛一亮，随即又暗下去："爷，我不是姑娘——我是伺候人的。"她抱着胭脂跑了，背影很轻，像一片羽毛。'; }},
  {t:'问伙计为什么这么刻薄', hint:'相识度+1', fx:C=>{ C.know(1); return '伙计不以为然："爷，这条街上，没钱就是没脸——我是给她上一课。"你摇摇头。谁都需要被上一课，只是上课的人，从来不是伙计。'; }}
 ]},
{id:'pk2_bd_07', zone:['badahu'], w:7, cond:()=>(S.partyHeat||0)>=50, txt:C=>`一座楼里<b>高朋满座</b>，隐约传出议论朝政的声音。门口的仆役警惕地打量每一个路人——这种地方，是打听消息最好的去处，也是最危险的去处。`,
 choices:[
  {t:'想法子混进去', hint:'厂卫+3 · 或有收获', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+3); return '你扮作清客混了进去。席间的议论让你心头一凛：某某要倒台、某某要起复、某某在走谁的门路——这里的话，比朝堂上的还真。你默默记下了几个名字。（厂卫+3）'; }},
  {t:'记下这座楼的位置', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '你没进去，但记下了楼名和门口的仆役。这种地方，是官场的水底——水面上的波澜，都是水底搅起来的。（厂卫+1）'; }},
  {t:'绕着走', hint:'走吧', fx:C=>{ return '你绕道走了。这种地方的消息值钱，但这种地方的麻烦更要命——你今天没带够人手。'; }}
 ]},
{id:'pk2_bd_08', zone:['badahu'], w:6, txt:C=>`一个<b>老琴师</b>在教一个小姑娘弹琴。小姑娘学得很苦，手指都磨破了。老琴师说："学琴苦，可不学琴，更苦——你会弹琴，好歹是个手艺人；不会弹琴，你就只是个货物。"`,
 choices:[
  {t:'给小姑娘买一盒护手霜', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '小姑娘捧着药膏，怯生生地道谢。老琴师代她说："这孩子有灵性——可惜了，生错了地方。"你说："生在哪里不重要，重要的是琴弹得好。"老琴师怔了怔，重重点头。'; }},
  {t:'问老琴师这话怎么讲', hint:'相识度+1', fx:C=>{ C.know(1); return '老琴师说："这条街上的女孩子，两条路：一条是弹一辈子琴，老了当教习；一条是……"他没说下去，"爷，能走第一条路的，都是祖坟冒青烟。"'; }}
 ]},
{id:'pk2_bd_09', zone:['badahu'], w:7, txt:C=>`一个<b>落第的才子</b>在这儿喝得烂醉，抱着栏杆哭："我文章天下第一，为什么考不上？为什么？！"旁边的清倌人默默给他斟茶，也不劝。`,
 choices:[
  {t:'劝他几句', hint:'相识度+1 · 仁义+1', ry:1, fx:C=>{ C.know(1); return '才子醉眼朦胧地看着你："爷，你说，是我不够好吗？"你说："是这天下的考场，配不上好文章。"才子愣住了，随即嚎啕大哭——他等这句话，等了十年。'; }},
  {t:'让他喝，喝醉了睡一觉', hint:'走吧', fx:C=>{ return '你没劝他。清倌人轻声说："爷是明白人——劝不得的，让他哭出来就好了。"她继续斟茶，动作很轻，像怕惊醒了什么。'; }}
 ]},
{id:'pk2_bd_10', zone:['badahu'], w:6, know:1, txt:C=>`一座楼的妈妈认出了你，热情地招呼："五爷来了！我们家新来了个弹唱的，苏州人，嗓子是一绝——您来捧个场？"`,
 choices:[
  {t:'进去捧场', hint:'些许碎银 · 相识度+2', fx:C=>{ C.know(2); return '苏州姑娘唱了一支《好姐姐》，吴侬软语，婉转动人。唱完了她福身道谢，说话也是软软的苏州腔。你想：这嗓子若在太平年月，该在画舫上唱，不该在这儿。'; }},
  {t:'婉拒，改日再来', hint:'相识度+1', fx:C=>{ C.know(1); return '妈妈也不恼，笑着送你到门口："五爷忙，改天来——姑娘的嗓子等着您呢。"你走在胡同里，心想：这地方的生意经，念得比谁都熟。'; }}
 ]},
{id:'pk2_bd_11', zone:['badahu'], w:7, txt:C=>`一个<b>老太监</b>在这儿包了个小院养病。他年轻时是宫里的红人，如今病歪歪地躺着，只有一个干儿子伺候。`,
 choices:[
  {t:'进去探望一下', hint:'些许碎银 · 或闻宫中旧事', fx:C=>{ C.know(1); return '老太监拉着你说了一下午宫里的事：哪年的大案、哪位爷的脾气、哪个宫的秘密。他说："爷，我在宫里三十年，什么没见过？如今躺在这儿，才明白——宫里的风光是假的，这病是真的。"'; }},
  {t:'让仆役送些补品过去', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '仆役回来说，老太监收了补品，哭了半天。他说了一句话让仆役带给你："宫外的人还记着我，宫里的早忘了。"'; }}
 ]},
{id:'pk2_bd_12', zone:['badahu'], w:6, txt:C=>`一个<b>卖花的老太太</b>挎着篮子在胡同里走，花儿都是自家种的，茉莉、珠兰、栀子，香得很。`,
 choices:[
  {t:'买几枝花', hint:'些许铜钱 · 仁义+1 · 民气+1', ry:1, fx:C=>{ C.city(0,1); return '老太太用细铁丝把花串成串，递给你："爷，这花儿香，戴在襟上，一天都是香的。"你买了一串茉莉，别在襟上——胡同里的脂粉香太重，这串茉莉倒是清爽。'; }},
  {t:'问她为什么在这儿卖花', hint:'相识度+1', fx:C=>{ C.know(1); return '老太太笑："这儿的姑娘太太们爱花——她们的日子苦，闻点香的，心里能好受些。"她顿了顿，"爷，我卖的不是花，是香。"'; }}
 ]},
{id:'pk2_bd_13', zone:['badahu'], w:7, txt:C=>`一个<b>武人打扮的汉子</b>在楼前跟人吵架，说是来看望一个故人，被妈妈拦着不让进。汉子急了："我跟她是同乡！我就是来看看她！"`,
 choices:[
  {t:'帮他通融', hint:'些许碎银 · 仁义+1 · 相识度+1', ry:1, fx:C=>{ C.know(1); return '你出面说合，妈妈放行了。汉子进去半个时辰就出来了，眼睛红红的。他对你说："谢爷——她还好，就是瘦了点。"他没说那个她是谁，你也没问。'; }},
  {t:'劝他算了', hint:'相识度+1', fx:C=>{ C.know(1); return '汉子叹了口气，转身走了。走出几步又回头看了一眼那座楼——楼里有人在唱小曲，唱的是《盼情郎》。'; }}
 ]},
{id:'pk2_bd_14', zone:['badahu'], w:6, txt:C=>`一个<b>老清客</b>在跟人讲掌故：这条胡同当年出过多少名人，某某尚书在这儿作过诗，某某才子在这儿写过传奇。`,
 choices:[
  {t:'听他讲完', hint:'图鉴【胡同旧闻】', fx:C=>{ G._mfCodexGet('rw_hutong'); C.know(1); return '老清客讲得眉飞色舞：当年的胡同何等风雅，诗词唱和、书画往来。"如今嘛——"他叹口气，"风雅没了，就剩银子了。"'; }},
  {t:'问他当年什么样', hint:'相识度+1', fx:C=>{ C.know(1); G._mfCodexGet('rw_hutong'); return '老清客眯着眼回忆："当年啊，这条街上的姑娘，琴棋书画样样拿得出手；来的客人，也是有头有脸的文人。如今——"他摇摇头，"如今只看银子厚不厚。"'; }}
 ]},
{id:'pk2_bd_15', zone:['badahu'], w:7, txt:C=>`一个<b>小厮</b>蹲在墙角哭。他说他是楼里跑腿的，今天打碎了一个茶碗，妈妈要扣他三个月工钱。"我娘病了，就指着这点钱抓药……"`,
 choices:[
  {t:'替他赔了茶碗钱', hint:'些许铜钱 · 仁义+2', ry:2, fx:C=>{ return '小厮捧着钱，扑通跪下："爷是菩萨！"你扶起他："以后做事小心些。"他用力点头，眼泪鼻涕糊了一脸——还是个半大孩子。'; }},
  {t:'教他怎么跟妈妈求情', hint:'相识度+1 · 仁义+1', ry:1, fx:C=>{ C.know(1); return '你教他：先认错、再表忠心、最后提娘的病情，"哭要哭得真，话要说到位"。小厮如获至宝，擦干眼泪进去了——但愿他学得会。'; }}
 ]},
{id:'pk2_bd_16', zone:['badahu'], w:6, know:2, txt:C=>`你常来的那座楼，今晚<b>格外热闹</b>。妈妈神秘兮兮地说：来了一位贵客，包了整个二楼，随从都是带刀的。"五爷，您今天……要不要换个地方？"`,
 choices:[
  {t:'记下这座楼和日子', hint:'厂卫+2', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '你不动声色地走了。能包下整座楼的"贵客"，随从带刀——这个排场，不是富商就是权贵。你把日子记下了，回头叫厂卫查一查：这条街上，什么样的贵客都有。（厂卫+2）'; }},
  {t:'换个地方就是', hint:'走吧', fx:C=>{ return '你转身走了。这条街上，不该问的别问，不该看的别看——你能在这儿平平安安逛这么久，靠的就是这个。'; }}
 ]},
{id:'pk2_bd_17', zone:['badahu'], w:6, txt:C=>`一个<b>老嬷嬷</b>在教一群女孩子规矩：走路怎么走、斟茶怎么斟、说话怎么说。女孩子们学得很苦，一个动作要练一百遍。`,
 choices:[
  {t:'看了一会儿就走了', hint:'走吧', fx:C=>{ return '你看了一会儿就走了。女孩子们的眼神麻木，像一群被驯养的小鸟。你想：这条街上的女子，从踏进这道门开始，就不属于自己了吧。'; }},
  {t:'问嬷嬷为什么这么严', hint:'相识度+1', fx:C=>{ C.know(1); return '嬷嬷面无表情："不严，她们出去就是死。"她顿了顿，声音低了下去，"我也是这么过来的——这行里，只有两条路：学会规矩，或者被规矩吃了。"'; }}
 ]},
{id:'pk2_bd_18', zone:['badahu'], w:7, txt:C=>`一个<b>中年妇人</b>在胡同口张望，怀里抱着个包袱。她说她女儿在这儿当丫鬟，三年没见了，今天想来看看，又怕进不去。`,
 choices:[
  {t:'带她进去', hint:'仁义+2 · 相识度+1', ry:2, fx:C=>{ C.know(1); return '你带她进了楼。母女相见，抱头痛哭。女儿瘦了，娘老了。妇人从包袱里掏出一件棉袄，一针一线缝的："娘给你做的，过冬穿。"你退出来，轻轻带上了门。'; }},
  {t:'给她些钱，让她回去', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '妇人不肯收："我不是要饭的，我就是想看看闺女。"你劝她：这地方进去容易出来难，不如托人带个信。她想了想，含泪点了点头。'; }}
 ]},
{id:'pk2_bd_19', zone:['badahu'], w:6, txt:C=>`一个<b>老乐工</b>在修一把琵琶。他说这琵琶跟了他五十年，"木料裂了三次，弦换了无数根——可它还是它，我还是我"。`,
 choices:[
  {t:'听他弹一曲', hint:'些许碎银 · 相识度+1', fx:C=>{ C.know(1); return '老乐工调了弦，弹了一曲《夕阳箫鼓》。曲子老了，人也老了，可曲子里的江水还在流、月亮还在升。弹完了他说："爷，琵琶跟人一样——老了不怕，怕的是没人心疼。"'; }},
  {t:'问他这琵琶的来历', hint:'相识度+1', fx:C=>{ C.know(1); return '老乐工说这是他师父传下来的，师父的师父是给宫里演过的。"传到我这儿，第五代了。"他摸着琵琶，像摸着一个老朋友，"我死了，它就传给徒弟——只要有人弹，它就活着。"'; }}
 ]},
{id:'pk2_bd_20', zone:['badahu'], w:7, know:2, txt:C=>`一个相熟的<b>清倌人</b>叫住你："五爷，我有件事求您——我有个妹妹在乡下，我想把她接来学琴，可我没有门路，也没有钱。"`,
 choices:[
  {t:'帮她把妹妹接来', hint:'内帑−2 · 仁义+2 · 结一善缘', ry:2, fx:C=>{ if((S.neichu||0)<2){ return '你问了数目，摸了摸荷包，只能作罢。'; } S.neichu=+((S.neichu||0)-2).toFixed(1); C.know(2); C.npc('qingguan','清倌人'); C.chain('qingguan','sister',6); return '你应承下来，给了她一笔盘缠和一封书信。清倌人捧着东西，眼圈红了："五爷，这条街上的人都说您是好人——我以前不信，今天信了。"（或有后文）'; }},
  {t:'劝她慎重：这地方不是好去处', hint:'仁义+1', ry:1, fx:C=>{ return '清倌人苦笑："我知道这地方不好——可乡下更没活路。让她来学琴，好歹是门手艺，将来能自己挣饭吃。"你沉默了。她比你更懂这地方，也比你有资格做决定。'; }}
 ]}
);
})();


/* ---------- 顺天府（22件） ---------- */
(function(){
const G = window;
const _qk = ()=> (S.year||1627)*10+(S.quarter||1);
const _m  = ()=> G._mf();
const EX = (G.MFU_EXTRA_EVENTS = G.MFU_EXTRA_EVENTS||[]);
EX.push(
{id:'pk2_sf_01', zone:['shuntian'], w:8, txt:C=>`顺天府门口，一个<b>老妇人跪地喊冤</b>，怀里抱着一摞状纸。衙役要撵她，她就磕头，额头都磕出血了。围观的人摇头："告了三年了，没用。"`,
 choices:[
  {t:'停下来，看她的状纸', hint:'或是冤案', next:'sf01b', fx:C=>{ return '你接过状纸看了一遍——字字血泪。你问她："老太太，怎么回事？"'; }},
  {t:'衙门的事，管不了', hint:'走吧', fx:C=>{ return '你走开了。身后传来老妇人的哭声，一声一声，像钝刀子割肉。你说服自己：天下的冤案多了，管不过来——可这句话，说服不了你的心。'; }}
 ],
 nodes:{ start:{ txt:C=>`顺天府门口，一个<b>老妇人跪地喊冤</b>，怀里抱着一摞状纸。衙役要撵她，她就磕头，额头都磕出血了。围观的人摇头："告了三年了，没用。"`,
   choices:[
    {t:'停下来，看她的状纸', hint:'或是冤案', next:'sf01b', fx:C=>{ return '你接过状纸看了一遍——字字血泪。你问她："老太太，怎么回事？"'; }},
    {t:'衙门的事，管不了', hint:'走吧', fx:C=>{ return '你走开了。身后传来老妇人的哭声，一声一声，像钝刀子割肉。你说服自己：天下的冤案多了，管不过来——可这句话，说服不了你的心。'; }}
   ]},
  sf01b:{ txt:C=>`老妇人哭诉：她儿子被富家子打死，官府收了银子，反判她儿子"自行失足"。她告了三年，从县里告到府里，状纸摞了一尺高，"没有人理我"。`,
   choices:[
    {t:'收下状纸，说会帮她递上去', hint:'仁义+2 · 民心+2 · 或有后文', ry:2, fx:C=>{ S.people=Math.min(100,(S.people||50)+2); C.chain('yuanan','furen',5); C.npc('laofuren','喊冤的老妇人'); return '老妇人捧着你的手直哭："青天大老爷……"你不是青天，你只是"朱五爷"——可这张状纸，你接下了。回宫之后，这个案子会有人重新查的。（民心+2）'; }},
    {t:'劝她回去：这样告没用的', hint:'仁义+1', ry:1, fx:C=>{ return '老妇人摇头："爷，我不回去。我儿子死得冤，我活着一天，就告一天——告到我死。"她的眼神让你不敢看。你留下些钱，她没收。'; }}
   ]}
 }},
{id:'pk2_sf_02', zone:['shuntian'], w:7, txt:C=>`一个<b>讼棍</b>在衙门门口揽生意："写状子，包打赢！不赢不要钱！"一个老实巴交的农夫正在被他忽悠，掏出了全部积蓄。`,
 choices:[
  {t:'提醒农夫：讼棍的话不能全信', hint:'仁义+1 · 相识度+1', ry:1, fx:C=>{ C.know(1); return '农夫犹豫了。讼棍急了："你谁啊？搅我的生意！"你说："我是路过的。"你把农夫拉到一边，告诉他打官司的门道和风险。农夫千恩万谢，把钱揣回去了。讼棍在背后骂了你三天。'; }},
  {t:'看讼棍怎么忽悠', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '你听讼棍忽悠：哪个衙门有关系、哪个老爷能打点、哪个案子"包赢"。句句都是坑，句句都有人信——打官司的人，都是逼到绝路的人。（厂卫+1）'; }}
 ]},
{id:'pk2_sf_03', zone:['shuntian'], w:7, txt:C=>`一个<b>老捕快</b>蹲在台阶上啃干粮，愁眉不展。他说上头限期破案，"三天破不了，打板子——可贼是外地的，早就跑没影了"。`,
 choices:[
  {t:'请他喝碗茶，听他倒苦水', hint:'些许铜钱 · 相识度+1', fx:C=>{ C.know(1); return '老捕快说干了三十年捕快，破过命案，抓过大盗，如今最怕的是"限期破案"四个字。"爷，案子是人破的，不是板子破的——可上头不懂。"'; }},
  {t:'问他这案子有什么线索', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '老捕快说了线索：贼的手法、销赃的路子、可能的窝子。你默默记下——这些底层的门道，比刑部的文书有用。（厂卫+1）'; }}
 ]},
{id:'pk2_sf_04', zone:['shuntian'], w:6, txt:C=>`一个<b>书吏</b>在跟人吹嘘：他管着户籍黄册，"谁家添了丁、谁家死了人、谁家有田有地，都在我这本册子上——想改？好说，拿钱来"。`,
 choices:[
  {t:'记下这个书吏的名姓', hint:'厂卫+2', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '你把他的名姓、衙门、管的事都记下了。黄册是国之根本——根本烂了，账就烂了；账烂了，税就烂了。这个书吏，该查。（厂卫+2）'; }},
  {t:'不动声色', hint:'走吧', fx:C=>{ return '你装作没听见。这样的书吏，哪个衙门都有——杀一个容易，杀不完。制度烂了，人就烂了。'; }}
 ]},
{id:'pk2_sf_05', zone:['shuntian'], w:7, txt:C=>`一个<b>仵作</b>在验尸房门口抽烟，脸色凝重。他说刚验完一具尸体，"明面上是病死，其实是被毒死的——可我不敢写，主家是豪绅"。`,
 choices:[
  {t:'"你敢写真话，我给你做主。"', hint:'厂卫+2 · 民心+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); S.people=Math.min(100,(S.people||50)+1); return '仵作盯着你看："爷，您是谁？"你说："我是能给你做主的人。"仵作沉默了很久，掐灭了烟："好，我信爷一次——我写真话。"（厂卫+2，民心+1）'; }},
  {t:'劝他自保', hint:'相识度+1', fx:C=>{ C.know(1); return '仵作苦笑："自保？我写假的，对不起死人；写真的，对不起活人——我上有老下有小，死不起。"他拍拍验尸房的门，"这里面躺着的，比我干净。"'; }}
 ]},
{id:'pk2_sf_06', zone:['shuntian'], w:7, txt:C=>`一个<b>狱卒</b>在跟人诉苦：牢里关的人太多了，"一个人一天两碗稀粥，还吃不饱——上头拨的粮，一半进了老爷们的口袋"。`,
 choices:[
  {t:'记下这事', hint:'厂卫+2', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '你问清了粮的数目、经手的人、进的口袋。狱卒说得详细——他不怕说，他怕的是说了也没用。你告诉他："会有用的。"（厂卫+2）'; }},
  {t:'给狱卒些钱，让他给犯人加顿粥', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '狱卒捧着钱，愣住了："爷，您这是……"你说："牢里的人也是人。"狱卒的眼圈红了，重重点头："爷，就冲您这句话，这顿粥，我一定让他们喝上。"'; }}
 ]},
{id:'pk2_sf_07', zone:['shuntian'], w:6, txt:C=>`一个<b>老府役</b>在打扫衙门前的石狮子，一边擦一边念叨："狮子啊狮子，你镇着这座衙门五十年了——里面的官换了几十个，就你不换。"`,
 choices:[
  {t:'跟他聊这座衙门', hint:'相识度+1', fx:C=>{ C.know(1); return '老府役说他在衙门五十年，"什么样的老爷都见过——好的、坏的、贪的、廉的。最清廉的那位老爷，走的时候行李只有一个箱子；最贪的那位，走的时候雇了三十辆车。"'; }},
  {t:'问他最佩服哪位老爷', hint:'相识度+1', fx:C=>{ C.know(1); return '老府役想也不想："海刚峰海老爷。"他压低声音，"那位老爷走的时候，百姓拦着轿子哭。我活了六十年，就见过那一回——爷，老百姓的记性，比石头还好。"'; }}
 ]},
{id:'pk2_sf_08', zone:['shuntian'], w:7, cond:()=>(S.year||1628)>=1630, txt:C=>`顺天府门口贴出<b>告示</b>：招募乡勇，防备流寇。围观的人议论纷纷，有人说"朝廷终于想起来保京城了"，有人说"招乡勇？钱从哪儿来？"`,
 choices:[
  {t:'看百姓的议论', hint:'民心+1', fx:C=>{ S.people=Math.min(100,(S.people||50)+1); return '议论声里，一个老兵说："乡勇顶什么用？没粮没饷，就是一群拿锄头的。"另一个说："好歹是个指望——总比等死强。"你站在人群里，听着这些大实话。（民心+1）'; }},
  {t:'问招募的章程', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '告示写得含糊：粮饷自筹、器械自备、官府不管。你心头一沉——这样的乡勇，招募来的是壮丁，逼走的是民心。（厂卫+1）'; }}
 ]},
{id:'pk2_sf_09', zone:['shuntian'], w:6, txt:C=>`一个<b>打官司赢了的老农</b>从衙门里出来，跪在门口磕了三个头，嚎啕大哭。围观的人说：这官司他打了五年，家都败光了，今天终于赢了。`,
 choices:[
  {t:'扶他起来', hint:'仁义+1 · 民心+1', ry:1, fx:C=>{ S.people=Math.min(100,(S.people||50)+1); return '老农拉着你的手哭："爷，五年了！我卖了田、卖了房、卖了老婆的首饰——就为讨一个公道。今天讨着了，可我也什么都没了。"你无言以对。公道讨回来了，代价是一辈子。（民心+1）'; }},
  {t:'问他赢的是什么官司', hint:'相识度+1', fx:C=>{ C.know(1); return '老农说豪绅占了他三亩祖田，他告了五年。"赢了？赢是赢了——三亩田要回来了，可我花了二十亩田的钱。爷，您说，这算赢吗？"'; }}
 ]},
{id:'pk2_sf_10', zone:['shuntian'], w:7, txt:C=>`一个<b>老刑名师爷</b>在茶馆里教人写状子。他说："状子这个东西，七分事实三分文章——事实要硬，文章要狠，狠到老爷不看都不行。"`,
 choices:[
  {t:'请他写一张状子', hint:'些许碎银 · 相识度+1', fx:C=>{ C.know(1); return '师爷问了案情，提笔就写。状子写得果然好：事实清楚，条理分明，句句戳心。你看着状子想：这样的笔，用好了是老百姓的刀，用坏了是官府的刀。'; }},
  {t:'问他写过最难的状子', hint:'相识度+1', fx:C=>{ C.know(1); return '师爷想了想："一个寡妇告豪绅霸产——我改了七遍，每一遍都掉眼泪。最后打赢了，寡妇把房子卖了谢我，我没收。"他叹口气，"爷，打官司这个东西，赢了也是输。"'; }}
 ]},
{id:'pk2_sf_11', zone:['shuntian'], w:6, txt:C=>`一个<b>老书办</b>在翻档案，翻得满头大汗。他说要查一份二十年前的旧档，"找到了，能救一条人命；找不到，那人就得死"。`,
 choices:[
  {t:'帮他找', hint:'仁义+1 · 相识度+1', ry:1, fx:C=>{ C.know(1); return '你帮着翻了一下午。档案堆了半间屋子，灰尘呛人。终于在一个角落里找到了——老书办捧着那张发黄的纸，手直抖："找到了……找到了……一条命，保住了。"'; }},
  {t:'问他什么案子', hint:'相识度+1', fx:C=>{ C.know(1); return '老书办说：二十年前的一桩地界案，如今翻出来复审——当年判错了，可错案的证据在旧档里，找不到就翻不了案。"爷，档案这个东西，平时没人管，关键时候，能救命。"'; }}
 ]},
{id:'pk2_sf_12', zone:['shuntian'], w:7, txt:C=>`一个<b>外县来告状的汉子</b>蹲在衙门口啃干粮。他说他从大名府走了十天来的，"县里告不赢，府里告不赢——我就不信，天子脚下也没有说理的地方"。`,
 choices:[
  {t:'请他吃顿饭，听他的案子', hint:'些许碎银 · 仁义+1 · 民心+1', ry:1, fx:C=>{ S.people=Math.min(100,(S.people||50)+1); return '汉子边吃边说，说到激动处直拍大腿。案子不复杂：水利纠纷，豪强截水。可他说了一句话让你记住了："爷，庄稼没水就死，人没理也活不下去——都是一个道理。"（民心+1）'; }},
  {t:'指点他告状的程序', hint:'相识度+1', fx:C=>{ C.know(1); return '你告诉他：先递状子到哪儿、找哪个衙门、怎么走程序。汉子听得直点头，末了问："爷，您是衙门里的人吧？"你说："不是，我就是个爱管闲事的。"'; }}
 ]},
{id:'pk2_sf_13', zone:['shuntian'], w:6, txt:C=>`一个<b>老衙役</b>在跟人吹嘘他当年抓过的大盗："那贼一身功夫，十几个人近不了身——我假装卖粥的，蹲了三天三夜，趁他喝粥的时候下了蒙汗药。"`,
 choices:[
  {t:'听完这个故事', hint:'相识度+1', fx:C=>{ C.know(1); return '老衙役讲得眉飞色舞："抓贼这个东西，七分耐心三分本事——急不得。"他拍拍腰间的铁尺，"爷，我抓了三十年贼，从没失过手——靠的不是功夫，是蹲得住。"'; }},
  {t:'问他最危险的案子', hint:'相识度+1', fx:C=>{ C.know(1); return '老衙役想了想："抓一个越狱的死囚。那人武功比我高，刀比我快——可他有个老娘，我蹲在他老娘家门口，他自己来了。"他叹口气，"再狠的贼，也有软肋。"'; }}
 ]},
{id:'pk2_sf_14', zone:['shuntian'], w:7, txt:C=>`一个<b>被告成贼的农夫</b>在衙门口喊冤：他捡了一头走丢的牛，官府说他偷的，要打板子。"爷，我要是偷的，我能牵着牛满大街走吗？！"`,
 choices:[
  {t:'替他说句公道话', hint:'民心+1 · 仁义+1', ry:1, fx:C=>{ S.people=Math.min(100,(S.people||50)+1); return '你出面说了几句：捡的和偷的，痕迹不一样；偷的藏还来不及，哪有满大街牵的？书吏听了进去，案子发回重查。农夫给你磕头，你说："谢我干什么？谢你自己没做亏心事。"（民心+1）'; }},
  {t:'劝他花钱消灾', hint:'走吧', fx:C=>{ return '你劝他：花钱打点一下，大事化小。农夫瞪着你："爷，我没偷！为什么要花钱？"你答不上来——是啊，没偷的人，为什么要花钱？'; }}
 ]},
{id:'pk2_sf_15', zone:['shuntian'], w:6, txt:C=>`一个<b>老狱卒</b>在给牢里的犯人送水。他说牢里关的人，"十个里头有八个是穷人——富人犯了事，花点钱就出来了；穷人犯了事，只能烂在里面"。`,
 choices:[
  {t:'问他牢里的情形', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '老狱卒说：牢里夏天臭、冬天冷，病死的人比砍头的多。"爷，我干这行三十年，送走过多少犯人？记不清了。就记得一件事：穷犯人的家里人来看，带的都是窝头；富犯人的家人来，带的都是银子。"（厂卫+1）'; }},
  {t:'给狱卒些钱，让他给犯人加点水', hint:'些许铜钱 · 仁义+1', ry:1, fx:C=>{ return '老狱卒收了钱，叹口气："爷是好人——可这牢里的苦，不是一桶水能解的。"他拎着水桶进去了，背影佝偻。'; }}
 ]},
{id:'pk2_sf_16', zone:['shuntian'], w:7, know:1, txt:C=>`顺天府的<b>府丞老爷</b>微服出来查访，跟你撞了个正着。他盯着你看："这位……面善啊。在哪儿见过？"`,
 choices:[
  {t:'拱手一笑："小人做小买卖的，老爷认错人了。"', hint:'相识度+1 · 或化险为夷', fx:C=>{ if(Math.random()<0.7){ C.know(1); return '府丞狐疑地打量你半晌，摆摆手走了。你后背出了一层冷汗——常在河边走，哪能不湿鞋？往后逛顺天府，得加倍小心。'; } const m=_m(); m.know=Math.max(0,(m.know||0)-2); return '府丞盯着你看了很久，忽然一拍脑门："想不起来……罢了。"他走了，但你分明看见他回头又看了一眼——这位老爷起了疑心，你"朱五爷"的皮，往后要更小心地披着。（相识度−2）'; }},
  {t:'镇定自若，报个假名', hint:'化险为夷', fx:C=>{ C.know(1); return '你拱手报名："小人姓王，做茶叶生意的。"府丞点点头走了。你松了口气——微服逛衙门，被官认出来，那就是欺君之罪，罪上加罪。'; }}
 ]},
{id:'pk2_sf_17', zone:['shuntian'], w:6, txt:C=>`一个<b>老人在衙门口上吊自杀</b>，被救下来了。他说他告了十年状，家破人亡，"今天是我儿子十周年祭日——我实在撑不下去了"。`,
 choices:[
  {t:'出钱安顿他，劝他活着', hint:'些许碎银 · 仁义+2', ry:2, fx:C=>{ return '老人抱着你的腿哭："爷，让我死吧——活着还有什么意思？"你说："你死了，你儿子的冤就永远没人管了。"老人怔住了，半晌，嚎啕大哭。你给他安顿了住处，他答应你：活着，告到底。'; }},
  {t:'劝围观的人救救他', hint:'民心+1 · 仁义+1', ry:1, fx:C=>{ S.people=Math.min(100,(S.people||50)+1); return '你招呼围观的人搭把手。有人送水，有人送吃的，有人帮忙找住处。老人哭得更厉害了——不是为了冤，是为了这世上还有人管他。（民心+1）'; }}
 ]},
{id:'pk2_sf_18', zone:['shuntian'], w:7, txt:C=>`一个<b>老刑名师爷</b>在感叹："我在衙门四十年，见过最可怕的不是大盗，是<b>冤案</b>——大盗杀人，冤案杀心。杀一个好人，一百个坏人就有了借口。"`,
 choices:[
  {t:'问他见过最冤的案子', hint:'相识度+1', fx:C=>{ C.know(1); return '师爷说了一个案子：一个老实人被冤成杀人犯，证据是假的，证人是买的，老爷是收的。"那人被斩的那天，我去看了——他从头到尾没喊冤，就看着天。"师爷的声音抖了，"爷，那天之后，我一个月没睡好。"'; }},
  {t:'问他怎么办', hint:'相识度+1', fx:C=>{ C.know(1); return '师爷苦笑："怎么办？多查、多问、多较真——可老爷们图省事，谁较真？"他顿了顿，"爷，要是天下的老爷都像你这么问，冤案能少一半。"'; }}
 ]},
{id:'pk2_sf_19', zone:['shuntian'], w:6, txt:C=>`一个<b>老仵作</b>在教徒弟验尸："验尸这个东西，七分眼力三分胆——死人不会说话，可死人身上的每一处伤，都是话。"`,
 choices:[
  {t:'听他讲验尸的学问', hint:'图鉴【洗冤录】', fx:C=>{ G._mfCodexGet('rw_xiyuan'); return '老仵作讲得详细：怎么看勒痕、怎么验毒、怎么分辨生前伤和死后伤。"我师父传给我一本书——《洗冤集录》，宋慈写的。爷，验尸不是跟死人打交道，是替死人说话。"'; }},
  {t:'问他怕不怕', hint:'相识度+1', fx:C=>{ C.know(1); G._mfCodexGet('rw_xiyuan'); return '老仵作笑："怕什么？死人比活人干净——死人不会说谎。"他拍拍徒弟的肩膀，"这行不好干，可总得有人干——没人替死人说话，活人就更没处说理了。"'; }}
 ]},
{id:'pk2_sf_20', zone:['shuntian'], w:7, txt:C=>`一个<b>被革职的书吏</b>在衙门口徘徊。他说他被革是因为不肯篡改账目，"老爷让我改，我不改——我就被革了。改了的人，如今还在里面坐着"。`,
 choices:[
  {t:'记下他的名姓', hint:'厂卫+1 · 或得可用之人', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); C.npc('shuli','被革的书吏'); return '书吏报了名姓，苦笑："爷，我这辈子就输在太较真——可我不后悔。账是假的，总有一天要露馅；人是真的，总有一天能抬头。"你把他的名字记下了——这样的人，朝廷缺。（厂卫+1）'; }},
  {t:'劝他看开些', hint:'仁义+1', ry:1, fx:C=>{ return '书吏摇头："看不开。我有手艺、有本事、有良心——就因为不肯做假账，一家老小没饭吃。"他看着衙门的大门，"爷，这世道，好人没活路。"'; }}
 ]},
{id:'pk2_sf_21', zone:['shuntian'], w:6, cond:()=>(S.partyHeat||0)>=60, txt:C=>`顺天府门口，<b>两拨人</b>在吵架：一拨说是东林的人被冤了，一拨说是阉党的人活该。吵着吵着动了手，衙役出来弹压，两边都被轰散了。`,
 choices:[
  {t:'问衙役怎么回事', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '衙役说：一个案子，两边都说对方是"党人"，都要求严办对方。"老爷头疼死了——现在办案，先得看清是哪边的人，再看是什么罪。爷，这案子还怎么办？"（厂卫+1）'; }},
  {t:'摇头走开', hint:'走吧', fx:C=>{ return '你走开了。党争的火烧到了顺天府——办案不看罪，看站队。这样的衙门，还怎么替老百姓做主？'; }}
 ]},
{id:'pk2_sf_22', zone:['shuntian'], w:7, know:2, txt:C=>`一个<b>老妇人</b>认出你来了："您是……上次帮我递状子的那位爷！"她扑通跪下："爷，案子重新查了！我儿子的冤，有望昭雪了！"`,
 choices:[
  {t:'扶她起来，问她近况', hint:'仁义+2 · 民心+2 · 相识度+2', ry:2, fx:C=>{ C.know(2); S.people=Math.min(100,(S.people||50)+2); return '老妇人拉着你的手不放："爷，青天大老爷……不，您比青天大老爷还管用！"她非要请你到家里吃饭，你婉拒了。走出很远，她还站在原地，朝你的方向磕头。（民心+2）'; }},
  {t:'"案子昭雪了就好，不必谢我。"', hint:'仁义+1', ry:1, fx:C=>{ return '老妇人哭着说："爷，我给您立个长生牌位……"你赶紧拦住："使不得！"你说："真要谢我，就好好活着——你儿子的冤昭雪了，你替他好好活。"'; }}
 ]}
);
})();


/* ---------- 通用多区（20件）+ 夜市（12件）+ 链式后账 ---------- */
(function(){
const G = window;
const _qk = ()=> (S.year||1627)*10+(S.quarter||1);
const _m  = ()=> G._mf();
const _cold = ()=>{ const q=(S.quarter||1); return q===4||q===1; };
const EX = (G.MFU_EXTRA_EVENTS = G.MFU_EXTRA_EVENTS||[]);
const ALL = ['chaguan','jiuguan','liuli','tianqiao','zhengyang','badahu','shuntian'];
EX.push(
{id:'pk2_ty_01', zone:ALL, w:6, txt:C=>`一个<b>卖货郎</b>挑着担子从你身边走过，拨浪鼓摇得咚咚响。担子上针头线脑、胭脂水粉、小孩子的玩意儿，应有尽有。`,
 choices:[
  {t:'买个小玩意儿', hint:'些许铜钱 · 民气+1', fx:C=>{ C.city(0,1); return '你买了一个竹哨，吹得吱吱响。卖货郎笑着说："爷，您这样的爷也买这个？"你说："怎么，爷就不能玩了？"他乐了，多送你一个泥人。'; }},
  {t:'问他的生意经', hint:'相识度+1', fx:C=>{ C.know(1); return '卖货郎说：他一天走三十里，串十条街，"城外的乡下更需要我——她们买不到胭脂，就等着我去"。他拍拍担子，"爷，我这担子里，装的是老百姓的念想。"'; }}
 ]},
{id:'pk2_ty_02', zone:ALL, w:6, txt:C=>`一个<b>老和尚</b>在化缘，说是要重修一座破庙。他说庙里供的是关公，"关公忠义——这世道，就缺忠义"。`,
 choices:[
  {t:'布施一些', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '老和尚合十道谢。他说庙在城西，破得快塌了，"可只要关公还在，就有人来拜——人拜的不是神，是自己心里的那点念想"。'; }},
  {t:'问他乱世修庙有什么用', hint:'相识度+1', fx:C=>{ C.know(1); return '老和尚说："乱世才要修庙——太平年月，人心齐；乱世年月，人心散。庙在，人心就有个地方搁。"你怔了怔，这话有道理。'; }}
 ]},
{id:'pk2_ty_03', zone:ALL, w:7, cond:()=>_cold(), txt:C=>`一个<b>卖烤白薯的</b>在街角摆摊，铁皮桶里的白薯烤得流油，甜香飘了半条街。`,
 choices:[
  {t:'买一个烤白薯', hint:'些许铜钱 · 图鉴【烤白薯】', fx:C=>{ G._mfCodexGet('cs_baishu'); return '白薯烫手，掰开冒着热气，甜得像蜜。卖白薯的老汉说："爷，冬天就指着这个——一天卖几十个，够买米下锅。"'; }},
  {t:'全买了，分给街边的孩子们', hint:'些许碎银 · 仁义+1 · 民气+1', ry:1, fx:C=>{ C.city(0,1); G._mfCodexGet('cs_baishu'); return '你把一桶白薯全买了，分给街边的孩子。孩子们欢呼雀跃，老汉笑得合不拢嘴："爷，您这一买，我今天的嚼裹就有了。"'; }}
 ]},
{id:'pk2_ty_04', zone:ALL, w:6, txt:C=>`一个<b>小孩</b>在背《三字经》："人之初，性本善……"背得磕磕绊绊，旁边的娘急了："背不出来，晚上没饭吃！"`,
 choices:[
  {t:'帮小孩背下一句', hint:'相识度+1 · 仁义+1', ry:1, fx:C=>{ C.know(1); return '你接了一句："性相近，习相远。"小孩眼睛一亮，跟着背了下去。他娘又惊又喜："爷是读书人！"你笑笑没说话——读书这两个字，你已经很多年没听人这么叫过了。'; }},
  {t:'劝那位娘别急', hint:'仁义+1', ry:1, fx:C=>{ return '他娘叹气："爷，我不急不行啊——他爹说了，背不会就送去当学徒，不当学徒就没饭吃。"小孩低着头，眼泪吧嗒吧嗒掉。'; }}
 ]},
{id:'pk2_ty_05', zone:ALL, w:7, txt:C=>`一个<b>算命的和卖药的</b>在吵架。算命的说卖药的是骗子，卖药的说算命的才是骗子。围了一圈人看热闹。`,
 choices:[
  {t:'评理：都是混口饭吃', hint:'相识度+1', fx:C=>{ C.know(1); return '你劝他们各退一步。算命的说："爷，我算的是命，他卖的是命——不一样。"卖药的说："我卖的至少是药，他卖的是空气。"两人谁也不服谁，但总算不吵了。'; }},
  {t:'看热闹', hint:'走吧', fx:C=>{ return '你站在人堆里看了一会儿。最后两人各退半步，继续在一条街上摆摊——骗子恨骗子，比好人恨骗子还狠。'; }}
 ]},
{id:'pk2_ty_06', zone:ALL, w:6, txt:C=>`一个<b>卖炊饼的</b>推着车走过，吆喝声洪亮："炊饼——热乎的炊饼！"车上摞着蒸笼，热气腾腾。`,
 choices:[
  {t:'买几个炊饼', hint:'些许铜钱 · 图鉴【炊饼】', fx:C=>{ G._mfCodexGet('cs_chuibing'); return '炊饼热乎松软，夹着咸菜吃正好。卖炊饼的说："爷，我这手艺是祖传的——我爷爷的爷爷就卖炊饼，卖到我这儿，第五代了。"'; }},
  {t:'问他一天能卖多少', hint:'相识度+1', fx:C=>{ C.know(1); G._mfCodexGet('cs_chuibing'); return '卖炊饼的算账：一笼二十个，一天卖十笼，"够一家老小嚼裹"。他笑得很满足："爷，小本生意，饿不死——这年头，饿不死就是福气。"'; }}
 ]},
{id:'pk2_ty_07', zone:ALL, w:7, txt:C=>`一个<b>货郎担子翻了</b>，针头线脑撒了一地。货郎急得直跳脚，围观的人有的帮忙捡，有的顺手牵羊。`,
 choices:[
  {t:'帮他捡，喝止顺手牵羊的', hint:'仁义+1 · 民气+1', ry:1, fx:C=>{ C.city(0,1); return '你帮着把东西捡回担子里，又瞪了那几个顺手牵羊的一眼。货郎千恩万谢："爷是好人——这年头，帮忙的少，顺手的多。"'; }},
  {t:'帮他喊人一起捡', hint:'仁义+1', ry:1, fx:C=>{ return '你招呼旁边的人搭把手。人多了，捡得就快。货郎感动得不行，非要送你一包针线——你没要，你家里不缺针线。'; }}
 ]},
{id:'pk2_ty_08', zone:ALL, w:6, know:1, txt:C=>`一个<b>相熟的掌柜</b>拉住你："五爷，最近生意不好做——世道乱，人心慌，都捂着钱不敢花。您说，这日子什么时候是个头？"`,
 choices:[
  {t:'"熬着吧，会好的。"', hint:'相识度+1', fx:C=>{ C.know(1); return '掌柜的苦笑："爷，熬了这么多年了，越熬越难。"他顿了顿，"不过您说会好的，我就信——您是明白人。"'; }},
  {t:'"我也不知道。"', hint:'相识度+1', fx:C=>{ C.know(1); return '掌柜的愣了愣，随即笑了："爷说实话——实话比假话好。"他叹口气，"不知道就不知道吧，反正日子还得过。"'; }}
 ]},
{id:'pk2_ty_09', zone:ALL, w:7, cond:()=>(S.year||1628)>=1632, txt:C=>`街上一队<b>逃难的流民</b>走过，扶老携幼，面黄肌瘦。领头的一个老汉背着老娘，老娘已经走不动了。`,
 choices:[
  {t:'给他们些钱和干粮', hint:'些许碎银 · 仁义+2 · 民气+1', ry:2, fx:C=>{ C.city(0,1); return '流民们千恩万谢。老汉说他们是河南来的，家乡遭了兵灾，"村里的人，一半死了，一半逃了"。你问他们要去哪儿，老汉茫然："不知道——走到哪儿算哪儿。"'; }},
  {t:'问他们家乡的情形', hint:'厂卫+1 · 相识度+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); C.know(1); return '老汉讲了一路：哪座城破了、哪条河干了、哪伙流寇过了境。每一个地名背后，都是一座废墟。你默默记下——流民的脚步，就是天下大势的风向标。（厂卫+1）'; }},
  {t:'绕道走', hint:'走吧', fx:C=>{ return '你绕开了。这样的队伍，你见得太多了——多到已经不敢看。可不看，不代表不存在。'; }}
 ]},
{id:'pk2_ty_10', zone:ALL, w:6, txt:C=>`一个<b>卖风筝的老人</b>在收摊。他说今天一只都没卖出去，"往年这时候，孩子们都疯了似的抢——今年，没人买了"。`,
 choices:[
  {t:'买一只风筝', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '老人给你挑了一只最漂亮的，燕子形状，画得活灵活现。他说："爷，风筝这个东西，风大了能上天——可要是没人买，它就只是纸和竹条。"'; }},
  {t:'问他为什么卖不动', hint:'相识度+1', fx:C=>{ C.know(1); return '老人叹气："爷，饭都吃不饱了，谁还买风筝？孩子要，大人说「下次」——可这个下次，不知道是什么时候。"'; }}
 ]},
{id:'pk2_ty_11', zone:ALL, w:6, txt:C=>`一个<b>老媒婆</b>在跟人保媒，说得天花乱坠："那姑娘，天仙似的！那小伙，状元之才！"可你知道，她嘴里的话，三分真七分假。`,
 choices:[
  {t:'听她怎么撮合', hint:'相识度+1', fx:C=>{ C.know(1); return '老媒婆的嘴皮子功夫让你叹为观止：黑的说成白的，丑的说成俊的，穷的说成"节俭"。你听着直摇头——可你也得承认，没有她，多少痴男怨女就真耽误了。'; }},
  {t:'拆她的台', hint:'民心+1 · 或结一怨', fx:C=>{ if(Math.random()<0.5){ S.people=Math.min(100,(S.people||50)+1); return '你把她话里的水分挤了出来，双方家长都愣住了。老媒婆气得直跳脚："爷！砸人饭碗如杀人父母！"你说："骗人姻缘如误人终身。"（民心+1）'; } return '你刚开口，老媒婆就拉着双方走了，临走狠狠瞪你一眼："爷，断人财路，小心遭报应。"你笑笑没理她。'; }}
 ]},
{id:'pk2_ty_12', zone:ALL, w:7, txt:C=>`一个<b>老更夫</b>在跟人讲："昨儿夜里，我听见城隍庙那边有动静——像是有很多人在走路，可我去看了，什么都没有。"`,
 choices:[
  {t:'问他怎么回事', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '老更夫压低声音："爷，我干了三十年更夫，什么动静没听过？那动静不对——像是人马在集结。"你心头一凛：城隍庙在城外，若是有人夜里集结……你把这事记下了。（厂卫+1）'; }},
  {t:'"是你听岔了吧。"', hint:'走吧', fx:C=>{ return '老更夫摇头："爷，我这耳朵，比狗还灵——不会错的。"你没再说什么，但这个消息，你记下了。'; }}
 ]},
{id:'pk2_ty_13', zone:ALL, w:6, know:2, txt:C=>`一个<b>老乞丐</b>认出你了："朱五爷！您还认得我吗？三年前您给我买过一碗面。"`,
 choices:[
  {t:'"记得。你现在怎么样？"', hint:'相识度+2 · 仁义+1', ry:1, fx:C=>{ C.know(2); return '老乞丐笑了："托您的福，还活着。"他说他如今在粥厂帮工，"不给钱，管饭——比讨饭强"。他非要请你喝碗粥，你喝了——粥很稀，但人情很暖。'; }},
  {t:'"不记得了。"', hint:'走吧', fx:C=>{ return '老乞丐也不恼："爷贵人事多，不记得正常——可我记得您。那碗面，是我那年吃过最好的一顿。"他给你鞠了一躬，走了。'; }}
 ]},
{id:'pk2_ty_14', zone:ALL, w:7, txt:C=>`一个<b>外乡人</b>在跟人打听："请问，去紫禁城怎么走？"那人上下打量他："你去那儿干嘛？"外乡人说："我想看看皇上住的地方——看看是什么样的天潢贵胄，把天下治理成这样。"`,
 choices:[
  {t:'上前搭话', hint:'或有直言', fx:C=>{ return '你问他为什么这么说。外乡人冷笑："爷，我从陕西来，一路走过来——饿殍遍地，民不聊生。我就想知道，紫禁城里的人，看得见吗？"你沉默了很久，说："有人看得见。"'; }},
  {t:'指个路就走', hint:'走吧', fx:C=>{ return '你给他指了路，走了。走出很远，那句话还在你耳边："看得见吗？"你抬头看了一眼紫禁城的方向——看得见，可看得清吗？'; }}
 ]},
{id:'pk2_ty_15', zone:ALL, w:6, txt:C=>`一个<b>小孩在哭</b>，说跟娘走散了。他吓得浑身发抖，说不清楚家在哪儿。`,
 choices:[
  {t:'带着他找娘', hint:'仁义+2 · 民气+1', ry:2, fx:C=>{ C.city(0,1); return '你带着孩子走了两条街，终于找到了他娘——那妇人已经急疯了。母子抱头痛哭，妇人给你磕头，你拦住她："看好孩子。"走出老远，你还听见那妇人在喊："谢谢爷！谢谢爷！"'; }},
  {t:'把他交给巡逻的兵丁', hint:'仁义+1', ry:1, fx:C=>{ return '你把小孩交给了巡逻的兵丁。兵丁难得地没嫌麻烦，领着孩子走了。小孩一步三回头地看你——你朝他挥挥手，他也挥挥手。'; }}
 ]},
{id:'pk2_ty_16', zone:ALL, w:7, txt:C=>`一个<b>老匠人</b>在路边修一把椅子。他说这椅子是别人扔的，"腿断了，扔了可惜——修一修，还能坐十年"。`,
 choices:[
  {t:'看他修完', hint:'相识度+1', fx:C=>{ C.know(1); return '老匠人修得极仔细，榫卯对榫卯，严丝合缝。他说："爷，东西这个东西，修好了就是新的——人也一样，病治好了，就是好人。"'; }},
  {t:'问他为什么捡别人扔的东西', hint:'相识度+1', fx:C=>{ C.know(1); return '老匠人笑："爷，我穷——可穷有穷的活法。别人扔的，我修好了，就是宝。"他拍拍椅子，"这椅子要是会说话，它得谢我——我让它多活了十年。"'; }}
 ]},
{id:'pk2_ty_17', zone:ALL, w:6, cond:()=>_cold(), txt:C=>`大雪天，一个<b>卖炭的老翁</b>在街角打瞌睡。他的炭车上盖着雪，炭都淋湿了。`,
 choices:[
  {t:'买下他所有的炭', hint:'些许碎银 · 仁义+2', ry:2, fx:C=>{ return '老翁惊醒，不敢相信："爷，湿炭不好烧……"你说："无妨，我买的是你的辛苦。"老翁捧着银子，老泪纵横——这一车炭，够他活半个月。'; }},
  {t:'叫醒他，让他找个避雪的地方', hint:'仁义+1', ry:1, fx:C=>{ return '老翁醒了，迷迷糊糊地道谢。他推着炭车找了个屋檐，缩在底下继续打瞌睡。你回头看了一眼——这个冬天，还有多少个这样的老翁？'; }}
 ]},
{id:'pk2_ty_18', zone:ALL, w:7, know:1, txt:C=>`一个<b>老熟人</b>叫住你："五爷！可算找着您了——我儿子要成亲，想请您喝杯喜酒！"`,
 choices:[
  {t:'答应下来', hint:'相识度+2 · 民气+1', fx:C=>{ C.know(2); C.city(0,1); return '老熟人高兴坏了，说了日子和地点。你如约去了，随了一份不厚不薄的份子钱。新郎新娘给你磕头，满座宾客都好奇你是谁——你只说："朱五，做小买卖的。"'; }},
  {t:'婉拒，随一份礼', hint:'些许碎银 · 仁义+1', ry:1, fx:C=>{ return '你随了份子，说有事脱不开身。老熟人千恩万谢，非要给你带一包喜糖。你收下了——喜糖很甜，甜得你心里发酸。'; }}
 ]},
{id:'pk2_ty_19', zone:ALL, w:6, txt:C=>`一个<b>老书呆子</b>在跟人争论："这天下为什么会乱？就是因为读书人少了！人人都不读书，人人都不讲理——能不乱吗？"`,
 choices:[
  {t:'跟他辩一辩', hint:'相识度+1', fx:C=>{ C.know(1); return '你说："乱不乱，不在读书多少——在有理没处讲。"老书呆子愣了，半晌说："爷这话……也有道理。"他想了想，又摇头，"可不读书，连理是什么都不知道。"你们俩谁也说服不了谁。'; }},
  {t:'听他发完议论', hint:'走吧', fx:C=>{ return '你听完了他的议论。他说得慷慨激昂，可围观的人都在笑他——这年头，讲理的人，都是书呆子。'; }}
 ]},
{id:'pk2_ty_20', zone:ALL, w:7, txt:C=>`一个<b>卖糖葫芦的</b>在吆喝："冰糖葫芦——又酸又甜！"孩子们围了一圈，一个个眼巴巴地看着。`,
 choices:[
  {t:'买一串', hint:'些许铜钱 · 图鉴【冰糖葫芦】', fx:C=>{ G._mfCodexGet('cs_tanghulu'); return '糖葫芦酸甜可口，山楂是山里红，糖是冰糖。卖糖葫芦的说："爷，这手艺简单——可要做好，山楂要挑、糖要熬、火候要准。简单的东西，做好了，就是不简单。"'; }},
  {t:'买一大把，分给孩子们', hint:'些许碎银 · 仁义+1 · 民气+1', ry:1, fx:C=>{ C.city(0,1); G._mfCodexGet('cs_tanghulu'); return '孩子们欢呼雀跃，一人一串。卖糖葫芦的笑得合不拢嘴："爷，您这是让我提前收摊回家啊——谢谢您！"'; }}
 ]}
);

/* ---------- 夜市专属（12件） ---------- */
const NT = (G.MFU_NIGHT_EVENTS = G.MFU_NIGHT_EVENTS||[]);
NT.push(
{id:'pk2_ys_01', zone:['tianqiao','zhengyang'], w:8, txt:C=>`夜里的天桥，<b>鬼市</b>刚开。灯笼蒙着黑布，人影幢幢，说话都压着嗓子。有人凑过来："爷，看看货？宫里出来的。"`,
 choices:[
  {t:'看看货', hint:'或得奇珍，或买赝品', fx:C=>{
     const real = Math.random()<0.4;
     if((S.neichu||0)<1){ return '你问了价，摸了摸荷包，作罢。'; }
     S.neichu=+((S.neichu||0)-1).toFixed(1);
     const kinds=['瓷器','书画','刀剑','杂物']; const k=kinds[Math.floor(Math.random()*kinds.length)];
     const g={id:'ghost_'+_qk(), kind:k, name:'鬼市夜货·'+k, price:1, real, ghost:true};
     _m().goods.push(g);
     return real?'你挑了一件，付了钱。回家细看——竟是真东西！宫里的底款，错不了。（得【鬼市夜货】，真品，已入内库）':'你挑了一件，付了钱。回家细看——假货。鬼市的规矩：买定离手，真假自辨。（得【鬼市夜货】，赝品，已入内库）'; }},
  {t:'"宫里的东西，烫手。"', hint:'走吧', fx:C=>{ return '那人缩回去了。鬼市的规矩：不问来路，不问去处——可来路不正的东西，你敢买吗？'; }}
 ]},
{id:'pk2_ys_02', zone:['chaguan','jiuguan'], w:7, txt:C=>`深夜的酒馆只剩一桌客人：一个<b>老者</b>独自喝酒，面前摆着一副碗筷——是空的。他倒了一杯酒，推到对面，喃喃自语："老伙计，又是一年。"`,
 choices:[
  {t:'过去陪他喝一杯', hint:'些许碎银 · 相识度+2', fx:C=>{ C.know(2); return '老者怔了怔，给你也倒了一杯。他说对面那位是他的老战友，死在辽东，"每年今夜，我都给他留一杯"。你们三个——两个活人，一个死人——喝到了天亮。'; }},
  {t:'不去打扰', hint:'走吧', fx:C=>{ return '你远远看了一眼就走了。有些悲伤，不需要安慰，只需要陪伴——哪怕陪伴的，是一副空碗筷。'; }}
 ]},
{id:'pk2_ys_03', zone:['badahu'], w:6, txt:C=>`夜里的胡同，一座楼还亮着灯。一个<b>女子在窗前弹琴</b>，弹的是《平沙落雁》。琴声断断续续，弹错了好几次——她哭了。`,
 choices:[
  {t:'在楼下听完这一曲', hint:'走吧', fx:C=>{ return '你在楼下站了很久。琴声里有委屈、有不甘、有说不出的苦。弹完了，灯灭了，哭声也停了。你转身走进夜色里——这条街上的苦，你听不完的。'; }},
  {t:'敲门问候一声', hint:'相识度+1 · 仁义+1', ry:1, fx:C=>{ C.know(1); return '门开了，女子眼睛红肿。你只说了一句："弹得很好。"她怔住了，随即泪如雨下："爷，十年了，就您一个人，只听琴，不问别的。"'; }}
 ]},
{id:'pk2_ys_04', zone:['shuntian','zhengyang'], w:7, txt:C=>`夜里的衙门门口，一个<b>老书吏</b>还在点灯抄文书。他说白天的文书抄不完，"老爷要得急，不抄完不敢回家"。`,
 choices:[
  {t:'给他送一碗热汤', hint:'些许铜钱 · 仁义+1 · 相识度+1', ry:1, fx:C=>{ C.know(1); return '老书吏捧着热汤，感动得不行："爷，干这行三十年，头一回有人给我送汤。"他喝完汤，继续抄，"爷，这文书是灾区的赈济册——早一天抄完，早一天放粮。"'; }},
  {t:'问他抄的是什么', hint:'厂卫+1', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+1); return '老书吏压低声音："赈济册。"他顿了顿，"爷，我抄了三十年文书，什么没见过？可这本册子……上头的数目，跟下头的数目，对不上。"（厂卫+1）'; }}
 ]},
{id:'pk2_ys_05', zone:['chaguan','tianqiao'], w:6, txt:C=>`深夜，一个<b>更夫</b>在敲梆子。他看见你，愣了一下："爷，这么晚了还不回家？"`,
 choices:[
  {t:'"睡不着，出来走走。"', hint:'相识度+1', fx:C=>{ C.know(1); return '更夫陪您走了一段。他说夜里的北京城跟白天不一样："白天是人，夜里是鬼——我说的不是真鬼，是人心里的鬼。"他敲了敲梆子，"爷，早点回家，夜里不太平。"'; }},
  {t:'问他夜里最怕什么', hint:'相识度+1', fx:C=>{ C.know(1); return '更夫想了想："最怕安静。"他说，"太安静了，就是出事了——要么有贼，要么有火，要么……有更大的事。"'; }}
 ]},
{id:'pk2_ys_06', zone:['liuli','badahu'], w:6, txt:C=>`夜里的琉璃厂，一家铺子还亮着灯。你走近一看，是个<b>老匠人</b>在修一幅古画。他说："这幅画明天要交货，修不完，砸招牌。"`,
 choices:[
  {t:'陪他一会儿', hint:'相识度+1', fx:C=>{ C.know(1); return '老匠人边修边聊："爷，这画是明朝初年传下来的，几百年了——比我爷爷的爷爷还老。"他小心翼翼地揭下一层纸，"修画如医人，一刀下去，生死立判。"'; }},
  {t:'劝他早点休息', hint:'仁义+1', ry:1, fx:C=>{ return '老匠人摇头："不敢休——这幅画，是一个老主顾的传家宝。他家败了，就剩这幅画。我要是修坏了，他对不起祖宗；我要是修好了，他对得起祖宗。"他头也不抬，"爷，您先回吧。"'; }}
 ]},
{id:'pk2_ys_07', zone:['zhengyang','shuntian'], w:7, txt:C=>`深夜的城门洞里，蜷着几个<b>进不了城的人</b>。他们是错过了关门的时辰，只能在这儿熬一夜。`,
 choices:[
  {t:'给他们买些热乎的', hint:'些许碎银 · 仁义+2', ry:2, fx:C=>{ return '你给他们买了热汤和饼。一个老汉捧着热汤，老泪纵横："爷，我们错过了时辰，不是错过了良心——可这个世道，谁管你有没有良心？"'; }},
  {t:'问他们为什么错过时辰', hint:'相识度+1', fx:C=>{ C.know(1); return '他们说：路上车坏了，紧赶慢赶还是晚了。"爷，城门这个东西，关了就是关了——可我们这些没进城的，一夜的冷风，谁管？"'; }}
 ]},
{id:'pk2_ys_08', zone:['tianqiao','chaguan'], w:6, txt:C=>`夜里的天桥，一个<b>老乞丐</b>在数钱。他数得很仔细，一文一文地数。`,
 choices:[
  {t:'问他数什么', hint:'相识度+1', fx:C=>{ C.know(1); return '老乞丐说他在数今天讨的钱："数清楚了，明天好记账——谁给的、给多少，我都记着。"你问记这个干什么，他说："爷，等我死了，托梦还他们。"'; }},
  {t:'再给他一些', hint:'些许铜钱 · 仁义+1', ry:1, fx:C=>{ return '老乞丐收下钱，郑重地记在一个小本子上。你凑近一看，本子上密密麻麻写满了字——原来是个账本。他说："爷，我讨了三十年饭，每一笔都记着——这是良心账。"'; }}
 ]},
{id:'pk2_ys_09', zone:['jiuguan','badahu'], w:7, txt:C=>`深夜，一个<b>醉汉</b>在街上唱歌，唱的是《满江红》："怒发冲冠，凭栏处……"唱得声嘶力竭，唱着唱着就哭了。`,
 choices:[
  {t:'扶他到墙根坐下', hint:'仁义+1 · 相识度+1', ry:1, fx:C=>{ C.know(1); return '醉汉拉着你说：他是辽东退下来的兵，浑河血战，一营人回来十七个。"爷，我们没输——是朝廷输了！"他嚎啕大哭，"岳爷爷的满江红，唱的是我们！"'; }},
  {t:'听他唱完', hint:'走吧', fx:C=>{ return '你站在远处听完了整首《满江红》。唱完了，醉汉瘫在地上，呼呼大睡。你给他盖了一件衣服——他是兵，你是皇帝，你们都没赢。'; }}
 ]},
{id:'pk2_ys_10', zone:['zhengyang','tianqiao'], w:6, txt:C=>`深夜，一个<b>打更的老头</b>在跟人聊天："爷，您知道吗？这北京城的更鼓声，几百年没断过——可这两年，我总觉得，这鼓声越来越弱了。"`,
 choices:[
  {t:'问他为什么这么说', hint:'相识度+1', fx:C=>{ C.know(1); return '老头说："更夫越来越少了——有的病死了，有的逃荒了，有的被裁了。"他敲了敲梆子，声音确实不大，"爷，更鼓声一断，这城就真的完了。"'; }},
  {t:'"胡说，这不是还有你吗？"', hint:'相识度+1', fx:C=>{ C.know(1); return '老头笑了："是啊，还有我——可我还能敲几年？"他看着手里的梆子，"爷，我死了，谁接我的梆子？"'; }}
 ]},
{id:'pk2_ys_11', zone:['liuli','chaguan'], w:7, know:2, txt:C=>`深夜，一个<b>老朋友</b>——茶馆掌柜——拉住你："五爷，您可算来了！我有件事，憋了很久了，不知道该不该说……"`,
 choices:[
  {t:'"说吧，我听着。"', hint:'或闻秘辛', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '掌柜压低声音：他有个亲戚在宫里当差，说宫里最近不太平，"有人要搞事情"。他不知道具体是什么，但他说："爷，您在朝里有朋友，让他们小心点。"你默默记下了。（厂卫+2）'; }},
  {t:'"不想说就别说。"', hint:'走吧', fx:C=>{ return '掌柜松了口气："爷，还是您懂我——有些事，说了招祸，不说亏心。"他给你倒了碗茶，"爷，往后多加小心。"'; }}
 ]},
{id:'pk2_ys_12', zone:['badahu','liuli'], w:6, txt:C=>`深夜，你路过一座桥，看见一个<b>书生</b>站在桥上，望着河水发呆。`,
 choices:[
  {t:'过去陪他站一会儿', hint:'相识度+1 · 仁义+1', ry:1, fx:C=>{ C.know(1); return '书生说他刚落榜，"十年寒窗，一朝成空"。你说："河水东流，日夜不停——可它总会流到海里。"书生怔了怔，忽然笑了："爷，您这句话，比先生教我的都管用。"'; }},
  {t:'劝他回家', hint:'仁义+1', ry:1, fx:C=>{ return '书生摇头："不敢回——家里爹娘还等着我中举呢。"他望着河水，"爷，您说，这水往哪儿流？"你说："往海里流。"他沉默了很久，说："但愿吧。"'; }}
 ]}
);

/* ---------- 链式后账（7条） ---------- */
const CH = (G._MFU_CHAINS = G._MFU_CHAINS||{});
CH['xiucai2:cewen'] = { id:'chain_xiucai2', zone:ALL, know:2, nodes:{ start:{ txt:C=>`那个献策的秀才拦住了你："恩公！我的策子，有人看了——通政司的一位老爷，说写得'切中时弊'！"他激动得语无伦次。`,
 choices:[
  {t:'为他高兴', hint:'相识度+2', fx:C=>{ C.know(2); return '秀才说他被聘去做了幕友，"总算有条活路了"。他给你深深一揖："恩公，我这条命，是您给的。"你扶起他："不是我给的——是你的策子给的。"'; }},
  {t:'问他策子会不会被采纳', hint:'相识度+1', fx:C=>{ C.know(1); return '秀才苦笑："难。老爷说写得好，可他说「好」和「能行」是两回事。"他叹口气，"不过，能有人看，我就知足了。"'; }}
 ]}}};
CH['biaotou:comeback'] = { id:'chain_biaotou', zone:ALL, know:2, nodes:{ start:{ txt:C=>`老镖头找到你："爷，我想通了——镖局不开了，我给您当个护卫如何？不要钱，管饭就行。"`,
 choices:[
  {t:'收下他', hint:'得江湖好手 · 厂卫+2', fx:C=>{ S.intel=Math.min(100,(S.intel||50)+2); return '老镖头成了你的护卫。他武功好、江湖经验足，更重要的是——他对你忠心。"爷，我这条命，是您给的。"（厂卫+2）'; }},
  {t:'婉拒：我用不着护卫', hint:'相识度+1', fx:C=>{ C.know(1); return '老镖头失望地叹了口气，随即笑了："也是，爷是富贵人，用不着我们这号粗人。"他拍拍刀，"爷，往后有事，言语一声——刀山火海，一句话。"'; }}
 ]}}};
CH['wujiang:back'] = { id:'chain_wujiang', zone:ALL, know:2, nodes:{ start:{ txt:C=>`老把总拦住了你，扑通跪下："爷！兵部的文书下来了——我复职了！"他老泪纵横，"爷，我这把老骨头，还能再为大明打一次仗！"`,
 choices:[
  {t:'扶他起来', hint:'军心+2 · 相识度+2', fx:C=>{ C.know(2); S.army=Math.min(100,(S.army||50)+2); return '老把总说：兵部看在你递的条子上，给他补了个把总。"爷，我知道是您——除了您，谁还记得我这个老兵？"他磕了三个头，"爷，辽东见。"（军心+2）'; }},
  {t:'叮嘱他保重', hint:'军心+1 · 仁义+1', ry:1, fx:C=>{ S.army=Math.min(100,(S.army||50)+1); return '老把总重重点头："爷放心，我这条命，是捡回来的——我会好好珍惜，也会好好珍惜弟兄们的命。"他翻身上马，背影比来时直了。（军心+1）'; }}
 ]}}};
CH['shusheng:intro'] = { id:'chain_shusheng', zone:ALL, know:2, nodes:{ start:{ txt:C=>`那个醉书生找到你，精神焕然一新："恩公！我的文章，有人看了——一位翰林老爷说我有'治国之才'！"`,
 choices:[
  {t:'为他高兴', hint:'相识度+2', fx:C=>{ C.know(2); return '书生说他被聘为西席，"总算有条活路了"。他给你深深一揖："恩公，我这辈子，就认您这一个恩公。"你扶起他："好好教书——大明的未来，在你的学生身上。"'; }},
  {t:'问他以后打算做什么', hint:'相识度+1', fx:C=>{ C.know(1); return '书生说：先教书糊口，再备考下一科。"爷，我不死心——我还想做官，还想做事。"他顿了顿，"就算做不成官，我也要教书——教出几个能做官的。"'; }}
 ]}}};
CH['tudi:intro'] = { id:'chain_tudi', zone:ALL, know:2, nodes:{ start:{ txt:C=>`老把式带着那个天生神力的徒弟来谢你："爷！兵部收他了——说是让他去京营试职！"徒弟憨憨地笑，给你磕了个头。`,
 choices:[
  {t:'为他高兴', hint:'军心+1 · 相识度+2', fx:C=>{ C.know(2); S.army=Math.min(100,(S.army||50)+1); return '徒弟说："爷，我一定好好干，不给您丢人！"老把式抹着眼泪："这孩子有出息了——爷，您是我们师徒的大恩人。"（军心+1）'; }},
  {t:'叮嘱他守规矩', hint:'军心+1', fx:C=>{ S.army=Math.min(100,(S.army||50)+1); return '徒弟重重点头："爷放心，我一定守规矩——不打人，不惹事，好好当兵！"老把式在旁边直点头。你看着这个憨憨的徒弟，忽然觉得：大明的兵，还有救。（军心+1）'; }}
 ]}}};
CH['yuanan:furen'] = { id:'chain_yuanan', zone:ALL, know:2, nodes:{ start:{ txt:C=>`那个喊冤的老妇人拦住了你，扑通跪下："青天大老爷！案子翻了！我儿子……我儿子的冤，昭雪了！"`,
 choices:[
  {t:'扶她起来', hint:'民心+3 · 仁义+2', ry:2, fx:C=>{ S.people=Math.min(100,(S.people||50)+3); return '老妇人拉着你的手哭："爷，我儿子在天之灵，可以安息了。"她说她要去儿子坟前烧纸，"告诉他，他娘没给他丢人"。你扶起她，看着她远去的背影——这个案子，你管对了。（民心+3）'; }},
  {t:'问她以后怎么办', hint:'民心+2 · 仁义+1', ry:1, fx:C=>{ S.people=Math.min(100,(S.people||50)+2); return '老妇人说：她要把这件事告诉所有人，"让天下人都知道，天子脚下，还有讲理的地方"。你心头一暖——民心这个东西，就是这么一点一点攒回来的。（民心+2）'; }}
 ]}}};
CH['qingguan:sister'] = { id:'chain_qingguan', zone:ALL, know:2, nodes:{ start:{ txt:C=>`那个清倌人带着一个怯生生的小姑娘来谢你："五爷，这是我妹妹——她来了，在学琴。"`,
 choices:[
  {t:'为她们高兴', hint:'相识度+2 · 仁义+1', ry:1, fx:C=>{ C.know(2); return '小姑娘给你磕了个头，怯生生地说："谢谢爷。"清倌人抹着眼泪："五爷，您给了她一条活路——我这条命，就是您的。"你扶起她们："好好学琴，好好活着。"'; }},
  {t:'问小姑娘学得怎么样', hint:'相识度+1', fx:C=>{ C.know(1); return '小姑娘说：她每天练琴八个时辰，手指都磨破了，"可我不怕苦——姐姐说，琴弹好了，就能自己挣饭吃"。她抬起头，眼睛亮晶晶的，"爷，我会好好学的。"'; }}
 ]}}};
})();
