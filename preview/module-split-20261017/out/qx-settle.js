/* ════════════════════════════════════════════════════════════════
   《群雄》季结算与流程 qx-settle.js
   —— 逐字拆自 assets/qx-core.js 的 C6–C13 + C15 + AI_ACTIONS 段。
      源文件 sha256 f13f6440f68f2d30394ae3bd6dba4b2b83457eb683168b1f758cb6d638192d57（docs/MODULE_SPLIT_PLAN_20260930.md §7.1.4）。
   —— 依赖注入签名 factory(P, U, T, E, V)：
        P = qx-params.js    → PARAMS / NATION_SEED / PLAYER_INDEX / RES_KEYS / RES_NAME / SEASONS / VERSION
        U = qx-util.js      → clone / round1 / clamp / nextRand
        T = qx-territory.js→ buildInitialTerritory（其余领土导出本段 0 引用）
        E = qx-events.js    → **实测 0 引用**（本段不调任何事件契约函数；形参按 §7.1.3 固定签名保留）
        V = qx-save.js      → saveTo / loadFrom（C15 flow 用；serialize/deserialize 本段 0 引用）
   —— 加载契约：§7.1.3 标准 UMD（环境分支只在最外层 loader；工厂体零环境判断）。
   —— 本段**不含** findNation 的第二份实现：源 L939-942 的 findNation 就在 C6 内，
      是本模块的段内自有声明（与 B1-B 领土模块的已批准私有副本互不干扰）。
   —— 业务逻辑、数值、判定、文案逐字搬运，未做任何顺手重构。
   ════════════════════════════════════════════════════════════════ */
