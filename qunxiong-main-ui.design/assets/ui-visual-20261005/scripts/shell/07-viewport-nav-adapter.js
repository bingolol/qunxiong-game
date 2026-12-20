/* qx · 模块化拆分 · scripts/07-viewport-nav-adapter.js
 * 职责：地图 DOM 引用与视口状态（zm/zx/zy + 拖动判别 DRAG_TOL/dragMoved/suppressClick）、frameCache/dropFrameCache（几何缓存）、minZoom/clampPan/applyZoom/toMap、window.__qxNav 与 __qxNavDiag 适配器
 * 逐字来源：preview/ui-map-nav-parity-20261004/index.html L833–L913（原内联主 <script> L505–L1362）
 * 经典 <script>（非 ES module，无 import/export）；与同一全局词法环境里的其余模块共享顶层 let/const/function。
 * 首行 "use strict"; 是拆分后每份各自补的指令（原单脚本首行指令），见 MANIFEST.structural_changes。
 * 本轮改动（MAP_REF_IMPROVE_20261020 Phase B，按日月将沉 map-hit.js:135-192 + :382-392 做法）：
 *   ① 新增 frameCache()/dropFrameCache()：mapFrame 的 getBoundingClientRect + meet 换算
 *      缓存 300ms，按下/滚轮/resize 即刻作废（作废点在 10-tip-detail-map-input.js 接线）；
 *      mapMetrics/minZoom/applyZoom 全部改走缓存——拖动帧不再每次强制同步布局。
 *   ② toMap 改三级回退：第一级用缓存几何 + 实时 zm/zx/zy 自算反解（与 applyZoom 写入
 *      的相机变换严格同源），热路径不再调 getScreenCTM 矩阵求逆；
 *      getScreenCTM 降为第二级；手算 meet + 相机反解为第三级（旧兜底缺相机反解，
 *      在 zm>1 时会算错 viewBox 坐标——本轮一并修正）。
 * 本轮改动（MAP_REF_IMPROVE_20261020 Phase B2 性能，用户实测「很卡不丝滑」+
 *   PERF_MAP_20261017 trace 证据：地图点击中位 155.7ms，RasterTask 墙钟 113ms/CPU 仅
 *   0.7ms——卡在等待重栅格化而非 JS 计算。按日月将沉 v175 + game.js:2357-2362 做法）：
 *   ③ applyZoom 相机改走 **CSS 合成层**：transform 写在 .map-zoom（CSS 已预留
 *      transform-origin:0 0 + will-change:transform），GPU 直接变换整层——拖动/缩放帧
 *      不再触发 SVG 全量重绘/重栅格化；静止后浏览器按新缩放比异步重栅格化。
 *      旧的 qxCamera SVG attribute 相机（每帧重绘 15MB 矢量层——qx-map-vector-data
 *      经 MutationObserver 把地形/归属/海洋全部替换为巨型 SVG data URI）是
 *      拖动/缩放慢任务的直接来源。toMap 公式对两种相机同构（推导见下），无需改。
 *   ④ scheduleZoomCommit()：拖动/滚轮/键盘高频事件只更新 zm/zx/zy 并标脏，
 *      rAF 每帧至多提交一次 applyZoom（每帧只落一次 transform）。
 *      window.__qxDiag 记录 schedules/commits 供离线验证（__qxNavDiag 同款惯例）。
 */
"use strict";
/* ── 交互 ── */
const svg=$("#map"),tip=$("#tip"),mapPane=$("#mapPane"),detail=$("#detail");
let hoverRid=0,detailRid=0,leftRid=17; /* 默认秦（rid 17） */

/* ── 地图缩放 / 平移 ── */
let zm=1,zx=0,zy=0,qxDefaultCamera=true,dragging=false,dragSX=0,dragSY=0,dragOX=0,dragOY=0;
/* 拖动 vs 点击判别：位移超过 DRAG_TOL 屏幕像素才算拖动。
   没有它时，mousedown 与 click 之间没有阈值，平移结束会顺带触发 click
   -> 把光标下的国家选上（真实缺陷）。suppressClick 只在这一次点击里生效。 */
const DRAG_TOL=5;let dragMoved=false,suppressClick=false;
const mapZoom=$("#mapZoom"),mapFrame=document.querySelector(".map-frame");
/* ── frame 几何缓存（日月将沉 map-hit.js:382-392 同款）────────────
   getBoundingClientRect + meet 换算每 300ms 至多一次；按下/滚轮/resize
   即刻作废（dropFrameCache，作废点在 10-tip-detail-map-input.js）。
   CSS 实测：.map-zoom inset:0 于 .map-frame、#map 100%×100% ⇒ 三者同尺寸同原点，
   frame 几何即 SVG 渲染盒。 */
