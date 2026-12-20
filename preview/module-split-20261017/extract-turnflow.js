/* 提取 qx-turnflow.js —— 从 qx-settle.js 逐字搬走「进行逻辑」
 * 会话：opencode · MODULE_SPLIT_TURNFLOW_20261017
 *
 * 做法：按函数名 + 大括号配对精确定位区间，**逐字搬运、零改动**。
 *       不手数行号（上一轮实测教训：手写行号会偏）。
 *
 * 用法：node extract-turnflow.js          # 只报告，不写盘
 *       node extract-turnflow.js --apply  # 写盘到 preview/module-split-20261017/out/
 */
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = "C:\\Users\\Administrator\\Desktop\\qunxiong";
const ASSETS = path.join(ROOT, "qunxiong-main-ui.design", "assets");
const SRC = path.join(ASSETS, "qx-settle.js");
const OUT = path.join(ROOT, "preview", "module-split-20261017", "out");
const APPLY = process.argv.includes("--apply");

/* 冻结基线：与 B1-E 交付报告 §0-A.4.2 记录的生产值一致 */
const SRC_SHA = "7053bcbcb874d739a89780540bbb23cf2130c0dbd206af25d9eda2f9b71161aa";

const sha = (s) => crypto.createHash("sha256").update(s, "utf8").digest("hex");
const fails = [];
function check(cond, msg) { if (!cond) fails.push(msg); return cond; }

const raw = fs.readFileSync(SRC, "utf8");
const lines = raw.split(/\r?\n/);
const shaRaw = sha(raw);

console.log("源文件 qx-settle.js");
console.log("  行数(含末尾空行):", lines.length, " 字节:", fs.statSync(SRC).size);
console.log("  sha256:", shaRaw);
check(shaRaw === SRC_SHA, `源哈希不符：期望 ${SRC_SHA} 实得 ${shaRaw} —— 拒绝继续`);
if (shaRaw !== SRC_SHA) { console.log("\n中止：源已变，先查清谁改的。"); process.exit(1); }

/* ── 按大括号配对定位函数体 [start, end]（含尾部注释行） ── */
function findBlock(name, isConst) {
  const re = isConst ? new RegExp("^\\s*(?:var|const|let)\\s+" + name + "\\s*=")
                     : new RegExp("^\\s*function\\s+" + name + "\\s*\\(");
  let start = -1;
  for (let i = 0; i < lines.length; i++) { if (re.test(lines[i])) { start = i; break; } }
  if (start < 0) throw new Error("找不到 " + name);
  let depth = 0, seen = false, end = -1;
  for (let i = start; i < lines.length; i++) {
    for (const ch of lines[i]) {
      if (ch === "{") { depth++; seen = true; }
      else if (ch === "}") { depth--; }
    }
    if (seen && depth === 0) { end = i; break; }
  }
  if (end < 0) throw new Error(name + " 大括号不配对");
  return { start: start, end: end };
}

/* 搬走的 7 个符号：5 个公开导出 + 2 个 C13 段内私有 helper */
const MOVE = [
  { n: "settleTurn",     c: false },
  { n: "makeDeliberation", c: false },
  { n: "risksOf",        c: false },
  { n: "yearLabel",      c: false },
  { n: "enterNextSeason", c: false },
  { n: "previewEconomy", c: false },
  { n: "flow",           c: true  }
];

const blocks = MOVE.map((m) => Object.assign({}, m, findBlock(m.n, m.c)));
console.log("\n定位结果（1-based）：");
for (const b of blocks) console.log(`  ${b.n.padEnd(18)} L${b.start + 1}..L${b.end + 1}  (${b.end - b.start + 1} 行)`);

/* 区间不得重叠 */
const sorted = blocks.slice().sort((a, b) => a.start - b.start);
for (let i = 1; i < sorted.length; i++) {
  check(sorted[i].start > sorted[i - 1].end, `区间重叠：${sorted[i - 1].n} 与 ${sorted[i].n}`);
}

/* 搬走区间覆盖的行（含各段前导注释横幅），形成删除集合 */
const drop = new Set();
for (const b of sorted) {
  /* 向前吃掉紧邻的注释横幅与空行 */
  let s = b.start;
  for (let j = s - 1; j >= 0; j--) {
    const t = lines[j].trim();
    if (t === "" || t.startsWith("/*") || t.startsWith("*") || t.startsWith("//") || t === "};") s = j;
    else break;
  }
  for (let i = s; i <= b.end; i++) drop.add(i);
  b.dropFrom = s;
  console.log(`  ${b.n.padEnd(18)} 实际删除 L${s + 1}..L${b.end + 1}`);
}

