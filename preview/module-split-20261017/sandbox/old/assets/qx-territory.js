/* ════════════════════════════════════════════════════════════════════════════════
   《群雄》qx-territory.js —— 领土归属模块（里程碑 1 · C2）
   ────────────────────────────────────────────────────────────────────────────────
   · 唯一真相源：**state.territory.owner**（rid → nation id）。本模块不产生第二套状态源。
   · 纯函数契约：改写类函数一律 `clone(state)` 后返回 `{ok, state, ...}`；
     失败时原样返回**输入 state（同引用）**，绝不原地修改。
   · 加载契约：标准 UMD，环境分支**只在最外层 loader**（方案 §7.1.3 R-1/R-2）。
     工厂体同一份、只从形参取依赖、不读 window/globalThis（R-3）；
     Node 不预置 globalThis、不要求调用方按序 require（R-4）；
     缺依赖整体失效、抛错（R-6）。
   · 依赖注入签名：`factory(P, U)` ← P = qx-params.js 导出、U = qx-util.js 导出。
   ────────────────────────────────────────────────────────────────────────────────
   搬运来源（**逐字搬运，业务逻辑一行未改**）
     源文件          assets/qx-core.js
     源 sha256       f13f6440f68f2d30394ae3bd6dba4b2b83457eb683168b1f758cb6d638192d57
     C2 = L260–L539（280 行）
       段 sha256（方案 §7.1.4 登记）      8939e4e1cf1e8f51d1060ef167ea91f7ce0f59f994384ad9708dd236ff9b2fc0
       段 sha256（本次按 CRLF 算法复算）   8939e4e1cf1e8f51d1060ef167ea91f7ce0f59f994384ad9708dd236ff9b2fc0
       段正文 sha256（LF join，本文件校验用） e909fa252048d6f901d18e7ee0436073afd5c36ffb2f4291a45e12dd71b7c08d
     findNation 副本 = L939–L942（源 C6 段）  4630b21a933471f455539ee8dfd68adf057e2f125f8ced728139c4b6072ed1e1
     TERRITORY_FEATURE_FLAGS = L899–L904      f8ce1098fcae6548db65617f3315795a49ac1ed61026fafff3d53e7b71832cc6
   ────────────────────────────────────────────────────────────────────────────────
   声明边界（按代码结构核对，非按行号推断）
     L260 段头「领土归属骨架（里程碑 1）」 … L539 withInitialTerritory 收尾；
     L540 空行，L541 起属 C3（存档版本迁移），**不搬运**。
   ════════════════════════════════════════════════════════════════════════════════ */
