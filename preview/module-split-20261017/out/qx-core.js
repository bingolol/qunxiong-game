/* ════════════════════════════════════════════════════════════════
   《群雄》玩法核心 · 装配门面 qx-core-facade.js（**B1-E staging 临时门面**）
   —— 由 assets/qx-core.js 的 C16 段（源 L1961–L2041，sha256 cb2ebfda7b9c9beb796750dc68920c9988c8718f18c94d199dbfdf45f3dbe2c1）
      改写为**纯装配转发**：不再自带任何业务实现，71 个键逐名同序转发给七个模块。
 *    —— 2026-10-17 新增第 7 个依赖 qx-turnflow.js（QXTURN）：进行逻辑 5 键的转发来源由
 *       QXSETTLE 改为 QXTURN，**键集与键序不变，仍 71 键**（E-5 保持）。
   —— 源文件 sha256 f13f6440f68f2d30394ae3bd6dba4b2b83457eb683168b1f758cb6d638192d57。
   —— 键集口径（§7.1.10 ①-4/⑤ 与 E-5）：
        源 C16 顶层键实测 **71** 个（**不是**文档写的 78）。本门面键集与之逐名同序，
        **不新增任何公开键** —— 尤其**不**为 E6 增开 clone/has/round1/nextRand 等 util 键。
        SAVE_VERSION_RE 与 PLAYER_INDEX 源门面本就未导出，本门面同样不导出。
   —— E-4：本文件里的 assemble() 就是将来生产门面的装配代码，**同一份**；
        staging 与生产的唯一差异由下面的 loader 分支承担（是否 require 六个模块）。
   —— R-6 门面侧：缺任一模块即 console.error 并**返回 null**，loader 随之**不挂 QX**，
        不允许半残加载（与 qx-ui.js:11 既有做法一致）。
   ⚠ 本文件是 staging 临时门面，**尚未接入生产**。生产接入（复制到 assets/core/、
      在 pages/game-shell.html 加 6 行 <script>）需 Codex 按 §7.1.10 E-3 单独放行。
   ════════════════════════════════════════════════════════════════ */
