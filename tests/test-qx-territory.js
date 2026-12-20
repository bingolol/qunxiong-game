/* tests/test-qx-territory.js —— 玩法骨架 · 里程碑 1（领土归属） + 里程碑 2（存档版本迁移）
   跑法：node tests/test-qx-territory.js
   覆盖：32 国初始归属 / 一国多块 / 秦吞楚晋郑蜀 / 琉球易主 / 飞地（远端块） /
         非法 region·nation·海域 rid0 / 同 owner 重复设置（幂等） / 批量吞并原子性 /
         输入状态不可变 / 新档往返 / 旧 qx-core/1 档迁移（真实 fixture） /
         未来版本与损坏档拒绝且不静默覆盖 / 同档同决策确定性 / 失败不覆季初自动档 /
         结算不触碰领土（尚未发动真实战争）
   规则依据 docs/GAMEPLAY_DECISIONS.md + docs/GAMEPLAY_STATE_SCHEMA.md */
"use strict";
var path = require("path");
var fs = require("fs");
var QX = require("../qunxiong-main-ui.design/assets/qx-core.js");

var FIXTURES = path.join(__dirname, "fixtures");
var failures = 0, passed = 0;
function ok(cond, name, detail) {
  if (cond) { passed++; console.log("  PASS  " + name); }
  else { failures++; console.log("  FAIL  " + name + (detail ? "  → " + detail : "")); }
}
function section(t) { console.log("\n== " + t + " =="); }
function firstDiff(a, b) {
  var n = Math.min(a.length, b.length);
  for (var i = 0; i < n; i++) if (a[i] !== b[i])
    return "offset " + i + ": ..." + a.slice(Math.max(0, i - 60), i + 80) + "... || ..." + b.slice(Math.max(0, i - 60), i + 80) + "...";
  return "length " + a.length + " vs " + b.length;
}
function memStorage() {
  var m = {};
  return {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; },
    setItem: function (k, v) { m[k] = String(v); },
    removeItem: function (k) { delete m[k]; },
    _dump: function () { return m; }
  };
}
function newState(opts) { return QX.flow.newGame(memStorage(), opts || {}); }
function ridOf(state, name) {
  for (var i = 0; i < state.nations.length; i++) if (state.nations[i].name === name) return state.nations[i].rid;
  return -1;
}
function resolveAll(st) {
  var guard = 0;
  while (QX.pendingDeliberations(st).length && guard++ < 20) {
    var d = QX.pendingDeliberations(st)[0];
    var r = QX.resolveDeliberation(st, d.id, d.options[0].id);
    if (!r.ok) throw new Error("resolve: " + r.error);
    st = r.state;
  }
  return st;
}
function readFixture(name) {
  return fs.readFileSync(path.join(FIXTURES, name), "utf8");
}
/* 期望的 32 国初始归属（rid = NATION_SEED 下标+1，独立于 core 复算一遍） */
var EXPECT_HOME = { "北狄": 1, "月氏": 2, "大夏": 3, "西戎": 4, "匈奴": 5, "东胡": 6, "扶余": 7,
  "燕": 8, "齐": 9, "鲁": 10, "宋": 11, "吴": 12, "越": 13, "日本": 14, "晋": 15, "曹": 16, "秦": 17,
  "周": 18, "郑": 19, "楚": 20, "吐蕃": 21, "天竺": 22, "蜀": 23, "巴": 24, "夜郎": 25, "百漢": 26,
  "桂": 27, "占城": 28, "狮子国": 29, "南越": 30, "闽": 31, "琉球": 32 };

