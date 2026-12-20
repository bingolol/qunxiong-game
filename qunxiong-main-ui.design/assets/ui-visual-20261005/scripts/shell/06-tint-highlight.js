/* qx · 模块化拆分 · scripts/06-tint-highlight.js
 * 职责：占领染色画布（dominion/annexedColor/vassalColor/tint/tctx/paintTint）与聚光高亮（hlCache/buildHighlight/paintHighlight，无全幅暗罩）
 * 逐字来源：preview/ui-map-nav-parity-20261004/index.html L746–L832（原内联主 <script> L505–L1362）
 * 经典 <script>（非 ES module，无 import/export）；与同一全局词法环境里的其余模块共享顶层 let/const/function。
 * 首行 "use strict"; 是拆分后每份各自补的指令（原单脚本首行指令），见 MANIFEST.structural_changes。
 * 本轮改动（MAP_REF_IMPROVE_20261020 Phase B，按日月将沉做法）：
 *   ① maskData 已改为 R 通道单字节数组（05 产出），paintTint/buildHighlight 的
 *      掩膜读取全部改为像素索引（不再 *4）；ImageData 写入（rd/ed/dd）仍按 RGBA 布局。
 *   ② buildHighlight 主扫/边缘扫改按 REGION_BBOX[id]±2 限定（日月将沉
 *      map-hit.js:283-319 buildHighlightCanvas 同款）：id 像素全在 bbox 内、
 *      邻域±1 在 bbox±1 内 ⇒ bbox±2 覆盖完备；无 bbox 时回退全图。
 * 本轮改动（MAP_REF_IMPROVE_20261020 Phase B3 点击性能，用户实测「点击选国左栏
 *   弹出仍有一点卡」）：#hitHighlight 已从 <image>（game-shell.html 同轮改为 <g>）。
 *   paintHighlight 矢量模式改为**直嵌 SVG path 片段**（radialGradient + 双描边 path），
 *   换国只重绘该国小块区域——不再生成/更换 1536×1024 整幅 SVG data URI image
 *   （那是 PERF_MAP trace 里点击 130-168ms 与 RasterTask 113ms 的主构成）；
 *   同国重复由 hlShownId 直接跳过。位图回退模式在 g 内包 <image> 承载 canvas 产物。
 * 本轮改动（MAP_REF_IMPROVE_20261020 Phase B4 悬停跨国性能，用户实测「光标移到其他国家
 *   疆域时选中框延迟很大」后授权全面检查）：
 *   P10 矢量高亮改**预建 path 池**：B3 版换国仍要 innerHTML 全量重建（几百 KB 大 d
 *      字符串 parse + DOM 重建 + 渐变 defs 重建都在热路径）。现每国 <g>（双 stroke path）
 *      建一次后 display:none 常驻 #hitHighlight，paintHighlight 只切 display；
 *      启动 600ms 后 hlPrewarmTick 每帧预建一国（32 帧铺满），未就绪 400ms 轮询。
 *      位图回退改常驻 <image> 节点 + href/display 切换，不再 innerHTML——池 g 与
 *      image 共存互不重建。
 *   P11 高亮填充由 radialGradient 改**纯色暖光** rgba(255,224,168,.18)（对齐日月将沉
 *      buildHighlightCanvas 纯色做法）：渐变栅格化需逐像素插值，大国大面积填充贵；
 *      金边双线（内深线 #080502 + 外亮线 #f2d89e）逐属性保留。视觉差异：中心亮光变
 *      均匀暖光——用户若裁决保留渐变观感，单跑 backup-r4/RESTORE-R4.ps1 -Apply 回退本轮。
 */
"use strict";
/* ── 占领染色（直辖朱砂 / 藩属赭金；视图切换按钮已移除，仅保留固定占领色） ── */
const dominion={};
const annexedColor=[188,72,44,215],vassalColor=[196,158,96,145];
const tint=mkCanvas(),tctx=tint.getContext("2d");

function paintTint(){
  /* 动态地图（qx-map.js）接管归属着色后，本函数不再画任何东西：
     它读的是本地 dominion 表，而归属的唯一真相源是 QX.ownerOf(state,rid)。
     保留空实现只为兼容既有调用点。 */
  if(window.QXMAP&&QXMAP.ready)return;
  if(!maskData)return;
  const img=tctx.createImageData(W,H),d=img.data;
  for(let i=0,p=0;i<maskData.length;i++,p+=4){
    const id=maskData[i];if(!terrById[id])continue;
    const col=dominion[id]===1?annexedColor:(dominion[id]===2?vassalColor:null);
    if(col){d[p]=col[0];d[p+1]=col[1];d[p+2]=col[2];d[p+3]=col[3];}
  }
  tctx.putImageData(img,0,0);
  $("#dominionTint").setAttribute("href",tint.toDataURL("image/png"));
}

