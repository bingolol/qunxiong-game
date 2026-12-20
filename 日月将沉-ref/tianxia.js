/* ============ 天下事·随机事件库（50条） ============
   每季抽1~2件，本局去重，抽干洗牌。单条影响≤民心±5 / 国库±15。
   cat: 灾异/祥瑞/民瘼/士林/边事/宫廷/市井。fx 走 applyEffect 键。 */
const TIANXIA_EVENTS = [
 // —— 灾异（8） ——
 {cat:'灾异', title:'彗星见于北斗', text:'钦天监奏：彗出北斗，光芒指紫微垣——占曰「臣下不忠，人主失德」。京师士民聚观，道路窃议。', ch:[
  {t:'下诏罪己，诏求直言', fx:{people:3, wenguan:4, authority:-1}, log:'彗星见，下诏罪己'},
  {t:'斥为妄言，杖逐妄议者', fx:{wenguan:-4, people:-2, authority:1}, log:'彗见而杖言者'},
  {t:'默然置之', fx:{people:-2}, log:'彗见，置而不问'}]},
 {cat:'灾异', title:'黄河决于开封', text:'八百里加急：河决朱家口，开封城外汪洋，漂没民居无数——河督请帑堵口。', ch:[
  {t:'发帑堵口，抚流徙', fx:{treasury:-12, people:4, grain:-6}, log:'河决开封，发帑堵口'},
  {t:'责河督戴罪堵筑', fx:{people:-3, wenguan:-2}, log:'河决，仅责河督'},
  {t:'留中徐议', fx:{people:-4, authority:-1}, log:'河决徐议'}]},
 {cat:'灾异', title:'京师地动', text:'夜半天摇地动，屋瓦皆鸣，京城压毙数人。礼部请修省。', ch:[
  {t:'斋醮祷于郊坛', fx:{people:2, treasury:-4}, log:'地动，斋醮禳之'},
  {t:'诏群臣各陈得失', fx:{wenguan:3, authority:1}, log:'地动，诏陈得失'},
  {t:'不问', fx:{people:-2}, log:'地动不问'}]},
 {cat:'灾异', title:'江南大疫', text:'苏州府报：时疫大作，十室九病，药肆空竭，死者枕藉于道。', ch:[
  {t:'遣太医携药驰往', fx:{treasury:-8, people:4, grain:-2}, log:'江南疫，遣太医'},
  {t:'命地方官自为区处', fx:{people:-3}, log:'江南疫，责成地方'},
  {t:'为疫鬼设醮超度', fx:{treasury:-3, people:1}, log:'江南疫，设醮'}]},
 {cat:'灾异', title:'陨星坠于凤阳', text:'中都守臣奏：星坠于皇陵之侧，声如雷——祖陵所在，遐迩惊疑。', ch:[
  {t:'遣官祭告皇陵', fx:{treasury:-4, authority:2, people:1}, log:'星坠凤阳，祭告皇陵'},
  {t:'密令勿传', fx:{intel:2, people:-1}, log:'星坠凤阳，秘之'}]},
 {cat:'灾异', title:'海水啸于登莱', text:'登州报：海潮夜溢，漂没盐场灶丁数百家，海船多有坏者。', ch:[
  {t:'发粟恤灶户', fx:{grain:-5, people:3}, log:'海啸，恤灶户'},
  {t:'无动于衷', fx:{people:-2, foreign:-1}, log:'海啸不问'}]},
 {cat:'灾异', title:'大旱，赤地千里', text:'北直隶、山东自春徂夏不雨，麦枯于野，井泉皆竭。畿辅之民，扶携入关就食者日以千计。', ch:[
  {t:'设粥厂于京师四门', fx:{treasury:-10, grain:-8, people:5}, log:'旱，设厂施粥'},
  {t:'命有司劝分富民', fx:{gentry:-3, people:3}, log:'旱，劝分富民'},
  {t:'祷雨于社稷坛', fx:{treasury:-2, people:-1}, log:'旱，祷雨'}]},
 {cat:'灾异', title:'蝗起山东', text:'东昌府报：蝗自海上来，蔽天而飞，所过禾稼一空。', ch:[
  {t:'严督扑蝗，以蝗易粟', fx:{treasury:-5, grain:-4, people:2}, log:'蝗，以蝗易粟'},
  {t:'焚券祈禳', fx:{people:-2}, log:'蝗，祈禳'},
  {t:'听之', fx:{grain:-6, people:-3}, log:'蝗，坐视'}]},
 // —— 祥瑞（7） ——
 {cat:'祥瑞', title:'嘉禾生于畿甸', text:'顺天府进嘉禾，一茎九穗。阁臣称贺：此陛下圣德所致。', ch:[
  {t:'下诏却瑞，戒毋以祥瑞入奏', fx:{wenguan:3, authority:2}, log:'却嘉禾之贺'},
  {t:'受而告于太庙', fx:{people:2, authority:1, treasury:-2}, log:'受嘉禾，告庙'},
  {t:'留中', fx:{wenguan:-1}, log:'嘉禾留中'}]},
 {cat:'祥瑞', title:'白乌集于宫槐', text:'内庭槐树上，白乌营巢，观者如堵。内侍皆呼为瑞。', ch:[
  {t:'赐钱遣散观者，毋令喧哗', fx:{treasury:-2, harem:1}, log:'白乌集槐'},
  {t:'命中官护其巢', fx:{eunuch:2}, log:'护白乌巢'}]},
 {cat:'祥瑞', title:'甘露降于御园', text:'宫人晨起，见御园松柏之上，甘露凝如珠玑。', ch:[
  {t:'采之以祀天', fx:{authority:1, treasury:-2}, log:'甘露祀天'},
  {t:'赐阁臣尝之', fx:{wenguan:2}, log:'甘露赐阁臣'}]},
 {cat:'祥瑞', title:'河清三日', text:'陕西报：黄河水清三日。谚云「圣人出，黄河清」。', ch:[
  {t:'诏曰「朕何德以堪之」', fx:{wenguan:3, people:1}, log:'河清，诏让'},
  {t:'大赦轻系', fx:{people:3, authority:-1}, log:'河清，赦轻系'}]},
 {cat:'祥瑞', title:'麒麟现于山东', text:'鲁中获异兽，牛尾马蹄，肉角——通儒云：麟也。', ch:[
  {t:'命画工图之，放归山泽', fx:{people:2, wenguan:2}, log:'获麟纵之'},
  {t:'槛车送入京，陈于太庙', fx:{treasury:-4, authority:2, people:-1}, log:'获麟入京'}]},
 {cat:'祥瑞', title:'五凤楼夜现红光', text:'更夫见午门五凤楼上红光烛天，侍卫环守——或曰：兵气也；或曰：瑞也。', ch:[
  {t:'下诏修省', fx:{authority:1, people:1}, log:'五凤楼红光，修省'},
  {t:'付之一笑', fx:{eunuch:1}, log:'红光不问'}]},
 {cat:'祥瑞', title:'双莲并蒂于太液池', text:'太液池开并蒂莲，中贵争献谀词。', ch:[
  {t:'赋诗纪之', fx:{wenguan:2, harem:1}, log:'并蒂莲赋诗'},
  {t:'命摘以赐周后', fx:{harem:2}, log:'并蒂莲赐后'}]},
 // —— 民瘼（8） ——
 {cat:'民瘼', title:'畿南流民聚于野', text:'畿南大旱之后，流民结队行乞，聚于城野，白昼剽夺。顺天府请处置。', ch:[
  {t:'发粟平粜，给资遣归', fx:{grain:-6, people:4, treasury:-3}, log:'赈畿南流民'},
  {t:'驱之出畿', fx:{people:-4, unrest:0}, log:'逐流民出畿'},
  {t:'令富民收为佃佣', fx:{gentry:-2, people:1}, log:'流民为佃'}]},
 {cat:'民瘼', title:'江南织工歇业', text:'苏州织工数千歇业齐行，要求增价——机户诉于官府。', ch:[
  {t:'令府县平议工价', fx:{gentry:-2, people:3}, log:'平苏织工价'},
  {t:'弹压为首者', fx:{people:-3, authority:1}, log:'弹压织工'},
  {t:'不问', fx:{treasury:-4, people:-1}, log:'织工歇业不问'}]},
 {cat:'民瘼', title:'盐徒啸聚两淮', text:'两淮盐徒私枭成群，劫掠官盐，巡盐御史请发兵。', ch:[
  {t:'发标兵剿之', fx:{treasury:-6, authority:2}, log:'剿两淮盐徒'},
  {t:'整饬盐法，招抚为灶丁', fx:{wenguan:2, people:2, treasury:-3}, log:'抚盐徒'},
  {t:'责成巡盐御史自办', fx:{people:-2}, log:'盐徒责成'}]},
 {cat:'民瘼', title:'矿盗入京西', text:'西山矿洞私开者日众，矿徒数百持械拒捕，门头沟一带戒严。', ch:[
  {t:'发兵封洞弹压', fx:{treasury:-4, authority:1}, log:'封西山矿洞'},
  {t:'弛禁收课，寓抚于利', fx:{treasury:5, people:-1}, log:'弛矿禁收课'}]},
 {cat:'民瘼', title:'漕卒鼓噪于临清', text:'运军粮长赴临清仓交兑，仓官勒索常例，漕卒数千鼓噪罢运。', ch:[
  {t:'斩仓官之首，抚漕卒', fx:{wenguan:2, people:2, grain:2}, log:'斩仓官抚漕卒'},
  {t:'发标兵弹压', fx:{people:-3, authority:1}, log:'弹压漕卒'},
  {t:'责令仓场侍郎赔补', fx:{treasury:-3, wenguan:-2}, log:'漕卒责侍郎'}]},
 {cat:'民瘼', title:'逃兵劫道', ok:S=>!(S.flags&&S.flags.liaoRetaken), text:'辽东溃兵成股逃入内地，沿途劫掠商旅，州县莫敢捕。', ch:[
  {t:'命沿途收编入伍', fx:{army:2, people:1}, log:'收编逃兵'},
  {t:'悬赏格捕之', fx:{treasury:-4, authority:1}, log:'捕逃兵'},
  {t:'听之', fx:{people:-3}, log:'逃兵不问'}]},
 {cat:'民瘼', title:'民变于江阴', text:'江阴县民因加派殴辱催科胥吏，围县衙。', ch:[
  {t:'罪首恶，免本县本年加派', fx:{people:4, treasury:-4}, log:'江阴民变，罪首免科'},
  {t:'发兵痛剿', fx:{people:-5, authority:2}, log:'剿江阴'}]},
 {cat:'民瘼', title:'饥民夺食于通衢', text:'京师米贵，饥民白日夺食于市，五城兵马司不能禁。', ch:[
  {t:'发太仓陈米平粜', fx:{grain:-5, people:4}, log:'京师大粜'},
  {t:'严刑禁之', fx:{people:-3, authority:1}, log:'禁夺食'},
  {t:'命内库出银助粜', fx:{neichu:-5, people:3}, log:'内帑助粜'}]},
 // —— 士林（7） ——
 {cat:'士林', title:'东林大会于无锡', text:'东林书院大会，四方之士辐辏，讽议朝政——讲会之盛，声闻于朝。', ch:[
  {t:'遣官观其动静', fx:{intel:3, wenguan:-2}, log:'窥东林大会'},
  {t:'优容不问', fx:{wenguan:4}, log:'优容东林'},
  {t:'申饬讲学之禁', fx:{wenguan:-5, authority:1}, log:'禁讲学'}]},
 {cat:'士林', title:'复社张榜攻讦', text:'复社诸生张榜于南京，攻讦当国大臣，言语激烈。', ch:[
  {t:'留中不问，以示雅量', fx:{wenguan:3, authority:-1}, log:'容复社'},
  {t:'逮其倡者', fx:{wenguan:-4, authority:2}, log:'逮复社'}]},
 {cat:'士林', title:'老儒献书', text:'有遗老抱书数百卷入京，言「愿献秘府，以备国史」。', ch:[
  {t:'收下，赐以冠带', fx:{treasury:-2, wenguan:3}, log:'收遗老书'},
  {t:'却之', fx:{wenguan:-2}, log:'却遗老'}]},
 {cat:'士林', title:'国子监生伏阙', text:'监生数百人伏阙上书，言时政得失，慷慨悲歌。', ch:[
  {t:'温旨遣回，采其可行者', fx:{wenguan:4, authority:-1}, log:'纳监生言'},
  {t:'命九卿斥逐之', fx:{wenguan:-4, authority:1}, log:'斥监生'}]},
 {cat:'士林', title:'举子闹科场', text:'应天乡试发榜，落第举子群聚喧闹，指斥主考不公。', ch:[
  {t:'覆试以服众心', fx:{treasury:-4, wenguan:3}, log:'覆试科场'},
  {t:'罪其倡者', fx:{wenguan:-3, authority:1}, log:'罪闹科者'}]},
 {cat:'士林', title:'山人墨客满长安', text:'自命「山人」者游于公卿之门，诗文干谒，京师浮华日甚。', ch:[
  {t:'颔之而已', fx:{eunuch:1, wenguan:1}, log:'山人游京'},
  {t:'下诏斥浮华之习', fx:{wenguan:-2, authority:1}, log:'斥浮华'}]},
 {cat:'士林', title:'禁书潜行于市', text:'坊间私刻《辽事纪略》，直书建州旧事，讥斥当道——缇骑请禁。', ch:[
  {t:'焚其板，不问刻者', fx:{intel:2, wenguan:-1}, log:'焚辽事书'},
  {t:'穷治之', fx:{wenguan:-3, authority:1}, log:'治私刻'},
  {t:'听之', fx:{wenguan:2, authority:-1}, log:'容私刻'}]},
 // —— 边事（8） ——
 {cat:'边事', title:'蒙古诸部来市', text:'朵颜诸部叩关，愿以马易茶布。边将请旨。', ch:[
  {t:'许市，以羁縻之', fx:{fanbu:4, treasury:4, arms:0}, log:'许蒙古互市'},
  {t:'拒绝，防其为虏向导', fx:{fanbu:-4, authority:1}, log:'绝蒙市'},
  {t:'许市而厚往薄来', fx:{fanbu:6, treasury:-5}, log:'厚待蒙市'}]},
 {cat:'边事', title:'西番入贡马', text:'河州西番贡马五百匹，沿途州县苦于供应。', ch:[
  {t:'赏赉如例', fx:{treasury:-6, fanbu:3, authority:1}, log:'受番马'},
  {t:'谕令自后三年一贡', fx:{fanbu:-2, treasury:2}, log:'节番贡'}]},
 {cat:'边事', title:'红毛夷泊于澎湖', text:'福建报：红毛夷巨舰泊澎湖，筑城载货，漳泉震动。', ch:[
  {t:'遣将谕之使去', fx:{foreign:2, authority:1}, log:'谕红毛夷'},
  {t:'发水师逼之', fx:{authority:2, foreign:-3, treasury:-5}, log:'逼红毛夷'},
  {t:'任其互市而征其税', fx:{treasury:6, foreign:1, authority:-1}, log:'容夷互市'}]},
 {cat:'边事', title:'倭船飘至', text:'浙江沿海获倭船一艘，自言遭风——实侦虚实也。', ch:[
  {t:'厚资遣归，以观其后', fx:{foreign:2, treasury:-2}, log:'遣倭船'},
  {t:'囚其人而讯之', fx:{intel:3, foreign:-2}, log:'讯倭人'}]},
 {cat:'边事', title:'番僧求入贡', text:'乌思藏番僧携佛像舍利，自称大宝法王使者，求入贡。', ch:[
  {t:'许之，礼部款待', fx:{fanbu:3, treasury:-3}, log:'许番僧贡'},
  {t:'却之', fx:{fanbu:-2}, log:'却番僧'}]},
 {cat:'边事', title:'边将杀降', text:'蓟镇边将诱杀已抚蒙古数十人，冒功奏捷。言官劾之。', ch:[
  {t:'逮问杀降者', fx:{fanbu:4, wenguan:2, authority:-1}, log:'治杀降'},
  {t:'姑容之，边将难得', fx:{fanbu:-5, authority:1, army:1}, log:'容杀降'}]},
 {cat:'边事', title:'海寇掠福建', text:'海寇数十艘连掠福清、莆田，焚官船——水师出海不遇而还。', ch:[
  {t:'增水师巡船', fx:{treasury:-6, authority:1}, log:'增海防'},
  {t:'招抚其酋', fx:{foreign:-1, treasury:2, authority:-1}, log:'抚海寇'}]},
 {cat:'边事', title:'土司争袭', text:'四川土司兄弟争袭，各拥众相攻，巡抚请旨定夺。', ch:[
  {t:'命巡抚公断', fx:{fanbu:2}, log:'断土司袭'},
  {t:'改土归流，设流官', fx:{fanbu:-4, treasury:4, authority:2}, log:'改土归流'}]},
 // —— 宫廷（6） ——
 {cat:'宫廷', title:'周后诞皇女', text:'中宫报喜：皇后诞皇女，母女平安。', ch:[
  {t:'诏停今日朝，赐醋宸', fx:{harem:4, treasury:-3}, log:'皇女生'},
  {t:'如常视事', fx:{harem:-2, authority:1}, log:'皇女生，如常'}]},
 {cat:'宫廷', title:'田妃病', text:'贵妃田氏染疾，太医束手，帝忧形于色。', ch:[
  {t:'诏天下名医', fx:{treasury:-5, harem:3}, log:'为田妃求医'},
  {t:'命僧道祈福', fx:{harem:1, treasury:-2}, log:'为妃祈福'},
  {t:'国事为重，勿过虑', fx:{harem:-4, authority:1}, log:'田妃病不问'}]},
 {cat:'宫廷', title:'皇子就傅', text:'皇子出阁就学，须择师傅——阁臣荐数人，皆一时名儒。', ch:[
  {t:'亲选严师', fx:{wenguan:3, authority:1}, log:'择皇子师'},
  {t:'令贵妃参择', fx:{harem:3, wenguan:-1}, log:'妃择皇子师'}]},
 {cat:'宫廷', title:'大内走水', text:'夜里宫中偏殿失火，烧库房三间，幸未延及大内。', ch:[
  {t:'下诏修省，自责不德', fx:{people:2, authority:1, treasury:-4}, log:'宫火修省'},
  {t:'严究直宿内侍', fx:{eunuch:-4}, log:'究宫火'}]},
 {cat:'宫廷', title:'中官进豹房新戏', text:'提督豹房中官进新驯虎豹、胡旋女乐，请驾临观。', ch:[
  {t:'往观之', fx:{eunuch:3, authority:-1, energy:4}, log:'观豹房'},
  {t:'斥之：此正德旧辙也', fx:{wenguan:2, eunuch:-3}, log:'斥豹房'}]},
 {cat:'宫廷', title:'织造太监加派', text:'江南织造太监请加派缎匹三千，以备上用。', ch:[
  {t:'许之', fx:{eunuch:3, gentry:-3, people:-2}, log:'许织造加派'},
  {t:'驳还：东南民力已竭', fx:{gentry:2, eunuch:-3, people:2}, log:'驳织造'}]},
 // —— 市井（6） ——
 {cat:'市井', title:'京师米价腾踊', text:'米价每石二两余，平民嗷嗷。五城御史请平粜。', ch:[
  {t:'发太仓陈米十万石平粜', fx:{grain:-5, people:4}, log:'京师平粜'},
  {t:'禁囤积居奇', fx:{gentry:-3, people:2}, log:'禁囤米'},
  {t:'不问', fx:{people:-3}, log:'米贵不问'}]},
 {cat:'市井', title:'顺天乡试，士子云集', text:'秋闱在即，四方举子云集京师，会馆酒楼为之客满。', ch:[
  {t:'命有司善待举子', fx:{wenguan:2, treasury:-2}, log:'善待举子'},
  {t:'照常', fx:{}, log:'乡试照常'}]},
 {cat:'市井', title:'番舶竞至月港', ok:S=>(S.seaOpen||1)>=2, text:'月港番舶鳞集，货物山积——市舶司报：关税大增。', ch:[
  {t:'尽收其课', fx:{treasury:10, foreign:1}, log:'番舶课增'},
  {t:'免税一年以示怀柔', fx:{foreign:5, authority:1}, log:'番舶免税'}]},
 {cat:'市井', title:'京师演《鸣凤记》', text:'戏班演杨椒山弹严嵩故事，观者泣下，连日满座。', ch:[
  {t:'听之', fx:{wenguan:2}, log:'容鸣凤记'},
  {t:'禁之——恐涉讥讪', fx:{wenguan:-3, people:-1}, log:'禁鸣凤记'}]},
 {cat:'市井', title:'徽商献助', text:'徽州盐商数十人联名，愿捐输助饷，以求恩叙。', ch:[
  {t:'受之，赐以冠带匾额', fx:{treasury:12, gentry:3}, log:'徽商捐输'},
  {t:'却之：朝廷不与商贾为市', fx:{wenguan:2, gentry:-2}, log:'却商捐'}]},
 {cat:'市井', title:'白莲妖书流传', text:'畿内白莲教徒夜聚明散，散布妖书，言「末劫将至」。', ch:[
  {t:'命厂卫密缉其首', fx:{intel:3, people:-1}, log:'缉白莲'},
  {t:'晓谕愚民，毋为所惑', fx:{people:2}, log:'晓谕白莲'}]},
 // —— V95 增补：边报 / 异闻 / 海疆（10） ——
 {cat:'边报', title:'晋商驼队夜出杀虎口', text:'宣府塘报：有晋商驼队夤夜出塞，载铁锅、火药、绸缎——守将疑其通虏，扣以请旨。', ch:[
  {t:'严拿究办，货物入官', fx:{treasury:6, intel:2, gentry:-2}, log:'拿问通虏晋商'},
  {t:'放行使去——商旅亦朝廷之利', fx:{treasury:3, intel:-2}, log:'纵驼队出塞'},
  {t:'密遣缇骑顺藤摸瓜', fx:{intel:4, treasury:-3}, log:'缇骑暗查晋商'}]},
 {cat:'异闻', title:'江南书坊刻《辽事新编》', text:'金陵书坊新刻《辽事新编》，备述萨尔浒之败、辽沈之陷，闾巷争购，士子读之扼腕。', ch:[
  {t:'听其流传——使天下知边患之亟', fx:{people:2, army:1}, log:'辽事新编流传'},
  {t:'毁其板——勿使谣言惑众', fx:{wenguan:-2, people:-1}, log:'毁书板'}]},
 {cat:'异闻', title:'番僧进自鸣钟', ok:S=>(S.seaOpen||1)>=2, text:'澳门番僧进自鸣钟一架，铜机发条，至时自鸣，奇巧绝伦。', ch:[
  {t:'收之，置于内廷', fx:{harem:2, foreign:1}, log:'受自鸣钟'},
  {t:'命工部仿造', fx:{treasury:-4, intel:1}, log:'仿造自鸣钟'}]},
 {cat:'异闻', title:'侠客夜入诏狱', text:'夜有侠客逾墙入诏狱，意图劫囚，为缇骑所格杀——或曰：此江湖义士，为东林旧友而来。', ch:[
  {t:'厚葬之——义士也', fx:{people:2, authority:-1}, log:'葬侠客'},
  {t:'枭首示众，以儆效尤', fx:{authority:2, wenguan:-2}, log:'枭侠客首'}]},
 {cat:'民瘼', title:'苏州机户罢市', text:'苏州织工数千，以机户刻扣工钱，相率罢市，围堵织造衙门。', ch:[
  {t:'谕机户加钱，工部补贴其半', fx:{treasury:-5, people:3, gentry:-2}, log:'平机户罢市'},
  {t:'命官府弹压为首者', fx:{people:-3, authority:1}, log:'弹压机户'}]},
 {cat:'灾异', title:'五台山雪崩', text:'山西报：五台山暴雪崩崖，压毙朝山香客数十人。', ch:[
  {t:'遣官抚恤，禁人冬春朝山', fx:{treasury:-3, people:2}, log:'恤五台雪崩'},
  {t:'命地方官自行掩埋', fx:{people:-2}, log:'雪崩责地方'}]},
 {cat:'祥瑞', title:'海西进海东青', text:'东海女直旧部遣使进海东青一双，白羽金睛，击搏如云。', ch:[
  {t:'受之，赐宴来使', fx:{foreign:2, treasury:-2}, log:'受海东青'},
  {t:'纵之于上林苑', fx:{people:1}, log:'纵海东青'}]},
 {cat:'边报', title:'蒙古诸部请开互市', text:'宣大边外诸部遣使，请复开马市，以皮张易我茶布。边将请旨。', ch:[
  {t:'许之——市赏亦是羁縻', fx:{treasury:4, foreign:2, fanbu:2}, log:'许开马市'},
  {t:'不许——恐资敌粮械', fx:{intel:2, fanbu:-2}, log:'罢马市之议'}]},
 {cat:'宫廷', title:'皇子坠马', text:'皇长子于西苑习骑，坠马伤臂——中宫惊悸，太医彻夜守候。', ch:[
  {t:'辍朝一日，亲视汤药', fx:{harem:3, authority:-1}, log:'辍朝视皇子'},
  {t:'男儿当如是——令太医好生调理即罢', fx:{authority:1, harem:-2}, log:'皇子坠马不问'}]},
 {cat:'海疆', title:'倭船掠温州外洋', ok:S=>(S.seaOpen||1)>=2, text:'温州卫报：倭船三艘掠外洋渔舟，水师逐之，逸去。', ch:[
  {t:'命沿海水师会哨追剿', fx:{treasury:-5, army:2, foreign:-1}, log:'追剿倭船'},
  {t:'申饬卫所，严加守御而已', fx:{people:-1}, log:'申饬海防'}]},
];