section("T1 · 32 国初始归属（rid 只是显示索引，nation id 才是身份）");
(function () {
  var s = newState();
  var chk = QX.validateTerritory(s);
  ok(chk.ok, "开局领土表自检通过（0 错）", chk.errors.join("；"));
  ok(chk.checked === 32, "恰好 32 块全部有归属", "checked=" + chk.checked);
  ok(chk.warnings.length === 0, "开局 0 警告（无无主地）", chk.warnings.join("；"));
  var bad = [];
  for (var i = 1; i <= 32; i++) {
    var want = null;
    for (var k in EXPECT_HOME) if (EXPECT_HOME[k] === i) want = k;
    if (QX.ownerOf(s, i) !== want) bad.push("rid " + i + " → " + QX.ownerOf(s, i) + "（期望 " + want + "）");
  }
  ok(bad.length === 0, "rid 1..32 初始各归本国（逐块核对 32/32）", bad.join("；"));
  ok(Object.keys(EXPECT_HOME).length === 32, "夹具自带 32 国名");
  ok(QX.NATION_SEED.length === 32 && QX.PARAMS.territory.regionCount === 32, "regionCount 与 32 国种子表一致");
  ok(QX.ownerOf(s, 0) === null && QX.isSeaRid(0), "rid 0 = 海域，无归属");
  ok(QX.extinctNationIds(s).length === 0 && QX.livingNationIds(s).length === 32, "开局无一灭国、32 国俱在");
  var one = 0, more = 0;
  s.nations.forEach(function (n) { var c = QX.nationRegionCount(s, n.id); if (c === 1) one++; if (c > 1) more++; });
  ok(one === 32 && more === 0, "开局每国恰好 1 块（32/32）", "one=" + one + " multi=" + more);
  /* rid 与显示索引的分工：秦 rid 17（显示），身份用 nation id */
  ok(ridOf(s, "秦") === 17 && QX.ownerOf(s, 17) === "秦", "秦：显示 rid 17 且归属为 nation id「秦」");
  ok(QX.homeRidOf(s, "楚") === 20 && QX.homeRidOf(s, "琉球") === 32, "homeRidOf 返回该国本土显示索引");
  ok(QX.PARAMS.territory.maxRegionsPerNation === 0, "上限参数为 0（不限），未把「一国一块」写死");
  ok(QX.PARAMS.territory.allowExtinction === true, "允许灭国（失去最后一块 = 灭国）");
  /* 状态里除 territory 外没有第二套归属来源 */
  ok(Object.keys(s).indexOf("territory") >= 0, "state.territory 就位");
})();

section("T2 · 吞并：秦吞楚/晋/郑/蜀（一国多块 + 四国灭国）");
(function () {
  var s = newState();
  var before = JSON.stringify(s);
  var r1 = QX.annexRegions(s, "楚", "秦");
  ok(r1.ok && r1.code === "annex_extinct", "吞并楚成功且报灭国", r1.code);
  ok(r1.rids.length === 1 && r1.rids[0] === 20, "楚 rid 20 转予秦", JSON.stringify(r1.rids));
  ok(r1.extinct.length === 1 && r1.extinct[0] === "楚", "楚灭国", JSON.stringify(r1.extinct));
  var s1 = r1.state;
  var s2 = QX.annexRegions(s1, "晋", "秦").state;
  var s3 = QX.annexRegions(s2, "郑", "秦").state;
  var s4 = QX.annexRegions(s3, "蜀", "秦").state;
  var qin = QX.nationRegions(s4, "秦");
  ok(qin.join(",") === "15,17,19,20,23", "秦名下 5 块：晋15·本土17·郑19·楚20·蜀23", qin.join(","));
  ["楚", "晋", "郑", "蜀"].forEach(function (nm) {
    if (!QX.isExtinct(s4, nm)) failures++, passed++, console.log("  FAIL  " + nm + " 应为灭国"); else passed++, console.log("  PASS  " + nm + " 灭国（0 块）");
    if (QX.nationRegionCount(s4, nm) !== 0) console.log("        ↳ 块数=" + QX.nationRegionCount(s4, nm));
  });
  ok(QX.livingNationIds(s4).length === 28, "在世 28 国（原 32 − 4 灭）", QX.livingNationIds(s4).length);
  /* 不写死一国一块：4 国并入后 27 国仍各 1 块 */
  var still1 = 0, other = 0;
  s4.nations.forEach(function (n) { if (QX.nationRegionCount(s4, n.id) === 1) still1++; if (QX.nationRegionCount(s4, n.id) > 1) other++; });
  ok(still1 === 27 && other === 1, "27 国各 1 块 + 秦 5 块（多块合法）", "still1=" + still1 + " multi=" + other);
  /* 吞并是逐块归属，不是删国：nations 表仍 32 项 */
  ok(s4.nations.length === 32, "国家表仍 32 项（灭国是「无领土」而非删记录）");
  /* 归属真相源只有 territory.owner；nations[].rid 仍是本土显示索引 */
  ok(ridOf(s4, "秦") === 17 && ridOf(s4, "楚") === 20, "显示索引不被吞并改动（秦仍 rid 17、楚仍 rid 20）");
  ok(JSON.stringify(s) === before, "输入状态完全不可变（clone/return 契约）", firstDiff(before, JSON.stringify(s)));
  ok(QX.validateTerritory(s4).ok, "吞并后自检通过（灭国不违反完整性）", QX.validateTerritory(s4).errors.join("；"));
  ok(QX.territoryLog(s4).length === 4, "4 条易主日志", QX.territoryLog(s4).length);
  var l0 = QX.territoryLog(s4)[0];
  ok(l0.rid === 20 && l0.from === "楚" && l0.to === "秦" && l0.reason === "吞并", "日志记录 rid/来源/去向/原因", JSON.stringify(l0));
})();

