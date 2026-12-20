/* 自动化测试：node tests/test-qx-core.js
   覆盖 16 项必测（三季连跑/秋冬产粮差/朝议阻止结算/政策延迟生效/
   0 资源拦截/确定性/存读档/32 国统一结算/秦归零终局/
   政策重复推进拒绝/外国关系不进钱粮/自动档读取恢复/
   AI 付全成本/两阶段快照选择/情报估计粗粒度不泄精度/玩家可见文本有限情报） */
"use strict";
var QX = require("../qunxiong-main-ui.design/assets/qx-core.js");

var failures = 0, passed = 0;
function ok(cond, name, detail) {
  if (cond) { passed++; console.log("  PASS  " + name); }
  else { failures++; console.log("  FAIL  " + name + (detail ? "  → " + detail : "")); }
}
function section(t) { console.log("\n== " + t + " =="); }
function firstDiff(a, b) {
  var n = Math.min(a.length, b.length);
  for (var i = 0; i < n; i++) if (a[i] !== b[i])
    return "offset " + i + ": ..." + a.slice(Math.max(0, i - 60), i + 80) + "... || ..." + b.slice(Math.max(0, i - 60), i + 80) + "...";
  return "length " + a.length + " vs " + b.length;
}
function memStorage() {
  var m = {};
  return {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; },
    setItem: function (k, v) { m[k] = String(v); },
    removeItem: function (k) { delete m[k]; },
    _dump: function () { return m; }
  };
}

/* —— 公共夹具：推进一季（处理全部朝议 + 一个可选行动） —— */
function resolveAll(g) {
  var guard = 0;
  while (QX.pendingDeliberations(g.state).length && guard++ < 20) {
    var d = QX.pendingDeliberations(g.state)[0];
    var r = QX.resolveDeliberation(g.state, d.id, d.options[0].id);
    if (!r.ok) throw new Error("resolve failed: " + r.error);
    g.state = r.state;
  }
}
function settleAndNext(g) {
  var r = QX.flow.advance(g.storage, g.state);
  if (!r.ok) throw new Error("advance failed: " + r.error);
  g.state = r.state;
  g.reports.push(r.report);
  return r;
}

section("测试1 · 三季连跑（真实闭环 ≥3 季）");
(function () {
  var st = memStorage();
  var g = { storage: st, state: QX.flow.newGame(st, {}), reports: [] };
  for (var i = 0; i < 3; i++) {
    resolveAll(g);
    var p = QX.previewAction(g.state, "recruit", {});
    if (p.ok) { var q = QX.queueAction(g.state, "recruit", {}); if (q.ok) g.state = q.state; }
    var r = settleAndNext(g);
    if (r.gameOver) break;
  }
  ok(g.reports.length === 3, "连续结算 3 个完整季", "实际 " + g.reports.length);
  ok(g.state.turn === 4, "第 4 季已开始", "turn=" + g.state.turn);
  ok(g.state.phase === "season", "回到可行动阶段", g.state.phase);
  ok(g.state.rngState !== 20260926, "随机状态已推进");
})();

section("测试2 · 春夏秋冬产粮差异（秋高冬低，非「只有秋季收粮」）");
(function () {
  var a = QX.computeEconomy({ popWan: 480, troops: 24, seasonIdx: 0, mods: null });
  var b = QX.computeEconomy({ popWan: 480, troops: 24, seasonIdx: 2, mods: null });
  var c = QX.computeEconomy({ popWan: 480, troops: 24, seasonIdx: 3, mods: null });
  var d = QX.computeEconomy({ popWan: 480, troops: 24, seasonIdx: 1, mods: null });
  ok(b.grainIncome > a.grainIncome, "秋(×1.5)粮产 > 春(×1.0)", b.grainIncome + " vs " + a.grainIncome);
  ok(c.grainIncome < a.grainIncome, "冬(×0.6)粮产 < 春(×1.0)", c.grainIncome + " vs " + a.grainIncome);
  ok(Math.abs(a.grainIncome - d.grainIncome) < 1e-9, "春=夏");
  ok(a.grainIncome > 0 && c.grainIncome > 0, "冬季仍有产出（不做「只有秋收」）");
  ok(a.silverIncome === QX.computeEconomy({ popWan: 480, troops: 24, seasonIdx: 2, mods: null }).silverIncome,
    "银两岁入不随季节变");
})();

section("测试3 · 朝议未处理阻止季末结算");
(function () {
  var st = memStorage();
  var g = { storage: st, state: QX.flow.newGame(st, {}), reports: [] };
  var gate = QX.canSettle(g.state);
  ok(!gate.ok && gate.pending >= 2, "开局即有待决朝议", JSON.stringify(gate.reasons));
  var r = QX.settleTurn(g.state);
  ok(!r.ok, "直接结算被拒绝");
  ok(/朝议/.test(r.error || ""), "拒绝原因指向朝议", r.error);
  resolveAll(g);
  var gate2 = QX.canSettle(g.state);
  ok(gate2.ok, "全部处理后允许结算");
  ok(QX.pendingDeliberations(g.state).length === 0, "结算前无待决朝议");
})();

section("测试4 · 政策下一季开始生效");
(function () {
  var st = memStorage();
  var g = { storage: st, state: QX.flow.newGame(st, {}), reports: [] };
  resolveAll(g);
  var modsBefore = QX.policyMods(g.state.player);
  ok(modsBefore.grainMul === 1, "提出前无生效政策", "grainMul=" + modsBefore.grainMul);

  var pr = QX.proposePolicy(g.state, "gengzhan");
  ok(pr.ok, "可提出「奖励耕战」", pr.error);
  g.state = pr.state;
  ok(QX.policyMods(g.state.player).grainMul === 1, "提出当季尚未生效（只扣行动力）");

  var er = QX.enactPolicy(g.state, "gengzhan");
  ok(er.ok, "可推进「奖励耕战」", er.error);
  g.state = er.state;
  ok(g.state.player.pendingPolicies.length === 1, "进入待生效队列");
  ok(QX.policyMods(g.state.player).grainMul === 1, "当季仍未生效");

  var ecoThis = QX.previewEconomy(g.state);
  settleAndNext(g);
  ok(g.state.player.activePolicies.length === 1, "下一季已生效", "active=" + g.state.player.activePolicies.length);
  var modsAfter = QX.policyMods(g.state.player);
  ok(modsAfter.grainMul > 1.05, "生效后粮产加成", "grainMul=" + modsAfter.grainMul);
  var ecoNext = QX.previewEconomy(g.state);
  ok(ecoNext.grainIncome > ecoThis.grainIncome, "生效季粮产更高（同倍率下）",
    ecoNext.grainIncome + " vs " + ecoThis.grainIncome);
})();

