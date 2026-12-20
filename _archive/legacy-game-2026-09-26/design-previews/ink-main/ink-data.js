/* ═══════════════════════════════════════════════════════════
   群雄 · 水墨主界面预览 · 数据层（只读副本，供三版预览共用）
   数据来源：game-shell.html 的 NATIONS / NAV_ITEMS（只读，不改生产文件）
   rid = index+1，顺序 == MASK_NAMES[1..32]
   ═══════════════════════════════════════════════════════════ */

const NATIONS = [
  { name: "北狄", kind: "tribe", men: 9, morale: 55, unrest: 40, state: "漠北诸部", stat: "游牧", pop: "—", fort: 2,
    blurb: "阴山以北雪原诸部，逐水草而居，骑射往来大漠。" },
  { name: "月氏", kind: "tribe", men: 7, morale: 60, unrest: 30, state: "河西诸部", stat: "游牧", pop: "—", fort: 2,
    blurb: "祁连雪岭之下，与匈奴、西戎分牧争草。" },
  { name: "大夏", kind: "tribe", men: 5, morale: 57, unrest: 34, state: "西域城郭", stat: "城郭诸国", pop: "—", fort: 3,
    blurb: "大漠西缘绿洲城居，商贾所凑多奇货。" },
  { name: "西戎", kind: "tribe", men: 10, morale: 52, unrest: 46, state: "陇右诸戎", stat: "部族联盟", pop: "—", fort: 2,
    blurb: "陇山以西诸戎杂居，与秦人世代相攻，亦通婚盟。" },
  { name: "匈奴", kind: "tribe", men: 22, morale: 68, unrest: 32, state: "单于庭", stat: "游牧强国", pop: "—", fort: 3,
    blurb: "控弦之士数十万，南至阴山与诸夏相望，时时南下牧马。" },
  { name: "东胡", kind: "tribe", men: 8, morale: 58, unrest: 36, state: "辽东诸部", stat: "游牧", pop: "—", fort: 2,
    blurb: "燕北之东，畜养驰马，与扶余、匈奴相接。" },
  { name: "扶余", kind: "tribe", men: 5, morale: 58, unrest: 24, state: "扶余城", stat: "城邦", pop: "—", fort: 3,
    blurb: "松漠之间，城栅自守，农耕与渔猎并兴。" },
  { name: "燕", kind: "prov", men: 11, morale: 60, unrest: 30, state: "北方侯国", stat: "侯国", pop: "280万", fort: 6,
    blurb: "北倚燕山、东临碣石，地远而兵悍。" },
  { name: "齐", kind: "prov", men: 16, morale: 70, unrest: 26, state: "东方大国", stat: "侯国", pop: "640万", fort: 7,
    blurb: "负海擅鱼盐之利，临淄之途车毂击、人肩摩。" },
  { name: "鲁", kind: "prov", men: 6, morale: 66, unrest: 24, state: "礼乐之邦", stat: "侯国", pop: "200万", fort: 5,
    blurb: "周公之封，礼乐衣冠所萃，国小而望重。" },
  { name: "宋", kind: "prov", men: 5, morale: 56, unrest: 36, state: "殷商之后", stat: "公国", pop: "180万", fort: 5,
    blurb: "商丘之封，殷人余绪，介于齐楚晋之争。" },
  { name: "吴", kind: "prov", men: 12, morale: 68, unrest: 26, state: "江东新兴", stat: "侯国", pop: "360万", fort: 6,
    blurb: "三江五湖之利，舟师步卒并精，方兴于东南。" },
  { name: "越", kind: "prov", men: 10, morale: 66, unrest: 28, state: "于越之国", stat: "侯国", pop: "300万", fort: 6,
    blurb: "会稽之地断发文身，习水善舟、隐忍多谋。" },
  { name: "日本", kind: "tribe", men: 7, morale: 62, unrest: 22, state: "瀛洲岛夷", stat: "岛夷", pop: "—", fort: 5,
    blurb: "东海之外，洲岛连珠，岁时或有舟来献。" },
  { name: "晋", kind: "prov", men: 18, morale: 62, unrest: 38, state: "中原旧霸", stat: "侯国", pop: "520万", fort: 7,
    blurb: "表里山河，旧日霸业虽分，余威犹在河东。" },
  { name: "曹", kind: "prov", men: 3, morale: 54, unrest: 38, state: "通商之郊", stat: "伯国", pop: "90万", fort: 4,
    blurb: "陶丘之域，通货殖财，介乎宋鲁。" },
  { name: "秦", kind: "prov", men: 17, morale: 66, unrest: 28, state: "西陲强国", stat: "伯国", pop: "480万", fort: 8,
    blurb: "据崤函之固、拥雍州之地，东向以争天下。" },
  { name: "周", kind: "prov", men: 3, morale: 48, unrest: 50, state: "王畿", stat: "天子甸服", pop: "60万", fort: 5,
    blurb: "洛邑王城，共主之名犹在，政令不出畿内。" },
  { name: "郑", kind: "prov", men: 4, morale: 52, unrest: 40, state: "四战之地", stat: "伯国", pop: "150万", fort: 5,
    blurb: "天下之中，诸侯辐辏，恃外交以自立。" },
  { name: "楚", kind: "prov", men: 20, morale: 64, unrest: 32, state: "南方大国", stat: "子国", pop: "720万", fort: 7,
    blurb: "带甲百万、地方五千里，江汉之间莫之敢撄。" },
  { name: "吐蕃", kind: "tribe", men: 6, morale: 64, unrest: 22, state: "雪域诸部", stat: "高原部族", pop: "—", fort: 3,
    blurb: "雪域高原，宫堡耸立群峰之巅，中原使节罕至。" },
  { name: "天竺", kind: "tribe", men: 12, morale: 58, unrest: 28, state: "身毒诸国", stat: "远方大国", pop: "—", fort: 4,
    blurb: "西海沙碛与恒水之间，浮屠之教所自出。" },
  { name: "蜀", kind: "prov", men: 9, morale: 60, unrest: 30, state: "天府之国", stat: "古国", pop: "400万", fort: 7,
    blurb: "剑门之险、成都之饶，蚕丛鱼凫开国何茫然。" },
  { name: "巴", kind: "prov", men: 5, morale: 56, unrest: 34, state: "江州之邦", stat: "子国", pop: "160万", fort: 5,
    blurb: "据大江之险，板楯之勇闻于诸侯。" },
  { name: "夜郎", kind: "tribe", men: 6, morale: 54, unrest: 38, state: "夜郎城", stat: "部族", pop: "—", fort: 3,
    blurb: "群山之国，道阻且长，汉使问津而笑于道路。" },
  { name: "百漢", kind: "tribe", men: 8, morale: 52, unrest: 40, state: "濮人诸部", stat: "部族", pop: "—", fort: 2,
    blurb: "云岭以南，濮人散处林薄，无君长各以邑落自聚。" },
  { name: "桂", kind: "tribe", men: 5, morale: 56, unrest: 30, state: "桂林之地", stat: "部族", pop: "—", fort: 3,
    blurb: "湘桂之间山泽深阻，越人据险而居。" },
  { name: "占城", kind: "tribe", men: 6, morale: 60, unrest: 26, state: "占城", stat: "滨海之国", pop: "—", fort: 3,
    blurb: "南海之滨，稻田象阵，航海通商远至身毒。" },
  { name: "狮子国", kind: "tribe", men: 5, morale: 62, unrest: 20, state: "狮子国", stat: "海岛佛国", pop: "—", fort: 3,
    blurb: "印度洋中大岛，佛法昌明，商舶岁至。" },
  { name: "南越", kind: "tribe", men: 9, morale: 56, unrest: 32, state: "岭表越人", stat: "部族", pop: "—", fort: 3,
    blurb: "五岭之南滨海湿暑，犀象珠玑之所聚。" },
  { name: "闽", kind: "tribe", men: 6, morale: 58, unrest: 30, state: "闽越之地", stat: "部族", pop: "140万", fort: 4,
    blurb: "岭表之越，依山阻海，渔猎并兴。" },
  { name: "琉球", kind: "tribe", men: 3, morale: 62, unrest: 16, state: "流求群岛", stat: "岛夷", pop: "—", fort: 3,
    blurb: "东南海中，星罗渔岛，波外自成一界。" }
];

