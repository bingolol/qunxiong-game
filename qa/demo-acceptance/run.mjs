import path from "node:path";
import os from "node:os";
import { mkdirSync, writeFileSync, rmSync, existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { QA, sleep } from "./lib/harness.mjs";
import { STEPS } from "./lib/cases.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..");
const PAGE = path.join(REPO, "qunxiong-main-ui.design", "pages", "game-shell.html");
const PAGE_URL = "file:///" + PAGE.replace(/\\/g, "/");

const argv = process.argv.slice(2);
function flag(name) { return argv.includes("--" + name); }
function opt(name) {
  const hit = argv.find((a) => a.startsWith("--" + name + "="));
  return hit ? hit.slice(name.length + 3) : null;
}

const LABELS = { pass: "通过", fail: "失败", waiting: "等待实现", manual: "待白盒/人工", skip: "跳过" };

function stamp(d) {
  const p = (n) => String(n).padStart(2, "0");
  return "" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
}

function writeReports(runDir, report) {
  writeFileSync(path.join(runDir, "report.json"), JSON.stringify(report, null, 2), "utf8");
  const s = report.summary;
  const lines = [];
  lines.push("# 《群雄》玩法 Demo · 验收运行报告");
  lines.push("");
  lines.push("- 运行编号：" + report.runId);
  lines.push("- 时间：" + report.startedAt + " → " + report.finishedAt + "（" + Math.round(s.ms / 1000) + "s）");
  lines.push("- 被测页面：" + report.page);
  lines.push("- 浏览器：" + report.browser + " · headless=" + report.headless);
  lines.push("- 隔离存档目录：" + report.profile);
  lines.push("- Node " + report.env.node + " · " + report.env.platform);
  lines.push("");
  lines.push("## 汇总");
  lines.push("");
  lines.push("| 状态 | 数量 |");
  lines.push("| --- | --- |");
  for (const k of ["pass", "fail", "waiting", "manual", "skip"]) {
    lines.push("| " + LABELS[k] + " | " + (s.counts[k] || 0) + " |");
  }
  lines.push("| **合计** | **" + s.total + "** |");
  lines.push("");
  lines.push("## 明细");
  lines.push("");
  lines.push("| # | 用例 | 分组 | 状态 | 说明 |");
  lines.push("| --- | --- | --- | --- | --- |");
  report.results.forEach((r, i) => {
    const d = (r.detail || "").replace(/\|/g, "\\|").replace(/\s+/g, " ");
    lines.push("| " + (i + 1) + " | " + r.id + " · " + r.title + " | " + r.group + " | **" + LABELS[r.status] + "** | " + d + (r.error ? " ⚠ " + String(r.error).replace(/\|/g, "\\|") : "") + " |");
  });
  lines.push("");
  const failing = report.results.filter((r) => r.status === "fail");
  if (failing.length) {
    lines.push("## 失败项");
    lines.push("");
    failing.forEach((r) => {
      lines.push("- **" + r.id + "**：" + (r.error || r.detail));
      if (r.evidence && r.evidence.length) lines.push("  - 证据：" + r.evidence.join("、"));
    });
    lines.push("");
  }
  const waiting = report.results.filter((r) => r.status === "waiting");
  if (waiting.length) {
    lines.push("## 等待实现项");
    lines.push("");
    waiting.forEach((r) => lines.push("- **" + r.id + "**：" + (r.error || r.detail)));
    lines.push("");
  }
  const manual = report.results.filter((r) => r.status === "manual");
  if (manual.length) {
    lines.push("## 待人工 / Codex 白盒确认");
    lines.push("");
    manual.forEach((r) => {
      lines.push("- **" + r.id + "**：" + (r.detail || ""));
      if (r.manual) lines.push("  - " + r.manual);
    });
    lines.push("");
  }
  lines.push("## 诊断");
  lines.push("");
  lines.push("- 页面脚本异常：" + (report.diagnostics.pageExceptions.length ? JSON.stringify(report.diagnostics.pageExceptions) : "无"));
  lines.push("- 本地资源失败：" + (report.diagnostics.netLocal.length ? JSON.stringify(report.diagnostics.netLocal) : "0 项"));
  lines.push("- 外部资源失败（CDN/离线，仅记录）：" + report.diagnostics.netExternal.length + " 项");
  report.diagnostics.netExternal.slice(0, 6).forEach((n) => lines.push("  - " + n.url + " :: " + n.error));
  lines.push("- 控制台错误：" + report.diagnostics.consoleErrors.length + " 条");
  report.diagnostics.consoleErrors.slice(0, 10).forEach((c) => lines.push("  - [" + c.type + "] " + String(c.text).slice(0, 300)));
  lines.push("");
  lines.push("## 证据");
  lines.push("");
  if (report.evidence.length) report.evidence.forEach((e) => lines.push("- " + e));
  else lines.push("- 无");
  lines.push("");
  lines.push("## 无法用黑盒证明、需代码审查的性质");
  lines.push("");
  lines.push("见同目录 `WHITEBOX_REVIEW.md`。本报告不把未覆盖的性质记为已验证。");
  lines.push("");
  writeFileSync(path.join(runDir, "report.md"), lines.join("\r\n"), "utf8");
}

