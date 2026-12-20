/* qx-save.js —— 群雄 · 存档版本迁移（C3）+ 序列化 / 存读档（C14）
   §7.1 批次 1 · 任务 B1-D 的唯一产物。staging 阶段，**不接入生产**。

   逐字搬自：qunxiong-main-ui.design/assets/qx-core.js（拆分全程只读，未改一字节）
     源文件 sha256 = f13f6440f68f2d30394ae3bd6dba4b2b83457eb683168b1f758cb6d638192d57
     源文件        = 108,965 B / 2,041 行 / 全 LF / 无 BOM
     C3  里程碑 2 · 存档版本迁移            = L541–L599
     C14 序列化 / 存档（manual/auto 槽位） = L1912–L1939
   段级校验算法（§7.1.4 未写，此处实测反推确认）：
     sha256( lines.slice(start-1, end).join("\r\n") + "\r\n" )
     C3  = b2ea31e639486a7d0c3fbbabad2909f7ca99066fc06f3394447636cd27cd463c
     C14 = 020912bad995d3b3d3d1a7c5c4f84769ac40a2e343f44c6daf64ebe6943cf5fa

   依赖注入：factory(P, U, T)   ← 契约见 docs/MODULE_SPLIT_PLAN_20260930.md §7.1.3
     P = qx-params.js     → VERSION, SAVE_VERSION_RE
     U = qx-util.js       → clone
     T = qx-territory.js  → buildInitialTerritory, validateTerritory, withInitialTerritory
   ⚠ SAVE_VERSION_RE / clone / buildInitialTerritory 三个名字**原门面 78 键未导出**，
     必须由 B1-A / B1-B 在各自模块里补上，否则本模块无法装载。

   本文件相对原 qx-core.js 的差异**仅限**（逐条已记入 qa/D/REPORT.md）：
     ① 外层标准 UMD loader（环境分支只在这里，工厂体两环境共用同一份）
     ② 工厂入口 7 行缺依赖 throw（R-6「缺依赖即整体失效」）
     ③ 6 行依赖别名绑定（VERSION/SAVE_VERSION_RE/clone/buildInitialTerritory/
        validateTerritory/withInitialTerritory ← P/U/T）
     ④ 末尾 return 导出对象（11 键，键名与原门面逐字一致）
   业务逻辑、数值、判定、错误文案：**零改动**。 */
