/* qx · 模块化拆分 · scripts/08-region-owner-labels.js
 * 职责：regionAt 命中与吸附、kindFull、ownerOfRid（唯一真相源 QX.ownerOf）、syncMapLabels、domLabel/domTag/esc0/barCls/barW
 * 逐字来源：preview/ui-map-nav-parity-20261004/index.html L914–L970（原内联主 <script> L505–L1362）
 * 经典 <script>（非 ES module，无 import/export）；与同一全局词法环境里的其余模块共享顶层 let/const/function。
 * 首行 "use strict"; 是拆分后每份各自补的指令（原单脚本首行指令），见 MANIFEST.structural_changes。
 * 本轮改动（MAP_REF_IMPROVE_20261020 Phase B，按日月将沉 v197「容差屏幕化」做法，fuxian.js:35-37 同思路）：
 *   regionAt 点空吸附的 SNAP 改按**屏幕像素**语义解释——rad 图素环乘 (s*zm) 折算成
 *   屏素后再与 SNAP 比较。满缩放（s*zm=1）时与旧判定 SNAP>=rad 完全等价；小窗时
 *   图素容差放宽（屏上感知半径恒 ≥SNAP 屏素，修「小窗点不到」）；深放大时收窄
 *   （不再把视觉上很远的点空误吸到大邦海岸）。环扫上限随 SNAP/(s*zm) 动态放宽。
 */
"use strict";
function regionAt(x,y){
  const rid=idAt(x,y);
  if(rid)return terrById[rid];
  /* v197 式屏幕化容差：SNAP 是屏素基准；rad 图素环的屏素距离 = rad*s*zm。
     环扫上限 = 各 SNAP 折算图素的最大值（下限 4 保证最内环总被扫到）。 */
  const m=mapMetrics(),pxPerUnit=(m.s>0?m.s:1)*zm;
  let maxRad=4;
  for(const r in SNAP){const lim=SNAP[r]/pxPerUnit;if(lim>maxRad)maxRad=Math.ceil(lim);}
  for(let rad=4;rad<=maxRad;rad+=4){
    const steps=Math.max(10,rad*2);
    for(let s=0;s<steps;s++){
      const a=(s/steps)*Math.PI*2;
      const rr=idAt(x+Math.cos(a)*rad,y+Math.sin(a)*rad);
      if(rr&&SNAP[rr]>=rad*pxPerUnit)return terrById[rr];
    }
  }
  return null;
}
function kindFull(t){return t.kind==="prov"?"诸侯国":"部落 / 势力";}
/* 归属一律走 QX.ownerOf(state,rid)（唯一真相源），不再读本地 dominion 表。
   没接上动态地图时回退到原来的「无」表现，行为与改动前一致。 */
function ownerOfRid(rid){
  if(!window.QX||typeof QX.ownerOf!=="function")return null;
  if(!window.QXUI||!QXUI.state)return null;
  try{return QX.ownerOf(QXUI.state,rid);}catch(e){return null;}
}
function syncMapLabels(){
  /* 归属变了就同步左栏/详情里的归属文案 */
  try{
    const d=$("#dName");
    if(detailRid&&detail.classList.contains("on")){
      const t=terrById[detailRid];
      if(t)openDetail(t,0,0);
    }
    if(leftRid&&terrById[leftRid])refreshOcc(leftRid);
  }catch(e){}
}
function domLabel(rid){
  const o=ownerOfRid(rid);
  if(!o)return "无";
  const home=(window.QX&&typeof QX.homeRidOf==="function")?QX.homeRidOf(QXUI.state,o):null;
  return o===MASK_NAMES[rid]?"本土":("属 "+o);
}
function domTag(rid){
  const o=ownerOfRid(rid);
  if(!o)return "";
  const home=(window.QX&&typeof QX.homeRidOf==="function")?QX.homeRidOf(QXUI.state,o):null;
  return o===MASK_NAMES[rid]?"":('<span class="tag">〔属 '+esc0(o)+'〕</span>');
}
function esc0(s){const d=document.createElement("div");d.textContent=String(s);return d.innerHTML;}
function barCls(kind,v){
  if(kind==="morale")return v>=65?"good":v>=50?"mid":"bad";
  if(kind==="unrest")return v>=45?"bad":v>=30?"mid":"good";
  if(kind==="fort")return v>=6?"good":v>=4?"mid":"bad";
  return v>=60?"bad":v>=30?"mid":"good";
}
function barW(kind,v){
  if(kind==="fort")return Math.min(100,(v||0)*10);
  if(kind==="mil")return Math.min(100,v*4);
  return Math.max(0,Math.min(100,v));
}

