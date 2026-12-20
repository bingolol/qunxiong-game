/* tests/test-qx-event-contract.js —— 玩法骨架 · 里程碑 3（事件/朝议数据契约）
   跑法：node tests/test-qx-event-contract.js
   覆盖：现行硬编码朝议全部通过契约 / 2–4 选项 / 事件 ID / 触发季与条件白名单 /
         成本与效果边界 / 人口·关系目标范围（不静默兜底）/ 必须回应与不耗行动力 /
         绝不把文本当代码 / 归一化与既有运行时 eff 双向桥接
   契约文档：docs/GAMEPLAY_STATE_SCHEMA.md §5 */
"use strict";
var fs = require("fs");
var path = require("path");
var QX = require("../qunxiong-main-ui.design/assets/qx-core.js");

var failures = 0, passed = 0;
function ok(cond, name, detail) {
  if (cond) { passed++; console.log("  PASS  " + name); }
  else { failures++; console.log("  FAIL  " + name + (detail ? "  → " + detail : "")); }
}
function section(t) { console.log("\n== " + t + " =="); }
function memStorage() {
  var m = {};
  return { getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; },
    setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; } };
}
/* 键序无关的深比较（声明形 → 运行时 eff 的桥接比对） */
function canon(x) {
  if (x === null || typeof x !== "object") return JSON.stringify(x);
  if (Array.isArray(x)) return "[" + x.map(canon).join(",") + "]";
  return "{" + Object.keys(x).sort().map(function (k) { return JSON.stringify(k) + ":" + canon(x[k]); }).join(",") + "}";
}
function baseEvent(over) {
  var e = {
    id: "drought",
    title: "关中旱情",
    text: "自春不雨，禾苗枯槁，民请发仓。",
    options: [
      { id: "a", label: "发仓赈之", desc: "粮 −12 · 人口 +1", eff: { grain: -12, pop: 1, cmd: "内史", reason: "赈旱" } },
      { id: "b", label: "照常征赋", desc: "银 +8 · 名望 −2", eff: { silver: 8, prestige: -2, reason: "旱岁征赋" } }
    ]
  };
  if (over) for (var k in over) if (Object.prototype.hasOwnProperty.call(over, k)) e[k] = over[k];
  return e;
}
function expectFail(def, needle, name) {
  var r = QX.validateEventDef(def);
  var hit = r.errors.some(function (m) { return needle.test(m); });
  ok(r.ok === false && hit, name, "ok=" + r.ok + " errors=" + JSON.stringify(r.errors));
  return r;
}

section("E1 · 现行硬编码朝议全部符合契约（本轮不扩写内容、不重做 UI）");
(function () {
  var pool = QX.validateEventDefs(QX.PARAMS.events);
  ok(pool.ok, "PARAMS.events 全部通过校验（0 错）", pool.errors.join("；"));
  ok(pool.count === 6 && QX.PARAMS.events.length === 6, "事件池 6 项（数量未变）", pool.count);
  ok(pool.results.every(function (r) { return r.id && r.normalized; }), "每项都有稳定 id 与归一化结果");
  ok(pool.results.every(function (r) { return r.normalized.options.length >= 2 && r.normalized.options.length <= 4; }),
    "每项 2–4 选项", pool.results.map(function (r) { return r.id + ":" + r.normalized.options.length; }).join(" "));
  ok(pool.results.every(function (r) { return r.requiresResponse !== false; }), "现行朝议均要求回应（缺省 true）");
  ok(pool.results.every(function (r) { return r.consumesAp === false; }), "现行朝议均不消耗行动力（契约锁死）");
  ok(pool.warnings.length <= 2, "警告条数很少（仅「照常办事」类无变化选项）", pool.warnings.join(" | "));
  /* 开局两项硬编码朝议也是数据事件，合契约 */
  var st = QX.flow.newGame(memStorage(), {});
  var open = QX.validateEventDefs(st.deliberations);
  ok(open.ok, "开局 2 项硬编码朝议也通过契约", open.errors.join("；"));
  ok(open.count === 2, "开局朝议 2 项", open.count);
  /* 季节末生成的事件也合契约（连续 4 季，覆盖 1–2 项/季的生成路径） */
  var g = st, bad = [], rounds = 0;
  for (var t = 0; t < 4 && !g.gameOver; t++) {
    var guard = 0;
    while (QX.pendingDeliberations(g).length && guard++ < 20) {
      var d = QX.pendingDeliberations(g)[0];
      var rr = QX.resolveDeliberation(g, d.id, d.options[0].id);
      if (!rr.ok) break;
      g = rr.state;
    }
    var adv = QX.settleTurn(g);
    if (!adv.ok) break;
    g = QX.enterNextSeason(adv.state);
    var v = QX.validateEventDefs(g.deliberations.slice(-3));
    rounds++;
    if (!v.ok) bad.push(v.errors.join("；"));
  }
  ok(rounds >= 4 && bad.length === 0, "四季内生成的朝议实例都通过契约", "rounds=" + rounds + " " + bad.join(" | "));
})();