section("测试5 · 资源不足的主动行动被拦截");
(function () {
  var st = memStorage();
  var g = { storage: st, state: QX.flow.newGame(st, {}), reports: [] };
  resolveAll(g);
  /* (a) 把银两压到低于募兵成本 */
  QX.qin(g.state).silver = 5;
  var p1 = QX.previewAction(g.state, "recruit", {});
  ok(!p1.ok, "银两 5 < 招募成本 → 拦截", JSON.stringify(p1.blockers));
  var q1 = QX.queueAction(g.state, "recruit", {});
  ok(!q1.ok, "queueAction 同样拒绝");
  ok(QX.qin(g.state).silver === 5, "状态未被改动");
  /* (b) 粮仓低于赈济成本 → 拦截（不得把生存资源付到 ≤0） */
  QX.qin(g.state).silver = 480;
  QX.qin(g.state).grain = 12;             /* 赈济耗粮 15 */
  var p2 = QX.previewAction(g.state, "relief", {});
  ok(!p2.ok && p2.blockers.some(function (b) { return /粮仓/.test(b); }), "执行后粮仓将 ≤0 → 拦截", JSON.stringify(p2.blockers));
  ok(QX.qin(g.state).grain === 12, "预览不改状态");
  /* (c) 正常情况下可执行，且扣资源与行动力 */
  QX.qin(g.state).grain = 400;
  QX.qin(g.state).prestige = 60;
  var apBefore = g.state.player.ap;
  var q3 = QX.queueAction(g.state, "relief", {});
  ok(q3.ok, "正常执行", q3.error);
  g.state = q3.state;
  ok(g.state.player.ap === apBefore - 1, "行动力 −1", g.state.player.ap);
  ok(QX.qin(g.state).grain < 400, "粮仓已扣减");
  /* (d) 行动力耗尽 → 拦截行动但不结束游戏 */
  g.state.player.ap = 0;
  var p4 = QX.previewAction(g.state, "trade", {});
  ok(!p4.ok, "行动力 0 → 拦截行动");
  ok(!g.state.gameOver, "行动力耗尽不导致游戏结束");
})();

section("测试6 · 同档同决策确定性（存档回放一致）");
(function () {
  function script(seed) {
    var st = memStorage();
    var g = { storage: st, state: QX.flow.newGame(st, { seed: seed }), reports: [] };
    resolveAll(g);
    var q = QX.queueAction(g.state, "trade", {});
    if (q.ok) g.state = q.state;
    settleAndNext(g);
    resolveAll(g);
    var q2 = QX.queueAction(g.state, "relief", {});
    if (q2.ok) g.state = q2.state;
    settleAndNext(g);
    resolveAll(g);
    settleAndNext(g);
    return g.state;
  }
  var s1 = script(424242);
  var s2 = script(424242);
  var j1 = JSON.stringify(s1), j2 = JSON.stringify(s2);
  ok(j1 === j2, "同 seed 同决策两次运行状态完全一致",
    j1 === j2 ? "" : firstDiff(j1, j2));
  var s3 = script(999);
  ok(JSON.stringify(s1) !== JSON.stringify(s3), "不同 seed 结果不同（随机源生效）");
  ok(s1.nations.length === 32 && s1.nations[16].name === "秦", "32 国且秦为 rid 17");
})();

section("测试7 · 手动存档 / 季初自动存档 读取");
(function () {
  var st = memStorage();
  var g = { storage: st, state: QX.flow.newGame(st, {}), reports: [] };
  resolveAll(g);
  QX.flow.saveManual(st, g.state);
  ok(QX.hasSave(st, "manual"), "手动档已写入");
  var loaded = QX.flow.loadManual(st);
  ok(JSON.stringify(loaded) === JSON.stringify(g.state), "手动档读回一致");

  /* 走两季，验证季初自动档 */
  settleAndNext(g);
  var auto1 = QX.flow.loadAuto(st);
  ok(auto1 && auto1.turn === 2, "第 1 季结算后的自动档在第 2 季初", auto1 && ("turn=" + auto1.turn));
  resolveAll(g);
  settleAndNext(g);
  var auto2 = QX.flow.loadAuto(st);
  ok(auto2 && auto2.turn === 3, "季初自动档随季推进更新", auto2 && ("turn=" + auto2.turn));
  /* 读档后继续可玩且确定 */
  var g2 = { storage: st, state: auto2, reports: [] };
  resolveAll(g2);
  ok(QX.canSettle(g2.state).ok, "读档后可继续下一季");
  /* 失败结算不得覆盖季初自动档 */
  var before = JSON.stringify(QX.flow.loadAuto(st));
  var pend = QX.pendingDeliberations(g2.state);
  if (pend.length) {
    var bad = QX.settleTurn(g2.state);
    ok(!bad.ok, "未处理朝议时结算失败");
    ok(JSON.stringify(QX.flow.loadAuto(st)) === before, "失败结算未覆盖季初自动档");
  }
  /* 非法存档被拒绝 */
  var threw = false;
  try { QX.deserialize('{"app":"x","state":{}}'); } catch (e) { threw = true; }
  ok(threw, "非法存档抛错");
})();

section("测试8 · 32 国从同一快照统一结算");
(function () {
  var st = memStorage();
  var g = { storage: st, state: QX.flow.newGame(st, {}), reports: [] };
  resolveAll(g);
  var snapT = g.state.snapshot.nations.map(function (n) { return n.troops; }).join(",");
  var r = QX.settleTurn(g.state);
  ok(r.ok, "结算成功", r.error);
  var acts = r.report.nationActions;
  ok(acts.length === 32, "32 国均产生本季行动", acts.length);
  ok(acts.filter(function (a) { return a.player; }).length === 1, "含 1 个玩家行动");
  ok(acts.filter(function (a) { return a.neutral; }).length >= 1, "中立邦在列");
  var nonEmpty = acts.filter(function (a) { return a.action && a.action.length; });
  ok(nonEmpty.length === 32, "每国都有行动标签");
  ok(r.report.chronicle.length >= 1, "生成天下纪事");
  ok(g.state.snapshot.nations.map(function (n) { return n.troops; }).join(",") === snapT,
    "AI 结算使用季初快照（快照本身未被改写）");
  /* AI 不能凭空扩军：结算是产出-消耗，检查各国银两被记账 */
  var aiWithSilver = r.state.nations.filter(function (n, i) { return i !== 16 && typeof n.silver === "number"; });
  ok(aiWithSilver.length === 31, "31 个他国均完成资源记账");
  /* 秦玩家也收到统一结算的经济 */
  ok(r.report.eco && typeof r.report.eco.silverIncome === "number", "玩家经济进入同一结算");
  ok(r.report.lines.silver.length > 0 && r.report.lines.grain.length > 0, "银/粮收支明细齐备");
})();

