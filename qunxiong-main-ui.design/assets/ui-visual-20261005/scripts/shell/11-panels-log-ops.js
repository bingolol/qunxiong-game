/* qx · 模块化拆分 · scripts/11-panels-log-ops.js
 * 职责：面板 openPanel()/closePanel() 与 #mClose / #modal / Escape 绑定；pushLog()/guessChannel() 消息路由与 OP_GUIDE 旧占位按钮降级
 * 逐字来源：preview/ui-map-nav-parity-20261004/index.html L1163–L1223（原内联主 <script> L505–L1362）
 * 经典 <script>（非 ES module，无 import/export）；与同一全局词法环境里的其余模块共享顶层 let/const/function。
 * 首行 "use strict"; 是拆分后每份各自补的指令（原单脚本首行指令），见 MANIFEST.structural_changes。
 */
"use strict";
/* 旧 #detail 事件已迁移至左栏，此处移除 */

/* ── 导航模态（qx-ui 已接管十个战国面板；此处保留兜底骨架） ── */
function openPanel(key){
  if(window.QXUI&&QXUI.renderPanel&&QXUI.renderPanel(key))return;
  $("#mTitle").textContent=PANEL_TITLES[key]||key;
  $("#mSub").textContent="PANEL · "+String(key).toUpperCase();
  $("#mBody").innerHTML=`<div class="placeholder">「${PANEL_TITLES[key]||key}」<br>规则层未就绪（qx-ui.js 未加载）</div>`;
  $("#modal").classList.add("on");
  /* 底栏同步 on 状态 */
  document.querySelectorAll("#navItems .nav-item").forEach(el=>{
    el.classList.toggle("on",el.dataset.panel===key);
  });
  /* 模态打开时收起左栏免得出神 */
  collapseLeft();
}
function closePanel(){
  $("#modal").classList.remove("on");
  document.querySelectorAll("#navItems .nav-item").forEach(x=>x.classList.remove("on"));
}
$("#mClose").addEventListener("click",closePanel);
$("#modal").addEventListener("click",e=>{if(e.target===$("#modal"))closePanel();});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){
    if($("#modal").classList.contains("on")){closePanel();return;}
    collapseLeft();
  }
});

/* ── 左栏操作（消息路由到对应消息框） ── */
function pushLog(html,channel){
  /* 默认朝廷→court，军务→border，后宫/厂卫→palace；必须声明 ch（严格模式下
     赋值未声明变量会抛 ReferenceError，导致左栏操作中断、数值不写入）。 */
  const ch=channel||guessChannel(html);
  pushMsg(ch,"动",html,null);
}
function guessChannel(html){
  if(/后|宫|妃|秀|宦|厂|卫|词|绅|党/.test(html))return "palace";
  if(/兵|战|军|边|辽|狄|戎|齐|秦|楚|晋|燕|蜀|吴|越|闽|夷|藩|征战|寇|防|戍/.test(html))return "border";
  return "court";
}
/* ── 左栏旧演示按钮：全部停用数值写入，仅解释并指引真实面板 ──
   （旧逻辑只改 NATIONS 展示值并写日志，与规则层无关，已整合移除。） */
const OP_GUIDE={
  recruit:["募兵","真实「募兵」在「国政」面板（耗 AP/银/粮，受四资源校验）"],
  move:["移防","首版演示无移防机制（武将/编制未定稿）"],
  relief:["赈济","真实「赈济」在「国政」面板"],
  rebel:["平叛","首版演示无平叛机制；冲突见「军务」"],
  general:["换将","首版演示未设武将"],
  edict:["下旨","朝议与决策在「大朝会 / 国政 / 新政」面板"],
  inspect:["巡视","首版演示无巡视机制"],
  more:["更多","旧扩展占位已停用"],
};
$$("[data-op]").forEach(btn=>{
  btn.addEventListener("click",()=>{
    const g=OP_GUIDE[btn.dataset.op];
    if(!g)return;
    toast(`「${g[0]}」已由规则层接管 · ${g[1]}`);
  });
});

