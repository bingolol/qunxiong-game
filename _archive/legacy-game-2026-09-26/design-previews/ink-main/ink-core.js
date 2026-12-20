/* ═══════════════════════════════════════════════════════════
   群雄 · 水墨主界面预览 · 共享核心（仅 design-previews/ink-main 使用）
   职责：底图/国界/mask 命中、选中聚光、左栏同步、天下大势与政事生成
   视觉参数由各版本页面的 window.INK_CFG 提供（构图与配色在各自 CSS 内）
   只读引用：../../无错.png · ../../map-mask.js · ../../map-borders.js
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  var CFG = window.INK_CFG || {};
  var W = 1536, H = 1024;
  var SVGNS = "http://www.w3.org/2000/svg";
  var errs = (window.__inkErrs = []);
  window.addEventListener("error", function (e) {
    errs.push(String(e.message || e.error));
  });

  function q(id) { return document.getElementById(id); }
  function qs(s) { return document.querySelector(s); }
  function svgEl(n, a, p) {
    var e = document.createElementNS(SVGNS, n);
    for (var k in a) e.setAttribute(k, a[k]);
    if (p) p.appendChild(e);
    return e;
  }
  function mkCanvas(w, h) {
    var c = document.createElement("canvas");
    c.width = w || W; c.height = h || H;
    return c;
  }

  /* ── toast ── */
  var toastTimer = null;
  function toast(msg) {
    var box = q("toasts"); if (!box) return;
    var d = document.createElement("div");
    d.className = "toast"; d.textContent = msg;
    box.appendChild(d);
    setTimeout(function () { d.classList.add("is-out"); }, 1800);
    setTimeout(function () { d.remove(); }, 2200);
  }

  /* ── 底部导航 ── */
  function initNav() {
    var host = q("navItems"); if (!host) return;
    NAV_ITEMS.forEach(function (item, idx) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "nav-item" + (item.emph ? " emph" : "") + (idx === 0 ? " on" : "");
      b.innerHTML = '<span class="ico">' + item.ico + "</span>" + item.label;
      b.addEventListener("click", function () {
        host.querySelectorAll(".nav-item").forEach(function (x) { x.classList.remove("on"); });
        b.classList.add("on");
        toast("「" + item.label + "」面板 · 预览占位");
      });
      host.appendChild(b);
    });
  }

  /* ── 天下大势：诸侯国兵员前七 ── */
  var CN_NUM = ["一", "二", "三", "四", "五", "六", "七"];
  var powerTop = [];
  function initPower() {
    var host = q("powerList"); if (!host) return;
    powerTop = NATIONS.filter(function (t) { return t.kind === "prov"; })
      .slice().sort(function (a, b) { return b.men - a.men; })
      .slice(0, 7);
    var max = powerTop.length ? powerTop[0].men : 1;
    host.innerHTML = powerTop.map(function (t, i) {
      var w = Math.max(6, Math.round(t.men / max * 100));
      var cls = t.name === myNation ? " prow is-player" : " prow";
      return '<button type="button" class="' + cls.trim() + '" data-rid="' + (NATIONS.indexOf(t) + 1) + '">' +
        '<span class="prank">' + CN_NUM[i] + "</span>" +
        '<span class="pname">' + t.name + "</span>" +
        '<span class="pmeta">' + (t.name === myNation ? "我 · " : "") + t.stat + "</span>" +
        '<span class="pbar"><i style="width:' + w + '%"></i></span>' +
        '<span class="pval">' + t.men + '<small>万</small></span>' +
        "</button>";
    }).join("");
    host.querySelectorAll(".prow").forEach(function (b) {
      b.addEventListener("click", function () {
        selectRid(parseInt(b.dataset.rid, 10));
      });
    });
  }

  /* ── 政事记要 ── */
  function initAffairs() {
    var host = q("affairList"); if (!host) return;
    host.innerHTML = AFFAIRS.map(function (a) {
      return '<div class="af-item">' +
        '<span class="af-time">' + a.time + "</span>" +
        '<span class="af-body"><span class="af-tag">' + a.tag + "</span>" +
        '<span class="af-text">' + a.text + "</span></span>" +
        "</div>";
    }).join("");
  }

  /* ── 工具条 ── */
  function initTools() {
    document.querySelectorAll("[data-tool]").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = b.dataset.tool;
        if (t === "audio") {
          b.classList.toggle("on");
          b.textContent = b.classList.contains("on") ? "乐·开" : "乐·关";
          return;
        }
        toast(t === "save" ? "已存档 · 本地占位" : "图例：朱线为国界 · 选中疆域聚光");
      });
    });
  }

  /* ── 国界（V5 契约：PROV 空 = 不画；NAT 红双层；海岸不画线） ── */
  function mountBorders() {
    var g = q("borderLayer");
    if (!g || typeof MAP_BORDERS === "undefined") { errs.push("MAP_BORDERS 缺失"); return; }
    var layers = [
      { d: MAP_BORDERS.PROV_BORDER_D, stroke: "#6c5020", w: 3.2 },
      { d: MAP_BORDERS.PROV_BORDER_D, stroke: "#2e1e0d", w: 1.1 },
      { d: MAP_BORDERS.NAT_BORDER_D, stroke: "#6c1a10", w: 3.6 },
      { d: MAP_BORDERS.NAT_BORDER_D, stroke: "#d8402f", w: 1.5 }
    ];
    layers.forEach(function (a) {
      if (!a.d) return;
      svgEl("path", {
        d: a.d, stroke: a.stroke, "stroke-width": a.w, fill: "none",
        "stroke-linejoin": "round", "stroke-linecap": "round",
        "pointer-events": "none"
      }, g);
    });
  }

  /* ── mask 命中 ── */
  var maskCanvas = mkCanvas(), mctx = maskCanvas.getContext("2d");
  var maskImg = new Image();
  maskImg.src = (typeof MASK_B64 !== "undefined") ? "data:image/png;base64," + MASK_B64 : "../../mask.png";
  var maskData = null, terrById = {}, loaded = false, maskFailed = false, maskStarted = false;

  function buildIndex() {
    maskData = mctx.getImageData(0, 0, W, H).data;
    NATIONS.forEach(function (t, i) {
      var rid = i + 1; t.rid = rid; terrById[rid] = t;
    });
    loaded = true;
  }
  function startMask() {
    if (maskStarted) return;
    if (!maskImg.complete) return;
    if (!maskImg.naturalWidth) {
      if (!maskFailed) { maskFailed = true; errs.push("mask 图片 naturalWidth=0"); }
      return;
    }
    maskStarted = true;
    try { mctx.drawImage(maskImg, 0, 0); buildIndex(); }
    catch (e) { maskFailed = true; errs.push("mask 初始化失败：" + e.message); }
  }
  maskImg.onload = startMask;
  maskImg.onerror = function () { maskFailed = true; errs.push("mask onerror"); };

  function idAt(x, y) {
    x |= 0; y |= 0;
    if (!maskData) return 0;
    if (x < 0 || y < 0 || x >= W || y >= H) return 0;
    return maskData[(y * W + x) * 4] | 0;
  }

  /* ── 占领染色（与 game-shell 同值） ── */
  var dominion = {};
  var annexed = [188, 72, 44, 215], vassal = [196, 158, 96, 145];
  var tintC = mkCanvas(), tctx = tintC.getContext("2d");
  function paintTint() {
    if (!maskData || !q("dominionTint")) return;
    var img = tctx.createImageData(W, H), d = img.data;
    for (var i = 0, p = 0; i < maskData.length; i += 4, p += 4) {
      var id = maskData[i]; if (!terrById[id]) continue;
      var col = dominion[id] === 1 ? annexed : (dominion[id] === 2 ? vassal : null);
      if (col) { d[p] = col[0]; d[p + 1] = col[1]; d[p + 2] = col[2]; d[p + 3] = col[3]; }
    }
    tctx.putImageData(img, 0, 0);
    q("dominionTint").setAttribute("href", tintC.toDataURL("image/png"));
  }

  /* ── 选中聚光（dim 参数来自 INK_CFG） ── */
  var hlCache = {};
  function stops(g, arr) {
    (arr || []).forEach(function (s) { g.addColorStop(s[0], s[1]); });
  }
  function buildHighlight(id) {
    if (hlCache[id]) return hlCache[id];
    var rc = mkCanvas(), rx = rc.getContext("2d");
    var rimg = rx.createImageData(W, H), rd = rimg.data;
    var sx = 0, sy = 0, n = 0;
    var inReg = new Uint8Array(W * H);
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var pi = (y * W + x) * 4;
        if ((maskData[pi] | 0) === id) {
          rd[pi + 3] = 255; inReg[y * W + x] = 1; sx += x; sy += y; n++;
        }
      }
    }
    rx.putImageData(rimg, 0, 0);

    var c = mkCanvas(), x2 = c.getContext("2d");
    var dim = x2.createRadialGradient(W / 2, H / 2, H * 0.18, W / 2, H / 2, H * 0.95);
    stops(dim, CFG.dim || [[0, "rgba(0,0,0,.45)"], [1, "rgba(0,0,0,.7)"]]);
    x2.fillStyle = dim; x2.fillRect(0, 0, W, H);
    x2.globalCompositeOperation = "destination-out";
    x2.drawImage(rc, 0, 0);
    x2.globalCompositeOperation = "source-over";

    if (n > 0) {
      var cx = sx / n, cy = sy / n;
      var lc = mkCanvas(), lx = lc.getContext("2d");
      lx.drawImage(rc, 0, 0);
      lx.globalCompositeOperation = "source-in";
      var glow = lx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.55);
      stops(glow, CFG.glow || [[0, "rgba(255,236,190,.24)"], [1, "rgba(255,210,140,.05)"]]);
      lx.fillStyle = glow; lx.fillRect(0, 0, W, H);
      x2.drawImage(lc, 0, 0);
    }

    var dc = mkCanvas(), dx = dc.getContext("2d");
    var dimg = dx.createImageData(W, H), dd = dimg.data;
    var ec = mkCanvas(), ex = ec.getContext("2d");
    var eimg = ex.createImageData(W, H), ed = eimg.data;
    var edgeIn = CFG.edgeIn || "#f0e6d0", edgeOut = CFG.edgeOut || "rgba(6,8,10,.85)";
    var rgbIn = hexRGB(edgeIn), rgbOut = rgbA(edgeOut), aOut = rgbOut[3];
    for (var yy = 1; yy < H - 1; yy++) {
      var row = yy * W;
      for (var px = 1; px < W - 1; px++) {
        var idx = row + px, pi2 = idx * 4;
        var inside = inReg[idx] === 1;
        var nearOut = !inReg[idx - 1] || !inReg[idx + 1] || !inReg[idx - W] || !inReg[idx + W];
        if (inside && nearOut) {
          ed[pi2] = rgbIn[0]; ed[pi2 + 1] = rgbIn[1]; ed[pi2 + 2] = rgbIn[2]; ed[pi2 + 3] = 255;
        } else if (!inside && (inReg[idx - 1] || inReg[idx + 1] || inReg[idx - W] || inReg[idx + W])) {
          dd[pi2] = rgbOut[0]; dd[pi2 + 1] = rgbOut[1]; dd[pi2 + 2] = rgbOut[2]; dd[pi2 + 3] = aOut;
        }
      }
    }
    ex.putImageData(eimg, 0, 0); dx.putImageData(dimg, 0, 0);
    x2.drawImage(dc, 0, 0); x2.drawImage(ec, 0, 0);
    hlCache[id] = c.toDataURL("image/png");
    return hlCache[id];
  }
  function hexRGB(h) {
    h = (h || "#000").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 255];
  }
  function rgbA(s) {
    var m = /rgba?\(([^)]+)\)/.exec(s || "");
    if (!m) { var h = hexRGB(s); return h; }
    var p = m[1].split(",").map(function (v) { return parseFloat(v); });
    return [p[0] | 0, p[1] | 0, p[2] | 0, p.length > 3 ? Math.round(p[3] * 255) : 255];
  }
  function paintHighlight(id) {
    var t = q("hitHighlight"); if (!t) return;
    if (!id || !maskData) { t.removeAttribute("href"); return; }
    t.setAttribute("href", buildHighlight(id));
  }

  /* ── 左栏同步 ── */
  var leftRid = 0;
  var myNation = "秦"; /* 预览默认选中：玩家势力 */
  function setText(id, v) { var e = q(id); if (e) e.textContent = v; }
  function syncLeft(t) {
    if (!t) return;
    leftRid = t.rid;
    var occ = dominion[t.rid] || 0;
    setText("headName", t.name);
    setText("spineTag", t.state);
    setText("pName", t.name);
    setText("pSeal", t.name.slice(0, 1));
    setText("pSub", (occ === 1 ? "本国直辖" : occ === 2 ? "藩属朝贡" : t.state) + " · " + t.stat);
    setText("pBlurb", t.blurb);
    setText("pState", t.state + " · " + t.stat);
    setText("pPop", t.pop || "—");
    setText("pMorale", t.morale + " · 赈灾/减乱可升");
    var mb = q("pMoraleBar");
    if (mb) {
      mb.querySelector("i").style.width = t.morale + "%";
      mb.className = "meter " + (t.morale >= 65 ? "good" : t.morale >= 50 ? "mid" : "bad");
    }
    setText("pUnrest", String(t.unrest));
    setText("pFort", String(t.fort || "—"));
    setText("pDisaster", t.unrest >= 40 ? "流民" : "无");
    var tax = "—";
    if (t.pop && t.pop !== "—") tax = (parseInt(t.pop.replace(/\D/g, ""), 10) * 0.15 | 0) + "万石";
    setText("pTax", tax);
    setText("pGarrison", t.kind === "prov"
      ? t.name + "军 " + (t.men * 0.6).toFixed(1) + "万；机动力量 " + (t.men * 0.3).toFixed(1) + "万"
      : "诸部控弦 " + t.men + "万");
    var fl = q("pForces");
    if (fl) {
      fl.innerHTML = t.kind === "prov"
        ? '<div class="force"><span class="fn">' + t.name + '部伍</span><span class="fv">' + (t.men * 0.6).toFixed(1) + ' 万</span></div>' +
          '<div class="force"><span class="fn">机动力量</span><span class="fv">' + (t.men * 0.3).toFixed(1) + ' 万</span></div>' +
          '<div class="force"><span class="fn">城防丁壮</span><span class="fv">' + ((t.fort || 3) * 0.5).toFixed(1) + ' 万</span></div>'
        : '<div class="force"><span class="fn">控弦之士</span><span class="fv">' + t.men + ' 万</span></div>';
    }
    /* 占领态 */
    var btn = q("pOccBtn");
    if (btn) {
      btn.className = "occ-btn" + (occ === 1 ? " is-direct" : occ === 2 ? " is-vassal" : "");
      btn.textContent = occ === 1 ? "直辖中" : occ === 2 ? "藩属中" : "占 领";
    }
    setText("pOccState", "当前：" + (occ === 1 ? "直辖" : occ === 2 ? "藩属" : "无"));
    /* 天下大势高亮本行 */
    document.querySelectorAll(".prow").forEach(function (r) {
      r.classList.toggle("is-sel", parseInt(r.dataset.rid, 10) === t.rid);
    });
    var lp = q("leftPanel"); if (lp) lp.classList.add("is-selected");
    paintHighlight(t.rid);
  }
  function selectRid(rid) {
    var t = terrById[rid];
    if (!t) { errs.push("selectRid 未知 rid=" + rid); return; }
    syncLeft(t);
  }

  /* ── 地图交互 ── */
  function regionAt(x, y) {
    var rid = idAt(x, y);
    if (rid) return terrById[rid];
    for (var rad = 4; rad <= 40; rad += 4) {
      var steps = Math.max(10, rad * 2);
      for (var s = 0; s < steps; s++) {
        var a = (s / steps) * Math.PI * 2;
        var rr = idAt(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
        if (rr && terrById[rr]) return terrById[rr];
      }
    }
    return null;
  }
  function initMap() {
    var svg = qs("#map"), pane = qs(".map-pane"), tip = q("tip");
    if (!svg) return;
    var hoverRid = 0;
    function toMap(cx, cy) {
      var ctm = svg.getScreenCTM && svg.getScreenCTM();
      if (ctm) {
        try {
          if (typeof DOMPoint === "function") {
            var p = new DOMPoint(cx, cy).matrixTransform(ctm.inverse());
            return [p.x, p.y];
          }
          var pt = svg.createSVGPoint(); pt.x = cx; pt.y = cy;
          var p2 = pt.matrixTransform(ctm.inverse());
          return [p2.x, p2.y];
        } catch (e) { /* fallthrough */ }
      }
      var r = svg.getBoundingClientRect();
      var par = svg.getAttribute("preserveAspectRatio") || "";
      var k = /slice/.test(par)
        ? Math.max(r.width / W, r.height / H)
        : Math.min(r.width / W, r.height / H);
      var ox = (r.width - W * k) / 2, oy = (r.height - H * k) / 2;
      return [(cx - r.left - ox) / k, (cy - r.top - oy) / k];
    }
    svg.addEventListener("mousemove", function (e) {
      if (!loaded) return;
      var xy = toMap(e.clientX, e.clientY);
      var t = regionAt(xy[0], xy[1]);
      var rid = t ? t.rid : 0;
      if (rid !== hoverRid) { hoverRid = rid; paintHighlight(rid || leftRid); }
      if (t && tip) {
        var occ = dominion[t.rid] || 0;
        tip.innerHTML = "<h4>" + t.name +
          (occ ? '<span class="tag">' + (occ === 1 ? "直辖" : "藩属") + "</span>" : "") +
          '<span class="tag k">' + (t.kind === "prov" ? "诸侯国" : "势力") + "</span></h4>" +
          '<div class="row">形势 <b>' + t.state + " · " + t.stat + "</b></div>" +
          '<div class="row">兵员 <b>' + t.men + "万</b> · 民心 <b>" + t.morale + "</b> · 动乱 <b>" + t.unrest + "</b></div>" +
          '<div class="bl">' + t.blurb + "</div>";
        tip.style.display = "block";
        var fr = pane.getBoundingClientRect();
        var lx = e.clientX - fr.left + 16, ly = e.clientY - fr.top + 14;
        if (lx + tip.offsetWidth > fr.width - 8) lx = e.clientX - fr.left - tip.offsetWidth - 14;
        if (ly + tip.offsetHeight > fr.height - 8) ly = e.clientY - fr.top - tip.offsetHeight - 12;
        tip.style.left = Math.max(6, lx) + "px";
        tip.style.top = Math.max(6, ly) + "px";
      } else if (tip) tip.style.display = "none";
    });
    svg.addEventListener("mouseleave", function () {
      hoverRid = 0; paintHighlight(leftRid);
      if (tip) tip.style.display = "none";
    });
    svg.addEventListener("click", function (e) {
      if (!loaded) return;
      var xy = toMap(e.clientX, e.clientY);
      var t = regionAt(xy[0], xy[1]);
      if (t) syncLeft(t);
    });

    var occ = q("pOccBtn");
    if (occ) occ.addEventListener("click", function () {
      if (!leftRid) return;
      dominion[leftRid] = ((dominion[leftRid] || 0) + 1) % 3;
      paintTint();
      syncLeft(terrById[leftRid]);
      toast("疆域易主 · " + terrById[leftRid].name);
    });

    document.querySelectorAll("[data-op]").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = terrById[leftRid] || NATIONS[16];
        var op = b.dataset.op;
        if (op === "relief" && t.morale < 100) t.morale = Math.min(100, t.morale + 3);
        if (op === "rebel" && t.unrest > 0) t.unrest = Math.max(0, t.unrest - 3);
        if (op === "recruit") { t.men = t.men + 1; t.morale = Math.max(0, t.morale - 1); }
        if (op === "relief" || op === "rebel" || op === "recruit") syncLeft(t);
        toast(b.textContent.trim() + " · 「" + t.name + "」已记档");
      });
    });
  }

  /* ── 启动 ── */
  var bootTries = 0;
  function boot() {
    if (!loaded) {
      if (maskFailed || ++bootTries > 100) {
        window.__inkReady = "failed";
        return;
      }
      setTimeout(boot, 40);
      return;
    }
    try {
      initNav(); initPower(); initAffairs(); initTools();
      mountBorders();
      paintTint();
      initMap();
      var def = 0;
      NATIONS.forEach(function (t, i) { if (t.name === myNation) def = i + 1; });
      selectRid(def || 17);
      window.__inkReady = true;
    } catch (e) {
      errs.push("boot: " + (e && e.message));
      window.__inkReady = "error";
    }
  }
  boot();
  if (maskImg.complete) startMask();
})();