(function (root, factory) {
  "use strict";
  /* R-1：环境分支只出现在这个 loader 里；R-2：两环境共用同一份 factory（= assemble） */
  var api;
  if (typeof module === "object" && module && module.exports) {
    /* R-4 Node：自己 require 六个同级模块，不要求调用方按序 require，也不写 globalThis */
    api = factory(
      require("./qx-params.js"),
      require("./qx-util.js"),
      require("./qx-territory.js"),
      require("./qx-events.js"),
      require("./qx-save.js"),
      require("./qx-settle.js"),
      require("./qx-turnflow.js")
    );
    module.exports = api;
  } else {
    /* R-5 浏览器经典脚本：按固定顺序读前置全局
       qx-params → qx-util → qx-territory → qx-events → qx-save → qx-settle → qx-core */
    api = factory(root.QXPARAMS, root.QXUTIL, root.QXTERR, root.QXEVT, root.QXSAVE, root.QXSETTLE, root.QXTURN);
    /* R-6：依赖不全时**不挂 QX**（宁可不加载，也不留半残门面） */
    if (api) root.QX = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (P, U, T, E, V, S, F) {
  "use strict";
  /* R-6 门面侧：缺任一模块即 console.error 并返回 null，让 loader 不挂 QX */
  var missing = [];
  if (!P) missing.push("qx-params.js");
  if (!U) missing.push("qx-util.js");
  if (!T) missing.push("qx-territory.js");
  if (!E) missing.push("qx-events.js");
  if (!V) missing.push("qx-save.js");
  if (!S) missing.push("qx-settle.js");
  if (!F) missing.push("qx-turnflow.js");
  if (missing.length) {
    console.error("[qx-core] 缺少依赖模块，已拒绝挂载 QX: " + missing.join(", "));
    return null;
  }

  /* 每个键都转发到唯一来源模块；PARAMS 等按**同一引用**转发（E6：不做拷贝包装） */
  return {
    /* ── C1 params（QXPARAMS） ── */
    VERSION: P.VERSION,
    PARAMS: P.PARAMS,
    SEASONS: P.SEASONS,
    RES_KEYS: P.RES_KEYS,
    RES_NAME: P.RES_NAME,
    RES_UNIT: P.RES_UNIT,
    NATION_SEED: P.NATION_SEED,
    PLAYER_RID: P.PLAYER_RID,
    /* ── AI（QXSETTLE；AI_ACTIONS 源 L906-917） ── */
    AI_ACTIONS: S.AI_ACTIONS,
    aiChoose: S.aiChoose,
    aiAffordable: S.aiAffordable,
    applyAiAction: S.applyAiAction,
    /* ── C14 序列化 / 存读档（QXSAVE） ── */
    SAVE_KEYS: V.SAVE_KEYS,
    /* ── C2 领土归属（QXTERR）；TERRITORY 是源 L1976-1980 的三字段聚合对象 ── */
    TERRITORY: {
      SEA_RID: T.SEA_RID,
      REGION_COUNT: T.REGION_COUNT,
      FEATURE_FLAGS: T.TERRITORY_FEATURE_FLAGS
    },
    isRegionRid: T.isRegionRid,
    isSeaRid: T.isSeaRid,
    ownerOf: T.ownerOf,
    regionOwnerMap: T.regionOwnerMap,
    nationRegions: T.nationRegions,
    nationRegionCount: T.nationRegionCount,
    unownedRegions: T.unownedRegions,
    isExtinct: T.isExtinct,
    extinctNationIds: T.extinctNationIds,
    livingNationIds: T.livingNationIds,
    homeRidOf: T.homeRidOf,
    territoryLog: T.territoryLog,
    describeTerritory: T.describeTerritory,
    validateTerritory: T.validateTerritory,
    setRegionOwner: T.setRegionOwner,
    annexRegions: T.annexRegions,
    withInitialTerritory: T.withInitialTerritory,
    /* ── C3 存档迁移（QXSAVE） ── */
    KNOWN_SAVE_VERSIONS: V.KNOWN_SAVE_VERSIONS,
    versionRank: V.versionRank,
    compareVersion: V.compareVersion,
    migrateState: V.migrateState,
    migrateSaveString: V.migrateSaveString,
    /* ── C4 事件契约（QXEVT）；eventContract 由 QXEVT 唯一产出（§7.1.10 ①-3） ── */
    eventContract: E.eventContract,
    normalizeEventDef: E.normalizeEventDef,
    validateEventDef: E.validateEventDef,
    validateEventDefs: E.validateEventDefs,
    optionToRuntimeEff: E.optionToRuntimeEff,
    eventToRuntime: E.eventToRuntime,
    /* ── C6–C13 + C15（QXSETTLE） ── */
    newGame: S.newGame,
    qin: S.qin,
    totalPop: S.totalPop,
    nobleAvg: S.nobleAvg,
    foreignAvg: S.foreignAvg,
    estimate: S.estimate,
    previewAction: S.previewAction,
    queueAction: S.queueAction,
    pendingDeliberations: S.pendingDeliberations,
    resolveDeliberation: S.resolveDeliberation,
    canSettle: S.canSettle,
    checkGameOver: S.checkGameOver,
    proposePolicy: S.proposePolicy,
    enactPolicy: S.enactPolicy,
    deferPolicy: S.deferPolicy,
    discussionOf: S.discussionOf,
    policyMods: S.policyMods,
    computeEconomy: S.computeEconomy,
    playerEconomy: S.playerEconomy,
    previewEconomy: F.previewEconomy,
    settleTurn: F.settleTurn,
    enterNextSeason: F.enterNextSeason,
    /* ── C14 序列化（QXSAVE） ── */
    serialize: V.serialize,
    deserialize: V.deserialize,
    saveTo: V.saveTo,
    loadFrom: V.loadFrom,
    hasSave: V.hasSave,
    /* ── C15 便捷流程（QXSETTLE） ── */
    flow: F.flow,
    yearLabel: F.yearLabel
  };
});