let _frCache=null,_frAt=0;
function frameCache(){
  const now=Date.now();
  if(_frCache&&now-_frAt<300)return _frCache;
  const rect=mapFrame.getBoundingClientRect();
  const fw=rect.width,fh=rect.height,s=Math.min(fw/W,fh/H);
  _frCache={rect:rect,s:s,ox:(fw-W*s)/2,oy:(fh-H*s)/2};
  _frAt=now;
  return _frCache;
}
function dropFrameCache(){_frCache=null;}
/* 整图完整显示的缩放下限：#map 走 meet，zm=1 时 SVG 已把整幅原图
   （含四边与左上题款）完整放进地图窗；zm<1 只会再缩小原图并露出缩放层
   以外的衬底，zm>1 才开始裁图。下限取「原图完整可见」的计算值（=1），
   同时也保证缩放层正好盖满地图窗。 */
function minZoom(){
  const v=frameCache();
  const fw=v.rect.width,fh=v.rect.height;
  if(!fw||!fh)return 1;
  return Math.min(fw/(W*v.s),fh/(H*v.s));
}
/* 平移钳制：四边均不得拖出地图窗，界面不露空白（放大平移时同样）。
   mapMetrics 改走 frameCache（几何不再每次强制同步布局）。 */
function mapMetrics(){
  const v=frameCache();
  return {fw:v.rect.width,fh:v.rect.height,s:v.s,ox:v.ox,oy:v.oy};
}
function focusXianyang(){
  const m=mapMetrics();if(!m.s)return;
  const city=window.QXMAP_DATA.items.find(it=>it.rid===17&&it.kind==="capital");
  if(!city)throw new Error("咸阳 capital 数据缺失");
  qxDefaultCamera=true;zm=2.4;
  zx=m.fw/2-zm*(m.ox+(city.bx+city.bw/2)*m.s);
  zy=m.fh/2-zm*(m.oy+(city.by+city.bh/2)*m.s);
  applyZoom();
}
function clampPan(){
  const fw=mapFrame.clientWidth,fh=mapFrame.clientHeight;
  if(!fw||!fh){zx=0;zy=0;return;}
  const m=mapMetrics(),mw=W*m.s*zm,mh=H*m.s*zm;
  zx=mw<fw?(fw-mw)/2-m.ox*zm:Math.min(-m.ox*zm,Math.max(fw-(m.ox+W*m.s)*zm,zx));
  zy=mh<fh?(fh-mh)/2-m.oy*zm:Math.min(-m.oy*zm,Math.max(fh-(m.oy+H*m.s)*zm,zy));
}
function applyZoom(){
  const mz=minZoom();
  if(zm<mz)zm=mz;
  clampPan();
  const m=mapMetrics();if(!m.s)return;
  /* B2 · CSS 合成层相机（日月将沉 v175 同款）：.map-zoom 的 CSS 已预留
     transform-origin:0 0 + will-change:transform ⇒ 独立合成层，GPU 直接
     变换整层，拖动/缩放帧零重绘；静止后按新缩放比异步重栅格化。
     相机状态语义不变（zm/zx/zy，CSS px；qx-navkeys 顶注记载的旧实现即此式）。
     旧 qxCamera SVG attribute 相机每帧全量重绘巨矢量层，不再写入；
     qxCamera 保持恒等（toMap 的 CTM 兜底因此自动正确：CTM=无相机视口映射）。 */
  mapZoom.style.transform=`translate(${zx}px,${zy}px) scale(${zm})`;
}
/* B2 · rAF 合并（日月将沉 game.js:2357-2362 同款）：高频输入（拖动 mousemove、
   触摸板惯性滚轮、键盘 repeat）每帧只提交一次相机。schedules/commits 计数
   供 behavior-check 离线断言「4 次 schedule + 1 次 flush ⇒ commits=1」。 */
