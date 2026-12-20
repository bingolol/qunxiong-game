/* ═══════════════════════════════════════════════════════════
   群雄 · 水墨预览截图 + 验收脚本（真实浏览器渲染）
   用法：node shoot.js
   输出：shots/*.png + verify-report.json
   说明：Edge headless + CDP；file:// 直开（预览页不依赖生产注入 CSS）
   ═══════════════════════════════════════════════════════════ */
"use strict";
const { spawn } = require("child_process");
const http = require("http");
const fs = require("fs");
const path = require("path");

const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9455;
const DIR = __dirname;
const ROOT = path.resolve(DIR, "..", "..");
const SHOTS = path.join(DIR, "shots");
const WS_PATH = "C:\\Users\\Administrator\\AppData\\Local\\Temp\\opencode\\pw\\node_modules\\ws";

const PAGES = [
  { id: "a-suxuan", file: "a-suxuan.html", name: "A 素宣棋局" },
  { id: "b-xuanmo", file: "b-xuanmo.html", name: "B 玄墨夜议" },
  { id: "c-shiqing", file: "c-shiqing.html", name: "C 石青山河" }
];
const SIZES = [
  { w: 1536, h: 1024 },
  { w: 1280, h: 800 }
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let d = "";
      res.on("data", (c) => (d += c));
      res.on("end", () => { try { resolve(JSON.parse(d)); } catch (e) { reject(e); } });
    }).on("error", reject);
  });
}

/* ── 静态检查：重复 id / 本地引用 / preserveAspectRatio ── */
function staticChecks() {
  const report = { dupIds: {}, missingRefs: [], okRefs: [], par: {} };
  for (const p of PAGES) {
    const fp = path.join(DIR, p.file);
    const html = fs.readFileSync(fp, "utf8").replace(/^﻿/, "");
    const par = /preserveAspectRatio="([^"]+)"/.exec(html);
    report.par[p.file] = par ? par[1] : null;
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    const seen = {};
    const dup = [];
    for (const id of ids) {
      seen[id] = (seen[id] || 0) + 1;
      if (seen[id] === 2) dup.push(id);
    }
    if (dup.length) report.dupIds[p.file] = dup;
    const refs = [
      ...[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1])
    ].filter((r) => !/^(https?:|#|data:)/.test(r));
    for (const r of refs) {
      if (r.startsWith(".")) {
        const abs = path.resolve(DIR, r);
        if (fs.existsSync(abs)) report.okRefs.push(`${p.file} -> ${r}`);
        else report.missingRefs.push(`${p.file} -> ${r}`);
      }
    }
  }
  return report;
}

/* ── 静态文案扫描：旧朝代词 + 六资源词 + 后世机构词（文档标注 scan-allow 的行豁免） ── */
const ALLOW_MARK = "scan-allow";
const BANNED_COPY = [
  "大明", "崇祯", "明朝", "帝藏", "帑藏", "内帑", "粮储", "兵马", "威望", "人心", "尚可",
  "辽饷", "九边", "户部", "司礼", "科道", "厂卫", "市舶", "驿递", "登莱", "海警", "言路",
  "太仓", "山东", "漕运", "水师", "明 ·", "明·"
];
const SCAN_FILES = ["a-suxuan.html", "b-xuanmo.html", "c-shiqing.html", "ink-data.js", "index.html", "README.md"];
const EXPECT_RES = ["银两", "粮仓", "兵力", "名望"];

function scanCopy() {
  const out = { hits: [], perFile: {}, files: SCAN_FILES.length, banned: BANNED_COPY.length };
  for (const f of SCAN_FILES) {
    const fp = path.join(DIR, f);
    if (!fs.existsSync(fp)) { out.hits.push(`${f}: 文件缺失`); out.perFile[f] = -1; continue; }
    const lines = fs.readFileSync(fp, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/);
    let n = 0;
    lines.forEach((line, i) => {
      if (line.indexOf(ALLOW_MARK) >= 0) return;
      for (const t of BANNED_COPY) {
        if (line.indexOf(t) >= 0) {
          out.hits.push(`${f}:${i + 1} 「${t}」 ${line.trim().slice(0, 70)}`);
          n++;
        }
      }
    });
    out.perFile[f] = n;
  }
  return out;
}

