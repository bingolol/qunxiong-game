/* 新旧等价性证明 —— qx-turnflow 拆分
 * 会话：opencode · MODULE_SPLIT_TURNFLOW_20261017
 *
 * 口径：旧新是两套不同对象图，**绝不跨实现用 === 比对象引用**，
 *       一律用「深值 / 序列化 / 确定性序列」比较。
 *
 * 跑法：node verify-equivalence.js            # 两侧都跑
 *       node verify-equivalence.js --side=new # 只跑一侧（调试用）
 */
"use strict";
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const BASE = __dirname;
const only = process.argv.includes("--side=new") ? "new"
           : process.argv.includes("--side=old") ? "old" : null;

let pass = 0, fail = 0;
const fails = [];
function ok(cond, name, detail) {
  if (cond) { pass++; console.log("  PASS  " + name); }
  else { fail++; fails.push(name + (detail ? "  -> " + detail : "")); console.log("  FAIL  " + name + (detail ? "  -> " + detail : "")); }
}
function head(t) { console.log("\n=== " + t + " ==="); }
const J = (v) => JSON.stringify(v);

/* ── 确定性场景脚本：固定 seed，走固定决策序列，推进 N 季 ── */
/* 场景 mode：
 *   "settle"  每季只清朝议，不花钱 —— 资源可持续，能跑满 N 季，
 *             最大化 settleTurn / enterNextSeason 的调用次数（覆盖结算与季初推进全路径）
 *   "act"     每季执行行动 + 提出并推行政策 —— 覆盖 queueAction / 政策线，
 *             预计会在若干季后因资源归零终局（终局路径本身也是被测行为）
 */
/* 场景 mode：
 *   "settle"  每季只清朝议，不花钱 —— 覆盖纯结算路径（会因资源耗尽提前终局）
 *   "act"     每季执行行动 + 提出并推行政策 —— 覆盖 queueAction / 政策线
 *   "long"    同 settle，但在每季 advance 之后把玩家四资源补到高位。
 *             这是**夹具层面的注入**，不改被测逻辑；旧新两侧同样注入，故等价性依然成立。
 *             目的：把 settleTurn / enterNextSeason 的调用次数从 5 提到 24，
 *             覆盖四季循环、季节粮倍率、跨年换算等只有长跑才会走到的分支。
 *             ⚠ 现状：自然对局在第 5 季就会因兵力耗尽终局（**旧新两侧同样如此**，
 *             是 demo 数值问题、与本次拆分无关），故不注入就跑不满。
 */
function runSeasons(QX, seasons, mode) {
  const trace = [];
  let st = QX.newGame({ seed: 20261017 });
  const mem = {};
  const storage = {
    getItem: (k) => (k in mem ? mem[k] : null),
    setItem: (k, v) => { mem[k] = String(v); },
    removeItem: (k) => { delete mem[k]; }
  };
  const refill = () => {
    const q = QX.qin(st);
    q.silver = 600; q.grain = 600; q.troops = 60; q.prestige = 60;
    st.gameOver = null;
  };

  for (let i = 0; i < seasons; i++) {
    /* 1) 清空全部待决朝议（逐条选第 1 个选项），直到没有 */
    let guard = 0;
    while (QX.pendingDeliberations(st).length && guard++ < 200) {
      const d = QX.pendingDeliberations(st)[0];
      const r = QX.resolveDeliberation(st, d.id, (d.options && d.options[0] && d.options[0].id) || d.options[0]);
      if (!r.ok) break;
      st = r.state;
    }
    /* 2) 行动与政策：仅 act 场景执行 */
    if (mode === "act") {
      for (const act of ["recruit", "envoy", "reform"]) {
        const pv = QX.previewAction(st, act, {});
        if (pv && pv.ok && pv.cost) {
          const qr = QX.queueAction(st, act, {});
          if (qr && qr.ok) st = qr.state;
        }
      }
      for (const pid of ["reform1", "reform2", "reform3"]) {
        try {
          const pp = QX.proposePolicy(st, pid);
          if (pp && pp.ok) {
            st = pp.state;
            const ee = QX.enactPolicy(st, pid);
            if (ee && ee.ok) st = ee.state;
          }
        } catch (e) { /* 政策 id 不存在：两侧同样抛，忽略 */ }
      }
    }
    /* 4) 记录季末快照（深值） */
    const q = QX.qin(st);
    trace.push({
      turn: st.turn, seasonIdx: st.seasonIdx, yearIdx: st.yearIdx, phase: st.phase,
      rngState: st.rngState,
      silver: q.silver, grain: q.grain, troops: q.troops, prestige: q.prestige,
      ap: st.player.ap, pop: QX.totalPop(st.player),
      gameOver: st.gameOver || null,
      territory: Object.keys(QX.regionOwnerMap(st)).sort().map((r) => r + ":" + QX.ownerOf(st, r)),
      activePolicies: st.player.activePolicies.map((p) => p.id).sort(),
      pendingPolicies: st.player.pendingPolicies.map((p) => p.id).sort(),
      seasonLogCounts: {
        actions: st.player.seasonLog.actions.length,
        events: st.player.seasonLog.events.length,
        prestige: st.player.seasonLog.prestige.length
      },
      openRes: st.player.openRes
    });

    /* 5) 推进（走 flow.advance，等价于 UI 的结算→下一季→写自动档） */
    if (mode === "long") refill();
    const r = QX.flow.advance(storage, st);
    if (!r.ok) { trace.push({ advanceFailed: r.error }); break; }
    st = r.state;
    if (mode === "long") { refill(); continue; }   /* 长跑：忽略终局信号，继续推进 */
    if (r.gameOver) { trace.push({ stoppedByGameOver: true }); break; }
  }
  return trace;
}

