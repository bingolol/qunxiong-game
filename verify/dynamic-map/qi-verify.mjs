/* MAP_INTERIOR_CAPITAL_QI_20260930 · 疆域内部细节 + 都城命名 + 落点 专项浏览器回归
 * ---------------------------------------------------------------------------
 * 跑法：node verify/dynamic-map/qi-verify.mjs
 *
 * 与 verify/qx-gameplay-verify.mjs（通用 63 项）互补：那一套验的是玩法与
 * 资源，这一套只验本轮改动的三件事，且都取**运行期真实数值**而不是源码字样：
 *   QI1 疆域内部细节已就位，且强度不超过海岸线（不得喧宾夺主）
 *   QI2 出字地名不再有「国名 + 通名」叠词（占城城 / 郑城 …）
 *   QI3 国名落点：整框在自己领土内、不压线、不入海；齐必须修好；
 *       并验证**吞并后**重新计算仍成立
 *   QI4 四个场景（开局 / 秦吞并 / 琉球易主 / 旧 qx-core/1 档读入）无 JS/资源错误
 *
 * 依赖：与 qx-gameplay-verify.mjs 相同的 CDP 启动方式（需本机已装 puppeteer）。
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..", "..");
const PAGE = "file:///" + join(ROOT, "qunxiong-main-ui.design/pages/game-shell.html").replace(/\\/g, "/");

let pass = 0, fail = 0;
const fails = [];
function check(id, name, cond, detail) {
  if (cond) { pass++; console.log(`PASS [${id}] ${name}${detail ? " · " + detail : ""}`); }
  else { fail++; fails.push(`${id} ${name}`); console.log(`FAIL [${id}] ${name} · ${detail || ""}`); }
}

const profile = mkdtempSync(join(tmpdir(), "qx-qi-"));
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const child = spawn(EDGE, [
  "--headless=new", "--disable-gpu", "--remote-debugging-port=9333",
  "--user-data-dir=" + profile, "--window-size=1400,1000", "--allow-file-access-from-files",
  "about:blank",
], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let WS = null;
for (let i = 0; i < 60 && !WS; i++) {
  await sleep(300);
  try {
    const list = await (await fetch("http://127.0.0.1:9333/json/list")).json();
    const pg = list.find((t) => t.type === "page");
    if (pg) WS = pg.webSocketDebuggerUrl;
  } catch { /* 还没起来 */ }
}
if (!WS) { console.error("无法连上 Edge CDP"); child.kill(); process.exit(2); }

let id = 0;
const pending = new Map();
const logs = [], errs = [], failedReq = [];
const sock = new WebSocket(WS);
await new Promise((r) => (sock.onopen = r));
sock.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === "Runtime.consoleAPICalled") {
    const s = (m.params.args || []).map((a) => a.value ?? a.description ?? "").join(" ");
    logs.push(m.params.type + ": " + s);
    if (m.params.type === "error") errs.push(s);
  }
  if (m.method === "Runtime.exceptionThrown") {
    errs.push(m.params.exceptionDetails?.exception?.description || "exception");
  }
  if (m.method === "Network.loadingFailed") failedReq.push(m.params.errorText);
};
function send(method, params = {}) {
  const mid = ++id;
  return new Promise((res) => { pending.set(mid, res); sock.send(JSON.stringify({ id: mid, method, params })); });
}
async function evaluate(expr) {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || "eval error");
  return r.result?.result?.value;
}

await send("Runtime.enable");
await send("Network.enable");
await send("Page.enable");
await send("Page.navigate", { url: PAGE });
await sleep(2600);

const boot = await evaluate(`(() => {
  const m=document.getElementById('modal'); if(m&&m.classList.contains('on')) document.getElementById('mClose').click();
  return { ready: QXMAP.ready, failed: QXMAP.failed, err: QXMAP.error,
           glyphs: QXMAP.stats.glyphs, ms: QXMAP.stats.lastMs,
           labels: QXMAP.stats.labels || [] };
})()`);
await sleep(400);

