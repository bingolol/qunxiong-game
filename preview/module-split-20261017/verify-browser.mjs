/* 生产页面 file:// 浏览器实测 —— MODULE_SPLIT_TURNFLOW_20261017
 *
 * 零外部依赖：headless Edge + 原生 WebSocket CDP（不依赖 playwright-core / ws）。
 * 独立 profile，不触碰用户浏览器。
 *
 * 测什么（只测本次改动相关的，不做泛化视觉验收）：
 *   1. 8 个 qx-* 脚本按 game-shell.html 里的顺序真实加载成功（字节数 > 0）
 *   2. window.QXTURN 存在且导出 5 键
 *   3. window.QX 仍是 71 键，且 5 个进行逻辑键的**来源是 QXTURN**（不是 QXSETTLE）
 *   4. 内部注入键 buildSnapshot/snapshotRes/findNation **没有**泄漏到 QX（E-5）
 *   5. 真实跑通一季：清朝议 → advance → 确认 turn 递增、phase 回到 season
 *   6. 0 未捕获异常 / 0 console.error / 0 资源加载失败
 *
 * 用法：node verify-browser.mjs
 * 退出码 0 = 全过
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";

/* 浏览器：优先 Chrome，Edge 在本机 headless 启动即退（实测 2026-10-17），故默认 Chrome。
   可用环境变量 QX_BROWSER 覆盖。 */
const BROWSER = process.env.QX_BROWSER || "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe";
const PAGE = "file:///C:/Users/Administrator/Desktop/qunxiong/qunxiong-main-ui.design/pages/game-shell.html";
const PORT = 9467;
const TIMEOUT_MS = 45000;

const profile = path.join(os.tmpdir(), "qx-turnflow-cdp-" + Date.now());
const logLines = [];
let pass = 0, fail = 0;
const fails = [];
function ok(cond, name, detail) {
  if (cond) { pass++; console.log("  PASS  " + name); logLines.push("PASS  " + name); }
  else { fail++; fails.push(name + (detail ? " -> " + detail : "")); console.log("  FAIL  " + name + (detail ? "  -> " + detail : "")); logLines.push("FAIL  " + name); }
}
function note(s) { console.log("        " + s); logLines.push("       " + s); }