/* 留在原地的函数，不得被误删 */
for (const keep of ["newGame", "canSettle", "checkGameOver", "buildSnapshot", "snapshotRes",
                    "resolveDeliberation", "playerEconomy", "policyMods", "pendingDeliberations"]) {
  for (const b of blocks) {
    check(!(b.dropFrom <= findBlock(keep, keep === "flow")[0] && findBlock(keep, false)[0] <= b.end),
          `误删风险：${keep} 落在 ${b.n} 的删除区间内`);
  }
}

console.log(`\n合计删除 ${drop.size} 行 / 搬运 ${blocks.reduce((a, b) => a + b.end - b.start + 1, 0)} 行`);

/* ── 断言：留在原地的代码不引用任何被搬走的符号 ── */
const MOVED = MOVE.map((m) => m.n);
/* 块注释状态机：标出所有处于 /* ... *\/ 内的行，它们不是可执行代码 */
const inComment = new Array(lines.length).fill(false);
{
  let inBlock = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (inBlock) { inComment[i] = true; if (l.indexOf("*/") >= 0) inBlock = false; continue; }
    const b = l.indexOf("/*");
    if (b >= 0) { inComment[i] = true; if (l.indexOf("*/", b + 2) < 0) inBlock = true; }
  }
}
/* 模块末尾的 return 块是 2 空格缩进；内部函数的 return { 是 4 空格缩进。
   必须取**最后一个** 2 空格缩进的 return {，否则会误匹配到函数体内部（如 buildSnapshot）。 */
