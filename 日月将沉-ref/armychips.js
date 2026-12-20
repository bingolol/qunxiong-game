/* 兵牌·进军箭头·战役气泡 覆盖层（v171）
   ——HTML 覆盖层贴 .map-safe-matte（与 svg 同盒，overflow:hidden 自动裁切）；
   定位用 MapHit.frameOf（排版空间）+ svg._view（渲染同源），假横屏旋转天然免疫。
   刷新：showMain 末尾调 window._refreshChips()；逐帧：_applyNow 调 window._syncChips()。 */
(function(){
  const KIND_G = {bu:'步', qi:'骑', shui:'舟', huo:'铳', pao:'炮', xiang:'象'};
  const PROV_ALIAS = {'关中':'陕西'};   // 旧档叛军键名兜底

  function svgEl(){ return document.querySelector('.asia-svg'); }

  /* 地图坐标 → matte 内排版像素（frameOf 已是排版空间，旋转无关）
     v174：f 由调用方一帧取一次传入——逐帧每牌各 gBCR 一次是布局抖动，低端机必卡 */
  function mapToMatte(svg, mx, my, f){
    const v = svg._view; if(!v || !v.s) return null;
    if(!f){ if(typeof MapHit==='undefined' || !MapHit.frameOf) return null; f = MapHit.frameOf(svg); }
    if(!f || !f.width || !f.height) return null;
    const vbW = (typeof MAP_W==='number'&&MAP_W)||1536, vbH = (typeof MAP_H==='number'&&MAP_H)||1024;
    const k = MapHit.sliceK(svg, f.width, f.height);
    const ox = (f.width - vbW*k)/2, oy = (f.height - vbH*k)/2;
    return [ ox + (mx*v.s + v.tx)*k, oy + (my*v.s + v.ty)*k, f ];
  }

  function ensureLayer(){
    const matte = document.querySelector('.map-safe-matte'); if(!matte) return null;
    let el = matte.querySelector('#armyChips');
    if(!el){
      el = document.createElement('div');
      el.id = 'armyChips'; el.className = 'army-chips';
      el.innerHTML = '<svg class="army-ol" id="armyOl" aria-hidden="true"></svg><div class="army-pins" id="armyPins"></div>';
      matte.appendChild(el);
    }
    return el;
  }

  /* —— 数据归集：读 S，产出 pins / arrows / bubbles —— */
  function collect(){
    const pins = [], arrows = [], bubbles = [];
    if(typeof S==='undefined' || !S || typeof PROV_LABELS==='undefined') return {pins, arrows, bubbles};
    // 明军兵牌（卫所额设未起募者不上图，免满图小牌）
    const byProv = {};
    ((S.forces&&S.forces.ming)||[]).forEach(u=>{
      if(!u || (u.men||0) < 0.5) return;
      if(u._garrison && !u._recruited) return;
      const pv = u.prov; if(!pv || !PROV_LABELS[pv]) return;
      (byProv[pv] = byProv[pv] || []).push(u);
    });
    Object.keys(byProv).forEach(pv=>{
      const us = byProv[pv].slice().sort((a,b)=>(b.men||0)-(a.men||0));
      const tot = us.reduce((a,u)=>a+(u.men||0), 0);
      const lowSup = us.some(u=>(u.supply||100)<35), lowMor = us.some(u=>(u.morale||100)<35);
      const tw = (typeof townOfProv==='function') ? townOfProv(pv) : null;   // v172 九边联动
      const twZb = tw && S.garrisons && S.garrisons[tw.id] && S.garrisons[tw.id].zb;
      pins.push({kind:'ming', prov:pv, xy:PROV_LABELS[pv], town:(tw?tw.name:'')+(twZb?'·镇将':''), twOn:!!twZb,
        units:us.slice(0,2), extra:us.length-2, tot:tot, warn:(lowSup||lowMor)});
    });
    // 叛军（灰黑牌）
    Object.entries((S.forces&&S.forces.rebels)||{}).forEach(([k,r])=>{
      if(!r || (r.men||0) < 0.5) return;
      const pv = PROV_LABELS[k] ? k : PROV_ALIAS[k];
      if(!pv || !PROV_LABELS[pv]) return;
      pins.push({kind:'reb', prov:pv, xy:[PROV_LABELS[pv][0], PROV_LABELS[pv][1]+16], men:r.men, name:r.name||'流寇'});
    });
    // 移防箭头（虚线·细）
    (S.marchQueue||[]).forEach(m=>{
      const a = PROV_LABELS[m.from], b = PROV_LABELS[m.to];
      if(a && b) arrows.push({a:a, b:b, war:false});
    });
    // 出征：进军箭头 + 战役气泡
    ['expedition','expedition2'].forEach(kk=>{
      const ex = S[kk]; if(!ex || !ex.tid) return;
      const at = (typeof WAR_AT!=='undefined' && WAR_AT[ex.tid]) || null; if(!at) return;
      const from = PROV_LABELS['京师(北直隶)'] || [816,353];
      arrows.push({a:from, b:at, war:true});
      let stage = '';
      try{
        const t = (typeof WAR_TARGETS!=='undefined' ? WAR_TARGETS : []).find(x=>x.id===ex.tid);
        const w = S.wars && S.wars[ex.tid];
        if(t) stage = t.stages[w ? w.stage : 0] || '决胜';
      }catch(_){}
      bubbles.push({xy:at, stage:stage, p:ex.p, men:ex.men, dushi:!!ex.dushi, mode:ex.mode});
    });
    return {pins, arrows, bubbles};
  }

  const esc = s=>String(s==null?'':s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  /* —— 重建图钉 DOM（数据变才调；逐帧只动 transform） —— */
  window._refreshChips = function(){
    const layer = ensureLayer(); if(!layer) return;
    const pinsBox = layer.querySelector('#armyPins'); if(!pinsBox) return;
    const data = collect();
    window._chipsData = data;
    let html = '';
    data.pins.forEach((p, i)=>{
      if(p.kind==='ming'){
        const rows = p.units.map(u=>
          '<span class="ac-row"><i>'+(u.id==='xinjun'?'新':(KIND_G[u.kind]||'兵'))+'</i>'+(Math.round((u.men||0)*10)/10)+'</span>').join('')
          + (p.extra>0 ? '<span class="ac-row ac-more">+'+p.extra+'</span>' : '');
        html += '<div class="ac-pin ac-ming'+(p.warn?' ac-warn':'')+(p.twOn?' ac-tw':'')+'" data-i="'+i+'" title="'+esc(p.prov)+'驻军 计'+(Math.round(p.tot*10)/10)+'万'+(p.town?' · '+esc(p.town):'')+'">'
          + rows + '</div>';
      } else {
        html += '<div class="ac-pin ac-reb" data-i="'+i+'" title="'+esc(p.name)+' '+p.men+'万">'
          + '<span class="ac-row"><i>贼</i>'+(Math.round(p.men*10)/10)+'</span></div>';
      }
    });
    data.bubbles.forEach((b, i)=>{
      const pc = (b.p==null) ? '?' : Math.round(b.p*100);
      html += '<div class="ac-bub" data-b="'+i+'" title="点我看军务册">'
        + '<span class="ac-bub-t">⚔ '+esc(b.stage||'出征')+'</span>'
        + '<span class="ac-bub-s">'+ (b.dushi?'督师自专 · ':'') + '胜算'+pc+'%</span></div>';
    });
    pinsBox.innerHTML = html;
    pinsBox.querySelectorAll('.ac-pin').forEach(el=>{
      el.addEventListener('click', e=>{
        e.stopPropagation();
        const p = data.pins[+el.dataset.i];
        if(p && typeof selectProvince==='function') selectProvince(p.prov);
      });
    });
    pinsBox.querySelectorAll('.ac-bub').forEach(el=>{
      el.addEventListener('click', e=>{
        e.stopPropagation();
        if(typeof showWar==='function') showWar();
      });
    });
    window._syncChips();
  };

  /* —— 逐帧同步：只写 transform / path d —— */
  window._syncChips = function(){
    const svg = svgEl(); const layer = document.getElementById('armyChips');
    const data = window._chipsData;
    if(!svg || !layer || !data) return;
    layer.classList.toggle('mini', svg.classList.contains('z-fu'));   // 放大看府界时兵牌收敛，防遮字
    /* v196b：逐帧勿再 gBCR——复用 _applyNow 的 300ms 框缓存（svg._frameC），
       府层显现后强制同步布局偏贵，逐帧量框是「州府层滑动变慢」的主因之一 */
    const frame = svg._frameC || ((typeof MapHit!=='undefined' && MapHit.frameOf) ? MapHit.frameOf(svg) : null);   // 一帧至多一次（缓存内零次）
    let fw = 0, fh = 0;
    const place = (el, xy, anchor)=>{
      const p = mapToMatte(svg, xy[0], xy[1], frame);
      if(!p){ el.style.display='none'; return null; }
      fw = p[2].width; fh = p[2].height;
      const x = p[0], y = p[1];
      if(x < -70 || y < -30 || x > p[2].width+70 || y > p[2].height+30){ el.style.display='none'; return null; }
      el.style.display = '';
      el.style.transform = 'translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) ' + anchor;
      return p;
    };
    const pinsBox = layer.querySelector('#armyPins');
    if(pinsBox){
      pinsBox.querySelectorAll('.ac-pin').forEach(el=>{
        const d = data.pins[+el.dataset.i]; if(!d) return;
        place(el, d.xy, 'translate(-50%,-100%)');
      });
      pinsBox.querySelectorAll('.ac-bub').forEach(el=>{
        const d = data.bubbles[+el.dataset.b]; if(!d) return;
        place(el, d.xy, 'translate(-50%,-165%)');
      });
    }
    // 箭头
    const ol = layer.querySelector('#armyOl');
    if(ol){
      if(fw && ((ol.width.baseVal.value|0) !== (fw|0))){ ol.setAttribute('width', fw); ol.setAttribute('height', fh); }
      let paths = '';
      data.arrows.forEach(ar=>{
        const pa = mapToMatte(svg, ar.a[0], ar.a[1], frame), pb = mapToMatte(svg, ar.b[0], ar.b[1], frame);
        if(!pa || !pb) return;
        const ax = pa[0], ay = pa[1], bx = pb[0], by = pb[1];
        const mx = (ax+bx)/2, my = (ay+by)/2;
        const dx = bx-ax, dy = by-ay, len = Math.hypot(dx,dy)||1;
        const bend = Math.min(40, len*0.18);
        const cx = mx - dy/len*bend, cy = my + dx/len*bend;
        paths += '<path d="M'+ax.toFixed(1)+','+ay.toFixed(1)+' Q'+cx.toFixed(1)+','+cy.toFixed(1)+' '+bx.toFixed(1)+','+by.toFixed(1)
          + '" class="'+(ar.war?'ac-arr-war':'ac-arr-mv')+'" marker-end="url(#'+(ar.war?'acHeadWar':'acHeadMv')+')"/>';
      });
      if(paths !== ol._last){
        ol._last = paths;
        ol.innerHTML = '<defs>'
          + '<marker id="acHeadMv" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0L8,4L0,8z" class="ac-head-mv"/></marker>'
          + '<marker id="acHeadWar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0,0L8,4L0,8z" class="ac-head-war"/></marker>'
          + '</defs>' + paths;
      }
    }
  };

  // 窗口尺寸变化兜底（旋转/拉窗）
  if(typeof window!=='undefined' && window.addEventListener){
    window.addEventListener('resize', ()=>{ try{ window._syncChips(); }catch(_){} });
  }
})();
