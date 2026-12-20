/* qx · 模块化拆分 · scripts/13-theme.js
 * 职责：壳配色主题：THEMES、applyShellTheme()、initTheme()（URL ?theme > localStorage > xuan-light）、主题按钮 / storage / postMessage 绑定
 * 逐字来源：preview/ui-map-nav-parity-20261004/index.html L1314–L1359（原内联主 <script> L505–L1362）
 * 经典 <script>（非 ES module，无 import/export）；与同一全局词法环境里的其余模块共享顶层 let/const/function。
 * 首行 "use strict"; 是拆分后每份各自补的指令（原单脚本首行指令），见 MANIFEST.structural_changes。
 */
"use strict";
/* ── 配色主题：URL ?theme= > localStorage > xuan-light ── */
const THEMES=[
  {id:"xuan",name:"A 玄墨",short:"玄墨"},
  {id:"jin",name:"B 鎏金",short:"鎏金"},
  {id:"qing",name:"C 石青",short:"石青"},
  {id:"zhu",name:"D 赭朱",short:"赭朱"},
  {id:"xuan-light",name:"E 素宣",short:"素宣"}
];
function applyShellTheme(id,silent){
  if(!THEMES.some(t=>t.id===id))id="xuan-light";
  document.documentElement.setAttribute("data-theme",id);
  document.body.setAttribute("data-theme",id);
  try{localStorage.setItem("qx-theme",id)}catch(e){}
  const btn=$("#btn-theme");
  const meta=THEMES.find(x=>x.id===id);
  if(btn&&meta){
    setToolLabel(btn,meta.short||"主题");
    btn.title="配色："+meta.name+" · 点击切换";
  }
  if(!silent&&meta)toast("配色 · "+meta.name);
}
(function initTheme(){
  let id=null;
  try{id=new URLSearchParams(location.search).get("theme")}catch(e){}
  if(id){
    try{localStorage.setItem("qx-theme",id)}catch(e){}
  }else{
    try{id=localStorage.getItem("qx-theme")}catch(e){}
  }
  applyShellTheme(id||"xuan-light",true);
})();
$("#btn-theme").addEventListener("click",()=>{
  const cur=document.body.getAttribute("data-theme")||"xuan-light";
  const i=THEMES.findIndex(t=>t.id===cur);
  applyShellTheme(THEMES[(i+1)%THEMES.length].id,false);
});
window.addEventListener("storage",e=>{
  if(e.key==="qx-theme"&&e.newValue)applyShellTheme(e.newValue,true);
});
window.addEventListener("message",e=>{
  if(e.data&&e.data.qxTheme)applyShellTheme(e.data.qxTheme,true);
});

/* （已移除：旧「顶栏资源随机跳动」假动画 —— 资源只随 qx-core 规则变动，
   变化时由 QXUI.diffRes → bumpRes 高亮。） */