/* ── 聚光 ── */
const hlCache={};
function buildHighlight(id){
  if(hlCache[id])return hlCache[id];
  /* B3：矢量模式已上移至 paintHighlight 直嵌 path；本函数只剩位图回退
     （QXMAP_VECTOR 缺失/无该 rid）时的全幅 canvas 产物，hlCache 照旧缓存。 */
  const rc=mkCanvas(),rx=rc.getContext("2d");
  const rimg=rx.createImageData(W,H),rd=rimg.data;
  let sx=0,sy=0,n=0;
  const inReg=new Uint8Array(W*H);
  /* bbox±2 限定扫描：REGION_BBOX 由 05 buildIndex 产出（rid→[x0,y0,x1,y1] 含端点）。
     id 的像素全在 bbox 内、其±1 邻域在 bbox±1 内 ⇒ ±2 覆盖完备（含端点即已 +1）；
     无 bbox 时回退全图（安全路径，行为同旧版）。 */
  const bb=REGION_BBOX[id];
  let x0=0,y0=0,x1=W-1,y1=H-1;
  if(bb){x0=Math.max(0,bb[0]-2);y0=Math.max(0,bb[1]-2);x1=Math.min(W-1,bb[2]+2);y1=Math.min(H-1,bb[3]+2);}
  for(let y=y0;y<=y1;y++){
    for(let x=x0;x<=x1;x++){
      const pi=y*W+x;
      if(maskData[pi]===id){
        rd[pi*4+3]=255;inReg[pi]=1;sx+=x;sy+=y;n++;
      }
    }
  }
  rx.putImageData(rimg,0,0);
  const c=mkCanvas(),x=c.getContext("2d");
  /* [MAP_SELECTED_NO_GLOBAL_DIM_PREVIEW_20261002 - planB] removed full-frame dim block:
     createRadialGradient(W/2,H/2,H*0.18,...) + 3 stops(0.50/0.60/0.72) + fillRect(0,0,W,H)
     cause: that fillRect covers W*H, darkening all non-selected area (measured nonZeroAlpha=100%).
     kept: destination-out punch-out below, source-in warm glow clipped to real selection,
           both-side edge lines, hlCache + toDataURL.
     restore: delete this comment block to return byte-exactly to backup-20261002/index.html. */
  x.globalCompositeOperation="destination-out";
  x.drawImage(rc,0,0);
  x.globalCompositeOperation="source-over";
  if(n>0){
    const cx=sx/n,cy=sy/n;
    const lc=mkCanvas(),lx=lc.getContext("2d");
    lx.drawImage(rc,0,0);
    lx.globalCompositeOperation="source-in";
    const rad=Math.max(W,H)*0.55;
    const glow=lx.createRadialGradient(cx,cy,0,cx,cy,rad);
    glow.addColorStop(0,"rgba(255,236,190,0.30)");
    glow.addColorStop(0.45,"rgba(255,224,168,0.16)");
    glow.addColorStop(1,"rgba(255,210,140,0.06)");
    lx.fillStyle=glow;lx.fillRect(0,0,W,H);
    x.drawImage(lc,0,0);
  }
  const dc=mkCanvas(),dx=dc.getContext("2d");
  const dimg=dx.createImageData(W,H),dd=dimg.data;
  const ec=mkCanvas(),ex=ec.getContext("2d");
  const eimg=ex.createImageData(W,H),ed=eimg.data;
  /* 边缘扫描同样限定在 bbox±2 的安全范围内（idx 像素索引、pi RGBA 字节下标不变） */
  const ey0=Math.max(1,y0),ey1=Math.min(H-2,y1),ex0=Math.max(1,x0),ex1=Math.min(W-2,x1);
  for(let y=ey0;y<=ey1;y++){
    const row=y*W;
    for(let px=ex0;px<=ex1;px++){
      const idx=row+px,pi=idx*4;
      const inHere=inReg[idx]===1;
      const nOut=!inReg[idx-1]||!inReg[idx+1]||!inReg[idx-W]||!inReg[idx+W];
      if(inHere&&nOut){ed[pi]=242;ed[pi+1]=216;ed[pi+2]=158;ed[pi+3]=255;}
      else if(!inHere&&(inReg[idx-1]||inReg[idx+1]||inReg[idx-W]||inReg[idx+W])){
        dd[pi]=8;dd[pi+1]=5;dd[pi+2]=2;dd[pi+3]=220;
      }
    }
  }
  ex.putImageData(eimg,0,0);dx.putImageData(dimg,0,0);
  x.drawImage(dc,0,0);x.drawImage(ec,0,0);
  hlCache[id]=c.toDataURL("image/png");
  return hlCache[id];
}
let hlShownId=null;   /* 矢量池当前已显示的 rid（位图回退模式恒为 null；同国重复零开销） */
/* B4 · P10 预建高亮 path 池：rid → <g>（纯色暖光 fill path + 金边外线 path），
   display:none 常驻 #hitHighlight。换国只切 display——大 d 的 parse/DOM 重建
   全部移出热路径（B3 版 innerHTML 每次换国都要重做，是跨国悬停延迟主因之一）。 */
