/* 群雄 · 动态归属地图 运行期测试  tests/test-qx-map.js
 * ------------------------------------------------------------------
 * 纯 Node、零依赖。测的是**地图运行层**的契约与不变量，不碰 qx-core 的规则。
 * 跑法：node tests/test-qx-map.js
 *
 * 覆盖面：
 *  M1  运行时清单结构完整（66 项 / 32 国 / 30 地名 / 3 海域名 / 1 题款）
 *  M2  清单里**不含**第二套归属真相源（不得出现 owners/dominion 字段）
 *  M3  file:// 安全：不得出现 fetch / XMLHttpRequest / import() / 动态 require
 *  M4  字形图集已内联为 data: URI（否则 file:// 下画布会被污染，toDataURL 抛错）
 *  M5  国界段只引用合法陆块 rid 1..32，且**不含**合成补段
 *  M6  归属色板：朱砂只给玩家（DESIGN.md 印章 Rule ≤10%）
 *  M7  降级表里每个 geo 都是 text 的前缀（裁前缀得真字形，不造字）
 *  M8  陆接壤判据：低接触对不得被画成红线（隔海不画界）
 *  M9  掩膜与 rid↔名称表一致（rid 1 是北狄、不是海）
 *  M10 渲染器只读 ownerOf，不自建归属表（源码级断言）
 */
"use strict";
var fs = require("fs");
var path = require("path");

var ROOT = path.resolve(__dirname, "..");
var A = path.join(ROOT, "qunxiong-main-ui.design", "assets");
var R = path.join(ROOT, "qunxiong-main-ui.design", "preview", "dynamic-map");

var pass = 0, fail = 0, fails = [];
function ok(name, cond, detail) {
  if (cond) { pass++; }
  else { fail++; fails.push(name + (detail ? " — " + detail : "")); }
}
function read(p) { return fs.readFileSync(p, "utf8"); }

/* ── 取清单（qx-map-data.js 是 `window.QXMAP_DATA = {...};` 形式） ── */
var dataSrc = read(path.join(A, "qx-map-data.js"));
var m = /window\.QXMAP_DATA\s*=\s*([\s\S]*?);\s*$/.exec(dataSrc);
ok("M0a qx-map-data.js 可解析出 QXMAP_DATA", !!m);
var D = m ? JSON.parse(m[1]) : null;

var mapJs = read(path.join(A, "qx-map.js"));

/* ── M1 清单结构 ── */
var kinds = {};
if (D) D.items.forEach(function (i) { kinds[i.kind] = (kinds[i.kind] || 0) + 1; });
ok("M1a 国名 32 项", kinds.nation === 32, "实际 " + kinds.nation);
ok("M1b 海域名 3 项", kinds.sea === 3, "实际 " + kinds.sea);
ok("M1c 题款 1 项且独立分类", kinds.title === 1, "实际 " + kinds.title);
var placeN = (kinds.capital || 0) + (kinds.town || 0) + (kinds.pass || 0) + (kinds.court || 0);
/* MAP_CAPITAL_SEMANTIC_AUDIT_20260930：**30 条地名全部出字，一条都没藏**。
   名字一路换过三轮（隐藏成点 → 正式名 → 本轮按语义再纠），但「30 条都在图上」
   这个口径始终没变。注意本轮新增了 `court` 类型：匈奴单于庭按《汉书》
   「无城郭，以穹庐为庭」标为王庭而非都城，故计数要把 court 算进来。 */
ok("M1d 地名 30 条全部出字（本轮不再隐藏任何都城名）", placeN === 30, "实际 " + placeN);
ok("M1e 清单共 66 项（32 国 + 30 地名 + 3 海域名 + 1 题款）",
  D && D.items.length === 66, "实际 " + (D && D.items.length));
/* 改名表：11 条机械叠词 + 1 处修正 + 本轮语义再纠 2 条（华氏城→王舍城、闽越→东冶）
   = 14 条。逐条带 old/source/new/reason，改名链可追溯。 */
