/* ════════════════════════════════════════════════════════════════
   《群雄》战国玩法 Demo · UI 接线层 qx-ui.js
   —— 连接 game-shell.html（壳/地图/消息框）与 qx-core.js（纯规则）。
   —— 只读写 DOM，不内置任何玩法规则与数值（数值一律来自 QX.PARAMS）。
   —— 面板：大朝会 / 官员 / 国政 / 探报 / 邦交 / 军备 / 军务 / 关市 /
      新政 / 季末结算（含季报、终局、存读档）。
   ════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  var QX = window.QX;
  if (!QX) { console.error("[qx-ui] 未找到 QX（qx-core.js 必须先加载）"); return; }
  /* 视图工厂必须先加载；缺依赖时不发布部分 QXUI。 */
  if (typeof window.QXUIGovernance !== "function" ||
      typeof window.QXUIForeignMilitary !== "function" ||
      typeof window.QXUIReports !== "function") {
    console.error("[qx-ui] 缺少视图工厂（qx-ui-governance / qx-ui-foreign-military / qx-ui-reports 必须先加载）");
    return;
  }

  /* ── 存储：localStorage 不可用（隐私模式/file 例外）时退化为内存 ── */
  var LS = (function () {
    try {
      var s = window.localStorage, k = "__qx_probe__";
      s.setItem(k, "1"); s.removeItem(k);
      return s;
    } catch (e) {
      var m = {};
      return {
        getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; },
        setItem: function (k, v) { m[k] = String(v); },
        removeItem: function (k) { delete m[k]; }
      };
    }
  })();

  /* ── 小工具 ── */
  function $(s) { return document.querySelector(s); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function fmt(n) {
    if (typeof n !== "number" || !isFinite(n)) return String(n);
    return String(Math.round(n * 10) / 10);
  }
  function signed(n) {
    if (n > 0) return "+" + fmt(n);
    if (n < 0) return "−" + fmt(-n);
    return "±0";
  }
  function amtCls(a) { return a > 0 ? "pos" : a < 0 ? "neg" : ""; }
  function fmtAmt(a) {
    if (a > 0) return "+" + fmt(a);
    if (a < 0) return "−" + fmt(-a);
    return "0";
  }
  /* 与壳脚本互通（均为 classic script 全局函数；守卫避免时序问题） */
  function safe(name) { return typeof window[name] === "function" ? window[name] : null; }
  function say(msg) { var f = safe("toast"); if (f) f(msg); else console.log("[qx-ui] " + msg); }
  function logMsg(ch, tag, html) {
    var f = safe("pushMsg");
    if (f) { try { f(ch, tag, html, null); } catch (e) { /* 消息框异常不阻断玩法 */ } }
  }
  function openPanelSafe(key) { var f = safe("openPanel"); if (f) f(key); }
  function bump(key) { var f = safe("bumpRes"); if (f) { try { f(key); } catch (e) {} } }
  function resOf(st) {
    var q = QX.qin(st);
    return { silver: q.silver, grain: q.grain, troops: q.troops, prestige: q.prestige };
  }
  function diffRes(a, b) {
    ["silver", "grain", "troops", "prestige"].forEach(function (k) {
      if (Math.abs((a[k] || 0) - (b[k] || 0)) > 1e-9) bump(k);
    });
    if (a.ap !== b.ap) bump("ap");
  }
  function linesText(lines) {
    if (!lines || !lines.length) return "";
    return "（" + lines.map(function (l) {
      return QX.RES_NAME[l.res] + " " + fmtAmt(l.amount);
    }).join("、") + "）";
  }

  /* 直接装配原方法，不包代理；所有状态和控制器仍由本宿主持有。 */
  var governance, foreignMilitary, reports;
  try {
    governance = window.QXUIGovernance({ QX: QX, esc: esc, fmt: fmt, signed: signed });
    foreignMilitary = window.QXUIForeignMilitary({ QX: QX, esc: esc, fmt: fmt, signed: signed });
    reports = window.QXUIReports({ QX: QX, esc: esc, fmt: fmt, signed: signed, amtCls: amtCls, fmtAmt: fmtAmt, linesText: linesText });
    if (!governance || typeof governance.viewCourt !== "function") throw new Error("QXUIGovernance.viewCourt 缺失");
    if (!governance || typeof governance.viewOfficials !== "function") throw new Error("QXUIGovernance.viewOfficials 缺失");
    if (!governance || typeof governance.voicesHtml !== "function") throw new Error("QXUIGovernance.voicesHtml 缺失");
    if (!governance || typeof governance.viewState !== "function") throw new Error("QXUIGovernance.viewState 缺失");
    if (!governance || typeof governance.actionCard !== "function") throw new Error("QXUIGovernance.actionCard 缺失");
    if (!governance || typeof governance.viewTrade !== "function") throw new Error("QXUIGovernance.viewTrade 缺失");
    if (!governance || typeof governance.viewReform !== "function") throw new Error("QXUIGovernance.viewReform 缺失");
    if (!foreignMilitary || typeof foreignMilitary.viewIntel !== "function") throw new Error("QXUIForeignMilitary.viewIntel 缺失");
    if (!foreignMilitary || typeof foreignMilitary.viewDiplo !== "function") throw new Error("QXUIForeignMilitary.viewDiplo 缺失");
    if (!foreignMilitary || typeof foreignMilitary.viewArmy !== "function") throw new Error("QXUIForeignMilitary.viewArmy 缺失");
    if (!foreignMilitary || typeof foreignMilitary.viewWar !== "function") throw new Error("QXUIForeignMilitary.viewWar 缺失");
    if (!reports || typeof reports.viewSettle !== "function") throw new Error("QXUIReports.viewSettle 缺失");
    if (!reports || typeof reports.toolbarHtml !== "function") throw new Error("QXUIReports.toolbarHtml 缺失");
    if (!reports || typeof reports.viewReport !== "function") throw new Error("QXUIReports.viewReport 缺失");
    if (!reports || typeof reports.viewGameOver !== "function") throw new Error("QXUIReports.viewGameOver 缺失");
  } catch (e) {
    console.error("[qx-ui] 视图工厂装配失败", e);
    return;
  }

  var TITLES = {
    court: "大朝会", officials: "官员", state: "国政", intel: "探报",
    diplo: "邦交", army: "军备", war: "军务", trade: "关市",
    reform: "新政", settle: "季末结算"
  };
  var WIDE = { intel: 1, officials: 1, settle: 1, war: 1, diplo: 1, court: 1 };

  /* ══════════════ QXUI ══════════════ */
  var QXUI = {
    state: null,
    currentPanel: null,
    booted: false,
    bodyBound: false,

    /* ── 启动：读档（自动档优先）或新局 ── */
    boot: function () {
      if (this.booted) return;
      this.booted = true;
      var st = null;
      try { st = QX.loadFrom(LS, "auto"); } catch (e) { st = null; console.warn("[qx-ui] 自动档损坏，忽略", e); }
      if (!st) { try { st = QX.loadFrom(LS, "manual"); } catch (e2) { st = null; } }
      if (!st) st = QX.flow.newGame(LS, {});
      this.state = st;
      this.bindBody();
      this.bindTools();
      this.renderAll();
      if (st.gameOver) this.renderPanel("settle");
      else if (st.phase === "report") this.renderPanel("settle");
      else if (QX.pendingDeliberations(st).length) this.renderPanel("court");
      console.log("[qx-ui] 就绪 · " + this.seasonLabel() +
        " · 银" + fmt(QX.qin(st).silver) + " 粮" + fmt(QX.qin(st).grain) +
        " 兵" + fmt(QX.qin(st).troops) + " 望" + fmt(QX.qin(st).prestige));
    },

    seasonLabel: function (st) {
      st = st || this.state;
      if (!st) return "";
      return "第" + st.turn + "季 · " + QX.yearLabel(st.yearIdx) + " " + QX.SEASONS[st.seasonIdx];
    },

    /* ── 顶栏 / 徽章 / 全量渲染 ── */
    renderAll: function () {
      if (!this.state) return;
      this.renderTop();
      this.decorateNavbar();
      if (this.currentPanel) this.renderPanel(this.currentPanel);
      this.enrichLeftCurrent();
      /* 动态归属地图：以 state.territory 为唯一真相源重绘。
         QXMAP.render 内部按归属签名缓存，归属没变时是空操作，
         所以挂在这里既保证「吞并/读档/重开局都跟着更新」，又不会每次都重画。 */
      if (window.QXMAP && typeof QXMAP.render === "function") {
        try { QXMAP.render(this.state); } catch (e) { console.error("[qx-ui] 地图重绘失败", e); }
      }
    },
    renderTop: function () {
      var st = this.state, q = QX.qin(st), p = st.player;
      function txt(id, v) { var e = $(id); if (e) e.textContent = v; }
      txt("#res-silver", fmt(q.silver));
      txt("#res-grain", fmt(q.grain));
      txt("#res-troops", fmt(q.troops));
      txt("#res-prestige", fmt(q.prestige));
      txt("#res-ap", String(p.ap));
      txt("#res-apmax", "/" + p.apMax);
      txt("#res-pop", fmt(QX.totalPop(p)));
      txt("#era-year", QX.yearLabel(st.yearIdx));
      txt("#era-season", QX.SEASONS[st.seasonIdx]);
      var dyn = $("#era-dyn"); if (dyn) dyn.textContent = "战国 · 秦";
      /* 危险态 */
      var w = { silver: [50, 20], grain: [60, 25], troops: [8, 4], prestige: [30, 15] };
      ["silver", "grain", "troops", "prestige"].forEach(function (k) {
        var e = $('[data-res="' + k + '"]'); if (!e) return;
        var v = q[k];
        e.classList.toggle("is-danger", v <= w[k][1]);
        e.classList.toggle("is-warn", v <= w[k][0] && v > w[k][1]);
      });
      var apEl = $('[data-res="ap"]');
      if (apEl) {
        apEl.classList.toggle("is-warn", p.ap <= 1 && p.ap > 0);
        apEl.classList.toggle("is-danger", p.ap <= 0);
        apEl.title = "行动力 · 每季 " + p.apMax + " 点（耗尽只限制本季行动，不结束游戏）";
      }
      if (st.gameOver) {
        var gk = $('[data-res="' + st.gameOver.resource + '"]');
        if (gk) gk.classList.add("is-danger");
      }
    },
    decorateNavbar: function () {
      if (!this.state) return;
      var st = this.state;
      var counts = {
        court: QX.pendingDeliberations(st).length,
        reform: st.player.pendingPolicyDiscussion ? 1 : 0,
        settle: st.phase === "report" ? 1 : 0
      };
      document.querySelectorAll("#navItems .nav-item").forEach(function (b) {
        var key = b.dataset.panel, n = counts[key] || 0;
        var bdg = b.querySelector(".bdg");
        if (n > 0) {
          if (!bdg) {
            bdg = document.createElement("span");
            bdg.className = "bdg";
            b.appendChild(bdg);
          }
          bdg.textContent = String(n);
        } else if (bdg) bdg.remove();
      });
    },

    /* ── 面板入口（openPanel 委托到此；返回 true 表示已处理） ── */
    renderPanel: function (key) {
      if (!TITLES[key] || !this.state) return false;
      this.currentPanel = key;
      var v;
      switch (key) {
        case "court": v = this.viewCourt(); break;
        case "officials": v = this.viewOfficials(); break;
        case "state": v = this.viewState(); break;
        case "intel": v = this.viewIntel(); break;
        case "diplo": v = this.viewDiplo(); break;
        case "army": v = this.viewArmy(); break;
        case "war": v = this.viewWar(); break;
        case "trade": v = this.viewTrade(); break;
        case "reform": v = this.viewReform(); break;
        case "settle": v = this.viewSettle(); break;
        default: return false;
      }
      $("#mTitle").textContent = TITLES[key];
      $("#mSub").textContent = v.sub || this.seasonLabel();
      var card = document.querySelector("#modal .modal-card");
      if (card) card.classList.toggle("wide", !!v.wide);
      $("#mBody").innerHTML = v.html;
      $("#modal").classList.add("on");
      document.querySelectorAll("#navItems .nav-item").forEach(function (el) {
        el.classList.toggle("on", el.dataset.panel === key);
      });
      var cl = safe("collapseLeft"); if (cl) { try { cl(); } catch (e) {} }
      return true;
    },

    /* ══════════ 面板：大朝会（朝议） ══════════ */
    viewCourt: governance.viewCourt,

    /* ══════════ 面板：官员 ══════════ */
    viewOfficials: governance.viewOfficials,
    voicesHtml: governance.voicesHtml,

    /* ══════════ 面板：国政（主动行动 + 收支预览） ══════════ */
    viewState: governance.viewState,
    actionCard: governance.actionCard,

    /* ══════════ 面板：探报（情报层级） ══════════ */
    viewIntel: foreignMilitary.viewIntel,

    /* ══════════ 面板：邦交 ══════════ */
    viewDiplo: foreignMilitary.viewDiplo,

    /* ══════════ 面板：军备 ══════════ */
    viewArmy: foreignMilitary.viewArmy,

    /* ══════════ 面板：军务 ══════════ */
    viewWar: foreignMilitary.viewWar,

    /* ══════════ 面板：关市 ══════════ */
    viewTrade: governance.viewTrade,

    /* ══════════ 面板：新政（政策切片） ══════════ */
    viewReform: governance.viewReform,

    /* ══════════ 面板：季末结算 / 季报 / 终局 ══════════ */
    viewSettle: reports.viewSettle,
    toolbarHtml: reports.toolbarHtml,
    viewReport: reports.viewReport,
    viewGameOver: reports.viewGameOver,

    /* ══════════ 事件绑定（mBody 委托，只绑一次） ══════════ */
    bindBody: function () {
      if (this.bodyBound) return;
      this.bodyBound = true;
      var self = this, body = $("#mBody");
      if (!body) return;
      body.addEventListener("click", function (e) {
        var t = e.target.closest ? e.target.closest("[data-qx]") : null;
        if (!t) return;
        var qx = t.dataset.qx;
        if (qx === "delib") self.doDelib(t.dataset.d, t.dataset.o);
        else if (qx === "act") self.doAct(t.dataset.a, t.dataset.t || null);
        else if (qx === "propose") self.doPropose(t.dataset.p);
        else if (qx === "enact") self.doEnact(t.dataset.p);
        else if (qx === "defer") self.doDefer(t.dataset.p);
        else if (qx === "settle") self.doSettle();
        else if (qx === "next") self.doNext();
        else if (qx === "restart") self.doRestart();
        else if (qx === "save") self.save();
        else if (qx === "load") self.loadManual();
        else if (qx === "loadauto") self.loadAuto();
        else if (qx === "goto") openPanelSafe(t.dataset.g);
      });
    },
    bindTools: function () {
      /* #btn-save / #btn-load 由 game-shell.html 内联脚本绑定
         （调用本对象的 save/loadManual），此处不再重复绑定以免双击双提示。 */
    },

    /* ══════════ 操作 ══════════ */
    doDelib: function (d, o) {
      if (!this.state) return;
      var before = resOf(this.state);
      var r = QX.resolveDeliberation(this.state, d, o);
      if (!r.ok) { say(r.error); return; }
      this.state = r.state;
      var after = resOf(this.state);
      diffRes({ silver: before.silver, grain: before.grain, troops: before.troops, prestige: before.prestige, ap: this.state.player.ap },
        { silver: after.silver, grain: after.grain, troops: after.troops, prestige: after.prestige, ap: this.state.player.ap });
      logMsg("court", "议", "<b>" + esc(r.title) + "</b> → " + esc(r.choice) + " " + esc(linesText(r.lines)));
      this.renderAll();
      say("已决 · " + r.title);
      if (this.state.gameOver) { this.renderAll(); openPanelSafe("settle"); say("秦国覆亡"); return; }
      if (!QX.pendingDeliberations(this.state).length && this.state.phase === "season")
        say("朝议已毕，可从「季末结算」进入下一季");
    },
    doAct: function (id, target) {
      if (!this.state) return;
      var before = resOf(this.state), apBefore = this.state.player.ap;
      var pv = QX.previewAction(this.state, id, { target: target });
      if (!pv.ok) { say(pv.blockers[0] || "不可执行"); this.renderPanel(this.currentPanel); return; }
      var r = QX.queueAction(this.state, id, { target: target });
      if (!r.ok) { say(r.error); return; }
      this.state = r.state;
      var after = resOf(this.state);
      diffRes(
        { silver: before.silver, grain: before.grain, troops: before.troops, prestige: before.prestige, ap: apBefore },
        { silver: after.silver, grain: after.grain, troops: after.troops, prestige: after.prestige, ap: this.state.player.ap });
      var ch = /募|探|兵/.test(pv.name) ? "border" : "court";
      logMsg(ch, "行", "<b>" + esc(pv.name) + "</b> " + esc(pv.effects.join("；")));
      say(pv.name + " · 已执行（行动力 " + this.state.player.ap + "/" + this.state.player.apMax + "）");
      this.renderAll();
    },
    doPropose: function (pid) {
      var r = QX.proposePolicy(this.state, pid);
      if (!r.ok) { say(r.error); return; }
      this.state = r.state;
      var d = r.discussion;
      logMsg("court", "政", "<b>提出「" + esc(d.name) + "」</b> · 支持 " + d.support +
        " / 反对 " + d.oppose + " · " + esc(d.costNote));
      say("已提出「" + d.name + "」· 请在新政面板推进或暂缓");
      this.renderAll();
      openPanelSafe("reform");
    },
    doEnact: function (pid) {
      var r = QX.enactPolicy(this.state, pid);
      if (!r.ok) { say(r.error); this.renderPanel(this.currentPanel); return; }
      this.state = r.state;
      var p = r.pending;
      bump("silver");
      logMsg("court", "政", "<b>推进「" + esc(p.name) + "」</b> · 推行费 −" + p.costSilver +
        " 万两 · 效果下一季生效" + (p.oppRatio ? "（反对 " + Math.round(p.oppRatio * 100) + "%）" : ""));
      say("已推进「" + p.name + "」· 下一季生效");
      this.renderAll();
    },
    doDefer: function (pid) {
      var r = QX.deferPolicy(this.state, pid);
      if (!r.ok) { say(r.error); return; }
      this.state = r.state;
      say("已暂缓（政策讨论结束，本季可再提出）");
      this.renderAll();
    },
    doSettle: function () {
      var r = QX.settleTurn(this.state);
      if (!r.ok) { say((r.reasons || [r.error]).join("；")); this.renderPanel(this.currentPanel); return; }
      this.state = r.state;
      var rep = r.report;
      var self = this;
      ["court", "border", "palace"].forEach(function (ch) {
        var tag = ch === "court" ? "季" : ch === "border" ? "边" : "闻";
        (rep.news[ch] || []).forEach(function (t) { logMsg(ch, tag, esc(t)); });
      });
      bump("silver"); bump("grain"); bump("troops"); bump("prestige");
      this.renderAll();
      if (rep.gameOver) { say("秦 灭 亡 · " + rep.gameOver.resourceName + "归零"); }
      else say(rep.label + " 结算完毕 · 季报已出");
      this.renderPanel("settle");
    },
    doNext: function () {
      var st = this.state;
      if (st.gameOver) return;
      if (st.phase !== "report") { say("尚无季报"); return; }
      this.state = QX.enterNextSeason(st);
      try { QX.saveTo(LS, this.state, "auto"); } catch (e) { console.warn("[qx-ui] 自动存档失败", e); }
      this.renderAll();
      var pend = QX.pendingDeliberations(this.state);
      this.renderPanel(pend.length ? "court" : "state");
      say("进入 " + this.seasonLabel() + (pend.length ? " · 新朝议 " + pend.length + " 项" : ""));
    },
    doRestart: function () {
      this.state = QX.flow.newGame(LS, {});
      this.renderAll();
      this.renderPanel(QX.pendingDeliberations(this.state).length ? "court" : "state");
      say("新局开始 · " + this.seasonLabel());
    },
    save: function () {
      if (!this.state) return;
      try {
        QX.flow.saveManual(LS, this.state);
        say("已手动存档 · " + this.seasonLabel());
      } catch (e) { say("存档失败：" + e.message); }
    },
    loadManual: function () {
      var st = null;
      try { st = QX.flow.loadManual(LS); } catch (e) { say("手动档损坏：" + e.message); return; }
      if (!st) { say("无手动存档"); return; }
      this.state = st;
      this.renderAll();
      if (st.gameOver) this.renderPanel("settle");
      else if (st.phase === "report") this.renderPanel("settle");
      else this.renderPanel(QX.pendingDeliberations(st).length ? "court" : "state");
      say("已读取手动档 · " + this.seasonLabel());
    },
    loadAuto: function () {
      /* 读取本季季初自动档：恢复状态+刷新面板；不覆盖当前自动档。
         损坏/缺失 → 报错并保持当前状态不变（秦覆亡后也可读回）。 */
      var st = null;
      try { st = QX.flow.loadAuto(LS); } catch (e) { say("自动档损坏：" + e.message); return false; }
      if (!st) { say("无季初自动存档"); return false; }
      this.state = st;
      this.renderAll();
      if (st.gameOver) this.renderPanel("settle");
      else if (st.phase === "report") this.renderPanel("settle");
      else this.renderPanel(QX.pendingDeliberations(st).length ? "court" : "state");
      say("已读取季初自动档 · " + this.seasonLabel(st) + "（未覆盖自动档）");
      return true;
    },

    /* ══════════ 左栏情报接线（syncLeft 调用） ══════════ */
    enrichLeftCurrent: function () {
      var rid = typeof window.leftRid === "number" ? window.leftRid : null;
      /* leftRid 是脚本内 let（词法作用域），无法从外部读：用 DOM 反查 */
      var nameEl = $("#pName");
      if (!nameEl || !this.state) return;
      var name = nameEl.textContent;
      var t = null;
      if (typeof NATIONS !== "undefined") {
        for (var i = 0; i < NATIONS.length; i++) if (NATIONS[i].name === name) { t = NATIONS[i]; break; }
      }
      if (t) this.enrichLeft(t);
    },
    enrichLeft: function (t) {
      if (!t || !this.state) return;
      var st = this.state;
      var isSelf = t.name === "秦";
      var lvl = $("#pIntelLvl"), tr = $("#pIntelTroops"), ac = $("#pIntelAct"), nt = $("#pIntelNote");
      var est = isSelf ? null : QX.estimate(st, t.name);
      if (lvl) lvl.textContent = isSelf ? "本国 · 准确值" : est.levelLabel;
      if (tr) tr.textContent = isSelf ? fmt(QX.qin(st).troops) + " 万" : est.troopsText;
      if (ac) ac.textContent = isSelf
        ? "银 " + fmt(QX.qin(st).silver) + " · 粮 " + fmt(QX.qin(st).grain) + " · 名望 " + fmt(QX.qin(st).prestige)
        : est.action + (est.crisis ? " · " + est.crisis : "");
      if (nt) nt.innerHTML = isSelf
        ? "人口 " + fmt(QX.totalPop(st.player)) + " 万（演示分郡：" +
          st.player.commanderies.map(function (c) { return esc(c.name) + " " + c.pop; }).join(" / ") +
          "）· 分郡仅文字展示，<b>不绘制郡界</b>。"
        : esc(est.note) + "；表中民气/城防为静态风闻背景，<b>不泄露内部精确状态</b>。";
      /* 本国人口：与顶栏一致显示当前总人口（赈济等行动后实时更新） */
      var pp = isSelf ? $("#pPop") : null;
      if (pp) pp.textContent = fmt(QX.totalPop(st.player)) + "万";
      /* 窄态兵员：覆盖静态 men，用情报口径 */
      var mm = $("#miniMen");
      if (mm) mm.textContent = isSelf ? fmt(QX.qin(st).troops) + "万" : (est.troopsText.length > 6 ? est.levelLabel : est.troopsText);
      /* 驻军列表：本国用真实常备军；他国按情报层级给估计 */
      var fl = $("#pForces");
      if (fl) {
        if (isSelf) {
          var q = QX.qin(st);
          fl.innerHTML =
            '<div class="force"><span class="fn">常备军（真实）</span><span class="fv">' + fmt(q.troops) + " 万</span></div>" +
            '<div class="force"><span class="fn">每季军饷</span><span class="fv">−' +
            fmt(Math.round(q.troops * QX.PARAMS.upkeep.silverPerTroop * 10) / 10) + " 万两</span></div>" +
            '<div class="force"><span class="fn">每季军粮</span><span class="fv">−' +
            fmt(Math.round(q.troops * QX.PARAMS.upkeep.grainPerTroop * 10) / 10) + " 万石</span></div>";
        } else if (est.level === 0) {
          fl.innerHTML = '<div class="force"><span class="fn">控弦之士（风闻）</span><span class="fv">' +
            esc(est.troopsText) + "</span></div>";
        } else {
          fl.innerHTML = '<div class="force"><span class="fn">控弦估计（' + est.levelLabel + "）</span><span class='fv'>" +
            esc(est.troopsText) + "</span></div>";
        }
      }
      var pg = $("#pGarrison");
      if (pg) pg.textContent = isSelf ? "见上（本国真实常备军）" : (est.level === 0 ? "风闻未详" : "估计 " + est.troopsText);
      var pt = $("#pTax");
      if (pt) {
        if (isSelf) pt.textContent = "+" + fmt(QX.playerEconomy(st, st.seasonIdx).grainIncome) + " 万石/季（本季预计）";
        else pt.textContent = est.level >= 2 ? "探报不涉税粮精确值" : "未详";
      }
      var po = $("#pOccState");
      if (po) po.textContent = "首版无占领机制";
      var pb = $("#pOccBtn");
      if (pb) { pb.disabled = true; pb.title = "首版演示无占领机制（旧「演示占领」已停用）；国家仍可点选查看情报层级。"; }
    },

    /* ── 悬停 tip 的情报行（showTip 调用） ── */
    tipExtra: function (t) {
      if (!this.state || !t) return "";
      if (t.name === "秦") {
        var q = QX.qin(this.state);
        return '<div class="bl">本国 · 兵力 <b>' + fmt(q.troops) + "万</b> · 银 <b>" + fmt(q.silver) +
          "</b> · 粮 <b>" + fmt(q.grain) + "</b></div>";
      }
      var est = QX.estimate(this.state, t.name);
      return '<div class="bl">情报 <b>' + esc(est.levelLabel) + "</b> · 兵员 <b>" + esc(est.troopsText) + "</b></div>";
    }
  };

  window.QXUI = QXUI;
})();
