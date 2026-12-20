/* ========== 《日月将沉：崇祯元年》数据层 ========== */

const TALENTS = [
  // grade: tian/di/xuan/huang, weight 总100
  {id:'taizu', grade:'tian', name:'太祖托梦', desc:'每年一次，重大灾祸前获得模糊预警', weight:1},
  {id:'tianzong', grade:'tian', name:'天纵之资', desc:'精力恢复极佳，几乎不知疲倦', weight:1},
  {id:'zhiren', grade:'di', name:'知人善任', desc:'可隐约看出官员的忠奸底色', weight:4},
  {id:'fengdiao', grade:'di', name:'风调雨顺', desc:'天灾发生的概率略有降低', weight:4},
  {id:'jiangxing', grade:'di', name:'将星入命', desc:'主帅阵殁之厄减半，奏凯之将战阵磨砺、才具渐长', weight:3},
  {id:'qinzheng', grade:'xuan', name:'勤政', desc:'宵衣旰食而不觉其劳——每季精力回血+6', weight:8},
  {id:'tianxian', grade:'xuan', name:'口含天宪', desc:'圣旨自有威严：政事壅滞减半，臣工奉行更力', weight:8},
  {id:'yize', grade:'xuan', name:'国库遗泽', desc:'先帝留下一笔内帑，开局国库更充裕', weight:8},
  {id:'chujun', grade:'xuan', name:'储君贤明', desc:'未来的继承人资质上佳——传位之际人望+15，血诏恶局不起', weight:6},
  {id:'wugu', grade:'huang', name:'五谷小丰', desc:'开局一年之内，一省无灾', weight:15},
  {id:'ercong', grade:'huang', name:'耳聪', desc:'东厂与宦官的情报更便宜', weight:15},
  {id:'tijian', grade:'huang', name:'体健', desc:'禀赋强健：精力稍亏不致劳损，龙体更难积成沉疴', weight:15},
  {id:'renhe', grade:'huang', name:'人和', desc:'开局民心略高', weight:15},
];
const GRADE_NAME = {tian:'天 级', di:'地 级', xuan:'玄 级', huang:'黄 级'};

const DIFFICULTY = {
  easy:  {name:'太平天子', desc:'易——国库+五成、天灾稍稀、虏势稍缓（敌攻势-一成）。适合初登大宝、从容学政者。', treasury:600, disaster:0.8, enemy:0.9, graftK:0.7},
  normal:{name:'中兴之主', desc:'标准——近史实而加厉：国库空虚，灾荒渐起，强敌环伺，中外呼应。可救，但须夙夜匪懈。', treasury:400, disaster:1.22, enemy:1.14, graftK:1.1},
  hard:  {name:'日月将沉', desc:'难——史实之酷：国库-三成、民心军心各-10、虏势+三成、灾异更频、敌帅善战；天下无捐输之援（救济不行），大概率亡国。', treasury:280, disaster:1.6, enemy:1.34, graftK:1.42},
  iron:  {name:'铁案', desc:'极难——「日月将沉」之数值再加酷烈 + 禁手动存档与密匣：仅自动存与云端。一步一劫，如史官秉笔。', treasury:180, disaster:2.0, enemy:1.85, graftK:1.7, ironman:1},
};   /* v234：诸档齐加厉——玩家言「最难亦太易」（老板在案：整体提难） */

/* 官员：persona=死节型martyr / 能臣型able / 文官型scholar / 宦官eunuch
   loyalty 忠诚, ability 能力, faction 派系 */
const OFFICIALS = [
  {id:'sun', name:'孙承宗', pos:'原辽东督师（在籍）', faction:'东林', persona:'martyr', ability:90, loyalty:85, graft:8,
   bio:'孙承宗，字稚绳，号恺阳，北直高阳人。生于嘉靖四十二年（1563），万历三十二年进士第二。天启朝官至兵部尚书、东阁大学士，自请督师蓟辽，筑宁远、锦州防线，拓地四百里，为魏忠贤所挤去位。崇祯二年复起守通州，再督辽东。十一年，清军破高阳，承宗率家人登陴拒守，城陷，望阙叩头自缢，子六人、孙十一人暨阖门百余口皆殉，年七十六。南明谥文忠，清乾隆间追谥忠定。'},
  {id:'yuan', name:'袁崇焕', pos:'蓟辽督师', faction:'中立', persona:'able', ability:82, loyalty:75, graft:15,
   bio:'袁崇焕，字元素，号自如，广东东莞人。生于万历十二年（1584），万历四十七年进士。历官兵部职方主事、宁前道、辽东巡抚，崇祯元年拜兵部尚书、督师蓟辽，先后获宁远、宁锦二捷。二年，后金兵入塞薄京师，崇焕千里赴援，下狱。三年八月，以「谋款通敌」罪磔于西市，年四十七。清乾隆间修史，事乃大白。'},
  {id:'hong', name:'洪承畴', pos:'陕西督粮参政', faction:'中立', persona:'able', ability:85, loyalty:62, graft:20,
   bio:'洪承畴，字彦演，号亨九，福建南安人。生于万历二十一年（1593），万历四十四年进士。历官延绥巡抚、陕西三边总督，剿流寇十年，屡破李自成。崇祯十二年授蓟辽总督，十四年督八总兵十三万援锦州，兵败松山，十五年被执，降清。入清经略五省，招抚江南。康熙四年卒，年七十三。乾隆朝列入《贰臣传》甲等。'},
  {id:'lu', name:'卢象升', pos:'户部员外郎', faction:'东林', persona:'martyr', ability:80, loyalty:92, graft:5,
   bio:'卢象升，字建斗，号九台，南直宜兴人。生于万历二十八年（1600），天启二年进士。善骑射，娴将略，募大名、广平、天雄三郡子弟为「天雄军」，所至秋毫无犯。崇祯十一年，清军入塞，象升督师御之，饷扼兵分，所部仅五千疲卒，十二月进至巨鹿贾庄，被围三重，炮尽矢穷，手击杀数十人，身中四矢三刃，战殁，年四十。南明谥忠烈。'},
  {id:'sun2', name:'孙传庭', pos:'原吏部主事（在籍）', faction:'中立', persona:'martyr', ability:84, loyalty:85, graft:10,
   bio:'孙传庭，字伯雅，号白谷，山西代州人。生于万历二十一年（1593），万历四十七年进士。崇祯九年巡抚陕西，设伏黑水峪，生擒闯王高迎祥；十一年与洪承畴合击李自成于潼关南原，自成仅以十八骑走商洛。以主战忤杨嗣昌，下狱三年。十五年复起督师陕西，柿园败绩，士卒饥疲，朝旨督战日急。十六年十月，李自成攻关，传庭跃马挥刀冲阵，战殁于潼关，年五十一。《明史》论曰：「传庭死，而明亡矣。」'},
  {id:'zhou', name:'周延儒', pos:'礼部侍郎', faction:'东林·外围', persona:'scholar', ability:68, loyalty:45, graft:45,
   bio:'周延儒，字玉绳，号挹斋，南直宜兴人。生于万历二十一年（1593），万历四十一年状元。崇祯三年入阁，旋为首辅，六年罢。十四年复起为首辅。十六年，清兵入塞，延儒自请督师，驻通州不敢战，虚报捷音，事觉，十二月勒令自裁，年五十二。'},
  {id:'wen', name:'温体仁', pos:'礼部侍郎', faction:'浙党', persona:'scholar', ability:72, loyalty:42, graft:58,
   bio:'温体仁，字长卿，号园峤，浙江乌程人。生于万历元年（1573），万历二十六年进士。崇祯三年入阁，六年为首辅，辅政八年，专务刻核，排击正人，其欲挤者，必假手于人，己若不预焉。十年罢归，十一年卒于家，年六十六。'},
  {id:'yang', name:'杨嗣昌', pos:'河南副使', faction:'中立', persona:'able', ability:70, loyalty:75, graft:18,
   bio:'杨嗣昌，字文弱，湖广武陵人。生于万历十六年（1588），万历三十八年进士。崇祯十年任兵部尚书，建「四正六隅」之策，请加「剿饷」「练饷」。十二年督师讨张献忠。十四年，襄阳、洛阳相继陷，福、襄二藩遇害，嗣昌忧惧不食，卒于军，年五十四。'},
  {id:'zud', name:'祖大寿', pos:'辽东前锋总兵', faction:'军门', persona:'able', ability:78, loyalty:60, graft:30,
   bio:'祖大寿，字复宇，辽东宁远人。生于万历七年（1579）。崇祯初为前锋总兵，镇锦州。四年守大凌河，粮尽援绝，降于后金，寻纵归，复守锦州。十五年松山破，锦州粮尽，复降清。清顺治十三年卒，年七十八。'},
  {id:'wu', name:'吴三桂', pos:'宁远守备', faction:'军门', persona:'able', ability:72, loyalty:55, graft:25,
   bio:'吴三桂，字长伯，祖籍南直高邮，籍辽东。生于万历四十年（1612），武举出身，少年随父从戎。崇祯末累官辽东总兵，镇宁远、山海关。甲申之变，开关迎清兵，封平西王。康熙元年弑永历帝于昆明。十二年复叛，十七年称帝，国号周，寻病卒，年六十七。'},
  {id:'man', name:'满桂', pos:'大同总兵', faction:'军门', persona:'martyr', ability:80, loyalty:82, graft:12,
   bio:'满桂，蒙古人，幼入中国，家宣府。生年不详。骁勇敢战，积功至大同总兵。崇祯二年己巳之变，后金兵薄京师，满桂率五千骑星夜勤王，帝赐御酒，命总理天下援军。十二月，督师永定门外，裹创力战，与副将孙祖寿同殁于阵。赠少师，赐祭葬。'},
  {id:'cao', name:'曹化淳', pos:'司礼监太监', faction:'宦官', persona:'eunuch', ability:60, loyalty:70, graft:40,
   bio:'曹化淳，北直人，万历间入宫。生卒未详。崇祯朝累官司礼监太监，提督东厂，数掌批红，帝尝称「朕之魏徵」。十二年告病归。'},
  {id:'wang', name:'王承恩', pos:'御前小太监', faction:'宦官', persona:'eunuch', ability:45, loyalty:95, graft:10,
   bio:'王承恩，北直人，万历间入宫，为曹化淳名下。生年不详。崇祯朝累官御马监、司礼秉笔太监，忠谨小心，随侍左右。甲申三月十九日，京师陷，随帝登煤山，帝崩于亭，承恩缢于海棠树下。清顺治间谥忠愍，立碑墓侧。'},
  /* —— 崇祯朝广储群贤（二十七员） —— */
  {id:'xu', name:'徐光启', pos:'礼部侍郎·兼管历局', faction:'中立', persona:'scholar', ability:88, loyalty:80, graft:5,
   bio:'徐光启，字子先，号玄扈，上海人。生于嘉靖四十一年（1562），万历三十二年进士。师事利玛窦，尽通西洋天文、历法、火器、农田、水利之学，译《几何原本》，著《农政全书》，奏修历法、购红夷炮、练新军。崇祯六年以礼部尚书兼文渊阁大学士卒于任，年七十二，囊无余资。谥文定。'},
  {id:'bi', name:'毕自严', pos:'户部尚书', faction:'中立', persona:'able', ability:75, loyalty:70, graft:12,
   bio:'毕自严，字景曾，号白阳，山东淄川人。生于隆庆三年（1569），万历二十年进士。崇祯元年拜户部尚书，在部八年，综核钱粮，清慎自持，尝言「臣部无可省之费，亦无可措之饷」。六年引疾归，十一年卒，年七十。'},
  {id:'hou', name:'侯恂', pos:'户部侍郎', faction:'东林', persona:'able', ability:70, loyalty:65, graft:18,
   bio:'侯恂，字大真，号若谷，河南商丘人。生于万历十八年（1590），万历四十四年进士。历官户部侍郎、兵部右侍郎，留心经世之学。崇祯中屡起屡仆，系狱。甲申后南渡，明亡家居，清顺治十六年卒，年七十。'},
  {id:'suny', name:'孙元化', pos:'兵部职方郎中', faction:'中立', persona:'able', ability:76, loyalty:68, graft:15,
   bio:'孙元化，字初阳，号火东，南直嘉定人。生于万历九年（1581），万历四十年举人。师事徐光启，精西洋炮术。崇祯三年以右佥都御史巡抚登莱，募辽人练新军，铸红夷炮。四年，孔有德、耿仲明叛于吴桥，攻陷登州，元化纵之出海，还京，五年弃市，年五十二。'},
  {id:'mao', name:'毛文龙', pos:'东江总兵', faction:'军门', persona:'able', ability:68, loyalty:50, graft:40,
   bio:'毛文龙，字镇南，浙江钱塘人。生于万历四年（1576）。天启间以偏师袭据皮岛，授东江总兵，累加左都督，自号养兵十万，实二万有奇，虚额吃饷，商舶往来，利归私橐；然数遣偏师袭后金后背，亦有牵制之功。崇祯二年六月，督师袁崇焕数其十二罪，以尚方剑斩之于双岛，年五十四。'},
  {id:'zuo', name:'左良玉', pos:'昌平副将', faction:'军门', persona:'able', ability:74, loyalty:40, graft:50,
   bio:'左良玉，字昆山，山东临清人。生于万历二十七年（1599）。骁勇善战，剿寇累功，封宁南伯，拥兵武昌，号八十万，所部多降卒，号「左兵」，过处残破。弘光元年，以「清君侧」讨马士英，举兵东下，舟至九江，病卒，年四十七。其子梦庚以全军降清。'},
  {id:'wux', name:'吴襄', pos:'锦州总兵', faction:'军门', persona:'able', ability:65, loyalty:60, graft:35,
   bio:'吴襄，字两环，辽东人，吴三桂之父。生年不详。历官锦州总兵，崇祯四年大凌河之役先遁，下狱削职。十七年起提督京营。京师陷，为李自成所执，自成挟之东征吴三桂，败于一片石，还师杀之于永平。'},
  {id:'he', name:'贺人龙', pos:'陕西参将', faction:'军门', persona:'able', ability:70, loyalty:45, graft:45,
   bio:'贺人龙，陕西米脂人。生年不详。剿寇悍将，骁勇善战，军中号「贺疯子」，累官总兵，然骄蹇不用命，数纵贼。崇祯十五年，督师孙传庭密旨斩之于军中，以其军分属诸将。'},
  {id:'gao', name:'高起潜', pos:'监军太监', faction:'宦官', persona:'eunuch', ability:55, loyalty:50, graft:65,
   bio:'高起潜，崇祯朝宦官。生卒未详。历监宁锦诸军，十一年总监天下勤王兵。怯于临阵而勇于冒功，卢象升贾庄之败，拥兵不救。明亡后事不详。'},
  {id:'qian', name:'钱谦益', pos:'礼部侍郎', faction:'东林', persona:'scholar', ability:78, loyalty:55, graft:30,
   bio:'钱谦益，字受之，号牧斋，南直常熟人。生于万历十年（1582），万历三十八年探花。东林领袖，文坛盟主三十年。弘光朝官礼部尚书。乙酉五月，清军临江，谦益率文班迎降。仕清五月，惭悔南归。清康熙三年卒，年八十三。乾隆帝斥其「平生谈节义，两姓事君王」，禁毁其书。'},
  {id:'huang', name:'黄道周', pos:'翰林院编修', faction:'东林', persona:'scholar', ability:85, loyalty:90, graft:3,
   bio:'黄道周，字幼玄，号石斋，福建漳浦人。生于万历十三年（1585），天启二年进士。一代大儒，崇祯朝以直谏屡遭廷杖下狱，杖八十而不改其言。隆武朝拜武英殿大学士，自请督师江西，随行者门生故吏不足千人，婺源兵败被执。顺治三年，绝粒十四日不死，就义于南京东华门，年六十二。遗血书「纲常万古，节义千秋」。'},
  {id:'liu', name:'刘宗周', pos:'顺天府尹', faction:'东林', persona:'scholar', ability:82, loyalty:88, graft:2,
   bio:'刘宗周，字起东，号念台，浙江山阴人，世称蕺山先生。生于万历六年（1578），万历二十九年进士。明末儒学殿军，弹劾权贵不避斧钺。弘光元年六月，杭州陷，方食，闻变推案恸哭，自是绝粒二十三日而卒，年六十八。门生祝渊等先后从死。'},
  {id:'qi', name:'祁彪佳', pos:'兴化推官', faction:'东林', persona:'able', ability:76, loyalty:80, graft:8,
   bio:'祁彪佳，字虎子，号世培，浙江山阴人。生于万历三十年（1602），天启二年进士。历官右佥都御史，巡抚苏松，抚民有方。弘光元年，杭州陷，清人以书币征聘，彪佳书绝命词，夜半自沉于寓园之池，年四十四。遗诗「含笑入九泉」。'},
  {id:'shi', name:'史可法', pos:'西安府推官', faction:'东林', persona:'martyr', ability:80, loyalty:92, graft:5,
   bio:'史可法，字宪之，号道邻，河南祥符人。生于万历三十年（1602），崇祯元年进士。弘光朝拜大学士，督师扬州。顺治二年四月，多铎围扬州，檄诸镇兵无一至者，孤城拒守。城破，自刎不殊，被执，不屈遇害，年四十四。扬州屠十日。嗣子觅遗骸不得，招魂葬衣冠于梅花岭。乾隆朝追谥忠正。'},
  {id:'ma', name:'马士英', pos:'原宣府巡抚（闲住）', faction:'浙党', persona:'able', ability:72, loyalty:45, graft:70,
   bio:'马士英，字瑶草，贵州贵阳人。约生于万历十九年（1591），万历四十七年进士。甲申之变，以凤阳总督拥立福王，居首功，拜弘光朝首辅。引阮大铖入兵部，排史可法出督扬州，翻逆案，鬻官爵，朝政大浊。乙酉南京陷，走浙东，鲁王、唐王皆拒不纳。顺治三年，为清军擒斩于延平（一云降清后见杀）。'},
  {id:'ruan', name:'阮大铖', pos:'原吏科都给事中（闲住）', faction:'阉余', persona:'scholar', ability:65, loyalty:35, graft:60,
   bio:'阮大铖，字集之，号圆海，南直怀宁人。生于万历十五年（1587），万历四十四年进士。初附魏忠贤，崇祯初名列逆案，废居十七年。弘光朝起兵部尚书，专务报复东林，清议切齿。顺治三年降清，导清军攻仙霞岭，道死于岭上（一云坠马死），年六十。'},
  {id:'xue', name:'薛国观', pos:'兵科给事中', faction:'浙党', persona:'scholar', ability:66, loyalty:40, graft:62,
   bio:'薛国观，字宾廷，陕西韩城人。生年不详，万历四十七年进士。温体仁门生，习其刻核。崇祯十年入阁，十二年罢。十三年，以贪贿狼藉赐死，悬尸两日。阁臣赐死，明代自夏言后仅见。'},
  {id:'ni', name:'倪元璐', pos:'翰林院编修', faction:'东林', persona:'able', ability:78, loyalty:85, graft:6,
   bio:'倪元璐，字玉汝，号鸿宝，浙江上虞人。生于万历二十一年（1593），天启二年进士。书画名家，历官户部侍郎、户部尚书，兼摄吏部。甲申三月，京师陷，整衣冠拜阙，自缢殉国，年五十二。案上留书「死吾分也」。谥文正。'},
  {id:'fan', name:'范景文', pos:'工部侍郎', faction:'东林', persona:'martyr', ability:76, loyalty:86, graft:8,
   bio:'范景文，字梦章，号思仁，北直吴桥人。生于万历十五年（1587），万历四十一年进士。质直端方，号为长者。甲申正月，以工部尚书入阁。三月京师陷，赴双塔寺旁古井死，年五十八。谥文忠。'},
  {id:'li', name:'李邦华', pos:'兵部侍郎', faction:'东林', persona:'martyr', ability:74, loyalty:84, graft:10,
   bio:'李邦华，字孟暗，号懋明，江西吉水人。生于万历二年（1574），万历三十二年进士。历官兵部侍郎，练达兵事，尝言「守关外所以守关内」。甲申京师陷，自经于文信国祠，年七十一。谥忠文。'},
  {id:'chen', name:'陈新甲', pos:'兵部职方郎中', faction:'中立', persona:'able', ability:74, loyalty:70, graft:22,
   bio:'陈新甲，四川长寿人。生年不详，万历四十年举人。晓畅边事，官至兵部尚书。崇祯十五年，奉密旨主与清议和，邸报泄其事，举朝哗然，帝诿过于新甲，九月弃市。'},
  {id:'fu', name:'傅宗龙', pos:'顺天巡抚', faction:'中立', persona:'martyr', ability:72, loyalty:78, graft:15,
   bio:'傅宗龙，字仲纶，号括苍，云南昆明人。生年不详，万历三十八年进士。崇祯十四年，以兵部尚书督师讨李自成，九月，兵败项城，被执，拥至城下呼门，宗龙大呼「毋堕贼计」，贼刃其耳鼻，死城下。'},
  {id:'wang2', name:'汪乔年', pos:'青州知府', faction:'中立', persona:'martyr', ability:70, loyalty:80, graft:12,
   bio:'汪乔年，字岁星，浙江遂安人。生年不详，天启二年进士。崇祯十五年，以兵部侍郎督师讨李自成，发其祖坟以绝其气。二月，襄城陷，自刭未殊，被执遇害。'},
  {id:'ding', name:'丁启睿', pos:'山东布政使', faction:'中立', persona:'scholar', ability:60, loyalty:65, graft:30,
   bio:'丁启睿，字性如，号圣临，河南永城人。生于万历二十三年（1595），万历四十七年进士。白面书生，不娴军旅。崇祯十三年督师中原，畏贼避战，开封陷，罢职。明亡降清，隶汉军，寻卒。'},
  {id:'zheng', name:'郑芝龙', pos:'海防游击', faction:'军门', persona:'able', ability:76, loyalty:45, graft:55,
   bio:'郑芝龙，字曰甲，小字一官，福建南安人。生于万历三十二年（1604）。初纵横海上，拥船千艘、部众十万，商舶不得郑氏令旗不能行，崇祯元年受抚。隆武朝封平国公，兵饷尽出其手。顺治三年降清。十八年，清廷以其子成功不降，全家十一口诛于京师，年五十八。'},
  {id:'cao2', name:'曹文诏', pos:'延绥副总兵', faction:'军门', persona:'martyr', ability:79, loyalty:85, graft:10, born:1583,
   bio:'曹文诏，山西大同人。生年不详。辽东从军，积功至临洮总兵。勇而有谋，转战秦晋豫楚，大小数十战未尝败，关中谣曰「军中有一曹，西贼闻之心胆摇」，时称明末良将第一。崇祯八年六月，追敌至真宁湫头镇，伏兵四合，力竭自刎。洪承畴闻之，仰天恸哭。'},
  {id:'tangr', name:'汤若望', pos:'历局译士', faction:'中立', persona:'scholar', ability:82, loyalty:75, graft:2,
   bio:'汤若望，字道未，德意志科隆人，耶稣会士。生于万历二十年（1592），天启二年来华。精历法，通火器，崇祯朝佐修《时宪历》，督造火炮。明亡仕清，官钦天监监正，加通政使。康熙五年卒，年七十五。'},
  /* —— V44/V45 增补史实人物 —— */
  {id:'qianLongxi', name:'钱龙锡', pos:'礼部尚书', faction:'东林', persona:'scholar', ability:74, loyalty:78, graft:12,
   bio:'钱龙锡，字御冷，南直华亭人。万历三十五年进士。崇祯初入阁，预逆案，后以袁崇焕案牵连下狱，久之得释。'},
  {id:'han', name:'韩爌', pos:'原内阁首辅（在籍）', faction:'东林', persona:'scholar', ability:80, loyalty:82, graft:8, born:1566,
   bio:'韩爌，字象云，山西蒲州人。万历二十年进士。天启、崇祯两朝首辅，清忠有守，为魏忠贤所挤，崇祯初再召，旋致仕。'},
  {id:'liBiao', name:'李标', pos:'吏部尚书', faction:'东林', persona:'able', ability:70, loyalty:75, graft:15,
   bio:'李标，字子建，北直高邑人。万历三十五年进士。崇祯初入阁，与钱龙锡等同心辅政，后引疾归。本局开局署吏部尚书，可简替。'},
  {id:'cheng', name:'成基命', pos:'礼部侍郎', faction:'东林', persona:'scholar', ability:68, loyalty:70, graft:18,
   bio:'成基命，字子孝，北直大名人。万历三十五年进士。崇祯朝官至大学士，性宽厚，不立党。'},
  {id:'wangqia', name:'王洽', pos:'兵部尚书', faction:'中立', persona:'able', ability:72, loyalty:68, graft:20,
   bio:'王洽，字季和，山东临邑人。万历三十二年进士。崇祯初任兵部尚书，己巳之变以边事下狱，忧惧卒。'},
  {id:'liang', name:'梁廷栋', pos:'兵部侍郎', faction:'中立', persona:'able', ability:71, loyalty:60, graft:28,
   bio:'梁廷栋，字叔宅，河南鄢陵人。万历四十七年进士。屡官兵部，习边事，然好自用，后以事罢。'},
  {id:'qiao', name:'乔允升', pos:'刑部尚书', faction:'东林', persona:'able', ability:73, loyalty:76, graft:14,
   bio:'乔允升，字鹤侣，河南洛阳人。万历二十年进士。崇祯初任刑部尚书，执法较平，后以袁崇焕案牵连罢。'},
  {id:'qinly', name:'秦良玉', pos:'石柱土司·总兵', faction:'军门', persona:'martyr', ability:86, loyalty:90, graft:5,
   bio:'秦良玉，四川忠州人，嫁石柱宣慰使马千乘。夫死代领其众，白杆兵名震天下。屡勤王、剿贼，忠勇冠巾帼，崇祯帝赋诗旌之。'},
  {id:'zhangFengyi', name:'张凤翼', pos:'原兵部尚书（闲住）', faction:'中立', persona:'able', ability:65, loyalty:55, graft:35,
   bio:'张凤翼，字南洲，山西代州人。万历四十一年进士。官至兵部尚书，己巳后督师无功，朝议不容，仰药死。'},
  {id:'fangYue', name:'方岳贡', pos:'松江知府', faction:'中立', persona:'able', ability:76, loyalty:80, graft:10,
   bio:'方岳贡，字四长，湖广谷城人。天启二年进士。治松江有声，后官兵部尚书，甲申城破殉国。'},
  {id:'chenZilong', name:'陈子龙', pos:'绍兴推官', faction:'东林', persona:'martyr', ability:78, loyalty:88, graft:6,
   bio:'陈子龙，字卧子，南直华亭人。崇祯十年进士。几社领袖，诗文雄一代。南都陷后举义，顺治四年投水殉国。'},
  {id:'xiaYunyi', name:'夏允彝', pos:'长乐知县', faction:'东林', persona:'martyr', ability:75, loyalty:90, graft:4,
   bio:'夏允彝，字彝仲，南直华亭人。崇祯十年进士。几社创始，与陈子龙齐名。松江破，投深渊殉国。'},
  {id:'tianErgeng', name:'田尔耕', pos:'原锦衣卫都督（闲住）', faction:'阉余', persona:'eunuch', ability:58, loyalty:30, graft:70,
   bio:'田尔耕，北直任丘人。魏忠贤义子，掌锦衣卫，号「五彪」之首。崇祯初逆案论死。'},
  {id:'cuiChengxiu', name:'崔呈秀', pos:'原工部尚书（逆案）', faction:'阉余', persona:'scholar', ability:62, loyalty:25, graft:80,
   bio:'崔呈秀，北直蓟州人。万历四十一年进士。认魏忠贤为父，号「五虎」之首。逆案赐死。'},
  {id:'zhuChunchen', name:'朱纯臣', pos:'成国公', faction:'勋贵', persona:'able', ability:48, loyalty:50, graft:40,
   bio:'朱纯臣，成国公，世袭勋戚。甲申之变，有降贼之议，后为清所杀。'},
  {id:'zhangWeixian', name:'张维贤', pos:'英国公', faction:'勋贵', persona:'able', ability:52, loyalty:55, graft:35,
   bio:'张维贤，英国公，掌后军都督府。崇祯朝勋贵领袖之一，己巳勤王时督京营。'},
  {id:'liGuozhen', name:'李国桢', pos:'襄城伯·京营提督', faction:'勋贵', persona:'able', ability:60, loyalty:48, graft:45,
   bio:'李国桢，襄城伯。甲申提督京营，城破后或云自尽、或云降贼，记载不一。'},
  {id:'wangYongzuo', name:'王永祚', pos:'司礼监太监', faction:'宦官', persona:'eunuch', ability:58, loyalty:60, graft:42,
   bio:'王永祚，崇祯朝司礼监太监，曾提督东厂，与曹化淳先后柄内。'},
  {id:'mengZhao', name:'孟炤', pos:'东厂提督太监', faction:'宦官', persona:'eunuch', ability:56, loyalty:58, graft:48,
   bio:'孟炤，崇祯朝提督东厂，掌缉访。厂卫耳目盛衰，多系其人之用舍。'},
  {id:'xiongWencan', name:'熊文灿', pos:'福建巡抚（候任）', faction:'中立', persona:'able', ability:71, loyalty:58, graft:38, born:1575,
   bio:'熊文灿，字心开，贵州永宁卫人，籍四川泸县。万历三十五年进士。崇祯初巡抚福建，抚郑芝龙、平海氛；后拜兵部尚书、总理五省军务，主抚张献忠。献忠谷城复叛，文灿逮问弃市。'},
  {id:'zhuDadian', name:'朱大典', pos:'山东巡抚（候任）', faction:'中立', persona:'able', ability:73, loyalty:78, graft:45, born:1581,
   bio:'朱大典，字延之，浙江金华人。万历四十四年进士。崇祯朝巡抚山东、凤阳，御流寇有功。其人用法苛酷、性好货贿，然临大节不可夺——后守金华，城破举火自焚，阖门同殉。'},
  /* —— v191 增补史实文武（玩家点名：周遇吉、赵率教） —— */
  {id:'zhouyj', name:'周遇吉', pos:'山西参将（候任）', faction:'军门', persona:'martyr', ability:80, loyalty:92, graft:8,
   bio:'周遇吉，字萃庵，辽东锦州人。生年不详。勇而多谋，崇祯间累官山西总兵。十七年，李自成陷太原，遇吉退守宁武关，以数千卒拒贼数十万，血战十余日，火药用尽，开城门奋刀巷战，身被数创，马蹶被执，缚于高竿射杀，阖门自焚。贼屠宁武，相谓曰「他镇复有一周总兵，吾属安得到此」——其后过保定、居庸，皆不战而下。赠太保，谥忠武。'},
  {id:'zhaosj', name:'赵率教', pos:'山海关总兵（候任）', faction:'军门', persona:'martyr', ability:76, loyalty:85, graft:12,
   bio:'赵率教，字明龙，陕西人，籍辽东。生年不详。崇祯元年移镇山海关。二年己巳之变，后金兵入塞，率教率五千骑星夜驰援遵化，至三屯营，守将不纳，遂西进，遇伏于遵化城下，中流矢阵亡，全军尽殁。赠太子少师。'},
  {id:'caobj', name:'曹变蛟', pos:'辽东副将（候任）', faction:'军门', persona:'martyr', ability:78, loyalty:84, graft:10, born:1609,
   bio:'曹变蛟，曹文诏从子。少年随军，勇冠诸将，数破流寇，累官大同总兵。十四年从洪承畴援锦州，兵败困守松山。十五年秋，侦知虏酋亲至，夜率敢死士直突御营，杀伤甚众，几获皇太极，中创而还。未几城陷，与洪承畴同被执，不屈死之。'},
  {id:'huangdg', name:'黄得功', pos:'凤阳参将（候任）', faction:'军门', persona:'martyr', ability:77, loyalty:85, graft:15,
   bio:'黄得功，字虎山，辽东人，籍京卫。起于行伍，骁勇善战，军中号「黄闯子」。剿贼江北，所向有功，弘光朝封靖南伯，镇庐州。左梦庚降清，得功力拒之。弘光二年，清兵渡江，迎战荻港，臂伤，自度不济，拔箭刺喉而死——部曲闻之，皆痛哭散去。'},
  {id:'hetj', name:'何腾蛟', pos:'贵州学政（候任）', faction:'中立', persona:'martyr', ability:73, loyalty:88, graft:10,
   bio:'何腾蛟，字云从，贵州黎平人。天启元年举人。崇祯末巡抚湖广。弘光亡，奉表隆武，督师湘楚，收李锦、高一功等闯营余部为「忠贞营」抗清，残疆赖以支柱。永历三年，湘潭兵败被执，绝食七日，缢于流水桥畔。'},
  {id:'duyx', name:'堵胤锡', pos:'长沙知府（候任）', faction:'中立', persona:'martyr', ability:75, loyalty:88, graft:8,
   bio:'堵胤锡，字仲缄，号牧游，南直无锡人。崇祯十年进士。历官长沙知府、湖广参政。隆武间巡抚湖广，躬入贼垒，说李锦、高一功联明抗清，荆湘一线赖以支柱。永历三年，呕血卒于浔州军次。'},
  {id:'quss', name:'瞿式耜', pos:'户科给事中', faction:'东林', persona:'martyr', ability:78, loyalty:92, graft:4, born:1590,
   bio:'瞿式耜，字起田，号稼轩，南直常熟人。万历四十四年进士。崇祯初官户科给事中，以建言下诏狱。永历朝留守桂林，城数陷而数复。四年桂林破，端坐府中，与张同敞同执，赋诗唱和月余，同日就义于仙鹤岩下。'},
  {id:'chenZZ', name:'陈子壮', pos:'原礼部侍郎（在籍）', faction:'中立', persona:'martyr', ability:75, loyalty:90, graft:5,
   bio:'陈子壮，字集生，号秋涛，广东南海人。万历四十七年探花。崇祯朝累官礼部侍郎，以议宗室事忤旨下狱除名。弘光时起故官；永历元年与陈邦彦、张家玉起兵广东，兵败被执，锯刑殉国，阖门同殉。'},
  {id:'zhangGW', name:'张国维', pos:'兵部主事', faction:'中立', persona:'martyr', ability:74, loyalty:86, graft:8,
   bio:'张国维，字九一，号玉笥，浙江东阳人。天启二年进士。崇祯朝巡抚应天，治水有声。鲁王监国，以兵部尚书督师钱塘。绍兴破，衣冠赴水死。'},
  {id:'wanYJ', name:'万元吉', pos:'南京职方主事', faction:'中立', persona:'martyr', ability:74, loyalty:88, graft:6,
   bio:'万元吉，字吉人，江西南昌人。天启五年进士。历官南京职方主事、赣州巡抚。隆武二年守赣州，孤城拒清半年，城破赴水死——城中尸相枕藉，无一降者。'},
  {id:'chenQY', name:'陈奇瑜', pos:'延绥巡抚（候任）', faction:'中立', persona:'able', ability:68, loyalty:65, graft:30,
   bio:'陈奇瑜，字玉铉，山西保德人。万历四十四年进士。崇祯五年总督五省军务，击贼屡捷。七年，困李自成等于车厢峡，轻信伪降纵之出险，贼复大炽，坐罪遣戍。明亡不仕清，顺治五年以藏书事见杀。'},
  {id:'weiZD', name:'魏藻德', pos:'翰林院修撰', faction:'中立', persona:'scholar', ability:70, loyalty:25, graft:55,
   bio:'魏藻德，字师令，顺天通州人。崇祯十三年状元。十六年骤进首辅，帝欲其督饷，辞以书生不习兵。甲申城破，即降李自成，为刘宗敏拷掠索银，夹脑而死——新朝状元，晚节如此。'},
  {id:'liJT', name:'李建泰', pos:'大学士（在籍）', faction:'浙党', persona:'scholar', ability:62, loyalty:30, graft:50,
   bio:'李建泰，字复余，山西曲沃人。天启五年进士。十七年正月，以大学士代帝亲征，甫出都，闻曲沃陷，惊悸坠马，顿兵保定。城陷降贼，复降清，寻以通姜瓖事诛。'},
  {id:'liuZQ', name:'刘泽清', pos:'山东参将（候任）', faction:'军门', persona:'able', ability:63, loyalty:28, graft:60,
   bio:'刘泽清，字鹤洲，山东曹县人。行伍出身，恇怯善走，遇贼辄避，然善自结纳，弘光朝封东平伯，列四镇之一。乙酉清兵至，即举众降。顺治六年，以通叛谋诛。'},
  {id:'gaoJ', name:'高杰', pos:'潼关守备（候任）', faction:'军门', persona:'able', ability:70, loyalty:38, graft:55,
   bio:'高杰，字英吾，陕西米脂人。初从李自成，为其先锋，后携邢氏来降。弘光朝封兴平伯，列四镇。性骄悍，兵过扬州，几激民变。二年，会睢州总兵许定国，醉中为其所杀。'},
];

/* 朝堂风波 / 后宫妃嫔 / 治世危机（V44） */
const COURT_STORMS = [
  {id:'cs_party', title:'台谏交章互劾', text:'东林与浙党言官同日上疏，互相指为奸邪。留中则两边骂你和稀泥；偏袒则党争立炽。',
   choices:[
     {t:'召对两造，各责二十', hint:'两边各打五十，皇威+2，两派忠心互损', effect:{authority:+2, wenguan:-2}, storm:'spank'},
     {t:'偏听清流', hint:'东林感奋，浙党衔恨', effect:{wenguan:+3}, loy:{faction:'东林', delta:4, opposite:'浙党'}},
     {t:'遣厂卫密查谁先构陷', hint:'厂卫−3，或得实据', effect:{intel:-3, energy:-4}, storm:'cw'},
   ]},
  {id:'cs_graft', title:'部院墨吏东窗', text:'户科给事中风闻某部胥吏与堂官子弟开矿分肥。涉事者后台不软。',
   choices:[
     {t:'着厂卫提讯', hint:'厂卫−2 · 可得赃银入内帑', effect:{intel:-2, energy:-3}, storm:'seize'},
     {t:'交都察院自查', hint:'多半不了了之，文官+1', effect:{wenguan:+1, energy:-2}},
     {t:'留中不发', hint:'省事，民心微损', effect:{people:-2, energy:+2}},
   ]},
  {id:'cs_yuan', title:'边将乞饷鼓噪', text:'关宁军中流言：太仓欠饷三月。有人欲缚催饷官。',
   choices:[
     {t:'发内帑救急', hint:'内帑−15，军心+5', effect:{neichu:-15, army:+5}},
     {t:'斩一煽动者以徇', hint:'军心−4，皇威+2', effect:{army:-4, authority:+2}},
     {t:'遣中使抚谕', hint:'宦官+2，文官−2，军心+2', effect:{eunuch:+2, wenguan:-2, army:+2, energy:-3}},
   ]},
  {id:'cs_speech', title:'狂生拦舆投书', text:'一诸生拦驾投书，痛骂「君门万里、贿赂公行」。侍卫欲拿办。',
   choices:[
     {t:'收书细览，赦其狂', hint:'民心+4，文官+2，皇威−1', effect:{people:+4, wenguan:+2, authority:-1}},
     {t:'廷杖三十，驱逐回籍', hint:'皇威+2，民心−3', effect:{authority:+2, people:-3}},
     {t:'下诏狱慢慢审', hint:'厂卫+1，清议寒心', effect:{intel:+1, wenguan:-4}},
   ]},
  {id:'cs_eunuch', title:'内臣争掌东厂', text:'两名太监争提督东厂，各进密疏互讦。',
   choices:[
     {t:'择忠谨者任之', hint:'厂卫+4，宦官+2', effect:{intel:+4, eunuch:+2, energy:-3}, storm:'pickCW'},
     {t:'两罢，暂由锦衣兼理', hint:'厂卫−2，文官+2', effect:{intel:-2, wenguan:+2}},
     {t:'各打五十，照旧共事', hint:'内廷不稳', effect:{eunuch:-3, energy:-2}},
   ]},
  {id:'cs_xungui', title:'勋贵请复庄田', text:'某公侯请复天启朝所籍庄田。户部抗疏不可。',
   choices:[
     {t:'驳回', hint:'勋贵−4，文官+3', effect:{xungui:-4, wenguan:+3}},
     {t:'折银补偿，不还田', hint:'国库−20，勋贵+2', effect:{treasury:-20, xungui:+2}},
     {t:'准复一半', hint:'两边半骂', effect:{xungui:+1, wenguan:-3, people:-2}},
   ]},
  {id:'cs_keju', title:'落榜举子哄闹', text:'落榜者聚众哄于礼部门，斥关节。',
   choices:[
     {t:'诏复审墨卷二十份', hint:'精力−6，民心+3', effect:{energy:-6, people:+3, wenguan:-1}},
     {t:'锦衣驱散', hint:'厂卫−1，民心−4', effect:{intel:-1, people:-4}},
     {t:'许下科广额', hint:'国库−10，士林稍安', effect:{treasury:-10, wenguan:+2}},
   ]},
  {id:'cs_border', title:'细作报虏谋秋犯', text:'厂卫细作报：敌于边外集粮。或虚或实。',
   choices:[
     {t:'增戍戒备', hint:'国库−15，军心+3，虏势−0.03', effect:{treasury:-15, army:+3, enemyRate:-0.03}},
     {t:'再探核实', hint:'厂卫−3，得实则安', effect:{intel:-3, energy:-3}},
     {t:'恐是诈谋，勿动', hint:'省钱，若果犯边则危', effect:{energy:+2, enemyRate:+0.02}},
   ]},
  {id:'cs_gentry', title:'江南抗粮呈文', text:'苏松士绅联名请减赋。不减则漕粮迟，减则太仓空。',
   choices:[
     {t:'小幅蠲免', hint:'国库−25，士绅+5，民心+2', effect:{treasury:-25, gentry:+5, people:+2}},
     {t:'严旨催征', hint:'士绅−6，岁入指望略增', effect:{gentry:-6, treasury:+15}},
     {t:'派厂卫查谁主谋', hint:'厂卫−2，士绅−3', effect:{intel:-2, gentry:-3}},
   ]},
  {id:'cs_harem', title:'宫人传出流言', text:'街巷传言某妃有异志。或是宫争，或是外人构陷。',
   choices:[
     {t:'着司礼密讯', hint:'宦官+2，后宫−3', effect:{eunuch:+2, harem:-3, energy:-4}},
     {t:'不问，禁中外妄议', hint:'皇威+1', effect:{authority:+1}},
     {t:'贬涉事宫人', hint:'后宫−5，以儆效尤', effect:{harem:-5}},
   ]},
  {id:'cs_bi', once:1, title:'毕自严哭穷太仓', text:'户部尚书毕自严跪奏：太仓不足三月之支，九边坐催如雨。言官却劾其「持筹无术」。',
   who:'bi',
   choices:[
     {t:'温言慰勉，发内帑济饷', hint:'内帑−20→军心+4，毕自严忠心+', effect:{neichu:-20, army:+4}, loy:{id:'bi', delta:6}},
     {t:'严旨督征，不许哭穷', hint:'皇威+2，户部寒心', effect:{authority:+2, wenguan:-3}, loy:{id:'bi', delta:-5}},
     {t:'命科道会同清核钱粮', hint:'精力−5，或得实数', effect:{energy:-5, treasury:+8}},
   ]},
  {id:'cs_xu', once:1, title:'徐光启请开历局', text:'礼部侍郎徐光启再疏：会通中西，修历造炮，不可再缓。部分礼官斥为「用夷变夏」。',
   who:'xu',
   choices:[
     {t:'准开历局，拨银', hint:'国库−20，外夷+3，徐光启感奋', effect:{treasury:-20, foreign:+3, army:+2}, loy:{id:'xu', delta:8}},
     {t:'只修历，不涉火器', hint:'折中', effect:{foreign:+1, wenguan:+1}, loy:{id:'xu', delta:3}},
     {t:'留中缓议', hint:'省银，西学机缘再误', effect:{energy:+2}, loy:{id:'xu', delta:-4}},
   ]},
  {id:'cs_qinly', once:1, if:S=>!S.nmMode&&!S.nanming, title:'秦良玉请勤王', text:'石柱女帅秦良玉遣使入京：白杆兵愿北上勤王，请饷请驿。勋贵讽「妇人干政」。',
   who:'qinly',
   choices:[
     {t:'准勤王，发饷迎劳', hint:'国库−25，军心+6，秦良玉忠+', effect:{treasury:-25, army:+6}, loy:{id:'qinly', delta:10}},
     {t:'厚赏虚衔，暂缓出兵', hint:'省饷，军门微怨', effect:{treasury:-8, xungui:+2}, loy:{id:'qinly', delta:-2}},
     {t:'婉拒，令其镇守西南', hint:'西南稳，京师少一支援', effect:{fanbu:+2, army:-1}},
   ]},
  {id:'cs_yuan2', once:1, if:S=>{const o=(S.officials||[]).find(x=>x.id==='yuan');return !!(o&&!o.dead);}, title:'袁崇焕乞尚方', text:'蓟辽督师袁崇焕密请尚方剑以便宜行事。阁臣忧其权重，军门盼其专任。',
   who:'yuan',
   choices:[
     {t:'赐尚方，专任辽事', hint:'军心+5，文官−4，袁忠+', effect:{army:+5, wenguan:-4, authority:+2}, loy:{id:'yuan', delta:8}, flag:'shangfang'},
     {t:'许便宜，不许专杀', hint:'折中', effect:{army:+2, wenguan:-1}, loy:{id:'yuan', delta:3}},
     {t:'不赐，兵权归部', hint:'清议安，边将束手', effect:{wenguan:+3, army:-4}, loy:{id:'yuan', delta:-6}},
   ]},
  {id:'cs_dongchang', once:1, title:'东厂提督互讦', text:'曹化淳与孟炤（或王永祚）为东厂差遣先后密疏互讦。厂卫耳目系于用谁。',
   who:'cao',
   choices:[
     {t:'用忠谨者掌厂', hint:'厂卫+5，宦官+2', effect:{intel:+5, eunuch:+2, energy:-3}, storm:'pickCW'},
     {t:'两人分权，互相监视', hint:'内廷不稳，耳目反增', effect:{intel:+2, eunuch:-3}},
     {t:'交外廷会勘', hint:'文官+3，厂卫−3', effect:{wenguan:+3, intel:-3}},
   ]},
  {id:'cs_wen', once:1, if:S=>{const o=(S.officials||[]).find(x=>x.id==='wen');return !!(o&&!o.dead);}, title:'温体仁攻钱谦益', text:'温体仁疏攻钱谦益「结党」。东林愤然，浙党称快——科场旧怨又翻出。',
   who:'wen',
   choices:[
     {t:'两罢，以息党争', hint:'两边忠心互损，皇威+2', effect:{authority:+2, wenguan:-2}, loy:{faction:'东林', delta:-3, opposite:'浙党'}},
     {t:'护东林，斥温疏', hint:'东林感奋', effect:{wenguan:+3}, loy:{faction:'东林', delta:5, opposite:'浙党'}},
     {t:'留中，遣厂卫密访', hint:'厂卫−2', effect:{intel:-2, energy:-4}, storm:'cw'},
   ]},

  /* ———— 后期朝堂风波（崇祯五六年后渐出） ———— */
  {id:'cs_gechen', once:1, if:S=>(S.year||1627)>=1631, title:'阁臣相倾，廷议汹汹', text:'两位阁臣因票拟之权互讦：一疏劾对方「徇私纳贿」，一疏讦其「阴结言官」。廷臣各附一帜，六部为之分裂。留中则两造益怒，发抄则朝局大震。',
   choices:[
     {t:'各罚俸三月，谕令和衷', hint:'皇威+2——和衷之谕，人人自危', effect:{authority:+2, wenguan:-2}},
     {t:'罢其一以谢清议', hint:'文官+2——去一人而安两造，被罢者之党衔之', effect:{wenguan:+2, authority:-1}, loy:{faction:'东林', delta:-3, opposite:'浙党'}},
     {t:'召阁臣面质，穷治构陷', hint:'精力−6、耳目−2——水落石出，朝局稍清', effect:{energy:-6, intel:-2, wenguan:+2}},
   ]},
  {id:'cs_fushe2', if:S=>(S.year||1627)>=1632, title:'复社攻讦执政', text:'复社诸生刊刻檄文，遍数执政之失，传播都下。执政请禁毁檄文、究主使；言官则谓：防民之口，甚于防川。',
   choices:[
     {t:'禁毁檄文，究主使姓名', hint:'文官−5、皇威+2——檄文愈禁愈传', effect:{wenguan:-5, authority:+2, gentry:-2}},
     {t:'置不问，视其动静', hint:'耳目+1、精力−2——清议愈炽，执政衔之', effect:{intel:+1, energy:-2, wenguan:+1}},
     {t:'召复社领袖赐茶，善言慰之', hint:'文官+3——王者之度，能容物议', effect:{wenguan:+3, authority:-1}},
   ]},
  {id:'cs_yangkou', if:S=>Object.values((S.forces&&S.forces.rebels)||{}).some(r=>(r.men||0)>=5), title:'言官劾督师养寇自重', text:'给事中劾前方督师：拥兵数万，糜饷百万，而流寇愈剿愈多——非不能剿，不肯剿也，养寇以为富贵之资。督师抗疏自辩，请遣科臣察核。',
   choices:[
     {t:'遣科臣赴军前察核', hint:'耳目−2、军心−2——察核未毕，军心已摇', effect:{intel:-2, army:-2, energy:-3}},
     {t:'温旨慰督师，责言官妄言', hint:'军心+3、文官−3——将在外，君命有所不受', effect:{army:+3, wenguan:-3}},
     {t:'易将，召督师回京质对', hint:'军心−4、皇威+2——临敌易将，兵家大忌', effect:{army:-4, authority:+2}},
   ]},
  {id:'cs_kean', if:S=>(S.year||1627)>=1633, title:'科场关节大案', text:'会试放榜，有士子以关节中式，事泄，舆论大哗。涉事房师乃阁臣门生。穷治则撼动座主，姑息则寒士离心——限期三科之前，此案必结。',
   choices:[
     {t:'命刑部穷治，毋避权贵', hint:'文官+3、精力−5——穷治到底，阁臣不安', effect:{wenguan:+3, energy:-5, authority:+1}},
     {t:'着礼部复试中式者', hint:'国库−8、文官+2——复试得实，关节自明', effect:{treasury:-8, wenguan:+2}},
     {t:'罚俸了事，勿起大狱', hint:'文官−4——寒士之口，自此难箝', effect:{wenguan:-4, people:-2}},
   ]},
  {id:'cs_zongshi2', if:S=>(S.year||1627)>=1634, title:'宗室殴辱有司', text:'某府将军倚宗室之贵，殴辱知府、抢夺民女。法司以「议亲」之典请旨：治罪则伤天家之亲，不治则法令扫地。',
   choices:[
     {t:'削其禄米，锢之高墙', hint:'皇威+3、勋贵−3——王子犯法，庶民称快', effect:{authority:+3, xungui:-3, people:+3}},
     {t:'遣中官切责，薄罚了事', hint:'勋贵+2、民心−3——议亲之典，小民齿冷', effect:{xungui:+2, people:-3, wenguan:-2}},
     {t:'下法司依律拟罪', hint:'文官+3、勋贵−5——法司敢拟，宗室大哗', effect:{wenguan:+3, xungui:-5}},
   ]},
  {id:'cs_zhongzhi', if:S=>(S.year||1627)>=1632, title:'中旨外泄，廷臣哗然', text:'昨夜宫中中旨，今晨已为外廷传抄。司礼监奏：必是近侍受贿漏泄。言官则谓：中旨不经票拟，本非善政，何讳之有？',
   choices:[
     {t:'着东厂密查漏泄之人', hint:'耳目−2、宦官+2——缇骑入宫，人人自危', effect:{intel:-2, eunuch:+2, wenguan:-3}},
     {t:'此后中旨必经内阁', hint:'文官+4、宦官−4——票拟之权，还之政府', effect:{wenguan:+4, eunuch:-4}},
     {t:'两者皆不问，静以镇之', hint:'精力+2——不究漏者，亦不改制', effect:{energy:+2}},
   ]},
  {id:'cs_gongwei', if:S=>(S.year||1627)>=1632 && (S.haremLadies||[]).some(l=>l.id==='hz_tian'&&!l.dead) && (S.haremLadies||[]).some(l=>l.id==='hz_zhou'&&!l.dead), title:'宫闱流言起于外', text:'都下忽传：贵妃外家请田请宅，中宫之亲反不及。流言起于何人，或曰宦者，或曰外戚家奴。六宫闻之，皆有戒心。',
   choices:[
     {t:'谕外戚一体裁抑，毋得恃宠', hint:'后宫+2、勋贵−2——六宫肃然，外戚敛手', effect:{harem:+2, xungui:-2}},
     {t:'访拿造言之人，正其欺君', hint:'耳目−2、皇威+2——流言虽息，人心已惑', effect:{intel:-2, authority:+2, harem:-2}},
     {t:'宫中事宫中自了，勿烦外廷', hint:'后宫−3——掖廷之隙，自此渐深', effect:{harem:-3, energy:+1}},
   ]},
];

const HAREM_LADIES = [
  {id:'hz_zhou', name:'周皇后', title:'中宫', favor:70, portrait:'hf_hz_zhou', bio:'周皇后，苏州人。天启末选为信王妃，崇祯即位册后。性节俭，尝戒帝勿轻戮言官。甲申城破殉国。'},
  {id:'hz_tian', name:'田贵妃', title:'贵妃', favor:62, portrait:'hf_hz_tian', bio:'田贵妃，陕西人。慧丽知书，宠冠后宫，然与周后有隙。崇祯十五年薨。'},
  {id:'hz_yuan', name:'袁贵妃', title:'贵妃', favor:55, portrait:'hf_hz_yuan', bio:'袁贵妃，崇祯朝贵妃，侍帝较久，宠亚于田。甲申后下落史载不一。'},
  {id:'hz_wang', name:'王皇后（信邸时）', title:'先逝', favor:0, dead:true, portrait:'hf_hz_wang', bio:'信王时王妃，早逝。帝追念之。'},
  {id:'hz_shen', name:'沈常在', title:'常在', favor:40, portrait:'hf_hz_shen', bio:'沈氏，常在。明宫女官秩：妃、嫔、贵人、常在、答应。「常在」史有其制，而崇祯掖廷低位女官多佚名。沈氏以歌舞入选，出身寒微，无外家奥援——游戏虚构姓名，示掖廷层级。'},
  {id:'hz_li', name:'李选侍', title:'移宫案余波', favor:35, portrait:'hf_lady_1', bio:'移宫案余波：选侍名分之争，令帝深知宫闱亦可乱政——三大案殷鉴不远。'},
];

/* 后期随机纳妃姓名池（低位女官，史多佚名） */
const HAREM_NAME_POOL = [
  {name:'张答应', title:'答应'}, {name:'王贵人', title:'贵人'}, {name:'李常在', title:'常在'},
  {name:'陈答应', title:'答应'}, {name:'赵贵人', title:'贵人'}, {name:'刘常在', title:'常在'},
  {name:'杨答应', title:'答应'}, {name:'黄贵人', title:'贵人'}, {name:'周常在', title:'常在'},
  {name:'吴答应', title:'答应'}, {name:'徐贵人', title:'贵人'}, {name:'孙常在', title:'常在'},
];

const HAREM_EVENTS = [
  {id:'he_land', title:'贵妃外家求田', text:'田贵妃外家请赐畿辅庄田。户部与后宫各执一词。',
   choices:[
     {t:'折银不准田', hint:'内帑−10，后宫+2，文官+1', effect:{neichu:-10, harem:+2, wenguan:+1}},
     {t:'薄赐数顷', hint:'后宫+5，民心−3', effect:{harem:+5, people:-3}},
     {t:'严拒', hint:'后宫−6，文官+3', effect:{harem:-6, wenguan:+3}},
   ]},
  {id:'he_rival', title:'中宫与贵妃失和', text:'周后与田妃仪节之争传到外廷。',
   choices:[
     {t:'召二人温谕', hint:'精力−5，后宫+3', effect:{energy:-5, harem:+3}},
     {t:'抑贵妃以尊中宫', hint:'后宫结构稳，田党怨', effect:{harem:+1, authority:+1}},
     {t:'不问家事', hint:'后宫−4', effect:{harem:-4}},
   ]},
  {id:'he_heir', title:'皇嗣不安之忧', text:'太医密奏：中宫有喜兆未稳。宫中禁忌甚多。',
   choices:[
     {t:'赦天下死罪一等祈福', hint:'民心+3，国库−15', effect:{people:+3, treasury:-15, harem:+2}},
     {t:'静养，毋事张扬', hint:'后宫+2', effect:{harem:+2}},
     {t:'责太院加意诊视', hint:'精力−3', effect:{energy:-3, harem:+1}},
   ]},
  {id:'he_san', title:'三大案旧档重翻', text:'有人重提梃击、红丸、移宫，欲做文章。',
   choices:[
     {t:'诏：往事不论', hint:'皇威+2，文官−2', effect:{authority:+2, wenguan:-2}},
     {t:'交史官存照，不许借题', hint:'文官+2', effect:{wenguan:+2, energy:-3}},
     {t:'严查谁翻旧案', hint:'厂卫−2', effect:{intel:-2, eunuch:+1}},
   ]},
  {id:'he_favor', title:'帝久不御中宫', text:'司礼委婉进言：中宫寂寞，外廷已有窃议。',
   choices:[
     {t:'即日进中宫', hint:'精力−6，后宫+6', effect:{energy:-6, harem:+6}, storm:'favorZhou'},
     {t:'赐物慰之', hint:'内帑−8，后宫+2', effect:{neichu:-8, harem:+2}},
     {t:'国事方殷，勿扰', hint:'后宫−5', effect:{harem:-5}},
   ]},
  {id:'he_witch', title:'巫蛊流言', text:'宫中搜出厌胜之物，真伪难辨。',
   choices:[
     {t:'厂卫穷治', hint:'厂卫−4，后宫−5，或得安定', effect:{intel:-4, harem:-5, energy:-5}},
     {t:'焚物，不许再言', hint:'后宫+1，皇威+1', effect:{harem:+1, authority:+1}},
     {t:'罪启事者', hint:'压下风波，隐患仍在', effect:{eunuch:-2}},
   ]},
];

const ZHISHI_EVENTS = [
  {id:'zs_remnant', title:'残清扰边', text:'辽东既复，漠北残部仍时有游骑犯边。边臣请饷请马。',
   choices:[
     {t:'增饷缮堡', hint:'国库−30，军心+3，虏势↓', effect:{treasury:-30, army:+3, enemyRate:-0.04}},
     {t:'以辽屯养兵', hint:'粮−12，军心+1', effect:{grain:-12, army:+1}},
     {t:'坚壁清野，不浪战', hint:'省钱，边民苦', effect:{people:-2, energy:-2}},
   ]},
  {id:'zs_xungui', title:'勋贵坐大', text:'中兴之后，勋贵请扩京营名额、复庄田。外廷忧尾大。',
   choices:[
     {t:'裁抑勋贵', hint:'勋贵−6，皇威+3', effect:{xungui:-6, authority:+3, wenguan:+2}},
     {t:'小惠羁縻', hint:'国库−20，勋贵+3', effect:{treasury:-20, xungui:+3}},
     {t:'引厂卫监视', hint:'厂卫−3，勋贵−2', effect:{intel:-3, xungui:-2}},
   ]},
  {id:'zs_sea', title:'开海与士绅之争', text:'市舶日盛，江南士绅请加税于番货；海商行贿求减。',
   choices:[
     {t:'均平抽分', hint:'国库+20，士绅+2，外夷−1', effect:{treasury:+20, gentry:+2, foreign:-1}},
     {t:'厚商薄绅', hint:'国库+12，士绅−4，外夷+3', effect:{treasury:+12, gentry:-4, foreign:+3}},
     {t:'交户部与市舶会议', hint:'精力−4，略有折中', effect:{energy:-4, treasury:+8}},
   ]},
  {id:'zs_flood', title:'黄河再决口', text:'中兴数年，河工稍懈。今年秋汛，黄河北岸又溃。灾民拥向临近州县。',
   choices:[
     {t:'发帑大修', hint:'国库−35，粮−10，民心+5', effect:{treasury:-35, grain:-10, people:+5}},
     {t:'工部与地方合办', hint:'国库−18，士绅−2，民心+2', effect:{treasury:-18, gentry:-2, people:+2, energy:-4}},
     {t:'先赈后议工', hint:'粮−20，民心+3，皇威−1', effect:{grain:-20, people:+3, authority:-1}},
   ]},
];


/* 魏忠贤案：四派系汇报 */
const WEI_REPORTS = [
  {who:'文官·都察院', text:'魏忠贤以司礼秉笔兼领东厂，生祠遍天下，号称九千岁。杨涟、左光斗之死，天下冤之。若不除此獠，圣德无以昭于四海！'},
  {who:'东林·内阁中书', text:'阉党盘根错节，五虎五彪皆其爪牙。然除恶务尽亦须缓急：先夺其柄，再穷其党，则朝廷不伤元气。'},
  {who:'军门·辽东军中报', text:'军中不问朝局，只问粮饷。天启年间辽饷虽不宽裕，催督尚算得力。魏阉一倒，谁来替我们催银子？'},
  {who:'宦官·曹化淳密奏', text:'奴婢斗胆：大行皇帝灵前，曾有一句"忠贤……可计大事"传出。是嘱托还是无奈，奴婢不敢断。九千岁待奴婢们有恩，然奴婢是皇家的奴婢，不是魏家的。陛下若要办他，奴婢……有他这些年的账。'},
];

const WEI_CHOICES = [
  {id:'kill', text:'雷霆手段：贬谪凤阳，密令逮治',
   hint:'文官、东林称快，民心振奋。但阉党树倒，催饷体系随之崩塌，宫中亦有人心寒。',
   effect:{wenguan:+12, donglin:1, people:+8, eunuch:-15, army:-5, moneySystem:'broken', wei:'dead'}},
  {id:'press', text:'敲打驯服：夺其东厂，留其催饷',
   hint:'面子上削了权，里子留他用。他可能表面顺从——也可能怀恨在心，这笔账以后算。',
   effect:{wenguan:+4, eunuch:-6, army:+3, wei:'pressed'}},
  {id:'keep', text:'隐忍安抚：一切照旧，徐图后计',
   hint:'朝政平稳，辽饷有着。但天下士人会戳你的脊梁骨，清流离心。',
   effect:{wenguan:-8, people:-5, eunuch:+10, army:+5, wei:'kept'}},
];

/* 朝会奏折池（每条有选项与效果） */
const MEMORIALS = [
  {id:'tax', from:'户部', title:'加征辽饷之议', if:S=>(S.taxRate||2)<3,
   text:'辽东军费孔急，户部请每亩加征三厘。加，则百姓叫苦；不加，则关宁断饷。太仓与辽西，只能顾一头。',
   choices:[
     {t:'准奏加征', hint:'太仓可支三月，乡间已有怨声——此后税则转为【加派】', effect:{treasury:+80, people:-8, gentry:-5}, fn:s=>{ s.taxRate=3; }},
     {t:'暂不加征', hint:'乡间稍宽，边镇望饷而叹', effect:{people:+4, army:-6}},
     {t:'向士绅劝捐', hint:'盐商大贾未免叫苦，市井称快', effect:{treasury:+40, gentry:-10, people:+2}},
   ]},
  {id:'drought', from:'钦天监·陕西巡按', title:'陕北大旱急报',
   text:'延安府数月不雨，赤地千里，饥民掘观音土、食蓬草。户部请发太仓急赈——只是这笔银子出得京城，沿途司、府、州、县层层过手，到延安还能剩几成？',
   choices:[
     {t:'发太仓六十万赈灾', hint:'国库-60。经外廷层层过手——满朝贪墨越重，到账越少', effect:{treasury:-60, people:+12, shaanxi:-1, flag_droughtDone:true}, leak:'full'},
     {t:'发内帑二十万，遣中使押赈', hint:'内帑-20、国库-20、文官-3。内臣直达灾区，一两是一两——但绕过外廷，言官必交章论劾', effect:{neichu:-20, treasury:-20, people:+12, shaanxi:-1, wenguan:-3, flag_droughtDone:true}},
     {t:'发太仓六十万，遣东厂押运', hint:'国库-60、厂卫-2。番役沿途盯梢，官吏不敢过手，折损十成一', effect:{treasury:-60, people:+12, shaanxi:-1, intel:-2, flag_droughtDone:true}, leak:'quarter'},
     {t:'令地方自行筹措', hint:'不动帑不动粮，陕北的火星没人踩', effect:{people:-10, shaanxi:+1}},
   ],
   pool:[
     {t:'太仓三十万、内帑十万，兼遣中使监赈', hint:'国库-30、内帑-10、文官-1。外廷押赈、内臣监之，折损稍减', effect:{treasury:-30, neichu:-10, people:+10, shaanxi:-1, wenguan:-1, flag_droughtDone:true}, leak:'half'},
     {t:'截留陕西本年税粮，就便放赈', hint:'不动库银：民心+8、陕乱-1——但来岁边饷无着：国库-15', effect:{people:+8, shaanxi:-1, treasury:-15, flag_droughtDone:true}},
     {t:'募饥民就食江南，以工代赈', hint:'国库-25。流民得食、江南得人，然千里转徙，死于道者亦多：民心+9、陕乱-1', effect:{treasury:-25, people:+9, shaanxi:-1, flag_droughtDone:true}},
     {t:'责成晋陕士绅捐输，赐爵旌表', hint:'士绅-5、民心+7。富家出粟、贫者疗饥——绅士衔之，清议称善', effect:{gentry:-5, people:+7, shaanxi:-1, flag_droughtDone:true}},
   ]},
  {id:'party', from:'吏部', title:'京察大计',
   text:'六年京察，百官考课。东林与齐楚浙党互相攻讦，名单递到御前，笔笔皆私。',
   choices:[
     {t:'秉公去留，不问派系', hint:'清议称善，两党私下皆有微词', effect:{wenguan:+6, gentry:-2}},
     {t:'偏向东林', hint:'东林弹冠，浙党衔之入骨', effect:{wenguan:+3, eunuch:+2, gentry:-3}, loy:{faction:'东林', delta:5, opposite:'浙党'}},
     {t:'留中不发', hint:'拖过一时，六部人心浮动', effect:{wenguan:-3, energy:+4}},
   ]},
  {id:'fuRec', from:'吏部·文选司', title:'举荐郡守疏', if:S=>typeof _fuRecCand==='function' && !!_fuRecCand(),
   get text(){ const c=(typeof _fuRecCand==='function')?_fuRecCand():null; if(!c) return '郡守之任，吏部谨择其人。';
     const disp=(typeof FU_META==='object'&&FU_META[c.fu]&&(FU_META[c.fu].disp||c.fu))||c.fu;
     return c.fac+'合词上奏：'+disp+'知府 '+c.off.name+' 官声'+(c.off.trait==='贪'?'浊甚，考语下下，民有“破家县令”之谣':'平平，尸位素餐，一郡之事日弛')+'——伏乞陛下黜之。'+c.fac+'举其门生一人，才堪守郡，名在荐剡。<br><br>（准，则其党之人出守'+disp+'；驳，则'+c.off.name+'留任，其党衔之。）'; },
   choices:[
     {t:'准其所荐，即日赴任', hint:'其党之人出守此府——多清循之选；其党好感+2', effect:{wenguan:+1}, fn:s=>{ if(typeof _fuRecApply==='function') _fuRecApply(true); }},
     {t:'荐贤唯亲？驳回', hint:'旧守留任——其党好感-3，悻悻而退', effect:{}, fn:s=>{ if(typeof _fuRecApply==='function') _fuRecApply(false); }},
     {t:'下吏部再核', hint:'事缓则圆——然郡事日弛，民心小损', effect:{people:-1}},
   ]},
  {id:'hongfan', from:'兵部', title:'红夷大炮采购',
   text:'澳门佛郎机人有巨炮，犀利远胜我军旧炮。徐光启旧议：购炮募师，可固辽防。',
   choices:[
     {t:'拨银购炮募葡师', hint:'辽防得利器，清议讥其"用夷变夏"，此后不再议购', effect:{treasury:-50, army:+8, foreign:+5, wenguan:-3, flag_hongpao:1}},
     {t:'火器乃奇技，缓议', hint:'省下真金白银，辽西仍是旧炮', effect:{army:-3, wenguan:+2}},
   ]},
  {id:'salt', from:'户部·盐课司', title:'整顿盐引',
   text:'两淮盐课积弊甚深，盐商与勋贵勾结，岁入不及定额六成。动它，则动了勋贵的钱袋。',
   choices:[
     {t:'雷厉整顿', hint:'太仓立见起色，勋戚之家恨声载道', effect:{treasury:+70, xungui:-6, eunuch:+2}},
     {t:'徐徐图之', hint:'进账有限，骂名也有限', effect:{treasury:+25, xungui:-4}},
     {t:'按下不表', hint:'无人叫好，也无人闹事', effect:{energy:+3}},
   ]},
  {id:'eunuch', from:'内廷', title:'复开内监边镇之议',
   text:'有言官弹劾宦官监军之弊。亦有人进言：文官不可尽信，内臣可为耳目。',
   choices:[
     {t:'遣内臣赴边镇为耳目', hint:'耳目是灵了，外廷骂声一片', effect:{eunuch:+8, wenguan:-8, intel:+1, army:-2}},
     {t:'罢内臣，专任督抚', hint:'外廷称快，宫里冷了下来', effect:{wenguan:+8, eunuch:-8, intel:-1}},
     {t:'内臣照旧，但不许干政', hint:'两边都不甚满意，相安无事', effect:{eunuch:+2, wenguan:-2}},
   ]},
  {id:'coast', from:'福建巡抚', title:'海商与红毛夷',
   text:'海商郑芝龙纵横海上，红毛夷（荷兰）据大员。商民言：海禁一松，白银可来。',
   if:S=>!(S.dominions&&(S.dominions['台湾']||S.dominions['台湾府'])) && !(S.flags&&(S.flags.taiwanRetaken||S.flags._war_taiwanw)) && !(typeof _warFinished==='function' && _warFinished('taiwanw')) && ((typeof zhengInMin==='function')?zhengInMin():true),
   choices:[
     {t:'默许海贸，招抚郑氏', hint:'海疆渐靖、白银日来，言官参你坏祖制', effect:{treasury:+45, foreign:+4, wenguan:-3}},
     {t:'严守祖制海禁', hint:'清议无话说，海上照旧刀头舔血', effect:{wenguan:+3, foreign:-2}},
     {t:'借郑氏之手逐红毛', hint:'以夷制夷，成则两利，败则招祸', effect:{foreign:+2, treasury:+15, army:-2}},
   ]},
  {id:'militia', from:'兵部·五军都督府', title:'整顿京营',
   text:'京营缺额过半，老弱充数，勋贵吃空饷已成惯例。',
   choices:[
     {t:'彻查空额，亲自点验', hint:'京营为之一振，勋贵生怨，人也乏了', effect:{army:+10, xungui:-5, energy:-15}},
     {t:'命兵部自查', hint:'纸面添了兵，营里还是那些老弱', effect:{army:+3, energy:-3}},
     {t:'发内帑补饷，以观后效', hint:'内帑-15，士卒知恩，勋贵照旧伸手', effect:{neichu:-15, army:+7, xungui:-2}},
   ]},
  {id:'artillery', from:'兵部·徐光启', title:'购西炮募炮师',
   text:'徐光启进言：澳门佛郎机人有巨炮，远胜我军旧炮。购炮募师登州，可固辽防。言官已有微词：用夷变夏。',
   choices:[
     {t:'拨银购炮募师', hint:'炮车北行之日，清议哗然——但辽防有望', effect:{treasury:-50, army:+8, foreign:+5, wenguan:-3, flag_xipao:1}},
     {t:'火器乃奇技，缓议', hint:'省钱省事，辽西仍是旧炮', effect:{army:-3, wenguan:+2}},
   ]},
  {id:'canal', from:'工部·河道总督', title:'漕河淤塞请浚',
   text:'会通河淤浅，漕船迟误，京仓渐空。浚河费帑四十万。或言改漕为海，省费而险。',
   choices:[
     {t:'发帑浚河', hint:'漕船一通，京仓渐实；此后数年少见溃口急报', effect:{treasury:-40, grain:+15, people:+2, flag_canalDone:true}},
     {t:'试办海运', hint:'省了河工银子，运河两岸数十万人生计无着', effect:{treasury:-15, grain:+8, gentry:-4, people:-2, flag_canalDone:true}},
     {t:'暂且补水通行', hint:'小钱凑合一年，来年还是淤的——未根治', effect:{treasury:-10, grain:+4}},
   ]},
  {id:'clan', from:'礼部', title:'宗室俸禄逾制',
   text:'宗室繁衍百年，禄米之供数倍于京仓岁入。嘉靖朝御史林润有言：天下之事，极弊而大可虑者，莫甚于宗藩禄廪。亲王郡王之外，将军中尉数以万计。礼部请裁冗禄。',
   choices:[
     {t:'下旨裁减冗禄', hint:'太仓立得纾解，此后每季岁出亦减一截；宗室怨声直达天听', effect:{treasury:+30, xungui:-5, harem:-3, flag_clanCut:2}},
     {t:'只裁旁支，保全近属', hint:'岁出略减，远支宗人寒心', effect:{treasury:+12, xungui:-4, flag_clanCut:1}},
     {t:'祖制不可轻动', hint:'藩王们念佛，户部叫苦', effect:{xungui:+4, treasury:-10}},
   ]},
  {id:'post', from:'兵部·驿递司', title:'裁并天下驿递',
   text:'驿递冗费，岁耗数十万。兵部请裁并驿站、淘汰冗卒，可省十之二三。言官提醒：驿卒失业，恐生他变。',
   choices:[
     {t:'准裁，岁省二十万', hint:'岁入是省了，失业驿卒往何处去？', effect:{treasury:+20, people:-6, shaanxi:+1}},
     {t:'缓裁，先汰老弱', hint:'省得有限，怨气也有限', effect:{treasury:+8, people:-2}},
     {t:'驿递乃血脉，不裁', hint:'驿卒称颂，太仓照旧漏风', effect:{people:+2, wenguan:-2}},
   ]},
  {id:'speech', from:'都察院', title:'请宽言路',
   text:'言官请广开言路、优容直臣；亦有内臣进言：台谏沽名，不可纵之。',
   choices:[
     {t:'下诏求直言', hint:'台谏振奋，弹章雪片飞来，内廷不悦', effect:{wenguan:+6, eunuch:-4, intel:+1}, loy:{faction:'东林', delta:4, opposite:'宦官'}},
     {t:'优容但不纵容', hint:'面面俱圆，锐气渐消', effect:{wenguan:+2, energy:+2}},
     {t:'严绳诽谤朝政者', hint:'朝堂安静了，腹诽多了', effect:{eunuch:+5, wenguan:-8, intel:-1}, loy:{faction:'宦官', delta:4, opposite:'东林'}},
   ]},
  {id:'mines', from:'户部', title:'请开内府山场之利',
   text:'国库日绌，有司请遣内臣开矿监税，以济国用。辅臣谏：此万历朝弊政，开之易，收之难。',
   choices:[
     {t:'遣内臣开矿', hint:'白银来得快，骂名来得更快', effect:{treasury:+40, people:-10, wenguan:-6, eunuch:+4}, loy:{faction:'宦官', delta:5, opposite:'东林'}},
     {t:'弊政不可开', hint:'清议称颂，太仓照旧见底', effect:{wenguan:+4, energy:+2}, loy:{faction:'东林', delta:4, opposite:'宦官'}},
   ]},
  {id:'horse', from:'太仆寺·兵部', title:'马政废弛之患',
   text:'太仆寺草场十不存一，战马缺额逾万。边军以步对骑，每每吃亏。或言开马市于边，或言以茶易马于西番。',
   choices:[
     {t:'发帑复牧场、购战马', hint:'骑兵渐成规模，账上又少一笔', effect:{treasury:-40, army:+5, grain:-5, flag_mazheng:1}},
     {t:'以茶易马，市于西番', hint:'茶马互市两利，藩部日渐亲厚', effect:{treasury:-15, army:+3, foreign:+3}},
     {t:'令边镇自行筹措', hint:'边将叫苦，军中马料愈发掺假', effect:{army:-3, xungui:+2}},
   ]},
  {id:'weave', from:'内府·苏杭织造', title:'织造折色之请',
   text:'内府请增苏杭织造岁额三成，缎匹不由宫中自用，折价变卖入库——名曰“折色”。内廷得银，国库亦得分润；然苏杭机户闻之股栗，每加一匹，皆是民力。',
   choices:[
     {t:'准加三成，折色入库', hint:'国库+25、内廷称意；江南机户苦不堪言', effect:{treasury:+25, harem:+6, people:-6, gentry:-2}},
     {t:'照旧额，不得加派', hint:'机户喘息，内廷抱怨用度寒酸', effect:{harem:-4, people:+2}},
     {t:'减织造两成，以苏民力', hint:'江南颂圣，宫里上下皆有不快', effect:{people:+4, harem:-6, treasury:+8}},
   ]},
  {id:'exam', from:'礼部·都察院', title:'顺天乡试关节案',
   text:'今科顺天乡试，有举子夤缘考官，关节案发，舆论大哗。寒门士子群情激愤，涉事考官颇有背景。',
   choices:[
     {t:'穷治到底，不论何人', hint:'寒门称快，官场人人自危', effect:{people:+5, wenguan:-4, treasury:+10}},
     {t:'罪考官一人，以儆效尤', hint:'雷声大雨点小，清议不甚满意', effect:{people:+2, wenguan:-2}},
     {t:'大事化小，下科加严', hint:'官场松一口气，士林寒心', effect:{wenguan:+3, people:-4}},
   ]},
  {id:'vassal', from:'礼部', title:'福王奏讨盐引赡府',
   text:'福王遣官入奏：旧赐庄田岁入不赡，请赐淮盐引票，以资王府用度。淮盐乃国家正课、辽饷所出——引票一滥，盐法愈坏。廷臣抗疏：亲王食盐有常供，无讨引之例。',
   choices:[
     {t:'准赐盐引', hint:'叔王欢颜，两淮盐课亏一截', effect:{treasury:-50, xungui:+5, wenguan:-4}},
     {t:'减半赐引，余以折银', hint:'宫里说你悭吝，盐法稍得保全', effect:{treasury:-25, xungui:-3, wenguan:-2}},
     {t:'依廷臣之议，驳回', hint:'清议大快，叔王衔恨，内廷冷暖自知', effect:{wenguan:+5, xungui:-8, harem:-4}},
   ]},
  {id:'tuntian', from:'兵部·辽东经略', title:'兴复辽西屯田',
   text:'辽西军屯荒废已久，军食全赖关内转输，一石至边费十石。经略请募民屯田于宁远、锦州之间，且耕且守。',
   choices:[
     {t:'发帑募民屯田', hint:'初年费力，三年后军食半出辽西', effect:{treasury:-30, grain:+18, army:+3, flag_tuntian:true}},
     {t:'令军户自垦，不给牛种', hint:'省了本钱，屯田有名无实', effect:{grain:+8, army:-2}},
     {t:'辽土危险，缓行', hint:'军食照旧千里转输，一粒米十粒价', effect:{treasury:-8, grain:-4}},
   ]},
  {id:'customs', from:'户部·钞关监督', title:'整顿天下钞关',
   text:'运河钞关胥吏层层盘剥，商贾过关十抽二三，课税反而年减。整之则动胥吏饭碗，不整则商路日枯。',
   choices:[
     {t:'撤并苛关，严惩蠹吏', hint:'商路一通百货渐阜，胥吏衙役怨声载道', effect:{treasury:+35, gentry:-3, people:+2, wenguan:+2}},
     {t:'照旧但严核账目', hint:'账面好看了，商人照旧叫苦', effect:{treasury:+12, gentry:-1}},
     {t:'商业末利，不足计较', hint:'关吏念佛，市舶渐稀', effect:{treasury:-8, foreign:-2}},
   ]},
  {id:'drill', from:'兵部', title:'练饷叠加之困', if:S=>(S.taxRate||2)<3,
   text:'辽饷之外复有加派练饷之议——练兵须饷，饷出加派，派重则民变，变又须兵。此局如何拆解？',
   choices:[
     {t:'加派练饷，编练新军', hint:'新军可期，然加派所至，民怨沸腾——此后税则转为【加派】', effect:{treasury:+90, army:+6, people:-10, gentry:-5, shaanxi:+1}, fn:s=>{ s.taxRate=3; }},
     {t:'裁汰冗兵，以省饷练精', hint:'营伍精干了，被裁的兵卒流向山林', effect:{army:+3, treasury:+30, troops:-2, people:-3}},
     {t:'诏停新饷，以固民心', hint:'民间颂仁，军中枵腹如故', effect:{treasury:-40, people:+5, army:-4}},
   ]},
  {id:'enke', from:'礼部', title:'开恩科以收士心',
   text:'新君即位，旧例当开恩科取士。天下士子翘首，东林遗孤亦盼昭雪。',
   choices:[
     {t:'开恩科，为东林冤案昭雪', hint:'天下士子归心，阉党余孽股栗', effect:{treasury:-20, wenguan:+10, people:+5, eunuch:-4}},
     {t:'依常例即可，国库艰难', hint:'省了开销，士林未免失望', effect:{wenguan:-4, treasury:+8}},
   ]},
  {id:'marshal', from:'兵部', title:'辽东将帅之任',
   text:'宁远、锦州防线须大将统筹。廷议或言复起孙承宗，或言专任袁崇焕。',
   if:S=>!(S.flags&&(S.flags.sun||S.flags.yuan)),
   choices:[
     {t:'复起孙承宗督师辽东', hint:'老成谋国，辽人闻之胆壮——议定后不再反复上奏', effect:{army:+8, wenguan:+2, flag_sun:true}},
     {t:'专任袁崇焕，便宜行事', hint:'其人气锐，夸口五年平辽——议定后不再反复上奏', effect:{army:+6, flag_yuan:true}},
     {t:'二人并用，相互策应', hint:'双保险是双保险，钱粮也是双份', effect:{army:+5, treasury:-20, flag_sun:true, flag_yuan:true}},
   ]},
  {id:'palace', from:'工部', title:'三大殿重修之议',
   text:'皇极殿等灾后续建，岁糜百万。国库空虚之际，修还是不修？',
   choices:[
     {t:'诏停大工，以纾民力', hint:'民间称仁，内廷嫌起居局促', effect:{treasury:+40, people:+6, harem:-4}},
     {t:'照旧续建，皇居不可苟简', hint:'宫室巍焕，太仓又空一截', effect:{treasury:-50, harem:+5, wenguan:-2}},
     {t:'缩小规制，缓图完工', hint:'两头凑合，两头不尽兴', effect:{treasury:-20, harem:+2}},
   ]},
  /* —— V44 增补奏疏（史实向 · 抉择有钩） —— */
  {id:'canal2', from:'工部·河道', title:'黄河岁修考成',
   text:'河工已浚数年，工部请立岁修考成：岁拨银十万，溃则罪督抚。言官曰：岁修成例，墨吏又多一敛钱名目。',
   if:S=>!!(S.flags&&S.flags.canalDone),
   choices:[
     {t:'立考成，岁拨十万', hint:'漕运稍安，户部又添常例', effect:{treasury:-10, grain:+6, wenguan:+2}},
     {t:'河工归地方自筹', hint:'省中央帑，地方加派民怨', effect:{people:-4, grain:+2}},
     {t:'裁岁修，有警再议', hint:'省银，溃口风险暗升', effect:{treasury:+8, grain:-4, people:-2}},
   ]},
  {id:'drought2', from:'户部', title:'常平仓补贮之请',
   text:'陕赈既毕，户部请各布政司补贮常平仓，以备来岁。士绅称：仓谷出多入少，补贮即加派。',
   if:S=>!!(S.flags&&S.flags.droughtDone),
   choices:[
     {t:'发帑补仓', hint:'民心安，库银又少一截', effect:{treasury:-25, grain:+20, people:+3}},
     {t:'令士绅义捐补仓', hint:'士绅衔恨，仓廪稍实', effect:{gentry:-4, grain:+12, people:+2}},
     {t:'缓补，视岁入再定', hint:'省事，饥荒再来时仓仍空', effect:{energy:+2, people:-2}},
   ]},
  {id:'yuanJail', once:1, from:'刑部·兵部', title:'督师功罪之议',
   text:'边事孔棘，言官交章论督师功罪。或请赐尚方以便宜，或请收兵权以防跋扈——朝堂吵翻了天。',
   choices:[
     {t:'赐尚方，专任边事', hint:'军心稍振，文官忌武人专擅', effect:{army:+6, wenguan:-4, authority:+2}, flag:'shangfang'},
     {t:'严核军饷，不许专擅', hint:'清议称善，边将束手', effect:{wenguan:+4, army:-3}},
     {t:'留中，且看实绩', hint:'两边都不痛快，你省了精力', effect:{energy:+3}},
   ]},
  {id:'kejuCheat', from:'礼部', title:'会试誊录舞弊案',
   text:'会试誊录所吏役私改朱卷，寒士哗然。涉事者背后有座主门生。',
   choices:[
     {t:'尽法穷治', hint:'士林称快，官场寒心', effect:{people:+4, wenguan:-5, authority:+3}},
     {t:'杀鸡儆猴，罪首恶', hint:'雷霆有限，清议半满', effect:{people:+2, wenguan:-2}},
     {t:'压下风波，下科加严', hint:'官场松气，寒士齿冷', effect:{wenguan:+3, people:-5}},
   ]},
  {id:'borderTrade', from:'兵部·户部', title:'宣大开市之争',
   text:'宣府、大同边商请复马市：通市则藩部安，闭市则盗边。勋贵私市久矣，一旦官市，利权外移。',
   choices:[
     {t:'准开官市', hint:'藩部稍亲，勋贵少了一笔私利', effect:{foreign:+5, fanbu:+6, xungui:-3, treasury:+15}},
     {t:'半开半禁', hint:'两头不讨好，聊胜于无', effect:{fanbu:+2, treasury:+6}},
     {t:'严闭边市', hint:'清议称祖制，边墙烽火更密', effect:{wenguan:+2, fanbu:-6, enemyRate:+0.05}},
   ]},
  {id:'taicangEmpty', from:'户部尚书', title:'太仓告罄密折',
   text:'太仓银不足三月之支。尚书哭穷：非加派即借内帑，或拖欠九边。三者皆毒，请陛下择其轻。',
   choices:[
     {t:'以内帑济太仓', hint:'内帑−30→国库+30；文官称颂，宫里肉疼', effect:{neichu:-30, treasury:+30, harem:-2, wenguan:+2}},
     {t:'九边饷暂缓两成', hint:'太仓喘口气，军中鼓噪', effect:{treasury:+40, army:-8}},
     {t:'再加练饷一年', hint:'银子有了，民变的火星又旺一分', effect:{treasury:+70, people:-8, shaanxi:+1}},
   ]},
  {id:'donglinCase', from:'都察院', title:'逆案余党起复之议',
   text:'阉党名列逆案者，有人走门路求起复。东林交章不可；浙党讽曰：人才可惜。',
   choices:[
     {t:'一概不许起复', hint:'东林大快，人才池子更窄', effect:{wenguan:+5, eunuch:-3}, loy:{faction:'东林', delta:4, opposite:'浙党'}},
     {t:'才优者量予闲职', hint:'两边各骂一半', effect:{wenguan:-2, eunuch:+2}},
     {t:'密旨起复一二能吏', hint:'事机微泄，清议必汹', effect:{treasury:+10, wenguan:-6, eunuch:+4}, loy:{faction:'浙党', delta:3, opposite:'东林'}},
   ]},
  {id:'koreaAid', from:'礼部·兵部', title:'朝鲜告急请援',
   text:'朝鲜遣使告急：虏骑压境，请天朝发兵。援则耗饷，不援则藩篱尽失、声教有亏。',
   if:S=>{
     if(S.flags&&S.flags.koreaFreed) return false;
     if(S.dominions&&S.dominions['朝鲜']) return false;
     if(S.flags&&S.flags.liaoRetaken) return false;
     if(!(S.forces&&S.forces.qing&&(S.forces.qing.men||0)>0)) return false;
     return true;
   },
   choices:[
     {t:'许以声援，先济粮械', hint:'藩属感德，银粮实耗', effect:{treasury:-20, grain:-10, foreign:+6, fanbu:+3}},
     {t:'许发偏师渡鸭绿', hint:'军心可用，战端渐开', effect:{army:+2, treasury:-35, energy:-6, foreign:+4}},
     {t:'国情艰难，劝其自守', hint:'省帑，朝鲜寒心，外夷观感损', effect:{foreign:-6}},
   ]},
  {id:'jisiPrep', from:'兵部', title:'蓟镇烽堠废弛',
   text:'蓟镇墩军缺额，烽堠失修。兵部忧：一旦虏骑入塞，警报不灵，京师危如累卵。',
   choices:[
     {t:'发帑修烽、补墩军', hint:'北边耳目稍明，太仓又出血', effect:{treasury:-28, army:+4, energy:-4, flag_jisiFeng:1}},
     {t:'令蓟辽督抚自筹', hint:'省中央银，边将叫苦', effect:{army:-2, xungui:+1}},
     {t:'移京营轮戍蓟镇', hint:'京营怨远戍，京师空虚半分', effect:{army:+2, xungui:-4, energy:-5}},
   ]},
  {id:'gentryLoan', from:'户部', title:'向江南借帑之议',
   text:'户部议向江南大户借帑，以盐引、官爵为质。士绅曰：名为借，实为勒。',
   choices:[
     {t:'准借，厚予盐引', hint:'银子到手，士绅衔骨', effect:{treasury:+60, gentry:-8, people:+1}},
     {t:'半借半劝捐', hint:'进账一半，骂名一半', effect:{treasury:+30, gentry:-4}},
     {t:'不借，另议开源', hint:'士绅松气，太仓仍空', effect:{gentry:+3, energy:+2}},
   ]},
  {id:'eunuchShop', from:'司礼监', title:'皇店榷税扩张',
   text:'内臣请广开皇店于通州、临清，以济内帑。外廷曰：与民争利，万历之续。',
   choices:[
     {t:'准开数处', hint:'内帑渐充，文官鼓噪', effect:{neichu:+25, eunuch:+5, wenguan:-6, people:-3}},
     {t:'只留旧店，不许扩张', hint:'内廷不满，清议略安', effect:{eunuch:-3, wenguan:+2}},
     {t:'尽撤皇店，还利于民', hint:'民心大快，宫里反目', effect:{people:+6, eunuch:-8, neichu:-10, harem:-2}},
   ]},
  {id:'rebelOffer', from:'陕西三边', title:'招抚流寇之议',
   text:'边臣密奏：饥民为盗，可抚则抚。招安免死牌一出，或可散其党；抑或养痈成患。',
   if:S=>(S.shaanxi||0)>=1,
   choices:[
     {t:'许抚，发免死牌与赈粮', hint:'陕乱稍缓，军中讥你软弱', effect:{treasury:-20, grain:-15, shaanxi:-1, army:-3, people:+4}},
     {t:'剿抚并用', hint:'银粮军心各耗一点，局势两可', effect:{treasury:-25, army:+2, shaanxi:-0.5}},
     {t:'一意进剿，不许招安', hint:'军心振，饥民走投无路', effect:{army:+5, shaanxi:+0.5, people:-4}},
   ]},
  {id:'westGun', from:'历局·徐光启', title:'历局兼造火器',
   text:'徐光启请历局兼督造鸟铳、红夷炮，以泰西法教习。礼部部分官员斥为用夷乱华。',
   choices:[
     {t:'准，拨银设局', hint:'火器有望，清议鼓噪', effect:{treasury:-35, army:+6, foreign:+3, wenguan:-3, flag_lijuGun:1}},
     {t:'只修历，不造炮', hint:'省事，武备仍旧', effect:{wenguan:+2}},
     {t:'火器交兵部自办，历局勿越俎', hint:'部院扯皮，事仍拖', effect:{energy:-3, army:+1}},
   ]},
  {id:'xunguiDrill', from:'五军都督府', title:'勋贵子弟入营',
   text:'勋贵请以子弟入京营挂名食饷。兵部曰：营伍将成纨绔寄宿之所。',
   choices:[
     {t:'严拒，京营不许挂名', hint:'军心稍清，勋贵大恨', effect:{army:+5, xungui:-5}},
     {t:'限额百人，须骑射考校', hint:'两边各让一步', effect:{army:+2, xungui:+2, treasury:-5}},
     {t:'准其入营，以结勋贵', hint:'勋贵欢颜，京营更虚', effect:{xungui:+6, army:-4}},
   ]},
  {id:'haremLand', from:'内府', title:'贵妃外家求田',
   text:'某贵妃外家请赐庄田于畿辅。户部抗疏：庄田日扩，民田日缩。后宫已有怨色。',
   choices:[
     {t:'准赐薄田，以慰妃意', hint:'后宫稍安，民心微损', effect:{harem:+5, people:-3, treasury:-8}},
     {t:'折银赏赐，不赐田', hint:'两边都不尽兴', effect:{neichu:-12, harem:+2, wenguan:+1}},
     {t:'一概不准', hint:'清议称颂，宫里霜冷', effect:{wenguan:+3, harem:-6, people:+2}},
   ]},
  {id:'navyZheng', from:'福建巡抚', title:'郑芝龙请封', if:S=>(typeof zhengInMin==='function')?zhengInMin():true,
   text:'郑芝龙既受抚，请实授都督、许其船队护商抽税。准则海氛稍靖而尾大；不准则海上复乱。',
   choices:[
     {t:'实授，许护商抽税', hint:'海路通、税入增，武人坐大', effect:{treasury:+30, foreign:+4, army:-2, wenguan:-3}},
     {t:'虚衔羁縻，税归市舶', hint:'两头凑合', effect:{treasury:+12, foreign:+2}},
     {t:'不许坐大，分其兵权', hint:'清议称善，海上刀兵再起风险', effect:{wenguan:+3, foreign:-3, treasury:-5}},
   ]},
  {id:'prisonYuan', from:'刑部', title:'诏狱人满',
   text:'诏狱系囚累百，多以言事下狱。司礼请疏理，都察院请复审。释放则损威，久系则损仁。',
   choices:[
     {t:'疏理轻罪，释回原籍', hint:'仁声播，皇威微损', effect:{people:+4, wenguan:+3, authority:-2, eunuch:-2}},
     {t:'命三法司会审', hint:'耗精力，得清议', effect:{energy:-8, wenguan:+4, authority:+1}},
     {t:'照旧严系，以儆效尤', hint:'朝堂噤声，腹诽日多', effect:{authority:+3, wenguan:-6, people:-2}},
   ]},
  {id:'grainSea', from:'户部·漕运', title:'南粮海运试航',
   text:'河运多梗，有司请以南粮一部试海运抵天津。风险在风涛与海盗，利在省河工。',
   choices:[
     {t:'准试航一成', hint:'或得粮，或葬浪', effect:{treasury:-18, grain:+10, foreign:+1, people:-1}},
     {t:'河海并举，各半', hint:'费银加倍，风险摊薄', effect:{treasury:-30, grain:+16}},
     {t:'海运险，仍专河漕', hint:'稳，但河工银照烧', effect:{treasury:-12, grain:+5, wenguan:+1}},
   ]},
  {id:'fanbuHorse', from:'兵部', title:'市马于西番',
   text:'太仆寺缺马，请以茶、盐互市于西番、河套。茶贵则马来；茶贱则番部携马他往。',
   choices:[
     {t:'厚茶易马', hint:'骑兵补缺，茶课让利', effect:{treasury:-20, army:+5, fanbu:+4, foreign:+2}},
     {t:'常例互市', hint:'马匹略增', effect:{treasury:-10, army:+2, fanbu:+2}},
     {t:'马政自办，不求番马', hint:'省银，战马仍缺', effect:{army:-2, energy:+2}},
   ]},
  {id:'authorEdict', from:'内阁', title:'票拟留中成习',
   text:'辅臣密奏：陛下留中奏疏过多，部院无所适从，政令壅滞。请或准或驳，勿使如泥牛入海。',
   choices:[
     {t:'自省，限日批答', hint:'皇威略升，精力大耗', effect:{authority:+4, energy:-12, wenguan:+3}},
     {t:'要务亲批，余付票拟', hint:'折中', effect:{authority:+2, energy:-5, wenguan:+2}},
     {t:'朕自有权衡，辅臣勿扰', hint:'权威在握，文官寒心', effect:{authority:+1, wenguan:-5, energy:+3}},
   ]},
  {id:'zhishi1', from:'兵部·辽东', title:'残部反扑警报',
   text:'辽东既复，探报漠北残部纠合余骑，有南窥之意。边臣请增戍、请饷。',
   if:S=>!!(S.flags&&S.flags.liaoRetaken)&&!(S.flags&&S.flags.zxDone),
   choices:[
     {t:'增戍辽西，发帑缮堡', hint:'边防稳，岁出增', effect:{treasury:-35, army:+4, people:+1}},
     {t:'以辽屯养辽兵', hint:'省转输，初年艰苦', effect:{grain:-8, army:+2, treasury:-10}},
     {t:'虏已破胆，不必过虑', hint:'省钱，边警风险暗升', effect:{enemyRate:+0.06, army:-2}},
   ]},
  /* —— 补满新奏至约三十五 —— */
  {id:'saltReform', from:'户部', title:'两淮盐引壅滞',
   text:'两淮盐引积压，商灶交困。户部请改纲法；盐商行贿求仍旧。',
   choices:[
     {t:'改纲法，清查引窝', hint:'岁入有望，盐商衔恨', effect:{treasury:+35, gentry:-5, people:+1}},
     {t:'小幅整顿', hint:'进账一半', effect:{treasury:+15, gentry:-2}},
     {t:'照旧，勿扰商情', hint:'盐商安，太仓仍窘', effect:{gentry:+3, energy:+2}},
   ]},
  {id:'postRelay', from:'兵部', title:'驿递裁撤之议',
   text:'言官请裁驿递以省帑。边臣曰：驿卒一散，饥民无路，反成流寇。',
   choices:[
     {t:'大裁驿递', hint:'省银，陕乱暗升', effect:{treasury:+40, shaanxi:+1, people:-4}},
     {t:'半裁，留边驿', hint:'折中', effect:{treasury:+18, people:-1}},
     {t:'不裁，整饬虚冒', hint:'清议称善，省银有限', effect:{treasury:+8, wenguan:+2, energy:-4}},
   ]},
  {id:'clanLu', from:'户部·宗人府', title:'宗禄不继',
   text:'宗室岁禄积欠，藩府鼓噪。裁则骂名，不裁则太仓崩。',
   choices:[
     {t:'裁禄两成，著为令', hint:'岁出减，宗室恨；此后季末宗禄支出降低', effect:{treasury:+20, xungui:-3, people:-1, flag_clanCut:1}},
     {t:'发内帑补一半', hint:'内帑−25，暂时安抚', effect:{neichu:-25, xungui:+2}},
     {t:'拖欠照旧，温诏慰之', hint:'省事，隐患仍在', effect:{energy:+2, xungui:-2}},
   ]},
  {id:'hongyiBuy', from:'兵部·历局', title:'购红夷炮于澳门',
   text:'徐光启、孙元化请购红夷大炮并募教习。费钜，清议忧用夷。',
   choices:[
     {t:'准购，拨银五十万', hint:'军备进，外夷+，库银大减，此后不再议购', effect:{treasury:-50, army:+8, foreign:+4, flag_hongpao:1}},
     {t:'先购数门试用', hint:'费省一半，此后不再议购', effect:{treasury:-25, army:+4, foreign:+2, flag_hongpao:1}},
     {t:'国产自铸，不求于澳', hint:'省银慢成，此后不再议购', effect:{treasury:-12, army:+2, energy:-3, flag_hongpaoSelf:1}},
   ]},
  {id:'donglinAcademy', from:'礼部', title:'东林书院复建之请',
   text:'东林遗老请复书院讲学。浙党曰：门户再起，必乱朝政。',
   choices:[
     {t:'准复书院', hint:'东林大快，党争暗炽', effect:{wenguan:+5}, loy:{faction:'东林', delta:5, opposite:'浙党'}},
     {t:'许私讲，不许挂牌', hint:'折中', effect:{wenguan:+2}},
     {t:'不准，以杜朋党', hint:'浙党称快', effect:{wenguan:-2}, loy:{faction:'浙党', delta:4, opposite:'东林'}},
   ]},
  {id:'coastPirate', from:'福建·浙江', title:'海寇连结倭舶',
   text:'闽浙报：海寇与倭舶勾连，劫商船。或抚或剿，抚则郑氏坐大。',
   choices:[
     {t:'命水师进剿', hint:'国库−30，海氛或靖', effect:{treasury:-30, army:+3, foreign:-1}},
     {t:'招抚渠魁，许护商', hint:'岁入增，武人坐大', effect:{treasury:+20, foreign:+2, wenguan:-2}},
     {t:'坚壁清野，禁商出洋', hint:'市舶损，海寇少利', effect:{treasury:-15, foreign:-3, people:-2}},
   ]},
  {id:'kaifengFlood', from:'河南巡抚', title:'开封河患请帑',
   text:'黄河逼开封，堤工告急。发帑则太仓又空；不发则城危民死。',
   choices:[
     {t:'发帑四十万抢修', hint:'民心+，库银−', effect:{treasury:-40, people:+5, grain:-5, flag_kaifengXiu:1}},
     {t:'地方自筹，朝廷奖叙', hint:'省中央帑，地方怨', effect:{people:-3, gentry:-2, energy:-3}},
     {t:'迁民避水，弃低洼', hint:'粮耗，民心半损半安', effect:{grain:-15, people:+1, treasury:-10}},
   ]},
  {id:'palaceFire', from:'工部', title:'宫中失火请修',
   text:'坤宁宫侧火，延烧数楹。工部请大修；言官请罪内臣失察。',
   choices:[
     {t:'发帑大修', hint:'后宫安，库银−25', effect:{treasury:-25, harem:+4, eunuch:-2, flag_palaceXiu:1}},
     {t:'小修，罪失火者', hint:'省银立威', effect:{treasury:-10, eunuch:-3, authority:+1}},
     {t:'缓修，移居别殿', hint:'宫里怨', effect:{harem:-4, energy:+2}},
   ]},
  {id:'tributeKorea', from:'礼部', title:'朝鲜岁贡愆期',
   text:'朝鲜贡使迟误，礼部请责问。或云其国困于虏需，非敢怠慢。',
   if:S=>!(S.flags&&S.flags.koreaFreed),
   choices:[
     {t:'温旨慰问，减贡一年', hint:'外夷+，岁入略损', effect:{foreign:+6, treasury:-8}},
     {t:'照例催贡', hint:'藩属畏', effect:{treasury:+6, foreign:-2}},
     {t:'遣使册封慰劳', hint:'精力−4，外夷+', effect:{energy:-4, foreign:+4, treasury:-12}},
   ]},
  {id:'jingyingDrill', from:'五军都督府', title:'京营抽练考成',
   text:'京营缺额虚冒严重。勋贵请照旧；兵部请点卯抽练。',
   choices:[
     {t:'严点卯，裁虚冒', hint:'军心清，勋贵恨', effect:{army:+6, xungui:-5, treasury:+15}},
     {t:'抽练三千精锐', hint:'费银，军容略振', effect:{treasury:-20, army:+4}},
     {t:'不动，以安勋贵', hint:'勋贵安，京营仍虚', effect:{xungui:+4, army:-3}},
   ]},
  {id:'censorBeat', from:'都察院', title:'言官廷杖之争',
   text:'某给事中直言触怒，司礼请廷杖。外廷伏阙求免。',
   choices:[
     {t:'免杖，温旨戒饬', hint:'文官+，皇威微损', effect:{wenguan:+5, authority:-2}},
     {t:'廷杖二十，以儆', hint:'皇威+，清议寒', effect:{authority:+4, wenguan:-6, people:-2}},
     {t:'下诏狱，慢慢审', hint:'厂卫+，更寒心', effect:{intel:+2, wenguan:-8}},
   ]},
  {id:'liaoRefugee', from:'顺天府', title:'辽民入关就食',
   text:'辽西难民拥入关内，京畿米价腾贵。安插则费粮，驱逐则失人心。',
   choices:[
     {t:'设厂施粥，安插入籍', hint:'粮−20，民心+', effect:{grain:-20, people:+5, treasury:-10}},
     {t:'资送回籍，不许久留', hint:'省粮，辽民怨', effect:{grain:-8, people:-3, army:-1}},
     {t:'编入卫所屯田', hint:'军屯增，初年艰苦', effect:{grain:-12, army:+2, people:+2}},
   ]},
  {id:'mongolMarket', from:'兵部·互市', title:'插汉部求市赏',
   text:'察哈尔部求增市赏。许则费银得藩篱；不许则恐其投虏。',
   choices:[
     {t:'增市赏', hint:'藩部+，国库−', effect:{treasury:-22, fanbu:+6, foreign:+2}},
     {t:'常例，不许加', hint:'省银，边情两可', effect:{fanbu:-2, energy:+1}},
     {t:'减赏以惩其反复', hint:'省银，边衅风险', effect:{treasury:+8, fanbu:-5, enemyRate:+0.03}},
   ]},
  {id:'examQuota', from:'礼部', title:'南榜额数之争',
   text:'江南士子请增乡试中额；北方言官曰：南人已占优。',
   choices:[
     {t:'南榜略增', hint:'士绅+，北士怨', effect:{gentry:+4, wenguan:-2, people:+1}},
     {t:'南北各增少许', hint:'费银少，两边半满', effect:{treasury:-8, wenguan:+2}},
     {t:'额数不动', hint:'省事', effect:{energy:+2}},
   ]},
  {id:'junkuang', from:'工部·军器局', title:'盔甲敝坏不堪操',
   text:'工部军器局奏：京营盔甲多系弘治、正德年间旧物，皮烂铁锈，操演之日，士卒以绳束甲，观者掩口。请拨帑新造三千副。旧档云：内府所造甲，工料不过四钱，而报估至二两——此项浮冒，由来已久。',
   choices:[
     {t:'如数拨帑新造', hint:'国库-25 · 军心+3；内府浮冒旧习，银或半饱私囊', effect:{treasury:-25, army:+3, flag_xinkui:1}, leak:'half'},
     {t:'令军器局先汰旧补葺', hint:'国库-8 · 军心+1——省费，聊胜于无', effect:{treasury:-8, army:+1}},
     {t:'申饬浮冒，俟厂卫查实再议', hint:'耳目-1 · 文官-1 · 军心-1——甲仍旧敝，操演仍旧滑稽', effect:{intel:-1, wenguan:-1, army:-1}},
   ]},
  {id:'zonglu2', from:'户部·宗禄司', title:'宗室嗷嗷待禄',
   text:'各王府宗支繁衍愈众，禄米岁倍于岁额。河南、山西宗人围府索禄，有将军、中尉易服为盗者。户部请：或减郡王以下禄米，或弛宗室四民之业，许其自谋生理。',
   choices:[
     {t:'减旁支禄米三成', hint:'国库+30 · 宗室衔恨（勋贵-5、皇威-2）', effect:{treasury:+30, xungui:-5, authority:-2}},
     {t:'弛禁许其自业', hint:'国库+15 · 民心+1；清议谓"弃天潢于市"（文官-2）', effect:{treasury:+15, people:+1, wenguan:-2}},
     {t:'禄米如旧，优诏慰之', hint:'国库-20 · 勋贵+3——太仓更紧，天家体面尚在', effect:{treasury:-20, xungui:+3}},
   ]},
  {id:'caoliang', from:'漕运总督', title:'漕船漂流之患',
   text:'漕运总督奏：运河浅涩，漕船漂流者岁以百计；押运旗军沿途盗卖官粮，"漂没"二字，半是天灾半是人祸。请：或挑浚运河，或设厂卫随船押运。',
   choices:[
     {t:'拨帑挑浚运河', hint:'国库-25 · 粮+25 · 民心+2——然河道衙门浮冒，到账几成，看满朝贪廉', effect:{treasury:-25, grain:+25, people:+2}, leak:'half'},
     {t:'遣番役随船押运', hint:'耳目-2 · 粮+15 · 文官-2——缇骑登舟，旗军敛手', effect:{intel:-2, grain:+15, wenguan:-2}},
     {t:'照旧章办理', hint:'不增不省——漂没照旧，漕粮渐薄（粮-10）', effect:{grain:-10}},
   ]},
  {id:'bianqiang', from:'兵部·职方司', title:'蓟镇边墙坍圮', if:S=>!S.flags.liaoRetaken && !S.nanming,
   text:'职方司勘报：蓟镇边墙年久失修，垛口坍者十之三，烽火台空置者半。虏若乘间入塞，墙不足恃。请发军夫三万、帑银四十万，以一年为期大修之。',
   choices:[
     {t:'大兴版筑，限期一年', hint:'国库-40 · 粮-30 · 军心+3；入塞之意-3%——劳民伤财，而藩篱稍固', effect:{treasury:-40, grain:-30, army:+3, enemyRate:-0.03, flag_bianqiangXiu:1}},
     {t:'分段小修，以节民力', hint:'国库-15 · 军心+1 · 入塞之意-1%——聊补苴罅漏', effect:{treasury:-15, army:+1, enemyRate:-0.01}},
     {t:'虏骑所至，墙何足恃——缓议', hint:'不费一钱；入塞之意+2%，边卒闻之气短（军心-2）', effect:{enemyRate:+0.02, army:-2}},
   ]},
  {id:'xuefa2', from:'礼部·国子监', title:'国子监渐成虚设',
   text:'国子监祭酒奏：监生皆以赀入，弦诵之声久绝，博士倚席不讲。天下士风日靡，科场之外无真才。或请严考课、汰纳粟；或谓方今急务在兵饷，教化之事可缓。',
   choices:[
     {t:'严考课，汰纳粟监生', hint:'文官+3 · 士绅-3——清议称快，纳粟之家衔之', effect:{wenguan:+3, gentry:-3}},
     {t:'拨帑修葺，振作士风', hint:'国库-10 · 文官+2 · 民心+1', effect:{treasury:-10, wenguan:+2, people:+1}},
     {t:'兵饷方急，教化且缓', hint:'不费一钱；文官-1，士风日下', effect:{wenguan:-1, energy:+1}},
   ]},
  {id:'yuchuan', from:'福建巡抚', title:'海商请设督饷馆', if:S=>(S.seaOpen||1)>=2,
   text:'福建巡抚奏：开海以来，商舶辐辏，然私泊私贩者十居三四，市舶之利半入奸商。请于月港设督饷馆，船给由引、货核税则，岁可增饷十余万。海商闻之，已托言官游说于朝。',
   choices:[
     {t:'设馆核税，岁增其课', hint:'国库+18 · 外夷-2 · 民心-1——商利稍损，海防稍裕', effect:{treasury:+18, foreign:-2, people:-1}},
     {t:'从宽估税，以广招来', hint:'国库+8 · 外夷+2——薄来厚往，远商毕至', effect:{treasury:+8, foreign:+2}},
     {t:'市舶既开，勿扰其业', hint:'不增不省；民心+1', effect:{people:+1, energy:+1}},
   ]},

  /* ———— 后期奏疏库（崇祯五六年后渐出；治乱皆有新题，免后期年年老调） ———— */
  {id:'saxiang', from:'户部', title:'三饷并征，民不堪命', if:S=>(S.year||1627)>=1634 && (S.taxRate||2)>=3,
   text:'辽饷、剿饷、练饷并征，每亩逾二钱。户部奏：豫楚之民卖妻鬻子犹不能完课，催科之吏急于捕盗。言官请罢练饷以收人心；兵部则言：罢饷即罢兵，罢兵即罢天下。',
   choices:[
     {t:'诏罢练饷，以苏民困', hint:'民心+6、国库-30——练费自此无着，军心微损', effect:{people:+6, treasury:-30, army:-3}},
     {t:'照旧并征，国事为重', hint:'国库+45、民心-8、士绅-4——催科满道，怨入骨髓', effect:{treasury:+45, people:-8, gentry:-4}},
     {t:'练饷减半，兼核冒滥', hint:'国库+15、民心+2、厂卫-2——半税半查，两得其平', effect:{treasury:+15, people:+2, intel:-2}},
   ]},
  {id:'buqian', from:'户部·苏松巡按', title:'江南逋赋累百万', if:S=>(S.year||1627)>=1633,
   text:'苏松常镇四府，逋赋自天启以来累数百万。士绅恃衣冠优免，揽纳包侵；小民实则已纳，官书仍作欠户。严追则江南骚动，不追则太仓益虚。',
   choices:[
     {t:'遣科臣督追，缙绅一体', hint:'国库+40、士绅-6——衣冠优免，一朝而破', effect:{treasury:+40, gentry:-6, wenguan:-2}},
     {t:'分年带征，勿求速效', hint:'国库+15、士绅+2——徐徐图之，怨声稍缓', effect:{treasury:+15, gentry:+2}},
     {t:'赦旧欠，清新额', hint:'民心+3、国库+8——既往不咎，来者可追', effect:{people:+3, treasury:+8, gentry:-2}},
   ]},
  {id:'fushe', from:'礼部·都察院', title:'复社声气倾动朝野', if:S=>(S.year||1627)>=1631,
   text:'太仓张溥、张采合应社诸文社为「复社」，四方舟车辐辏，品评执政，裁量公卿。台谏之疏，半出其手。阁臣患之，请禁结社；清流则谓：此言路之助也。',
   choices:[
     {t:'严禁士子结社议政', hint:'文官-6、皇威+2——壩断清议，士林衔之', effect:{wenguan:-6, authority:+2, gentry:-3}},
     {t:'姑容之，收为言路', hint:'文官+4、精力-3——清议可用，亦可畏也', effect:{wenguan:+4, energy:-3, intel:+1}},
     {t:'密谕厂卫视其动静', hint:'厂卫-2、耳目+2——不动声色，尽知底里', effect:{intel:+2, wenguan:-2, energy:-2}},
   ]},
  {id:'tangrw', from:'兵部·历局', title:'汤若望请督造火器', if:S=>(S.year||1627)>=1635,
   text:'泰西汤若望通历法、精火器，奉命与中华工匠合铸大炮。言其炮之准，远胜旧式。然铸造费巨，言官又有「用夷变夏」之讥。',
   choices:[
     {t:'拨帑令督造大炮', hint:'国库-30、军心+6、外夷+3——利器渐出，非议自息', effect:{treasury:-30, army:+6, foreign:+3}},
     {t:'只令讲授算法，勿涉铸炮', hint:'外夷+1、精力-2——得其学而弃其器', effect:{foreign:+1, energy:-2, intel:+1}},
     {t:'西法可疑，逐之出京', hint:'文官+2、外夷-5——清议称快，历局火器两废', effect:{wenguan:+2, foreign:-5}},
   ]},
  {id:'shixian', from:'礼部·历局', title:'历书告成，请颁新历', if:S=>(S.year||1627)>=1633,
   text:'徐光启诸人修历数年，参用西法，新历渐成。钦天监旧官交章攻之：大统历乃太祖所定，安得轻改？新历密合天象，旧历屡推屡误——是非之际，在于圣断。',
   choices:[
     {t:'诏颁新历，参用西法', hint:'文官-2、外夷+3、皇威+2——验之于天，非口舌可争', effect:{wenguan:-2, foreign:+3, authority:+2}},
     {t:'新旧并存，徐观其后', hint:'两得其平，历法之争未了', effect:{energy:+1, wenguan:+1}},
     {t:'祖制不可改，焚其书', hint:'文官+2、外夷-3——旧官弹冠，知者太息', effect:{wenguan:+2, foreign:-3, intel:-1}},
   ]},
  {id:'princeGe', from:'詹事府·礼部', title:'太子出阁读书', if:S=>(S.princes||[]).some(p=>((S.year||1627)-(p.year||1627))>=6 && !p.study),
   text:'皇长子渐长，詹事府请择吉出阁读书，简选端谨大臣充讲官。储君之教，国本所系；讲官之选，又恐牵入党争。',
   choices:[
     {t:'择名儒为讲官，即日出阁', hint:'国库-8、文官+3——储教既正，天下属望', effect:{treasury:-8, wenguan:+3, authority:+2}, fn:s=>{ (s.princes||[]).forEach(p=>{ if((s.year-p.year)>=6) p.study=1; }); }},
     {t:'朕亲课之，不假外臣', hint:'每季或耗精力亲课——父子相授，讲官衔之', effect:{energy:-4, wenguan:-2, authority:+3}, fn:s=>{ (s.princes||[]).forEach(p=>{ if((s.year-p.year)>=6) p.study=1; }); }},
     {t:'皇子尚幼，缓议', hint:'省事；储教久虚，清议有词', effect:{wenguan:-2}},
   ]},
  {id:'wangfan', from:'礼部·宗人府', title:'亲王之国，支费浩繁', if:S=>(S.year||1627)>=1634,
   text:'宗室繁衍益众，亲王之国、郡王袭封，册宝、府第、庄田之费动以十万计。户部请节其礼数；宗室则谓：天潢之贵，安得简率？',
   choices:[
     {t:'礼数从简，以纾国用', hint:'国库+25、勋贵-4——天家体面，让于太仓', effect:{treasury:+25, xungui:-4}},
     {t:'如旧制，勿令宗室寒心', hint:'国库-20、勋贵+3——太仓益紧，亲亲之恩得全', effect:{treasury:-20, xungui:+3}},
     {t:'折半支给，余以庄田抵', hint:'国库+10、民心-2——庄田摊派，累及佃户', effect:{treasury:+10, people:-2, xungui:-1}},
   ]},
  {id:'yixiang', from:'钦天监·凤阳守臣', title:'淮徐大雪，异象屡见', if:S=>(S.year||1627)>=1636,
   text:'去冬淮徐大雪弥月，洞庭冰合，鱼鳖尽死；今春江南又陨霜杀稼。钦天监占曰：阴盛之极。言官因灾异上言，请陛下修省求言。',
   choices:[
     {t:'下诏罪己，广求直言', hint:'民心+3、文官+4、皇威-1——灾异修省，帝王之常', effect:{people:+3, wenguan:+4, authority:-1}},
     {t:'遣官祈雪祀神，勿以灾异为讳', hint:'内帑-3、民心+1——禳祈之举，安民而已', effect:{neichu:-3, people:+1}},
     {t:'灾异常有，毋庸自扰', hint:'省事；清议谓君不畏天', effect:{wenguan:-3, authority:-1}},
   ]},
  {id:'hejue', from:'工部·河道总督', title:'黄河堤工大修之请', if:S=>(S.year||1627)>=1633,
   text:'河臣奏：自开封以下，堤埽岁久多坏，伏秋大汛将至，一旦溃决，豫皖膏腴尽为泽国。大修须帑五十万、民夫五万。国库方绌，河臣顿首待命。',
   choices:[
     {t:'如数发帑，限期告竣', hint:'国库-50、粮+20、民心+2——大工之后，河患暂息', effect:{treasury:-50, grain:+20, people:+2, flag_hegong:1}, leak:'half'},
     {t:'先修险要，余俟来岁', hint:'国库-20、民心+1——补苴罅漏，汛来仍危', effect:{treasury:-20, people:+1}},
     {t:'河患天也，着地方自救', hint:'不费一钱；豫皖之民自祷其堤', effect:{people:-4, gentry:-2}},
   ]},
  {id:'munan', from:'兵部', title:'募兵之难，日甚一日', if:S=>(S.year||1627)>=1633,
   text:'兵部奏：募卒日难——市井无赖则应募，良家子弟则裹足。卫所军户逃亡过半，新募之卒未操先逃。将官请增饷募勇，户部请核兵节饷。',
   choices:[
     {t:'增饷募勇，宁精毋滥', hint:'国库-25、军心+5——重赏之下，必有勇夫', effect:{treasury:-25, army:+5}},
     {t:'核汰老弱，以其实饷其锐', hint:'军心+3、文官-2——汰一人之饷，养一人之勇', effect:{army:+3, wenguan:-2}},
     {t:'照旧勾补卫所军户', hint:'军心-3、民心-2——抓丁充数，军益不振', effect:{army:-3, people:-2}},
   ]},
  {id:'liuxiang', from:'福建巡抚', title:'郑芝龙请剿刘香老', if:S=>(S.year||1627)>=1631 && (S.seaOpen||1)>=2 && ((typeof zhengInMin==='function')?zhengInMin():true),
   text:'海寇刘香老纵横闽粤洋面，劫掠商舶。郑芝龙请发兵会剿，许以自率家丁为先锋。抚臣言：以寇攻寇，两害俱损；然郑氏兵雄于海，恐其尾大不掉。',
   choices:[
     {t:'许其会剿，功成厚赏', hint:'国库-15、外夷+3——海疆一靖，郑氏益强', effect:{treasury:-15, foreign:+3, army:+2}},
     {t:'官军自剿，不假郑氏', hint:'国库-25、军心-2——水师疲弱，胜负未可知', effect:{treasury:-25, army:-2, foreign:-1}},
     {t:'谕其各守汛地，勿生事端', hint:'海寇益炽，商舶裹足', effect:{treasury:-8, foreign:-3}},
   ]},
  {id:'qiangong', from:'礼部·鸿胪寺', title:'朝鲜复贡，请定使礼', if:S=>((S.dominions&&S.dominions['朝鲜']&&S.dominions['朝鲜'].status==='vassal') || (S.flags&&S.flags.koreaFreed)) && (S.year||1627)>=1630,
   text:'朝鲜国王遣陪臣奉表入贡，谢再造之恩，请定岁贡之礼。国用虽绌，柔远之费不可废；厚赏则帑竭，薄赏则藩心寒。',
   choices:[
     {t:'加厚赏赉，以示柔远', hint:'国库-15、外夷+5——厚往薄来，藩属感泣', effect:{treasury:-15, foreign:+5}},
     {t:'如旧例行，不增不减', hint:'外夷+2——礼数不缺，库银不亏', effect:{foreign:+2}},
     {t:'谕以国乏，减其贡期', hint:'外夷+1、国库+5——三年一贡，两得其便', effect:{foreign:+1, treasury:+5}},
   ]},
  {id:'zhike', from:'礼部·国子监', title:'请开制科，拔草泽奇才', if:S=>(S.year||1627)>=1635,
   text:'言官奏：八股取士二百年，所得多章句之儒。方今军兴，请开制科——或举将略，或举理财，或举治河，破格用人。阁臣难之：破格易滥，奔竞风起。',
   choices:[
     {t:'诏开制科三途，朕亲策之', hint:'精力-6、文官+2——或得奇才，或得妄人', effect:{energy:-6, wenguan:+2, intel:+1}},
     {t:'命吏部试之，中格乃用', hint:'国库-6、文官+1——部试虽隘，聊胜拘格', effect:{treasury:-6, wenguan:+1}},
     {t:'科举乃国之衡石，不可轻动', hint:'文官+2——衡石既安，奇才埋没', effect:{wenguan:+2, energy:+1}},
   ]},
  {id:'qianfa', from:'户部·钱法侍郎', title:'钱法恶滥，私铸遍地', if:S=>(S.year||1627)>=1634,
   text:'京师恶钱滥恶，私铸者掺铅半之，千钱不盈一握。银价日昂，民持钱而不售，市易几停。严禁则累及穷民，不禁则法钱荡然。',
   choices:[
     {t:'严法禁私铸，官炉广铸好钱', hint:'国库-15、民心+3、耳目-2——缇骑四出，炉户股栗', effect:{treasury:-15, people:+3, intel:-2}},
     {t:'令恶钱折值行使，徐图收换', hint:'民心+1、国库-5——姑息一时，钱法仍滥', effect:{people:+1, treasury:-5}},
     {t:'一切听民自便', hint:'省事；银价愈腾，小民益困', effect:{people:-3, treasury:-4}},
   ]},
  {id:'yancha', from:'户部·盐法道', title:'盐法大坏，商引壅滞', if:S=>(S.year||1627)>=1636,
   text:'两淮盐引壅滞百万，官盐价昂，私盐横行。商人困于加课，灶户困于盘剥。纲法改票，言人人殊；盐课居国赋之半，不可不亟图。',
   choices:[
     {t:'罢加课，清引窝，改纲为票', hint:'国库+20、士绅-3——票盐一通，旧商破家', effect:{treasury:+20, gentry:-3, people:+2}},
     {t:'照旧课盐，勿更成法', hint:'国库+8、民心-2——引窝之家念佛，灶下之民侧目', effect:{treasury:+8, people:-2}},
     {t:'遣科臣亲履查勘，再定章程', hint:'精力-4、耳目-1——勘得实弊，盐政稍苏', effect:{energy:-4, intel:-1, treasury:+12}},
   ]},
  {id:'zeiruchu', from:'湖广巡抚', title:'流寇分股入楚豫', if:S=>Object.values((S.forces&&S.forces.rebels)||{}).some(r=>(r.men||0)>=5),
   text:'流寇窥秦地有备，分股东走：一股入豫，一股入楚，所过饥民蚁附，旬日之间众至数万。楚豫抚臣互诿，皆言贼在邻境。',
   choices:[
     {t:'敕督师统筹会剿，勿分畛域', hint:'国库-20、军心+2——畛域既破，流寇始可制', effect:{treasury:-20, army:+2}},
     {t:'责成各抚自扫门前', hint:'省钱；寇来愈去，四省皆骚然', effect:{people:-4, army:-2}},
     {t:'开粥厂招抚胁从，散其党羽', hint:'国库-18、民心+3——胁从既散，渠魁孤矣', effect:{treasury:-18, people:+3}},
   ]},
  {id:'xiangyang', from:'郧襄抚治', title:'襄阳屏蔽告急', if:S=>Object.values((S.forces&&S.forces.rebels)||{}).some(r=>(r.men||0)>=8),
   text:'郧襄抚治飞奏：流寇大股窥襄阳，襄为七省咽喉，一旦有失，中原南服皆非我有。城中兵单饷匮，请速发援兵，兼济粮饷。',
   choices:[
     {t:'发禁旅驰援，饷以十万', hint:'国库-30、军心+3——咽喉之地，不可惜费', effect:{treasury:-30, army:+3}},
     {t:'令邻镇就近策应', hint:'国库-12、军心+1——远水近火，聊尽人事', effect:{treasury:-12, army:+1}},
     {t:'谕其婴城固守，待贼自敝', hint:'不费一钱；襄人闻之，其心先寒', effect:{people:-3, army:-1}},
   ]},
  {id:'kuanlu', from:'兵部·密揭', title:'虏使通款之密议', if:S=>(S.year||1627)>=1636 && (S.forces&&S.forces.qing&&(S.forces.qing.men||0)>0) && !S.flags.liaoRetaken,
   text:'虏中遣使致书，词气倨傲，而言及互市罢兵。兵部密揭：秦寇方炽，若东事暂纾，得以全力西顾——然和议之名，清议必哗。事泄则言官交章，不泄则大权独运。',
   choices:[
     {t:'密遣人谕以和款之意', hint:'耳目-2、入塞之意-4%——事机不密，必起大狱', effect:{intel:-2, enemyRate:-0.04, wenguan:-2}},
     {t:'斩使焚书，以示无和意', hint:'皇威+2、入塞之意+3%——国体虽伸，边患愈亟', effect:{authority:+2, enemyRate:+0.03}},
     {t:'留中不报，静观其变', hint:'省事；虏以我为怯，窥伺愈深', effect:{enemyRate:+0.01}},
   ]},
  {id:'songjin', from:'兵部·辽东前哨', title:'松锦前敌请饷请援', if:S=>(S.year||1627)>=1639 && (S.forces&&S.forces.qing&&(S.forces.qing.men||0)>0) && !S.flags.liaoRetaken,
   text:'辽东前哨飞报：虏骑屡窥松山、杏山，祖大寿孤悬锦州，粮道时断。前敌请大发援兵，并以三十万济饷。举朝皆知：此战若决，辽事终矣。',
   choices:[
     {t:'悉发援兵，倾国以救', hint:'国库-40、军心+4、精力-6——存亡之机，在此一举', effect:{treasury:-40, army:+4, energy:-6}},
     {t:'持重勿浪战，徐图进止', hint:'国库-15——持重是矣，孤城之命悬于呼吸', effect:{treasury:-15, army:-2}},
     {t:'谕诸将相机，不从中制', hint:'精力+2、军心-2——庙算既疏，胜负听之于将', effect:{energy:+2, army:-2}},
   ]},
  {id:'liaoken', from:'兵部·辽东经略', title:'辽土屯垦复业之请', if:S=>(S.flags&&S.flags.liaoRetaken) && !S.nanming,
   text:'辽左既复，榛莽千里。经略请徙关内流民实辽，给牛给种，三年不征；军卫屯田并兴，且耕且守。十年后，辽饷可以渐减。',
   choices:[
     {t:'诏徙流民实辽，军屯并举', hint:'国库-25、粮+15——十年生聚，辽可自养', effect:{treasury:-25, grain:+15, people:+2, flag_liaoken:1}},
     {t:'先办军屯，民徙且缓', hint:'国库-12、粮+8、军心+2——兵食稍足，民力不劳', effect:{treasury:-12, grain:+8, army:+2}},
     {t:'辽土新复，休养勿扰', hint:'不费一钱；榛莽如故，辽饷如故', effect:{energy:+1}},
   ]},
  {id:'liaomin', from:'顺天府·辽东巡按', title:'辽民还乡之请', if:S=>(S.flags&&S.flags.liaoRetaken) && !S.nanming,
   text:'避虏入关之辽民数十万众，闻辽左既复，扶老携幼请还乡里。途费安插，动须巨万；然辽土得人而治，胜于虚有其地。',
   choices:[
     {t:'给途费牛种，资遣还乡', hint:'国库-20、民心+4——辽人怀德，塞上渐实', effect:{treasury:-20, people:+4, grain:-8}},
     {t:'谕其自便，官不资助', hint:'省钱；还乡者络绎于道，死于沟壑者亦多', effect:{people:-3}},
     {t:'留其壮者屯田畿辅', hint:'粮+10、民心-2——畿辅得人力，辽土失人烟', effect:{grain:+10, people:-2}},
   ]},
  {id:'gaomiao', once:1, from:'礼部', title:'遣官告祭太庙', if:S=>(S.flags&&S.flags.liaoRetaken) && !S.nanming,
   text:'辽左既复，失地重光。礼部请遣官告祭太庙，以慰列祖列宗在天之灵；并诏谕天下，与民更始。大典之费约十万。',
   choices:[
     {t:'遣官告庙，诏赦天下', hint:'国库-10、民心+5、皇威+4——祖宗神灵，实式凭之', effect:{treasury:-10, people:+5, authority:+4}},
     {t:'心告即可，勿糜帑金', hint:'皇威+1——告庙之礼既阙，臣民微有遗憾', effect:{authority:+1, wenguan:-1}},
   ]},
  /* ---------- v206 朝会扩容：八件新折 ---------- */
  {id:'yizhan', from:'刑科给事中', title:'裁减驿站之议',
   text:'有给事中上疏：天下驿站糜费无算，官吏私用勘合者十之七八，请大加裁革，岁可省六十万。兵科驳曰：驿卒一裁，数万精壮顿失衣食——这些人会去哪里，诸位想过没有？',
   choices:[
     {t:'准裁：冗费不可不节', hint:'国库+60、民心-5、陕乱+1——裁下来的驿卒，陕甘尤多，无田无业，只能去投「义军」', effect:{treasury:+60, people:-5, shaanxi:+1}},
     {t:'裁其滥者，量才改用为铺兵', hint:'国库+20、民心-1——少省一点，少造一批怨民', effect:{treasury:+20, people:-1}},
     {t:'不裁：驿传乃朝廷血脉', hint:'国库-10、民心+2——榆林、米脂的驿卒们，还能继续吃这碗饭', effect:{treasury:-10, people:+2}},
   ]},
  {id:'lianxiang', from:'兵部·杨嗣昌', title:'加派练饷之请', if:S=>(S.taxRate||2)<4,
   text:'杨嗣昌奏：流寇根在兵弱，请每亩加派练饷一分，可得银数百万，专练边腹劲兵。户部争曰：辽饷、剿饷之外再加练饷，是驱民为贼。两议相持。',
   choices:[
     {t:'准加练饷，责成练兵', hint:'国库+70、军心+3、民心-7、士绅-3——历史上这笔饷，加出了一个李自成', effect:{treasury:+70, army:+3, people:-7, gentry:-3}},
     {t:'只加于无灾熟地，灾区豁免', hint:'国库+30、民心-2——稍纾民力，进项也有限', effect:{treasury:+30, people:-2}},
     {t:'不加：民力已竭', hint:'民心+3、军心-2——仁是仁了，兵从哪来？', effect:{people:+3, army:-2}},
   ]},
  {id:'caohai', from:'漕运总督', title:'漕粮改海之议',
   text:'运河岁淤，漕船漂没日多。有司请复元时海运：沙船自太仓出海，旬日抵天津，省费且无漂没之患。河工诸臣大哗：改海则数十万漕丁、沿岸城镇饭碗尽碎。',
   choices:[
     {t:'试办海运三分，河海并运', hint:'粮+10、国库+10、外夷+1——先试后行，两头都不得罪', effect:{grain:+10, treasury:+10, foreign:+1}},
     {t:'尽改海运', hint:'国库+25、粮+15、民心-4——省是真省，运河两岸的骂声也是真骂', effect:{treasury:+25, grain:+15, people:-4}},
     {t:'漕乃祖制，不议改', hint:'文官+2——稳妥是稳妥，漂没照旧', effect:{wenguan:+2}},
   ]},
  {id:'kaizhong', from:'户部·边饷司', title:'复行开中法',
   text:'太祖旧制：商人输粟于边，给以盐引，谓之开中——边储自足，不烦内运。此制久废。户部请复行于宣大：商人纳米于边仓，直隶支盐。',
   choices:[
     {t:'复行开中，先在宣大试办', hint:'国库+15、军心+2、士绅-3——盐商踊跃，囤引的勋贵不答应', effect:{treasury:+15, army:+2, gentry:-3}},
     {t:'盐政方经整顿，勿再更张', hint:'省一事——边储照旧仰给漕运', effect:{energy:+2}},
   ]},
  {id:'nixue', from:'都察院', title:'逆案翻案之风',
   text:'有逆案中人托故旧上疏，称当年定案过苛，请量予昭雪。东林诸臣闻之大怒：逆案一翻，君子小人无辨，国是从此淆矣！',
   choices:[
     {t:'酌雪数人，以示不弃', hint:'宦官+6、文官-8——宫里念你的好，士林骂你纵容宵小', effect:{eunuch:+6, wenguan:-8}},
     {t:'逆案钦定，永为铁案', hint:'文官+5、宦官-4——清议称快，阉余衔恨', effect:{wenguan:+5, eunuch:-4}},
     {t:'留中：是非且付身后', hint:'精力+2——不翻不驳，两头观望', effect:{energy:+2}},
   ]},
  {id:'zonglu', from:'户部·宗禄司', title:'宗藩禄米之困',
   text:'宗室繁衍至今十余万人，岁禄占全国税粮之半，山西一省存粮竟不够发晋府禄米。户部请：旁支宗室许其自谋生业，禄米折色减支。礼部争曰：藩体不可轻。',
   choices:[
     {t:'准旁支自业，禄米折色减支', hint:'国库+40、皇威-2、文官+2——省钱是真，「天子薄于宗亲」的话也是真', effect:{treasury:+40, authority:-2, wenguan:+2}},
     {t:'只减远支新封，旧支仍旧', hint:'国库+15、皇威-1——挠痒痒式改革', effect:{treasury:+15, authority:-1}},
     {t:'宗室乃天潢，不可议', hint:'国库-15、皇威+1——体面保住了，禄米继续吃垮山西', effect:{treasury:-15, authority:+1}},
   ]},
  {id:'ganshu', from:'礼部·徐光启', title:'甘薯北种之请',
   text:'徐光启奏：南中有薯，瘠土可种，亩收数十石，饥年可活人无数。臣已试种于天津，其利甚溥。请诏北方诸省颁种劝种，预为荒政之备。',
   choices:[
     {t:'诏诸省颁种劝种，官为教导', hint:'国库-15、民心+6、粮+12——十年之后，饥荒少饿死多少人，就值回多少', effect:{treasury:-15, people:+6, grain:+12}},
     {t:'先于北直隶、山东试种', hint:'国库-6、民心+2、粮+5——稳妥，救急有限', effect:{treasury:-6, people:+2, grain:+5}},
     {t:'民间自有树艺，官不必预', hint:'不费一钱——灾年来了，也别说朝廷没准备', effect:{people:-2}},
   ]},
  {id:'juanna_kai', from:'户部', title:'开捐纳以济军需',
   text:'太仓见底，边饷无着。户部请暂开捐纳：富民纳银授监生、授虚衔，官员纳银可优先补缺。大学士争曰：捐纳一开，正途寒心，吏治从此坏矣。',
   choices:[
     {t:'大开捐纳，明定价格', hint:'国库+100、文官-7、皇威-2——银子立至，「卖官鬻爵」四个字也立至', effect:{treasury:+100, wenguan:-7, authority:-2}},
     {t:'只捐虚衔荣身，不卖实缺', hint:'国库+40、文官-3——折中之策，进账减半', effect:{treasury:+40, wenguan:-3}},
     {t:'鬻官乃亡国政，不开', hint:'文官+4、国库+0——清议归你，穷也归你', effect:{wenguan:+4}},
   ]},
  {id:'dongyi', from:'兵部·职方司', title:'边军冬衣之苦',
   text:'九边塘报：入冬苦寒，戍卒衣单，冻毙于哨楼者日有所闻。各军请以冬衣布花提前关支——费银不过二十万，活人无数。',
   choices:[
     {t:'提前关支冬衣布花', hint:'国库-20、军心+5——二十万买九边之心，值', effect:{treasury:-20, army:+5}},
     {t:'责成本镇自行措办', hint:'省钱——冻毙照旧，边军的怨气也照旧', effect:{army:-3}},
   ]},
];

/* 季度随机事件池 */
const SEASON_EVENTS = [
  {if:S=>!S.nmMode, t:'陕西米脂、绥德饥民相聚为盗，官府称之为"流寇"。苗头虽小，须防燎原。', effect:{people:-4, shaanxi:+1}},
  {if:S=>!S.nmMode, t:'后金使细作潜入关内，散布流言，边镇人心浮动。', effect:{army:-3}},
  {t:'江南蚕桑丰收，市舶司报商税略有起色。', effect:{treasury:+30}},
  {t:'山东白莲教余孽聚众诵经，地方官弹压得宜，未成大患。', effect:{people:-2}},
  {t:'泰西传教士汤若望奉调进京，献西洋远镜，言历法可修、火炮可铸。', effect:{foreign:+3}},
  {if:S=>!S.nmMode, t:'河南暴雨，黄河决口十余处，灾民流离。', effect:{treasury:-40, people:-5}},
  {if:S=>!S.nmMode, t:'蒙古诸部遣使求市赏，意在后金与大明之间两利。', effect:{foreign:+2}},
  {t:'有言官上疏弹劾勋戚侵占民田，疏入，留中。', effect:{wenguan:-2}},
  {t:'宫中周皇后进言：陛下宜节劳惜身。', effect:{energy:+10}},
  {if:S=>!S.nmMode, t:'辽东前哨报：后金整军备械，恐有动作。', effect:{army:-2, intel:+1}},
  {if:S=>!S.nmMode, t:'山西大同兵哗，索饷鼓噪三日，巡抚以库银抚之始定。', effect:{treasury:-18, army:-4}},
  {t:'福建海盗劫掠月港商舶，市舶课银顿减。', effect:{treasury:-22, foreign:-2}},
  {t:'湖广粮船阻浅，京师米价腾贵，京营士卒怨声载道。', effect:{grain:-25, army:-2, people:-2}},
  {if:S=>!S.nmMode, t:'四川土司仇杀，驿道一度不通，西南贡赋愆期。', effect:{treasury:-12, fanbu:-3}},
  {if:S=>!S.nmMode, t:'京师雨雹，太庙瓦损，礼部请修缮，太仓又见支出。', effect:{treasury:-15, wenguan:+1}},
  {if:S=>!S.nmMode, t:'东厂番役于通州拿获私铸钱案，厂卫名声稍振。', effect:{intel:+3, eunuch:+2, wenguan:-2}},
  {t:'江南士绅联名请减织造额，工部为难，清议汹汹。', effect:{gentry:-3, wenguan:-1}},
  {t:'宣大互市稍畅，马匹、皮张入边，边军稍喜。', effect:{fanbu:+3, army:+2, treasury:+8}},
  {if:S=>!S.nmMode, t:'黄河又报秋汛，开封堤工告急，河臣请帑。', effect:{treasury:-28, people:-3}},
  {t:'朝鲜使节密报：后金勒贡日苛，义州民不聊生。', effect:{foreign:+2, intel:+2}},
  {t:'京察在即，部院官互相攻讦，章奏留中者日多。', effect:{wenguan:-3, energy:-4}},
  {t:'内库清点：皇庄子粒略有盈余，可济一时。', effect:{neichu:+8}},
  {t:'山东蝗灾初起，巡抚发常平仓赈济，民心稍安。', effect:{grain:-20, people:+2}},
  {t:'澳门佛郎机人献自鸣钟，宫中以为奇巧，外夷观感略好。', effect:{foreign:+4, energy:+2}},
  {t:'辽东逃人入关，散布建州虚实，厂卫录其口供。', effect:{intel:+4, people:-1}},
  {t:'勋贵家奴于街市殴伤生员，国子监鸣鼓，朝议哗然。', effect:{xungui:-4, wenguan:+2}},
  {t:'南直隶漕卒殴吏，运粮愆期，户部急报。', effect:{grain:-30, gentry:-2}},
  {t:'陕西巡按密疏：延安府丁口十去其四，恐有大变。', effect:{people:-3, shaanxi:+1, intel:+1}},
  {t:'兵部报：京营抽练得精锐三千，士气略振。', effect:{army:+3, treasury:-10}},
  {t:'宫中传言：某贵妃外家求田，帝未准，后宫略有怨色。', effect:{harem:-3}},
  {t:'浙江海溢，沿海灶户漂溺，盐课短缺。', effect:{treasury:-20, people:-3, gentry:-1}},
  {t:'理学名儒讲学东林故址，士子云集，清议称颂圣朝。', effect:{wenguan:+3, gentry:+2}},
  {t:'哈密贡使被劫于途，西域商路人心惶惶。', effect:{foreign:-3, fanbu:-2}},
  {t:'太医院进冬令膏方，陛下龙体稍适。', effect:{energy:+8}},
  {t:'锦衣卫校尉夜巡拿获匿名揭帖，语涉宫闱，朝堂一时噤声。', effect:{intel:+2, wenguan:-2, eunuch:+1}},

  /* ———— 后期季事（1635 后渐出，随局而变） ———— */
  {t:'盛京来报：建奴去「汗」号而称皇帝，改国号曰「清」——其志不在小，庙堂为之震动。', if:S=>(S.year||1627)>=1636 && !S.flags.liaoRetaken && (S.forces&&S.forces.qing&&(S.forces.qing.men||0)>0), effect:{authority:-2, intel:+2}},
  {t:'辽海商船密报：朝鲜已为清人所胁，世子入质于盛京——东藩之失，唇亡齿寒。', if:S=>(S.year||1627)>=1637 && !S.flags.koreaFreed && !(S.dominions&&S.dominions['朝鲜']) && (S.forces&&S.forces.qing&&(S.forces.qing.men||0)>0), effect:{foreign:-3, intel:+2}},
  {t:'谷城密报：降而复叛之贼又举事于楚——招抚之局，几成儿戏。', if:S=>(S.year||1627)>=1638 && Object.values((S.forces&&S.forces.rebels)||{}).some(r=>(r.men||0)>0), effect:{army:-3, authority:-1}},
  {t:'河南大饥，人相食；流寇所至，饥民从者如市——旬日众数十万。', if:S=>(S.year||1627)>=1640 && Object.values((S.forces&&S.forces.rebels)||{}).some(r=>(r.men||0)>0), effect:{people:-5, grain:-15}},
  {t:'松锦败讯隐闻于邸钞之外：诸镇溃兵入关者络绎不绝，言及辽西，无不色变。', if:S=>(S.year||1627)>=1641 && !S.flags.liaoRetaken && (S.forces&&S.forces.qing&&(S.forces.qing.men||0)>0), effect:{army:-5, people:-2}},
  {t:'江南冬雪弥月，太湖冰厚数尺，可以行车——占者曰：此小冰寒之纪也。', if:S=>(S.year||1627)>=1637, effect:{grain:-10, people:-2}},
  {t:'吴中疫气渐息，医者吴有性之论行于世——「戾气」自口鼻入，疫可防也。', if:S=>(S.year||1627)>=1641, effect:{people:+2}},
  {t:'秦中来报：流寇渠魁僭称王号于西安，置官设署，俨然敌国。', if:S=>(S.year||1627)>=1643 && Object.values((S.forces&&S.forces.rebels)||{}).some(r=>(r.men||0)>=5), effect:{authority:-3, people:-2}},
  {t:'澳门炮成，汤若望督铸之大铳二十门解至京师，演于西山，声震数十里。', if:S=>(S.year||1627)>=1636 && (S.flags&&S.flags.xipao), effect:{army:+4, foreign:+2}},
  {t:'登莱水师擒海贼于庙岛洋面，洋面稍靖，商舶渐通。', if:S=>(S.year||1627)>=1634 && (S.seaOpen||1)>=2, effect:{treasury:+10, foreign:+1}},
  /* ———— 南明季事（残局行在，与普通季事分流） ———— */
  {if:S=>!!S.nmMode, t:'行在米价日昂，宫中膳羞递减，近侍皆有菜色。', effect:{neichu:-2, people:-1}},
  {if:S=>!!S.nmMode, t:'清骑游弋江岸，哨探夜不得眠——防江诸军旦夕戒备，不敢解甲。', effect:{army:-2}},
  {if:S=>!!S.nmMode, t:'流离士子负笈来投行在，愿备顾问——朝廷开科之议又起。', effect:{wenguan:+2}},
  {if:S=>!!S.nmMode, t:'海商载番银至，云南洋诸埠犹思大明旧货，瓷器丝绸出手即尽。', effect:{treasury:+8}},
  {if:S=>!!S.nmMode, t:'乡间义民缚清吏来献，言彼中征发苛急，人心未尝忘明。', effect:{zhengtong:+2, people:+1}},
  {if:S=>!!S.nmMode, t:'逃兵自北来归，言清营中法度严酷、饷亦常欠——绿营时有窃议者。', effect:{intel:+2, army:+1}},
  {if:S=>!!S.nmMode, t:'行在织局赶造军衣，宫女内侍皆执针黹，宫中用度一减再减。', effect:{neichu:-3, army:+1}},
  {if:S=>!!S.nmMode, t:'有老儒进《中兴策》万言，条陈恢复之策——廷臣传阅，或泣下。', effect:{zhengtong:+1, wenguan:+1}},
  {if:S=>!!S.nmMode&&(S.treasury||0)<12, t:'户部告匮，堂官画策以闻：清屯田、核虚饷可以节流；通市舶、严海税可以开源；郑氏截留之赋，锁拿其魁则财权归朝——然其门生故吏遍闽海，宜持重缓图。', effect:{wenguan:+1}},
  {if:S=>!!S.nmMode&&(S.treasury||0)<12, t:'军门催饷之使接踵而至，帑藏已空——或劝陛下暂减宫中之奉、罢不急之工，以济军需。', effect:{neichu:-1, army:+1}},
];

/* 季末小事：闾巷杂报——事小而有味，使每局季季不同（效果皆微，不夺大政） */
const MINOR_EVENTS = [
  {if:S=>!S.nmMode, t:'顺天府报：今岁春闱舞弊案审结，墨卷糊名之制重申，士子稍服。', effect:{wenguan:+1}},
  {t:'徽商自扬州运盐至汉口，一日而尽——江右市面稍活。', effect:{treasury:+6}},
  {if:S=>!S.nmMode, t:'晋商票号于张家口新设分号，边镇汇兑称便。', effect:{treasury:+5, fanbu:+1}},
  {if:S=>!S.nmMode, t:'苏州织工罢织一日，知府发帑平糴，事即解。', effect:{treasury:-4, people:+1}},
  {t:'登州海市昼见，士民聚观，以为祥瑞，地方官绘图进呈。', effect:{authority:+1}},
  {if:S=>!S.nmMode, t:'曲阜孔庙芝草生，衍圣公表贺，礼部请付史馆。', effect:{wenguan:+2}},
  {if:S=>!S.nmMode, t:'南京国子监生员上书言漕政积弊，语甚切直，留中不报。', effect:{intel:+1}},
  {if:S=>!S.nmMode, t:'运河济宁闸淤塞，漕船守候半月，河臣督夫挑浚。', effect:{grain:-8}},
  {t:'景德镇窑火烧出霁红大器，督陶官进御，宫中称善。', effect:{neichu:+3}},
  {t:'福建漳泉民泛海赴台者日多，海禁之令几成具文。', effect:{foreign:+1, people:-1}},
  {if:S=>!S.nmMode, t:'九边报：大同雪灾，冻毙驼马数百，边军寒苦。', effect:{army:-2}},
  {t:'有老农献嘉禾一茎九穗，有司以闻，帝曰：不如岁稔。', effect:{people:+2}},
  {if:S=>!S.nmMode, t:'京师米价忽踊，五城御史发义仓平糴，旬日而平。', effect:{grain:-6, people:+1}},
  {t:'西直门外民家牛生犊二首，街谈巷议以为异，数日乃息。', effect:{}},
  {t:'南赣山民争矿聚众，巡抚驰檄谕散，未烦兵力。', effect:{people:-1}},
  {t:'操江御史报：江防哨船缉获私盐巨艘，盐课稍补。', effect:{treasury:+7}},
  {t:'徽宁一带茶商集赀修栈道，商旅便之，茶课微增。', effect:{treasury:+4, gentry:+1}},
  {t:'宫中节约令下：裁光禄寺靡费，岁省数千金。', effect:{neichu:+4}},
  {t:'钦天监奏：夜观星象，紫微垣明润——占者以为圣治之应。', effect:{authority:+2}},
  {if:S=>!S.nmMode, t:'凤阳皇陵松柏并茂，守陵官以闻，帝遣官致祭。', effect:{energy:-2, authority:+1}},
  {if:S=>!S.nmMode, t:'登莱水师巡海，擒倭船一艘，讯之乃私贩耳，地方官具结。', effect:{army:+1, intel:+1}},
  {if:S=>!S.nmMode, t:'河南巡抚报：境内麦收倍于常年，民心大定。', effect:{grain:+12, people:+1}},
  {t:'江西夏潦，南昌城水浸三日，仓米微损。', effect:{grain:-7}},
  {t:'蜀中井盐涌旺，盐商请增引，户部许之。', effect:{treasury:+8}},
  {t:'礼部咨会：琉球贡使入京，携来芭蕉布、海螺杯，鸿胪寺款之。', effect:{foreign:+2}},
  {t:'有术士献"点金之术"，帝斥其妄，逐出午门——廷臣称圣明。', effect:{wenguan:+1, intel:+1}},
  {t:'北地骡马市价腾贵，兵部议购马以实边骑。', effect:{treasury:-6, army:+1}},

  /* ———— 后期闾巷杂报 ———— */
  {if:S=>!S.nmMode, t:'朝鲜贡使抵京，进老参十斤、东珠一匣，礼部宴于会同馆。', effect:{foreign:+2, neichu:+2}},
  {t:'澳门佛郎机炮师二人抵京，礼部馆之于四夷馆，日廪甚厚。', effect:{foreign:+2, treasury:-3}},
  {t:'徽州典当铺新开于崇文门外，质库之息，二分而止，穷民称便。', effect:{people:+1, treasury:+2}},
  {if:S=>!S.nmMode, t:'山陕客商结伴赴口外贩马，归言边外今年水草甚恶。', effect:{intel:+1, fanbu:+1}},
  {if:S=>!S.nmMode, t:'苏州阊门夜市至三更不散，画舫笙歌，物价翔贵。', effect:{gentry:+1, treasury:+3}},
  {if:S=>!S.nmMode, t:'临清钞关新关差到任，舟子云：此公索取，较旧差犹甚。', effect:{foreign:-1, people:-1}},
  {t:'景德镇御窑厂开窑，霁红大器十不得一，督陶官忧惧。', effect:{neichu:+2, treasury:-2}},
  {if:S=>!S.nmMode, t:'秦淮灯船竞夜，士女如堵；南中文酒之会，不减承平。', effect:{gentry:+1, wenguan:+1}},
  {if:S=>!S.nmMode, t:'无锡东林旧址，诸生重葺书院，讲学之会月一集。', effect:{wenguan:+2}},
  {if:S=>!S.nmMode, t:'晋商自张家口贩茶砖归，言口外互市较前稍畅。', effect:{treasury:+4, fanbu:+1}},
  {t:'滇铜抵京，户部验其色杂，命滇抚更选精铜。', effect:{treasury:-3, intel:+1}},
  {t:'潮州蔗船出海，换得番银数万两，市中银价稍平。', effect:{treasury:+5, foreign:+1}},
  {t:'西华门内自鸣钟止而不鸣，钦天监召西洋人修之乃复。', effect:{neichu:-1, foreign:+1}},
  {t:'南京兵部报：留都各卫军户逃亡渐多，营舍半空。', effect:{army:-1}},
];

/* 地图区域：三层情报（与崇祯元年·亚洲形势定稿对齐） */
const REGIONS = [
  {id:'ming', name:'大明', cls:'r-ming', desc:'两京十三布政使司：北直隶、南直隶与十一省。辽沈腹地已非明土；宁锦一线犹苦守，舆图「辽东」色块不计作大明行省。疆域犹广，然国库空虚，灾荒渐起。',
   layers:['鸿胪寺：天下之本，亿兆之民。','商人：南粮北运，白银日贵。','民间：日子一年比一年紧。']},
  {id:'houjin', name:'后金', cls:'r-houjin', desc:'后金（建州）。努尔哈赤死，皇太极新立于沈阳。天启间已取辽阳、沈阳等辽东腹地；八旗劲卒虎视宁锦。',
   layers:['鸿胪寺：建州叛奴，僭号称汗。','商人：彼中缺粮缺铁，以人参貂皮换汉货。','民间：听说那边抓了汉人去做"包衣"。']},
  {id:'mongol', name:'蒙古诸部', cls:'r-mongol', desc:'喀尔喀、察哈尔、土默特、卫拉特、和硕特——部落林立。林丹汗欲复大元，诸部却首鼠两端。',
   layers:['鸿胪寺：北虏诸部，赏之则驯。','商人：马市一闭，他们就自己去抢。','民间：边外打草谷的又来了。']},
  {id:'korea', name:'朝鲜', cls:'r-korea', desc:'朝鲜李朝，事大之邦，年年朝贡。后金兵锋所指，朝野惊恐。',
   layers:['鸿胪寺：藩属忠顺，礼数不亏。','商人：皮岛毛文龙在此间做买卖，也牵制建奴。','民间：那边也怕建奴怕得要死。']},
  {id:'japan', name:'日本', cls:'r-japan', desc:'德川氏主政，渐行锁国。倭寇之患已平，白银却多从彼来。',
   layers:['鸿胪寺：蕞尔岛国，万历年间尝败于朝鲜。','商人：长崎港白银堆积，中国货一到即空。','民间：听说他们的将军不许百姓出海。']},
  {id:'annan', name:'安南', cls:'r-annan', desc:'安南（大越）。郑氏阮氏南北相攻，名义上仍奉正朔。',
   layers:['鸿胪寺：其国两分，朝贡间至。','商人：占城稻、香料皆有市易。','民间：南边打仗，与咱无干。']},
  {id:'siam', name:'暹罗', cls:'r-siam', desc:'阿瑜陀耶王朝，南海古国，贡舶间至。',
   layers:['鸿胪寺：洪武以来朝贡不绝。','商人：犀角、象牙、沉速香皆有市。','民间：海舶来时，香药满市。']},
  {id:'burma', name:'缅甸', cls:'r-burma', desc:'东吁王朝。万历年间尝犯滇边，三宣六慰故地多受其侵。',
   layers:['鸿胪寺：西南边患，土司仰其鼻息。','商人：滇缅商路时通时绝。','民间：那边烟瘴重，汉人去了回不来。']},
  {id:'yarkent', name:'叶尔羌汗国', cls:'r-yarkent', desc:'西域大国，据天山南路。久不入贡，绢马商路尚可问。',
   layers:['鸿胪寺：别失八里故地，职贡久旷。','商人：玉石、马匹自此东来。','民间：出了嘉峪关，就是另一个天下。']},
  {id:'russia', name:'俄罗斯沙皇国', cls:'r-russia', desc:'拓殖西伯利亚。哥萨克止于叶尼塞河流域，与明廷绝无往来。',
   layers:['鸿胪寺：绝域之国，档案阙如。','商人：未闻其商队至嘉峪。','民间：北边更远的地方，有红胡子？胡说八道。']},
  {id:'macau', name:'澳门·佛郎机', cls:'r-macau', desc:'葡萄牙人租居之地，红夷大炮、自鸣钟皆从此来。',
   layers:['鸿胪寺：泰西夷人，假以修贡，居澳门。','商人：佛郎机炮，一炮糜烂数里——价也不菲。','民间：红毛人碧眼高鼻，食小儿！（传闻）']},
  {id:'taixi', name:'泰西诸国', cls:'r-taixi', desc:'欧罗巴正在打"三十年战争"。远，但白银从那里来——以"泰西闻见"呈报，不入亚洲舆图色块。',
   layers:['鸿胪寺：泰西诸夷，其国何名、何地，档案阙如。','商人：佛郎机分好几国！西班牙人与荷兰人见面就开炮。','民间：天边外的红毛鬼，与咱何干？']},
  {id:'mughal', name:'莫卧儿', cls:'r-mughal', desc:'天竺大国，沙贾汗将立，国势正盛。与大明有古商路相通。',
   layers:['鸿胪寺：身毒故地，富有象群与宝石。','商人：棉布、香料、宝石皆从此来。','民间：听说那边的人骑大象打仗。']},
  {id:'persia', name:'波斯', cls:'r-persia', desc:'萨法维王朝，产良马、地毯；商队可至哈密以西。',
   layers:['鸿胪寺：西域大国。','商人：波斯商队岁岁以马易茶。','民间：西域胡商，蓝眼睛，会算账。']},
  {id:'tibet', name:'乌思藏', cls:'r-tibet', desc:'乌思藏（卫藏）。法理羁縻都司，实则藏巴汗主卫藏。',
   layers:['鸿胪寺：阐化诸王，旧有封赏。','商人：茶马互市，岁岁不绝。','民间：西边和尚国，路上全是雪山。']},
];

/* 首次大朝会（天启七年冬·登基首政）：六部轮奏 */
const FIRST_COURT = [
  {id:'jingcha', from:'吏部', title:'京察与阉党官员去留', text:'魏党虽倒，其爪牙遍布六部。五虎五彪如何处置？波及太广恐朝政瘫痪，网开一面恐除恶不尽。',
   choices:[
     {t:'穷治到底，一体罢黜', hint:'朝堂为之一清，六部半年运转不灵', effect:{wenguan:+10, eunuch:-10, energy:-8}, loy:{faction:'东林', delta:6, opposite:'阉余'}},
     {t:'首恶必办，胁从不问', hint:'清议大致服气，骑墙者各自归队', effect:{wenguan:+4, eunuch:-4}, loy:{faction:'东林', delta:3, opposite:'阉余'}},
     {t:'概不问罪，以示宽仁', hint:'宫里念你的好，士林骂声已起', effect:{eunuch:+8, people:-5, wenguan:-4}, loy:{faction:'阉余', delta:6, opposite:'东林'}},
   ]},
  {id:'taicang', from:'户部', title:'太仓告竭，辽饷无措', text:'太仓存银不足四百万两，而九边年需逾三百万。先帝旧欠尚未补齐，今岁辽饷又从何处出？',
   choices:[
     {t:'发内帑二十万以济燃眉', hint:'内帑-20，内帑见血，边军知恩，宫里肉疼', effect:{neichu:-20, army:+10, harem:-2}},
     {t:'着户部加征筹饷', hint:'账上立见起色，田间的怨气又添一分', effect:{treasury:+60, people:-6, gentry:-3}},
     {t:'暂且拖欠，徐图良策', hint:'太仓守住了，边镇寒心——欠饷是兵变的引线', effect:{army:-10, enemyRate:+0.02}},
   ]},
  {id:'nian', from:'刑部', title:'逆案定罪', text:'魏忠贤既倒，其党崔呈秀等或逮或逃。逆案如何定罪，牵连几何，法司候旨。',
   choices:[
     {t:'依律严惩，立《钦定逆案》', hint:'千秋公论在此一案，漏网者衔之入骨', effect:{wenguan:+6, eunuch:-8, people:+3}, loy:{faction:'东林', delta:5, opposite:'阉余'}},
     {t:'从宽发落，罪止其身', hint:'宽仁之名有了，清议说你除恶不尽', effect:{eunuch:+5, wenguan:-3}, loy:{faction:'阉余', delta:4, opposite:'东林'}},
   ]},
];

/* 八百里加急（插播） */
const URGENTS = [
  {from:'八百里加急·辽东', title:'宁远兵变！', text:'宁远守军索饷哗变，缚巡抚毕自肃于谯楼！皆因欠饷四月。军门震怒，请旨定夺。',
   choices:[
     {t:'立发内帑十五万抚谕', hint:'内帑-15，乱兵归伍，内帑又瘪一层', effect:{neichu:-15, army:+8}},
     {t:'令辽东抚臣相机剿抚', hint:'省下银子，兵变虽平、怨气入骨', effect:{army:-6, enemyRate:+0.02}},
   ], urgent:true},
  {from:'六百里加急·陕西', title:'澄城民变！', text:'澄城饥民王二率众杀知县，啸聚山林。陕北饥馑，此非孤例——燎原之势，或在眼前。',
   choices:[
     {t:'赈抚并行，发粮十万石', hint:'火苗暂熄，太仓又薄一层', effect:{treasury:-25, people:+8, shaanxi:-1}},
     {t:'着三边总督进剿', hint:'按下葫芦浮起瓢，饥民愈剿愈多', effect:{army:-3, people:-8, shaanxi:+1}},
   ], urgent:true},
  {from:'五百里加急·登莱', title:'红毛夷船犯澎湖', text:'荷兰夷船十余艘泊澎湖，筑城据守，要挟互市。福建水师请旨战和。',
   if:S=>{
     if(S.dominions&&(S.dominions['台湾']||S.dominions['台湾府'])) return false;
     if(S.flags&&(S.flags.taiwanRetaken||S.flags._war_taiwanw)) return false;
     if(typeof _warFinished==='function' && _warFinished('taiwanw')) return false;
     if(S.wars&&S.wars.taiwanw&&S.wars.taiwanw.stage>=2) return false;
     return true;
   },
   choices:[
     {t:'谕令驱逐，不得姑息', hint:'国威得申，水师折损不小', effect:{army:-4, foreign:-3, wenguan:+3}},
     {t:'准其互市，羁縻为上', hint:'海关有进账，言官骂你开门揖盗', effect:{treasury:+20, foreign:+5, wenguan:-3}},
   ],
   pool:[
     {t:'水师会剿，夺回澎湖', hint:'国库-25、军心+5——胜负参半之局，胜则威加海外', effect:{treasury:-25, army:+5, foreign:-3}},
     {t:'遣使谕其退往台湾，许以泊舟', hint:'外夷+2、国库+10——以地饵夷，史鉴不远：红毛终据台湾', effect:{foreign:+2, treasury:+10}},
     {t:'沿海戒严，渔舟禁出', hint:'民心-4、外夷-2——海疆暂安，渔盐之民失业', effect:{people:-4, foreign:-2}},
   ], urgent:true},
  {from:'六百里加急·东江', if:S=>{const o=(S.officials||[]).find(x=>x.id==='mao');return !!(o&&!o.dead);}, title:'毛文龙索饷', text:'东江总兵毛文龙遣使入京，言皮岛孤悬海外、养兵十万（虚数），请增饷二十万。辅臣私语：毛帅骄纵，饷多不实。',
   choices:[
     {t:'照旧额拨饷，不多一文', hint:'东江勉强支应，毛帅怏怏', effect:{treasury:-10, army:+2}},
     {t:'核其兵数，减半发饷', hint:'省下饷银，皮岛怨声渐起', effect:{treasury:-5, army:-3, foreign:-2}},
     {t:'增饷十万，笼络为上', hint:'毛帅称谢，朝鲜亦感其惠——账上又少一笔', effect:{treasury:-20, army:+3, foreign:+2}},
   ],
   pool:[
     {t:'遣内臣赴皮岛核兵，就便监军', hint:'厂卫-2。兵数得实、饷不虚縻——毛帅自此衔内廷', effect:{treasury:-5, intel:-2, army:+1}},
     {t:'令登莱巡抚节制东江，移饷于登', hint:'国库-8、军心+2——饷出登州，毛帅不能专擅', effect:{treasury:-8, army:+2}},
   ], urgent:true},
  {from:'六百里加急·登州', title:'登州海风潮灾', text:'登莱沿海风潮大作，漂没民船盐场，灾民数万流离。抚臣请发帑赈济。',
   choices:[
     {t:'发帑十五万赈之', hint:'灾民得济，登莱颂圣', effect:{treasury:-15, people:+5}},
     {t:'着地方劝捐自救', hint:'不动帑银，盐商士绅出血，灾民依旧', effect:{people:-4, gentry:-3}},
   ], urgent:true},
  {from:'六百里加急·朝鲜', title:'朝鲜告急！', text:'丁卯之役，后金兵入朝鲜，迫其结盟。朝鲜君臣暗遣使臣浮海来诉：不敢背明，然兵祸在即，乞天朝救援。',
   if:S=>{
     if(S.flags&&S.flags.koreaFreed) return false;
     if(S.dominions&&S.dominions['朝鲜']) return false;
     if(S.flags&&S.flags.liaoRetaken) return false;
     if(!(S.forces&&S.forces.qing&&(S.forces.qing.men||0)>0)) return false;
     return true;
   },
   choices:[
     {t:'诏东江军相机牵制', hint:'朝鲜感泣，皮岛兵力愈发捉襟见肘', effect:{foreign:+5, army:-3}},
     {t:'赍诏慰问，勉以忠义', hint:'空言抚慰，藩属心里雪亮', effect:{foreign:+2, treasury:-5}},
     {t:'虚与委蛇，无力东顾', hint:'省下力气，藩属寒心', effect:{foreign:-4, wenguan:-2}},
   ], urgent:true},
  {from:'五百里加急·密云', title:'蓟镇饥兵鼓噪！', text:'密云守军欠饷半载，士卒围官署索饷，几至溃变。蓟镇乃京师门户，请旨速处。',
   choices:[
     {t:'发内帑十二万补饷', hint:'内帑-12，饥兵归伍，九门暂安', effect:{neichu:-12, army:+6}},
     {t:'谕军门严加弹压', hint:'省下银子，门户之军离心离德', effect:{army:-4, people:-2, enemyRate:+0.02}},
   ], urgent:true},
  {from:'四百里加急·临清', title:'钞关商民罢市！', text:'临清钞关关差横征暴敛，商民罢市抗税，运河漕船为之壅塞。关差多倚内廷为援，如何处置？',
   choices:[
     {t:'撤换关差，安抚商民', hint:'漕运复通，内廷说你胳膊外拐', effect:{treasury:-12, foreign:+3, eunuch:-6, people:+3}},
     {t:'谕令即刻复市，违者究治', hint:'钞关税银照收，商民敢怒不敢言', effect:{treasury:+6, foreign:-2, people:-4}},
   ], urgent:true},

  /* ———— 后期加急（崇祯八九年以后渐出） ———— */
  {from:'八百里加急·蓟镇', title:'虏骑入塞！', text:'墙子岭烽火夜举——虏骑破边墙入塞，游骑已近密云！沿途堡寨或陷或闭，蓟辽总督请旨：各镇兵回援，还是先保京师？',
   if:S=>(S.year||1627)>=1635 && !S.flags.liaoRetaken && !S.nanming && (S.forces&&S.forces.qing&&(S.forces.qing.men||0)>0),
   choices:[
     {t:'诏天下勤王，先固京师', hint:'国库-30、军心+3——九门昼闭，畿甸骚然', effect:{treasury:-30, army:+3, people:-3}},
     {t:'令各镇要击归路', hint:'军心-2、入塞之意+2%——击其惰归，利钝难料', effect:{army:-2, enemyRate:+0.02}},
   ], urgent:true},
  {from:'六百里加急·开封', title:'河决曹县！', text:'黄河秋汛，决于曹县，浊流南溢，豫皖数郡尽成泽国，灾民数十万荡析离居。河臣请大发帑金堵口赈济。',
   if:S=>(S.year||1627)>=1633,
   choices:[
     {t:'发帑四十万，堵口赈灾并举', hint:'国库-40、民心+4——巨工既兴，河患暂息', effect:{treasury:-40, people:+4, grain:+10}, leak:'half'},
     {t:'先赈后堵，堵口俟来岁', hint:'国库-18、民心+1——灾民得粥，溃口仍张', effect:{treasury:-18, people:+1}},
     {t:'着沿河州县自救', hint:'不费帑金；泽国之民，相率入流寇矣', effect:{people:-6, shaanxi:+1}},
   ], urgent:true},
  {from:'六百里加急·郧襄', title:'流寇陷城！', text:'流寇大股乘雨夜梯城，陷一府城，守臣巷战而死。城中宗室、仓库尽为所有——贼既得府库，裹胁愈众。督师请旨：合兵急剿，抑或分守要害？',
   if:S=>Object.values((S.forces&&S.forces.rebels)||{}).some(r=>(r.men||0)>=7),
   choices:[
     {t:'敕诸镇合兵急剿', hint:'国库-25、军心+2——犁庭扫穴，在此一举', effect:{treasury:-25, army:+2}},
     {t:'分守要害，困饿其众', hint:'国库-10、民心-3——坚壁清野，为效甚缓', effect:{treasury:-10, people:-3}},
   ], urgent:true},
  {from:'五百里加急·苏州', title:'吴中大疫！', text:'苏州府瘟疫大作，一巷百余家无一家免，一门数十口无一口存。棺椁为之一空，道殣相望。巡抚请发药发帑，并敕太医院遣医。',
   if:S=>(S.year||1627)>=1639,
   choices:[
     {t:'发帑二十万，遣太医携药驰往', hint:'国库-20、民心+5——活人之政，江南感泣', effect:{treasury:-20, people:+5, grain:-6}},
     {t:'着地方设局施药，官督民办', hint:'国库-8、民心+2——药石有限，疫势未已', effect:{treasury:-8, people:+2}},
     {t:'疫乃天灾，祈禳而已', hint:'内帑-3、民心-4——坛醮虚设，疫鬼横行', effect:{neichu:-3, people:-4}},
   ], urgent:true},
  {from:'四百里加急·畿南', title:'蝗蝻蔽日！', text:'畿南诸郡飞蝗蔽天，落地尺余，禾苗顷刻而尽。饥民掘草根、剥树皮，有携家北渡入京就食者。顺天府请发仓平粜。',
   if:S=>(S.year||1627)>=1636,
   choices:[
     {t:'发京仓平粜，募民捕蝗', hint:'粮-25、民心+3——捕蝗一石，易粟一石', effect:{grain:-25, people:+3}},
     {t:'谕州县祷于刘猛将军庙', hint:'内帑-2——庙祀虽虔，蝗不为退', effect:{neichu:-2, people:-2}},
     {t:'蝗过自息，勿扰农时', hint:'不费一钱；蝗过之处，赤地无苗', effect:{grain:-15, people:-4}},
   ], urgent:true},
];

/* 户部收支明细 */
const TREASURY_TABLE = {
  income: [['全国田赋',210],['盐茶课税',62],['钞关商税',18],['杂项收入',36]],
  expense: [['九边军费',229],['文武官俸',62],['宗室俸禄',116],['宫廷用度',20],['杂项支出',28]],
};

/* ============ 天下兵马（数据化军队：人数万 · 补给 · 士气/人心 · 随剧情消长） ============ */
/* kind: bu步军 / qi边骑 / shui水军 —— 影响饷银与征募去向 */
const FORCES_INIT = {
  ming: [
    {id:'guanning', name:'关宁军', kind:'qi', men:6, supply:56, morale:60, prov:'京师(北直隶)',
     note:'辽人守辽土，天下精兵之最——欠饷四个月了。驻宁远、锦州一线；辽沈腹地已失，军籍暂系京师边镇粮台。'},
    {id:'jingying', name:'京营', kind:'bu', men:9, supply:50, morale:42, prov:'京师(北直隶)',
     note:'三大营额兵二十万，实九万，半是老弱；勋贵吃空饷是惯例。'},
    {id:'sanbian', name:'三边秦军', kind:'qi', men:6, supply:52, morale:55, prov:'陕西',
     note:'榆林劲旅，耐苦善战，镇压流寇全赖此军。'},
    {id:'dongjiang', name:'东江军', kind:'shui', label:'岛营', men:2.5, supply:36, morale:45, prov:'山东',
     note:'毛文龙部，孤悬皮岛，号称十万、实数两万五，牵制后金后背。军籍系山东粮台——登莱征水师可补入。'},
  ],
  qing: {name:'后金八旗', leader:'皇太极', men:14, supply:72, support:58,
     note:'萨尔浒之后，八旗野战未尝大败；今汗新立，收蒙古仆从、编汉军火器，控弦之士十余万——志在图辽西、窥关门。'},
  rebels: {
    '陕西': {name:'流民军', leader:'王嘉胤', men:1.0, supply:32, support:56,
     note:'陕北饥民，澄城王二发难于先，府谷王嘉胤聚众于后。旋灭旋起，无根之兵。'}
  }
};

/* ============ 市舶司·海外贸易航线 ============
   收益每季结算：base × 开海系数 × 官员配合 × 士绅配合（详见 game.js settleTrade）
   need: seaOpen 开海度要求；cond: 其他前置条件说明 */
const TRADE_ROUTES = [
  {id:'korea', name:'朝鲜·人参皮货', goods:'以绸缎瓷器易人参貂皮', need:1, base:{treasury:3},
   desc:'藩属旧谊，朝贡之外私市亦繁——月港一口，利薄。'},
  {id:'ryukyu', name:'琉球·海贝硫黄', goods:'瓷器绸缎易海贝、硫黄、马匹', need:1, base:{treasury:2, foreign:1},
   desc:'守礼之邦，朝贡最勤——那霸港虽小，东海之桥也。'},
  {id:'japan', name:'日本·白银', goods:'丝、瓷、糖易东瀛白银', need:2, base:{treasury:6},
   desc:'长崎一港，白银堆积——须正式开海，唐船方得大通。'},
  {id:'annan', name:'安南·稻米', goods:'以盐铁绸布易占城稻米', need:2, base:{grain:7},
   desc:'占城稻早熟耐旱——开海之后，岭南饥荒可济。'},
  {id:'nanyang', name:'南洋·香料', goods:'瓷器丝绸易胡椒苏木', need:3, base:{treasury:5, foreign:1},
   desc:'满剌加、吕宋诸港，番舶辐辏——远洋航线，须大開方可常通。'},
  {id:'siam', name:'暹罗·犀象香药', goods:'绸缎瓷器易犀角、象牙、沉速香', need:3, base:{treasury:4, foreign:1},
   desc:'暹罗贡舶岁岁来，香药充市——大開之后，方得岁岁直航。'},
  {id:'malacca', name:'满剌加·锡与胡椒', goods:'瓷器易锡、胡椒、苏木', need:3, base:{treasury:5},
   desc:'满剌加为西洋孔道——须大開海禁，远洋商队方敢往返。'},
  {id:'brunei', name:'渤泥·珠贝燕窝', goods:'瓷器绸缎易珠贝、燕窝、玳瑁', need:3, base:{treasury:3, foreign:1},
   desc:'渤泥故为洪武朝贡之邦——婆罗洲北岸珠贝燕窝，随西洋航路北运；大開后方得岁岁直航。'},
  {id:'taiwan', name:'台湾·鹿皮硫黄', goods:'瓷器铁器易鹿皮、硫黄、粮食', need:2, base:{treasury:2},
   desc:'大员互市，红毛夷与诸社交易——开海之后，闽船可合法赴台，利薄而系海防耳目。'},
  {id:'taixi', name:'泰西·白银与火器', goods:'生丝瓷器直航泰西，兼购红夷炮', need:3, base:{treasury:8}, cond:'外夷观感须在中平以上',
   desc:'澳门佛郎机人作掮客——大開之后，白银自吕宋大船而来。'},
  {id:'sumatra', name:'苏门答腊·金与胡椒', goods:'生丝易金砂、胡椒', need:3, base:{treasury:6},
   desc:'旧港、哑齐，黄金之地——宝船昔年曾至。'},
  {id:'guli', name:'古里·宝石', goods:'瓷器丝绸易宝石、珍珠', need:3, base:{treasury:7, foreign:1},
   desc:'古里西洋大国——三保太监立碑处，非大開不可至。'},
  {id:'ocean', name:'大航海·直航极西', goods:'宝船再下西洋，直抵泰西诸国', need:3, base:{treasury:10, foreign:2}, cond:'须新政·月港开海、舟师护航',
   desc:'三保太监旧迹——耗点、耗银、耗年，非一季可成。'},
];

/* ============ 军务·征伐目标 ============
   stages: 战役阶段链；每季一役，胜率=战力比+策略修正+科技/将领加成 */
const WAR_TARGETS = [
  {id:'liao', name:'辽东之役', foe:'后金/清', need:'精锐十万、粮饷充足',
   desc:'光复辽沈，雪萨尔浒之耻。五战而后定：先复广宁，再取锦州，松山摧其锋，辽阳下而沈阳孤——一城一役，不可躐等。',
   stages:['广宁之役','锦州之役','松山之役','辽阳之役','沈阳决战'],
   enemy:()=>{ const q=S.forces.qing; const w=(S.wars&&S.wars.liao)||{stage:0};
     // 建州兵悍，且愈深入抵抗愈烈：阶段系数递增，然每克一役敌底数实损——曲线须随胜仗递减，勿令「消杀不完」
     // v190：早期八旗方张（宁锦、己巳之岁正是其锋）——开局不可碾压，岁久而我蓄力渐成则其 additive 渐衰
     return +(q.men*(1.9+0.35*w.stage)+(S.year<1632?12:S.year<1638?5:0)).toFixed(1); },
   onWinStage:'敌军受创，锐气渐折。',
   onFinal:'沈阳克复，辽左重光！皇太极率残部北遁建州老营——萨尔浒之耻，今日得雪！'},
  {id:'jianzhou', name:'犁庭之役', foe:'后金残部', need:'复辽之后、精锐八万',
   desc:'沈阳虽复，虏酋率残部北遁建州老营，收合余烬，日夜思卷土。赫图阿拉者，彼族兴王之窟也——犁其庭，扫其穴，焚其积聚，迁其编氓：此辽事最后一战，竟之则国本永固。',
   stages:['抚顺之役','赫图阿拉决战'],
   enemy:()=>{ const q=S.forces.qing; return +(q.men*1.5+3).toFixed(1); },
   onWinStage:'建州诸砦闻风而溃，焚寨北走者相属于道。',
   onFinal:'赫图阿拉火起，虏庭犁平——自萨尔浒以来三十年辽患，自此而绝！'},
  {id:'chahar', name:'漠南之役', foe:'察哈尔部', need:'边军可用',
   desc:'林丹汗首鼠两端，屡为后金向导。平定漠南，则断敌臂膀、复我九边藩篱。',
   stages:['归化城之役','漠南逐北'],
   enemy:()=>{ const w=(S.wars||{}).chahar; const st=w&&w.stage?w.stage:0; return +(12+st*5).toFixed(1); },
   onWinStage:'蒙古诸部震怖，来归者日众。',
   onFinal:'察哈尔溃散，漠南诸部奉正朔——后金从此失其向导！'},
  {id:'korea', name:'援鲜复国之役', foe:'清·驻朝偏师', need:'辽海无警、舟师可渡、精锐八万',
   desc:'朝鲜，大明最忠之藩也——壬辰之役，神宗皇帝倾国力救之。丁卯、丙子两胡乱，彼国宗社陆沉，被迫改事建虏，而义州、济州之义民犹奉崇祯正朔。遣舟师渡鸭绿，助其复国，则断建虏右臂，复我东藩。',
   stages:['义州之役','平壤之役','汉城复国'],
   enemy:()=>{ const q=S.forces.qing; return +(q.men*1.2).toFixed(1); },
   onWinStage:'朝鲜义兵四起响应，箪食壶浆以迎王师——此万历东征旧卒之后也。',
   onFinal:'汉城克复，朝鲜复国！国王再奉大明正朔，遣陪臣谢恩——建虏右臂既断，东藩复为我屏翰！'},
  {id:'beifa', name:'北伐复京', foe:'清·定鼎之师', need:'偏安非久计：精锐十万、粮饷充足',
   desc:'还我河山。自江淮誓师北向：先复济南，再克京师，驱逐建虏出关——此王业之所系也。',
   stages:['济南之役','京师收复战','通州决战'],
   enemy:()=>{ const q=S.forces.qing; return q.men*2.5; },
   nanming:true,
   onWinStage:'北地父老箪食壶浆，来迎王师。',
   onFinal:'京师光复！告祭太庙，还于旧都——十七年国耻，一朝而雪！'},
];

/* ============ 四裔征伐（定制战役，由地图各国"出兵"引入） ============ */
WAR_TARGETS.push(
  {id:'nihon', name:'东征日本之役', foe:'日本·德川幕府', need:'月港开海、舟师足用',
   desc:'元世祖两征日本，皆败于飓风——倭恃海为天堑，遂轻中华。今其锁国自守，而白银红铜之利甲于海外。欲扬国威：先取对马、壹岐，略定九州，再入山阳，直抵大坂。然舟师涉海三千里，风暴难测，非万全之师不可轻举。',
   stages:['对马岛之役','九州之役','山阳道之役','大坂受降'],
   sea:2, storm:true,
   enemy:()=>{ const w=(S.wars||{}).nihon; const st=w&&w.stage?w.stage:0; return +(15+st*3).toFixed(1); },
   onWinStage:'舟师克捷，倭人震恐，沿海诸侯遣使请和。',
   onFinal:'大坂城下受降！幕府谢罪，许开长崎、平户二港通商，岁输白银十万两——自唐以来未张之国威，今日扬于海外，四夷咸震！',
   finalFx:()=>{ S.flags.nihonTrade=true; S.treasury+=60; S.foreign=Math.min(100,S.foreign+10); S.log.push('东征奏凯，日本开市'); }},
  {id:'annamw', name:'征安南之役', foe:'安南·郑主', need:'两广滇兵可用',
   desc:'安南久旷职贡，郑主专国，视天朝如无物。昔成祖郡县其地，宣德弃之——今兴问罪之师，复其贡职，正南藩之名分。',
   stages:['谅山之役','升龙受降'],
   enemy:()=>10,
   onWinStage:'谅山既拔，郑主震恐，遣使奉表请罪。',
   onFinal:'升龙城下受降！安南复奉正朔，岁贡加倍——南徼诸邦，自此知天朝之不可狎。',
   finalFx:()=>{ S.flags.annamTribute=true; S.flags.annamDouble=true; S.foreign=Math.max(0,S.foreign-6); S.log.push('征安南奏凯，岁贡加倍'); }},
  {id:'miandianw', name:'征缅甸之役', foe:'缅甸·东吁王朝', need:'滇兵可用',
   desc:'莽氏侵我三宣六慰故地，滇西土司仰其鼻息。遣军出腾越，复我羁縻，则西南边患可弭。',
   stages:['麓川之役','阿瓦城下'],
   enemy:()=>9,
   onWinStage:'麓川克复，诸土司反正来归。',
   onFinal:'阿瓦城下，缅人纳质请和，三宣六慰重奉大明号令——西南边徼复安，麓川之祸遂绝。',
   finalFx:()=>{ S.flags.mianVassal=true; S.foreign=Math.min(100,S.foreign+4); S.log.push('征缅奏凯，三宣六慰复归'); }},
  {id:'khalkhaw', name:'漠北之役', foe:'喀尔喀诸部', need:'精锐八万、粮草转运',
   desc:'大漠之外，粮运艰难——卫霍绝漠之役，非倾国之储不办。然逐喀尔喀于斡难河，则建虏不敢西顾，九边烽烟可熄。',
   stages:['斡难河逐北','杭爱山受降'],
   enemy:()=>{ const w=(S.wars||{}).khalkhaw; const st=w&&w.stage?w.stage:0; return +(8+st*4).toFixed(1); },
   onWinStage:'大漠扬威，诸部远徙，牛羊辎重委弃蔽野。',
   onFinal:'杭爱山下受降，土谢图汗奉表称藩——漠北烟尘，自此而定。',
   finalFx:()=>{ S.fanbu=Math.min(100,(S.fanbu===undefined?45:S.fanbu)+10); S.army+=5; const _q=S.forces&&S.forces.qing; if(_q) _q.men=Math.max(1,+(_q.men-1).toFixed(1)); S.log.push('漠北扬威，喀尔喀称藩'); }},
  {id:'yeerqiangw', name:'西域之役', foe:'叶尔羌汗国', need:'劳师远征，粮运万里',
   desc:'自哈密而西，三千里流沙。汉唐西域都护故地，今为叶尔羌所据。劳师远征，得不足偿费——然玉门之外再指汉家旌旗，亦千载盛事。',
   stages:['哈密西进','叶尔羌城下'],
   enemy:()=>7,
   onWinStage:'哈密复通，西域商路渐启，诸城郭小国遣使献马。',
   onFinal:'叶尔羌城下受币，汗奉表称臣，绢马之贡复通——断匈奴右臂，古之良策也。',
   finalFx:()=>{ S.flags.yeerTrade=true; S.treasury+=20; S.log.push('西域称臣，绢马复通'); }}
);
/* 东极宣慰：苦夷之岛，一抚即定 */
WAR_TARGETS.push({id:'kuye', name:'东极宣慰', foe:'苦夷诸部', need:'开海二重、辽海无警、舟师可渡',
  desc:'极东有苦夷之岛，费雅喀、阿伊努所居，猎貂捕珠，不通文字。岛悬绝海，一抚即定——遣舟师宣谕，树大明之帜于东海之极，貂皮、海东青之贡可通。',
  stages:['东极之抚'], sea:2,
  enemy:()=>3,
  onWinStage:'舟师抵岛，诸部聚观，惊为天人。',
  onFinal:'苦夷诸部奉貂皮、海东青来降，愿为大明外藩——大明之帜，树于东海之极。'});
/* 大员之役：逐红夷，复台湾 */
WAR_TARGETS.push({id:'taiwanw', name:'大员之役', foe:'红毛夷（和兰）', need:'开海二重、舟师可用',
  desc:'台湾乃闽海之外障，澎湖其门户也。红毛夷据大员筑城已有年矣，贩我生丝、虐我渔户，又扼漳泉商舶之路——卧榻之侧，岂容夷人酣睡。遣舟师先取澎湖，继围大员，逐红夷于海外，则闽海安而市舶通。',
  stages:['澎湖扬威','大员城下'], sea:2,
  enemy:()=>6,
  onWinStage:'舟师克澎湖，红夷退保大员孤城，漳泉商舶相庆于海上。',
  onFinal:'大员城下，红夷举白旗乞降，献其城垒、铳炮、番货，扬帆遁归巴达维亚——台湾复归华夏，海波不扬。'});

/* ============ 批次三：一府一战 · 传檄而定 ============
   战役阶段 → 府级单位映射：每克一战，其府即于舆图变色来归（stages[阶段序]=府名表）；
   全定之际传檄四方，xiParents 所列区域余府连片倒戈（已在克者不重计）。
   府名须与 mapfuxian.js 之 FU_META 键名一字不差。 */
const WAR_STAGE_FU = {
  liao:      { stages:[['广宁','义州'],['锦州','杏山·塔山'],['松山'],['辽阳','海州','盖州'],['沈阳中卫']], xiParents:['辽东'] },
  jianzhou:  { stages:[['抚顺'],['兴京（赫图阿拉）']], xiParents:['后金'] },
  korea:     { stages:[['平安道'],['黄海道'],['京畿道']], xiParents:['朝鲜'] },
  chahar:    { stages:[['喀喇沁·东土默特'],['察哈尔']], xiParents:['察哈尔部'] },
  nihon:     { stages:[['九州·筑肥'],['九州·肥萨'],['山阳','山阴','四国'],['畿内','东海','甲信','北陆','关东','奥羽','松前']], xiParents:['日本'] },
  annamw:    { stages:[['高平'],['昇龙']], xiParents:['安南'] },
  miandianw: { stages:[['掸邦诸土司'],['阿瓦']], xiParents:['缅甸'] },
  khalkhaw:  { stages:[['车臣汗部'],['土谢图汗部','札萨克图汗部']], xiParents:['喀尔喀蒙古'] },
  beifa:     { stages:[['济南府'],['顺天府'],[]], xiParents:[] },   // 北伐全定：江北诸省府县随省土归治
  taiwanw:   { stages:[[],[]], xiParents:['台湾'] },
  mobei:     { stages:[[],[],[]], xiParents:['东海女真','野人女真'] },   // 捕鱼儿海全定：东海、野人诸部震慑传檄——舆图不再有不可击之残虏
};
/* 蕞尔问罪诸役（punish_*）不设阶段府——奏凯即全区传檄，按版籍地各父区域兜底 */
/* sea: 开海度门槛（涉海者另须舟师充裕，见 warGate） */
const PUNISH_WARS = {
  '土默特部':{e:6, t:'归化之役', fx:()=>{ S.fanbu=Math.min(100,(S.fanbu===undefined?45:S.fanbu)+8); const _q=S.forces&&S.forces.qing; if(_q) _q.men=Math.max(1,+(_q.men-0.5).toFixed(1)); }},
  '和硕特汗国':{e:5, t:'青海之役', fx:()=>{ S.fanbu=Math.min(100,(S.fanbu===undefined?45:S.fanbu)+6); const _q=S.forces&&S.forces.qing; if(_q) _q.men=Math.max(1,+(_q.men-0.5).toFixed(1)); }},
  '卫拉特蒙古':{e:7, t:'阿尔泰之役', terr:0.05, terrNote:'天山北路，风沙苦寒', note:'卫拉特诸部远在天山北路，伐之劳师——然可孤叶尔羌之援。', fx:()=>{ S.fanbu=Math.max(0,(S.fanbu===undefined?45:S.fanbu)-4); const _q=S.forces&&S.forces.qing; if(_q) _q.men=Math.max(1,+(_q.men-1).toFixed(1)); }},
  '朝鲜':{e:8, t:'鸭绿之役', note:'朝鲜，世忠之藩也——万历皇帝倾国力救之于壬辰，今反加兵焉？天下闻之，谓大明何如主？', fx:()=>{ S.foreign=Math.max(0,S.foreign-10); }},
  '琉球':{e:2, t:'那霸之役', sea:2, note:'守礼之邦，蕞尔小岛，兼迫于倭——伐之无所得，徒失远人之心。', fx:()=>{ S.foreign=Math.max(0,S.foreign-6); }},
  '暹罗':{e:6, t:'湄南之役', note:'暹罗朝贡不绝，于我无衅——万里涉海伐无过之国，劳师糜饷，四夷解体。', fx:()=>{ S.foreign=Math.max(0,S.foreign-6); }},
  '乌思藏':{e:4, t:'入藏之役', terr:0.08, terrNote:'高原寒苦，人马多病', note:'藏地佛法所被，刀兵加于佛土，非盛世之事。', fx:()=>{ S.people=Math.max(0,S.people-5); }},
  '哈萨克':{e:6, t:'天山北之役', terr:0.05, terrNote:'草原辽远，逐水草而迷'},
  '阿富汗':{e:7, t:'兴都库什之役', terr:0.07, terrNote:'崇山绝险，辎重难继'},
  '波斯':{e:10, t:'波斯远征', terr:0.05, terrNote:'沙漠酷暑，水草难觅', note:'萨法维火器精良，道路阻远——非万全之师不可轻举。'},
  '莫卧儿':{e:22, t:'身毒远征', stages:['德里之役','亚格拉之役'], terr:0.08, terrNote:'暑湿瘴疠，北兵不服水土', note:'沙贾汗朝府库充盈，战象蔽野、火器精良，盛时甲于西海——万里远征身毒，非倾国万全之师不可轻举。'},
  '俄罗斯沙皇国':{e:8, t:'绝漠之役', terr:0.10, terrNote:'寒漠绝域，冻馁载道', note:'西伯利亚苦寒，堡寨稀疏——得其地不可耕，徒费钱粮。', fx:()=>{ S.treasury+=4; }},
  '吕宋':{e:7, t:'吕宋之役', sea:2, note:'马尼拉番银之利甲于南洋，西夷据埠课我商舶——舟师南指，可夺其利。'},
  '苏门答腊':{e:6, t:'旧港之役', sea:2, note:'亚齐称雄海峡，胡椒金砂所出——下旧港，则南洋门户在我。'},
  '爪哇':{e:6, t:'爪哇之役', sea:2, note:'红夷据巴达维亚，课税爪哇海——逐其商馆，市舶之利归我。'},
  '渤泥':{e:3, t:'渤泥之役', sea:2, note:'珠贝燕窝之邦，素通贡市——蕞尔小邦，胜之不武。'},
  '丹老':{e:3, t:'丹老之役', sea:2, note:'丹那沙林外海岛民，渔采为生——兵至即服。'},
  '满剌加':{e:4, t:'满剌加之役', sea:2, note:'满剌加扼西洋之咽喉，红夷筑城据之——复此咽喉，则东西洋路皆通。'},
  '奥斯曼':{e:12, t:'极西远征', note:'奥斯曼据两海之间，火器雄于绝域——道远万难，非倾国万全之师不可轻举。'},
};
Object.entries(PUNISH_WARS).forEach(([n,c])=>WAR_TARGETS.push({id:'punish_'+n, name:'问罪之师·'+n, foe:n,
  need: c.sea ? '开海二重 · 舟师充裕' : '义战则昌，不义则殆',
  sea: c.sea||0,
  desc:(c.note||'蕞尔小邦，本无大罪于我。')+'兴师问罪，胜之不武——徒费钱粮，远人寒心，其利甚薄。'+(c.sea?'涉海远征，舟师为先，庙算在前。':'远征绝域，粮运为先，庙算在前。'),
  stages:c.stages||[c.t], enemy:()=>+(c.e*(1+Math.max(0,((S&&S.year)||1628)-1628)*0.04)).toFixed(1),
  onWinStage:'师至彼境，彼邦震恐。',
  onFinal:n+'奉表谢罪，遣使入贡——然天下闻之，谓我以大凌小，非王者之师。',
  finalFx:()=>{ (c.fx||(()=>{}))(); S.foreign=Math.max(0,S.foreign-8); S.people=Math.max(0,S.people-4); S.log.push('远征'+n); }}));

/* ============ 四裔辑宁（羁縻通商，非征伐） ============
   以册封、宣谕、互市辑宁诸邦——刀枪之外，自有怀柔。 */
/* year: 最早可遣之年；sea: 开海度；foreignMin: 外夷观感下限 —— 早期不可一季刷完 */
const DIPLO_ACTS = [
  {id:'liuchiu', name:'琉球宣慰', cost:8, need:'登基后方可', year:1628,
   desc:'琉球守礼之邦，冠带琉球，奉我正朔——虽迫于倭势兼贡萨摩，而事明之心至死不改。厚往薄来，遣使宣慰。',
   fx:'外夷+5 · 民心+2', effect:{foreign:5, people:2},
   done:'册使至那霸，中山王率百官郊迎，北向谢恩——守礼之邦，终明之世，朝贡不绝。'},
  {id:'annam', name:'安南册封', cost:12, need:'须崇祯三年后 · 外夷≥35', year:1629, foreignMin:35,
   desc:'安南黎、莫并立，久旷职贡。遣使册封黎皇为安南国王，谕以名分——南藩既正，岁贡复通。',
   fx:'外夷+5 · 此后每季岁贡入库二万两', effect:{foreign:5}, passive:'annamTribute',
   done:'册使升龙宣诏，黎皇北面受封，遣陪臣入贡金银器、犀角、沉香——岁贡自此复通。'},
  {id:'miandian', name:'缅甸抚谕', cost:12, need:'须崇祯三年后 · 外夷≥32', year:1629, foreignMin:32,
   desc:'三宣六慰，本我羁縻之地，为莽氏所侵，渐至脱幅。遣官抚谕诸土司，悬以赏格，复其内向之心。',
   fx:'外夷+4 · 云南民怨稍平', effect:{foreign:4}, provUnrest:{name:'云南', down:8},
   done:'抚谕官遍历车里、老挝、木邦诸司，土司咸受敕书——西南边徼，稍复旧观。'},
  {id:'nihon', name:'日本通商', cost:8, need:'正式开海 · 外夷≥40 · 崇祯四年后', sea:2, year:1630, foreignMin:40,
   desc:'德川氏锁国自守，唯开长崎一港，许唐船互市。刀兵不可得兼，贸易则可——白银、红铜，正为国用。',
   fx:'国库+18（白银内流） · 外夷+3', effect:{treasury:18, foreign:3},
   done:'唐船数艘入长崎，易白银十数万两而归。彼虽锁国，利之所在，海道自通——然市利不及传闻之半。'},
  {id:'khalka', name:'漠北市马', cost:8, need:'须崇祯二年后', year:1628,
   desc:'漠北喀尔喀诸部，处后金之北、大漠之外，不相统属。遣使携茶布市马，结其心，亦侦建虏动静。',
   fx:'军心+3 · 厂卫+2（塞外耳目）', effect:{army:3, intel:2},
   done:'土谢图汗遣使献马九匹，受茶布而去——塞外风声，自此渐有所闻。'},
  {id:'chabuer', name:'宣谕察哈尔', cost:10, need:'须崇祯二年后 · 外夷≥30', year:1628, foreignMin:30,
   desc:'林丹汗据漠南，首鼠两端，屡为建虏向导。遣使宣谕祸福，许以市赏——羁縻得住，便是九边之屏。',
   fx:'藩部+6 · 厂卫+2（察哈尔动静）', effect:{fanbu:6, intel:2},
   done:'使至归化城，林丹汗受币，遣台吉随使入谢——虽未可深恃，边墙之外，耳目渐通。'},
  {id:'mashi', name:'张家口马市', cost:14, need:'须崇祯四年后 · 外夷≥38', year:1630, foreignMin:38,
   desc:'张家口、杀虎口，隆庆和议旧设马市。重开两市，以茶布易胡马——市者，羁縻之长策也。',
   fx:'藩部+8 · 此后每季马税入库三万两', effect:{fanbu:8}, passive:'maMarket',
   done:'马市重开，胡商云集，茶马络绎——边民称便，市税入库，九边少了刀兵，多了市声。'},
  {id:'xianluo', name:'暹罗入贡', cost:8, need:'正式开海 · 崇祯五年后 · 外夷≥42', sea:2, year:1631, foreignMin:42,
   desc:'暹罗古称赤土，洪武以来朝贡不绝。遣使谕以海禁既开，暹罗贡舶可直航月港。',
   fx:'国库+10（香药犀象） · 外夷+3', effect:{treasury:10, foreign:3},
   done:'暹罗贡舶抵月港，进犀角、象牙、沉速香——市易所得，充溢市舶。'},
  {id:'aomen', name:'澳门宣谕', cost:8, need:'须崇祯二年后 · 外夷≥28', year:1628, foreignMin:28,
   desc:'佛郎机人赁居澳门，岁输地租。遣官宣谕：守我法度，通市如故；一有踰越，绝市逐之。',
   fx:'外夷+4 · 厂卫+3（泰西闻见）', effect:{foreign:4, intel:3},
   done:'夷目接诏，免冠稽首，愿岁输租银、岁进火器图样——泰西动静，自此可问。'},
  {id:'haixi', name:'招抚海西女真', cost:15, need:'须崇祯四年后 · 外夷≥36', year:1630, foreignMin:36,
   desc:'海西四部之余，乌拉、叶赫遗民，多为建虏所并，怨之入骨。遣使招抚，许复故地——建虏之侧，埋一暗刺。',
   fx:'藩部+4 · 建虏稍孤（虏势-3%）', effect:{fanbu:4, enemyRate:-0.03},
   done:'叶赫遗率数百帐来归，言建虏征敛之苦——皇太极之侧，自此多一隐忧。'},
  {id:'wusizang', name:'乌思藏请封', cost:10, need:'须崇祯三年后', year:1629,
   desc:'乌思藏诸法王，洪武永乐旧有封赏。遣使赍敕入藏，封阐化、赞善诸王，茶马之好不绝。',
   fx:'外夷+3 · 民心+2', effect:{foreign:3, people:2},
   done:'阐化王遣使随使入贡，献佛像、氆氇、良马——西陲安宁，茶马如故。'},
  {id:'tusi', name:'西南宣威', cost:8, need:'须崇祯二年后', year:1628,
   desc:'贵州、广西诸土司，叛服不常。遣官宣威布德，清其赋役——土司安，则西南安。',
   fx:'外夷+2 · 贵州民怨稍平', effect:{foreign:2}, provUnrest:{name:'贵州', down:8},
   done:'宣慰安氏以下诸土司咸受约束，刻木为誓——西南烽烟，暂得消弭。'},
];
/* ============ 己巳之变（崇祯二年冬·剧本事件链） ============
   side 字段由 game.js 解释：
   yuan/sun/zud 数字=好感增减; manFate=满桂处置; yuanJail=下狱; neichu=内帑 */
const JISI_STAGES = {
  alarm: {from:'八百里加急·蓟镇', title:'皇太极入塞！',
    text:'崇祯二年冬，塞外警讯雪片飞来——皇太极亲统八旗，以蒙古人为向导，绕开宁锦坚城，破喜峰口、大安口而入！遵化陷，三屯营陷，敌骑直逼京师。朝野震恐：建奴兵临城下，还是嘉靖年间的事，距今八十年了……',
    choices:[
      {t:'命蓟镇残部死守要道，急谕袁崇焕率关宁军回援', hint:'史载如此。军队-3，袁崇焕闻讯感奋', effect:{army:-3}, side:{yuan:5}, next:'man'},
      {t:'起复孙承宗督师通州，与袁崇焕东西犄角', hint:'双保险。国库-30，军队+2', effect:{treasury:-30,army:+2}, side:{sun:5}, next:'man'},
      {t:'闭京师九门坚壁，待其饱掠自去', hint:'示弱于天下。民心-8，军队-5', effect:{people:-8,army:-5}, next:'man'},
    ]},
  man: {from:'军门·满桂军报', title:'满桂勤王至京',
    text:'大同总兵满桂，提五千骑兵，雪夜兼行，两日一夜抵京，顿兵永定门外。士卒冻得拉不开弓，犹自请战。皇太极军屯南海子，游骑四出打粮。兵部请旨：勤王诸军，战守如何措置？',
    choices:[
      {t:'促满桂出战，挫其锋锐', hint:'急功。敌以逸待劳——史载满桂即殁于此役', side:{manFate:'attack'}, next:'jian'},
      {t:'命满桂稳扎城下，与袁崇焕军犄角，不许浪战', hint:'持重。满桂存活之机大增', side:{manFate:'hold'}, next:'jian'},
      {t:'发内帑二十万犒勤王诸军，令轮番袭扰敌营', hint:'内帑-20，军队+5，满桂感奋效死', effect:{army:+5}, side:{manFate:'reward', neichu:-20}, next:'jian'},
    ]},
  jian: {from:'内廷·东厂密报', title:'反间',
    text:'京师围解在即，夜半却有流言透入九门：后金放回的两名太监言之凿凿——"袁督师与皇太极，早有密约。"朝野沸腾，言官弹章已压不住了。而祖大寿此刻，正在袁崇焕帐中。',
    choices:[
      {t:'平台召对，立拿袁崇焕下诏狱', hint:'史载如此。军队-12，文官+3——关宁军心，另说', effect:{army:-12,wenguan:+3}, side:{yuanJail:true}, next:'zud'},
      {t:'佯为不知，温旨慰劳，密察其行', hint:'袁崇焕+10，文官-6', effect:{wenguan:-6}, side:{yuan:10}, next:'after'},
      {t:'当众焚毁流言，加赐尚方剑', hint:'用人不疑。袁崇焕+15，军队+5，文官-10', effect:{army:+5,wenguan:-10}, side:{yuan:15}, next:'after'},
    ]},
  zud: {from:'兵部·五军都督府急报', title:'关宁军东走！',
    text:'袁督师下狱，祖大寿面无人色，当夜率关宁精骑拔营东走，直奔山海关！京师勤王诸军，一时去了精锐。追，还是不追？',
    choices:[
      {t:'命孙承宗飞骑追谕，晓以忠义', hint:'老督师在辽人心中有分量。军队-4，祖大寿+5', effect:{army:-4}, side:{zud:5}, next:'after'},
      {t:'下罪己诏，责己轻信流言', hint:'姿态做足。民心-5，军队-2', effect:{people:-5,army:-2}, next:'after'},
      {t:'听其自去，京师自有城守', hint:'军队-15', effect:{army:-15}, next:'after'},
    ]},
  after: {from:'战后盘点', title:'己巳之变·终局', end:true},
};

/* ============ 天赋树（跨局养成·累世修为） ============ */
const TALENT_TREE = {
  long: {name:'帝本', desc:'龙体与国寿', levels:[
    {cost:1, name:'固本', desc:'每季精力回血+3'},
    {cost:2, name:'调息', desc:'批复奏疏耗精-1'},
    {cost:3, name:'延寿', desc:'累死之限推后十年'},
    {cost:4, name:'摄生', desc:'每季精力回血再+2'},
    {cost:5, name:'龟龄', desc:'累死之限再推后十年'},
  ]},
  cang: {name:'太仓', desc:'太仓与内帑', levels:[
    {cost:1, name:'节用', desc:'每季库银亏空减免一成'},
    {cost:2, name:'厘金', desc:'每季商税多征五万'},
    {cost:3, name:'开源', desc:'开局国库+80万'},
    {cost:4, name:'泉府', desc:'每季商税再多征八万'},
    {cost:5, name:'日积', desc:'开局国库再+120万'},
  ]},
  jun: {name:'五军', desc:'军伍与边备', levels:[
    {cost:1, name:'阅营', desc:'开局军心+5'},
    {cost:2, name:'足饷', desc:'边患军心折损减半'},
    {cost:3, name:'利器', desc:'开局军心再+7'},
    {cost:4, name:'厉兵', desc:'开局军心再+6'},
    {cost:5, name:'节制', desc:'边患军心折损再减半（仅余四分之一）'},
  ]},
  ren: {name:'耳目', desc:'识人与人心', levels:[
    {cost:1, name:'知人', desc:'官员初始忠诚+5'},
    {cost:2, name:'推心', desc:'私下互动忠诚额外+1'},
    {cost:3, name:'众望', desc:'官员忠诚每季+1'},
    {cost:4, name:'明鉴', desc:'官员初始忠诚再+5'},
    {cost:5, name:'归心', desc:'私下互动忠诚额外再+1'},
  ]},
  tian: {name:'休咎', desc:'灾异与天象', levels:[
    {cost:1, name:'祈年', desc:'灾害概率减一成'},
    {cost:2, name:'蠲赈', desc:'灾害损失减两成'},
    {cost:3, name:'天佑', desc:'每局一次，民变、库竭之亡自动化解'},
    {cost:4, name:'禳灾', desc:'灾害概率再减一成'},
    {cost:5, name:'社稷', desc:'天佑每局可再化解一次'},
  ]},
  fu: {name:'爱民', desc:'民心与休养', levels:[
    {cost:1, name:'轻徭', desc:'民心自稳每季额外+1'},
    {cost:2, name:'省刑', desc:'灾荒所伤民心再减一分'},
    {cost:3, name:'仁声', desc:'开局民心+10'},
    {cost:4, name:'休养', desc:'民心低于六十即渐苏（原为五十）'},
    {cost:5, name:'泽被', desc:'开局民心再+10'},
  ]},
  hai: {name:'海疆', desc:'市舶与水师', levels:[
    {cost:1, name:'市舶', desc:'互市之利每季+3万两'},
    {cost:2, name:'楼船', desc:'开局沙船+6艘、福船+4艘'},
    {cost:3, name:'鲸波', desc:'丝绸船每季可多发一艘'},
    {cost:4, name:'飞舟', desc:'丝绸船每季再可多发一艘'},
    {cost:5, name:'镇海', desc:'开局沙船再+8艘、福船再+6艘'},
  ]},
  wu: {name:'武学', desc:'武备与选锋', levels:[
    {cost:1, name:'讲武', desc:'开局武库甲仗+4万套、战马+1万匹'},
    {cost:2, name:'选锋', desc:'新募之兵入伍之季，军心+2'},
    {cost:3, name:'神机', desc:'开局火器+2万、军心+5'},
    {cost:4, name:'火攻', desc:'开局火器再+2万、甲仗再+2万套'},
    {cost:5, name:'天兵', desc:'新募之兵入伍之季，军心+4（原为+2）'},
  ]},
};

/* ============ 泰西闻见报（三十年战争世界线·寓教于乐） ============ */
const TEXI_NEWS = [
  {y:1627,q:4,t:'泰西诸国鏖兵已九年：日耳曼皇帝之军与丹麦国王交兵于北地，丹麦屡败，国土大半沦丧。'},
  {y:1628,q:2,t:'法兰西国王亲围拉罗谢尔——此城乃胡格诺派最后的壁垒，黎塞留筑长堤锁港，城中粮尽，守者食鼠啖革。'},
  {y:1628,q:4,t:'拉罗谢尔陷落，法王班师入巴黎。泰西人言：法相黎塞留之谋，自此无掣肘。'},
  {y:1629,q:3,t:'丹麦王与皇帝议和于吕贝克，退出战局。泰西人言：波罗的海之瑞典王古斯塔夫，整军欲南下矣。'},
  {y:1630,q:3,t:'瑞典王古斯塔夫二世率新军渡海，登陆日耳曼北岸，连败帝军——其军纪严明，炮队轻利，泰西诸国侧目。', effect:{foreign:+2}},
  {y:1630,q:4,t:'澳门夷商言：瑞典炮轻巧，远胜佛郎机旧式，北兵皆尚火器。徐光启闻之，再请遣人赴澳募炮师、购西洋炮。', spawn:'artillery'},
  {y:1631,q:2,t:'帝军攻陷马格德堡，纵兵屠城，死者数万，泰西震动，新教诸国皆切齿。'},
  {y:1631,q:3,t:'瑞典王大破帝军于布赖滕费尔德，斩俘数万——泰西战局，自此翻转。'},
  {y:1632,q:2,t:'瑞军南进，连下巴伐利亚诸城。皇帝复起华伦斯坦为帅。'},
  {y:1632,q:4,t:'卢岑之战，瑞典王阵殁于乱军，瑞军悲愤，仍破帝军。泰西人惜之：北地雄主，天不假年。'},
  {y:1634,q:1,t:'华伦斯坦为皇帝所忌，解其职——未几，为其麾下刺死于埃格尔。泰西将相之猜，不减于我朝。'},
  {y:1634,q:3,t:'皇帝之子与西班牙军合兵，大败瑞典于讷德林根，瑞军新挫。'},
  {y:1635,q:2,t:'法兰西向西班牙宣战，泰西战火愈炽，几无净土。'},
  {y:1636,q:2,t:'西班牙银船横渡大洋，岁以为常。泰西人言：白银大半，终归换得中国丝瓷而去。', effect:{treasury:+8}},
];

/* 换将廷推池（明末武将名，勿与朝班重名） */
const GENERALS = ['曹文诏','曹变蛟','左良玉','贺人龙','尤世威','猛如虎','虎大威','杨御蕃','唐通','白广恩','马科','王朴','倪宠','祖宽','祖泽润','刘泽清','高杰','黄得功','周遇吉','金国凤','左光先','陈永福','牛成虎','李辅明','猛先捷','孙守法','尤世禄','贺虎臣',
 '赵率教','侯世禄','何可纲','朱梅','沈世魁','宋伟','祖大弼','祖大乐','艾万年','李卑','邓玘','汤九州','张全昌','孙应元','马祥麟','秦翼明','金日观','黑云龙','麻登云','王承胤','柳国镇','曹文衡','谢尚政',
 /* v207④ 史实武将扩容：辽将世家、剿寇诸镇、反复无常之辈——可用可防，全在陛下眼光 */
 '满桂','祖大寿','吴襄','马世龙','刘肇基','杨国柱','吴三桂','陈洪范','刘良佐','张应昌','徐勇','祖泽溥','金声桓','李成栋','姜瓖','张国维'];
/* v207④ 南明诸将：残局方登场——大西余部、郑氏舟师、忠贞营、东南义师（崇祯朝不出，入南明或年深方出） */
const GENERALS_NM = ['李定国','刘文秀','艾能奇','冯双礼','白文选','郑成功','郑鸿逵','张名振','张煌言','马进忠','李过','高一功','郝摇旗','刘体纯','袁宗第','王光兴'];

/* 虏营汉将池（v160 俘虏劝降）：皆故明降虏之将——阵擒之后，或劝其归正，或明正典刑。
   ab 为才具；note 书其降虏本末，归正入朝后随传，使玩家知其人劣迹。 */
const QING_GENS = [
  {name:'孔有德', ab:74, note:'孔有德，辽东人。故明登州参将，崇祯五年吴桥兵变，据登莱为乱逾年，败走泛海降虏，献红夷大炮与舟师，虏得火器自此始盛。'},
  {name:'耿仲明', ab:69, note:'耿仲明，辽东人。故明登州参将，与孔有德同为吴桥之变，登莱城破，相偕泛海降虏。'},
  {name:'尚可喜', ab:71, note:'尚可喜，辽东人。故明东江副将，隶毛文龙麾下；崇祯七年举广鹿岛兵降虏，辽东海防为之洞开。'},
  {name:'李永芳', ab:61, note:'李永芳，辽东铁岭人。故明抚顺游击，万历四十六年抚顺陷，首开城门降虏——明将降虏者，自此始也。'},
  {name:'佟养性', ab:64, note:'佟养性，辽东人。暗中通虏，事发下狱，越狱亡归建州，为虏督铸红夷大炮，总理汉人军民事。'},
  {name:'石廷柱', ab:60, note:'石廷柱，辽东人。故明广宁守备，天命间以城降虏，累为虏将前锋。'},
  {name:'金砺', ab:58, note:'金砺，辽东人。故明武弁，降虏后为汉军固山额真，屡从入塞。'},
  {name:'马光远', ab:57, note:'马光远，辽东人。故明参将，大凌河之役随祖大寿军溃，遂降于虏。'},
];


/* ---------- 新政·格致（单局科技树） ----------
   每季末得1格致点；循序而进；部分科技有史实年锁。
   lockYear: 未到年份不可研（寓教于乐）；discFlag: 有此前置旗标则耗点-1 */
const TECH_TREE = {
  jun: { name:'神机', desc:'兵者，国之大事', levels:[
   [
    {id:'jingying',name:'整顿京营',desc:'汰老弱、核虚饷，京营稍成军。',note:'军心+5',effect:{army:5}},
    {id:'junji',name:'精核军籍',desc:'勾检卫所军户，清出豪强隐占之额。',note:'国库+25；军心-2',effect:{treasury:25,army:-2}},
    {id:'banjun',name:'班军更番',desc:'班军赴京操备，更番代上，人不疲而备不弛。',note:'军心+3、民心+1',effect:{army:3,people:1}},
   ],   [
    {id:'hongyi',name:'红衣大炮',desc:'徐光启所购泰西巨炮也，号「红衣大将军」。宁远城头，曾以此炮殛一老酋。',note:'宁远、山海关壁垒+2；后金入塞，军心折损减半',effect:{fort2:true}},
    {id:'lumi',name:'仿制鲁密铳',desc:'鲁密国火绳枪，远及二百步，坚甲可穿。',note:'军心+4；（恒）兵仗局火器季产提速',effect:{army:4}},
    {id:'xuanfeng',name:'选锋营',desc:'诸军简其骁锐以为选锋，专任陷阵摧坚。',note:'军心+4、厂卫+2',effect:{army:4,intel:2}},
   ],   [
    {id:'suifa',name:'燧发枪',desc:'毕懋康《军器图说》载「自生火铳」，燧石击发，风雨不虞——机括之巧来自泰西，须开海通番，方得其图样。',note:'军心+8',effect:{army:8},req:['zheng',3],lockYear:1635},
    {id:'zhupao',name:'官窑铸炮',desc:'设厂自铸，毋仰给于佛郎机，炮日益精。',note:'军心+6',effect:{army:6}},
    {id:'zhanche',name:'偏厢战车',desc:'车环为营，铳炮相间，敌骑不得驰突。',note:'军心+5',effect:{army:5}},
   ],   [
    {id:'cheying',name:'车营合练',desc:'步、骑、炮、车合为一营，戚少保蓟镇遗法。',note:'军心+6；各省驻军+1万；流寇气焰渐杀',effect:{army:6,provTroops:1}},
    {id:'shuishi',name:'水师复振',desc:'复沿海水寨，修福船广船，海上稍备。',note:'军心+4、外夷+2',effect:{army:4,foreign:2}},
    {id:'mubing',name:'募兵代戍',desc:'卫所屯军老矣——改募壮士，以饷养兵，兵始可用。',note:'军心+4、民心-2（养兵费巨）',effect:{army:4,people:-2}},
   ],   [
    {id:'xinjun',name:'新建陆军',desc:'以泰西操法练一支新军——操典、铳尺皆自海舶而来，非开海不能办。自此大明有一支不一样的兵。',note:'军心+12；后金掠边渐稀',effect:{army:12},req:['zheng',3]},
    {id:'tieji',name:'关宁铁骑',desc:'辽马渐充，铁骑成军，堪与建奴驰逐塞上。',note:'军心+10',effect:{army:10}},
    {id:'wuju',name:'武举抡才',desc:'武举重骑射、考方略，将校自兹不滥。',note:'军心+6、文官-2',effect:{army:6,wenguan:-2}},
   ],  ]},
  nong: { name:'富民', desc:'农者，天下之本', levels:[
   [
    {id:'caoyun',name:'疏浚漕河',desc:'潘季驯束水攻沙之法犹在，漕河通则南北通。',note:'每季粮+5万石'},
    {id:'shuili',name:'大兴水利',desc:'陂塘堰闸，岁修岁浚，旱涝有备。',note:'各省民怨-3',effect:{unrestDown:3}},
    {id:'quannong',name:'劝农诏',desc:'诏守令以农事课最，田畴辟者有赏。',note:'粮+20万石',effect:{grain:20}},
   ],   [
    {id:'fanshu',name:'番薯新种',desc:'万历间陈振龙自吕宋携薯种归闽，徐光启作《甘薯疏》劝种——薯种泛海而来，海禁不开，种不可得。瘠土可活万人。',note:'天灾稍缓；每季粮+10万石',req:['zheng',3]},
    {id:'tuntian',name:'屯田复卫',desc:'复卫所屯田，且耕且守，兵食半出其中。',note:'粮+30万石、军心+2',effect:{grain:30,army:2}},
    {id:'zhancheng',name:'占城早稻',desc:'早熟耐旱，闽广已遍种——诏江北诸省试之。',note:'粮+25万石、民心+2',effect:{grain:25,people:2}},
   ],   [
    {id:'nongzheng',name:'农政全书',desc:'徐光启毕生心力，六十卷农书刊行天下，劝课农桑。',note:'民心+6；天灾伤亡稍减',effect:{people:6}},
    {id:'daigeng',name:'代耕架牛',desc:'木牛代耕，一夫可抵三夫之力。',note:'粮+20万石、民心+2',effect:{grain:20,people:2}},
    {id:'qutian',name:'区田代田',desc:'区田之法，亩收倍蓰，瘠土尤宜。',note:'粮+15万石、民怨-3',effect:{grain:15,unrestDown:3}},
   ],   [
    {id:'shuangji',name:'双季新稻',desc:'江南试种双季稻，一岁两熟。',note:'每季粮+16万石'},
    {id:'miansang',name:'棉桑广植',desc:'松江之布、湖洲之丝，衣被天下。',note:'国库+20、士绅+2',effect:{treasury:20,gentry:2}},
    {id:'kaitun',name:'招民垦荒',desc:'流民就田，给牛给种，三年不征。',note:'粮+30万石、民心-2（初垦甚苦）',effect:{grain:30,people:-2}},
   ],   [
    {id:'zushi',name:'天下足食',desc:'仓储既实，养济既周，荒年不饥——仓与院并举，缺一不可。',note:'民心+8；灾年民心不再滑落',effect:{people:8},req:['min',3]},
    {id:'yubeicang',name:'预备仓',desc:'各府县积谷备荒，官督民助。',note:'民心+5、粮+20万石',effect:{people:5,grain:20}},
    {id:'juntian',name:'均田均役',desc:'均摊丁银、限抑兼并，小民稍苏。',note:'士绅-5、民心+6、国库+20',effect:{gentry:-5,people:6,treasury:20}},
   ],  ]},
  min: { name:'厚生', desc:'民为邦本，本固邦宁', levels:[
   [
    {id:'taiyi',name:'太医院改制',desc:'太医局广收良医，龙体与百姓同受其惠。',note:'每季精力多回1点；民心+4',effect:{people:4}},
    {id:'huimin',name:'惠民药局',desc:'府州设药局，军民疾病，取药于官。',note:'民心+4',effect:{people:4}},
    {id:'jingbiao',name:'旌表义行',desc:'孝子节妇、义民善士，皆旌其门闾。',note:'民心+3、士绅+2',effect:{people:3,gentry:2}},
   ],   [
    {id:'wenyi',name:'瘟疫论',desc:'吴有性著书言「戾气」自口鼻而入，疫非天谴，可防可治——此论此时尚未成书。',note:'民心+6；大疫之年伤亡减半',effect:{people:6},lockYear:1640},
    {id:'yuying',name:'育婴堂',desc:'弃婴收育，乳媪衣食之。',note:'民心+5',effect:{people:5}},
    {id:'louze',name:'漏泽园',desc:'贫无以葬者，官为瘗之，魂有所归。',note:'民心+4、民怨-2',effect:{people:4,unrestDown:2}},
   ],   [
    {id:'yangji',name:'养济四院',desc:'各府州设养济院、育婴堂、漏泽园，鳏寡孤独有所养。',note:'民心+8；各省民怨-5',effect:{people:8,unrestDown:5}},
    {id:'shexue',name:'社学兴举',desc:'乡置社学，童蒙皆读，弦诵之声达于四野。',note:'民心+4、文官+3',effect:{people:4,wenguan:3}},
    {id:'yanglao',name:'养老之政',desc:'年八十赐帛米，九十加赐，高年者见君如见父母。',note:'民心+5、后宫+2',effect:{people:5,harem:2}},
   ],   [
    {id:'yidi',name:'驿递重整',desc:'裁驿之卒，多流为盗——复其役、清其费。然复驿要钱粮，非清丈田亩、库有余银不能办。',note:'关中乱势稍解（民变-2）；民心+4',effect:{people:4,shaanxiDown:2},req:['zheng',1]},
    {id:'zhouchang',name:'粥厂常设',desc:'冬春赈粥，日活千人，流殍渐少。',note:'民心+5、民变-1',effect:{people:5,shaanxiDown:1}},
    {id:'xuxing',name:'恤刑慎狱',desc:'热审减等，囹圄渐空，瘐死者减。',note:'民心+4、文官+2',effect:{people:4,wenguan:2}},
   ],   [
    {id:'xianning',name:'天下咸宁',desc:'老有所终，壮有所用，幼有所长。',note:'民心+10；此后民心每季自长',effect:{people:10}},
    {id:'changping',name:'常平天下',desc:'谷贱则籴、贵则粜，民食常平。',note:'民心+8',effect:{people:8}},
    {id:'cangfu',name:'藏富于民',desc:'薄赋轻徭，藏富于闾阎——民富而国不贫。',note:'民心+6、国库-15、士绅+3',effect:{people:6,treasury:-15,gentry:3},req:['nong',2]},
   ],  ]},
  zheng: { name:'维新', desc:'变则通，通则久', levels:[
   [
    {id:'qingzhang',name:'清丈田亩',desc:'张居正旧法：量田均税，豪右隐匿无所遁形。',note:'国库+40万两；士绅怨之；（恒）此后每季国库+4万',effect:{treasury:40,gentry:-6}},
    {id:'kaocheng',name:'考成法',desc:'六部课吏，以钱粮完欠为殿最，逋赋者夺俸。',note:'国库+20、文官-3',effect:{treasury:20,wenguan:-3}},
    {id:'cairong',name:'裁汰冗官',desc:'汰虚职、省滥荫，朝署为之一清。',note:'国库+15、文官-4；（恒）此后每季国库+2万',effect:{treasury:15,wenguan:-4}},
   ],   [
    {id:'yibian',name:'一条鞭法',desc:'赋役合并、计亩征银，吏胥无可上下其手。',note:'岁入+12%'},
    {id:'yanzheng',name:'盐政整顿',desc:'纲盐改票盐，商便课增，私枭渐息。',note:'国库+35、士绅-3',effect:{treasury:35,gentry:-3}},
    {id:'chazheng',name:'茶政通番',desc:'茶马互市，以茶制番，番人怀德。',note:'国库+20、藩部+3',effect:{treasury:20,fanbu:3}},
   ],   [
    {id:'yuegang',name:'月港开海',desc:'隆庆开关之旧规扩而大之，海舶通番，白银内流。',note:'外夷+8；每季库银+5万、外夷+1；可通大洋',effect:{foreign:8}},
    {id:'haibo',name:'漳泉海舶',desc:'给引通番，舶税归公，海商不必为盗。',note:'外夷+5、国库+15',effect:{foreign:5,treasury:15}},
    {id:'aomen',name:'澳门互市',desc:'佛郎机输税租澳，番货辐辏，亦通泰西消息。',note:'外夷+6、厂卫+3',effect:{foreign:6,intel:3}},
   ],   [
    {id:'piaohao',name:'官设票号',desc:'仿山西商帮会票之法，官设票号通汇天下，银钱活水。',note:'国库+60万两；每季岁入+6万',effect:{treasury:60}},
    {id:'baochao',name:'宝钞钱法',desc:'铸崇祯通宝，禁私铸恶钱，物价稍定。',note:'国库+40、民心-3',effect:{treasury:40,people:-3}},
    {id:'lijin',name:'酌量加派',desc:'田亩暂加九厘，以济军需——诏「暂累吾民一年」。',note:'国库+30、民心-4',effect:{treasury:30,people:-4}},
   ],   [
    {id:'weixin',name:'维新',desc:'格致之学风行海内，而后可言变法。祖制非不可变，变而得中，即是新祖制。',note:'朝会奏疏增一件（至六件）；文官+6',effect:{wenguan:6},req:['nong',3]},
    {id:'suanshu',name:'算学开科',desc:'算学取士，士人争习格致，风气渐开。',note:'格致点+2',effect:{techPoints:2}},
    {id:'gezhiyuan',name:'格致院',desc:'设院译书，西学东渐——徐光启遗志也。',note:'国库-20；此后每季格致点+1',effect:{treasury:-20},req:['nong',2]},
   ],  ]},
  wei: { name:'肃政', desc:'天子耳目，察吏安民', levels:[
   [
    {id:'tiqi',name:'缇骑增额',desc:'缇骑旧额渐耗，补足员额、厚其廪饩，缇骑始可用命。',note:'厂卫+6',effect:{intel:6}},
    {id:'jiudang',name:'缉事旧档',desc:'检洪武以来缉事旧档——案子如何查、人如何拿，皆有成法。',note:'厂卫+4、文官-2',effect:{intel:4,wenguan:-2}},
    {id:'xiaowei',name:'校尉分番',desc:'校尉分番直宿，宫禁之外，耳目渐布。',note:'厂卫+4',effect:{intel:4}},
   ],   [
    {id:'mizhe',name:'密折直奏',desc:'许内外大臣密封进呈，直达御前，不由通政司——下情不再壅于上闻。',note:'厂卫+5、文官-2',effect:{intel:5,wenguan:-2}},
    {id:'zhenji',name:'侦缉四出',desc:'番役分赴十三省，民情官箴，旬月一报。',note:'厂卫+6、民心-2（缇骑扰民）',effect:{intel:6,people:-2}},
    {id:'beizhen',name:'北镇抚司',desc:'复北司诏狱旧制，鞫讯不借三法司。',note:'厂卫+5',effect:{intel:5}},
   ],   [
    {id:'fengwen',name:'风闻言事',desc:'许厂卫以风闻入奏，墨吏闻风自危。',note:'厂卫+4、百官贪墨-4',effect:{intel:4,graftDown:4}},
    {id:'xunchaDing',name:'巡查定制',desc:'分道巡查着为定制：春察漕、秋察边，岁有常程。',note:'厂卫+5、百官贪墨-3',effect:{intel:5,graftDown:3}},
    {id:'zhaoyuzhi',name:'诏狱有制',desc:'诏狱鞫囚，录供存照，不得妄毙——威立而谤亦减。',note:'厂卫+4、文官+2',effect:{intel:4,wenguan:2}},
   ],   [
    {id:'dongchang',name:'东厂缉私',desc:'东厂缉事番役兼缉私贩——晋商输虏之货，半路多入官。',note:'厂卫+6、国库+25',effect:{intel:6,treasury:25}},
    {id:'fanjian',name:'用间反间',desc:'遣间入辽，离其酋帅，间其降将。',note:'厂卫+6、军心+2',effect:{intel:6,army:2}},
    {id:'tixing',name:'缇骑入辽',desc:'缇骑随军入辽，察边将虚实、核功次真伪。',note:'厂卫+5、军心+3',effect:{intel:5,army:3}},
   ],   [
    {id:'tianzi',name:'天子耳目',desc:'中外事无巨细，旬日达于御前——厂卫之盛，莫过于斯。',note:'厂卫+10、文官-3',effect:{intel:10,wenguan:-3}},
    {id:'jinwu',name:'金吾世职',desc:'锦衣勋卫，世其职、厚其禄，爪牙用心。',note:'厂卫+8、勋贵+3',effect:{intel:8,xungui:3}},
    {id:'suzheng',name:'厂卫肃政',desc:'厂卫明法度、核功罪，缇骑知畏，墨吏知惧。',note:'厂卫+8、百官贪墨-5',effect:{intel:8,graftDown:5},req:['zheng',2]},
   ],  ]},
  wen: { name:'文教', desc:'建国君民，教学为先', levels:[
   [
    {id:'xuetian',name:'州县学田',desc:'拨官田为学田，膏火有资，寒士得读。',note:'民心+3、文官+2',effect:{people:3,wenguan:2}},
    {id:'shengyu',name:'圣谕六言',desc:'刊圣谕六言于乡约，朔望宣讲，愚氓亦知忠孝。',note:'民心+4',effect:{people:4}},
    {id:'xiangyin',name:'乡饮酒礼',desc:'复乡饮酒礼，序齿尊贤，乡风稍厚。',note:'民心+3、士绅+2',effect:{people:3,gentry:2}},
   ],   [
    {id:'zengguang',name:'增广生员',desc:'府州县学增广额数，遗才多有出头之日。',note:'文官+4、国库+10',effect:{wenguan:4,treasury:10}},
    {id:'shuyuan',name:'书院课士',desc:'敕天下书院课士，山长以名儒充之。',note:'文官+5',effect:{wenguan:5}},
    {id:'huming',name:'糊名易书',desc:'乡会试糊名易书加严，关节渐难通。',note:'文官+3、民心+2',effect:{wenguan:3,people:2}},
   ],   [
    {id:'shixue',name:'实学课士',desc:'课士兼及天文、河渠、兵农——士不再空谈。',note:'文官+4、格致点+1',effect:{wenguan:4,techPoints:1}},
    {id:'zhiyi',name:'制义新衡',desc:'八股取士，衡文以实不以靡，文风一变。',note:'文官+4、民心+2',effect:{wenguan:4,people:2}},
    {id:'shiju',name:'史局开馆',desc:'开馆修国史，实录、会典并举。',note:'文官+5',effect:{wenguan:5}},
   ],   [
    {id:'jingyan',name:'经筵日讲',desc:'日讲不辍，经史日闻——君德与圣学俱进。',note:'文官+4、精力+2',effect:{wenguan:4,energy:2}},
    {id:'dianze',name:'昭代典则',desc:'纂修本朝典则，一代之治，粲然备载。',note:'文官+5、民心+3',effect:{wenguan:5,people:3}},
    {id:'mingchen',name:'名臣谱录',desc:'录开国以来名臣事迹，颁行中外，以风励臣工。',note:'文官+4、民心+2',effect:{wenguan:4,people:2}},
   ],   [
    {id:'wenzhi',name:'文治大成',desc:'庠序盈门，弦歌遍野——文治之盛，远迈汉唐。',note:'文官+8、民心+5',effect:{wenguan:8,people:5},req:['min',3]},
    {id:'tongwen',name:'天下同文',desc:'统一韵书字书，颁行直省，南北同文。',note:'文官+6、民心+4',effect:{wenguan:6,people:4}},
    {id:'binxing',name:'宾兴盛典',desc:'宾兴之典加隆，举人赴京，官给路费、驿传——寒士感泣。',note:'文官+6、士绅+3、民心+2',effect:{wenguan:6,gentry:3,people:2}},
   ],  ]},
};
const TECH_INDEX = {}; Object.entries(TECH_TREE).forEach(([b,x])=>x.levels.forEach((arr,lv)=>arr.forEach((n,i)=>TECH_INDEX[n.id]=[b,lv,i])));

/* ---------- 剧本骨架：崇祯四年起的历史时刻 ----------
   通用格式：choices 可带 risk{rate,win,lose} 概率分支 或 cond{key,gte,pass,fail} 条件分支；
   loy:{官员id:增减} 改个体忠诚；分支可带 effect/flags/log/text */
const STORY_EVENTS = [
 {id:'dalinghe', y:1631, q:3, title:'大凌河急报', from:'崇祯四年 · 八月',
  if:S=>!S.flags.liaoRetaken && ['zud','sun'].every(i=>{const o=(S.officials||[]).find(x=>x.id===i);return o&&!o.dead;}),   // 辽左已复或其人已殁——此幕不再上演
  text:'辽东八百里加急：祖大寿督筑大凌河城，工未半，皇太极倾国围之，掘壕三重，困而不攻。城中粮止支一月。孙承宗遣兵赴援，连败于长山。朝议汹汹——或言"大凌河弹丸孤城，弃之无伤"；或言"大寿在，辽事尚可为；大寿亡，辽西尽去"。',
  choices:[
   {t:'倾国驰援，必救大寿', hint:'国库-60 军队-8', effect:{treasury:-60, army:-8},
    risk:{rate:0.55,
      win:{effect:{army:4, people:2}, loy:{zud:+10}, text:'援军夜渡小凌河，死士负粮入城，城竟得守！祖大寿登陴北拜，泣曰："臣不死，终报陛下。"'},
      lose:{effect:{army:-10, people:-4}, loy:{zud:-6}, text:'长山再败，张春被擒，援军大溃。城中粮尽，杀马为食——祖大寿开城伪降，寻隙单骑逃归锦州，辽西元气大伤。'}}},
   {t:'稳守宁远，弃大凌河', hint:'省钱，但寒了边将心', effect:{army:-3, people:-2}, loy:{zud:-8},
    result:{text:'十月，城中粮尽，祖大寿伪降，独身逃归。朝野大哗，言官劾其失节。你温旨慰之，仍命守锦州——只是他看朝廷的眼神，到底不同了。'}},
   {t:'发内帑募死士夜袭', hint:'内帑-25', effect:{neichu:-25},
    risk:{rate:0.5,
      win:{effect:{army:3, people:3}, text:'死士三百夜焚敌粮台，烟焰张天。皇太极分兵救火，围势稍缓，援军乘隙送粮入城！'},
      lose:{effect:{army:-4}, text:'夜袭不谐，死士尽殁于壕外。敌防备愈严，大凌河终不可救。'}}},
  ]},
 {id:'wuqiao', y:1632, q:1, title:'吴桥兵变', from:'崇祯五年 · 正月',
  if:S=>!S.flags.liaoRetaken && !S.flags.maoKept,   // 辽左已复——辽兵赴援之事不再；毛帅尚存——东江旧部有主，孔逆不敢生心
  text:'登州八百里加急：参将孔有德率辽兵赴援，至吴桥，士卒乏食，夺民家一鸡，民家诉于官，激起兵变——孔有德遂反，回戈连陷诸县，今围登州。此军皆辽左精卒、孙元化亲训之炮队，若携火器浮海投后金，从此敌亦有炮矣。',
  choices:[
   {t:'严旨进剿，勿使北渡', hint:'军心需六十以上，否则徒糜兵力',
    cond:{key:'army', gte:60,
      pass:{effect:{army:-6, people:3, enemyRate:+0.03}, text:'官军合围剿灭，孔有德溃不成军，率残部浮海北遁。登莱虽复，其炮队终为后金所得——皇太极郊迎十里，呼之"天佑兵"。'},
      fail:{effect:{army:-8, foreign:-3, enemyRate:+0.05}, text:'官军屡战无功，孔有德挟整营炮队泛海降清。皇太极亲出郊迎十里，得铸炮之术——自此辽西坚城，皆在敌炮之下。'}}},
   {t:'降诏抚之，许其归伍', hint:'士绅非议；成败参半', effect:{gentry:-4},
    risk:{rate:0.45,
      win:{effect:{army:2}, text:'孔有德缚倡乱数人请罪，全军还登州。一场大乱，消于温诏。'},
      lose:{effect:{army:-8, foreign:-3, enemyRate:+0.05}, text:'孔有德疑惧不受抚，挟炮队浮海降清。自此敌亦有红衣炮矣。'}}},
   {t:'赦胁从，只诛首恶', hint:'分化乱军，六成把握',
    risk:{rate:0.6,
      win:{effect:{people:2, army:-2}, text:'诏书入营，乱军内溃。孔有德为部众所缚，槛送京师，明正典刑。'},
      lose:{effect:{army:-6, enemyRate:+0.04}, text:'分化不成，孔有德先发制人，尽诛营中持异见者，挟军北去。'}}},
  ]},
 {id:'huangdi', y:1636, q:2, title:'皇太极称帝', from:'崇祯九年 · 四月',
  if:S=>!S.flags.liaoRetaken,   // 辽左已复、残部北徙——此幕不再上演
  text:'辽东探报：皇太极受漠南蒙古十六部、汉人降将劝进，即皇帝位于盛京，改国号"大清"，改元崇德——建州之酋，自此称制建国，与我分庭抗礼，不复为化外之贼矣。礼部请旨：何以应之？',
  flags:{qing:true},
  choices:[
   {t:'下诏痛斥，誓师讨贼', hint:'国库-30，民心+3，军心+3', effect:{treasury:-30, people:3, army:3},
    result:{text:'诏书讨贼，布告天下。国贼僭号，神人共愤——京师百姓聚观诏榜，多有泣下者。'}},
   {t:'隐忍不发，徐图自强', hint:'省钱，言官哗然', effect:{wenguan:-3, foreign:-2},
    result:{text:'上谕"知道了"，再无下文。言官交章："置祖宗之地于不顾，陛下何心？"折子雪片般来，你留中不发。'}},
   {t:'遣细作侦其虚实', hint:'国库-10，情报+3', effect:{treasury:-10, intel:3, army:1},
    result:{text:'东厂番役潜入盛京，探得清国六旗新制、屯田积谷之状。知己知彼，这张底牌先收着。'}},
  ]},
];
STORY_EVENTS.push(
 {id:'songjin', y:1641, q:3, title:'松锦告急', from:'崇祯十四年 · 八月',
  if:S=>!S.flags.liaoRetaken && ['zud','hong'].every(i=>{const o=(S.officials||[]).find(x=>x.id===i);return o&&!o.dead;}),   // 辽左已复或其人已殁——此战不再上演
  text:'锦州被围经年，祖大寿死守待援。洪承畴率八总兵、十三万大军出山海关，营于松山、杏山之间，且战且守，辽人稍安。兵部促战之檄月余三至："老师糜饷，再不决战，国帑空矣！"洪承畴上疏：粮道未固，宜持重缓图。陛下，催，还是不催？',
  choices:[
   {t:'如兵部议，下旨催战', hint:'十三万之师，孤注一掷',
    risk:{rate:0.35,
      win:{effect:{army:6, people:5}, loy:{hong:+10, zud:+8}, text:'洪承畴背松山而阵，诸军殊死战，清军竟却——锦州之围稍纾，朝野称快。史称松山大捷，辽事忽见一线之明。'},
      lose:{effect:{army:-15, people:-8}, loy:{hong:-30, zud:-10}, text:'粮道被断，十三万大军一夕而溃，死者蔽海。洪承畴困守松山半载，城破被执——后竟剃发降清。祖大寿闻之，亦举锦州降。大明最后的本钱，输光了。'}}},
   {t:'许其持重，不从中制', hint:'相信他，国库却要硬撑',
    risk:{rate:0.5,
      win:{effect:{army:-4, treasury:-20}, loy:{hong:+12}, text:'洪承畴深沟高垒，与清军相持两年，敌竟自退。十三万大军全师而还——辽东，还有下一局。'},
      lose:{effect:{army:-8, treasury:-40}, text:'相持两载，粮尽人疲，军心渐溃，终致大败。然诸军尚存半——比长平之坑，已是不幸之幸。'}}},
   {t:'弃锦州，退守宁远', hint:'保住本钱，寒了人心', effect:{army:-3, people:-3, enemyRate:+0.04}, loy:{zud:-15, hong:-5},
    result:{text:'祖大寿孤守锦州，粮尽而降。宁远孤悬关外，山海关自此夜夜闻鼓声。'}},
  ]},
 {id:'kaifeng', y:1641, q:1, title:'中原流寇', from:'崇祯十四年 · 二月',
  if:S=>(S.shaanxi||0)>=1 || !!(S.forces&&Object.values(S.forces.rebels||{}).some(r=>(r.men||0)>=1)),   // 流寇已平——开封之围不再上演
  text:'河南八百里加急：李自成出商洛，入河南，饥民从者数十万，围开封。城中周王散金募死士，守御甚坚；然城外白骨蔽野，人相食。或言"流寇皆饥民，剿不胜剿"；或言"养痈遗患，必须痛剿"。',
  choices:[
   {t:'命督师合剿', hint:'军心需五十五以上',
    cond:{key:'army', gte:55,
      pass:{effect:{army:-8, people:4, shaanxi:-2}, text:'官军四路合围，李自成溃走入山，中原稍定。只是饥民还在——火未熄，只是压住了。'},
      fail:{effect:{army:-12, people:-6}, text:'诸军各怀观望，战于朱仙镇而大溃。自此中原无复官军矣。'}}},
   {t:'赦罪招安，编入屯田', hint:'士绅非议；四成把握', effect:{gentry:-4},
    risk:{rate:0.4,
      win:{effect:{people:3, shaanxi:-3}, text:'饥民闻诏解体，半归田里。李自成率残部远遁——此患竟暂息。'},
      lose:{effect:{people:-4}, text:'招安空劳，降而复叛者相属。中原之火，愈扑愈炽。'}}},
   {t:'发帑赈济，以收人心', hint:'国库-50 粮-100', effect:{treasury:-50, grain:-100, people:5, shaanxi:-1},
    result:{text:'赈使四出，饥民得食者数十万。从贼者日渐稀少——李自成喟然："民皆有食，谁复从我？"'}},
  ]},
 {id:'shuangdao', y:1629, q:2, title:'督师密疏 · 东江之事', from:'崇祯二年 · 六月', if:S=>!S.flags.liaoRetaken && !S.flags.maoFate && !!(S.officials||[]).find(x=>x.id==='mao'&&!x.dead),
  text:'蓟辽督师袁崇焕密疏至京：东江总兵毛文龙盘踞皮岛，虚额冒饷、私通商舶、不听节制，数其罪一十二款，请赐尚方便宜，斩之以肃军纪。阁臣私语：毛帅虽骄蹇，然皮岛之师屡袭虏背，辽海藩篱，未可轻去——斩与不斩，惟陛下裁之。',
  choices:[
   {t:'赐尚方，许其便宜处斩', hint:'军心+4 · 皇威+2 · 袁崇焕忠+10；东江无帅，牵制尽失（入塞之意+4%）', effect:{army:+4, authority:+2, enemyRate:+0.04}, loy:{yuan:+10}, flags:{maoFate:1},
    result:{text:'双岛帐前，尚方剑落。毛文龙既诛，东江诸将离心——孔有德、耿仲明皆辽人悍卒，自此无所钤束。皮岛牵制之局，一朝而解。', fn:S=>{ const o=(S.officials||[]).find(x=>x.id==='mao'); if(o){ o.dead=true; o.deathCause='伏诛'; } }}},
   {t:'切责留任，戴罪立功', hint:'东江牵制仍在（入塞之意-2%）· 文官+2；虚饷照旧（国库-10）· 袁崇焕怏怏（忠-5）', effect:{enemyRate:-0.02, wenguan:+2, treasury:-10}, loy:{yuan:-5}, flags:{maoFate:1, maoKept:1},
    result:{text:'诏切责毛文龙，夺俸戴罪，仍镇皮岛。文龙惶恐谢恩，约束部众，哨船袭扰如故——辽海之背，虏终不敢安枕。东江旧部有主，孔有德辈亦安其伍，不敢生心。'}},
   {t:'夺其兵柄，调入内地养闲', hint:'国库-15 · 军心-2：东江易将，牵制减半（入塞之意+2%）', effect:{treasury:-15, army:-2, enemyRate:+0.02}, flags:{maoFate:1},
    result:{text:'毛文龙奉诏入京，赐第养闲。东江以偏将统之，号令不一，袭扰渐稀——虏之侧背，稍得安矣。', fn:S=>{ const o=(S.officials||[]).find(x=>x.id==='mao'); if(o){ o.pos='赐第养闲'; o.post=null; } }}},
  ]},
 {id:'liaoluowan', y:1633, q:3, title:'红毛犯海 · 料罗湾', from:'崇祯六年 · 秋', if:S=>!S.nanming && ((typeof zhengInMin==='function')?zhengInMin():true),
  text:'福建八百里加急：红毛番夹板巨舰十余艘，犯澎湖、掠沿海，今窥伺料罗湾。海防游击郑芝龙愤然请战，愿率所部海船为前锋，言"红毛恃船坚炮利，臣请以火攻破之"。朝议或忧开衅泰西、互市中绝，或谓海疆藩篱不可不守。',
  choices:[
   {t:'许郑芝龙出战，以火攻破之', hint:'六成胜算：胜则外夷+5、军心+3；败则外夷-4、民心-3、军心-4',
    risk:{rate:0.6,
      win:{effect:{foreign:+5, army:+3}, flags:{luowanWin:1}, text:'料罗湾一战，郑芝龙纵火船数十，乘风焚其夹板巨舰三艘，红毛大败远遁，数年不敢窥闽海。海商额手称庆，市舶之利益盛。'},
      lose:{effect:{foreign:-4, people:-3, army:-4}, text:'海风忽转，火船反烧己阵，闽海舟师大衄。红毛益骄，沿海商舶戒严——海疆自此多事。'}}},
   {t:'发帑助军，克期进剿', hint:'国库-20：七成五胜算——赏格既明，士皆用命', effect:{treasury:-20},
    risk:{rate:0.75,
      win:{effect:{foreign:+6, army:+4, people:+2}, flags:{luowanWin:1}, text:'饷械既足，郑芝龙麾诸船齐出，料罗湾烈焰烛天，焚沉红毛夹板四艘，擒获甚众。红毛遣使谢罪，愿输税互市——海氛为之一靖。'},
      lose:{effect:{foreign:-4, people:-3, army:-4}, text:'师久无功，风浪复败之，红毛遁去复来。帑金虚掷，言官交章劾郑芝龙养寇自重。'}}},
   {t:'谕以固圉自持，勿轻启衅', hint:'不费一钱：外夷-3 · 民心-2——海氛未靖，商舶戒严', effect:{foreign:-3, people:-2},
    result:{text:'诏令沿海严兵自守，不与红毛争锋于海上。红毛饱掠自去，然海商闻之气沮，月港市舶渐稀。'}},
  ]},
 {id:'yihe', y:1642, q:2, title:'建州议和之书', from:'崇祯十五年 · 五月', if:S=>!S.flags.liaoRetaken,
  text:'松锦大战之后，辽西精锐尽竭，关门旦夕告警。皇太极却遣使递书，言愿罢兵修好——"岁币往来，各保疆土"。兵部尚书陈新甲密奏：两线作战，国力不支，不如暂和于东、专剿于内。然清议最恶"和"字：和议一成，必被指为宋室之辱。陛下，和，还是不和？',
  choices:[
   {t:'密遣陈新甲主议，秘而不宣', hint:'六成可成；事泄则不得不杀陈新甲以谢清议',
    risk:{rate:0.6,
      win:{effect:{wenguan:-8, foreign:+5}, flags:{qingPeace:true},
        fn:S=>{ S.enemyRate=Math.max(0.05,S.enemyRate-0.15); },
        text:'和议密成：辽西罢兵，岁输十万于沈阳。边关烽火暂歇，朝廷得以专力中原——只是朝中已有风闻，言官们嗅到了什么。'},
      lose:{effect:{authority:-10, wenguan:-10},
        fn:S=>{ const c=S.officials.find(o=>o.id==='chen'); if(c){ c.dead=true; } },
        text:'家书误发，和议泄漏！举朝哗然，弹章如雪——"卖国"之声盈耳。你只得弃卒保车：陈新甲弃市。史载甲申前，大明本有一次喘息之机，就这样断送在一张误发的家书里。'}}},
   {t:'断然拒和，宣示挞伐之志', hint:'清议称快，边患不解', effect:{authority:+3, wenguan:+3, enemyRate:+0.05},
    result:{text:'诏曰："建奴僭号，罪在不赦，何和之有！"清议称快，而辽西将士闻之——援绝之期，又遥遥了。'}},
   {t:'虚与委蛇，借和谈之名练兵', hint:'国库-30，边患得缓而不绝', effect:{treasury:-30, army:+3, enemyRate:-0.05},
    result:{text:'使者往来沈阳，虚辞周旋；关上日夜修城练兵。皇太极老于军旅，未必真信——但他也要腾出手来收拾蒙古，乐得做个样子。'}},
  ]},
 {id:'sizhen', y:1644, q:3, title:'江北四镇内讧', from:'崇祯十七年 · 秋（弘光监国）', if:S=>!!S.nanming&&!S.nmMode,
  text:'督师史可法八百里告急：高杰与黄得功争扬州，战于土桥，几至交刃！刘良佐、刘泽清各拥兵观望——四镇皆骄兵悍将，名义归明，实同割据。清军未渡江，明军先自斗。史可法疏中字字是泪："诸镇不和，中兴无望。"',
  choices:[
   {t:'诏史可法持节调停，不许追责', hint:'军心四十五以上方压得住在', loy:{shi:+8},
    cond:{key:'army', gte:45,
      pass:{effect:{authority:+5}, flags:{sizhenPeace:true},
        fn:S=>{ const j=S.forces.ming.find(m=>m.id==='jianghuai'); if(j){ j.men=+(j.men+2).toFixed(1); j.morale=Math.min(95,j.morale+8); } },
        text:'史可法单骑入高杰营，晓以忠义，泪下沾襟——高杰竟为所感，顿首谢罪："杰，武人也，公等能如是，杰敢不从！"四镇暂息兵争，江淮防线稍固。'},
      fail:{effect:{authority:-5, army:-4},
        fn:S=>{ const j=S.forces.ming.find(m=>m.id==='jianghuai'); if(j){ j.men=Math.max(2,+(j.men-1.5).toFixed(1)); } },
        text:'调停空劳。高杰阳奉阴违，黄得功怀恨益深——诸镇看透了南京朝廷的软弱，号令自此更不行了。'}}},
   {t:'令四镇各守汛地，戴罪立功', hint:'暂安现状，隐患长存', effect:{authority:+2, enemyRate:+0.02},
    result:{text:'诏书四出，各守汛地、不得相攻。表面息兵，实则诸镇裂土之心愈固——江北成了四个小朝廷，只待风色一变。'}},
   {t:'召高杰部入卫南京，就近弹压', hint:'京畿得兵，江北空虚，清议不安', effect:{wenguan:-3, enemyRate:+0.05},
    fn:S=>{ const j=S.forces.ming.find(m=>m.id==='jianghuai'); if(j){ j.men=+(j.men+2).toFixed(1); j.supply=Math.min(95,j.supply+10); } },
    result:{text:'高杰部移屯京口，南京城下总算有了一支能战的兵。但淮北门户洞开——扬州的士绅夜夜北望，清议说陛下"弃淮守江，自撤藩篱"。'}},
  ]},
 {id:'yangzhou', y:1645, q:2, title:'扬州告急', from:'弘光元年 · 四月', if:S=>!!S.nanming&&!S.nmMode,
  text:'多铎既破大顺于潼关，即挥师南下，兵锋直指扬州！督师史可法登陴死守，血书求援："满城文武，皆有死之心；然孤城无援，难支日久。"江北四镇闻讯，或拥兵观望，或预备迎降。南京城中，马士英犹以"清军未必渡江"宽慰陛下。',
  choices:[
   {t:'举江淮之师，驰援扬州', hint:'江淮军八万人、军心五十方可一战',
    condFn:S=>{ const j=S.forces.ming.find(m=>m.id==='jianghuai'); return j&&j.men>=8&&S.army>=50; },
    condPass:{effect:{authority:+8, army:+4, enemyRate:-0.05}, flags:{yangzhouHeld:true}, loy:{shi:+10},
      fn:S=>{ const j=S.forces.ming.find(m=>m.id==='jianghuai'); if(j){ j.men=Math.max(2,+(j.men-1).toFixed(1)); j.morale=Math.min(95,j.morale+10); } },
      text:'援军衔枚夜进，内外夹击——多铎攻城旬日不克，知士气不可夺，拔营北去。扬州守住了！史可法登城下拜："陛下不弃扬州，臣万死不足以报。"江淮之间，人心稍定。'},
    condFail:{effect:{authority:-12, people:-8, wenguan:-5}, flags:{yangzhouFallen:true},
      fn:S=>{ const sh=S.officials.find(o=>o.id==='shi'); if(sh){ sh.dead=true; }
        const j=S.forces.ming.find(m=>m.id==='jianghuai'); if(j){ j.men=Math.max(1,+(j.men*0.4).toFixed(1)); j.morale=Math.max(10,j.morale-20); } },
      text:'援军溃于半途，扬州孤立。四月二十五日，城破——史可法被执，不屈而死。多铎纵兵屠城，十日乃封刀。江淮防线，一朝而溃。'}},
   {t:'令史可法死守，朝廷自固南京', hint:'扬州必失，督师必死——但残部可退保京口',
    effect:{authority:-8, wenguan:-6}, flags:{yangzhouFallen:true},
    fn:S=>{ const sh=S.officials.find(o=>o.id==='shi'); if(sh){ sh.dead=true; }
      const j=S.forces.ming.find(m=>m.id==='jianghuai'); if(j){ j.men=Math.max(1.5,+(j.men*0.6).toFixed(1)); } },
    result:{text:'史可法得旨，知援兵无望，具衣冠拜阙而哭。城破之日，督师殉国。残部千余护其灵柩南还，京口百姓白衣相迎——只是这"死守"二字，寒了江北万民的心。'}},
   {t:'檄四镇齐援，会猎城下', hint:'四镇曾受调停方肯用命',
    condFn:S=>!!S.flags.sizhenPeace,
    condPass:{effect:{authority:+6, army:+3}, flags:{yangzhouHeld:true}, loy:{shi:+6},
      fn:S=>{ const j=S.forces.ming.find(m=>m.id==='jianghuai'); if(j){ j.men=+(j.men+1).toFixed(1); } },
      text:'高杰感史可法之义，提兵先至；黄得功亦释前嫌来援。四镇合力，多铎腹背受敌，解围北走——这一仗打出了南明的声色！'},
    condFail:{effect:{authority:-6, people:-6}, flags:{yangzhouFallen:true},
      fn:S=>{ const sh=S.officials.find(o=>o.id==='shi'); if(sh){ sh.dead=true; }
        const j=S.forces.ming.find(m=>m.id==='jianghuai'); if(j){ j.men=Math.max(1,+(j.men*0.5).toFixed(1)); } },
      text:'檄书四出，四镇拥兵如故——高杰冷眼，黄得功称病。扬州力竭而陷，史可法殉国。诸镇闻讯，非但不惧，反暗暗遣人北通款曲……'}},
  ]},
 {id:'guojiang', y:1645, q:3, title:'清军渡江', from:'弘光元年 · 五月', if:S=>!!S.nanming&&!S.nmMode&&!!S.flags.yangzhouFallen,
  text:'扬州既屠，多铎挥师渡江。镇江不守，京口陷落，清军已薄南京城下！马士英携眷先遁，留都文武或降或逃，宫门前一日三惊。内侍来报：福藩旧邸的舟船已在江上候着了——陛下，走，还是守？',
  choices:[
   {t:'背城一战，与南京共存亡', hint:'江淮军六万、库银百万方可背城',
    condFn:S=>{ const j=S.forces.ming.find(m=>m.id==='jianghuai'); return j&&j.men>=6&&S.treasury>=100; },
    condPass:{effect:{authority:+10, army:+5, enemyRate:-0.1}, flags:{nanjingHeld:true},
      fn:S=>{ const j=S.forces.ming.find(m=>m.id==='jianghuai'); if(j){ j.men=Math.max(2,+(j.men-2).toFixed(1)); j.morale=Math.min(95,j.morale+15); } },
      text:'背城一战，哀兵必胜！多铎知南京不可猝下，退屯江北，传檄徐图——弘光朝廷绝处逢生。城头将士望见敌帜北去，哭声与呼声并作。'},
    condFail:{gameover:true, eid:'hg',
      text:'残兵疲卒，当不住八旗铁骑。南京城破之日，钟山失色，秦淮呜咽——"金陵王气黯然收"。这一世，日月终于沉在了江南。'}},
   {t:'乘海舟南走闽浙，以图后举', hint:'权威大坠，民心离散——然国脉尚存',
    effect:{authority:-15, people:-10, enemyRate:+0.05}, flags:{minLu:true},
    fn:S=>{ S.treasury=Math.round(S.treasury*0.6); },
    result:{text:'车驾由海门入闽，驻跸福州。南京随之陷落，江南士绅或殉或隐。行在偏安海隅，号令所及不过闽浙——只是这日月之旗，终究还没有倒。'}},
  ]},
 {id:'longwu', y:1645, q:4, title:'闽中建极', from:'弘光元年 · 闰六月', if:S=>!!S.nanming&&!S.nmMode&&!!S.flags.minLu,
  text:'车驾驻跸福州，从亡诸臣议所以系天下人心者。唐王素有大志、轻财好士，随驾南来；浙东义师又奉鲁王监国于绍兴。郑芝龙以海舟千艘来会，势倾闽海——然其人海寇出身，骄横难制。行在空虚，非正号不足以号召四方。陛下，何以处之？',
  choices:[
   {t:'奉唐王正朔，改元隆武，以郑氏为羽翼', hint:'正号定则人心系；然郑氏自此难制',
    effect:{authority:+8, army:+3}, flags:{longwu:true},
    result:{text:'唐王即位于福州，改元隆武，诏告天下："社稷虽墟，日月未沉。"闽粤义师云集——郑芝龙受封平国公，水师听调。只是他看你的眼神，不太像个臣子。'}},
   {t:'两王并尊：鲁王监国于浙，唐王总戎于闽', hint:'两全其美？抑或两立之祸',
    effect:{authority:+3, gentry:+4, wenguan:+3}, flags:{luwang:true},
    result:{text:'诏鲁王监国绍兴、唐王总戎福州，各安其分。浙东士民感泣——然一山二虎，闽浙两道号令，从此要费双倍的口舌。'}},
   {t:'仍奉弘光正朔，虚位待南京光复', hint:'忠贞可嘉，威望难立',
    effect:{wenguan:+5, people:+3, authority:-3}, flags:{shouzhen:true},
    result:{text:'诏曰："大统在弘光，朕何敢二。"从亡诸臣有泣下者。只是偏隅无正号，四方豪杰观望不前——忠贞是忠贞了，局面却撑得艰难。'}},
  ]},
 {id:'zheng', y:1646, q:2, title:'郑氏跋扈', from:'隆武二年 · 夏', if:S=>!!S.flags.longwu,
  text:'隆武朝廷名为有闽，实则有郑。郑芝龙总揽兵饷，将士只知有平国公、不知有天子；近又闻其暗通清廷贝勒博洛，撤仙霞关守兵二百里——门户洞开！从亡诸臣泣奏："郑氏不去，闽必不守。"然其海舟千艘、部众十万，逼之则生变。',
  choices:[
   {t:'设宴擒郑，传首三军，夺其兵符', hint:'五成可成；败则郑氏降清、闽海尽失',
    risk:{rate:0.5,
      win:{effect:{authority:+8, wenguan:+4}, flags:{zhengQin:true},
        fn:S=>{ const j=S.forces.ming.find(m=>m.id==='jianghuai'); if(j){ j.men=+(j.men+3).toFixed(1); j.supply=Math.min(95,j.supply+10); } },
        text:'宴半，伏甲齐出，郑芝龙就擒！其子郑成功跪泣宫门："父罪当诛，成功不敢怨；但愿陛下许成功将父旧部，跨海为国。"你抚而许之——闽海舟师自此听命朝廷，仙霞守兵复驻。'},
      lose:{effect:{authority:-10, army:-5, enemyRate:+0.15},
        fn:S=>{ const j=S.forces.ming.find(m=>m.id==='jianghuai'); if(j){ j.men=Math.max(2,+(j.men*0.7).toFixed(1)); } },
        text:'事机不密，郑芝龙夺门而出，即日树旗降清！仙霞守兵尽撤，清军由闽北长驱——行在君臣相对，唯余一叹。史载郑芝龙降清之日，其子成功哭谏不听，焚儒服、出海岛，父子自此殊途。'}}},
   {t:'厚加赏赐，结以恩义，徐徐图之', hint:'库银八十万，暂保无虞',
    effect:{treasury:-80, army:+3, gentry:+2},
    result:{text:'赐宴赐金、约为姻好，郑芝龙暂按兵不动——只是恩重而威轻，谁也说不准这风平浪静能有几日。'}},
   {t:'隐忍不问，专力内政', hint:'郑氏益骄，敌焰益张',
    effect:{authority:-3, gentry:-4, enemyRate:+0.1},
    result:{text:'仙霞关守兵尽撤，你装作不知。郑芝龙愈发肆无忌惮，行在政令不出福州城——臣民看在眼里，心一点点凉下去。'}},
  ]},
);
STORY_EVENTS.push(
 {id:'taijiBeng', y:1643, q:4, title:'盛京震丧', from:'崇祯十六年 · 九月',
  if:S=>!S.flags.liaoRetaken && !S.nanming && !!(S.forces&&S.forces.qing&&(S.forces.qing.men||0)>0),   // 虏已灭则此幕不上演
  text:'辽东探报：清酋皇太极暴崩于盛京清宁宫，年五十二。临殁未立储嗣，诸王争位，几至兵戎相见——终立六岁幼主福临，睿亲王多尔衮、郑亲王济尔哈朗辅政。清国君新丧、主少国疑，诸王貌合而神离。',
  choices:[
   {t:'天亡此酋——敕边镇严守，乘隙缮治', hint:'军心+2',
    effect:{army:+2},
    fn:S=>{ const q=S.forces&&S.forces.qing; if(q) q.leader='福临（多尔衮摄政）'; },
    result:{text:'边镇闻虏酋之死，士气一振。然多尔衮素称枭雄，摄政揽权——劲敌之患，原不在一人之身。'}},
   {t:'遣间入沈，细探诸王争位之状', hint:'国库−3 · 情报+3',
    effect:{treasury:-3, intel:+3},
    fn:S=>{ const q=S.forces&&S.forces.qing; if(q) q.leader='福临（多尔衮摄政）'; },
    result:{text:'细作还报：豪格与多尔衮争立，两黄旗与两白旗剑拔弩张，终以六岁幼主为缓冲。盛京庙堂，暗流正急。'}},
  ]},
);
STORY_EVENTS.push(
 {id:'tingzhou', y:1646, q:3, title:'汀州惊变', from:'隆武二年 · 八月', if:S=>!!S.nanming&&!S.nmMode&&!!S.flags.longwu&&!S.flags.zhengQin,
  text:'仙霞关守兵既撤，清兵由闽北长驱，延平陷，行在一日三惊！车驾载书数车、仓皇西奔，欲就赣州何腾蛟之援——清骑追蹑，已及汀州。随驾诸臣星散，曾后抱幼子随行，道旁饥民聚观如堵。陛下，行止如何？',
  choices:[
   {t:'回身督亲军断后，死守汀州', hint:'亲军不足三千，九死一生——军心四十五、皇威三十五方可一搏',
    condFn:S=>S.army>=45&&S.authority>=35,
    condPass:{effect:{authority:+8, army:-3}, flags:{longwuHeld:true},
      text:'亲军回战于汀州城下，天子亲自擂鼓——清骑知不可骤胜，引兵北去。行在得保，隆武之旗，居然未倒。从亡诸臣相拥而泣：社稷，还有转机。'},
    condFail:{gameover:true, eid:'lw',
      text:'残兵当不住八旗铁骑。行在被执于汀州——史载隆武帝后俱殁于此：帝屏退左右，绝粒数日而崩。日月这一轮，沉在了闽西的烟雨里。'}},
   {t:'轻骑疾走赣州，再图恢复', hint:'丢下行在重器，权威大坠',
    effect:{authority:-10, people:-3}, flags:{needYongli:true, qianxing:true},
    result:{text:'车驾南奔，辎重尽弃。清骑及于汀州，行在溃散——帝伤重呕血，崩于赣州舟中（史载隆武崩于汀州，这一世略延数日）。遗诏惟四字：社稷为重。'}},
   {t:'浮海出闽，依郑成功于金夏', hint:'海上有舟，国步愈偏',
    effect:{authority:-8, foreign:+3}, flags:{needYongli:true, haishang:true},
    result:{text:'行在登海舟南出，闽中随之陷落。帝呕血崩于海上，郑成功率舟师来接，棺前泣拜，誓不复清。茫茫沧溟，日月之旗寄于桅樯之间。'}},
  ]},
 {id:'minluo', y:1646, q:3, title:'闽浙不守', from:'隆武二年 · 八月', if:S=>!!S.nanming&&!S.nmMode&&!S.flags.longwu&&!S.flags.zhengQin,
  text:'清兵分道入闽浙：仙霞关不守，闽中倾覆；钱塘江上，鲁王监国的楼船泛海南走。江南残局，只剩海中群岛与湖广残兵。行在诸臣聚议：残明一旅，往何处去？',
  choices:[
   {t:'泛海依郑氏舟师，结岛自固', hint:'海上一隅，市舶可养', effect:{foreign:+3, authority:-5}, flags:{needYongli:true, haishang:true},
    result:{text:'残驾入海，郑成功以舟师来迎。金门、厦门的礁影里，日月旗重新升起——只是回望大陆，烽烟已遍。'}},
   {t:'西走入赣，依何腾蛟残军', hint:'湖广残局，喘息之地', effect:{authority:-6, army:+1}, flags:{needYongli:true, qianxing:true},
    result:{text:'残部逾岭入赣，何腾蛟迎驾于赣州。败兵、饥民、残吏——这就是朝廷全部的家当了。'}},
  ]},
 {id:'yongli', y:1646, q:4, title:'永历建极', from:'隆武二年 · 十一月', if:S=>!!S.nanming&&!S.nmMode&&!!S.flags.needYongli,
  text:'国不可一日无主。永明王朱由榔随驾播越，今在肇庆；而唐王之弟朱聿鐭为苏观生等拥立，即位于广州，改元绍武——两帝并立，相去四百里。督师何腾蛟、留守瞿式耜连章劝进。正朔所在，天下观望——何以定之？',
  choices:[
   {t:'奉永明王正朔，改元永历，都肇庆', hint:'正号定则人心系', effect:{authority:+6, gentry:+3}, flags:{yongli:true},
    result:{text:'永明王即位于肇庆，改元永历，诏告四方："大明中兴，在此一举。"湖广、两广、云贵义旗复举——日月之旗，又立起来了。'}},
   {t:'先讨绍武，以正名分', hint:'六成可定；败则鹬蚌之祸',
    risk:{rate:0.6,
      win:{effect:{authority:+5}, flags:{yongli:true, shaowu:true}, text:'诏讨苏观生僭逆之罪，广州传檄而定——绍武之局，一月而息。名分既正，永历建元。'},
      lose:{effect:{authority:-6, enemyRate:+0.08}, flags:{yongli:true}, text:'内战兵连，鹬蚌相持——清兵乘虚袭广州，绍武帝自缢（史载如此），肇庆亦几不保。亲者痛，仇者快，莫此为甚。'}}},
   {t:'隐忍并立，各守其地', hint:'名分不正，观望者众', effect:{authority:-4, wenguan:+2}, flags:{yongli:true},
    result:{text:'两帝并尊，互不相下。史载绍武仅存一月即为清所灭——这一世，肇庆朝廷眼睁睁看着广州陷落。唇亡齿寒，悔之何及。'}},
  ]},
 {id:'guilin', y:1647, q:1, title:'桂林保卫战', from:'永历元年 · 春', if:S=>!!S.flags.yongli,
  text:'清兵陷广州、下肇庆，孔有德、耿仲明分道入湘桂——桂林一夕数惊！留守大学士瞿式耜束甲登陴，部将焦琏血战于阳朔。瞿式耜上疏："臣与桂林共存亡。"行在已播迁全州。援，还是不援？',
  choices:[
   {t:'发滇黔援军，会战桂林', hint:'军心四十二以上方可会战',
    cond:{key:'army', gte:42,
      pass:{effect:{authority:+6, army:+3, enemyRate:-0.05}, flags:{guilinHeld:true},
        text:'援军衔枚夜至，焦琏开门奋击——清兵却走，桂林得全！瞿式耜登城北拜，须发尽白。史载桂林两守两捷，皆其力也；这一世，守得更稳。'},
      fail:{effect:{authority:-8, army:-6}, flags:{guilinLost:true},
        text:'援军溃于途，桂林力竭而陷——史载瞿式耜、张同敞被执，孔有德劝降，瞿曰"城存与存，城亡与亡"，遂与同敞俱死，叠彩山风雪大作。'}}},
   {t:'令瞿式耜守御，行在幸柳州', hint:'行在先避，人心又散一层', effect:{authority:-3}, flags:{guilinHeld:true},
    result:{text:'瞿式耜督焦琏死守，城几陷而竟全——史载桂林两守，皆其力也。只是行在一走，四方人心又散一层。'}},
   {t:'弃广西，全力保滇黔', hint:'两广尽失，朝廷只剩一隅', effect:{authority:-5, army:+2, enemyRate:+0.04}, flags:{guilinLost:true},
    result:{text:'桂林弃守，瞿式耜退入深山。湖广、两广尽失——朝廷只剩滇黔一隅，日月之光，越来越偏了。'}},
  ]},
 {id:'liangui', y:1652, q:3, title:'两蹶名王', from:'永历六年 · 秋', if:S=>!!S.flags.yongli&&!S.flags.guilinLost,
  text:'大西军余部李定国既归明室，整军出滇，连下沅、靖——八百里捷报迭至：李定国破桂林，清定南王孔有德举火自焚！未几，衡州阵斩敬谨亲王尼堪！两蹶名王，天下震动——遗民黄宗羲叹："此万历以来全盛之天下所不能有也。"清廷震恐，密遣使欲与行在议和。而孙可望与李定国，嫌隙渐生。',
  choices:[
   {t:'乘胜纵李定国出楚，东向会师', hint:'五成可成；然孙可望掣其肘',
    risk:{rate:0.5,
      win:{effect:{army:+6, authority:+6, enemyRate:-0.08}, flags:{liangui:true}, text:'李定国转战湘桂，军声大振——湘赣父老争以牛酒犒师，义旗所在，箪食壶浆。中兴之望，前所未有！'},
      lose:{effect:{army:-5}, text:'孙可望疾其功，阴掣其肘——前线粮断，李定国孤军难进，坐失其机。史载两蹶名王之后，毁于内斗。外敌易御，家贼难防。'}}},
   {t:'稳守已复之地，防清军反扑', hint:'持重，亦失机', effect:{army:+2, authority:+2},
    result:{text:'持重固圉，湘桂粗安。然战机一过，清军得调劲旅南下——史载衡州之捷后，再无此声势。'}},
   {t:'许清廷之和，划江而治', hint:'清议哗然', effect:{authority:-6, wenguan:-4, enemyRate:-0.1},
    result:{text:'和使往来，战场暂歇。言官哗然："忘君父之仇耶？"清人亦未必守信——静观其变吧。'}},
  ]},
 {id:'sunli', y:1656, q:1, title:'孙李内讧', from:'永历十年 · 春', if:S=>!!S.flags.yongli,
  text:'秦王孙可望跋扈久矣，今竟发兵攻李定国，自将犯行在，狂言"陛下当为尧舜之禅"！李定国、白文选迎驾入滇——孙可望穷蹙，竟赍滇黔虚实图册降清，尽告洪承畴！朝廷底细，清军尽知，大兵旦夕将至。',
  choices:[
   {t:'诏李定国总戎，固守滇黔', hint:'虚实已泄，险无可守', effect:{army:+3, authority:+3}, flags:{liHu:true},
    result:{text:'李定国受诏总戎，滇中稍定。然孙可望尽泄虚实——史载此后清军三路入滇，已无可守之险。'}},
   {t:'宽宥孙部旧众，安反侧之心', hint:'军心稍定，防无可防', effect:{authority:-2, army:+1, gentry:+2},
    result:{text:'诏书宽大，孙部旧将各安其职，军心稍定。但虚实已泄，防无可防——只能在滇黔的群山里，等待那场注定的大战。'}},
   {t:'诛孙氏党羽，以肃朝纲', hint:'狱兴株连，兵又少一批', effect:{authority:+3, army:-3},
    result:{text:'狱兴株连，军中人人自危——朝纲肃是肃了，能战的兵，又少了一批。'}},
  ]},
 {id:'haishi', y:1658, q:2, title:'海上会师之议', from:'永历十二年 · 夏', if:S=>!!S.nanming&&!S.nmMode,
  text:'招讨大将军、赐姓朱成功（海上称"国姓爷"）遣使浮海入滇：舟师十万、海舶三千，请约期大举——自瓜洲入江，直取石头城，东西并举，中兴在此一战！史载明年郑成功、张煌言兵薄南京，江南响应，惜乎功败垂成。约，还是不约？',
  choices:[
   {t:'约其大举，东西并举', hint:'五成可成；败则东南光复之望绝',
    risk:{rate:0.5,
      win:{effect:{authority:+8, army:+4, enemyRate:-0.06}, flags:{haiBeifa:true},
        text:'郑成功破瓜洲、克镇江，张煌言徇下江南北二十九城——南京城头，隐隐望见大明旗号！清廷震恐，几议北迁。东南父老焚香迎王师，泣曰："不意复见汉官威仪！"'},
      lose:{effect:{army:-5, authority:-5},
        text:'南京城下，郑成功轻敌缓师，清军铁骑突出——舟师大溃，张煌言间关走天台。史载己亥之役，东南光复之望，自此而绝。'}}},
   {t:'令其自固金夏，通市舶养国', hint:'海疆粗安，岁入渐丰', effect:{treasury:+25, foreign:+3},
    result:{text:'海师按兵不动，市舶大通，岁入渐丰。郑成功遣部经略东宁（台湾）——红毛夷盘踞的城池，早晚是他的。'}},
   {t:'诏其护滇中师出长江', hint:'山海辽隔，首尾难应', effect:{authority:+2, army:-2, enemyRate:+0.03},
    result:{text:'山海辽隔，首尾难应。郑成功以父仇国恨自任，独力大举——这一局，只能由他放手去做了。'}},
  ]},
 {id:'modupan', y:1659, q:1, title:'磨盘山血战', from:'永历十三年 · 春', if:S=>!!S.flags.yongli&&!S.flags.beifa,
  text:'清军三路入滇。李定国设伏磨盘山，谋泄而败，腾冲不守——行在仓皇西走，前有缅甸，后有追兵，从官饥疲，哭声载道。沐天波请入缅暂避；李定国泣谏："缅人反覆，不可托身！"',
  choices:[
   {t:'与李定国合军，死战滇西', hint:'军心五十、皇威三十方可背水',
    condFn:S=>S.army>=50&&S.authority>=30,
    condPass:{effect:{authority:+8, army:-4}, flags:{dianBao:true},
      text:'残兵合于怒江东岸，背水一战，清军知难而止。滇西得保——日月之旗悬于点苍山顶，还没有倒。'},
    condFail:{gameover:true, eid:'zw',
      text:'磨盘山一败，军资尽失。行在入缅，缅人尽夺随从兵仗——咒水之祸，从官文武四十二人尽殁。明年，吴三桂兵临缅城，缅人执送行在……昆明篦子坡，弓弦一声，明统遂绝。'}},
   {t:'听李定国之谏，移跸滇南收合诸将', hint:'避其锋，保其本', effect:{authority:-5, army:+2}, flags:{dianBao:true},
    result:{text:'行在转驻滇南，李定国、白文选收合残兵数万，缅人试探的使者被挡在界外——史载入缅之祸，这一世避开了。'}},
   {t:'从沐天波之议，入缅暂避', hint:'寄人篱下，兵仗尽夺', flags:{rumian:true},
    result:{text:'车驾入缅，缅人尽夺随从兵仗，栖之于者梗之殿——草屋数十椽而已。李定国在滇南闻之，泣血东望。'}},
  ]},
 {id:'zhoushui', y:1661, q:4, title:'咒水之难', from:'永历十五年 · 冬', if:S=>!!S.flags.rumian&&!S.flags.dianBao,
  text:'缅王弟猛白弑兄自立，遣人请从官渡河、饮咒水结盟——随驾文武四十二人，尽殁于咒水之滨！清军三路压境，缅人遂执送车驾于吴三桂军前。大事，去矣。',
  choices:[
   {t:'山河一恸', hint:'明统至此而绝',
    result:{gameover:true, eid:'zw',
      text:'明年春，昆明篦子坡，弓弦一声——永历帝后殉国，年三十八。李定国闻之，呕血卒于勐腊，遗言"宁死荒徼，无降也"；郑成功亦赍志卒于东宁。日月，沉了。'}},
  ]},
);
/* ============ 结局图鉴（跨局收集） ============ */
const ENDINGS = [
 {id:'minbian', name:'民变燎原', verse:'饥民百万，揭竿而起——官军堵不胜堵，天下板荡。', hint:'民心降至冰点，燎原之势即成。'},
 {id:'guoku', name:'太仓竭蹶', verse:'百官无禄，九边无饷——朝廷解体于一个"穷"字。', hint:'库银亏空逾一百五十万而莫能救。'},
 {id:'jilao', name:'龙驭上宾', verse:'宵衣旰食，积劳成疾，崩于御案之侧。', hint:'精力耗竭，而春秋已高。'},
 {id:'menhu', name:'门户亡明', verse:'朝廷之上，只知有党，不知有天子——言路绝、科举寒、将相各怀门户。国本既斫，不待流寇而入，社稷已从里头烂了。', hint:'国本归零：党争久炽而不戢，言官噤声、真才裹足、军队党争化——终至于此。驭党之道，在多党并立，不在清一色。'},
 {id:'jiashen', name:'甲申国殇', verse:'三月十九，城破。万岁山前，海棠依旧。', hint:'大顺东征而京师不守，又无续统之备——欲免此局：早固边备、广积粮草，或于【户部·太仓】遣太子赴南京监国。'},
 {id:'nm', name:'弘光续统', verse:'留都六部犹在，江淮水师犹存——日月未沉，只是偏安。', hint:'【户部·太仓】遣太子赴南京监国（太子年长后可行）；甲申京师不守之日，国祚自续于金陵，开启南明之局。'},
 {id:'hg', name:'弘光倾覆', verse:'金陵王气黯然收——钟山失色，秦淮呜咽。', hint:'扬州既陷而南京不守，背城无兵，行在无钱。'},
 {id:'zx', name:'日月重光', verse:'辽左重光，流寇既平，大统不倾——史册当为陛下另起一卷。', hint:'辽东光复且流寇荡平（可早于甲申）。'},
 {id:'zxnm', name:'南明重光', verse:'自留都而北伐，还于旧都，再复辽沈——中兴之业，十倍艰辛，十倍荣光。', hint:'先入【弘光续统】之局，而后以北伐之役复京师、再复辽东、内乱悉平。'},
 {id:'fuliao', name:'辽左重光', verse:'沈阳克复，萨尔浒之耻得雪——北门锁钥，复归我有。', hint:'打赢整场辽东之役，光复辽沈。'},
 {id:'dingkou', name:'流氛既靖', verse:'三边解严，流寇荡平，饥民复业——内忧既弭，可专意外患。', hint:'陕西流寇荡平、秦地灾情尽息。'},
 {id:'kaihai', name:'万国来海', verse:'六路市舶俱通，番银番粮源源入内——梯航万国，四夷咸宾。', hint:'大开海禁，且新附藩属三地以上。'},
 {id:'shengshi', name:'崇祯之治', verse:'太仓充盈，民心归附，吏治肃清，辽左重光——中兴气象，至此大备。', hint:'库银四百万、民心七十、贪墨肃清且辽左已复。'},
 {id:'lw', name:'隆武殉国', verse:'汀州烟雨，福京倾覆——隆武一年而斩，从亡诸臣大半殉国。', hint:'仙霞不守而汀州无兵，行在遂没。'},
 {id:'zw', name:'咒水之难', verse:'咒水之滨，文武尽殁；篦子坡头，弓弦一命。明统至此而绝。', hint:'磨盘山败后避缅，滇中再无立锥之地。'},
 {id:'wenguan0', name:'百官散场', verse:'六部称病，票拟无人，诏令不出午门——孤家寡人，对满案空白题本。', hint:'文官离心至于极处，朝廷便无臂可使。'},
 {id:'eunuch0', name:'孤家寡人', verse:'内廷尽散，厂卫一空。夜半宫火，奉水无人——深居九重，耳目俱废。', hint:'宦官离心至于极处，九重之内竟无一人。'},
 {id:'xungui0', name:'京营夜噪', verse:'五军怨望，乱兵围阙，流矢中于御座——禁旅不可恃也。', hint:'勋贵离心至于极处，京营之兵反噬其主。'},
 {id:'gentry0', name:'天下不纳', verse:'江南抗税，赋册尽焚，漕粮不至——太仓颗粒无收，朝廷不战自解。', hint:'士绅离心至于极处，赋税之源尽涸。'},
 {id:'harem0', name:'宫闱之变', verse:'巫蛊事起，中宫暴薨，帝大恸咯血——家宅不宁，天下不治。', hint:'后宫离心至于极处，宫闱之内亦生不测。'},
 {id:'chanwei', name:'禅位归政', verse:'春秋已高，传位储君，退养大内——社稷有托，可告太庙。', hint:'主界面【禅位】常年在列——中兴之后、甲申之后、春秋渐高（四十二岁）或储君年长，皆可功成身退。'},
 {id:'shoucheng', name:'守成传位', verse:'未能尽复旧物，然大统不坠，传之子孙——守成亦可称贤。', hint:'甲申之后未中兴而禅位，得一守成之局。'},
 {id:'pingmo', name:'漠南底定', verse:'察哈尔溃散，诸部奉正朔——九边烽烟，自此稍息。', hint:'打赢漠南之役，断建虏臂膀。'},
 {id:'fuchao', name:'东藩复国', verse:'汉城克复，朝鲜再奉正朔——壬辰东征之恩，终得有报。', hint:'打赢援鲜复国之役。'},
 {id:'weihai', name:'五地入版', verse:'新附之地五处入于版籍，设官驻军——日月所照，莫非明土。', hint:'新附、藩属、开港之地合计达五处。'},
 {id:'liwan', name:'力挽狂澜', verse:'不依天命、不启旧藏、不仗天赋——白身而起，独挽既倒之狂澜。史册当为陛下大书一笔。', hint:'开局择鼎时立【白身之约】，以此身成大胜：复辽、靖漠北、或致中兴。'},
 {id:'nm_dzx', name:'大中兴', verse:'起残局于闽海，复两京而驱胡出塞——煤山那缕白绫，这一世没有用上。', hint:'【南明残局】中尽复两京十三省，逐清军出关。'},
 {id:'nm_fall', name:'行在陷落', verse:'行在陷，乘舆播越，百官星散——残山剩水，终未留得住。', hint:'【南明残局】中根本之地陷于清军。'},
 {id:'nm_betray', name:'仙霞献关', verse:'仙霞之门，自内而开——非亡于虏，亡于藩镇。', hint:'【南明残局·隆武】郑芝龙野心九五、忠心尽失，则仙霞岭献关。'},
 {id:'nm_captive', name:'汀州被执', verse:'槛车北去，过梅岭而绝粒——「臣力竭矣，无面目见先帝于地下。」', hint:'【南明残局·隆武】播迁赣州之后，赣南再陷。'},
 {id:'liting', name:'犁庭扫穴', verse:'赫图阿拉既拔，兴京陵寝夷为丘垄——八旗余众远窜黑水，不敢南向而牧马。', hint:'辽左重光之后，续启【犁庭扫穴】之役，尽灭建州。'},
 {id:'dayuan', name:'大员重光', verse:'澎湖既克，热兰遮易帜——大员复归版籍，漳泉之民渡海屯垦。', hint:'开海之后兴师东渡：克澎湖、复台湾。'},
 {id:'yuanmai', name:'远迈汉唐', verse:'灭金雪耻，朝鲜复国，漠南底定，梯航万国——汉武唐宗，不过如此。', hint:'【日月重光】之后：尽灭建州、援鲜复国、平定漠南、大开海禁，四者齐备。'},
 {id:'zaihun', name:'再混寰宇', verse:'八方入版，太仓充盈，吏治清明——三代以来，未之有也。', hint:'【远迈汉唐】之后：新附藩属八处、库银八百万、民心八十、贪墨肃清。'},
];

/* ============ 明季人物志（真实历史人物图鉴） ============ */
/* tag: 忠烈文臣 / 忠烈武将 / 孤忠晚节 / 殉国帝王 / 遗民义士 / 贰臣叛将；inGame: 游戏官员id（可共事） */
const HIST_FIGURES = [
 {id:'shikefa', name:'史可法', years:'1602–1645', tag:'忠烈文臣', title:'督师大学士 · 殉扬州', inGame:'shi',
  bio:'字宪之，号道邻，祥符人，崇祯元年进士。弘光立，马士英入阁秉政，挤之出督扬州。江北四镇骄横，可法苦心调停，几于呕血。顺治二年四月，多铎围扬州，可法檄诸镇无一至者，孤城拒守。城破，自刎不殊，被执。多铎呼"史先生"，劝降再三，可法曰："城存与存，城亡与亡，我头可断，而志不可屈！"遂遇害。扬州屠十日。嗣子德威觅遗骸不得，招魂葬衣冠于梅花岭。乾隆朝追谥忠正——敌国之君亦敬其忠。'},
 {id:'liuzongzhou', name:'刘宗周', years:'1578–1645', tag:'忠烈文臣', title:'蕺山先生 · 绝食殉国', inGame:'liu',
  bio:'字起东，号念台，山阴人，世称蕺山先生，明末儒学殿军，黄宗羲、陈确皆出其门。崇祯朝屡疏劾温体仁、斥宦官，几起几黜；弘光立，又劾马士英不可用，遂罢归。顺治二年六月杭州陷，方食，闻变推案恸哭，自是绝粒。门人请曰："先生非死时乎？"答曰："国破家亡，吾何生为！"绝食二十三日而卒，年六十八。门生祝渊、王毓蓍等先后从死。生平行履，一步不欺，临终遗训惟"诚敬"二字。'},
 {id:'huangdaozhou', name:'黄道周', years:'1585–1646', tag:'忠烈文臣', title:'石斋先生 · 殉隆武', inGame:'huang',
  bio:'字幼玄，号石斋，漳浦人，天启二年进士。崇祯朝以直谏屡遭廷杖下狱，杖八十而不改其言，天下称"石斋先生"。隆武朝拜武英殿大学士，见郑芝龙跋扈不出师，自请督师江西——随行者门生故吏不足千人、马十余匹、粮仅一月。婺源遇清军，战败被执。械至南京，绝粒十四日不死。临刑过东华门，曰："此与高皇帝陵寝近，可死矣。"南向再拜，从容就戮，血书"纲常万古，节义千秋"留于世。门人蔡春溶、赖继谨等四人同日殉。'},
 {id:'chenzilong', name:'陈子龙', years:'1608–1647', tag:'忠烈文臣', title:'几社领袖 · 跨塘桥殉水',
  bio:'字卧子，号大樽，华亭人。崇祯十年进士，几社领袖，诗称明代殿军，与夏允彝、徐孚远等以文章气节相砥砺。弘光时任兵科给事中，连上五十余疏，言强兵理财之计，马、阮置若罔闻，叹曰："此国家将亡之兆也。"南京陷，与允彝起兵松江，事败，允彝赴水死，遗命以幼子完淳相托。子龙亡命湖湘间，顺治四年因吴胜兆谋逆案被逮，押解至跨塘桥，乘守者不备，奋身跃水殉国，年四十。其词其人，三百年来犹凛凛有生气。'},
 {id:'xiawanchun', name:'夏完淳', years:'1631–1647', tag:'忠烈文臣', title:'少年殉国 · 年十七',
  bio:'字存古，华亭人，夏允彝之子。五岁知五经，七岁能诗文，九岁著《代乳集》。父殉国时，完淳年十五，毁家起兵，入吴易军中为参谋，义师呼"军中夏郎"。顺治四年被执，解南京。洪承畴欲宽之，谬曰："童子何知，岂能称兵叛逆？误堕贼中耳。"完淳厉声答曰："我闻亨九先生本朝人杰，松山、杏山之战血溅章渠，先皇帝震悼褒恤，感动华夷。吾常慕其忠烈，年虽少，杀身报国，岂可以让之！"左右曰："上座者即洪经略。"完淳叱曰："亨九先生死王事久矣，天下莫不闻之。汝何等逆徒，敢伪托其名以污忠魄！"承畴面如死灰。九月就义，年十七。《狱中上母书》《别云间》"无限山河泪，谁言天地宽"，至今读之泪下。'},
 {id:'qushisi', name:'瞿式耜', years:'1590–1650', tag:'忠烈文臣', title:'留守桂林 · 师生同殉',
  bio:'字起田，号稼轩，常熟人，万历四十四年进士。永历朝留守桂林，四载之间三守危城，士卒离心而志不夺。顺治七年十一月桂林破，总督张同敞自灵川泅水入城，曰："事迫矣，公将安往？"式耜曰："城存与存，城亡与亡。"二人整衣冠并坐府中，秉烛饮酒，赋诗明志，被执。孔有德劝降，骂不绝口。幽系别馆四十日，师生日相唱和，得诗百余首，题曰《浩气吟》。闰十一月十七日同刑于叠彩山，式耜曰："我二人死得其所矣。"同敞整衣冠南向拜："今日死，得见先帝于地下矣。"桂林人合葬于北门，双忠祠至今犹在。'},
 {id:'houdongzeng', name:'侯峒曾', years:'1591–1645', tag:'忠烈文臣', title:'嘉定倡义 · 挈子投池',
  bio:'字豫瞻，嘉定人，天启五年进士。南都陷，黄淳耀等推峒曾主嘉定城守，乡兵十万蚁附，立"嘉定恢剿义师"之旗。清军李成栋部来攻，乡兵乌合，大雨中炮不能发，城陷。峒曾拜家庙，挈二子元演、元洁投叶池，水浅不死，被追兵斩首，父子同日殉。清军忿嘉定之守，屠城二万余，焚掠而去——"嘉定三屠"由此始。黄淳耀入西林庵，索笔书"遗臣黄淳耀自裁于西城僧舍"，与弟渊耀对缢。'},
 {id:'yanyingyuan', name:'阎应元', years:'？—1645', tag:'忠烈文臣', title:'江阴典史 · 八十一日',
  bio:'字丽亨，顺天通州人，江阴典史——典史者，微末小吏也。剃发令下，江阴民哗曰："头可断，发不可剃！"杀知县，推陈明遇为城主，明遇自度才薄，曰："得阎公来，事乃济。"应元至，缮城积谷，以六万义民拒清军二十四万、重炮二百余门。八月二十一日城破，应元题绝命词于东城楼："八十日带发效忠，表太祖十七朝人物；十万人同心死义，留大明三百里江山。"投前湖，水浅被执，膝不屈，刺胫贯骨，骂不绝口而殁。阖城殉义，妇女赴火投水者以万计，竟无一人降。'},
 {id:'luxiangsheng', name:'卢象升', years:'1600–1639', tag:'忠烈武将', title:'督师 · 殉贾庄', inGame:'lu',
  bio:'字建斗，号九台，宜兴人，天启二年进士。善骑射，娴将略，募大名、广平、天雄三郡子弟为"天雄军"，身先士卒，与兵同甘苦，军中谣曰"卢爷军，饿死不拆屋，冻死不掳掠"。崇祯十一年，清军入塞，廷臣杨嗣昌、总监高起潜主和，扼其饷、分其兵，象升所部仅五千疲卒。十二月进至巨鹿贾庄，被围三重，炮尽矢穷，象升大呼："关羽断头，马援裹革，在此时矣！"手击杀数十人，身中四矢三刃，仆地殉国——死时尚着麻衣，为父守孝也。麾下亲兵杨陆凯伏尸护之，背中二十四箭。三郡之民闻之，巷哭罢市。'},
 {id:'sunchengzong', name:'孙承宗', years:'1563–1638', tag:'忠烈武将', title:'帝师督师 · 阖门殉高阳', inGame:'sun',
  bio:'字稚绳，高阳人，万历三十二年榜眼。天启朝帝师，自请督师蓟辽，筑宁远、锦州防线，用袁崇焕、祖大寿等将，拓地四百里、练兵十一万，后金不敢近关门者四年。为魏忠贤所扼，去位。崇祯十一年，清军破高阳，承宗年七十六，率家人登陴拒守。城陷被执，敌帅劝降，承宗望阙叩头，叱曰："我天朝大臣，城亡与亡，何降之有！"投缳而卒。子六人、孙十一人，阖门百余口皆殉。乾隆朝修史，追谥"忠定"，入祀忠良祠。'},
 {id:'sunchuanting', name:'孙传庭', years:'1593–1643', tag:'忠烈武将', title:'督师 · 殉潼关', inGame:'sun2',
  bio:'字伯雅，号白谷，代州人，万历四十七年进士。崇祯九年巡抚陕西，设伏黑水峪，生擒闯王高迎祥；十一年与洪承畴合击李自成于潼关南原，自成全军覆没，仅以十八骑走商洛山。以主战忤杨嗣昌，下狱三年。十五年复起督师陕西，柿园之败后士卒饥疲，朝旨督战日急。十六年十月，李自成百万之众攻关，传庭度不可守，跃马挥刀亲冲贼阵，乱军中死，尸竟不可得。《明史》论曰："传庭死，而明亡矣。"'},
 {id:'mangui', name:'满桂', years:'？—1629', tag:'忠烈武将', title:'总兵 · 殉己巳之变', inGame:'man',
  bio:'蒙古人，幼入中国，家宣府。骁勇敢战，守边数十年，所部多精锐。崇祯二年己巳之变，皇太极破长城直逼京师，满桂率五千骑星夜勤王。帝赐御酒，命总理天下援军。其时满桂身已数创，裹创力战，督师永定门外，炮矢雨下，与副将孙祖寿同殁于阵。京师百姓闻其死，焚香巷哭者满城。赠少师，赐祭葬。天子平台策将，尚叹曰："使诸将皆如满桂，奴酋不足平也。"'},
 {id:'caowenzhao', name:'曹文诏', years:'？—1635', tag:'忠烈武将', title:'第一良将 · 湫头镇自刎', inGame:'cao2',
  bio:'大同人，辽东从军，积功至临洮总兵。勇而有谋，转战秦晋豫楚，大小数十战未尝败，关中谣曰："军中有一曹，西贼闻之心胆摇。"时称明末良将第一。崇祯八年六月，追敌至真宁湫头镇，伏兵数万四合，文诏左右冲突，杀数十人，马蹶坠地，敌不识其为大帅。有小卒缚而呼"将军救我"，敌中呼曰："此曹总兵也！"矢集如雨，文诏力竭，自刎死。洪承畴闻之，仰天恸哭。其侄变蛟继之，松锦之战夜闯皇太极御营，几为明廷续命。'},
 {id:'lidingguo', name:'李定国', years:'1621–1662', tag:'孤忠晚节', title:'晋王 · 两蹶名王',
  bio:'字宁宇，榆林人，十岁为张献忠义子，长而勇猛宽厚，所过无犯。献忠死，与孙可望等联明抗清，封晋王。顺治九年，定国兵出广西，桂林之战迫孔有德自焚；旋于衡阳设伏，阵斩敬谨亲王尼堪——半年之间两蹶名王，天下震动，黄宗羲谓"此万历以来全盛之天下所不能有"。可望忌其功，谋内叛，定国迎永历帝入滇，唇齿相依。顺治十五年磨盘山血战，兵溃。闻永历遇害，恸哭，悲愤成疾，临终谓其子曰："宁死荒外，勿降也。"年四十二。滇人哀之，勐腊至今立祠奉祀。'},
 {id:'zhanghuangyan', name:'张煌言', years:'1620–1664', tag:'孤忠晚节', title:'苍水先生 · 海上十九年',
  bio:'字玄著，号苍水，鄞县人，崇祯十五年举人。浙东起兵奉鲁王监国，纵横海上十九年，三入闽江，四泊钱塘。顺治十六年与郑成功会师入长江，下芜湖，移檄远近，四府三州二十四县望风归附，江宁几破。事败，潜行山谷二千里归海上。永历亡、成功殁，知事不可为，散军居悬岙荒岛，犹树明帜。康熙三年被执，过宁波，万民空巷，或泣或拜。赋《放歌》："予生则中华兮死则大明，寸丹为重兮七尺为轻。"九月七日就刑杭州弼教坊，遥望凤凰山曰："好山色！"坐而受刃，年四十五。葬西湖南屏山，与岳飞、于谦并称"西湖三杰"。'},
 {id:'zhengchenggong', name:'郑成功', years:'1624–1662', tag:'孤忠晚节', title:'国姓爷 · 复台湾',
  bio:'本名森，字大木，南安人，郑芝龙之子。隆武帝奇其才，赐国姓朱，改名成功，号"国姓爷"。父降清，成功跪哭力谏不从，焚儒服于孔庙，誓曰："昔为孺子，今为孤臣，向背去留，各行其是。"率数十人入海起兵，纵横闽海十六载。顺治十六年大举北伐，兵围江宁，城旦夕将下而骄兵中计，败归。十八年，率将士二万五千、战舰数百东渡，围热兰遮城九月，逐荷兰殖民者，复台湾，设府县、兴屯田、开学校。永历遇害后五月，成功感疾，犹强起登将台望澎湖，病亟，叹曰："我无面目见先帝于地下！"以手抓面而逝，年三十九。'},
 {id:'qinliangyu', name:'秦良玉', years:'1574–1648', tag:'孤忠晚节', title:'忠贞侯 · 白杆兵',
  bio:'字贞素，忠州人，石砫宣抚使马千乘之妻。千乘死，代领其众，所部号"白杆兵"，军纪严整。援辽之役，兄邦屏率三千白杆兵渡浑河，血战后金主力，全军战殁；良玉自统精兵三千出山海关，所过秋毫无犯。平奢崇明之乱，复重庆、成都。崇祯三年勤王，帝平台召见，赐诗四章，其一曰："蜀锦征袍自翦成，桃花马上请长缨。世间多少奇男子，谁肯沙场万里行？"张献忠屠蜀，遍陷州县，独不敢犯石砫境。良玉寿终于家，年七十五——二十四史将相列传中，唯一以战功单独立传的女性。'},
 {id:'chongzhen', name:'崇祯帝朱由检', years:'1611–1644', tag:'殉国帝王', title:'煤山殉社稷',
  bio:'光宗第五子，天启七年即位，年十六，不动声色而诛魏忠贤，毁《三朝要典》，钦定逆案，天下望治。在位十七年，宵衣旰食，衣经浣濯，日批章奏至丙夜，宫中从无宴乐；然性卞急多疑，十七年间易阁臣五十人、刑部尚书十七人，诛总督七人、巡抚十一人，君臣睽隔，事不可为。甲申三月十九日城破，帝鸣钟集百官，无一人至。手刃长平公主，叹曰："汝何故生我家！"遂自缢于煤山寿皇亭，衣前御书："朕凉德藐躬，上干天咎，然皆诸臣误朕。朕死无面目见祖宗，自去冠冕，以发覆面，任贼分裂朕尸，勿伤百姓一人。"年三十四。'},
 {id:'longwu', name:'隆武帝朱聿键', years:'1602–1646', tag:'殉国帝王', title:'闽中殉 · 绝食而死',
  bio:'唐王，太祖第二十三子朱桱八世孙。崇祯九年清军入塞，以擅离封国勤王获罪，废锢凤阳高墙七年，读书不辍。弘光立，赦出。南京陷，郑鸿逵等奉之入福州称帝，改元隆武。帝好学通典故，即位后布衣蔬食、不御酒肉、宫中无妃嫔侍宴，敕曰："朕惟日夜以灭虏复仇为念。"然兵饷尽出郑芝龙手，帝数促出师，芝龙不听。顺治三年，芝龙降清，撤仙霞关守兵，清军长驱入闽。帝奔汀州，途中文书数担犹随。被执，清人劝降，帝曰："大明皇帝岂有降者！"绝食而卒于福京（一说被戮于汀州），年四十五。'},
 {id:'yongli', name:'永历帝朱由榔', years:'1623–1662', tag:'殉国帝王', title:'滇缅播迁 · 明统告终',
  bio:'桂端王朱常瀛之子。隆武殉国，瞿式耜、丁魁楚等拥立于肇庆，改元永历。在位十六年，播迁粤、桂、湘、黔、滇，几无宁日，赖瞿式耜守桂林、李定国两蹶名王，东南半壁屡绝复续。孙可望挟天子谋篡，定国迎驾入滇，奉为主上。顺治十五年，清军三路入滇，帝西走永昌，入缅甸，缅人尽夺其兵，从臣饥疲，咒水之难，文武遇害者四十二人。十八年十二月，缅人执帝献吴三桂军。康熙元年四月十五日，与太子慈烜并缢于昆明篦子坡，年四十。明统至此，历二百九十四年而绝。'},
 {id:'wangfuzhi', name:'王夫之', years:'1619–1692', tag:'遗民义士', title:'船山先生 · 六经责我开生面',
  bio:'字而农，号姜斋，衡阳人，世称船山先生。崇祯十五年举人。清兵下湖南，举兵衡山抗清，败，走肇庆仕永历朝，劾奸党几不免。知事不可为，遂归隐湘西石船山，筑土室曰"观生居"，四十年不剃发、不应试、不出仕，著书自见。其学贯通经史百家，《读通鉴论》《宋论》《周易外传》《尚书引义》凡百余种四百余卷，字字从血诚流出。自题堂联曰："六经责我开生面，七尺从天乞活埋。"自撰墓志曰："抱刘越石之孤愤，而命无从致；希张横渠之正学，而力不能企。"身没后百余年，其书大行，湖湘之士莫不宗之。'},
 {id:'liurushi', name:'柳如是', years:'1618–1664', tag:'遗民义士', title:'河东君 · 奋身欲殉',
  bio:'本姓杨，名爱，改姓柳，名隐，字如是，号河东君，嘉兴人。秦淮八艳之首，能诗善画，与陈子龙论文唱和，志节相许。归钱谦益为继室，筑绛云楼，坐拥万卷。乙酉南京陷，劝谦益同殉，曰："是宜取义全大节，以副盛名。"谦益探手池中曰："水太冷，不能下。"如是奋身欲沉，家人持之不得死。谦益降清北上，如是独留南京，不从。后尽倾妆奁，密通张煌言、郑成功海上之师，资助义军，几度系狱而不悔。康熙三年谦益死，族人争产逼索，如是登楼自经，年四十六。陈寅恪晚岁失明膑足，著《柳如是别传》八十万言，曰："以表彰我民族独立之精神，自由之思想。"'},
 {id:'wusangui', name:'吴三桂', years:'1612–1678', tag:'贰臣叛将', title:'开关迎敌 · 三叛其主', inGame:'wu',
  bio:'字长伯，辽东籍。崇祯末任辽东总兵，镇宁远、山海关，所部关宁铁骑为明廷最后劲旅。甲申京师陷，自成遣使招降，三桂初有降意，行至滦州，闻爱妾陈圆圆为刘宗敏所掠（一说其父吴襄被拷掠追赃），大怒，"冲冠一怒为红颜"，遂回师据关，乞师于清。一片石之战，清吴联军破自成，清军自此长驱入关——三桂为前驱，扫平秦蜀滇黔，封平西亲王。顺治十九年，永历帝自缅被执，三桂请以弓弦绞之于篦子坡。康熙十二年撤藩，复叛，建国号周，自称皇帝，五年而败，病死衡州。一生叛明、叛顺、叛清，三易其帜。'},
 {id:'hongchengchou', name:'洪承畴', years:'1593–1665', tag:'贰臣叛将', title:'松山降清 · 贰臣传甲等', inGame:'hong',
  bio:'字彦演，号亨九，南安人，万历四十四年进士。剿流寇十年，屡破李自成，擢蓟辽总督。崇祯十四年督八总兵十三万援锦州，兵败松山，困守半年，十五年二月城破被执。崇祯误传其死，震悼，设祭十六坛，御制悼文，亲致祭——而承畴已剃发降清矣。为清经略五省，招抚江南，开门延清者多出其谋，江南士民骂名满道。其母建门拒而不纳，弟承畯誓不仕清，泛舟隐居。夏完淳就义时当庭骂贼，骂的正是他。乾隆朝修《贰臣传》，列甲等——生前富贵，身后两朝皆鄙之。'},
 {id:'qianqianyi', name:'钱谦益', years:'1582–1664', tag:'贰臣叛将', title:'东林盟主 · 水太凉', inGame:'qian',
  bio:'字受之，号牧斋，常熟人，万历三十八年探花。东林领袖，文坛盟主三十年，诗文负海内重望。弘光朝官礼部尚书。乙酉五月清军临江，柳如是劝同殉，谦益谢曰："水太冷，奈何？"——史载其探手池中，以手试水，遂不死。既而率文班诸臣，冒雨跪迎多铎于城下。或问其剃发之速，谦益曰："头皮痒甚。"时人讥曰："殉国水太冷，修史头太痒。"仕清五月，惭悔南归，晚年阴与海上义师通，死前自撰墓铭不敢言仕清事。乾隆帝恶其为人，斥曰"平生谈节义，两姓事君王"，禁毁其书。'},
 {id:'zhengzhilong', name:'郑芝龙', years:'1604–1661', tag:'贰臣叛将', title:'海寇受抚 · 降清族诛', inGame:'zheng',
  bio:'字曰甲，小字一官，南安人。纵横海上，拥船千艘、部众十万，商舶不得郑氏令旗不能行，受明招抚为总兵。弘光亡，拥隆武帝于福州，晋平国公，兵饷尽出其手。顺治三年，清贝勒博洛许以闽粤总督，芝龙意动。子成功跪哭力谏："父教子忠，不闻以贰。"不听，尽撤仙霞关守兵二百里，挟五百人降。清军入闽，隆武殉国。芝龙至京即被软禁，清廷以其招降成功，书十余上，成功答书惟曰："父既误于前，儿岂复误于后耶？"顺治十八年，清廷以芝龙无用处，全家十一口戮于菜市口。'},
 {id:'mashiying', name:'马士英', years:'约1591–1646', tag:'贰臣叛将', title:'弘光首辅 · 浊乱朝政', inGame:'ma',
  bio:'字瑶草，贵阳人，万历四十七年进士。北京陷，士英以兵部侍郎凤阳总督拥立福王，居首功，入为首辅。引阉党阮大铖为兵部尚书，排史可法出督扬州，翻逆案、鬻官爵，贿赂公行，朝政大浊。时人语曰："中书随地有，都督满街走；监纪多如羊，职方贱如狗。扫尽江南钱，填塞马家口。"左良玉以"清君侧"东下，士英撤江北防兵御之，清兵得以飞渡。南京陷，走浙东，鲁王不纳；再投隆武，唐王亦拒。顺治三年，被清兵擒斩于延平（一说降清后被杀）。阮大铖先降，导清军攻仙霞岭，僵仆岭上死。'},
];

/* ---------- 明末宗藩诸王结局（正史） ----------
   fate：殉国（自裁/阖门殉难）· 遇害（为流寇或清所杀）· 降清（归款而后多不免）· 播迁（流离播越、不知所终） */
const PRINCES = [
 {id:'hongguang', name:'弘光帝朱由崧', years:'1607–1646', fate:'遇害', title:'福王 → 南京称帝 · 一年而亡',
  bio:'神宗之孙，福恭王朱常洵长子。崇祯十四年李自成陷洛阳，常洵遇害，由崧怀府印南奔，袭福王爵。甲申之变，凤阳总督马士英拥之即位于南京，年号弘光。在位一年，荒于酒色，政出马、阮，鬻官卖爵，日演梨园。乙酉五月清兵渡江，由崧走芜湖依黄得功，得功战殁，总兵田雄劫之出降，械送北京，明年遇害。'},
 {id:'shaowu', name:'绍武帝朱聿鐭', years:'1605–1646', fate:'殉国', title:'唐王 → 广州称帝 · 四十日而斩',
  bio:'隆武帝朱聿键之弟，隆武中袭封唐王。汀州变起，大学士苏观生等拥之即位于广州，年号绍武，与肇庆永历朝廷隔江相攻，鹬蚌相持。十二月，清将佟养甲、李成栋以降兵伪作援军袭广州，城破，聿鐭自缢（一云遇害）。在位仅四十日，明人称"一月天子"。'},
 {id:'luwangyi', name:'鲁王朱以海', years:'1618–1662', fate:'播迁', title:'监国浙闽 · 薨于金门',
  bio:'太祖十世孙，鲁荒王朱檀之后。崇祯十五年清兵破兖州，兄鲁王以派自缢，以海于崇祯十七年袭爵。乙酉杭州陷，浙东义师迎之监国于绍兴。明年钱塘江溃，泛海走舟山，依肃虏侯黄斌卿，后驻厦门、金门，依郑成功。永历七年去监国号。康熙元年十一月薨于金门。明室最后一位善终的监国，圹志至今存于金门。'},
 {id:'luwangchang', name:'潞王朱常淓', years:'1607–1646', fate:'降清', title:'降于杭州 · 与弘光同遇害',
  bio:'穆宗之孙，潞简王朱翊镠之子，世国卫辉。寇乱南渡，寓居杭州，性好佛，杭人呼"潞佛子"。乙酉南京陷，诸臣推之监国于杭州。方数日，清兵至，总兵陈洪范劝降，常淓性柔，遂启门归款，杭城不血刃而下。被执北去，明年五月，与弘光帝、衡王等十七人同日遇害于北京。'},
 {id:'jingjiang', name:'靖江王朱亨歅', years:'1595–1650', fate:'殉国', title:'世守桂林 · 城破自缢',
  bio:'太祖长兄南昌王朱兴隆之裔，始祖朱守谦，于诸藩为别支，世守桂林。顺治七年十一月，定南王孔有德破桂林，亨歅被执，不屈，自缢于王宫。世子先卒，阖府死者数十人。桂林人收葬于城北。靖江一藩，独以亡国殉身闻于天下。'},
 {id:'zhouwang', name:'周王朱恭枵', years:'1589–1645', fate:'播迁', title:'三守开封 · 河决南奔',
  bio:'太祖五世孙，周定王朱橚之后，世守开封。崇祯十四、十五年间，李自成三围开封，恭枵发库金数十万犒军，悬金募死士，城赖以完者再。十五年九月河决，洪水没城，恭枵与宫眷乘筏而出，狼狈南奔，寄食彰德，逾年而薨。'},
 {id:'chuwang', name:'楚王朱华奎', years:'1571–1643', fate:'遇害', title:'楚富甲天下 · 笼沉于江',
  bio:'太祖六世孙，楚昭王朱桢之后，世守武昌，府库之富甲于诸藩。其袭爵之初有"楚宗假王"之狱，朝议三十年不决。崇祯十六年五月，张献忠入楚，或劝出赀募兵，华奎吝不应。武昌陷，献忠缚之，笼而沉于江，合宫妃嫔皆死，百年积蓄尽为贼有。'},
 {id:'shuwang', name:'蜀王朱至澍', years:'1601–1644', fate:'殉国', title:'成都陷 · 阖宫投井',
  bio:'太祖十一世孙，蜀献王朱椿之后，世守成都。崇祯十七年八月，张献忠陷成都，至澍率妃、夫人投井，合宫皆殉。献忠遂据蜀宫僭号，未几亦败。蜀人收其遗骨瘗之。'},
 {id:'qinwang', name:'秦王朱存枢', years:'1592–？', fate:'播迁', title:'西安陷被执 · 不知所终',
  bio:'太祖十世孙，秦愍王朱樉之后，世守西安。崇祯十六年十月，李自成陷西安，存枢被执，胁降于贼，受伪职。自成败于山海关，存枢随军西走，其后不复见于史——或曰为清所俘杀，莫能详也。秦藩传国二百七十余年而亡。'},
 {id:'jinwang', name:'晋王朱审烜', years:'1598–？', fate:'播迁', title:'太原陷被执 · 不知所终',
  bio:'太祖十一世孙，晋恭王朱棡之后，世守太原。崇祯十七年二月，李自成陷太原，审烜被执，挟之西行，后不知所终。'},
 {id:'daiwang', name:'代王朱传㸄', years:'1600–1644', fate:'遇害', title:'大同陷 · 阖门遇害',
  bio:'太祖十一世孙，代简王朱桂之后，世守大同。崇祯十七年三月，李自成陷大同，传㸄阖门遇害，代府宗人为戮几尽。'},
 {id:'suwang', name:'肃王朱识鋐', years:'1596–1643', fate:'遇害', title:'兰州陷 · 被执而死',
  bio:'太祖九世孙，肃庄王朱楧之后，世守兰州。崇祯十六年冬，贼将贺锦陷兰州，识鋐被执，死之。'},
 {id:'ruiwang', name:'瑞王朱常浩', years:'1591–1644', fate:'遇害', title:'避寇走重庆 · 城破遇害',
  bio:'神宗第五子，封国汉中。寇起于秦，常浩数避贼锋，南奔保宁，再奔重庆。崇祯十七年六月，张献忠陷重庆，常浩遇害，阖宫皆死。'},
 {id:'chongwang', name:'崇王朱由樻', years:'1612–1642', fate:'遇害', title:'汝宁陷 · 胁降不屈',
  bio:'英宗六世孙，崇简王朱见泽之后，世守汝宁。崇祯十五年闰十一月，李自成陷汝宁，由樻被执，贼胁之降，大骂不屈，遂遇害。'},
 {id:'yiwang', name:'益王朱由本', years:'1611–？', fate:'播迁', title:'起兵建昌 · 败而播越',
  bio:'宪宗六世孙，益端王朱祐槟之后，世守建昌。乙酉南京陷，由本起兵建昌，号召义旅，转战江西岁余，屡为清兵所挫。丙戌城陷，播越出走，卒于道路，益国遂绝。'},
 {id:'hengwang', name:'衡王朱由棷', years:'1613–1646', fate:'降清', title:'青州降清 · 寻见杀',
  bio:'宪宗五世孙，衡恭王朱祐楎之后，世守青州。乙酉青州陷，由棷降清，被执北去，明年五月，与弘光帝、潞王等十七人同日遇害于京师——降者卒亦不免。'},
];


/* ============ 四裔人口（明末约数，万人） ============
   用于：列国信息卡、新附治理面板、直辖地人口税 */
const FOREIGN_POP = {
  '后金':80,'建州':80,'辽东':90,
  '朝鲜':1200,'日本':2000,'琉球':15,'台湾':10,'苦夷':3,'苦夷岛':3,
  '俄罗斯沙皇国':700,'喀尔喀蒙古':60,'察哈尔部':80,'土默特部':50,
  '卫拉特蒙古':60,'和硕特汗国':40,'叶尔羌汗国':150,'乌思藏':80,'哈萨克':100,
  '阿富汗':200,'波斯':600,'奥斯曼':2200,'莫卧儿':10000,
  '缅甸':400,'安南':500,'暹罗':300,'满剌加':30,'丹老':20,
  '苏门答腊':200,'爪哇':300,'渤泥':10,'吕宋':80,
};


/* ============ 中后期朝会议题（条件出场，免老三样循环） ============ */
MEMORIALS.push(
  {id:'liaoAfter', from:'兵部·辽东巡抚', title:'辽东善后三策',
   if:S=>!!(S.flags&&S.flags.liaoRetaken),
   text:'辽沈新复，城垣残破，存民十不五六。巡抚上疏：善后之策，或移民实边，或驻重兵镇守，或且休养生息——三者不可兼得，请旨定夺。',
   choices:[
     {t:'移民实边，给牛种垦荒', hint:'国库-20、粮-30；辽东民心渐复', effect:{treasury:-20, grain:-30},
      fn:S=>{ const p=S.provinces&&S.provinces['辽东']; if(p){ p.morale=Math.min(100,(p.morale||50)+8); p.unrest=Math.max(5,(p.unrest||40)-6); } }},
     {t:'驻重兵、修城堡', hint:'国库-25、军心-2；辽东城防+2', effect:{treasury:-25, army:-2},
      fn:S=>{ const p=S.provinces&&S.provinces['辽东']; if(p){ p.fort=Math.min(10,(p.fort||6)+2); } }},
     {t:'休养一年，概不扰民', hint:'民心+3；然残破如故', effect:{people:+3}},
   ]},
  {id:'gentryCrisis', from:'内阁·密揭', title:'缙绅离心之警',
   if:S=>(S.gentry||50)<25,
   text:'江南缙绅抗税不纳，赋册虚应故事，苏松粮长多有弃籍而逃者。内阁密揭：缙绅离心已深，加派厘金皆难征实——不早图之，财赋之源将涸。',
   choices:[
     {t:'下罪己诏，缓刑减派', hint:'皇威-4，士绅+12、文官+3——帝王低头，换一线回旋', effect:{authority:-4, gentry:+12, wenguan:+3}},
     {t:'强征借饷，以济燃眉', hint:'国库+50，士绅-6、民心-5——饮鸩止渴', effect:{treasury:+50, gentry:-6, people:-5}},
     {t:'开海让利，许绅商合股', hint:'国库-15，士绅+8、外夷+2——以海外之利饵之', effect:{treasury:-15, gentry:+8, foreign:+2}},
   ]},
  {id:'saltRef', from:'户部·盐法道', title:'盐政积弊之疏',
   if:S=>(S.year||1627)>=1631,
   text:'两淮盐引壅滞，窝价腾贵，盐课岁亏数十万。奸商挟窝本以困新商，胥吏假盘验以索常例。户部请厘剔盐政。',
   choices:[
     {t:'清盐引、革窝本', hint:'国库+35，士绅-5——动了盐商的窝本，必遭反噬', effect:{treasury:+35, gentry:-5}},
     {t:'改行票盐，招商承运', hint:'国库+20、文官+2——新商乐从，旧窝渐废', effect:{treasury:+20, wenguan:+2}},
     {t:'积重难返，姑且照旧', hint:'省心，盐课照亏', effect:{energy:+1}},
   ]},
  {id:'zongLu', from:'户部·宗人府', title:'宗禄不继之困',
   if:S=>(S.year||1627)>=1633,
   text:'宗室繁衍日众，宗禄岁支已逾田赋之半，山西、河南两省存留尽付宗藩犹不足。贫宗有经年不得禄、鬻妻女者。户部请旨：何以处之？',
   choices:[
     {t:'核减中尉以下宗禄', hint:'国库+35，勋贵-6、内廷-4——天潢侧目', effect:{treasury:+35, xungui:-6, harem:-4}},
     {t:'开禁：许宗室科举营商自业', hint:'国库+12、民心+2、皇威-2——祖制一弛，议论必多', effect:{treasury:+12, people:+2, authority:-2}},
     {t:'宗藩至亲亲，不可轻议', hint:'国库-15，照旧拖欠', effect:{treasury:-15}},
   ]},
  {id:'caozhe', from:'户部·漕运总督', title:'漕粮改折之议',
   if:S=>(S.year||1627)>=1634,
   text:'漕河淤浅，运军逃亡，漕粮漂没岁甚一岁。漕督请：南粮酌改折色，银解京师，就近籴买——省挽运之费，绝漂没之患。然京仓无积粟，缓急何恃？',
   choices:[
     {t:'尽改折色', hint:'国库+25、粮-15、文官-2——省费而仓廪虚', effect:{treasury:+25, grain:-15, wenguan:-2}},
     {t:'酌改三成，余仍本色', hint:'国库+10、粮-4——两存其便', effect:{treasury:+10, grain:-4}},
     {t:'本色照旧，加浚漕河', hint:'国库-15、粮+8——保京仓积粟', effect:{treasury:-15, grain:+8}},
   ]},
  {id:'jinyiXun', from:'锦衣卫·指挥使', title:'缇骑巡贪之请',
   if:S=>(S.intel||0)>=30,
   text:'锦衣卫密报：天下守令，贪墨者十居三四，赈银、税粮、盐课层层过手，到官已轻、到民更轻。指挥使请遣缇骑分道巡查天下，按验赃私。',
   choices:[
     {t:'遣缇骑分道巡查', hint:'厂卫-5、文官-5、皇威+3——墨吏敛迹，清议侧目', effect:{intel:-5, wenguan:-5, authority:+3},
      fn:S=>{ (S.officials||[]).forEach(o=>{ if(!o.dead&&!o.jailed) o.graft=Math.max(0,(o.graft||25)-6); }); }},
     {t:'只察畿辅，勿扰外官', hint:'厂卫-2、文官-2——雷声小，雨点也小', effect:{intel:-2, wenguan:-2},
      fn:S=>{ (S.officials||[]).forEach(o=>{ if(!o.dead&&!o.jailed) o.graft=Math.max(0,(o.graft||25)-3); }); }},
     {t:'水至清则无鱼，寝其议', hint:'省了是非，墨吏弹冠', effect:{energy:+1}},
   ]},
  {id:'mobeiAfter', from:'兵部·宣大总督', title:'漠南市赏之议',
   if:S=>!!(S.flags&&(S.flags.chahar||S.flags.liaoRetaken)),
   text:'漠南诸部新附，遣使求开市赏，以马匹皮张易我布帛铁锅。边臣或言：市赏厚则诸部亲，薄则怨，怨则为虏向导。',
   choices:[
     {t:'增市赏，结诸部之心', hint:'国库-20，藩部+6、外夷+2', effect:{treasury:-20, fanbu:+6, foreign:+2}},
     {t:'遣使宣谕，恩威并施', hint:'精力-3，藩部+3——不费银而费口舌', effect:{energy:-3, fanbu:+3}},
     {t:'闭市罢赏，示以威严', hint:'国库+5，藩部-6——省银而边衅暗长', effect:{treasury:+5, fanbu:-6}},
   ]},
  {id:'junTun', from:'户部·屯田司', title:'清理军屯之疏',
   if:S=>(S.year||1627)>=1630,
   text:'卫所屯田半入豪右之手，军户逃亡，屯粮虚籍。屯田司请通行天下清丈屯地、追还原额——勋贵豪绅皆攒眉。',
   choices:[
     {t:'通行清丈，追田还军', hint:'国库+20、粮+15，勋贵-4、士绅-3', effect:{treasury:+20, grain:+15, xungui:-4, gentry:-3}},
     {t:'贷军户牛种，且屯且抚', hint:'粮-10，军心+2、民心+2', effect:{grain:-10, army:+2, people:+2}},
     {t:'牵涉太广，从长计议', hint:'省事', effect:{energy:+1}},
   ]},
  {id:'paoJu', from:'工部·军器局', title:'火器局扩充之请',
   if:S=>(S.year||1627)>=1632,
   text:'军器局请增炉座工匠，广铸佛郎机、鸟铳，积火药于各边。匠作之费不小，然辽事之利钝，半系火器。',
   choices:[
     {t:'增帑广铸', hint:'国库-30，军心+4——炮利则城坚', effect:{treasury:-30, army:+4}},
     {t:'量入为出，岁铸有常', hint:'国库-10，军心+1', effect:{treasury:-10, army:+1}},
     {t:'帑诎，缓之', hint:'省钱', effect:{energy:+1}},
   ]},
  {id:'haijiao', from:'市舶提举司', title:'海舶增引之请',
   if:S=>(S.seaOpen||1)>=2,
   text:'开海以来，番舶云集，给引之数不敷所用，私舶横行。市舶司请增给船引、严核夹带——引增则课增，核严则商便。',
   choices:[
     {t:'增引二百道', hint:'国库+20、外夷+2，然厂卫耳目-2——私贩亦乘之', effect:{treasury:+20, foreign:+2, intel:-2}},
     {t:'引数不增，严查夹带', hint:'厂卫+2、国库-8——课减而海疆清', effect:{intel:+2, treasury:-8}},
     {t:'照例给引，不增不减', hint:'省事', effect:{energy:+1}},
   ]}
);

/* ============ 中后期剧本事件（崇祯五六年后，填补灭金前后空窗） ============ */
STORY_EVENTS.push(
 {id:'shean', y:1630, q:1, title:'奢安余烬', from:'崇祯三年 · 正月', if:S=>!S.flags.sheAn,
  text:'川贵急报：奢崇明、安邦彦之乱虽挫，余党犹据水西诸箐，时出焚掠，驿道数断。总督朱燮元上疏：剿则山深箐险、劳师糜饷；抚则彼狙诈反复、叛服不常。',
  choices:[
   {t:'檄诸道进剿，犁其巢穴', hint:'国库-30、军队-4', effect:{treasury:-30, army:-4, people:+2}, flags:{sheAn:'jiao'},
    result:{text:'诸军分道入箐，焚其积聚，水西诸部震慑纳款。西南驿道复通，然瘴疠之地，士卒折损亦多。'}},
   {t:'下诏安抚，许其自新', hint:'国库-10、藩部+3', effect:{treasury:-10, fanbu:+3}, flags:{sheAn:'fu'},
    result:{text:'安位遣使谢罪，献马称臣。朱燮元受之，奏请仍其宣慰之职——西南粗安，兵戈暂息。'}},
   {t:'羁縻勿绝，严备勿战', hint:'省心省力，隐患犹存', effect:{}, flags:{sheAn:'mi'},
    result:{text:'但饬边将严备，许其贸易。水西时服时叛，边患虽小而绵——史官曰：羁縻者，力不足之计也。'}},
  ]},
 {id:'jinshang', y:1632, q:4, title:'晋商通虏案', from:'崇祯五年 · 冬', if:S=>!S.flags.jinClosed&&!S.flags.liaoRetaken,
  text:'东厂密奏：张家口八大商帮，以铁器、火药、粮食夹带出口，易建虏之人参东珠——虏之甲仗刍粮，半出晋商之手。范永斗诸家富逾王侯，宣大文武多染其贿。厂卫请旨查抄，外廷则言：边贸一断，宣大先乱。',
  choices:[
   {t:'密令厂卫查抄张家口', hint:'国库+40、厂卫-6、文官-4、士绅-5——断虏资斧，亦动众怒', effect:{treasury:+40, intel:-6, wenguan:-4, gentry:-5}, flags:{jinClosed:true},
    result:{text:'缇骑夜出居庸，封八大商帮之库，籍没赀财巨万。自此铁器火药不出塞——建虏资斧大窘，宣大诸将失色，而言官劾厂卫"扰商病民"的折子也到了。'}},
   {t:'许市而官征其税', hint:'国库+25、藩部+3——饮鸩止渴，虏亦得利', effect:{treasury:+25, fanbu:+3},
    result:{text:'边贸归官，岁课数十万。然驼队夜行如故，铁粮出塞不绝——庙堂得其税，建虏得其械，这笔账，史官自会算。'}},
   {t:'招抚诸商，令输诚报效', hint:'国库+15、士绅+3、厂卫-2——化私为公，须防其反复', effect:{treasury:+15, gentry:+3, intel:-2}, flags:{jinClosed:true, jinShang:true},
    result:{text:'范永斗等输银报效，誓绝通虏，朝廷赐以冠带。张家口榷关重整，边贸归官——商贾感畏，塞上稍靖。'}},
  ]},
 {id:'hongyi', y:1634, q:2, title:'红夷大炮之议', from:'崇祯七年 · 春', if:S=>!S.flags.hongyi,
  text:'汤若望奉旨入京，献西洋火器图谱，言红夷大炮可仿铸——一炮之威，可当千人。徐光启旧党力主之；然言官交章："以夷变夏，非圣人之教。"澳门葡商亦闻风而来，愿献炮匠，索价不菲。',
  choices:[
   {t:'设局仿铸，汤若望董其事', hint:'国库-40，军心+4、外夷+3——炮成之日，辽事可为', effect:{treasury:-40, army:+4, foreign:+3}, flags:{hongyi:'zhu'},
    result:{text:'铸炮局设于宣武门内，汤若望督工，焦勖译书。期年炮成二十门，试于教场，声震数十里——京营将士观之，皆呼万岁。'}},
   {t:'聘其修历，炮事且缓', hint:'国库-15，文官+3、外夷+4——历法正而人心安', effect:{treasury:-15, wenguan:+3, foreign:+4}, flags:{hongyi:'li'},
    result:{text:'《时宪历》开修，中西争胜，验之日食，西法独密。朝士始知泰西之学，非尽奇技淫巧。'}},
   {t:'祖宗有法，夷器不足恃', hint:'省心；外夷-2', effect:{foreign:-2},
    result:{text:'汤若望怏怏而退，图谱束之高阁。后来之人想起这二十门没有铸成的炮，不知要叹多少声气。'}},
  ]},
 {id:'huangzhuang', y:1633, q:3, title:'皇庄清丈之请', from:'崇祯六年 · 秋', if:S=>!S.flags.huangzhuang,
  text:'畿辅皇庄岁入不增，而庄头侵欺日甚——投献之田渐多，民产渐少，畿民怨咨。有司请清丈皇庄，还民旧业；司礼监则言：内廷用度，全仰诸庄。',
  choices:[
   {t:'清丈归民，只留岁供常额', hint:'民心+5、国库+15，内廷-6、勋贵-4', effect:{people:+5, treasury:+15, harem:-6, xungui:-4}, flags:{huangzhuang:true},
    result:{text:'丈出投献隐田万顷，还民者半，入官者半。畿民焚香颂圣；庄头哭于宫门，宫里几日没有好脸色。'}},
   {t:'酌清隐占，余置不问', hint:'国库+8、民心+2、内廷-2——两面过得去', effect:{treasury:+8, people:+2, harem:-2}, flags:{huangzhuang:true},
    result:{text:'丈其太甚者数家，庄头稍敛。畿民谓之"雷声大，雨点小"——聊胜于无而已。'}},
   {t:'内廷用度所关，不许清丈', hint:'内廷+2、民心-2', effect:{harem:+2, people:-2},
    result:{text:'疏入留中。畿辅之民望阙而叹，投献者益无忌惮。'}},
  ]},
 {id:'mobeiCelue', y:1635, q:3, title:'残虏北徙之后', from:'崇祯八年 · 秋', if:S=>!!S.flags.liaoRetaken&&!S.flags.mobeiCelue,
  text:'建虏残部北徙兴安岭外，漠南诸部首鼠两端之心顿息，纷纷遣使入贡。兵部疏请乘胜经略漠北——或言穷寇勿迫，当且休兵养民。',
  choices:[
   {t:'遣使告捷诸部，宣谕恩威', hint:'国库-15，藩部+6、外夷+4', effect:{treasury:-15, fanbu:+6, foreign:+4}, flags:{mobeiCelue:true},
    result:{text:'使者持节出塞，诸部罗拜于帐下，献名马白驼。自此榆关之外，毡帐相望，皆奉正朔——卫霍之功，庶几近之。'}},
   {t:'修屯实边，为久远计', hint:'粮-25、国库-10；民心+2，辽东渐固', effect:{grain:-25, treasury:-10, people:+2}, flags:{mobeiCelue:true},
    fn:S=>{ const p=S.provinces&&S.provinces['辽东']; if(p){ p.morale=Math.min(100,(p.morale||50)+8); p.fort=Math.min(10,(p.fort||6)+1); } },
    result:{text:'徙民实辽，屯堡相望，牛种农具皆官给之。三年之后，塞下麦浪千里——残虏遥望，不敢南向。'}},
   {t:'班师休兵，与民休息', hint:'民心+4、军心+2——善战者无赫赫之功', effect:{people:+4, army:+2}, flags:{mobeiCelue:true},
    result:{text:'诏罢征缮之役，蠲辽左三年之租。海内闻之，咸称圣明。'}},
  ]},
 {id:'haifang', y:1637, q:2, title:'红夷窥海', from:'崇祯十年 · 夏', if:S=>(S.seaOpen||1)>=2&&!S.flags.haifang,
  text:'福建急报：红夷夹板船数艘游弋澎湖，炮利船坚，水师莫敢撄其锋——或言彼志在通商，或言其窥伺海疆。沿海将吏请旨进止。',
  choices:[
   {t:'筑台置炮，固我门户', hint:'国库-35，外夷+2、厂卫+2——有备无患', effect:{treasury:-35, foreign:+2, intel:+2}, flags:{haifang:'gu'},
    result:{text:'澎湖、南澳增筑炮台，红衣炮列置如林。红夷望见，遂引而去——海疆之气，为之一壮。'}},
   {t:'敕水师出海巡缉', hint:'军心-2，外夷+4——扬威海表', effect:{army:-2, foreign:+4}, flags:{haifang:'xun'},
    result:{text:'舟师扬帆出巡，旌旗蔽海。红夷敛迹，番商闻之愈集——市舶之课，岁岁有增。'}},
   {t:'许其互市，不必张皇', hint:'国库+25，厂卫-2——利其贸迁，防其坐大', effect:{treasury:+25, intel:-2}, flags:{haifang:'shi'},
    result:{text:'红夷输税互市，番货辐辏。然其船炮之利，海防之疏，识者以为隐忧。'}},
  ]}
);

/* ---- 灭金之后：社稷并未无事，塞上、东藩、辽海各有下文 ---- */
STORY_EVENTS.push(
 {id:'mobeiChaogong', y:1637, q:4, title:'漠北来朝', from:'崇祯十年 · 冬', if:S=>!!S.flags.liaoRetaken,
  text:'辽左既复，威棱远播——喀尔喀、卫拉特诸部遣使入贡名马白驼，叩关请封。礼部议：封赏厚则库帑伤，薄则远人轻。',
  choices:[
   {t:'厚赏来使，册其酋首', hint:'国库-20，藩部+6、外夷+3', effect:{treasury:-20, fanbu:+6, foreign:+3},
    result:{text:'册使持节出塞，诸部酋长罗拜受印。自此玉门之外，穹庐毡帐皆奉正朔——汉唐盛轨，复见于今。'}},
   {t:'常例回赐，不卑不亢', hint:'国库-8，藩部+3', effect:{treasury:-8, fanbu:+3},
    result:{text:'回赐如常例，使者满意而归。塞上烽燧不举，边民始知有太平之乐。'}},
   {t:'却其贡，示以无欲', hint:'省银，藩部-2', effect:{fanbu:-2},
    result:{text:'贡使怏怏出关。边臣私议：陛下此举清则清矣，远人之心，恐未必贴然。'}},
  ]},
 {id:'chaoxianShien', y:1638, q:1, title:'朝鲜谢恩', from:'崇祯十一年 · 春', if:S=>!!S.flags.koreaFreed,
  text:'朝鲜国王遣陪臣赍表谢恩，贡方物，兼请开中江互市。陪臣言：国中士民，家家为陛下立生祠——「再造之恩，没齿不忘」。',
  choices:[
   {t:'准开中江互市', hint:'国库每岁有进，外夷+3、藩部+2', effect:{foreign:+3, fanbu:+2, treasury:+15},
    result:{text:'中江市开，义州商旅辐辏，人参、貂皮源源而入。东藩自此兵精粮足，足为我东北屏翰。'}},
   {t:'温旨褒奖，市事徐议', hint:'外夷+4，不费一钱', effect:{foreign:+4},
    result:{text:'诏书褒其忠悃，陪臣涕泣受诏而去。鸭绿江头，朝鲜人望阙焚香。'}},
  ]},
 {id:'liaohaiTrade', y:1639, q:2, title:'辽海榷场之请', from:'崇祯十二年 · 夏', if:S=>!!S.flags.liaoRetaken&&(S.seaOpen||1)>=2,
  text:'辽东巡抚疏请：于盖州、复州设榷场，与漠南诸部、东国商舶互市——以战马、皮张、东珠易我布帛、铁器、茶叶。户部以为利，科道以为启衅。',
  choices:[
   {t:'设场榷易，官督其税', hint:'国库+30、藩部+3，厂卫-2——利大而须防走私', effect:{treasury:+30, fanbu:+3, intel:-2},
    result:{text:'盖州榷场一开，马市如云。岁课数万，战马入营者日以百计——塞下之物，尽为我用。'}},
   {t:'先设一场试行', hint:'国库+12、藩部+1——稳妥', effect:{treasury:+12, fanbu:+1},
    result:{text:'盖州一场先开，商民两便。行之有效，再推他处未迟。'}},
   {t:'边方初定，毋启争端', hint:'省心，藩部-1', effect:{fanbu:-1},
    result:{text:'疏入留中。塞上商贾望关而叹，私市暗行，税课反归奸民。'}},
  ]}
);

/* ---------- 殿试贡士名录（崇祯朝六科+恩科，据题名碑录、巍科姓氏录等） ---------- */
/* n:姓名 ab:才具 f:派系 t:对策考语（贤否藏于皮里） l:忠 g:贪（缺省由才具推出） */
const KEJU_ROSTER = {
 1628:[
  {n:'刘若宰',ab:82,f:'中立',t:'字画遒劲，对策平实'},
  {n:'何瑞征',ab:74,f:'中立',t:'文气清稳，持论无甚锋芒'},
  {n:'管绍宁',ab:80,f:'东林',t:'风骨嶔崎，语多愤切'},
  {n:'曹勋',ab:76,f:'中立',t:'会元之才，条对详赡'},
  {n:'史可法',ab:88,f:'东林',t:'肝胆激烈，字字见血'},
  {n:'金声',ab:84,f:'东林',t:'理学醇正，志在经世'},
  {n:'徐汧',ab:79,f:'东林',t:'清介自守，论事剀切'},
  {n:'张采',ab:76,f:'东林',t:'复社眉目，文名籍甚'},
  {n:'吕大器',ab:77,f:'中立',t:'倜傥有为略，而性刚愎'},
  {n:'黄景昉',ab:75,f:'中立',t:'博洽多闻，文采斐焉'},
 ],
 1631:[
  {n:'陈于泰',ab:80,f:'中立',t:'雅饬有度，馆阁之材'},
  {n:'吴伟业',ab:86,f:'东林',t:'诗才盖世，骈俪惊人'},
  {n:'夏曰瑚',ab:72,f:'中立',t:'平正文雅，不失尺度'},
  {n:'张溥',ab:83,f:'东林',t:'领袖复社，一篇出而天下传抄'},
  {n:'杨廷麟',ab:82,f:'东林',t:'激昂论兵，有肝胆气'},
  {n:'熊汝霖',ab:81,f:'东林',t:'锋锐敢言，不顾忌讳'},
  {n:'姜埰',ab:79,f:'东林',t:'直声动朝野，然讦直太过'},
  {n:'马世奇',ab:83,f:'东林',t:'沉静有识，议论深远'},
  {n:'吴昌时',ab:74,f:'东林',t:'才敏善谋，交游太广',g:45},
  {n:'张缙彦',ab:66,f:'中立',t:'工于揣摩，闻风而转',g:42},
 ],
 1634:[
  {n:'刘理顺',ab:81,f:'中立',t:'条对详明，体察民隐'},
  {n:'吴国华',ab:76,f:'中立',t:'论述明白晓畅，经筵之器'},
  {n:'杨昌祚',ab:74,f:'中立',t:'温文有度，不失馆阁体'},
  {n:'李青',ab:77,f:'中立',t:'会元手笔，博雅可诵'},
  {n:'李焻',ab:75,f:'中立',t:'传胪之才，持论端正'},
  {n:'龚鼎孳',ab:78,f:'中立',t:'才藻艳发，而素行多疵',g:38},
  {n:'苏琼',ab:66,f:'中立',t:'朴讷少文，然有吏干'},
  {n:'陈组绶',ab:74,f:'中立',t:'熟于舆地，言有实用'},
  {n:'王孙蕙',ab:62,f:'中立',t:'奏对捷给，风骨未睹',g:40},
  {n:'光时亨',ab:60,f:'中立',t:'利口喋喋，策多浮语',g:42},
 ],
 1637:[
  {n:'刘同升',ab:81,f:'东林',t:'忠孝节义，发于文章'},
  {n:'陈之遴',ab:75,f:'中立',t:'清才敏给，而器识未宏',g:30},
  {n:'赵士春',ab:78,f:'东林',t:'名门之后，议论有气节'},
  {n:'吴贞启',ab:76,f:'中立',t:'会元之才，文律精严'},
  {n:'高世泰',ab:77,f:'东林',t:'东林遗绪，学有渊源'},
  {n:'钱肃乐',ab:80,f:'东林',t:'沉毅有大志，非止章句儒'},
  {n:'堵胤锡',ab:79,f:'中立',t:'伉直负气，临事敢任'},
  {n:'陈子龙',ab:85,f:'东林',t:'几社宗匠，经世之文光照一卷'},
  {n:'夏允彝',ab:83,f:'东林',t:'博闻强识，论事切中时弊'},
  {n:'孙嘉绩',ab:76,f:'东林',t:'清白吏子孙，勤朴可任'},
 ],
 1640:[
  {n:'魏藻德',ab:55,f:'中立',t:'文辞华赡，奏对便佞',g:40,l:35},
  {n:'葛世振',ab:74,f:'中立',t:'冲雅自持，不染时俗'},
  {n:'高尔俨',ab:73,f:'中立',t:'文气醇正，而少风棱'},
  {n:'杨琼芳',ab:75,f:'中立',t:'会元之选，才学赡裕'},
  {n:'方以智',ab:85,f:'东林',t:'博极群书，兼通物理——奇才也'},
  {n:'吴甘来',ab:82,f:'中立',t:'沉着论事，有死事之志'},
  {n:'汪伟',ab:80,f:'东林',t:'忧国之言，读之恻然'},
  {n:'金堡',ab:73,f:'东林',t:'笔锋犀利，而褊急好争'},
  {n:'赵进美',ab:76,f:'中立',t:'诗名籍甚，清贵之材'},
  {n:'姜垓',ab:74,f:'东林',t:'敢言有直声，然稍近名'},
 ],
 1643:[
  {n:'杨廷鉴',ab:80,f:'中立',t:'醇雅持重，状元之相'},
  {n:'宋之绳',ab:75,f:'中立',t:'清丽可诵，而略欠筋骨'},
  {n:'陈名夏',ab:77,f:'东林',t:'才识明敏，而锐于进取',g:35,l:45},
  {n:'谭贞良',ab:74,f:'东林',t:'伉直不阿，论事有本末'},
  {n:'黄淳耀',ab:84,f:'东林',t:'理学纯笃，光芒内敛——真儒也'},
  {n:'吴贞毓',ab:79,f:'中立',t:'端方练达，可寄大事'},
  {n:'张家玉',ab:82,f:'东林',t:'英气勃发，兼资文武'},
  {n:'魏学濂',ab:78,f:'东林',t:'忠孝之门，诗文哀厉'},
  {n:'温璜',ab:76,f:'中立',t:'清苦自励，有古廉吏风'},
  {n:'史可程',ab:70,f:'东林',t:'名臣之弟，而才稍不逮',g:30,l:40},
 ],
};
/* 中兴之后恩科：草野遗贤，怀抱利器而不遇者 */
const KEJU_YIXIAN = [
 {n:'黄宗羲',ab:88,f:'东林',t:'梨洲之学，经史皆通——王佐才',b:1610},
 {n:'顾炎武',ab:87,f:'中立',t:'行己有耻，博学于文',b:1613},
 {n:'王夫之',ab:86,f:'中立',t:'衡阳之儒，六经责我开生面',b:1619},
 {n:'冒襄',ab:74,f:'东林',t:'如皋名士，文采风流，而短于吏事',b:1611},
 {n:'侯方域',ab:75,f:'东林',t:'雪苑文豪，策论纵横，然少年轻锐',b:1618},
 {n:'归庄',ab:76,f:'东林',t:'狂狷之士，奇气不可一世',b:1613},
 {n:'陈贞慧',ab:73,f:'东林',t:'复社公子，清望素著',b:1604},
 {n:'吴应箕',ab:74,f:'东林',t:'楼山先生，风节凛然',b:1594},
 {n:'顾杲',ab:72,f:'东林',t:'东林眉目之后，伉直有祖风',b:1607},
 {n:'万寿祺',ab:73,f:'中立',t:'书画入神，然无意仕进',b:1603},
 {n:'袁可立',ab:84,f:'中立',t:'节钺登莱，制敌海外——文武兼资，为权珰所挤，罢官归里',l:78,b:1562},
 {n:'杨鹤',ab:76,f:'中立',t:'老成谋国，力主招抚——时在议罪遣戍，实有经济之才',l:70,b:1570},
];
/* 史实卒年：名臣各有大限——其人在朝而活过此岁，则依史而殁（新正结算，书志如仪）
   v243 A4：补史载生年 b——其人生年无档者，依 b 钉其春秋；年齿与史相左之同名新秀，史限不施（_histDeathOf 之闸） */
const HIST_DEATH = [
 {n:'徐光启',y:1633,b:1562,c:'病故',note:'卒于位——农政历算，身后无人继之'},
 {n:'袁可立',y:1633,b:1562,c:'病故',note:'归里病卒——登莱旧部闻之，无不堕泪'},
 {n:'杨鹤',y:1635,b:1570,c:'病故',note:'戍所病卒——招抚之议，至其殁而益裂'},
 {n:'毕自严',y:1638,b:1569,c:'病故',note:'卒于里第——掌计八年，清慎如一日'},
 {n:'孙承宗',y:1638,b:1563,c:'殉国',foe:'qing',note:'高阳城破，阖门殉国'},
 {n:'卢象升',y:1639,b:1600,c:'殉国',foe:'qing',note:'巨鹿贾庄，力竭阵亡——天下闻而惜之'},
 {n:'杨嗣昌',y:1641,b:1588,c:'病故',note:'忧惧呕血，卒于军前'},
 {n:'傅宗龙',y:1641,b:1585,c:'殉国',foe:'kou',note:'项城兵败，骂贼而死'},
 {n:'汪乔年',y:1642,b:1592,c:'殉国',foe:'kou',note:'襄城陷，死之'},
 {n:'孙传庭',y:1643,b:1593,c:'殉国',foe:'kou',note:'潼关败殁——传庭死，而明亡矣'},
 {n:'倪元璐',y:1644,b:1593,c:'殉国',foe:'qing',note:'京师陷，自经殉国'},
 {n:'范景文',y:1644,b:1587,c:'殉国',foe:'qing',note:'京师陷，赴井死'},
 {n:'朱大典',y:1646,b:1581,c:'殉国',foe:'qing',note:'金华城破，举火自焚火药局，阖门同殉'},
 /* v191 新增名臣大限 */
 {n:'赵率教',y:1629,b:1569,c:'殉国',foe:'qing',note:'驰援遵化，遇伏城下，中流矢阵亡——五千骑尽殁'},
 {n:'曹变蛟',y:1642,b:1609,c:'殉国',foe:'qing',note:'松山城陷，与洪承畴同执，不屈死之'},
 {n:'周遇吉',y:1644,b:1600,c:'殉国',foe:'kou',note:'宁武关力竭，阖门自焚——贼过保定，遂无复敢战者'},
 {n:'魏藻德',y:1644,b:1605,c:'暴亡',note:'京师陷，降贼，为刘宗敏拷掠夹脑而死'},
 {n:'李建泰',y:1649,b:1596,c:'伏诛',note:'两事二姓，终以通叛见诛——士林不齿'},
 {n:'黄得功',y:1645,b:1594,c:'殉国',foe:'qing',note:'荻港兵败，拔箭刺喉而死'},
 {n:'刘泽清',y:1648,b:1603,c:'伏诛',note:'降清复通叛谋，事发见诛'},
 {n:'高杰',y:1645,b:1600,c:'暴亡',note:'睢州之会，醉中为许定国所杀'},
 {n:'何腾蛟',y:1649,b:1592,c:'殉国',foe:'qing',note:'湘潭被执，绝食七日而死'},
 {n:'堵胤锡',y:1649,b:1601,c:'病故',note:'呕血卒于浔州军次——忠贞营失其主'},
 {n:'瞿式耜',y:1650,b:1590,c:'殉国',foe:'qing',note:'桂林破，端坐就义——与张同敞同葬'},
 {n:'张国维',y:1646,b:1595,c:'殉国',foe:'qing',note:'绍兴破，衣冠赴水死'},
 {n:'万元吉',y:1646,b:1603,c:'殉国',foe:'qing',note:'赣州城破，赴水死'},
 {n:'陈子壮',y:1647,b:1596,c:'殉国',foe:'qing',note:'广东起兵败绩，被执，锯刑而死——阖门同殉'},
];
/* 武举：辛未首开武殿试，其后四方骁勇赴试 */
const KEJU_WU_FIRST = [
 {n:'王来聘',ab:84,t:'能运百斤大刀，盘舞如飞——武状元之气也'},
 {n:'翁英',ab:75,t:'弓马娴熟，谋略亦通'},
 {n:'张载赓',ab:73,t:'膂力绝人，临阵敢先登'},
];
const KEJU_WU_YIZHU = {n:'徐彦琦',ab:79,t:'刀马俱精，以细故见黜——考官几失此人'};
const KEJU_WU_POOL = [
 {n:'虎大威',ab:78,t:'塞上健儿，骑射精绝'},
 {n:'猛如虎',ab:76,t:'人如其名，敢战无前'},
 {n:'白广恩',ab:73,t:'老于行伍，沉毅有谋'},
 {n:'贺人龙',ab:74,t:'骁勇善战，而骄蹇难制',g:38},
 {n:'唐通',ab:71,t:'素称敢战，而轻于去就',l:40},
 {n:'马科',ab:72,t:'久历戎行，朴实可用'},
 {n:'祖宽',ab:73,t:'辽东旧将，敢战有胆'},
 {n:'左光先',ab:70,t:'将门之子，弓马世家'},
 {n:'杨国柱',ab:72,t:'宣大健将，忠勇素著'},
 {n:'王朴',ab:68,t:'大同将家，而寡廉好货',g:35},
 {n:'赵率教',ab:77,t:'辽东宿将，胆略兼人——己巳勤王，战殁遵化'},
 {n:'侯世禄',ab:70,t:'榆林将家，敢战有威'},
 {n:'何可纲',ab:74,t:'宁远旧部，忠贞不贰'},
 {n:'邓玘',ab:72,t:'川中猛将，剿贼屡捷，然驭下少恩',g:30},
 {n:'艾万年',ab:71,t:'米脂健将，敢战轻生'},
 {n:'汤九州',ab:70,t:'嵩县骁将，逐贼中原'},
 {n:'孙应元',ab:73,t:'京营良将，纪律严明'},
 {n:'马祥麟',ab:75,t:'石柱帅裔，白杆家风——忠勇有母氏之烈'},
 /* v207④ 武举池扩容：辽将、降将、反复之辈皆有注脚——低忠者，用是利器防是炸弹 */
 {n:'刘肇基',ab:76,t:'辽东骁将，敢战有声——后殉扬州',l:78},
 {n:'马世龙',ab:74,t:'宁夏宿将，孙承宗之爱将也——柳河之败，郁郁而终'},
 {n:'吴三桂',ab:78,t:'辽将世家，吴襄之子——骁勇善战，而城府极深',g:42,l:35},
 {n:'陈洪范',ab:62,t:'江北镇将，庸懦自保——马阮之党',g:45,l:32},
 {n:'刘良佐',ab:66,t:'号「花马刘」，剽掠有方而纪律无存',g:48,l:30},
 {n:'祖泽溥',ab:68,t:'祖氏子弟，辽西将门——兄事大寿，门户根深'},
 {n:'张应昌',ab:67,t:'剿贼宿将，久战秦豫——老于行阵而少谋略'},
 {n:'徐勇',ab:65,t:'辽左降将出身，骁悍敢前——然其心难测',g:40,l:30},
 {n:'金声桓',ab:72,t:'左营旧将，骁果善战——性反复，记功亦记怨',g:38,l:26},
 {n:'李成栋',ab:73,t:'高杰旧部，转战有功——勇而多欲，恩怨分明',g:44,l:25},
 {n:'姜瓖',ab:71,t:'大同将家，世镇云中——性猜忍，可共患难难共富贵',g:36,l:28},
 {n:'周遇吉',ab:80,t:'宁武关之虎——忠勇绝伦，死则阖门同殉',l:88},
 {n:'黄得功',ab:79,t:'号黄闯子，忠勇粗豪——四镇中独可任者',l:82},
];


/* ============ 奏凯颂词（warFinal 按战役 id 取用；_default 兜底） ============ */
const WAR_EULOGY = {
  liao:'辽左重光，沈水汤汤。奴酋窃据三世，屠我辽人百万，裂我疆土，窥我神器——此仇不共戴天！陛下宵衣旰食，亲决戎机，指麾之间，十万貔貅连下广宁、锦州，摧锋于松山，席卷乎辽阳，沈阳一鼓而登。萨尔浒之耻，今日得雪；辽人孑遗，复见汉家日月。然虏酋收合余烬，北遁建州老营——除恶务尽，犁庭之役，庙算已具。宜刻于太学之碑，诏示万世：辽土一寸，皆高皇帝之旧疆，终当尽复！此皆陛下庙算独运、将士用命，岂侥幸哉。',
  jianzhou:'犁庭扫穴，赫图阿拉火起。建州者，奴酋兴王之窟也——三世为患，屠辽左，窥关门，天下之忧，孰大于此！陛下断自宸衷，王师出抚顺，捣其老营，焚其积聚，墟其城寨，俘其种落：三十年辽患，一朝而绝。昔宪宗犁庭，史有遗憾；今陛下竟其全功，威棱憺乎殊俗。自今白山黑水之间，惟闻大明号令。宜刻石纪功，诏示万世——犯强明者，虽远必诛！',
  beifa:'十七年国耻，一朝而雪。逆奴入踞京师，毁我宗庙，僭我名号——天下臣民，切齿腐心久矣。陛下亲秉旄钺，六师北指，一战复燕京，再战逐残虏于榆关之外，犁其伪庭，俘其眷属，奴种之裔，存者什不一二。告祭孝陵之日，风雨如晦，若高皇帝之灵临之。宜刻于太学之碑，诏示万世——犯强明者，虽远必诛！陛下神武，皆亲决之功也。',
  nihon:'博多受降，倭都下幡。蕞尔岛夷，狼子野心——嘉靖之世纵寇虐我东南，万历之年举国犯我东藩，屠釜山、躏晋州，血债累累，罄竹难书。陛下亲授方略，楼船横海，旌旗所指，倭城同日举火；幕府君臣肉袒牵羊，伏地请死。陛下震怒未已：犁其巢穴，墟其社庙，族其凶顽枭獍之种，徙其余户为屯田之奴——倭患千年，永绝于陛下之手！昔元祖十万之师败于飓风；今陛下一麾而三岛屈膝，铸倭剑为犁，收长崎之银充帑。铭诸钟鼎，刻于太学：东海自此无惊波，陛下威灵，照临万世。',
  chahar:'漠南既定，强藩屈膝。自土木以来，胡骑岁岁叩边，九边膏血，尽于刍饷。陛下用间出奇，抚其离散，击其疲敝——察哈尔举国奉表，献传国之玺，牵马万匹，顿首辕门。不折一矢而收漠南，断建虏之臂，复开平、兴和之旧。刻碑榆林塞上：日月所照，莫非明臣。此陛下庙算之功，垂之无穷。',
  khalkhaw:'大漠扬威，诸部远徙。斡难河畔，狼居胥之故山也——汉家骠骑封禅之地，千六百年后，复闻王师之鼓角。陛下馈饷不继而不改其志，诸将裹粮蹑冰，追北千里，牛羊辎重委弃蔽野。诸汗奉表称藩，岁贡驼马。刻碑于漠北之原：明兵所至，即为华封。',
  'punish_土默特部':'归化城下，诸部献马输诚。板升之烟复暖，边墙内外，胡汉互市如织——陛下恩威并施，不血一刃而塞垣安堵。刻石大青山下：明之威德，及于毡庐。',
  'punish_卫拉特蒙古':'天山北路，毡帐震栗。卫拉特诸部远徙千里，犹闻王师之名而胆落，遣使献驼马、奉表称藩。陛下之威，被于金山之西——刻碑阿尔泰：明兵所至，即为华封。',
  yeerqiangw:'玉关之外，再指汉家旌旗。自哈密而西三千里，流沙绝漠，人迹所稀——陛下不惜转输之费，必复都护之旧。大军所至，城郭诸国壶浆载道，叶尔羌之汗奉表称臣，绢马之贡复通于阗。断匈奴右臂，古之良策；陛下成之于一朝。宜记功于敦煌之壁，与班定远同垂竹帛。',
  'punish_哈萨克':'天山以北，雪岭之外，王师旌旆所及，毡帐震栗。哈萨克诸部献马输诚，天马西来，复见渥洼之歌。陛下声教，讫于大宛故地。',
  'punish_乌思藏':'佛土入化，雪山垂拱。王师入藏，秋毫无犯，僧俗老幼夹道燃香。设僧官卫所，茶马如故——自达摩以来佛法所被之地，今奉大明正朔。陛下之德，与须弥同高。',
  'punish_和硕特汗国':'青海既平，湟中归治。环海诸部献良马、输青稞，青海湖神之侧，复树大明之帜。自此湟水流域，烽燧不举。',
  annamw:'升龙受降，南徼肃清。安南恃其瘴疠险阻，久旷职贡，郑主专国，视天朝如无物。陛下遣一旅之师，下谅山如拉朽——昔成祖郡县其地，宣德弃之，论者惜焉；今陛下复之，交趾之风重归华夏。南金、翠羽、沉香之贡，岁至阙下。',
  miandianw:'阿瓦城下，缅人纳质。麓川之祸，自正统以来三叛三讨，劳中国者百年；陛下一举而复三宣六慰，滇西边患遂弭。缅人自此知：天朝之不可狎也。',
  'punish_暹罗':'湄南受盟，贡舶候风。暹罗番王稽首军门，献驯象、明珠，岁岁候风入贡——远人畏威怀德，南海自此倾心。',
  'punish_琉球':'那霸既下，首里献图。琉球虽迫于倭，事明之心至死不改——陛下兵至而不加诛，受其冠带，还其社稷，但正藩臣之礼。守礼之邦，自此益坚向化之心。',
  'punish_丹老':'丹那沙林之外，鲸波万里。诸屿番目望风下帆，献玳瑁、龙涎——市舶之利，岁入不赀。',
  'punish_苏门答腊':'苏门答腊诸港奉约，胡椒、金砂之货辐辏月港。番舶千帆，皆悬大明之旗——陛下之威，被于南洋。',
  'punish_爪哇':'爪哇红夷之垒既拔，番王奉表。市舶提举驻其港，沉香、犀象岁至——南海之利，尽入版图。',
  'punish_吕宋':'吕宋番银之路重开。佛郎机敛手，华商复安其业——吕宋之银，岁岁渡海，充太仓之积。陛下柔远之能，见于海外。',
  'punish_波斯':'绝域远征，天马汗血。萨法维火器之精名闻西海，王师涉流沙、度葱岭，一战而挫其锋。波斯王遣使献狮子、火珠、织金之毯——汉唐之盛，复见于今。',
  'punish_莫卧儿':'身毒之富，甲于西海。其主战象蔽野，王师以神机制之，一战而定。献明珠大如鸡卵，金刚之钻耀目——陛下之威，被于五印度。',
  'punish_阿富汗':'兴都库什之雪，难沮王师。阿富汗诸山城献蓝宝石、名马，奉表称臣——葱岭之西，咸知有大明天子。',
  'punish_俄罗斯沙皇国':'绝漠之北，罗刹筑堡窥边。王师裹粮绝域，焚其木城，罗刹之汗遣使谢罪，献白狐、玄貂之裘——北海之外，亦知有大明天子。',
  korea:'东藩再造，义州复宁。倭虏躏其八年之墟，陛下提师东援，复其宗社——朝鲜君臣北向而哭：父母之邦，再造之恩，世世子孙不敢忘也。东藩既固，辽海之屏益坚。',
  'punish_朝鲜':'鸭绿之师，朝鲜奉表。然朝鲜世忠之藩也——陛下兵威所加，旋抚而宥之，复其社稷，但申藩礼。恩威并著，东人感泣。',
  kuye:'极东之岛，化外之民，今奉貂皮、海东青来朝——陛下声教，讫于东海之极。刻石岛上：日月所照，霜露所均，凡有生者，莫不臣服。',
  _default:'捷旗入都，九门张彩。礼臣顿首：陛下睿谟独运，宵衣旰食，指麾而定绝域——自成祖五征漠北以来，未有斯盛！宜刻于太学之碑，诏示万世。',
};


/* ============ v80：年景 · 天象灾异 · 皇店 · 储君 · 残部 ============ */

/* ---- 年景：崇祯元年北方亢旱（史实，众局同一）；次年起逐年秋后重掷。
   丰凶皆有用，无绝对好签——刷开局者徒然。 ---- */
const YEAR_OMENS = {
  han:   {name:'亢旱', text:'北方亢旱，赤地数百里——元年光景，与史册所载一般无二。'},
  feng:  {name:'岁丰', text:'风雨以时，南北俱稔，仓廪渐实。然粮贱伤农，豪右乘贱收田，隐忧亦在其中。'},
  ping:  {name:'平年', text:'年成中平，无大丰亦无大祲——朝廷尚可从容布画。'},
  xiong: {name:'岁凶', text:'春秋两歉，粮价腾踊。然流民无所食则投军，营中反得精壮；赈之得法，亦可收民心。'},
  daxiong:{name:'大凶', text:'赤旱经岁，人相食。古之圣王遇此，惟减膳、撤乐、下诏罪己耳。'},
};

/* ---- 天象灾异（季报实数，落到行省） ---- */
const HEAVEN_BAD = [
 {id:'huanghe', provs:['河南','山东'], t:'黄河决口，洪流漫于开封、归德之间，田庐漂没无算。',
  fx:S=>{ let s=''; ['河南','山东'].forEach(n=>{ const p=S.provinces&&S.provinces[n]; if(p){ p.unrest=Math.min(95,(p.unrest||30)+10); } });
    const hn=S.provinces&&S.provinces['河南']; if(hn){ hn.disaster='水灾'; hn.disasterLv='严重'; }
    S.grain=Math.max(0,S.grain-15); S.people=Math.max(0,S.people-3);
    return '河南、山东灾氛大起，漕粮−15；豫省紫签已悬，宜急赈。'; }},
 {id:'dizhen', provs:['山西'], t:'山西地震，太原、平阳城垣多圮，压死者众，夜不收警。',
  fx:S=>{ const p=S.provinces&&S.provinces['山西']; if(p){ p.unrest=Math.min(95,(p.unrest||30)+8); p.fort=Math.max(1,(p.fort||4)-1); p.disaster='震灾'; p.disasterLv='严重'; }
    S.people=Math.max(0,S.people-2);
    return '山西城防−1、灾氛+8，紫签已悬。'; }},
 {id:'liaohe', t:'辽河冰汛大溢，海盖一带田庐浸没，辽民扶老携幼避于城垣。',
  cond:S=>{ const p=S.provinces&&S.provinces['辽东']; return !!(p && !p.lostTo && !p._dominion && S.flags && S.flags.liaoRetaken); },
  fx:S=>{ const p=S.provinces&&S.provinces['辽东']; if(p){ p.unrest=Math.min(95,(p.unrest||30)+9); p.disaster='水灾'; p.disasterLv='较轻'; }
    S.grain=Math.max(0,S.grain-6);
    return '辽东灾氛+9、漕粮−6，辽地紫签已悬——新复之疆，尤宜急赈以收人心。'; }},
 {id:'liaoxue', t:'辽左腊月大雪，深丈余，屯堡炊烟几绝，辽民冻馁。',
  cond:S=>{ const p=S.provinces&&S.provinces['辽东']; return !!(p && !p.lostTo && !p._dominion && S.flags && S.flags.liaoRetaken && S.quarter===4); },
  fx:S=>{ const p=S.provinces&&S.provinces['辽东']; if(p){ p.unrest=Math.min(95,(p.unrest||30)+6); p.disaster='雪灾'; p.disasterLv='较轻'; }
    S.grain=Math.max(0,S.grain-4);
    return '辽东灾氛+6、漕粮−4——苦寒之地，赈一袭寒衣，胜江南十石粮。'; }},
 {id:'jianghan', provs:['湖广'], t:'江汉大水，沔阳、荆州田禾尽淹，湖广粮船不及下江。',
  fx:S=>{ const p=S.provinces&&S.provinces['湖广']; if(p){ p.unrest=Math.min(95,(p.unrest||30)+7); p.disaster='水灾'; p.disasterLv='较轻'; }
    S.grain=Math.max(0,S.grain-10);
    return '湖广灾氛+7、漕粮−10——湖广熟则天下足，此灾不可轻视。'; }},
 {id:'daxue', provs:['山西'], t:'九边大雪，塞外苦寒，牛羊多死，边军冻馁，墩台烽堠几废。',
  fx:S=>{ const p=S.provinces&&S.provinces['山西']; if(p) p.unrest=Math.min(95,(p.unrest||30)+5);
    S.grain=Math.max(0,S.grain-10); S.army=Math.max(0,(S.army||50)-3);
    return '漕粮−10、军心−3——边镇嗷嗷，望饷益急。'; }},
 {id:'yunhe', provs:['山东'], t:'漕河淤浅，粮艘胶于浅滩，南北阻滞，京仓进数日绌。',
  fx:S=>{ const p=S.provinces&&S.provinces['山东']; if(p) p.unrest=Math.min(95,(p.unrest||30)+4);
    S.grain=Math.max(0,S.grain-8); S.treasury=Math.max(-200,S.treasury-8);
    return '漕粮−8、库银−8——浚河之费，怕是省不得了。'; }},
 {id:'zhangyi', provs:['广东','广西'], t:'岭南瘴疫大作，行旅断绝，有司请缓征以苏民困。',
  fx:S=>{ ['广东','广西'].forEach(n=>{ const p=S.provinces&&S.provinces[n]; if(p){ p.morale=Math.max(5,(p.morale||50)-6); p.unrest=Math.min(95,(p.unrest||30)+5); } });
    return '两广灾氛+5、民心受挫。'; }},
 {id:'liumin', provs:['南直隶'], t:'江北流民扶老携幼渡江就食，沿江州县安置不暇，市井骚动。',
  fx:S=>{ const p=S.provinces&&S.provinces['南直隶']; if(p) p.unrest=Math.min(95,(p.unrest||30)+6);
    S.grain=Math.max(0,S.grain-6); S.people=Math.max(0,S.people-2);
    return '南直隶灾氛+6、漕粮−6——流民不抚，则为盗渊薮。'; }},
];
/* 区域大灾（v161 灾异成片）：灾荒动以千里，非一府一县之事——旱蝗饥疫皆连片而起。
   fx 自行跳过失土/藩属/沦陷之省；center 省挂紫签（disaster），宜急赈。 */
const HEAVEN_REGIONAL = [
 {id:'huabei_han', provs:['京师(北直隶)','山西','山东','河南'],
  t:'华北亢旱，赤地千里——自畿辅至豫中，经年不雨，井泉皆竭，禾稼尽槁，民采树皮草根为食。',
  fx:S=>{ const hit=_regionalHit(S,['京师(北直隶)','山西','山东','河南'],8);
    const hn=S.provinces&&S.provinces['河南']; if(hn&&hit.indexOf('河南')>=0){ hn.disaster='旱灾'; hn.disasterLv='严重'; }
    S.grain=Math.max(0,S.grain-12); S.people=Math.max(0,S.people-2);
    return (hit.length?hit.join('、')+'灾氛并起':'')+'，漕粮−12、民心−2——大旱之岁，征敛宜缓，赈济宜急。'; }},
 {id:'shanjin_ji', provs:['陕西','山西'],
  t:'陕晋大饥，斗米千钱——延安、榆林尤甚，饥民聚而为盗，驿卒裁汰者亦挺而走险。流寇之源，盖出于此。',
  fx:S=>{ const hit=_regionalHit(S,['陕西','山西'],10);
    hit.forEach(n=>{ const p=S.provinces[n]; if(p&&p.popN) p.popN=Math.max(5,+(p.popN*0.98).toFixed(1)); });
    const sx=S.provinces&&S.provinces['陕西']; if(sx&&hit.indexOf('陕西')>=0){ sx.disaster='饥馑'; sx.disasterLv='严重'; }
    S.grain=Math.max(0,S.grain-8); S.people=Math.max(0,S.people-3);
    return (hit.length?hit.join('、')+'饥馑连片，户口流散':'')+'，漕粮−8、民心−3——民为盗，非乐为也，饥寒驱之耳。'; }},
 {id:'jianghuai_hong', provs:['南直隶','浙江','江西','湖广'],
  t:'江淮洪波，三江并溢——自荆襄至苏松，圩田尽溃，舟行于市，漕艘不行。',
  fx:S=>{ const hit=_regionalHit(S,['南直隶','浙江','江西','湖广'],6);
    const nj=S.provinces&&S.provinces['南直隶']; if(nj&&hit.indexOf('南直隶')>=0){ nj.disaster='水灾'; nj.disasterLv='严重'; }
    S.grain=Math.max(0,S.grain-14);
    return (hit.length?hit.join('、')+'水患并作':'')+'，漕粮−14——财赋重地泡于洪波，今岁东南之输，十损其三。'; }},
 {id:'huangchong', provs:['京师(北直隶)','山东','河南','陕西'],
  t:'蝗蝻遍野，自北而南——飞则蔽日，止则盈野，所过禾苗立尽，民无复指望。',
  fx:S=>{ const hit=_regionalHit(S,['京师(北直隶)','山东','河南','陕西'],5);
    const sd=S.provinces&&S.provinces['山东']; if(sd&&hit.indexOf('山东')>=0){ sd.disaster='蝗灾'; sd.disasterLv='严重'; }
    S.grain=Math.max(0,S.grain-10); S.people=Math.max(0,S.people-1);
    return (hit.length?hit.join('、')+'蝗灾并起':'')+'，漕粮−10——蝗不扑则饥随其后，宜诏有司发民扑捕、设厂赈粥。'; }},
 {id:'minguang_feng', provs:['福建','广东'],
  cond:S=>(S.quarter||1)===3,
  t:'闽广飓风大作，海潮溢入膏壤——福州、潮州、广州濒海庐舍田禾漂没，渔舟十不存一。',
  fx:S=>{ const hit=_regionalHit(S,['福建','广东'],4);
    S.grain=Math.max(0,S.grain-6);
    return (hit.length?hit.join('、')+'风潮为灾':'')+'，漕粮−6——海舶亦多损坏，市舶之输稍绌。'; }},
];
/* 区域成片落灾：跳过失土/藩属/沦陷；返回实击之省名 */
function _regionalHit(S, provs, unrest){
  const hit=[];
  provs.forEach(n=>{
    const p=S.provinces&&S.provinces[n]; if(!p) return;
    if(p._dominion||p.lostTo) return;
    if(p.lostAtStart && !(S.flags&&S.flags.liaoRetaken)) return;
    if(S.nanming && p.occupied) return;
    p.unrest=Math.min(95,(p.unrest||30)+unrest);
    if(p.morale) p.morale=Math.max(5,p.morale-3);
    hit.push(n);
  });
  return hit;
}
const HEAVEN_GOOD = [
 {id:'jiangnan', provs:['南直隶','浙江'], t:'江南大熟，苏松嘉湖仓箱盈溢，米价平减，商贾辐辏。',
  fx:S=>{ ['南直隶','浙江'].forEach(n=>{ const p=S.provinces&&S.provinces[n]; if(p) p.morale=Math.min(100,(p.morale||50)+5); });
    S.grain+=22; S.treasury+=12; return '漕粮+22、库银+12——东南真朝廷之乳。'; }},
 {id:'taihu', provs:['南直隶'], t:'太湖流域蚕桑倍收，丝价大起，机户通宵达旦。',
  fx:S=>{ S.grain+=10; S.people=Math.min(100,S.people+2); return '漕粮+10、民心+2。'; }},
 {id:'haishi', t:'登州海上现海市，楼台人马之形，逾时乃灭——观者以为海若呈祥。',
  fx:S=>{ S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+1); S.foreign=Math.min(100,(S.foreign||30)+1); return '皇威+1、外夷+1。'; }},
 {id:'haiping', t:'海不扬波，番舶往来如归，市舶抽分倍于常年。',
  cond:S=>!!(S.flags&&S.flags.nihonTrade),
  fx:S=>{ S.treasury+=8; S.foreign=Math.min(100,(S.foreign||30)+2); return '库银+8、外夷+2——岛患既绝，海利自归。'; }},
];
/* 交互式天象（afterSeason 弹窗，带抉择） */
const HEAVEN_MODAL = [
 {id:'bailu', tag:'祥瑞 · 上林', title:'白鹿之瑞',
  text:'上林苑监奏：苑中生白鹿一，毛色如雪，角有歧枝。礼部欢忭，拟上表称贺，曰「王者仁及禽兽则白鹿见」；亦有骨鲠之臣私语：圣天子在，祥瑞何足道。',
  choices:[
   {t:'受之，告庙称贺', hint:'皇威+3、文官-3——慕虚名之议，免不了了', effect:{authority:3, wenguan:-3}},
   {t:'却之：朕不尚祥瑞', hint:'文官+3、民心+1——却瑞之诏一出，清议翕然', effect:{wenguan:3, people:1}},
   {t:'付史馆存疑，不贺亦不却', hint:'皇威+1——两不得罪，亦两无所得', effect:{authority:1}},
  ]},
 {id:'huixing', tag:'钦天监', title:'彗星见于东井',
  text:'钦天监奏：彗出东井，光芒丈余，占曰「主兵、主大水」。台谏交章，请陛下修省避殿；亦有新进之言：天变何预人事，此庸人自扰耳。',
  choices:[
   {t:'避殿减膳，下诏修省', hint:'精力-4、皇威+2、文官+2——帝王低头于天，天下反以为圣', effect:{energy:-4, authority:2, wenguan:2}},
   {t:'天变不足畏，朝政照旧', hint:'皇威-3、文官-2——言官的折子，怕是要淹了通政司', effect:{authority:-3, wenguan:-2}},
  ]},
 {id:'wokou', tag:'市舶提举司', title:'倭寇窥伺海疆',
  if:S=>(S.seaOpen||1)>=2 && !(S.flags&&(S.flags.nihonTrade||(S.dominions&&S.dominions['日本']))),
  text:'市舶司急报：倭船十余艘掠福建外洋，劫商船、焚渔舍。开海以来海利日厚，倭人眼红——驱之则费饷，纵之则商民寒心。',
  choices:[
   {t:'遣舟师出海剿之', hint:'国库-8。胜算系于舟师船力：船足则十拿九稳，船少则徒费火药', effect:{treasury:-8},
    fn:S=>{ const sp=(typeof _shipPower==='function')?_shipPower():0; const win=Math.random()<0.3+Math.min(0.55, sp/50);
      if(win){ S.foreign=Math.min(100,(S.foreign||30)+2); S.treasury+=6; tip('舟师出海邀击，焚倭船三艘，余者远遁——海商额手称庆。外夷+2、缴获入库+6。',4000); }
      else { S.army=Math.max(0,(S.army||50)-2); tip('倭船狡黠，乘雾夜遁，舟师追之不及，徒费火药——军心-2。船力不足故也（当前船力 '+sp+'），船坞造船可固海防。',4000); } }},
   {t:'申严海禁，片板不许下海', hint:'外夷-3——因噎废食，市舶之利大损', effect:{foreign:-3}},
   {t:'责成市舶司自募护舶', hint:'不费帑——福建灾氛+4，商民自危', fn:S=>{ const p=S.provinces&&S.provinces['福建']; if(p) p.unrest=Math.min(95,(p.unrest||30)+4); tip('护舶之费转嫁行商，闽海商民啧有烦言。',3600); }},
  ]},
 {id:'menggu', tag:'兵部·职方司', title:'蒙古叩边',
  if:S=>(S.fanbu===undefined?45:S.fanbu)<35 && !(S.dominions&&S.dominions['察哈尔部']) && S.year>=1629,
  text:'宣大急报：蒙古诸部千余骑叩张家口外，焚掠墩堡，驱掳人畜。藩部离心日久，边市又绝——彼无衣食，遂为寇盗。守将请旨：驱剿，抑或抚赏？',
  choices:[
   {t:'督边军出塞驱剿', hint:'国库-10、精力-3。胜算系于军心与沿边城防——胜则藩部+3、威+2', effect:{treasury:-10, energy:-3},
    fn:S=>{ const sx=S.provinces&&S.provinces['山西']; const fort=(sx&&sx.fort)||5; const win=Math.random()<0.25+(S.army||50)/200+fort/40;
      if(win){ S.fanbu=Math.min(100,(S.fanbu===undefined?45:S.fanbu)+3); S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+2); tip('边军出塞逐北数十里，斩其渠帅——诸部震怖，不敢复近边墙。藩部+3、皇威+2。',4000); }
      else { if(sx) sx.unrest=Math.min(95,(sx.unrest||30)+5); S.army=Math.max(0,(S.army||50)-3); tip('骑寇倏聚倏散，边军扑空，沿边堡寨反被焚掠——军心-3、山西灾氛+5。',4000); } }},
   {t:'许以市赏，羁縻之', hint:'国库-12、藩部+6——隆庆和议旧法，买边境数年之安', effect:{treasury:-12, fanbu:6}},
   {t:'闭关严守，不与计较', hint:'不费帑——山西、京师灾氛+3，边民寒心', fn:S=>{ ['山西','京师(北直隶)'].forEach(n=>{ const p=S.provinces&&S.provinces[n]; if(p) p.unrest=Math.min(95,(p.unrest||30)+3); }); tip('坚壁清野，寇饱掠自去——边民颇有怨言。',3600); }},
  ]},
 {id:'tusi', tag:'兵部·西南塘报', title:'土司窥边',
  if:S=>(S.fanbu===undefined?45:S.fanbu)<40 && !(S.flags&&S.flags.mianVassal) && (S.year>=1630) && ((S.provinces&&S.provinces['云南']&&(S.provinces['云南'].fort||4)<=4)||(S.army||50)<40),
  text:'滇黔塘报：西南诸土司见我边备空虚，阴蓄异志，有土官纵兵劫掠驿路，杀辱差官。镇臣请调兵弹压；亦有言：土司反复，抚之亦可安。',
  choices:[
   {t:'调滇黔兵弹压', hint:'国库-8、精力-2——军心足则一鼓可平', effect:{treasury:-8, energy:-2},
    fn:S=>{ const win=Math.random()<0.3+(S.army||50)/160;
      if(win){ S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+2); ['云南','贵州'].forEach(n=>{ const p=S.provinces&&S.provinces[n]; if(p) p.unrest=Math.max(5,(p.unrest||30)-4); }); tip('王师压境，诸土司缚祸首请罪——西南肃然。皇威+2、滇黔灾氛-4。',4000); }
      else { const p=S.provinces&&S.provinces['云南']; if(p) p.unrest=Math.min(95,(p.unrest||30)+6); tip('蛮箐险阻，官军瘴疠损折，弹压无功——云南灾氛+6。',4000); } }},
   {t:'遣官抚谕，结以恩信', hint:'国库-5、藩部+4——恩威并施，花钱买个安稳', effect:{treasury:-5, fanbu:4}},
   {t:'置之不问', hint:'西南灾氛渐起——云南、贵州各+4', fn:S=>{ ['云南','贵州'].forEach(n=>{ const p=S.provinces&&S.provinces[n]; if(p) p.unrest=Math.min(95,(p.unrest||30)+4); }); }},
  ]},
];

/* ---- 朝会新奏折（v80 增补；祈谷正月一出；中兴后别是一番题目） ---- */
MEMORIALS.push(
 {id:'qigu', from:'礼部·太常寺', title:'正月祈谷大祀',
  if:S=>S.quarter===1,
  text:'新正上辛，礼部请循旧典，大祀皇天上帝于圜丘，祈谷于来年。钦天监先有奏闻：来岁晴雨丰歉，陛下亲耕籍田、躬行雩礼，或可感格天心——三成之数，未敢必也。',
  choices:[
   {t:'亲耕籍田，躬行雩礼', hint:'精力-6、民心+3、士绅+2——三成机会，来年天象转好一档', effect:{energy:-6, people:3, gentry:2}, flag:'qigu'},
   {t:'遣官摄行，礼数不缺', hint:'不耗精力——天心如何，且看来年', effect:{}},
   {t:'农事在人不在天，停之', hint:'文官-2——言官必有后言', effect:{wenguan:-2}},
  ]},
 {id:'yidi', from:'兵部·车驾司', title:'复设驿站之请',
  if:S=>(S.year||1627)>=1630 && !S.flags.yidiDone,
  text:'刘懋裁驿之议，岁省帑银数十万——然秦晋驿卒数万一朝失业，无衣无食，多有去而从贼者。给事中上疏：复驿则费帑，不复则流民之祸不止。',
  choices:[
   {t:'渐次复驿，收抚驿卒', hint:'国库-15，陕乱-1——失衣食者复得衣食，从贼者自稀', effect:{treasury:-15, shaanxi:-1}, flag:'yidiDone'},
   {t:'驿站照旧裁汰', hint:'国库+8，陕乱+0.5——省钱是省钱，只是又添几千个没活路的', effect:{treasury:8, shaanxi:0.5}, flag:'yidiDone'},
  ]},
 {id:'chama', from:'户部·茶马司', title:'开茶马互市',
  if:S=>(S.year||1627)>=1631,
  text:'川陕茶马司请复开碉门、河州互市：以茶易马，岁可得良马数千匹，番人亦仰我茶斤，不敢轻叛。',
  choices:[
   {t:'复开互市', hint:'国库+10、藩部+2、军心+1——茶马两利', effect:{treasury:10, fanbu:2, army:1}},
   {t:'恐茶斤资敌，缓议', hint:'省心', effect:{energy:1}},
  ]},
 {id:'shuyuan', from:'都察院', title:'书院之禁',
  text:'有言官劾东林书院私结徒党、讥议朝政：「天下士子不谈孝悌忠信，专谈朝政得失，此汉之党锢、宋之洛蜀也。」请毁天下书院。',
  choices:[
   {t:'毁书院，禁讲学', hint:'文官-6、皇威+3——雷霆一怒，士林寒心', effect:{wenguan:-6, authority:3}},
   {t:'讲学何罪？留中', hint:'文官+3、皇威-1——清议归之，威柄稍损', effect:{wenguan:3, authority:-1}},
  ]},
 {id:'jingbiao', from:'礼部·祠祭司', title:'旌表忠烈之请',
  text:'祠祭司请旌表历年死事诸臣：殉城者、骂贼者、战殁者，各予赠谥、荫一子入监读书——死者已矣，所以励生者。',
  choices:[
   {t:'准奏旌表，入祀忠祠', hint:'国库-5、民心+3、皇威+2——激劝忠节，正在此一举', effect:{treasury:-5, people:3, authority:2}},
   {t:'帑诎，俟诸异日', hint:'省钱——然死者无闻，生者解体', effect:{people:-2}},
  ]},
 {id:'bianxiang', from:'户部·山东司', title:'边军月粮折色之弊',
  if:S=>(S.year||1627)>=1631,
  text:'边军月粮例给本色，近来强半改折银两——将官克扣银钱，军士持银而籴贵，枵腹荷戈。户部请复本色之旧。',
  choices:[
   {t:'复给本色，粮运边镇', hint:'漕粮-15、军心+5——兵吃饱饭，城才守得住', effect:{grain:-15, army:5}},
   {t:'折色照旧，严饬克扣', hint:'厂卫-2、军心+1——话虽狠，粮还是银', effect:{intel:-2, army:1}},
  ]},
 {id:'dianzao', from:'内府·织染局', title:'织造加派',
  text:'织染局奏：上用龙衣、宫眷缎匹，岁造不敷，请加派苏杭织造。加派一出，机户赔累，东南民力亦竭。',
  choices:[
   {t:'准加派', hint:'内帑+8、士绅-3、民心-2——宫中体面，民间血汗', effect:{neichu:8, gentry:-3, people:-2}},
   {t:'宫中服用从简，罢之', hint:'文官+2、民心+1——布衣之誉，播于中外', effect:{wenguan:2, people:1}},
  ]},
 {id:'kaizhong', from:'户部·盐法道', title:'开中之议',
  if:S=>(S.year||1627)>=1632,
  text:'户部议复开中旧法：令商人输粮于边，给以盐引——边储充而国不费。然豪商占窝，小商裹足，法美而弊亦深。',
  choices:[
   {t:'行开中法', hint:'漕粮+12、国库+5、士绅-2——边储稍纾', effect:{grain:12, treasury:5, gentry:-2}},
   {t:'法久弊生，姑照旧', hint:'省事', effect:{energy:1}},
  ]},
 {id:'haifang', from:'登莱巡抚', title:'登莱海防之请',
  if:S=>(S.seaOpen||1)>=1 && (S.year||1627)>=1630,
  text:'登莱为京师门户，海防废弛已久，水师战船十朽七八。抚臣请修船缮械，以防海上有事——辽海、倭舶，皆须此臂。',
  choices:[
   {t:'拨款修船', hint:'国库-15、军心+2——海上有备，京师无惊', effect:{treasury:-15, army:2}},
   {t:'海疆无事，缓之', hint:'省钱', effect:{energy:1}},
  ]},
 /* —— 中兴之后：别是一番太平题目 —— */
 {id:'zunhao', from:'礼部·仪制司', title:'群臣请上尊号',
  if:S=>!!(S.flags&&S.flags.zxDone) && !S.flags.zunhaoDone,
  text:'辽左既复，寰内廓清。礼部率文武群臣诣阙，请上尊号「中兴圣武皇帝」，以彰盛烈。辞之则群臣固请，受之则庆典繁费。',
  choices:[
   {t:'受尊号，大赦', hint:'国库-15、皇威+5、民心+3——盛典一办，中外同欢', effect:{treasury:-15, authority:5, people:3}, flag:'zunhaoDone'},
   {t:'再辞，志骄者必败', hint:'文官+3、皇威+1——谦德之美，史官大书', effect:{wenguan:3, authority:1}, flag:'zunhaoDone'},
  ]},
 {id:'dadian', from:'内阁·文渊阁', title:'开局修《崇祯大典》',
  if:S=>!!(S.flags&&S.flags.zxDone) && !S.flags.dadianDone,
  text:'内阁请仿《永乐大典》之制，开局辑录古今图书，网罗散佚——盛世修书，千古盛事。总裁、纂修凡数百人，费帑数十万，历数年而成。',
  choices:[
   {t:'开局纂修', hint:'国库-30、文官+6、皇威+3——文治之盛，与永乐比隆', effect:{treasury:-30, wenguan:6, authority:3}, flag:'dadianDone'},
   {t:'兵戈初息，姑缓', hint:'省钱', effect:{energy:1}},
  ]},
 {id:'hhgong', from:'工部·都水司', title:'黄河大工',
  if:S=>(S.year||1627)>=1635 && !S.flags.hhgongDone,
  text:'河决之患，岁岁告急。都水司请大举治河：筑遥堤、浚故道、设减水闸，三年而功成，费帑六十万。潘季驯旧法具在，能得其人，则河可安流。',
  choices:[
   {t:'发帑六十万，大治河', hint:'国库-60、河南山东灾氛大减、漕粮+10——一劳永逸', effect:{treasury:-60, grain:10}, flag:'hhgongDone',
    fn:S=>{ ['河南','山东'].forEach(n=>{ const p=S.provinces&&S.provinces[n]; if(p){ p.unrest=Math.max(5,(p.unrest||30)-15); delete p.disaster; } }); }},
   {t:'岁修堵口，暂顾目前', hint:'国库-10——今年无事，明年再决', effect:{treasury:-10}},
  ]},
 {id:'kaidian', from:'工部·虞衡司', title:'开矿之议',
  if:S=>(S.year||1627)>=1633,
  text:'有司请开滇铜、蓟银诸矿，以内臣领之，岁可得银数十万。然矿徒群聚，最易生变；内臣四出，地方亦受其扰。',
  choices:[
   {t:'以内臣领矿', hint:'内帑+15/年（一次性+15）、民心-4、宦官+3——万历矿使之辙，须慎', effect:{neichu:15, people:-4, eunuch:3}},
   {t:'招商自采，官收其课', hint:'国库+10、文官+1——利薄而民不扰', effect:{treasury:10, wenguan:1}},
   {t:'矿徒之患，朕知之矣——罢', hint:'省心', effect:{energy:1}},
  ]},
 {id:'mobeiJun', from:'兵部·职方司', title:'漠北残部军报',
  if:S=>!!(S.flags&&(S.flags.jianzhouFallen||(S.dominions&&S.dominions['后金']))) && !S.flags.mobeiJing,
  text:'职方司谍报：犁庭之后，残酋收合余烬远遁漠北，依水草迁徙，秋高马肥辄窥我边——彼一日不灭，九边一日不得解甲。捕鱼儿海之绩，正在今日。诸将请旨：何时进剿？',
  choices:[
   {t:'决意进剿，永靖漠北', hint:'批红后径赴【军务】调兵——三征残部，斩草除根', effect:{},
    fn:S=>{ tip('兵部已檄五军府——批完折子，径赴【军务】点【三征残部之役】誓师。', 4200); }},
   {t:'残虏癣疥，不足烦兵', hint:'省心——秋后他们还会再来', effect:{energy:1}},
  ]},
 {id:'zongshiJiufan', from:'宗人府', title:'宗室就藩清田之请',
  if:S=>(S.year||1627)>=1636,
  text:'诸王府庄田跨州连县，小民投献影射，赋役尽失。宗人府请清丈藩府庄田，酌复常额——天潢体面须存，国课亦不可废。',
  choices:[
   {t:'清丈藩田', hint:'国库+25、勋贵-5、宦官-2——动天潢的田，满朝侧目', effect:{treasury:25, xungui:-5, eunuch:-2}},
   {t:'量减新府，旧府仍旧', hint:'国库+10、勋贵-2——雷声小雨点稀', effect:{treasury:10, xungui:-2}},
  ]},
 /* —— 藩属急报：版图之外的折子 —— */
 {id:'domUnrest', from:'新附之地 · 急递', title:'新地民变之急报',
  if:S=>{ const d=S.dominions||{}; return Object.keys(d).some(n=>(d[n].unrest||0)>55); },
  text:'新附之地急递：彼土民心未附，有司抚驭失宜，聚众生事，焚官署、逐流官——弹压则兵端再启，抚慰则须破费。请旨定夺。',
  choices:[
   {t:'遣兵弹压', hint:'军心-2——乱即平，然彼土视我如仇雠', effect:{army:-2},
    fn:S=>{ const d=S.dominions||{}; Object.keys(d).forEach(n=>{ if((d[n].unrest||0)>55){ d[n].unrest=Math.max(20,d[n].unrest-25); d[n].morale=Math.max(10,(d[n].morale||40)-8); } }); }},
   {t:'遣使抚慰，薄赋三年', hint:'国库-12——三年之后，方见分晓', effect:{treasury:-12},
    fn:S=>{ const d=S.dominions||{}; Object.keys(d).forEach(n=>{ if((d[n].unrest||0)>55){ d[n].unrest=Math.max(20,d[n].unrest-12); d[n].morale=Math.min(90,(d[n].morale||40)+5); } }); }},
  ]},
 {id:'domTribute', from:'鸿胪寺', title:'藩属岁贡之奏',
  if:S=>Object.keys(S.dominions||{}).length>=2,
  text:'鸿胪寺奏：诸藩岁贡方物，络绎于道。有司请定贡期、均馆饩，以示天朝体恤远人之意。',
  choices:[
   {t:'厚其馆饩，减其贡额', hint:'国库-5、外夷+3——厚往薄来，远人益亲', effect:{treasury:-5, foreign:3}},
   {t:'贡额照旧，馆饩从俭', hint:'国库+3、外夷-1', effect:{treasury:3, foreign:-1}},
  ]}
);

/* ---- 三征残部（辽左既复后解锁；捕鱼儿海一捷，漠北永靖） ---- */
WAR_TARGETS.push({id:'mobei', name:'三征残部之役', foe:'漠北残部', need:'犁庭之后',
  desc:'犁庭既竟，虏酋率残部远遁漠北，收合余烬，依水草迁徙，秋高马肥辄窥我边。彼一日不灭，九边一日不得解甲。斥候寻其踪迹，奔袭斡难河，决战捕鱼儿海——斩其酋首，则漠北永靖，百年无边患。',
  stages:['斥候寻踪','奔袭斡难河','捕鱼儿海之捷'],
  enemy:()=>Math.max(3, (S.forces&&S.forces.qing)?S.forces.qing.men*0.6:3),
  onWinStage:'侦骑四出，得彼踪迹——残部收合之余，不过数千帐，逐水草于斡难河畔。',
  onFinal:'捕鱼儿海大捷！残部酋长授首，余众星散，遁入极北苦寒之地——自此漠南无王庭，百年之内，胡马不敢南饮。',
  finalFx:()=>{ S.flags.mobeiJing=true;
    const q=S.forces.qing; q.men=0.01; q.name='极北遗种'; q.note='捕鱼儿海一败，残部星散，遁入极北——百年之内，不复为边患。';
    S.army=Math.min(100,S.army+6); S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+6);
    regEnding('mobeijing'); S.log.push('捕鱼儿海大捷，漠北永靖'); }});
WAR_EULOGY.mobei='捕鱼儿海之捷，漠北永靖。昔蓝玉破虏于捕鱼儿海，毁其辎重，虏遂不振——今陛下复成此烈：斥候绝漠三千里，奔袭斡难河，决战于龙庭故地。残酋授首，余众星散，遁入极北不毛。自今九边无烽火，壮士得归田，良马放华山之阳。刻石燕然，诏示万世：明兵所至，即为华封。';

/* ---- 结局图鉴增补 ---- */
ENDINGS.push(
 {id:'mobeijing', name:'漠北永靖', verse:'捕鱼儿海大捷，残酋授首——自此九边无烽火，良马放华山之阳。', hint:'犁庭扫穴后，三征残部，斩其酋首。'},
 {id:'jingui', name:'金匮传位', verse:'名分早定，金匮预储——传位之际，百官无哗，新君嗣服。', hint:'储君人望素著，党羽各安其分，善始善终。'},
 {id:'guming', name:'顾命争诏', verse:'两派对泣于榻前，各奉其主——顾命一语未定，朝局已先分。', hint:'文官两派各拥一皇子，临终争诏。'},
 {id:'neiting', name:'内廷定策', verse:'策立之议不出外廷，竟自内出——新君垂拱，厂臣秉笔。', hint:'宦官拥立非储之皇子，威柄渐移于内。'},
 {id:'pijia', name:'披甲劝进', verse:'宿卫介胄而入，兵谏于寝宫——武人定策之功，自此难制。', hint:'勋贵武将拥立，兵谏成事。'},
 {id:'xuezhao', name:'血诏夺宫', verse:'血诏夜出，兄弟阋墙——丹墀之下，溅了殿下之血。', hint:'储位悬而未决而党争酷烈，宫变夺门。'}
);

/* ---- 储君：史实三皇子（慈烺 / 慈炯 / 慈炤） ---- */
const PRINCE_HIST = [
 {year:1629, name:'朱慈烺', mother:'周皇后', persona:'仁厚', talent:55, virtue:62,
  note:'嫡出元子，国之储贰——生而有封国之望。'},
 {year:1632, name:'朱慈炯', mother:'周皇后', persona:'英武', talent:50, virtue:52,
  note:'嫡出，幼好骑射，顾盼自雄——封定王。'},
 {year:1633, name:'朱慈炤', mother:'田贵妃', persona:'聪慧', talent:58, virtue:48,
  note:'贵妃所出，生而颖异——封永王。'},
];
const PRINCE_PERSONA = ['仁厚','英武','聪慧','平庸'];

/* ---- 戊辰科遗珠（史实此科报罢之人，随机一枚掺入首科） ---- */
const KEJU_YIZHU = [
 {n:'陈子龙', f:'东林', ab:88, t:'几社领袖，诗称明代殿军——会试报罢，实遗珠也'},
 {n:'吴伟业', f:'东林', ab:90, t:'梅村诗才名动江左，时论谓必大魁'},
 {n:'黄宗羲', f:'东林', ab:85, t:'蕺山门人，父尊素死阉祸——忠义之后，文有奇气'},
];

/* ---- 朝会议题扩容：年景不同，折子不同（条件错落，四季常新） ---- */
MEMORIALS.push(
 {id:'fengjuan', from:'户部·仓场侍郎', title:'岁稔蠲免之请',
  if:S=>(S.grain||0)>=120 && (S.treasury||0)>=80,
  text:'天时顺遂，南北俱稔，太仓粟米陈陈相因。户部请循盛世旧例：蠲免畿内及被灾州县来年田赋之半，以藏富于民。',
  choices:[
   {t:'诏蠲来年田赋之半', hint:'国库-25、民心+8、士绅+2——万岁之声，动于田野', effect:{treasury:-25, people:8, gentry:2}},
   {t:'丰年积储，以备荒岁', hint:'漕粮+20——仓廪实而民不见恩', effect:{grain:20}},
   {t:'只免被灾州县', hint:'国库-10、民心+4——恩及一方', effect:{treasury:-10, people:4}},
  ]},
 {id:'pingtiao', from:'户部·仓场侍郎', title:'米贵平粜之疏',
  if:S=>(S.grain||0)<40,
  text:'京师米价腾踊，斗米千钱，贫民环米肆而泣。仓场请发京通二仓陈米，减价平粜——价平则民安，然仓庾亦虚。',
  choices:[
   {t:'发仓米平粜', hint:'漕粮-15、民心+7——减价卖米，市价立平', effect:{grain:-15, people:7}},
   {t:'招商籴米，官为平其价', hint:'国库-12、民心+4——不动仓米，商贾任之', effect:{treasury:-12, people:4}},
   {t:'市侩居奇，笞之足矣', hint:'民心-3——杖毙几个米商，价还是贵', effect:{people:-3, authority:1}},
  ]},
 {id:'zhuqian', from:'户部·宝源局', title:'鼓铸制钱之议',
  if:S=>(S.year||1627)>=1632 && !S.flags.zhuqianDone,
  text:'钱法大坏：私钱薄劣横行，官钱日贱，市肆以银易钱，贴水日增。宝源局请广设炉座，铸足值崇祯通宝——铜价不低，铸钱未必有利，然钱法乃国之血脉。',
  choices:[
   {t:'广设炉座，铸足值新钱', hint:'国库-20；三年后国库+35、文官+2——钱法渐清', effect:{treasury:-20}, flag:'zhuqianDone'},
   {t:'严查私铸，暂不增炉', hint:'厂卫-2、国库+5——抓了私铸，官钱依旧不足', effect:{intel:-2, treasury:5}, flag:'zhuqianDone'},
   {t:'银贵钱贱，听之', hint:'省心——市井小额交易日难', effect:{people:-2}, flag:'zhuqianDone'},
  ]},
 {id:'bianqiang', from:'兵部·蓟辽督师行辕', title:'边墙墩台修缮',
  if:S=>!(S.flags&&S.flags.liaoRetaken) && (S.year||1627)>=1629,
  text:'沿边墙垣坍圯，墩台空悬，守军夜卧薪草，秋深则虏骑来去如入无人之境。督师请发帑修边——边墙完固，纵不能制胜，亦可自保。',
  choices:[
   {t:'发帑大修边墙', hint:'国库-30、军心+3、民心+2——边氓稍得安枕', effect:{treasury:-30, army:3, people:2, flag_bianqiangXiu:1}},
   {t:'择要修补，余俟来年', hint:'国库-12、军心+1', effect:{treasury:-12, army:1}},
   {t:'防在将不在墙，缓之', hint:'省钱——虏骑秋后还会来', effect:{army:-1}},
  ]},
 {id:'kaoman', from:'吏部·考功司', title:'外官考满大计',
  if:S=>(S.year||1627)%3===1 && S.quarter===1,
  text:'三年考满，天下守令贤否册汇送吏部。册中有钱粮完而民怨沸腾者，有逋赋多而口碑载道者——考语与钱粮，孰轻孰重？考功司请旨定夺。',
  choices:[
   {t:'以钱粮完欠为殿最', hint:'国库+20、民心-3——催科急者升，抚字劳者绌', effect:{treasury:20, people:-3}},
   {t:'以民瘼风评为先', hint:'民心+4、国库-10——循吏得志，征解渐缓', effect:{people:4, treasury:-10}},
   {t:'两相参酌，黜其尤者', hint:'文官+3——持平之论，皆大欢喜', effect:{wenguan:3}},
  ]},
 {id:'fanbo', from:'市舶提举司·福建布政使', title:'番舶争利之奏',
  if:S=>(S.seaOpen||0)>=2,
  text:'开海既久，佛郎机、红毛、倭舶争泊月港、舟山，华商与争，时有械斗，有司请定互市之界。番商亦遣头目叩关，献自鸣钟、千里镜，求增泊地。',
  choices:[
   {t:'划地互市，严定章程', hint:'国库+25、外夷+2——章程一定，市利日增', effect:{treasury:25, foreign:2}},
   {t:'收其钟表，逐其增泊之请', hint:'外夷-2、文官+2——礼物留下，人请回吧', effect:{foreign:-2, wenguan:2}},
   {t:'许番商合股，官督商办', hint:'国库+15、外夷+3、文官-2——利归市舶，言官交章', effect:{treasury:15, foreign:3, wenguan:-2}},
  ]},
 {id:'neifu', from:'鸿胪寺·行人司', title:'远夷慕义求内附',
  if:S=>(S.foreign||50)>=62 && Object.keys(S.dominions||{}).length>=1 && !S.flags.neifuDone,
  text:'有小国慕我声教，遣使捧表叩关，愿举国内附为郡县，户口版图具在。廷臣或言：王者不治夷狄，受之必有后累；或言：怀柔远人，正在此时。',
  choices:[
   {t:'受其版图，置宣慰司', hint:'国库-10、皇威+4、外夷+5——远人来归，史官大书', effect:{treasury:-10, authority:4, foreign:5}, flag:'neifuDone'},
   {t:'封为藩属，岁时朝贡', hint:'外夷+3——不取其地，只结其心', effect:{foreign:3}, flag:'neifuDone'},
   {t:'却其请，厚赏遣归', hint:'国库-5、外夷-2——使者怏怏去矣', effect:{treasury:-5, foreign:-2}, flag:'neifuDone'},
  ]},
 {id:'huangziSchool', from:'詹事府·礼部', title:'皇长子出阁读书',
  if:S=>(S.princes||[]).some(p=>!p.dead && (S.year-p.birth)>=6) && !S.flags.chugeDone,
  text:'皇长子渐长，礼部请循祖制：出阁就傅，开讲经史。詹事府拟讲官名单，皆一时硕儒——亦有人进言：讲官之选，关乎东宫他日之亲信，不可不慎。',
  choices:[
   {t:'准出阁，讲官择老成者', hint:'国库-3、文官+2——储君向学，国本之福', effect:{treasury:-3, wenguan:2}, flag:'chugeDone'},
   {t:'讲官由朕亲点，不问资望', hint:'精力-2、文官-1——陛下亲栽桃李', effect:{energy:-2, wenguan:-1}, flag:'chugeDone'},
   {t:'皇子尚幼，缓两年', hint:'文官-2——言官谓陛下不重国本', effect:{wenguan:-2}},
  ]},
 {id:'xiangrui', from:'钦天监·地方有司', title:'祥瑞之奏',
  if:S=>(S.authority||65)>=70 && Math.random()<0.5,
  text:'河南府奏：黄河清三日；山东奏：嘉禾一茎九穗；陕西奏：白鹿见于终南。礼部请付史馆，昭示中外——亦有言官谏：祥瑞不足恃，劝陛下益修德政。',
  choices:[
   {t:'诏付史馆，布告中外', hint:'皇威+3、民心+2——河清难俟，居然见了', effect:{authority:3, people:2}},
   {t:'却其奏，命有司劝农', hint:'文官+3、皇威+1——天变不足畏，祥瑞不足喜', effect:{wenguan:3, authority:1}},
  ]},
 {id:'wokou', from:'浙江巡抚·海道副使', title:'倭舶私贩之患',
  if:S=>!((S.dominions||{})['日本']) && (S.year||1627)>=1630,
  text:'倭船不持表文，私泊外洋，与大姓奸商勾连，市硫磺、丝斤而去——谓之私贩，实则侦我虚实。海道请严海禁、治通番之家。',
  choices:[
   {t:'严拿通番大姓，枭首示众', hint:'国库+8、士绅-4、军心+1——杀鸡儆猴，海面稍靖', effect:{treasury:8, gentry:-4, army:1}},
   {t:'置之不问，密察其往来', hint:'厂卫-2——眼线撒下去，且看动静', effect:{intel:-2}},
   {t:'乘势开倭市，官收其税', hint:'国库+12、外夷+1、文官-2——言官参你忘倭患之耻', effect:{treasury:12, foreign:1, wenguan:-2}},
  ]},
 {id:'juanna', from:'户部·开捐事例', title:'捐纳应急之议',
  if:S=>(S.treasury||0)<50,
  text:'太仓如洗，户部请开捐纳：富民输粟纳银，给以冠带、监生、中书舍人衔——爵赏虽滥，可解燃眉。言官已拟疏力谏，谓此风一开，铨政扫地。',
  choices:[
   {t:'开捐一年，专充军饷', hint:'国库+40、文官-4、军心+2——卖官鬻爵，亦是江山', effect:{treasury:40, wenguan:-4, army:2}},
   {t:'只捐冠带荣衔，不予实缺', hint:'国库+18、文官-1——卖个虚名，无伤大体', effect:{treasury:18, wenguan:-1}},
   {t:'祖制无此，罢议', hint:'文官+2——清议称快，太仓照旧如洗', effect:{wenguan:2}},
  ]},
 {id:'linggong', from:'工部·营缮司·内官监', title:'山陵预营之请',
  if:S=>(S.year||1627)>=1635 && !S.flags.linggongDone,
  text:'钦天监择吉于天寿山，内官监请预营山陵。廷臣有言：春秋方富，营陵不祥；亦有言：国帑方绌，岂宜大役。工部言：十年之计，费约三十万。',
  choices:[
   {t:'姑置，朕春秋方富', hint:'内廷-1——不吉利的话头，按下不提', effect:{harem:-1}, flag:'linggongDone'},
   {t:'俭约营之，毋费民力', hint:'国库-15——卜壤已定，诸事从简', effect:{treasury:-15}, flag:'linggongDone'},
   {t:'大举营建，以崇国体', hint:'国库-35、内帑+5、皇威+2——天寿山上，规模宏丽', effect:{treasury:-35, neichu:5, authority:2}, flag:'linggongDone'},
  ]},
 {id:'wuju2', from:'兵部·武库司', title:'武举取士之议',
  if:S=>(S.army||50)<55 && S.quarter===3,
  text:'将才日乏，宿将凋零，行伍出身者不娴韬略，纨绔世胄者不习弓刀。兵部请大比武举：较骑射、试策论、察胆气，取其尤者授守备、把总——不拘一格，以储将材。',
  choices:[
   {t:'诏开武举，朕亲临较射', hint:'国库-8、精力-4、军心+4——天下健儿，望阙思奋', effect:{treasury:-8, energy:-4, army:4}},
   {t:'照常开科，兵部主之', hint:'军心+2——得一两个将才也好', effect:{army:2}},
   {t:'临渴掘井，缓不济急', hint:'省心', effect:{energy:1}},
  ]},
 {id:'qingzhang', from:'户部·十三司会稿', title:'清丈天下田亩',
  if:S=>(S.year||1627)>=1633 && !S.flags.qingzhangDone && (S.gentry||50)>=35,
  text:'天下田册乃洪武鱼鳞旧籍，二百年来隐占过半：豪绅有田无粮，小民有粮无田。十三司会稿，请通行清丈——张太岳当年行过，得罪天下缙绅，身后竟至夺谥。',
  choices:[
   {t:'通行清丈，朕自任之', hint:'国库+50、士绅-10、民心+4——张居正之业，成败陛下自担', effect:{treasury:50, gentry:-10, people:4}, flag:'qingzhangDone'},
   {t:'先清畿辅数府，观其成效', hint:'国库+15、士绅-4——投石问路', effect:{treasury:15, gentry:-4}, flag:'qingzhangDone'},
   {t:'惊扰太甚，毋乃不可', hint:'士绅+3、文官+1——缙绅弹冠，国课照旧', effect:{gentry:3, wenguan:1}, flag:'qingzhangDone'},
  ]},
 {id:'haizhuan', from:'漕运总督·登莱巡抚会奏', title:'海运代漕之试',
  if:S=>(S.seaOpen||0)>=1 && (S.year||1627)>=1634 && !S.flags.haizhuanDone,
  text:'运河岁修费巨，漂没日多。二臣会奏：试以沙船载南粮，由海达天津，可省挽运之费十之三。言者争之：风涛叵测，一旦覆溺，数万石付之鱼腹。',
  choices:[
   {t:'试运三年，以观成效', hint:'国库+15、漕粮+8、文官-2——摸着石头过海', effect:{treasury:15, grain:8, wenguan:-2}, flag:'haizhuanDone'},
   {t:'海险非细故，仍旧河运', hint:'省心——漕河照旧淤', effect:{energy:1}, flag:'haizhuanDone'},
  ]},
 {id:'zongyi', from:'五军都督府·宗人府', title:'宗室换授军职之请',
  if:S=>(S.year||1627)>=1634,
  text:'宗室健者多愤懑：高墙闲散，禄薄而不得自效。有镇国中尉上疏，愿就军职、赴边自效。旧制宗室不典兵——此例一开，贤者固得其用，不逞者亦启窥伺之门。',
  choices:[
   {t:'破格：许宗室赴边自效', hint:'军心+3、勋贵-2——天潢之胄，亲执干戈', effect:{army:3, xungui:-2}},
   {t:'厚其禄养，毋许典兵', hint:'国库-8、勋贵+1——养起来，别碰兵权', effect:{treasury:-8, xungui:1}},
  ]},
 {id:'jiaoyin', from:'南京户部', title:'留都库银起运之疏',
  if:S=>(S.treasury||0)<60 && (S.year||1627)>=1631,
  text:'南京各衙门库银积年未清，留守中官与南户部互相推诿。南御史疏请点验留都库藏，起运京师——留都乃祖宗根本之地，尽括其藏，清议亦有后言。',
  choices:[
   {t:'点验起运，以济北饷', hint:'国库+30、文官-2——南京的银子，也是朝廷的银子', effect:{treasury:30, wenguan:-2}},
   {t:'量取其半，留备缓急', hint:'国库+15——根本之地，不可尽括', effect:{treasury:15}},
  ]},
 {id:'bianxue', from:'兵部·职方司', title:'沿边墩堡练勇',
  if:S=>(S.year||1627)>=1630 && !(S.flags&&S.flags.liaoRetaken),
  text:'边民筑堡自守，渐成习气。职方司请因势利导：给之旗号甲械，官为部勒，农隙讲武——堡寨相望，则虏入不敢久留。然民间习武，他日亦是隐忧。',
  choices:[
   {t:'给旗号甲械，官为部勒', hint:'国库-10、军心+3、民心+2——边民自固其堡，如筑藩篱', effect:{treasury:-10, army:3, people:2}},
   {t:'只许筑堡，毋给甲械', hint:'民心+1——刀枪留在官库，稳妥', effect:{people:1}},
   {t:'民间藏甲，祸本也——禁之', hint:'民心-2——把边民推到虏那边去了', effect:{people:-2}},
  ]}
);

/* ---- 连锁奏折（v90）：朱批引出下季之折——政有首尾，事有回响 ---- */
MEMORIALS.push(
 {id:'qingzhang', from:'户部·福建清吏司', title:'清丈隐田之议',
  if:S=>(S.year||1627)>=1631 && !(S.flags&&S.flags.qzStarted),
  text:'江南田赋之弊，在隐占诡寄：官绅之家田连阡陌而不赋，小民无立锥而代偿。户部请敕下南直隶、浙江清丈隐田，履亩而税——岁可增赋数十万，然缙绅必哗然。',
  choices:[
   {t:'敕下清丈，立限三年', hint:'国库+20、士绅-5——动缙绅的田，须有后手', effect:{treasury:20, gentry:-5}, chain:'qingzhang2',
    fn:S=>{ S.flags.qzStarted=1; }},
   {t:'缙绅不可轻动，罢议', hint:'省心——国库依旧空空', effect:{energy:1}},
  ]},
 {id:'qingzhang2', from:'应天巡抚 · 急奏', title:'清丈风波',
  if:S=>false,
  text:'去岁清丈之令既下，江南大哗：苏州士绅鼓噪文庙，聚众围清丈官署，毁册殴吏，声言「朝廷与士民为仇」。为首者皆巨室姻亲，通政使不敢以闻。抚臣请旨：从严弹压，抑或徐徐图之？',
  choices:[
   {t:'逮为首者下狱，清丈如故', hint:'皇威+3、士绅-6、文官-3——法行自贵近始，则令行禁止', effect:{authority:3, gentry:-6, wenguan:-3},
    fn:S=>{ S.flags.qzDone=1; const p=S.provinces&&S.provinces['南京(南直隶)']; if(p) p.unrest=Math.min(95,(p.unrest||30)+4); tip('缇骑逮首事诸生下诏狱——江南肃然，清丈复行。皇威+3。',4000); }},
   {t:'减半行之，勿激民变', hint:'国库+8、士绅-2——雷声大，雨点小', effect:{treasury:8, gentry:-2},
    fn:S=>{ S.flags.qzDone=1; }},
   {t:'收回成命，清丈作罢', hint:'士绅+4、皇威-4——政令朝出夕改，天下轻朝廷矣', effect:{gentry:4, authority:-4},
    fn:S=>{ S.flags.qzDone=1; }},
  ]},
 {id:'yanfa', from:'户部·盐法道', title:'整饬盐法之请',
  if:S=>(S.year||1627)>=1632 && !(S.flags&&S.flags.yfStarted),
  text:'两淮盐课，天下第一利薮，然纲法既坏，窝价腾贵，官盐不行而私盐充斥，岁入不及弘治之半。盐法道请整饬盐法：清窝本、严缉私、更定引目——岁可增课数十万，惟豪商盐枭必群起而挠之。',
  choices:[
   {t:'敕下整饬，务在必行', hint:'国库+15、士绅-3——利之所在，必有人出头生事', effect:{treasury:15, gentry:-3}, chain:'yanfa2',
    fn:S=>{ S.flags.yfStarted=1; }},
   {t:'盐政积重难返，姑仍旧贯', hint:'省心', effect:{energy:1}},
  ]},
 {id:'yanfa2', from:'漕运总督 · 塘报', title:'盐枭之患',
  if:S=>false,
  text:'整饬盐法以来，豪商失利、盐枭失食：两淮私枭聚众数百，明火执仗，劫官船、拒巡卒，运河为之戒严。运臣请调兵缉剿，或谓：枭亦穷民，抚之可为兵。',
  choices:[
   {t:'调漕标兵缉剿', hint:'国库-6、军心+1——枭首既诛，盐路自清', effect:{treasury:-6, army:1},
    fn:S=>{ const win=Math.random()<0.3+(S.army||50)/160;
      if(win){ S.treasury+=5; tip('漕标兵夜袭枭穴，擒其渠魁——盐路肃清，私贩敛迹。缴获充课+5万。',4000); }
      else { S.army=Math.max(0,(S.army||50)-2); tip('枭徒狡悍，遁入湖荡，官军无所获——军心-2。',4000); } }},
   {t:'抚而用之，编为盐捕', hint:'不费帑、民心+1——化枭为兵，各得其所', effect:{people:1},
    fn:S=>{ S.troops=Math.min((S.troopCap||60), (S.troops||20)+1); tip('枭徒受抚，编为盐捕营——彼熟私盐蹊径，用以缉私，事半功倍。兵力+1万。',4000); }},
   {t:'严刑峻法，枭首示众', hint:'皇威+1、民心-2——杀一儆百，亦伤天和', effect:{authority:1, people:-2}},
  ]},
 {id:'junzheng', from:'兵部·职方司', title:'申严军政之疏',
  if:S=>(S.year||1627)>=1630 && !(S.flags&&S.flags.jzStarted),
  text:'职方司疏言：各镇将骄卒惰，操练废弛，马政不举，虚冒粮饷者比比皆是。请敕兵部申严军政，遣御史分行阅视——整军经武，此其时也。然边将久已自专，绳之急则变生。',
  choices:[
   {t:'遣御史分行阅视各镇', hint:'精力-4、军心+4——军政肃则士气振，惟边将必有怨望', effect:{energy:-4, army:4}, chain:'junzheng2',
    fn:S=>{ S.flags.jzStarted=1; }},
   {t:'将在外君命有所不受，缓图之', hint:'省心——军备依旧废弛', effect:{energy:1}},
  ]},
 {id:'junzheng2', from:'宣大总督 · 密奏', title:'边将抗命',
  if:S=>false,
  text:'阅视御史至宣府，总兵某骄蹇不应命，纵兵鼓噪于辕门，谓「朝中书生安知兵事」。督臣密奏：此将跋扈已久，部曲皆其私人——急之则恐激变，缓之则朝廷威令不行于九边。',
  choices:[
   {t:'缇骑逮问，械系入京', hint:'须厂卫≥30。皇威+4、军心-2——杀一儆百，将骄之风稍戢', effect:{authority:4, army:-2},
    fn:S=>{ if((S.intel||0)<30){ S.authority=Math.max(0,(S.authority||65)-3); tip('缇骑至宣府，其部曲遮道挽留，几致激变——厂卫羸弱，逮问不成，反损皇威-3。',4200); }
      else tip('缇骑夜入辕门，縳其人以归——九边诸将闻之，皆敛容奉法。皇威+4。',4000); }},
   {t:'温旨慰留，姑示羁縻', hint:'军心+1、皇威-2——威令不行，自此边将益骄', effect:{army:1, authority:-2}},
   {t:'罚俸停赏，薄责以观后效', hint:'军心-1——不痛不痒，聊存朝廷体面', effect:{army:-1}},
  ]}
);

/* ---- 钦阉余党（v90）：处置魏忠贤之后的余波——杀有杀的后账，留有留的麻烦 ---- */
MEMORIALS.push(
 {id:'yudang', from:'都察院 · 台谏合疏', title:'请定逆案之疏',
  if:S=>S.wei==='dead' && (S.year||1627)<=1630 && !(S.flags&&S.flags.nianAn),
  text:'魏阉虽诛，其党犹布列朝端——五虎五彪之徒，或改头换面，或蛰伏待时。台谏合疏请定「逆案」：按其在阉时罪状，分别等第，或诛或锢，永不得叙用。然穷治则株连太广，半途则余孽复炽。',
  choices:[
   {t:'钦定逆案，分别等第', hint:'文官+5、厂卫-4——阉余诸臣削籍禁锢，清议大伸', effect:{wenguan:5, intel:-4},
    fn:S=>{ S.flags.nianAn=1; (S.officials||[]).forEach(o=>{ if((o.faction||'').indexOf('阉余')===0 && !o.dead){ o.loyalty=Math.max(0,(o.loyalty||50)-8); o.graft=Math.min(95,(o.graft||25)+5); } }); },
    chain:'yudang2'},
   {t:'罪止其身，余皆不问', hint:'宦官+3、文官-3——网开一面，免株连之祸', effect:{eunuch:3, wenguan:-3},
    fn:S=>{ S.flags.nianAn=1; }},
  ]},
 {id:'yudang2', from:'锦衣卫 · 密报', title:'逆案余波',
  if:S=>false,
  text:'逆案既颁，被黜诸臣心怀怨望。锦衣卫密报：有闲住官员潜通厂卫旧役，窥探宫闱动静，造作蜚语，谓「朝中尽东林，欲尽逐异己」。此等怨毒，不可不防。',
  choices:[
   {t:'缇骑严查，务绝根株', hint:'厂卫-3、皇威+2——怨毒稍戢，然缇骑滋扰，外廷侧目', effect:{intel:-3, authority:2}},
   {t:'示以宽仁，许其自新', hint:'民心+1、文官+2——逆案诸臣感愧，怨毒渐消', effect:{people:1, wenguan:2},
    fn:S=>{ (S.officials||[]).forEach(o=>{ if((o.faction||'').indexOf('阉余')===0 && !o.dead) o.loyalty=Math.min(100,(o.loyalty||50)+6); }); }},
  ]},
 {id:'qingyiWei', from:'国子监 · 监生叩阍', title:'清流讨魏之疏',
  if:S=>(S.wei==='kept'||S.wei==='pressed') && (S.year||1627)<=1629 && !(S.flags&&S.flags.qyWei),
  text:'国子监生百余人伏阙上书，历数魏忠贤十大罪，请立置诸法。都察院继之，六科继之——弹章盈箧，清议汹汹。留之，则士林解体；逐之，则内廷失色。此事久拖，两受其伤。',
  choices:[
   {t:'下其疏于内阁，慰留照旧', hint:'宦官+4、文官-6——清议之怒，陛下且自担之', effect:{eunuch:4, wenguan:-6},
    fn:S=>{ S.flags.qyWei=1; const w=(S.officials||[]).find(o=>o.id==='wei'); if(w&&!w.dead) w.loyalty=Math.min(100,(w.loyalty||50)+10); }},
   {t:'削其东厂，以谢清议', hint:'文官+4、宦官-4、厂卫-3——各打五十大板，两造皆怨', effect:{wenguan:4, eunuch:-4, intel:-3},
    fn:S=>{ S.flags.qyWei=1; const w=(S.officials||[]).find(o=>o.id==='wei'); if(w&&!w.dead){ w.pos='司礼监太监（东厂已夺）'; w.loyalty=Math.max(0,(w.loyalty||50)-8); } }},
   {t:'纳谏逮治，贬往凤阳', hint:'文官+8、民心+4、宦官-12、厂卫-8——其人在朝所蓄耳目爪牙，一朝尽散', effect:{wenguan:8, people:4, eunuch:-12, intel:-8},
    fn:S=>{ S.flags.qyWei=1; S.wei='dead'; const w=(S.officials||[]).find(o=>o.id==='wei'); if(w){ w.dead=true; w.deathCause='赐死'; } }},
  ]}
);

/* ================= 九边防务（v172）：九边军镇 + 两总督 =================
   镇→效力范围（行省）与对应战方向；总督辖数镇，叠加其半。
   镇守总兵（武臣）/ 协守副总兵 / 镇守太监（宦臣）三缺；总督一文臣总辖。 */
const FRONTIER_TOWNS = [
  {id:'jiliao_zhen', name:'辽东镇', seat:'广宁', provs:['辽东'], war:'liao',
   needLiao:true, desc:'镇辽沈、扼浑河——复辽之后方可开镇置将。'},
  {id:'jizhou', name:'蓟镇', seat:'三屯营', provs:['京师(北直隶)'], war:'liao',
   desc:'屏藩京师，东扼榆关（山海关）——己巳之变即破于此。'},
  {id:'xuanfu', name:'宣府镇', seat:'宣府城', provs:['京师(北直隶)'], war:'chahar',
   desc:'陵京肩背，防察哈尔之骑自独石、张家口入。'},
  {id:'datong', name:'大同镇', seat:'大同府', provs:['山西'], war:'chahar',
   desc:'九边之首冲，扼杀胡、得胜诸口。'},
  {id:'shanxi', name:'山西镇', seat:'偏头关', provs:['山西'], war:'chahar',
   desc:'守偏头、宁武、雁门三关，屏蔽太原。'},
  {id:'yansui', name:'延绥镇', seat:'榆林', provs:['陕西'], war:null,
   desc:'镇陕北，御套虏、剿流寇——榆林兵素称敢战。'},
  {id:'ningxia', name:'宁夏镇', seat:'宁夏卫', provs:['陕西'], war:null,
   desc:'扼河曲之地，花开麻池，兵精马壮。'},
  {id:'guyuan', name:'固原镇', seat:'固原州', provs:['陕西'], war:null,
   desc:'平凉以北之锁钥，三边总督常驻节于此。'},
  {id:'gansu', name:'甘肃镇', seat:'甘州卫', provs:['陕西'], war:null,
   desc:'河西走廊之守——嘉峪关外即绝域，番夷杂处。'}
];
const FRONTIER_VICEROYS = [
  {id:'sanbian', name:'三边总督', towns:['yansui','ningxia','guyuan','gansu'],
   desc:'总督陕西三边军务——御套虏、剿流寇，事权一于阃外。'},
  {id:'jiliao', name:'蓟辽总督', towns:['jizhou','jiliao_zhen','xuanfu'],
   desc:'总督蓟辽保定军务——肩复辽御虏之全任。'}
];
/* 缺俸（万/季）：总兵2 · 副将1 · 镇守太监1（内帑） · 总督3 */
const FRONTIER_PAY = {zb:2, fb:1, nc:1, bd:1, du:3};