section("E2 · 结构约束：ID / 选项数 / 文案长度 / 必答与行动力");
(function () {
  ok(QX.validateEventDef(baseEvent()).ok, "最小合法事件通过");
  var baseR = QX.validateEventDef(baseEvent());
  ok(baseR.errors.length === 0 && baseR.requiresResponse === true && baseR.consumesAp === false,
    "合法事件 0 错，且必答/不耗行动力被显式回读", JSON.stringify(baseR.errors));
  var C = QX.eventContract();
  ok(C.version === "qx-event/1" && C.optionsMin === 2 && C.optionsMax === 4, "契约元数据：2–4 选项", C.version);
  ok(C.consumesAp === false && C.requiresResponseDefault === true, "契约锁死：被动必答、不耗行动力");
  expectFail(baseEvent({ id: "" }), /id 必须匹配/, "空 id 被拒");
  expectFail(baseEvent({ id: "Drought" }), /id 必须匹配/, "大写 id 被拒（只允许小写/数字/.-_）");
  expectFail(baseEvent({ id: "有中文的 id" }), /id 必须匹配/, "含中文的 id 被拒");
  expectFail(baseEvent({ id: "a b" }), /id 必须匹配/, "含空格的 id 被拒");
  expectFail(baseEvent({ title: "" }), /title/, "空 title 被拒");
  expectFail(baseEvent({ text: "" }), /text/, "空 text 被拒");
  expectFail(baseEvent({ text: new Array(C.textMax + 2).join("长") }), /text/, "超长 text 被拒");
  expectFail(baseEvent({ kind: "war" }), /kind/, "未知 kind 被拒");
  expectFail(baseEvent({ requiresResponse: "yes" }), /requiresResponse 必须是布尔/, "非布尔 requiresResponse 被拒");
  expectFail(baseEvent({ consumesAp: true }), /不消耗行动力/, "consumesAp=true 被拒（被动必答不耗行动力）");
  expectFail(baseEvent({ consumesAp: 1 }), /不消耗行动力/, "consumesAp 非 false 被拒");
  expectFail(baseEvent({ options: baseEvent().options.slice(0, 1) }), /2\.\.4/, "只有 1 个选项被拒");
  expectFail(baseEvent({ options: baseEvent().options.concat([{ id: "c", label: "c", desc: "d", eff: {} },
    { id: "d", label: "d", desc: "d", eff: {} }, { id: "e", label: "e", desc: "d", eff: {} }]) }),
    /2\.\.4/, "5 个选项被拒");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", eff: {} }] }), /2\.\.4|desc/, "缺 desc 的选项被拒");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "x" }, { id: "a", label: "乙", desc: "y" }] }),
    /id 重复/, "选项 id 重复被拒");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "x", eff: { silver: 1 } }, { id: "b", label: "乙", desc: "y" }] }),
    /缺效果/, "缺 eff/effects 的选项被拒");
  expectFail("not an object", /不是对象/, "非对象输入被拒（不抛）");
  expectFail(null, /不是对象/, "null 输入被拒（不抛）");
  expectFail([], /不是对象/, "数组输入被拒");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", eff: { fn: "1" } }, { id: "b", label: "乙", desc: "d", eff: {} }] }),
    /契约外字段/, "效果里的 fn 字段被拒（数据层不含可执行字段）");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", eff: { script: "x" } }, { id: "b", label: "乙", desc: "d", eff: {} }] }),
    /契约外字段/, "效果里的 script 字段被拒");
  expectFail(baseEvent({ trigger: { conditions: [{ type: "resource", key: "grain", op: ">=", value: 1, fn: "1" }] } }),
    /含契约外字段/, "条件里的 fn 字段被拒（不能借道混进可执行内容）");
  /* 池内 id 重复 */
  var dup = QX.validateEventDefs([baseEvent(), baseEvent()]);
  ok(dup.ok === false && /重复/.test(dup.errors.join("|")), "事件池内 id 重复被拒", dup.errors.join("|"));
  /* 契约外字段只警告不报错（运行时实例字段被容忍） */
  var w = QX.validateEventDef(baseEvent({ note: "备注", mystery: 1 }));
  ok(w.ok && w.warnings.some(function (m) { return /mystery/.test(m); }), "契约外字段仅告警（不静默生效）", w.warnings.join("|"));
  var inst = QX.validateEventDef({ id: "x-2", baseId: "x", title: "t", text: "x", season: 2,
    options: baseEvent().options, resolved: null });
  ok(inst.ok, "运行时实例字段（baseId/season/resolved）被容忍", inst.errors.join("；"));
})();