ok("M1h 改名表记录了 14 条（含本轮语义再纠 2 条）",
  D && D.renamed_capitals && D.renamed_capitals.length === 14,
  "实际 " + (D && D.renamed_capitals && D.renamed_capitals.length));
ok("M1i 不再有被抑制的地名（suppressed 机制已停用）",
  D && !D.suppressed_redundant_capitals &&
     D.items.every(function (i) { return !i.suppress; }));
ok("M1f 32 个 rid 齐（1..32）", D && (function () {
  var s = {}; D.items.forEach(function (i) { if (i.kind === "nation") s[i.rid] = 1; });
  for (var r = 1; r <= 32; r++) if (!s[r]) return false;
  return true;
})());
/* 此前三个缺名必须有 */
["扶余", "占城", "狮子国"].forEach(function (nm) {
  var hit = D && D.items.some(function (i) { return i.kind === "nation" && i.name === nm; });
  ok("M1g 此前缺名的 " + nm + " 已在清单内", hit);
});

/* ── M2 不得有第二套归属真相源 ── */
ok("M2a 清单里没有 owners 字段", D && !("owners" in D) && !("dominion" in D));
ok("M2b 清单里没有 territory 快照", D && !("territory" in D) && !("ownerMap" in D));
ok("M2c 渲染器不自建归属表（无裸 owner 对象赋值）",
  !/var\s+owners\s*=\s*\{/.test(mapJs) && !/window\.owners\s*=/.test(mapJs));

/* ── M3 file:// 安全 ──
   扫描前先剥掉注释：注释里出现 fetch/import 等字样不算违规（否则文档说明会被误判）。 */
function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
}
var mapCode = stripComments(mapJs);
ok("M3a 渲染器无 fetch(", mapCode.indexOf("fetch(") < 0);
ok("M3b 渲染器无 XMLHttpRequest", mapCode.indexOf("XMLHttpRequest") < 0);
ok("M3c 渲染器无动态 import()", mapCode.indexOf("import(") < 0);
ok("M3d 渲染器无 eval(", mapCode.indexOf("eval(") < 0);
ok("M3e 渲染器无 new Function", mapCode.indexOf("new Function") < 0);
ok("M3f 清单无 fetch/import", dataSrc.indexOf("fetch(") < 0 && dataSrc.indexOf("import(") < 0);

/* ── M4 图集与掩膜必须内联（file:// 画布污染 / 词法绑定读不到） ── */
ok("M4a 字形图集是 data: URI", D && /^data:image\/png;base64,/.test(D.atlas));
ok("M4b 掩膜是 data: URI（不依赖 map-mask.js 的词法绑定，也不用 eval）",
  D && /^data:image\/png;base64,/.test(D.mask));
ok("M4c 地形层走相对路径（只做 <image href>，不进画布）",
  D && /^(\.\.\/assets\/)?[\w.-]+\.png$/.test(D.terrain), D && D.terrain);
ok("M4d 图集 PNG 文件同时存在（便于调试比对）",
  fs.existsSync(path.join(A, "qx-map-glyphs.png")));
ok("M4e 地形 PNG 存在", fs.existsSync(path.join(A, "qx-map-terrain.png")));

/* ── M5 国界段合法性 ── */
var segs = D && D.borders && D.borders.flat ? D.borders.flat : [];
var cnt = D && D.borders ? D.borders.count : 0;
ok("M5a 国界段数为 6 的倍数（每段 6 个数）", segs.length === cnt * 6,
  segs.length + " vs " + cnt * 6);
var badRid = 0, sameAB = 0;
for (var i = 0; i < segs.length; i += 6) {
  if (!(segs[i] >= 1 && segs[i] <= 32 && segs[i + 1] >= 1 && segs[i + 1] <= 32)) badRid++;
  if (segs[i] === segs[i + 1]) sameAB++;
}
ok("M5b 所有段两侧都是合法陆块 rid 1..32", badRid === 0, "异常 " + badRid);
ok("M5c 没有自环段", sameAB === 0, "自环 " + sameAB);
ok("M5d 段数 > 1000（离线边界已就位）", cnt > 1000, "实际 " + cnt);