section("测试9 · 秦任一生存资源归零 → 立即终局");
(function () {
  var res = ["silver", "grain", "troops", "prestige"];
  for (var i = 0; i < res.length; i++) {
    var st = memStorage();
    var g = { storage: st, state: QX.flow.newGame(st, {}), reports: [] };
    resolveAll(g);
    var key = res[i];
    QX.qin(g.state)[key] = key === "prestige" ? 0 : -1;   /* 铁律：≤0 即终局 */
    /* 用朝议选项触发归零（秦河决不治扣人口，不扣这四项；改用结算经济拖到 ≤0 不稳），
       直接调用 checkGameOver 验证判定，再验真实结算路径 */
    var direct = QX.checkGameOver(g.state);
    ok(direct && direct.resource === key, key + " ≤0 被判定终局", direct && direct.resource);
    ok(direct && /归零/.test(direct.reason), key + " 终局文案含「归零」");
  }
  /* 真实路径：粮仓打到极低，冬季结算（×0.6 + 军粮）后应 ≤0 → gameOver */
  var st2 = memStorage();
  var g2 = { storage: st2, state: QX.flow.newGame(st2, {}), reports: [] };
  resolveAll(g2);
  var turned = false;
  for (var t = 0; t < 4 && g2.state.seasonIdx !== 3; t++) {
    resolveAll(g2);
    settleAndNext(g2);
    if (g2.state.gameOver) { turned = true; break; }
  }
  if (g2.state.seasonIdx === 3 && !g2.state.gameOver) {
    resolveAll(g2);
    QX.qin(g2.state).grain = 3;         /* 军粮 + 官府用度必 > 3 */
    QX.qin(g2.state).troops = 60;       /* 抬高消耗 */
    var r = QX.settleTurn(g2.state);
    ok(r.ok, "冬季结算执行");
    ok(r.state.gameOver && r.state.gameOver.resource === "grain", "冬季结算后粮仓归零 → 终局",
      r.state.gameOver && r.state.gameOver.resource);
    ok(r.report.gameOver, "季报携带终局信息");
    turned = true;
  }
  ok(turned, "真实结算路径终局可达");
  /* 终局后不可再结算 */
  if (g2.state.gameOver) {
    ok(!QX.canSettle(g2.state).ok, "终局后拒绝再结算");
    ok(QX.flow.advance(st2, g2.state).gameOver != null, "advance 返回终局");
  }
})();

section("测试10 · 政策重复推进被拒绝（状态不变、不重复生效）");
(function () {
  var st = memStorage();
  var g = { storage: st, state: QX.flow.newGame(st, {}), reports: [] };
  resolveAll(g);
  var pr = QX.proposePolicy(g.state, "gengzhan");
  ok(pr.ok, "提出「奖励耕战」", pr.error);
  var e1 = QX.enactPolicy(pr.state, "gengzhan");
  ok(e1.ok, "首次推进成功", e1.error);
  ok(e1.state.player.pendingPolicies.length === 1, "进入待生效队列 1 条");
  var silverAfterFirst = QX.qin(e1.state).silver;
  var snap = JSON.stringify(e1.state);
  var e2 = QX.enactPolicy(e1.state, "gengzhan");
  ok(!e2.ok, "重复推进被拒绝", e2.ok ? "居然成功" : e2.error);
  ok(/不可重复推进|已确认推行/.test(e2.error || ""), "拒绝原因明确指出已推行", e2.error);
  ok(JSON.stringify(e1.state) === snap, "拒绝后状态完全不变");
  ok(QX.qin(e1.state).silver === silverAfterFirst, "银两只扣一次（不重复扣 39 万两）",
    silverAfterFirst + " → " + QX.qin(e1.state).silver);
  ok(e1.state.player.pendingPolicies.length === 1, "待生效队列仍 1 条（无同 id 重复）");
  /* 其它政策同样被拒 */
  var pr2 = QX.proposePolicy(e1.state, "jungong");
  ok(pr2.ok, "可提出第二项政策「军功爵」", pr2.error);
  var e3 = QX.enactPolicy(pr2.state, "jungong");
  ok(e3.ok, "「军功爵」首次推进成功", e3.error);
  var snap3 = JSON.stringify(e3.state);
  var e4 = QX.enactPolicy(e3.state, "jungong");
  ok(!e4.ok, "「军功爵」重复推进同样被拒绝", e4.error);
  ok(JSON.stringify(e3.state) === snap3, "拒绝后状态完全不变（军功爵）");
  g.state = e3.state;
  resolveAll(g);
  settleAndNext(g);
  var gz = g.state.player.activePolicies.filter(function (p) { return p.id === "gengzhan"; });
  var jg = g.state.player.activePolicies.filter(function (p) { return p.id === "jungong"; });
  ok(gz.length === 1 && jg.length === 1, "下一季各生效 1 次（无重复生效）",
    "gengzhan=" + gz.length + " jungong=" + jg.length);
  ok(g.state.player.pendingPolicies.length === 0, "待生效队列已清空");
})();

