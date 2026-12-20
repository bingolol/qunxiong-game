/* qx-turnflow.js 自由标识符分析（acorn 作用域链）
 * 会话：opencode · MODULE_SPLIT_TURNFLOW_20261017
 *
 * 回答一个问题：**搬运后的 turnflow 需要哪些外部注入？**
 * 复用 b1-staging/qa/E/free-identifiers.js 的作用域规则实现（var/函数声明函数级提升、
 * 嵌套函数新作用域、非计算属性不算标识符读、声明处不算读）。
 *
 * 跑法：node --expose-internals analyze-deps.js <待分析的 js 路径>
 */
"use strict";
const fs = require("fs");
const acorn = require("internal/deps/acorn/acorn/dist/acorn");

const target = process.argv[2];
if (!target) { console.error("用法: node --expose-internals analyze-deps.js <file.js>"); process.exit(1); }
const src = fs.readFileSync(target, "utf8");
const ast = acorn.parse(src, { ecmaVersion: 2020, locations: true });

/* JS 全局 + 浏览器全局，视为不需要注入 */
const GLOBALS = new Set([
  "Object", "Array", "String", "Number", "Boolean", "Math", "JSON", "Date", "RegExp", "Error",
  "TypeError", "RangeError", "SyntaxError", "Map", "Set", "Promise", "Symbol", "BigInt",
  "console", "window", "globalThis", "self", "document", "undefined", "NaN", "Infinity",
  "isNaN", "isFinite", "parseInt", "parseFloat", "setTimeout", "clearTimeout",
  "require", "module", "exports", "process", "Buffer", "Function", "Proxy", "Reflect",
  "Object_", "this", "arguments"
]);

