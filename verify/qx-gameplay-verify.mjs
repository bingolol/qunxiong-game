/* qx-gameplay-verify.mjs — 战国玩法 Demo file:// 浏览器验证
   独立 profile 启动本机 Edge（不触碰用户已有浏览器），走完 ≥3 季真实闭环，
   校验地图/题款/资源/朝议/政策（含重复推进拒绝）/季报（无邦交关系入账行）/
   情报迷雾（季报无全表、风闻无标签、estimate 粗粒度、军务涉秦分层）/
   AI 行动付全成本与两阶段快照选择/存读档/自动档读取（含损坏恢复与终局后读取）/
   确定性/终局接线/窄屏/人口当前状态。
   产物：verify/shots/*.png + verify/qx-gameplay-report.{md,json} */
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PAGE_URL = "file:///C:/Users/Administrator/Desktop/qunxiong/qunxiong-main-ui.design/pages/game-shell.html";
const REPO = "C:/Users/Administrator/Desktop/qunxiong";
const SHOTS = path.join(REPO, "verify", "shots");
const TMP = (process.env.LOCALAPPDATA || process.env.TEMP) + "/Temp/opencode";
const PORT = 9461;
const PROF = path.join(TMP, `qx-gp-profile-${Date.now()}`);

fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(PROF, { recursive: true });

const requireFromPw = createRequire(path.join(TMP, "pw", "probe.mjs"));
const { chromium } = requireFromPw("playwright-core");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
function check(id, name, pass, detail) {
  results.push({ id, name, pass: !!pass, detail: String(detail == null ? "" : detail) });
  console.log(`${pass ? "PASS" : "FAIL"} [${id}] ${name}${detail ? " — " + detail : ""}`);
}
function note(msg) { console.log("NOTE " + msg); }

const pageErrors = [], consoleErrors = [], localFails = [], extFails = [], badStatus = [], warnings = [];
let browser = null;
let fatal = null;

async function shot(name) {
  await page.screenshot({ path: path.join(SHOTS, name) });
  note("截图 " + name);
}

let page = null;

