/* V6 胶水：只做装配（分组导航 / 委托分级 / 委托消息入口 / 抽屉 / 待办）。
   牌的轮廓与材质在 v6-plaque.css / v6-materials.css，与本文件无关。
   沿用 V4/V5 已修的幂等监听纪律，勿简化。 */
(function () {
  "use strict";
  if (window.__v6Applied) return;
  window.__v6Applied = true;

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var NARROW = function () { return window.innerWidth <= 900; };

  /* ── 底栏分组 ─────────────────────────────────────────────────────── */
  var GROUPS = [
    { label: "当前去处", keys: ["court"], cls: "v3-now" },
    { label: "本季下一步", keys: ["state", "army", "diplo", "reform", "settle"], cls: "v3-next" },
    { label: "随时查阅", keys: ["officials", "intel", "war", "trade"], cls: "v3-ref" }
  ];

  function applyNavGroups() {
    var host = $("#navItems");
    if (!host) return false;
    var items = $$("#navItems .nav-item");
    if (!items.length) return false;
    items.forEach(function (b) { b.classList.remove("v3-now", "v3-next", "v3-ref"); });
    GROUPS.forEach(function (g) {
      g.keys.forEach(function (k) {
        var b = host.querySelector('.nav-item[data-panel="' + k + '"]');
        if (b) b.classList.add(g.cls);
      });
    });
    $$("#navItems .v3-grouplabel").forEach(function (n) { n.remove(); });
    var ordered = [];
    GROUPS.forEach(function (g) {
      var btns = [];
      g.keys.forEach(function (k) {
        var b = host.querySelector('.nav-item[data-panel="' + k + '"]');
        if (b) btns.push(b);
      });
      if (!btns.length) return;
      var tag = document.createElement("span");
      tag.className = "v3-grouplabel"; tag.textContent = g.label; tag.setAttribute("aria-hidden", "true");
      ordered.push(tag);
      btns.forEach(function (b) { ordered.push(b); });
    });
    items.forEach(function (b) { if (ordered.indexOf(b) === -1) ordered.push(b); });
    ordered.forEach(function (n) { host.appendChild(n); });
    markRealTodos();
    return true;
  }

  /* 只给「确有未办」的入口加计数（不制造假待办） */
  function markRealTodos() {
    var st = window.QXUI && QXUI.state;
    if (!st) return;
    var put = function (key, n) {
      var b = $('#navItems .nav-item[data-panel="' + key + '"]');
      if (!b) return;
      var old = b.querySelector(".v6-todo");
      if (old) old.remove();
      if (n > 0) {
        var s = document.createElement("span");
        s.className = "v6-todo"; s.textContent = String(n);
        s.title = "有 " + n + " 项待处理";
        b.appendChild(s);
      }
    };
    var pend = 0, settleOk = false;
    try { if (window.QX && QX.pendingDeliberations) pend = QX.pendingDeliberations(st).length; } catch (e) { }
    try { if (window.QX && QX.canSettle) settleOk = !!QX.canSettle(st).ok; } catch (e) { }
    put("court", pend);
    put("reform", st.player && (st.player.pendingPolicies || []).length ? 1 : 0);
    var sb = $('#navItems .nav-item[data-panel="settle"]');
    if (sb) { sb.classList.toggle("is-ready", settleOk); sb.title = settleOk ? "朝议已处理，可进入季末结算" : "尚有必须回应的朝议"; }
  }

  /* ── 右栏消息分级：委托 tier-sync.js ──────────────────────────────── */
  var TIER_DEF = [
    { id: "pending", label: "此刻待决", sub: "规则待办" },
    { id: "key", label: "当季关键", sub: "" },
    { id: "other", label: "其余消息", sub: "" }
  ];
  var tierSync = null;

  function buildTiers() {
    var right = $(".right");
    if (!right || $("#v3-tiers")) return;
    if (!window.V4TierSync || typeof V4TierSync.create !== "function") {
      console.warn("[v5] tier-sync.js 未加载，跳过消息分级");
      return;
    }
    tierSync = V4TierSync.create({ right: right, tiers: TIER_DEF });
    window.__v6tier = tierSync;   /* 取证：stats / snapshot / parity / groupedLive */
  }

  /* ── 窄屏消息入口：委托 msg-entry.js ──────────────────────────────── */
  function installMsgEntry() {
    if (!tierSync || !window.V4MsgEntry || typeof V4MsgEntry.create !== "function") {
      console.warn("[v5] msg-entry.js 未加载或分级层未就绪，窄屏消息入口未接管");
      return;
    }
    window.__v6msg = V4MsgEntry.create({ grouped: function () { return tierSync.groupedLive(); } });
  }

  /* ── 窄屏摘要条 + 抽屉 ────────────────────────────────────────────── */
  function ensureDock() {
    var d = $("#v6-dock");
    if (d) return d;
    d = document.createElement("div");
    d.id = "v6-dock";
    d.setAttribute("role", "region");
    d.setAttribute("aria-label", "所选国家速览");
    d.innerHTML = '<div class="v6-dock-row">' +
      '<span class="v6-name">—</span>' +
      '<span class="v6-meta"></span>' +
      '<button type="button" class="v6-open">详情 ▸</button>' +
      '</div>';
    document.body.appendChild(d);
    d.querySelector(".v6-open").addEventListener("click", openDrawer);
    return d;
  }

  function openDrawer() {
    ensureDock();
    var p = $("#leftPanel");
    if (!p) return;
    p.classList.remove("is-collapsed");
    p.classList.add("is-expanded", "v6-drawer-open");
    document.body.classList.add("v6-drawer-open");
    var close = p.querySelector("#leftClose");
    if (close) close.focus();
  }

  function closeDrawer() {
    var p = $("#leftPanel");
    if (!p) return;
    p.classList.remove("v6-drawer-open");
    document.body.classList.remove("v6-drawer-open");
    if (NARROW()) {
      /* 窄屏：抽屉收起即回到「摘要条」形态，**保留选中**，不清状态 */
      p.classList.remove("is-expanded");
      p.classList.add("is-collapsed");
      var open = document.querySelector("#v6-dock .v6-open");
      if (open) open.focus();
    }
  }

  function renderDock() {
    var d = ensureDock();
    var p = $("#leftPanel");
    var picked = !!(p && p.classList.contains("is-selected"));
    var want = (picked && NARROW()) ? "on" : "";
    /* 只在真的变化时改 class（同值 setAttribute 也会触发 MutationObserver） */
    if ((d.classList.contains("is-on") ? "on" : "") !== want) d.classList.toggle("is-on", want === "on");
    if (!picked) return;
    var name = (($("#pName") || {}).textContent || "—").trim();
    var intel = (($("#pIntelLvl") || {}).textContent || "").trim();
    var pop = (($("#pPop") || {}).textContent || "").trim();
    var rule = (($("#pRule") || {}).textContent || "").trim();
    var meta = d.querySelector(".v6-meta");
    var sig = [name, rule, intel, pop].join("|");
    if (meta.getAttribute("data-sig") === sig) return;        /* 内容未变则不重排 */
    meta.setAttribute("data-sig", sig);
    d.querySelector(".v6-name").textContent = name;
    var parts = [];
    if (rule) parts.push("<span>四资源 <b>" + rule + "</b></span>");
    if (intel) parts.push("<span>情报 <b>" + intel + "</b></span>");
    if (pop) parts.push("<span>人口 <b>" + pop + "</b></span>");
    meta.innerHTML = parts.join("") || "<span>点「详情」看完整要情</span>";
  }

  function watchLeft() {
    var p = $("#leftPanel"), app = $("#app");
    if (!p || !app) return;
    var busy = false;                       /* 重入保护：避免 observer 自触发 */
    var mo = new MutationObserver(function () {
      if (busy) return;
      busy = true;
      try {
        var picked = p.classList.contains("is-selected");
        var drawerOpen = document.body.classList.contains("v6-drawer-open");
        if (picked && !NARROW() && !drawerOpen && !app.classList.contains("is-left-wide")) {
          if (window.expandLeft) { try { expandLeft(); } catch (e) { } }
        }
        if (NARROW() && !drawerOpen && p.classList.contains("is-expanded")) {
          p.classList.remove("is-expanded");
          p.classList.add("is-collapsed");
        }
        renderDock();
      } finally { busy = false; }
    });
    mo.observe(p, { attributes: true, attributeFilter: ["class"] });

    /* × / Esc / 点遮罩关闭抽屉，都不丢选中态 */
    var closeBtn = p.querySelector("#leftClose");
    if (closeBtn) {
      closeBtn.addEventListener("click", function (e) {
        if (document.body.classList.contains("v6-drawer-open")) {
          e.stopImmediatePropagation();    /* 阻止生产 collapseLeft 清空选中 */
          closeDrawer();
        }
      }, true);
    }
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("v6-drawer-open")) {
        e.stopImmediatePropagation();
        closeDrawer();
      }
    }, true);
    document.addEventListener("click", function (e) {
      if (!document.body.classList.contains("v6-drawer-open")) return;
      if (e.target === document.body) closeDrawer();
    }, true);
  }

  /* ── 装配 ─────────────────────────────────────────────────────────── */
  function boot() {
    document.documentElement.setAttribute("data-v6", "on");
    applyNavGroups();
    buildTiers();
    installMsgEntry();
    ensureDock();
    watchLeft();
    if (window.V6Palette) window.V6Palette.mount();      /* A/B 配色切换 */
    setInterval(function () {
      if (!$("#navItems .v3-grouplabel")) applyNavGroups();
      markRealTodos();
      renderDock();
    }, 1200);
    window.addEventListener("resize", renderDock);
    console.log("[v5-preview] V6 / 分级 / V6 / A-B 配色 已应用（仅展示层）");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