/* ── 序列化等价（固定时钟，去掉 savedAt）── */
function runSerialize(QX) {
  const realNow = Date.now;
  Date.now = () => 1767225600000;
  try {
    const out = {};
    out.newGame = QX.serialize(QX.newGame({ seed: 20261017 }));
    /* 3 个 v1 夹具各 2 槽 */
    const fx = path.resolve(BASE, "..", "..", "tests", "fixtures");
    for (const name of ["save-v1-newgame", "save-v1-manual-midseason", "save-v1-auto-turn2"]) {
      const p = path.join(fx, name + ".json");
      if (!fs.existsSync(p)) { out[name] = "<missing fixture>"; continue; }
      const before = fs.readFileSync(p);
      for (const slot of ["manual", "auto"]) {
        const mem = {};
        mem["qx-save-" + slot] = fs.readFileSync(p, "utf8");
        const storage = {
          getItem: (k) => (k in mem ? mem[k] : null),
          setItem: (k, v) => { mem[k] = String(v); },
          removeItem: (k) => { delete mem[k]; }
        };
        try {
          const s = QX.loadFrom(storage, slot);
          out[name + "/" + slot] = s ? QX.serialize(s) : "<null>";
          out[name + "/" + slot + "/ver"] = s ? s.version : null;
        } catch (e) { out[name + "/" + slot] = "ERR:" + e.message; }
      }
      /* 夹具字节未被改动 */
      out[name + "/fixtureUntouched"] = crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
    }
    /* 同档同决策 3 季 */
    const mem = {};
    const storage = {
      getItem: (k) => (k in mem ? mem[k] : null),
      setItem: (k, v) => { mem[k] = String(v); },
      removeItem: (k) => { delete mem[k]; }
    };
    let s2 = QX.flow.newGame(storage, { seed: 20261017 });
    for (let i = 0; i < 3; i++) {
      let g = 0;
      while (QX.pendingDeliberations(s2).length && g++ < 200) {
        const d = QX.pendingDeliberations(s2)[0];
        const r = QX.resolveDeliberation(s2, d.id, (d.options && d.options[0] && d.options[0].id) || d.options[0]);
        if (!r.ok) break;
        s2 = r.state;
      }
      const rr = QX.flow.advance(storage, s2);
      if (!rr.ok) break;
      s2 = rr.state;
    }
    out.sameSave3Seasons = QX.serialize(s2);
    return out;
  } finally { Date.now = realNow; }
}

