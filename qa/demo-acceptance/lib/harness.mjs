import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { connectCDP } from "./cdp.mjs";
import { launch } from "./browser.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PAGE_OPS = readFileSync(path.join(HERE, "page-ops.js"), "utf8");

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class Waiting extends Error {}

export class QA {
  static async start({ url, runDir, headless = true, width = 1600, height = 1000 }) {
    const browser = await launch({ headless, width, height });
    let conn;
    try {
      conn = await connectCDP(browser.versionInfo.webSocketDebuggerUrl);
    } catch (e) {
      await browser.stop();
      throw e;
    }
    const { targetId } = await conn.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await conn.send("Target.attachToTarget", { targetId, flatten: true });
    const qa = new QA({ browser, conn, sessionId, runDir, targetId });
    qa.installCollectors();
    for (const m of ["Page.enable", "Runtime.enable", "Log.enable", "Network.enable"]) {
      await qa.call(m);
    }
    await qa.call("Page.addScriptToEvaluateOnNewDocument", { source: PAGE_OPS });
    await qa.navigate(url);
    return qa;
  }

  constructor({ browser, conn, sessionId, runDir, targetId }) {
    this.browser = browser;
    this.conn = conn;
    this.sid = sessionId;
    this.runDir = runDir;
    this.targetId = targetId;
    this.shotsDir = path.join(runDir, "shots");
    mkdirSync(this.shotsDir, { recursive: true });
    this.consoleMsgs = [];
    this.netIssues = [];
    this.pageExceptions = [];
    this.requests = new Map();
    this.evidence = [];
  }

  call(method, params = {}) {
    return this.conn.send(method, params, this.sid);
  }

  installCollectors() {
    const off = this.conn.on((msg) => {
      if (msg.sessionId !== this.sid) return;
      const p = msg.params || {};
      if (msg.method === "Runtime.consoleAPICalled") {
        this.consoleMsgs.push({
          type: p.type,
          text: (p.args || []).map((a) => (a.value !== undefined ? String(a.value) : a.description || "")).join(" ")
        });
      } else if (msg.method === "Runtime.exceptionThrown") {
        const d = p.exceptionDetails || {};
        this.pageExceptions.push(d.exception ? d.exception.description || d.text : d.text);
      } else if (msg.method === "Log.entryAdded") {
        const e = p.entry || {};
        this.consoleMsgs.push({ type: e.level, text: e.text || "", url: e.url || "" });
      } else if (msg.method === "Network.requestWillBeSent") {
        this.requests.set(p.requestId, p.request.url);
      } else if (msg.method === "Network.loadingFailed") {
        if (p.canceled || (p.errorText || "").includes("ERR_ABORTED")) return;
        const url = this.requests.get(p.requestId) || p.url || "";
        this.netIssues.push({ url, error: p.errorText || "", type: "failed" });
      } else if (msg.method === "Network.responseReceived") {
        const st = p.response ? p.response.status : 0;
        if (st >= 400) this.netIssues.push({ url: p.response.url, error: "HTTP " + st, type: "status" });
      }
    });
    this.offCollectors = off;
  }

  classifyNet() {
    const local = [];
    const external = [];
    for (const it of this.netIssues) {
      if (/^file:/i.test(it.url)) local.push(it);
      else external.push(it);
    }
    const localConsole = this.consoleMsgs.filter((m) => {
      const t = (m.text || "").toLowerCase();
      if (t.includes("cdn.jsdelivr") || t.includes("unpkg.com") || t.includes("err_name_not_resolved") || t.includes("err_internet_disconnected") || t.includes("err_connection")) return false;
      return m.type === "error" || m.type === "assert" || m.type === "warning" && /qx|game-shell|mask|canvas|undefined|failed/.test(t);
    });
    const externalConsole = this.consoleMsgs.filter((m) => !localConsole.includes(m));
    return { local, external, localConsole, externalConsole };
  }

  async tryEval(expression) {
    try {
      const r = await this.call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) {
        const d = r.exceptionDetails;
        return { ok: false, error: d.exception ? d.exception.description || d.text : d.text };
      }
      return { ok: true, value: r.result ? r.result.value : undefined };
    } catch (e) {
      return { ok: false, error: String(e && e.message ? e.message : e) };
    }
  }

  async evalv(expression) {
    const r = await this.tryEval(expression);
    if (!r.ok) throw new Error("evaluate failed: " + r.error);
    return r.value;
  }

  async waitForLoad(timeout = 20000) {
    return new Promise((resolve, reject) => {
      let off;
      const timer = setTimeout(() => {
        if (off) off();
        reject(new Error("load event timeout"));
      }, timeout);
      off = this.conn.on((msg) => {
        if (msg.sessionId === this.sid && msg.method === "Page.loadEventFired") {
          clearTimeout(timer);
          off();
          resolve();
        }
      });
    });
  }

  async ready(timeout = 30000) {
    const deadline = Date.now() + timeout;
    let last = null;
    while (Date.now() < deadline) {
      const r = await this.tryEval("!!(window.__qa && window.__qa.ready && window.__qa.ready())");
      if (r.ok && r.value) return true;
      last = r.ok ? false : r.error;
      await sleep(150);
    }
    throw new Waiting("UI not ready within " + timeout + "ms: " + last);
  }

  async navigate(url) {
    const p = this.waitForLoad();
    await this.call("Page.navigate", { url });
    await p;
    await this.ready();
  }

  async reload() {
    const p = this.waitForLoad();
    await this.call("Page.reload", { ignoreCache: false });
    await p;
    await this.ready();
  }

  async setViewport(width, height) {
    if (width == null) {
      await this.call("Emulation.clearDeviceMetricsOverride");
      return;
    }
    await this.call("Emulation.setDeviceMetricsOverride", {
      width, height, deviceScaleFactor: 1, mobile: false, screenWidth: width, screenHeight: height
    });
    await sleep(250);
  }

  async shot(name, expression) {
    const res = await this.call("Page.captureScreenshot", { format: "png" });
    const file = path.join(this.shotsDir, name + ".png");
    writeFileSync(file, Buffer.from(res.data, "base64"));
    const rel = "shots/" + name + ".png";
    if (expression) {
      const s = await this.tryEval(expression);
      if (s.ok && typeof s.value === "string" && s.value.startsWith("data:image/png;base64,")) {
        const f2 = path.join(this.shotsDir, name + "-crop.png");
        writeFileSync(f2, Buffer.from(s.value.slice("data:image/png;base64,".length), "base64"));
        this.evidence.push("shots/" + name + "-crop.png");
      }
    }
    this.evidence.push(rel);
    return rel;
  }

  addEvidence(rel) {
    if (rel && !this.evidence.includes(rel)) this.evidence.push(rel);
    return rel;
  }

  async teardown() {
    try {
      if (this.offCollectors) this.offCollectors();
      await this.conn.send("Browser.close", {}, undefined);
    } catch { }
    try { this.conn.close(); } catch { }
    await this.browser.stop();
  }
}