(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module && module.exports) {
    /* Node：自己 require 同级模块；不预置全局，不要求调用方按序 require */
    module.exports = factory(
      require("./qx-params.js"),
      require("./qx-util.js")
    );
  } else {
    /* 浏览器经典脚本：按 §7.1.3 R-5 的固定顺序读前置全局 */
    root.QXTERR = factory(root.QXPARAMS, root.QXUTIL);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (P, U) {
  "use strict";
  /* R-6 缺依赖即整体失效（不允许半残加载） */
  if (!P || !U) throw new Error("[qx-territory] 缺少依赖");

  /* R-3 依赖只从工厂形参取。§7.1.2 的 C2 自由标识符表（实测逐行核对相符）：
       PARAMS(L274/275/383) NATION_SEED(L286) SEASONS(L476/520) VERSION(L409/410) clone has
     —— 另见下方「附注 A」的 findNation，它是该表漏记的一项。 */
  var PARAMS = P.PARAMS, NATION_SEED = P.NATION_SEED, SEASONS = P.SEASONS,
      VERSION = P.VERSION, clone = U.clone, has = U.has;

  /* ── 附注 A · findNation 的逐字副本（**本模块唯一的新增代码**，非业务改动） ──────
     为什么需要：搬运区 B 的 isExtinct(L334) / homeRidOf(L356) / checkNationArg(L398)
     三处调用 findNation，而它定义在 **C6（源 L939-942）**。docs/MODULE_SPLIT_PLAN_
     20260930.md §7.1.2 的 C2 自由标识符表**漏记了它**，照表实施会得到
     **C2 ⇄ C6 的双向环**（C6 的 buildNation/newGame 又依赖 C2 的 buildInitialTerritory）。
     处置 = 逐字复制到本模块私有作用域，**C2 的 280 行一个字符都不动**。
     无行为差异的理由：两处定义逐字相同、作用于同一 state 对象图；
     findNation **不在原门面 78 键里**（源 L1970-2039 无此键，tests/** 零引用），
     故两份函数对象不参与任何对外身份比较，Object.keys(QX) 键集不受影响。
     本函数**不导出**（保持 E1 键集可机械比对）。源 L939-942： */
  function findNation(state, name) {
    for (var i = 0; i < state.nations.length; i++) if (state.nations[i].name === name) return state.nations[i];
    return null;
  }

  /* ── 搬运区 A · TERRITORY_FEATURE_FLAGS（源 L899-904 逐字；原文件里与 C4 同段，
        语义属领土，故按 §7.1.2 注与 §2.1 注归本模块；AI_ACTIONS 不搬，归 qx-settle） ── */
  /* AI 占位声明（真实战争/郡县精度均未实现）：常量，避免"看起来能占地"的假数据 */
  var TERRITORY_FEATURE_FLAGS = {
    realWar: false,
    commanderyPrecision: false,
    adjacency: false
  };

  /* ── 搬运区 B · C2「领土归属骨架（里程碑 1）」—— 源 L260–L539 逐字 ── */

  /* ══════════════════════════════════════════════════════════════════
     领土归属骨架（里程碑 1）
     ──────────────────────────────────────────────────────────────────
     · 身份：**nation id**（= nations[].id，= 国家名，稳定且与地图无关）
     · 显示：**map rid** 只作显示索引（= 现有 32 个色块）；rid 0 = 海域，不可被拥有
     · 唯一真相源：**state.territory.owner**（rid → nation id）。
       `nations[].rid` 只是该国**本土**的显示索引，不再隐含「该国只拥有这一块」；
       本模块所有归属查询只读 territory.owner，不读 nations[].rid（不产生第二套状态源）。
     · 能力：一国多块、飞地（离本土的远端块）、吞并、灭国、读档往返。
     · 不做（本轮明确不做）：不发动真实战争（settleTurn 不调用本模块）、
       不凭空绘制郡县、不发明邻接数据，故不判定领土「连续性」，只做结构查询。
     · 纯函数契约：本模块所有改写函数一律 `clone(state)` 后返回 `{ok, state, ...}`，
       失败时原样返回输入 state（同引用），绝不原地修改（与既有 core 契约一致）。
     ══════════════════════════════════════════════════════════════════ */
  var SEA_RID = PARAMS.territory.seaRid;
  var REGION_COUNT = PARAMS.territory.regionCount;
  var TERRITORY_RID_KEY_RE = /^[1-9][0-9]*$/;   /* owner 表的 key 只接受正整数字符串 */

  function isRegionRid(rid) {
    return typeof rid === "number" && isFinite(rid) &&
      Math.floor(rid) === rid && rid >= 1 && rid <= REGION_COUNT;
  }
  function isSeaRid(rid) { return rid === SEA_RID; }

  function buildInitialTerritory() {
    var owner = {};
    for (var i = 0; i < NATION_SEED.length; i++) owner[i + 1] = NATION_SEED[i].name;
    return { owner: owner, log: [] };
  }

  /* 容忍非索引对象（UI/localStorage 反序列化产物），但绝不修补越界的 key */
  function ownerTable(state) {
    if (state && state.territory && state.territory.owner &&
        typeof state.territory.owner === "object" && !Array.isArray(state.territory.owner))
      return state.territory.owner;
    return null;
  }

  /* ── 查询（纯读；territory 缺失或 rid 非法时返回 null/空，不抛） ── */
  function ownerOf(state, rid) {
    var t = ownerTable(state);
    if (!t) return null;
    var r = coerceRid(rid);
    if (!isRegionRid(r)) return null;
    var v = t[r];
    return typeof v === "string" && v ? v : null;
  }
  function coerceRid(rid) {
    if (typeof rid === "string" && /^[0-9]+$/.test(rid)) return +rid;
    return rid;
  }
  function regionOwnerMap(state) {
    var t = ownerTable(state), out = {};
    if (!t) return out;
    for (var k in t) if (has(t, k)) out[+k] = t[k];
    return out;                      /* 副本：调用方改动不影响状态 */
  }
  function nationRegions(state, nationId) {
    var t = ownerTable(state), out = [], k;
    if (!t) return out;
    for (k in t) if (has(t, k) && t[k] === nationId) out.push(+k);
    out.sort(function (a, b) { return a - b; });
    return out;
  }
  function nationRegionCount(state, nationId) { return nationRegions(state, nationId).length; }
  function unownedRegions(state) {
    var t = ownerTable(state), out = [], rid;
    if (!t) { for (rid = 1; rid <= REGION_COUNT; rid++) out.push(rid); return out; }
    for (rid = 1; rid <= REGION_COUNT; rid++) if (ownerOf(state, rid) == null) out.push(rid);
    return out;
  }
  /* 灭国 = 不再拥有任何地块（docs/GAMEPLAY_DECISIONS.md：只有失去最后一块领土才算灭国） */
  function isExtinct(state, nationId) {
    if (!state || !Array.isArray(state.nations)) return false;
    if (!findNation(state, nationId)) return false;   /* 未知国家不判为灭国 */
    return nationRegionCount(state, nationId) === 0;
  }
  function extinctNationIds(state) {
    var out = [];
    if (!state || !Array.isArray(state.nations)) return out;
    for (var i = 0; i < state.nations.length; i++)
      if (nationRegionCount(state, state.nations[i].id) === 0) out.push(state.nations[i].id);
    return out;
  }
  function livingNationIds(state) {
    var out = [];
    if (!state || !Array.isArray(state.nations)) return out;
    for (var i = 0; i < state.nations.length; i++) {
      var id = state.nations[i].id;
      if (nationRegionCount(state, id) > 0) out.push(id);
    }
    return out;
  }
  /* 该国本土的**显示索引**（地图上国名标签画在哪块）。注意：吞并后标签是否搬家
     属渲染层决定，本模块不代答（见 docs/GAMEPLAY_STATE_SCHEMA.md §4）。 */
  function homeRidOf(state, nationId) {
    var n = findNation(state, nationId);
    return n ? (n.rid || SEA_RID) : SEA_RID;
  }
  function territoryLog(state) {
    return (state && state.territory && Array.isArray(state.territory.log)) ? state.territory.log : [];
  }
  function describeTerritory(state) {
    var t = ownerTable(state);
    var multi = [], empty = [];
    if (state && state.nations) {
      for (var i = 0; i < state.nations.length; i++) {
        var id = state.nations[i].id, rs = nationRegions(state, id);
        if (!rs.length) empty.push(id);
        else if (rs.length > 1) multi.push({ nation: id, rids: rs, remote: rs.filter(function (r) { return r !== state.nations[i].rid; }) });
      }
    }
    return {
      ok: !!t,
      regionCount: REGION_COUNT,
      ownedCount: t ? Object.keys(t).length : 0,
      unowned: unownedRegions(state),
      living: state && state.nations ? livingNationIds(state).length : 0,
      extinct: empty,
      multiRegion: multi,
      enclaveCandidates: multi.filter(function (m) { return m.remote.length; })
        .map(function (m) { return { nation: m.nation, rids: m.rids, remote: m.remote }; }),
      logLength: territoryLog(state).length,
      note: PARAMS.territory.note
    };
  }

  /* ── 参数校验（明确处理非法 region / nation / 海域 rid0） ── */
  function checkRegionArg(rid) {
    var r = coerceRid(rid);
    if (isSeaRid(r)) return { code: "sea_region", error: "rid 0 是海域，不可归属任何国家（海域不属于任何国家）" };
    if (!isRegionRid(r)) return { code: "bad_region",
      error: "非法 region：" + JSON.stringify(rid) + "（须为 1.." + REGION_COUNT + " 的整数，rid 0 为海域）" };
    return null;
  }
  function checkNationArg(state, nationId) {
    if (typeof nationId !== "string" || !nationId)
      return { code: "bad_nation", error: "非法 nation id：" + JSON.stringify(nationId) + "（须为字符串）" };
    if (!state || !Array.isArray(state.nations) || !findNation(state, nationId))
      return { code: "unknown_nation", error: "无此国家：" + nationId + "（该 id 不在本局 32 国中）" };
    return null;
  }

  /* ── 完整性校验：存档结构自检（不修改，只报告） ──
     唯一真相源只有 territory.owner：出现重复 rid / 未知 nation / 海域 rid 0 / 缺字段 都算损坏。 */
  function validateTerritory(state) {
    var errors = [], warnings = [], i, k;
    if (!state || typeof state !== "object" || Array.isArray(state))
      return { ok: false, errors: ["state 不是对象"], warnings: warnings, checked: 0 };
    if (state.version !== VERSION)
      warnings.push("state.version=" + JSON.stringify(state.version) + "（当前 " + VERSION + "）");
    if (!Array.isArray(state.nations) || !state.nations.length)
      errors.push("state.nations 缺失或为空");
    if (!state.territory || typeof state.territory !== "object")
      errors.push("state.territory 缺失（qx-core/2 起必备）");
    else if (!Array.isArray(state.territory.log))
      warnings.push("state.territory.log 不是数组（视作空）");
    if (errors.length) return { ok: false, errors: errors, warnings: warnings, checked: 0 };

    var t = ownerTable(state);
    if (!t) { errors.push("state.territory.owner 不是对象"); return { ok: false, errors: errors, warnings: warnings, checked: 0 }; }

    var nations = {};
    for (i = 0; i < state.nations.length; i++) {
      var n = state.nations[i];
      if (!n || typeof n.id !== "string" || !n.id) { errors.push("state.nations[" + i + "] 缺少稳定 nation id"); continue; }
      if (has(nations, n.id)) errors.push("重复的 nation id：" + n.id);
      nations[n.id] = true;
    }
    var seen = {}, checked = 0;
    for (k in t) {
      if (!has(t, k)) continue;
      if (/^0+$/.test(k)) { errors.push("rid 0（海域）不得出现在 territory.owner：海域不属于任何国家"); continue; }
      if (!TERRITORY_RID_KEY_RE.test(k)) { errors.push("territory.owner 的 key 非法：" + JSON.stringify(k) + "（应为 1.." + REGION_COUNT + " 的十进制 rid）"); continue; }
      var rid = +k;
      if (isSeaRid(rid)) { errors.push("rid 0（海域）不得出现在 territory.owner"); continue; }
      if (!isRegionRid(rid)) { errors.push("territory.owner 含越界 region rid：" + rid + "（合法 1.." + REGION_COUNT + "）"); continue; }
      if (has(seen, k)) { errors.push("region rid " + rid + " 在 owner 表中重复出现"); continue; }
      var owner = t[k];
      if (typeof owner !== "string" || !owner) { errors.push("region rid " + rid + " 的 owner 不是 nation id：" + JSON.stringify(owner)); continue; }
      if (!has(nations, owner)) { errors.push("region rid " + rid + " 的 owner「" + owner + "」不在本局国家表中（不可凭空归属）"); continue; }
      seen[k] = owner; checked++;
    }
    for (i = 1; i <= REGION_COUNT; i++)
      if (!has(seen, String(i))) warnings.push("region rid " + i + " 无主（未分配给任何国家）");
    if (state.territory && Array.isArray(state.territory.log)) {
      for (i = 0; i < state.territory.log.length; i++) {
        var e = state.territory.log[i];
        if (!e || typeof e !== "object") { errors.push("territory.log[" + i + "] 不是对象"); continue; }
        if (!isRegionRid(coerceRid(e.rid))) errors.push("territory.log[" + i + "].rid 非法：" + JSON.stringify(e.rid));
        if (typeof e.to !== "string" || !has(nations, e.to)) errors.push("territory.log[" + i + "].to 非法：" + JSON.stringify(e.to));
        if (e.from != null && (!has(nations, e.from))) errors.push("territory.log[" + i + "].from 非法：" + JSON.stringify(e.from));
      }
    }
    return { ok: errors.length === 0, errors: errors, warnings: warnings, checked: checked };
  }

  /* ── 改写归属（纯函数：clone 输入后返回 {ok, state, ...}，从不原地改） ──
     失败一律返回**同一引用的输入 state**（调用方可直接比较以证明输入未被改写）。 */
  function setRegionOwner(state, rid, nationId, opts) {
    opts = opts || {};
    if (!state || typeof state !== "object") return { ok: false, code: "bad_state", error: "状态无效", state: state };
    if (!ownerTable(state)) return { ok: false, code: "no_territory", state: state,
      error: "状态缺少 territory（qx-core/2 起必备；请用 newGame 或读档得到）" };
    var badR = checkRegionArg(rid); if (badR) return { ok: false, code: badR.code, error: badR.error, state: state };
    var badN = checkNationArg(state, nationId); if (badN) return { ok: false, code: badN.code, error: badN.error, state: state };

    var r = coerceRid(rid);
    var from = ownerOf(state, r);
    if (from === nationId)
      return { ok: true, changed: false, code: "noop_same_owner", rid: r, from: from, to: nationId,
        extinct: [], state: clone(state),
        note: "rid " + r + " 已归「" + nationId + "」，重复设置为幂等空操作（不改状态、不写日志）" };

    var s = clone(state);
    s.territory.owner[r] = nationId;
    s.territory.log.push({ turn: s.turn, seasonIdx: s.seasonIdx, season: SEASONS[s.seasonIdx],
      rid: r, from: from, to: nationId, reason: opts.reason || (from ? "领土易主" : "并入无主地") });
    var extinct = from && nationRegionCount(s, from) === 0 ? [from] : [];
    return { ok: true, changed: true, code: from ? "transfer" : "acquire", rid: r, from: from, to: nationId,
      extinct: extinct, state: s,
      note: "rid " + r + "：" + (from ? "「" + from + "」→" : "无主 → ") + "「" + nationId + "」" +
        (extinct.length ? "（「" + extinct[0] + "」失去最后一块领土，灭国）" : "") };
  }

  /* 批量转移（吞并）。原子语义：**先全量校验，任一不合法则整批拒绝**，绝不做一半。
     rids 省略时 = 转移 fromNationId 名下**全部**地块。 */
  function annexRegions(state, fromNationId, toNationId, rids, opts) {
    opts = opts || {};
    function fail(code, error) { return { ok: false, code: code, error: error, state: state }; }
    if (!state || typeof state !== "object") return { ok: false, code: "bad_state", error: "状态无效", state: state };
    if (!ownerTable(state)) return fail("no_territory", "状态缺少 territory（qx-core/2 起必备）");
    var badN = checkNationArg(state, toNationId); if (badN) return fail(badN.code, badN.error);
    if (fromNationId != null) {
      var badF = checkNationArg(state, fromNationId); if (badF) return fail(badF.code, badF.error);
      if (fromNationId === toNationId) return fail("same_nation", "同一国家不可吞并自身");
    }
    var list;
    if (rids == null) list = fromNationId ? nationRegions(state, fromNationId) : [];
    else if (Array.isArray(rids)) list = rids.slice();
    else list = [rids];
    if (!list.length) return fail("nothing_to_annex", "没有可转移的领土（来源国当前不拥有任何地块）");

    var seen = {}, i;
    for (i = 0; i < list.length; i++) {
      var b = checkRegionArg(list[i]);
      if (b) return fail(b.code, "第 " + (i + 1) + "/" + list.length + " 块非法，整批拒绝：" + b.error);
      var rr = coerceRid(list[i]);
      if (seen[rr]) return fail("dup_region", "第 " + (i + 1) + "/" + list.length + " 块重复 rid " + rr + "，整批拒绝");
      seen[rr] = true;
      var cur = ownerOf(state, rr);
      if (cur === toNationId) return fail("noop_same_owner", "rid " + rr + " 已归「" + toNationId + "」，整批拒绝（避免半途生效的混合语义）");
      if (fromNationId && cur !== fromNationId)
        return fail("not_owned", "rid " + rr + " 当前不归「" + fromNationId + "」（实为 " + (cur || "无主") + "），整批拒绝");
    }

    var s = clone(state), moved = [];
    for (i = 0; i < list.length; i++) {
      var rid = coerceRid(list[i]), prev = ownerOf(s, rid);
      s.territory.owner[rid] = toNationId;
      s.territory.log.push({ turn: s.turn, seasonIdx: s.seasonIdx, season: SEASONS[s.seasonIdx],
        rid: rid, from: prev, to: toNationId, reason: opts.reason || (fromNationId ? "吞并" : "领土易主") });
      moved.push(rid);
    }
    moved.sort(function (a, b) { return a - b; });
    var lost = fromNationId && nationRegionCount(s, fromNationId) === 0 ? [fromNationId] : [];
    return { ok: true, changed: true, code: lost.length ? "annex_extinct" : "annex",
      rids: moved, from: fromNationId == null ? null : fromNationId, to: toNationId,
      extinct: lost, state: s,
      note: "「" + (fromNationId == null ? "—" : fromNationId) + "」→ 「" + toNationId + "」：" +
        moved.join(",") + "（共 " + moved.length + " 块）" + (lost.length ? "；「" + lost[0] + "」灭国" : "") };
  }

  /* 便捷构造：把任意（未迁移的）状态补上初始归属 —— 供新会话/测试夹具用，不改既有语义 */
  function withInitialTerritory(state) {
    if (state && state.territory) return clone(state);
    var s = clone(state) || {};
    s.territory = buildInitialTerritory();
    return s;
  }
  /* ── 导出（键名与源 L1976-1980 的 TERRITORY 三项、L1981-1997 的 17 个门面键逐字一致；
        另 5 个 C2 段内自有函数在原门面未导出，本模块按 §7.1.2「完整导出」给出，
        供 B1-D（buildInitialTerritory / validateTerritory / withInitialTerritory）
        与测试夹具（ownerTable / coerceRid / checkRegionArg / checkNationArg）使用） ── */
  return {
    /* 常量 4 项 */
    SEA_RID: SEA_RID,
    REGION_COUNT: REGION_COUNT,
    TERRITORY_RID_KEY_RE: TERRITORY_RID_KEY_RE,
    TERRITORY_FEATURE_FLAGS: TERRITORY_FEATURE_FLAGS,
    /* 22 个 C2 归属函数 */
    isRegionRid: isRegionRid,
    isSeaRid: isSeaRid,
    buildInitialTerritory: buildInitialTerritory,
    ownerTable: ownerTable,
    ownerOf: ownerOf,
    coerceRid: coerceRid,
    regionOwnerMap: regionOwnerMap,
    nationRegions: nationRegions,
    nationRegionCount: nationRegionCount,
    unownedRegions: unownedRegions,
    isExtinct: isExtinct,
    extinctNationIds: extinctNationIds,
    livingNationIds: livingNationIds,
    homeRidOf: homeRidOf,
    territoryLog: territoryLog,
    describeTerritory: describeTerritory,
    checkRegionArg: checkRegionArg,
    checkNationArg: checkNationArg,
    validateTerritory: validateTerritory,
    setRegionOwner: setRegionOwner,
    annexRegions: annexRegions,
    withInitialTerritory: withInitialTerritory
  };
});