/* ============ 皇命·随机任务（30条） ============
   每季悬一道于【奉天门】，完成得赏；逾季未完成，自行销号（无罚）。
   ck 为可执行检测（返回 true 即完成），rw 为赏。 */
const HUANGMING_TASKS = [
 {id:'hm_treasury300', title:'太仓充溢', text:'户部奏：太仓存银至三百万，则缓急可恃。', ck:S=>(S.treasury||0)>=300, rw:{authority:3}, rwTxt:'皇威+3'},
 {id:'hm_people70', title:'民心归附', text:'收拾民心：四方颂声作，民心至七十。', ck:S=>(S.people||0)>=70, rw:{authority:2, people:2}, rwTxt:'皇威+2 · 民心+2'},
 {id:'hm_army70', title:'军心可用', text:'励三军：军心至七十，闻战则喜。', ck:S=>(S.army||0)>=70, rw:{army:3}, rwTxt:'军心+3'},
 {id:'hm_intel50', title:'耳目遍天下', text:'整饬厂卫：耳目至五十，京师无隐事。', ck:S=>(S.intel||0)>=50, rw:{intel:4}, rwTxt:'厂卫+4'},
 {id:'hm_grain600', title:'仓廪充实', text:'漕粮存至六百万石，三年之蓄，国之大本。', ck:S=>(S.grain||0)>=600, rw:{authority:3}, rwTxt:'皇威+3'},
 {id:'hm_noDisaster', title:'四方无警', text:'一季之内，天下无新灾乱——政简刑清之验。', ck:S=>!Object.values(S.provinces||{}).some(d=>d.disaster&&!d._dominion), rw:{people:3}, rwTxt:'民心+3'},
 {id:'hm_sea3', title:'大開海禁', text:'开海至第三重，通番舶，裕国课。', ck:S=>(S.seaOpen||1)>=3, rw:{treasury:10, foreign:3}, rwTxt:'国库+10 · 外夷+3'},
 {id:'hm_foreign60', title:'四夷宾服', text:'怀远以德：外夷观感至六十。', ck:S=>(S.foreign||0)>=60, rw:{treasury:6}, rwTxt:'国库+6（朝贡厚至）'},
 {id:'hm_fanbu60', title:'诸部内附', text:'抚驭蒙古：藩部之心至六十。', ck:S=>(S.fanbu||0)>=60, rw:{army:2, fanbu:2}, rwTxt:'军心+2 · 藩部+2'},
 {id:'hm_wenguan70', title:'君臣一德', text:'文官之心至七十——明良喜起，庶政惟和。', ck:S=>(S.wenguan||0)>=70, rw:{authority:3}, rwTxt:'皇威+3'},
 {id:'hm_xungui60', title:'勋戚用命', text:'五军府勋戚之心至六十，京营可恃。', ck:S=>(S.xungui||0)>=60, rw:{army:3}, rwTxt:'军心+3'},
 {id:'hm_gentry60', title:'缙绅向化', text:'士绅之心至六十，赋税不督自办。', ck:S=>(S.gentry||0)>=60, rw:{treasury:8}, rwTxt:'国库+8'},
 {id:'hm_eunuch50', title:'中官循谨', text:'宦官之心维持中平以上——不使专恣，亦不可尽失。', ck:S=>(S.eunuch||0)>=50, rw:{intel:3}, rwTxt:'厂卫+3'},
 {id:'hm_harem60', title:'宫闱和睦', text:'后宫之心至六十，则无内顾之忧。', ck:S=>(S.harem||0)>=60, rw:{authority:2}, rwTxt:'皇威+2'},
 {id:'hm_shaanxi0', title:'陕乱初弭', text:'陕乱降至一处之下——饥馑既苏，流寇无源。', ck:S=>!!(S.flags&&S.flags.sxRose)&&(S.shaanxi||0)<1, rw:{authority:3, people:3}, rwTxt:'皇威+3 · 民心+3'},
 {id:'hm_troops15', title:'营伍整齐', text:'天下营兵至十五万，且粮饷相称。', ck:S=>(S.troops||0)>=15, rw:{army:3}, rwTxt:'军心+3'},
 {id:'hm_jia50', title:'武库充实', text:'武库甲仗至四十万套，兵有坚甲。', ck:S=>(S.arms&&S.arms.jia||0)>=40, rw:{army:3}, rwTxt:'军心+3'},
 {id:'hm_huo15', title:'火器犀利', text:'武库火器至十五万，神机之声震于九边。', ck:S=>(S.arms&&S.arms.huo||0)>=15, rw:{army:4}, rwTxt:'军心+4'},
 {id:'hm_ma10', title:'厩牧蕃息', text:'战马至十万匹，驰突可用。', ck:S=>(S.arms&&S.arms.ma||0)>=10, rw:{army:3}, rwTxt:'军心+3'},
 {id:'hm_ships40', title:'楼船蔽海', text:'战船合计至四十艘，海防有恃。', ck:S=>((S.ships||{}).sha||0)+((S.ships||{}).fu||0)+((S.ships||{}).pj||0)+((S.ships||{}).jb||0)>=40, rw:{foreign:3}, rwTxt:'外夷+3'},
 {id:'hm_jinshi6', title:'得人为盛', text:'本科取士以来，廷臣增至六员新进——为政在人。', ck:S=>(S.stats&&S.stats.jinshi||0)>=6, rw:{wenguan:3}, rwTxt:'文官+3'},
 {id:'hm_relief5', title:'泽及枯骨', text:'本朝赈灾五度——民无冻馁，颂声载道。', ck:S=>(S.stats&&S.stats.relief||0)>=5, rw:{people:4}, rwTxt:'民心+4'},
 {id:'hm_win1', title:'一捷振旅', text:'克一敌：征伐奏凯一场，军威始振。', ck:S=>(S.stats&&S.stats.warWin||0)>=1, rw:{authority:3, army:2}, rwTxt:'皇威+3 · 军心+2'},
 {id:'hm_win3', title:'三捷扬威', text:'征伐三捷，四夷不敢南顾。', ck:S=>(S.stats&&S.stats.warWin||0)>=3, rw:{authority:5}, rwTxt:'皇威+5'},
 {id:'hm_tech1', title:'新政初行', text:'行新政一条，开万世之利。', ck:S=>Object.values((S.tech&&S.tech.tree)||{}).some(v=>v>0), rw:{wenguan:2, authority:2}, rwTxt:'文官+2 · 皇威+2'},
 {id:'hm_tech4', title:'新政大行', text:'新政行四条以上——百度维新。', ck:S=>Object.values((S.tech&&S.tech.tree)||{}).filter(v=>v>0).length>=4, rw:{authority:4, treasury:6}, rwTxt:'皇威+4 · 国库+6'},
 {id:'hm_dominion1', title:'开疆一域', text:'新附一域入版图——此万世之业也。', ck:S=>Object.keys(S.dominions||{}).length>=1, rw:{authority:4}, rwTxt:'皇威+4'},
 {id:'hm_barter3', title:'以货易货', text:'互市三度——不费帑银而军用足。', ck:S=>(S.stats&&S.stats.barter||0)>=3, rw:{treasury:5, foreign:2}, rwTxt:'国库+5 · 外夷+2'},
 {id:'hm_appoint4', title:'黜陟得人', text:'简放外任四员——吏治之要，在得人而使。', ck:S=>(S.stats&&S.stats.appoint||0)>=4, rw:{wenguan:3}, rwTxt:'文官+3'},
 {id:'hm_age30', title:'圣寿三十', text:'春秋三十，圣德日新——上天眷命，其命维新。', ck:S=>(S.age||16)>=30, rw:{authority:2, harem:2}, rwTxt:'皇威+2 · 后宫+2'},
 {id:'hm_noble2', title:'勋臣分镇', text:'以勋臣出镇地方二处——世臣守土，屏藩王室。', ck:S=>((S.nobles||[]).filter(x=>x.post).length)>=2, rw:{xungui:4}, rwTxt:'勋贵+4'},
 {id:'hm_baigong60', title:'百工俱兴', text:'百工之盛至六十——器物足用，流民复业。', ck:S=>(S.baigong||0)>=60, rw:{treasury:6}, rwTxt:'国库+6（物阜税增）'},
 {id:'hm_armsQ70', title:'军器精利', text:'军器成色至七十——甲坚炮利，无炸膛之患。', ck:S=>(S.armsQ||0)>=70, rw:{army:3}, rwTxt:'军心+3'},
 {id:'hm_merit3', title:'勋劳满朝', text:'在任之臣勋劳著者（勋徽≥40）至三员——赏功之典，国之纲维。', ck:S=>(S.officials||[]).filter(o=>!o.dead&&(o.merit||0)>=40).length>=3, rw:{authority:3}, rwTxt:'皇威+3'},
 {id:'hm_ducha', title:'御史风行', text:'都察院巡按在外察吏——十三道御史，天子耳目。', ck:S=>!!(S.flags&&S.flags.duchaXun>0), rw:{intel:3, wenguan:2}, rwTxt:'厂卫+3 · 文官+2'},
];

