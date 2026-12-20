(function () {
  if (window.__qa) return;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  function clean(s) { return s == null ? null : String(s).replace(/\s+/g, " ").trim(); }
  function T(s) { var e = $(s); return e ? clean(e.textContent) : null; }
  function num(s) {
    if (s == null) return null;
    var m = String(s).replace(/,/g, "").match(/-?\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : null;
  }

  var ops = {
    $: $, $$: $$, T: T, num: num, clean: clean,

    ready: function () {
      return !!(window.QX && window.QXUI && QXUI.booted && QXUI.state &&
        $$("#navItems .nav-item").length === 10);
    },

    topbar: function () {
      return {
        silver: T("#res-silver"), grain: T("#res-grain"), troops: T("#res-troops"),
        prestige: T("#res-prestige"), ap: T("#res-ap"), apmax: T("#res-apmax"),
        pop: T("#res-pop"), dyn: T("#era-dyn"), year: T("#era-year"),
        season: T("#era-season"), brand: T("#brand"), resText: T("#res"),
        navCount: $$("#navItems .nav-item").length
      };
    },

    panel: function () {
      var card = $("#modal .modal-card");
      return {
        open: !!$("#modal.on"), title: T("#mTitle"), sub: T("#mSub"),
        wide: card ? card.classList.contains("wide") : false,
        bodyLen: $("#mBody") ? $("#mBody").innerHTML.length : 0
      };
    },

    openPanel: function (key) {
      var b = $$("#navItems .nav-item").filter(function (x) { return x.dataset.panel === key; })[0];
      if (!b) return { ok: false, why: "no nav item: " + key };
      b.click();
      return { ok: true, panel: ops.panel() };
    },

    closePanel: function () {
      var b = $("#mClose");
      if (b) b.click();
      return !$("#modal.on");
    },

    click: function (sel) {
      var e = $(sel);
      if (!e) return { ok: false, why: "missing: " + sel };
      if (e.disabled) return { ok: false, why: "disabled", text: clean(e.textContent) };
      e.click();
      return { ok: true, text: clean(e.textContent) };
    },

    toasts: function () {
      return $$("#toasts .toast").map(function (e) { return clean(e.textContent); });
    },

    lastToast: function () {
      var list = ops.toasts();
      return list.length ? list[list.length - 1] : null;
    },

    gate: function () {
      var g = $("#mBody .qx-gate");
      return g ? clean(g.textContent) : null;
    },

    settleButton: function () {
      var b = $('[data-qx="settle"]');
      return b ? { found: true, disabled: !!b.disabled, text: clean(b.textContent) } : { found: false };
    },

    pendingOpts: function () {
      return $$("#mBody .qx-delib .qx-opt").filter(function (b) { return !b.disabled; }).length;
    },

    pendingDelibs: function () {
      return $$("#mBody .qx-delib").length;
    },

    isGameOver: function () {
      return !!document.querySelector("#mBody .qx-over") || !!(window.QXUI && QXUI.state && QXUI.state.gameOver);
    },

    resolveAllDelibs: function () {
      var picks = [];
      for (var i = 0; i < 40; i++) {
        var opts = $$("#mBody .qx-delib .qx-opt").filter(function (b) { return !b.disabled; });
        if (!opts.length) break;
        var b = opts[0];
        picks.push(clean(b.textContent));
        b.click();
      }
      return { picks: picks, remaining: ops.pendingOpts() };
    },

    policyState: function (id) {
      var card = $$("#mBody .qx-policy").filter(function (c) {
        var n = c.querySelector(".qx-policy-name");
        return n && (id === undefined || clean(n.textContent) === id);
      })[0];
      if (!card) return null;
      var st = card.querySelector(".qx-policy-state");
      return { state: st ? clean(st.textContent) : null, cls: st ? st.className : null };
    },

    actionBlockers: function (actId) {
      var b = document.querySelector('[data-qx="act"][data-a="' + actId + '"]');
      if (!b) return { found: false };
      var card = b.closest(".qx-act");
      var blk = card ? card.querySelector(".qx-block") : null;
      var head = card ? card.querySelector(".qx-act-head") : null;
      return {
        found: true, disabled: !!b.disabled,
        isBlocked: card ? card.classList.contains("is-blocked") : null,
        blocker: blk ? clean(blk.textContent) : null,
        head: head ? clean(head.textContent) : null
      };
    },

    actionCardInfo: function (actId) {
      var name = null;
      try { name = window.QX && QX.PARAMS && QX.PARAMS.actions[actId] ? QX.PARAMS.actions[actId].name : null; } catch (e) {}
      var cards = $$("#mBody .qx-act"), card = null, i;
      for (i = 0; i < cards.length; i++) {
        if (cards[i].querySelector('[data-qx="act"][data-a="' + actId + '"]')) { card = cards[i]; break; }
      }
      if (!card && name) {
        for (i = 0; i < cards.length; i++) {
          var nm = cards[i].querySelector(".qx-act-name");
          if (nm && clean(nm.textContent) === name) { card = cards[i]; break; }
        }
      }
      if (!card) return { found: false };
      var blk = card.querySelector(".qx-block");
      var btn = card.querySelector('[data-qx="act"][data-a="' + actId + '"]');
      var goto = card.querySelector('[data-qx="goto"]');
      var head = card.querySelector(".qx-act-head");
      return {
        found: true,
        hasActBtn: !!btn,
        actDisabled: btn ? !!btn.disabled : null,
        hasGoto: !!goto,
        blocker: blk ? clean(blk.textContent) : null,
        head: head ? clean(head.textContent) : null
      };
    },

    report: function () {
      var secs = $$("#mBody .sec").map(function (s) { return clean(s.textContent); });
      var cells = $$("#mBody .qx-res4 .cell").map(function (c) {
        var nm = c.querySelector(".nm"), to = c.querySelector(".to"),
          fm = c.querySelector(".fm"), dl = c.querySelector(".dl");
        return {
          name: nm ? clean(nm.textContent) : null,
          closing: to ? clean(to.textContent) : null,
          opening: fm ? clean(fm.textContent) : null,
          delta: dl ? clean(dl.textContent) : null
        };
      });
      var det = $("#mBody details");
      var chron = [];
      var head = $$("#mBody .sec").filter(function (s) { return clean(s.textContent).indexOf("天下纪事") >= 0; })[0];
      if (head) {
        var n = head.nextElementSibling;
        while (n) {
          if (n.classList && n.classList.contains("sec")) break;
          if (n.classList && n.classList.contains("qx-delib-done")) chron.push(clean(n.textContent));
          n = n.nextElementSibling;
        }
      }
      var next = $('[data-qx="next"]');
      return {
        firstSec: secs.length ? secs[0] : null,
        sections: secs,
        cells: cells,
        lineGroups: $$("#mBody .qx-lines h4").map(function (h) { return clean(h.textContent); }),
        lineCount: $$("#mBody .qx-line").length,
        details: det ? {
          summary: det.querySelector("summary") ? clean(det.querySelector("summary").textContent) : null,
          open: det.open,
          dataRows: Math.max(0, det.querySelectorAll("table tr").length - 1)
        } : null,
        next: next ? { found: true, disabled: !!next.disabled } : { found: false },
        chronicle: chron,
        text: $("#mBody") ? clean($("#mBody").innerText) : ""
      };
    },

    openDetails: function () {
      var d = $("#mBody details");
      if (!d) return false;
      d.open = true;
      return true;
    },

    scrollModal: function (toBottom) {
      var b = $("#mBody");
      if (!b) return null;
      b.scrollTop = toBottom ? b.scrollHeight : 0;
      return { top: b.scrollTop, max: b.scrollHeight - b.clientHeight };
    },

    intelTable: function () {
      var rows = $$("#mBody .qx-table tr");
      var out = { header: null, dataRows: 0, levels: [], selfRows: [], badCells: [], nations: [], rows: [] };
      rows.forEach(function (tr, i) {
        var cells = Array.prototype.map.call(tr.querySelectorAll("th,td"), function (c) { return clean(c.textContent); });
        if (i === 0) { out.header = cells; return; }
        out.dataRows++;
        out.levels.push(cells[1] || "");
        out.nations.push({ name: cells[0] || "", level: cells[1] || "", cells: cells });
        out.rows.push(cells);
        if ((cells[0] || "").indexOf("秦") === 0) out.selfRows.push(cells);
        cells.forEach(function (c) {
          if (/银\s*-?\d|粮\s*-?\d/.test(c || "")) out.badCells.push(c);
        });
      });
      return out;
    },

    bodyText: function () {
      return $("#mBody") ? clean($("#mBody").innerText) : "";
    },

    textLines: function () {
      var el = $("#mBody");
      if (!el) return [];
      return String(el.innerText).split("\n").map(function (l) { return clean(l); }).filter(function (l) { return l; });
    },

    tables: function () {
      return $$("#mBody table").map(function (t) {
        var rows = Array.prototype.map.call(t.querySelectorAll("tr"), function (tr) {
          return Array.prototype.map.call(tr.querySelectorAll("th,td"), function (c) { return clean(c.textContent); });
        });
        return { header: rows.length ? rows[0] : [], rows: rows.slice(1), rowCount: Math.max(0, rows.length - 1) };
      });
    },

    sel: function () {
      var hl = $("#hitHighlight");
      var lp = $("#leftPanel");
      return {
        mini: T("#miniName"), name: T("#pName"), sub: T("#pSub"),
        highlight: hl ? (hl.getAttribute("href") || "") : "",
        expanded: lp ? lp.classList.contains("is-expanded") : false,
        collapsed: lp ? lp.classList.contains("is-collapsed") : false,
        selected: lp ? lp.classList.contains("is-selected") : false,
        intelLvl: T("#pIntelLvl"), intelTroops: T("#pIntelTroops"),
        intelAct: T("#pIntelAct"), tax: T("#pTax"), garrison: T("#pGarrison"),
        forces: T("#pForces")
      };
    },

    expandLeft: function () {
      var b = $("#leftExpand");
      if (!b) return { ok: false, why: "missing #leftExpand" };
      b.click();
      return { ok: true, sel: ops.sel() };
    },

    clickNation: function (name) {
      var svg = $("#map");
      if (!svg) return { ok: false, why: "no #map" };
      var r = svg.getBoundingClientRect();
      if (!r.width || !r.height) return { ok: false, why: "map has no box" };
      var step = Math.max(6, Math.round(Math.min(r.width, r.height) / 42));
      var tipName = function () {
        var tip = $("#tip");
        if (!tip || tip.style.display === "none") return null;
        var h = tip.querySelector("h4");
        if (!h) return null;
        return clean(h.childNodes.length ? h.childNodes[0].textContent : h.textContent);
      };
      var tried = 0;
      for (var y = r.top + 2; y < r.bottom - 1 && tried < 30000; y += step) {
        for (var x = r.left + 2; x < r.right - 1 && tried < 30000; x += step) {
          tried++;
          svg.dispatchEvent(new MouseEvent("mousemove", { clientX: x, clientY: y, bubbles: true, cancelable: true }));
          var n = tipName();
          if (n === name) {
            svg.dispatchEvent(new MouseEvent("click", { clientX: x, clientY: y, bubbles: true, cancelable: true }));
            return { ok: true, tried: tried, dx: Math.round(x - r.left), dy: Math.round(y - r.top), sel: ops.sel() };
          }
        }
      }
      return { ok: false, why: "nation not found by scan", tried: tried };
    },

    lsKeys: function () {
      try {
        var out = [];
        for (var i = 0; i < localStorage.length; i++) out.push(localStorage.key(i));
        return out;
      } catch (e) { return ["ERR:" + e.message]; }
    },

    lsGet: function (k) {
      try { return localStorage.getItem(k); } catch (e) { return "ERR:" + e.message; }
    },

    saveSnapshot: function (raw) {
      if (!raw || String(raw).indexOf("ERR:") === 0) return null;
      try {
        var o = JSON.parse(raw);
        var s = o && o.state;
        if (!s) return null;
        return {
          app: o.app, version: o.version, savedAt: o.savedAt,
          turn: s.turn, seasonIdx: s.seasonIdx, yearIdx: s.yearIdx, phase: s.phase,
          ap: s.player.ap, apMax: s.player.apMax,
          silver: s.nations[16].silver, grain: s.nations[16].grain,
          troops: s.nations[16].troops, prestige: s.nations[16].prestige,
          pending: (s.deliberations || []).filter(function (d) { return !d.resolved; }).length,
          seasonsSettled: s.stats.seasonsSettled,
          policies: (s.player.pendingPolicies || []).map(function (p) { return p.name; }),
          active: (s.player.activePolicies || []).map(function (p) { return p.name; }),
          rng: s.rngState
        };
      } catch (e) { return { error: e.message }; }
    },

    autoSave: function () {
      var keys = ops.lsKeys().filter(function (k) { return k.indexOf("qx-save") === 0; });
      var out = { keys: keys, raw: {} };
      keys.forEach(function (k) { out.raw[k] = ops.lsGet(k); });
      out.auto = ops.saveSnapshot(out.raw["qx-save-auto"]);
      out.manual = ops.saveSnapshot(out.raw["qx-save-manual"]);
      return out;
    },

    viewport: function () {
      var de = document.documentElement;
      var res = $("#res"), nav = $("#navItems"), map = $("#map");
      var rect = function (e) {
        if (!e) return null;
        var r = e.getBoundingClientRect();
        return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y) };
      };
      return {
        w: window.innerWidth, h: window.innerHeight,
        scrollW: de.scrollWidth, scrollH: de.scrollHeight,
        overflowX: de.scrollWidth > window.innerWidth + 2,
        res: rect(res), nav: rect(nav), map: rect(map),
        resVisible: !!(res && res.getBoundingClientRect().width > 0),
        navVisible: !!(nav && nav.getBoundingClientRect().height > 0)
      };
    },

    mapInfo: function () {
      var img = $("#mapBg");
      var href = img ? img.getAttribute("href") : null;
      if (!href) return Promise.resolve({ ok: false, why: "no #mapBg" });
      return new Promise(function (resolve) {
        var probe = new Image();
        probe.onload = function () {
          var w = probe.naturalWidth, h = probe.naturalHeight;
          var box = null;
          try {
            var c = document.createElement("canvas");
            c.width = w; c.height = h;
            var x = c.getContext("2d", { willReadFrequently: true });
            x.drawImage(probe, 0, 0);
            var stat = function (x0, y0, bw, bh) {
              var d = x.getImageData(x0, y0, bw, bh).data;
              var dark = 0, sum = 0, sum2 = 0, n = d.length / 4;
              for (var i = 0; i < d.length; i += 4) {
                var l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
                if (l < 140) dark++;
                sum += l; sum2 += l * l;
              }
              var mean = sum / n;
              return {
                n: n, dark: dark, darkRatio: Math.round(dark / n * 10000) / 10000,
                mean: Math.round(mean), std: Math.round(Math.sqrt(Math.max(0, sum2 / n - mean * mean)))
              };
            };
            var tc = document.createElement("canvas");
            tc.width = 240; tc.height = 560;
            var tx = tc.getContext("2d");
            tx.drawImage(probe, 6, 6, 240, 560, 0, 0, 240, 560);
            box = {
              title: stat(6, 6, 240, 560),
              control: stat(1240, 6, 280, 560),
              crop: tc.toDataURL("image/png")
            };
          } catch (e) {
            box = { error: e.message };
          }
          resolve({ ok: true, href: href, w: w, h: h, box: box });
        };
        probe.onerror = function () { resolve({ ok: false, why: "image load failed", href: href }); };
        probe.src = href;
      });
    },

    pageText: function () {
      return clean(document.body ? document.body.innerText : "");
    },

    consoleLine: function () {
      return null;
    }
  };

  window.__qa = ops;
})();
