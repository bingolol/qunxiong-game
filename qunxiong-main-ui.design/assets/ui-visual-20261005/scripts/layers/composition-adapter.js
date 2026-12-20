/* composition-adapter.js · 非郡合成薄适配（MAP_COMPOSITION_FIRST_BUILD_20261001）
 *
 * 唯一 controller。层序目标：
 *   mapBg → B2(wash) → borderLayer → 主浪组(5) → dominionTint → 山组 g → hitHighlight
 * 本候选**不挂载远景辅助**（MAP_FIVE_MAIN_PREVIEW_APPLY_20261001 裁决，素材保留不废）。
 *
 * 素材与参数一律**沿用既有已验值，不自调**：
 *   · 主浪：`QXWAVE_ASSET.build(g, "dark", "multiply")` 一次 → 6 主浪（B=DENSITY.dark，EXTRA 为空）
 *   · 远景辅助：单 `<image>`，200 x 66.6667 @ 368,938，opacity 0.95，原图 far-wave-group-v2.png
 *   · 山组：`QXDECOR.append(svg, H, W)` 一次（数据用已验 terrain-decor.data.js，a.x=348）
 *   · B2：`wash-b2-overlay.landonly.js` 自带 mount，落在 mapBg 之后、borderLayer 之前
 *
 * 只做**相对路径**与**DOM 插入位置**处理；不改 owner / 颜色 / opacity / 落点，
 * 不改任何 source 生成物。**不引** preview.js / CMD / QXJUN / 郡 / washAdaptive /
 * 25 程序底浪 / glyph / highlights。
 */
(function () {
  "use strict";
  var counts = { waveBuild: 0, decorAppend: 0, farImage: 0, baseIndex2Excluded: 0, b2: 0, runs: 0 };
  window.__compositionCounts = counts;

  function el(id) { return document.getElementById(id); }

  function moveBefore(node, refId) {
    var ref = el(refId);
    if (!node || !ref || !ref.parentNode) return false;
    ref.parentNode.insertBefore(node, ref);
    return true;
  }

  function step() {
    var svg = el("map");
    if (!svg) return false;
    var vb = (svg.getAttribute("viewBox") || "0 0 1536 1024").split(/\s+/).map(Number);
    var W = vb[2], H = vb[3];

    /* --- B2 洗色（自带 mount，等它 ready） --- */
    if (window.__washDiag && window.__washDiag().ready) counts.b2 = 1;

    /* --- 主浪：QXWAVE_ASSET.build 一次 --- */
    if (!window.__WAVE_GROUP && window.QXWAVE_ASSET && typeof QXWAVE_ASSET.build === "function") {
      var g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("id", "qxWaveGroup");
      g.setAttribute("pointer-events", "none");
      /* borderLayer 之后、dominionTint 之前 */
      var tint = el("dominionTint");
      if (tint && tint.parentNode) tint.parentNode.insertBefore(g, tint);
      else svg.appendChild(g);
      try {
        QXWAVE_ASSET.build(g, "dark", "multiply");   /* 既有参数，不自调；原 6 BASE API 不改 */
        counts.waveBuild++;
        window.__WAVE_GROUP = g;
        /* 派生列表排除原 BASE index2（254,977 220×47）：
           先用 placements() 核对该条真实身份，再从**本派生 group** 移除对应 child。
           只动本派生组，**不改 API 返回值、不改其余 5 条任何参数**。 */
        try {
          var pl = QXWAVE_ASSET.placements("dark", "multiply");
          var ex = pl[2];
          var kids = g.querySelectorAll("image");
          window.__EXCLUDED_BASE = ex ? { index:2, u:ex.u, x:ex.x, y:ex.y, w:ex.w, rect:ex.rect } : null;
          if (ex && ex.x === 254 && ex.y === 977 && ex.w === 220 && kids[2]) {
            g.removeChild(kids[2]);
            counts.baseIndex2Excluded = 1;
          } else { window.__compositionErr = (window.__compositionErr || "")
            + "wave:排除 BASE index2 身份不符 " + JSON.stringify(ex); }
        } catch (e2) { window.__compositionErr = "wave-exclude:" + String(e2 && e2.message || e2); }
      } catch (e) { window.__compositionErr = "wave:" + String(e && e.message || e); }
    }

    /* --- 远景辅助：**本次不挂载**（MAP_FIVE_MAIN_PREVIEW_APPLY_20261001 裁决）
       原素材 `far-wave-group-v2.png` 与历史**保留不废**，本候选不再创建该 image。
       counts.farImage 恒为 0。 --- */
    counts.farImage = 0;

    /* --- 山组：QXDECOR.append 一次，然后移到 owner 之上、hitHighlight 之前 --- */
    if (!window.__DECOR_DONE && window.QXDECOR && typeof QXDECOR.append === "function"
        && window.QXTERRAIN_DECOR) {
      try {
        QXDECOR.append(svg, H, W);
        counts.decorAppend++;
        window.__DECOR_DONE = true;
        var dg = el("qxTerrainDecor") || svg.querySelector("g.terrain-decor")
               || svg.querySelector("[data-terrain-decor]") || null;
        if (dg) { dg.setAttribute("id", "qxTerrainDecor"); moveBefore(dg, "hitHighlight"); }
        else { window.__compositionErr = (window.__compositionErr || "")
          + "decor:找不到山组 g，未能移到 hitHighlight 之前"; }
      } catch (e) { window.__compositionErr = "decor:" + String(e && e.message || e); }
    }

    return true;
  }

  var tries = 0;
  function boot() {
    if (window.__COMPOSITION_BOOTED) return;      /* 唯一 controller：只跑一次 */
    window.__COMPOSITION_BOOTED = true;
    counts.runs++;
    (function loop() {
      tries++;
      var done = step();
      var needWave = !window.__WAVE_GROUP;
      var needDecor = !window.__DECOR_DONE;
      var needB2 = !(window.__washDiag && window.__washDiag().ready);
      if (done && !(needWave && tries < 120) && !(needDecor && tries < 120)
          && !(needB2 && tries < 120)) { window.__compositionReady = true; return; }
      if (tries < 200) setTimeout(loop, 120); else window.__compositionReady = true;
    })();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.__compositionDiag = function () {
    var svg = el("map");
    return {
      counts: counts, ready: !!window.__compositionReady, err: window.__compositionErr || null,
      booted: !!window.__COMPOSITION_BOOTED,
      waveGroup: !!window.__WAVE_GROUP, farImage: !!window.__FAR_IMAGE,
      excludedBase: window.__EXCLUDED_BASE || null,
      waveImageCount: (function(){var g=window.__WAVE_GROUP;
        return g ? g.querySelectorAll('image').length : 0; })(),
      decorDone: !!window.__DECOR_DONE,
      b2: window.__washDiag ? window.__washDiag() : null,
      waveStats: window.QXWAVE_ASSET && window.QXWAVE_ASSET.stats ? window.QXWAVE_ASSET.stats() : null,
      decorStats: window.QXDECOR && window.QXDECOR.stats ? window.QXDECOR.stats() : null,
      layerOrder: svg ? [].map.call((document.getElementById("qxCamera")||svg).children, function (e) { return e.id || e.tagName; }) : null
    };
  };
})();
