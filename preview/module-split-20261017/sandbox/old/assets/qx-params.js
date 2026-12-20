/* qx-params.js —— 逐字拆自 qx-core.js L17-258（源文件 sha256 f13f6440f68f2d30394ae3bd6dba4b2b83457eb683168b1f758cb6d638192d57）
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
    root.QXPARAMS = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  /* 存档版本。qx-core/1 → qx-core/2 的唯一语义变化：新增 state.territory（领土归属）。
     结算 / AI / 朝议 / 政策 / 关系 / 经济数值一律未变，读旧档后继续玩结果与旧版一致。 */
  var VERSION = "qx-core/2";
  var SAVE_VERSION_RE = /^qx-core\/(\d+)$/;
  var SEASONS = ["春", "夏", "秋", "冬"];
  var RES_KEYS = ["silver", "grain", "troops", "prestige"];
  var RES_NAME = { silver: "银两", grain: "粮仓", troops: "兵力", prestige: "名望" };
  var RES_UNIT = { silver: "万两", grain: "万石", troops: "万", prestige: "" };

  /* ══════════════════════════════════════════════════════════
     演示参数（演示数值，尚未定稿 — DEMO NUMBERS, NOT FINAL）
     ══════════════════════════════════════════════════════════ */
  var PARAMS = {
    NOTE: "演示数值，尚未定稿（demo parameters, not final rules）",
    seed: 20260926,

    /* 行动力：每季 2—3 点规模（现行决定），本切片取 3；耗尽只限制本季主动行动 */
    apPerSeason: 3,

    /* 秦开局四资源 */
    start: { silver: 480, grain: 400, troops: 24, prestige: 60 },

    /* 秦演示分郡（仅文字展示，地图上不绘制任何郡界） */
    commanderies: [
      { name: "内史", pop: 96 },
      { name: "雍", pop: 84 },
      { name: "栎阳", pop: 78 },
      { name: "陇西", pop: 72 },
      { name: "北地", pop: 66 },
      { name: "上郡", pop: 84 }
    ],
    commanderyNote: "演示分郡数据（尚未定稿），仅文字展示；当前地图无郡界，不绘制假边界。",

    /* 季节粮产倍率：春夏正常、秋高、冬低（不做只有秋季收粮） */
    seasonGrainMul: [1.0, 1.0, 1.5, 0.6],

    /* 收入公式：基数 + 人口影响 + 政策影响（外国关系不直接进钱粮公式） */
    income: { silverFlat: 6, silverPerPop: 0.115, grainFlat: 10, grainPerPop: 0.155 },

    /* 常备军与官府每季消耗 */
    upkeep: { silverPerTroop: 1.05, silverPerPop: 0.032, grainPerTroop: 1.55, grainPerPop: 0.045 },

    /* 关系对收入的微调（仅演示量级）：外国关系不直接进钱粮
       （规则见 docs/GAMEPLAY_DECISIONS.md：关系只影响相关事务；
       钱粮只来自明确相关行动/政策，如通商使团一次性入账、赈济人口、豪绅粮产） */
    nobleGrainPerPoint: 0.002,      /* 地方豪绅关系（按郡人口加权）相对 50 → 粮产倍率 */

    /* 主动行动（每季至少三种；AP/银粮成本与效果见下） */
    actions: {
      recruit: { name: "募兵", ap: 1, silver: 8, grain: 6, troops: 3,
        desc: "自郡县募勇入伍，扩充常备军。常备军此后每季多耗钱粮。",
        rel: { noble: -1 }, relNote: "地方豪绅 −1（征发扰民）" },
      relief: { name: "赈济", ap: 1, grain: 15, prestige: 3, pop: 1, cmd: "内史",
        desc: "开仓赈济关中饥户，流民归业、民望上升。",
        rel: { noble: 4 }, relNote: "地方豪绅 +4" },
      envoy: { name: "派使者", ap: 1, silver: 6, needsTarget: true,
        desc: "遣使通好一国：改善关系，并获得该国「使者」级情报（估计值）。",
        rel: { foreign: 8 }, intel: 1 },
      scout: { name: "派探报", ap: 1, silver: 5, needsTarget: true,
        desc: "遣细作赴一国：获得「探报」级情报；有二成可能被察觉而伤和好。",
        rel: { foreign: -3 }, intel: 2 },
      trade: { name: "通商使团", ap: 1, silver: 5,
        desc: "遣商队远行通商，下季银两岁入 +8（一次性）。",
        nextSilver: 8, rel: { noble: 2 }, relNote: "地方豪绅 +2" }
    },

    /* 政策（首版切片：3 项演示政策，非完整政策树） */
    policies: [
      { id: "gengzhan", name: "奖励耕战", costSilver: 30,
        desc: "力农积粟、以战授爵，充实关中府仓。",
        effects: { grainMul: 1.10 },
        effectText: "粮产 +10%",
        voices: [
          { off: "卫鞅", stance: 1, reason: "耕战乃富强之本，宜速行。" },
          { off: "景监", stance: 1, reason: "内史仓廪实，则可图东出。" },
          { off: "杜挚", stance: -1, reason: "骤变旧制，恐扰农时。" },
          { off: "甘龙", stance: -1, reason: "法度宜守常，不宜频更。" }
        ] },
      { id: "jungong", name: "军功爵", costSilver: 20,
        desc: "首级授爵、临阵募勇，使募兵事半功倍。",
        effects: { recruitSilverMul: 0.70, recruitGrainMul: 0.80 },
        effectText: "募兵耗银 −30%、耗粮 −20%",
        voices: [
          { off: "卫鞅", stance: 1, reason: "赏罚分明，则士卒用命。" },
          { off: "嬴虔", stance: 1, reason: "军中以功授爵，末将附议。" },
          { off: "公孙贾", stance: -1, reason: "爵赏太滥，贵人将不安。" },
          { off: "杜挚", stance: -1, reason: "宗室之禄恐被削夺。" }
        ] },
      { id: "pingzhun", name: "平准关市", costSilver: 25,
        desc: "官府平准物价、榷关市之利，充实府库。",
        effects: { silverMul: 1.12 },
        effectText: "银两岁入 +12%",
        voices: [
          { off: "景监", stance: 1, reason: "关市之利归于公室，可省田赋。" },
          { off: "卫鞅", stance: 1, reason: "通货积财，与耕战相济。" },
          { off: "杜挚", stance: -1, reason: "与民争利，非长久之道。" },
          { off: "甘龙", stance: 0, reason: "且试一季，再议去留。" }
        ] }
    ],
    policyOpposeDiscount: 0.25,   /* 反对比例 → 效果打折扣 */
    policyOpposeUpkeep: 4,        /* 有反对时新增银两用度上限（成本上升） */

    /* 官员（首版切片：6 席示例；64 席为讨论基准、名单未定稿） */
    officials: [
      { name: "卫鞅", title: "左庶长（客卿）", lean: "变法", rel: 70 },
      { name: "景监", title: "内史", lean: "变法", rel: 65 },
      { name: "嬴虔", title: "左庶长（宗室）", lean: "军功", rel: 60 },
      { name: "公孙贾", title: "太子师", lean: "旧贵", rel: 55 },
      { name: "甘龙", title: "太傅（元老）", lean: "守常", rel: 45 },
      { name: "杜挚", title: "上大夫（旧贵族）", lean: "守常", rel: 40 }
    ],
    officialNote: "首版切片：6 席示例，非 64 席定稿；官名借自后世，仅作游戏演绎。",

    /* 事件/朝议池（季末结算生成新朝议，进入下一季开头） */
    events: [
      { id: "refugees", title: "边民来附", text: "陇西边民千余来附，言胡骑掠其牲畜，请求入塞为民。",
        options: [
          { id: "a", label: "开仓纳之", desc: "粮 −10 · 人口 +3 · 名望 +2 · 豪绅 +2",
            eff: { grain: -10, prestige: 2, pop: 3, cmd: "陇西", noble: 2, reason: "纳边民入塞" } },
          { id: "b", label: "择隘收编", desc: "银 −6 · 兵力 +1 · 豪绅 −2",
            eff: { silver: -6, troops: 1, noble: -2, reason: "边民收编为卒" } },
          { id: "c", label: "闭关拒之", desc: "名望 −3 · 豪绅 −3",
            eff: { prestige: -3, noble: -3, reason: "闭关拒纳边民" } }
        ] },
      { id: "shortfall", title: "邑中歉收", text: "关东数邑上报歉收，粮价腾贵，豪绅请减赋以安民心。",
        options: [
          { id: "a", label: "开仓赈济", desc: "粮 −14 · 名望 +2 · 豪绅 +3",
            eff: { grain: -14, prestige: 2, noble: 3, reason: "赈济歉收诸邑" } },
          { id: "b", label: "如常征赋", desc: "银 +10 · 豪绅 −5 · 名望 −2",
            eff: { silver: 10, noble: -5, prestige: -2, reason: "歉岁仍征赋" } },
          { id: "c", label: "缓征半数", desc: "银 +4 · 豪绅 +1",
            eff: { silver: 4, noble: 1, reason: "歉岁缓征" } }
        ] },
      { id: "qienvoy", title: "齐使来聘", text: "齐遣使者至咸阳，请通聘问之礼。",
        options: [
          { id: "a", label: "厚礼相待", desc: "银 −8 · 与齐关系 +10 · 名望 +3",
            eff: { silver: -8, rel: { "齐": 10 }, prestige: 3, reason: "厚待齐使" } },
          { id: "b", label: "常礼相待", desc: "银 −3 · 与齐关系 +5",
            eff: { silver: -3, rel: { "齐": 5 }, reason: "常礼待齐使" } },
          { id: "c", label: "简慢待之", desc: "与齐关系 −6 · 名望 −1",
            eff: { rel: { "齐": -6 }, prestige: -1, reason: "简慢齐使" } }
        ] },
      { id: "flood", title: "河决民害", text: "河水决于东郡，流民西徙，请发帑治河。",
        options: [
          { id: "a", label: "发帑治河", desc: "银 −12 · 粮 −6 · 人口 +1 · 名望 +2",
            eff: { silver: -12, grain: -6, pop: 1, cmd: "上郡", prestige: 2, reason: "治河安民" } },
          { id: "b", label: "就食邻郡", desc: "粮 −8 · 豪绅 −3",
            eff: { grain: -8, noble: -3, reason: "流民就食邻郡" } },
          { id: "c", label: "不治", desc: "人口 −3 · 名望 −2",
            eff: { pop: -3, cmd: "内史", prestige: -2, reason: "河决不治" } }
        ] },
      { id: "veterans", title: "老卒请赏", text: "戍边老卒三百诣阙，请以历年战功授爵。",
        options: [
          { id: "a", label: "发银酬之", desc: "银 −6 · 名望 +2 · 兵力 +1",
            eff: { silver: -6, prestige: 2, troops: 1, reason: "酬老卒战功" } },
          { id: "b", label: "以爵酬之", desc: "名望 +1 · 豪绅 −2",
            eff: { prestige: 1, noble: -2, reason: "以爵酬老卒" } },
          { id: "c", label: "不许", desc: "名望 −3",
            eff: { prestige: -3, reason: "拒老卒之请" } }
        ] },
      { id: "council", title: "常朝议政", text: "群臣奏事，请裁决本季要务。",
        options: [
          { id: "a", label: "照常办事", desc: "无变化",
            eff: { reason: "照常办事" } },
          { id: "b", label: "询问民瘼", desc: "名望 +1 · 豪绅 +1",
            eff: { prestige: 1, noble: 1, reason: "遣使询问民瘼" } }
        ] }
    ],

    /* 边境冲突演示（无可靠邻接/领土数据，仅抽象持续事件，不涉地图疆界） */
    conflicts: [
      { id: "qin-xirong", name: "秦·西戎 陇右对峙", sides: ["秦", "西戎"], active: true, intensity: 2 },
      { id: "qin-xiongnu", name: "秦·匈奴 北地边患", sides: ["秦", "匈奴"], active: true, intensity: 1 },
      { id: "chu-wu", name: "楚·吴 淮上摩擦", sides: ["楚", "吴"], active: true, intensity: 1 },
      { id: "yan-donghu", name: "燕·东胡 边衅", sides: ["燕", "东胡"], active: false, intensity: 1 }
    ],
    conflictTroopLoss: 1.2,   /* 每强度每季每方折兵（万） */
    conflictSilverLoss: 3,    /* 每强度每季每方耗银（万两） */

    /* 领土归属骨架（第一里程碑：只补状态与纯函数，本轮不发动真实战争、不画郡县）
       · nation id = nations[].id（稳定标识，与地图无关）；map rid 只是**显示索引**
       · rid 0 = 海域，任何国家都不可拥有
       · 开局 rid i (1..32) 归 NATION_SEED[i-1]（初始 32 块各归本国）
       · maxRegionsPerNation = 0 表示**不限**：状态不得把「一个国家永远只有一块」写死 */
    territory: {
      seaRid: 0,
      regionCount: 32,
      initialOwnerByHome: true,
      maxRegionsPerNation: 0,
      allowExtinction: true,
      note: "territory.owner 是归属的唯一真相源（rid → nation id）；nations[].rid 只是该国本土的显示索引，不再隐含「该国只拥有这一块」。当前 32 块 rid = 现有地图色块，无郡县精度、无邻接数据，故不做连续性/飞地判定，只做结构查询。"
    },

    /* 中立邦（可防御而不主动开战；名单尚待讨论，此为演示子集） */
    neutral: ["琉球", "狮子国", "日本", "占城", "扶余", "夜郎", "百漢", "桂"],

    /* 情报层级：0 风闻 / 1 使者 / 2 探报（只给粗粒度区间/分类，不泄露内部精确状态）。
       intelSteps = 使者/探报 的兵力·人口区间档宽（万人）：使者粗、探报细，均非精确值 */
    intelSteps: { 1: { troops: 10, pop: 20 }, 2: { troops: 5, pop: 10 } },

    /* 秦与他国开局关系（演示） */
    startForeign: { "西戎": -20, "匈奴": -15, "楚": -5, "晋": 0, "齐": 5, "燕": 5, "蜀": 5, "巴": 0 }
  };

  /* 32 国种子表：顺序 == MASK_NAMES[1..32]（rid = 下标+1），不可改序。
     pop 单位「万」；kind 仅为分类标签。 */
  var NATION_SEED = [
    { name: "北狄", kind: "tribe", men: 9, pop: 72 },
    { name: "月氏", kind: "tribe", men: 7, pop: 56 },
    { name: "大夏", kind: "tribe", men: 5, pop: 40 },
    { name: "西戎", kind: "tribe", men: 10, pop: 80 },
    { name: "匈奴", kind: "tribe", men: 22, pop: 176 },
    { name: "东胡", kind: "tribe", men: 8, pop: 64 },
    { name: "扶余", kind: "tribe", men: 5, pop: 40 },
    { name: "燕", kind: "prov", men: 11, pop: 280 },
    { name: "齐", kind: "prov", men: 16, pop: 640 },
    { name: "鲁", kind: "prov", men: 6, pop: 200 },
    { name: "宋", kind: "prov", men: 5, pop: 180 },
    { name: "吴", kind: "prov", men: 12, pop: 360 },
    { name: "越", kind: "prov", men: 10, pop: 300 },
    { name: "日本", kind: "tribe", men: 7, pop: 56 },
    { name: "晋", kind: "prov", men: 18, pop: 520 },
    { name: "曹", kind: "prov", men: 3, pop: 90 },
    { name: "秦", kind: "prov", men: 17, pop: 480 },
    { name: "周", kind: "prov", men: 3, pop: 60 },
    { name: "郑", kind: "prov", men: 4, pop: 150 },
    { name: "楚", kind: "prov", men: 20, pop: 720 },
    { name: "吐蕃", kind: "tribe", men: 6, pop: 48 },
    { name: "天竺", kind: "tribe", men: 12, pop: 96 },
    { name: "蜀", kind: "prov", men: 9, pop: 400 },
    { name: "巴", kind: "prov", men: 5, pop: 160 },
    { name: "夜郎", kind: "tribe", men: 6, pop: 48 },
    { name: "百漢", kind: "tribe", men: 8, pop: 64 },
    { name: "桂", kind: "tribe", men: 5, pop: 40 },
    { name: "占城", kind: "tribe", men: 6, pop: 48 },
    { name: "狮子国", kind: "tribe", men: 5, pop: 40 },
    { name: "南越", kind: "tribe", men: 9, pop: 72 },
    { name: "闽", kind: "tribe", men: 6, pop: 140 },
    { name: "琉球", kind: "tribe", men: 3, pop: 24 }
  ];
  var PLAYER_RID = 17;               /* 秦 = rid 17 = NATION_SEED[16] */
  var PLAYER_INDEX = PLAYER_RID - 1;

  return {
    VERSION: VERSION,
    SAVE_VERSION_RE: SAVE_VERSION_RE,
    SEASONS: SEASONS,
    RES_KEYS: RES_KEYS,
    RES_NAME: RES_NAME,
    RES_UNIT: RES_UNIT,
    PARAMS: PARAMS,
    NATION_SEED: NATION_SEED,
    PLAYER_RID: PLAYER_RID,
    PLAYER_INDEX: PLAYER_INDEX
  };
});
