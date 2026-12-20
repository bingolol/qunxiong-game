/* 像素遮罩命中：色块 ID 即热区。高亮=整块压暗。 */
(function (global) {
  const W = () => (typeof MAP_W === 'number' ? MAP_W : 1536);
  const H = () => (typeof MAP_H === 'number' ? MAP_H : 1024);

  const state = {
    ready: false,
    loading: null,
    data: null, // Uint8Array length W*H
    hoverId: 0,
    selId: 0,
    hlCache: {}, // id -> ImageBitmap|HTMLCanvasElement
  };

  function names() {
    return typeof MAP_REGION_NAMES !== 'undefined' ? MAP_REGION_NAMES : [];
  }
  function kinds() {
    return typeof MAP_REGION_KINDS !== 'undefined' ? MAP_REGION_KINDS : [];
  }

  function loadMask() {
    if (state.ready) return Promise.resolve(true);
    if (state.loading) return state.loading;
    const url = typeof MAP_MASK === 'string' ? MAP_MASK : 'assets/map-region-mask.png';
    state.loading = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = W();
          c.height = H();
          const ctx = c.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(img, 0, 0, W(), H());
          const rgba = ctx.getImageData(0, 0, W(), H()).data;
          const data = new Uint8Array(W() * H());
          for (let i = 0, p = 0; i < data.length; i++, p += 4) data[i] = rgba[p]; // R channel = id
          state.data = data;
          state.ready = true;
          resolve(true);
        } catch (e) {
          console.error('map mask decode', e);
          resolve(false);
        }
      };
      img.onerror = () => {
        console.error('map mask load fail', url);
        resolve(false);
      };
      img.src = url;
    });
    return state.loading;
  }

  function idAt(x, y) {
    if (!state.data) return 0;
    x = x | 0;
    y = y | 0;
    if (x < 0 || y < 0 || x >= W() || y >= H()) return 0;
    return state.data[y * W() + x] | 0;
  }

  function nameOf(id) {
    const n = names();
    return id > 0 && id < n.length ? n[id] : '';
  }

  function kindOf(id) {
    const k = kinds();
    return id > 0 && id < k.length ? k[id] : '';
  }

  function regionAt(x, y) {
    const id = idAt(x, y);
    if (id) return { id, name: nameOf(id), kind: kindOf(id) };
    /* v152：满剌加、台湾等蕞尔小邦仅二三十像素，指下屡点不中——
       点空时吸附至二十四像素内最近的小邦（大省无须兜底，不误吸附）
       v169：琉球列岛散布水面，整链 bbox 116×88 超过 3600 被旧规则漏掉，点岛间海水=没反应。
       增白名单 SNAP_EXTRA：列岛/弹丸之地按各自半径吸附（点到框外沿的距离，不抢大省）。 */
    if (typeof MAP_REGION_BBOX !== 'undefined') {
      const SNAP_EXTRA = { '琉球': 64, '苦夷': 40, '台湾': 34, '满剌加': 30, '苏门答腊': 30, '爪哇': 30, '渤泥': 30, '丹老': 30, '琼州': 30 };
      let best = '', bestD = 1e9;
      for (const n in MAP_REGION_BBOX) {
        const b = MAP_REGION_BBOX[n];
        const w = b[2] - b[0], h = b[3] - b[1];
        const lim = (w * h > 3600) ? (SNAP_EXTRA[n] || 0) : Math.max(24, SNAP_EXTRA[n] || 0);
        if (!lim) continue;
        const cx = Math.max(b[0], Math.min(x, b[2])), cy = Math.max(b[1], Math.min(y, b[3]));
        const d = Math.hypot(x - cx, y - cy);
        if (d < lim && d < bestD) { bestD = d; best = n; }
      }
      if (best) {
        const bid = idByName(best);
        if (bid) return { id: bid, name: nameOf(bid), kind: kindOf(bid) };
      }
    }
    return null;
  }

  /* v169 共享几何：把"物理屏点 → 地图坐标"收拢成一套，渲染是 CSS 还是 attribute、
     手机 slice 裁切、fake-land/fake-port 假横屏旋转，全在这里消化。
     - slice：k 取 max，偏移为负=居中裁切；meet：k 取 min，偏移为正=居中留白。
     - 假横屏：body 绕屏心转 ±90°，rect 拿到的宽高是旋转后的——先反解回排版空间再算。 */
  function frameOf(svg) {
    /* v175：舆图变换上提到 .map-zoom-shell（HTML 合成层）后，svg 自身随壳缩放，
       量它会拿到缩放后的框——一律量不动的 matte 盒，命中与排版共用此框 */
    const host = (svg.closest && svg.closest('.map-safe-matte')) || svg;
    const r = host.getBoundingClientRect();
    const bcl = (typeof document !== 'undefined' && document.body && document.body.classList) || null;
    const rot = bcl && bcl.contains('fake-land') ? 1 : (bcl && bcl.contains('fake-port') ? -1 : 0);
    if (!rot) return { left: r.left, top: r.top, width: r.width, height: r.height, rot: 0 };
    const W = (typeof window !== 'undefined' && window.innerWidth) || 0;
    const H = (typeof window !== 'undefined' && window.innerHeight) || 0;
    const cxp = r.left + r.width / 2, cyp = r.top + r.height / 2;
    let clx, cly;
    if (rot === 1) { clx = W / 2 + (cyp - H / 2); cly = H / 2 - (cxp - W / 2); }
    else { clx = W / 2 - (cyp - H / 2); cly = H / 2 + (cxp - W / 2); }
    return { left: clx - r.height / 2, top: cly - r.width / 2, width: r.height, height: r.width, rot: rot };
  }
  function toLayoutPt(f, cx, cy) {
    if (!f.rot) return [cx, cy];
    const W = (typeof window !== 'undefined' && window.innerWidth) || 0;
    const H = (typeof window !== 'undefined' && window.innerHeight) || 0;
    if (f.rot === 1) return [W / 2 + (cy - H / 2), H / 2 - (cx - W / 2)];
    return [W / 2 - (cy - H / 2), H / 2 + (cx - W / 2)];
  }
  function sliceK(svg, w, h) {
    const vbW = W(), vbH = H();
    const slice = (svg.getAttribute('preserveAspectRatio') || '').indexOf('slice') >= 0;
    return slice ? Math.max(w / vbW, h / vbH) : Math.min(w / vbW, h / vbH);
  }

  /** client → map pixel: 优先用 _applyNow 存的 _view 自算（与渲染严格同源），
      其次 #vp screen CTM，最后手工 letterbox + 解析 transform */
  function clientToMap(svg, clientX, clientY) {
    if (!svg) return null;
    const v = svg._view;
    if (v && v.s > 0) {
      try {
        const f = frameOf(svg);
        if (f && f.width > 0 && f.height > 0) {
          const vbW = W(), vbH = H();
          const k = sliceK(svg, f.width, f.height);
          const ox = (f.width - vbW * k) / 2, oy = (f.height - vbH * k) / 2;
          const lp = toLayoutPt(f, clientX, clientY);
          const vx = (lp[0] - f.left - ox) / k, vy = (lp[1] - f.top - oy) / k;
          return [(vx - v.tx) / v.s, (vy - v.ty) / v.s];
        }
      } catch (_) {}
    }
    const vp = svg.querySelector('#vp') || svg;
    try {
      const ctm = vp.getScreenCTM && vp.getScreenCTM();
      if (ctm) {
        if (typeof DOMPointReadOnly !== 'undefined') {
          const p = new DOMPointReadOnly(clientX, clientY).matrixTransform(ctm.inverse());
          return [p.x, p.y];
        }
        if (svg.createSVGPoint) {
          const pt = svg.createSVGPoint();
          pt.x = clientX;
          pt.y = clientY;
          const p = pt.matrixTransform(ctm.inverse());
          return [p.x, p.y];
        }
      }
    } catch (_) {}
    // fallback: manual letterbox（slice 认切）+ parse #vp transform
    const vbW = W(),
      vbH = H();
    const f0 = frameOf(svg);
    const k = sliceK(svg, f0.width, f0.height);
    const ox = (f0.width - vbW * k) / 2;
    const oy = (f0.height - vbH * k) / 2;
    const lp0 = toLayoutPt(f0, clientX, clientY);
    let vx = (lp0[0] - f0.left - ox) / k;
    let vy = (lp0[1] - f0.top - oy) / k;
    let s = 1,
      tx = 0,
      ty = 0;
    if (vp && vp !== svg) {
      // v168：transform 已改 CSS 路线（GPU 合成），inline style 与 attribute 两处都要认
      const t = ((vp.style && vp.style.transform) || '') + ' ' + (vp.getAttribute('transform') || '');
      const m = /translate\(\s*([-\d.eE]+)(?:px)?[,\s]+([-\d.eE]+)(?:px)?\s*\)\s*scale\(\s*([-\d.eE]+)\s*\)/.exec(t);
      if (m) {
        tx = +m[1];
        ty = +m[2];
        s = +m[3] || 1;
      }
    }
    return [(vx - tx) / s, (vy - ty) / s];
  }

  function ensureHighlightLayer(svg) {
    let vp = svg.querySelector('#vp');
    if (!vp) return null;
    let img = vp.querySelector('#mapHitHighlight');
    if (!img) {
      img = document.createElementNS('http://www.w3.org/2000/svg', 'image');
      img.setAttribute('id', 'mapHitHighlight');
      img.setAttribute('x', '0');
      img.setAttribute('y', '0');
      img.setAttribute('width', String(W()));
      img.setAttribute('height', String(H()));
      img.setAttribute('pointer-events', 'none');
      img.style.opacity = '0.42';
      // insert above bg image, below labels
      const hot = vp.querySelector('.map-hotspots');
      if (hot) vp.insertBefore(img, hot);
      else vp.appendChild(img);
    }
    return img;
  }

  function ensureDominionTintLayer(svg) {
    let vp = svg.querySelector('#vp');
    if (!vp) return null;
    let img = vp.querySelector('#mapDominionTint');
    if (!img) {
      img = document.createElementNS('http://www.w3.org/2000/svg', 'image');
      img.setAttribute('id', 'mapDominionTint');
      img.setAttribute('x', '0');
      img.setAttribute('y', '0');
      img.setAttribute('width', String(W()));
      img.setAttribute('height', String(H()));
      img.setAttribute('pointer-events', 'none');
      img.style.opacity = '0.72';
      const hot = vp.querySelector('.map-hotspots');
      if (hot) vp.insertBefore(img, hot);
      else vp.appendChild(img);
    }
    return img;
  }

  /** Paint conquered regions Ming orange from mask IDs. statuses: {name: 'annexed'|'vassal'|'port'} */
  function paintDominionTint(svg, statuses) {
    const layer = ensureDominionTintLayer(svg);
    if (!layer || !state.data) return;
    statuses = statuses || {};
    const entries = Object.entries(statuses);
    if (!entries.length) {
      layer.removeAttribute('href');
      layer.removeAttribute('xlink:href');
      return;
    }
    const c = document.createElement('canvas');
    c.width = W();
    c.height = H();
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(W(), H());
    const d = img.data;
    const src = state.data;
    const idColors = {};
    for (const [name, st] of entries) {
      const id = idByName(name);
      if (!id) continue;
      // Ming orange for annexed; softer for vassal/port
      idColors[id] =
        st === 'annexed'
          ? [198, 145, 102, 210]
          : st === 'port'
            ? [196, 160, 112, 150]
            : [201, 168, 120, 140];
    }
    const ids = Object.keys(idColors).map(Number);
    if (!ids.length) {
      layer.removeAttribute('href');
      return;
    }
    for (let i = 0, p = 0; i < src.length; i++, p += 4) {
      const id = src[i];
      const col = idColors[id];
      if (!col) continue;
      d[p] = col[0];
      d[p + 1] = col[1];
      d[p + 2] = col[2];
      d[p + 3] = col[3];
    }
    ctx.putImageData(img, 0, 0);
    layer.setAttribute('href', c.toDataURL('image/png'));
  }

  function buildHighlightCanvas(id) {
    if (!state.data || !id) return null;
    if (state.hlCache[id]) return state.hlCache[id];
    const c = document.createElement('canvas');
    c.width = W();
    c.height = H();
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(W(), H());
    const d = img.data;
    const src = state.data;
    const bbox = (typeof MAP_REGION_BBOX !== 'undefined' && MAP_REGION_BBOX[nameOf(id)]) || null;
    let x0 = 0,
      y0 = 0,
      x1 = W() - 1,
      y1 = H() - 1;
    if (bbox) {
      x0 = Math.max(0, bbox[0] - 2);
      y0 = Math.max(0, bbox[1] - 2);
      x1 = Math.min(W() - 1, bbox[2] + 2);
      y1 = Math.min(H() - 1, bbox[3] + 2);
    }
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = y * W() + x;
        if (src[i] === id) {
          const p = i * 4;
          d[p] = 42;
          d[p + 1] = 16;
          d[p + 2] = 8;
          d[p + 3] = 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    state.hlCache[id] = c;
    return c;
  }

  function paintHighlight(svg, id) {
    const layer = ensureHighlightLayer(svg);
    if (!layer) return;
    if (!id) {
      layer.removeAttribute('href');
      layer.removeAttribute('xlink:href');
      return;
    }
    const c = buildHighlightCanvas(id);
    if (!c) return;
    const url = c.toDataURL('image/png');
    layer.setAttribute('href', url);
  }

  function setHover(svg, id) {
    state.hoverId = id | 0;
    const show = state.selId || state.hoverId;
    paintHighlight(svg, show);
  }

  function setSelected(svg, id) {
    state.selId = id | 0;
    paintHighlight(svg, state.selId || state.hoverId);
  }

  function clearSelected(svg) {
    state.selId = 0;
    paintHighlight(svg, state.hoverId);
  }

  function idByName(name) {
    const n = names();
    for (let i = 1; i < n.length; i++) if (n[i] === name) return i;
    return 0;
  }

  /** Bind hover/click on map svg. onPick(name, kind) — safe to call once per svg */
  function bindMapHits(svg, opts) {
    opts = opts || {};
    const onPick = opts.onPick || function () {};
    const onHover = opts.onHover || function () {};
    if (svg._mapHitBound) {
      svg._mapHitOnPick = onPick;
      svg._mapHitOnHover = onHover;
      loadMask().then(() => ensureHighlightLayer(svg));
      return;
    }
    svg._mapHitBound = true;
    svg._mapHitOnPick = onPick;
    svg._mapHitOnHover = onHover;
    let lastHover = '';

    loadMask().then(() => {
      ensureHighlightLayer(svg);
    });

    /* v169：命中坐标一律自算，不碰 getScreenCTM。
       渲染走 CSS transform（GPU 合成），判定用 _applyNow 存下的 (s,tx,ty) 手工反解——
       X5/老 WebView 的 CTM 不算 CSS transform，正是"点 A 出 B"的总根子之一；
       自算还省掉每次点选的矩阵求逆，低端机更跟手。
       getBoundingClientRect 300ms 缓存，按下/滚轮/捏合即刻作废。 */
    let _rect = null, _rectAt = 0;
    const _rectDrop = () => { _rect = null; };
    svg.addEventListener('pointerdown', _rectDrop, { passive: true });
    svg.addEventListener('wheel', _rectDrop, { passive: true });
    svg.addEventListener('touchmove', _rectDrop, { passive: true });
    if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('resize', _rectDrop, { passive: true });
    function hitFromEvent(e) {
      const v = svg._view;
      if (v && v.s > 0) {
        const now = Date.now();
        if (!_rect || now - _rectAt > 300) { try { _rect = frameOf(svg); } catch (_) { _rect = null; } _rectAt = now; }
        if (_rect && _rect.width > 0 && _rect.height > 0) {
          const vbW = W(), vbH = H();
          const k = sliceK(svg, _rect.width, _rect.height);
          const ox = (_rect.width - vbW * k) / 2, oy = (_rect.height - vbH * k) / 2;
          const lp = toLayoutPt(_rect, e.clientX, e.clientY);
          const vx = (lp[0] - _rect.left - ox) / k, vy = (lp[1] - _rect.top - oy) / k;
          const mx = (vx - v.tx) / v.s, my = (vy - v.ty) / v.s;
          const r = regionAt(mx, my); if (r) { r.x = mx; r.y = my; }
          return r;
        }
      }
      // 兜底：_view 尚未就绪（首帧前）时走内核矩阵
      const vp = svg.querySelector('#vp') || svg;
      try {
        const ctm = vp.getScreenCTM && vp.getScreenCTM();
        if (ctm) {
          const inv = ctm.inverse();
          if (typeof DOMPointReadOnly !== 'undefined') {
            const p = new DOMPointReadOnly(e.clientX, e.clientY).matrixTransform(inv);
            const r = regionAt(p.x, p.y); if (r) { r.x = p.x; r.y = p.y; }
            return r;
          }
          if (svg.createSVGPoint) {
            const pt = svg.createSVGPoint();
            pt.x = e.clientX; pt.y = e.clientY;
            const p = pt.matrixTransform(inv);
            const r = regionAt(p.x, p.y); if (r) { r.x = p.x; r.y = p.y; }
            return r;
          }
        }
      } catch (_) {}
      const pt = clientToMap(svg, e.clientX, e.clientY);
      if (!pt) return null;
      const r2 = regionAt(pt[0], pt[1]);
      if (r2) { r2.x = pt[0]; r2.y = pt[1]; }
      return r2;
    }

    svg.addEventListener(
      'mousemove',
      (e) => {
        if (!state.ready) return;
        const reg = hitFromEvent(e);
        const id = reg ? reg.id : 0;
        setHover(svg, id);
        const label = reg ? reg.name : '';
        if (label !== lastHover) {
          lastHover = label;
          (svg._mapHitOnHover || onHover)(label, reg ? reg.kind : '');
        }
      },
      { passive: true }
    );

    svg.addEventListener('mouseleave', () => {
      setHover(svg, 0);
      lastHover = '';
      (svg._mapHitOnHover || onHover)('', '');
    });

    svg.addEventListener('click', (e) => {
      if (window._mapMoved && Date.now() - window._mapMoved < 180) return;
      if (window._mapTapAt && Date.now() - window._mapTapAt < 500) return;   // v201：触屏手工命中已发——仍合成 click 的内核免双开
      const reg = hitFromEvent(e);
      if (!reg) return;
      e.stopPropagation();
      setSelected(svg, reg.id);
      (svg._mapHitOnPick || onPick)(reg.name, reg.kind, reg.x, reg.y);
    });
  }

  global.MapHit = {
    load: loadMask,
    idAt,
    regionAt,
    nameOf,
    kindOf,
    idByName,
    clientToMap,
    frameOf,
    toLayoutPt,
    sliceK,
    bindMapHits,
    setHover,
    setSelected,
    clearSelected,
    paintHighlight,
    paintDominionTint,
    state,
  };
})(typeof window !== 'undefined' ? window : globalThis);
