/* B2 land-only overlay proof（MAP_B2_LAND_ONLY_OVERLAY_PROOF_20261001）
 *
 * 相对旧 thin module 的**唯一**行为差异：
 *   旧：从 terrain 整幅 drawImage，非目标 `continue` -> 非目标保留 alpha 255，
 *       海与题签被复制覆盖 owner（实测 B 把暖灰海变蓝、题签重现旧黑块）。
 *   新：**非目标像素 alpha 一律置 0**；只有 `idAt != 0 && QX.ownerOf 非空 && 表项命中`
 *       才写入 **原 QXWASH.B 的 RGB / tint_alpha 196**。
 *
 * **所有数值原样取自 QXWASH，未调任何颜色/alpha 参数**；不改 owner 透明度；
 * 不改正式图与生成链。门槛为 idAt+owner 映射，**不称旧 alpha216 规则等价提取**
 * （实测正式底图上 alpha216 命中 0 像素）。
 *
 * 不含：preview.js / CMD(QXCMD_DATA) / QXJUN / 郡 / washURLAdaptive / wave / 山组。
 */
(function () {
  "use strict";
  var cache = {}, imgEl = null, W = 0, H = 0;
  var dataUrl = null, hits = -1, cleared = -1, ready = false, err = null;

  function el(id) { return document.getElementById(id); }

  function build(v) {
    var src = el("mapBg");
    var href = src && src.getAttribute("href");
    if (!href) { err = "mapBg 无 href"; return null; }
    var vb = (el("map").getAttribute("viewBox") || "0 0 1536 1024").split(/\s+/).map(Number);
    W = vb[2]; H = vb[3];
    var im = new Image();
    im.onload = function () {
      try {
        var c = document.createElement("canvas"); c.width = W; c.height = H;
        var x = c.getContext("2d", { willReadFrequently: true });
        x.drawImage(im, 0, 0, W, H);
        var W_ = window.QXWASH && window.QXWASH[v];
        if (!W_) { err = "QXWASH." + v + " 缺失"; return; }
        var tbl = W_.wash, ta = W_.tint_alpha;
        var id = x.getImageData(0, 0, W, H), d = id.data;
        var hit = 0, cleared = 0, p = 0;
        for (var i = 0; i < W * H; i++, p += 4) {
          /* land-only：默认**透明**，只有目标有主陆地才写 wash 色。
             旧 thin module 整幅 drawImage 后对非目标 continue，导致非目标保留
             alpha 255（海/题签被复制覆盖 owner）—— 这正是本轮修掉的根因。 */
          var rid = (typeof idAt === "function") ? idAt(i % W, (i / W) | 0) : 0;
          var own = (rid && window.QX && QX.ownerOf && QXUI && QXUI.state)
            ? QX.ownerOf(QXUI.state, rid) : null;
          var col = (rid && own) ? tbl[String(rid)] : null;
          if (!col) { d[p + 3] = 0; cleared++; continue; }     /* 非目标 => 全透明 */
          d[p] = col[0]; d[p + 1] = col[1]; d[p + 2] = col[2]; d[p + 3] = ta;
          hit++;
        }
        x.putImageData(id, 0, 0);
        dataUrl = c.toDataURL("image/png");
        hits = hit;
        var w = el("qxWashB2");
        if (w) { w.setAttribute("href", dataUrl); w.setAttribute("opacity", "1"); }
        ready = true;
      } catch (e) { err = String(e && e.message || e); }
    };
    im.onerror = function () { err = "底图加载失败"; };
    im.src = href;
  }

  /* 唯一新增的 wash <image>：mapBg 之后、borderLayer 之前 */
  function mount() {
    if (document.getElementById("qxWashB2")) return;
    var mapBg = el("mapBg"), border = el("borderLayer");
    if (!mapBg || !border) { if (!err) err = "等 #mapBg/#borderLayer"; return; }
    var w = document.createElementNS("http://www.w3.org/2000/svg", "image");
    w.setAttribute("id", "qxWashB2");
    w.setAttribute("x", "0"); w.setAttribute("y", "0");
    w.setAttribute("width", "1536"); w.setAttribute("height", "1024");
    w.setAttribute("opacity", "1");
    w.setAttribute("pointer-events", "none");
    border.parentNode.insertBefore(w, border);      /* mapBg 之后、borderLayer 之前 */
    build("B");                                      /* QXWASH.B，参数原样 */
  }

  var tries = 0;
  function boot() {
    tries++;
    if (document.getElementById("mapBg") && document.getElementById("borderLayer")
        && window.QXWASH && window.QXWASH.B && typeof idAt === "function") {
      if (!window.__WASH_MOUNTED) { window.__WASH_MOUNTED = true; mount(); }
      return;
    }
    if (tries < 100) setTimeout(boot, 150);
    else err = err || "依赖未就绪";
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.__washDiag = function () {
    return { ready: ready, err: err, hits: hits, clearedAlpha0: cleared, W: W, H: H,
      dataUrlLen: dataUrl ? dataUrl.length : 0,
      img: (function () { var e = el("qxWashB2");
        return e ? { hrefLen: (e.getAttribute("href") || "").length, opacity: e.getAttribute("opacity") } : null; })(),
      layerOrder: [].map.call(el("map").children, function (e) { return e.id || e.tagName; }) };
  };
})();