/* ============ 访贤·揭榜：寒门才俊名池 ============ */
const FANGXIAN_NAMES = ['顾绛','归庄','吴应箕','沈寿民','方以智','冒襄','陈贞慧','侯方域','黄宗羲','王夫之','谈迁','张岱','祁彪佳','刘宗周','黄道周','吴伟业','钱澄之','杜濬','李渔','余怀','彭孙贻','朱之瑜','陈洪绶','崔子忠','徐枋','杨廷枢','艾南英','章世纯','罗万藻','陈际泰','金声','江天一','万泰','陆世仪','张溥','张采','周立勋','徐孚远','陈子龙','夏允彝'];
const FANGXIAN_TRAITS = ['留心经世之学，尤精钱谷','熟谙边事，尝游历九边','以气节自许，弹劾不避权贵','善治河，通水性','精天文历算，兼通西法','知兵，好读孙吴','长于折狱，明习律例','善抚民，所至有循声','工于屯田积谷之策','通晓盐铁之利','善辞令，可使四方','精研火器，尝自铸铳炮','明于屯戍营阵之法','性刚直，不阿权贵','文采斐然，名动江左','精岐黄之术，活人无数'];
/* 草泽英雄·武人池 */
const CAOZE_TRAITS = ['力能扛鼎，善使大刀','精骑射，百步穿杨','尝为边军把总，以罪废','纠合乡勇，保卫桑梓','水性精熟，尝为渔户','使一根铁鞭，有万夫不当之勇','家世猎户，善布围设伏','尝随戚家军旧卒习武','贩马塞上，谙诸部虚实','少林还俗，棍法无双','漕帮出身，麾下多亡命','猎户神枪，发无不中'];