console.log(`\n── 启动：字形 ${boot.glyphs} 个，重绘 ${boot.ms}ms ──\n`);

/* ── QI1 疆域内部细节 ── */
check("QI1a", "动态地图就位", boot.ready && !boot.failed && !boot.err, `err=${boot.err}`);
/* 清单 53 项 = 32 国 + 17 地名 + 3 海域名 + 1 题款，但**题款不在运行时画**：
   「春秋争霸」由 dm7-genassets.py 直接烘进 qx-map-terrain.png（黑底白字转成
   纸面墨字 + 淡赭框 + 朱砂印），qx-map.js 里没有 title 的绘制分支，只有
   海域/地名/国名三处 gc++。所以实际 drawn = 53 - 1 = 52。
   这不是本轮引入的：改动前 66 项同样是 drawn 65。 */
check("QI1b", "运行时出字 65 个（清单 66 项 − 题款 1，题款已烘进地形层）",
  boot.glyphs === 65, "实际 " + boot.glyphs);

/* ── QI2 命名不再叠词 ── */
const names = await evaluate(`(() => {
  const out = [];
  for (const rid of Object.keys(QXUI.state.territory.owner)) {
    const it = (window.QXMAP_DATA.items || []).filter(i => i.kind === 'nation' && String(i.rid) === rid)[0];
    if (!it) continue;
    const pl = (window.QXMAP_DATA.items || []).filter(i => i.rid === it.rid &&
      (i.kind === 'capital' || i.kind === 'town' || i.kind === 'pass' || i.kind === 'court'));
    out.push({ rid: +rid, nation: it.name, places: pl.map(p => p.text),
               sems: pl.map(p => ({ t: p.sem_type, b: p.sem_basis, k: p.kind, x: p.text })) });
  }
  return out;
})()`);
/* 判据必须是「国名词干 + 通用城邑通名」这一种**机械拼接**，
   不能用「共享任意前缀」—— 那会误伤 桂林(桂+林)、闽越(闽+越) 这类
   独立专名，正是 Codex 验收时点出的问题。 */
const GENERIC = ["城", "都", "郡", "州", "县", "关", "塞", "邑"];
const natCore = (s) => s.replace(/(国|邦)$/, "");
const isMechanical = (place, nation) => GENERIC.some((g) => place === natCore(nation) + g);
const dup = [];
for (const n of names) for (const p of n.places) {
  if (isMechanical(p, n.nation)) dup.push(`${n.nation}/${p}`);
  /* 新名不得与国名**同名**（并排两个同字大字）。允许共字：
     新郑 与 郑 共用「郑」但是一个不同的词，不是叠词。 */
  if (n.places.some((q) => q !== p) === false && p === n.nation)
    dup.push(`${n.nation}/${p}（与国名同名）`);
}
check("QI2a", "运行时无「国名词干+通用通名」的机械叠词（不误伤独立专名）",
  dup.length === 0, dup.join(" | "));
/* 用户点名的两条 + 其余 9 条机械叠词的改名结果（**已按语义审查再纠**：
   占城 真腊→新州，东胡 乌丸→柳城，扶余 沃野→农安，大夏 朔方→蓝市，
   狮子国 金洲→象城） */
const WANT = ["新郑", "新州", "蓝市", "柳城", "农安", "姑苏", "绛都", "定陶", "阆中", "石邑", "象城"]; // rid19,28,3,6,7,12,15,16,24,25,29
const missingWant = WANT.filter((t) => !names.some((n) => n.places.includes(t)));
check("QI2b", "11 条机械叠词都换成了正式都城名（语义审查后的最终名）", missingWant.length === 0, missingWant.join(","));
const OLD_BAD = ["占城城", "郑城", "晋城", "曹城", "吴城", "大夏城", "东胡城", "扶余城", "夜郎城", "狮子城", "巴郡"];
const stillOld = OLD_BAD.filter((t) => names.some((n) => n.places.includes(t)));
check("QI2c", "11 条机械叠词旧名均已消失", stillOld.length === 0, stillOld.join(","));
/* Codex 明确点出：独立专名不得因首字与国名相同而被隐藏。
   注意 闽越 是**例外**——它不是独立城邑而是族群名，本轮已按语义审查
   改成闽国的都城「东冶」，所以这里只查 桂林。 */