section("E3 · 成本与效果边界（数字、有界、白名单）");
(function () {
  var C = QX.eventContract();
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", effects: { silver: -1e9 } }, { id: "b", label: "乙", desc: "d", effects: {} }] }),
    /effects\.silver/, "资源效果超界被拒");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", cost: { silver: -5 } }, { id: "b", label: "乙", desc: "d", effects: {} }] }),
    /cost\.silver/, "负成本被拒");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", cost: { silver: 1e9 } }, { id: "b", label: "乙", desc: "d", effects: {} }] }),
    /cost\.silver/, "成本超界被拒");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", cost: { money: 5 } }, { id: "b", label: "乙", desc: "d", effects: {} }] }),
    /cost 含非法资源键/, "非资源键的成本被拒");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", effects: { gold: 5 } }, { id: "b", label: "乙", desc: "d", effects: {} }] }),
    /契约外字段/, "契约外效果字段被拒");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", effects: { silver: "8" } }, { id: "b", label: "乙", desc: "d", effects: {} }] }),
    /effects\.silver/, "字符串型效果被拒（不当代码也不当数字）");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", effects: { pop: 0 } }, { id: "b", label: "乙", desc: "d", effects: {} }] }),
    /effects\.pop/, "pop = 0 被拒");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", effects: { pop: 999 } }, { id: "b", label: "乙", desc: "d", effects: {} }] }),
    /effects\.pop/, "超界 pop 被拒");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", effects: { noble: 500 } }, { id: "b", label: "乙", desc: "d", effects: {} }] }),
    /effects\.noble/, "超界豪绅关系被拒");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", effects: { reason: new Array(C.reasonMax + 5).join("长") } },
    { id: "b", label: "乙", desc: "d", effects: {} }] }), /effects\.reason/, "超长 reason 被拒");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", effects: { rel: "齐" } }, { id: "b", label: "乙", desc: "d", effects: {} }] }),
    /rel 必须是/, "rel 非对象被拒");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", effects: { rel: 8 } }, { id: "b", label: "乙", desc: "d", effects: {} }] }),
    /rel 必须是/, "rel 直接给数字被拒");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", effects: { rel: { 5: 5 } } }, { id: "b", label: "乙", desc: "d", effects: {} }] }),
    /未知国家/, "数字关系键被拒");
  /* 声明形（cost + effects）合法 */
  var decl = QX.validateEventDef({ id: "declared", title: "t", text: "x", options: [
    { id: "a", label: "甲", desc: "银 −8", cost: { silver: 8 }, effects: { prestige: 2, reason: "甲" } },
    { id: "b", label: "乙", desc: "无变化", effects: { reason: "乙" } }] });
  ok(decl.ok, "声明形 cost+effects 合法", decl.errors.join("；"));
  ok(decl.normalized.options[0].cost.silver === 8 && decl.normalized.options[0].effects.prestige === 2,
    "cost 与 effects 分离保存", JSON.stringify(decl.normalized.options[0]));
  /* 负向资源值自动折成 cost */
  var fold = QX.normalizeEventDef(baseEvent()).def;
  ok(fold.options[0].cost.grain === 12 && fold.options[0].effects.grain === -12,
    "内联 eff 的负值自动折为 cost（同时保留负向 effects）", JSON.stringify(fold.options[0]));
})();

