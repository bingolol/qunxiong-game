/* qx-util.js —— 逐字拆自 qx-core.js L919-936（源文件 sha256 f13f6440f68f2d30394ae3bd6dba4b2b83457eb683168b1f758cb6d638192d57）
   依赖注入签名：factory()  ← 无依赖（零依赖叶子模块，§7.1.3 依赖图的第一层）
   加载契约：docs/MODULE_SPLIT_PLAN_20260930.md §7.1.3（标准 UMD，环境分支只在最外层 loader）
   —— 工厂体不取任何外部依赖，故 §7.1.3 R-6 的「缺依赖即整体失效」守卫在本段**无对象可守卫**。
   —— 段内代码逐字节原样搬运；与源的唯一差异是本 loader 与末尾 return 的键名清单。
   ⚠ 全部数值均为「演示数值，尚未定稿」（docs/DEMO_PARAMS.md），搬运**未改任何数值**。 */
(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module && module.exports) {
    /* Node：module.exports = factory()（本段无依赖，故无 require）；不写 globalThis */
    module.exports = factory();
  } else {
    /* 浏览器经典脚本：按固定 script 顺序读前置全局（本段无前置依赖） */
    root.QXUTIL = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  /* ══════════ 基础工具 ══════════ */
  function clone(x) { return x == null ? x : JSON.parse(JSON.stringify(x)); }
  function has(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
  function round1(x) { return Math.round(x * 10) / 10; }
  function clamp(x, lo, hi) { return x < lo ? lo : (x > hi ? hi : x); }
  function max0(x) { return x < 0 ? 0 : x; }

  /* 确定性伪随机：状态即种子，同一 rngState 序列必得同一结果 */
  function nextRand(seed) {
    seed = (seed + 0x6D2B79F5) | 0;
    var t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    var v = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return { seed: seed, v: v };
  }
  function pick(arr, rnd) { return arr[Math.floor(rnd * arr.length) % arr.length]; }


  return {
    clone: clone,
    has: has,
    round1: round1,
    clamp: clamp,
    max0: max0,
    nextRand: nextRand,
    pick: pick
  };
});
