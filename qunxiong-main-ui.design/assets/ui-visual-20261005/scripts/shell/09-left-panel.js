/* qx · 模块化拆分 · scripts/09-left-panel.js
 * 职责：左栏刷新 syncLeft()、占领停用态 refreshOcc()、expandLeft()/collapseLeft()（窄/宽两态切换与清空）
 * 逐字来源：preview/ui-map-nav-parity-20261004/index.html L971–L1059（原内联主 <script> L505–L1362）
 * 经典 <script>（非 ES module，无 import/export）；与同一全局词法环境里的其余模块共享顶层 let/const/function。
 * 首行 "use strict"; 是拆分后每份各自补的指令（原单脚本首行指令），见 MANIFEST.structural_changes。
 */
"use strict";
/* ── 左栏刷新 ── */
function syncLeft(t){
  if(!t)return;
  leftRid=t.rid;
  /* 宽态内容 */
  $("#pName").textContent=t.name;
  $("#headName").textContent=t.name;
  $("#pSub").textContent=`所属政权 · ${domLabel(t.rid)==="本土"?"本国直辖":domLabel(t.rid)}`;
  $("#pBlurb").textContent=t.blurb;
  $("#pPop").textContent=t.pop||"—";
  $("#pMorale").textContent=`${t.morale} · 静态风闻`;
  const mb=$("#pMoraleBar");
  mb.querySelector("i").style.width=t.morale+"%";
  mb.className="meter "+barCls("morale",t.morale);
  $("#pUnrest").textContent=String(t.unrest);
  $("#pFort").textContent=String(t.fort||"—");
  $("#pDisaster").textContent=t.unrest>=40?"流民":"无";
  $("#pTax").textContent="—";
  $("#pGarrison").textContent="—";
  $("#pGeneral").textContent="— 首版未设武将";
  /* 窄态显示选中疆域关键信息 */
  $("#miniName").textContent=t.name;
  $("#miniRule").textContent=domLabel(t.rid);
  $("#miniMorale").textContent=t.morale;
  $("#miniUnrest").textContent=t.unrest;
  $("#miniMen").textContent=(t.men||0)+"万";
  const occText=domLabel(t.rid);
  const occEl=$("#miniOcc");
  occEl.textContent=occText;
  occEl.className="mocc"+(domLabel(t.rid)==="本土"?" is-direct":"");
  /* 占领状态 */
  refreshOcc(t.rid);
  /* 驻军列表 */
  const fl=$("#pForces");
  if(t.kind==="prov"){
    fl.innerHTML=`
      <div class="force"><span class="fn">${t.name}部伍</span><span class="fv">${(t.men*0.6).toFixed(1)} 万</span></div>
      <div class="force"><span class="fn">机动力量</span><span class="fv">${(t.men*0.3).toFixed(1)} 万</span></div>
      <div class="force"><span class="fn">城防丁壮</span><span class="fv">${((t.fort||3)*0.5).toFixed(1)} 万</span></div>`;
  }else{
    fl.innerHTML=`<div class="force"><span class="fn">控弦之士</span><span class="fv">${t.men} 万</span></div>`;
  }
  /* 情报层（qx-ui）：覆盖兵力/税粮等为真实规则口径（他国=估计值） */
  if(window.QXUI&&QXUI.enrichLeft)QXUI.enrichLeft(t);
  paintHighlight(t.rid);
  /* 标记为已选中（窄态显示信息），不自动展开 */
  $("#leftPanel").classList.add("is-selected");
}
function refreshOcc(rid){
  if(!rid)return;
  const btn=$("#pOccBtn"),st=$("#pOccState");
  /* 首版演示无占领机制：保持停用并给出说明（旧「演示占领」不再改写地图） */
  if(btn){btn.disabled=true;btn.textContent="占 领";
    btn.title="首版演示无占领机制（旧「演示占领」已停用）；国家仍可点选查看情报层级。";}
  if(st)st.textContent="首版无占领机制";
}
/* ── 折叠/展开 ── */
function expandLeft(){
  if(!leftRid)return;
  const p=$("#leftPanel"),app=$("#app");
  p.classList.remove("is-collapsed");
  p.classList.add("is-expanded");
  p.classList.add("is-selected");
  app.classList.add("is-left-wide");
}
function collapseLeft(forceClear=false){
  const p=$("#leftPanel"),app=$("#app");
  /* 宽→窄：保留选中状态，仅收起宽栏 */
  if(!forceClear&&p.classList.contains("is-expanded")){
    p.classList.remove("is-expanded");
    p.classList.add("is-collapsed");
    app.classList.remove("is-left-wide");
    return;
  }
  /* 窄(已选)→空：清除选中，回到指引 */
  p.classList.remove("is-expanded","is-selected");
  p.classList.add("is-collapsed");
  app.classList.remove("is-left-wide");
  $("#miniName").textContent="未选";
  $("#miniRule").textContent="—";
  $("#miniMorale").textContent="—";
  $("#miniUnrest").textContent="—";
  $("#miniMen").textContent="—";
  $("#miniOcc").textContent="无";
  $("#miniOcc").className="mocc";
  leftRid=0;
  paintHighlight(0);
}