section("T3 · 琉球易主 + 飞地（远端块；无邻接数据故只作结构判定）");
(function () {
  var s = newState();
  var a = QX.annexRegions(s, "楚", "秦");
  var b = QX.annexRegions(a.state, "晋", "秦");
  var c = QX.annexRegions(b.state, "郑", "秦");
  var d = QX.annexRegions(c.state, "蜀", "秦");
  var e = QX.setRegionOwner(d.state, 32, "秦");
  ok(e.ok && e.changed && e.code === "transfer", "琉球易主（rid 32 楚→…→秦）成功", e.code);
  ok(e.extinct.length === 1 && e.extinct[0] === "琉球", "琉球失去最后一块 → 灭国", JSON.stringify(e.extinct));
  var s2 = e.state;
  ok(QX.nationRegions(s2, "秦").join(",") === "15,17,19,20,23,32", "秦名下 6 块（含远端 32）", QX.nationRegions(s2, "秦").join(","));
  ok(QX.isExtinct(s2, "琉球") && QX.homeRidOf(s2, "琉球") === 32, "琉球仍保留显示索引（可标注「已灭」），但已灭国");
  var desc = QX.describeTerritory(s2);
  ok(desc.ownedCount === 32 && desc.unowned.length === 0, "仍 32 块全有归属（无主地 0）");
  ok(desc.living === 27 && desc.extinct.join(",") === "晋,郑,楚,蜀,琉球", "5 国灭国", desc.extinct.join(","));
  var enc = desc.enclaveCandidates.filter(function (m) { return m.nation === "秦"; })[0];
  ok(!!enc && enc.remote.indexOf(32) >= 0, "飞地候选列出秦的远端块（含 32 琉球）", JSON.stringify(enc));
  /* 诚实边界：本轮没有邻接数据，明确不判定连续性，也不假装有郡县精度 */
  ok(QX.TERRITORY.FEATURE_FLAGS.adjacency === false, "无邻接数据：飞地只作结构判定，不算连续性");
  ok(QX.TERRITORY.FEATURE_FLAGS.realWar === false, "未发动真实战争（骨架阶段）");
  ok(QX.TERRITORY.FEATURE_FLAGS.commanderyPrecision === false, "无郡县精度（不凭空绘制郡县）");
  ok(QX.TERRITORY.SEA_RID === 0 && QX.TERRITORY.REGION_COUNT === 32, "导出常量：海域 rid 0、32 块");
  /* 无主地可表示（未占领地） */
  var s3 = newState();
  var f = QX.setRegionOwner(s3, 12, "越");   /* 吴 rid12 → 越 */
  ok(QX.unownedRegions(f.state).length === 0, "全图仍有归属");
})();