async function main() {
  if (!existsSync(PAGE)) {
    console.error("被测页面不存在：" + PAGE);
    process.exit(2);
  }
  const runId = stamp(new Date());
  const runDir = path.join(HERE, "reports", runId);
  mkdirSync(runDir, { recursive: true });

  const headless = !flag("headed");
  const only = opt("only");
  const steps = only ? STEPS.filter((s) => s.id.startsWith(only)) : STEPS;

  const report = {
    runId,
    startedAt: new Date().toISOString(),
    finishedAt: null,
    page: PAGE,
    headless,
    browser: null,
    profile: null,
    env: { node: process.version, platform: os.platform() + " " + os.release() },
    summary: { total: 0, ms: 0, counts: { pass: 0, fail: 0, waiting: 0, manual: 0, skip: 0 } },
    results: [],
    evidence: [],
    diagnostics: { pageExceptions: [], netLocal: [], netExternal: [], consoleErrors: [] }
  };

  let qa = null;
  const t0 = Date.now();
  try {
    console.log("[qa] launch " + (headless ? "headless" : "headed") + " · " + PAGE_URL);
    qa = await QA.start({ url: PAGE_URL, runDir, headless, width: 1600, height: 1000 });
    report.browser = path.basename(qa.browser.exe);
    report.profile = qa.browser.profileDir;
    console.log("[qa] ready · profile=" + qa.browser.profileDir);
  } catch (e) {
    report.results.push({
      id: "boot-load", title: "加载被测页面（基线）", group: "加载",
      status: "waiting", detail: "浏览器/页面未能就绪，所有用例顺延为等待实现",
      error: String(e && e.message ? e.message : e), evidence: [], ms: 0
    });
    report.summary.total = 1;
    report.summary.counts.waiting = 1;
    report.summary.ms = Date.now() - t0;
    report.finishedAt = new Date().toISOString();
    writeReports(runDir, report);
    console.error("[qa] 启动失败：" + (e && e.message ? e.message : e));
    console.log("GAMEPLAY_QA_READY " + runDir + " | pass=0 fail=0 waiting=" + STEPS.length + " manual=0");
    process.exitCode = 1;
    return;
  }

  let fatal = false;
  for (const step of steps) {
    if (fatal) {
      report.results.push({ id: step.id, title: step.title, group: step.group, status: "skip", detail: "前序致命失败，跳过", evidence: [], ms: 0 });
      report.summary.counts.skip++;
      report.summary.total++;
      continue;
    }
    const s0 = Date.now();
    let status = "pass", detail = "", error = null, evidence = [], manual = null;
    qa.evidence = [];
    try {
      const out = await step.run(qa);
      detail = (out && out.detail) || "";
      manual = (out && out.manual) || null;
      evidence = qa.evidence.slice();
      if (manual) status = "manual";
    } catch (e) {
      evidence = qa.evidence.slice();
      if (e && e.constructor && e.constructor.name === "Waiting") {
        status = "waiting";
        error = String(e.message || e);
      } else {
        status = "fail";
        error = String(e && e.message ? e.message : e);
      }
      if (e && e.stack) detail = detail || "";
      if (step.fatal) fatal = true;
    }
    const ms = Date.now() - s0;
    report.results.push({ id: step.id, title: step.title, group: step.group, status, detail, error, evidence, manual, ms });
    report.summary.counts[status]++;
    report.summary.total++;
    report.evidence.push(...evidence);
    report.evidence = [...new Set(report.evidence)];
    const mark = status === "pass" ? "√" : status === "fail" ? "×" : status === "waiting" ? "…" : "~";
    console.log("[" + mark + "] " + step.id + " · " + LABELS[status] + (error ? " · " + error : ""));
    if (detail) console.log("      " + detail.slice(0, 400));
    await sleep(60);
  }

  if (qa) {
    report.diagnostics = {
      pageExceptions: qa.pageExceptions.slice(0, 20),
      netLocal: qa.classifyNet().local,
      netExternal: qa.classifyNet().external.slice(0, 20),
      consoleErrors: qa.consoleMsgs.filter((m) => m.type === "error" || m.type === "assert").slice(0, 30)
    };
    await qa.teardown();
  }

  report.summary.ms = Date.now() - t0;
  report.finishedAt = new Date().toISOString();
  writeReports(runDir, report);

  const c = report.summary.counts;
  const out = [
    "GAMEPLAY_QA_READY " + runDir,
    "total=" + report.summary.total,
    "pass=" + c.pass,
    "fail=" + c.fail,
    "waiting=" + c.waiting,
    "manual=" + c.manual,
    "skip=" + c.skip,
    "ms=" + report.summary.ms
  ].join(" ");
  console.log("");
  console.log(out);
  if (!flag("keep-profile") && report.profile && existsSync(report.profile)) {
    try {
      if (existsSync(path.join(report.profile, "qx-qa-profile.marker"))) {
        rmSync(report.profile, { recursive: true, force: true });
      }
    } catch { }
  }
  process.exitCode = c.fail > 0 ? 1 : 0;
}

main().catch((e) => {
  console.error("[qa] fatal: " + (e && e.stack ? e.stack : e));
  process.exit(2);
});
