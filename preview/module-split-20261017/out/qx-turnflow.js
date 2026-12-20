/* 群雄 · 季度推进流程 qx-turnflow.js
 * ------------------------------------------------------------------
 * 从 qx-settle.js 逐字搬出「进行逻辑」：季末结算 / 季初推进 / 收支预览 /
 * 便捷流程 / 年号。C6-C12 的规则计算留在 qx-settle.js。
 *
 * 依赖方向（单向，无环）：
 *   QXPARAMS / QXUTIL / QXSAVE  ← 无状态常量与纯函数
 *   QXSETTLE                     ← 规则计算（canSettle / checkGameOver /
 *                                   qin / playerEconomy / policyMods /
 *                                   pendingDeliberations / newGame /
 *                                   buildSnapshot / snapshotRes）
 *   本模块**不写**任何外部状态，全部 clone(state) 后返回。
 *
 * 确定性：RNG 走 state.rngState，不使用 Math.random。
 * file:// 约束：无 fetch / import() / type=module / 构建。
 */
(function (root, factory) {
  "use strict";
  var api;
  if (typeof module === "object" && module && module.exports) {
    api = factory(
      require("./qx-params.js"),
      require("./qx-util.js"),
      require("./qx-save.js"),
      require("./qx-settle.js")
    );
    module.exports = api;
  } else {
    api = factory(root.QXPARAMS, root.QXUTIL, root.QXSAVE, root.QXSETTLE);
    /* 依赖不全时不挂 QXTURN，宁可不加载也不留半残 */
    if (api) root.QXTURN = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (P, U, V, S) {
  "use strict";
  if (!P || !U || !V || !S) {
    console.error("[qx-turnflow] 缺少依赖模块，已拒绝挂载 QXTURN");
    return null;
  }

  /* 依赖解包：只从形参取，不读 window / globalThis
     解包清单由 check-deps.js 的「turnflow 用到 ∩ qx-settle 导出」交叉核对得出，
     13 个成员一个不多一个不少（少一个即 ReferenceError）。 */
  var PARAMS = P.PARAMS, SEASONS = P.SEASONS, PLAYER_INDEX = P.PLAYER_INDEX;
  var clone = U.clone, round1 = U.round1, clamp = U.clamp, nextRand = U.nextRand;
  var saveTo = V.saveTo, loadFrom = V.loadFrom;
  var canSettle = S.canSettle, checkGameOver = S.checkGameOver, qin = S.qin,
      findNation = S.findNation, playerEconomy = S.playerEconomy, policyMods = S.policyMods,
      pendingDeliberations = S.pendingDeliberations, newGame = S.newGame,
      buildSnapshot = S.buildSnapshot, snapshotRes = S.snapshotRes,
      aiChoose = S.aiChoose, applyAiAction = S.applyAiAction,
      computeEconomy = S.computeEconomy, estimate = S.estimate;

  function settleTurn(state) {
    var gate = canSettle(state);
    if (!gate.ok) return { ok: false, error: gate.reasons.join("；"), reasons: gate.reasons, state: state };
    if (state.phase !== "season") return { ok: false, error: "本季已结算", state: state };

    var s = clone(state);
    var rndState = s.rngState;
    function rnd() { var o = nextRand(rndState); rndState = o.seed; return o.v; }

    var lines = { silver: [], grain: [], troops: [], prestige: [] };
    var chronicle = [], news = { court: [], border: [], palace: [] };
    var i, j;

    /* —— 1a) 阶段一：32 国按同一季初快照选择行动（只选不执行，保存选择，无先手顺序偏差） —— */
    var aiChoices = [];
    for (i = 0; i < s.nations.length; i++) {
      if (i === PLAYER_INDEX) { aiChoices.push(null); continue; }
      var snapN = s.snapshot.nations[i] || s.nations[i];
      aiChoices.push(aiChoose(snapN, s, rnd));
    }
    /* —— 1b) 阶段二：统一执行已保存的选择（执行期再验全成本，仍不可则退合法替代） —— */
    var nationActions = [];
    for (i = 0; i < s.nations.length; i++) {
      var n = s.nations[i];
      if (i === PLAYER_INDEX) {
        n.lastAction = "玩家已决（国政）";
        nationActions.push({ name: n.name, action: n.lastAction, player: true });
        continue;
      }
      var label = applyAiAction(n, aiChoices[i]);
      nationActions.push({ name: n.name, action: label, neutral: n.neutral });
    }

    /* —— 2) 边境冲突演示（抽象持续事件，不涉地图疆界） —— */
    for (i = 0; i < s.conflicts.length; i++) {
      var cf = s.conflicts[i];
      if (!cf.active) continue;
      var loss = round1(PARAMS.conflictTroopLoss * cf.intensity);
      var cost = round1(PARAMS.conflictSilverLoss * cf.intensity);
      var sides = cf.sides.slice();
      for (j = 0; j < sides.length; j++) {
        var nm = sides[j];
        if (nm === "秦") {
          var q = qin(s);
          q.troops = round1(q.troops - loss);
          q.silver = round1(q.silver - cost);
          lines.troops.push({ res: "troops", amount: -loss, label: "边境冲突演示 · " + cf.name });
          lines.silver.push({ res: "silver", amount: -cost, label: "边境冲突演示 · " + cf.name });
        } else {
          var nn = findNation(s, nm);
          if (!nn) continue;
          nn.troops = round1(Math.max(0, nn.troops - loss));
          nn.silver = round1(Math.max(0, nn.silver - cost));
          if (nn.silver <= 0) nn.crisis.silver = true;
        }
      }
      var win = rnd() < 0.5 ? 0 : 1;
      var winner = sides[win], loser = sides[1 - win];
      var wNation = winner === "秦" ? qin(s) : findNation(s, winner);
      var lNation = loser === "秦" ? qin(s) : findNation(s, loser);
      if (wNation) {
        var wb = wNation.prestige;
        wNation.prestige = clamp(wNation.prestige + 2, 0, 100);
        if (winner === "秦" && wNation.prestige !== wb) {
          lines.prestige.push({ res: "prestige", amount: round1(wNation.prestige - wb), label: "边境冲突演示 · 占上风" });
          s.player.seasonLog.prestige.push("边境冲突演示：" + cf.name + " 占上风（+" + (wNation.prestige - wb) + "）");
        }
      }
      if (lNation) lNation.prestige = clamp(lNation.prestige - 1, 0, 100);
      var vr = rnd();
      if (vr < 0.22) cf.intensity = Math.min(3, cf.intensity + 1);
      else if (vr > 0.8) cf.intensity = Math.max(1, cf.intensity - 1);
      /* 公开战况：涉秦冲突给确切损耗；他国冲突只给公开结果（风闻级），不泄精确演示损耗 */
      var inQin = cf.sides.indexOf("秦") >= 0;
      var entry = inQin
        ? "边境冲突演示：" + cf.name + "——" + winner + "似占上风，双方互有折损（" +
          winner + "折兵 " + loss + "、费银 " + cost + "）。此为抽象演示事件，不涉及地图疆界变动。"
        : "边境冲突演示：" + cf.name + "——据风闻，" + winner + "似占上风，双方互有折损（具体未详）。此为抽象演示事件，不涉及地图疆界变动。";
      chronicle.push(entry);
      if (inQin) news.border.push(entry);
    }

    /* —— 3) 经济：秦 + 31 国统一入库/消耗 —— */
    var eco = playerEconomy(s, s.seasonIdx);
    var q = qin(s);
    var silverIncomeLines = [], grainIncomeLines = [];
    var silverBase = PARAMS.income.silverFlat + eco.popWan * PARAMS.income.silverPerPop;
    silverIncomeLines.push({ res: "silver", amount: round1(silverBase), label: "税赋岁入（基数＋人口）" });
    var silverPolicyPart = round1(eco.silverIncome - round1(silverBase));
    if (silverPolicyPart) silverIncomeLines.push({ res: "silver", amount: silverPolicyPart, label: "政策影响" });
    if (s.player.boons.silverNext) {
      silverIncomeLines.push({ res: "silver", amount: s.player.boons.silverNext, label: "通商使团（一次性）" });
      s.player.boons.silverNext = 0;
    }
    var grainBase = PARAMS.income.grainFlat + eco.popWan * PARAMS.income.grainPerPop;
    var grainSeasonPart = round1(grainBase * PARAMS.seasonGrainMul[s.seasonIdx] - grainBase);
    grainIncomeLines.push({ res: "grain", amount: round1(grainBase), label: "田赋入库（基数＋人口）" });
    if (grainSeasonPart) grainIncomeLines.push({ res: "grain", amount: grainSeasonPart, label: "季节倍率（" + SEASONS[s.seasonIdx] + " ×" + PARAMS.seasonGrainMul[s.seasonIdx] + "）" });
    var grainPolicyPart = round1(eco.grainIncome - grainBase - grainSeasonPart - round1(grainBase * PARAMS.seasonGrainMul[s.seasonIdx] * (eco.nobleMul - 1)));
    var noblePart = round1(grainBase * PARAMS.seasonGrainMul[s.seasonIdx] * (eco.nobleMul - 1));
    if (noblePart) grainIncomeLines.push({ res: "grain", amount: noblePart, label: "地方豪绅关系影响" });
    if (grainPolicyPart) grainIncomeLines.push({ res: "grain", amount: grainPolicyPart, label: "政策影响" });
    var grainIncomeSum = round1(grainBase + grainSeasonPart + noblePart + grainPolicyPart);

    var silverUpkeepTroop = round1(q.troops * PARAMS.upkeep.silverPerTroop);
    var silverUpkeepOffice = round1(eco.popWan * PARAMS.upkeep.silverPerPop + policyMods(s.player).upkeepSilverExtra);
    var grainUpkeepTroop = round1(q.troops * PARAMS.upkeep.grainPerTroop);
    var grainUpkeepOffice = round1(eco.popWan * PARAMS.upkeep.grainPerPop);

    /* 行动与朝议后果（本季早先已入账，此处并入季报口径） */
    for (i = 0; i < s.player.seasonLog.actions.length; i++) {
      var al = s.player.seasonLog.actions[i].lines || [];
      for (j = 0; j < al.length; j++) lines[al[j].res].push(al[j]);
    }
    for (i = 0; i < s.player.seasonLog.events.length; i++) {
      var el = s.player.seasonLog.events[i].lines || [];
      for (j = 0; j < el.length; j++) lines[el[j].res].push(el[j]);
    }

    var opening = clone(s.player.openRes);
    /* 先把本季经济入账 */
    var silverIncomeTotal = 0, grainIncomeTotal = 0;
    for (i = 0; i < silverIncomeLines.length; i++) silverIncomeTotal = round1(silverIncomeTotal + silverIncomeLines[i].amount);
    for (i = 0; i < grainIncomeLines.length; i++) grainIncomeTotal = round1(grainIncomeTotal + grainIncomeLines[i].amount);
    q.silver = round1(q.silver + silverIncomeTotal);
    q.grain = round1(q.grain + grainIncomeTotal);
    for (i = 0; i < silverIncomeLines.length; i++) lines.silver.push(silverIncomeLines[i]);
    for (i = 0; i < grainIncomeLines.length; i++) lines.grain.push(grainIncomeLines[i]);
    lines.silver.push({ res: "silver", amount: -silverUpkeepTroop, label: "常备军饷（" + q.troops + "万）" });
    lines.silver.push({ res: "silver", amount: -silverUpkeepOffice, label: "官府用度" });
    lines.grain.push({ res: "grain", amount: -grainUpkeepTroop, label: "常备军粮（" + q.troops + "万）" });
    lines.grain.push({ res: "grain", amount: -grainUpkeepOffice, label: "官府仓廪" });
    q.silver = round1(q.silver - silverUpkeepTroop - silverUpkeepOffice);
    q.grain = round1(q.grain - grainUpkeepTroop - grainUpkeepOffice);

    for (i = 0; i < s.nations.length; i++) {
      if (i === PLAYER_INDEX) continue;
      var m = s.nations[i];
      var ne = computeEconomy({ popWan: m.pop, troops: m.troops, seasonIdx: s.seasonIdx, mods: null });
      var ns = round1(m.silver + ne.silverNet);
      var ng = round1(m.grain + ne.grainNet);
      if (ns <= 0) { m.silver = 0; m.crisis.silver = true; } else m.silver = ns;
      if (ng <= 0) { m.grain = 0; m.crisis.grain = true; } else m.grain = ng;
      if (m.troops <= 0) m.crisis.disarmed = true;
    }

    /* —— 4) 天下纪事（按情报层级给估计，不泄精确状态） —— */
    var candidates = [];
    for (i = 0; i < s.nations.length; i++) {
      if (i === PLAYER_INDEX) continue;
      var cand = s.nations[i];
      var lvl = s.player.intel[cand.name] || 0;
      if (lvl >= 1 || cand.crisis.silver || cand.crisis.grain || cand.lastAction === "增戍边地" || cand.lastAction === "扩军")
        candidates.push({ n: cand, lvl: lvl });
    }
    candidates.sort(function (a, b) { return b.lvl - a.lvl || a.n.name.localeCompare(b.n.name); });
    var chosen = candidates.slice(0, 3);
    var rest = candidates.slice(3);
    while (chosen.length < 5 && rest.length) {
      chosen.push(rest.splice(Math.floor(rnd() * rest.length), 1)[0]);
    }
    for (i = 0; i < chosen.length; i++) {
      var cn = chosen[i].n, cl = chosen[i].lvl;
      var est = estimate({ nations: s.nations, player: s.player }, cn.name);
      var txt;
      if (cl === 0) txt = "据风闻，" + cn.name + "似有异动，" + est.troopsText + "（详情未详，不列行动标签）。";
      else txt = "据" + (cl === 2 ? "探报" : "使者") + "，" + cn.name + "上季「" + cn.lastAction + "」，" + est.troopsText +
        (est.crisis ? "；" + est.crisis : "") + "（估计值）。";
      chronicle.push(txt);
      if (cl === 0) news.palace.push(txt);
      else news.court.push(txt);
    }
    if (!chronicle.length) chronicle.push("天下无大事故，各国按季耕战如常。");

    /* —— 5) 终局判定（四项任一 ≤0） —— */
    var over = checkGameOver(s);
    if (over) s.gameOver = over;

    /* —— 6) 生成新朝议 → 进入下一季开头（结算途中不弹出） —— */
    var pool = PARAMS.events.slice();
    var used = {}, recent = state.deliberations.slice(-3);
    for (i = 0; i < recent.length; i++) used[recent[i].id] = true;
    var fresh = pool.filter(function (e) { return !used[e.id]; });
    if (!fresh.length) fresh = pool;
    var ev1 = fresh[Math.floor(rnd() * fresh.length) % fresh.length];
    fresh = fresh.filter(function (e) { return e.id !== ev1.id; });
    var generated = [makeDeliberation(ev1, s.turn + 1)];
    if (rnd() < 0.35 && fresh.length) {
      var ev2 = fresh[Math.floor(rnd() * fresh.length) % fresh.length];
      generated.push(makeDeliberation(ev2, s.turn + 1));
    }
    if (!pendingDeliberations({ deliberations: generated }).length)
      generated.push(makeDeliberation(PARAMS.events[PARAMS.events.length - 1], s.turn + 1));
    for (i = 0; i < generated.length; i++) s.deliberations.push(generated[i]);

    /* —— 7) 组装季报 —— */
    var closing = snapshotRes(s);
    var report = {
      turn: s.turn,
      season: SEASONS[s.seasonIdx],
      yearLabel: yearLabel(s.yearIdx),
      label: "第" + s.turn + "季 · " + yearLabel(s.yearIdx) + " " + SEASONS[s.seasonIdx],
      opening: opening,
      closing: closing,
      lines: lines,
      eco: eco,
      upkeep: {
        silverUpkeepTroop: silverUpkeepTroop, silverUpkeepOffice: silverUpkeepOffice,
        grainUpkeepTroop: grainUpkeepTroop, grainUpkeepOffice: grainUpkeepOffice
      },
      actions: clone(s.player.seasonLog.actions),
      events: clone(s.player.seasonLog.events),
      prestigeLog: clone(s.player.seasonLog.prestige),
      nationActions: nationActions,
      chronicle: chronicle,
      news: news,
      risks: risksOf(s, eco),
      policies: {
        active: clone(s.player.activePolicies),
        pending: clone(s.player.pendingPolicies)
      },
      conflicts: clone(s.conflicts),
      apSpent: PARAMS.apPerSeason - s.player.ap,
      gameOver: s.gameOver ? clone(s.gameOver) : null
    };
    s.report = report;
    s.phase = "report";
    s.stats.seasonsSettled += 1;
    s.rngState = rndState;
    return { ok: true, state: s, report: report };
  }

  function makeDeliberation(ev, season) {
    return {
      id: ev.id + "-" + season, baseId: ev.id, kind: "event",
      title: ev.title, text: ev.text, season: season,
      options: clone(ev.options), resolved: null
    };
  }

  function risksOf(state, eco) {
    var risks = [];
    var n = qin(state);
    if (n.grain <= eco.grainUpkeep * 1.6) risks.push("粮仓偏低：可支不足一季半，冬季入库仅 ×0.6");
    if (n.silver <= 30) risks.push("银两偏低：军饷与官府用度吃紧");
    for (var i = 0; i < state.conflicts.length; i++) {
      var c = state.conflicts[i];
      if (c.active && c.sides.indexOf("秦") >= 0)
        risks.push("边境冲突演示持续：" + c.name + "（每季折兵 " + round1(PARAMS.conflictTroopLoss * c.intensity) + " 万、耗银 " + round1(PARAMS.conflictSilverLoss * c.intensity) + " 万两）");
    }
    var minRel = null, minV = 99;
    for (var k in state.player.foreign) if (Object.prototype.hasOwnProperty.call(state.player.foreign, k)) {
      if (state.player.foreign[k] < minV) { minV = state.player.foreign[k]; minRel = k; }
    }
    if (minRel && minV <= -15) risks.push("与" + minRel + "关系紧张（" + minV + "），边境易生事端");
    for (var j = 0; j < state.player.pendingPolicies.length; j++)
      if (state.player.pendingPolicies[j].oppRatio > 0)
        risks.push("新政「" + state.player.pendingPolicies[j].name + "」有反对声：成本上升、效果打折");
    if (state.player.ap <= 0) risks.push("行动力已耗尽：本季不能再主动行动（不结束游戏）");
    return risks;
  }

  function yearLabel(y) {
    var cn = ["元", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
    return "孝公" + (cn[y] || (y + 1)) + "年";
  }

  function enterNextSeason(state) {
    if (state.gameOver) return clone(state);
    if (state.phase !== "report") return clone(state);
    var s = clone(state);
    s.turn += 1;
    s.seasonIdx = (s.seasonIdx + 1) % 4;
    if (s.seasonIdx === 0) s.yearIdx += 1;
    s.player.ap = PARAMS.apPerSeason;
    /* 已确认推行的政策：下一季开始生效 */
    for (var i = 0; i < s.player.pendingPolicies.length; i++) {
      s.player.activePolicies.push({
        id: s.player.pendingPolicies[i].id,
        name: s.player.pendingPolicies[i].name,
        oppRatio: s.player.pendingPolicies[i].oppRatio,
        discount: s.player.pendingPolicies[i].discount,
        extraUpkeep: s.player.pendingPolicies[i].extraUpkeep,
        effectText: s.player.pendingPolicies[i].effectText,
        sinceTurn: s.turn
      });
    }
    s.player.pendingPolicies = [];
    s.player.pendingPolicyDiscussion = null;
    s.player.seasonLog = { actions: [], events: [], prestige: [] };
    s.player.openRes = snapshotRes(s);
    s.phase = "season";
    s.snapshot = buildSnapshot(s);
    /* 保证本季至少一项必须回应的朝议 */
    if (!pendingDeliberations(s).length) {
      var ev = PARAMS.events[PARAMS.events.length - 1];
      s.deliberations.push(makeDeliberation(ev, s.turn));
    }
    return s;
  }

  function previewEconomy(state) {
    var eco = playerEconomy(state, state.seasonIdx);
    var n = qin(state);
    var silverUpkeepTotal = round1(eco.silverUpkeep);
    var grainUpkeepTotal = round1(eco.grainUpkeep);
    var silverAfter = round1(n.silver + eco.silverIncome - silverUpkeepTotal);
    var grainAfter = round1(n.grain + eco.grainIncome - grainUpkeepTotal);
    return {
      season: SEASONS[state.seasonIdx],
      seasonGrainMul: PARAMS.seasonGrainMul[state.seasonIdx],
      silverIncome: eco.silverIncome, silverUpkeep: silverUpkeepTotal,
      grainIncome: eco.grainIncome, grainUpkeep: grainUpkeepTotal,
      silverNet: round1(eco.silverIncome - silverUpkeepTotal),
      grainNet: round1(eco.grainIncome - grainUpkeepTotal),
      silverAfter: silverAfter, grainAfter: grainAfter,
      note: "预览不含本季已下达行动的支出与朝议/冲突影响（演示数值，尚未定稿）"
    };
  }

  var flow = {
    newGame: function (storage, opts) {
      var g = newGame(opts);
      if (storage) saveTo(storage, g, "auto");
      return g;
    },
    saveManual: function (storage, state) { return saveTo(storage, state, "manual"); },
    loadManual: function (storage) { return loadFrom(storage, "manual"); },
    loadAuto: function (storage) { return loadFrom(storage, "auto"); },
    /* 结算 → 若未终局则进入下一季并写季初自动档（失败结算不覆盖该档） */
    advance: function (storage, state) {
      var r = settleTurn(state);
      if (!r.ok) return r;
      if (r.state.gameOver) return { ok: true, state: r.state, report: r.report, gameOver: r.state.gameOver };
      var s = enterNextSeason(r.state);
      if (storage) saveTo(storage, s, "auto");
      return { ok: true, state: s, report: r.report, gameOver: null };
    }
  };

  return {
    settleTurn: settleTurn,
    enterNextSeason: enterNextSeason,
    previewEconomy: previewEconomy,
    flow: flow,
    yearLabel: yearLabel
  };
});