section("T4 · 非法 region / nation / 海域 rid0（明确处理 + 输入不可变）");
(function () {
  var s = newState();
  var snap = JSON.stringify(s);
  function badCode(rid, nation) { var r = QX.setRegionOwner(s, rid, nation); return r.ok ? "OK(no error!)" : r.code; }
  ok(badCode(0, "秦") === "sea_region", "rid 0（海域）→ sea_region", badCode(0, "秦"));
  ok(badCode("0", "秦") === "sea_region", "字符串 \"0\" 同样判为海域", badCode("0", "秦"));
  var regBad = { "33": "bad_region", "99": "bad_region", "-1": "bad_region", "1.5": "bad_region",
    "NaN": "bad_region", "null": "bad_region", "undefined": "bad_region", "abc": "bad_region", "1e3": "bad_region" };
  var regMiss = [];
  Object.keys(regBad).forEach(function (k) {
    var v = k === "NaN" ? NaN : k === "null" ? null : k === "undefined" ? undefined : k === "1e3" ? 1000 : (/^-?\d+(\.\d+)?$/.test(k) ? +k : k);
    var got = badCode(v, "秦");
    if (got !== regBad[k]) regMiss.push(k + "→" + got);
  });
  ok(regMiss.length === 0, "越界/非整数/非数字 rid 一律 bad_region", regMiss.join(","));
  ok(badCode(20, "不存在国") === "unknown_nation", "未知 nation → unknown_nation", badCode(20, "不存在国"));
  ok(badCode(20, 5) === "bad_nation", "数字 nation id → bad_nation", badCode(20, 5));
  ok(badCode(20, "") === "bad_nation", "空 nation id → bad_nation", badCode(20, ""));
  ok(badCode(20, null) === "bad_nation", "null nation id → bad_nation", badCode(20, null));
  /* 失败时原样返回输入 state（同引用），且不改任何字段 */
  var r = QX.setRegionOwner(s, 0, "秦");
  ok(r.ok === false && r.state === s, "失败时 state 原样返回（同一引用）");
  ok(JSON.stringify(s) === snap, "失败调用不改输入状态", firstDiff(snap, JSON.stringify(s)));
  ok(/海域/.test(r.error), "错误文案点明海域", r.error);
  /* 缺 territory 的状态 */
  var noT = JSON.parse(JSON.stringify(s));
  delete noT.territory;
  var r2 = QX.setRegionOwner(noT, 17, "晋");
  ok(r2.ok === false && r2.code === "no_territory", "缺 territory 的状态被明确拒绝（no_territory）", r2.code);
  var r3 = QX.setRegionOwner(null, 17, "晋");
  ok(r3.ok === false && r3.code === "bad_state", "空状态被拒（bad_state）", r3.code);
  var r4 = QX.annexRegions(noT, "楚", "秦");
  ok(r4.ok === false && r4.code === "no_territory", "annexRegions 同样要求 territory", r4.code);
  /* 查询侧对非法输入是宽容的（返回 null / 空，不抛） */
  ok(QX.ownerOf(s, 0) === null && QX.ownerOf(s, 99) === null && QX.ownerOf(s, null) === null, "ownerOf 非法 rid → null");
  ok(QX.ownerOf({}, 17) === null, "ownerOf 对无 territory 的状态 → null");
  ok(QX.nationRegions({}, "秦").length === 0, "nationRegions 对无 territory 的状态 → 空");
  ok(QX.isExtinct({}, "秦") === false, "未知国家不判为灭国");
  /* regionOwnerMap 返回副本：调用方改它不影响状态 */
  var copy = QX.regionOwnerMap(s);
  copy[17] = "伪造";
  ok(QX.ownerOf(s, 17) === "秦", "regionOwnerMap 是副本（改副本不污染状态）");
})();

section("T5 · 同 owner 重复设置 = 幂等空操作（不报错、不写日志、不改状态）");
(function () {
  var s = newState();
  var snap = JSON.stringify(s);
  var r = QX.setRegionOwner(s, 17, "秦");
  ok(r.ok === true && r.changed === false && r.code === "noop_same_owner", "rid 17 已归秦再设秦 → ok/changed=false/noop", r.code);
  ok(JSON.stringify(r.state) === snap, "幂等后状态逐位不变", firstDiff(snap, JSON.stringify(r.state)));
  ok(QX.territoryLog(r.state).length === 0, "幂等不写日志");
  ok(/已归/.test(r.note), "文案说明是幂等空操作", r.note);
  /* 整批吞并里含「已属目标」的块 → 整批拒绝（不半途生效） */
  var b = QX.annexRegions(s, null, "秦", [17, 20]);
  ok(b.ok === false && b.code === "noop_same_owner", "批量含已属目标的块 → 整批拒绝", b.code);
  ok(b.state === s, "拒绝时原样返回输入");
  /* 同国吞并自身 */
  ok(QX.annexRegions(s, "秦", "秦").code === "same_nation", "同国吞并自身被拒", QX.annexRegions(s, "秦", "秦").code);
  /* 来源国已无领土 */
  var ext = QX.annexRegions(s, "楚", "秦").state;
  var e2 = QX.annexRegions(ext, "楚", "秦");
  ok(e2.ok === false && e2.code === "nothing_to_annex", "来源国已无领土 → nothing_to_annex", e2.code);
  /* 重复 rid / 非来源国的块 */
  ok(QX.annexRegions(s, "楚", "秦", [20, 20]).code === "dup_region", "列表内重复 rid → dup_region");
  ok(QX.annexRegions(s, "楚", "秦", [21]).code === "not_owned", "非来源国的块 → not_owned", QX.annexRegions(s, "楚", "秦", [21]).code);
  ok(QX.annexRegions(s, "楚", "秦", [20, 0]).code === "sea_region", "列表内含海域 rid0 → sea_region");
  ok(QX.annexRegions(s, "楚", "秦", [20, 33]).code === "bad_region", "列表内含越界 rid → bad_region");
  /* 省略 rids = 转移来源国全部地块 */
  var all = QX.annexRegions(s, "吴", "楚");
  ok(all.ok && all.rids.length === 1 && all.rids[0] === 12, "省略 rids → 转移来源国全部地块", JSON.stringify(all.rids));
  /* 省略 from（任意指定块易主） */
  var any = QX.annexRegions(s, null, "秦", [1]);
  ok(any.ok && any.from === null && any.rids[0] === 1 && any.code === "annex", "省略来源国 → 指定块易主", any.code);
  ok(QX.ownerOf(any.state, 1) === "秦" && QX.isExtinct(any.state, "北狄"), "北狄被夺走唯一一块 → 灭国");
})();

