/* ================= v187 对话引擎B（dialogue.js） =================
   老板旨：聊天要智能、要细、要有活人感；文本量要大、不重复；白话带古风。
   一、人格外推 dlgPersona(o)：不加新字段，由 忠心/贪墨/才能 推出六型——
      怨望(忠<30) / 奸猾(贪≥55) / 亢直(清且才) / 忠谨(忠≥70) / 庸懦(才<45) / 常人。
   二、台词矩阵 DLG[场景][人格]：任命受命、革职叫屈、召对开场、温谕/斥责/试探/许诺、
      践约、毁约、廷辩攻讦——每格 4 条轮换，o._dlgLast 记上次，同人同景不重复。
   三、召对系统 zhaodui(id)：官员卡【召对奏事】——开场看情境（任所灾乱/党争/战败），
      四柄：温谕/斥责/试探/许诺。许诺立约 S 记档，践约有赏、毁约寒心（zdTick 季结查期）。
   四、廷辩 tryTingbian：党争炽时两党魁当廷互劾，陛下左袒/右袒/各罚/廷杖——
      党争自此不只是数字，是两张嘴。 */
(function(){
'use strict';
const G = typeof window!=='undefined' ? window : globalThis;
const qk = ()=> (S.year||1627)*10+(S.quarter||1);

/* ---------- 一、人格外推 ---------- */
function dlgPersona(o){
  const loy = o.loyalty===undefined?50:o.loyalty, gr = o.graft||0, ab = o.ability===undefined?50:o.ability;
  if(loy<30) return 'yuan';    // 怨望——心有反骨，话里带刺
  if(gr>=55) return 'jian';    // 奸猾——满口忠君，满眼算计
  if(gr<20 && ab>=68) return 'gang';  // 亢直——有才有骨，敢顶撞
  if(loy>=70) return 'zhong';  // 忠谨——赤心可鉴
  if(ab<45) return 'yong';     // 庸懦——唯唯，怕事
  return 'chang';              // 常人——宦海寻常官
}
const PERSONA_TXT = {yuan:'怨望', jian:'奸猾', gang:'亢直', zhong:'忠谨', yong:'庸懦', chang:'寻常'};

/* ---------- 二、台词矩阵 ---------- */
const DLG = {
/* 受命（外放/授职成功时奏对） */
appoint:{
  zhong:['臣此去，敢不竭蹶。${prov}之事，臣以身家当之。','陛下以${prov}付臣，臣日夜所思，惟不负此命。','臣行囊已束——赴任之后，治绩如何，陛下且看邸报。','臣别无所长，惟勤与不敢欺耳。'],
  gang:['臣去可以。但有一句话先奏明：${prov}之弊在${ill}，臣要动它，朝中必有人不饶臣——陛下须信臣到底。','臣不求肥缺，${prov}正好做事。只是臣眼里揉不得沙，先讨陛下一句：参劾来时，听不听？','受命可以，约法在先：豪强犯到臣手里，臣照律办，不问是谁的门生。','臣此去${prov}，三年无起色，请治臣之罪。'],
  jian:['陛下圣明，${prov}正是臣梦寐以求之地——臣定为陛下「好好」经营。','臣叩谢天恩。${prov}油水……哦不，${prov}民生，臣必悉心料理。','陛下放心，臣到任之后，冰敬炭敬……呃，官场往来，臣自会打点妥帖。','臣这条命就是陛下的——${prov}之事，臣「自有分寸」。'],
  yong:['臣、臣才薄，${prov}恐有负陛下……但陛下有命，臣不敢辞。','臣去。只是${prov}事繁，臣若办得不好，求陛下……求陛下念臣老实。','臣领命。臣尽力便是。','臣……臣这就去吏部领凭。'],
  yuan:['哼，${prov}。也罢，总比在朝里看某些人脸色强。','臣领命。（他叩头叩得很响，不知是谢恩还是赌气）','${prov}？陛下这是把臣往外推啊。臣去便是。','臣接旨。只是臣去之后，朝中谁又记得臣。'],
  chang:['臣领命，即日赴${prov}。','臣谢陛下之恩，赴任之后当尽心民事。','臣这就领凭赴任。','臣去${prov}，凡事依例而行，不敢立异。']
},
/* 革职 */
dismiss:{
  zhong:['臣……领旨。臣自问无愧，但陛下有命，臣不敢怨。','臣叩头。革职事小，只恨${ill}未竟——陛下保重。','臣回家读书去。他日陛下若还记得臣，臣一把老骨头，召之即来。','臣无怨。雷霆雨露，皆是君恩。'],
  gang:['陛下今日革臣，臣不服！臣错在何处，请陛下明示！','好，好得很。臣这顶乌纱，早就不想戴了——只是${ill}，自今往后谁管？！','臣去！臣倒要看看，换谁来接这个烂摊子！','陛下听信了谁？！臣不服，臣要上书！'],
  jian:['陛下……臣冤啊。（他哭得伤心，眼角却在瞟你的脸色）','臣有罪，臣该死……求陛下开恩，容臣将功赎罪。','革职便革职。他日陛下用人的时候，臣还在。（这话不像服罪，倒像威胁）','臣领旨。臣家里……还有些薄产，够臣养老了。'],
  yong:['臣……臣叩谢天恩。（他如蒙大赦，退得比谁都快）','臣本就不胜任，陛下圣明。','臣回家……臣回家抱孙子去。','是，是，臣这就交印。'],
  yuan:['好。很好。陛下今日如此待臣，臣记下了。','臣早知有今日——飞鸟尽，良弓藏啊。','革臣的职？哈哈。陛下身边的「好人」们，终于如愿了。','臣走。这朝堂，臣一天也不想多待。'],
  chang:['臣领旨谢恩。','臣惶恐，谢陛下不杀之恩。','臣这就交印归家。','臣……遵旨。']
},
/* 召对开场（泛用） */
zd_open:{
  zhong:['臣${name}叩见陛下。陛下面色似乎清减了，还望保重圣躬。','臣在。陛下召臣，必有垂询——臣知无不言。','叩见陛下。近日朝中之事，臣正有几句话想奏。','臣叩见。陛下勤政至此，臣等惭愧。'],
  gang:['臣来了。陛下若只听好话，那臣现在就告退。','陛下召臣？正好，臣有一肚子话，不知当讲不当讲。','臣觐见。先说好，臣说话直，陛下莫怪。','见陛下。臣别的不敢保，敢保句句是真话。'],
  jian:['哎呀陛下！臣日夜盼着陛见，今日可算盼来了！','臣${name}叩见陛下！陛下万岁——气色真好！','陛下召臣，臣受宠若惊！臣对陛下的忠心，天日可表！','臣在！陛下但有差遣，臣赴汤蹈火！'],
  yong:['臣、臣叩见陛下。（他跪得比谁都快，头都不敢抬）','臣在。陛下……陛下有何吩咐？','叩、叩见陛下。','臣觐见。陛下……陛下安好。'],
  yuan:['臣来了。陛下总算想起还有臣这个人。','叩见陛下。难得啊，陛下还肯见臣。','臣在。陛下今日召臣，不知是福是祸。','臣觐见。（他行礼行得敷衍）'],
  chang:['臣${name}叩见陛下。','臣觐见。陛下有何垂问？','叩见陛下。','臣在，恭听圣谕。']
},
/* 召对开场（任所有事：灾/乱/贼） */
zd_ctx:{
  gang:['陛下！臣正要来！${prov}如今${trouble}——地方官还在粉饰太平，臣看不下去！','陛下问${prov}？好，臣就说真话：${trouble}。再敷衍下去，要出大事！','臣从${prov}来。${trouble}——臣请陛下直面此事，莫听朝中那些太平歌！','${prov}的情形，邸报只写了三成。实情是：${trouble}。臣请陛下定夺！'],
  zhong:['陛下，臣正有本要奏——${prov}${trouble}，臣寝食难安。','臣心系${prov}：${trouble}。陛下若问臣，臣以为当务之急是稳住民心。','臣蒙陛下问及${prov}——实不相瞒，${trouble}。臣请陛下垂怜彼处子民。','臣日日所虑，就是${prov}：${trouble}。臣请旨办理。'],
  jian:['陛下！${prov}之事……呃，臣正要详奏。外间说${trouble}，其实……其实没那么严重，都是下面人夸大！','陛下问${prov}？放心，有臣在，出不了乱子。（他没敢说${trouble}四个字）','${prov}？好得很，好得很。……哦，陛下已经知道了？那、那臣正在想办法！','陛下明鉴：${prov}之事实情复杂，容臣慢慢……从长计议！'],
  yong:['陛下……${prov}之事，臣、臣正惶恐。${trouble}……臣不知如何是好，请陛下示下！','臣罪该万死！${prov}${trouble}，臣……臣没本事，求陛下另派能员！','陛下！${prov}${trouble}——臣夜夜睡不着觉，求陛下给臣指条明路！','臣……${prov}的事，臣不敢瞒，是${trouble}。臣无能，请陛下降罪。'],
  yuan:['陛下现在知道问${prov}了？${trouble}。臣早上一旬的折子，不知道被谁压下了！','${prov}${trouble}。哼，臣请拨的款呢？请调的兵呢？朝中诸公只顾着吵架！','陛下可算想起来了。${prov}${trouble}——臣孤掌难鸣，早已心力交瘁。','${trouble}。臣奏了三次，无人理会。今日陛下亲口问了，臣倒要看看办不办。'],
  chang:['回陛下：${prov}${trouble}，臣正在处置，不敢懈怠。','陛下问及${prov}——实有${trouble}，臣已会同僚属设法，容臣陆续奏报。','${prov}之事臣已知晓：${trouble}。臣请陛下宽心，臣尽力而为。','臣正欲奏报${prov}情形：${trouble}。请陛下训示。']
},
/* 温谕 */
zd_wen:{
  zhong:['（他眼圈一红，伏地叩首）陛下如此待臣，臣……臣粉身碎骨，不足报也！','陛下还记得臣的难处……臣还有什么话说？惟有竭尽全力，以报万一。','臣叩谢天恩。有陛下这句话，臣这心里，暖。','（他哽咽不能成语，只是连连叩首）'],
  gang:['（他一怔，显然没料到）……陛下。臣这人吃软不吃硬，陛下今日这番话，臣记一辈子。','臣本以为又要挨申饬。陛下……唉，臣这倔脾气，今后收着些便是。','陛下不以臣粗直见罪，反加温慰——臣，臣……臣谢恩！','（这位素来梗着脖子的硬臣，忽然就红了眼眶）'],
  jian:['（他眼泪说来就来）陛下！臣对陛下的一片心啊——陛下这样疼臣，臣就是死，也要死在陛下跟前！','陛下天恩！臣、臣无以为报，唯有……唯有以后「加倍用心」办事！','（他谢恩谢得情真意切，只是起身后悄悄打量你的神色）','陛下这话，臣要记在小本上，日日温习！'],
  yong:['（他激动得手足无措）陛下……陛下不怪臣无能，还这样宽慰臣……臣，臣……','臣叩谢天恩！陛下放心，臣虽然笨，但臣听话！','（他感激涕零，语无伦次）臣……臣一定好好办差！','陛下这么一说，臣心里……踏实多了。'],
  yuan:['（他显然意外，怔了半晌）……陛下这话，是真的？','哼，打一巴掌给个甜枣。……不过，这枣子，臣咽下了。','陛下今日怎么想起安抚臣了？（他嘴上刻薄，语气却软了下来）','（他沉默良久）臣……谢陛下。'],
  chang:['臣叩谢天恩。','陛下关怀，臣感激不尽。','（他伏地叩首）臣自当尽心，不负陛下。','谢陛下体恤。']
},
/* 斥责 */
zd_chi:{
  zhong:['（他伏地不起，汗出如浆）臣知罪！陛下骂得对，臣这就回去闭门思过！','陛下雷霆之怒，臣惊惶无地——臣错在何处，请陛下明示，臣立改！','臣有罪！（他没有辩解一句，只是叩首）','陛下息怒。臣……臣领责。'],
  gang:['（他猛地抬头）陛下！臣错在何处？！若臣真有错，臣认；若是没有——臣不服！','臣不敢辩。但臣要说：臣所作所为，对得起良心，对得起陛下！','斥责臣领受。只是臣有一问：陛下所责之事，是臣办的，还是旁人推到臣头上的？','（他咬着牙叩首）臣……领责。但臣保留上疏自辩之权。'],
  jian:['（他扑通跪倒，哭喊震天）臣罪该万死！陛下饶命啊！（他哭得响，眼里却没有泪）','是是是！都是臣的错！陛下骂得对，骂得好！臣这就改，这就改！','陛下息怒！臣愚钝，臣该死——求陛下看在臣多年苦劳的份上……','（他连连磕头，把头磕得砰砰响，一边偷眼看你气消了没有）'],
  yong:['（他吓得瘫软在地）陛、陛下饶命！臣再也不敢了！','臣有罪！臣该死！臣……臣……（他吓得说不出整话）','（他面无人色，只是发抖）','陛下息怒……臣、臣……臣叩头，臣叩头……'],
  yuan:['（他冷笑一声）陛下骂完了？臣这颗脑袋就在这里，陛下何时要，何时取。','好一个「申饬」。忠臣办差，有罪；小人逢迎，有功——臣领教了。','臣领责。（他面无表情，眼里却像结了冰）','骂吧。臣听着。反正这朝堂上，多的是会哄陛下开心的人。'],
  chang:['臣知罪，伏乞陛下宽宥。','（他伏地叩首）臣领责，回去即行整改。','臣惶恐。陛下所责，臣铭记于心。','臣……领旨谢罪。']
},
/* 试探（观其心迹） */
zd_tan:{
  zhong:['（他坦然迎上你的目光）陛下尽管试。臣一颗心，可剖白于天地。','陛下疑臣？（他惨然一笑）臣有妻有子，身家性命都在陛下手里，敢有二心？','臣明白陛下的意思。臣没有不可对人言之事——陛下问什么，臣答什么。','（他解下牙牌，双手奉上）臣的一切，陛下随时可查。'],
  gang:['（他直视你）陛下是在试臣？好啊。臣平生最恨的就是亏心事——陛下试得越狠，臣越高兴。','试探？不必。臣现在就掏心窝子：朝中${fac}那帮人，臣看不顺眼！这话臣敢当面说！','陛下疑心太重。（他这话几乎等于顶撞）不过……也罢，天子嘛。臣答便是。','臣没什么好藏的。陛下要试，臣敞开了让你试。'],
  jian:['（他眼珠子一转）陛下这话……是在考臣？哎呀，臣对陛下的心，比金子还真！','（他赌咒发誓，唾沫横飞）臣若有半点二心，天打雷劈！','陛下尽管试！臣行得正坐得端……（他说得响亮，眼神却飘忽不定）','（他额角见汗，笑容愈发谄媚）陛下说笑了，臣这等人，借他十个胆子也不敢……'],
  yong:['（他被这一试吓得魂不附体）陛、陛下！臣绝无二心！臣连一只鸡都不敢杀啊！','臣……臣……（他吓得只会重复）臣是好人，臣是好人……','（他伏在地上抖成一团）陛下明鉴，臣天大的胆子也不敢……','臣……陛下问什么，臣答什么，臣不敢撒谎……'],
  yuan:['（他盯着你看了很久）陛下是在试臣。……试吧。反正君臣之间，早就剩不下多少信了。','试探？呵。陛下若信臣，不必试；若不信，试了又有何用？','（他冷冷地）陛下想知道什么，直问便是。绕这样的弯子，累不累？','臣答了，陛下就信么？（他没有答，只是反问）'],
  chang:['（他略一迟疑，随即俯首）陛下所试之事，臣如实回奏。','臣不敢欺君。','陛下但问，臣知无不言。','（他躬身）臣听凭陛下查问。']
},
/* 许诺之对 */
zd_nuo:{
  zhong:['（他重重叩首）陛下金口玉言！臣……臣必不负今日之诺！','陛下许臣，臣铭刻五内！臣这厢立誓：${promise}未践之前，臣日夜不敢安枕！','天恩至此，臣复何言——唯有死力相报！','（他激动得声音发颤）臣……谢陛下！'],
  gang:['（他深深看了你一眼）陛下今日之诺，臣记下了。臣这人认死理——陛下不欺臣，臣这条命就是陛下的。','好！陛下痛快！臣也把话撂在这：臣必做出个样子，不叫陛下今日之诺落空！','（他抱拳一揖到地）君无戏言——臣信陛下！','臣谢陛下！陛下待臣以国士，臣必以国士报之！'],
  jian:['（他喜形于色，几乎蹦起来）谢陛下！谢陛下！陛下的大恩大德，臣生生世世……','陛下此话当真？！（他随即自觉失态，连忙伏地）臣、臣叩谢天恩！','（他谢恩谢得山响，心里已经在盘算${promise}到手之后的光景）','陛下圣明！臣定不负陛下厚望！（他笑得见牙不见眼）'],
  yong:['（他又惊又喜）臣、臣这样的驽钝，也配陛下如此……臣叩谢天恩！','陛下……臣、臣不知道该说什么好……臣一定努力！','（他感激得手足无措）臣……臣谢恩！','陛下这般抬举，臣就是熬干了心血，也要……也要对得起陛下！'],
  yuan:['（他盯着你的脸看了半晌）……陛下今日之诺，可算数？','臣谢恩。（他叩了头，补了一句）臣老了，禁不起再一次失望了。','（他的神色松动了一些）……好。臣就再信陛下一回。','陛下肯许臣，臣……（他别过脸去）臣领情。'],
  chang:['臣叩谢天恩，必不负陛下。','谢陛下隆恩。','（他伏地）臣谨记陛下之言。','陛下之恩，臣没齿难忘。']
},
/* 践约（兑现许诺时） */
promise_kept:{
  any:['【${name}私下对家人说】陛下金口玉言，说给臣的，真给了。这样的君上，值得卖命。','【${name}对人言】陛下没有忘记旧诺。君不负臣，臣安敢负君？','【${name}在私宅焚香北拜】陛下践诺了。士为知己者死，古人诚不我欺。']
},
/* 毁约（许诺过期未践） */
promise_broken:{
  any:['【${name}深夜独坐，自语】陛下答应过臣的……罢了。君上嘛，忘性总是大的。','【${name}对人冷笑】金口玉言？呵呵。陛下的话，听听就好，当真就输了。','【${name}把陛下的许诺记在了小本上，又狠狠划掉】君臣之间，不过如此。','【${name}心灰意冷】陛下负我。……这朝堂，还有什么可留恋的。']
},
/* 廷辩·攻方 */
tb_a:{
  gang:['【${name}出班，声震殿瓦】陛下！${facB}结党营私、祸乱朝政，臣有实据！今日不除此獠，国无宁日！','【${name}执笏而出】臣弹劾${facB}！桩桩件件，臣都写在这里——陛下请看，天下人请看！'],
  jian:['【${name}眼泪汪汪地出班】陛下……臣本不愿说的，可${facB}欺人太甚，臣实在咽不下这口气啊……','【${name}阴恻恻出班】臣有本奏。${facB}平日道貌岸然，背地里做的那些事……嘿嘿。'],
  zhong:['【${name}整冠出班】臣冒死进言：${facB}之势已成尾大，再不能坐视了！','【${name}出班】臣非为门户，实为国事——${facB}之所为，已伤国本！'],
  yong:['【${name}哆哆嗦嗦出班】臣、臣也弹劾${facB}……他们、他们实在太过分了……','【${name}小声】臣附议……${facB}确有过处……'],
  yuan:['【${name}冷笑出班】陛下不是想知道朝中什么样么？臣今日就说个明白：${facB}，蠹国之贼也！','【${name}出班】反正臣已经没什么可失去的了——弹劾${facB}，臣连名上奏！'],
  chang:['【${name}出班】臣弹劾${facB}，伏乞陛下圣断。','【${name}执笏】臣有本——参${facB}。']
},
/* 廷辩·守方 */
tb_b:{
  gang:['【${name}勃然出班】血口喷人！我${facB}行得正坐得端——${nameA}，你敢与我对质吗？！','【${name}怒极反笑】好得很！${nameA}要撕破脸，那便撕！我${facB}的事，桩桩可查！'],
  jian:['【${name}不慌不忙出班】陛下明鉴——${nameA}这是血口喷人呐。臣等一片忠心，唉，反遭构陷……','【${name}悠然出班】${nameA}急了。他急了，说明他心里有鬼。陛下圣明，自有公断。'],
  zhong:['【${name}正色出班】${nameA}所言，皆是门户之见！臣等对陛下之心，天日可表！','【${name}叩首】陛下！这是构陷！${nameA}公报私仇，其心可诛！'],
  yong:['【${name}吓得直摆手】不、不是这样的……${nameA}他胡说……陛下明鉴啊……','【${name}结结巴巴】臣等冤枉……冤枉啊……'],
  yuan:['【${name}淡淡出班】欲加之罪，何患无辞。${nameA}要咬人，让他咬。陛下看着办。','【${name}冷笑】狗咬狗罢了。陛下今日坐观成败，明日呢？'],
  chang:['【${name}出班】${nameA}所言不实，伏乞陛下明察。','【${name}叩首】臣等冤枉，请陛下圣断。']
},
/* ================= v207⑥ 二期新场合 ================= */
/* 被参自陈（贪墨/弹劾案发，当面对质） */
impeach:{
  zhong:['【${name}伏地】臣之过失，臣不敢辩——只求陛下容臣说完这几句：${ill}之事，臣有苦衷。','【${name}叩首，声哑】臣一生战战兢兢，今日被参，无话可说——但求陛下查，查到底，臣若有半分欺心，甘愿伏法。','【${name}捧出账册】臣任上往来账目在此，一针一线俱有去处——陛下派人查，臣在寓所候旨。'],
  gang:['【${name}出班，面不改色】参臣？好。臣倒要问问：臣办的这些事，得罪的是谁，高兴的又是谁？陛下明鉴。','【${name}冷笑】欲加之罪。臣行得正——倒是参臣的这位，臣这里也有几本账。','【${name}掸掸袖子】臣认。可臣认的是得罪人，不是认罪。${ill}之积弊，满朝谁不碰？单单参臣，陛下不觉得巧么？'],
  jian:['【${name}扑通跪下，泪如雨下】陛下！臣冤啊！臣对陛下的一片心，天可怜见！定是有人嫉妒臣得圣眷，构陷于臣啊！','【${name}连连叩首】臣该死！臣一时糊涂……可臣贪的那些……不，臣没收过！臣家里的东西，都是俸禄攒的！','【${name}哭倒在地】陛下饶命！臣上有八十老母……臣愿意退赃，愿意倾家赎罪！'],
  yong:['【${name}面无人色】臣、臣……陛下……臣什么都招，求陛下从轻发落……','【${name}抖如筛糠】是、是臣糊涂……臣再也不敢了……','【${name}瘫软在地】臣认罪，臣全认……只求别牵连家小……'],
  yuan:['【${name}昂首】参吧。臣早说过，这朝堂容不下说真话的人。今日之事，臣三个月前就算到了。','【${name}冷笑】臣倒了，参臣的人就干净了？陛下不妨把满朝都查查——看看谁先撑不住。','【${name}淡淡】臣不辩。辩也无用。陛下要臣这颗头，拿去便是——只望陛下记得今日。'],
  chang:['【${name}叩首】臣有失检点，甘愿领罪。','【${name}伏地】臣惶恐，听凭陛下处分。','【${name}出班】臣有负圣恩，无话可说。']
},
/* 临终遗言（讣闻附笔） */
deathbed:{
  zhong:['【弥留】臣……不能再事陛下了。${ill}未竟……陛下，保重……保重啊。','【遗疏】臣死之后，望陛下亲贤臣、远小人，慎终如始——臣九泉之下，犹望大明日月重光。','【执手言】陛下莫哭。臣这一辈子，值了——只恨不能再为陛下分忧十年。'],
  gang:['【最后本奏】臣将死矣，言无不尽：朝中 ${fac} 之患，在骨髓而不在肌肤——陛下若只治皮毛，臣死亦不瞑目！','【呕血书】臣无憾。文死谏，武死战——臣算是死在了该死的地方。','【苦笑】臣死了，那些人参臣的本章可以歇了……陛下，耳根清净之后，想想臣说过的话。'],
  jian:['【泣泪】陛下……臣舍不得陛下啊……臣死了，谁还在陛下跟前说好话……','【挣扎】臣的家产……都献给内帑……求陛下，给臣的儿孙留条活路……','【咽气前】臣一生……最得意的，就是伺候过陛下……这话，是真的……'],
  yong:['【气若游丝】臣……没本事……一辈子战战兢兢……好在没误过大事……','【遗言】儿孙自有儿孙福……臣只求个全尸归乡……','【喃喃】陛下……是个好人……就是太苦了……'],
  yuan:['【冷笑到最后】臣要死了，陛下该高兴了吧？……罢了。臣这辈子，快意过。','【遗笔】臣死之后，必有人弹冠相庆——陛下记住他们的脸。','【长叹】是非成败转头空……陛下，这江山，你好自为之。'],
  chang:['【安然】臣这一辈子，对得起俸禄。','【遗言】臣去矣——愿陛下圣体安康，愿天下太平。','【含笑】儿孙都到了……臣，先走一步。']
},
/* 翻旧账（恩怨账回引） */
mem_grace:{
  any:['臣没忘——陛下当年把臣从诏狱里捞出来，这条命就是陛下的。','陛下三年前温谕臣的那句「朕知卿」，臣刻在心上，一日不敢忘。','旁人只见陛下雷霆，臣记得的是雨露——贬所那两年，是陛下内帑赐的炭。','臣这身官服是陛下给的——当年满朝要治臣的罪，是陛下说「再看看」。']
},
mem_grudge:{
  any:['陛下还记得臣背上的廷杖疤么？臣记得——每回换衣裳都看得见。','臣不敢怨陛下。只是那年诏狱里的老鼠，至今还在臣梦里叫。','陛下当年许臣的话，臣等了三年——后来不等了。','臣家被抄那日，老母在堂——这笔账，臣不敢记，只是忘不掉。']
}
};

/* ---------- 台词填充与防重 ---------- */
function _fill(t, o, ctx){
  ctx = ctx||{};
  const prov = ctx.prov || o.post || '';
  return t.replace(/\$\{name\}/g, o.name||'').replace(/\$\{prov\}/g, prov||'地方')
    .replace(/\$\{ill\}/g, ctx.ill||'吏治').replace(/\$\{trouble\}/g, ctx.trouble||'民情汹汹')
    .replace(/\$\{promise\}/g, ctx.promise||'恩命').replace(/\$\{fac\}/g, o.faction||'朝中')
    .replace(/\$\{facB\}/g, ctx.facB||'彼党').replace(/\$\{nameA\}/g, ctx.nameA||'彼臣');
}
function dlgSay(scene, o, ctx){
  o._dlgLast = o._dlgLast||{};
  const p = dlgPersona(o);
  const cell = (DLG[scene]||{})[p] || (DLG[scene]||{}).any || DLG[scene] && DLG[scene].chang || [];
  const pool = cell.filter(t=>t!==o._dlgLast[scene]);
  const line = _fill((pool.length?pool:cell)[Math.floor(Math.random()*(pool.length?pool.length:cell.length))]||'', o, ctx);
  o._dlgLast[scene]=line;
  return line;
}
G.dlgSay = dlgSay; G.dlgPersona = dlgPersona; G.DLG_PERSONA_TXT = PERSONA_TXT; G.DLG = DLG;

/* ---------- 三、召对系统 ---------- */
/* v232 名臣姿态·桀骜难驯：才高而心未附、手又不净者（郑芝龙、左良玉之流），恩赏难以收心——
   温谕/践约收效减半；先翦其党羽（同党去位、下狱、身故至不足三人），方肯俯首。 */
G._jiaoa = o=>{
  if(!o) return false;
  if(o.id==='zheng' || o.id==='zzl' || o.id==='zuo') return true;   // 郑芝龙、左良玉辈——史有定评
  return (o.ability||0)>=75 && (o.loyalty===undefined?50:o.loyalty)<50 && (o.graft||0)>=40;
};
G._dangyuN = o=>{
  if(!o) return 0;
  const f = (o.faction||'').split('·')[0];
  if(!f || f==='中立') return 0;
  return (S.officials||[]).filter(x=>x.id!==o.id && !x.dead && !x.jailed && (x.faction||'').split('·')[0]===f && (x.loyalty===undefined?50:x.loyalty)>=55).length;
};
function _troubleOf(prov){
  if(!prov || !S.provinces || !S.provinces[prov]) return null;
  const d = S.provinces[prov];
  const reb = S.forces && S.forces.rebels && S.forces.rebels[prov];
  if(d.lostTo) return '半境沦陷，王师未复';
  if(reb && (reb.men||0)>=2) return '流寇啸聚，势成燎原';
  if((d.unrest||0)>=60) return '民心浮动，汹汹将变';
  if(d.disaster) return '灾荒连年，饿殍载道';
  if((d.unrest||0)>=40) return '民情不安，隐忧渐积';
  return null;
}
G.zhaodui = id=>{
  const o = (S.officials||[]).find(x=>x.id===id); if(!o || o.dead || o.jailed) return;
  if((S.energy||0)<2){ tip('精力不济——召对需凝神应对，且歇息。'); return; }
  if(o._zdQ===qk()){ tip('本季已召对过'+o.name+'——天语太频则亵，明季再叙。'); return; }
  S.energy-=2; o._zdQ=qk();
  const p = dlgPersona(o);
  const trouble = _troubleOf(o.post);
  let open;
  if(trouble){ open = dlgSay('zd_ctx', o, {prov:o.post, trouble}); }
  else if((o._grudge||0)>=2 && p!=='yuan'){ open = '（他绷着脸上来，行礼行得生硬）<br>' + G.dlgSayAs('zd_open', o, 'yuan', {}); }
  else if((o._grace||0)>=2 && p!=='zhong'){ open = '（他见了你，眉眼先松了下来，如见故人）<br>' + G.dlgSayAs('zd_open', o, 'zhong', {}); }
  else { open = dlgSay('zd_open', o, {}); }
  const _echo = G.dlgMemEcho(o);   // v207⑥：恩怨深者，开口先翻旧账
  if(_echo) open = '<i style="color:#8a6a3a">'+_echo+'</i><br><br>' + open;
  const personaTag = `<span style="color:#9a8a6a;font-size:12px">（观其神色：${PERSONA_TXT[p]}之辈）</span>`;
  // v232：桀骜难驯者示其党羽——恩赏难收其心，先翦其党
  const jiaoaWarn = (G._jiaoa(o) && G._dangyuN(o)>=3)
    ? `<div class="report" style="font-size:12.5px;color:#a03a2a">⚠ 此人桀骜难驯——其党羽翼 ${G._dangyuN(o)} 人尚布朝列，恩赏入耳不入心（收效减半）。欲收此獠，先翦其党。</div>`
    : (G._jiaoa(o) ? `<div class="report" style="font-size:12.5px;color:#6a8a3a">此人素称桀骜，然党羽已翦——正是收心之时。</div>` : '');
  const promiseWarn = o._promise ? `<div class="report" style="font-size:12.5px;color:#8a5a20">你曾许他「${o._promise.txt}」——约期余 ${o._promise.exp-qk()} 季。${o._promise.exp-qk()<=1?'<b style="color:#8a1f14">约期将届！</b>':''}</div>` : '';
  modal(`<h2>召对 · ${o.name}</h2>
    <div class="o-big"><img src="${portraitSrc(o.id,o)}" onerror="portraitOnErr(this,'${o.id}')" loading="lazy" decoding="async" alt=""></div>
    <div class="report" style="font-size:14px;line-height:1.8">${open}<br>${personaTag}</div>
    ${jiaoaWarn}
    ${promiseWarn}
    <button class="choice-btn" onclick="zdAct('${id}','wen')">温谕抚慰<span class="hint">好言相抚——忠心+3~6；奸猾之辈未必领情</span></button>
    <button class="choice-btn" onclick="zdAct('${id}','chi')">切责申饬<span class="hint">声色俱厉——庸懦者股栗思奋，亢直者或梗颈顶撞，怨望者离心更甚</span></button>
    <button class="choice-btn" onclick="zdAct('${id}','tan')">试探心迹<span class="hint">察其诚伪——窥其贪廉忠奸之实（贪墨显形），无好感损益</span></button>
    <button class="choice-btn" onclick="zdAct('${id}','nuo')">许之以诺<span class="hint">金口一诺——立约四季之内践之：践则大收其心，毁则寒心离心</span></button>
    <div style="text-align:center"><button class="btn small ghost" onclick="closeModal();openOfficial('${id}')">罢了，令其退下</button></div>`, '', 'openOfficial(\''+id+'\')');
};
G.zdAct = (id, kind)=>{
  const o = (S.officials||[]).find(x=>x.id===id); if(!o) return;
  const p = dlgPersona(o);
  if(kind==='nuo'){
    modal(`<h2>许 ${o.name} 何诺？</h2>
      <div class="report">君无戏言——诺既出口，四季之内当践。践之，其心大收；毁之，寒心更甚于不许。</div>
      <button class="choice-btn" onclick="zdPromise('${id}','sheng')">许以超擢进品<span class="hint">四季内为其【特擢进品】或升官加衔——践：忠心+10；毁：忠心-12</span></button>
      <button class="choice-btn" onclick="zdPromise('${id}','ren')">许以重任实缺<span class="hint">四季内授其外任或部阁之职——践：忠心+10；毁：忠心-12</span></button>
      <button class="choice-btn" onclick="zdPromise('${id}','bao')">许以保全宽待<span class="hint">四季内不敲打、不左迁其人——践：忠心+8；毁约敲打则忠心-15</span></button>
      <div style="text-align:center"><button class="btn small ghost" onclick="zhaodui('${id}')">收回成命</button></div>`, '', 'openOfficial(\''+id+'\')');
    return;
  }
  let line='', fx='';
  if(kind==='wen'){
    line = dlgSay('zd_wen', o, {});
    let gain = p==='jian' ? (Math.random()<0.5?1:2) : (3+Math.floor(Math.random()*4));
    let _jx = '';
    if(G._jiaoa(o) && G._dangyuN(o)>=3){ gain = Math.max(1, Math.floor(gain/2)); _jx = '（桀骜难驯，党羽尚众——恩入耳而不入心，收效减半；先翦其党方肯俯首）'; }   // v232
    o.loyalty = Math.min(100, (o.loyalty===undefined?50:o.loyalty)+gain);
    G.dlgMark(o,'grace',1);
    fx = '忠心+'+gain+(p==='jian'?'（此人领不领情，难说）':'')+_jx;
  }
  if(kind==='chi'){
    line = dlgSay('zd_chi', o, {});
    if(p==='gang' || p==='yuan') G.dlgMark(o,'grudge',1);   // 硬臣与怨臣，受责必记恨
    if(p==='yong'){ o.loyalty=Math.min(100,(o.loyalty||50)+1); o.ability=Math.min(95,(o.ability||50)+1); fx='其人股栗思奋——才能+1、忠心+1'; }
    else if(p==='gang'){ if(Math.random()<0.4){ o.loyalty=Math.max(0,(o.loyalty||50)-3); fx='其人梗颈不服——忠心-3'; } else { o.loyalty=Math.max(0,(o.loyalty||50)+1); fx='其人虽倔，倒吃这一套——忠心+1'; } }
    else if(p==='yuan'){ o.loyalty=Math.max(0,(o.loyalty||50)-5); S.partyHeat=Math.min(100,(S.partyHeat===undefined?20:S.partyHeat)+1); fx='离心更甚——忠心-5、党争+1'; }
    else if(p==='jian'){ o.graft=Math.max(0,(o.graft||0)-3); fx='其人暂敛——贪墨-3'; }
    else { o.loyalty=Math.max(0,Math.min(100,(o.loyalty||50)+(Math.random()<0.5?1:-1))); fx='立威之效，因人而异'; }
    if(o._promise && o._promise.type==='bao'){ o._promise=null; o.loyalty=Math.max(0,(o.loyalty||50)-15); fx+='　<b style="color:#8a1f14">你曾许其保全——毁约！忠心-15</b>'; line += '<br><br>（他退下时的背影，比进来时冷了十分）'; }
  }
  if(kind==='tan'){
    line = dlgSay('zd_tan', o, {fac:(o.faction||'').split('·')[0]});
    const gr = o.graft||0;
    const verdict = gr>=55 ? '此人贪墨已深（'+gr+'）——观其闪烁，浊乱可知' : gr>=35 ? '此人手不甚净（贪墨'+gr+'）——寻常宦态' : gr>=15 ? '此人大体清白（贪墨'+gr+'）' : '此人两袖清风（贪墨'+gr+'）——可用之材';
    fx = '察得底细：'+verdict+'　（'+PERSONA_TXT[p]+'之质）';
    o._probed = 1;
  }
  modal(`<h2>召对 · ${o.name}</h2>
    <div class="report" style="font-size:14px;line-height:1.8">${line}</div>
    <p style="color:#6a8a3a;font-size:13px;text-align:center">${fx}</p>
    <div style="text-align:center"><button class="btn small" onclick="closeModal();openOfficial('${id}')">知道了</button></div>`, '', 'openOfficial(\''+id+'\')');
  clamp(); save();
};
G.zdPromise = (id, type)=>{
  const o = (S.officials||[]).find(x=>x.id===id); if(!o) return;
  const txt = {sheng:'许以超擢进品', ren:'许以重任实缺', bao:'许以保全宽待'}[type];
  o._promise = {type, txt, exp: qk()+4};
  const line = dlgSay('zd_nuo', o, {promise:txt});
  o.loyalty = Math.min(100, (o.loyalty===undefined?50:o.loyalty)+2);
  modal(`<h2>金口已诺 · ${o.name}</h2>
    <div class="report" style="font-size:14px;line-height:1.8">${line}</div>
    <p style="color:#8a5a20;font-size:13px;text-align:center">诺曰「${txt}」——四季之内践之（忠心+2 已收；践约另有厚报，毁约寒心）</p>
    <div style="text-align:center"><button class="btn small" onclick="closeModal();openOfficial('${id}')">知道了</button></div>`, '', 'openOfficial(\''+id+'\')');
  S.log.push('召对'+o.name+'，'+txt);
  clamp(); save();
};
/* 践约钩：特擢/升官/外放/授部时调用——诺已践，大收其心 */
G.zdFulfill = (o, type)=>{
  if(!o || !o._promise || o._promise.type!==type) return false;
  o._promise = null;
  const _gain = (G._jiaoa(o) && G._dangyuN(o)>=3) ? 5 : 10;   // v232：桀骜者党羽未翦，践约亦半收
  o.loyalty = Math.min(100, (o.loyalty===undefined?50:o.loyalty)+_gain);
  G.dlgMark(o,'grace',2);
  const line = dlgSay('promise_kept', o, {});
  S.log.push(o.name+'感陛下践诺之信');
  if(typeof sgUnlock==='function') sgUnlock('sg_jinnuo');
  tip(line+'<br><b style="color:#6a8a3a">践约之信——'+o.name+'忠心+'+_gain+'</b>'+(_gain<10?'<br><span style="color:#a03a2a;font-size:12px">其人桀骜，党羽未翦——虽感圣信，心犹未全附</span>':''), 4600);
  return true;
};
/* 季结查约：过期未践——寒心 */
G.zdTick = report=>{
  (S.officials||[]).forEach(o=>{
    if(o.dead || o.jailed || !o._promise) return;
    if(o._promise.type==='bao' && qk()>=o._promise.exp){   // 保全之诺到期无毁=践
      o._promise=null; o.loyalty=Math.min(100,(o.loyalty||50)+8);
      report.push(dlgSay('promise_kept', o, {})+'（'+o.name+' 忠心+8）');
    } else if(qk()>=o._promise.exp){
      const line = dlgSay('promise_broken', o, {});
      o._promise=null; o.loyalty=Math.max(0,(o.loyalty||50)-12);
      G.dlgMark(o,'grudge',2);
      S.partyHeat=Math.min(100,(S.partyHeat===undefined?20:S.partyHeat)+1);
      report.push(line+'（'+o.name+' 寒心：忠心-12，朝野颇有物议）');
    }
  });
};
/* ---------- 四、廷辩（党争炽时两党魁当廷互劾） ---------- */
function _topFactions(){
  const cnt = {};
  (S.officials||[]).forEach(o=>{ if(!o.dead && !o.jailed){ const f=(o.faction||'中立').split('·')[0]; if(f!=='中立') cnt[f]=(cnt[f]||0)+1; } });
  return Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]);
}
G.tryTingbian = ()=>{
  if((S.partyHeat===undefined?20:S.partyHeat)<55) return false;
  if(S.flags && S.flags._tbCD && qk()<S.flags._tbCD) return false;
  if(Math.random()>0.4) return false;
  const tops = _topFactions(); if(tops.length<2) return false;
  const fa = tops[0], fb = tops[1];
  const poolA = (S.officials||[]).filter(o=>!o.dead&&!o.jailed&&(o.faction||'').indexOf(fa)===0);
  const poolB = (S.officials||[]).filter(o=>!o.dead&&!o.jailed&&(o.faction||'').indexOf(fb)===0);
  if(!poolA.length || !poolB.length) return false;
  const a = poolA[Math.floor(Math.random()*poolA.length)];
  const b = poolB[Math.floor(Math.random()*poolB.length)];
  S.flags._tbCD = qk()+3;
  const lineA = dlgSay('tb_a', a, {facB:fb});
  const lineB = dlgSay('tb_b', b, {nameA:a.name, facB:fb});
  if(typeof sgUnlock==='function') sgUnlock('sg_tingbian');
  memorial({tag:'廷辩 · 当廷互劾', title:fa+' 与 '+fb+' 当廷撕破了脸',
    body:`<div class="report">本日朝会，议及${['赈务','边饷','铨选','河工'][Math.floor(Math.random()*4)]}，两党一言不合，竟在御前撕破了脸：<br><br>${lineA}<br><br>${lineB}<br><br>两班大臣各自捋袖，朝堂之上，剑拔弩张。党争烈度 <b>${Math.round(S.partyHeat)}</b>——陛下如何处置？</div>`,
    choices:[
      {t:'左袒'+fa+'，斥'+fb+'无状', hint:fa+'弹冠相庆（其党忠心+3）· '+fb+'怀恨（其党忠心-5）· 党争+4——拉一派打一派，火只会更旺', fn:()=>{
        (S.officials||[]).forEach(o=>{ if(o.dead||o.jailed)return; const f=(o.faction||'').split('·')[0]; if(f===fa)o.loyalty=Math.min(100,(o.loyalty||50)+3); if(f===fb)o.loyalty=Math.max(0,(o.loyalty||50)-5); });
        S.partyHeat=Math.min(100,(S.partyHeat||20)+4); tip('你扶着'+fa+'压了'+fb+'一头。朝堂暂静，暗流更急。'); clamp(); save(); checkStory(); }},
      {t:'左袒'+fb+'，斥'+fa+'生事', hint:fb+'称快（其党忠心+3）· '+fa+'衔怨（其党忠心-5）· 党争+4', fn:()=>{
        (S.officials||[]).forEach(o=>{ if(o.dead||o.jailed)return; const f=(o.faction||'').split('·')[0]; if(f===fb)o.loyalty=Math.min(100,(o.loyalty||50)+3); if(f===fa)o.loyalty=Math.max(0,(o.loyalty||50)-5); });
        S.partyHeat=Math.min(100,(S.partyHeat||20)+4); tip('你反手扶了'+fb+'。'+fa+'一党，自此衔怨。'); clamp(); save(); checkStory(); }},
      {t:'各罚俸半年，俱令退下', hint:'两党各-2忠心 · 党争-6 · 皇威+1——和稀泥也是帝王术', fn:()=>{
        (S.officials||[]).forEach(o=>{ if(o.dead||o.jailed)return; const f=(o.faction||'').split('·')[0]; if(f===fa||f===fb)o.loyalty=Math.max(0,(o.loyalty||50)-2); });
        S.partyHeat=Math.max(0,(S.partyHeat||20)-6); S.authority=Math.min(100,(S.authority===undefined?65:S.authority)+1);
        tip('各打五十大板。两党都骂你，但朝堂安静了——党争烈度-6。'); clamp(); save(); checkStory(); }},
      {t:'廷杖为首二人，以儆效尤', hint:a.name+'、'+b.name+' 各杖二十（忠心-8）· 两党股栗 · 党争-10 · 文官-3——威立了，怨也结了', fn:()=>{
        a.loyalty=Math.max(0,(a.loyalty||50)-8); b.loyalty=Math.max(0,(b.loyalty||50)-8);
        G.dlgMark(a,'grudge',2); G.dlgMark(b,'grudge',2);   // 杖疮好医，心结难解
        S.partyHeat=Math.max(0,(S.partyHeat||20)-10); S.wenguan=Math.max(0,(S.wenguan||50)-3);
        S.log.push('廷杖'+a.name+'、'+b.name+'，以息廷辩');
        tip('廷杖之下，两派俱栗。朝堂肃然——只是杖疮好医，心结难解。（'+a.name+'、'+b.name+' 忠心-8，党争-10，文官-3）'); clamp(); save(); checkStory(); }}
    ]});
  return true;
};