section("测试11 · 外国关系不进钱粮公式（只影响相关事务）");
(function () {
  var st = memStorage();
  var g = { storage: st, state: QX.flow.newGame(st, {}), reports: [] };
  resolveAll(g);
  ok(QX.PARAMS.relationIncomePerPoint == null, "全体外国关系均值加成参数已移除");

  var ecoA = QX.playerEconomy(g.state, g.state.seasonIdx);
  /* 改变无关外国关系 → 全国税赋岁入不变 */
  var s2 = JSON.parse(JSON.stringify(g.state));
  s2.player.foreign["燕"] = 50;
  var ecoB = QX.playerEconomy(s2, s2.seasonIdx);
  ok(ecoB.silverIncome === ecoA.silverIncome && ecoB.grainIncome === ecoA.grainIncome,
    "改变无关外国关系不改变全国税赋岁入",
    ecoA.silverIncome + "/" + ecoA.grainIncome + " vs " + ecoB.silverIncome + "/" + ecoB.grainIncome);
  var s3 = JSON.parse(JSON.stringify(g.state));
  for (var fk in s3.player.foreign) s3.player.foreign[fk] = 60;
  var ecoC = QX.playerEconomy(s3, s3.seasonIdx);
  ok(ecoC.silverIncome === ecoA.silverIncome, "全体外国关系拉满也不改变银两岁入",
    ecoA.silverIncome + " vs " + ecoC.silverIncome);

  /* 相关行动仍有可见后果 (a) 赈济：人口 +1 → 税赋岁入上升 */
  var popBefore = QX.totalPop(g.state.player);
  var q = QX.queueAction(g.state, "relief", {});
  ok(q.ok, "赈济可执行", q.error);
  var ecoR = QX.playerEconomy(q.state, q.state.seasonIdx);
  ok(QX.totalPop(q.state.player) === popBefore + 1, "赈济后总人口 +1（内史）");
  ok(ecoR.silverIncome > ecoA.silverIncome, "人口增加 → 银两岁入上升（相关行动可见后果）",
    ecoA.silverIncome + " → " + ecoR.silverIncome);
  ok(ecoR.grainIncome > ecoA.grainIncome, "人口增加 → 粮产上升", ecoA.grainIncome + " → " + ecoR.grainIncome);

  /* 相关行动后果 (b) 通商使团：下季一次性 +8，且季报不再有「邦交关系影响」行 */
  var st2 = memStorage();
  var g2 = { storage: st2, state: QX.flow.newGame(st2, {}), reports: [] };
  resolveAll(g2);
  var qt = QX.queueAction(g2.state, "trade", {});
  ok(qt.ok && qt.state.player.boons.silverNext === 8, "通商使团记账下季一次性 +8（生效期限：本季末入账）",
    qt.ok ? qt.state.player.boons.silverNext : qt.error);
  g2.state = qt.state;
  var r = QX.settleTurn(g2.state);
  ok(r.ok, "结算成功", r.error);
  var boonLine = (r.report.lines.silver || []).filter(function (l) { return l.label === "通商使团（一次性）"; });
  ok(boonLine.length === 1 && boonLine[0].amount === 8, "季报出现通商使团一次性入账 +8",
    JSON.stringify(boonLine));
  ok((r.report.lines.silver || []).every(function (l) { return !/邦交关系影响/.test(l.label); }),
    "季报不再有「邦交关系影响」入账行");

  /* 豪绅按郡人口加权（非简单平均） */
  var g3 = { state: QX.flow.newGame(memStorage(), {}) };
  var p = g3.state.player;
  var names = p.commanderies.map(function (c) { return c.name; });
  names.forEach(function (nm, i) { p.nobles[nm] = i === 0 ? 80 : 0; });
  var total = 0;
  p.commanderies.forEach(function (c) { total += c.pop; });
  var expect = 80 * p.commanderies[0].pop / total;
  var w = QX.nobleAvg(p);
  ok(Math.abs(w - expect) < 0.01, "豪绅关系按郡人口加权汇总", w + " vs 期望 " + expect);
  ok(Math.abs(w - 80 / names.length) > 0.5, "不是简单算术平均",
    "加权 " + w + " 简单 " + (80 / names.length));
  /* 大郡豪绅变化 → 粮产可见变化 */
  var ecoN1 = QX.playerEconomy(g3.state, g3.state.seasonIdx);
  p.nobles[names[0]] = 100;
  var ecoN2 = QX.playerEconomy(g3.state, g3.state.seasonIdx);
  ok(ecoN2.grainIncome > ecoN1.grainIncome, "大郡豪绅关系上升 → 粮产上升",
    ecoN1.grainIncome + " → " + ecoN2.grainIncome);
})();

section("测试12 · 季初自动档读取 / 损坏恢复 / 不覆盖");
(function () {
  var st = memStorage();
  var g = { storage: st, state: QX.flow.newGame(st, {}), reports: [] };
  resolveAll(g);
  settleAndNext(g);                       /* turn2，已写季初自动档 */
  var autoStr = st.getItem("qx-save-auto");
  ok(!!autoStr, "季初自动档已写入");
  var loaded = QX.flow.loadAuto(st);
  ok(loaded && loaded.turn === 2, "可读取本季季初自动档", loaded && ("turn=" + loaded.turn));
  ok(JSON.stringify(loaded) === JSON.stringify(JSON.parse(autoStr).state), "读档恢复 = 档内状态");
  ok(st.getItem("qx-save-auto") === autoStr, "读取不覆盖当前自动档");
  /* 读档后状态可继续（等价 UI 恢复） */
  var g2 = { storage: st, state: loaded, reports: [] };
  resolveAll(g2);
  ok(QX.pendingDeliberations(g2.state).length === 0, "读档后可继续处理朝议");
  /* 损坏自动档：抛错（UI 捕获并保持当前状态）、不写回 */
  var stBefore = JSON.stringify(g2.state);
  st.setItem("qx-save-auto", "{corrupt!!!");
  var threw = false;
  try { QX.flow.loadAuto(st); } catch (e) { threw = true; }
  ok(threw, "损坏自动档抛错（UI 应捕获并保持当前状态）");
  ok(st.getItem("qx-save-auto") === "{corrupt!!!", "读取失败不修改存储（不覆盖）");
  ok(JSON.stringify(g2.state) === stBefore, "失败读取不影响当前状态（调用方不变）");
})();