/* ── 极简 CDP 客户端（原生 WebSocket，零依赖） ── */
class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.pending = new Map(); this.events = []; this.handlers = []; }
  static async attach(wsUrl) {
    const ws = new WebSocket(wsUrl);
    await Promise.race([
      new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error("ws error (可能是代理拦截 localhost WebSocket)")); }),
      new Promise((_, rej) => setTimeout(() => rej(new Error("ws 连接超时 15s")), 15000))
    ]);
    const c = new CDP(ws);
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && c.pending.has(m.id)) { c.pending.get(m.id)(m); c.pending.delete(m.id); }
      else { c.events.push(m); c.handlers.forEach((h) => h(m)); }
    };
    return c;
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => {
      /* 每个 CDP 调用都要有超时：页面依赖两个 CDN（Tailwind / Lucide），
         网络不通时 Page.navigate / Runtime.evaluate 会无限挂住。 */
      const timer = setTimeout(() => {
        this.pending.delete(id);
        rej(new Error(method + " 超时 20s"));
      }, 20000);
      this.pending.set(id, (m) => {
        clearTimeout(timer);
        if (m.error) rej(new Error(method + ": " + m.error.message)); else res(m.result);
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(fn) { this.handlers.push(fn); }
  async eval(expr) {
    const r = await this.send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error("eval threw: " + JSON.stringify(r.exceptionDetails).slice(0, 300));
    return r.result.value;
  }
  close() { try { this.ws.close(); } catch (e) { /* ignore */ } }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  console.log("=== 生产页面 file:// 浏览器实测 · MODULE_SPLIT_TURNFLOW_20261017 ===");
  console.log("profile:", profile);
  console.log("browser:", BROWSER);
  console.log("page   :", PAGE);

  if (!fs.existsSync(BROWSER)) { console.log("浏览器不存在: " + BROWSER); process.exit(1); }

  const proc = spawn(BROWSER, [
    "--headless=new",
    "--disable-gpu", "--no-first-run", "--no-default-browser-check",
    "--remote-debugging-port=" + PORT,
    "--user-data-dir=" + profile,
    "--window-size=1600,1000",
    "about:blank"
  ], { stdio: "ignore" });

  let cdp = null;
  const netErr = [], consErr = [], exc = [], badResp = [];
  try {
    /* 等 DevTools 就绪 */
    let list = null;
    const t0 = Date.now();
    while (Date.now() - t0 < 30000) {
      try {
        const r = await fetch("http://127.0.0.1:" + PORT + "/json/list");
        list = await r.json();
        if (list && list.length) break;
      } catch (e) { /* not ready */ }
      await sleep(400);
    }
    if (!list || !list.length) throw new Error("DevTools 未就绪（30s）");
    const target = list.find((t) => t.type === "page" && t.webSocketDebuggerUrl) || list[0];
    console.log("        target: " + target.type + "  " + target.url.slice(0, 70));
    console.log("        wsUrl : " + String(target.webSocketDebuggerUrl).slice(0, 90));
    console.log("        proxy : HTTP_PROXY=" + (process.env.HTTP_PROXY || "-") + " NO_PROXY=" + (process.env.NO_PROXY || "-"));

    const tA = Date.now();
    cdp = await CDP.attach(target.webSocketDebuggerUrl);
    console.log("        CDP attached in " + (Date.now() - tA) + " ms");
    await cdp.send("Runtime.enable");
    await cdp.send("Log.enable");
    await cdp.send("Network.enable");
    await cdp.send("Page.enable");

    cdp.on((m) => {
      if (m.method === "Network.loadingFailed") netErr.push(m.params.errorText);
      if (m.method === "Network.responseReceived") {
        const s = m.params.response.status;
        if (s >= 400) badResp.push(m.params.response.url + " -> " + s);
      }
      if (m.method === "Runtime.exceptionThrown") exc.push(m.params.exceptionDetails.text || "exception");
      if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") {
        consErr.push((m.params.args || []).map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 200));
      }
    });

    await cdp.send("Page.navigate", { url: PAGE });
    /* 等页面自己就绪 */
    const t1 = Date.now();
    let ready = false;
    while (Date.now() - t1 < TIMEOUT_MS) {
      await sleep(300);
      try {
        ready = await cdp.eval("!!(window.QX && window.QXUI && window.QXUI.state)");
      } catch (e) { /* 页面还在导航 */ }
      if (ready) break;
    }
    ok(ready, "B1 页面在 " + TIMEOUT_MS + "ms 内就绪（window.QX + QXUI.state）");
    if (!ready) {
      const title = await cdp.eval("document.title").catch(() => "?");
      note("document.title = " + title);
      throw new Error("页面未就绪");
    }

    /* ── 1. 脚本加载序与真实字节 ── */
    const order = await cdp.eval(`Array.from(document.querySelectorAll('script[src]')).map(s=>s.getAttribute('src')).filter(s=>/qx-(params|util|territory|events|save|settle|turnflow|core)\\.js/.test(s))`);
    const EXPECT = ["qx-params.js", "qx-util.js", "qx-territory.js", "qx-events.js", "qx-save.js", "qx-settle.js", "qx-turnflow.js", "qx-core.js"];
    ok(order.length === 8, "B2 qx-* 脚本标签恰为 8 个", "实得 " + order.length + ": " + order.join(","));
    ok(JSON.stringify(order.map((s) => s.split("/").pop())) === JSON.stringify(EXPECT),
       "B3 脚本顺序 = params→util→territory→events→save→settle→**turnflow**→core",
       "实得 " + order.join(" → "));

    const loaded = await cdp.eval(`(function(){
      var out={};
      ["QXPARAMS","QXUTIL","QXTERR","QXEVT","QXSAVE","QXSETTLE","QXTURN","QX"].forEach(function(g){
        out[g] = (window[g]==null) ? null : Object.keys(window[g]).length;
      });
      return out;
    })()`);
    note("各全局导出键数: " + JSON.stringify(loaded));
    for (const g of ["QXPARAMS", "QXUTIL", "QXTERR", "QXEVT", "QXSAVE", "QXSETTLE", "QXTURN", "QX"]) {
      ok(loaded[g] && loaded[g] > 0, "B4 全局 " + g + " 已挂载且非空", "实得 " + loaded[g]);
    }
    ok(loaded.QXTURN === 5, "B5 QXTURN 导出恰 5 键", "实得 " + loaded.QXTURN);
    ok(loaded.QX === 71, "B6 QX 仍为 71 键（门面键集未变）", "实得 " + loaded.QX);

    /* ── 2. 5 个进行逻辑键的来源必须是 QXTURN ── */
    const src = await cdp.eval(`(function(){
      var keys=["settleTurn","enterNextSeason","previewEconomy","flow","yearLabel"];
      var o={};
      keys.forEach(function(k){ o[k] = (window.QX[k] === window.QXTURN[k]) ? "QXTURN" : (window.QX[k]===window.QXSETTLE[k] ? "QXSETTLE(旧!)" : "其他/未定义"); });
      return o;
    })()`);
    for (const k of Object.keys(src)) ok(src[k] === "QXTURN", "B7 转发来源 " + k + " = QXTURN", "实得 " + src[k]);

    /* ── 3. 内部注入键不得泄漏到 QX（E-5） ── */
    const leak = await cdp.eval(`["buildSnapshot","snapshotRes","findNation"].filter(function(k){ return Object.prototype.hasOwnProperty.call(window.QX,k); })`);
    ok(Array.isArray(leak) && leak.length === 0, "B8 3 个内部注入键未泄漏到 QX（E-5 保持）", "泄漏: " + JSON.stringify(leak));
    const inSettle = await cdp.eval(`["buildSnapshot","snapshotRes","findNation"].every(function(k){ return Object.prototype.hasOwnProperty.call(window.QXSETTLE,k); })`);
    ok(inSettle === true, "B9 3 个内部注入键确实存在于 QXSETTLE（供 turnflow 注入）");

    /* ── 4. 真实跑通一季 ── */
    const run1 = await cdp.eval(`(function(){
      try{
        var st = window.QXUI.state;
        var t0 = st.turn, p0 = st.phase;
        var g=0;
        while(window.QX.pendingDeliberations(st).length && g++<200){
          var d=window.QX.pendingDeliberations(st)[0];
          var r=window.QX.resolveDeliberation(st, d.id, (d.options[0]&&d.options[0].id)||d.options[0]);
          if(!r.ok) return {ok:false, why:"resolveDeliberation 失败: " + r.error};
          st=r.state;
        }
        var resolved=g;
        var adv=window.QX.flow.advance({}, st);
        if(!adv.ok) return {ok:false, why:"advance 失败: " + adv.error};
        window.QXUI.state=adv.state;
        window.QXUI.renderAll();
        return {ok:true, t0:t0, t1:adv.state.turn, p0:p0, p1:adv.state.phase,
                resolved:resolved, gameOver: adv.gameOver || null,
                seasonIdx: adv.state.seasonIdx, yearIdx: adv.state.yearIdx,
                resources: [window.QX.qin(adv.state).silver, window.QX.qin(adv.state).grain,
                            window.QX.qin(adv.state).troops, window.QX.qin(adv.state).prestige],
                year: window.QX.yearLabel(adv.state.yearIdx), season: window.QX.SEASONS[adv.state.seasonIdx]};
      }catch(e){ return {ok:false, why: String(e && e.message || e)}; }
    })()`);
    ok(run1.ok, "B10 浏览器内真实跑通一季（清朝议 → flow.advance）", run1.why || "");
    if (run1.ok) {
      note("turn " + run1.t0 + " → " + run1.t1 + ", phase " + run1.p0 + " → " + run1.p1 +
           ", 清朝议 " + run1.resolved + " 条, seasonIdx=" + run1.seasonIdx + ", yearIdx=" + run1.yearIdx);
      note("四资源 = " + run1.resources.join(" / ") + "   " + run1.year + " " + run1.season);
      ok(run1.t1 === run1.t0 + 1, "B11 turn 递增 1", "实得 " + run1.t0 + " → " + run1.t1);
      ok(run1.p1 === "season", "B12 advance 后 phase 回到 season", "实得 " + run1.p1);
      ok(typeof run1.year === "string" && run1.year.length > 0, "B13 QX.yearLabel 可用", "实得 " + JSON.stringify(run1.year));
    }

    /* ── 5. 预览/门闸在浏览器里可达 ── */
    const gates = await cdp.eval(`(function(){
      var st=window.QXUI.state;
      return { canSettle: window.QX.canSettle(st).ok, previewKeys: Object.keys(window.QX.previewEconomy(st)).length,
               yl: [window.QX.yearLabel(0), window.QX.yearLabel(1)] };
    })()`);
    ok(gates.canSettle === true, "B14 清完朝议后 canSettle 放行", "实得 " + gates.canSettle);
    ok(gates.previewKeys > 0, "B15 previewEconomy 返回结构", "键数 " + gates.previewKeys);
    ok(Array.isArray(gates.yl) && gates.yl.length === 2, "B16 yearLabel(0/1) 可用", JSON.stringify(gates.yl));

    /* ── 6. 错误面 ── */
    ok(exc.length === 0, "B17 0 未捕获异常", JSON.stringify(exc).slice(0, 300));
    ok(consErr.length === 0, "B18 0 console.error", JSON.stringify(consErr).slice(0, 300));
    ok(netErr.length === 0, "B19 0 资源加载失败", JSON.stringify(netErr).slice(0, 300));
    ok(badResp.length === 0, "B20 0 个 4xx/5xx 响应", JSON.stringify(badResp).slice(0, 300));

    const mapErr = await cdp.eval(`(function(){ var e=document.getElementById('qxMapError'); return e? (e.hidden?null:e.textContent.slice(0,160)) : 'no-el'; })()`);
    ok(mapErr === null || mapErr === "no-el", "B21 地图无错误条（#qxMapError 未显示）", "实得 " + JSON.stringify(mapErr));

  } catch (e) {
    fail++; fails.push("运行期异常: " + e.message);
    console.log("  FAIL  运行期异常: " + e.message);
  } finally {
    if (cdp) cdp.close();
    try { proc.kill(); } catch (e) { /* ignore */ }
    await sleep(600);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* ignore */ }
  }

  const out = path.join(process.cwd(), "verify-browser-report.json");
  fs.writeFileSync(out, JSON.stringify({
    session: "MODULE_SPLIT_TURNFLOW_20261017", page: PAGE,
    passed: pass, failed: fail, fails,
    at: new Date().toISOString()
  }, null, 2), "utf8");
  fs.writeFileSync(path.join(process.cwd(), "verify-browser-output.txt"), logLines.join("\n"), "utf8");

  console.log("\n──────────────────────────────");
  console.log("通过 " + pass + " 项，失败 " + fail + " 项");
  if (fail) { console.log(""); fails.forEach((f) => console.log("  FAIL " + f)); }
  console.log("落盘: verify-browser-report.json / verify-browser-output.txt");
  process.exit(fail ? 1 : 0);
})();