section("E4 · 人口 / 关系目标范围：未知目标必须被拦下，不做静默兜底");
(function () {
  /* 这是 tools/event-workbench 验收时修过的真实缺陷：applyPop(p, pop, cmd || "内史")
     会把非法目标落回首郡、关系会落到首个国家。契约层必须先拦。 */
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", effects: { pop: 1, cmd: "不存在的郡" } },
    { id: "b", label: "乙", desc: "d", effects: {} }] }), /未知郡/, "未知人口落点被拒");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", effects: { pop: 1, cmd: 5 } },
    { id: "b", label: "乙", desc: "d", effects: {} }] }), /未知郡/, "非字符串人口落点被拒");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", effects: { rel: { "并不存在的国": 5 } } },
    { id: "b", label: "乙", desc: "d", effects: {} }] }), /未知国家/, "未知关系目标被拒");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", effects: { rel: { 3: 5 } } },
    { id: "b", label: "乙", desc: "d", effects: {} }] }), /未知国家/, "数字关系键被拒（键必须是国家名 id）");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", effects: { rel: { 楚: 999 } } },
    { id: "b", label: "乙", desc: "d", effects: {} }] }), /rel\.楚/, "超界关系变动被拒");
  var w = QX.validateEventDef(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", effects: { pop: 1 } },
    { id: "b", label: "乙", desc: "d", effects: { pop: -1, cmd: "陇西" } }] }));
  ok(w.ok && w.warnings.some(function (m) { return /未指定 cmd/.test(m); }),
    "省略 cmd 只告警（明确提示落首郡），不静默", w.warnings.join("|"));
  var good = QX.validateEventDef(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", effects: { pop: 1, cmd: "上郡" } },
    { id: "b", label: "乙", desc: "d", effects: { rel: { 楚: 6, 晋: 6 } } }] }));
  ok(good.ok, "已知郡 + 已知国家目标合法", good.errors.join("；"));
  /* 目标范围随实际数据走：改 PARAMS.commanderies 后校验随之变化（不写死名单） */
  var snapshotNames = QX.PARAMS.commanderies.map(function (c) { return c.name; });
  ok(snapshotNames.indexOf("陇西") >= 0, "夹具用到的「陇西」是现有演示郡");
  ok(QX.PARAMS.commanderies.length === 6, "演示分郡 6 个（人口按郡汇总）", QX.PARAMS.commanderies.length);
})();

