/* 群雄 · qx-economy.js：逐字抽取自 qx-settle.js；业务源 SHA256 ea31035321d9ab48133c3ae70b1ef73085d9032057ed3adb62b88e4b61e983d2。
 * 单向依赖注入，工厂只读形参；经典脚本与 CommonJS 共用工厂。 */
(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module && module.exports) {
    module.exports = factory(require("./qx-params.js"), require("./qx-util.js"));
  } else {
    root.QXECONOMY = factory(root.QXPARAMS, root.QXUTIL);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (P, U) {
  "use strict";
  if (!P || !P.PARAMS || !U || typeof U.round1 !== "function") throw new Error("[qx-economy] 缺少依赖或函数");
  var PARAMS = P.PARAMS, round1 = U.round1;

  function computeEconomy(a) {
    var P = PARAMS;
    var mods = a.mods || { silverMul: 1, grainMul: 1, silverAdd: 0, upkeepSilverExtra: 0 };
    var silverIncomeBase = P.income.silverFlat + a.popWan * P.income.silverPerPop;
    var silverIncome = round1(silverIncomeBase * (mods.silverMul || 1) + (mods.silverAdd || 0));
    var grainBase = P.income.grainFlat + a.popWan * P.income.grainPerPop;
    var grainIncome = round1(grainBase * P.seasonGrainMul[a.seasonIdx] * (mods.grainMul || 1) + (mods.grainAdd || 0));
    var silverUpkeep = round1(a.troops * P.upkeep.silverPerTroop + a.popWan * P.upkeep.silverPerPop + (mods.upkeepSilverExtra || 0));
    var grainUpkeep = round1(a.troops * P.upkeep.grainPerTroop + a.popWan * P.upkeep.grainPerPop);
    return {
      silverIncome: silverIncome, silverUpkeep: silverUpkeep,
      grainIncome: grainIncome, grainUpkeep: grainUpkeep,
      silverNet: round1(silverIncome - silverUpkeep),
      grainNet: round1(grainIncome - grainUpkeep),
      seasonGrainMul: P.seasonGrainMul[a.seasonIdx]
    };
  }


  return { computeEconomy: computeEconomy };
});