/* ── 原图位图指纹：证明未改动 无错.png ── */
function mapAssetInfo() {
  const fp = path.join(ROOT, "无错.png");
  const st = fs.statSync(fp);
  const h = require("crypto").createHash("sha256").update(fs.readFileSync(fp)).digest("hex");
  return { path: "无错.png", bytes: st.size, mtime: st.mtime.toISOString(), sha256: h };
}

/* ── 对比度 ── */
function lum(rgb) {
  const c = rgb.map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a, b) {
  const l1 = lum(a), l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const CHECK_EXPR = `
  const __lum = (rgb) => { const c = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const __ratio = (a, b) => { const l1 = __lum(a), l2 = __lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  (async () => {
  const out = { overflow: {}, panels: {}, text: [], ready: window.__inkReady, errs: window.__inkErrs || [] };
  out.overflow.docX = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  out.overflow.docY = document.documentElement.scrollHeight - document.documentElement.clientHeight;
  const sel = ['.topbar', '.left', '.right', '.map-pane', '.map-frame', '.navbar',
               '.power', '.affairs', '.left-scroll', '.left-spine', '#toasts'];
  for (const s of sel) {
    const e = document.querySelector(s);
    if (!e) { out.panels[s] = 'absent'; continue; }
    const r = e.getBoundingClientRect();
    const hidden = (e.scrollHeight - e.clientHeight);
    out.panels[s] = {
      x: Math.round(r.left), y: Math.round(r.top),
      w: Math.round(r.width), h: Math.round(r.height),
      fitsViewport: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1,
      scrollHidden: e.scrollHeight > e.clientHeight + 1 ? hidden : 0
    };
  }
  out.counts = {
    nav: document.querySelectorAll('.nav-item').length,
    power: document.querySelectorAll('.prow').length,
    affairs: document.querySelectorAll('.af-item').length,
    paths: document.querySelectorAll('#borderLayer path').length,
    res: document.querySelectorAll('.res-item').length,
    acts: document.querySelectorAll('[data-op]').length,
    mapHref: (document.getElementById('mapBg') || {}).getAttribute
      ? document.getElementById('mapBg').getAttribute('href') : null,
    hl: document.getElementById('hitHighlight') && document.getElementById('hitHighlight').hasAttribute('href'),
    pName: (document.getElementById('pName') || {}).textContent
  };
  out.res = {
    count: document.querySelectorAll('.res-item').length,
    names: [].map.call(document.querySelectorAll('.res-item .rk'), (e) => e.textContent.trim()),
    titles: [].map.call(document.querySelectorAll('.res-item'), (e) => e.getAttribute('title') || ''),
    overflow: (() => { const r = document.querySelector('.res'); return r ? (r.scrollWidth - r.clientWidth) : -99; })()
  };
  out.era = ((document.querySelector('.era') || {}).textContent || '').replace(/\\s+/g, ' ').trim();
  out.selPower = ((document.querySelector('.prow.is-sel .pname') || {}).textContent || '').trim();
  out.apOverflow = (() => { const a = document.querySelector('.ap'); return a ? (a.scrollWidth - a.clientWidth) : 0; })();
  out.clipped = [];
  document.querySelectorAll('body *').forEach((e) => {
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    const oy = cs.overflowY;
    if ((oy === 'hidden' || oy === 'auto' || oy === 'scroll') && e.scrollHeight > e.clientHeight + 1) {
      const cls = (typeof e.className === 'string' && e.className.trim())
        ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : '';
      out.clipped.push({ s: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + cls, h: e.clientHeight, c: e.scrollHeight });
    }
  });
  const parse = (s) => (s.match(/[\\d.]+/g) || []).slice(0, 3).map(Number);
  const bgOf = (el) => {
    let n = el;
    while (n && n !== document.documentElement) {
      const b = getComputedStyle(n).backgroundColor;
      const p = parse(b);
      const alpha = (b.match(/[\\d.]+/g) || [])[3];
      if (p.length === 3 && (alpha === undefined || Number(alpha) > 0.85)) return p;
      n = n.parentElement;
    }
    return [245, 244, 240];
  };
  const samples = [
    ['.blurb', '左栏描述'], ['.kv .v', '属性数值'], ['.kv .k', '属性标签'],
    ['.af-text', '政事正文'], ['.af-tag', '政事标签'], ['.pname', '大势势力名'],
    ['.pval', '大势数值'], ['.nav-item', '导航'], ['.res-item b', '资源数字'],
    ['.res-item', '资源标签'], ['.act-hint', '行动提示'], ['.force .fn', '驻军名'],
    ['.act-row .cost', '行动成本'], ['.sec', '分区标题'], ['.prov-sub', '省副标题'],
    ['.map-note', '地图注记'], ['.power-foot', '大势脚注'], ['.lh-label', '栏头标签']
  ];
  for (const [s, label] of samples) {
    const e = document.querySelector(s);
    if (!e || !e.textContent.trim()) continue;
    const cs = getComputedStyle(e);
    const fg = parse(cs.color);
    const bg = bgOf(e);
    const r = Math.round(__ratio(fg, bg) * 100) / 100;
    out.text.push({ label, sel: s, fg: cs.color, bg: 'rgb(' + bg.join(',') + ')', ratio: r, pass: r >= 4.5 });
  }

  /* ── 全图 / 竖题款 / UI 标题 / 衬底 / 点击命中（meet 修订验收） ── */
  out.mapFull = null; out.inscription = null; out.backdrop = null; out.brand = null; out.hitProbe = { ok: false, phase: "skip" };
  try {
    const svg = document.getElementById('map');
    const imgEl = document.getElementById('mapBg');
    const frame = document.querySelector('.map-frame');
    const gr = imgEl.getBoundingClientRect(), fr = frame.getBoundingClientRect();
    const ctm = svg && svg.getScreenCTM ? svg.getScreenCTM() : null;
    const toC = (x, y) => { const p = new DOMPoint(x, y).matrixTransform(ctm); return [p.x, p.y]; };
    out.mapFull = {
      par: svg.getAttribute('preserveAspectRatio'),
      x: gr.left, y: gr.top, w: gr.width, h: gr.height,
      frame: { x: fr.left, y: fr.top, w: fr.width, h: fr.height },
      insideFrame: gr.left >= fr.left - 1 && gr.top >= fr.top - 1 && gr.right <= fr.right + 1 && gr.bottom <= fr.bottom + 1,
      insideViewport: gr.left >= -1 && gr.top >= -1 && gr.right <= innerWidth + 1 && gr.bottom <= innerHeight + 1,
      aspectRatio: gr.height > 0 ? gr.width / gr.height : 0,
      aspectOk: gr.height > 0 ? Math.abs(gr.width / gr.height - 1536 / 1024) < 0.02 : false,
      gapX: Math.round(fr.width - gr.width), gapY: Math.round(fr.height - gr.height),
      scale: gr.width / 1536
    };
    /* 原位图左上竖题款区域（x15..87 / y13..244）必须映射在框内且在视口内 */
    if (ctm) {
      const a = toC(15, 13), b = toC(87, 244);
      out.inscription = {
        p1: [Math.round(a[0]), Math.round(a[1])], p2: [Math.round(b[0]), Math.round(b[1])],
        visible: a[0] >= fr.left - 1 && a[1] >= fr.top - 1 && b[0] <= fr.right + 1 && b[1] <= fr.bottom + 1 &&
                 a[0] >= -1 && a[1] >= -1 && b[0] <= innerWidth + 1 && b[1] <= innerHeight + 1
      };
    }
    /* 空余带衬底：不透明 + 有纹理 + 非近白（不刺眼） */
    const scs = getComputedStyle(svg);
    const mrgb = (scs.backgroundColor || '').match(/[\\d.]+/g) || [];
    const bAlpha = mrgb.length > 3 ? Number(mrgb[3]) : (mrgb.length === 3 ? 1 : 0);
    const bLum = __lum([Number(mrgb[0] || 0), Number(mrgb[1] || 0), Number(mrgb[2] || 0)]);
    out.backdrop = {
      color: scs.backgroundColor, image: (scs.backgroundImage || 'none').slice(0, 70),
      alpha: bAlpha, lum: Math.round(bLum * 1000) / 1000,
      opaque: bAlpha >= 0.5, hasTexture: (scs.backgroundImage || 'none') !== 'none',
      notGlaring: bAlpha >= 0.5 && bLum < 0.93
    };
    /* 界面标题「群雄争霸」 */
    const brand = document.querySelector('.brand');
    const br = brand ? brand.getBoundingClientRect() : { left: -99, top: -99, right: -99, bottom: -99, width: 0, height: 0 };
    out.brand = {
      text: brand ? brand.textContent.trim() : null,
      ok: !!brand && brand.textContent.trim() === '群雄争霸' && br.width > 0 && br.height > 0 &&
          br.left >= -1 && br.top >= -1 && br.right <= innerWidth + 1 && br.bottom <= innerHeight + 1
    };
    /* 点击命中：解码选中高亮取边缘像素 → 换选他国 → 衬底带点选不误命中 → 回点原像素选回秦 */
    const hlEl = document.getElementById('hitHighlight');
    const href = hlEl ? hlEl.getAttribute('href') : null;
    const pNameEl = document.getElementById('pName');
    if (href && ctm && pNameEl && pNameEl.textContent.trim() === '秦') {
      const loadImg = (src) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
      const hi = await loadImg(href);
      const cv = document.createElement('canvas'); cv.width = hi.width; cv.height = hi.height;
      const cx2 = cv.getContext('2d'); cx2.drawImage(hi, 0, 0);
      const dat = cx2.getImageData(0, 0, cv.width, cv.height).data;
      const rxs = [], rys = [];
      for (let i = 0; i < dat.length; i += 4) {
        if (dat[i + 3] >= 250) { rxs.push((i / 4) % cv.width); rys.push(Math.floor((i / 4) / cv.width)); }
      }
      const cands = [];
      if (rxs.length) {
        let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, sx = 0, sy = 0;
        for (let i = 0; i < rxs.length; i++) {
          if (rxs[i] < x0) x0 = rxs[i]; if (rxs[i] > x1) x1 = rxs[i];
          if (rys[i] < y0) y0 = rys[i]; if (rys[i] > y1) y1 = rys[i];
          sx += rxs[i]; sy += rys[i];
        }
        const push = (bx, by) => { if (bx >= 0 && by >= 0 && bx < cv.width && by < cv.height) cands.push([bx, by]); };
        push(Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2));          // 描边 bbox 中心（区域内部）
        push(Math.round(sx / rxs.length), Math.round(sy / rxs.length));        // 描边质心
        for (let a = 1; a <= 3; a++) for (let b = 1; b <= 3; b++) {            // bbox 内 3×3 网格
          push(Math.round(x0 + (x1 - x0) * a / 4), Math.round(y0 + (y1 - y0) * b / 4));
        }
      }
      out.hitProbe = { phase: rxs.length ? 'decode' : 'no-ring', ring: rxs.length, cands: cands.length, ok: false, tries: [] };
      if (cands.length) {
        const row = document.querySelector('.prow');
        if (row) row.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        out.hitProbe.afterRow = pNameEl.textContent.trim();
        if (gr.top - (fr.top + 4) > 45 * (gr.height / 1024)) {
          svg.dispatchEvent(new MouseEvent('click', { clientX: fr.left + fr.width / 2, clientY: fr.top + 4, bubbles: true }));
          out.hitProbe.afterBand = pNameEl.textContent.trim();
        }
        for (let ci = 0; ci < cands.length && pNameEl.textContent.trim() !== '秦'; ci++) {
          const p = new DOMPoint(cands[ci][0], cands[ci][1]).matrixTransform(ctm);
          svg.dispatchEvent(new MouseEvent('click', { clientX: p.x, clientY: p.y, bubbles: true }));
          out.hitProbe.tries.push({ bx: cands[ci][0], by: cands[ci][1], sx: Math.round(p.x), sy: Math.round(p.y), n: pNameEl.textContent.trim() });
        }
        out.hitProbe.afterMap = pNameEl.textContent.trim();
        out.hitProbe.ok = out.hitProbe.afterRow === '楚' && out.hitProbe.afterMap === '秦' &&
          (!out.hitProbe.afterBand || out.hitProbe.afterBand === out.hitProbe.afterRow);
      }
      if (pNameEl.textContent.trim() !== '秦') {
        const pl = document.querySelector('.prow.is-player');
        if (pl) pl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        out.hitProbe.restored = pNameEl.textContent.trim();
      }
    } else {
      out.hitProbe = { phase: 'skip', ok: false };
    }
  } catch (e) {
    out.mapFullErr = String(e && e.message);
  }
  return out;
})()`;

async function main() {
  fs.mkdirSync(SHOTS, { recursive: true });
  const stat = staticChecks();
  const scan = scanCopy();
  console.log(`静态文案扫描: ${scan.files} 个文件 × ${scan.banned} 个旧词 → 命中 ${scan.hits.length}`);

  const ud = path.join(process.env.TEMP, "ink-prev-profile");
  fs.rmSync(ud, { recursive: true, force: true });
  const proc = spawn(EDGE, [
    "--headless=new", "--disable-gpu", "--no-sandbox",
    `--user-data-dir=${ud}`, `--remote-debugging-port=${PORT}`,
    "--no-first-run", "--no-default-browser-check",
    `--window-size=${SIZES[0].w},${SIZES[0].h}`, "about:blank"
  ], { stdio: "ignore" });

  let version = null;
  for (let i = 0; i < 50; i++) {
    try { version = await getJson(`http://127.0.0.1:${PORT}/json/version`); break; }
    catch (e) { await sleep(200); }
  }
  if (!version) { proc.kill(); throw new Error("CDP 未就绪"); }
  console.log("CDP:", version.Browser);

  const WebSocket = require(WS_PATH);
  const list = await getJson(`http://127.0.0.1:${PORT}/json/list`);
  const target = list.find((t) => t.type === "page") || list[0];
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.on("open", res); ws.on("error", rej); });

  let id = 0;
  const pending = {};
  const consoleErrs = [];
  ws.on("message", (m) => {
    const o = JSON.parse(m);
    if (o.id && pending[o.id]) { pending[o.id].res(o.result); delete pending[o.id]; }
    if (o.method === "Runtime.exceptionThrown") {
      consoleErrs.push(String(o.params.exceptionDetails && o.params.exceptionDetails.text));
    }
    if (o.method === "Runtime.consoleAPICalled" && o.params.type === "error") {
      consoleErrs.push(o.params.args.map((a) => a.value || a.description || "").join(" "));
    }
    if (o.method === "Log.entryAdded") {
      const e = o.params.entry;
      if (e.level === "error" && !/favicon/.test(e.url || "")) consoleErrs.push(e.text + " " + (e.url || ""));
    }
  });
  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const i = ++id;
      pending[i] = { res, rej };
      ws.send(JSON.stringify({ id: i, method, params }));
      setTimeout(() => { if (pending[i]) { rej(new Error("timeout " + method)); delete pending[i]; } }, 30000);
    });

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Log.enable");

  const results = [];
  for (const p of PAGES) {
    for (const sz of SIZES) {
      await send("Emulation.setDeviceMetricsOverride", {
        width: sz.w, height: sz.h, deviceScaleFactor: 1, mobile: false
      });
      const url = "file:///" + path.join(DIR, p.file).replace(/\\/g, "/") + "?cb=" + Date.now();
      await send("Page.navigate", { url });
      await sleep(500);

      /* 等待 ready + 聚光图挂上 */
      let ready = null, hl = false;
      for (let i = 0; i < 60; i++) {
        const r = await send("Runtime.evaluate", {
          expression: `JSON.stringify({r:window.__inkReady,e:window.__inkErrs||[],
            hl:!!(document.getElementById('hitHighlight')&&document.getElementById('hitHighlight').hasAttribute('href')),
            n:document.querySelectorAll('.prow').length})`,
          returnByValue: true
        });
        const v = JSON.parse(r.result.value);
        ready = v.r; hl = v.hl;
        if (ready === true && v.n > 0 && (hl || i > 20)) break;
        await sleep(200);
      }
      await sleep(700);

      const chk = await send("Runtime.evaluate", { expression: CHECK_EXPR, returnByValue: true, awaitPromise: true });
      if (!chk.result || chk.result.value === undefined) {
        console.log("EVAL FAIL", p.file, sz.w, JSON.stringify(chk.exceptionDetails || chk.result));
      }
      const data = (chk.result && chk.result.value) || { overflow: {}, panels: {}, text: [], ready: null, errs: ["evaluate-failed"], counts: {} };

      /* 资源树：确认底图/脚本真的加载了 */
      let resources = [];
      try {
        const tree = await send("Page.getResourceTree");
        resources = (tree.frameTree.resources || []).map((r) => ({
          url: decodeURIComponent(r.url).split("/").pop(), type: r.type, size: r.size
        }));
      } catch (e) { /* ignore */ }

      const shot = await send("Page.captureScreenshot", { format: "png" });
      const shotName = `${p.id}-${sz.w}x${sz.h}.png`;
      fs.writeFileSync(path.join(SHOTS, shotName), Buffer.from(shot.data, "base64"));

      const errs = [...consoleErrs, ...(data.errs || [])];
      consoleErrs.length = 0;

      results.push({
        page: p.file, size: `${sz.w}x${sz.h}`, shot: `shots/${shotName}`,
        ready, consoleErrs: errs,
        counts: data.counts,         overflow: data.overflow, panels: data.panels, clipped: data.clipped || [],
        res: data.res, era: data.era, selPower: data.selPower, apOverflow: data.apOverflow,
        text: data.text,
        mapFull: data.mapFull, mapFullErr: data.mapFullErr, inscription: data.inscription,
        backdrop: data.backdrop, brand: data.brand, hitProbe: data.hitProbe,
        contrastFails: data.text.filter((t) => !t.pass).map((t) => `${t.label}(${t.sel})=${t.ratio}`),
        viewportFails: Object.entries(data.panels)
          .filter(([k, v]) => v !== "absent" && !v.fitsViewport).map(([k]) => k),
        resources
      });
      const F = data.mapFull || {};
      console.log(`✓ ${p.file} @ ${sz.w}x${sz.h} ready=${ready} paths=${data.counts.paths} ` +
        `prow=${data.counts.power} nav=${data.counts.nav} errs=${errs.length} ` +
        `res=${data.res ? data.res.count : '?'}[${(data.res && data.res.names || []).join('/')}] sel=${data.selPower} ` +
        `full=${F.insideFrame && F.insideViewport && F.aspectOk ? 'Y' : 'N'}(${F.par || '?'}) ` +
        `ins=${data.inscription && data.inscription.visible ? 'Y' : 'N'} ` +
        `brand=${data.brand && data.brand.ok ? 'Y' : 'N'} hit=${data.hitProbe && data.hitProbe.ok ? 'Y' : 'N'}`);
    }
  }

  const report = { browser: version.Browser, when: new Date().toISOString(), static: stat, scan, mapAsset: mapAssetInfo(), results };
  fs.writeFileSync(path.join(DIR, "verify-report.json"), JSON.stringify(report, null, 2), "utf8");

  /* 汇总 */
  let fail = 0;
  const lines = [];
  if (stat.missingRefs.length) { fail++; lines.push("缺失引用: " + stat.missingRefs.join(", ")); }
  if (Object.keys(stat.dupIds).length) { fail++; lines.push("重复 id: " + JSON.stringify(stat.dupIds)); }
  if (scan.hits.length) { fail++; lines.push("静态文案扫描命中 (" + scan.hits.length + "):\n  " + scan.hits.join("\n  ")); }
  /* preserveAspectRatio 必须是 meet（整幅可见），不得回退 slice 裁切 */
  for (const p of PAGES) {
    const par = stat.par[p.file];
    if (!par || !/meet/.test(par)) { fail++; lines.push(`${p.file} preserveAspectRatio=${par}（应为 xMidYMid meet）`); }
  }
  for (const r of results) {
    if (r.ready !== true) { fail++; lines.push(`${r.page}@${r.size} ready=${r.ready}`); }
    if (r.consoleErrs.length) { fail++; lines.push(`${r.page}@${r.size} 控制台: ${r.consoleErrs.join(" | ")}`); }
    if (r.viewportFails.length) { fail++; lines.push(`${r.page}@${r.size} 出界: ${r.viewportFails.join(",")}`); }
    if (r.contrastFails.length) { fail++; lines.push(`${r.page}@${r.size} 对比度不足: ${r.contrastFails.join(", ")}`); }
    if (r.clipped && r.clipped.length) { fail++; lines.push(`${r.page}@${r.size} 裁切: ` + r.clipped.map((c) => `${c.s}(${c.h}<${c.c})`).join(", ")); }
    if (r.counts.paths < 2) { fail++; lines.push(`${r.page}@${r.size} 国界 path=${r.counts.paths}`); }
    if (!/无错\.png/.test(r.counts.mapHref || "")) { fail++; lines.push(`${r.page}@${r.size} 底图 href=${r.counts.mapHref}`); }
    const bg = r.resources.find((x) => /无错/.test(x.url));
    if (!bg) { fail++; lines.push(`${r.page}@${r.size} 资源树无底图`); }
    /* 国家级资源栏：恰四项 + 准确名称 + 不溢出 */
    const R = r.res || {};
    if (R.count !== 4) { fail++; lines.push(`${r.page}@${r.size} 资源项数=${R.count}（应为 4）`); }
    if (JSON.stringify(R.names) !== JSON.stringify(EXPECT_RES)) {
      fail++; lines.push(`${r.page}@${r.size} 资源名称=[${(R.names || []).join("、")}] 应为 [${EXPECT_RES.join("、")}]`);
    }
    if (R.titles && JSON.stringify(R.titles) !== JSON.stringify(EXPECT_RES)) {
      fail++; lines.push(`${r.page}@${r.size} 资源 title=[${(R.titles || []).join("、")}]`);
    }
    if (R.overflow > 1) { fail++; lines.push(`${r.page}@${r.size} 资源栏溢出 ${R.overflow}px（1536 与 1280 两档均须不溢出）`); }
    if (r.apOverflow > 1) { fail++; lines.push(`${r.page}@${r.size} 行动点溢出 ${r.apOverflow}px`); }
    /* 纪年：战国·秦 占位，禁止旧朝代 */
    const era = r.era || "";
    if (!/战国/.test(era) || !/秦/.test(era) || !/元年/.test(era) || /大明|崇祯|明朝/.test(era)) {
      fail++; lines.push(`${r.page}@${r.size} 纪年异常:「${era}」`);
    }
    /* 默认选中 = 秦 */
    if ((r.counts.pName || "").trim() !== "秦") { fail++; lines.push(`${r.page}@${r.size} 左栏默认势力=${r.counts.pName}`); }
    if ((r.selPower || "").trim() !== "秦") { fail++; lines.push(`${r.page}@${r.size} 天下大势高亮=${r.selPower}`); }
    /* ── 全图 / 题款 / 衬底 / UI 标题 / 点击命中 ── */
    const F = r.mapFull;
    if (r.mapFullErr) { fail++; lines.push(`${r.page}@${r.size} 全图检查异常: ${r.mapFullErr}`); }
    if (!F) { fail++; lines.push(`${r.page}@${r.size} 全图检查缺失`); }
    else {
      if (!/meet/.test(F.par || "")) { fail++; lines.push(`${r.page}@${r.size} par=${F.par}`); }
      if (!F.insideFrame || !F.insideViewport) {
        fail++; lines.push(`${r.page}@${r.size} 底图未完整显示 insideFrame=${F.insideFrame} insideViewport=${F.insideViewport}`);
      }
      if (!F.aspectOk) { fail++; lines.push(`${r.page}@${r.size} 底图宽高比=${(F.aspectRatio || 0).toFixed(4)}（应≈1.5）`); }
      if (F.gapX < -1 || F.gapY < -1) { fail++; lines.push(`${r.page}@${r.size} 被裁切 gapX=${F.gapX} gapY=${F.gapY}`); }
    }
    if (!r.inscription || !r.inscription.visible) {
      fail++; lines.push(`${r.page}@${r.size} 左上竖题款不可见 ${JSON.stringify(r.inscription || null)}`);
    }
    const bd = r.backdrop || {};
    if (!bd.opaque || !bd.hasTexture || !bd.notGlaring) {
      fail++; lines.push(`${r.page}@${r.size} 衬底不合格 opaque=${bd.opaque} texture=${bd.hasTexture} notGlaring=${bd.notGlaring} color=${bd.color} img=${bd.image}`);
    }
    if (!r.brand || !r.brand.ok) {
      fail++; lines.push(`${r.page}@${r.size} UI 标题「群雄争霸」缺失/不可见 text=${r.brand && r.brand.text}`);
    }
    const hp = r.hitProbe || {};
    if (!hp.ok) {
      fail++; lines.push(`${r.page}@${r.size} 地图点击命中未通过 phase=${hp.phase} row=${hp.afterRow} map=${hp.afterMap} band=${hp.afterBand}`);
    }
  }
  console.log("\n===== 验收 =====");
  console.log(lines.length ? lines.join("\n") : "全绿");
  console.log(`静态扫描: ${scan.files} 文件 × ${scan.banned} 旧词 → ${scan.hits.length} 命中`);
  console.log("报告: " + path.join(DIR, "verify-report.json"));

  ws.close();
  proc.kill();
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
