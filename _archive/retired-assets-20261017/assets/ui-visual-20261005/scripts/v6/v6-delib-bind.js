/* ══════════════════════════════════════════════════════════════════════
   v6-delib-bind.js — 真实朝议成品按钮绑定（局部模块 · 仅预览目录）
   ─────────────────────────────────────────────────────────────────────
   职责（只有这一件）：把**运行时已渲染**的朝议选项按钮
   `<button class="qx-opt" data-qx="delib" data-d="…" data-o="…">
      <b>固定 label</b><span>动态 desc</span></button>`
   的 `<b>` 字面 label，精确换成整图成品里对应 label 的那一套五态。

   为什么必须按 label 而不是按 data-d / data-o
   ────────────────────────────────────────────────────────────────────
   · 渲染模板见 assets/qx-ui.js:238-241（生产文件，本模块只读）：
       `data-d="' + esc(d.id) + '" data-o="' + esc(o.id) + '"`
   · data-d 只有两种形态：
       - 开局两项：`d-open-1` / `d-open-2`（qx-settle.js:129/140 硬编码）
       - 事件项  ：`ev.id + "-" + season`（qx-settle.js:963）→ `refugees-2`
                    `shortfall-3` …**season 每季不同**，集合不可枚举
   · data-o 只是 a/b/c 序位，同一序位在 8 个朝议里复用 → 不能唯一定位素材。
   ⇒ 唯一稳定、且与成品图同源的字面就是 `<b>` 的 label。

   两个素材包（都只读，本模块不生成/不裁切/不拼接/不绘材质）
   ────────────────────────────────────────────────────────────────────
   · paper-cinnabar-full-20261001     355 张，本表命中编号 055–071（17 条）
   · paper-cinnabar-court-gap-20261002  25 张，本表命中编号 072–076（5 条）
     —— 补的是开局两项朝议 d-open-1 的 a/b/c 与 d-open-2 的 b/c
        （qx-settle.js:132/134/136/145/147）。
   逐条 `base` 是唯一的包寻址方式；`BASE` 保留为原 355 包路径（向后兼容，
   且 17 条历史条目的 URL **一个字节都不变**）。**没有「按 label 猜编号」
   的通用生成器**：编号与文件名全部来自各包 MANIFEST 的真实 `file`/`label`。

   「令郡县自赈」只是 qx-settle.js:145 已存在的**朝议固定按钮文案**，
   本轮**只给它成品图**；不实现、不恢复已取消的郡县地图功能，不改任何
   玩法文案或处理函数。

   纪律
   ─────
   ① **只绑既有交互**：不新增/移除/替换任何事件监听器，不改
      `data-qx` / `data-d` / `data-o` / `disabled` / `aria-*` / 文本节点。
      生产侧 `#mBody` 的事件委托（qx-ui.js:713-729）继续原样生效。
   ② **只整图 contain 等比缩放**：把成品图当整张底图铺进一个
      按素材真实宽高比撑高的方框（`--qxpc-ar`），`background-size: contain`。
      不裁切、不拼接、不重绘、不叠任何可见固定字。
   ③ **动态 DOM 保留**：`<span>` 的动态 desc 继续可见可读；`<b>` 的文字
      只做**视觉**隐藏（`color:transparent`），仍留在无障碍树里作可访问名。
   ④ **未知 label 不 fallback**：成品图里没有的字面**绝不**改用 DOM 文字
      冒充成品效果，也不塞任何"最接近"的图；标 `data-qxpc-plate="0"`
      并汇总到 `unmapped` 报告，等人处理。
   ⑤ **尺寸不足要按真实墨字范围报**：素材画布 1774×887，但**字只占其中
      一部分**。旧报告的「成品字高约图高 1/8」（≈111px）经只读像素实测
      **不成立**：本表 22 条 normal 原图按**近中性深墨**条件（alpha>128、
      灰度<110、通道差<45 → 排除朱砂红；闭区间 bbox）只读重算，墨字包围盒
      高度真实落在 **299–377px**（画布高的 33.7%–42.5%）。故这里按每条记录
      的真实 `inkH` 折算屏幕有效字高 `方框高 × inkH / 画布高`，低于
      `MIN_INK_PX` 只记 `tooSmall`（只报，**不缩字、不硬塞小图**）。
      057 早前按更宽的偏红暗条件记成 434px，那多出的 118 行只由 2 个朱砂
      杂点撑起（RGB≈79,6,3、通道差 76，非字身），已按实际量测改为 316px。
      此 bbox 是**阈值相关**的暗像素度量：不是语义字形分割，也不是实页字高。
   ⑥ file:// 不能 fetch，故素材表**内嵌**；本表由
      `court-complete25-20261002/qa/build-table.mjs` 从**真实规则层**
      （真跑 `assets/qx-core.js`）+ 两个真实 MANIFEST + 真实磁盘像素生成，
      并对 110 个真实文件逐一复核 sha256/bytes/尺寸/模式。
   ══════════════════════════════════════════════════════════════════════ */
