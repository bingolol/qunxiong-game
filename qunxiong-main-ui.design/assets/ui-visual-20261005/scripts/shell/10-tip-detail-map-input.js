/* qx · 模块化拆分 · scripts/10-tip-detail-map-input.js
 * 职责：悬停 tip showTip()/moveTip()、详情 openDetail()/closeDetail()，以及地图输入绑定：mousemove/mouseleave/click、拖动阈值三 handler、wheel 缩放、dblclick 复位、ResizeObserver 重钳制、frame 缓存作废接线
 * 逐字来源：preview/ui-map-nav-parity-20261004/index.html L1060–L1162（原内联主 <script> L505–L1362）
 * 经典 <script>（非 ES module，无 import/export）；与同一全局词法环境里的其余模块共享顶层 let/const/function。
 * 首行 "use strict"; 是拆分后每份各自补的指令（原单脚本首行指令），见 MANIFEST.structural_changes。
 * 本轮改动（MAP_REF_IMPROVE_20261020 Phase B，按日月将沉做法）：
 *   ① tip 内容重建只在 region 变化时做（map-hit.js:439-442 label 变化才回调同款）；
 *      同一国内滑动只挪位置（新 moveTip），不再每次 mousemove 重建 innerHTML。
 *   ② wheel/mousedown/ResizeObserver 处先 dropFrameCache()（07 的 frame 几何
 *      300ms 缓存在此作废，日月将沉 map-hit.js:384-387 同款时机）。
 * 本轮改动（MAP_REF_IMPROVE_20261020 Phase B2 性能，用户实测「很卡不丝滑」）：
 *   ③ wheel/拖动 mousemove 改走 scheduleZoomCommit()（07 的 rAF 合并，日月将沉
 *      game.js:2357-2362 同款）：触摸板惯性滚动几十个事件每帧只提交一次相机。
 *   ④ wheel/mousedown 不再作废 frameCache（滚轮/按下不改变 frame 布局，只有
 *      resize/左栏宽窄切换会——ResizeObserver 保留作废）；wheel 锚点 rect 改走
 *      frameCache，不再每次滚轮强制同步布局。
 * 本轮改动（MAP_REF_IMPROVE_20261020 Phase B4 悬停跨国性能，用户实测「光标移到
 *   其他国家疆域时选中框延迟很大」）：
 *   ⑤ 悬停 mousemove 改 rAF 节流：每帧至多一次悬停检测（日月将沉 game.js:2357-
 *      2362 同思路）。120Hz 鼠标下同国滑动不再每帧跑两遍检测链；光标快速跨国
 *      扫过时中间国直接跳过——每帧只画最后停留的那国（B4·P10 池化后画它也只是
 *      display 切换）。mouseleave/拖动起始丢弃挂起事件（flush 见无事件即返回）。
 */
"use strict";
/* ── tip / detail ── */
/* 定位独立成 moveTip：region 未变时只挪位置不重建内容（省一次 DOM 重建+强制布局）。 */
function moveTip(cx,cy){
  const fr=mapPane.getBoundingClientRect();
  let lx=cx-fr.left+16,ly=cy-fr.top+14;
  if(lx+tip.offsetWidth>fr.width-8)lx=cx-fr.left-tip.offsetWidth-14;
  if(ly+tip.offsetHeight>fr.height-8)ly=cy-fr.top-tip.offsetHeight-12;
  tip.style.left=lx+"px";tip.style.top=ly+"px";
}
function showTip(t,cx,cy){
  const intelRow=(window.QXUI&&QXUI.tipExtra)?QXUI.tipExtra(t):
    `<div class="row">兵员 <b>${t.men}万</b>（静态）</div>`;
  tip.innerHTML=`<h4>${t.name}${domTag(t.rid)}<span class="tag">${t.kind==="prov"?"[诸侯国]":"[势力]"}</span></h4>
    <div class="row">形势：<b>${t.state} · ${t.stat}</b></div>
    ${intelRow}
    <div class="row">民气 <b>${t.morale}</b> · 治安 <b>${t.unrest}</b> <span style="opacity:.7">（风闻）</span></div>
  <div class="bl">${t.blurb}</div>
      <div class="bl">点击展开左栏明细（他国为估计值）</div>`;
  tip.style.display="block";
  moveTip(cx,cy);
}
function openDetail(t,cx,cy){
  detailRid=t.rid;
  $("#dName").textContent=t.name;
  $("#dSub").textContent=`${kindFull(t)} · ${t.state} · ${t.stat} · ${domLabel(t.rid)}`;
  const dBtn=$("#dDom");
  dBtn.textContent="占领："+domLabel(t.rid);
  dBtn.className=(domLabel(t.rid)==="本土"?"dom1":"");
  detail.classList.add("on");
  detail.setAttribute("aria-hidden","false");
  tip.style.display="none";
  const fr=mapPane.getBoundingClientRect();
  const card=detail.querySelector(".card");
  const cw=card.offsetWidth||300,ch=card.offsetHeight||160;
  let lx=cx-fr.left+18,ly=cy-fr.top+16;
  if(lx+cw>fr.width-10)lx=cx-fr.left-cw-14;
  if(ly+ch>fr.height-10)ly=cy-fr.top-ch-12;
  detail.style.left=Math.max(8,lx)+"px";
  detail.style.top=Math.max(8,ly)+"px";
}
function closeDetail(){
  detailRid=0;
  detail.classList.remove("on");
  detail.setAttribute("aria-hidden","true");
}

