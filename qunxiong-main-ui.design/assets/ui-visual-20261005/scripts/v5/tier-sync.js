/* ══════════════════════════════════════════════════════════════════════
   tier-sync.js — V4 消息分级同步（独立模块，不改主页面脚本体积）
   ─────────────────────────────────────────────────────────────────────
   【为什么要有这个模块：V4 初版的真实缺陷】
   旧实现（preview-v4.js 内联）有三个问题：
     ① 观察范围自包含：`mo.observe(right,{childList:true,subtree:true})` 观察的是
        `.right` 整棵子树，而分级容器 `#v3-tiers` **就插在 .right 里**。于是
        sync() 自己写 DOM（appendChild 重挂载 / textContent 改写 / go 按钮
        remove+重建）又一次次被自己观察到 → 观察器回调 → setTimeout(sync,60)
        → 再写 DOM → … 形成约 60ms 一次的**自触发死循环**。
        （`watchLeft` 的 busy 锁挡不住：这里的回调是 setTimeout 延迟派发的。）
     ② `buckets` 永久持有节点引用：游戏重建某频道 body 时旧节点被 detach，
        但仍留在 buckets 里，下一次 sync 会被重新 append 回分级容器
        → **陈旧消息被复活（残留/重复）**；buckets 也只增不减。
     ③ 写入不是幂等的：即使值没变也照样写。

   【本模块的做法（结构性修复，不是抑制回调）】
   A. **只观察消息源，不观察自己的输出**
      仅 observe 三个源容器 #bodyCourt/#bodyBorder/#bodyPalace。
      分级容器在观察范围之外 → 我们的写入在结构上不可能再触发自己。
   B. **每次从活 DOM 重新推导，不缓存节点**
      不用常驻 buckets；每趟遍历 .right 下现存的 .msg-item，算出目标层，
      **仅当 node.parentNode !== targetBody 才移动**。因此：
        · 重复调用是 no-op（幂等）
        · detach 的旧节点不在 DOM 里 → 永不会被复活（无残留）
        · 频道 body 被重建后新节点会被自动接管
   C. **值变了才写**：计数文本、title、go 按钮的显示都用「与当前值比较」后再写；
      go 按钮**创建一次**并复用（用 hidden 切换），不再 remove+重建。
   D. **单一合并调度**：同一时刻只允许一个待执行定时器；另有一个低频兜底
      轮询，用于「规则层待决数变化但 DOM 没变」的情况（不产生 DOM 写入）。
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  var PENDING_RE = /俟决|待决|须决|要决|未决|请裁|请定|廷议|朝议/;
  var KEY_RE = /戎|狄|胡|辽|淮|战|兵|伐|袭|边|警|燧|戒严/;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  function classify(node) {
    var box = node.closest ? node.closest(".msg-box") : null;
    /* 已被搬进分级容器的节点：closest(".msg-box") 为空 → 用迁移时记录的频道 */
    var ch = box ? (box.dataset.channel || "") : (node.dataset.v4ch || "");
    if (box) node.dataset.v4ch = ch;
    var txt = node.textContent || "";
    if (ch === "court" && PENDING_RE.test(txt)) return "pending";
    if (ch === "border" || KEY_RE.test(txt)) return "key";
    return "other";
  }

  function pendingCount() {
    try {
      if (window.QX && typeof QX.pendingDeliberations === "function" && window.QXUI && QXUI.state) {
        return QX.pendingDeliberations(QXUI.state).length;
      }
    } catch (e) { /* 规则层未就绪 */ }
    return null;
  }

  /* 每频道消息条数上限，与生产 pushMsg 的 `while(body.children.length>30)` 语义一致：
     生产把新消息 insertBefore 到最前、丢掉最旧的；这里按写入序号丢掉最旧的。
     若不还原这个上限，V4 会比生产多留消息（长局下右栏无限增长），属行为偏离。 */
  var CAP = 30;

  function channelOf(node) {
    var box = node.closest ? node.closest(".msg-box") : null;
    if (box) return box.dataset.channel || "";
    return node.dataset.v4ch || "";
  }

  function norm(s) {
    return String(s == null ? "" : s)
      .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/\s+/g, " ").trim();
  }
  function stripTags(h) { return norm(String(h == null ? "" : h).replace(/<[^>]*>/g, "")); }

  /* 游戏的权威消息日志（game-shell.html 的 `const msgData`）。
     它是顶层词法绑定，不挂在 window 上，必须用裸名 + typeof 取。 */
  function logOf(ch) {
    try { if (typeof msgData !== "undefined" && msgData && msgData[ch]) return msgData[ch]; } catch (e) { }
    return null;
  }

  /**
   * @param {object} opt
   *   right      —— .right 容器
   *   tiers      —— [{id,label,sub}] 分级定义
   *   filterBar  —— 过滤器容器（可选）
   *   onCounts   —— 计数变化回调（便于外部显示/取证）
   */
  function create(opt) {
    var right = opt.right;
    var defs = opt.tiers;
    var stats = { passes: 0, moves: 0, textWrites: 0, goToggles: 0, scheduled: 0, observerCallbacks: 0, pruned: 0 };
    var seq = 0;   /* 消息写入序号：仅用于还原「丢掉最旧的」这一生产语义 */

    /* ── 结构：只建一次 ─────────────────────────────────────────── */
    var wrap = document.createElement("div");
    wrap.id = "v3-tiers";
    wrap.style.cssText = "display:flex;flex-direction:column;height:100%;min-height:0";

    var filter = document.createElement("div");
    filter.className = "v3-rail-filter";
    filter.innerHTML = '<span class="lbl">显示</span>' +
      '<button type="button" data-v3f="all" class="is-on">全部</button>' +
      '<button type="button" data-v3f="pending">仅待决</button>';
    wrap.appendChild(filter);

    var bodies = {}, heads = {}, goBtns = {};
    defs.forEach(function (t) {
      var sec = document.createElement("section");
      sec.className = "v3-tier" + (t.id === "pending" ? " is-pending" : "");
      sec.dataset.tier = t.id;
      var head = document.createElement("div");
      head.className = "v3-tier-head";
      var ttl = document.createElement("span");
      ttl.className = "t"; ttl.textContent = t.label;
      head.appendChild(ttl);
      if (t.sub) { var sub = document.createElement("span"); sub.className = "t-sub"; sub.textContent = t.sub; head.appendChild(sub); }
      var n = document.createElement("span");
      n.className = "n"; n.setAttribute("data-n", ""); n.textContent = "0";
      head.appendChild(n);
      var body = document.createElement("div");
      body.className = "v3-tier-body"; body.setAttribute("data-body", "");
      /* go 按钮：创建一次，之后只切 hidden（不再 remove+重建） */
      var go = document.createElement("button");
      go.type = "button"; go.className = "go"; go.textContent = "去朝议 ▸";
      go.hidden = true;
      go.addEventListener("click", function () { if (window.openPanel) openPanel("court"); });
      head.appendChild(go);
      sec.appendChild(head); sec.appendChild(body);
      wrap.appendChild(sec);
      bodies[t.id] = body; heads[t.id] = { n: n, go: go, head: head };
      goBtns[t.id] = go;
    });
    right.insertBefore(wrap, right.firstChild);

    /* ── 同步：幂等 + 只在真变化时写 ────────────────────────────── */
    function sync(reason) {
      stats.passes++;
      var pend = pendingCount();

      /* 1) 归位：只移动 parentNode 不对的节点 */
      var live = $$(".msg-item", right);      /* 源 + 分级容器，现存节点 */
      live.forEach(function (node) {
        var tier = classify(node);
        var target = bodies[tier];
        if (!target) return;
        if (!node.dataset.v4seq) node.dataset.v4seq = String(++seq);
        if (node.parentNode !== target) { target.appendChild(node); stats.moves++; }
      });
      enforceCap();

      /* 2) 计数与按钮：值相同则不写 */
      defs.forEach(function (t) {
        var msgN = bodies[t.id].querySelectorAll(".msg-item").length;
        var h = heads[t.id];
        var text = (t.id === "pending")
          ? ((pend === null ? "—" : pend + " 项待办") + " · 相关 " + msgN + " 条")
          : String(msgN);
        if (h.n.textContent !== text) { h.n.textContent = text; stats.textWrites++; }
        if (t.id === "pending") {
          var title = "「项待办」= 规则层待回应朝议数（QX.pendingDeliberations）；「相关 N 条」= 消息栏里与待决相关的消息条数";
          if (h.n.title !== title) h.n.title = title;
        }
        var wantGo = (t.id === "pending" && pend !== null && pend > 0);
        if (h.go.hidden === wantGo) { h.go.hidden = !wantGo; stats.goToggles++; }
      });

      if (opt.onCounts) opt.onCounts(snapshot());
    }

    function snapshot() {
      var out = {};
      defs.forEach(function (t) {
        out[t.id] = {
          count: bodies[t.id].querySelectorAll(".msg-item").length,
          head: heads[t.id].n.textContent
        };
      });
      out.total = $$(".msg-item", right).length;
      out.inSources = $$(".msg-box .msg-item", right).length;   /* 残留检测：应恒为 0 */
      out.pendingRule = pendingCount();
      return out;
    }

    /* 还原生产每频道 30 条上限（丢最旧的），只在这一刻真的超限时才产生 DOM 写 */
    function enforceCap() {
      var byCh = { court: [], border: [], palace: [] };
      $$(".msg-item", right).forEach(function (n) {
        var ch = channelOf(n);
        if (byCh[ch]) byCh[ch].push(n);
      });
      Object.keys(byCh).forEach(function (ch) {
        var list = byCh[ch];
        if (list.length <= CAP) return;
        list.sort(function (a, b) { return (+a.dataset.v4seq || 0) - (+b.dataset.v4seq || 0); });
        list.slice(0, list.length - CAP).forEach(function (n) { n.remove(); stats.pruned++; });
      });
    }

    /* ── 读取接口：按 data-v4ch 分组的当前活消息 ────────────────────
       生产窄屏入口 `#btn-msgs` 读的是 bodyCourt/bodyBorder/bodyPalace 的 innerHTML，
       而分级层已把节点搬出这三个源容器 → 入口读不到消息（回归）。
       本接口提供同一份内容的访问途径，**不搬动任何节点**。 */
    function groupedLive() {
      var out = { court: [], border: [], palace: [] };
      $$(".msg-item", right).forEach(function (n) {
        var ch = channelOf(n);
        if (out[ch]) out[ch].push(n);
      });
      return out;
    }

    /* ── 陈旧节点取证：与游戏权威日志 msgData 逐频道对账 ──────────────
       比「重复签名=0」强得多：直接回答「有没有已被日志淘汰的旧消息还挂在 DOM 里」。
       msgData 为 newest-first，DOM 只应保留最新 CAP 条。 */
    function parity() {
      var grouped = groupedLive();
      var res = { ok: true, cap: CAP, channels: {} };
      ["court", "border", "palace"].forEach(function (ch) {
        var log = logOf(ch);
        var keep = log ? log.slice(0, CAP) : [];
        var want = {}, have = {};
        keep.forEach(function (m) {
          var k = norm((m.tag || "") + stripTags(m.html) + norm(m.time || ""));
          want[k] = (want[k] || 0) + 1;
        });
        grouped[ch].forEach(function (n) {
          var k = norm(n.textContent);
          have[k] = (have[k] || 0) + 1;
        });
        var stale = [], missing = [];
        Object.keys(have).forEach(function (k) { var d = have[k] - (want[k] || 0); if (d > 0) stale.push({ sig: k, extra: d }); });
        Object.keys(want).forEach(function (k) { var d = want[k] - (have[k] || 0); if (d > 0) missing.push({ sig: k, lack: d }); });
        var ok = !stale.length && !missing.length;
        if (!ok) res.ok = false;
        res.channels[ch] = { live: grouped[ch].length, logKept: keep.length, logTotal: log ? log.length : null, stale, missing, ok };
      });
      return res;
    }

    /* ── 调度：单一合并定时器 ───────────────────────────────────── */
    var pending = false;
    function schedule(reason) {
      if (pending) return;
      pending = true;
      stats.scheduled++;
      setTimeout(function () { pending = false; sync(reason || "scheduled"); }, 60);
    }

    /* ── 观察：**只观察三个消息源**，绝不观察 #v3-tiers ───────────── */
    var sources = ["#bodyCourt", "#bodyBorder", "#bodyPalace"]
      .map(function (s) { return $(s); })
      .filter(Boolean);

    var mo = new MutationObserver(function (recs) {
      stats.observerCallbacks++;
      /* 双保险：若记录里出现分级容器（理论上不可能，因为我们不观察它）直接忽略 */
      for (var i = 0; i < recs.length; i++) {
        var t = recs[i].target;
        if (t && (t.id === "v3-tiers" || (t.closest && t.closest("#v3-tiers")))) return;
      }
      schedule("observer");
    });
    sources.forEach(function (s) { mo.observe(s, { childList: true, subtree: true }); });

    /* 兜底轮询：只让「规则层待决数」这类非 DOM 变化能反映到标题；
       幂等保证它不会产生任何 DOM 写入。 */
    var tick = setInterval(function () { sync("tick"); }, 1000);

    /* 过滤器：只切容器可见性，不动节点 */
    filter.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-v3f]");
      if (!b) return;
      $$("button[data-v3f]", filter).forEach(function (x) { x.classList.remove("is-on"); });
      b.classList.add("is-on");
      right.classList.toggle("v3-only-pending", b.dataset.v3f === "pending");
    });

    sync("init");
    return {
      sync: sync,
      schedule: schedule,
      snapshot: snapshot,
      groupedLive: groupedLive,   /* 供窄屏消息入口读取当前活消息（不搬节点） */
      parity: parity,             /* 与 msgData 对账，证明无过期节点残留 */
      cap: CAP,
      stats: stats,
      destroy: function () { try { mo.disconnect(); clearInterval(tick); } catch (e) {} },
      /* 取证用：观察范围自查（应只含三个源容器） */
      observedSources: sources.map(function (s) { return s.id; })
    };
  }

  window.V4TierSync = { create: create, classify: classify, pendingCount: pendingCount, CAP: CAP };
})();
