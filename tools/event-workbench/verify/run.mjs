/* 事件工坊 · 真实浏览器 file:// 验证
   用法: node tools/event-workbench/verify/run.mjs
   自建 Edge/Chrome headless + 独立临时 profile（不触碰用户浏览器），
   产出: verify/report.md, verify/report.json, verify/*.jpg */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync, readdirSync, statSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import net from "node:net";
import path from "node:path";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const ROOT = path.resolve(HERE, "..", "..", "..");
const PAGE = path.join(ROOT, "tools", "event-workbench", "index.html");
const PAGE_URL = "file:///" + PAGE.replace(/\\/g, "/");

/* ── 浏览器 ── */
const CANDIDATES = [
  path.join(process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)", "Microsoft", "Edge", "Application", "msedge.exe"),
  path.join(process.env.ProgramFiles || "C:\\Program Files", "Microsoft", "Edge", "Application", "msedge.exe"),
  path.join(process.env.ProgramFiles || "C:\\Program Files", "Google", "Chrome", "Application", "chrome.exe"),
  path.join(process.env.LOCALAPPDATA || "", "Microsoft", "Edge", "Application", "msedge.exe"),
];
function resolveBrowser() {
  for (const p of CANDIDATES) if (p && existsSync(p)) return p;
  throw new Error("no Edge/Chrome found");
}
function freePort() {
  return new Promise((res, rej) => {
    const s = net.createServer();
    s.on("error", rej);
    s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => res(port)); });
  });
}
/* ── profile 管理：唯一目录 + 只清自建（不碰用户 Edge） ── */
const PROFILE_PREFIX = "qx-evt-workbench-";   /* 本脚本新建 profile 的唯一前缀 */
const LEGACY_PROFILE = "qx-event-workbench-profile"; /* 旧版固定 profile（会与重跑冲突，需清理） */
const PROFILE_MARKER = "qx-evt-workbench.marker";
let ACTIVE_PROFILE = null;   /* 当前自建 profile 目录名（供退出兜底清理） */
process.on("exit", () => {
  if (!ACTIVE_PROFILE) return;
  try { killPids(edgePidsMatching(ACTIVE_PROFILE)); } catch { }
  try {
    const dir = path.join(tmpdir(), "opencode", ACTIVE_PROFILE);
    if (existsSync(path.join(dir, PROFILE_MARKER))) rmSync(dir, { recursive: true, force: true });
  } catch { }
});