window.__qxDiag=window.__qxDiag||{schedules:0,commits:0};
let zoomCommitPending=false;
function scheduleZoomCommit(){
  window.__qxDiag.schedules++;
  if(zoomCommitPending)return;
  zoomCommitPending=true;
  requestAnimationFrame(function(){
    zoomCommitPending=false;
    window.__qxDiag.commits++;
    applyZoom();
  });
}
function toMap(cx,cy){
  /* 屏幕坐标 → SVG viewBox 坐标，三级回退（日月将沉 map-hit.js:135-192 同构）：
     ① 与渲染同源自算：frameCache 的 meet 几何 + 实时 zm/zx/zy 反解相机
        （applyZoom 写入 .map-zoom 的 translate(zx,zy)·scale(zm) 与此同源；
        SVG attribute 相机时代的 tx=(zx+(zm-1)*ox)/s 换算恰好化简为同一公式，
        故两种相机实现共用此式）：
        屏幕 x = rect.left + zx + zm*ox + mx*zm*s  ⇒
        mx = (cx - rect.left - zx - zm*ox) / (s*zm)。
        热路径不再调 getScreenCTM / getBoundingClientRect（自算还免掉每次
        点选的矩阵求逆——日月将沉 v169 的动机）。
     ② #qxCamera getScreenCTM 内核矩阵（自算不可用时兜底）。
     ③ 手算 meet + 相机反解（即时量取、不依赖缓存，极端兜底）。 */
  const v=frameCache();
  if(v&&v.s>0&&zm>0&&v.rect.width>0){
    const mx=(cx-v.rect.left-zx-zm*v.ox)/(v.s*zm);
    const my=(cy-v.rect.top-zy-zm*v.oy)/(v.s*zm);
    if(isFinite(mx)&&isFinite(my))return[mx,my];
  }
  const camera=document.getElementById("qxCamera");
  const ctm=camera&&camera.getScreenCTM&&camera.getScreenCTM();
  if(ctm){
    try{
      if(typeof DOMPoint==="function"){
        const p=new DOMPoint(cx,cy).matrixTransform(ctm.inverse());
        return[p.x,p.y];
      }
      const pt=svg.createSVGPoint();pt.x=cx;pt.y=cy;
      const p=pt.matrixTransform(ctm.inverse());
      return[p.x,p.y];
    }catch(e){/* 落到下面的兜底 */}
  }
  /* 兜底：按 meet 规则手算（仅无布局/无 CTM 时使用）。
     k 为 mapZoom 即时矩形的 meet 基线；相机按当前 zm/zx/zy 反解
     （旧版此处缺相机反解，zm>1 时会错位——本轮修正）。 */
  const r=mapZoom.getBoundingClientRect();
  const k=Math.min(r.width/W,r.height/H);
  if(!(k>0))return[0,0];
  const ox=(r.width-W*k)/2,oy=(r.height-H*k)/2;
  if(zm>0){
    const vx=(cx-r.left-ox)/k,vy=(cy-r.top-oy)/k;
    const tx=(zx+(zm-1)*ox)/k,ty=(zy+(zm-1)*oy)/k;
    return[(vx-tx)/zm,(vy-ty)/zm];
  }
  return[(cx-r.left-ox)/k,(cy-r.top-oy)/k];
}

/* ── 导航适配器（唯一状态拥有者仍是上面的 zm/zx/zy）────────────────
   键盘模块 qx-navkeys.js 只通过这五个函数说话，自己不存任何视口状态、
   不绑 wheel、不绑指针拖动、不自带钳制。全部是对既有 zm/zx/zy 的薄封装，
   因此键鼠走的是同一条 clamp + applyZoom 路径。 */
window.__qxNavDiag=window.__qxNavDiag||{};
window.__qxNav={
  readState:()=>({zm:zm,zx:zx,zy:zy,minZoom:minZoom(),maxZoom:4}),
  /* 单位：frameW/frameH 是 **CSS px**（pan() 消费的单位）；mapW/mapH 是当前可见的
     **地图单位**宽度（= frameW/zm）。占可见范围比例 = d/frameW，与 zoom 无关，
     所以方向键必须用 frame。
     上一版返回 frameW/zm（地图单位）却直接当 CSS px 用，导致 3x 时一步只移动
     可见宽度的 3.33%（42.3/1268）而不是 10%。 */
  viewportPx:()=>{const fw=mapFrame.clientWidth,fh=mapFrame.clientHeight;
    return {frameW:fw,frameH:fh,mapW:(fw||0)/zm,mapH:(fh||0)/zm,zm:zm};},
  setScale:(nextZm,anchor)=>{
    qxDefaultCamera=false;
    let nz=Math.max(minZoom(),Math.min(4,nextZm));
    if(anchor){const fr=mapFrame.getBoundingClientRect();
      const mx=anchor.cx-fr.left,my=anchor.cy-fr.top;
      zx=mx-(mx-zx)*(nz/zm);zy=my-(my-zy)*(nz/zm);}
    zm=nz;scheduleZoomCommit();return zm;},
  pan:(dxPx,dyPx)=>{qxDefaultCamera=false;zx+=dxPx;zy+=dyPx;scheduleZoomCommit();},
  reset:focusXianyang,
  focusXianyang:focusXianyang,
  commit:()=>{scheduleZoomCommit();}   /* B2：键盘 repeat 走 rAF 合并（每帧至多一次） */
};