(function (root, factory) {
  "use strict";
  /* R-1 环境分支只允许出现在这个 loader 里；R-2 Node 与 classic 共用同一份 factory */
  if (typeof module === "object" && module && module.exports) {
    /* R-4 Node：自己 require 同级依赖，不要求调用方按序 require，也不写 globalThis */
    module.exports = factory(
      require("./qx-params.js"),
      require("./qx-util.js"),
      require("./qx-territory.js")
    );
  } else {
    /* R-5 browser classic：按固定 script 顺序读前置全局（params → util → territory） */
    root.QXSAVE = factory(root.QXPARAMS, root.QXUTIL, root.QXTERR);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (P, U, T) {
  "use strict";
  /* R-6 缺依赖即整体失效：不允许半残加载（与 qx-ui.js 既有做法一致） */
  if (!P || !U || !T) throw new Error("[qx-save] 缺少依赖：需要 qx-params / qx-util / qx-territory");
  if (typeof P.VERSION !== "string") throw new Error("[qx-save] 依赖 P.VERSION 缺失（qx-params.js 未导出？）");
  if (!(P.SAVE_VERSION_RE instanceof RegExp)) throw new Error("[qx-save] 依赖 P.SAVE_VERSION_RE 缺失（qx-params.js 未导出？）");
  if (typeof U.clone !== "function") throw new Error("[qx-save] 依赖 U.clone 缺失（qx-util.js 未导出？）");
  if (typeof T.buildInitialTerritory !== "function") throw new Error("[qx-save] 依赖 T.buildInitialTerritory 缺失（qx-territory.js 未导出？）");
  if (typeof T.validateTerritory !== "function") throw new Error("[qx-save] 依赖 T.validateTerritory 缺失（qx-territory.js 未导出？）");
  if (typeof T.withInitialTerritory !== "function") throw new Error("[qx-save] 依赖 T.withInitialTerritory 缺失（qx-territory.js 未导出？）");

  /* ↓↓↓ 依赖别名：段外自由标识符 → 工厂形参。名字一一对应，语义零改动 ↓↓↓ */
  var VERSION = P.VERSION;
  var SAVE_VERSION_RE = P.SAVE_VERSION_RE;
  var clone = U.clone;
  var buildInitialTerritory = T.buildInitialTerritory;
  var validateTerritory = T.validateTerritory;
  var withInitialTerritory = T.withInitialTerritory;

  /* ══════════ 以下逐字搬自 qx-core.js L541–L599（段哈希 b2ea31e6…） ══════════ */

  /* ══════════════════════════════════════════════════════════════════
     里程碑 2 · 存档版本迁移
     ──────────────────────────────────────────────────────────────────
     契约：旧版 qx-core/1 存档**必须能读入**并补上初始归属（不是「不兼容」报错）；
     未知未来版本与损坏档一律拒绝读入，且读档路径绝不写回存储（不静默覆盖）。
     ══════════════════════════════════════════════════════════════════ */
  var SAVE_MIGRATIONS = {};
  /* v1 → v2：仅新增 state.territory（开局 32 块各归本国），其余字段零改动，
     因此读旧档后继续玩，结算/AI/朝议/政策结果与旧版逐位一致。 */
  SAVE_MIGRATIONS["qx-core/1"] = function (s) {
    if (s.territory) {
      var chk = validateTerritory(s);
      if (!chk.ok) throw new Error("存档已带 territory 但结构损坏，拒绝静默修补：" + chk.errors.join("；"));
    } else {
      s.territory = buildInitialTerritory();
    }
    s.version = VERSION;
    return s;
  };
  var KNOWN_SAVE_VERSIONS = ["qx-core/1", "qx-core/2"];

  function versionRank(v) {
    var m = SAVE_VERSION_RE.exec(v == null ? "" : String(v));
    return m ? parseInt(m[1], 10) : null;
  }
  function compareVersion(a, b) {
    var ra = versionRank(a), rb = versionRank(b);
    if (ra == null && rb == null) return 0;
    if (ra == null) return -1;
    if (rb == null) return 1;
    return ra < rb ? -1 : (ra > rb ? 1 : 0);
  }
  function migrateState(raw) {
    /* 就地迁移一个已解析的 state 对象；不合法时抛错（绝不静默改写） */
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("存档 state 不是对象");
    if (!SAVE_VERSION_RE.test(String(raw.version == null ? "" : raw.version)))
      throw new Error("存档缺少合法版本标记（" + JSON.stringify(raw.version) + "）");
    if (raw.version === VERSION) return raw;
    if (SAVE_MIGRATIONS[raw.version]) return SAVE_MIGRATIONS[raw.version](raw);
    if (compareVersion(raw.version, VERSION) > 0)
      throw new Error("存档版本较新（" + raw.version + " > " + VERSION + "），拒绝静默覆盖");
    throw new Error("存档版本不兼容：" + raw.version);
  }
  function deserialize(str) {
    var o;
    try { o = JSON.parse(str); }
    catch (e) { throw new Error("存档不是合法 JSON（损坏）：" + (e && e.message ? e.message : e)); }
    if (!o || o.app !== "qunxiong" || !o.state) throw new Error("非法存档");
    var s = migrateState(o.state);
    if (s.version !== VERSION) throw new Error("迁移后版本仍不正确：" + s.version);
    var chk = validateTerritory(s);
    if (!chk.ok) throw new Error("存档领土归属校验失败（已拒绝读入，未写回存储）：" + chk.errors.join("；"));
    return clone(s);
  }
  /* 显式迁移入口（不写盘）：给测试与将来的「升级后重写存档」用 */
  function migrateSaveString(str) {
    var s = deserialize(str);
    return { ok: true, state: s, from: (function () { try { return JSON.parse(str).state.version; } catch (e) { return null; } })(), to: VERSION };
  }

  /* ══════════ 以下逐字搬自 qx-core.js L1912–L1939（段哈希 020912ba…） ══════════ */

  /* ══════════ 序列化 / 存档（localStorage 首版，槽位 manual/auto） ══════════
     读档链路：deserialize → migrateState（旧版补齐 / 未来版拒绝）→ validateTerritory → clone。
     **loadFrom 与 deserialize 都是纯读**：读失败不写回任何存储（不静默覆盖坏档/未来档）。 */
  var SAVE_KEYS = { manual: "qx-save-manual", auto: "qx-save-auto" };
  function serialize(state) {
    var st = state;
    /* 防御：内存里手工拼的旧状态也能存出可读档。
       仅在确实需要补齐/迁移时才 clone（正常路径零额外开销）；
       已有 territory 的状态一律不动（不静默修补存档）。 */
    if (st && !st.territory) st = withInitialTerritory(st);
    else if (st && st.version !== VERSION && versionRank(st.version) != null) st = migrateState(clone(st));
    return JSON.stringify({ app: "qunxiong", version: VERSION, savedAt: Date.now(), state: st });
  }
  function saveTo(storage, state, slot) {
    var key = SAVE_KEYS[slot] || slot;
    storage.setItem(key, serialize(state));
    return key;
  }
  function loadFrom(storage, slot) {
    var key = SAVE_KEYS[slot] || slot;
    var v = storage.getItem(key);
    if (!v) return null;
    return deserialize(v);
  }
  function hasSave(storage, slot) {
    try { return !!storage.getItem(SAVE_KEYS[slot] || slot); } catch (e) { return false; }
  }


  /* 导出：11 键，键名与原门面 C16 装配逐字一致（§7.1.1 第 1 条：不持有状态副本） */
  return {
    /* 里程碑 2 · 存档版本迁移（原门面 L1998–2003） */
    KNOWN_SAVE_VERSIONS: KNOWN_SAVE_VERSIONS,
    versionRank: versionRank,
    compareVersion: compareVersion,
    migrateState: migrateState,
    migrateSaveString: migrateSaveString,
    /* 序列化 / 存档（原门面 L1974、L2033–2037） */
    SAVE_KEYS: SAVE_KEYS,
    serialize: serialize,
    saveTo: saveTo,
    loadFrom: loadFrom,
    hasSave: hasSave,
    /* deserialize 由 C3 定义、C14 调用；与迁移入口同组导出（原门面 L2034） */
    deserialize: deserialize
  };
});
