/* qx-ocean-ochre.js · 海洋底色像素层（独立小模块）
 * 任务 UI_OCHRE_BOLD_HUMAN_RETRY2_20261003 · 任务 A（建层与全 rid0 铺色）
 * 任务 UI_OCEAN_REFERENCE_PARCHMENT_TITLE_FIX_20261003（改代表底色 + 只铺真实主海域，保原题签）
 * ------------------------------------------------------------------
 * 为什么必须是**像素层**而不是只改 SVG 背后的 CSS：
 *   #map 下的 #mapBg 是 <image href>（运行时还会被 QXMAP 换成 qx-map-terrain.png），
 *   任何写在 #map / .map-frame 上的 background 都会被这张不透明位图整幅盖住。
 *   所以海洋色只能作为 **#mapBg 之后的一张真实图层**（<image id="qxOcean">）落进去。
 *
 * 只做三件事，逐条都可核：
 *   1) 等页面**真实** maskData 初始化完成（buildIndex 跑过，idAt 可用），
 *      且 mask 里确实存在 rid 1..32 —— 否则**拒绝铺色**，绝不出现
 *      「mask 未加载 → idAt 全 0 → 整幅陆地被海洋色覆盖」。
 *   2) 只给**与最大 rid 0 连通域相连**的像素铺色（见下「为什么必须判连通性」），
 *      其余 rid 0、rid 1..32、未知 rid 一律 alpha 0。
 *   3) 把结果写成 data: URI 填进 #qxOcean 的 href；图层本身在 HTML 里就静态插在
 *      #mapBg 之后 ⇒ 一定在 landwash(B2) / 海浪组 / 山水组 / 国界 / 归属色 / 高亮**之下**。
 *
 * 为什么必须判连通性（不能只看 rid == 0）：
 *   mask 的 rid 0 意思是「未被任何国家认领」，它同时包含三样东西 —— 真正相连的海域、
 *   左上角那块**烘在底图 qx-map-terrain.png 里**的题签留白、以及少量孤立孔洞。
 *   题签不是独立图层，它就是 #mapBg 那张位图的一部分，所以「插在 mapBg 之后」的任何海洋层
 *   在结构上都不可能把它抬到上面；唯一可行的保护是**不给它铺色**，让它原样透出。
 *   因此判据改成「rid == 0 且属于最大的四邻 rid 0 连通域」：
 *   不硬编码题签矩形、不按坐标裁图、不重绘文字、不改生成器，也不把任何统计数字写成阈值。
 *
 * 颜色：代表底色 #f6e5c7 = sRGB(246,229,199)，取自人工参考图海域 ROI 的主色，
 *       覆盖上一轮的 #b08a3e（那不再是现行决定）。只改海洋底色，不采纳参考图的图案/文字/边框。
 *
 * 明确不改（越界即错）：mask / 生成器 / 地图参数 / 五主浪 / 零 aux / 山 2 / B2 /
 * 32 国 owner / 朱砂陆地国界 / 海岸线 / 全幅暗罩高亮 / 任何 file:// 依赖路径。
 *
 * 依赖页面已有的两个全局（同 wash-b2-overlay.landonly.js 的既有做法）：
 *   idAt     —— 页面顶层 function，mask 就绪的既有信号
 *   maskData —— 页面顶层 let，buildIndex() 里抽 R 通道后的真实结果
 *              （Uint8Array，1 字节/像素 = rid；本轮 MAP_REF_IMPROVE_20261020
 *               由 RGBA 全量改为 R 通道单字节，本模块的下标/长度断言已同步）
 */