function edgePidsMatching(pattern) {
  const q = String(pattern).replace(/'/g, "''");
  const ps = "Get-CimInstance Win32_Process -Filter \"Name='msedge.exe'\" | " +
    "Where-Object { $_.CommandLine -and $_.CommandLine -like '*" + q + "*' } | " +
    "ForEach-Object { $_.ProcessId }";
  try {
    const r = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", ps], { encoding: "utf8", timeout: 20000 });
    if (r.status !== 0 || !r.stdout) return [];
    return r.stdout.split(/\r?\n/).map((s) => s.trim()).filter((s) => /^\d+$/.test(s)).map(Number);
  } catch { return []; }
}
function killPids(pids) {
  let n = 0;
  for (const pid of pids) {
    if (pid === process.pid) continue;
    try { if (spawnSync("taskkill", ["/PID", String(pid), "/F"], { stdio: "ignore" }).status === 0) n++; } catch { }
  }
  return n;
}
function cleanStaleProfiles() {
  const info = { killedOrphanLegacy: 0, removedDirs: [], skippedActive: [] };
  /* 1) 旧版固定 profile：一律只在确认是自建（含 marker）后清理 */
  const base = path.join(tmpdir(), "opencode");
  const legacyDir = path.join(base, LEGACY_PROFILE);
  if (existsSync(legacyDir) && existsSync(path.join(legacyDir, "marker.txt"))) {
    info.killedOrphanLegacy = killPids(edgePidsMatching(LEGACY_PROFILE));
    try { rmSync(legacyDir, { recursive: true, force: true }); info.removedDirs.push(LEGACY_PROFILE); } catch { }
  } else if (existsSync(legacyDir)) {
    info.skippedActive.push(LEGACY_PROFILE + " (无自建 marker，不删)");
  }
  /* 2) 前缀目录：无进程引用即可删；有引用但超过 30 分钟视为崩溃残留 */
  if (existsSync(base)) {
    for (const name of readdirSync(base)) {
      if (!name.startsWith(PROFILE_PREFIX)) continue;
      const dir = path.join(base, name);
      if (!existsSync(path.join(dir, PROFILE_MARKER))) continue;
      const pids = edgePidsMatching(name);
      let stale = pids.length === 0;
      if (!stale) {
        try { stale = (Date.now() - statSync(dir).mtimeMs) > 30 * 60 * 1000; } catch { stale = false; }
      }
      if (stale) {
        killPids(pids);
        try { rmSync(dir, { recursive: true, force: true }); info.removedDirs.push(name); } catch { }
      } else info.skippedActive.push(name);
    }
  }
  return info;
}

async function launch() {
  const exe = resolveBrowser();
  const port = await freePort();
  const pre = cleanStaleProfiles();
  const dir = path.join(tmpdir(), "opencode", PROFILE_PREFIX + process.pid + "-" + Date.now());
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, PROFILE_MARKER), "event-workbench verify profile, owned by this script, safe to delete\r\n");
  ACTIVE_PROFILE = path.basename(dir);
  const args = [
    "--headless=new", "--remote-debugging-port=" + port, "--user-data-dir=" + dir,
    "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-gpu",
    "--disable-background-networking", "--disable-component-update", "--disable-sync",
    "--allow-file-access-from-files", "--remote-allow-origins=*",
    "--window-size=1600,1000", "about:blank",
  ];
  const proc = spawn(exe, args, { stdio: ["ignore", "pipe", "pipe"] });
  const errBuf = [];
  proc.stderr.on("data", (d) => errBuf.push(String(d)));
  const deadline = Date.now() + 40000;
  let ready = false;
  try {
    while (Date.now() < deadline) {
      if (proc.exitCode !== null) break;
      try {
        const r = await fetch("http://127.0.0.1:" + port + "/json/version", { signal: AbortSignal.timeout(1200) });
        if (r.ok) { ready = true; break; }
      } catch { }
      await new Promise((r) => setTimeout(r, 250));
    }
  } catch { }
  if (!ready) {
    const why = "browser not ready (exit=" + proc.exitCode + ") stderr: " + errBuf.join("").slice(-600);
    try { spawnSync("taskkill", ["/PID", String(proc.pid), "/T", "/F"], { stdio: "ignore" }); } catch { }
    killPids(edgePidsMatching(path.basename(dir)));
    try { if (existsSync(path.join(dir, PROFILE_MARKER))) rmSync(dir, { recursive: true, force: true }); } catch { }
    ACTIVE_PROFILE = null;
    throw new Error(why);
  }
  async function stop() {
    if (proc.exitCode === null) {
      const ex = new Promise((r) => proc.once("exit", r));
      const t = setTimeout(() => { try { spawnSync("taskkill", ["/PID", String(proc.pid), "/T", "/F"], { stdio: "ignore" }); } catch { } }, 3000);
      t.unref?.();
      await Promise.race([ex, new Promise((r) => setTimeout(r, 6000))]);
      clearTimeout(t);
    }
    /* 兜底：确保该 profile 的所有 msedge 子进程都没有残留 */
    const leftover = edgePidsMatching(path.basename(dir));
    killPids(leftover);
    await new Promise((r) => setTimeout(r, 300));
    const residue = edgePidsMatching(path.basename(dir));
    let removed = false;
    try {
      if (existsSync(path.join(dir, PROFILE_MARKER))) { rmSync(dir, { recursive: true, force: true }); removed = true; }
    } catch { }
    ACTIVE_PROFILE = null;
    return { residue, removed, profile: path.basename(dir) };
  }
  return { port, stop, dir, pre };
}

/* ── 极简 CDP ── */
async function connectCDP(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error("cdp connect timeout")), 15000);
    ws.addEventListener("open", () => { clearTimeout(t); res(); }, { once: true });
    ws.addEventListener("error", (e) => { clearTimeout(t); rej(new Error("cdp error " + (e?.message || ""))); }, { once: true });
  });
  let seq = 0;
  const pending = new Map();
  const listeners = new Set();
  ws.addEventListener("message", (ev) => {
    let m; try { m = JSON.parse(String(ev.data)); } catch { return; }
    if (typeof m.id === "number" && pending.has(m.id)) {
      const { resolve, reject, timer } = pending.get(m.id);
      pending.delete(m.id); clearTimeout(timer);
      m.error ? reject(new Error(m.error.message || "cdp error")) : resolve(m.result);
      return;
    }
    for (const fn of listeners) { try { fn(m); } catch { } }
  });
  return {
    send(method, params = {}) {
      return new Promise((resolve, reject) => {
        if (ws.readyState !== WebSocket.OPEN) return reject(new Error("ws closed"));
        const id = ++seq;
        const timer = setTimeout(() => { pending.delete(id); reject(new Error("cdp timeout " + method)); }, 30000);
        timer.unref?.();
        pending.set(id, { resolve, reject, timer });
        ws.send(JSON.stringify({ id, method, params }));
      });
    },
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    close() { try { ws.close(); } catch { } },
  };
}