section("T6 · 批量吞并原子性（任一不合法则整批拒绝）");
(function () {
  var s = newState();
  var snap = JSON.stringify(s);
  var r = QX.annexRegions(s, "楚", "秦", [20, 999]);
  ok(r.ok === false && r.code === "bad_region", "含非法块 → 整批拒绝", r.code);
  ok(QX.ownerOf(s, 20) === "楚", "第 1 块也未被改（不半途生效）");
  ok(JSON.stringify(s) === snap, "输入状态逐位不变");
  var r2 = QX.annexRegions(s, "楚", "秦", [20, 20]);
  ok(r2.ok === false && r2.code === "dup_region" && JSON.stringify(s) === snap, "重复 rid → 整批拒绝且状态不变");
  var r3 = QX.annexRegions(s, "楚", "秦", []);
  ok(r3.ok === false && r3.code === "nothing_to_annex", "空列表 → nothing_to_annex", r3.code);
  var r4 = QX.annexRegions(s, "楚", "不存在国");
  ok(r4.ok === false && r4.code === "unknown_nation", "未知目标国 → unknown_nation", r4.code);
  /* 合法多块一次到位（先让楚拿到 3 块，再一次转予秦） */
  var p1 = QX.annexRegions(s, "吴", "楚").state;
  var p2 = QX.annexRegions(p1, "曹", "楚").state;
  ok(QX.nationRegions(p2, "楚").join(",") === "12,16,20", "楚名下 3 块（12/16/20）", QX.nationRegions(p2, "楚").join(","));
  var multi = QX.annexRegions(p2, "楚", "秦");
  ok(multi.ok && multi.rids.join(",") === "12,16,20", "合法多块一次转予", multi.rids && multi.rids.join(","));
  ok(QX.nationRegions(multi.state, "秦").join(",") === "12,16,17,20" && QX.isExtinct(multi.state, "楚"),
    "秦得 4 块、楚灭国", QX.nationRegions(multi.state, "秦").join(","));
})();

section("T7 · 新档往返（含归属与随机状态）");
(function () {
  var s = newState({ seed: 777 });
  s = resolveAll(s);
  var a = QX.annexRegions(s, "楚", "秦");
  var b = QX.setRegionOwner(a.state, 32, "秦");
  var st = b.state;
  var raw = QX.serialize(st);
  var back = QX.deserialize(raw);
  ok(JSON.stringify(back) === JSON.stringify(st), "新档序列化→反序列化逐位一致", firstDiff(JSON.stringify(st), JSON.stringify(back)));
  ok(!!back.territory && QX.nationRegions(back, "秦").join(",") === "17,20,32", "往返后归属保留（秦 17/20/32）",
    QX.nationRegions(back, "秦").join(","));
  ok(back.rngState === st.rngState, "随机状态入档（rngState 保留）", back.rngState + " vs " + st.rngState);
  ok(QX.territoryLog(back).length === 2, "易主日志入档", QX.territoryLog(back).length);
  ok(QX.validateTerritory(back).ok, "往返档自检通过");
  /* storage 往返 */
  var mem = memStorage();
  QX.saveTo(mem, st, "manual");
  var l = QX.loadFrom(mem, "manual");
  ok(JSON.stringify(l) === JSON.stringify(st), "saveTo/loadFrom 往返一致");
  /* 走真实回合：结算与进季都不动领土 */
  var s8 = l;
  resolveAll(s8);
  var r = QX.settleTurn(s8);
  ok(r.ok, "读档后可结算", r.error);
  var nxt = QX.enterNextSeason(r.state);
  ok(JSON.stringify(nxt.territory.owner) === JSON.stringify(st.territory.owner), "结算 + 进季后归属逐位不变");
  ok(QX.territoryLog(nxt).length === 2, "结算不新增易主日志", QX.territoryLog(nxt).length);
  ok(QX.validateTerritory(nxt).ok, "跨季后自检通过");
})();