section("测试13 · AI 行动必须付全成本（银不足/粮不足/足额/记账）");
(function () {
  var AI = QX.AI_ACTIONS;
  function r1(x) { return Math.round(x * 10) / 10; }
  function mkNation(o) {
    var n = { name: "测试国", silver: 100, grain: 100, troops: 10, pop: 50,
      prestige: 50, neutral: false, crisis: {}, lastAction: "" };
    for (var k in o) n[k] = o[k];
    return n;
  }
  function freshResolve() {
    var st = memStorage();
    var g = { storage: st, state: QX.flow.newGame(st, {}), reports: [] };
    resolveAll(g);
    return g;
  }
  function xirong(state) {
    for (var i = 0; i < state.nations.length; i++) if (state.nations[i].name === "西戎") return state.nations[i];
    return null;
  }
  function actionOf(report, name) {
    for (var i = 0; i < report.nationActions.length; i++) if (report.nationActions[i].name === name) return report.nationActions[i];
    return null;
  }

  /* (a) Codex 复现：秦·西戎冲突中，银0粮1 → 不得选「增戍边地」得兵 */
  var gA = freshResolve();
  var xrA = xirong(gA.state);
  xrA.silver = 0; xrA.grain = 1;
  var troopsA0 = xrA.troops;
  var rA = QX.settleTurn(gA.state);
  ok(rA.ok, "银0粮1结算成功", rA.error);
  var actA = actionOf(rA.report, "西戎");
  ok(actA && actA.action !== "增戍边地", "银0粮1付不起增戍 → 不选「增戍边地」", actA && actA.action);
  var xrA2 = xirong(rA.state);
  ok(xrA2.troops <= troopsA0, "西戎兵力未凭空增加（付不起不得发正收益）",
    troopsA0 + " → " + xrA2.troops);
  ok(xrA2.silver >= 0 && xrA2.grain >= 0, "资源未被截断成负数",
    xrA2.silver + "/" + xrA2.grain);
  ok(rA.state.nations.length === 32 && !!xrA2, "危机国不即死（仍在 32 国中）");
  ok(!!xrA2.crisis.silver, "危机国标记 crisis（不死亡）");

  /* (b) 银不足（3 < 增戍 5）、粮足 → 退到防守「固守」 */
  var gB = freshResolve();
  var xrB = xirong(gB.state);
  xrB.silver = 3; xrB.grain = 50;
  var troopsB0 = xrB.troops;
  var rB = QX.settleTurn(gB.state);
  var actB = actionOf(rB.report, "西戎");
  ok(actB && actB.action === "固守", "银3付不起增戍 → 退到合法防守「固守」", actB && actB.action);
  ok(xirong(rB.state).troops <= troopsB0, "银不足时不得增兵", troopsB0 + " → " + xirong(rB.state).troops);

  /* (c) 粮不足（1，固守需 2、增戍需 4）、银足 → 退到苟安/节流（防守也付不起） */
  var gC = freshResolve();
  var xrC = xirong(gC.state);
  xrC.silver = 50; xrC.grain = 1;
  var troopsC0 = xrC.troops;
  var rC = QX.settleTurn(gC.state);
  var actC = actionOf(rC.report, "西戎");
  ok(actC && ["苟安自保", "裁兵节流", "积贮待时"].indexOf(actC.action) >= 0,
    "粮1付不起增戍/固守 → 退到苟安/节流/积贮", actC && actC.action);
  ok(xirong(rC.state).troops <= troopsC0, "粮不足时不得增兵", troopsC0 + " → " + xirong(rC.state).troops);

  /* (d) 足额能执行（直测 applyAiAction：全成本入账） */
  var nD = mkNation({ silver: 100, grain: 100, troops: 10 });
  var lblD = QX.applyAiAction(nD, "garrison");
  ok(lblD === "增戍边地", "足额可执行增戍", lblD);
  ok(nD.silver === 95 && nD.grain === 96 && nD.troops === 11.5,
    "增戍全成本入账：银−5 粮−4 兵+1.5", nD.silver + "/" + nD.grain + "/" + nD.troops);
  var nD2 = mkNation({ silver: 100, grain: 100, troops: 10 });
  var lblD2 = QX.applyAiAction(nD2, "expand");
  ok(lblD2 === "扩军" && nD2.silver === 94 && nD2.grain === 95 && nD2.troops === 12,
    "扩军全成本入账：银−6 粮−5 兵+2", lblD2 + " " + nD2.silver + "/" + nD2.grain + "/" + nD2.troops);

  /* (e) 记账矩阵：9 行动 × 8 组资源状态 → 付全成本/精确记账/无负资源/无凭空正收益 */
  var combos = [
    { silver: 0, grain: 0, troops: 0 },
    { silver: 0, grain: 1, troops: 10 },
    { silver: 3, grain: 50, troops: 5 },
    { silver: 50, grain: 1, troops: 5 },
    { silver: 5, grain: 100, troops: 5 },
    { silver: 100, grain: 100, troops: 1 },
    { silver: 6, grain: 4, troops: 1.5 },
    { silver: 100, grain: 100, troops: 100 }
  ];
  var violations = [];
  Object.keys(AI).forEach(function (key) {
    combos.forEach(function (c) {
      var n = mkNation(c);
      var before = { silver: n.silver, grain: n.grain, troops: n.troops };
      var label = QX.applyAiAction(n, key);
      var ek = null, kk;
      for (kk in AI) if (AI[kk].label === label) ek = kk;
      var a = AI[ek];
      var tag = key + "@" + JSON.stringify(c);
      if (n.silver < 0 || n.grain < 0 || n.troops < 0)
        violations.push(tag + " 资源为负");
      if (a.silver < 0 && !(n.silver > 0))
        violations.push(tag + " 银成本被截断（执行=" + label + " 银=" + n.silver + "）");
      if (a.grain < 0 && !(n.grain > 0))
        violations.push(tag + " 粮成本被截断（执行=" + label + " 粮=" + n.grain + "）");
      if (a.troops < 0 && !(n.troops > 0))
        violations.push(tag + " 兵成本被截断（执行=" + label + " 兵=" + n.troops + "）");
      /* 精确记账：实际变动 = 执行动作收支（Math.max 截断会使等式不成立 → 暴露凭空得利） */
      if (n.silver !== r1(before.silver + (a.silver || 0)))
        violations.push(tag + " 银记账不精确 " + before.silver + "→" + n.silver + " 期望 " + r1(before.silver + (a.silver || 0)));
      if (n.grain !== r1(before.grain + (a.grain || 0)))
        violations.push(tag + " 粮记账不精确 " + before.grain + "→" + n.grain);
      if (n.troops !== r1(before.troops + (a.troops || 0)))
        violations.push(tag + " 兵记账不精确 " + before.troops + "→" + n.troops);
      /* 无凭空正收益：任何银/粮/兵的增加都必须来自实际执行动作自身的收支 */
      if ((AI[key].troops > 0) && ek !== key && n.troops > before.troops)
        violations.push(tag + " 回退后仍凭空得兵");
      if ((AI[key].silver > 0) && ek !== key && n.silver > before.silver && (a.silver || 0) <= 0)
        violations.push(tag + " 回退后仍凭空得银");
    });
  });
  ok(violations.length === 0,
    "记账矩阵 9 行动×8 资源态：付全成本 / 精确记账 / 无负数 / 无凭空正收益",
    violations.slice(0, 6).join(" | "));

  /* (f) 双零危机国：只标记危机不死亡，退到合法行动 */
  var nZ = mkNation({ silver: 0, grain: 0, troops: 1 });
  var lblZ = QX.applyAiAction(nZ, "garrison");
  ok(nZ.silver >= 0 && nZ.grain >= 0 && nZ.troops >= 0 && !!nZ.crisis,
    "双零国不死亡、资源不为负（危机国不即死）", lblZ);
  ok(["苟安自保", "裁兵节流", "积贮待时"].indexOf(lblZ) >= 0,
    "双零国退到苟安/节流/积贮", lblZ);
})();

