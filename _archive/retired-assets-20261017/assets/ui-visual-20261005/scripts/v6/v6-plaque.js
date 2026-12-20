/* ══════════════════════════════════════════════════════════════════════
   v6-plaque.js — 把真实 DOM 按钮升级为「牌」，并按实际尺寸生成牌形轮廓
   ─────────────────────────────────────────────────────────────────────
   为什么需要 JS：
     CSS 的 `clip-path: path()` 只接受**绝对像素**，而牌形轮廓必须随按钮尺寸
     变化（宽高不等、耳的凸出量按比例）。纯 CSS 给不出"任意尺寸的耳形"，
     所以这里按 getBoundingClientRect 的实测尺寸生成 path 写进 `--plaque-path`。

   **纪律（沿用 V5 已修的两条，勿简化）**
     ① 观察器只读不写；写入一律经单一 debounce 调度，且**值真变才写**。
        同值 setAttribute 也会触发 MutationObserver，曾导致 900×700 下
        load 事件永不触发——这是 V4 修过的真实缺陷。
     ② 消息分级与窄屏入口一律走 tier-sync.js / msg-entry.js，本文件不碰。
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  if (window.__v6PlaqueApplied) return;
  window.__v6PlaqueApplied = true;

  var stats = { upgraded: 0, faces: 0, pathWrites: 0, skips: 0, cycles: 0 };

  /* ── 牌形轮廓：四角圆转 + 左右两耳（参考图识别特征）────────────────
     x,y = 元素尺寸；rim/bev = 包边与斜面厚度；lobe = 两耳外凸量。
     耳形由「凹进去再鼓出来」两段贝塞尔构成，不是简单圆角。 */
  function plaquePath(w, h, opt) {
    var r = Math.max(4, Math.min(opt.round, Math.min(w, h) * 0.42));
    var lobe = Math.max(0, Math.min(opt.lobe, w * 0.06, h * 0.18));
    var inner = Math.max(r + 2, h * 0.30);      /* 耳的纵向半长 */
    var x0 = 0, y0 = 0, x1 = w, y1 = h;
    var cy = h / 2;
    var p = [];
    p.push("M " + (x0 + r) + " " + y0);
    p.push("L " + (x1 - r) + " " + y0);
    p.push("Q " + x1 + " " + y0 + " " + x1 + " " + (y0 + r));
    /* 右耳：上段内收 → 中段外凸 → 下段回收 */
    p.push("L " + x1 + " " + (cy - inner));
    p.push("C " + (x1 + lobe) + " " + (cy - inner * 0.62) + " " + (x1 + lobe) + " " + (cy + inner * 0.62) + " " + x1 + " " + (cy + inner));
    p.push("L " + x1 + " " + (y1 - r));
    p.push("Q " + x1 + " " + y1 + " " + (x1 - r) + " " + y1);
    p.push("L " + (x0 + r) + " " + y1);
    p.push("Q " + x0 + " " + y1 + " " + x0 + " " + (y1 - r));
    p.push("L " + x0 + " " + (cy + inner));
    p.push("C " + (x0 - lobe) + " " + (cy + inner * 0.62) + " " + (x0 - lobe) + " " + (cy - inner * 0.62) + " " + x0 + " " + (cy - inner));
    p.push("L " + x0 + " " + (y0 + r));
    p.push("Q " + x0 + " " + y0 + " " + (x0 + r) + " " + y0);
    p.push("Z");
    return p.join(" ");
  }

  function optsOf(el) {
    var cs = getComputedStyle(el);
    var num = (v, d) => { var n = parseFloat(v); return isFinite(n) ? n : d; };
    return {
      rim: num(cs.getPropertyValue("--bz-rim"), 9),
      lobe: num(cs.getPropertyValue("--bz-lobe"), 14),
      round: num(cs.getPropertyValue("--bz-round"), 16),
      pad: num(cs.getPropertyValue("--plaque-pad"), 13),
    };
  }

  /* ── 升级：把按钮内容包进 .plaque-face，并决定面材质与尺寸档 ─────── */
  var FACE_RULES = [
    { sel: ".act-primary, .qx-btn.primary, #leftPanel .act-btn, .nav-item.v3-now, #v5-dock .v5-open, .v3-tier-head .go",
      face: "lacquer", size: "sm" },
    { sel: ".qx-btn.danger", face: "lacquer", size: "sm" },
    { sel: ".qx-opt", face: "paper", size: "" },
    { sel: ".qx-btn:not(.primary):not(.danger):not(.ghost), .modal-foot button, .left-collapsed-btn button, #mClose",
      face: "paper", size: "sm" },
    { sel: ".qx-btn.ghost, .modal-foot button.ghost", face: "paper", size: "xs" },
    { sel: ".nav-item", face: "bronze", size: "xs" },
    { sel: ".nav-tool", face: "bronze", size: "xs" },
    { sel: ".v3-rail-filter button", face: "paper", size: "xs" },
  ];

  function upgrade() {
    var n = 0;
    FACE_RULES.forEach(function (rule) {
      var list = document.querySelectorAll(rule.sel);
      for (var i = 0; i < list.length; i++) {
        var el = list[i];
        if (el.closest("#v5-palette-bar")) continue;         /* 预览脚手架不改造 */
        if (el.dataset.v6Up === "1") continue;              /* 幂等 */
        el.dataset.v6Up = "1";
        el.classList.add("plaque");
        ["sm", "xs"].forEach(function (c) { el.classList.remove("plaque-" + c); });
        if (rule.size) el.classList.add("plaque-" + rule.size);

        var face = el.querySelector(":scope > .plaque-face");
        if (!face) {
          face = document.createElement("span");
          face.className = "plaque-face " + rule.face;
          while (el.firstChild) face.appendChild(el.firstChild);
          el.appendChild(face);
          stats.faces++;
        }
        /* 尺寸档随实际高度走：小尺寸简化装饰（耳与高光线收敛） */
        var h = el.getBoundingClientRect().height;
        var want = h <= 30 ? "xs" : (h <= 40 ? "sm" : "");
        if ((el.classList.contains("plaque-xs") ? "xs" : (el.classList.contains("plaque-sm") ? "sm" : "")) !== want) {
          el.classList.remove("plaque-xs", "plaque-sm");
          if (want) el.classList.add("plaque-" + want);
        }
        stats.upgraded++;
        n++;
      }
    });
    return n;
  }

  /* ── 量尺寸写 path：值真变才写 ─────────────────────────────────── */
  function measure() {
    stats.cycles++;
    var els = document.querySelectorAll(".plaque");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var box = el.getBoundingClientRect();
      if (box.width < 4 || box.height < 4) continue;
      var o = optsOf(el);
      var path = plaquePath(Math.round(box.width), Math.round(box.height), o);
      /* 关键：同值不写。同值 setAttribute 也会触发 MutationObserver */
      if (el.style.getPropertyValue("--plaque-path") !== path) {
        el.style.setProperty("--plaque-path", "path(\"" + path + "\")");
        stats.pathWrites++;
      } else {
        stats.skips++;
      }
    }
  }

  /* ── 单一合并调度 ─────────────────────────────────────────────── */
  var pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    setTimeout(function () { pending = false; upgrade(); measure(); }, 80);
  }

  function boot() {
    document.documentElement.setAttribute("data-v6", "on");
    upgrade();
    measure();

    /* 只在**尺寸**变化时重算，不监听内容/类名，避免与 tier-sync 的观察器互相触发 */
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { schedule(); });
      ro.observe(document.body);
      var all = document.querySelectorAll(".plaque");
      for (var i = 0; i < all.length; i++) ro.observe(all[i]);
    }
    window.addEventListener("resize", schedule);
    /* 面板类元素（弹窗纸页、左右栏）也要跟上重排 */
    var mo = new MutationObserver(function (recs) {
      for (var i = 0; i < recs.length; i++) {
        var t = recs[i].target;
        if (t && (t.id === "modal" || t.id === "leftPanel" || (t.classList && t.classList.contains("right")))) { schedule(); return; }
      }
    });
    mo.observe(document.body, { attributes: true, attributeFilter: ["class"], subtree: false });

    window.__v6plaque = { stats: stats, upgrade: upgrade, measure: measure, schedule: schedule };
    console.log("[v6-preview] 古铜牌形包边已应用（仅展示层）：", stats.upgraded, "个入口");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();