section("T8 · 旧档迁移：真实 qx-core/1 fixture 读入并补初始归属");
(function () {
  ok(QX.VERSION === "qx-core/2", "当前版本为 qx-core/2", QX.VERSION);
  ok(QX.KNOWN_SAVE_VERSIONS.indexOf("qx-core/1") >= 0, "已登记可迁移的旧版本 qx-core/1");
  var names = ["save-v1-newgame.json", "save-v1-manual-midseason.json", "save-v1-auto-turn2.json"];
  names.forEach(function (f) {
    var raw = readFixture(f);
    var m = QX.migrateSaveString(raw);
    ok(m.ok && m.from === "qx-core/1" && m.to === "qx-core/2", f + "：qx-core/1 → qx-core/2 迁移成功（非「不兼容」报错）",
      m.ok ? m.from : "FAILED");
    var chk = QX.validateTerritory(m.state);
    ok(chk.ok && chk.checked === 32, f + "：补齐 32 块初始归属", chk.checked + "/" + (chk.errors.join("；") || ""));
    /* 迁移只加 territory，不改任何既有字段（逐位比对，去掉 territory 与版本） */
    var orig = JSON.parse(raw).state;
    var copy = JSON.parse(JSON.stringify(m.state));
    delete copy.territory;
    copy.version = orig.version;
    ok(JSON.stringify(copy) === JSON.stringify(orig), f + "：迁移未改动任何既有状态字段",
      firstDiff(JSON.stringify(orig), JSON.stringify(copy)));
    /* 归属真的是「各归本国」 */
    var miss = [];
    for (var rid = 1; rid <= 32; rid++) {
      var want = null;
      for (var k in EXPECT_HOME) if (EXPECT_HOME[k] === rid) want = k;
      if (QX.ownerOf(m.state, rid) !== want) miss.push(rid);
    }
    ok(miss.length === 0, f + "：旧档补的归属 = 初始 32 块各归本国", miss.join(","));
  });
  /* 中局档：AP / 待生效政策 / 官员关系都保住 */
  var mid = QX.migrateSaveString(readFixture("save-v1-manual-midseason.json")).state;
  ok(mid.turn === 1 && mid.phase === "season", "中局旧档 turn/phase 保留", mid.turn + "/" + mid.phase);
  ok(mid.player.pendingPolicies.length === 1 && mid.player.pendingPolicies[0].id === "gengzhan",
    "已确认待下季生效的政策仍在队列（不能因读档而丢）", JSON.stringify(mid.player.pendingPolicies.map(function (x) { return x.id; })));
  ok(mid.player.ap === 1, "行动力保留（募兵 −1、提出政策 −1）", "ap=" + mid.player.ap);
  ok(Object.keys(mid.player.officials).length === 6, "官员关系保留");
  /* 季初自动档：pending 政策已转 active */
  var auto = QX.migrateSaveString(readFixture("save-v1-auto-turn2.json")).state;
  ok(auto.turn === 2, "自动档 turn 2", auto.turn);
  ok(auto.player.activePolicies.length === 1 && auto.player.activePolicies[0].id === "jungong",
    "上季确认的政策已生效（政策效果下季才生效这条规则在迁移后仍成立）",
    JSON.stringify(auto.player.activePolicies.map(function (x) { return x.id; })));
  ok(QX.policyMods(auto.player).recruitSilverMul < 1, "生效中的政策效果可计算（军功爵降低募兵耗银）",
    QX.policyMods(auto.player).recruitSilverMul);
  /* 迁移后继续可玩 3 季 */
  var g = auto;
  for (var t = 0; t < 3; t++) {
    g = resolveAll(g);
    var adv = QX.flow.advance(memStorage(), g);
    if (!adv.ok) { ok(false, "迁移后第 " + (t + 1) + " 季推进成功", adv.error); return; }
    g = adv.state;
    if (g.gameOver) break;
  }
  ok(g.turn >= 4, "迁移后连跑 3 季成功（第 " + g.turn + " 季）", "turn=" + g.turn);
  ok(QX.validateTerritory(g).ok, "连跑后领土自检通过");
})();