section("测试14 · 两阶段结算：同一季初快照选择、统一执行");
(function () {
  function freshResolve() {
    var st = memStorage();
    var g = { storage: st, state: QX.flow.newGame(st, {}), reports: [] };
    resolveAll(g);
    return g;
  }
  function idxOf(state, name) {
    for (var i = 0; i < state.nations.length; i++) if (state.nations[i].name === name) return i;
    return -1;
  }
  /* (a) 快照穷、现役富 → 选择按快照（付不起就不选增戍） */
  var gA = freshResolve();
  var iA = idxOf(gA.state, "西戎");
  gA.state.snapshot.nations[iA].silver = 0;
  gA.state.snapshot.nations[iA].grain = 1;
  gA.state.nations[iA].silver = 100;
  gA.state.nations[iA].grain = 100;
  var troopsA0 = gA.state.nations[iA].troops;
  var rA = QX.settleTurn(gA.state);
  ok(rA.ok, "结算成功（快照穷/现役富）", rA.error);
  ok(rA.report.nationActions[iA].name === "西戎", "nationActions 与 nations 同序");
  ok(rA.report.nationActions[iA].action !== "增戍边地",
    "选择读同一季初快照：快照付不起 → 不选增戍（不被现役富诱导）",
    rA.report.nationActions[iA].action);
  ok(rA.state.nations[iA].troops <= troopsA0, "快照穷时现役不得凭空增兵",
    troopsA0 + " → " + rA.state.nations[iA].troops);

  /* (b) 快照富、现役穷 → 选择有快照可用，但执行期必须再验全成本（不得截断得兵） */
  var gB = freshResolve();
  var iB = idxOf(gB.state, "西戎");
  gB.state.snapshot.nations[iB].silver = 100;
  gB.state.snapshot.nations[iB].grain = 100;
  gB.state.nations[iB].silver = 0;
  gB.state.nations[iB].grain = 1;
  var troopsB0 = gB.state.nations[iB].troops;
  var rB = QX.settleTurn(gB.state);
  ok(rB.ok, "结算成功（快照富/现役穷）", rB.error);
  ok(rB.report.nationActions[iB].action !== "增戍边地",
    "执行期兜底：现役付不起 → 换合法替代（不得发正收益）",
    rB.report.nationActions[iB].action);
  var liveB = rB.state.nations[iB];
  ok(liveB.troops <= troopsB0, "现役穷时不得凭空增兵", troopsB0 + " → " + liveB.troops);
  ok(liveB.silver >= 0 && liveB.grain >= 0, "现役资源不为负");

  /* (c) 报告顺序与玩家标记保持 */
  var orderOk = true;
  for (var i = 0; i < rA.state.nations.length; i++)
    if (rA.report.nationActions[i].name !== rA.state.nations[i].name) orderOk = false;
  ok(orderOk && rA.report.nationActions.length === 32, "nationActions 与 nations 同序（32 国）");
  ok(rA.report.nationActions.filter(function (a) { return a.player; }).length === 1, "含 1 个玩家行动标记");

  /* (d) aiChoose 形参即快照（快照付不起/足额两种输入） */
  var sC = QX.flow.newGame(memStorage(), {});
  var kPoor = QX.aiChoose({ name: "西戎", silver: 0, grain: 1, troops: 10, pop: 80, neutral: false },
    sC, function () { return 0.5; });
  ok(kPoor !== "garrison", "aiChoose(快照付不起) → 非增戍", kPoor);
  var kRich = QX.aiChoose({ name: "西戎", silver: 100, grain: 100, troops: 10, pop: 80, neutral: false },
    sC, function () { return 0.5; });
  ok(kRich === "garrison", "aiChoose(快照足额+冲突) → 增戍", kRich);
})();

section("测试15 · 情报估计：粗粒度区间、不泄真实精度、层次可分");
(function () {
  var AI_LABELS = ["增戍边地", "固守", "求粮互市", "加征租赋", "扩军", "通商", "积贮待时", "裁兵节流", "苟安自保"];
  function setF(st, name, o) {
    for (var i = 0; i < st.nations.length; i++) if (st.nations[i].name === name) {
      var n = st.nations[i];
      if (o.troops != null) n.troops = o.troops;
      if (o.pop != null) n.pop = o.pop;
      if (o.act != null) n.lastAction = o.act;
      if (o.crisis != null) n.crisis = o.crisis;
      return n;
    }
    return null;
  }
  function parseRange(txt) {
    var m = /^约 (\d+)–(\d+) 万$/.exec(txt);
    if (m) return { low: +m[1], high: +m[2] };
    m = /^(\d+) 万以内$/.exec(txt);
    if (m) return { low: 0, high: +m[1] };
    return null;
  }
  function fresh(troops, pop) {
    var st = QX.flow.newGame(memStorage(), {});
    setF(st, "楚", { troops: troops, pop: pop, act: "加征租赋", crisis: { silver: false, grain: false, disarmed: false } });
    return st;
  }

  /* (a) 风闻：纯分类词，无数字、无标签、无原始值字段 */
  var st0 = fresh(21, 80);
  var e0 = QX.estimate(st0, "楚");
  ok(e0.levelLabel === "风闻" && e0.exact === false, "风闻层级标签与非精确标记", e0.levelLabel);
  ok(["兵势可观", "兵势平常", "兵势单薄"].indexOf(e0.troopsText) >= 0 && !/\d/.test(e0.troopsText),
    "风闻兵力为分类词且无数字", e0.troopsText);
  ok(!/\d/.test(e0.popText), "风闻人口为分类词且无数字", e0.popText);
  ok(e0.action === "风闻有异动（详情未详）" && e0.action.indexOf("「") < 0,
    "风闻动向为概括词、不带行动标签", e0.action);
  ok(e0.troops === undefined && e0.pop === undefined && e0.silver === undefined && e0.grain === undefined,
    "估计不含原始兵力/人口/银两/粮仓字段");

  /* (b) 使者/探报：粗粒度稳定区间——无小数、无±、真值在区间内、档宽使者10/探报5 */
  var troopCases = [3, 7, 9.5, 12, 21, 27, 33, 50, 63, 99];
  var popCases = [15, 80, 175, 300];
  var viol = [];
  [1, 2].forEach(function (lvl) {
    var step = lvl === 1 ? 10 : 5;
    var pstep = lvl === 1 ? 20 : 10;
    troopCases.forEach(function (t) {
      var st = fresh(t, 80);
      st.player.intel["楚"] = lvl;
      var e = QX.estimate(st, "楚");
      var r = parseRange(e.troopsText);
      if (/\d\.\d/.test(e.troopsText) || e.troopsText.indexOf("±") >= 0) viol.push("小数/± " + lvl + ":" + e.troopsText);
      if (!r || r.high - r.low !== step || !(r.low <= t && t < r.high))
        viol.push("区间错 " + lvl + " t=" + t + " → " + e.troopsText);
      if (t % 1 === 0 && (e.troopsText.indexOf(t + "万") >= 0 || e.troopsText.indexOf(t + " 万") >= 0))
        viol.push("裸精确值 " + lvl + " t=" + t + " → " + e.troopsText);
      if (e.troops !== undefined || e.exact !== false) viol.push("含原始/精确字段 " + lvl);
    });
    popCases.forEach(function (p) {
      var st = fresh(21, p);
      st.player.intel["楚"] = lvl;
      var e = QX.estimate(st, "楚");
      var r = parseRange(e.popText);
      if (/\d\.\d/.test(e.popText) || e.popText.indexOf("±") >= 0) viol.push("人口小数/± " + p);
      if (!r || r.high - r.low !== pstep || !(r.low <= p && p < r.high))
        viol.push("人口区间错 " + lvl + " p=" + p + " → " + e.popText);
    });
  });
  ok(viol.length === 0, "使者/探报兵力·人口为粗粒度区间（无小数±、无裸精确值、真值在区间内）",
    viol.slice(0, 6).join(" | "));

  /* (c) 层次可分：风闻无数字 < 使者档宽10 < 探报档宽5；动向逐级更准 */
  var stc = fresh(21, 80);
  stc.player.intel["楚"] = 1;
  var e1 = QX.estimate(stc, "楚");
  stc.player.intel["楚"] = 2;
  var e2 = QX.estimate(stc, "楚");
  var r1 = parseRange(e1.troopsText), r2 = parseRange(e2.troopsText);
  ok(r1 && r2 && (r1.high - r1.low) > (r2.high - r2.low),
    "探报档宽窄于使者（更准）", e1.troopsText + " vs " + e2.troopsText);
  ok(e1.action === "似有「加征租赋」之举", "使者动向＝似有「X」之举", e1.action);
  ok(e2.action === "加征租赋", "探报动向＝精确行动标签（上季动向）", e2.action);
  ok(/使者/.test(e1.note) && /探报/.test(e2.note), "估计附带来源提示（使者/探报）", e1.note + " / " + e2.note);

  /* (d) 全体 31 外国 × 3 层：均无小数±，无银两/粮仓字段 */
  var allViol = [];
  var base = QX.flow.newGame(memStorage(), {});
  [0, 1, 2].forEach(function (lvl) {
    base.player.intel = {};
    base.nations.forEach(function (n) {
      if (n.name === "秦") return;
      base.player.intel[n.name] = lvl;
      n.crisis = { silver: false, grain: false, disarmed: false };
      var e = QX.estimate(base, n.name);
      if (/\d\.\d/.test(e.troopsText) || e.troopsText.indexOf("±") >= 0) allViol.push(lvl + ":" + n.name + ":" + e.troopsText);
      if (e.silver !== undefined || e.grain !== undefined) allViol.push("银粮字段:" + n.name);
      if (lvl === 0 && /\d/.test(e.action)) allViol.push("风闻含数字:" + n.name);
      if (lvl === 0 && e.action.indexOf("「") >= 0) allViol.push("风闻含标签:" + n.name);
      if (lvl >= 1 && AI_LABELS.indexOf(n.lastAction) >= 0) {
        var expect = lvl === 2 ? n.lastAction : (n.lastAction ? "似有「" + n.lastAction + "」之举" : "无异动");
        if (e.action !== expect) allViol.push("动向错 " + lvl + ":" + n.name + " → " + e.action);
      }
    });
  });
  ok(allViol.length === 0, "31 国×3 层估计无精度泄露、无银粮字段、动向分层正确",
    allViol.slice(0, 6).join(" | "));
})();