/* ── M6 朱砂只给玩家 ── */
var zhusha = D && Object.keys(D.nationPig).filter(function (r) {
  return D.nationPig[r] === "朱砂";
});
ok("M6a 朱砂只给 1 个国家（印章 Rule ≤10%）",
  zhusha && zhusha.length === 1, "实际 " + (zhusha || []).join(","));
ok("M6b 朱砂给的是玩家秦（rid 17）", zhusha && zhusha[0] === "17");
ok("M6c 32 国都有归属色", D && (function () {
  for (var r = 1; r <= 32; r++) if (!D.nationPig[r]) return false;
  return true;
})());

/* ── M7 降级表：geo 必须是 text 的前缀 ── */
var dg = D && D.downgrade;
var dgBad = [];
if (dg) Object.keys(dg).forEach(function (t) {
  var g = dg[t];
  if (g.length > t.length || t.indexOf(g) !== 0) dgBad.push(t + "->" + g);
});
ok("M7a 每个降级 geo 都是原名的前缀（可裁真字形，不造字）", dgBad.length === 0, dgBad.join(","));
ok("M7b 含用户明确指定的 郢都->郢", dg && dg["郢都"] === "郢");
ok("M7c 清单里的 geo 与降级表一致", D && D.items.every(function (it) {
  if (!it.geo) return true;
  return dg && dg[it.text] === it.geo;
}));

/* ── M8 隔海不画界：低接触对不得成段 ── */
var bordersJson = JSON.parse(read(path.join(R, "borders.json")));
var sliver = bordersJson.stats.sliverPairs || [];
var minC = bordersJson.stats.minContact || 40;
ok("M8a 陆接壤判据已登记", minC === 40, "minContact=" + minC);
ok("M8b 判据与实测分布一致（擦边 <40，真前沿 >=40）",
  sliver.every(function (s) { return s[2] < minC; }));
ok("M8c 明确记录了 桂<->琉球 为隔海擦边（不画线）",
  sliver.some(function (s) { return s[0] === "桂" && s[1] === "琉球"; }));
ok("M8d 未合成任何补段", (bordersJson.stats.patched || []).length === 0);
ok("M8e 真实陆前沿无缺口", (bordersJson.stats.missingRealPairs || []).length === 0);

/* ── M9 掩膜与名称表 ── */
var names = D && D.names;
ok("M9a 名称表 33 项（0=海 + 32 国）", names && names.length === 33, "实际 " + (names || []).length);
ok("M9b names[0] 是海", names && names[0] === "海");
ok("M9c names[1] 是北狄（rid 1 是陆地，不是海）", names && names[1] === "北狄", names && names[1]);
ok("M9d names[32] 是琉球", names && names[32] === "琉球");
ok("M9e names[17] 是秦（PLAYER_RID）", names && names[17] === "秦");