/* ================= v188② 对话系统二期 =================
   一、新场合：出师饯行 sendoff / 凯归 return_win / 败归 return_lose / 朝会廷对 court_memo。
   二、记忆网：o._grace 知遇账、o._grudge 记恨账——温谕践约记恩，廷杖毁约记仇；
      召对开场因之分流：记恨深者绷脸上来，知遇深者如见故人。
   三、廷对入朝会队列：每季朝会三成五有臣工出班陈奏，人格与恩怨皆见于辞色。 */
DLG.sendoff = {
  zhong:['臣此去，不捣贼巢，誓不生还。陛下且宽心，专等臣的捷报。','陛下，臣去也。边关之事，臣以死任之——只盼朝中勿生掣肘。','臣行囊里只有陛下的诏书和一口刀。贼不平，臣不归。'],
  gang:['臣只讨陛下一句：将在外，君命有所不受——既然用臣，就请信臣到底。','臣此去若败，提头来见；若胜——请陛下记住今日是谁出的征。','丑话说在前：臣打臣的仗，朝中若有人扯后腿，臣的刀可不认人。'],
  jian:['陛下放心！臣定为陛下「好好」打这一仗——只是军中粮饷……嘿嘿，还请陛下多多关照。','臣拜谢天恩！出师之费、犒赏之银，臣先替三军将士谢过陛下！','臣去也！（他摩拳擦掌，眼睛瞟的却是兵部的饷册）'],
  yong:['臣、臣才薄，恐负重托……但君命在身，臣不敢不去。','臣去。只是敌势甚大，臣若回不来……求陛下照拂臣的家小。','臣领命。（他手在抖，铠甲穿得歪歪扭扭）'],
  yuan:['朝中坐而论道的多，临阵的又是臣。也罢，臣去就是。','臣此去生死有命——只是臣若死了，不知朝中诸公，肯不肯为臣掉一滴泪。','打好了是诸公运筹之功，打败了是臣无能——臣懂，臣去。'],
  chang:['臣拜将出征，敢不尽力。','臣去也，陛下保重圣躬。','臣领尚方，即日启行。']
};
DLG.return_win = {
  zhong:['臣幸不辱命。此皆陛下洪福、将士用命，臣不敢居功。','臣只愿边疆早靖，解甲归田——功名利禄，非臣所求。','仗打赢了，死难的弟兄却回不来了。臣请陛下先恤死者，再论功臣。'],
  gang:['臣说过会赢，陛下信了吧？——仗打完了，该赏的，请陛下别忘。','捷报是真的，首级是真的，臣的命也是真捡回来的。陛下，臣不要虚衔。','臣把仗打完了。朝中那些说臣必败的，现在可以闭嘴了。'],
  jian:['陛下！臣九死一生，就为今日能在丹墀之下，亲耳听陛下一声「好」！','臣托陛下天威，侥幸得胜——这都是陛下圣明，臣不过是跑跑腿！（他心里在算封赏几何）','胜了！胜了！陛下洪福齐天！臣这点微功，全凭陛下天纵圣明！'],
  yong:['臣、臣回来了……臣没给陛下丢脸……','（他风尘满面，甲胄未解）臣……侥幸，胜了。','臣回来了。一路上，臣就怕回来见不着陛下……'],
  yuan:['臣回来了。打赢了——朝中想必又有人睡不着了。','仗是前线打的，功是朝中分的。臣先说好：臣的弟兄们，一个都不能少。','臣回来了。这次没人能说臣是侥幸了吧？……算了，他们爱怎么说怎么说。'],
  chang:['臣凯旋复命，叩谢天恩。','臣托陛下洪福，克敌而还。','臣已肃清来犯之敌，特来缴旨。']
};
DLG.return_lose = {
  zhong:['臣无能，丧师辱国——请陛下治臣之罪，臣毫无怨言。','败了。臣对不起战死的弟兄，更对不起陛下。臣请罪。','臣愿领一切处分。只求陛下勿因臣一败，弃了进取之志。'],
  gang:['败了就是败了，臣不找借口。要杀要剐，臣领；若还让臣带兵，臣必雪此耻！','臣输了。但臣看清了贼人的虚实——再给臣一旅之师，臣必报此仇！','臣无面目见陛下。可臣不服气——此败非战之罪，是粮！是援！'],
  jian:['陛下！非臣不努力——实在是粮饷不济、友军不救啊！臣冤枉……','臣有罪！但陛下明鉴：贼势十倍于我，臣能全师而还，已是……已是侥幸！','（他哭得声嘶力竭）臣对不起陛下！只是、只是这败仗，也不全是臣的错啊……'],
  yong:['臣罪该万死……臣、臣对不起那些战死的儿郎……','（他伏地不起，只是发抖）臣败了……臣该死……','臣没脸回来……可臣不回来，弟兄们的尸骨就没人收了……'],
  yuan:['臣早说过，朝中无人知兵。今日之败，非战之罪。','败了。陛下要治罪便治吧——反正替罪的人，从来都是臣。','臣在阵前拼命，朝中在背后拆台。这仗，神仙也赢不了。'],
  chang:['臣丧师而还，伏地待罪。','臣有负陛下重托，请陛下降罪。','臣兵败归来，无言可辩，唯领罪耳。']
};
DLG.court_memo = {
  gang:['【${name}出班，声震殿瓦】陛下！古人云：文官不爱钱，武官不惜死，则天下太平——臣请陛下看看今日之朝，爱钱者何其多！','【${name}执笏直奏】封侯非我意，但愿海波平。臣请陛下专心辽东，莫听朝中清谈误国！','【${name}亢声】家事国事天下事，事事关心——可如今朝中诸公，关心的只有门户！臣痛心！'],
  zhong:['【${name}出班】陛下宵衣旰食，臣等敢不尽心？臣请陛下保重圣躬——陛下一人之安，系天下之安。','【${name}奏】臣闻主忧臣辱，主辱臣死。边事未靖，臣等食不甘味——愿陛下节劳，社稷之福。','【${name}出班】臣惟知八个字：鞠躬尽瘁，死而后已。陛下但有驱策，臣万死不辞。'],
  jian:['【${name}出班，满面红光】陛下圣明！自我陛下临朝，四海归心，形势一片大好！','【${name}谄奏】陛下德配天地！臣以为当加尊号、修宫室，以彰圣德！','【${name}出班】臣夜观天象，紫微大亮——此乃陛下圣德之征啊！'],
  yong:['【${name}小声出班】臣、臣有本……各地灾情，臣以为……该赈一赈……','【${name}踌躇半晌】臣……臣无事，臣只是……陛、陛下万安。','【${name}细声】臣附议……列位大人说得都对……'],
  yuan:['【${name}冷奏】臣有一问：辽东用兵这些年，银子花了几千万——陛下可见过一城一池回来？','【${name}出班】朝中皆言贼易平，臣请言贼何以不平——无饷也。饷从何来？陛下问过太仓么？','【${name}淡淡】臣无话可说。说了也没人听，听了也没人办。'],
  chang:['【${name}出班】臣有本奏：各处漕粮盐课之数，请户部核明回奏。','【${name}奏】臣请整饬驿站、清核兵籍，以节糜费。','【${name}出班】臣请陛下敕谕百官：各修职业，毋得推诿。']
};
/* 指定人格取词（记忆网分流用） */
G.dlgSayAs = (scene, o, persona, ctx)=>{
  o._dlgLast = o._dlgLast||{};
  const cell = (DLG[scene]||{})[persona] || (DLG[scene]||{}).any || [];
  if(!cell.length) return dlgSay(scene, o, ctx);
  const pool = cell.filter(t=>t!==o._dlgLast[scene+'@'+persona]);
  const line = _fill((pool.length?pool:cell)[Math.floor(Math.random()*(pool.length?pool.length:cell.length))]||'', o, ctx);
  o._dlgLast[scene+'@'+persona]=line;
  return line;
};
/* 记忆网：知遇/记恨 + 恩怨明细账（v207⑥）
   明细 kind：zhang廷杖 yu诏狱 chao抄家 broken毁约 jiu捞人 keep践约 wen温谕
   明细只记档，grace/grudge 总账照旧一恩销一怨 */
