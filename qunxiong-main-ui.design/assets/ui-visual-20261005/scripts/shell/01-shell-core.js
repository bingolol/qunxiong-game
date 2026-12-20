/* qx · 模块化拆分 · scripts/01-shell-core.js
 * 职责：壳内核：严格模式指令、画布常量 W/H、DOM 快捷 $ / $$ / el()、SVG 双层国界挂载、mkCanvas、toast、fmtN
 * 逐字来源：preview/ui-map-nav-parity-20261004/index.html L506–L548（原内联主 <script> L505–L1362）
 * 经典 <script>（非 ES module，无 import/export）；与同一全局词法环境里的其余模块共享顶层 let/const/function。
 * 首行 "use strict"; 是拆分后每份各自补的指令（原单脚本首行指令），见 MANIFEST.structural_changes。
 */
"use strict";
/* ══════════════════════════════════════
   群雄 · 主框架：壳 UI + 地图交互
   ══════════════════════════════════════ */
const W=1536,H=1024;
const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
function el(n,attrs,parent){
  const e=document.createElementNS("http://www.w3.org/2000/svg",n);
  for(const k in attrs)e.setAttribute(k,attrs[k]);
  if(parent)parent.appendChild(e);return e;
}

/* ── long: SVG 双层国界（替代 map-borders.png） ── */
(function mountBorders(){
  const g=document.getElementById("borderLayer");
  if(!g||typeof MAP_BORDERS==="undefined")return;
  const layers=[
    {d:MAP_BORDERS.PROV_BORDER_D,stroke:"#6c5020","stroke-width":3.2},
    {d:MAP_BORDERS.PROV_BORDER_D,stroke:"#2e1e0d","stroke-width":1.1},
    {d:MAP_BORDERS.NAT_BORDER_D, stroke:"#6c1a10","stroke-width":3.6},
    {d:MAP_BORDERS.NAT_BORDER_D, stroke:"#d8402f","stroke-width":1.5},
  ];
  layers.forEach(a=>{
    if(!a.d)return;
    el("path",{d:a.d,stroke:a.stroke,"stroke-width":a["stroke-width"],
      fill:"none","stroke-linejoin":"round","stroke-linecap":"round",
      "pointer-events":"none"},g);
  });
})();
function mkCanvas(w=W,h=H){const c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function toast(msg){
  const box=$("#toasts");const d=document.createElement("div");
  d.className="toast";d.textContent=msg;box.appendChild(d);
  setTimeout(()=>d.classList.add("is-out"),2000);
  setTimeout(()=>d.remove(),2400);
}
function fmtN(n){
  if(typeof n==="string")return n;
  if(n>=10000)return (Math.round(n/1000)/10).toFixed(1).replace(/\.0$/,"")+"万";
  return String(Math.round(n*10)/10);
}