/* ============ 圣心独白（60条）：按局势触发的天子心迹 ============ */
const SHENGXIN = {
 war:['夜半披衣起，绕殿彷徨——辽事何日得平？','沙盘上的辽东，朕已看了千遍。','捷报何时至？朕望眼欲穿。','将士在野，朕寝食难安。','胜负兵家常事——只要关宁还在。','朕恨不得亲提一旅，直捣黄龙。','军报未至，又是一夜无眠。','边尘未靖，何以安枕？','沙盘上的每一面小旗，都是朕的江山。','九边的雪，该比京师更冷吧。'],
 poor:['太仓又空了——朕的内帑，也撑不了几时。','宫中膳费又裁了一半，还不够辽东一日之饷。','朕这件衮服，补了三回了。','户部又来哭穷，朕何尝不知穷？','宫娥彩女，尽数遣归也罢。','朕以玉杯易银饷军，谁复知之？','银！银！银！满朝只知伸手要银。','内帑虽积，朕何尝敢轻用一钱？'],
 rich:['太仓渐充，朕心稍慰。','总算……能睡个安稳觉了。','库银丰盈，当思来之不易。','太仓满溢之时，莫忘昨日之窘。','钱粮既足，正是有为之时。'],
 crisis:['朕非亡国之君，事事皆亡国之象——这是为何？','祖宗江山，难道要断送在朕手里？','诸臣误朕！误朕！','朕何尝不宵衣旰食，奈何天不佑我大明！','朕独坐殿中，四顾茫然。','若社稷不保，朕有何面目见祖宗于地下？','大明三百年基业，朕不能弃！','何以至此？何以至此啊……'],
 calm:['今日朝散得早，且去看一眼奏折。','风调雨顺，但愿年年如此。','批完这几本，去看看太子读书。','宫外槐花开了，朕许久未曾出宫。','内侍说御苑新荷初绽……且忙完再说。','诸事平顺，便是好日子。','朕也想过一天不问政的日子——只想想而已。','闻江南蚕事大熟，朕为百姓喜。','批折至三更，烛花爆了又爆——且剪烛，再批一本。','今岁若能无灾，朕愿减膳一年。'],
 victory:['捷报！捷报！朕要告太庙！','好！好啊！祖宗有灵！','这一仗打得痛快！','朕要用这场大捷，堵住那些言官的嘴。','将士用命，朕心大慰——赏！','军威既振，中兴有望矣！'],
 late:['十七年……朕即位，已经十七年了。','朕的鬓角，何时染了霜？','日日如此，年年如此——朕还要撑多久？','朕梦见太祖皇帝了，他没有说话。','夜深了，谁还在陪朕批折子？','朕这一生，终究是孤独的。','窗外风雨如晦，朕心如这盏残灯。','再撑一年，再撑一年……'],
 young:['朕年少登极，天下事从头学起。','朕不怕难，只怕不知道难在哪里。','皇兄留下的这个摊子，朕要收拾干净。','朕还年轻，朕耗得起。'],
};
