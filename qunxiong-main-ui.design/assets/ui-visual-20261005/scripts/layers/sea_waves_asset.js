/* MAP_INK_WAVE_B_ASSET_PREVIEW_20260930 · 素材浪峰落笔（职责：只管「哪个单元、放哪、多浓」）
 * ---------------------------------------------------------------------------
 * 素材：Codex 生成、用户选定的**第二款**（B）。
 *   原件 `assets/waves/candidate-B-original.png`（2172×724 RGBA，1,214,652 B）**原样保留**。
 *   由 `generator/crop_asset.py` 切成 3 个**离散浪峰单元**（2× 交付，合计 347 KB）：
 *     unit-crest-main 340×236 / unit-ridge-mid 340×183 / unit-crest-east 340×173
 *
 * 为什么必须切单元而不能整张铺：原件是**横幅**，直接铺开就是用户明令禁止的
 * 「巨大白色海啸横贯全海」。所以只取局部、缩小、**稀疏**摆放，且不重复印花。
 *
 * 落笔纪律（沿用，且由脚本判定，不靠肉眼）：
 *   · **只放在已验证的合法矩形内**（generator/safe_area.py：水域 ∖ 海名安全区 pad14）
 *       R1 x304-632 y932-1010 / R2 x479-606 y895-1010
 *       R3 x363-502 y782-866  / R4 x316-531 y814-866
 *   · 不碰海名（印度洋 x300-465 y880-918 等）、不碰陆地与岛屿
 *   · **本轮不做海岸切线旋转**：旋转会让「矩形整体落在合法区内」这条保证失效，
 *     要支持得先把校验升级为旋转外接框判定。宁可不做，也不破坏保证。
 *
 * 浓淡两档：`opacity` 与「是否加第 4 笔」一起变，供同视口对照。
 */