section("T9 · 未来版本 / 损坏档：拒绝读入，且不静默覆盖");
(function () {
  function thrown(str) { try { QX.deserialize(str); return null; } catch (e) { return e.message; } }
  /* 同时改信封与 state 内的版本标记（真实旧档两处一致） */
  function wrap(state, ver) {
    var s = JSON.parse(JSON.stringify(state));
    if (ver !== undefined) s.version = ver;
    return JSON.stringify({ app: "qunxiong", version: s.version, state: s });
  }
  var base = newState();
  var f1 = thrown(wrap(JSON.parse(JSON.stringify(base)), "qx-core/3"));
  ok(/较新|拒绝/.test(f1 || ""), "未来版本 qx-core/3 被拒（不静默改写）", f1);
  var f2 = thrown(wrap(JSON.parse(JSON.stringify(base)), "qx-core/99"));
  ok(/较新|拒绝/.test(f2 || ""), "未来版本 qx-core/99 被拒", f2);
  var f3 = thrown(wrap(Object.assign({}, base, { version: "qx-core/0" })));
  ok(/不兼容/.test(f3 || ""), "更旧的未登记版本 qx-core/0 → 不兼容（不猜、不丢数据）", f3);
  var f4 = thrown(wrap(Object.assign({}, base, { version: "banana" })));
  ok(/版本标记/.test(f4 || ""), "非法版本标记被拒", f4);
  var f5 = thrown(wrap(Object.assign({}, base, { version: undefined })));
  ok(/版本标记/.test(f5 || ""), "缺版本标记被拒", f5);
  ok(!!thrown("{corrupt!!!"), "非法 JSON 被拒");
  ok(!!thrown('{"app":"x","state":{}}'), "app 不符被拒");
  ok(!!thrown('{"app":"qunxiong"}'), "缺 state 被拒");
  ok(!!thrown('"just a string"'), "整个档不是对象被拒");
  /* 已是当前版本但 territory 损坏 */
  var broken = JSON.parse(JSON.stringify(base));
  delete broken.territory;
  ok(/领土归属校验失败/.test(thrown(wrap(broken)) || ""), "当前版本缺 territory → 判损坏并拒绝", thrown(wrap(broken)));
  var seaOwn = JSON.parse(JSON.stringify(base));
  seaOwn.territory.owner["0"] = "秦";
  ok(/海域/.test(thrown(wrap(seaOwn)) || ""), "owner 表里出现海域 rid 0 → 判损坏", thrown(wrap(seaOwn)));
  var ghost = JSON.parse(JSON.stringify(base));
  ghost.territory.owner["33"] = "秦";
  ok(/越界/.test(thrown(wrap(ghost)) || ""), "owner 表里出现越界 rid → 判损坏", thrown(wrap(ghost)));
  var who = JSON.parse(JSON.stringify(base));
  who.territory.owner["20"] = "并不存在的国";
  ok(/不在本局国家表/.test(thrown(wrap(who)) || ""), "归属指向未知国家 → 判损坏（不可凭空归属）", thrown(wrap(who)));
  /* —— 不静默覆盖：坏档/未来档留在存储里不被改写，好的自动档不被失败读档冲掉 —— */
  var mem = memStorage();
  var good = newState({ seed: 4242 });
  QX.flow.saveManual(mem, good);
  var goodAutoRaw = QX.serialize(good);
  mem.setItem("qx-save-auto", goodAutoRaw);
  mem.setItem("qx-save-manual", wrap(JSON.parse(JSON.stringify(good)), "qx-core/99"));
  var afterStore = JSON.stringify(mem._dump());
  var msg = null;
  try { QX.flow.loadManual(mem); } catch (e) { msg = e.message; }
  ok(/较新|拒绝/.test(msg || ""), "从 storage 读未来版本手动档 → 抛错", msg);
  ok(JSON.stringify(mem._dump()) === afterStore, "读失败后 storage 逐位不变（不静默覆盖）");
  ok(QX.loadFrom(mem, "auto").turn === good.turn, "好的自动档仍在（失败读档未污染它）");
  /* 手动档被拒绝后仍可继续推进并正常写自动档 */
  var g = QX.loadFrom(mem, "auto");
  g = resolveAll(g);
  var adv = QX.flow.advance(mem, g);
  ok(adv.ok && adv.state.turn === good.turn + 1, "失败读档后流程仍可推进", adv.ok ? adv.state.turn : adv.error);
  /* 损坏的自动档：抛错、不写回（既有契约） */
  mem.setItem("qx-save-auto", "{broken");
  var threw = false;
  try { QX.flow.loadAuto(mem); } catch (e) { threw = true; }
  ok(threw && mem.getItem("qx-save-auto") === "{broken", "损坏自动档抛错且不被改写");
  /* 迁移入口是纯读：不动输入串 */
  var rawV1 = readFixture("save-v1-newgame.json");
  var rawCopy = rawV1.slice();
  QX.migrateSaveString(rawV1);
  ok(rawV1 === rawCopy, "migrateSaveString 不修改输入（纯读）");
})();

