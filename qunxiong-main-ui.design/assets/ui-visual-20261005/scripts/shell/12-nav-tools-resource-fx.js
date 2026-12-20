/* qx · 模块化拆分 · scripts/12-nav-tools-resource-fx.js
 * 职责：底栏工具按钮（存/读/横竖屏/音效/图例/窄屏消息总览）与顶栏资源闪动 bumpRes()
 * 逐字来源：preview/ui-map-nav-parity-20261004/index.html L1224–L1279（原内联主 <script> L505–L1362）
 * 经典 <script>（非 ES module，无 import/export）；与同一全局词法环境里的其余模块共享顶层 let/const/function。
 * 首行 "use strict"; 是拆分后每份各自补的指令（原单脚本首行指令），见 MANIFEST.structural_changes。
 */
"use strict";
/* Only change the label text; keep wrappers, icons, badges and their listeners intact. */
function setToolLabel(button,label){
  if(!button)return;
  const face=button.querySelector(".plaque-face")||button;
  const explicit=face.querySelector("[data-qx-tool-label]");
  if(explicit){explicit.textContent=label;return;}
  function findText(node){
    for(const child of node.childNodes){
      if(child.nodeType===3&&child.nodeValue.trim())return child;
      if(child.nodeType===1&&!child.matches(".ico,.bdg,.v6-todo,[aria-hidden='true'],svg")){
        const text=findText(child);if(text)return text;
      }
    }
    return null;
  }
  const text=findText(face);
  if(text)text.nodeValue=label;
  else face.insertBefore(document.createTextNode(label),face.firstChild);
}
/* ── 工具条 ── */
$("#btn-save").addEventListener("click",()=>{
  if(window.QXUI)QXUI.save();else toast("存档不可用（qx-ui 未加载）");
});
$("#btn-load").addEventListener("click",()=>{
  if(window.QXUI)QXUI.loadManual();else toast("读档不可用（qx-ui 未加载）");
});
$("#btn-orient").addEventListener("click",function(){
  this.classList.toggle("on");
  setToolLabel(this,this.classList.contains("on")?"屏·横":"屏·竖");
  toast(this.classList.contains("on")?"竖屏布局（占位）":"横屏布局");
});
$("#btn-audio").addEventListener("click",function(){
  this.classList.toggle("on");
  setToolLabel(this,this.classList.contains("on")?"乐·开":"乐·关");
});
$("#btn-help").addEventListener("click",()=>{
  $("#mTitle").textContent="图例";
  $("#mSub").textContent="LEGEND · 战国 Demo";
  $("#mBody").innerHTML=`
    <div style="font-size:13px;line-height:2.1;color:var(--ink-2)">
      <div><b style="color:var(--ink)">顶栏四资源</b> · 银两 / 粮仓 / 兵力 / 名望，任一归零 → 秦灭亡</div>
      <div><b style="color:var(--ink)">行动力</b> · 每季 3 点（耗尽只限本季，不结束游戏）</div>
      <div><b style="color:var(--ink)">朝议</b> · 不耗行动力，全部处理才能进下一季（大朝会）</div>
      <div><b style="color:var(--ink)">政策</b> · 提出→官员表态→推进/暂缓，效果下一季生效（新政）</div>
      <div><b style="color:var(--ink)">情报</b> · 风闻 → 使者 → 探报，他国只显示估计值（探报/左栏）</div>
      <div style="margin-top:8px;color:var(--ink-3)">悬停聚光 · 点击同步左栏 · 底栏开面板 · 「季末结算」推进回合</div>
      <div style="color:var(--ink-3)">演示数值尚未定稿 · 见 docs/DEMO_PARAMS.md</div>
    </div>`;
  $("#modal").classList.add("on");
});
/* 窄屏：右栏三消息框被收起（display:none），此处给同一份信息一个入口 */
$("#btn-msgs").addEventListener("click",()=>{
  const section=(ch,title)=>{
    const el=document.getElementById("body"+ch[0].toUpperCase()+ch.slice(1));
    const inner=el&&el.innerHTML?el.innerHTML:'<div class="msg-item">暂无消息</div>';
    return `<div class="sec">${title}<span class="sec-line"></span></div>${inner}`;
  };
  $("#mTitle").textContent="消息";
  $("#mSub").textContent="MESSAGES · 朝廷 / 边报 / 宫中";
  $("#mBody").innerHTML=
    section("court","朝廷动向")+section("border","边报军情")+section("palace","宫中与内情");
  $("#modal").classList.add("on");
  document.querySelectorAll("#navItems .nav-item").forEach(x=>x.classList.remove("on"));
  collapseLeft();
});
$("#modal").addEventListener("click",e=>{if(e.target===$("#modal"))closePanel();});

/* ── 资源闪一下 ── */
function bumpRes(key){
  const el=$("#res-"+key);
  if(!el)return;
  el.style.transition="none";el.style.color="#ffe080";
  requestAnimationFrame(()=>{el.style.transition="color .5s";el.style.color="";});
}