try {
  browser = spawn(EDGE, [
    "--headless=new", "--disable-gpu", "--no-sandbox", "--remote-allow-origins=*",
    `--user-data-dir=${PROF}`, `--remote-debugging-port=${PORT}`,
    "--no-first-run", "about:blank",
  ], { stdio: "ignore" });

  let cdpOk = false;
  for (let i = 0; i < 100; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) { cdpOk = true; break; } } catch {}
    await sleep(300);
  }
  if (!cdpOk) throw new Error("CDP 端口未就绪");

  const ctx = await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`);
  page = await ctx.newPage();
  await page.setViewportSize({ width: 1600, height: 1000 });

  page.on("pageerror", (e) => pageErrors.push(String(e.message || e)));
  page.on("console", (m) => {
    if (m.type() === "error") {
      const loc = m.location()?.url || "";
      if (/favicon/.test(loc)) return;
      consoleErrors.push(m.text() + (loc ? " @ " + loc : ""));
    } else if (m.type() === "warning") warnings.push(m.text());
  });
  page.on("requestfailed", (r) => {
    const u = r.url(), err = `${r.failure()?.errorText || "?"}`;
    if (u.startsWith("file://")) localFails.push(`${u} :: ${err}`);
    else extFails.push(`${u} :: ${err}`);
  });
  page.on("response", (r) => {
    if (r.status() >= 400) badStatus.push(`${r.status()} ${r.url()}`);
  });

  /* ═════ 1. 加载与启动 ═════ */
  await page.goto(PAGE_URL, { waitUntil: "load", timeout: 60000 });
  await page.waitForFunction(() => window.QXUI && QXUI.state, null, { timeout: 30000 });
  await sleep(700);

  const boot = await page.evaluate(() => {
    const st = QXUI.state;
    const q = QX.qin(st);
    const txt = (s) => { const e = document.querySelector(s); return e ? e.textContent.trim() : ""; };
    return {
      turn: st.turn, seasonIdx: st.seasonIdx, season: QX.SEASONS[st.seasonIdx],
      year: QX.yearLabel(st.yearIdx), phase: st.phase,
      dyn: txt("#era-dyn"), eraYear: txt("#era-year"), eraSeason: txt("#era-season"),
      resKeys: [...document.querySelectorAll(".res-item")].map((e) => e.dataset.res),
      resText: { silver: txt("#res-silver"), grain: txt("#res-grain"), troops: txt("#res-troops"), prestige: txt("#res-prestige"), ap: txt("#res-ap") + txt("#res-apmax") },
      auto: !!localStorage.getItem("qx-save-auto"),
      pend: QX.pendingDeliberations(st).length,
      modalOn: document.querySelector("#modal").classList.contains("on"),
      mTitle: txt("#mTitle"),
      nav: [...document.querySelectorAll("#navItems .nav-item")].map((e) => e.dataset.panel + ":" + e.textContent.trim()),
      ap: st.player.ap, apMax: st.player.apMax,
      q: { silver: q.silver, grain: q.grain, troops: q.troops, prestige: q.prestige },
      eraDynOk: QX.SEASONS.length === 4,
    };
  });
  check("B1", "加载后 QXUI 新局就绪", boot.turn === 1 && boot.phase === "season",
    `turn=${boot.turn} phase=${boot.phase}`);
  check("B2", "开屏自动打开「大朝会」且待决朝议 ≥1",
    boot.modalOn && boot.mTitle === "大朝会" && boot.pend >= 1,
    `modal=${boot.modalOn} title=${boot.mTitle} 待决=${boot.pend}`);
  check("B3", "顶栏时代=战国·秦 · 孝公元年 · 春",
    boot.dyn.includes("战国") && boot.eraYear.includes("孝公元年") && boot.eraSeason === "春",
    `${boot.dyn} ${boot.eraYear} ${boot.eraSeason}`);
  check("B4", "顶栏 6 资源键 silver/grain/troops/prestige/ap/pop",
    JSON.stringify(boot.resKeys) === JSON.stringify(["silver", "grain", "troops", "prestige", "ap", "pop"]),
    boot.resKeys.join(","));
  const f1 = (n) => String(Math.round(n * 10) / 10);
  check("B5", "顶栏数值=状态真实值",
    Number(boot.resText.silver) === Math.round(boot.q.silver * 10) / 10 &&
    Number(boot.resText.grain) === Math.round(boot.q.grain * 10) / 10 &&
    Number(boot.resText.troops) === Math.round(boot.q.troops * 10) / 10 &&
    Number(boot.resText.prestige) === Math.round(boot.q.prestige * 10) / 10 &&
    boot.resText.ap === boot.ap + "/" + boot.apMax,
    `银${boot.resText.silver} 粮${boot.resText.grain} 兵${boot.resText.troops} 望${boot.resText.prestige} AP${boot.resText.ap}`);
  check("B6", "季初自动存档已写入", boot.auto, "qx-save-auto=" + boot.auto);
  const navKeys = boot.nav.map((n) => n.split(":")[0]);
  const navLabels = boot.nav.map((n) => n.split(":").slice(1).join(":"));
  check("B7", "导航 10 项战国面板且无明代旧项",
    boot.nav.length === 10 && navKeys.includes("court") && navKeys.includes("intel") &&
    navKeys.includes("reform") && navKeys.includes("settle") &&
    !navLabels.some((l) => /后宫|厂卫|市舶|兵马|好感/.test(l)) &&
    navLabels.some((l) => l.includes("探报")) && navLabels.some((l) => l.includes("关市")),
    navLabels.join("/"));
  await shot("01-boot-court.png");

  /* ═════ 2. 未决朝议时不能结算（闸门） ═════ */
  await page.evaluate(() => openPanel("settle"));
  await sleep(150);
  const gate = await page.evaluate(() => {
    const b = document.querySelector('[data-qx="settle"]');
    const g = QX.canSettle(QXUI.state);
    const gateText = (document.querySelector("#mBody .qx-gate") || {}).textContent || "";
    return { disabled: b ? b.disabled : null, ok: g.ok, reasons: g.reasons, gateText: gateText.trim() };
  });
  check("G1", "朝议未决 → 结算按钮禁用", gate.disabled === true && gate.ok === false,
    `disabled=${gate.disabled} reasons=${(gate.reasons || []).join("；")}`);
  check("G2", "闸门文案给出「不能结算」与去向", /不能结算/.test(gate.gateText) && /大朝会/.test(gate.gateText),
    gate.gateText.slice(0, 60));
  await shot("02-settle-blocked.png");

  /* ═════ 3. 地图完整性 + 点选秦 + 情报接线 ═════ */
  await page.evaluate(() => { if (document.querySelector("#modal").classList.contains("on")) closePanel(); });
  await sleep(200);
  const map = await page.evaluate(() => {
    const svg = document.getElementById("map");
    const ctm = svg && svg.getScreenCTM();
    const toS = (x, y) => new DOMPoint(x, y).matrixTransform(ctm);
    const corners = [[0, 0], [1536, 0], [1536, 1024], [0, 1024]].map(([x, y]) => toS(x, y));
    const xs = corners.map((p) => p.x), ys = corners.map((p) => p.y);
    const img = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
    const frame = document.querySelector(".map-frame").getBoundingClientRect();
    const inside = (r, b, tol = 2) => r.left >= b.left - tol && r.top >= b.top - tol && r.right <= b.right + tol && r.bottom <= b.bottom + tol;
    const mapBg = document.getElementById("mapBg");
    const href = mapBg ? (mapBg.getAttribute("href") || mapBg.getAttribute("xlink:href") || "") : "";
    const bb = mapBg && mapBg.getBBox ? mapBg.getBBox() : null;
    /* 动态地图（qx-map.js）接管后：静态国界层被 display:none 让位，
       所以这里必须区分「DOM 里存在」与「真的可见」，否则 M4 会靠隐藏节点假通过。 */
    const borderLayer = document.getElementById("borderLayer");
    const staticHidden = !!(borderLayer && borderLayer.getAttribute("display") === "none");
    const allPaths = [...document.querySelectorAll("#map path")];
    const natPaths = allPaths.filter((p) => (p.getAttribute("stroke") || "") === "#d8402f").length;
    const natPaths2 = allPaths.filter((p) => (p.getAttribute("stroke") || "") === "#6c1a10").length;
    const tint = document.getElementById("dominionTint");
    const tintHref = tint ? (tint.getAttribute("href") || "") : "";
    const dyn = window.QXMAP || null;
    let qinPt = null, count = 0, sample = [];
    for (let y = Math.ceil(frame.top + 8); y < frame.bottom - 8 && !qinPt; y += 6) {
      for (let x = Math.ceil(frame.left + 8); x < frame.right - 8; x += 6) {
        const m = toMap(x, y);
        const t = regionAt(m[0], m[1]);
        if (t && t.name) {
          count++;
          if (sample.length < 6 && !sample.includes(t.name)) sample.push(t.name);
          if (t.name === "秦") { qinPt = { x, y }; break; }
        }
      }
    }
    return {
      loaded, maskData: !!maskData, regions: Object.keys(terrById).length,
      href, hrefOk: href.includes("无错.png"),
      hrefIsDynamic: href.includes("qx-map-terrain.png"),
      bboxOk: !!(bb && bb.width === 1536 && bb.height === 1024),
      imgBoxInFrame: inside(img, frame),
      natPaths, natPaths2, staticHidden,
      tintIsData: /^data:image\/png;base64,/.test(tintHref),
      tintLen: tintHref.length,
      dynReady: !!(dyn && dyn.ready), dynFailed: !!(dyn && dyn.failed),
      dynErr: dyn ? dyn.error : "QXMAP 不存在",
      dynGlyphs: dyn && dyn.stats ? dyn.stats.glyphs : -1,
      dynHasFallback: !!(dyn && typeof dyn.fallback === "function"),
      errBarHidden: !!(document.getElementById("qxMapError") || {}).hidden,
      sampleHit: count, sample, qinPt,
      scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth,
    };
  });
  /* 底图位图是否真正解码成功（题款在图内，解码成功即可视作完整） */
  const imgProbe = await page.evaluate(() => new Promise((res) => {
    const i = new Image();
    i.onload = () => res({ ok: i.naturalWidth === 1536 && i.naturalHeight === 1024, w: i.naturalWidth, h: i.naturalHeight });
    i.onerror = () => res({ ok: false, w: 0, h: 0 });
    i.src = "../assets/无错.png";
    setTimeout(() => res({ ok: false, w: i.naturalWidth || 0, h: i.naturalHeight || 0, timeout: true }), 8000);
  }));
  /* 动态地形层位图解码（动态地图可见性的硬证据） */
  const dynProbe = await page.evaluate(() => new Promise((res) => {
    if (!window.QXMAP_DATA) return res({ ok: false, why: "QXMAP_DATA 缺失" });
    const i = new Image();
    i.onload = () => res({ ok: i.naturalWidth === 1536 && i.naturalHeight === 1024, w: i.naturalWidth, h: i.naturalHeight });
    i.onerror = () => res({ ok: false, w: 0, h: 0 });
    i.src = window.QXMAP_DATA.terrain;
    setTimeout(() => res({ ok: false, w: 0, timeout: true }), 8000);
  }));
  /* 归属层（动态淡彩 + 红线 + 文字）确实是 1536×1024 的位图 */
  const tintProbe = await page.evaluate(() => new Promise((res) => {
    const t = document.getElementById("dominionTint");
    const h = t ? (t.getAttribute("href") || "") : "";
    if (!/^data:image\/png;base64,/.test(h)) return res({ ok: false, len: h.length, why: "非 data: URI" });
    const i = new Image();
    i.onload = () => res({ ok: i.naturalWidth === 1536 && i.naturalHeight === 1024, w: i.naturalWidth, h: i.naturalHeight, len: h.length });
    i.onerror = () => res({ ok: false, w: 0, h: 0, len: h.length });
    i.src = h;
    setTimeout(() => res({ ok: false, w: 0, len: h.length, timeout: true }), 8000);
  }));
  /* 原图可逆回退：真的触发一次 QXMAP.fallback()，确认静态原图回来、国界层恢复，
     然后重新初始化把动态地图装回去 —— 只看「函数存在」不算验证。 */
  const fallbackProbe = await page.evaluate(async () => {
    const bg = document.getElementById("mapBg");
    const bl = document.getElementById("borderLayer");
    const bar = document.getElementById("qxMapError");
    const before = { href: bg.getAttribute("href"), blDisplay: bl.getAttribute("display") };
    if (!window.QXMAP || typeof QXMAP.fallback !== "function") {
      return { ok: false, why: "QXMAP.fallback 不可用" };
    }
    QXMAP.fallback("验收脚本触发的回退演练");
    await new Promise((r) => setTimeout(r, 120));
    const during = {
      href: bg.getAttribute("href"),
      blDisplay: bl.getAttribute("display"),
      tintCleared: !(document.getElementById("dominionTint").getAttribute("href") || ""),
      barShown: bar ? !bar.hidden : null,
      barText: bar ? bar.textContent.slice(0, 40) : null,
    };
    // 复位：重新初始化动态地图，确认回退是**可逆**的
    QXMAP._sig = null;
    QXMAP.failed = false; QXMAP.ready = false; QXMAP.error = null;
    const back = await new Promise((res) => {
      QXMAP.init((ok2) => { if (ok2 && window.QXUI && QXUI.state) QXMAP.render(QXUI.state); res(ok2); });
      setTimeout(() => res(false), 4000);
    });
    return { ok: true, before, during, restored: back,
      after: { href: bg.getAttribute("href"), blDisplay: bl.getAttribute("display"),
               barHidden: bar ? bar.hidden : null },
      glyphs: window.QXMAP.stats.glyphs };
  });
  check("M1", "mask 数据与索引就绪（32 国）", map.loaded && map.maskData && map.regions === 32,
    `regions=${map.regions} maskData=${map.maskData}`);
  check("M2", "动态归属地图可见：QXMAP 就位 + 地形层与归属层均为 1536×1024 且整图落在地图框内",
    map.dynReady && !map.dynFailed && map.errBarHidden
      && map.hrefIsDynamic && dynProbe.ok && tintProbe.ok
      && map.bboxOk && map.imgBoxInFrame,
    `ready=${map.dynReady} failed=${map.dynFailed} err="${map.dynErr}" href=${map.href}`
    + ` | 地形=${dynProbe.w}x${dynProbe.h} 归属层=${tintProbe.w}x${tintProbe.h}`
    + ` | bbox=${map.bboxOk} inFrame=${map.imgBoxInFrame}`);
  check("M2b", "归属层真的画了内容（字形数 > 0，归属色板已应用）",
    map.dynGlyphs > 0 && map.tintIsData && map.tintLen > 10000,
    `字形=${map.dynGlyphs} 归属层字节=${map.tintLen}`);
  check("M3", "命中采样多国且找到秦",
    map.sampleHit > 300 && !!map.qinPt && map.sample.length >= 4,
    `采样命中=${map.sampleHit} 样本=${map.sample.join("/")}`);
  check("M4", "红色陆上国界可见：动态地图接管时由 qx-map 画异 owner 红线，静态国界层让位隐藏",
    map.dynReady
      ? (map.staticHidden && map.natPaths >= 1 && map.natPaths2 >= 1 && map.tintIsData)
      : (!map.staticHidden && map.natPaths >= 1 && map.natPaths2 >= 1),
    map.dynReady
      ? `动态接管：静态层隐藏=${map.staticHidden} 遗留路径(衬${map.natPaths2}/面${map.natPaths}) 归属层红线=${map.tintIsData}`
      : `静态模式：红面=${map.natPaths} 衬=${map.natPaths2}`);
  check("M5", "题款随整图完整可见（meet 整图在框内 + 图 bbox=1536×1024）",
    map.bboxOk && map.imgBoxInFrame, `bboxOk=${map.bboxOk}`);
  check("M5b", "原图资产仍完好可解码（回退路径依赖它，1536×1024）",
    imgProbe.ok, `probe=${imgProbe.w}x${imgProbe.h}${imgProbe.timeout ? " 超时" : ""}`);
  check("M5c", "原图可逆回退：触发 fallback 后静态原图回来 + 国界层恢复 + 错误条提示；再初始化可复原",
    fallbackProbe.ok
      && fallbackProbe.during.href.includes("无错.png")
      && fallbackProbe.during.blDisplay === null
      && fallbackProbe.during.tintCleared
      && fallbackProbe.during.barShown === true
      && fallbackProbe.restored === true
      && fallbackProbe.after.href.includes("qx-map-terrain.png")
      && fallbackProbe.after.blDisplay === "none"
      && fallbackProbe.after.barHidden === true
      && fallbackProbe.glyphs > 0,
    fallbackProbe.ok
      ? `回退时 href=${fallbackProbe.during.href} 边界层=${fallbackProbe.during.blDisplay} `
        + `tint已清=${fallbackProbe.during.tintCleared} 错误条=${fallbackProbe.during.barShown} `
        + `| 复原=${fallbackProbe.restored} href=${fallbackProbe.after.href} 字形=${fallbackProbe.glyphs}`
      : `不可用：${fallbackProbe.why}`);
  check("M6", "无横向溢出（宽屏）", map.scrollW <= map.innerW + 2, `${map.scrollW} <= ${map.innerW}`);

  if (map.qinPt) {
    await page.mouse.click(map.qinPt.x, map.qinPt.y);
    await sleep(250);
    const sel = await page.evaluate(() => ({
      name: (document.querySelector("#pName") || {}).textContent,
      selected: document.querySelector("#leftPanel").classList.contains("is-selected"),
      intelLvl: (document.querySelector("#pIntelLvl") || {}).textContent,
      occBtnDisabled: (document.querySelector("#pOccBtn") || {}).disabled,
    }));
    check("M7", "点击秦 → 左栏选中且情报=本国准确值",
      sel.name === "秦" && sel.selected && /本国/.test(sel.intelLvl || ""),
      `name=${sel.name} intel=${sel.intelLvl}`);
    check("M8", "占领按钮保持停用（首版无占领机制）", sel.occBtnDisabled === true, "");
  } else {
    check("M7", "点击秦 → 左栏选中", false, "未在画框内找到秦像素");
    check("M8", "占领按钮停用", false, "跳过");
  }
  await shot("03-map-qin-selected.png");

  /* 真实导航点击：探报面板 */
  await page.click('#navItems .nav-item[data-panel="intel"]');
  await sleep(200);
  const intel = await page.evaluate(() => {
    const rows = document.querySelectorAll("#mBody table.qx-table tr").length;
    const txt = (document.querySelector("#mTitle") || {}).textContent;
    const body = (document.querySelector("#mBody") || {}).textContent || "";
    return { title: txt, rows, hasExactNote: /不显示他国精确/.test(body), hasWind: /风闻/.test(body) };
  });
  check("I1", "导航点击打开「探报」且含 32 国表",
    intel.title === "探报" && intel.rows >= 32, `title=${intel.title} rows=${intel.rows}`);
  check("I2", "情报面板声明不泄露他国精确值", intel.hasExactNote && intel.hasWind, "");

  /* ═════ 4. 处理朝议（真实点击选项） ═════
     （模态打开时导航被遮挡，切面板走 openPanel —— 与底栏导航同一代码路径；
      真实底栏点击已在上一步「探报」验证。） */
  await page.evaluate(() => openPanel("court"));
  await sleep(200);
  let opts = await page.$$eval('.qx-opt[data-qx="delib"]', (els) => els.length);
  let delibClicks = 0;
  while (opts > 0 && delibClicks < 30) {
    await page.click('.qx-opt[data-qx="delib"]');
    delibClicks++;
    await sleep(150);
    opts = await page.$$eval('.qx-opt[data-qx="delib"]', (els) => els.length);
  }
  const afterDelib = await page.evaluate(() => ({
    pend: QX.pendingDeliberations(QXUI.state).length,
    done: (QXUI.state.deliberations || []).filter((d) => d.resolved).length,
    gateOk: QX.canSettle(QXUI.state).ok,
    doneText: /本季已决/.test(document.querySelector("#mBody").textContent),
  }));
  check("D1", "朝议全部处理（点击 N 次）", afterDelib.pend === 0 && delibClicks > 0,
    `点击=${delibClicks} 待决=${afterDelib.pend}`);
  check("D2", "处理后闸门放行且显示「本季已决」", afterDelib.gateOk && afterDelib.doneText,
    `done=${afterDelib.done}`);
  await shot("04-court-resolved.png");

  /* ═════ 5. 行动：募兵（AP/四资源校验） ═════ */
  await page.evaluate(() => openPanel("state"));
  await sleep(200);
  const beforeAct = await page.evaluate(() => ({ ap: QXUI.state.player.ap, troops: QX.qin(QXUI.state).troops }));
  const recruitSel = '#mBody [data-qx="act"][data-a="recruit"]';
  const recruitExists = await page.$(recruitSel);
  if (recruitExists) {
    await page.click(recruitSel);
    await sleep(250);
  }
  const afterAct = await page.evaluate(() => ({ ap: QXUI.state.player.ap, troops: QX.qin(QXUI.state).troops, resAp: (document.querySelector("#res-ap") || {}).textContent }));
  check("A1", "募兵执行：AP −1 且顶栏同步",
    !!recruitExists && afterAct.ap === beforeAct.ap - 1 && afterAct.resAp === String(afterAct.ap),
    `AP ${beforeAct.ap}→${afterAct.ap} 顶栏=${afterAct.resAp}`);
  check("A2", "兵力较执行前上升", afterAct.troops > beforeAct.troops,
    `${beforeAct.troops}→${afterAct.troops}`);
  await shot("05-state-recruited.png");

  /* ═════ 5b. 赈济后左栏/顶栏人口 = 当前状态（复核修复：enrichLeft 用当前 commanderies） ═════ */
  const popBeforeRelief = await page.evaluate(() => {
    const cmd = QXUI.state.player.commanderies.find((c) => c.name === "内史");
    return { total: QX.totalPop(QXUI.state.player), neishi: cmd.pop };
  });
  const reliefSel = '#mBody [data-qx="act"][data-a="relief"]';
  const reliefBtn = await page.$(reliefSel);
  if (reliefBtn) { await reliefBtn.click(); await sleep(250); }
  const popAfterRelief = await page.evaluate(() => {
    const cmd = QXUI.state.player.commanderies.find((c) => c.name === "内史");
    const txt = (s) => { const e = document.querySelector(s); return e ? e.textContent.trim() : ""; };
    const note = txt("#pIntelNote");
    return {
      total: QX.totalPop(QXUI.state.player), neishi: cmd.pop,
      pPop: txt("#pPop"), resPop: txt("#res-pop"),
      noteHasCurrent: note.includes("内史 " + cmd.pop),
      noteStale: note.includes("内史 " + (QX.PARAMS.commanderies.find((c) => c.name === "内史") || {}).pop),
      ap: QXUI.state.player.ap,
    };
  });
  check("PX1", "赈济后总人口 +1 且左栏 #pPop 与顶栏 #res-pop 一致（当前状态非静态）",
    !!reliefBtn && popAfterRelief.total === popBeforeRelief.total + 1 &&
    popAfterRelief.neishi === popBeforeRelief.neishi + 1 &&
    popAfterRelief.pPop === popAfterRelief.resPop + "万" &&
    parseFloat(popAfterRelief.pPop) === popAfterRelief.total,
    `人口 ${popBeforeRelief.total}→${popAfterRelief.total} #pPop=${popAfterRelief.pPop} #res-pop=${popAfterRelief.resPop}`);
  check("PX2", "左栏分郡明细显示当前值（含当前内史、无过期静态值）",
    popAfterRelief.noteHasCurrent && !popAfterRelief.noteStale,
    `note 含当前内史=${popAfterRelief.noteHasCurrent} 含过期静态值=${popAfterRelief.noteStale}`);

  /* ═════ 6. 政策切片：提出 → 表态 → 推进 ═════ */
  await page.evaluate(() => openPanel("reform"));
  await sleep(200);
  const silverBeforePolicy = await page.evaluate(() => QX.qin(QXUI.state).silver);
  let policyPendingOk = false, policyDetail = "";
  const proposeBtn = await page.$('#mBody [data-qx="propose"]');
  if (proposeBtn) {
    await page.click('#mBody [data-qx="propose"]');
    await sleep(250);
    const discussed = await page.evaluate(() => {
      const d = QXUI.state.player.pendingPolicyDiscussion;
      return d ? { name: d.name, support: d.support, oppose: d.oppose, voices: (d.voices || []).length } : null;
    });
    if (discussed) {
      const enact = await page.$('#mBody [data-qx="enact"]');
      if (enact) {
        await page.click('#mBody [data-qx="enact"]');
        await sleep(250);
      }
      const final = await page.evaluate(() => ({
        active: QXUI.state.player.activePolicies.length,
        pendingPol: QXUI.state.player.pendingPolicies.length,
        pending: QXUI.state.player.pendingPolicyDiscussion,
        silver: QX.qin(QXUI.state).silver,
        ap: QXUI.state.player.ap,
      }));
      /* 规则：确认推行进 pendingPolicies，下一季初才转入 activePolicies（效果下一季生效） */
      policyPendingOk = final.pendingPol === 1 && final.active === 0 && !final.pending &&
        final.silver < silverBeforePolicy;
      policyDetail = `提出「${discussed.name}」支持${discussed.support}/反${discussed.oppose} → pending=${final.pendingPol} active=${final.active} 银${silverBeforePolicy}→${final.silver}（含反对溢价）`;
    } else policyDetail = "提出后无讨论对象";
  } else policyDetail = "无 propose 按钮";
  check("P1", "政策 提出→表态→推进（确认入待生效队列、费用含反对溢价已扣）",
    policyPendingOk, policyDetail);
  /* 复核修复：重复推进必须被拒绝且状态不变（UI 已不再给 waiting 政策显示推进按钮，
     此处直接调用规则层模拟双击/重放） */
  const dupEnact = await page.evaluate(() => {
    const pend = QXUI.state.player.pendingPolicies[0];
    if (!pend) return { skip: true };
    const before = JSON.stringify(QXUI.state);
    const silverBefore = QX.qin(QXUI.state).silver;
    const r = QX.enactPolicy(QXUI.state, pend.id);
    const after = JSON.stringify(QXUI.state);
    const uiShowsEnact = !!document.querySelector('#mBody [data-qx="enact"]');
    return {
      skip: false, rejected: r.ok === false, err: r.error || "",
      unchanged: before === after, silverUnchanged: QX.qin(QXUI.state).silver === silverBefore,
      pendingCount: QXUI.state.player.pendingPolicies.filter((p) => p.id === pend.id).length,
      uiHidesEnact: !uiShowsEnact,
    };
  });
  check("P3", "重复推进被拒绝（ok=false、状态不变、UI 不再显示推进按钮）",
    !dupEnact.skip && dupEnact.rejected && dupEnact.unchanged && dupEnact.silverUnchanged &&
    dupEnact.pendingCount === 1 && dupEnact.uiHidesEnact,
    `err=${dupEnact.err} unchanged=${dupEnact.unchanged} pending=${dupEnact.pendingCount} uiEnact=${dupEnact.uiHidesEnact}`);
  await shot("06-reform-policy.png");

  /* ═════ 7. 第 1 季结算 → 季报 → 下一季 ═════ */
  await page.evaluate(() => openPanel("settle"));
  await sleep(200);
  const s1preview = await page.evaluate(() => {
    const t = document.querySelector("#mBody").textContent;
    const b = document.querySelector('[data-qx="settle"]');
    return { enabled: b ? !b.disabled : false, hasSeason: /本季（春/.test(t), txt: t.slice(0, 120) };
  });
  check("S1", "结算预估显示本季（春 ×1.0）且按钮可用", s1preview.enabled && s1preview.hasSeason, s1preview.txt.slice(0, 60));
  await shot("07-settle-preview-s1.png");
  await page.click('[data-qx="settle"]');
  await sleep(400);
  const rep1 = await page.evaluate(() => {
    const st = QXUI.state;
    const t = document.querySelector("#mBody").textContent;
    return {
      phase: st.phase, hasReport: !!st.report, label: st.report ? st.report.label : "",
      has4res: /银两/.test(t) && /粮仓/.test(t) && /兵力/.test(t) && /名望/.test(t),
      hasLines: /收支明细/.test(t), next: !!document.querySelector('[data-qx="next"]'),
      loadauto: !!document.querySelector('[data-qx="loadauto"]'),
      noRelLine: !(st.report && (st.report.lines.silver || []).some((l) => l.label === "邦交关系影响")),
    };
  });
  check("S2", "季报呈现（4 项资源+收支明细+下一季按钮）",
    rep1.phase === "report" && rep1.hasReport && rep1.has4res && rep1.hasLines && rep1.next,
    `label=${rep1.label}`);
  check("S9", "季报工具栏含「读取季初自动档」且无「邦交关系影响」入账行",
    rep1.loadauto && rep1.noRelLine, `loadauto=${rep1.loadauto} noRelLine=${rep1.noRelLine}`);

  /* ═════ 7b. 情报迷雾：季报无全表、风闻无标签、估计粗粒度、军务分层 ═════ */
  const fog = await page.evaluate(() => {
    const out = {};
    const st = QXUI.state;
    const rep = st.report;
    const LABELS = ["增戍边地", "固守", "求粮互市", "加征租赋", "扩军", "通商", "积贮待时", "裁兵节流", "苟安自保"];
    /* 白盒：内部报告保留完整 32 国真实数据 */
    out.naLen = rep ? rep.nationActions.length : 0;
    out.naReal = rep ? rep.nationActions.filter((a) => !a.player).every((a) => LABELS.includes(a.action)) : false;
    /* UI：季报表（仅本国行＋已知动向＋风闻汇总，不列全表）。details 默认折叠 → 用 textContent 读取 */
    const rows = Array.from(document.querySelectorAll("#mBody table.qx-table tr"))
      .map((tr) => tr.textContent.replace(/\s+/g, " ").trim());
    out.rowN = rows.length;
    out.hasSelf = rows.some((t) => /^秦/.test(t) && /本国/.test(t) && /准确/.test(t));
    out.hasAgg = rows.some((t) => /其余 \d+ 国/.test(t) && /风闻/.test(t));
    const lvl0 = rep ? rep.nationActions.filter((a) => !a.player && !(st.player.intel[a.name] || 0)) : [];
    out.lvl0N = lvl0.length;
    out.lvl0Leak = lvl0.filter((a) => rows.some((t) => t.includes(a.name) && t.includes(a.action)))
      .map((a) => a.name);
    out.rowDump = rows;
    /* 纪事：风闻行无「行动标签」、使者/探报行可有（层次可分） */
    const wind = rep ? rep.chronicle.filter((l) => l.startsWith("据风闻")) : [];
    const known = rep ? rep.chronicle.filter((l) => l.startsWith("据探报") || l.startsWith("据使者")) : [];
    out.windN = wind.length;
    out.windLeak = wind.filter((l) => l.includes("「")).length;
    out.windDump = wind.slice(0, 3);
    out.knownN = known.length;
    /* estimate 精度（页内克隆态，不改动当前局） */
    const s2 = JSON.parse(JSON.stringify(st));
    const setF = (name, t, p) => {
      const n = s2.nations.find((x) => x.name === name);
      n.troops = t; n.pop = p; n.lastAction = "加征租赋";
      n.crisis = { silver: false, grain: false, disarmed: false };
    };
    setF("楚", 21, 80);
    s2.player.intel = { "楚": 0 };
    out.e0 = QX.estimate(s2, "楚");
    s2.player.intel = { "楚": 1 };
    out.e1 = QX.estimate(s2, "楚");
    s2.player.intel = { "楚": 2 };
    out.e2 = QX.estimate(s2, "楚");
    out.estBad = [];
    [3, 7, 21, 33, 50, 99].forEach((t) => {
      [1, 2].forEach((lvl) => {
        setF("楚", t, 80);
        s2.player.intel = { "楚": lvl };
        const e = QX.estimate(s2, "楚");
        if (/\d\.\d/.test(e.troopsText) || e.troopsText.includes("±")) out.estBad.push(`${lvl}:${t}:${e.troopsText}`);
        if (e.troopsText === `${t}万` || e.troopsText === `${t} 万`) out.estBad.push(`exact:${t}`);
        if (e.troops !== undefined || e.pop !== undefined || e.silver !== undefined) out.estBad.push(`raw:${t}`);
      });
    });
    out.estTiers = { wind: out.e0.troopsText, envoy: out.e1.troopsText, scout: out.e2.troopsText };
    /* 军务面板（调用纯渲染函数，不跳离季报视图） */
    const whtml = (QXUI.viewWar() || {}).html || "";
    const wrows = (whtml.match(/<tr>[\s\S]*?<\/tr>/g) || []).filter((t) => t.includes("<td"));
    out.wRows = wrows.length;
    const qinRows = wrows.filter((t) => t.includes("秦·"));
    const otherRows = wrows.filter((t) => !t.includes("秦"));
    out.warOtherN = otherRows.length;
    out.warQinExact = qinRows.length > 0 &&
      qinRows.every((t) => /折兵 −[\d.]+ 万 · 耗银 −[\d.]+ 万两（确切）/.test(t));
    out.warOtherLeak = otherRows.filter((t) => /折兵 −|耗银 −|class="num"/.test(t)).length;
    out.warNote = /不涉及地图疆界/.test(whtml) && /仅涉秦冲突显示确切损耗/.test(whtml);
    out.warWind = otherRows.some((t) => t.includes("未详") || t.includes("据风闻"));
    return out;
  });
  check("FG1", "白盒：report.nationActions 仍为完整 32 国真实行动标签",
    fog.naLen === 32 && fog.naReal, `len=${fog.naLen} real=${fog.naReal}`);
  check("FG2", "UI 季报无 32 国全表：仅本国行＋风闻汇总行，风闻国精确行动行不可见",
    fog.rowN > 0 && fog.rowN <= 8 && fog.hasSelf && fog.hasAgg &&
    fog.lvl0N >= 30 && fog.lvl0Leak.length === 0 && fog.windN >= 1 && fog.windLeak === 0,
    `rows=${fog.rowN} self=${fog.hasSelf} agg=${fog.hasAgg} lvl0=${fog.lvl0N} leak=[${fog.lvl0Leak.join(",")}] wind=${fog.windN} leakW=${fog.windLeak} known=${fog.knownN} rowTexts=[${(fog.rowDump || []).join(" || ")}] wind1=${(fog.windDump || []).join(" // ")}`);
  check("FG3", "estimate 粗粒度：无小数±、无裸精确值、无原始字段、三层可分",
    fog.estBad.length === 0 && !/\d/.test(fog.estTiers.wind) &&
    /\d/.test(fog.estTiers.envoy) && /\d/.test(fog.estTiers.scout) &&
    fog.estTiers.envoy !== fog.estTiers.scout,
    `风闻=${fog.estTiers.wind} 使者=${fog.estTiers.envoy} 探报=${fog.estTiers.scout} bad=[${fog.estBad.join(";")}]`);
  check("FG4", "军务：仅涉秦冲突给确切损耗，他国行无精确数字，明示不涉疆界",
    fog.warQinExact && fog.warOtherN >= 1 && fog.warOtherLeak === 0 && fog.warNote && fog.warWind,
    `qin=${fog.warQinExact} other=${fog.warOtherN} leak=${fog.warOtherLeak} note=${fog.warNote}`);
  await shot("08-report-s1.png");
  await shot("08b-fog-report.png");
  await page.click('[data-qx="next"]');
  await sleep(350);
  const t2 = await page.evaluate(() => ({
    turn: QXUI.state.turn, season: QX.SEASONS[QXUI.state.seasonIdx],
    pend: QX.pendingDeliberations(QXUI.state).length,
    auto: !!localStorage.getItem("qx-save-auto"),
    modal: document.querySelector("#mTitle").textContent,
    active: QXUI.state.player.activePolicies.length,
    pendingPol: QXUI.state.player.pendingPolicies.length,
    activeNames: QXUI.state.player.activePolicies.map((p) => p.name),
  }));
  check("S3", "进入第 2 季 · 夏（新朝议随季初呈上）",
    t2.turn === 2 && t2.season === "夏" && t2.pend >= 1, `turn=${t2.turn} ${t2.season} 待决=${t2.pend}`);
  check("P2", "政策于下一季初转入已施行（效果下一季生效）",
    policyPendingOk && t2.pendingPol === 0 && t2.active === 1,
    `pending=${t2.pendingPol} active=${t2.active} 施行=[${t2.activeNames.join("、")}]`);

  /* ═════ 8. 第 2 季闭环（朝议+行动+结算） ═════ */
  opts = await page.$$eval('.qx-opt[data-qx="delib"]', (els) => els.length);
  while (opts > 0) {
    await page.click('.qx-opt[data-qx="delib"]');
    await sleep(120);
    opts = await page.$$eval('.qx-opt[data-qx="delib"]', (els) => els.length);
  }
  await page.evaluate(() => openPanel("diplo"));
  await sleep(200);
  const apBeforeEnvoy = await page.evaluate(() => QXUI.state.player.ap);
  const envoy = await page.$('#mBody [data-qx="act"][data-a="envoy"]:not([disabled])');
  if (envoy) { await envoy.click(); await sleep(250); }
  const apAfterEnvoy = await page.evaluate(() => QXUI.state.player.ap);
  const envoyUsed = !!envoy && apAfterEnvoy === apBeforeEnvoy - 1;
  await page.evaluate(() => openPanel("settle"));
  await sleep(150);
  const s2ok = await page.evaluate(() => QX.canSettle(QXUI.state).ok);
  await page.click('[data-qx="settle"]');
  await sleep(400);
  await page.click('[data-qx="next"]');
  await sleep(350);
  const t3 = await page.evaluate(() => ({ turn: QXUI.state.turn, season: QX.SEASONS[QXUI.state.seasonIdx], ap: QXUI.state.player.ap }));
  check("S4", "第 2 季闭环完成 → 第 3 季 · 秋（含使者行动 AP−1）",
    t3.turn === 3 && t3.season === "秋" && t3.ap === 3 && envoyUsed,
    `turn=${t3.turn} ${t3.season} AP重置=${t3.ap} 使者AP−1=${envoyUsed}（${apBeforeEnvoy}→${apAfterEnvoy}）`);
  check("S5", "第 2 季结算前闸门放行", s2ok === true, "");

  /* ═════ 9. 第 3 季（秋 ×1.5 谷季） ═════ */
  opts = await page.$$eval('.qx-opt[data-qx="delib"]', (els) => els.length);
  while (opts > 0) {
    await page.click('.qx-opt[data-qx="delib"]');
    await sleep(120);
    opts = await page.$$eval('.qx-opt[data-qx="delib"]', (els) => els.length);
  }
  await page.evaluate(() => openPanel("settle"));
  await sleep(200);
  const autumn = await page.evaluate(() => {
    const eco = QX.previewEconomy(QXUI.state);
    const t = document.querySelector("#mBody").textContent;
    return { mul: eco.seasonGrainMul, season: eco.season, txt: /本季（秋 ×1\.5/.test(t) };
  });
  check("S6", "秋季结算预估显示 ×1.5（谷季）", autumn.season === "秋" && autumn.mul === 1.5 && autumn.txt,
    `season=${autumn.season} mul=${autumn.mul}`);
  await page.click('[data-qx="settle"]');
  await sleep(400);
  const autumnRep = await page.evaluate(() => {
    const lines = (QXUI.state.report.lines.grain || []).map((l) => l.label);
    return { has: lines.some((l) => /季节倍率.*秋.*1\.5/.test(l)), labels: lines, txt: /季节倍率（秋 ×1\.5）/.test(document.querySelector("#mBody").textContent) };
  });
  check("S7", "季报粮仓行含「季节倍率（秋 ×1.5）」", autumnRep.has || autumnRep.txt,
    autumnRep.labels.join(" / "));
  await shot("09-report-autumn.png");
  await page.click('[data-qx="next"]');
  await sleep(350);
  const t4 = await page.evaluate(() => ({ turn: QXUI.state.turn, season: QX.SEASONS[QXUI.state.seasonIdx], year: QX.yearLabel(QXUI.state.yearIdx) }));
  check("S8", "满 3 季闭环 → 第 4 季 · 冬（第 1 年）", t4.turn === 4 && t4.season === "冬",
    `turn=${t4.turn} ${t4.season} ${t4.year}`);

  /* ═════ 10. 确定性（页内双跑同 seed 同决策） ═════ */
  const det = await page.evaluate(() => {
    function mem() { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } }; }
    function run(seed) {
      const s = mem();
      let st = QX.flow.newGame(s, { seed: seed });
      for (let i = 0; i < 20; i++) {
        const p = QX.pendingDeliberations(st);
        if (!p.length) break;
        const r = QX.resolveDeliberation(st, p[0].id, p[0].options[0].id);
        if (!r.ok) break;
        st = r.state;
      }
      const a = QX.queueAction(st, "recruit", {});
      if (a.ok) st = a.state;
      const r2 = QX.settleTurn(st);
      st = r2.state;
      st = QX.enterNextSeason(st);
      return JSON.stringify({ q: QX.qin(st), turn: st.turn, rng: st.rngState, news: (st.report && st.report.news) || null });
    }
    return { same: run(20260926) === run(20260926), diff: run(20260926) !== run(999999) };
  });
  check("DT1", "同 seed 同决策两次运行完全一致", det.same, "");
  check("DT2", "不同 seed 结果不同（随机源生效）", det.diff, "");

  /* ═════ 10b. AI 付全成本 + 两阶段快照选择（第二轮复核；页内独立局，不动当前局） ═════ */
  const aiCheck = await page.evaluate(() => {
    function mem() { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } }; }
    function fresh() {
      let st = QX.flow.newGame(mem(), {});
      let guard = 0;
      while (QX.pendingDeliberations(st).length && guard++ < 20) {
        const d = QX.pendingDeliberations(st)[0];
        const r = QX.resolveDeliberation(st, d.id, d.options[0].id);
        if (!r.ok) break;
        st = r.state;
      }
      return st;
    }
    function idxOf(s, name) { for (let i = 0; i < s.nations.length; i++) if (s.nations[i].name === name) return i; return -1; }
    const out = {};
    /* AI1: Codex 复现 — 西戎 silver=0 grain=1（秦·西戎冲突中） */
    {
      const s = fresh();
      const i = idxOf(s, "西戎");
      s.nations[i].silver = 0; s.nations[i].grain = 1;
      const t0 = s.nations[i].troops;
      const r = QX.settleTurn(s);
      const act = r.report.nationActions[i];
      const after = r.state.nations[i];
      out.ai1 = { ok: !!r.ok, label: act && act.action, noFree: after.troops <= t0,
        nonNeg: after.silver >= 0 && after.grain >= 0, alive: r.state.nations.length === 32,
        crisis: !!(after.crisis && after.crisis.silver) };
    }
    /* AI2a: 快照穷 / 现役富 → 选择按同一季初快照 */
    {
      const s = fresh();
      const i = idxOf(s, "西戎");
      s.snapshot.nations[i].silver = 0; s.snapshot.nations[i].grain = 1;
      s.nations[i].silver = 100; s.nations[i].grain = 100;
      const t0 = s.nations[i].troops;
      const r = QX.settleTurn(s);
      out.ai2a = { label: r.report.nationActions[i].action,
        noGarrison: r.report.nationActions[i].action !== "增戍边地",
        noFree: r.state.nations[i].troops <= t0 };
    }
    /* AI2b: 快照富 / 现役穷 → 执行期再验全成本（不得截断负数仍发正收益） */
    {
      const s = fresh();
      const i = idxOf(s, "西戎");
      s.snapshot.nations[i].silver = 100; s.snapshot.nations[i].grain = 100;
      s.nations[i].silver = 0; s.nations[i].grain = 1;
      const t0 = s.nations[i].troops;
      const r = QX.settleTurn(s);
      const after = r.state.nations[i];
      out.ai2b = { label: r.report.nationActions[i].action,
        noGarrison: r.report.nationActions[i].action !== "增戍边地",
        noFree: after.troops <= t0, nonNeg: after.silver >= 0 && after.grain >= 0 };
    }
    /* AI3: 足额能执行（直测 applyAiAction 全成本入账） */
    {
      const n = { name: "x", silver: 100, grain: 100, troops: 10, pop: 50,
        prestige: 50, neutral: false, crisis: {}, lastAction: "" };
      const lbl = QX.applyAiAction(n, "garrison");
      out.ai3 = { label: lbl, paid: n.silver === 95 && n.grain === 96 && n.troops === 11.5,
        vals: n.silver + "/" + n.grain + "/" + n.troops };
    }
    return out;
  });
  check("AI1", "复现修复：西戎银0粮1不选增戍、不凭空增兵、资源不为负、危机不即死",
    aiCheck.ai1.ok && aiCheck.ai1.label !== "增戍边地" && aiCheck.ai1.noFree &&
    aiCheck.ai1.nonNeg && aiCheck.ai1.alive && aiCheck.ai1.crisis,
    `label=${aiCheck.ai1.label} noFree=${aiCheck.ai1.noFree} alive=${aiCheck.ai1.alive}`);
  check("AI2", "两阶段：选择读同一快照（快照穷不选增戍）+ 执行期再验全成本（现役穷不截断得兵）",
    aiCheck.ai2a.noGarrison && aiCheck.ai2a.noFree && aiCheck.ai2b.noGarrison &&
    aiCheck.ai2b.noFree && aiCheck.ai2b.nonNeg,
    `快照穷→${aiCheck.ai2a.label} 现役穷→${aiCheck.ai2b.label}`);
  check("AI3", "足额可执行：增戍全成本入账（银95 粮96 兵11.5）",
    aiCheck.ai3.label === "增戍边地" && aiCheck.ai3.paid,
    `${aiCheck.ai3.label} ${aiCheck.ai3.vals}`);

  /* ═════ 11. 手动存档 + 刷新恢复 ═════ */
  await page.evaluate(() => { if (document.querySelector("#modal").classList.contains("on")) closePanel(); });
  await sleep(150);
  await page.click("#btn-save");
  await sleep(250);
  const saved = await page.evaluate(() => ({
    manual: !!localStorage.getItem("qx-save-manual"),
    turn: QXUI.state.turn,
  }));
  check("SV1", "手动存档写入 qx-save-manual", saved.manual && saved.turn === 4, `turn=${saved.turn}`);

  consoleErrors.length = 0; // 刷新前清空，刷新后的错误单独归因
  await page.reload({ waitUntil: "load", timeout: 60000 });
  await page.waitForFunction(() => window.QXUI && QXUI.state, null, { timeout: 30000 });
  await sleep(700);
  const resumed = await page.evaluate(() => ({
    turn: QXUI.state.turn, season: QX.SEASONS[QXUI.state.seasonIdx], phase: QXUI.state.phase,
    manual: !!localStorage.getItem("qx-save-manual"), auto: !!localStorage.getItem("qx-save-auto"),
    era: (document.querySelector("#era-season") || {}).textContent,
    delibDone: (QXUI.state.deliberations || []).filter((d) => d.resolved).length,
  }));
  check("SV2", "刷新后从自动档恢复第 4 季（断点续玩）",
    resumed.turn === 4 && resumed.season === "冬" && resumed.phase === "season",
    `turn=${resumed.turn} ${resumed.season} phase=${resumed.phase}`);
  check("SV3", "刷新后无控制台/页面错误", consoleErrors.length === 0 && pageErrors.length === 0,
    `console=${consoleErrors.length} page=${pageErrors.length}`);
  await shot("10-resumed-after-reload.png");

  /* ═════ 12. 窄屏 ═════ */
  await page.setViewportSize({ width: 900, height: 700 });
  await sleep(400);
  const narrow = await page.evaluate(() => {
    const frame = document.querySelector(".map-frame");
    const fr = frame ? frame.getBoundingClientRect() : null;
    return {
      sw: document.documentElement.scrollWidth, iw: window.innerWidth,
      frameW: fr ? Math.round(fr.width) : 0, frameH: fr ? Math.round(fr.height) : 0,
      rightHidden: getComputedStyle(document.querySelector(".right")).display === "none",
      navW: document.querySelector(".navbar") ? document.querySelector(".navbar").getBoundingClientRect().width : 0,
      resVisible: [...document.querySelectorAll(".res-item")].filter((e) => e.offsetWidth > 0).length,
    };
  });
  check("NR1", "窄屏 900px 无横向溢出", narrow.sw <= narrow.iw + 2, `${narrow.sw} <= ${narrow.iw}`);
  check("NR2", "窄屏地图仍可见（右栏收起）", narrow.frameW > 300 && narrow.frameH > 200 && narrow.rightHidden,
    `frame=${narrow.frameW}x${narrow.frameH} rightHidden=${narrow.rightHidden}`);
  check("NR3", "窄屏资源项可见 ≥4", narrow.resVisible >= 4, `visible=${narrow.resVisible}`);
  await page.evaluate(() => openPanel("state"));
  await sleep(250);
  await shot("11-narrow-state-panel.png");

  /* ═════ 13. 读取本季季初自动档（复核修复：新增入口，含失败恢复） ═════ */
  await page.setViewportSize({ width: 1600, height: 1000 });
  await sleep(300);
  const autoStrBefore = await page.evaluate(() => localStorage.getItem("qx-save-auto"));
  /* 先变更当前状态（把待决朝议处理掉），再点「读取季初自动档」应完全读回 */
  const mutatedJson = await page.evaluate(() => {
    let guard = 0;
    while (QX.pendingDeliberations(QXUI.state).length && guard++ < 20) {
      const d = QX.pendingDeliberations(QXUI.state)[0];
      const r = QX.resolveDeliberation(QXUI.state, d.id, d.options[0].id);
      if (!r.ok) break;
      QXUI.state = r.state;
    }
    QXUI.renderAll();
    openPanel("settle");
    return JSON.stringify(QXUI.state);
  });
  await sleep(250);
  const lo1Btn = await page.$('[data-qx="loadauto"]');
  if (lo1Btn) { await lo1Btn.click(); await sleep(300); }
  const lo1 = await page.evaluate(({ mut, autoStr }) => {
    const now = JSON.stringify(QXUI.state);
    const auto = JSON.parse(localStorage.getItem("qx-save-auto"));
    return {
      stateIsAuto: now === JSON.stringify(auto.state),
      wasMutated: mut !== JSON.stringify(auto.state),
      autoUnchanged: localStorage.getItem("qx-save-auto") === autoStr,
      mTitle: (document.querySelector("#mTitle") || {}).textContent,
      pend: QX.pendingDeliberations(QXUI.state).length,
      turn: QXUI.state.turn,
    };
  }, { mut: mutatedJson, autoStr: autoStrBefore });
  check("LO1", "「读取本季季初自动档」恢复状态+刷新面板，且不覆盖自动档",
    !!lo1Btn && lo1.stateIsAuto && lo1.wasMutated && lo1.autoUnchanged && lo1.pend >= 1 &&
    /大朝会/.test(lo1.mTitle),
    `btn=${!!lo1Btn} stateIsAuto=${lo1.stateIsAuto} mutated=${lo1.wasMutated} auto未覆盖=${lo1.autoUnchanged} title=${lo1.mTitle}`);
  await shot("13-loadauto.png");
  /* 损坏自动档：读取失败 → 当前状态不变、存储不被改写 */
  const lo2 = await page.evaluate(({ autoStr }) => {
    const before = JSON.stringify(QXUI.state);
    localStorage.setItem("qx-save-auto", "{corrupt!!!");
    const btn = document.querySelector('[data-qx="loadauto"]');
    if (btn) btn.click();
    const after = JSON.stringify(QXUI.state);
    const stillCorrupt = localStorage.getItem("qx-save-auto") === "{corrupt!!!";
    localStorage.setItem("qx-save-auto", autoStr);   /* 还原 */
    return { before, after, stillCorrupt, restored: localStorage.getItem("qx-save-auto") === autoStr };
  }, { autoStr: autoStrBefore });
  check("LO2", "损坏自动档读取失败：报错且当前状态与存储均不被改动",
    lo2.before === lo2.after && lo2.stillCorrupt && lo2.restored,
    `状态不变=${lo2.before === lo2.after} 存储未改=${lo2.stillCorrupt}`);

  /* ═════ 14. 终局接线（置名望=0 → 秦灭亡展示 → 读档恢复） ═════ */
  const over = await page.evaluate(() => {
    const q = QX.qin(QXUI.state);
    window.__qx_prev_prestige = q.prestige;
    q.prestige = 0;
    const g = QX.checkGameOver(QXUI.state);
    if (g) QXUI.state.gameOver = g;
    QXUI.renderAll();
    openPanel("settle");
    const body = document.querySelector("#mBody").textContent;
    const danger = !!document.querySelector('[data-res="prestige"].is-danger');
    const overTxt = /灭\s*亡|覆亡/.test(body) && !!g && body.includes(g.resourceName);
    return { has: !!g, overTxt, danger, txt: body.slice(0, 100) };
  });
  check("GO1", "终局面板展示（秦灭亡 + 资源标红）",
    over.has && over.overTxt && over.danger, over.txt.replace(/\s+/g, " ").slice(0, 70));
  await shot("12-gameover.png");
  /* 秦覆亡后仍可读取季初自动档 → 恢复可玩（复核修复） */
  const lo3Btn = await page.$('[data-qx="loadauto"]');
  if (lo3Btn) { await lo3Btn.click(); await sleep(300); }
  const lo3 = await page.evaluate(({ autoStr }) => {
    const auto = JSON.parse(localStorage.getItem("qx-save-auto"));
    return {
      turn: QXUI.state.turn, gameOver: QXUI.state.gameOver,
      stateIsAuto: JSON.stringify(QXUI.state) === JSON.stringify(auto.state),
      autoUnchanged: localStorage.getItem("qx-save-auto") === autoStr,
      mTitle: (document.querySelector("#mTitle") || {}).textContent,
      modalOn: document.querySelector("#modal").classList.contains("on"),
    };
  }, { autoStr: autoStrBefore });
  check("LO3", "秦覆亡后「读取季初自动档」恢复可玩（状态回到季初、面板刷新、自动档不被覆盖）",
    !!lo3Btn && lo3.gameOver == null && lo3.turn === 4 && lo3.stateIsAuto && lo3.autoUnchanged &&
    !/灭亡|终局/.test(lo3.mTitle),
    `btn=${!!lo3Btn} gameOver=${lo3.gameOver} turn=${lo3.turn} stateIsAuto=${lo3.stateIsAuto} title=${lo3.mTitle}`);
  await shot("14-gameover-recovered.png");
  await page.evaluate(() => { if (document.querySelector("#modal").classList.contains("on")) closePanel(); });

  /* ═════ 15. 错误与资源汇总 ═════ */
  check("E1", "无页面脚本错误", pageErrors.length === 0, pageErrors.slice(0, 3).join(" | "));
  check("E2", "无控制台报错", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));
  check("E3", "无本地资源加载失败", localFails.length === 0, localFails.slice(0, 3).join(" | "));
  check("E4", "无 4xx/5xx 响应", badStatus.length === 0, badStatus.slice(0, 3).join(" | "));
  note(`外部(CDN)失败 ${extFails.length} 条：${extFails.slice(0, 2).join(" | ") || "无"}`);
} catch (e) {
  fatal = e;
  check("FATAL", "验证脚本执行", false, String(e && e.stack || e));
}