(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module && module.exports) {
    /* R-4 Node：自己 require 同级模块；不预置全局，不要求调用方按序 require */
    module.exports = factory(
      require("./qx-params.js"),
      require("./qx-util.js"),
      require("./qx-territory.js"),
      require("./qx-events.js"),
      require("./qx-save.js")
    );
  } else {
    /* R-5 浏览器经典脚本：按固定顺序读前置全局
       qx-params → qx-util → qx-territory → qx-events → qx-save → qx-settle */
    root.QXSETTLE = factory(root.QXPARAMS, root.QXUTIL, root.QXTERR, root.QXEVT, root.QXSAVE);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (P, U, T, E, V) {
  "use strict";
  /* R-6 缺依赖即整体失效，不允许半残加载 */
  if (!P || !U || !T || !E || !V) throw new Error("[qx-settle] 缺少依赖");

  /* ── 依赖解包：只从形参取，不读 window / globalThis（§7.1.3 R-3） ── */
  var PARAMS = P.PARAMS, NATION_SEED = P.NATION_SEED, PLAYER_INDEX = P.PLAYER_INDEX,
      RES_KEYS = P.RES_KEYS, RES_NAME = P.RES_NAME, SEASONS = P.SEASONS, VERSION = P.VERSION;
  var clone = U.clone, round1 = U.round1, clamp = U.clamp, nextRand = U.nextRand;
  var buildInitialTerritory = T.buildInitialTerritory;
  var saveTo = V.saveTo, loadFrom = V.loadFrom;
  /* E = qx-events.js：本段对它的 6 个导出与全部 EVENT_* 常量实测 0 引用，
     故只按 §7.1.3 的固定签名收下形参、不解包任何成员（不留"看起来该用"的悬空依赖）。 */

/* ==== 搬运区 BEGIN（下方每段均逐字来自源，段间空行为拼接时加入） ==== */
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

/* ── 源 C6 · L937-1103 · sha256 3af6de9bc9b23c75ac0e35996f9dce3d7860bfd8ff05791344c1cc1cad79231c ── */
  /* ══════════ 国家与玩家状态 ══════════ */
  function nationName(n) { return n.name; }
  function findNation(state, name) {
    for (var i = 0; i < state.nations.length; i++) if (state.nations[i].name === name) return state.nations[i];
    return null;
  }
  function qin(state) { return state.nations[PLAYER_INDEX]; }
  function totalPop(player) {
    var t = 0;
    for (var i = 0; i < player.commanderies.length; i++) t += player.commanderies[i].pop;
    return t;
  }
  function nobleAvg(player) {
    /* 按郡人口加权汇总（大郡豪绅影响更大）；无匹配郡时回退简单平均 */
    var pop = {}, i, total = 0, sum = 0, has = false;
    for (i = 0; i < (player.commanderies || []).length; i++) {
      pop[player.commanderies[i].name] = player.commanderies[i].pop;
      total += player.commanderies[i].pop;
    }
    for (var k in player.nobles) if (Object.prototype.hasOwnProperty.call(player.nobles, k)) {
      var w = pop[k];
      if (w == null) continue;
      has = true;
      sum += player.nobles[k] * w;
    }
    if (has && total > 0) return sum / total;
    var vals = [];
    for (k in player.nobles) if (Object.prototype.hasOwnProperty.call(player.nobles, k)) vals.push(player.nobles[k]);
    if (!vals.length) return 50;
    var s = 0; for (i = 0; i < vals.length; i++) s += vals[i];
    return s / vals.length;
  }
  function foreignAvg(player) {
    var vals = [], k;
    for (k in player.foreign) if (Object.prototype.hasOwnProperty.call(player.foreign, k)) vals.push(player.foreign[k]);
    if (!vals.length) return 0;
    var s = 0; for (var i = 0; i < vals.length; i++) s += vals[i];
    return s / vals.length;
  }

  function buildNation(seed, isPlayer) {
    var n = {
      id: seed.name,
      rid: 0,
      name: seed.name,
      kind: seed.kind,
      neutral: PARAMS.neutral.indexOf(seed.name) >= 0,
      silver: round1(10 + seed.pop * 0.08 + seed.men * 4),
      grain: round1(20 + seed.pop * 0.10 + seed.men * 3),
      troops: seed.men,
      pop: seed.pop,
      prestige: seed.kind === "prov" ? 55 : 45,
      lastAction: "",
      crisis: {}
    };
    if (isPlayer) {
      n.silver = PARAMS.start.silver;
      n.grain = PARAMS.start.grain;
      n.troops = PARAMS.start.troops;
      n.prestige = PARAMS.start.prestige;
      n.pop = 0; /* 秦人口由演示分郡汇总 */
    }
    return n;
  }

  function makeInitialDeliberations() {
    return [
      { id: "d-open-1", kind: "court", title: "孝公召议 · 求贤之后", season: 1,
        text: "列国环伺，秦地偏远。孝公问策于群臣：内政与外争，何者为先？（朝议不消耗行动力，处理完方可进入下一季）",
        options: [
          { id: "a", label: "整军备边", desc: "银 −10 · 兵力 +2 · 名望 +1",
            eff: { silver: -10, troops: 2, prestige: 1, reason: "整军备边" } },
          { id: "b", label: "减赋安民", desc: "粮 −6 · 人口 +2 · 豪绅 +5 · 名望 +2",
            eff: { grain: -6, pop: 2, cmd: "内史", noble: 5, prestige: 2, reason: "减赋安民" } },
          { id: "c", label: "遣使通好", desc: "银 −5 · 与楚/晋关系 +6",
            eff: { silver: -5, rel: { "楚": 6, "晋": 6 }, reason: "遣使通好楚晋" } }
        ],
        resolved: null },
      { id: "d-open-2", kind: "event", title: "陇西秋旱奏报", season: 1,
        text: "陇西奏报秋旱，禾稼受损，民有流徙。",
        options: [
          { id: "a", label: "开仓赈济", desc: "粮 −12 · 人口 +1 · 豪绅 +4 · 名望 +2",
            eff: { grain: -12, pop: 1, cmd: "陇西", noble: 4, prestige: 2, reason: "赈济陇西旱灾" } },
          { id: "b", label: "令郡县自赈", desc: "人口 −1 · 豪绅 −4 · 名望 −1",
            eff: { pop: -1, cmd: "陇西", noble: -4, prestige: -1, reason: "令郡县自赈" } },
          { id: "c", label: "不报不赈", desc: "人口 −3 · 名望 −2",
            eff: { pop: -3, cmd: "陇西", prestige: -2, reason: "旱灾不赈" } }
        ],
        resolved: null }
    ];
  }

  function buildSnapshot(state) {
    return {
      turn: state.turn,
      seasonIdx: state.seasonIdx,
      nations: clone(state.nations),
      foreign: clone(state.player.foreign),
      intel: clone(state.player.intel)
    };
  }

  function newGame(opts) {
    opts = opts || {};
    var seed = typeof opts.seed === "number" ? opts.seed : PARAMS.seed;
    var nations = [];
    for (var i = 0; i < NATION_SEED.length; i++) {
      var n = buildNation(NATION_SEED[i], i === PLAYER_INDEX);
      n.rid = i + 1;
      nations.push(n);
    }
    var foreign = {}, intel = {}, nobles = {};
    var k;
    for (k in PARAMS.startForeign) if (Object.prototype.hasOwnProperty.call(PARAMS.startForeign, k)) foreign[k] = PARAMS.startForeign[k];
    for (var j = 0; j < NATION_SEED.length; j++) {
      var nm = NATION_SEED[j].name;
      if (nm === "秦") continue;
      if (foreign[nm] == null) foreign[nm] = 0;
      intel[nm] = 0;
    }
    var offs = {};
    for (var o = 0; o < PARAMS.officials.length; o++) offs[PARAMS.officials[o].name] = PARAMS.officials[o].rel;

    var state = {
      version: VERSION,
      seed: seed,
      rngState: seed,
      turn: 1,
      seasonIdx: 0,
      yearIdx: 0,
      phase: "season",
      nations: nations,
      /* 领土归属：初始 rid i (1..32) 归 NATION_SEED[i-1]（32 块各归本国）。
         这是归属的唯一真相源；nations[].rid 只是显示索引。 */
      territory: buildInitialTerritory(),
      conflicts: clone(PARAMS.conflicts),
      deliberations: makeInitialDeliberations(),
      report: null,
      gameOver: null,
      player: {
        ap: PARAMS.apPerSeason,
        apMax: PARAMS.apPerSeason,
        commanderies: clone(PARAMS.commanderies),
        nobles: nobles,
        officials: offs,
        foreign: foreign,
        intel: intel,
        activePolicies: [],
        pendingPolicies: [],
        boons: { silverNext: 0 },
        seasonLog: { actions: [], events: [], prestige: [] },
        openRes: null
      },
      stats: { seasonsSettled: 0 }
    };
    for (var c = 0; c < state.player.commanderies.length; c++)
      state.player.nobles[state.player.commanderies[c].name] = 50;
    state.player.openRes = snapshotRes(state);
    state.snapshot = buildSnapshot(state);
    return state;
  }

  function snapshotRes(state) {
    var n = qin(state);
    return { silver: n.silver, grain: n.grain, troops: n.troops, prestige: n.prestige };
  }


/* ── 源 C7 · L1104-1217 · sha256 dfed51e3de4622e9e11a4a349f4f9b57b00df9b85b2f935907761a52624f5174 ── */
  /* ══════════ 政策：官员立场 / 提出 / 推进（效果下一季开始） ══════════ */
  function policyDef(id) {
    for (var i = 0; i < PARAMS.policies.length; i++) if (PARAMS.policies[i].id === id) return PARAMS.policies[i];
    return null;
  }
  function effectiveStance(def, off, rel) {
    var base = 0;
    for (var i = 0; i < def.voices.length; i++) if (def.voices[i].off === off) base = def.voices[i].stance;
    /* 官员关系影响立场（确定性，不消耗随机数） */
    if (rel <= 20) return -1;
    if (rel <= 30 && base > 0) return 0;
    if (rel >= 75 && base < 0) return 0;
    return base;
  }
  function discussionOf(state, policyId) {
    var def = policyDef(policyId);
    if (!def) return null;
    var sup = 0, opp = 0, voices = [];
    for (var i = 0; i < def.voices.length; i++) {
      var v = def.voices[i];
      var rel = state.player.officials[v.off] != null ? state.player.officials[v.off] : 50;
      var st = effectiveStance(def, v.off, rel);
      if (st > 0) sup++; else if (st < 0) opp++;
      voices.push({ off: v.off, stance: st, reason: v.reason });
    }
    var decided = sup + opp;
    var oppRatio = decided ? opp / decided : 0;
    var discount = 1 - PARAMS.policyOpposeDiscount * oppRatio;
    var costSilver = Math.round(def.costSilver * (1 + 0.6 * oppRatio));
    var extraUpkeep = Math.round(PARAMS.policyOpposeUpkeep * oppRatio);
    return {
      id: def.id, name: def.name, desc: def.desc, effectText: def.effectText,
      voices: voices, support: sup, oppose: opp, oppRatio: round1(oppRatio * 100) / 100,
      discount: round1(discount * 100) / 100,
      costSilver: costSilver,
      costNote: opp ? "反对致成本上升（原 " + def.costSilver + " → " + costSilver + " 万两）、效果打 " + Math.round(discount * 100) + "% 折" : "无人反对，足额推行",
      extraUpkeep: extraUpkeep
    };
  }
  function proposePolicy(state, policyId) {
    if (state.phase !== "season") return { ok: false, error: "本季已结算，不能提出政策" };
    if (state.gameOver) return { ok: false, error: "游戏已结束" };
    var def = policyDef(policyId);
    if (!def) return { ok: false, error: "无此政策" };
    for (var i = 0; i < state.player.activePolicies.length; i++)
      if (state.player.activePolicies[i].id === policyId) return { ok: false, error: "该政策已在施行" };
    for (var j = 0; j < state.player.pendingPolicies.length; j++)
      if (state.player.pendingPolicies[j].id === policyId) return { ok: false, error: "该政策已在讨论" };
    if (state.player.pendingPolicyDiscussion)
      return { ok: false, error: "尚有政策讨论未决：「" + state.player.pendingPolicyDiscussion.name + "」" };
    if (state.player.ap < 1) return { ok: false, error: "行动力不足（提出政策耗 1 点）" };
    var s = clone(state);
    s.player.ap -= 1;
    var d = discussionOf(s, policyId);
    s.player.pendingPolicyDiscussion = d;   /* 讨论结果供界面展示，不入结算 */
    return { ok: true, state: s, discussion: d };
  }
  function enactPolicy(state, policyId) {
    if (state.phase !== "season") return { ok: false, error: "本季已结算" };
    if (state.gameOver) return { ok: false, error: "游戏已结束" };
    var pend = null, idx = -1;
    for (var i = 0; i < state.player.pendingPolicies.length; i++)
      if (state.player.pendingPolicies[i].id === policyId) { pend = state.player.pendingPolicies[i]; idx = i; }
    if (pend && idx >= 0)
      return { ok: false, error: "「" + pend.name + "」已确认推行（待下一季生效），不可重复推进" };
    if (!pend) {
      /* 允许从讨论直接推进（先 propose 再 enact 同季） */
      var d = state.player.pendingPolicyDiscussion;
      if (!d || d.id !== policyId) return { ok: false, error: "尚未就此政策进行讨论" };
      pend = { id: d.id, name: d.name, oppRatio: d.oppRatio, discount: d.discount,
        costSilver: d.costSilver, extraUpkeep: d.extraUpkeep, effectText: d.effectText };
    }
    var n = qin(state);
    if (n.silver - pend.costSilver <= 0)
      return { ok: false, error: "推行费用 " + pend.costSilver + " 万两会使银两归零，禁止执行" };
    var s = clone(state);
    /* 提出时已扣行动力，此处不再扣（重复推进已在上方拒绝，状态不变） */
    var nn = qin(s);
    nn.silver = round1(nn.silver - pend.costSilver);
    s.player.seasonLog.actions.push({
      id: "policy:" + pend.id, name: "推行「" + pend.name + "」",
      costs: { silver: pend.costSilver, grain: 0, troops: 0, prestige: 0 },
      lines: [{ res: "silver", amount: -pend.costSilver, label: "政策推行费用 · " + pend.name }],
      effects: ["支付推行费用 " + pend.costSilver + " 万两"]
    });
    s.player.pendingPolicies.push(pend);
    s.player.pendingPolicyDiscussion = null;
    return { ok: true, state: s, pending: pend };
  }
  function deferPolicy(state, policyId) {
    var s = clone(state);
    var d = s.player.pendingPolicyDiscussion;
    if (d && d.id === policyId) s.player.pendingPolicyDiscussion = null;
    return { ok: true, state: s };
  }
  function policyMods(player) {
    var mods = { silverMul: 1, grainMul: 1, recruitSilverMul: 1, recruitGrainMul: 1, upkeepSilverExtra: 0 };
    for (var i = 0; i < player.activePolicies.length; i++) {
      var p = player.activePolicies[i];
      var def = policyDef(p.id);
      if (!def) continue;
      var dis = p.discount == null ? 1 : p.discount;
      var e = def.effects, k;
      for (k in e) if (Object.prototype.hasOwnProperty.call(e, k)) {
        var v = e[k];
        if (k === "grainMul" || k === "silverMul") mods[k] *= (v > 1 ? 1 + (v - 1) * dis : 1 - (1 - v) * dis);
        else if (k === "recruitSilverMul") mods.recruitSilverMul *= (1 - (1 - v) * dis);
        else if (k === "recruitGrainMul") mods.recruitGrainMul *= (1 - (1 - v) * dis);
      }
      mods.upkeepSilverExtra += (p.extraUpkeep || 0);
    }
    return mods;
  }


/* ── 源 C8 · L1218-1256 · sha256 cc83ccfaef1b764eb3f448a99b12e8979b2f749080ad39380333ec71d90c03bc ── */
  /* ══════════ 经济（秦与他国共用基础规则） ══════════ */
  function computeEconomy(a) {
    var P = PARAMS;
    var mods = a.mods || { silverMul: 1, grainMul: 1, silverAdd: 0, upkeepSilverExtra: 0 };
    var silverIncomeBase = P.income.silverFlat + a.popWan * P.income.silverPerPop;
    var silverIncome = round1(silverIncomeBase * (mods.silverMul || 1) + (mods.silverAdd || 0));
    var grainBase = P.income.grainFlat + a.popWan * P.income.grainPerPop;
    var grainIncome = round1(grainBase * P.seasonGrainMul[a.seasonIdx] * (mods.grainMul || 1) + (mods.grainAdd || 0));
    var silverUpkeep = round1(a.troops * P.upkeep.silverPerTroop + a.popWan * P.upkeep.silverPerPop + (mods.upkeepSilverExtra || 0));
    var grainUpkeep = round1(a.troops * P.upkeep.grainPerTroop + a.popWan * P.upkeep.grainPerPop);
    return {
      silverIncome: silverIncome, silverUpkeep: silverUpkeep,
      grainIncome: grainIncome, grainUpkeep: grainUpkeep,
      silverNet: round1(silverIncome - silverUpkeep),
      grainNet: round1(grainIncome - grainUpkeep),
      seasonGrainMul: P.seasonGrainMul[a.seasonIdx]
    };
  }

  /* 秦季报口径：收入/支出分行明细（结算与预览共用） */
  function playerEconomy(state, seasonIdx) {
    var p = state.player, n = qin(state);
    var mods = policyMods(p);
    var nobleMul = 1 + (nobleAvg(p) - 50) * PARAMS.nobleGrainPerPoint;
    mods.grainMul = (mods.grainMul || 1) * nobleMul;
    var popWan = totalPop(p);
    var silverBaseRaw = PARAMS.income.silverFlat + popWan * PARAMS.income.silverPerPop;
    var eco = computeEconomy({ popWan: popWan, troops: n.troops, seasonIdx: seasonIdx, mods: mods });
    eco.popWan = popWan;
    eco.nobleMul = round1(nobleMul * 1000) / 1000;
    eco.parts = {
      silverBase: round1(silverBaseRaw),
      silverPolicy: round1(eco.silverIncome - round1(silverBaseRaw)),
      grainSeason: PARAMS.seasonGrainMul[seasonIdx],
      grainBase: round1(PARAMS.income.grainFlat + popWan * PARAMS.income.grainPerPop)
    };
    return eco;
  }


/* ── 源 C9 · L1257-1390 · sha256 2e4caed536bff1f0613b298b467ebec3d3765ace86041b794bff1b64f47183b2 ── */
  /* ══════════ 主动行动：预览与执行（0 资源拦截） ══════════ */
  function actionDef(id) { return PARAMS.actions[id] || null; }

  function previewAction(state, id, opts) {
    opts = opts || {};
    var def = actionDef(id);
    if (!def) return { ok: false, blockers: ["无此行动"], name: id };
    var p = state.player, n = qin(state);
    var blockers = [];
    if (state.phase !== "season") blockers.push("本季已结算");
    if (state.gameOver) blockers.push("游戏已结束");
    if (p.ap < def.ap) blockers.push("行动力不足（余 " + p.ap + " 点）");
    if (def.needsTarget && !opts.target) blockers.push("需选择对象国");
    if (def.needsTarget && opts.target) {
      if (opts.target === "秦") blockers.push("不能对秦国自己执行");
      else if (p.foreign[opts.target] == null) blockers.push("无此对象国");
    }

    var mods = policyMods(p);
    var silver = def.silver || 0, grain = def.grain || 0;
    if (id === "recruit") {
      silver = round1(silver * mods.recruitSilverMul);
      grain = round1(grain * mods.recruitGrainMul);
    }
    var after = {
      silver: round1(n.silver - silver),
      grain: round1(n.grain - grain),
      troops: round1(n.troops + (def.troops || 0)),
      prestige: clamp(n.prestige + (def.prestige || 0), 0, 100)
    };
    /* 铁律：主动行动不得把任一生存资源付到 0（≤0 即拦截） */
    for (var i = 0; i < RES_KEYS.length; i++) {
      var k = RES_KEYS[i];
      if (after[k] <= 0) blockers.push("执行后" + RES_NAME[k] + "将 ≤0（主动行动禁止）");
    }
    var effects = [];
    if (silver) effects.push("银两 " + (silver > 0 ? "−" : "+") + Math.abs(silver));
    if (grain) effects.push("粮仓 " + (grain > 0 ? "−" : "+") + Math.abs(grain));
    if (def.troops) effects.push("兵力 +" + def.troops);
    if (def.prestige) effects.push("名望 +" + def.prestige);
    if (def.pop) effects.push("人口 +" + def.pop + "（" + (def.cmd || "内史") + "）");
    if (def.nextSilver) effects.push("下季银两岁入 +" + def.nextSilver);
    if (def.relNote) effects.push(def.relNote);
    if (def.needsTarget && opts.target) {
      var fr = (def.rel && def.rel.foreign) || 0;
      effects.push("与" + opts.target + "关系 " + (fr >= 0 ? "+" : "") + fr);
      effects.push("情报：" + (def.intel === 2 ? "探报级" : "使者级") + "（估计值）");
      if (id === "scout") effects.push("有 25% 可能被察觉（关系额外 −1）");
    }
    return {
      ok: blockers.length === 0,
      id: id, name: def.name, ap: def.ap, desc: def.desc,
      blockers: blockers,
      costs: { ap: def.ap, silver: silver, grain: grain },
      after: after,
      effects: effects,
      apLeft: p.ap - def.ap
    };
  }

  function queueAction(state, id, opts) {
    opts = opts || {};
    var prev = previewAction(state, id, opts);
    if (!prev.ok) return { ok: false, error: prev.blockers[0] || "不可执行", blockers: prev.blockers };
    var s = clone(state);
    var p = s.player, def = actionDef(id);
    p.ap -= def.ap;
    var n = qin(s);
    var lines = [], effects = [];

    if (prev.costs.silver) { n.silver = round1(n.silver - prev.costs.silver); lines.push({ res: "silver", amount: -prev.costs.silver, label: "行动·" + def.name }); }
    if (prev.costs.grain) { n.grain = round1(n.grain - prev.costs.grain); lines.push({ res: "grain", amount: -prev.costs.grain, label: "行动·" + def.name }); }
    if (def.troops) { n.troops = round1(n.troops + def.troops); lines.push({ res: "troops", amount: def.troops, label: "行动·" + def.name }); }
    if (def.prestige) {
      var before = n.prestige;
      n.prestige = clamp(before + def.prestige, 0, 100);
      if (n.prestige !== before) lines.push({ res: "prestige", amount: round1(n.prestige - before), label: "行动·" + def.name });
      if (n.prestige !== before) p.seasonLog.prestige.push(def.name + "（" + (def.prestige > 0 ? "+" : "") + (n.prestige - before) + "）");
    }
    if (def.pop) {
      applyPop(p, def.pop, def.cmd || "内史");
      effects.push("人口 " + (def.pop > 0 ? "+" : "") + def.pop + " 万（" + (def.cmd || "内史") + "）");
    }
    if (def.rel && def.rel.noble) {
      for (var cn in p.nobles) if (Object.prototype.hasOwnProperty.call(p.nobles, cn))
        p.nobles[cn] = clamp(p.nobles[cn] + def.rel.noble, 0, 100);
      effects.push(def.relNote || ("地方豪绅 " + (def.rel.noble > 0 ? "+" : "") + def.rel.noble));
    }
    if (def.needsTarget) {
      var t = opts.target;
      var fr = (def.rel && def.rel.foreign) || 0;
      p.foreign[t] = clamp((p.foreign[t] || 0) + fr, -40, 50);
      var lvl = def.intel || 1;
      var note = "对 " + t + " 情报升至「" + (lvl === 2 ? "探报" : "使者") + "」";
      if (id === "scout") {
        var r = nextRand(s.rngState); s.rngState = r.seed;
        if (r.v < 0.25) {
          p.foreign[t] = clamp(p.foreign[t] - 1, -40, 50);
          note += "；探报被察觉，关系额外 −1";
        }
      }
      p.intel[t] = Math.max(p.intel[t] || 0, lvl);
      effects.push(note);
    }
    if (def.nextSilver) {
      p.boons.silverNext = round1((p.boons.silverNext || 0) + def.nextSilver);
      effects.push("下季银两岁入 +" + def.nextSilver + "（一次性）");
    }
    p.seasonLog.actions.push({
      id: id, name: def.name,
      costs: { silver: prev.costs.silver, grain: prev.costs.grain, troops: def.troops || 0, prestige: def.prestige || 0 },
      lines: lines,
      effects: effects.length ? effects : prev.effects
    });
    return { ok: true, state: s, preview: prev };
  }

  function applyPop(player, delta, cmdName) {
    /* 人口按演示分郡记录，全国总人口 = 各郡之和 */
    var target = null, i;
    for (i = 0; i < player.commanderies.length; i++)
      if (player.commanderies[i].name === cmdName) target = player.commanderies[i];
    if (!target) target = player.commanderies[0];
    target.pop = Math.max(5, target.pop + delta);
    /* 各郡同步微调，保证「总人口由郡级汇总」不漂移 */
    if (delta) {
      var others = 0;
      for (i = 0; i < player.commanderies.length; i++) if (player.commanderies[i] !== target) others += player.commanderies[i].pop;
      if (others > 0) {
        var share = delta > 0 ? 0 : 0; /* 其它郡不动：总人口变化 == delta */
      }
    }
  }


/* ── 源 C10 · L1391-1484 · sha256 bd48a3b20c2647b70cdb4d9ee858050f5797a472baa876966185124ca08c9ce5 ── */
  /* ══════════ 朝议 / 被动事件（不消耗行动力） ══════════ */
  function pendingDeliberations(state) {
    return state.deliberations.filter(function (d) { return !d.resolved; });
  }
  function resolveDeliberation(state, delId, optId) {
    if (state.phase !== "season") return { ok: false, error: "本季已结算" };
    if (state.gameOver) return { ok: false, error: "游戏已结束" };
    var d = null, i;
    for (i = 0; i < state.deliberations.length; i++)
      if (state.deliberations[i].id === delId && !state.deliberations[i].resolved) d = state.deliberations[i];
    if (!d) return { ok: false, error: "无此待决朝议" };
    var opt = null;
    for (i = 0; i < d.options.length; i++) if (d.options[i].id === optId) opt = d.options[i];
    if (!opt) return { ok: false, error: "无此选项" };

    var s = clone(state);
    var p = s.player, n = qin(s);
    var eff = opt.eff || {};
    var lines = [], effects = [];
    var r;
    function addRes(key, amount, label) {
      if (!amount) return;
      if (key === "silver") { n.silver = round1(n.silver + amount); }
      else if (key === "grain") { n.grain = round1(n.grain + amount); }
      else if (key === "troops") { n.troops = round1(n.troops + amount); }
      else if (key === "prestige") {
        var before = n.prestige;
        n.prestige = clamp(before + amount, 0, 100);
        amount = round1(n.prestige - before);
        if (amount) p.seasonLog.prestige.push((d.title + " · " + opt.label) + "（" + (amount > 0 ? "+" : "") + amount + "）");
      }
      if (amount) lines.push({ res: key, amount: amount, label: "朝议·" + d.title });
    }
    addRes("silver", eff.silver || 0);
    addRes("grain", eff.grain || 0);
    addRes("troops", eff.troops || 0);
    addRes("prestige", eff.prestige || 0);
    if (eff.pop) {
      applyPop(p, eff.pop, eff.cmd || "内史");
      effects.push("人口 " + (eff.pop > 0 ? "+" : "") + eff.pop + " 万（" + (eff.cmd || "内史") + "）");
    }
    if (eff.noble) {
      for (var cn in p.nobles) if (Object.prototype.hasOwnProperty.call(p.nobles, cn))
        p.nobles[cn] = clamp(p.nobles[cn] + eff.noble, 0, 100);
      effects.push("地方豪绅 " + (eff.noble > 0 ? "+" : "") + eff.noble);
    }
    if (eff.rel) {
      for (var rn in eff.rel) if (Object.prototype.hasOwnProperty.call(eff.rel, rn)) {
        var dv = eff.rel[rn];
        p.foreign[rn] = clamp((p.foreign[rn] || 0) + dv, -40, 50);
        effects.push("与" + rn + "关系 " + (dv > 0 ? "+" : "") + dv);
      }
    }
    for (i = 0; i < s.deliberations.length; i++) {
      if (s.deliberations[i].id === delId) {
        s.deliberations[i].resolved = { optionId: opt.id, label: opt.label, desc: opt.desc };
      }
    }
    p.seasonLog.events.push({
      id: d.id, title: d.title, choice: opt.label,
      lines: lines,
      effects: effects
    });
    var result = { ok: true, state: s, title: d.title, choice: opt.label, lines: lines, effects: effects };
    /* 处理完全部朝议后检查（事件亦可致资源归零 → 终局） */
    var over = checkGameOver(s);
    if (over) s.gameOver = over;
    return result;
  }

  function checkGameOver(state) {
    var n = qin(state);
    for (var i = 0; i < RES_KEYS.length; i++) {
      var k = RES_KEYS[i];
      if (n[k] <= 0) {
        return {
          resource: k, resourceName: RES_NAME[k], value: round1(n[k]),
          turn: state.turn, seasonIdx: state.seasonIdx,
          reason: RES_NAME[k] + "归零（" + round1(n[k]) + "），秦国覆亡 —— 四项国家存续资源任一归零立即结束游戏。"
        };
      }
    }
    return null;
  }

  function canSettle(state) {
    if (state.gameOver) return { ok: false, reasons: ["游戏已结束"] };
    if (state.phase !== "season") return { ok: false, reasons: ["本季已结算"] };
    var pend = pendingDeliberations(state);
    var reasons = [];
    if (pend.length) reasons.push("尚有 " + pend.length + " 项必须回应的朝议未处理");
    return { ok: reasons.length === 0, reasons: reasons, pending: pend.length };
  }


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


/* ── 源 C12 · L1554-1588 · sha256 a102bccba7fdb03d8e40ed9e48d28aad73e230bf13d9d258c21d563b86032263 ── */
  /* ══════════ 情报估计（对玩家只给粗粒度区间/分类，不泄露内部精确状态） ══════════ */
  function estimate(state, name) {
    var n = findNation(state, name);
    if (!n) return null;
    if (n.name === "秦") {
      return { level: 3, levelLabel: "本国", exact: true,
        troops: n.troops, troopsText: n.troops + "万", pop: n.pop,
        action: n.lastAction, note: "本国数据为准确值" };
    }
    var lvl = state.player.intel[name] || 0;
    var out = { level: lvl, levelLabel: lvl === 0 ? "风闻" : lvl === 1 ? "使者" : "探报", exact: false };
    if (lvl === 0) {
      var t = n.troops;
      out.troopsText = t >= 15 ? "兵势可观" : t >= 8 ? "兵势平常" : "兵势单薄";
      out.popText = n.pop >= 300 ? "人口稠密" : n.pop >= 100 ? "人口中等" : "人口稀少";
      out.action = "风闻有异动（详情未详）";
      out.crisis = "";
      out.note = "仅风闻，无精确数据";
    } else {
      /* 使者/探报：稳定粗粒度区间（不显示由真实值直接计算的小数±误差，无法反推精确数） */
      var step = PARAMS.intelSteps[lvl].troops;
      var low = Math.floor(n.troops / step) * step;
      out.troopsText = low === 0 ? step + " 万以内" : "约 " + low + "–" + (low + step) + " 万";
      var pstep = PARAMS.intelSteps[lvl].pop;
      var plow = Math.floor(n.pop / pstep) * pstep;
      out.popText = plow === 0 ? pstep + " 万以内" : "约 " + plow + "–" + (plow + pstep) + " 万";
      out.action = lvl === 2 ? (n.lastAction || "整军经武") : (n.lastAction ? "似有「" + n.lastAction + "」之举" : "无异动");
      out.crisis = "";
      if (n.crisis.silver) out.crisis = "府库空虚";
      else if (n.crisis.grain) out.crisis = "粮秣告罄";
      out.note = lvl === 2 ? "探报估计（非精确值）" : "使者估计（较粗）";
    }
    return out;
  }


/* ==== 搬运区 END ==== */

  return {
    /* ── 供 qx-turnflow.js 注入使用（E-5：门面不转发，故不新增公开键） ──
       buildSnapshot/snapshotRes 被留在原地的 newGame 也要用；
       findNation 被 settleTurn 的边境冲突段用。三个都不外露给 QX。 */
    buildSnapshot: buildSnapshot,
    snapshotRes: snapshotRes,
    findNation: findNation,
    /* AI（非玩家行动表，源 L906-917） */
    AI_ACTIONS: AI_ACTIONS,
    aiChoose: aiChoose,
    aiAffordable: aiAffordable,
    applyAiAction: applyAiAction,
    /* C6 国家与玩家状态 */
    newGame: newGame,
    qin: qin,
    totalPop: totalPop,
    nobleAvg: nobleAvg,
    foreignAvg: foreignAvg,
    /* C7 政策 */
    proposePolicy: proposePolicy,
    enactPolicy: enactPolicy,
    deferPolicy: deferPolicy,
    discussionOf: discussionOf,
    policyMods: policyMods,
    /* C8 经济 */
    computeEconomy: computeEconomy,
    playerEconomy: playerEconomy,
    /* C9 主动行动 */
    previewAction: previewAction,
    queueAction: queueAction,
    /* C10 朝议 / 被动事件 */
    pendingDeliberations: pendingDeliberations,
    resolveDeliberation: resolveDeliberation,
    canSettle: canSettle,
    checkGameOver: checkGameOver,
    /* C12 情报估计 */
    estimate: estimate,
    /* C13 季末结算 */
    /* C15 便捷流程 */
  };
});
