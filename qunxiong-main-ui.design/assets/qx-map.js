/* 群雄 · 动态归属地图渲染器（qx-map.js）
 * ------------------------------------------------------------------
 * 归属的唯一真相源是 QX.ownerOf(state, rid) / state.territory.owner。
 * 本文件**不保存任何归属状态**，只是把它画出来；因此不存在第二套 owners。
 *
 * file:// 约束：全部资源走相对路径 <img> / <script>，不用 fetch / XHR /
 * import()，因此双击 HTML 直接开也能跑。
 *
 * 分层（叠在原页面 SVG 上，坐标与原图一致 1536x1024）：
 *   mapBg         中性米黄宣纸地形（含海岸线与「春秋争霸」题款）
 *   dominionTint  本文件画的：L1 纯平色 + 异 owner 陆界红线 + 文字
 *   hitHighlight  原页面的聚光层（未改动）
 */
(function (global) {
  "use strict";

  var D = global.QXMAP_DATA;
  var W = 1536, H = 1024;

  var API = {
    ready: false,
    failed: false,
    error: null,
    stats: { repaints: 0, lastMs: 0, nations: 0, glyphs: 0, labels: null },
    _sig: null
  };
  if (!D) { API.failed = true; API.error = "QXMAP_DATA 缺失（qx-map-data.js 未加载）"; }

  /* ── 颜色 ───────────────────────────────────────────────── */
  var PAPER = [237, 229, 211], INK = [29, 28, 26], RED = [216, 64, 47];
  function wash(pig) {
    // 0.50 纸 + 0.50  pigment —— 与阶段1 预览的 L1 配方完全一致
    var p = D.pigments[pig] || D.pigments["淡墨"];
    return [Math.round((PAPER[0] + p[0]) / 2), Math.round((PAPER[1] + p[1]) / 2),
            Math.round((PAPER[2] + p[2]) / 2), 216];
  }

  /* ── 掩膜 ─────────────────────────────────────────────────── */
  // 掩膜自带（qx-map-data.js 的 D.mask），不读 map-mask.js 的 MASK_B64：
  // 那是 const 声明的**全局词法绑定**（读 window.MASK_B64 得 undefined，实测踩过），
  // 而用 eval 去取又违反本仓「不把文本当代码」的铁律。自带一份最干净。
  // 本轮改动（MAP_REF_IMPROVE_20261020 Phase B，按日月将沉 map-hit.js:35-37 做法）：
  // 解码时一次性抽 R 通道进 Uint8Array（1 字节/像素；mask.png 实测 R=rid,G=0,B=0,A=255），
  // 此后所有命中/渲染只查单字节数组；本文件内全部消费点的 *4 下标已同步去除。
  var maskData = null, maskW = 0, maskH = 0;
  function buildMask(cb) {
    var src = D && D.mask;
    if (!src) { cb(new Error("运行时清单缺少掩膜（D.mask）")); return; }
    var im = new Image();
    im.onload = function () {
      var c = document.createElement("canvas");
      c.width = im.naturalWidth; c.height = im.naturalHeight;
      var x = c.getContext("2d", { willReadFrequently: true });
      x.drawImage(im, 0, 0);
      var rgba = x.getImageData(0, 0, c.width, c.height).data;
      maskData = new Uint8Array(c.width * c.height);
      for (var i = 0, p = 0; i < maskData.length; i++, p += 4) maskData[i] = rgba[p];
      maskW = c.width; maskH = c.height;
      if (!maskData || !maskData.length) { cb(new Error("掩膜像素为空")); return; }
      cb(null);
    };
    im.onerror = function () { cb(new Error("掩膜 data: URI 损坏")); };
    im.src = src;
  }

  /* ── 掩膜的连通域（静态，只算一次） ───────────────────────── */
  // comps[rid] = [{label, cx, cy, area}]；adj = 连通域之间的相邻对
  var comps = {}, compArea = {}, compOwner = {}, adj = [];
  var parent = [];
  function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
  function union(a, b) { a = find(a); b = find(b); if (a !== b) parent[b] = a; }

  function buildComponents() {
    var seen = {}, ids = [], off = 0;
    for (var r = 1; r <= 32; r++) comps[r] = [];
    // 4 邻接 flood fill（只在陆块上）
    for (var y = 0; y < maskH; y++) {
      for (var x = 0; x < maskW; x++) {
        var rid = maskData[y * maskW + x];
        if (rid < 1) continue;
        var key = y * maskW + x;
        if (seen[key]) continue;
        var id = off + ids.length;
        var st = [key], area = 0, sx = 0, sy = 0;
        seen[key] = id + 1; parent[id] = id; compArea[id] = 0; compOwner[id] = rid;
        while (st.length) {
          var k = st.pop(), cy = (k / maskW) | 0, cx = k - cy * maskW;
          area++; sx += cx; sy += cy;
          if (cx > 0)      { var k1 = k - 1;  if (!seen[k1] && (maskData[k1] === rid)) { seen[k1] = id + 1; st.push(k1); } }
          if (cx < maskW - 1){ var k2 = k + 1;  if (!seen[k2] && (maskData[k2] === rid)) { seen[k2] = id + 1; st.push(k2); } }
          if (cy > 0)      { var k3 = k - maskW; if (!seen[k3] && (maskData[k3] === rid)) { seen[k3] = id + 1; st.push(k3); } }
          if (cy < maskH - 1){ var k4 = k + maskW; if (!seen[k4] && (maskData[k4] === rid)) { seen[k4] = id + 1; st.push(k4); } }
        }
        compArea[id] = area;
        comps[rid].push({ id: id, cx: sx / area, cy: sy / area, area: area });
        ids.push(id);
      }
    }
    // 连通域相邻表（跨 rid 也连，用于同 owner 连片判断）
    for (var yy = 1; yy < maskH - 1; yy++) {
      for (var xx = 1; xx < maskW - 1; xx++) {
        var p = yy * maskW + xx, pr = maskData[p];
        if (pr < 1) continue;
        var id0 = seen[p] - 1;
        var nb = [p - 1, p + 1, p - maskW, p + maskW];
        for (var q = 0; q < 4; q++) {
          var nr = maskData[nb[q]];
          if (nr < 1 || nr === pr) continue;
          var id1 = seen[nb[q]] - 1;
          if (id1 !== id0) adj.push([Math.min(id0, id1), Math.max(id0, id1)]);
        }
      }
    }
    // 去重
    var m = {}, uniq = [];
    for (var i = 0; i < adj.length; i++) {
      var kk = adj[i][0] + ":" + adj[i][1];
      if (!m[kk]) { m[kk] = 1; uniq.push(adj[i]); }
    }
    adj = uniq;
  }

  /* ── 归属读取：唯一真相源 ─────────────────────────────────── */
  function ownerMap(state) {
    var om = {};
    for (var r = 1; r <= 32; r++) {
      var o = null;
      try { o = global.QX.ownerOf(state, r); } catch (e) { o = null; }
      om[r] = o;                       // 允许 null = 无主地
    }
    return om;
  }
  function sigOf(om) {
    var s = "";
    for (var r = 1; r <= 32; r++) s += om[r] ? om[r] + "|" : "-|";
    return s;
  }

  /* ── 国名色：按该国**本土 rid** 取，与阶段1 一致 ───────────── */
  var HOME = {};                        // nationId -> rid
  function buildHome(state) {
    HOME = {};
    if (global.QX && state && state.nations) {
      for (var i = 0; i < state.nations.length; i++) {
        var n = state.nations[i];
        HOME[n.id] = n.rid;
      }
    }
  }
  function pigFor(nationId) {
    var rid = HOME[nationId];
    var pig = (rid && D.nationPig[rid]) || "淡墨";
    return wash(pig);
  }

  /* ── 图集 ─────────────────────────────────────────────────── */
  var atlasImg = null, terrainImg = null;
  function itemByKind() {
    var nat = {}, place = {}, sea = [], title = null;
    for (var i = 0; i < D.items.length; i++) {
      var it = D.items[i];
      if (it.kind === "nation") nat[it.rid] = it;
      else if (it.kind === "sea") sea.push(it);
      else if (it.kind === "title") title = it;
      else (place[it.rid] = place[it.rid] || []).push(it);
    }
    return { nat: nat, place: place, sea: sea, title: title };
  }
  var ITEMS = null;

  // it.ax/ay/aw/ah = 图集坐标（采样源）；it.bx/by/bw/bh = 原图坐标（落点）
  var vectorGlyphs = [];
  function drawGlyph(ctx, it, cx, cy, color, fracW, fracH, scale) {
    if (global.QXMAP_VECTOR) {
      vectorGlyphs.push({item:it,cx:cx,cy:cy,color:color,fw:fracW==null?1:fracW,fh:fracH==null?1:fracH,scale:scale==null?1:scale});
      return;
    }
    var k = scale == null ? 1 : scale;
    var sw = Math.max(1, Math.round(it.aw * (fracW == null ? 1 : fracW) * k));
    var sh = Math.max(1, Math.round(it.ah * (fracH == null ? 1 : fracH) * k));
    var t = document.createElement("canvas");
    t.width = sw; t.height = sh;
    var tx = t.getContext("2d");
    // 取样要按原尺寸（不缩放），再缩放到目标尺寸
    var srcW = Math.max(1, Math.round(it.aw * (fracW == null ? 1 : fracW)));
    var srcH = Math.max(1, Math.round(it.ah * (fracH == null ? 1 : fracH)));
    tx.drawImage(atlasImg, it.ax, it.ay, srcW, srcH, 0, 0, sw, sh);
    tx.globalCompositeOperation = "source-in";
    tx.fillStyle = color;
    tx.fillRect(0, 0, sw, sh);
    ctx.drawImage(t, Math.round(cx - sw / 2), Math.round(cy - sh / 2));
  }
  function inkRect(it, fracW, fracH, scale) {
    var k = scale == null ? 1 : scale;
    var sw = Math.max(1, Math.round(it.aw * (fracW == null ? 1 : fracW) * k));
    var sh = Math.max(1, Math.round(it.ah * (fracH == null ? 1 : fracH) * k));
    return [sw, sh];
  }

  /* ── 主绘制 ───────────────────────────────────────────────── */
  var cvs = null, ctx = null;
  function render(state) {
    if (!API.ready || !maskData) return false;
    var t0 = (global.performance || Date).now();
    var om = ownerMap(state);
    var sg = sigOf(om);
    if (sg === API._sig) return true;          // 归属没变就不重画
    API._sig = sg;
    buildHome(state);
    vectorGlyphs = [];
    var vectorBorders = "";

    if (!cvs) {
      cvs = document.createElement("canvas");
      cvs.width = W; cvs.height = H;
      ctx = cvs.getContext("2d");
    }
    var img = ctx.createImageData(W, H), d = img.data;
    var col = {};
    for (var r = 1; r <= 32; r++) col[r] = om[r] ? pigFor(om[r]) : null;

    // L1 纯平色：逐像素只用「该 rid 的归属色」，绝不引用原图亮度
    var n = 0;
    for (var i = 0, p = 0; i < maskData.length; i++, p += 4) {
      var rid = maskData[i];
      if (rid < 1) continue;                   // rid 0 = 海，不上色
      var c = col[rid];
      if (!c) continue;                        // 无主地：留纸色
      d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = c[3];
      n++;
    }
    ctx.putImageData(img, 0, 0);
    API.stats.nations = n;

    // 陆界红线：只画「掩膜上真实陆接壤」且**双方 owner 不同**的段
    var f = D.borders.flat, red = "rgba(" + RED[0] + "," + RED[1] + "," + RED[2] + ",0.95)";
    ctx.strokeStyle = red; ctx.lineCap = "round";
    ctx.beginPath();
    for (var s = 0; s < f.length; s += 6) {
      var a = f[s], b = f[s + 1];
      var oa = om[a], ob = om[b];
      if (!oa || !ob || oa === ob) continue;   // 同 owner / 无主：旧界消失
      ctx.lineWidth = 2.2;
      vectorBorders += "M" + f[s+2] + "," + f[s+3] + "L" + f[s+4] + "," + f[s+5];
      ctx.moveTo(f[s + 2], f[s + 3]);
      ctx.lineTo(f[s + 4], f[s + 5]);
    }
    ctx.stroke();

    // ── 文字 ──
    var taken = [], gc = 0;
    function boxOf(it, cx, cy, fw, fh, sc) {
      var d2 = inkRect(it, fw, fh, sc);
      return [cx - d2[0] / 2, cy - d2[1] / 2, cx + d2[0] / 2, cy + d2[1] / 2];
    }
    function hits(b) {
      for (var i = 0; i < taken.length; i++) {
        var t = taken[i];
        if (!(b[2] <= t[0] || b[0] >= t[2] || b[3] <= t[1] || b[1] >= t[3])) return true;
      }
      return false;
    }
    var ink = "rgb(" + INK[0] + "," + INK[1] + "," + INK[2] + ")";
    var inkCss = ink;
    /* 降级后的都城名（郢都→郢、晋城→晋…）用**次级墨色**。
       否则「晋」这种单字地名会和国名长得一样，玩家会误以为晋国还在。
       这是纯样式区分：不改既定降级规则，也不改任何领土判定。 */
    var DOWN = [110, 105, 99];
    var downCss = "rgb(" + DOWN[0] + "," + DOWN[1] + "," + DOWN[2] + ")";

    // 海域名：静态，永远画
    for (var q = 0; q < ITEMS.sea.length; q++) {
      var si = ITEMS.sea[q];
      var scx = si.bx + si.bw / 2, scy = si.by + si.bh / 2;   // 落点用原图坐标，采样用图集坐标
      drawGlyph(ctx, si, scx, scy, inkCss);
      taken.push(boxOf(si, scx, scy)); gc++;
    }
    // 地名 / 都城：静态位置；本国已不存在时按降级表改显地理名
    for (var pr = 1; pr <= 32; pr++) {
      var lst = ITEMS.place[pr]; if (!lst) continue;
      var annexed = om[pr] && om[pr] !== (D.names[pr]);
      var homeNation = D.names[pr];
      for (var j = 0; j < lst.length; j++) {
        var it = lst[j];
        var cx = it.bx + it.bw / 2, cy = it.by + it.bh / 2;
        if (annexed && om[pr] !== homeNation && it.geo) {
          // 降级：geo 是 text 的前缀 -> 取图集上对应的那部分；用次级墨色区分
          var fr = it.geo.length / it.text.length;
          var horiz = it.layout !== "col";
          drawGlyph(ctx, it, cx, cy, downCss, horiz ? fr : 1, horiz ? 1 : fr, 0.92);
          taken.push(boxOf(it, cx, cy, horiz ? fr : 1, horiz ? 1 : fr, 0.92));
        } else {
          drawGlyph(ctx, it, cx, cy, inkCss);
          taken.push(boxOf(it, cx, cy));
        }
        gc++;
      }
    }
    // 国名：每个 owner 只画一次，落在**最大连片领土**的重心，并避开已画小字
    var byOwner = {};
    for (var r2 = 1; r2 <= 32; r2++) if (om[r2]) (byOwner[om[r2]] = byOwner[om[r2]] || []).push(r2);
    var _qiLabels = [];                            // 本帧的国名落点诊断
    for (var own in byOwner) {
      if (!Object.prototype.hasOwnProperty.call(byOwner, own)) continue;
      var rids = byOwner[own];
      var nodes = [];
      for (var t = 0; t < rids.length; t++) {
        var cl = comps[rids[t]] || [];
        for (var u = 0; u < cl.length; u++) nodes.push(cl[u]);
      }
      if (!nodes.length) continue;
      for (var ai = 0; ai < adj.length; ai++) {
        var A = adj[ai], sa = compOwner[A[0]], sb = compOwner[A[1]];
        if (om[sa] === own && om[sb] === own) union(A[0], A[1]);
      }
      var groups = {};
      for (var v = 0; v < nodes.length; v++) {
        var g = find(nodes[v].id);
        (groups[g] = groups[g] || { a: 0, sx: 0, sy: 0, n: 0 });
        groups[g].a += nodes[v].area;
        groups[g].sx += nodes[v].cx * nodes[v].area;
        groups[g].sy += nodes[v].cy * nodes[v].area;
        groups[g].n += nodes[v].area;
      }
      var best = null;
      for (var gk in groups) {
        if (!Object.prototype.hasOwnProperty.call(groups, gk)) continue;
        var gg = groups[gk];
        if (!best || gg.a > best.a) best = gg;
      }
      var home = HOME[own];
      var nit = home && ITEMS.nat[home] ? ITEMS.nat[home] : null;
      if (!nit) continue;
      var iw = nit.aw, ih = nit.ah;
      var mx = best.sx / best.n, my = best.sy / best.n;

      /* MAP_INTERIOR_CAPITAL_QI_20260930 · 国名落点改为「内缩余量最大化」
         旧法用连片陆地的**面积重心**当首选点，再沿 ±1 个字高的几个方向试，
         只要「框内 70% 是自己的地」就接受。山东半岛（齐）因此把国名放在
         ��**西北窄颈**上：那里确实 100% 属于齐，但紧贴燕界、离整块地的
         视觉中心很远，肉看就是"跑偏"；日本/琉球更糟，是离岛，国名直接落海。
         新判据：到最近边界的距离（内缩余量）越大越居中。取最深内点即可同时
         满足「在自己领土内 / 不压线 / 不入海」；吞并后按新 owner 重算，仍成立。

         性能：全量距离变换（32 个 owner × 粗网格）在实测里把重绘从 ~100ms
         推到 445~1006ms，归属一改就明显卡顿。所以先用便宜的**环形扫描**量
         重心处的余量；够大就直接用重心（绝大多数国家如此），只有少数形状不规则
         的（齐/日本/琉球/鲁…）才退回去跑全量距离变换。 */
      var need = Math.max(iw, ih) * 0.5 + 4;
      var clr = clearanceAt(mx | 0, my | 0, own, om, maskData, W, H, Math.ceil(need) + 2);
      var deep = null;                              // 最深内点（非重心时才有）

      if (clr < need) {
        var CS = 5;                                // 粗网格步长(px)
        var GW = Math.ceil(W / CS), GH = Math.ceil(H / CS);
        var og = new Uint8Array(GW * GH);          // 1 = 本 owner 的陆地
        /* 只扫粗网格（GW*GH）而不是逐像素（1.57M）：逐像素版 32 个 owner 一共
           5 000 万次，渲染飙到 1006ms。粗网格取格心即可 —— 只要最深内点的
           位置，不需要精确掩膜形状。 */
        for (var gy0 = 0; gy0 < GH; gy0++) {
          var py = (gy0 * CS + (CS >> 1)) * W, o0 = gy0 * GW;
          for (var gx0 = 0; gx0 < GW; gx0++) {
            /* R 通道单字节化后此下标即正确像素索引。
               （旧 RGBA 布局下此行缺 *4，读到 G/B 的 0 值字节占多数，
               距离变换实际近乎失效、全靠 tryAt 兜底——本轮顺带修正。） */
            if (om[maskData[py + gx0 * CS + (CS >> 1)]] === own) og[o0 + gx0] = 1;
          }
        }
        var INF = 1e6, dist = new Float64Array(GW * GH), i, gy, gx, d0, m2;
        for (i = 0; i < dist.length; i++) dist[i] = og[i] ? INF : 0;
        for (gy = 0; gy < GH; gy++) {              // 前向
          for (gx = 0; gx < GW; gx++) {
            i = gy * GW + gx; if (!og[i]) continue;
            d0 = dist[i];
            if (gy > 0) {
              m2 = dist[i - GW]; if (m2 + 1 < d0) d0 = m2 + 1;
              if (gx > 0) { m2 = dist[i - GW - 1]; if (m2 + 1.4142 < d0) d0 = m2 + 1.4142; }
              if (gx < GW - 1) { m2 = dist[i - GW + 1]; if (m2 + 1.4142 < d0) d0 = m2 + 1.4142; }
            }
            if (gx > 0) { m2 = dist[i - 1]; if (m2 + 1 < d0) d0 = m2 + 1; }
            dist[i] = d0;
          }
        }
        for (gy = GH - 1; gy >= 0; gy--) {         // 反向
          for (gx = GW - 1; gx >= 0; gx--) {
            i = gy * GW + gx; if (!og[i]) continue;
            d0 = dist[i];
            if (gy < GH - 1) {
              m2 = dist[i + GW]; if (m2 + 1 < d0) d0 = m2 + 1;
              if (gx > 0) { m2 = dist[i + GW - 1]; if (m2 + 1.4142 < d0) d0 = m2 + 1.4142; }
              if (gx < GW - 1) { m2 = dist[i + GW + 1]; if (m2 + 1.4142 < d0) d0 = m2 + 1.4142; }
            }
            if (gx < GW - 1) { m2 = dist[i + 1]; if (m2 + 1 < d0) d0 = m2 + 1; }
            dist[i] = d0;
          }
        }
        var bestClear = 0, bgy = -1, bgx = -1;
        for (i = 0; i < dist.length; i++) {
          if (dist[i] > bestClear) { bestClear = dist[i]; bgy = (i / GW) | 0; bgx = i % GW; }
        }
        if (bgy >= 0) deep = [bgx * CS + (CS >> 1), bgy * CS + (CS >> 1), bestClear * CS];
      }

      /* 候选：最深内点优先，其次面积重心，最后才是旧法的四个偏移方向 */
      var cands = [];
      if (deep) cands.push([deep[0], deep[1]]);
      cands.push([mx, my]);
      for (var dy2 = -1; dy2 <= 2; dy2++) if (dy2) cands.push([mx, my + dy2 * ih * 1.20]);
      for (var dx2 = -1; dx2 <= 2; dx2++) if (dx2) cands.push([mx + dx2 * iw * 1.20, my]);
      var free = [], chosen = null, chosenFr = 0, chosenScale = 1;

      function tryAt(cx, cy, sc) {
        var b2 = boxOf(nit, cx, cy, 1, 1, sc);
        if (b2[0] < 0 || b2[1] < 0 || b2[2] > W || b2[3] > H) return null;
        if (hits(b2)) return null;
        var cnt = 0, tot = 0;
        for (var yy2 = Math.max(0, b2[1] | 0); yy2 < Math.min(H, b2[3] | 0); yy2 += 2)
          for (var xx2 = Math.max(0, b2[0] | 0); xx2 < Math.min(W, b2[2] | 0); xx2 += 2) {
            var rr = maskData[yy2 * W + xx2]; tot++;
            if (om[rr] === own) cnt++;
          }
        return tot ? cnt / tot : 0;
      }

      for (var ci = 0; ci < cands.length; ci++) {
        var fr2 = tryAt(cands[ci][0], cands[ci][1], 1);
        if (fr2 === null) continue;
        /* 优先「整框都在自己领土内」（不压线、不入海）；达不到就退而求其次，
           但**绝不因为达不到就丢掉国名** —— 丢名字比轻微压线严重得多。 */
        free.push([fr2, cands[ci][0], cands[ci][1], 1]);
        if (fr2 >= 0.999) { chosen = cands[ci]; chosenFr = fr2; chosenScale = 1; break; }
      }
      /* 离岛国（日本/琉球）：国土是细长岛链，比两字国名还窄，怎么摆都会
         压海。原样只能做到 inside≈0.53。改为在最优点**按比例缩小**再试，
         缩小后能整个落进主岛 —— 宁可字号略小，也不要名字泡在海里。
         这是纯布局缩放，不改任何字形来源或归属。 */
      if (!chosen && free.length) {
        var anchors = [];
        if (deep) anchors.push([deep[0], deep[1]]);
        anchors.push([mx, my]);
        var scales = [0.85, 0.72, 0.60, 0.50];
        for (var ai2 = 0; ai2 < anchors.length; ai2++) {
          for (var si = 0; si < scales.length; si++) {
            var fr3 = tryAt(anchors[ai2][0], anchors[ai2][1], scales[si]);
            if (fr3 === null) continue;
            free.push([fr3, anchors[ai2][0], anchors[ai2][1], scales[si]]);
            if (fr3 >= 0.999) break;
          }
          if (free.length && free[free.length - 1][0] >= 0.999) break;
        }
      }
      if (!chosen && free.length) {
        free.sort(function (a, b) { return b[0] - a[0]; });
        chosen = [free[0][1], free[0][2]];
        chosenFr = free[0][0];
        chosenScale = free[0][3];
      }
      if (chosen) {
        /* 落点诊断（MAP_INTERIOR_CAPITAL_QI_20260930）：供 verify/ 与测试脚本
           核查「是否完全在自己领土内 / 内缩余量多少 / 是否缩小过」。每帧重建。 */
        _qiLabels.push({ own: own, home: home, inside: +chosenFr.toFixed(3),
                         clear: +(deep ? deep[2] : clr).toFixed(1), scale: chosenScale });
      }
      if (!chosen) {
        // 实在放不下时的兜底：若国名与本国地名互为前缀（扶余/扶余城、
        // 占城/占城城、狮子国/狮子城…），只留地名 —— 写两遍没意义。
        // 注意这是**兜底**，不是常规规则：小国能放下国名时照常画（阶段1 已如此）。
        var dup = false, pl = ITEMS.place[home] || [];
        for (var w = 0; w < pl.length; w++) {
          var geo = pl[w].geo || pl[w].text;
          if (geo.indexOf(nit.text) === 0 || nit.text.indexOf(geo) === 0) { dup = true; break; }
        }
        if (dup) continue;
        chosen = [mx, my];
      }
      drawGlyph(ctx, nit, chosen[0], chosen[1], inkCss, 1, 1, chosenScale);
      taken.push(boxOf(nit, chosen[0], chosen[1], 1, 1, chosenScale));
      gc++;
    }
    API.stats.glyphs = gc;
    API.stats.labels = _qiLabels;

    var el = document.getElementById("dominionTint");
    if (el) { el.setAttribute("opacity", "1"); el.setAttribute("href", global.QXMAP_VECTOR ? global.QXMAP_VECTOR.render(col, vectorBorders, vectorGlyphs) : cvs.toDataURL("image/png")); }
    API.stats.repaints++;
    API.stats.lastMs = Math.round(((global.performance || Date).now()) - t0);
    return true;
  }

  /* ── 国名落点：内缩余量（到最近边界的切比雪夫距离）─────────────
     用环形扫描由内向外找第一个「非本 owner」的像素即返回距离。
     便宜（O(r²) 且 r 通常只有几十），用来在跑全量距离变换之前快速判断
     「面积重心处够不够居中」。见 render() 里 MAP_INTERIOR_CAPITAL_QI 段。 */
  function clearanceAt(px, py, own, om, maskData, W, H, maxR) {
    if (px < 0 || py < 0 || px >= W || py >= H) return 0;
    if (om[maskData[py * W + px]] !== own) return 0;
    for (var r = 1; r <= maxR; r++) {
      var x0 = px - r, x1 = px + r, y0 = py - r, y1 = py + r, x, y;
      for (x = x0; x <= x1; x++) {
        if (x < 0 || x >= W) continue;
        if (y0 >= 0 && om[maskData[y0 * W + x]] !== own) return r;
        if (y1 < H && om[maskData[y1 * W + x]] !== own) return r;
      }
      for (y = y0 + 1; y <= y1 - 1; y++) {
        if (y < 0 || y >= H) continue;
        if (x0 >= 0 && om[maskData[y * W + x0]] !== own) return r;
        if (x1 < W && om[maskData[y * W + x1]] !== own) return r;
      }
    }
    return maxR;
  }

  /* ── 初始化 ───────────────────────────────────────────────── */
  function fail(msg, err) {
    API.failed = true; API.ready = false; API.error = msg + (err ? "（" + err.message + "）" : "");
    if (global.console) console.error("[qx-map] " + API.error);
    fallback(msg);
    if (API.onFail) API.onFail(API.error);
  }
  function fallback(msg) {
    // 可恢复的旧显示路径：还原原图 + 恢复原页面挂好的静态国界层。
    // 静态层是壳启动时 mountBorders() 画上去的，这里只切显示，不重建，
    // 所以回退不需要 MAP_BORDERS（也就不需要 eval 去读它的词法绑定）。
    var bg = document.getElementById("mapBg");
    if (bg) bg.setAttribute("href", "../assets/无错.png");
    var t = document.getElementById("dominionTint");
    if (t) t.removeAttribute("href");
    var g = document.getElementById("borderLayer");
    if (g) g.removeAttribute("display");
    var bar = document.getElementById("qxMapError");
    if (bar) { bar.textContent = "动态地图不可用，已回退到静态原图：" + (msg || API.error); bar.hidden = false; }
  }

  function init(cb) {
    if (!D) { fail("运行时清单缺失"); if (cb) cb(false); return; }
    ITEMS = itemByKind();
    var n = 0;
    function step() {
      n++;
      if (n < 3) return;
      buildComponents();
      API.ready = true;
      // 静态国界层（壳启动时画的、**无条件**画所有邻界）必须让位 ——
      // 否则被吞并的地块之间仍会透出旧国界，违反「同 owner 旧界消失」。
      // 只切 display，回退时原样恢复。
      var gl = document.getElementById("borderLayer");
      if (gl) gl.setAttribute("display", "none");
      var bar = document.getElementById("qxMapError"); if (bar) bar.hidden = true;
      if (cb) cb(true);
    }
    function loadImg(src, onok) {
      var im = new Image();
      im.onload = function () { onok(im); step(); };
      im.onerror = function () { fail("资源加载失败：" + src); };
      im.src = src;
    }
    loadImg(D.terrain, function (im) {
      terrainImg = im;
      var bg = document.getElementById("mapBg");
      if (bg) bg.setAttribute("href", D.terrain);
    });
    loadImg(D.atlas, function (im) { atlasImg = im; });
    buildMask(function (err) {
      if (err) { fail("掩膜初始化失败", err); return; }
      step();
    });
  }

  API.init = init;
  API.render = render;
  API.fallback = fallback;
  API.ownerMapOf = ownerMap;
  API.ready_ = function () { return API.ready; };
  global.QXMAP = API;
})(window);