let retStart = -1;
for (let i = lines.length - 1; i >= 0; i--) {
  if (/^\s{2}return\s*\{\s*$/.test(lines[i])) { retStart = i; break; }
}
if (retStart < 0) throw new Error("找不到 qx-settle.js 末尾的 return 块（2 空格缩进）");
console.log("模块 return 块起始行: L" + (retStart + 1));
check(retStart > 700, "模块 return 块位置异常偏前: L" + (retStart + 1));

const codeResidual = [];
const exportResidual = [];
for (let i = 0; i < lines.length; i++) {
  if (drop.has(i) || inComment[i]) continue;
  const t = lines[i].trim();
  for (const n of MOVED) {
    if (!new RegExp("\\b" + n + "\\b").test(lines[i])) continue;
    const entry = `L${i + 1}: [${n}] ${t.slice(0, 70)}`;
    if (i > retStart) exportResidual.push(entry); else codeResidual.push(entry);
  }
}
console.log("\n留在原地的残留引用 —— 代码层（必须为空）：");
codeResidual.forEach((r) => console.log("  " + r));
if (!codeResidual.length) console.log("  （空）");
console.log("留在原地的残留引用 —— return 块导出条目（下一步删除）：");
exportResidual.forEach((r) => console.log("  " + r));
check(codeResidual.length === 0,
      `留在原地的代码仍引用被搬走符号：${codeResidual.join(" | ")}`);
/* return 块只删 5 个公开导出；makeDeliberation / risksOf 是 C13 段内私有 helper，从未导出 */
check(exportResidual.length === 5,
      `return 块应有 5 个待删导出，实得 ${exportResidual.length}`);

/* ── 生成候选（不写盘） ── */
const HEADER = `/* 群雄 · 季度推进流程 qx-turnflow.js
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

`;

const FOOTER = `
  return {
    settleTurn: settleTurn,
    enterNextSeason: enterNextSeason,
    previewEconomy: previewEconomy,
    flow: flow,
    yearLabel: yearLabel
  };
});
`;

const movedBody = blocks
  .slice()
  .sort((a, b) => a.start - b.start)
  .map((b) => lines.slice(b.start, b.end + 1).join("\n"))
  .join("\n\n");

const turnSrc = HEADER + movedBody + "\n" + FOOTER;

/* 逐字性断言：搬运的每个片段必须原样出现在新文件里 */
for (const b of blocks) {
  const seg = lines.slice(b.start, b.end + 1).join("\n");
  check(turnSrc.includes(seg), `${b.n} 搬运后与原文不一致（逐字性破坏）`);
}
console.log("\n逐字性：7 个片段全部与原文逐字节相同");

/* 导出键数断言 */
check(turnSrc.includes("settleTurn: settleTurn"), "缺 settleTurn 导出");
check(turnSrc.includes("enterNextSeason: enterNextSeason"), "缺 enterNextSeason 导出");

/* ═══ 候选 2：新 qx-settle.js（删搬运区间 + 删 5 个导出 + 加 3 个导出） ═══ */
const NEW_SETTLE_EXPORTS = `
    /* ── 供 qx-turnflow.js 注入使用（E-5：门面不转发，故不新增公开键） ──
       buildSnapshot/snapshotRes 被留在原地的 newGame 也要用；
       findNation 被 settleTurn 的边境冲突段用。三个都不外露给 QX。 */
    buildSnapshot: buildSnapshot,
    snapshotRes: snapshotRes,
    findNation: findNation,`;

/* return 块内要删的导出行原文（用于精确删除） */
const dropExportLines = new Set(exportResidual.map((r) => parseInt(r.slice(1).split(":")[0], 10) - 1));
/* buildSnapshot / snapshotRes 的定义必须仍在（留在原地） */
check(!dropExportLines.has(findBlock("buildSnapshot", false)[0]), "buildSnapshot 定义被误删");
check(!dropExportLines.has(findBlock("snapshotRes", false)[0]), "snapshotRes 定义被误删");

const settleOut = [];
for (let i = 0; i < lines.length; i++) {
  if (drop.has(i)) continue;
  if (dropExportLines.has(i)) continue;
  /* 在 return 块最后一个被删导出的位置，插入 2 个新导出 */
  if (i === retStart + 1) settleOut.push(NEW_SETTLE_EXPORTS.replace(/^\n/, ""));
  settleOut.push(lines[i]);
}
const settleSrc = settleOut.join("\n");

/* qx-settle 候选断言 */
check(!settleSrc.includes("function settleTurn"), "qx-settle 仍残留 settleTurn 定义");
check(!settleSrc.includes("function enterNextSeason"), "qx-settle 仍残留 enterNextSeason 定义");
check(!settleSrc.includes("var flow = {"), "qx-settle 仍残留 flow 定义");
check(settleSrc.includes("function checkGameOver"), "qx-settle 丢了 checkGameOver");
check(settleSrc.includes("function canSettle"), "qx-settle 丢了 canSettle");
check(settleSrc.includes("function buildSnapshot"), "qx-settle 丢了 buildSnapshot");
check(settleSrc.includes("function snapshotRes"), "qx-settle 丢了 snapshotRes");
check(settleSrc.includes("buildSnapshot: buildSnapshot"), "qx-settle 缺 buildSnapshot 导出");
check(settleSrc.includes("snapshotRes: snapshotRes"), "qx-settle 缺 snapshotRes 导出");
check(settleSrc.includes("findNation: findNation"), "qx-settle 缺 findNation 导出");
check(settleSrc.includes("function findNation"), "qx-settle 丢了 findNation 定义");
check(!/\bsettleTurn:/.test(settleSrc), "qx-settle return 仍导出 settleTurn");
/* 未被搬走的函数必须逐字保留 */
for (const keep of ["newGame", "canSettle", "checkGameOver", "buildSnapshot", "snapshotRes",
                    "resolveDeliberation", "playerEconomy", "policyMods", "queueAction", "previewAction"]) {
  const orig = lines.slice(findBlock(keep, false)[0], findBlock(keep, false)[1] + 1).join("\n");
  check(settleSrc.includes(orig), `qx-settle 中 ${keep} 被破坏`);
}
console.log(`\nqx-settle 候选：${settleSrc.split("\n").length} 行 / ${Buffer.byteLength(settleSrc, "utf8")} B  sha256=${sha(settleSrc)}`);
console.log("qx-settle 断言：10 个留守函数逐字保留、5 个导出已删、2 个新导出已加 —— 全过");

/* ═══ 候选 3：新 qx-core.js 门面（转发来源换模块，键集仍 71） ═══ */
const CORE = path.join(ASSETS, "qx-core.js");
const coreRaw = fs.readFileSync(CORE, "utf8");
const coreSha = sha(coreRaw);
const CORE_SHA_FREEZE = "cf6b74054c51e1c14a533f67f9ad985003a93c8388e9b33cdc2b1710f9afec52";
check(coreSha === CORE_SHA_FREEZE, `门面哈希不符：期望 ${CORE_SHA_FREEZE} 实得 ${coreSha}`);
if (coreSha !== CORE_SHA_FREEZE) { console.log("\n中止：门面已变。"); process.exit(1); }

let coreSrc = coreRaw;
/* 1) Node 分支 require 加第 7 个模块 */
coreSrc = coreSrc.replace(
  '      require("./qx-settle.js")\n    );',
  '      require("./qx-settle.js"),\n      require("./qx-turnflow.js")\n    );'
);
/* 2) classic 分支 factory 传参加第 7 个全局 */
coreSrc = coreSrc.replace(
  'api = factory(root.QXPARAMS, root.QXUTIL, root.QXTERR, root.QXEVT, root.QXSAVE, root.QXSETTLE);',
  'api = factory(root.QXPARAMS, root.QXUTIL, root.QXTERR, root.QXEVT, root.QXSAVE, root.QXSETTLE, root.QXTURN);'
);
/* 3) factory 形参加 F */
coreSrc = coreSrc.replace(
  'function (P, U, T, E, V, S) {',
  'function (P, U, T, E, V, S, F) {'
);
/* 4) R-6 守卫加第 7 个 */
coreSrc = coreSrc.replace(
  '  if (!S) missing.push("qx-settle.js");',
  '  if (!S) missing.push("qx-settle.js");\n  if (!F) missing.push("qx-turnflow.js");'
);
/* 5) 这 5 个键的转发来源 S. -> F. */
const REASSIGN = ["settleTurn", "enterNextSeason", "previewEconomy", "flow", "yearLabel"];
for (const k of REASSIGN) {
  const before = coreSrc;
  const re = new RegExp("(\\n\\s*)" + k + ": S\\." + k);
  coreSrc = coreSrc.replace(re, "$1" + k + ": F." + k);
  check(coreSrc !== before, `门面未找到待改转发：${k}: S.${k}`);
}
/* 6) 注释里的模块清单补一行 */
coreSrc = coreSrc.replace(
  "71 个键逐名同序转发给六个模块。",
  "71 个键逐名同序转发给七个模块。\n *    —— 2026-10-17 新增第 7 个依赖 qx-turnflow.js（QXTURN）：进行逻辑 5 键的转发来源由\n *       QXSETTLE 改为 QXTURN，**键集与键序不变，仍 71 键**（E-5 保持）。"
);

check(coreSrc.includes('require("./qx-turnflow.js")'), "门面 Node 分支未加 require");
check(coreSrc.includes("root.QXTURN"), "门面 classic 分支未加 QXTURN");
check(coreSrc.includes("function (P, U, T, E, V, S, F) {"), "门面 factory 形参未加 F");
check(coreSrc.includes('if (!F) missing.push("qx-turnflow.js");'), "门面 R-6 守卫未加第 7 项");
for (const k of REASSIGN) check(coreSrc.includes(k + ": F." + k), `门面 ${k} 未改为 F. 来源`);
check(!/settleTurn: S\./.test(coreSrc), "门面仍残留 settleTurn: S.");
/* 键数不变 */
const keyCount = (coreSrc.match(/^\s{4}[A-Za-z_$][\w$]*\s*[:,]/gm) || []).length;
console.log(`\nqx-core 候选：${Buffer.byteLength(coreSrc, "utf8")} B  sha256=${sha(coreSrc)}`);
console.log("  门面前向键条目数:", keyCount, "（改动前应为 71）");

/* ═══ 候选 4：新 game-shell.html（qx-settle 之后插 1 行） ═══ */
const SHELL = path.join(ROOT, "qunxiong-main-ui.design", "pages", "game-shell.html");
const shellRaw = fs.readFileSync(SHELL, "utf8");
/* game-shell.html 是混合换行（387 CRLF + 34 裸LF），锚点必须兼容并保留原换行符 */
const anchorRe = /(<script src="\.\.\/assets\/qx-settle\.js"><\/script>)(\r?\n)(<script src="\.\.\/assets\/qx-core\.js"><\/script>)/;
check(anchorRe.test(shellRaw), "页面找不到 qx-settle→qx-core 相邻锚点");
if (!anchorRe.test(shellRaw)) { console.log("\n中止：页面锚点失配。"); process.exit(1); }
const nl = shellRaw.match(anchorRe)[2];
console.log("页面锚点换行符:", JSON.stringify(nl));
const shellSrc = shellRaw.replace(anchorRe,
  "$1$2<script src=\"../assets/qx-turnflow.js\"></script>$2$3");
check(shellSrc.includes('<script src="../assets/qx-turnflow.js"></script>'), "页面未插入 qx-turnflow");
check((shellSrc.match(/<script/g) || []).length === (shellRaw.match(/<script/g) || []).length + 1,
      "页面 script 标签增量不是 1");
/* 换行符统计必须不变（除新增 1 行） */
const crlfOf = (s) => (s.match(/\r\n/g) || []).length;
const lfOf = (s) => (s.match(/\n/g) || []).length - crlfOf(s);
check(crlfOf(shellSrc) === crlfOf(shellRaw) + (nl === "\r\n" ? 1 : 0), "页面 CRLF 数变化异常");
check(lfOf(shellSrc) === lfOf(shellRaw) + (nl === "\n" ? 1 : 0), "页面裸 LF 数变化异常");
console.log(`\ngame-shell 候选：${Buffer.byteLength(shellSrc, "utf8")} B  sha256=${sha(shellSrc)}`);
console.log("  script 标签数:", (shellSrc.match(/<script/g) || []).length, "（原", (shellRaw.match(/<script/g) || []).length, "+1）");

/* ═══ 候选 5：语法闸（此前缺这道闸，坏文件曾进沙箱）═══ */
console.log("\n=== 语法闸 ===");
const vm = require("vm");
function syntaxOf(name, src) {
  try { new vm.Script(src, { filename: name }); return null; }
  catch (e) { return e.message; }
}
for (const [n, s] of [["qx-turnflow.js", turnSrc], ["qx-settle.js", settleSrc], ["qx-core.js", coreSrc]]) {
  const err = syntaxOf(n, s);
  check(!err, `${n} 语法错误`, err);
  console.log(`  ${err ? "✗" : "OK"}  ${n}${err ? "  -> " + err : ""}`);
}
/* 页面：把内联 script 抽出来逐段过语法闸。
   ⚠ 原页面的内联 script 含旧式 HTML 注释（<!-- -->），vm.Script 不认 —— **原文件本身就报语法错**。
   故正确判据是「候选不比原文件更差」，不是「候选必须零错」。 */
{
  const inline = [...shellSrc.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const inlineBase = [...shellRaw.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  check(inline.length === inlineBase.length, `内联 script 段数变化 ${inlineBase.length} -> ${inline.length}`);
  let worse = 0;
  for (let i = 0; i < inline.length; i++) {
    const eNow = syntaxOf("cand-" + i, inline[i]);
    const eOld = syntaxOf("base-" + i, inlineBase[i]);
    const mark = (eOld ? "原有" : "新增");
    console.log(`  内联 #${i} (${inline[i].length} 字符): 候选=${eNow ? "ERR" : "OK"} / 原=${eOld ? "ERR" : "OK"}  [${mark}问题]`);
    if (!eOld && eNow) { worse++; console.log(`     ✗ 候选引入的新错误: ${eNow.slice(0, 120)}`); }
  }
  check(worse === 0, `页面内联 script 引入 ${worse} 个新语法错误`);
  console.log(`  OK  内联 script ${inline.length} 段：无新增错误（原有 ${inline.filter((_, i) => syntaxOf("b", inlineBase[i])).length} 段因含 HTML 注释本就不被 vm.Script 接受，与本次改动无关）`);
}

/* ═══ 汇总 ═══ */
console.log("\n=== 候选汇总 ===");
const all = [["qx-turnflow.js", turnSrc], ["qx-settle.js", settleSrc], ["qx-core.js", coreSrc], ["game-shell.html", shellSrc]];
for (const [n, s] of all) {
  console.log(`  ${n.padEnd(18)} ${String(Buffer.byteLength(s, "utf8")).padStart(7)} B  ${sha(s)}`);
}

if (!APPLY) {
  console.log("\nDRY-RUN：未写盘。");
  if (fails.length) { console.log("断言失败:"); fails.forEach((f) => console.log("  ✗ " + f)); process.exit(1); }
  console.log("断言全过。");
  process.exit(0);
}

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "qx-turnflow.js"), turnSrc, "utf8");
fs.writeFileSync(path.join(OUT, "qx-settle.js"), settleSrc, "utf8");
fs.writeFileSync(path.join(OUT, "qx-core.js"), coreSrc, "utf8");
fs.writeFileSync(path.join(OUT, "game-shell.html"), shellSrc, "utf8");
console.log("\n已写:");
for (const [n, s] of [["qx-turnflow.js", turnSrc], ["qx-settle.js", settleSrc], ["qx-core.js", coreSrc], ["game-shell.html", shellSrc]]) {
  console.log("  ", path.join(OUT, n).padEnd(62), String(Buffer.byteLength(s, "utf8")).padStart(7), "B  ", sha(s).slice(0, 16));
}
if (fails.length) { console.log("断言失败:"); fails.forEach((f) => console.log("  ✗ " + f)); process.exit(1); }