section("测试16 · 玩家可见文本有限情报（纪事/冲突公开/下季风险）");
(function () {
  var AI_LABELS = ["增戍边地", "固守", "求粮互市", "加征租赋", "扩军", "通商", "积贮待时", "裁兵节流", "苟安自保"];
  function idxOf(st, name) {
    for (var i = 0; i < st.nations.length; i++) if (st.nations[i].name === name) return i;
    return -1;
  }
  var g = { storage: memStorage(), state: QX.flow.newGame(memStorage(), {}), reports: [] };
  resolveAll(g);
  var s = g.state;
  /* 情报：楚=探报、齐=使者、其余风闻；晋制造危机确保风闻候选 */
  s.player.intel = {};
  s.player.intel["楚"] = 2;
  s.player.intel["齐"] = 1;
  s.nations[idxOf(s, "晋")].silver = -5;
  s.conflicts.forEach(function (c) { if (c.id === "chu-wu") c.intensity = 2; });

  var r = QX.settleTurn(s);
  ok(r.ok, "结算成功", r.error);

  /* (a) 白盒：内部 report.nationActions 保留完整 32 国真实数据 */
  ok(r.report.nationActions.length === 32, "内部 nationActions 仍为 32 国");
  var realOk = r.report.nationActions.filter(function (a) { return !a.player; })
    .every(function (a) { return AI_LABELS.indexOf(a.action) >= 0; });
  ok(realOk, "内部 nationActions 全为真实行动标签（数据完整，不做过滤）");

  /* (b) 风闻级纪事：概括词，不带「行动标签」、不带确切损耗 */
  var wind = r.report.chronicle.filter(function (l) { return l.indexOf("据风闻") === 0; });
  ok(wind.length >= 1, "存在风闻级纪事条目", r.report.chronicle.join(" / "));
  var windBad = wind.filter(function (l) { return l.indexOf("「") >= 0 || /折兵 \d/.test(l); });
  ok(windBad.length === 0, "风闻条目无行动标签、无确切损耗", windBad.join(" || "));

  /* (c) 使者/探报纪事：保留上季动向（层次可分：比风闻多） */
  var known = r.report.chronicle.filter(function (l) {
    return l.indexOf("据探报") === 0 || l.indexOf("据使者") === 0;
  });
  ok(known.length >= 1, "存在使者/探报纪事条目", r.report.chronicle.join(" / "));
  ok(known.some(function (l) { return l.indexOf("「") >= 0; }),
    "使者/探报条目给出上季行动标签（与风闻可分）", known.join(" || "));

  /* (d) 冲突公开战况：涉秦确切损耗、他国概括且明示不涉疆界 */
  var qinE = r.report.chronicle.filter(function (l) { return l.indexOf("秦·西戎") >= 0 && l.indexOf("边境冲突") >= 0; })[0];
  ok(!!qinE && /折兵 [\d.]+、费银 [\d.]+/.test(qinE), "涉秦冲突给确切演示损耗", qinE);
  var otherE = r.report.chronicle.filter(function (l) { return l.indexOf("楚·吴") >= 0; })[0];
  ok(!!otherE, "他国冲突进入公开纪事", r.report.chronicle.join(" / "));
  ok(!!otherE && otherE.indexOf("折兵") < 0 && otherE.indexOf("具体未详") >= 0,
    "他国冲突不给确切演示损耗（仅公开战况）", otherE);
  ok(!!otherE && otherE.indexOf("不涉及地图疆界") >= 0, "他国冲突条目明示不涉地图疆界", otherE);

  /* (e) 下季风险与 news.border：只涉秦战事带确切数字 */
  var riskJin = r.report.risks.filter(function (l) { return l.indexOf("秦·") >= 0; });
  ok(riskJin.length >= 1 && riskJin.every(function (l) { return /每季折兵 [\d.]+ 万、耗银 [\d.]+ 万两/.test(l); }),
    "下季风险给涉秦冲突确切损耗", riskJin.join(" || "));
  ok(r.report.risks.every(function (l) { return l.indexOf("楚·吴") < 0; }),
    "他国冲突不进下季风险精确列表", r.report.risks.join(" || "));
  ok(r.report.news.border.length >= 1 && r.report.news.border.every(function (l) { return l.indexOf("秦·") >= 0; }),
    "news.border 仅含涉秦公开战事", r.report.news.border.join(" || "));
})();

