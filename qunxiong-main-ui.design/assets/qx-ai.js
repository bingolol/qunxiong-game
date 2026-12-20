/* 群雄 · qx-ai.js：逐字抽取自 qx-settle.js；业务源 SHA256 ea31035321d9ab48133c3ae70b1ef73085d9032057ed3adb62b88e4b61e983d2。
 * 单向依赖注入，工厂只读形参；经典脚本与 CommonJS 共用工厂。 */
(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module && module.exports) {
    module.exports = factory(require("./qx-params.js"), require("./qx-util.js"), require("./qx-economy.js"));
  } else {
    root.QXAI = factory(root.QXPARAMS, root.QXUTIL, root.QXECONOMY);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (P, U, C) {
  "use strict";
  if (!P || !P.PARAMS || !U || typeof U.round1 !== "function" || typeof U.clamp !== "function" || !C || typeof C.computeEconomy !== "function") throw new Error("[qx-ai] 缺少依赖或函数");
  var round1 = U.round1, clamp = U.clamp, computeEconomy = C.computeEconomy;

/* ── 源 AI_ACTIONS · L906-917 · sha256 2e8b1425c9ea7c46665a7b2877198769da2f0b576380d97019be49077c147c71 ── */
  /* 非玩家 AI 行动（都付出成本，不能凭空扩军/无代价开战） */
  var AI_ACTIONS = {
    garrison: { label: "增戍边地", silver: -5, grain: -4, troops: 1.5 },
    hold: { label: "固守", grain: -2 },
    buyGrain: { label: "求粮互市", silver: -6, grain: 10 },
    levy: { label: "加征租赋", silver: 8, pop: -2, prestige: -1 },
    expand: { label: "扩军", silver: -6, grain: -5, troops: 2 },
    trade: { label: "通商", silver: 4, grain: 4 },
    idle: { label: "积贮待时", silver: 2, grain: 2 },
    cutArmy: { label: "裁兵节流", troops: -2, silver: 2 },
    beggar: { label: "苟安自保", troops: -1, prestige: -1 }
  };

/* ── 源 C11 · L1485-1553 · sha256 abc2f2d5390819623976c1c5e6a79bf00538174f51feb3c817621929c06957f8 ── */
  /* ══════════ 各国 AI（本地规则型，从季初快照选择） ══════════
     两阶段：所有国家先按同一季初快照选行动（只选不执行），
     再统一执行——避免边选边执行带来的先手顺序偏差。 */
  /* 付全成本：动作后银/粮/兵/人口必须仍 >0（镜像玩家 0 资源铁律）。
     危机国不即死——只是只能选付得起的节流/防守/苟安等合法替代。 */
  function aiAffordable(a, n) {
    if (!a) return false;
    if (a.silver < 0 && n.silver + a.silver <= 0) return false;
    if (a.grain < 0 && n.grain + a.grain <= 0) return false;
    if (a.troops < 0 && n.troops + a.troops <= 0) return false;
    if (a.pop < 0 && n.pop + a.pop <= 0) return false;
    return true;
  }
  /* 付不起时的合法替代链：增戍/扩军/求粮 → 节流 / 防守 / 苟安 / 积贮 */
  function aiFallbackChain(key) {
    var chains = {
      garrison: ["garrison", "hold", "beggar", "cutArmy", "idle"],
      expand: ["expand", "cutArmy", "beggar", "idle"],
      buyGrain: ["buyGrain", "levy", "cutArmy", "idle"],
      hold: ["hold", "beggar", "cutArmy", "idle"],
      cutArmy: ["cutArmy", "beggar", "idle"],
      beggar: ["beggar", "cutArmy", "idle"]
    };
    return chains[key] || [key, "idle"];
  }
  function firstAffordable(keys, n) {
    for (var i = 0; i < keys.length; i++) {
      var a = AI_ACTIONS[keys[i]];
      if (a && aiAffordable(a, n)) return keys[i];
    }
    return "idle";   /* 积贮待时无成本，任何状态都合法（终兜底） */
  }
  function aiChoose(snapN, state, rnd) {
    var conflict = null, i;
    for (i = 0; i < state.conflicts.length; i++) {
      var c = state.conflicts[i];
      if (c.active && (c.sides[0] === snapN.name || c.sides[1] === snapN.name)) { conflict = c; break; }
    }
    var eco = computeEconomy({ popWan: snapN.pop, troops: snapN.troops, seasonIdx: state.seasonIdx, mods: null });
    var v = rnd();
    var want;
    if (snapN.silver <= 0 && snapN.grain <= 0) want = "beggar";
    else if (conflict) want = snapN.neutral ? "hold" : "garrison";    /* 中立邦只防御 */
    else if (snapN.grain < eco.grainUpkeep * 1.5) want = snapN.silver >= 6 ? "buyGrain" : "cutArmy";
    else if (snapN.silver < 15) want = "levy";
    else if ((state.snapshot.intel[snapN.name] || 0) >= 1 && v < 0.5) want = "trade";  /* 有使者往来 → 通商 */
    else if (!snapN.neutral && snapN.troops < snapN.pop * 0.025) want = "expand";
    else if (v < 0.2) want = "trade";
    else want = "idle";
    /* 快照上的首选必须付得起全成本，否则退到合法替代 */
    return firstAffordable(aiFallbackChain(want), snapN);
  }
  function applyAiAction(n, key) {
    /* 执行期兜底：选择阶段已保证付得起；若两阶段间状态被改动，
       也必须退到付得起的替代行动——绝不允许「截断负数却保留正收益」 */
    var k = firstAffordable(aiFallbackChain(key), n);
    var a = AI_ACTIONS[k] || AI_ACTIONS.idle;
    n.lastAction = a.label;
    if (a.silver) n.silver = round1(Math.max(0, n.silver + a.silver));
    if (a.grain) n.grain = round1(Math.max(0, n.grain + a.grain));
    if (a.troops) n.troops = round1(Math.max(0, n.troops + a.troops));
    if (a.pop) n.pop = Math.max(10, n.pop + a.pop);
    if (a.prestige) n.prestige = clamp(n.prestige + a.prestige, 0, 100);
    if (n.silver <= 0) n.crisis.silver = true;
    if (n.grain <= 0) n.crisis.grain = true;
    if (n.troops <= 0) n.crisis.disarmed = true;
    return a.label;
  }



  return { AI_ACTIONS: AI_ACTIONS, aiAffordable: aiAffordable, aiFallbackChain: aiFallbackChain, firstAffordable: firstAffordable, aiChoose: aiChoose, applyAiAction: applyAiAction };
});