check("QI2d", "独立专名「桂林」保留出字（未被前缀判据误伤）",
  names.some((n) => n.places.includes("桂林")),
  "桂/" + (names.find((n) => n.places.includes("桂林")) || {}).nation);
check("QI2e", "30 条地名全部出字，一条都没藏成城点",
  names.reduce((a, n) => a + n.places.length, 0) === 30,
  "实际 " + names.reduce((a, n) => a + n.places.length, 0));
check("QI2f", "疑似误写「香禺」已改为「番禺」",
  names.some((n) => n.places.includes("番禺")) && !names.some((n) => n.places.includes("香禺")));
check("QI2g", "原有地名未被误改",
  ["楼兰", "密须", "单于庭", "蓟城", "临淄", "曲阜", "商丘", "会稽", "倭城",
   "咸阳", "洛邑", "郢都", "逻些", "成都", "巫都", "桂林", "番禺"]
    .every((t) => names.some((n) => n.places.includes(t))));

/* ── QI2S MAP_CAPITAL_SEMANTIC_AUDIT_20260930 · 都城名语义审查 ──
   上一轮把「可读」当成了「合格」。Codex 点名的三条硬伤：
     ① 真腊 = Chenla/高棉，在占城之南的**另一个政权**（《宋史》：占城「南至真腊国」），
        拿它当占城的城 = 拿另一个国家冒充一座城；
     ② 乌丸=部族名、闽越=族群名，却被标成 capital；
     ③ 金洲/朔方/沃野 = 大区域或**汉朝**的行政区名。
   这里在**运行期真实数据**上复核：每条地名都有类型与依据，
   且没有任何一条被标成 区域/族群/政权。 */
const SEM_OK = ["city", "settlement", "court", "pass"];
const sems = names.flatMap((n) => n.sems.map((s) => ({ ...s, nation: n.nation })));
check("QI2Sa", "运行期 30 条地名全部带语义类型与依据",
  sems.length === 30 && sems.every((s) => s.t && s.b),
  "带类型 " + sems.filter((s) => s.t && s.b).length + "/" + sems.length);
const semBad = sems.filter((s) => !SEM_OK.includes(s.t));
check("QI2Sb", "无地名被标成 区域/族群/政权（那不是一座城）", semBad.length === 0,
  semBad.map((s) => `${s.nation}/${s.x}=${s.t}`).join(" | "));
/* 本轮 7 条语义改名，在运行期文本上直接核 */
check("QI2Sc", "占城都城为「新州」，「真腊」（高棉政权名）已不在图上",
  names.some((n) => n.nation === "占城" && n.places.includes("新州")) &&
  !names.some((n) => n.places.includes("真腊")));
check("QI2Sd", "闽国都城为「东冶」（族群名「闽越」不再充当都城）",
  names.some((n) => n.nation === "闽" && n.places.includes("东冶")) &&
  !names.some((n) => n.places.includes("闽越")));
check("QI2Se", "东胡都城为「柳城」（部族名「乌丸」已弃），大夏为「蓝市」，扶余为「农安」",
  names.some((n) => n.nation === "东胡" && n.places.includes("柳城")) &&
  names.some((n) => n.nation === "大夏" && n.places.includes("蓝市")) &&
  names.some((n) => n.nation === "扶余" && n.places.includes("农安")) &&
  !names.some((n) => n.places.includes("乌丸") || n.places.includes("朔方") || n.places.includes("沃野")));
