/* BEFORE / AFTER 同视口对照
 * ---------------------------------------------------------------------------
 * 跑法：node verify/dynamic-map/qi3-capture.mjs
 *
 * BEFORE 不是复用上一轮的旧截图，而是**用生产 renderer 渲染快照里的旧数据**：
 *   verify/dynamic-map/qi3-before.html 是 game-shell.html 的副本，唯一差别是
 *   地图数据源指向 stage2-backup/qi3-semantic-20260930/qx-map-data.js。
 * 之所以这么做：上一轮截图的窗口/视口与本轮不同（全图 1120x814 vs 1044x810），
 * viewBox 像素映射不一致，裁出来无法对齐比较；而且复用旧截图等于**无法验证**
 * 它确实是那一轮的渲染结果。
 *
 * 已在生成前核实：qx-map-terrain.png 与 qx-map.js 当前产物与快照**字节级一致**
 * （605da2ba / 0104a551），故前后两图的差异只可能来自地名数据本身。
 */
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..", "..");
const OUT = join(ROOT, "verify", "dynamic-map");
const PAGE_AFTER = "file:///" + join(ROOT, "qunxiong-main-ui.design/pages/game-shell.html").replace(/\\/g, "/");
const PAGE_BEFORE = "file:///" + join(OUT, "qi3-before.html").replace(/\\/g, "/");

/* 局部区域：按 rid 指定，成图时用**源图坐标**裁，避免手调坐标错位 */
const REGIONS = [
  { key: "28", file: "qi3-10-占城", caption: "占城城 → 真腊 → 新州", box: [830, 890, 1010, 990] },
  { key: "31", file: "qi3-11-闽",   caption: "闽越（族群名）→ 东冶",   box: [1200, 720, 1380, 830] },
  { key: "6",  file: "qi3-12-东胡", caption: "东胡城 → 乌丸 → 柳城",   box: [1100, 130, 1300, 250] },
  { key: "22", file: "qi3-13-天竺", caption: "华氏城（安息之城）→ 王舍城", box: [140, 690, 330, 780] },
  { key: "3",  file: "qi3-14-大夏", caption: "大夏城 → 朔方 → 蓝市",   box: [170, 290, 340, 370] },
  { key: "7",  file: "qi3-15-扶余", caption: "扶余城 → 沃野 → 农安",   box: [1300, 110, 1460, 200] },
  { key: "29", file: "qi3-16-狮子国", caption: "狮子城 → 金洲 → 象城", box: [180, 930, 330, 1000] },
  { key: "19", file: "qi3-17-郑",   caption: "郑城 → 新郑（用户点名，保留）", box: [920, 510, 1060, 600] },
];

/* 窗口尺寸必须与上一轮截图**完全一致**（1400x1000 -> 地图框 1120x814），
   否则前后图的 viewBox 像素映射不同，裁出来无法对齐比较 ——
   第一版用 1600x1100 截出 1268x1002，与 qi2-00 的 1120x814 对不上，已改回。 */