G.dlgMark = (o, kind, n)=>{
  if(!o) return;
  const MEM_TXT = {zhang:'受过廷杖', yu:'下过诏狱', chao:'被抄过家', broken:'被你毁过约', jiu:'你把他从狱中捞过', keep:'你践过约', wen:'受过温谕'};
  if(MEM_TXT[kind]){
    o._mem = o._mem||{};
    o._mem[kind] = (o._mem[kind]||0)+1;
  }
  if(kind==='grace' || kind==='jiu' || kind==='keep' || kind==='wen'){ o._grace=(o._grace||0)+(n||1); o._grudge=Math.max(0,(o._grudge||0)-1); }   // 一恩销一怨
  else { o._grudge=(o._grudge||0)+(n||1); o._grace=Math.max(0,(o._grace||0)-1); }
};
/* 翻旧账：恩怨够深时，召对/廷对前先翻出一句旧账（三成概率） */
G.dlgMemEcho = o=>{
  if(!o || o.dead) return '';
  if((o._grudge||0)>=2 && Math.random()<0.3) return G.dlgSayAs('mem_grudge', o, 'any', {});
  if((o._grace||0)>=2 && Math.random()<0.3) return G.dlgSayAs('mem_grace', o, 'any', {});
  return '';
};
/* 临终遗言：讣闻附笔——恩怨定其临终辞色 */
G.dlgLastWords = o=>{
  if(!o) return '';
  const p = (o._grudge||0)>=2 ? 'yuan' : (o._grace||0)>=2 ? 'zhong' : dlgPersona(o);
  return G.dlgSayAs('deathbed', o, p, {});
};
/* 被参自陈：贪墨/弹劾案发时的当堂一句 */
G.dlgImpeachLine = o=>{
  if(!o) return '';
  return dlgSay('impeach', o, {});
};
/* 饯行：在职官员为将出征——临行一语 */
G.dlgSendoffLine = o=>{
  if(!o) return '';
  const p = (o._grudge||0)>=2 ? 'yuan' : (o._grace||0)>=2 ? 'zhong' : dlgPersona(o);
  return G.dlgSayAs('sendoff', o, p, {});
};
/* 凯归/败归：主帅之语（official 为在职官员时才有） */
G.dlgReturnLine = (o, win)=>{
  if(!o) return '';
  const p = (o._grudge||0)>=2 ? 'yuan' : dlgPersona(o);
  return G.dlgSayAs(win?'return_win':'return_lose', o, p, {});
};
/* 朝会廷对：一位臣工出班——恩怨深者，辞色自见 */
G.dlgCourtMemoItem = ()=>{
  const pool = (S.officials||[]).filter(o=>!o.dead&&!o.jailed&&!o.post);
  const cand = pool.length?pool:(S.officials||[]).filter(o=>!o.dead&&!o.jailed);
  if(!cand.length) return null;
  const o = cand[Math.floor(Math.random()*cand.length)];
  const p = (o._grudge||0)>=2 ? 'yuan' : (o._grace||0)>=2 ? 'zhong' : dlgPersona(o);
  const line = G.dlgSayAs('court_memo', o, p, {});
  const _echo = G.dlgMemEcho(o);   // v207⑥：恩怨深者，奏事前先翻旧账
  return {id:'tingdui_'+qk(), tag:'廷对 · 御前奏事', title:o.name+' 出班有本', from:PERSONA_TXT[p]+'之辈',
    text:'<div class="report">朝班未散，'+o.name+'（'+(o.pos||'在朝')+'）出班执笏：<br><br>'+(_echo?('<i style="color:#8a6a3a">'+_echo+'</i><br><br>'):'')+line+'</div>',
    choices:[
      {t:'温言答之', hint:'好言抚慰——其人忠心+2，群臣称温厚', fn:()=>{ o.loyalty=Math.min(100,(o.loyalty===undefined?50:o.loyalty)+2); G.dlgMark(o,'grace',1); tip(o.name+'叩首称谢，退回班中。'); clamp(); save(); }},
      {t:'知道了，令其退下', hint:'不置可否', fn:()=>{ tip(o.name+'躬身退回班中。'); clamp(); save(); }}
    ]};
};
})();