const hlPool={};
let hlImg=null;       /* B4：位图回退的常驻 <image>（懒建一次，href/display 切换；不再 innerHTML） */
function hlBuild(rid){
  const d=window.QXMAP_VECTOR_DATA.regions[rid];
  const g=document.createElementNS("http://www.w3.org/2000/svg","g");
  g.style.display="none";
  const p1=document.createElementNS("http://www.w3.org/2000/svg","path");
  /* B4 · P11 纯色暖光（日月将沉纯色填充做法；原 radialGradient 大面积逐像素插值贵） */
  p1.setAttribute("fill","rgba(255,224,168,.18)");
  p1.setAttribute("stroke","#080502");
  p1.setAttribute("stroke-opacity",".86");
  p1.setAttribute("stroke-width","2");
  p1.setAttribute("fill-rule","evenodd");
  p1.setAttribute("d",d);
  const p2=document.createElementNS("http://www.w3.org/2000/svg","path");
  p2.setAttribute("fill","none");
  p2.setAttribute("stroke","#f2d89e");
  p2.setAttribute("stroke-width","1");
  p2.setAttribute("d",d);
  g.appendChild(p1);g.appendChild(p2);
  $("#hitHighlight").appendChild(g);
  hlPool[rid]=g;
  return g;
}
function paintHighlight(id){
  const hl=$("#hitHighlight");
  if(!hl)return;
  if(!id||!maskData)id=0;
  const regs=window.QXMAP_VECTOR&&window.QXMAP_VECTOR_DATA&&window.QXMAP_VECTOR_DATA.regions;
  if(id&&regs&&regs[id]){
    if(hlShownId===id)return;   /* 同国重复点击/悬停零开销 */
    if(hlShownId!=null&&hlPool[hlShownId])hlPool[hlShownId].style.display="none";
    if(hlImg)hlImg.style.display="none";   /* 隐藏位图回退残留层 */
    const g=hlPool[id]||hlBuild(id);        /* 已预建 → 纯 display 切换；未建 → 建一次 */
    g.style.display="";
    hlShownId=id;
    return;
  }
  /* 位图回退（QXMAP_VECTOR 缺失/无该 rid）或清空（id=0）：常驻 <image> 走
     href/display 切换（同串不重写 href，B2 同串跳过语义保留）；池 g 与 image
     共存互不重建——矢量/位图两分支来回切换不再产生 DOM 重建。 */
  if(hlShownId!=null&&hlPool[hlShownId])hlPool[hlShownId].style.display="none";
  hlShownId=null;
  if(!id){if(hlImg)hlImg.style.display="none";return;}
  if(!hlImg){
    hlImg=document.createElementNS("http://www.w3.org/2000/svg","image");
    hlImg.setAttribute("x","0");hlImg.setAttribute("y","0");
    hlImg.setAttribute("width","1536");hlImg.setAttribute("height","1024");
    hl.appendChild(hlImg);
  }
  const next=buildHighlight(id);
  if(hlImg.getAttribute("href")!==next)hlImg.setAttribute("href",next);
  hlImg.style.display="";
}
/* B4 · P10 预热：启动 600ms 后每帧预建一国（避让首屏渲染，32 帧铺满全池）；
   QXMAP_VECTOR_DATA 未就绪时 400ms 轮询重试。已由 paintHighlight 惰性建过的
   国家（!hlPool[rid]）跳过。池建满后悬停任意国都是纯 display 切换。 */
function hlPrewarmTick(){
  if(!(window.QXMAP_VECTOR&&window.QXMAP_VECTOR_DATA)){setTimeout(hlPrewarmTick,400);return;}
  const regs=window.QXMAP_VECTOR_DATA.regions;
  for(let rid=1;rid<=32;rid++){
    if(regs[rid]&&!hlPool[rid]){hlBuild(rid);requestAnimationFrame(hlPrewarmTick);return;}
  }
}
setTimeout(hlPrewarmTick,600);

