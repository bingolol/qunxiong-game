/* 依赖差集分析：turnflow 用到但拿不到的名字
 * 会话：opencode · MODULE_SPLIT_TURNFLOW_20261017
 * 跑法：node check-deps.js
 */
"use strict";
const fs = require("fs");
const path = require("path");

const tf = fs.readFileSync("out/qx-turnflow.js", "utf8");
const dir = path.resolve("sandbox/new/assets");

/* turnflow 里所有 identifier( 调用名 */
const calls = new Set();
for (const m of tf.matchAll(/(^|[^\w.$])([a-zA-Z_$][\w$]*)\s*\(/g)) calls.add(m[2]);

/* 各依赖模块的导出面 */
const deps = ["qx-params.js", "qx-util.js", "qx-save.js", "qx-settle.js"];
const avail = new Set();
const perModule = {};
for (const f of deps) {
  const p = path.join(dir, f);
  if (!fs.existsSync(p)) continue;
  Object.keys(require.cache).forEach((k) => delete require.cache[k]);
  const ks = Object.keys(require(p));
  perModule[f] = ks;
  ks.forEach((n) => avail.add(n));
}

/* turnflow 内部自有声明 */
const own = new Set();
for (const m of tf.matchAll(/function\s+([a-zA-Z_$][\w$]*)\s*\(/g)) own.add(m[1]);
for (const m of tf.matchAll(/\b(?:var|let|const)\s+([a-zA-Z_$][\w$]*)\s*=/g)) own.add(m[1]);
/* 已在头部解包出来的注入别名 */
for (const m of tf.matchAll(/\b([a-zA-Z_$][\w$]*)\s*=\s*(?:[PUV]\.|S\.)/g)) own.add(m[1]);
for (const m of tf.matchAll(/,\s*([a-zA-Z_$][\w$]*)\s*=\s*S\./g)) own.add(m[1]);

const JSBUILTIN = new Set(["if", "for", "while", "switch", "catch", "function", "return", "typeof",
  "new", "Array", "Object", "Math", "JSON", "String", "Number", "Boolean", "Date", "Error",
  "parseInt", "parseFloat", "isNaN", "isFinite", "require", "factory", "root", "module", "exports",
  "import", "export", "let", "const", "var", "in", "of", "do", "else", "try", "throw", "this"]);

const missing = [...calls].filter((n) => !own.has(n) && !avail.has(n) && !JSBUILTIN.has(n)).sort();

console.log("=== A. turnflow 用到但拿不到的名字 (" + missing.length + ") ===");
missing.forEach((n) => console.log("   * " + n));

/* B. turnflow 用到的、且存在于 qx-settle 导出面的名字（= 应解包的 S 侧成员）*/
const needS = [...calls].filter((n) => perModule["qx-settle.js"].includes(n)).sort();
const declaredS = new Set();
const headBlock = tf.slice(0, tf.indexOf("/* ══════") > 0 ? tf.indexOf("/* ══════") : 3000);
for (const m of headBlock.matchAll(/([a-zA-Z_$][\w$]*)\s*=\s*S\./g)) declaredS.add(m[1]);
for (const m of headBlock.matchAll(/([a-zA-Z_$][\w$]*)\s*=\s*[PUV]\./g)) declaredS.add(m[1]);

console.log("\n=== B. turnflow 用到、且 qx-settle 已导出的成员（应全部解包）===");
for (const n of needS) {
  console.log("   " + (declaredS.has(n) ? "[已解包] " : "[**缺解包**] ") + n);
}
console.log("   小计: 需要 " + needS.length + " / 已解包 " + needS.filter((n) => declaredS.has(n)).length);

console.log("\n=== C. 逐个缺失判定 ===");
const settleSrc = fs.readFileSync(path.join(dir, "qx-settle.js"), "utf8");
const oldSettle = fs.readFileSync(path.resolve("sandbox/old/assets/qx-settle.js"), "utf8");
for (const n of missing) {
  const inNow = new RegExp("function\\s+" + n + "\\s*\\(").test(settleSrc) || new RegExp("\\bvar\\s+" + n + "\\s*=").test(settleSrc);
  const inOld = new RegExp("function\\s+" + n + "\\s*\\(").test(oldSettle) || new RegExp("\\bvar\\s+" + n + "\\s*=").test(oldSettle);
  console.log("   " + n.padEnd(20) + " settle现:" + (inNow ? "有" : "无") + "  settle原:" + (inOld ? "有" : "无") +
    "  → " + (inNow ? "**需新增导出**" : (inOld ? "已被搬走，需改为从 turnflow 内部提供" : "*** 真缺实现 ***")));
}

console.log("\n=== D. 各依赖模块导出面 ===");
for (const f of Object.keys(perModule)) console.log("  " + f.padEnd(18) + perModule[f].length + " 键: " + perModule[f].join(", "));

process.exit(missing.length || needS.some((n) => !declaredS.has(n)) ? 1 : 0);