section("附加 · 参数集中与标注");
(function () {
  ok(typeof QX.PARAMS.NOTE === "string" && /尚未定稿/.test(QX.PARAMS.NOTE), "PARAMS 标注演示数值未定稿");
  ok(QX.NATION_SEED.length === 32, "NATION_SEED 32 国");
  ok(QX.NATION_SEED[16].name === "秦", "秦位于 rid17");
  ok(QX.PARAMS.seasonGrainMul.length === 4, "四季倍率齐备");
  ok(QX.PARAMS.events.length >= 6, "事件池 ≥6", QX.PARAMS.events.length);
  ok(QX.PARAMS.policies.length === 3, "政策切片 3 项");
  ok(QX.PARAMS.apPerSeason >= 2 && QX.PARAMS.apPerSeason <= 3, "每季行动力 2—3 点");
})();

/* ══════════════════════════════════════════════════════════════════
   玩法骨架（2026-09-30）· 跨切面回归
   详细用例在 tests/test-qx-territory.js 与 tests/test-qx-event-contract.js；
   这里只钉住「既有可玩 Demo 未被骨架改动破坏」的关键不变量。
   ══════════════════════════════════════════════════════════════════ */
section("测试17 · 骨架接入后既有契约仍成立（存档版本 / 领土 / 事件数据契约）");
(function () {
  var st = memStorage();
  var g = { storage: st, state: QX.flow.newGame(st, {}), reports: [] };

  /* (a) 存档版本与旧版迁移登记 */
  ok(QX.VERSION === "qx-core/2", "当前存档版本 qx-core/2", QX.VERSION);
  ok(QX.KNOWN_SAVE_VERSIONS.indexOf("qx-core/1") >= 0, "旧版 qx-core/1 已登记为可迁移（非「不兼容」报错）");
  ok(QX.newGame().version === QX.VERSION, "新局写入当前版本号");

  /* (b) 新档同时含归属与随机状态 */
  ok(!!g.state.territory && Object.keys(g.state.territory.owner).length === 32, "新局含 32 块初始归属");
  ok(typeof g.state.rngState === "number", "随机状态随档保存", typeof g.state.rngState);
  var raw = QX.serialize(g.state);
  ok(/\"rngState\"/.test(raw) && /\"territory\"/.test(raw), "序列化文本同时含随机状态与领土归属");

  /* (c) 事件池符合数据契约（本轮不扩写内容、不改硬编码朝议） */
  var pool = QX.validateEventDefs(QX.PARAMS.events);
  ok(pool.ok, "现行 6 项朝议全部通过数据契约", pool.errors.join("；"));
  ok(QX.eventContract().consumesAp === false, "契约锁死：被动必答事件不消耗行动力");
  ok(QX.eventContract().requiresResponseDefault === true, "契约默认：被动事件必须回应");

  /* (d) 领土骨架不参与结算（本轮不发动真实战争、不改疆界） */
  var ownerBefore = JSON.stringify(g.state.territory.owner);
  resolveAll(g);
  var r = settleAndNext(g);
  ok(r.ok, "照旧可结算并进季", r.error);
  ok(JSON.stringify(g.state.territory.owner) === ownerBefore, "结算/进季不改归属（战争未接入）");
  ok(QX.territoryLog(g.state).length === 0, "结算不写易主日志");
  ok(QX.validateTerritory(g.state).ok, "跨季后领土自检通过");

  /* (e) 状态不把「一国永远只有一块」写死 */
  ok(QX.PARAMS.territory.maxRegionsPerNation === 0, "每国领土上限 = 0（不限），未写死一块");
  var snapshotBeforeAnnex = JSON.stringify(g.state);
  var an = QX.annexRegions(g.state, "楚", "秦");
  ok(an.ok && QX.nationRegions(an.state, "秦").length === 2 && QX.isExtinct(an.state, "楚"),
    "一国可持多块、被吞并国可灭国（骨架能力就位）");
  ok(JSON.stringify(g.state) === snapshotBeforeAnnex, "吞并不改输入状态（纯函数契约）");

  /* (f) 旧档读入后可继续玩：既有结算/AI/朝议/政策路径不变 */
  var legacy = '{"app":"qunxiong","version":"qx-core/1","savedAt":1,' +
    '"state":{"version":"qx-core/1","seed":20260926,"rngState":7,"turn":1,"seasonIdx":0,"yearIdx":0,' +
    '"phase":"season","nations":' + JSON.stringify(QX.flow.newGame(memStorage(), {}).nations) + ',' +
    '"conflicts":[],"deliberations":[],"report":null,"gameOver":null,"player":' +
    JSON.stringify(QX.flow.newGame(memStorage(), {}).player) + ',"stats":{"seasonsSettled":0},"snapshot":' +
    JSON.stringify(QX.flow.newGame(memStorage(), {}).snapshot) + '}}';
  var migrated = QX.deserialize(legacy);
  ok(migrated.version === "qx-core/2" && QX.validateTerritory(migrated).ok, "手工构造的 v1 档可迁移读入");
  ok(migrated.rngState === 7, "迁移保留随机状态（不重掷）", migrated.rngState);
  var g2 = { storage: memStorage(), state: migrated, reports: [] };
  ok(QX.canSettle(g2.state).ok, "迁移后可结算（朝议队列照旧）");
  var r2 = settleAndNext(g2);
  ok(r2.ok && g2.state.turn === 2, "迁移后可推进一季", r2.ok ? g2.state.turn : r2.error);
  ok(r2.report.nationActions.length === 32, "32 国统一结算照旧（迁移未改 AI 路径）");

  /* (g) 读档失败不静默覆盖：坏档留在原处，好档不受污染 */
  var mem = memStorage();
  var good = QX.flow.newGame(mem, { seed: 555 });
  QX.flow.saveManual(mem, good);
  var keep = mem.getItem("qx-save-manual");
  mem.setItem("qx-save-manual", '{"app":"qunxiong","version":"qx-core/7","state":{"version":"qx-core/7"}}');
  var store = JSON.stringify(mem._dump());
  var threw = false;
  try { QX.flow.loadManual(mem); } catch (e) { threw = true; }
  ok(threw, "未来版本档被拒（不静默改写）");
  ok(JSON.stringify(mem._dump()) === store, "拒读后 storage 逐位不变");
  mem.setItem("qx-save-manual", keep);
  ok(JSON.stringify(QX.flow.loadManual(mem)) === JSON.stringify(good), "好档仍可正常读出");
})();

console.log("\n──────────────────────────────");
console.log("通过 " + passed + " 项，失败 " + failures + " 项");
process.exit(failures ? 1 : 0);
