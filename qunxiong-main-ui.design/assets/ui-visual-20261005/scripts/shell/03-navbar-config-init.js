/* qx · 模块化拆分 · scripts/03-navbar-config-init.js
 * 职责：底栏导航元数据 NAV_ITEMS / PANEL_TITLES 与 initNavbar()（底栏 10 入口，徽章交 QXUI.decorateNavbar）
 * 逐字来源：preview/ui-map-nav-parity-20261004/index.html L619–L659（原内联主 <script> L505–L1362）
 * 经典 <script>（非 ES module，无 import/export）；与同一全局词法环境里的其余模块共享顶层 let/const/function。
 * 首行 "use strict"; 是拆分后每份各自补的指令（原单脚本首行指令），见 MANIFEST.structural_changes。
 */
"use strict";
/* ── 导航配置（数据驱动，增减只改这里） ──
   战国 Demo 十项：明代旧项（后宫/厂卫/好感）已按映射改为战国语境
   （国政/探报/邦交），市舶→关市，兵马→军备。 */
const NAV_ITEMS=[
  {key:"court",label:"大朝会",ico:"▣",emph:true},
  {key:"officials",label:"官员",ico:"◇"},
  {key:"state",label:"国政",ico:"◈"},
  {key:"intel",label:"探报",ico:"◉"},
  {key:"diplo",label:"邦交",ico:"✉"},
  {key:"army",label:"军备",ico:"⚔"},
  {key:"war",label:"军务",ico:"⚒"},
  {key:"trade",label:"关市",ico:"☗"},
  {key:"reform",label:"新政",ico:"⚙"},
  {key:"settle",label:"季末结算",ico:"▤",emph:true},
];
const PANEL_TITLES={
  court:"大朝会",officials:"官员",state:"国政",intel:"探报",
  diplo:"邦交",army:"军备",war:"军务",trade:"关市",
  reform:"新政",settle:"季末结算"
};

/* ── 初始化底部导航 ── */
function initNavbar(){
  const host=document.getElementById("navItems");
  NAV_ITEMS.forEach((item,idx)=>{
    const b=document.createElement("button");
    b.type="button";
    b.className="nav-item"+(item.emph?" emph":"")+(idx===0?" on":"");
    b.dataset.panel=item.key;
    b.innerHTML=`<span class="ico">${item.ico}</span>${item.label}`;
    b.addEventListener("click",()=>{
      host.querySelectorAll(".nav-item").forEach(x=>x.classList.remove("on"));
      b.classList.add("on");
      openPanel(item.key);
    });
    host.appendChild(b);
  });
  /* 徽章（待决朝议 / 政策待决 / 季报待看）由 qx-ui 绘制 */
  if(window.QXUI&&QXUI.decorateNavbar)QXUI.decorateNavbar();
}

