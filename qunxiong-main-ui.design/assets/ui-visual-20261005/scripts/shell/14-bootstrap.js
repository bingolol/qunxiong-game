/* qx · 模块化拆分 · scripts/14-bootstrap.js
 * 职责：唯一启动握手：启动就绪四条件判定 + boot()（mask 成功 ∧ 依赖解析走完 ∧ QXUI.boot ∧ QXMAP.init 齐备才**一次**初始化导航/消息/QXUI/地图）+ 50ms 单队列重试 + 启动门闸开闸（openMaskShellGate）
 * 逐字来源：preview/ui-map-nav-parity-20261004/index.html L1280–L1313 + L1360–L1361（原内联主 <script> L505–L1362）
 * 经典 <script>（非 ES module，无 import/export）；与同一全局词法环境里的其余模块共享顶层 let/const/function。
 * 首行 "use strict"; 是拆分后每份各自补的指令（原单脚本首行指令），见 MANIFEST.structural_changes。
 * 本轮改动（UI_MAP_MODULAR_STARTUP_FIX_PREVIEW_20261004）：启动只做一次 + 等真实依赖；其余逐字未动。
 * 本轮改动（UI_MAP_MODULAR_MASK_FAILURE_GUARD_20261004）：boot() 先无条件判 maskFailed
 *   （loaded=true 也不放过）并清掉唯一待执行的重试 timer；400 次上限超时时按 loaded
 *   给出具体 mask 原因。只动这两处，成功路径与 UI/map 调用体逐字未动。
 */
"use strict";
/* ── 启动：左栏默认窄态 ── */
/* 启动就绪的四道条件：
   ① mask 索引成功：loaded=true 且 maskFailed=false（05-mask-index.js）
   ② 原依赖解析阶段走完：15-startup-ready.js（入口 body 末尾，全部既有脚本之后）标记
   ③ qx-ui.js 的 QXUI.boot 真实可用
   ④ qx-map.js 的 QXMAP.init 真实可用
   旧实现只查 ①：图片先完成时会**先**插导航/消息、记一条「QXUI 未加载」，之后
   QXUI 到位也不再补启动（QXUI.boot 永远 0 次）。qx-ui.js / qx-map.js 是排在后面的
   经典脚本，晚到是正常加载序，不是失败；但也不能假定它们在 50ms 内必到 ——
   50ms 只是轮询间隔。缺依赖一律继续等；超出上限才如实报错并停止轮询，
   不用 typeof 守卫假装成功，也不把失败记成成功。
   bootDone 是一次启动闸门：就绪后重复调用 boot() / 再来 onload / 再 complete，
   都不再重复插导航、不再重复 QXUI.boot / QXMAP.init。 */
const BOOT_POLL_MS=50;              /* 轮询间隔，不是「依赖必到」的期限 */
const BOOT_MAX_POLLS=400;           /* 400×50ms≈20s：依赖真缺失/真报错时的如实上限 */
let bootDone=false,bootPolls=0,bootTimer=0,bootStopped=false;
function bootDepsMissing(){
  const miss=[];
  if(!(window.QXUI&&typeof QXUI.boot==="function"))miss.push("QXUI.boot（qx-ui.js）");
  if(!(window.QXMAP&&typeof QXMAP.init==="function"))miss.push("QXMAP.init（qx-map.js / qx-map-data.js）");
  return miss;
}
function bootDepsReady(){
  return bootDepsMissing().length===0;
}
/* mask 失败原因（本轮新增，只读观察，不改 05 的标记与日志）：
   05 已在 startMask 的 catch / naturalWidth=0 / onerror 三处如实打印原始异常；
   这里补一句「为什么不能启动」，把「图片没来 / 图片无效 / 门闸未开 /
   索引已建但绘制途中抛错」四类分开，避免 loaded=true 掩盖掉失败原因。 */
function bootMaskFailReason(){
  if(!maskImg.complete)return "mask 图片未完成加载（maskImg.complete 仍为 false，onload/onerror 都没来）";
  if(!maskImg.naturalWidth)return "mask 图片无效（naturalWidth=0：MASK_B64 缺失或 mask.png 404）";
  if(!maskStarted)return "mask 初始化未开始（门闸 maskShellReady="+(maskShellReady?"true":"false")+"）";
  return "mask 索引已建立（loaded=true）但初始化途中抛错，maskFailed=true；原始异常见上方 mask 初始化失败日志";
}
function bootPoll(){
  /* 仅一个待执行重试 timer：早触发/重复触发都不重复排队 */
  if(bootDone||bootStopped||bootTimer)return;
  bootTimer=setTimeout(function(){
    bootTimer=0;
    bootPolls++;
    if(bootPolls>=BOOT_MAX_POLLS){
      bootStopped=true;
      console.error("[game-shell] 启动中止："+(!loaded?"mask 索引尚未完成（loaded=false 且 maskFailed=false，图片事件始终没来）":"依赖未就绪 —— "+bootDepsMissing().join("、"))
        +((!loaded&&!bootDepsReady())?"；且依赖未就绪 —— "+bootDepsMissing().join("、"):"")
        +(bootParseDone?"":"；且 15-startup-ready.js 尚未执行（原依赖解析未走完）"));
      return;
    }
    boot();
  },BOOT_POLL_MS);
}
let bootParseDone=false;
function markScriptParseDone(){bootParseDone=true;}
function boot(){
  if(bootDone||bootStopped)return;   /* 一次启动：已启动或已停止都不再动 */
  /* mask 失败标记无条件先判，放在 loaded 之前：buildIndex 先置 loaded=true 再在
     paintTint 抛错时，loaded=true 会绕过失败检查（Codex 已复现 loaded=true/maskFailed=true
     仍启动 nav10/court4/UI1/map1）。停止时清掉唯一待执行的重试 timer。 */
  if(maskFailed){bootStopped=true;
    if(bootTimer){clearTimeout(bootTimer);bootTimer=0;}
    console.error("[game-shell] mask 未就绪（已标记失败），停止启动轮询："+bootMaskFailReason());return;}
  if(!loaded){bootPoll();return;}
  if(!bootParseDone||!bootDepsReady()){bootPoll();return;}
  bootDone=true;
  initNavbar();
  initMessages();
  leftRid=0;
  paintHighlight(0);
  /* 默认窄态，不自动展开 */
  $("#leftPanel").classList.add("is-collapsed");
  /* 规则层/UI 接线（qx-ui.js）：读档或新局、顶栏与面板渲染、自动打开待决朝议 */
  try{QXUI.boot();}
  catch(err){console.error("[game-shell] QXUI 启动失败：",err);}
  /* 动态归属地图：资源与掩膜就绪后初始化，再按 state.territory 画一次。
     失败时 QXMAP 自行回退到静态原图并在 #qxMapError 显示原因。 */
  try{
    QXMAP.init(function(ok){
      if(ok&&window.QXUI&&QXUI.state)QXMAP.render(QXUI.state);
      syncMapLabels();
    });
  }catch(err){console.error("[game-shell] QXMAP 初始化异常：",err);}
}
boot();

/* 全部 const/函数定义已完成 ⇒ 开启动门闸（05），回放门闸期间到达的 complete 图片。
   位置与作用同旧文件末尾的 `if(maskImg.complete)startMask();` 兜底（仍在 boot() 之后）。 */
openMaskShellGate();