(function (global) {
  "use strict";
  if (global.__qxpcDelib) return;

  /* ── 素材基址（file:// 绝对 URL；与 v6-paper-cinnabar.css 同源）────── */
  var BASE = "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/";
  var BASE_GAP = "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-court-gap-20261002/";

  /* ── 成品表：label → 编号 + 真实宽高 + **真实墨字范围** + 包基址 ──────
     22 条 = 运行时 22 个可达 label 的**全集**，无缺口、无 fallback。
     17 条来自 355 包（055–071），5 条来自补图包（072–076）。
     inkH/inkW = normal 态图里深墨像素包围盒的真实高/宽（只读量测）。
     生成源：court-complete25-20261002/qa/{build-table.mjs,measure-ink.py,
     delib-table-22.json,ink-measurements.json}。 */
  var TABLE = {
  "闭关拒之": { no: "057", w: 1774, h: 887, inkH: 316, inkW: 1181, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/", states: { normal: "button-057-normal.png", hover: "button-057-hover.png", active: "button-057-active.png", focus: "button-057-focus.png", disabled: "button-057-disabled.png" } },
  "不报不赈": { no: "076", w: 1774, h: 887, inkH: 311, inkW: 1224, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-court-gap-20261002/", states: { normal: "button-076-normal.png", hover: "button-076-hover.png", active: "button-076-active.png", focus: "button-076-focus.png", disabled: "button-076-disabled.png" } },
  "不许": { no: "069", w: 1774, h: 887, inkH: 377, inkW: 766, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/", states: { normal: "button-069-normal.png", hover: "button-069-hover.png", active: "button-069-active.png", focus: "button-069-focus.png", disabled: "button-069-disabled.png" } },
  "不治": { no: "066", w: 1774, h: 887, inkH: 359, inkW: 725, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/", states: { normal: "button-066-normal.png", hover: "button-066-hover.png", active: "button-066-active.png", focus: "button-066-focus.png", disabled: "button-066-disabled.png" } },
  "常礼相待": { no: "062", w: 1774, h: 887, inkH: 333, inkW: 1186, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/", states: { normal: "button-062-normal.png", hover: "button-062-hover.png", active: "button-062-active.png", focus: "button-062-focus.png", disabled: "button-062-disabled.png" } },
  "发帑治河": { no: "064", w: 1774, h: 887, inkH: 333, inkW: 1216, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/", states: { normal: "button-064-normal.png", hover: "button-064-hover.png", active: "button-064-active.png", focus: "button-064-focus.png", disabled: "button-064-disabled.png" } },
  "发银酬之": { no: "067", w: 1774, h: 887, inkH: 322, inkW: 1191, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/", states: { normal: "button-067-normal.png", hover: "button-067-hover.png", active: "button-067-active.png", focus: "button-067-focus.png", disabled: "button-067-disabled.png" } },
  "厚礼相待": { no: "061", w: 1774, h: 887, inkH: 343, inkW: 1244, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/", states: { normal: "button-061-normal.png", hover: "button-061-hover.png", active: "button-061-active.png", focus: "button-061-focus.png", disabled: "button-061-disabled.png" } },
  "缓征半数": { no: "060", w: 1774, h: 887, inkH: 342, inkW: 1168, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/", states: { normal: "button-060-normal.png", hover: "button-060-hover.png", active: "button-060-active.png", focus: "button-060-focus.png", disabled: "button-060-disabled.png" } },
  "减赋安民": { no: "073", w: 1774, h: 887, inkH: 313, inkW: 1204, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-court-gap-20261002/", states: { normal: "button-073-normal.png", hover: "button-073-hover.png", active: "button-073-active.png", focus: "button-073-focus.png", disabled: "button-073-disabled.png" } },
  "简慢待之": { no: "063", w: 1774, h: 887, inkH: 337, inkW: 1173, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/", states: { normal: "button-063-normal.png", hover: "button-063-hover.png", active: "button-063-active.png", focus: "button-063-focus.png", disabled: "button-063-disabled.png" } },
  "就食邻郡": { no: "065", w: 1774, h: 887, inkH: 319, inkW: 1168, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/", states: { normal: "button-065-normal.png", hover: "button-065-hover.png", active: "button-065-active.png", focus: "button-065-focus.png", disabled: "button-065-disabled.png" } },
  "开仓纳之": { no: "055", w: 1774, h: 887, inkH: 325, inkW: 1199, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/", states: { normal: "button-055-normal.png", hover: "button-055-hover.png", active: "button-055-active.png", focus: "button-055-focus.png", disabled: "button-055-disabled.png" } },
  "开仓赈济": { no: "058", w: 1774, h: 887, inkH: 345, inkW: 1201, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/", states: { normal: "button-058-normal.png", hover: "button-058-hover.png", active: "button-058-active.png", focus: "button-058-focus.png", disabled: "button-058-disabled.png" } },
  "令郡县自赈": { no: "075", w: 1774, h: 887, inkH: 299, inkW: 1272, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-court-gap-20261002/", states: { normal: "button-075-normal.png", hover: "button-075-hover.png", active: "button-075-active.png", focus: "button-075-focus.png", disabled: "button-075-disabled.png" } },
  "遣使通好": { no: "074", w: 1774, h: 887, inkH: 328, inkW: 1206, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-court-gap-20261002/", states: { normal: "button-074-normal.png", hover: "button-074-hover.png", active: "button-074-active.png", focus: "button-074-focus.png", disabled: "button-074-disabled.png" } },
  "如常征赋": { no: "059", w: 1774, h: 887, inkH: 353, inkW: 1208, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/", states: { normal: "button-059-normal.png", hover: "button-059-hover.png", active: "button-059-active.png", focus: "button-059-focus.png", disabled: "button-059-disabled.png" } },
  "询问民瘼": { no: "071", w: 1774, h: 887, inkH: 311, inkW: 1159, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/", states: { normal: "button-071-normal.png", hover: "button-071-hover.png", active: "button-071-active.png", focus: "button-071-focus.png", disabled: "button-071-disabled.png" } },
  "以爵酬之": { no: "068", w: 1774, h: 887, inkH: 330, inkW: 1134, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/", states: { normal: "button-068-normal.png", hover: "button-068-hover.png", active: "button-068-active.png", focus: "button-068-focus.png", disabled: "button-068-disabled.png" } },
  "择隘收编": { no: "056", w: 1774, h: 887, inkH: 327, inkW: 1164, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/", states: { normal: "button-056-normal.png", hover: "button-056-hover.png", active: "button-056-active.png", focus: "button-056-focus.png", disabled: "button-056-disabled.png" } },
  "照常办事": { no: "070", w: 1774, h: 887, inkH: 348, inkW: 1206, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/", states: { normal: "button-070-normal.png", hover: "button-070-hover.png", active: "button-070-active.png", focus: "button-070-focus.png", disabled: "button-070-disabled.png" } },
  "整军备边": { no: "072", w: 1774, h: 887, inkH: 340, inkW: 1189, base: "../assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-court-gap-20261002/", states: { normal: "button-072-normal.png", hover: "button-072-hover.png", active: "button-072-active.png", focus: "button-072-focus.png", disabled: "button-072-disabled.png" } },
  };

  var STATES = ["normal", "hover", "active", "focus", "disabled"];

  /* 可读下限（CSS px），**只报不改**：
     · MIN_PLATE —— 成品方框实测宽/高下限。
     · MIN_INK_PX —— 按**真实墨字范围**折算的屏幕有效字高下限。
       旧口径「成品字高约图高 1/8」已被只读像素实测推翻：本表 22 条
       normal 原图按近中性深墨条件（alpha>128、灰度<110、通道差<45）重算，
       墨字 bbox 高真实为 299–377px（画布 887px），即画布高的 33.7%–42.5%。
       折算式：有效字高 = 方框高 × inkH / 画布高。
       该 bbox 是阈值相关像素度量，非语义字形分割、非实页字高。
       低于下限**只记 tooSmall**，绝不缩字、绝不换更小的图硬塞。 */
  var MIN_PLATE = { w: 160, h: 40 };
  var MIN_INK_PX = 12;

  /* 零宽 / 方向控制 / BOM，以及 NBSP / 全角空格 */
  var RE_ZERO = new RegExp("[\\u200B-\\u200F\\u2060\\uFEFF]", "g");
  var RE_SPACE = new RegExp("[\\u00A0\\u3000]", "g");
  var RE_WS = new RegExp("\\s+", "g");

  /* ── 纯函数：label 归一 ──────────────────────────────────────────
     只做无信息损失的处理：去零宽字符、空白归一、连续空白折叠。
     **不改任何汉字、不删任何标点**（像「详情 ▸」里的 ▸ 是 label 的
     一部分，不是噪声），也不做繁简/异体归一。 */
  function normalizeLabel(raw) {
    if (raw == null) return "";
    return String(raw).replace(RE_ZERO, "").replace(RE_SPACE, " ").replace(RE_WS, " ").trim();
  }

  /* 纯函数：归一后的 label → 成品条目；找不到就是 null（不 fallback） */
  function resolve(label) {
    var k = normalizeLabel(label);
    return Object.prototype.hasOwnProperty.call(TABLE, k) ? TABLE[k] : null;
  }

  /* 素材包基址：优先取条目自己的 base（唯一寻址方式），
     老条目若没有 base 才回落到 BASE —— 17 条历史条目的 URL 因此不变。 */
  function baseOf(hit) { return hit.base || BASE; }

  function cssUrl(base, file) { return 'url("' + new URL(base + file, document.baseURI).href + '")'; }

  /* ── 单个按钮绑定 ────────────────────────────────────────────────
     只写 5 个自定义属性 + 5 个 data-*，不碰结构、不碰事件、不碰文本。 */
  function bindOne(btn, stats) {
    var b = btn.querySelector("b");
    var label = normalizeLabel(b && b.textContent);
    var hit = resolve(label);

    if (!hit) {
      btn.setAttribute("data-qxpc-plate", "0");
      if (label) btn.setAttribute("data-qxpc-label", label);
      stats.unmapped[label || "(空 label)"] = true;
      stats.unmappedCount++;
      return false;
    }

    var base = baseOf(hit);
    var s = btn.style;
    s.setProperty("--qxpc-n", cssUrl(base, hit.states.normal));
    s.setProperty("--qxpc-hv", cssUrl(base, hit.states.hover));
    s.setProperty("--qxpc-a", cssUrl(base, hit.states.active));
    s.setProperty("--qxpc-f", cssUrl(base, hit.states.focus));
    s.setProperty("--qxpc-d", cssUrl(base, hit.states.disabled));
    s.setProperty("--qxpc-ar", hit.w + " / " + hit.h);
    btn.setAttribute("data-qxpc-plate", "1");
    btn.setAttribute("data-qxpc-no", hit.no);
    btn.setAttribute("data-qxpc-label", label);
    /* 真实墨字占画布高的比例（6 位小数），供 measurePlates 折算有效字高 */
    btn.setAttribute("data-qxpc-inkr", (hit.inkH / hit.h).toFixed(6));
    stats.bound++;
    return true;
  }

  /* 只量不改：量完把实测宽高与折算有效字高写进按钮的 data-*，
     供人工/后续检查读。低于下限只标 toosmall 并汇总，不动任何样式。 */
  function measurePlates(stats) {
    var list = document.querySelectorAll('.qx-opt[data-qxpc-plate="1"]');
    for (var i = 0; i < list.length; i++) {
      var btn = list[i];
      var b = btn.querySelector("b");
      if (!b || !b.getBoundingClientRect) continue;
      var r = b.getBoundingClientRect();
      var dim = Math.round(r.width) + "x" + Math.round(r.height);
      btn.setAttribute("data-qxpc-measured", dim);
      var ratio = parseFloat(btn.getAttribute("data-qxpc-inkr"));
      if (!(ratio > 0)) continue;
      var ink = r.height * ratio;
      btn.setAttribute("data-qxpc-ink", ink.toFixed(1));
      if (r.width < MIN_PLATE.w || r.height < MIN_PLATE.h || ink < MIN_INK_PX) {
        btn.setAttribute("data-qxpc-toosmall", "1");
        stats.tooSmall.push({ no: btn.getAttribute("data-qxpc-no"),
                              label: btn.getAttribute("data-qxpc-label"),
                              measured: dim, inkPx: Number(ink.toFixed(1)) });
      }
    }
    return stats.tooSmall.length;
  }

  var SEL = '.qx-opt[data-qx="delib"]';

  function newStats() {
    return { scanned: 0, bound: 0, unmappedCount: 0, unmapped: {}, tooSmall: [], passes: 0 };
  }
  var stats = newStats();
  var lastWarned = "";

  function bindAll() {
    var list = document.querySelectorAll(SEL);
    stats.passes++;
    stats.scanned = list.length;
    for (var i = 0; i < list.length; i++) bindOne(list[i], stats);
    measurePlates(stats);

    /* 未收录 label：集合变化才 warn，避免每帧刷屏 */
    var keys = Object.keys(stats.unmapped).sort();
    var sig = keys.join("|");
    if (sig && sig !== lastWarned) {
      lastWarned = sig;
      console.warn("[v6-delib-bind] 成品图里没有这些朝议 label，已保持原生 DOM 表现、不 fallback：" + sig);
    }
    return stats;
  }

  /* ── 观察器：只读 childList，不监听属性，避免与自身写入互相触发 ──
     生产侧每次开面板都 `$("#mBody").innerHTML = v.html`（qx-ui.js:207），
     面板内容整体替换 → childList 必然触发。合并到一帧后统一绑。 */
  var pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    var run = function () { pending = false; bindAll(); };
    if (global.requestAnimationFrame) global.requestAnimationFrame(run);
    else setTimeout(run, 0);
  }

  function boot() {
    var host = document.getElementById("mBody");
    bindAll();
    if (host && global.MutationObserver) {
      var mo = new MutationObserver(function (recs) {
        for (var i = 0; i < recs.length; i++) if (recs[i].addedNodes.length) { schedule(); return; }
      });
      mo.observe(host, { childList: true, subtree: true });
    }
    global.addEventListener("resize", schedule);
    console.log("[v6-delib-bind] 朝议成品绑定已就绪：本次 " + stats.bound + "/" + stats.scanned +
                " 命中，内嵌表 " + Object.keys(TABLE).length + " 条（" +
                STATES.length * Object.keys(TABLE).length + " 张成品图），未收录 " +
                Object.keys(stats.unmapped).length + " 种");
  }

  global.__qxpcDelib = {
    BASE: BASE, BASE_GAP: BASE_GAP, TABLE: TABLE, STATES: STATES,
    MIN_PLATE: MIN_PLATE, MIN_INK_PX: MIN_INK_PX,
    normalizeLabel: normalizeLabel, resolve: resolve, bindOne: bindOne,
    bindAll: bindAll, schedule: schedule,
    report: function () {
      return { scanned: stats.scanned, bound: stats.bound, passes: stats.passes,
               tableSize: Object.keys(TABLE).length,
               unmappedCount: stats.unmappedCount, unmapped: Object.keys(stats.unmapped),
               tooSmall: stats.tooSmall.slice() };
    },
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})(typeof window !== "undefined" ? window : globalThis);