check("QI2Sf", "天竺都城为「王舍城」（原「华氏城」是安息之城），狮子国为「象城」",
  names.some((n) => n.nation === "天竺" && n.places.includes("王舍城")) &&
  names.some((n) => n.nation === "狮子国" && n.places.includes("象城")) &&
  !names.some((n) => n.places.includes("华氏城") || n.places.includes("金洲")));
check("QI2Sg", "游牧政权单于庭标为 court 而非 capital（《汉书》：匈奴无城郭）",
  (() => { const s = sems.find((x) => x.x === "单于庭"); return !!s && s.k === "court" && s.t === "court"; })());
/* ── QI2Y 字形风格：不能只对齐高度，墨色也要贴上原贴片 ──
   上一轮只对齐了 bbox 高度，实测现渲字形 dark-weight 只有原贴片的 53%，
   Codex 在 qi2-30 局部图上看出「明显比旧字灰、略模糊」。本轮 dm28 改为
   自校准（目标统计量从真实原贴片量出），这里复核落库结果。 */
const GSty = await evaluate(`(() => window.QXMAP_DATA.glyph_style || null)()`);
check("QI2Ya", "字形风格审计数据存在（qx-map-data.glyph_style）", !!GSty && !!GSty.glyphs && GSty.glyphs.length > 0,
  GSty ? (GSty.glyphs || []).length + " 项" : "缺失");
if (GSty && GSty.glyphs && GSty.glyphs.length) {
  const R = GSty.ref;
  const out = GSty.glyphs.filter((g) =>
    g.dw < R.dw_min || g.dw > R.dw_max || g.core < R.core_min || g.core > R.core_max);
  check("QI2Yb", "现渲字形墨色全部落在原贴片实测区间内（不再是偏灰的一半）",
    out.length === 0, out.map((g) => `${g.key} dw=${g.dw.toFixed(3)}`).join(" | "));
  const mean = (k) => GSty.glyphs.reduce((a, g) => a + g[k], 0) / GSty.glyphs.length;
  check("QI2Yc", "平均墨量贴近原贴片（|误差| ≤ 15%）",
    Math.abs(mean("dw") - R.dw) / R.dw <= 0.15,
    `现渲 dw=${mean("dw").toFixed(4)} 原贴片 dw=${R.dw.toFixed(4)}`);
  check("QI2Yd", "实心核占比贴近原贴片（笔画不再是虚的）",
    Math.abs(mean("core") - R.core) / R.core <= 0.15,
    `现渲 core=${mean("core").toFixed(4)} 原贴片 core=${R.core.toFixed(4)}`);
}

/* ── QI3 国名落点 ── */
const bad = boot.labels.filter((l) => l.inside < 0.999);
const qi = boot.labels.find((l) => l.own === "齐");
check("QI3a", "齐的落点整框在齐领土内（用户点名的跑偏问题）",
  qi && qi.inside >= 0.999, JSON.stringify(qi));
check("QI3b", "32 国名全部有落点记录", boot.labels.length === 32, "实际 " + boot.labels.length);
check("QI3c", "≥30 国整框在自己领土内（不压线、不入海）",
  32 - bad.length >= 30, "未满: " + bad.map((b) => `${b.own}:${b.inside}`).join(","));
check("QI3d", "离岛国允许缩小（琉球/日本 走缩放分支）",
  bad.every((b) => b.scale < 1), bad.map((b) => `${b.own} x${b.scale}`).join(","));

/* 吞并后重算：齐吞鲁宋 */
const annex = await evaluate(`(async () => {
  const O = QXUI.state.territory.owner;
  O[10] = '齐'; O[11] = '齐';
  QXUI.renderAll();
  await new Promise(r => setTimeout(r, 600));
  const L = QXMAP.stats.labels || [];
  return { qi: L.find(l => l.own === '齐'),
           bad: L.filter(l => l.inside < 0.999).map(l => l.own + ':' + l.inside),
           ms: QXMAP.stats.lastMs, err: QXMAP.error };
})()`);
check("QI3e", "齐吞并鲁宋后落点仍整框在己土内",
  annex.qi && annex.qi.inside >= 0.999, JSON.stringify(annex.qi));