/* ── 领土等价 ── */
function runTerritory(QX) {
  const out = {};
  let st = QX.newGame({ seed: 20261017 });
  out.initial = [];
  for (let rid = 0; rid <= 33; rid++) out.initial.push(QX.ownerOf(st, rid));
  /* 6 步变更 */
  const steps = [
    ["annex", 1, "秦"], ["annex", 2, "楚"], ["flip", 3, "秦"],
    ["bad", 99, "秦"], ["bad", 3, "不存在国"], ["annexAll", null, "秦"]
  ];
  out.steps = [];
  for (const [op, rid, nat] of steps) {
    let r;
    if (op === "annex") r = QX.setRegionOwner(st, rid, nat, { silent: true });
    else if (op === "flip") r = QX.setRegionOwner(st, rid, nat, { silent: true });
    else if (op === "bad") r = QX.setRegionOwner(st, rid, nat, {});
    else if (op === "annexAll") r = QX.annexRegions(st, "秦", nat, [4, 5, 6], { silent: true });
    out.steps.push({ op, rid, nat, ok: r.ok, code: r.code || null, error: r.error || null });
    if (r.ok && r.state) st = r.state;
  }
  out.after = [];
  for (let rid = 0; rid <= 33; rid++) out.after.push(QX.ownerOf(st, rid));
  out.living = QX.livingNationIds(st);
  out.extinct = QX.extinctNationIds(st);
  out.unowned = QX.unownedRegions(st);
  out.validate = QX.validateTerritory(st);
  out.describe = QX.describeTerritory(st);
  return out;
}

/* ── 门闸 / 预览 / 年号 ── */
function runGates(QX) {
  const out = {};
  let st = QX.newGame({ seed: 20261017 });
  out.canSettleFresh = QX.canSettle(st);
  out.gameOverFresh = QX.checkGameOver(st);
  out.previewEconomy = QX.previewEconomy(st);
  out.yearLabel = [];
  for (let y = 0; y < 8; y++) out.yearLabel.push(QX.yearLabel(y));
  /* 有待决朝议时应拦结算 */
  if (QX.pendingDeliberations(st).length) out.canSettleBlocked = QX.canSettle(st);
  /* 资源归零 → 终局 */
  let z = QX.newGame({ seed: 20261017 });
  z = QX.withInitialTerritory(z);
  const qq = QX.qin(z); qq.silver = 0;
  out.gameOverZeroed = QX.checkGameOver(z);
  /* 门禁：phase 门 */
  let p = QX.newGame({ seed: 20261017 });
  const rr = QX.settleTurn(p);
  out.settleWithDelib = { ok: rr.ok, error: rr.error || null, phase: rr.state ? rr.state.phase : null };
  if (rr.ok) out.settleTwice = (() => { const r2 = QX.settleTurn(rr.state); return { ok: r2.ok, error: r2.error || null }; })();
  return out;
}

/* ═══ 装载并跑 ═══ */
function loadSide(side) {
  const dir = path.join(BASE, "sandbox", side, "assets");
  /* 顺序即 game-shell.html 的加载序：params→util→territory→events→save→settle[→turnflow]→core */
  const order = ["qx-params.js", "qx-util.js", "qx-territory.js", "qx-events.js", "qx-save.js", "qx-settle.js"];
  if (fs.existsSync(path.join(dir, "qx-turnflow.js"))) order.push("qx-turnflow.js");
  order.push("qx-core.js");
  for (const f of order) delete require.cache[require.resolve(path.join(dir, f))];
  return require(path.join(dir, "qx-core.js"));
}

const results = {};
const scen = (side, tag, n, mode) => {
  const t = runSeasons(loadSide(side), n, mode);
  results[side + ":" + tag] = t;
  const real = t.filter((x) => x.turn !== undefined).length;
  const last = t.filter((x) => x.turn !== undefined).slice(-1)[0];
  console.log("  " + tag.padEnd(10) + String(real).padStart(2) + "/" + n + " 季末快照" +
    (last ? "  末态 turn=" + last.turn + " 资源=" + [last.silver, last.grain, last.troops, last.prestige].join("/") : "") +
    (real < n ? "  [提前终局 " + J(t[real]).slice(0, 40) + "]" : "  [跑满]"));
  return real;
};

for (const side of only ? [only] : ["old", "new"]) {
  head("装载 " + side);
  const QX = loadSide(side);
  ok(!!QX, "门面加载成功");
  const keys = Object.keys(QX);
  console.log("  键数: " + keys.length + "  首/末键: " + keys[0] + " / " + keys[keys.length - 1]);
  results[side + ":keys"] = keys;
  /* 场景 A：夹具注入跑满 24 季 —— 覆盖四季循环、季节粮倍率、跨年换算 */
  const covA = scen(side, "long24", 24, "long");
  ok(covA === 24, side + " 场景A 跑满 24 季（结算/季初推进全路径覆盖）", "实得 " + covA);
  /* 场景 B：自然对局（记录它何时终局 —— 旧新应完全一致） */
  scen(side, "settle", 24, "settle");
  /* 场景 C：含行动与政策 —— 覆盖 queueAction/政策线，以及终局路径 */
  scen(side, "act24", 24, "act");
  results[side + ":serialize"] = runSerialize(QX);
  results[side + ":territory"] = runTerritory(QX);
  results[side + ":gates"] = runGates(QX);
  /* 模块自身导出面 */
  const dir = path.join(BASE, "sandbox", side, "assets");
  const m = {};
  for (const f of ["qx-params.js", "qx-util.js", "qx-territory.js", "qx-events.js", "qx-save.js", "qx-settle.js", "qx-turnflow.js"]) {
    const p = path.join(dir, f);
    if (!fs.existsSync(p)) continue;
    Object.keys(require.cache).forEach((k) => { delete require.cache[k]; });
    const mm = require(p);
    m[f] = Object.keys(mm).sort();
  }
  results[side + ":modules"] = m;
  Object.keys(require.cache).forEach((k) => { delete require.cache[k]; });
}