function analyze(node, scope) {
  const push = (name) => { if (!scope.has(name)) scope.set(name, null); };

  /* 先建声明，再递归，避免顺序影响 */
  const hoist = (n) => {
    if (!n || typeof n.type !== "string") return;
    switch (n.type) {
      case "VariableDeclaration":
        for (const d of n.declarations) { if (d.id && d.id.type === "Identifier") push(d.id.name); }
        break;
      case "FunctionDeclaration":
        if (n.id) push(n.id.name);
        break;
      case "FunctionExpression":
      case "ArrowFunctionExpression":
        if (n.id && n.id.name) push(n.id.name);
        for (const p of n.params) if (p.type === "Identifier") push(p.name);
        break;
      case "CatchClause":
        if (n.param && n.param.type === "Identifier") push(n.param.name);
        break;
      case "ClassDeclaration":
        if (n.id) push(n.id.name);
        break;
      case "ImportDeclaration":
        for (const s of n.specifiers) push(s.local.name);
        break;
    }
  };
  /* 第一遍：本作用域直接声明 */
  hoist(node);
  if (node.body && node.body.type === "BlockStatement") {
    for (const st of node.body.body) hoist(st);
    if (node.params) for (const p of node.params) if (p.type === "Identifier") push(p.name);
  }
  const scope2 = new Map(scope);

  const read = (name, node) => {
    if (name === "undefined") return;
    if (!scope2.has(name)) scope2.set(name, node.loc ? node.loc.start.line : null);
  };

  const walk = (n) => {
    if (!n || typeof n.type !== "string") return;
    switch (n.type) {
      case "Identifier":
        read(n.name, n);
        return;
      case "MemberExpression":
        /* 非计算属性名不是标识符读 */
        if (n.computed) walk(n.property); else if (n.property && n.property.type === "Identifier") { /* skip */ }
        walk(n.object);
        return;
      case "Property":
        if (n.computed) walk(n.key);
        walk(n.value);
        return;
      case "FunctionDeclaration":
      case "FunctionExpression":
      case "ArrowFunctionExpression": {
        const inner = new Map(scope2);
        const pre = new Map();
        hoist(n);
        for (const p of n.params) if (p.type === "Identifier") pre.set(p.name, null);
        for (const [k, v] of pre) inner.set(k, v);
        /* 函数体内声明也要进 inner */
        const decl = new Map();
        const collect = (m) => {
          if (!m || typeof m.type !== "string") return;
          if (m.type === "VariableDeclaration") for (const d of m.declarations) if (d.id && d.id.type === "Identifier") decl.set(d.id.name, null);
          if (m.type === "FunctionDeclaration" && m.id) decl.set(m.id.name, null);
          if (m.type === "FunctionDeclaration" && m.body) m.body.body.forEach(collect);
        };
        if (n.body && n.body.type === "BlockStatement") n.body.body.forEach(collect);
        for (const [k, v] of decl) inner.set(k, v);
        for (const k of Object.keys(inner)) {
          if (k === n.id && n.id) inner.delete(k);
        }
        walkInner(n.body, inner);
        return;
      }
      case "BlockStatement":
        n.body.forEach(walk);
        return;
      case "VariableDeclarator":
        walk(n.init);
        if (n.id && n.id.type !== "Identifier") walk(n.id);
        return;
      case "LabeledStatement":
        walk(n.body);
        return;
      case "IfStatement": walk(n.test); walk(n.consequent); if (n.alternate) walk(n.alternate); return;
      case "ForStatement": if (n.init) walk(n.init); if (n.test) walk(n.test); if (n.update) walk(n.update); walk(n.body); return;
      case "ForInStatement": walk(n.left); walk(n.right); walk(n.body); return;
      case "ForOfStatement": walk(n.left); walk(n.right); walk(n.body); return;
      case "WhileStatement": walk(n.test); walk(n.body); return;
      case "DoWhileStatement": walk(n.body); walk(n.test); return;
      case "SwitchStatement": walk(n.discriminant); n.cases.forEach((c) => c.consequent.forEach(walk)); return;
      case "TryStatement": if (n.block) n.block.body.forEach(walk); if (n.handler) walk(n.handler); if (n.finalizer) n.finalizer.body.forEach(walk); return;
      case "CatchClause": if (n.param && n.param.type === "Identifier") push(n.param.name); if (n.body) n.body.body.forEach(walk); return;
      case "ReturnStatement": if (n.argument) walk(n.argument); return;
      case "ThrowStatement": if (n.argument) walk(n.argument); return;
      case "BinaryExpression": case "LogicalExpression": walk(n.left); walk(n.right); return;
      case "AssignmentExpression": case "UnaryExpression": case "UpdateExpression": walk(n.argument); return;
      case "ConditionalExpression": walk(n.test); walk(n.consequent); walk(n.alternate); return;
      case "SequenceExpression": n.expressions.forEach(walk); return;
      case "CallExpression": case "NewExpression": walk(n.callee); n.arguments.forEach(walk); return;
      case "ArrayExpression": n.elements.forEach(walk); return;
      case "ObjectExpression": n.properties.forEach(walk); return;
      case "Program": n.body.forEach(walk); return;
      case "ExpressionStatement": case "EmptyStatement": case "DebuggerStatement": return;
      case "VariableDeclaration": n.declarations.forEach(walk); return;
      case "ClassDeclaration": if (n.superClass) walk(n.superClass); if (n.body) n.body.body.forEach(walk); return;
      case "ExportNamedDeclaration": if (n.declaration) walk(n.declaration); return;
      default:
        for (const k of Object.keys(n)) {
          const v = n[k];
          if (Array.isArray(v)) v.forEach((x) => { if (x && typeof x.type === "string") walk(x); });
          else if (v && typeof v.type === "string") walk(v);
        }
    }
  };
  const walkInner = (body, inner) => {
    const saved = scope2;
    for (const [k, v] of Object.entries(inner)) { if (!scope2.has(k)) scope2.set(k, v); }
    if (body && body.type === "BlockStatement") body.body.forEach(walk);
    else walk(body);
    scope2.clear();
    for (const [k, v] of saved) scope2.set(k, v);
  };

  if (node.type === "Program") node.body.forEach(walk);
  else walk(node);
}

const scope = new Map();
analyze(ast, scope);

const free = [...scope.entries()]
  .filter(([name]) => !GLOBALS.has(name))
  .map(([name, line]) => ({ name, line }))
  .sort((a, b) => (a.line || 0) - (b.line || 0));

console.log("待注入的自由标识符 (" + free.length + " 个) —— " + target);
for (const f of free) console.log("  " + f.name + (f.line ? "   (首读 L" + f.line + ")" : ""));