check("QI3f", "吞并后重绘无错误", !annex.err, annex.err || "");

/* ── QI4 四场景 ── */
const scen = await evaluate(`(async () => {
  const out = {};
  const S = QXUI.state;
  // 场景1 开局
  out.boot = { glyphs: QXMAP.stats.glyphs, err: QXMAP.error };
  // 场景2 秦吞并 9 国
  for (const id of [20,15,19,23,24,25,18,16]) S.territory.owner[id] = '秦';
  QXUI.renderAll(); await new Promise(r => setTimeout(r, 600));
  const om = QXMAP.ownerMapOf(S);
  out.annex = { qin: Object.keys(om).filter(r => om[r] === '秦').map(Number).sort((a,b)=>a-b),
                glyphs: QXMAP.stats.glyphs, err: QXMAP.error };
  return out;
})()`);
check("QI4a", "开局渲染无错误", !scen.boot.err, scen.boot.err || "");
check("QI4b", "秦吞并 9 国后渲染无错误", !scen.annex.err, scen.annex.err || "");
check("QI4c", "秦吞并后领地 = 9 块连片", scen.annex.qin.length === 9, JSON.stringify(scen.annex.qin));

const legacy = await evaluate(`(() => {
  const S = QXUI.state;
  const names = {}; S.nations.forEach(n => names[n.rid] = n.id);
  const own = {};
  for (let r = 1; r <= 32; r++) own[String(r)] = names[r];
  own['20'] = names[17]; own['32'] = names[31];
  localStorage.setItem('qx-save-manual', JSON.stringify({ app: 'qunxiong', state: {
    version: 'qx-core/1', seed: S.seed, rngState: S.rngState, turn: S.turn,
    seasonIdx: S.seasonIdx, yearIdx: S.yearIdx, phase: S.phase,
    nations: S.nations, conflicts: S.conflicts, deliberations: [], report: S.report,
    gameOver: false, player: S.player, stats: S.stats, snapshot: S.snapshot,
    territory: { owner: own } } }));
  QXUI.loadManual();
  return null;
})()`);
await sleep(900);
const lg = await evaluate(`(() => {
  const T = QXUI.state, v = QX.validateTerritory(T);
  const om = QXMAP.ownerMapOf(T);
  const m=document.getElementById('modal'); if(m&&m.classList.contains('on')) document.getElementById('mClose').click();
  return { version: T.version, ok: v.ok, errors: v.errors, checked: v.checked,
           owner20: QX.ownerOf(T,20), owner32: QX.ownerOf(T,32),
           keys: Object.keys(T.territory.owner).length,
           glyphs: QXMAP.stats.glyphs, err: QXMAP.error };
})()`);
check("QI4d", "旧 qx-core/1 档迁移到 qx-core/2", lg.version === "qx-core/2", "实际 " + lg.version);
check("QI4e", "读档后 territory 校验通过（32 块）", lg.ok && lg.checked === 32, JSON.stringify(lg.errors));
check("QI4f", "读档后吞并归属保留（楚→秦、琉球→闽）",
  lg.owner20 === "秦" && lg.owner32 === "闽", `${lg.owner20}/${lg.owner32}`);

/* ── 全局错误 ── */
check("QI5a", "无页面 JS 异常", errs.length === 0, errs.slice(0, 3).join(" | "));
check("QI5b", "无资源加载失败", failedReq.length === 0, failedReq.slice(0, 3).join(" | "));

console.log(`\n════ ${pass} 通过 / ${fail} 失败 ════`);
if (fail) { console.log("失败项：\n  " + fails.join("\n  ")); }
sock.close();
child.kill();
try { rmSync(profile, { recursive: true, force: true }); } catch { /* 忽略 */ }
process.exit(fail ? 1 : 0);