/* 底部导航（10 项；战国·秦 语境，不沿用后世机构名） */
const NAV_ITEMS = [
  { key: "court", label: "大朝会", ico: "▣", emph: true },
  { key: "officials", label: "官员", ico: "◇" },
  { key: "harem", label: "后宫", ico: "❀" },
  { key: "diplomacy", label: "邦交", ico: "✦" },
  { key: "favor", label: "好感", ico: "♡" },
  { key: "army", label: "军备", ico: "⚔" },
  { key: "war", label: "军务", ico: "⚒" },
  { key: "trade", label: "关市", ico: "☗" },
  { key: "reform", label: "新政", ico: "⚙" },
  { key: "settle", label: "季末结算", ico: "▤", emph: true }
];

/* 政事记要（预览用种子；战国·秦 语境，不含具体历史年份） */
const AFFAIRS = [
  { time: "四月", tag: "边警", text: "陇西烽火传至咸阳，戎骑犯境，请发兵拒之。" },
  { time: "三月", tag: "度支", text: "关中粮仓之粟支半岁，粮价稍腾，请节用度。" },
  { time: "三月", tag: "驿传", text: "驿传初整，各国使车络绎于道，馆舍未足。" },
  { time: "二月", tag: "军务", text: "函谷关外诸国兵动，请增戍卒、缮甲兵。" },
  { time: "二月", tag: "郡县", text: "关中郡县请核田亩户口，以定赋役之簿。" },
  { time: "正月", tag: "朝议", text: "群臣请朝会议变法与征兵之轻重，君许之。" }
];