/* ═════ 报告 ═════ */
const passN = results.filter((r) => r.pass).length;
const failN = results.length - passN;
const report = {
  time: new Date().toISOString(),
  url: PAGE_URL,
  viewport: page ? "1600x1000 → 900x700" : "-",
  fatal: fatal ? String(fatal.message || fatal) : null,
  pass: passN, fail: failN,
  checks: results,
  pageErrors, consoleErrors, localFails, extFails, badStatus,
  warnings: warnings.slice(0, 10),
  shots: fs.readdirSync(SHOTS).sort(),
};
fs.writeFileSync(path.join(REPO, "verify", "qx-gameplay-report.json"), JSON.stringify(report, null, 2));

let md = `# 战国玩法 Demo 浏览器验证报告\n\n`;
md += `- 时间：${report.time}\n- 页面：\`${PAGE_URL}\`\n- 环境：Edge headless（独立 profile，CDP）+ playwright-core；视口 1600×1000 → 900×700\n`;
md += `- 结果：**${passN} 通过 / ${failN} 失败**${fatal ? "；脚本致命错误：" + report.fatal : ""}\n\n`;
md += `| # | 检查 | 结果 | 详情 |\n|---|------|------|------|\n`;
results.forEach((r, i) => {
  md += `| ${i + 1} | ${r.name} | ${r.pass ? "PASS" : "FAIL"} | ${r.detail.replace(/\|/g, "\\|").slice(0, 120)} |\n`;
});
md += `\n## 错误收集\n\n`;
md += `- 页面脚本错误：${pageErrors.length ? pageErrors.join("<br>") : "无"}\n`;
md += `- 控制台报错：${consoleErrors.length ? consoleErrors.join("<br>") : "无"}\n`;
md += `- 本地资源失败：${localFails.length ? localFails.join("<br>") : "无"}\n`;
md += `- 4xx/5xx：${badStatus.length ? badStatus.join("<br>") : "无"}\n`;
md += `- 外部 CDN 失败（仅提示）：${extFails.length ? extFails.join("<br>") : "无"}\n`;
md += `\n## 截图\n\n`;
report.shots.forEach((s) => { md += `- ![](shots/${s})\n`; });
fs.writeFileSync(path.join(REPO, "verify", "qx-gameplay-report.md"), md);

console.log(`\n==== ${passN} 通过 / ${failN} 失败 ====`);
if (page) { try { await page.context().close(); } catch {} }
if (browser) browser.kill();
process.exit(failN === 0 && !fatal ? 0 : 1);
