/* 群雄 · 数据层：固定版图、势力、NPC、事件、百家、爵位 */
"use strict";

const DATA = {
  factions: {
    qi: {
      id: "qi", name: "齐", lord: "田承祚", capital: "临淄",
      player: true, color: "oklch(0.55 0.12 55)",
      // 田氏代齐 —— 以下克上篡位而来；鱼盐之利、稷下学宫
      intel: null,
      trait: "富庶", traitDesc: "鱼盐之利、稷下学宫，富甲天下而四邻垂涎",
    },
    qin: {
      id: "qin", name: "秦", lord: "嬴稷", capital: "咸阳",
      color: "oklch(0.48 0.07 145)",
      // 耕战立国、军功爵彻底 —— 高产高兵，名望偏低
      intel: { grain: "充足", troops: "殷实", gov: "充足" },
      trait: "耕战", traitDesc: "耕战立国，军功爵激励，兵精粮足而轻虚名",
    },
    chu: {
      id: "chu", name: "楚", lord: "芈横", capital: "郢",
      color: "oklch(0.48 0.09 25)",
      // 地大物博、封君林立、制度松散 —— 粮多但治理松
      intel: { grain: "殷实", troops: "充足", gov: "捉襟见肘" },
      trait: "地大", traitDesc: "地大物博，封君林立，国力散而不聚",
    },
    yan: {
      id: "yan", name: "燕", lord: "姬职", capital: "蓟",
      color: "oklch(0.50 0.07 255)",
      // 偏安北境、筑城拒胡 —— 中平偏稳
      intel: { grain: "尚可", troops: "充足", gov: "尚可" },
      trait: "偏安", traitDesc: "偏安北境，筑城拒胡，隐忍待时",
    },
    zhao: {
      id: "zhao", name: "赵", lord: "赵雍", capital: "邯郸",
      color: "oklch(0.50 0.08 305)",
      // 胡服骑射 —— 兵强，粮一般
      intel: { grain: "尚可", troops: "殷实", gov: "充足" },
      trait: "骑射", traitDesc: "胡服骑射，骑军精锐，南抗强秦北击胡",
    },
    wei: {
      id: "wei", name: "魏", lord: "魏遫", capital: "大梁",
      color: "oklch(0.52 0.07 320)",
      // 四战之地，变法最早却早衰 —— 先行者陷阱
      intel: { grain: "捉襟见肘", troops: "尚可", gov: "捉襟见肘" },
      trait: "四战", traitDesc: "四战之地，变法虽早却四面受敌",
    },
    han: {
      id: "han", name: "韩", lord: "韩仓", capital: "新郑",
      color: "oklch(0.52 0.08 95)",
      // 地狭兵弱，术治（申不害）—— 最弱，靠权谋
      intel: { grain: "捉襟见肘", troops: "尚可", gov: "空虚" },
      trait: "术治", traitDesc: "地狭兵弱，申不害术治，以权谋存身",
    },
    zheng: {
      id: "zheng", name: "郑", lord: "伯彘", capital: "新郑",
      color: "oklch(0.58 0.07 110)",
      intel: { grain: "尚可", troops: "空虚", gov: "捉襟见肘" },
    },
    song: {
      id: "song", name: "宋", lord: "子偃", capital: "彭城",
      color: "oklch(0.58 0.10 45)",
      intel: { grain: "充足", troops: "空虚", gov: "捉襟见肘" },
    },
    lu: {
      id: "lu", name: "鲁", lord: "姬贾", capital: "曲阜",
      color: "oklch(0.55 0.07 350)",
      intel: { grain: "尚可", troops: "空虚", gov: "尚可" },
    },
    weiguo: {
      id: "weiguo", name: "卫", lord: "姬辄", capital: "濮阳",
      color: "oklch(0.55 0.07 155)",
      intel: { grain: "尚可", troops: "空虚", gov: "空虚" },
    },
    ju: {
      id: "ju", name: "莒", lord: "莒厉公", capital: "莒",
      color: "oklch(0.52 0.08 290)",
      intel: { grain: "尚可", troops: "空虚", gov: "捉襟见肘" },
    },
    lai: {
      id: "lai", name: "莱", lord: "莱共公", capital: "东莱",
      color: "oklch(0.52 0.08 165)",
      intel: { grain: "尚可", troops: "捉襟见肘", gov: "空虚" },
    },
    xu: {
      id: "xu", name: "徐", lord: "徐子", capital: "徐",
      color: "oklch(0.55 0.08 340)",
      intel: { grain: "充足", troops: "捉襟见肘", gov: "捉襟见肘" },
    },
    chen: {
      id: "chen", name: "陈", lord: "陈湣公", capital: "陈",
      color: "oklch(0.50 0.07 130)",
      intel: { grain: "尚可", troops: "空虚", gov: "空虚" },
    },
    cai: {
      id: "cai", name: "蔡", lord: "蔡侯齐", capital: "下蔡",
      color: "oklch(0.52 0.06 185)",
      intel: { grain: "捉襟见肘", troops: "空虚", gov: "捉襟见肘" },
    },
    zhongshan: {
      id: "zhongshan", name: "中山", lord: "司马赒", capital: "灵寿",
      color: "oklch(0.52 0.06 250)",
      intel: { grain: "尚可", troops: "充足", gov: "尚可" },
    },
    yiqu: {
      id: "yiqu", name: "义渠", lord: "王禺", capital: "义渠",
      color: "oklch(0.50 0.07 70)",
      intel: { grain: "空虚", troops: "充足", gov: "捉襟见肘" },
    },
    xiongnu: {
      id: "xiongnu", name: "匈奴", lord: "头曼单于", capital: "单于庭",
      color: "oklch(0.42 0.04 265)",
      intel: { grain: "空虚", troops: "殷实", gov: "尚可" },
    },
    donghu: {
      id: "donghu", name: "东胡", lord: "和王", capital: "东胡庭",
      color: "oklch(0.45 0.05 220)",
      intel: { grain: "空虚", troops: "尚可", gov: "尚可" },
    },
    linhu: {
      id: "linhu", name: "林胡", lord: "林胡大人", capital: "林胡庭",
      color: "oklch(0.46 0.04 275)",
      intel: { grain: "空虚", troops: "尚可", gov: "空虚" },
    },
    loufan: {
      id: "loufan", name: "楼烦", lord: "楼烦王", capital: "楼烦",
      color: "oklch(0.47 0.05 245)",
      intel: { grain: "空虚", troops: "尚可", gov: "空虚" },
    },
    baidi: {
      id: "baidi", name: "白狄", lord: "白狄大人", capital: "仇由",
      color: "oklch(0.50 0.04 280)",
      intel: { grain: "空虚", troops: "尚可", gov: "捉襟见肘" },
    },
    shanrong: {
      id: "shanrong", name: "山戎", lord: "山戎大人", capital: "令支",
      color: "oklch(0.47 0.05 200)",
      intel: { grain: "空虚", troops: "捉襟见肘", gov: "空虚" },
    },
    quanrong: {
      id: "quanrong", name: "犬戎", lord: "犬戎王", capital: "犬丘",
      color: "oklch(0.44 0.05 60)",
      intel: { grain: "空虚", troops: "尚可", gov: "空虚" },
    },
    ba: {
      id: "ba", name: "巴", lord: "巴曼子", capital: "江州",
      color: "oklch(0.48 0.05 280)",
      intel: { grain: "殷实", troops: "捉襟见肘", gov: "尚可" },
    },
    shu: {
      id: "shu", name: "蜀", lord: "杜宇", capital: "成都",
      color: "oklch(0.52 0.08 155)",
      intel: { grain: "殷实", troops: "空虚", gov: "殷实" },
    },
    huaiyi: {
      id: "huaiyi", name: "淮夷", lord: "淮夷君", capital: "淮浦",
      color: "oklch(0.48 0.06 175)",
      intel: { grain: "捉襟见肘", troops: "捉襟见肘", gov: "空虚" },
    },
    wu: {
      id: "wu", name: "吴", lord: "夫差后人", capital: "吴",
      color: "oklch(0.52 0.05 100)",
      intel: { grain: "充足", troops: "尚可", gov: "捉襟见肘" },
    },
    yue: {
      id: "yue", name: "越", lord: "无疆", capital: "会稽",
      color: "oklch(0.50 0.07 145)",
      intel: { grain: "尚可", troops: "尚可", gov: "捉襟见肘" },
    },
    baiyue: {
      id: "baiyue", name: "百越", lord: "诸越君长", capital: "番禺",
      color: "oklch(0.46 0.06 185)",
      intel: { grain: "充足", troops: "捉襟见肘", gov: "空虚" },
    },
    yangyue: {
      id: "yangyue", name: "扬越", lord: "扬越君", capital: "鄱阳",
      color: "oklch(0.48 0.06 200)",
      intel: { grain: "捉襟见肘", troops: "空虚", gov: "空虚" },
    },
  },

  /* ─── 版图：EU4 / 日月将沉 式（省块+海岸+河山） ─── */
  mapLayout: {
    /* 海岸线：陆在西、海在东（含渤海湾与山东半岛） */
    coast: [
      [860,0],[852,52],[842,95],[828,132],[812,158],
      [798,178],[788,198],[768,214],[748,228],[738,248],
      [752,268],[788,278],[832,274],[872,258],[912,252],
      [940,268],[948,296],[932,322],[902,338],[882,358],
      [878,392],[890,432],[908,472],[918,518],[912,558],
      [928,598],[945,620]
    ],

    /* 大河 */
    rivers: [
      { name: "河水", d: "M195,95 C240,130 275,155 310,175 C355,200 395,225 430,255 C480,295 545,318 610,328 C680,338 760,345 830,352 C855,356 870,365 878,392" },
      { name: "江水", d: "M130,430 C200,455 290,478 380,495 C480,514 590,528 700,538 C790,546 860,555 912,558" },
      { name: "淮水", d: "M455,375 C530,385 610,392 690,398 C760,404 830,412 878,420" }
    ],

    /* 山脊装饰（折线，深色描边） */
    mountains: [
      "M455,165 L468,145 L481,168 L494,148 L507,172 L520,152 L533,176",
      "M448,210 L461,190 L474,214 L487,194 L500,218 L513,198 L526,222",
      "M255,318 L268,298 L281,322 L294,302 L307,326 L320,306 L333,330 L346,310 L359,334",
      "M240,348 L253,328 L266,352 L279,332 L292,356 L305,336 L318,360",
      "M95,210 L108,190 L121,214 L134,194 L147,218",
      "M115,248 L128,228 L141,252 L154,232 L167,256",
      "M792,248 L805,228 L818,252 L831,232 L844,256 L857,236",
      "M480,545 L493,525 L506,549 L519,529 L532,553",
      "M560,555 L573,535 L586,559 L599,539 L612,563",
      "M320,72 L333,52 L346,76 L359,56 L372,80 L385,60 L398,84",
      "M175,390 L188,370 L201,394 L214,374 L227,398",
      "M580,430 L593,410 L606,434 L619,414 L632,438",
      "M700,455 L713,435 L726,459 L739,439 L752,463",
      "M830,300 L843,280 L856,304 L869,284 L882,308"
    ],

    /* 省级地块（同 id 多块 = 一国；label/capital 只写一次） */
    provinces: [
      /* 北狄 */
      { id: "xiongnu", path: "M0,0 L450,0 L438,72 L375,102 L295,120 L200,116 L105,130 L0,114 Z", label: [210,58] },
      { id: "donghu", path: "M450,0 L760,0 L720,40 L690,90 L670,142 L610,132 L545,118 L492,100 L455,62 Z", label: [580,72] },
      { id: "linhu", path: "M295,120 L375,102 L438,72 L492,100 L505,158 L455,188 L385,195 L315,178 L282,148 Z", label: [392,145], small: true },
      { id: "loufan", path: "M492,100 L545,118 L610,132 L670,142 L678,188 L640,228 L575,235 L520,210 L505,158 Z", label: [580,168], small: true },
      { id: "shanrong", path: "M670,142 L730,132 L790,118 L842,95 L835,150 L800,175 L750,185 L700,175 Z", label: [760,155], small: true },
      { id: "quanrong", path: "M0,114 L105,130 L145,175 L155,230 L120,275 L60,290 L0,265 Z", label: [70,200], small: true },
      { id: "baidi", path: "M505,158 L520,210 L575,235 L600,275 L555,305 L505,290 L475,245 L485,195 Z", label: [555,270], small: true },

      /* 秦与西北 */
      { id: "yiqu", path: "M120,275 L155,230 L220,215 L295,240 L310,295 L275,340 L200,345 L145,320 Z", label: [215,255], small: true },
      { id: "qin", path: "M155,230 L145,175 L200,116 L295,120 L315,178 L385,195 L400,255 L385,320 L355,385 L300,420 L230,430 L175,400 L145,350 L155,300 L145,275 L120,275 Z",
        label: [275,330], capital: [230,300] },

      /* 燕（东北沿岸） */
      { id: "yan", path: "M670,142 L730,132 L790,118 L842,95 L852,52 L860,0 L760,0 L720,40 L690,90 L675,120 Z",
        label: [770,70], capital: [800,95] },

      /* 三晋 */
      { id: "zhao", path: "M400,195 L455,188 L505,158 L485,195 L475,245 L505,290 L475,335 L420,340 L385,320 L375,270 L385,230 Z", label: [435,255], capital: [455,300] },
      { id: "zhongshan", path: "M485,195 L505,158 L545,175 L575,235 L555,275 L520,290 L505,255 L475,245 Z", label: [530,210], small: true },
      { id: "wei", path: "M385,320 L420,340 L475,335 L505,290 L555,305 L590,345 L575,395 L520,420 L460,415 L410,385 L385,350 Z", label: [470,365], capital: [545,360] },
      { id: "han", path: "M410,385 L460,415 L490,445 L455,475 L405,465 L375,430 L385,400 Z", label: [430,435], small: true },
      { id: "zheng", path: "M460,415 L520,420 L530,455 L495,480 L455,475 L490,445 Z", label: [495,448], tiny: true },

      /* 齐鲁宋卫（沿岸，不越海） */
      { id: "qi", path: "M690,210 L720,165 L760,150 L800,135 L830,120 L845,140 L852,180 L855,220 L845,260 L832,274 L788,278 L752,268 L738,248 L748,228 L768,214 L788,198 L760,205 L720,220 Z",
        label: [775,215], capital: [805,245] },
      { id: "lai", path: "M845,140 L860,110 L885,90 L920,80 L945,125 L948,185 L940,240 L912,252 L872,258 L855,220 L852,180 Z",
        label: [905,170], small: true },
      { id: "weiguo", path: "M600,275 L640,255 L680,270 L700,310 L670,345 L620,340 L590,310 Z", label: [640,305], tiny: true },
      { id: "lu", path: "M700,310 L740,295 L780,310 L795,355 L765,390 L720,385 L690,350 Z", label: [745,345], small: true },
      { id: "song", path: "M590,345 L640,340 L690,350 L710,395 L680,435 L620,440 L575,410 L575,375 Z", label: [640,395], small: true, capital: [665,375] },
      { id: "ju", path: "M765,390 L795,355 L840,365 L865,405 L845,450 L795,455 L760,430 Z", label: [810,410], small: true },

      /* 中原小国与徐 */
      { id: "xu", path: "M710,395 L760,390 L780,420 L770,465 L725,475 L695,445 Z", label: [735,435], tiny: true },
      { id: "huaiyi", path: "M680,435 L725,475 L770,465 L810,490 L790,530 L730,535 L685,505 L665,470 Z", label: [730,495], small: true },
      { id: "chen", path: "M520,420 L575,410 L600,450 L585,495 L535,505 L500,475 L505,445 Z", label: [550,460], tiny: true },
      { id: "cai", path: "M585,495 L600,450 L640,455 L665,490 L655,535 L610,545 L585,520 Z", label: [620,498], tiny: true },

      /* 楚 */
      { id: "chu", path: "M405,465 L455,475 L495,480 L535,505 L585,520 L610,545 L655,535 L700,555 L740,575 L720,620 L450,620 L420,580 L395,530 L385,495 Z",
        label: [530,545], capital: [490,515] },
      { id: "chu", path: "M600,450 L640,455 L665,470 L685,505 L700,555 L655,535 L610,545 L585,520 L600,485 Z", label: null },
      { id: "chu", path: "M490,445 L530,455 L535,505 L500,475 L495,480 L460,415 L490,445 Z", label: null },

      /* 吴越百越 */
      { id: "wu", path: "M810,490 L845,455 L880,470 L900,510 L885,555 L845,565 L815,540 Z", label: [855,515], small: true, capital: [860,535] },
      { id: "yue", path: "M845,565 L885,555 L912,558 L918,580 L928,598 L945,620 L880,620 L850,600 Z", label: [895,595], small: true, capital: [905,610] },
      { id: "yangyue", path: "M740,575 L790,530 L815,540 L845,565 L850,600 L880,620 L740,620 Z", label: [795,595], small: true },
      { id: "baiyue", path: "M450,580 L500,560 L560,575 L620,560 L680,575 L740,575 L740,620 L450,620 Z", label: [620,615], small: true },
      { id: "baiyue", path: "M420,580 L450,620 L450,580 Z", label: null },
      { id: "baiyue", path: "M120,520 L160,470 L190,530 L250,545 L280,600 L270,620 L60,620 L60,530 Z", label: [170,580], small: true },

      /* 巴蜀 */
      { id: "shu", path: "M60,290 L120,275 L145,320 L175,400 L160,470 L120,520 L60,530 L20,480 L15,400 L30,340 Z", label: [95,400], capital: [85,440] },
      { id: "ba", path: "M175,400 L230,430 L300,420 L330,460 L310,520 L250,545 L190,530 L160,470 Z", label: [245,480], small: true, capital: [275,495] }
    ],
  },


  parties: {
    guanlong: { name: "关陇勋贵", color: "var(--party-guanlong)" },
    jiangnan: { name: "江南士族", color: "var(--party-jiangnan)"},
    humble:    { name: "寒门新进", color: "var(--party-humble)" },
    military:  { name: "行伍军人", color: "var(--party-military)" },
  },

  traits: {
    zhongzhi:  { name: "忠直", desc: "不易被赏赐打动，但极少生事" },
    tancai:    { name: "贪财", desc: "赏赐效果加倍，低好感更易离心" },
    xinye:     { name: "野心家", desc: "派系势大时可能发难" },
    shanmou:   { name: "善谋", desc: "事件中提高有利选择的成功率" },
    xiaoyong:  { name: "骁勇", desc: "军中威望高，募兵有加成" },
    qinggao:   { name: "清高", desc: "名望过低时好感持续流失" },
    jingguo:   { name: "经国", desc: "在仕时每回合产出略增" },
    baolie:    { name: "暴烈", desc: "低好感时可能哗变" },
  },

  ownedNpcs: [
    { id: "shenji",  name: "沈稷", ssr: true,  int: 88, str: 55, party: "guanlong",
      traits: ["jingguo", "zhongzhi"], favor: 72, post: "丞相" },
    { id: "hantie", name: "韩铁", ssr: false, int: 35, str: 82, party: "military",
      traits: ["xiaoyong", "zhongzhi"], favor: 65, post: "大将军" },
    { id: "chenmian", name: "陈勉", ssr: false, int: 72, str: 45, party: "humble",
      traits: ["tancai"], favor: 54, post: "度支郎中" },
  ],

  poolNpcs: [
    { id: "yanwujiu", name: "燕无咎", ssr: true, int: 96, str: 28, party: "jiangnan",
      traits: ["shanmou", "qinggao"], favor: 40, cost: 260 },
    { id: "huoxiao",  name: "霍骁",   ssr: true, int: 40, str: 97, party: "military",
      traits: ["xiaoyong", "baolie"], favor: 45, cost: 260 },
    { id: "guyan",    name: "顾衍",   ssr: false, int: 80, str: 30, party: "jiangnan",
      traits: ["xinye", "shanmou"], favor: 35, cost: 140 },
    { id: "tiexin",   name: "铁信",   ssr: false, int: 30, str: 78, party: "military",
      traits: ["xiaoyong"], favor: 38, cost: 120 },
    { id: "zhoupu",   name: "周璞",   ssr: false, int: 66, str: 41, party: "humble",
      traits: ["tancai", "jingguo"], favor: 36, cost: 110 },
    { id: "weishao",  name: "魏邵",   ssr: false, int: 58, str: 66, party: "guanlong",
      traits: ["zhongzhi"], favor: 40, cost: 130 },
  ],

  countyTypes: {
    grain:  { name: "丰裕粮仓",  icon: "仓", desc: "屯粮重地，回合产粮大幅提升", eff: { grain: 1.8, gold: 1, troops: 1, fame: 1 } },
    market: { name: "商贸之地",  icon: "商", desc: "商贾云集，回合产金大幅提升", eff: { grain: 1, gold: 1.8, troops: 1, fame: 1 } },
    street: { name: "市井通衢",  icon: "市", desc: "四通八达，产金略增且聚名望", eff: { grain: 1, gold: 1.3, troops: 1, fame: 3 } },
    fort:   { name: "边关重镇",  icon: "关", desc: "戍边雄镇，产兵大增，外敌难克", eff: { grain: 1, gold: 1, troops: 1.6, fame: 1 } },
    cross:  { name: "兵家必争",  icon: "争", desc: "攻守要冲，产兵且扬名", eff: { grain: 1, gold: 1, troops: 1.3, fame: 2 } },
  },

  counties: [
    { id: "linzi",  name: "临淄", type: "market", base: true },
    { id: "jimo",   name: "即墨", type: "grain",  base: true },
    { id: "langya", name: "琅琊", type: "street", base: true },
    { id: "pingyuan", name: "平原", type: null,   base: false },
  ],

  schools: {
    confucian: { name: "儒家", master: "礼教", desc: "每回合名望 +1", cost: { gold: 150, fame: 10 } },
    legalist:  { name: "法家", master: "刑名", desc: "征粮收益 +60，且不额外损名", cost: { gold: 180, fame: 5 } },
    farmer:    { name: "农家", master: "劝农", desc: "粮仓类据点产粮再 +20%", cost: { gold: 140, fame: 5 } },
    militarist:{ name: "兵家", master: "庙算", desc: "募兵数量 +80", cost: { gold: 160, fame: 8 } },
    mohist:    { name: "墨家", master: "兼爱", desc: "建设花费 -60", cost: { gold: 140, fame: 5 } },
    strategist:  { name: "纵横家", master: "合纵", desc: "招贤花费 -40（为外交而备）", cost: { gold: 200, fame: 12 } },
  },

  ranks: [
    { name: "公士",   fame: 0,   gold: 0 },
    { name: "上造",   fame: 8,   gold: 80 },
    { name: "簪袅",   fame: 16,  gold: 140 },
    { name: "不更",   fame: 25,  gold: 200 },
    { name: "大夫",   fame: 34,  gold: 260 },
    { name: "官大夫", fame: 43,  gold: 320 },
    { name: "公大夫", fame: 52,  gold: 380 },
    { name: "公乘",   fame: 60,  gold: 450 },
    { name: "五大夫", fame: 68,  gold: 520 },
    { name: "左庶长", fame: 75,  gold: 600 },
    { name: "右庶长", fame: 82,  gold: 680 },
    { name: "关内侯", fame: 88,  gold: 780 },
    { name: "列侯",   fame: 94,  gold: 900 },
  ],

  timelineEvents: {
    2: {
      id: "envoy", title: "楚使来朝",
      text: "楚遣使至临淄，请求开放互市。允之可得金帛与善名；拒之恐结怨于南。",
      choices: [
        { label: "准开互市", effects: { gold: 90, fame: 6 } },
        { label: "婉言谢绝", effects: { fame: -4 } },
      ],
    },
    3: {
      id: "locust", title: "蝗灾过境",
      text: "即墨蝗群蔽日，秋稼半毁。开仓则粮匮，征富则民怨。",
      choices: [
        { label: "开仓赈济", effects: { grain: -160, fame: 10 } },
        { label: "向富户征派", effects: { gold: 100, fame: -10 } },
      ],
    },
    4: {
      id: "reform", title: "变法之议",
      text: "客卿上书请变法：废井田、奖耕战、明赏罚。旧族闻风聚于朝堂，声言「祖制不可变」。行之则国富而怨结，缓之则弊深难返。",
      choices: [
        { label: "决意变法", effects: { gold: 80, grain: 60, fame: -8 }, unlockPool: "zhoupu" },
        { label: "暂缓以安旧族", effects: { fame: 4 } },
      ],
    },
    5: {
      id: "rumor", title: "军中流言",
      text: "营中传言粮饷将裁，军心浮动。或散金安抚，或穷究源头。",
      choices: [
        { label: "散金安抚", effects: { gold: -120, troopsFav: 8 } },
        { label: "穷究首恶", effects: { troops: -120, fame: -3 } },
      ],
    },
    6: {
      id: "scholars", title: "士子来投",
      text: "听闻齐国招贤，数百士子负笈至临淄。设馆纳之，可扩招贤之池。",
      choices: [
        { label: "大开招贤馆", effects: { fame: 8, unlockPool: "zhoupu" }, },
        { label: "择优而录", effects: { fame: 3, gold: -60 } },
      ],
    },
    7: {
      id: "weithreat", title: "魏军压境",
      text: "魏延平陈兵平原之西，遣使求地。或割地暂安，或坚守示威——兵不足则危。",
      choices: [
        { label: "割平原以和", effects: { fame: -14, grain: -80 }, loseCounty: "pingyuan" },
        { label: "斩使坚守", effects: { fame: 12 }, needTroops: 900 },
      ],
    },
    8: {
      id: "usurper", title: "旧族问鼎",
      text: "有大夫托「田氏代齐」旧事，暗结党羽，讽你「得位不正」。或以爵禄安之，或斩一儆百。",
      choices: [
        { label: "加爵赐金安抚", effects: { gold: -100, fame: -4 } },
        { label: "诛其首恶", effects: { fame: 10, gold: 40 } },
      ],
    },
    9: {
      id: "coalition", title: "合纵之议",
      text: "秦会诸国于函谷，议齐坐大。或遣使携金斡旋，或以名望硬顶。",
      choices: [
        { label: "遣使携金游说", effects: { gold: -200, fame: -6 } },
        { label: "发布檄文斥之", effects: { fame: 15 }, needFame: 40 },
      ],
    },
    10: {
      id: "general", title: "功高震主",
      text: "大将韩铁连捷于外，军中只知将军、不知君侯。或召还解兵权，或加恩羁縻。",
      choices: [
        { label: "召还入朝", effects: { troops: -80, fame: 6 } },
        { label: "加封赏赐", effects: { gold: -140, troopsFav: 10 } },
      ],
    },
    11: {
      id: "retainer", title: "门客出走",
      text: "有门客抱怨「食无鱼、出无车」，欲投四公子门下。或厚待留之，或任其去。",
      choices: [
        { label: "厚待挽留", effects: { gold: -80, troopsFav: 6 } },
        { label: "任其自去", effects: { fame: -5 } },
      ],
    },
  },

  conditionEvents: [
    {
      id: "grainlow", title: "仓廪告急",
      check: (s) => s.res.grain < 220 && !s.flags.grainCrisis,
      run: (s) => { s.flags.grainCrisis = true; },
      text: "存粮已不足两月。或加派粮赋饮鸩止渴，或向行商借粮暂渡难关。",
      choices: [
        { label: "加派粮赋", effects: { grain: 180, fame: -12 } },
        { label: "向行商借粮", effects: { grain: 120, gold: -60 } },
      ],
    },
    {
      id: "famelow", title: "清议讥评",
      check: (s) => s.res.fame < 28 && !s.flags.fameCrisis,
      run: (s) => { s.flags.fameCrisis = true; },
      text: "市井清议讥你“德不配位”，士林投书讥讽。或以金帛邀名士作文，或放任自流。",
      choices: [
        { label: "重金聘名士作颂", effects: { gold: -140, fame: 14 } },
        { label: "清者自清", effects: { fame: -6 } },
      ],
    },
  ],

  manual: [
    { t: "目标", d: "你是战国乱世中的齐国田氏国主——田氏代齐，得位本就「不正」。没有固定胜利：活下去，看你能走多远。兵变、民变、名望崩塌、外敌合纵，任一都会使社稷倾覆。" },
    { t: "历史底色", d: "取材春秋战国真实制度：礼崩乐坏、世卿世禄转向军功官僚、井田崩坏、郡县渐立、养士成风、百家争鸣。设定见 docs/HISTORY.md，不为考据，只为质感。" },
    { t: "朝议（每回合开始）", d: "每点「推进回合」，先上朝：群臣呈上国力简报、警讯与天下风闻，再就本回合诸事请旨。你批红与否，即是取舍。未决之事留在右侧「事端」，随时再上朝续议。" },
    { t: "回合与行动点", d: "每回合 5 点行动点（晋爵可增），内政与批红决策各耗 1 点。朝议简报本身不耗行动点。" },
    { t: "四资源", d: "粮：供养与募兵之本（对应耕战/土地）；金：赏赐、建设、外交之资（对应盐铁商税）；兵：抵御外敌、防军变（对应征兵与军功爵）；名望：仕林与民心所系（对应合法性与霸名），崩塌即亡。" },
    { t: "门客（NPC）", d: "门客有智/武、派系（旧贵族/功臣/寒门/军人）、好感与特质——养士之风，唯才是举却忠诚脆弱。派系在朝势力过大会发难；赏赐可安抚，贪财者加倍，清高者随名望流失好感。" },
    { t: "内政五件套", d: "征粮（换粮损名）、募兵（耗粮金）、招贤（入池择才）、赏赐（安抚门客）、建设（定据点类型）。" },
    { t: "郡县建设", d: "每个据点可定为：粮仓 / 商贸 / 通衢 / 边关重镇 / 兵家必争——从分封打手到中央集权，由你亲手塑造国土的形状。" },
    { t: "百家争鸣", d: "儒法农兵墨纵横，择一二家立学，获得永久加成。法家利耕战而损名望，儒家养名望而缓功利——路线之争。" },
    { t: "爵位", d: "秦十三等爵（军功爵制缩影），晋爵需名望与金，高等爵可增加每回合行动点。" },
    { t: "版图", d: "群雄逐鹿：七雄各有性格（秦耕战、楚地大、齐富庶、赵骑射、魏四战、燕偏安、韩术治），与数十小国、诸狄交错并立。点任意势力查模糊情报，点本国可建设。" },
  ],

  rumors: [
    "秦王蒐于陇西，简车骑十万，关中东望。",
    "赵北击胡，代地烽火不绝，骑兵日盛。",
    "楚舟师顺江东下，吴越旧地尽为其有。",
    "燕筑长城以拒胡，辽东粟贱，士马精强。",
    "魏公子信陵君开门养士，客满三千。",
    "韩申不害修术行道，国治而兵强。",
    "匈奴头曼单于庭于漠南，秋高马肥，伺机南牧。",
    "会稽越人不服楚政，山越时出抄掠。",
    "义渠王与秦和亲，乍叛乍附，北地多警。",
    "中山铁甲锐卒冠于诸国，常为赵患。",
    "临淄市肆冠带履舄摩肩成帷，齐之饶也。",
    "林胡楼烦控弦数万，晋阳之北无宁岁。",
    "莱人与齐争海岱之间，渔盐之利不绝。",
    "巴曼子刎首留城，巴东之民至今祠之。",
    "徐子率淮夷诸部，时服时叛于泗上。",
  ],

  courtRoutine: [
    { id: "r-farm", title: "劝农请诏", source: "朝议 · 例行",
      text: "大司农出班奏曰：「春耕时至，请遣使劝课农桑，以实仓廪。」",
      choices: [
        { label: "遣使劝农", effects: { grain: 70, fame: 3 } },
        { label: "不举其事", effects: { gold: 40 } },
      ] },
    { id: "r-coins", title: "铸币之辨", source: "朝议 · 例行",
      text: "廷尉奏：「民间盗铸者众，币乱伤农，请定刑以明法。」",
      choices: [
        { label: "斩以明法", effects: { fame: 6, gold: 30 } },
        { label: "罚金代罪", effects: { gold: 90, fame: -6 } },
      ] },
    { id: "r-flood", title: "水患之奏", source: "朝议 · 例行",
      text: "使者急奏：「淮上决口，流民数千，请发帑赈济。」",
      choices: [
        { label: "发帑赈济", effects: { grain: -110, fame: 9 } },
        { label: "令地方自筹", effects: { fame: -8 } },
      ] },
    { id: "r-land", title: "军功授田", source: "朝议 · 例行",
      text: "将军请定军功授田之制，以励死士；有司虑府库未充。",
      choices: [
        { label: "准授军田", effects: { gold: -90, fame: 6, troops: 80 } },
        { label: "暂缓再议", effects: { fame: -4 } },
      ] },
    { id: "r-tax", title: "关市之税", source: "朝议 · 例行",
      text: "稷下学宫有士上书：「增关市之税可充府库，然恐失商贾之心。」",
      choices: [
        { label: "增税充库", effects: { gold: 130, fame: -8 } },
        { label: "税制如旧", effects: { fame: 4 } },
      ] },
    { id: "r-tribute", title: "藩臣朝贡", source: "朝议 · 例行",
      text: "译官奏报：有小国遣使纳贡，求齐庇护，受之恐怒大国。",
      choices: [
        { label: "受贡册封", effects: { gold: 60, fame: 5 } },
        { label: "却贡以安邻", effects: { fame: -3 } },
      ] },
  ],

  tour: [
    { sel: ".res-strip", text: "四资源在此：粮、金、兵、名望。数字变红即告危。" },
    { sel: "#map-pane",  text: "天下舆图：省块、海岸、大河、山脊。点任意势力查模糊情报，点本国可建设。" },
    { sel: "#npc-panel", text: "门客面板：左「仕」为已仕门客，右「招」为招贤池——SSR 以朱印标记。" },
    { sel: "#event-panel", text: "事端：朝议未决之事留此，点击即可再上朝续议。批红一道，命运一分。" },
    { sel: ".actionbar", text: "内政五件套：征粮、募兵、招贤、赏赐、建设——各耗 1 行动点。" },
    { sel: "#advance-btn", text: "想好了就「推进回合」：先上朝听简报、批请旨，再定本国进止。" },
  ],
};