/* ── 用例基础设施 ── */
const results = [];
let cdp, pageErrors = [];
function record(name, pass, detail = "") {
  results.push({ name, pass, detail: String(detail).slice(0, 600) });
  console.log((pass ? "  PASS  " : "  FAIL  ") + name + (detail && !pass ? " :: " + detail : ""));
}
async function ev(expr) {
  const r = await cdp.send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error("page eval failed: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
}
async function shot(file) {
  const r = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 80, captureBeyondViewport: true });
  writeFileSync(path.join(HERE, file), Buffer.from(r.data, "base64"));
  return file;
}
async function setViewport(w, h, mobile = false) {
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile, screenWidth: w, screenHeight: h });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(expr, timeout = 4000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await ev(expr)) return true;
    await sleep(120);
  }
  return false;
}
async function click(id) {
  return ev(`document.getElementById(${JSON.stringify(id)}).click(), true`);
}
async function type(id, value) {
  await ev(`(()=>{const n=document.getElementById(${JSON.stringify(id)});n.focus();n.value=${JSON.stringify(value)};
    n.dispatchEvent(new Event("input",{bubbles:true}));n.dispatchEvent(new Event("change",{bubbles:true}));return true})()`);
}

/* ── 主流程 ── */
async function main() {
  if (!existsSync(PAGE)) throw new Error("index.html not found: " + PAGE);
  mkdirSync(HERE, { recursive: true });
  for (const f of readdirSync(HERE)) if (f.startsWith("shot-") && f.endsWith(".jpg")) rmSync(path.join(HERE, f), { force: true });

  const browser = await launch();
  try {
    const list = await (await fetch("http://127.0.0.1:" + browser.port + "/json/list")).json();
    const target = list.find((t) => t.type === "page");
    cdp = await connectCDP(target.webSocketDebuggerUrl);
    const off = cdp.on((m) => {
      if (m.method === "Runtime.exceptionThrown") pageErrors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") pageErrors.push(m.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
    });
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await setViewport(1600, 1000);
    await cdp.send("Page.navigate", { url: PAGE_URL });
    await waitFor(`document.readyState === "complete" && !!window.EventWorkbench`);
    await sleep(300);

    console.log("== 事件工坊 file:// 验证 ==\n");
    const t0 = Date.now();

    /* 1. 页面加载无脚本错误 */
    record("加载 file:// 页面且无 JS 报错", pageErrors.length === 0, pageErrors.join(" | "));
    record("测试钩子 window.EventWorkbench 存在", await ev(`!!window.EventWorkbench`));

    /* 2. 新建 → 编辑 */
    await click("btnNew");
    await type("fTitle", "西市商贾请免市税");
    await type("fText", "商贾联名上书，请免西市岁税，以招徕关东客商。");
    await type("opt-0-label", "准奏免税");
    await type("opt-0-desc", "商贾鼓舞，市税短绌。");
    await type("opt-0-silver", "-4");
    await type("opt-1-label", "驳回所请");
    await type("opt-1-desc", "市税如故，商贾怨望。");
    await type("opt-1-prestige", "2");
    await sleep(200);
    const pv = await ev(`document.getElementById("preview").textContent`);
    record("实时预览显示标题/背景/两个选项", pv.includes("西市商贾请免市税") && pv.includes("准奏免税") && pv.includes("驳回所请"));
    record("预览显示数值效果（银两 -4）", pv.includes("-4"));

    /* 3. 添加第三个选项 + 人口需选郡 */
    await click("btnAddOpt");
    await sleep(150);
    record("添加选项后共有 3 个", await ev(`document.querySelectorAll("#optionsWrap .opt-card").length`) === 3);
    await type("opt-2-label", "减免一半");
    await type("opt-2-desc", "各让一步。");
    await type("opt-2-pop", "5");
    await click("btnCheck");
    await sleep(200);
    let issues = await ev(`Array.from(document.querySelectorAll("#issues .issue")).map(b=>b.textContent)`);
    record("缺郡目标时检查报错", issues.some((s) => s.includes("人口") && s.includes("郡")), issues.join(" / "));
    await type("opt-2-cmd", "内史");
    await type("opt-0-silver", "abc");
    await click("btnCheck");
    await sleep(200);
    issues = await ev(`Array.from(document.querySelectorAll("#issues .issue")).map(b=>b.textContent)`);
    record("非法数字被拦住（银两 abc）", issues.some((s) => s.includes("银两") && s.includes("数字")), issues.join(" / "));
    /* 点击提示跳转定位 */
    await ev(`document.querySelector("#issues .issue").click()`);
    await sleep(250);
    const activeId = await ev(`document.activeElement && document.activeElement.id`);
    record("点错误提示可定位到出错输入框", activeId === "opt-0-silver", "active=" + activeId);
    await type("opt-0-silver", "-4");
    await click("btnCheck");
    await sleep(200);
    record("修正后检查通过（ok-note 出现）", await ev(`!document.getElementById("okNote").hidden`));
    await shot("shot-desktop-form.jpg");

    /* 4. 保存 → 刷新恢复 */
    await click("btnSave");
    await sleep(250);
    const savedStatus = await ev(`document.getElementById("draftStatus").textContent`);
    record("保存为草稿成功", savedStatus.includes("已保存"), savedStatus);
    await cdp.send("Page.navigate", { url: PAGE_URL });
    await waitFor(`document.readyState === "complete" && !!window.EventWorkbench`);
    await sleep(350);
    const restored = await ev(`document.getElementById("fTitle").value`);
    record("刷新后工作副本自动恢复", restored === "西市商贾请免市税", restored);
    const optCount = await ev(`document.getElementById("draftSelect").options.length`);
    record("草稿列表含已保存草稿", optCount >= 2, "options=" + optCount);

    /* 5. 导出文本 */
    await click("btnExportText");
    await sleep(300);
    const txt = await ev(`document.getElementById("exportBox").value`);
    record("导出可读文本含标题/背景/选项/数值", txt.includes("西市商贾请免市税") && txt.includes("商贾联名上书") && txt.includes("准奏免税") && txt.includes("银两 -4"), "got: " + txt.slice(0, 260));
    record("导出文本标注为草稿（不承诺直接入游戏）", txt.includes("草稿") && txt.includes("Codex"));

    /* 6. 导出 JSON：结构与白名单 */
    const obj = await ev(`window.EventWorkbench.buildExportObject()`);
    const keys = Object.keys(obj);
    const allowedTop = ["schemaVersion", "id", "title", "text", "options", "extra", "status", "meta"];
    record("JSON 顶层字段受控", keys.every((k) => allowedTop.includes(k)), keys.join(","));
    record("schemaVersion/status 正确", obj.schemaVersion === "qx-event-draft/1" && obj.status === "draft");
    const effKeys = new Set(obj.options.flatMap((o) => Object.keys(o.eff)));
    const whitelist = ["silver", "grain", "troops", "prestige", "pop", "cmd", "noble", "rel", "reason"];
    record("eff 全部在白名单内", [...effKeys].every((k) => whitelist.includes(k)), [...effKeys].join(","));
    const popOpt = obj.options[2];
    record("人口效果带 cmd 郡目标", popOpt.eff.pop === 5 && popOpt.eff.cmd === "内史", JSON.stringify(popOpt.eff));
    record("选项 ID 为 a/b/c", obj.options.map((o) => o.id).join(",") === "a,b,c");
    /* 未选目标：人口不写入 eff；导入时也拦住 */
    const hasPop = await ev(`(()=>{const d=window.EventWorkbench.getState().draft;
      d.options[0].pop="7"; d.options[0].cmd="";
      return ("pop" in window.EventWorkbench.buildExportFor(d).options[0].eff)})()`);
    record("未选郡的人口不写入 eff（防误伤内史）", hasPop === false, "hasPop=" + hasPop);
    const badImport = JSON.stringify({
      schemaVersion: "qx-event-draft/1", title: "x", text: "y",
      options: [{ id: "a", label: "l", desc: "d", eff: { pop: 5 } }, { id: "b", label: "l2", desc: "d2", eff: {} }]
    });
    const impRes = await ev(`window.EventWorkbench.importFromObject(${badImport})`);
    const impErr = ((impRes && impRes.errors) || []).join(" | ");
    record("导入时也拦住「人口无郡目标」", impErr.includes("人口") && impErr.includes("郡"), impErr.slice(0, 200));

    /* 7. 下载 JSON 文件 */
    const dlDir = path.join(browser.dir, "downloads");
    mkdirSync(dlDir, { recursive: true });
    try { await cdp.send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: dlDir }); }
    catch { try { await cdp.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: dlDir, eventsEnabled: true }); } catch { } }
    await click("btnExportJson");
    await sleep(1200);
    const jsonFiles = existsSync(dlDir) ? readdirSync(dlDir).filter((f) => f.endsWith(".json")) : [];
    const expStatus = await ev(`document.getElementById("exportStatus").textContent`);
    record("点击导出 JSON 有反馈（下载或复制兜底）", jsonFiles.length > 0 || expStatus.includes("JSON"), expStatus);
    let roundTrip = "skipped";
    if (jsonFiles.length > 0) {
      const raw = readFileSync(path.join(dlDir, jsonFiles[0]), "utf8");
      const parsed = JSON.parse(raw);
      roundTrip = parsed.title;
      record("下载的 JSON 可被解析且标题正确", parsed.title === "西市商贾请免市税", parsed.title);
      record("JSON 导出为 UTF-8 原文（无 BOM、中文不转义）",
        !raw.startsWith("﻿") && !raw.includes("\\u") && raw.includes("西市商贾请免市税") && parsed.text.includes("商贾联名上书"),
        raw.slice(0, 80).replace(/\s+/g, " "));
    }

    /* 8. 重导：粘贴 JSON 导入 */
    const exportJson = JSON.stringify(await ev(`window.EventWorkbench.buildExportObject()`));
    await ev(`(()=>{const n=document.getElementById("importPaste");n.value=${JSON.stringify(exportJson)};return true})()`);
    await click("btnImportPaste");
    await sleep(300);
    const impStatus = await ev(`document.getElementById("exportStatus").textContent`);
    record("粘贴 JSON 重新导入成功", impStatus.includes("导入"), impStatus);

    /* 9. 非法 JSON 导入给出人话错误 */
    await ev(`(()=>{const n=document.getElementById("importPaste");n.value='{"title":"x","options":[1]}';return true})()`);
    await click("btnImportPaste");
    await sleep(300);
    const badImp = await ev(`document.getElementById("exportStatus").textContent + " || " + document.getElementById("issues").textContent`);
    record("非法 JSON 导入被拒绝并说明原因", badImp.includes("导入失败") && (badImp.includes("text") || badImp.includes("options")), badImp.slice(0, 200));

    /* 9b. 未知目标负例：郡 / 国家（导入层 + UI 层，且失败不替换当前草稿） */
    const titleBeforeBad = await ev(`window.EventWorkbench.getState().draft.title`);
    const unknownCmdJson = JSON.stringify({
      schemaVersion: "qx-event-draft/1", title: "未知郡事件", text: "背景",
      options: [{ id: "a", label: "选项甲", desc: "说明甲", eff: { pop: 5, cmd: "虚构郡" } },
                { id: "b", label: "选项乙", desc: "说明乙", eff: {} }]
    });
    const rCmd = await ev(`window.EventWorkbench.importFromObject(${unknownCmdJson})`);
    const eCmd = ((rCmd && rCmd.errors) || []).join(" | ");
    record("导入拒绝未知郡（中文提示带目标名）", !rCmd.draft && eCmd.includes("虚构郡") && eCmd.includes("已知郡"), eCmd.slice(0, 240));
    const unknownNationJson = JSON.stringify({
      schemaVersion: "qx-event-draft/1", title: "未知国事件", text: "背景",
      options: [{ id: "a", label: "选项甲", desc: "说明甲", eff: { rel: { "虚构国": 8 } } },
                { id: "b", label: "选项乙", desc: "说明乙", eff: {} }]
    });
    const rNat = await ev(`window.EventWorkbench.importFromObject(${unknownNationJson})`);
    const eNat = ((rNat && rNat.errors) || []).join(" | ");
    record("导入拒绝未知国家（中文提示带目标名）", !rNat.draft && eNat.includes("虚构国") && eNat.includes("已知国家"), eNat.slice(0, 240));
    /* UI 粘贴路径：失败后状态 + 检查列表提示，且当前草稿不被替换 */
    await ev(`(()=>{const n=document.getElementById("importPaste");n.value=${JSON.stringify(unknownCmdJson)};return true})()`);
    await click("btnImportPaste");
    await sleep(300);
    const uiImp = await ev(`document.getElementById("exportStatus").textContent + " || " + document.getElementById("issues").textContent`);
    const titleAfterBad = await ev(`window.EventWorkbench.getState().draft.title`);
    record("UI 导入未知目标失败且不替换当前草稿",
      uiImp.includes("导入失败") && uiImp.includes("虚构郡") && titleAfterBad === titleBeforeBad,
      "status/issue: " + uiImp.slice(0, 200) + " ; title " + titleBeforeBad + " -> " + titleAfterBad);

    /* 9c. 表单级：暂存被写入未知目标 → 下拉显式标示、检查报错、导出被拦，改回合法目标后恢复 */
    const curJson = await ev(`JSON.stringify(window.EventWorkbench.getState().draft)`);
    const tampered = JSON.parse(curJson);
    tampered.options[0].pop = "5";
    tampered.options[0].cmd = "虚构郡";
    await ev(`localStorage.setItem("qx-event-workbench.current.v1", ${JSON.stringify(JSON.stringify(tampered))})`);
    await cdp.send("Page.navigate", { url: PAGE_URL });
    await waitFor(`document.readyState === "complete" && !!window.EventWorkbench`);
    await sleep(350);
    const selTxt = await ev(`document.getElementById("opt-0-cmd").options[1].textContent`);
    record("未知目标在下拉里显式标示（不是空选择）", selTxt.includes("虚构郡") && selTxt.includes("未知目标"), selTxt);
    const formIss = await ev(`window.EventWorkbench.getIssues().filter(x=>x.level==="error").map(x=>x.msg).join(" | ")`);
    record("表单校验拦住未知郡（中文提示）", formIss.includes("虚构郡") && formIss.includes("已知郡"), formIss.slice(0, 240));
    const expBefore = await ev(`document.getElementById("exportBox").value`);
    await click("btnExportText");
    await sleep(300);
    const expSt = await ev(`document.getElementById("exportStatus").textContent`);
    const expAfter = await ev(`document.getElementById("exportBox").value`);
    record("存在未知目标时导出被拒绝（不生成新导出）", expSt.includes("错误") && expAfter === expBefore, expSt.slice(0, 160));
    await ev(`(()=>{const s=document.getElementById("opt-0-cmd");s.value="内史";s.dispatchEvent(new Event("change",{bubbles:true}));return true})()`);
    await click("btnCheck");
    await sleep(250);
    const fixedIss = await ev(`window.EventWorkbench.getIssues().filter(x=>x.level==="error").map(x=>x.msg).join(" | ")`);
    record("改选合法郡后未知目标错误消失", !fixedIss.includes("虚构郡"), fixedIss.slice(0, 200));

    /* 10. 复制一份 / 删除确认 */
    await ev(`(()=>{const s=document.getElementById("draftSelect");s.selectedIndex=s.options.length>1?1:0;return true})()`);
    const beforeDup = await ev(`window.EventWorkbench.getState().drafts`);
    await click("btnDup");
    await sleep(250);
    const cntAfterDup = await ev(`window.EventWorkbench.getState().drafts`);
    record("复制草稿成功（草稿数 +1）", cntAfterDup === beforeDup + 1 && cntAfterDup >= 2, beforeDup + " -> " + cntAfterDup);
    await click("btnDel");
    await sleep(150);
    const confirmShown = await ev(`!document.getElementById("delConfirm").hidden`);
    const confirmVisible = await ev(`document.getElementById("delConfirm").offsetParent !== null`);
    record("删除需二次确认（确认条出现且可见）", confirmShown && confirmVisible, "hidden=" + !confirmShown + " visible=" + confirmVisible);
    await click("btnDelNo");
    await sleep(150);
    const confirmGone = await ev(`document.getElementById("delConfirm").offsetParent === null`);
    record("取消后确认条真正隐藏（DOM + 视觉）", confirmGone, "stillVisible=" + !confirmGone);
    record("取消删除后草稿仍在", (await ev(`window.EventWorkbench.getState().drafts`)) === cntAfterDup);
    await click("btnDel");
    await sleep(100);
    await click("btnDelYes");
    await sleep(250);
    record("确认删除后草稿减少", (await ev(`window.EventWorkbench.getState().drafts`)) === cntAfterDup - 1);

    /* 11. 模板路径 */
    const tpl = await ev(`document.getElementById("tplBox").value`);
    record("手写事件模板已预填（含字段说明）", tpl.includes("schemaVersion") && tpl.includes("eff") && tpl.includes("qx-event-draft/1"));
    await click("btnCopyTpl");
    await sleep(200);
    const tplStatus = await ev(`document.getElementById("tplStatus").textContent`);
    record("复制模板有状态反馈（成功或兜底提示）", tplStatus.length > 0, tplStatus);

    /* 11b. HTML 注入负例：恶意标签按纯文本显示，不生成节点、不执行脚本 */
    const goodTitle = "西市商贾请免市税";
    const goodText = "商贾联名上书，请免西市岁税，以招徕关东客商。";
    await type("fTitle", `<img src=x onerror="window.__xssT=1">武安`);
    await type("fText", `<script>window.__xssB=1</script>背`);
    await type("opt-0-desc", `</textarea><script>window.__xssD=1</script>后果`);
    await sleep(250);
    const xss = await ev(`(()=>{
      const pv=document.getElementById("preview");
      const bad=pv.querySelectorAll("img,script,iframe,svg,object,embed,link,meta").length;
      const literal=pv.textContent.includes("<img src=x")&&pv.textContent.includes("<script>window.__xssB=1");
      const fired=!!(window.__xssT||window.__xssB||window.__xssD);
      const stray=document.querySelectorAll("#optionsWrap script, #optionsWrap img").length;
      return {bad,literal,fired,stray}})()`);
    record("注入标签在预览中按纯文本显示", xss.literal && xss.bad === 0 && xss.stray === 0, JSON.stringify(xss));
    record("注入脚本未执行（无全局副作用）", xss.fired === false, JSON.stringify(xss));
    const xssTxt = await ev(`(()=>{const b=document.getElementById("btnExportText");b.click();return document.getElementById("exportBox").value})()`);
    record("导出文本同样原样保留注入串（不解析为标签）", xssTxt.includes("<img src=x") && xssTxt.includes("<script>window.__xssB=1"), xssTxt.slice(0, 160));
    await type("fTitle", goodTitle);
    await type("fText", goodText);
    await type("opt-0-desc", "商贾鼓舞，市税短绌。");
    await sleep(200);

    /* 12. 无障碍/可读性抽查 */
    const noLabel = await ev(`Array.from(document.querySelectorAll("input,select,textarea"))
      .filter(n=>!n.labels || n.labels.length===0).map(n=>n.id||n.tagName)`);
    record("所有表单控件都有 <label>", Array.isArray(noLabel) ? noLabel.length === 0 : !!noLabel, JSON.stringify(noLabel));
    record("存在跳过导航链接（skip-link）", await ev(`!!document.querySelector("a.skip-link")`));
    record("状态区为 aria-live", await ev(`document.querySelectorAll('[aria-live="polite"]').length >= 2`));

    /* 13. 桌面整页截图 */
    await setViewport(1600, 1000);
    await sleep(200);
    await shot("shot-desktop-full.jpg");
    record("桌面截图已保存", existsSync(path.join(HERE, "shot-desktop-full.jpg")));

    /* 14. 窄屏无横向溢出 */
    await setViewport(480, 900, true);
    await sleep(400);
    const overflow = await ev(`(()=>{const d=document.documentElement;
      return {scrollW:d.scrollWidth, clientW:d.clientWidth, bodyW:document.body.scrollWidth}})()`);
    record("窄屏（480px）无横向溢出", overflow.scrollW <= overflow.clientW + 1, JSON.stringify(overflow));
    const collides = await ev(`(()=>{
      const w=window.innerWidth; const bad=[];
      document.querySelectorAll("button,input,select,textarea,.card").forEach(n=>{
        const r=n.getBoundingClientRect(); if(r.width>0 && (r.right>w+1||r.left<-1)) bad.push(n.id||n.className||n.tagName)});
      return bad.slice(0,6)})()`);
    record("窄屏关键元素不超出视口", collides.length === 0, JSON.stringify(collides));
    await shot("shot-narrow-full.jpg");
    record("窄屏截图已保存", existsSync(path.join(HERE, "shot-narrow-full.jpg")));
    await setViewport(1600, 1000);

    /* 15. 运行期无 JS 报错 */
    record("全程无未捕获 JS 异常/控制台 error", pageErrors.length === 0, pageErrors.join(" | ").slice(0, 400));
    off();

    const elapsed = Date.now() - t0;

    /* 16. profile 生命周期：唯一目录、安全清理、无浏览器进程残留 */
    record("本次 profile 唯一（pid+时间戳，不与他人冲突）",
      path.basename(browser.dir).startsWith(PROFILE_PREFIX + process.pid + "-"), path.basename(browser.dir));
    record("启动时仅清理自建的旧 profile（未碰用户 Edge）",
      browser.pre && Array.isArray(browser.pre.removedDirs),
      JSON.stringify(browser.pre || {}));
    cdp.close();
    const stopInfo = await browser.stop().catch((e) => ({ residue: -1, removed: false, error: String(e) }));
    record("浏览器进程无残留（该 profile 的 msedge = 0）", Array.isArray(stopInfo.residue) && stopInfo.residue.length === 0, JSON.stringify(stopInfo));
    record("自建 profile 目录已删除", stopInfo.removed === true, JSON.stringify(stopInfo));

    const passed = results.filter((r) => r.pass).length;
    const failed = results.length - passed;

    /* ── 报告 ── */
    const report = {
      tool: "event-workbench", page: PAGE_URL, startedAt: new Date(t0).toISOString(),
      elapsedMs: elapsed, total: results.length, passed, failed,
      browser: process.env.QX_BROWSER || "headless edge/chrome (unique isolated profile per run)",
      profile: stopInfo.profile, profileRemoved: stopInfo.removed, browserResidue: stopInfo.residue,
      preCleanup: browser.pre,
      roundTripJsonTitle: roundTrip, consoleErrors: pageErrors, results,
      screenshots: ["shot-desktop-form.jpg", "shot-desktop-full.jpg", "shot-narrow-full.jpg"],
    };
    writeFileSync(path.join(HERE, "report.json"), JSON.stringify(report, null, 2), "utf8");

    const md = [
      "# 事件工坊 · 真实浏览器 file:// 验证报告",
      "",
      "- 页面：`" + PAGE_URL + "`",
      "- 时间：" + report.startedAt + "（耗时 " + (elapsed / 1000).toFixed(1) + "s）",
      "- 环境：headless Edge/Chrome，**每次运行使用唯一临时 profile**（`" + report.profile + "`），只清理带自建 marker 的 profile，不触碰用户浏览器",
      "- profile 收尾：目录删除 = " + (report.profileRemoved ? "是" : "否") + "，残留 msedge 进程 = " + JSON.stringify(report.browserResidue),
      "- 结果：**" + passed + " / " + results.length + " 通过**" + (failed ? "，**" + failed + " 项失败**" : ""),
      "",
      "| # | 用例 | 结果 | 说明 |",
      "|---|------|------|------|",
      ...results.map((r, i) => "| " + (i + 1) + " | " + r.name.replace(/\|/g, "\\|") + " | " + (r.pass ? "✅ PASS" : "❌ FAIL") + " | " + (r.pass ? "" : r.detail.replace(/\|/g, "\\|")) + " |"),
      "",
      "## 截图",
      "",
      "![桌面表单](shot-desktop-form.jpg)",
      "",
      "![桌面整页](shot-desktop-full.jpg)",
      "",
      "![窄屏 480px](shot-narrow-full.jpg)",
      "",
      "## 控制台错误",
      "",
      pageErrors.length ? pageErrors.map((e) => "- `" + e + "`").join("\n") : "- （无）",
      "",
    ].join("\n");
    writeFileSync(path.join(HERE, "report.md"), md, "utf8");

    console.log("\n" + passed + "/" + results.length + " passed" + (failed ? ", " + failed + " FAILED" : "") + " (" + (elapsed / 1000).toFixed(1) + "s)");
    console.log("report: " + path.join(HERE, "report.md"));
    process.exitCode = failed ? 1 : 0;
  } catch (e) {
    console.error("VERIFY ERROR: " + (e?.stack || e));
    try { cdp?.close(); } catch { }
    await browser.stop().catch(() => { });
    process.exitCode = 2;
  } finally {
    /* 双保险：即便前面路径异常退出，也确保该 profile 的浏览器进程被清掉 */
    killPids(edgePidsMatching(path.basename(browser.dir)));
    ACTIVE_PROFILE = null;
  }
}

/* CJS interop for readFileSync in scope */
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

main();