section("T10 · 迁移后同档同决策确定性 + 失败不覆季初自动档");
(function () {
  function script() {
    var mem = memStorage();
    mem.setItem("qx-save-auto", readFixture("save-v1-auto-turn2.json"));
    var g = QX.flow.loadAuto(mem);
    g = resolveAll(g);
    var q = QX.queueAction(g, "recruit", {});
    if (q.ok) g = q.state;
    var r = QX.flow.advance(mem, g);
    if (!r.ok) throw new Error(r.error);
    var g2 = resolveAll(r.state);
    var r2 = QX.flow.advance(mem, g2);
    if (!r2.ok) throw new Error(r2.error);
    /* 中途吞并一块地，再走一季（验证带归属的档也确定） */
    var g3 = resolveAll(r2.state);
    var g4 = QX.annexRegions(g3, "楚", "秦").state;
    var r3 = QX.flow.advance(mem, g4);
    if (!r3.ok) throw new Error(r3.error);
    return { state: r3.state, mem: mem };
  }
  var a = script(), b = script();
  ok(JSON.stringify(a.state) === JSON.stringify(b.state), "同一旧档 + 同一决策 → 结果逐位相同（含归属）",
    firstDiff(JSON.stringify(a.state), JSON.stringify(b.state)));
  ok(QX.ownerOf(a.state, 20) === "秦" && QX.isExtinct(a.state, "楚"), "带归属的档仍可结算并保留吞并结果",
    QX.ownerOf(a.state, 20));
  ok(QX.validateTerritory(a.state).ok, "三季后自检通过", QX.validateTerritory(a.state).errors.join("；"));
  /* 失败结算不覆盖季初自动档 */
  var mem = a.mem;
  var before = mem.getItem("qx-save-auto");
  var st = QX.loadFrom(mem, "auto");
  var bad = QX.settleTurn(st);   /* 有未处理朝议 → 必失败 */
  ok(bad.ok === false, "未处理朝议时结算失败", bad.ok ? "居然成功" : "");
  ok(mem.getItem("qx-save-auto") === before, "失败结算未覆盖季初自动档");
})();

section("T11 · 本轮不发动真实战争：连跑 8 季领土零变化");
(function () {
  var g = { storage: memStorage(), state: QX.flow.newGame(memStorage(), { seed: 13579 }) };
  for (var t = 0; t < 8 && !g.state.gameOver; t++) {
    g.state = resolveAll(g.state);
    var adv = QX.flow.advance(g.storage, g.state);
    if (!adv.ok) break;
    g.state = adv.state;
  }
  ok(g.state.turn >= 5, "至少推进到第 " + g.state.turn + " 季（未终局）");
  var untouched = true;
  for (var rid = 1; rid <= 32; rid++) {
    var want = null;
    for (var k in EXPECT_HOME) if (EXPECT_HOME[k] === rid) want = k;
    if (QX.ownerOf(g.state, rid) !== want) untouched = false;
  }
  ok(untouched, "8 季后 32 块归属仍为初始状态（结算不偷偷改疆界）");
  ok(QX.territoryLog(g.state).length === 0, "易主日志为空（真实战争尚未接入）", QX.territoryLog(g.state).length);
  ok(g.state.rngState !== 13579, "随机状态仍在推进（迁移/领土未干扰 RNG）");
  ok(QX.validateTerritory(g.state).ok, "长跑后自检通过");
})();

console.log("\n──────────────────────────────");
console.log("通过 " + passed + " 项，失败 " + failures + " 项");
process.exit(failures ? 1 : 0);