/* ── M10 渲染器只用 ownerOf 取归属 ── */
ok("M10a 渲染器调用 QX.ownerOf", /QX\.ownerOf|global\.QX\.ownerOf|ownerOf\(state/.test(mapJs));
ok("M10b 渲染器读 state.territory（不读 nations[].rid 当归属）",
  !/nations\[\s*\]\s*\.\s*rid\s*===/.test(mapJs));
ok("M10c 渲染器有失败回退路径", /fallback/.test(mapJs) && /无错\.png/.test(mapJs));
ok("M10d 渲染器暴露 render 供 UI 挂载", /API\.render\s*=\s*render/.test(mapJs));

/* ── M12 同 owner 内部「旧国界残影」必须为零 ─────────────────
   背景：山脊判据是「纹理梯度极大带」，原图手绘的**双线国界**梯度同样极大，
   于是被当成山脊画进静态地形层；L1 归属色只有 alpha=216（保纸纹），
   旧国界就以灰褐双层曲线透出来，在同 owner 连片内部最显眼。
   曾有三个基于「亮度/平滑度/密度」的判据全部失败 —— 因为双线结构在 5x5 窗口里
   是「暗-亮-暗」，局部标准差、黑帽、密度都判成「像山体」。
   最终按**几何位置**剔除：旧描线在 map-borders.js 路径两侧 ±6px 内。 */
(function () {
  var gm = null, p = path.join(R, "labels-integrated.json");
  var gp = path.join(R, "ghost-metric.json");
  ok("M12a 残影指标文件存在（由 dm7-genassets.py 生成）", fs.existsSync(gp));
  if (fs.existsSync(gp)) {
    gm = JSON.parse(fs.readFileSync(gp, "utf8"));
    ok("M12b 同 owner 内部地形占比 ≈ 0（无旧国界残影）",
      gm.sameOwnerTerrainRatio < 0.001,
      "占比=" + gm.sameOwnerTerrainRatio + "（剔除前 0.0647）");
    ok("M12c 旧描线带内已无山脊像素", gm.leakInBand === 0, "leak=" + gm.leakInBand);
    ok("M12d 地形线稿仍有可观覆盖（未靠清空换干净）",
      gm.terrainCoverage > 0.03 && gm.terrainCoverage < 0.14,
      "覆盖=" + gm.terrainCoverage);
    ok("M12e 排除带半径已显式登记（双线偏移需 >=4px）",
      gm.bandRadiusPx >= 4, "radius=" + gm.bandRadiusPx);
  }
})();

/* ── M13 MAP_CAPITAL_NAMES_REVISION_20260930 · 都城命名 ──────────
   用户点名「占城城」难听、「郑城」生硬。中间那轮把 13 条都城名一律隐藏成城点，
   Codex 验收未通过；且那一轮的判据「国名共享前缀就当叠词」**误伤了独立专名**
   —— 桂林（桂+林）、闽越（闽+越）本就是独立地名，不该因首字相同被藏掉。

   本轮不变量（两条，缺一不可）：
     a) 不得再有「国名词干 + 通用城邑通名」的**机械叠词**；
     b) 不得用「共享任意前缀」当判据 —— 独立专名必须原样保留。 */
var GENERIC = ["城", "都", "郡", "州", "县", "关", "塞", "邑"];
function natCore(s) { return s.replace(/(国|邦)$/, ""); }
function isMechanical(place, nation) {
  var c = natCore(nation);
  for (var k = 0; k < GENERIC.length; k++) if (place === c + GENERIC[k]) return true;
  return false;
}
var nationByRid = {};
if (D) D.items.forEach(function (i) { if (i.kind === "nation") nationByRid[i.rid] = i.name; });

var mech = [], dupChar = [];
if (D) D.items.forEach(function (i) {
  if (i.kind !== "capital" && i.kind !== "town" && i.kind !== "pass") return;
  var nat = nationByRid[i.rid]; if (!nat) return;
  if (isMechanical(i.text, nat)) mech.push(i.rid + ":" + nat + "/" + i.text);
  /* 新名**不得等于**国名（那会在国名旁边再写一个一模一样的大字）。
     注意不要求「一字不共」：新郑 与 郑 共用「郑」字，但它是一个**不同的词**
     （新郑 = 新的郑邑），读起来是名字而不是重复；这与旧的「郑 / 郑城」叠词
     完全不同。要求「零共字」会把 新郑 这类通行称呼也误伤，那又回到了
     上一轮「前缀判据误伤独立专名」的坑。 */
  if (i.render === "kaiti" && i.text === nat)
    dupChar.push(i.rid + ":" + nat + "/" + i.text + "（与国名同名）");
});
ok("M13a 无「国名+通用通名」的机械叠词", mech.length === 0, mech.join(" | "));
ok("M13b 新渲的都城名不与国名同名（避免两个同字大字并排）", dupChar.length === 0, dupChar.join(" | "));

/* 用户点名的两处：郑城→新郑（保留）；占城城→新州（**不是真腊**） */
ok("M13c 郑国都城名为「新郑」（旧「郑城」已不存在）",
  D && D.items.some(function (i) { return i.text === "新郑"; }) &&
  !D.items.some(function (i) { return i.text === "郑城"; }));
ok("M13d 占城国都城名为「新州」，且「真腊」已从图上消失",
  D && D.items.some(function (i) { return i.text === "新州"; }) &&
  !D.items.some(function (i) { return i.text === "真腊"; }) &&
  !D.items.some(function (i) { return i.text === "占城城"; }));

/* 独立专名不得被前缀判据误伤 —— 上一轮误藏，这轮要盯住「没再误藏也没再误用」 */
ok("M13e 独立专名「桂林」保留出字（不因首字与国名相同被隐藏）",
  D && D.items.some(function (i) { return i.text === "桂林"; }));
ok("M13f 桂林仍挂在桂(rid 27)",
  D && D.items.some(function (i) { return i.text === "桂林" && i.rid === 27; }));
ok("M13f2 「闽越」不再充当都城（族群名），闽国都城改为「东冶」",
  D && D.items.some(function (i) { return i.text === "东冶" && i.rid === 31; }) &&
  !D.items.some(function (i) { return i.text === "闽越"; }));

/* 11 条机械叠词的最终名（本轮 7 条按语义审查又改过） */
["蓝市", "柳城", "农安", "姑苏", "绛都", "定陶", "新郑", "阆中", "石邑", "新州", "象城"]
  .forEach(function (nm) {
    var hit = D && D.items.some(function (i) { return i.text === nm; });
    ok("M13g 机械叠词已换成正式名「" + nm + "」", hit);
  });
/* 上一轮被我当成城、实为区域/部族/政权/他国城的三处，必须已消失 */
["朔方", "乌丸", "沃野", "金洲", "华氏城"].forEach(function (nm) {
  var hit = D && D.items.some(function (i) { return i.text === nm; });
  ok("M13h 非城邑旧名「" + nm + "」已从图上移除", !hit);
});
/* 本轮另改：天竺的「华氏城」(安息之城) → 「王舍城」 */
ok("M13h2 天竺都城为「王舍城」（原「华氏城」是安息之城，非天竺）",
  D && D.items.some(function (i) { return i.text === "王舍城"; }));

/* 本轮未动的原有地名仍在（不能因为审查就把老的也改了） */
ok("M13i 原有地名仍在（楼兰/密须/单于庭/蓟城/临淄/曲阜/商丘/会稽/倭城/咸阳/" +
   "洛邑/郢都/逻些/成都/巫都/番禺/桂林）",
  D && ["楼兰", "密须", "单于庭", "蓟城", "临淄", "曲阜", "商丘", "会稽", "倭城",
        "咸阳", "洛邑", "郢都", "逻些", "成都", "巫都", "番禺", "桂林"]
       .every(function (x) { return D.items.some(function (i) { return i.text === x; }); }));
ok("M13j 疑似误写「香禺」已改为「番禺」",
  D && !D.items.some(function (i) { return i.text === "香禺"; }));
ok("M13j2 每条改名都带理由（text_reason 非空，可审计）",
  D && D.renamed_capitals.every(function (r) { return !!(r.reason && r.reason.length > 4); }));

/* 新字形必须是「系统楷体现渲」且已落到图集，且有真实尺寸 */
ok("M13k 14 条现渲名 render 标记齐备",
  D && D.items.filter(function (i) { return i.render === "kaiti"; }).length === 14,
  "实际 " + (D && D.items.filter(function (i) { return i.render === "kaiti"; }).length));
ok("M13l 现渲字形已进图集（ax/ay/aw/ah 齐备且尺寸 > 0）",
  D && D.items.filter(function (i) { return i.render === "kaiti"; }).every(function (i) {
    return i.ax > 0 && i.ay > 0 && i.aw > 4 && i.ah > 4; }));
ok("M13m 现渲字形高度 = 原 bbox 高度（与邻近地名同大小，不突兀）",
  D && D.items.filter(function (i) { return i.render === "kaiti"; }).every(function (i) {
    return i.shape && Math.abs(i.shape[0] - i.bh) <= 1; }));
ok("M13n 现渲字形宽度合常理（不应超过原框 2 倍，避免压到邻国）",
  D && D.items.filter(function (i) { return i.render === "kaiti"; }).every(function (i) {
    return i.shape[1] <= i.bw * 2 + 8; }));

/* ── M16 MAP_CAPITAL_SEMANTIC_AUDIT_20260930 · 都城名语义审查 ──────
   上一轮解决了「可读」，没解决「语义正确」。Codex 指出三条硬伤：
     ① 真腊 = Chenla/高棉，在占城之南的**另一个政权**（宋史：占城「南至真腊国」），
        拿它当占城的城是拿别的国家冒充一座城；
     ② 「乌丸」是部族名、「闽越」是族群名，却被标成 capital（都城）；
     ③ 「金洲/朔方/沃野」是大区域或**汉朝**的行政区名。
   本轮不变量：
     a) 30 条地名**每条**都要有语义类型 + 依据（sem_type / sem_basis / sem_note）；
     b) 任何一条都不得标成 region / ethnicity / polity（那三类不是城）；
     c) 架空名必须自报 basis="fictional"，不许混进 history；
     d) 匈奴那类「本无城郭」的政权，kind 不得是 capital。 */
var SEM_OK = { city: 1, settlement: 1, court: 1, pass: 1 };
var semBad = [], semMissing = [], semFic = [];
if (D) D.items.forEach(function (i) {
  if (i.kind === "nation" || i.kind === "sea" || i.kind === "title") return;
  if (!i.sem_type || !i.sem_basis || !i.sem_note) {
    semMissing.push((i.rid || "?") + ":" + i.text);
    return;
  }
  if (!SEM_OK[i.sem_type]) semBad.push((i.rid || "?") + ":" + i.text + "=" + i.sem_type);
  if (i.sem_basis === "fictional" && !/架空/.test(i.sem_note))
    semFic.push((i.rid || "?") + ":" + i.text + "（标了架空但依据里没写）");
});
ok("M16a 30 条地名全部有语义类型与依据（sem_type/sem_basis/sem_note 非空）",
  D && semMissing.length === 0, semMissing.join(" | "));
ok("M16b 无任何地名被标成 区域/族群/政权（那三类不是一座城）",
  semBad.length === 0, semBad.join(" | "));
ok("M16c 标架空的名字在依据里写明了「架空」",
  semFic.length === 0, semFic.join(" | "));
ok("M16d 语义分类恰好 30 条（不多不少）",
  D && D.items.filter(function (i) {
    return i.sem_type && i.kind !== "nation"; }).length === 30,
  "实际 " + (D && D.items.filter(function (i) { return i.sem_type && i.kind !== "nation"; }).length));
ok("M16e kind=capital 的都城，语义类型必须是 city/settlement（不许是 court/pass）",
  D && D.items.filter(function (i) { return i.kind === "capital"; }).every(function (i) {
    return i.sem_type === "city" || i.sem_type === "settlement"; }));
ok("M16f 匈奴单于庭标为 court 而非 capital（游牧政权本无城郭）",
  D && (function () {
    var it = D.items.filter(function (i) { return i.text === "单于庭"; })[0];
    return it && it.kind === "court" && it.sem_type === "court"; })());
ok("M16g 关隘密须保持 pass，不被当成都城",
  D && (function () {
    var it = D.items.filter(function (i) { return i.text === "密须"; })[0];
    return it && it.kind === "pass" && it.sem_type === "pass"; })());
ok("M16h 审计表已落库（labels-integrated.semantic_audit，含 30 条 by_rid）",
  D && D.semantic_audit && D.semantic_audit.by_rid &&
  Object.keys(D.semantic_audit.by_rid).length === 30);
ok("M16i 本轮 7 条语义改名都记了上一轮显示名（改名链可追溯）",
  D && D.renamed_capitals.filter(function (r) {
    return ["蓝市", "柳城", "农安", "王舍城", "新州", "象城", "东冶"].indexOf(r.new) >= 0;
  }).every(function (r) { return !!(r.old && r.source && r.new); }));

/* ── M17 新楷体字形与原贴片的**风格**一致（不只是高度一致）────────
   Codex 在 qi2-30 局部图指出新字「明显比旧字灰、略模糊」。实测：
     原贴片 dw=0.4185 / 实心核 0.3932
     上一轮现渲 dw=0.2237 / 实心核 0.1655   ← 只有一半，确实偏灰
   本轮 dm28 改为**自校准**（目标统计量从真实原贴片量出），这里断言落库结果。 */
ok("M17a 字形风格审计已落库（labels-integrated.glyph_style）",
  !!(D && D.glyph_style && D.glyph_style.glyphs && D.glyph_style.glyphs.length));
if (D && D.glyph_style && D.glyph_style.glyphs.length) {
  var GS = D.glyph_style, R0 = GS.ref;
  var stBad = GS.glyphs.filter(function (g) {
    return g.dw < R0.dw_min || g.dw > R0.dw_max ||
           g.core < R0.core_min || g.core > R0.core_max; });
  ok("M17b 每个现渲字形的墨色都落在原贴片实测区间内（不再是「偏灰的一半」）",
    stBad.length === 0,
    stBad.map(function (g) { return g.key + " dw=" + g.dw.toFixed(3) + " core=" + g.core.toFixed(3); }).join(" | "));
  var dws = GS.glyphs.map(function (g) { return g.dw; });
  var meanDw = dws.reduce(function (a, b) { return a + b; }, 0) / dws.length;
  ok("M17c 现渲字形平均墨量贴近原贴片（|误差| <= 15%）",
    Math.abs(meanDw - R0.dw) / R0.dw <= 0.15,
    "现渲=" + meanDw.toFixed(4) + " 原贴片=" + R0.dw.toFixed(4));
  var cores = GS.glyphs.map(function (g) { return g.core; });
  var meanCore = cores.reduce(function (a, b) { return a + b; }, 0) / cores.length;
  ok("M17d 实心核占比贴近原贴片（笔画不再是虚的）",
    Math.abs(meanCore - R0.core) / R0.core <= 0.15,
    "现渲=" + meanCore.toFixed(4) + " 原贴片=" + R0.core.toFixed(4));
  ok("M17e 每个现渲字形都记了调和参数（dilate/gamma），可复现",
    GS.glyphs.every(function (g) {
      return typeof g.dilate === "number" && typeof g.gamma === "number"; }));
  ok("M17f 组内一致（现渲之间墨量离散度小，不会一块深一块浅）",
    (function () {
      var v = dws, m = meanDw;
      var sd = Math.sqrt(v.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / v.length);
      return sd / m <= 0.08; })());
}

/* ── M14 疆域内部细节：只画中立地理，绝不烙死归属 ────────────────
   领土会被动态吞并，所以底图里一旦烙进国色/国名就会变成假信息。
   这里锁住三条：细节只来自 dm7 的固定随机种子（可复现）、全部裁到陆地内、
   且不与旧国界描线带重叠到「读成边界」的程度。 */
var gm2 = null;
var gmPath = path.join(R, "ghost-metric.json");
ok("M14a 残影/细节指标文件存在", fs.existsSync(gmPath));
if (fs.existsSync(gmPath)) {
  gm2 = JSON.parse(fs.readFileSync(gmPath, "utf8"));
  var id = gm2.interiorDetail;
  ok("M14b 指标含 interiorDetail（水系/驿道/皴/城点）",
    !!id && typeof id.riverPx === "number" && typeof id.roadPx === "number"
       && typeof id.stipplePx === "number" && typeof id.cityDotPx === "number");
  ok("M14c 城点 30 枚（与 30 条地名一一对应，补上被抑制的都城标识）",
    id && id.cityDots === 30, "实际 " + (id && id.cityDots));
  ok("M14d 细节强度均低于海岸线 0.70（不得喧宾夺主）",
    id && id.alpha && Object.keys(id.alpha).every(function (k) { return id.alpha[k] < 0.70; }),
    JSON.stringify(id && id.alpha));
  ok("M14e 同 owner 内部旧国界残影仍为 0（本轮不得回归）",
    gm2.sameOwnerTerrainRatio < 0.001 && gm2.leakInBand === 0,
    "ratio=" + gm2.sameOwnerTerrainRatio + " leak=" + gm2.leakInBand);
}
var dm7 = read(path.join(ROOT, "_seed-tmp", "dm7-genassets.py"));
ok("M14f 细节用固定随机种子（可复现，不每次重跑都不同）",
  /default_rng\(20260930\)/.test(dm7));
ok("M14g 细节全部裁到陆地内（不得画进海里）", /_river\s*&=\s*_keep/.test(dm7));
ok("M14h 底图不写国名/国色（细节只用中性 INK）",
  !/paintNation|fillNation/.test(dm7) && /INK\[None, None, :\]/.test(dm7));

/* ── M15 国名落点用「内缩余量」而不是面积重心 ─────────────────────
   齐国名原先落在山东半岛的西北窄颈（紧贴燕界），用户反馈「位置跑偏」。
   根因：旧判据只要求「框内 70% 是自己的地」，那里恰好 100% 属于齐就通过了。 */
var mapJsStripped = mapJs.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
ok("M15a 渲染器含内缩余量（clearance）判定", /function clearanceAt/.test(mapJs));
ok("M15b 国名落点要求整框在自己领土内（阈值 0.999）", /fr2\s*>=\s*0\.999/.test(mapJs));
ok("M15c 有最深内点（距离变换）作为首选候选", /bestClear/.test(mapJs) && /deep/.test(mapJs));
ok("M15d 离岛国允许按比例缩小以免名字泡在海里",
  /scales\s*=\s*\[\s*0\.85/.test(mapJs));
ok("M15e 落点诊断写入 stats.labels（供 verify/ 核查）",
  /API\.stats\.labels\s*=\s*_qiLabels/.test(mapJs));
ok("M15f 归属唯一真相源仍是 ownerOf（未因改落点而引入第二套状态）",
  !/var\s+owners\s*=\s*\{/.test(mapJsStripped));

/* ── 接入点检查 ── */
var shell = read(path.join(ROOT, "qunxiong-main-ui.design", "pages", "game-shell.html"));
ok("M11a game-shell 引入 qx-map-data.js", shell.indexOf("qx-map-data.js") >= 0);
ok("M11b game-shell 引入 qx-map.js", shell.indexOf("qx-map.js") >= 0);
ok("M11c game-shell 有错误条 #qxMapError", shell.indexOf("qxMapError") >= 0);
/* M11d：QXMAP.init 已迁出 game-shell.html 内联块，现在只存在于
   ui-visual-20261005/scripts/shell/14-bootstrap.js（唯一启动握手，见该文件 L85-92）。
   原断言仍扫 game-shell.html，故必然失败 —— 断言改指真实位置，并补一条反向断言
   确认 game-shell.html 不再内联初始化，避免将来二次初始化。 */
var boot = read(path.join(A, "ui-visual-20261005", "scripts", "shell", "14-bootstrap.js"));
ok("M11d 地图初始化走 14-bootstrap.js（QXMAP.init 已从 game-shell.html 迁出）",
  /QXMAP\.init\s*\(/.test(boot));
ok("M11d2 game-shell.html 不再内联 QXMAP.init（防二次初始化）",
  !/QXMAP\.init/.test(shell));
ok("M11d3 game-shell.html 已引入 14-bootstrap.js（否则初始化脚本根本不会加载）",
  /14-bootstrap\.js/.test(shell));
ok("M11e 已无 dominion 直读（改走 ownerOf）", !/dominion\[t\.rid\]/.test(shell));
var ui = read(path.join(A, "qx-ui.js"));
ok("M11f qx-ui 在 renderAll 里重绘地图（吞并/读档/重开局都跟着更新）",
  /QXMAP\.render\(this\.state\)/.test(ui));

console.log("");
console.log("──────────────────────────────");
console.log("通过 " + pass + " 项，失败 " + fail + " 项");
if (fail) { console.log(""); fails.forEach(function (f) { console.log("  FAIL " + f); }); }
process.exit(fail ? 1 : 0);