/* ═══ 比较 ═══ */
head("等价比较（仅两侧都跑时有意义）");
if (!only) {
  const cmp = (label, a, b) => ok(J(a) === J(b), label, J(a) === J(b) ? "" : "左右不等");

  cmp("E1 门面键集与键序逐位相同", results["old:keys"], results["new:keys"]);
  ok(results["new:keys"].length === 71, "E1b 新门面仍 71 键", "实得 " + results["new:keys"].length);
  cmp("E1c 旧门面也是 71 键", results["old:keys"].length, 71);

  cmp("E2 场景A 夹具注入 24 季长跑序列全等（深值）", results["old:long24"], results["new:long24"]);
  cmp("E3 场景B 自然对局全等（含何时终局）", results["old:settle"], results["new:settle"]);
  cmp("E3b 场景C 含行动与政策 24 季序列全等（深值）", results["old:act24"], results["new:act24"]);

  cmp("E4 存档序列化全等（含 3 夹具 × 2 槽 + 同档 3 季）", results["old:serialize"], results["new:serialize"]);

  cmp("E5 领土 6 步变更结果全等", results["old:territory"], results["new:territory"]);

  cmp("E6 门闸/预览/年号/终局全等", results["old:gates"], results["new:gates"]);

  /* E7 模块导出面：settle 应少 5 键多 3 键；turnflow 新增 5 键 */
  const om = results["old:modules"]["qx-settle.js"];
  const nm = results["new:modules"]["qx-settle.js"];
  const removed = om.filter((k) => !nm.includes(k));
  const added = nm.filter((k) => !om.includes(k));
  ok(removed.length === 5, "E7a qx-settle 导出减少 5 键", "实得 " + removed.length + ": " + removed);
  ok(added.length === 3, "E7b qx-settle 导出新增 3 键", "实得 " + added.length + ": " + added);
  ok(["buildSnapshot", "snapshotRes", "findNation"].every((k) => added.includes(k)) && added.length === 3,
     "E7c 新增的正是 buildSnapshot / snapshotRes / findNation", added.join(","));
  ok(removed.every((k) => ["settleTurn", "enterNextSeason", "previewEconomy", "flow", "yearLabel"].includes(k)), "E7d 移除的正是那 5 个", removed.join(","));
  /* E7g 门面 71 键不得转发这 3 个内部注入键（E-5） */
  ok(!["buildSnapshot", "snapshotRes", "findNation"].some((k) => results["new:keys"].includes(k)),
     "E7g 门面未转发 3 个内部注入键（E-5 保持）");
  const tf = results["new:modules"]["qx-turnflow.js"] || [];
  ok(tf.length === 5, "E7e qx-turnflow 导出 5 键", "实得 " + tf.length + ": " + tf);
  ok(["settleTurn", "enterNextSeason", "previewEconomy", "flow", "yearLabel"].every((k) => tf.includes(k)), "E7f turnflow 导出键名正确", tf.join(","));

  /* E8 其余 5 模块导出面必须一字不变 */
  for (const f of ["qx-params.js", "qx-util.js", "qx-territory.js", "qx-events.js", "qx-save.js"]) {
    cmp("E8 " + f + " 导出面不变", results["old:modules"][f], results["new:modules"][f]);
  }
}

console.log("\n──────────────────────────────");
console.log("通过 " + pass + " 项，失败 " + fail + " 项");
if (fail) { console.log(""); fails.forEach((f) => console.log("  FAIL " + f)); }
if (!only && pass === 0 && fail === 0) { console.log("（只跑了装载段）"); }
process.exit(fail ? 1 : 0);