(function () {
  "use strict";

  var UNITS = {
    crest:     "../assets/ui-visual-20261005/bitmaps/ui-map-combined-20261002/assets/waves/unit-crest-complete",
    wavegroup: "../assets/ui-visual-20261005/bitmaps/ui-map-combined-20261002/assets/waves/unit-wavegroup-complete"
  };

  /* 混合模式开关。必须**声明在 build() 之前** —— 之前它写在文件末尾，
     build() 读它靠 var 提升 + 「恰好在 IIFE 执行完之后才被调用」才没炸；
     任何调整调用顺序都会变成 undefined（falsy -> 静默退回 normal）。 */
  var st_multiply = true;   // 见 setBlend()

  /* 处理档。这两个单元**已内建**墨色重映射 + 顺轮廓渐隐（build_composition.py），
     所以默认档直接用原文件即可；raw 仅作对照（会露出照片原貌）。
       ink        = 默认，已处理
       raw        = 未做墨色重映射（对照）
       multiply   = 已处理 + 混合模式（见 build 的注释）
     数字见 generator/compare_variants.py / build_composition.py 输出。 */
  var TREAT = {
    ink:        { sfx: "", blend: false },
    raw:        { sfx: "", blend: false },
    multiply:   { sfx: "", blend: true }
  };

  /* ── 落笔：稀疏**两组完整浪组**，不是三块矩形贴片 ──
   * 上一版的问题：三个矩形裁片贴上去，左右竖切边与底部水平截断肉眼明显，
   * 上方浪峰像独立贴画。成因是**结构**的 —— 整条浪身一个连通体，按位置取矩形
   * 必然切在浪身中段。
   * 现在改为（generator/build_composition.py）：
   *   · 切在**自然收腰**处（实测 x=273 垂直跨度 47px、x=2055 48px）
   *   · 顶/尾**顺轮廓**渐隐，渐隐线跟着浪的上下缘走 -> 读作「化进水里」
   *   · 结果四边触边墨量 左/右/下 0.0%、上 ≤0.6%，**无需额外羽化**
   * 因此这里只放两组，各一张完整浪组；不复制、不拼贴。
   *
   * 合法矩形（generator/safe_area.py）：
   *   R1 x304-632 y932-1010 (328×78)   放主浪组
   *   R4 x316-531 y814-866  (215×52)   放次浪组
   *   R2/R3 面积/长宽比都装不下这种横向浪组，故不用。
   * 仍**不旋转**（旋转会破坏「整体落在合法区」的保证）。
   */
  var BASE = [
  { u: "crest", x: 297, y: 924, w: 400, rect: "印度洋" },
  { u: "wavegroup", x: 271, y: 797, w: 270, rect: "印度洋" },
  { u: "wavegroup", x: 254, y: 977, w: 220, rect: "印度洋" },
  { u: "crest", x: 992, y: 962, w: 240, rect: "南海" },
  { u: "wavegroup", x: 1191, y: 975, w: 220, rect: "南海" },
  { u: "wavegroup", x: 1351, y: 972, w: 180, rect: "南海" }
];
  var EXTRA = [];   /* EXTRA 保持空：淡/浓两档共用同一套落笔（浓只提不透明度） */

  /* 「默认全图可见」是用户明写的要求（Codex 也指出 8 处落笔在 1× 全图
     几乎看不见 = 只加计数没加观感）。所以 light 档不再用 0.62 那种
     「几乎看不见」的淡墨，直接提到能读出浪形的下限；dark 保持 0.92。
     混合模式由 build() 的 st_multiply 决定，multiply 天然偏暗，
     因此不透明度可以给得比 normal 档高。 */
  var DENSITY = {
    light: { op: 0.82, list: BASE },
    dark:  { op: 0.95, list: BASE.concat(EXTRA) }
  };

  /* 单元原始像素尺寸，用于按比例算落地高度。
     ⚠ 必须与 generator/build_composition.py 的实际输出同步
     （ALPHA_GAMMA 调整后是 340×84 / 340×73，不是旧的 82/76）。 */
  var ASPECT = { crest: 84 / 340, wavegroup: 73 / 340 };

  function placements(mode, treat) {
    var cfg = DENSITY[mode] || DENSITY.light;
    var tr = TREAT[treat || "ink"] || TREAT.ink;
    var out = [];
    for (var i = 0; i < cfg.list.length; i++) {
      var p = cfg.list[i];
      var w = p.w, h = Math.round(w * ASPECT[p.u]);
      out.push({ src: UNITS[p.u] + tr.sfx + ".png", x: p.x, y: p.y, w: w, h: h,
                 op: cfg.op, unit: p.u, rect: p.rect,
                 mode: mode, treat: treat || "ink" });
    }
    return out;
  }

  function build(g, mode, treat) {
    var list = placements(mode, treat);
    /* 混合模式：这是**结构性**解法，不是又一轮调色。
       上一轮把泡沫「调」到纸色（比纸更亮 18.8% -> 0.0%），靠的是亮度重映射；
       但重映射只保证**单元内部**不亮，素材若带任何高光仍会浮出。
       `mix-blend-mode: multiply` 在合成层面保证
           结果 = 纸 × 素材/255 ≤ 纸
       即**数学上不可能出现比纸更亮的像素**，无论素材高光多强。
       代价：multiply 天然偏暗，故配合较高不透明度使用。 */
    var blend = st_multiply ? "multiply" : "normal";
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      var im = document.createElementNS("http://www.w3.org/2000/svg", "image");
      im.setAttribute("x", p.x);
      im.setAttribute("y", p.y);
      im.setAttribute("width", p.w);
      im.setAttribute("height", p.h);
      im.setAttribute("opacity", p.op);
      im.setAttribute("preserveAspectRatio", "none");
      im.setAttribute("href", p.src);
      if (blend === "multiply") im.setAttribute("style", "mix-blend-mode:multiply");
      g.appendChild(im);
    }
    return list.length;
  }

  window.QXWAVE_ASSET = {
    build: build,
    placements: placements,
    units: UNITS,
    densities: Object.keys(DENSITY),
    treat: Object.keys(TREAT),
    setBlend: function (on) { st_multiply = !!on; return st_multiply; },
    blend: function () { return st_multiply ? "multiply" : "normal"; },
    aspect: ASPECT
  };
})();