/* B4 · P12 悬停 rAF 节流：mousemove 只存末次事件 + 每帧至多排一次检测；
   同国滑动省一半以上检测链；跨国扫过的中间国被合并跳过。 */
let hoverEvt=null,hoverQueued=false;
function hoverFlush(){
  hoverQueued=false;
  const e=hoverEvt;hoverEvt=null;
  if(!e)return;
  const[x,y]=toMap(e.clientX,e.clientY);
  const t=regionAt(x,y);
  const rid=t?t.rid:0;
  if(rid!==hoverRid){
    hoverRid=rid;paintHighlight(rid||leftRid);
    /* 内容重建只在 region 变化时做（日月将沉 map-hit.js:439-442 同款）；
       同一国内滑动走 moveTip 只挪位置，不再重建 innerHTML。 */
    if(t)showTip(t,e.clientX,e.clientY);else tip.style.display="none";
  }else if(t){
    moveTip(e.clientX,e.clientY);
  }
}
svg.addEventListener("mousemove",e=>{
  if(!loaded||dragging){hoverEvt=null;return;}
  hoverEvt=e;
  if(!hoverQueued){hoverQueued=true;requestAnimationFrame(hoverFlush);}
});
svg.addEventListener("mouseleave",()=>{
  hoverEvt=null;hoverQueued=false;
  hoverRid=0;paintHighlight(leftRid);tip.style.display="none";
});
svg.addEventListener("click",e=>{
  /* 拖动后浏览器仍会补一次 click；这里吞掉它，普通点击照旧通过 */
  if(suppressClick){suppressClick=false;return;}
  if(!loaded)return;
  const[x,y]=toMap(e.clientX,e.clientY);
  const t=regionAt(x,y);
  if(!t){ collapseLeft(true); return; }
  syncLeft(t);
});

/* ── 左栏关闭 / 展开按钮 ── */
$("#leftClose").addEventListener("click",()=>collapseLeft());
$("#leftExpand").addEventListener("click",expandLeft);
/* ── 占领切换（左栏内）：首版演示无占领机制，仅说明 ── */
$("#pOccBtn").addEventListener("click",()=>{
  toast("首版演示无占领机制（旧「演示占领」已停用）；国家仍可点选查看情报");
});
mapPane.addEventListener("wheel",e=>{
  e.preventDefault();
  /* 锚点取地图窗（未变换）坐标：平移后缩放仍钉住光标下的地图点。
     B2：rect 走 frameCache（滚轮不改变 frame 布局），相机走 rAF 合并提交。 */
  const fr=frameCache().rect;
  const mx=e.clientX-fr.left,my=e.clientY-fr.top;
  qxDefaultCamera=false;
  const d=e.deltaY>0?.85:1.18;
  const nz=Math.max(minZoom(),Math.min(4,zm*d));
  zx=mx-(mx-zx)*(nz/zm);zy=my-(my-zy)*(nz/zm);zm=nz;
  scheduleZoomCommit();
},{passive:false});
mapPane.addEventListener("mousedown",e=>{
  if(e.button!==0)return;
  qxDefaultCamera=false;
  dragging=true;dragMoved=false;suppressClick=false;dragSX=e.clientX;dragSY=e.clientY;
  dragOX=zx;dragOY=zy;svg.style.cursor="grabbing";
});
document.addEventListener("mousemove",e=>{
  if(!dragging)return;
  if(Math.abs(e.clientX-dragSX)>DRAG_TOL||Math.abs(e.clientY-dragSY)>DRAG_TOL)dragMoved=true;
  zx=dragOX+(e.clientX-dragSX);zy=dragOY+(e.clientY-dragSY);
  scheduleZoomCommit();   /* B2：拖动每帧只落一次相机（rAF 合并） */
});
document.addEventListener("mouseup",()=>{
  if(dragging){dragging=false;suppressClick=dragMoved;dragMoved=false;svg.style.cursor="crosshair"}
});
/* 双击 / Home 回到咸阳，减号仍可缩回整图。 */
mapPane.addEventListener("dblclick",focusXianyang);
/* 窗口 / 左右栏尺寸变化后重新钳制，避免缩放层拖出地图窗露白。
   frame 几何随布局变化，先作废 07 的缓存再重钳制。 */
if(typeof ResizeObserver==="function"){
  new ResizeObserver(()=>{dropFrameCache();if(qxDefaultCamera)focusXianyang();else applyZoom();}).observe(mapFrame);
}else{
  window.addEventListener("resize",()=>{dropFrameCache();if(qxDefaultCamera)focusXianyang();else applyZoom();});
}


requestAnimationFrame(focusXianyang);
