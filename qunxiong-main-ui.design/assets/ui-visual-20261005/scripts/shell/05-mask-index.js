/* qx · 模块化拆分 · scripts/05-mask-index.js
 * 职责：掩膜与索引：maskCanvas/maskImg、maskData/terrById/SNAP/REGION_BBOX/loaded、buildIndex()、startMask()（onload + complete 双触发、幂等、失败标记）、idAt()、启动门闸 maskShellReady/openMaskShellGate()
 * 逐字来源：preview/ui-map-nav-parity-20261004/index.html L701–L745（原内联主 <script> L505–L1362）
 * 经典 <script>（非 ES module，无 import/export）；与同一全局词法环境里的其余模块共享顶层 let/const/function。
 * 首行 "use strict"; 是拆分后每份各自补的指令（原单脚本首行指令），见 MANIFEST.structural_changes。
 * 本轮改动（UI_MAP_MODULAR_STARTUP_FIX_PREVIEW_20261004）：只加启动门闸，其余逐字未动。
 * 本轮改动（MAP_REF_IMPROVE_20261020 Phase B，按日月将沉做法）：
 *   ① mctx 补 willReadFrequently:true（日月将沉 map-hit.js:33 同款）；
 *   ② maskData 由 RGBA 全量改为一次性抽 R 通道进 Uint8Array（日月将沉 map-hit.js:35-37
 *      同款：解码一次后所有命中只查 1 字节/像素数组；消费点 06/ocean 同步改造）；
 *   ③ buildIndex 顺带算 REGION_BBOX（rid→[x0,y0,x1,y1] 含端点），供 06-tint-highlight.js
 *      高亮按 bbox±2 限定扫描（日月将沉 map-hit.js:298-304 + MAP_REGION_BBOX 同款）。
 */
"use strict";
/* ── mask ── */
const maskCanvas=mkCanvas(),mctx=maskCanvas.getContext("2d",{willReadFrequently:true});
const maskImg=new Image();
maskImg.src=(typeof MASK_B64!=="undefined")?"data:image/png;base64,"+MASK_B64:"mask.png";
let maskData=null,terrById={},SNAP={},REGION_BBOX={},loaded=false;

function buildIndex(){
  /* R 通道一次性提取进 Uint8Array（mask.png 实测通道布局 R=rid,G=0,B=0,A=255）。
     解码仅此一次，命中路径只查数组，绝不重复 getImageData。 */
  const rgba=mctx.getImageData(0,0,W,H).data;
  maskData=new Uint8Array(W*H);
  for(let i=0,p=0;i<maskData.length;i++,p+=4)maskData[i]=rgba[p];
  NATIONS.forEach((t,i)=>{
    const rid=i+1;t.rid=rid;terrById[rid]=t;
    SNAP[rid]=(t.men<=4||/^(郑|曹|鲁|宋|周|巴|琉球)$/.test(t.name))?28:18;
  });
  /* REGION_BBOX：每个 rid 的像素外接框（含端点）。一次全图扫描，启动期仅此一遍；
     06 的 buildHighlight 用它把主扫/边缘扫限制在 bbox±2 内（不再全图 1.57M×2 遍）。 */
  REGION_BBOX={};
  for(let y=0;y<H;y++){
    const row=y*W;
    for(let x=0;x<W;x++){
      const rid=maskData[row+x];
      if(!rid)continue;
      const b=REGION_BBOX[rid];
      if(!b)REGION_BBOX[rid]=[x,y,x,y];
      else{if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y;}
    }
  }
  loaded=true;paintTint();paintHighlight(0);
}
/* mask 初始化：onload 与 complete 都走 startMask，且必须等 tint/tctx/hlCache
   等 const 声明之后才可执行（缓存命中时 complete 已为 true，早调用会 TDZ 报错）。
   由 14-bootstrap.js 在全部 const/函数定义完成后调 openMaskShellGate() 开闸并回放。
   ── 启动门闸（本轮新增）────────────────────────────────────────────
   经典 <script> 由文档序逐个解析执行，mask.png 完全可能在 05 与 06 之间就
   onload（缓存命中或已解码）。此时 paintTint/paintHighlight 还没定义：照旧进
   buildIndex 会先置 maskStarted/loaded，再在 paintTint 抛 ReferenceError，catch
   又把 maskFailed 置真 —— 一张**有效**图片被当成失败，且此后无法重试。
   故门闸未开时有效图片只登记、不执行：不进 buildIndex、不置 maskStarted/loaded、
   也不算失败（脚本加载间隙不是错误）。开闸后由 openMaskShellGate() 统一回放。
   真失败（naturalWidth=0 / onerror）仍照旧标 maskFailed，两条分支互不遮蔽。 */
let maskStarted=false, maskFailed=false, maskShellReady=false;
function startMask(){
  if(maskStarted)return;
  if(!maskImg.complete)return;
  if(!maskImg.naturalWidth){
    if(!maskFailed){maskFailed=true;
      console.error("[game-shell] mask 图片加载失败 naturalWidth=0（MASK_B64 缺失或 mask.png 404）");}
    return;
  }
  if(!maskShellReady)return;   /* 门闸未开：有效图片等开闸回放，不当失败、不算已开始 */
  maskStarted=true;
  try{
    mctx.drawImage(maskImg,0,0);
    buildIndex();
  }catch(err){
    maskFailed=true;
    console.error("[game-shell] mask 初始化失败：",err);
  }
}
maskImg.onload=startMask;
maskImg.onerror=()=>{maskFailed=true;console.error("[game-shell] mask 图片 onerror");};

/* 启动门闸开闸：只由 14-bootstrap.js 在全部 const/函数定义完成后调用一次。
   开闸后若图片已 complete（缓存命中，或门闸期间到达的 onload）立即 startMask()；
   门闸期间若图片真失败（maskFailed）则不回放，仍按失败停止等待。 */
function openMaskShellGate(){
  if(maskShellReady)return;
  maskShellReady=true;
  if(maskImg.complete&&!maskFailed)startMask();
}

function idAt(x,y){
  x|=0;y|=0;
  if(!maskData)return 0;
  if(x<0||y<0||x>=W||y>=H)return 0;
  return maskData[y*W+x];   /* R 通道单字节数组：下标即像素索引（无需 *4） */
}