section("E5 · 触发季与条件白名单（纯数据，不含可执行表达式）");
(function () {
  var good = QX.validateEventDef(baseEvent({ trigger: { seasons: [2, 3], minTurn: 2, maxTurn: 8,
    chance: 0.35, once: false, conditions: [
      { type: "resource", key: "grain", op: ">=", value: 50 },
      { type: "nation", key: "楚", op: "==", value: 1 },
      { type: "flag", key: "prestige", op: "<=", value: 80 },
      { type: "policy", key: "gengzhan", value: 1 }
    ] } }));
  ok(good.ok, "合法触发器通过", good.errors.join("；"));
  expectFail(baseEvent({ trigger: { seasons: [7] } }), /seasons\[0\]/, "非法季节值被拒（0..3）");
  expectFail(baseEvent({ trigger: { chance: 2 } }), /chance/, "chance 越界被拒");
  expectFail(baseEvent({ trigger: { chance: -0.1 } }), /chance/, "负 chance 被拒");
  expectFail(baseEvent({ trigger: { minTurn: 0 } }), /minTurn/, "minTurn = 0 被拒");
  expectFail(baseEvent({ trigger: { maxTurn: 1.5 } }), /maxTurn/, "maxTurn 非整数被拒");
  expectFail(baseEvent({ trigger: { once: "yes" } }), /once/, "once 非布尔被拒");
  expectFail(baseEvent({ trigger: { seasons: "秋" } }), /seasons 必须是数组/, "seasons 非数组被拒");
  expectFail(baseEvent({ trigger: { weather: 1 } }), /未知字段/, "触发器未知字段被拒");
  expectFail(baseEvent({ trigger: "每逢秋收" }), /trigger 必须是对象/, "trigger 非对象被拒");
  expectFail(baseEvent({ trigger: { conditions: { type: "resource" } } }), /conditions 必须是数组/, "conditions 非数组被拒");
  expectFail(baseEvent({ trigger: { conditions: [{ type: "script" }] } }), /type 未知/, "未知条件类型被拒");
  expectFail(baseEvent({ trigger: { conditions: [{ type: "resource", key: "grain", op: "~=", value: 1 }] } }),
    /op 未知/, "未知比较符被拒");
  expectFail(baseEvent({ trigger: { conditions: [{ type: "resource", key: "grain", op: ">=", value: "50" }] } }),
    /value 必须是数字/, "字符串 value 被拒（不得当表达式）");
  expectFail(baseEvent({ trigger: { conditions: [{ type: "resource", op: ">=", value: 1 }] } }),
    /key 必须是非空字符串/, "缺 key 被拒");
  expectFail(baseEvent({ trigger: { conditions: [{ type: "resource", key: "grain", op: ">=" }] } }),
    /value 缺失/, "有 op 却缺 value 被拒");
  expectFail(baseEvent({ trigger: { conditions: [{ type: "resource", key: "mana", op: ">=", value: 1 }] } }),
    /key 未知资源/, "未知资源 key 被拒");
  expectFail(baseEvent({ trigger: { conditions: ["a==1"] } }), /不是对象/, "字符串条件被拒");
  expectFail(baseEvent({ trigger: { conditions: [{ type: "resource", key: "grain", op: ">=", value: 1, code: "1+1" }] } }),
    /含契约外字段/, "条件里的 code 字段被拒（不能借道混进可执行内容）");
})();

section("E6 · 绝不把任意文本执行成代码");
(function () {
  var src = fs.readFileSync(path.join(__dirname, "..", "qunxiong-main-ui.design", "assets", "qx-core.js"), "utf8");
  var scan = [
    [/\beval\s*\(/, "eval("],
    [/new\s+Function\s*\(/, "new Function("],
    [/\bsetTimeout\s*\(/, "setTimeout("],
    [/\bwith\s*\(/, "with("]
  ];
  var hits = [];
  scan.forEach(function (p) { if (p[0].test(src)) hits.push(p[1]); });
  ok(hits.length === 0, "qx-core.js 内无 eval / new Function / 定时器 / with（骨架层不引入任何代码执行）", hits.join(","));
  var C = QX.eventContract();
  /* 注入串只作为数据穿过校验器，原样保留，不执行 */
  var payloads = [
    "<script>globalThis.pwned=1</script>",
    "\"><img src=x onerror=\"globalThis.pwned=1\">",
    "</textarea><script>1</script>",
    "${globalThis.pwned=1}",
    "process.exit(1)",
    "require('fs')"
  ];
  var leak = false, kept = true, lenRejected = 0;
  payloads.forEach(function (p, i) {
    var def = baseEvent({
      id: "inject" + i, title: "标题" + p, text: "正文" + p,
      options: [
        { id: "a", label: "选项" + p, desc: "说明" + p, eff: { silver: -1, reason: "缘由" + p } },
        { id: "b", label: "另一", desc: "d", eff: { reason: "p" } }
      ]
    });
    var r = QX.validateEventDef(def);
    /* 超长注入串按长度上限被拒（正常长度检查，不是执行问题） */
    if (!r.ok) {
      if (!r.errors.every(function (m) { return /字|上限|1\.\./.test(m); })) kept = false;
      lenRejected++;
    }
    /* 无论通过与否，文本都原样保留在归一化结果里：不改写、不截断、不丢 */
    if (r.normalized) {
      if (r.normalized.text.indexOf(p) < 0) kept = false;
      if (!r.normalized.options[0].effects.reason || r.normalized.options[0].effects.reason.indexOf(p) < 0) kept = false;
      if (r.normalized.options[0].label.indexOf(p) < 0) kept = false;
    }
    if (typeof globalThis.pwned !== "undefined") leak = true;
  });
  ok(!leak, "注入串未造成任何执行（globalThis 未被污染）");
  ok(kept, "注入串被原样保留为纯数据（不删不改不执行）");
  ok(lenRejected === 1, "超长注入串按长度上限被拒（" + lenRejected + " 条），而非被接受或执行");
  /* 注入串不能借道绕过目标白名单 */
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", effects: { cmd: "<script>1</script>" } },
    { id: "b", label: "乙", desc: "d", effects: {} }] }), /未知郡/, "注入串作为人口落点同样被白名单拦下");
  expectFail(baseEvent({ options: [{ id: "a", label: "甲", desc: "d", effects: { rel: { "<script>": 5 } } },
    { id: "b", label: "乙", desc: "d", effects: {} }] }), /未知国家/, "注入串作为关系目标同样被拦下");
  ok(C.effectKeys.indexOf("fn") < 0 && C.effectKeys.indexOf("script") < 0 && C.effectKeys.indexOf("code") < 0,
    "契约效果白名单里没有 fn/script/code 之类的可执行字段", C.effectKeys.join(","));
})();

