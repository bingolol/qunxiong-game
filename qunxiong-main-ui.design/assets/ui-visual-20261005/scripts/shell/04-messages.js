/* qx · 模块化拆分 · scripts/04-messages.js
 * 职责：三消息框：MSG_SEED 演示种子、msgData、initMessages()、pushMsg()（≤30 条裁剪 + 计数）
 * 逐字来源：preview/ui-map-nav-parity-20261004/index.html L660–L700（原内联主 <script> L505–L1362）
 * 经典 <script>（非 ES module，无 import/export）；与同一全局词法环境里的其余模块共享顶层 let/const/function。
 * 首行 "use strict"; 是拆分后每份各自补的指令（原单脚本首行指令），见 MANIFEST.structural_changes。
 */
"use strict";
/* ── 三消息框系统（战国·秦演示种子；实际消息由 qx-ui 结算写入） ── */
const MSG_SEED={
  court:[
    {tag:"求贤",text:"下令求贤，客卿怀策入秦者，道远千里不绝。",time:"春"},
    {tag:"朝议",text:"君臣议「内政与外争」孰先，俟决（大朝会）。",time:"春"},
    {tag:"变法",text:"客卿请废井田、开阡陌，甘龙、杜挚以为不便。",time:"春"},
    {tag:"关市",text:"栎阳关市通商，府库稍实。",time:"春"},
  ],
  border:[
    {tag:"陇西",text:"西戎骑掠陇右，边亭举燧；<b>秦</b>边军戒严。",time:"春"},
    {tag:"北地",text:"匈奴侦骑至河南地，北地尉请增戍。",time:"春"},
    {tag:"淮上",text:"楚、吴相持于淮上，商旅多断于道。",time:"春"},
    {tag:"辽西",text:"燕北东胡有异动，辽西谨斥候。",time:"春"},
  ],
  palace:[
    {tag:"秦宫",text:"孝公居咸阳宫，夜思富强之术。",time:"春"},
    {tag:"旧贵",text:"宗室旧贵议变法不便者众，多附甘龙。",time:"春"},
    {tag:"细作",text:"风闻齐、楚使节往来频仍，详情未详。",time:"春"},
    {tag:"内史",text:"内史上关中户口垦田之数。",time:"春"},
  ],
};
const msgData={court:[],border:[],palace:[]};
function initMessages(){
  Object.keys(MSG_SEED).forEach(ch=>{
    MSG_SEED[ch].forEach(m=>pushMsg(ch,m.tag,m.text,m.time));
  });
}
function pushMsg(channel,tag,html,time){
  const bid="body"+channel[0].toUpperCase()+channel.slice(1);
  const body=document.getElementById(bid);
  if(!body)return;
  const d=document.createElement("div");
  d.className="msg-item fresh";
  d.innerHTML=`${tag?`<span class="tag">${tag}</span>`:""}${html}${time?`<span class="time">${time}</span>`:""}`;
  body.insertBefore(d,body.firstChild);
  msgData[channel].unshift({tag,html,time});
  const cnt=document.getElementById("cnt"+channel[0].toUpperCase()+channel.slice(1));
 if(cnt)cnt.textContent=String(msgData[channel].length);
  while(body.children.length>30)body.removeChild(body.lastChild);
}