const profile = mkdtempSync(join(tmpdir(), "qx-qi3-"));
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const child = spawn(EDGE, [
  "--headless=new", "--disable-gpu", "--remote-debugging-port=9341",
  "--user-data-dir=" + profile, "--window-size=1400,1000", "--allow-file-access-from-files",
  "about:blank",
], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let WS = null;
for (let i = 0; i < 60 && !WS; i++) {
  await sleep(300);
  try {
    const list = await (await fetch("http://127.0.0.1:9341/json/list")).json();
    const pg = list.find((t) => t.type === "page");
    if (pg) WS = pg.webSocketDebuggerUrl;
  } catch { /* 还没起来 */ }
}
if (!WS) { console.error("无法连上 Edge CDP"); child.kill(); process.exit(2); }

let id = 0;
const pending = new Map();
const errs = [];
const sock = new WebSocket(WS);
await new Promise((r) => (sock.onopen = r));
sock.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === "Runtime.exceptionThrown") {
    errs.push(m.params.exceptionDetails?.exception?.description || "exception");
  }
};
function send(method, params = {}) {
  const mid = ++id;
  sock.send(JSON.stringify({ id: mid, method, params }));
  return new Promise((r) => pending.set(mid, r));
}
async function evaluate(expr) {
  const r = await send("Runtime.evaluate",
    { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
  return r.result?.result?.value;
}

await send("Page.enable");
await send("Runtime.enable");

async function shot(file, clip) {
  const r = await send("Page.captureScreenshot",
    clip ? { format: "jpeg", quality: 92, clip: { ...clip, scale: 1 } }
        : { format: "jpeg", quality: 92 });
  const buf = Buffer.from(r.result.data, "base64");
  writeFileSync(join(OUT, file), buf);
  return buf.length;
}

/* 打开一页 -> 收起朝议弹窗 -> 量地图框 -> 截全图与各局部。
   两页走**同一段代码**，所以地图框几何必然一致（这是能做前后对照的前提）。 */
async function closeModal() {
  return evaluate("(() => { const m=document.getElementById('modal');"
    + " if (m && m.classList.contains('on')) { document.getElementById('mClose').click();"
    + " return 'closed'; } return 'already'; })()");
}

async function capturePage(url, tag) {
  await send("Page.navigate", { url });
  /* 不能用固定 sleep：页面头部有两个 CDN <script>（tailwind / lucide），
     它们是**阻塞式**的 —— CDN 一慢，后面排队的本地 qx-map-data.js 就还没执行，
     于是 QXMAP_DATA 是 undefined（实测踩到过一次）。改成轮询等就绪。 */
  let ready = false;
  for (let i = 0; i < 80 && !ready; i++) {
    await sleep(250);
    try {
      ready = await evaluate(`!!(window.QXMAP_DATA && window.QXMAP)`);
    } catch { /* 页面还在导航 */ }
  }
  if (!ready) { console.error(`[${tag}] 等待 QXMAP_DATA 超时（CDN 阻塞？）`); process.exit(2); }
  await sleep(900);

  /* 开局有 2 项待决朝议，弹窗会盖住整张地图 —— 截图前先收起。
     （第一版忘了这步，截出来的是朝议面板，地图一个字都看不见。） */
  const closed = await evaluate(`(() => {
    const m = document.getElementById('modal');
    if (m && m.classList.contains('on')) {
      const b = document.getElementById('mClose');
      if (b) { b.click(); return 'closed'; }
    }
    return m ? 'already' : 'none';
  })()`);
  await sleep(700);

  const st = await evaluate(`(() => {
    const D = window.QXMAP_DATA;
    const sem = (D.items||[]).filter(i=>i.sem_type)
      .map(i => i.rid + ':' + i.text + '=' + i.sem_type + '/' + i.sem_basis);
    return { ready: QXMAP.ready, failed: QXMAP.failed, err: QXMAP.error,
             glyphs: QXMAP.stats.glyphs, ms: QXMAP.stats.lastMs, sem };
  })()`);
  if (!st.ready || st.failed) { console.error(`[${tag}] 地图未就位：`, st); process.exit(2); }
  console.log(`[${tag}] 弹窗=${closed} 字形=${st.glyphs} 重绘=${st.ms}ms 语义分类=${st.sem.length} 条`);
  if (tag === "AFTER") {
    for (const s of st.sem) console.log(`        ${s}`);
  }

  const el = await evaluate(`(() => {
    const c = document.getElementById('mapPane') || document.getElementById('mapBox')
      || document.querySelector('#mapPane,#mapBox');
    if (!c) return null;
    const r = c.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y),
             w: Math.round(r.width), h: Math.round(r.height) };
  })()`);
  if (!el) { console.error(`[${tag}] 找不到地图容器`); process.exit(2); }

  await shot(`qi3-00-${tag}-全图-开局.jpeg`, { x: el.x, y: el.y, width: el.w, height: el.h });
  console.log(`[${tag}] 全图 ${el.w}x${el.h} -> qi3-00-${tag}-全图-开局.jpeg`);

  /* 局部：把**源图坐标**框换算到页面像素，两页同一算法 -> 同一区域 */
  const mapRect = await evaluate(`(() => {
    const svg = document.getElementById('map');
    const r = svg.getBoundingClientRect();
    const vb = svg.viewBox.baseVal;
    const s = Math.min(r.width / vb.width, r.height / vb.height);
    const ox = r.x + (r.width - vb.width * s) / 2;
    const oy = r.y + (r.height - vb.height * s) / 2;
    return { ox, oy, s, vw: vb.width, vh: vb.height };
  })()`);

  for (const R of REGIONS) {
    const [x0, y0, x1, y1] = R.box;
    const clip = {
      x: Math.round(mapRect.ox + x0 * mapRect.s),
      y: Math.round(mapRect.oy + y0 * mapRect.s),
      width: Math.round((x1 - x0) * mapRect.s),
      height: Math.round((y1 - y0) * mapRect.s),
    };
    if (clip.width < 4 || clip.height < 4) continue;
    await shot(`${R.file}-${tag}.jpeg`, clip);
  }
  console.log(`[${tag}] 局部 ${REGIONS.length} 处已截`);
  return { el, mapRect, sem: st.sem };
}

const A = await capturePage(PAGE_AFTER, "AFTER");
const B = await capturePage(PAGE_BEFORE, "BEFORE");

if (A.el.w !== B.el.w || A.el.h !== B.el.h) {
  console.error(`地图框尺寸不一致，无法对照：AFTER ${A.el.w}x${A.el.h} vs BEFORE ${B.el.w}x${B.el.h}`);
} else {
  console.log(`地图框尺寸一致（${A.el.w}x${A.el.h}），前后对照成立`);
}

/* ── 三场景回归：开局 / 秦吞并 9 国 / 旧档 qx-core/1 读入 ──────────
   重点不是「能不能跑」，而是**吞并后不残留旧归属字**。
   渲染器按「连片陆地分组 → 每组画该 owner 的国名」，所以灭国的国名
   根本不产生分组，自然不残留；这里要核实的正是这一点。 */
async function annexScenario() {
  await send("Page.navigate", { url: PAGE_AFTER });
  for (let i = 0; i < 80; i++) {
    await sleep(250);
    if (await evaluate(`!!(window.QXMAP_DATA && window.QXMAP)`).catch(() => false)) break;
  }
  await sleep(900);
  await evaluate(`(() => { const m=document.getElementById('modal');
    if (m&&m.classList.contains('on')) document.getElementById('mClose').click(); })()`);
  await sleep(500);

  const res = await evaluate(`(async () => {
    const S = QXUI.state;
    const nameOf = {}; S.nations.forEach(n => { nameOf[n.rid] = n.id; });
    // 本轮改名涉及的这几处也要被吞并，才验得到「旧国名不残留」
    const wantNames = ['大夏','东胡','扶余','天竺','占城','狮子国','闽','巴','夜郎','蜀'];
    const rids = Object.keys(S.territory.owner)
      .map(Number).filter(r => nameOf[r] === '秦' || wantNames.indexOf(nameOf[r]) >= 0);
    for (const r of rids) S.territory.owner[r] = nameOf[Object.keys(S.territory.owner)
      .map(Number).find(x => nameOf[x] === '秦')];
    QXUI.renderAll();
    await new Promise(r => setTimeout(r, 900));
    const L = QXMAP.stats.labels || [];
    const drawn = L.map(l => l.own);
    const annexed = wantNames.filter(n => drawn.indexOf(n) >= 0);
    const geo = ['蓝市','柳城','农安','王舍城','新州','象城','东冶']
      .filter(t => (window.QXMAP_DATA.items||[]).some(i => i.text === t));
    return { annexedToQin: rids.length, drawnCount: drawn.length, annexed,
             geo, err: QXMAP.error, glyphs: QXMAP.stats.glyphs };
  })()`);
  // renderAll() 会把待决朝议重新弹出来，截图前必须再收一次，
  // 否则截到的是面板而不是地图（第一版就这么截到过朝议）。
  await closeModal();
  await sleep(600);
  await shot("qi3-40-秦吞并9国.jpeg",
    { x: A.el.x, y: A.el.y, width: A.el.w, height: A.el.h });
  console.log(`[吞并] 秦名下 ${res.annexedToQin} 块；国名落点 ${res.drawnCount} 个`);
  console.log(`[吞并] 被吞并国的国名仍出现：${res.annexed.length ? res.annexed.join('、') : '无 ✅'}`);
  console.log(`[吞并] 改名都城名作为地名留存：${res.geo.join('、')}`);
  console.log(`[吞并] 渲染错误：${res.err || '无'}`);
  return res;
}

/* 旧档 qx-core/1 → qx-core/2 读入
   注意：读档入口是 `QXUI.loadManual()`（读 localStorage['qx-save-manual']），
   **没有** QXUI.loadSave —— 第一版写成了 `QXUI.loadSave && ...`，
   于是整个读档被静默跳过，场景「通过」是假的（QX.ownerOf 回读发现秦仍只拥有 rid17）。 */
async function legacyScenario() {
  await send("Page.navigate", { url: PAGE_AFTER });
  for (let i = 0; i < 80; i++) {
    await sleep(250);
    if (await evaluate(`!!(window.QXMAP_DATA && window.QXMAP)`).catch(() => false)) break;
  }
  await sleep(900);
  const res = await evaluate(`(async () => {
    const S = QXUI.state;
    const names = {}; S.nations.forEach(n => names[n.rid] = n.id);
    const own = {};
    for (let r = 1; r <= 32; r++) own[String(r)] = names[r];
    own['20'] = names[17];   // 楚 → 秦
    own['32'] = names[31];   // 琉球 → 闽
    localStorage.setItem('qx-save-manual', JSON.stringify({ app: 'qunxiong', state: {
      version: 'qx-core/1', seed: S.seed, rngState: S.rngState, turn: S.turn,
      seasonIdx: S.seasonIdx, yearIdx: S.yearIdx, phase: S.phase,
      nations: S.nations, conflicts: S.conflicts, deliberations: [], report: S.report,
      gameOver: false, player: S.player, stats: S.stats, snapshot: S.snapshot,
      territory: { owner: own } } }));
    let loadErr = null;
    try { QXUI.loadManual(); } catch (e) { loadErr = String((e && e.message) || e); }
    await new Promise(r => setTimeout(r, 900));
    const T = QXUI.state;
    const v = QX.validateTerritory(T);
    const om = QXMAP.ownerMapOf(T);
    const m = document.getElementById('modal');
    if (m && m.classList.contains('on')) document.getElementById('mClose').click();
    const geo = ['蓝市','柳城','农安','王舍城','新州','象城','东冶','新郑','桂林']
      .filter(t => (window.QXMAP_DATA.items||[]).some(i => i.text === t));
    return { loadErr, version: T.version, ok: v.ok, terrErr: v.errors,
             owner20: QX.ownerOf(T, 20), owner32: QX.ownerOf(T, 32),
             qin: Object.keys(om).filter(r => om[r] === names[17]).map(Number).sort((a,b)=>a-b),
             miny: Object.keys(om).filter(r => om[r] === names[31]).map(Number).sort((a,b)=>a-b),
             geo, mapErr: QXMAP.error, glyphs: QXMAP.stats.glyphs };
  })()`);
  await closeModal();
  await sleep(600);
  await shot("qi3-41-旧档读入-qxcore1.jpeg",
    { x: A.el.x, y: A.el.y, width: A.el.w, height: A.el.h });
  console.log(`[旧档] loadManual 错误：${res.loadErr || '无'}`);
  console.log(`[旧档] 版本 ${res.version}；territory 自检 ok=${res.ok} ${res.terrErr || ''}`);
  console.log(`[旧档] 吞并归属保留：owner(20)=${res.owner20}（应=秦）、owner(32)=${res.owner32}（应=闽）`);
  console.log(`[旧档] 秦名下 rid=${JSON.stringify(res.qin)}；闽名下 rid=${JSON.stringify(res.miny)}`);
  console.log(`[旧档] 改名都城名正常显示：${res.geo.join('、')}`);
  console.log(`[旧档] 地图错误：${res.mapErr || '无'}`);
  return res;
}

const annexRes = await annexScenario();
const legacyRes = await legacyScenario();
if (annexRes.annexed.length) {
  console.error("❌ 吞并后残留旧国名：" + annexRes.annexed.join(" | "));
} else {
  console.log("✅ 吞并后无旧国名残留");
}

console.log(errs.length ? "页面异常 " + errs.length + " 条" : "页面 JS 异常 0 条");
sock.close(); child.kill();
try { rmSync(profile, { recursive: true, force: true }); } catch { /* 临时目录，留着也无妨 */ }