section("E7 · 归一化与既有运行时的双向桥接（现行朝议零改动可回放）");
(function () {
  var all = QX.PARAMS.events.slice();
  var st = QX.flow.newGame(memStorage(), {});
  all = all.concat(st.deliberations);
  var bad = [], legacyCount = 0;
  all.forEach(function (e) {
    var norm = QX.normalizeEventDef(e);
    if (norm.legacy) legacyCount++;
    var rt = QX.eventToRuntime(norm.def);
    if (rt.title !== e.title || rt.text !== e.text) bad.push(e.id + " 标题/正文被改");
    if (rt.options.length !== e.options.length) bad.push(e.id + " 选项数被改");
    e.options.forEach(function (o) {
      var back = null;
      for (var i = 0; i < rt.options.length; i++) if (rt.options[i].id === o.id) back = rt.options[i];
      if (!back) { bad.push(e.id + ":" + o.id + " 选项丢失"); return; }
      if (back.label !== o.label || back.desc !== o.desc) bad.push(e.id + ":" + o.id + " 文案被改");
      if (canon(back.eff) !== canon(o.eff || {})) bad.push(e.id + ":" + o.id + " eff 不可逆 " + canon(back.eff) + " ≠ " + canon(o.eff || {}));
    });
  });
  ok(bad.length === 0, "现行 " + all.length + " 项事件/朝议「声明形 → 运行时 eff」无损往返", bad.slice(0, 4).join(" | "));
  ok(legacyCount === all.length, "全部识别为 v1 内联 eff 形状（兼容既有硬编码）", legacyCount + "/" + all.length);
  /* 桥接产物能直接喂给既有 resolveDeliberation（不新增执行路径） */
  var g = QX.flow.newGame(memStorage(), {});
  var d0 = QX.pendingDeliberations(g)[0];
  var bridged = QX.eventToRuntime(QX.normalizeEventDef(d0).def);
  var injected = JSON.parse(JSON.stringify(g));
  injected.deliberations[0].options = bridged.options;
  var r = QX.resolveDeliberation(injected, d0.id, bridged.options[0].id);
  ok(r.ok, "桥接后的选项可被既有 resolveDeliberation 执行", r.error);
  var ref = QX.resolveDeliberation(g, d0.id, d0.options[0].id);
  ok(canon(QX.qin(r.state)) === canon(QX.qin(ref.state)), "桥接执行结果与原选项完全一致");
  /* 单个 eff 提取入口 */
  var one = QX.optionToRuntimeEff(QX.normalizeEventDef(baseEvent()).def, "a");
  ok(canon(one) === canon(baseEvent().options[0].eff), "optionToRuntimeEff 精确还原单个选项");
  ok(QX.optionToRuntimeEff(QX.normalizeEventDef(baseEvent()).def, "zzz") === null, "未知选项 id → null");
})();

console.log("\n──────────────────────────────");
console.log("通过 " + passed + " 项，失败 " + failures + " 项");
process.exit(failures ? 1 : 0);