(function () {
  "use strict";

  var COLOR_HEX = "#f6e5c7";
  var RGB = [246, 229, 199];         /* #f6e5c7 的 sRGB 分量，离线逐像素实测一致 */
  var MAX_RID = 32;                 /* 32 国 owner 上限；rid > 32 视为未知，不铺色 */
  var EXPECT_W = 1536, EXPECT_H = 1024;
  var MAX_TRIES = 200, INTERVAL_MS = 120;

  var S = {
    module: "qx-ocean-ochre",
    colorHex: COLOR_HEX,
    rgb: RGB.slice(),
    maxRid: MAX_RID,
    tries: 0,
    painted: false,
    reason: "未启动",
    guard: null,
    W: 0, H: 0,
    oceanPixels: 0,
    landPixels: 0,
    unknownRidPixels: 0,
    rid0Pixels: 0,
    mainComponentPixels: 0,
    nonMainComponentPixels: 0,
    componentCount: 0,
    mainComponentBBox: null,
    hrefLen: 0,
    layerOrder: null
  };

  function el(id) { return document.getElementById(id); }

  /* 页面 SVG 的真实 viewBox 尺寸 —— 不写死 1536/1024 的第二份真相 */
  function dims() {
    var svg = el("map");
    if (!svg) return null;
    var vb = (svg.getAttribute("viewBox") || "").split(/\s+/).map(Number);
    if (vb.length !== 4 || !(vb[2] > 0) || !(vb[3] > 0)) return null;
    return { w: vb[2], h: vb[3] };
  }

  /* 就绪守卫。返回 {ok, reason, landPixels, seaPixels, unknownRidPixels}。任何不确定都拒绝铺色。 */
  function guard(maskData, w, h) {
    if (typeof idAt !== "function") {
      return { ok: false, reason: "idAt 未定义：页面主脚本尚未执行" };
    }
    if (!maskData) {
      return { ok: false, reason: "maskData 为 null：buildIndex() 尚未完成" };
    }
    if (!w || !h) {
      return { ok: false, reason: "#map 的 viewBox 不可解析" };
    }
    if (w !== EXPECT_W || h !== EXPECT_H) {
      return { ok: false, reason: "viewBox " + w + "x" + h + " != 预期的 " + EXPECT_W + "x" + EXPECT_H };
    }
    if (maskData.length !== w * h) {
      return { ok: false, reason: "maskData 长度 " + maskData.length + " != " + (w * h) };
    }
    var land = 0, unknown = 0, sea = 0;
    for (var i = 0; i < maskData.length; i++) {
      var r = maskData[i] | 0;
      if (r === 0) sea++;
      else if (r >= 1 && r <= MAX_RID) land++;
      else unknown++;
    }
    if (land === 0) {
      /* 这是「idAt 全 0」的确切形态：一旦铺色就是整幅陆地被覆盖，必须拒绝。 */
      return { ok: false, reason: "mask 内 rid 1..32 计数 = 0（全 0 / 未就绪），拒绝铺色",
               landPixels: 0, seaPixels: sea, unknownRidPixels: unknown };
    }
    if (sea === 0) {
      /* 没有 rid 0 就没有「真实海域」可言：无主分量可选，任何输出都只是猜测，拒绝。 */
      return { ok: false, reason: "mask 内 rid 0 计数 = 0（无海域），拒绝铺色",
               landPixels: land, seaPixels: 0, unknownRidPixels: unknown };
    }
    return { ok: true, reason: "mask 就绪", landPixels: land, seaPixels: sea, unknownRidPixels: unknown };
  }

  /* rid 0 的**四邻**连通分量分解，并选出最大的一片当「真实海域」。
   * 返回 labels：每个 rid 0 像素的 1-based 分量号（0 = 不是 rid 0），其余为 0。
   * 选最大分量用严格大于比较 ⇒ 并列时取栅格扫描里最先出现的那片，结果确定可复现。
   * 不含任何坐标常量、矩形或统计阈值：换一张 mask 也照样成立。 */
  function oceanComponents(maskData, w, h) {
    var n = w * h;
    var labels = new Int32Array(n);
    var stack = new Int32Array(n);
    var comps = [];
    var rid0 = 0;
    for (var i = 0; i < maskData.length; i++) {
      if ((maskData[i] | 0) !== 0) continue;
      rid0++;
      var idx = i;
      if (labels[idx]) continue;
      var id = comps.length + 1;
      var sp = 0, size = 0;
      var minX = w, maxX = -1, minY = h, maxY = -1, touchesFrame = 0;
      stack[sp++] = idx; labels[idx] = id;
      while (sp > 0) {
        var j = stack[--sp];
        var jx = j % w, jy = (j / w) | 0;
        size++;
        if (jx < minX) minX = jx;
        if (jx > maxX) maxX = jx;
        if (jy < minY) minY = jy;
        if (jy > maxY) maxY = jy;
        if (jx === 0 || jy === 0 || jx === w - 1 || jy === h - 1) touchesFrame = 1;
        if (jx > 0     && labels[j - 1] === 0 && (maskData[j - 1] | 0) === 0) { labels[j - 1] = id; stack[sp++] = j - 1; }
        if (jx < w - 1 && labels[j + 1] === 0 && (maskData[j + 1] | 0) === 0) { labels[j + 1] = id; stack[sp++] = j + 1; }
        if (jy > 0     && labels[j - w] === 0 && (maskData[j - w] | 0) === 0) { labels[j - w] = id; stack[sp++] = j - w; }
        if (jy < h - 1 && labels[j + w] === 0 && (maskData[j + w] | 0) === 0) { labels[j + w] = id; stack[sp++] = j + w; }
      }
      comps.push({ id: id, size: size, bbox: [minX, minY, maxX, maxY], touchesFrame: touchesFrame });
    }
    var mainId = 0, mainSize = 0, mainBBox = null;
    for (var k = 0; k < comps.length; k++) {
      if (comps[k].size > mainSize) { mainSize = comps[k].size; mainId = comps[k].id; mainBBox = comps[k].bbox; }
    }
    return { labels: labels, comps: comps, rid0Pixels: rid0,
             mainId: mainId, mainSize: mainSize, mainBBox: mainBBox,
             nonMainPixels: rid0 - mainSize };
  }

  /* 纯像素函数：只给**主海域**（与最大 rid 0 连通域同分量）铺色并置 alpha 255；
     与主海域不连通的 rid 0（题签留白 / 孤立孔洞）、rid 1..32 陆地、未知 rid 全部保持 0,0,0,0。
     这样 #mapBg 里烘着的原题签像素一个都不被覆盖，海岸线墨也不受影响。 */
  function buildOceanImageData(maskData, w, h) {
    var comp = oceanComponents(maskData, w, h);
    var out = new Uint8ClampedArray(w * h * 4);
    var ocean = 0, land = 0, unknown = 0;
    for (var i = 0, p = 0; i < maskData.length; i++, p += 4) {
      var r = maskData[i] | 0;
      if (r === 0) {
        if (comp.labels[i] === comp.mainId) {
          out[p] = RGB[0]; out[p + 1] = RGB[1]; out[p + 2] = RGB[2]; out[p + 3] = 255;
          ocean++;
        }
        /* 其余 rid 0 保持全 0：底图原样透出（题签因此得以保留） */
      } else if (r <= MAX_RID) {
        land++;                       /* 保持 0,0,0,0：陆地不铺色 */
      } else {
        unknown++;                    /* 未知 rid：同样保持全 0，不猜 */
      }
    }
    return { data: out, W: w, H: h, oceanPixels: ocean, landPixels: land,
             unknownRidPixels: unknown,
             rid0Pixels: comp.rid0Pixels,
             mainComponentPixels: comp.mainSize,
             mainComponentBBox: comp.mainBBox,
             mainComponentId: comp.mainId,
             nonMainComponentPixels: comp.nonMainPixels,
             componentCount: comp.comps.length,
             components: comp.comps };
  }

  function layerOrder() {
    var svg = el("map");
    if (!svg) return null;
    return Array.prototype.map.call((el("qxCamera")||svg).children, function (e) {
      return e.id || e.tagName;
    });
  }

  /* 真正的落地动作：只在守卫通过后执行一次（重复调用是 no-op） */
  function paintOnce() {
    if (S.painted) return true;
    var node = el("qxOcean");
    if (!node) { S.reason = "等 #qxOcean 图层"; return false; }
    var d = dims();
    if (!d) { S.reason = "等 #map 的 viewBox"; return false; }
    var g = guard(maskData, d.w, d.h);
    S.guard = g;
    if (!g.ok) { S.reason = g.reason; return false; }

    var built = buildOceanImageData(maskData, d.w, d.h);
    var c = document.createElement("canvas");
    c.width = d.w; c.height = d.h;
    var x = c.getContext("2d");
    var img = x.createImageData(d.w, d.h);
    img.data.set(built.data);
    x.putImageData(img, 0, 0);
    node.setAttribute("href", c.toDataURL("image/png"));

    S.painted = true;
    S.W = d.w; S.H = d.h;
    S.oceanPixels = built.oceanPixels;
    S.landPixels = built.landPixels;
    S.unknownRidPixels = built.unknownRidPixels;
    S.rid0Pixels = built.rid0Pixels;
    S.mainComponentPixels = built.mainComponentPixels;
    S.nonMainComponentPixels = built.nonMainComponentPixels;
    S.componentCount = built.componentCount;
    S.mainComponentBBox = built.mainComponentBBox;
    S.hrefLen = (node.getAttribute("href") || "").length;
    S.layerOrder = layerOrder();
    S.reason = "已铺色（主海域 rid0 连通域 " + built.mainComponentPixels + " px；" +
               "未铺色的非主 rid0 " + built.nonMainComponentPixels + " px 保留底图题签）";
    return true;
  }

  function boot() {
    if (window.__QX_OCEAN_BOOTED) return;
    window.__QX_OCEAN_BOOTED = true;
    (function loop() {
      S.tries++;
      if (paintOnce()) return;
      if (S.tries < MAX_TRIES) setTimeout(loop, INTERVAL_MS);
      else S.reason = "超过 " + MAX_TRIES + " 次仍未就绪：" + S.reason;
    })();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  /* 暴露给离线验收：离线 harness 直接调用 buildOceanImageData / oceanComponents / guard，
     跑的是本文件的真实代码，不存在「离线另写一份等价算法」。 */
  window.QXOCEAN_OCHRE = {
    COLOR_HEX: COLOR_HEX,
    RGB: RGB.slice(),
    MAX_RID: MAX_RID,
    EXPECT_W: EXPECT_W,
    EXPECT_H: EXPECT_H,
    guard: guard,
    oceanComponents: oceanComponents,
    buildOceanImageData: buildOceanImageData,
    paintOnce: paintOnce,
    boot: boot,
    dims: dims,
    layerOrder: layerOrder,
    diag: function () {
      var n = el("qxOcean");
      return {
        module: S.module, colorHex: S.colorHex, rgb: S.rgb.slice(), maxRid: S.maxRid,
        tries: S.tries, painted: S.painted, reason: S.reason,
        guard: S.guard, W: S.W, H: S.H,
        oceanPixels: S.oceanPixels, landPixels: S.landPixels,
        unknownRidPixels: S.unknownRidPixels,
        rid0Pixels: S.rid0Pixels,
        mainComponentPixels: S.mainComponentPixels,
        nonMainComponentPixels: S.nonMainComponentPixels,
        componentCount: S.componentCount,
        mainComponentBBox: S.mainComponentBBox,
        hrefLen: S.hrefLen,
        img: n ? {
          x: n.getAttribute("x"), y: n.getAttribute("y"),
          width: n.getAttribute("width"), height: n.getAttribute("height"),
          pointerEvents: n.getAttribute("pointer-events"),
          opacity: n.getAttribute("opacity"),
          hrefLen: (n.getAttribute("href") || "").length,
          parentIsMap: n.parentNode === el("map"),
          prevSiblingId: n.previousElementSibling ? n.previousElementSibling.id : null
        } : null,
        layerOrder: layerOrder()
      };
    }
  };
})();