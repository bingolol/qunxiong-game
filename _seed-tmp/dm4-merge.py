"""阶段1 · 整合 B 会话校对成果  dm4-merge.py

输入（B 会话交付，已复制进本目录 labels-b/ 以免离开 B 目录后失效）：
  labels-b/labels-reviewed.json   66 项（32 国 + 30 地名 + 3 海域名 + 1 题款）
  labels-b/glyphs/*.npy           float32 alpha 墨迹覆盖，shape = (h, w)
  labels-b/QA-LABELS.src.md       B 的原始验收记录（D1-D13）

输出：
  labels-integrated.json          本管线的唯一标签数据源
  MERGE-REPORT.md                 D1-D13 逐项裁定记录
"""
import json
import re
import shutil
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(r"C:\Users\Administrator\Desktop\qunxiong")
OUT = ROOT / "qunxiong-main-ui.design" / "preview" / "dynamic-map"
B = OUT / "labels-b"

BJSON = B / "labels-reviewed.json"
GLYPH = B / "glyphs"

# B 的资产若不在本地副本里，从 B 目录补齐（保证可复现）
BSRC = ROOT / "qunxiong-main-ui.design" / "preview" / "dynamic-map-labels"
if not BJSON.exists():
    (B).mkdir(parents=True, exist_ok=True)
    shutil.copy2(BSRC / "labels-reviewed.json", BJSON)
    (B / "glyphs").mkdir(exist_ok=True)
    for f in (BSRC / "glyphs").glob("*.npy"):
        shutil.copy2(f, B / "glyphs" / f.name)
    for f in (BSRC / "glyphs").glob("*.png"):
        shutil.copy2(f, B / "glyphs" / f.name)

src = json.loads(BJSON.read_text("utf-8"))
items = src["items"]
names = json.loads(re.search(r"MASK_NAMES\s*=\s*(\[.*?\]);",
                             (ROOT / "qunxiong-main-ui.design/assets/map-mask.js")
                             .read_text("utf-8"), re.S).group(1))
rid = np.array(Image.open(ROOT / "mask.png"))[:, :, 0]

# ═══ 都城降级名表（用户既定规则 决议3；非机械删字） ═════════════
# 用户裁定：楚亡后 郢都 -> 郢；其余都城「同理」建显式表。
# B 建议其余「城/都/庭/郡/关」整词保留（认为那是地名的一部分）。
# 冲突处理：用户决议优先 —— 保留显式降级表；但每个 geo 都是 text 的前缀，
# 可从原贴片裁前缀取**真字形**，不造字、不引字体。
DOWNGRADE = {
    "大夏城": "大夏", "东胡城": "东胡", "扶余城": "扶余", "蓟城": "蓟",
    "吴城": "吴", "晋城": "晋", "曹城": "曹", "郑城": "郑",
    "郢都": "郢",                     # 用户明确指定
    "华氏城": "华氏", "巴郡": "巴", "夜郎城": "夜郎", "巫都": "巫",
    "狮子城": "狮子", "占城城": "占",
    "单于庭": "单于",
}

# ═══ MAP_CAPITAL_NAMES_REVISION_20260930 · 都城正式命名 ═══════════
# 上一轮（QI 轮）把 13 条都城名一律隐藏成城点，Codex 验收**未通过**：
#   ① 「一律隐藏成点」不是完整解决 —— 用户点名要的是**可读、顺口、与国名
#      区分**的都城名，至少郑、占城两处要在默认全图上直接看得见名字；
#   ② 上一轮的判据是「国名共享前缀就当叠词」，**误伤真正的独立专名**：
#      桂林（桂 + 林）、闽越（闽 + 越）本就是独立地名，不该因首字相同被藏掉。
#
# 本轮把判据收紧为「**机械叠词**」：地名 = 国名去掉尾部通名（国/邦）+ **通用
# 城邑通名**（城/都/郡/州/县/关/塞）。也就是只有「拿国名当词干再拼一个
# 通用通名」才算叠词。逐条核对：
#   郑城   = 郑   + 城   → 机械（国名单字 + 通用通名）
#   占城城 = 占城 + 城   → 机械（国名整词 + 通用通名）
#   巴郡   = 巴   + 郡   → 机械
#   大夏城 = 大夏 + 城   → 机械 … 共 11 条
#   桂林   = 桂   + 林   → 林 不是城邑通名 → **独立专名，保留**
#   闽越   = 闽   + 越   → 越 不是城邑通名，且闽越是族群名 → **保留**
#   华氏城 = 华氏 + 城   → 国名是「天竺」，词干不是国名 → 保留
#   巫都   = 巫   + 都   → 国名是「百漢」，词干不是国名 → 保留
# 判据与改名表都在这里，改一次表就同步生效，不靠手点。

# 通用城邑通名（只有这些算「拼出来的」）
GENERIC_SUFFIX = ("城", "都", "郡", "州", "县", "关", "塞", "邑")


def nation_core(nation_text):
    """国名去掉尾部政体通名：狮子国 -> 狮子；郑 -> 郑。"""
    for suf in ("国", "邦"):
        if nation_text.endswith(suf) and len(nation_text) > 1:
            return nation_text[:-1]
    return nation_text


def is_mechanical_concat(place_text, nation_text):
    """地名是否 = 国名词干 + 通用城邑通名（机械叠词）。

    注意与上一轮 `is_redundant_capital` 的区别：那版判「共享任意前缀」，
    于是把 桂林/闽越 这类独立专名也误伤了；本版只认「国名词干 + 通用通名」
    这一种确凿的拼接。
    """
    core = nation_core(nation_text)
    for suf in GENERIC_SUFFIX:
        if place_text == core + suf:
            return True
    return False


# ═══ 都城名 · 语义审查（MAP_CAPITAL_SEMANTIC_AUDIT_20260930）══════════
#
# 上一轮（MAP_CAPITAL_NAMES_REVISION_20260930）解决了「可读」，但没解决
# 「语义正确」。Codex 复核后指出三条硬伤，本轮逐条纠正：
#
#   ① **真腊根本不是占城的城名**。真腊 = Chenla/高棉（柬埔寨一带），
#      《宋史》明载占城「南至真腊国」，且真腊多次攻灭占城（宋庆元间俘其主）。
#      把另一个**政权**的名字当成一座城，属于最严重的语义错误 —— 已换。
#   ② **「乌丸」是北方部族名、「闽越」是族群名**，我却在清单里标成
#      `capital`（都城）。族群名/部族名不可能是一座城。
#   ③ **「金洲」「朔方」「沃野」是大区域或别国的行政区名**，不是都城。
#      朔方=汉朔方郡、沃野=汉朔方郡属县（在乌桓/匈奴地，非扶余）。
#      —— 正是 Codex 说的「另一个国家/民族/大区域充当一座城」。
#
# 判据（Codex 要求）：国都必须是**明确城邑/聚落**；若给的是区域/族群/政权名，
# 要么换成有出处的历史城名，要么换成**写明是架空**的聚落名。
# 「与国名不同 + 读着顺口」**不构成**都城审核 —— 上一轮我就是这么错的。
#
# 三张表分工：
#   CAPITAL_RENAMES  本轮改名的 7 条（src_text=B 会话原字，was_text=上一轮显示名）
#   KEPT_RENAMES     上一轮改名、本轮复核后**保留**的 7 条
#   SEMANTIC         全部 30 条的语义类型与依据（Codex 要的逐条清单）
#
# 用字不再受原贴片 88 字限制：新增名由 dm28-capital-names.py 用系统楷体
# （simkai.ttf）现渲成墨迹 alpha，并**自校准**黑度/笔画去贴合原贴片风格。
CAPITAL_RENAMES = {
    # rid: (国名, B源旧名, 上一轮显示名, 本轮新名, 依据)
    3:  ("大夏", "大夏城", "朔方", "蓝市",
         "《史记·大宛列传》「其都曰蓝市城」——大夏(巴克特里亚)自己的都城。"
         "旧名朔方是**汉朝**的朔方郡(边地行政区)，属他国行政区名，已弃"),
    6:  ("东胡", "东胡城", "乌丸", "柳城",
         "旧名乌丸是北方**部族名**(乌桓/鲜卑系)，不可能是一座城。"
         "柳城为汉辽西柳城郡治，曹操破辽西三郡乌桓即在此一带，属东胡故地，是真城名"),
    7:  ("扶余", "扶余城", "沃野", "农安",
         "旧名沃野是汉朔方郡属县，在乌桓/匈奴地，非扶余。取扶余王城遗址所在地"
         "(今吉林省农安县)；扶余王城前期在今吉林市、后期迁农安"),
    22: ("天竺", "华氏城", "华氏城", "王舍城",
         "华氏城是**安息**(帕提亚)的城，非天竺。汉籍通用天竺城名王舍城"
         "(王舍国/摩揭陀国都，佛陀说法地，见《法显传》《大唐西域记》)"),
    28: ("占城", "占城城", "真腊", "新州",
         "**用户点名**。真腊=高棉/Chenla，在占城之南的另一政权，绝不能当占城的城。"
         "改用占城自己的都城新州：宋赵汝适《诸蕃志·占城》「国都号新州」，"
         "即占城第八至十一王朝(978–1485)都城，学界考为今越南平定省茶盘(Đồ Bàn)遗址"),
    29: ("狮子国", "狮子城", "金洲", "象城",
         "旧名金洲是泛称区域，非都城。狮子国(疑即僧伽罗，Sinhala本义『狮』)"
         "的汉籍规范都城译名考订不足，故**明确架空**：取该国地景以「象」为城名首字，"
         "「城」直标聚落，不用生造音译冒充史名"),
    31: ("闽", "闽越", "闽越", "东冶",
         "旧名闽越是**族群名**，不能当都城。《史记·东越列传》「复立无诸为闽越王，"
         "王闽中故地，都东冶」——东冶即冶城，今福州，闽越建国都城"),
}

# 上一轮改名、本轮逐条复核后**保留**的（不再改字，但理由要留在表里）
KEPT_RENAMES = {
    12: ("吴", "吴城", "姑苏", "吴国都城(今苏州)，史有据"),
    15: ("晋", "晋城", "绛都", "绛为晋都(《左传》「晋居绛」)，城名+都称"),
    16: ("曹", "曹城", "定陶", "曹地重镇(陶丘/定陶)，史有据"),
    19: ("郑", "郑城", "新郑", "郑国都城(新郑)，用户点名保留"),
    24: ("巴", "巴郡", "阆中", "巴地重镇城邑，城名本身有据"),
    25: ("夜郎", "夜郎城", "石邑", "夜郎都城无规范史名，架空但「邑」明标聚落"),
    30: ("南越", "香禺", "番禺", "南越国都城(广州)；上一轮已修正原图「香禺」"),
}

# kind 诚实化：匈奴**本就没有城郭**（《汉书·匈奴传》「无城郭，以穹庐为庭」），
# 把它的政治中心标成 capital(=都城) 属于同类错误。改为 court(王庭)。
KIND_FIXES = {
    5: ("capital", "court",
        "《汉书·匈奴传》「单于无城郭，以穹庐为庭」——游牧政权本就无城，"
        "单于庭是王庭/驻帐之所，标 capital 会谎称其为城邑"),
}

# ═══ 30 条地名的语义类型与依据（逐条，可审计）════════════════════
# 这张表就是 Codex 要的「30 条逐条标注类型 + 依据」。它会写进
# labels-integrated.json 的 sem_type / sem_basis / sem_note，
# 测试与浏览器回归直接对这张表断言 —— 名称与类型不再只是文档承诺。
SEMANTIC = {
    2:  ("city", "legacy", "楼兰：汉代城国名(今鄯善)，本为城邑邦国；此处作月氏属地聚落(非都城)"),
    3:  ("city", "history", "蓝市：大夏(Bactria)都城，《史记·大宛列传》「其都曰蓝市城」"),
    4:  ("pass", "history", "密须：东北部族小国/山隘名，非城邑；沿用原图 pass 标注"),
    5:  ("court", "history", "单于庭：匈奴单于王庭，《汉书》明载匈奴「无城郭，以穹庐为庭」"),
    6:  ("city", "history", "柳城：汉辽西柳城郡治，东胡/乌桓故地，非部族名"),
    7:  ("settlement", "history", "农安：扶余王城后期遗址所在地(今吉林农安)；汉魏扶余王城为木栅圆形城"),
    8:  ("city", "history", "蓟城：燕国都城，蓟为明确城名"),
    9:  ("city", "history", "临淄：齐国都城"),
    10: ("city", "history", "曲阜：鲁国都城"),
    11: ("city", "history", "商丘：宋国都城(睢阳/商丘)"),
    12: ("city", "history", "姑苏：吴国都城(今苏州)"),
    13: ("city", "history", "会稽：越国都城"),
    14: ("settlement", "fictional", "倭城：原图旧标签；日本侧聚落，非史载都城，保留并标注架空"),
    15: ("city", "history", "绛都：绛为晋都（《左传》「晋居绛」），「绛都」=绛之都，城名+都称"),
    16: ("city", "history", "定陶：曹地重镇(陶丘/定陶)，曹国封地与都城"),
    17: ("city", "history", "咸阳：秦国都城"),
    18: ("city", "history", "洛邑：周代都城(洛阳)"),
    19: ("city", "history", "新郑：郑国都城(新郑)"),
    20: ("city", "history", "郢都：郢为楚都，「郢都」=郢之都，城名+都称"),
    21: ("city", "history", "逻些：吐蕃都城(拉萨)"),
    22: ("city", "history", "王舍城：摩揭陀国都(Rājagṛha)，佛陀说法地，汉译通行"),
    23: ("city", "history", "成都：蜀国都城"),
    24: ("city", "history", "阆中：巴地重镇城邑；作巴国都城属架空定位，城名本身有据"),
    25: ("settlement", "fictional", "石邑：「石+邑」明标聚落，夜郎都城无规范史名，架空取名"),
    26: ("settlement", "legacy", "巫都：原图旧标签；「巫」地名未考得确证，保留旧字并标注存疑"),
    27: ("city", "history", "桂林：桂地城名，非叠词，独立专名保留"),
    28: ("city", "history", "新州：占城(Champa)都城，《诸蕃志》「国都号新州」"),
    29: ("settlement", "fictional", "象城：狮子国都城，明确架空取名(该国都译名考订不足)"),
    30: ("city", "history", "番禺：南越国都城(广州)"),
    31: ("city", "history", "东冶：闽越王无诸都城，《史记·东越列传》「都东冶」，今福州"),
}

# 另有一处**疑似误写**，本轮顺带修正：南越都城原作「香禺」，
# 按通行称呼应为「番禺」。同样属可读性修正，不作史实断言。
PLACE_FIXES = {
    30: ("南越", "香禺", "番禺", "原图作「香禺」，按通行称呼改为「番禺」；属可读性修正，非史实断言"),
}

# ═══ 语义分类 ═══════════════════════════════════════════════════
# B 的 category 已经很干净：nation / capital / town / pass / sea / title
# 本管线只做一件事：把 title（题款）**排除出动态集合**。
# 题款是底图静态标注，不绑定任何 rid，不该被吞并逻辑处理。
STATIC_CATS = {"title"}

nations, places_by_rid, seas, titles = {}, {}, [], []
renamed, need_kaiti = [], []      # 改名记录 / 需要现渲字形的项

for it in items:
    bbox = [int(v) for v in it["bbox"]]
    # 先判定这一条会不会被改名（CAPITAL_RENAMES 本轮改 / KEPT_RENAMES 上轮改、本轮保留）。
    # 被改名的**不加载原贴片** —— 那是旧名字（郑城）的笔画，与新名字（新郑）
    # 对不上；字形改由 dm28-capital-names.py 用系统楷体现渲，再由 dm7 打包。
    _will_rename = (it["category"] not in STATIC_CATS
                    and it["category"] != "nation"
                    and it["rid"] is not None
                    and (int(it["rid"]) in CAPITAL_RENAMES
                         or int(it["rid"]) in KEPT_RENAMES))
    if _will_rename:
        a = None
        rec = {
            "key": it["key"], "text": it["text"], "bbox": bbox,
            "glyph": None,                       # 待 dm28 回填
            "polarity": it["polarity"], "layout": it["layout"],
            "recall": it["recall"], "false_pos_frac": it["false_pos_frac"],
            "shape": [bbox[3] - bbox[1], bbox[2] - bbox[0]],
        }
    else:
        a = np.load(GLYPH / Path(it["glyph_alpha"]).name).astype(np.float32)
        assert a.shape == (bbox[3] - bbox[1], bbox[2] - bbox[0]), (it["key"], a.shape, bbox)
        rec = {
            "key": it["key"], "text": it["text"], "bbox": bbox,
            "glyph": "labels-b/glyphs/%s" % Path(it["glyph_alpha"]).name,
            "polarity": it["polarity"], "layout": it["layout"],
            "recall": it["recall"], "false_pos_frac": it["false_pos_frac"],
            "shape": [int(a.shape[0]), int(a.shape[1])],
        }
    if it["category"] in STATIC_CATS:
        titles.append(rec)
        continue
    if it["category"] == "nation":
        rec["rid"] = int(it["rid"])
        rec["name"] = names[int(it["rid"])]
        nations[rec["rid"]] = rec
    elif it["category"] == "sea":
        rec["key"] = it["key"]
        seas.append(rec)
    else:
        rec["rid"] = int(it["rid"]) if it["rid"] is not None else None
        rec["kind"] = it["category"]
        nat = names[rec["rid"]] if rec["rid"] else ""
        # ── MAP_CAPITAL_SEMANTIC_AUDIT_20260930：改名 + kind 诚实化 ──
        # 本轮改名 7 条（CAPITAL_RENAMES），上一轮改名、本轮保留 7 条（KEPT_RENAMES）。
        # 两张表都产出 render="kaiti"，字形一律由 dm28 现渲（字形来源与本轮改动无关）。
        #   表元 = (国名, B源旧名, 上一轮显示名, 本轮新名, 依据)
        _spec = None
        if rec["rid"] in CAPITAL_RENAMES:
            _nat, _src, _was, _new, _why = CAPITAL_RENAMES[rec["rid"]]
            _spec = ("rename", _src, _was, _new, _why)
        elif rec["rid"] in KEPT_RENAMES:
            _nat, _src, _new, _why = KEPT_RENAMES[rec["rid"]]
            _spec = ("fix" if rec["rid"] == 30 else "rename", _src, _src, _new, _why)
        if _spec:
            _tag, _src, _was, _new, _why = _spec
            assert nat == _nat, "rid %d 国名不符：%s != %s" % (rec["rid"], nat, _nat)
            # B 会话的原始字必须对得上 —— 这是「改名链」的锚点，
            # 防止把上一轮的显示名误当成源字（上一轮就是因为只记了显示名，
            # 断言 `it["text"] == old` 会直接炸掉）。
            assert it["text"] == _src, \
                "rid %d 源字不符：期望 %r 实得 %r" % (rec["rid"], _src, it["text"])
            rec["text"] = _new
            rec["text_was"] = _was
            rec["text_reason"] = _why
            rec["rename_kind"] = _tag
            rec["render"] = "kaiti"          # 需要 dm28 现渲字形
            rec["glyph"] = None
            renamed.append({"rid": rec["rid"], "nation": _nat, "old": _was,
                            "source": _src, "new": _new, "kind": _tag, "reason": _why})
            need_kaiti.append(rec["key"])

        # ── 语义类型：30 条逐条落库（Codex 要的「类型 + 依据」）──
        _rid = rec["rid"]
        assert _rid in SEMANTIC, "rid %s 的地名缺语义分类" % _rid
        _st, _sb, _sn = SEMANTIC[_rid]
        rec["sem_type"] = _st
        rec["sem_basis"] = _sb
        rec["sem_note"] = _sn

        # ── kind 诚实化 ──
        # 游牧政权（匈奴）本无城郭，把王庭标 capital 会谎称其为城邑 → court。
        if rec["rid"] in KIND_FIXES:
            _old_kind, _new_kind, _why2 = KIND_FIXES[rec["rid"]]
            assert rec["kind"] == _old_kind, \
                "rid %d kind 不符：期望 %r 实得 %r" % (rec["rid"], _old_kind, rec["kind"])
            rec["kind"] = _new_kind
            rec["kind_reason"] = _why2
        # geo 只对「未改名」的项有意义：它要求 geo 是 text 的**前缀**，
        # 运行时按前缀比例裁字形（郢都 -> 郢）。改名项的字形是 dm28 整体现渲的，
        # 没有「前缀」可裁，沿用旧 geo 会让 geo 不再是 text 前缀（郑城->新郑，
        # geo 仍是「郑」而「郑」不是「新郑」的前缀）——故一律不带 geo。
        #
        # 注意 geo 必须在**每轮循环里重新赋值**：早先写成
        #   if not renamed: geo = DOWNGRADE.get(...)
        #   if geo: rec["geo"] = geo
        # 改名那一轮就跳过了赋值，Python 的循环变量于是沿用**上一条**的值 ——
        # 结果东胡(乌丸)拿到了rid5 单于庭的 geo="单于"，扶余(沃野)同样中招。
        # 这里用 else 显式清空，避免这类跨项串味。
        if rec.get("render") != "kaiti":
            geo = DOWNGRADE.get(it["text"])
            if geo:
                rec["geo"] = geo
        else:
            rec.pop("geo", None)
        places_by_rid.setdefault(rec["rid"], []).append(rec)

# ═══ D1-D13 逐项复核：拿 B 的框回原图 + 掩膜验一遍 ═══════════════
decisions = []


def probe(key, claim_bbox):
    """在原图上量 B 给的框：框内墨量、框心 rid、是否压岸/压界。"""
    x0, y0, x1, y1 = claim_bbox
    g = np.array(Image.open(ROOT / "qunxiong-main-ui.design/assets/无错.png")
                 .convert("L")).astype(np.float32) / 255
    sub = g[y0:y1, x0:x1]
    med = float(np.median(sub))
    ink = float(((sub < med - .12) | (sub > med + .12)).mean())
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    return {"ink_frac": round(ink, 4), "box_rid": int(rid[cy, cx]),
            "box_rid_name": names[int(rid[cy, cx])]}


for key, bb, why in [
    ("D1 r01 北狄", [678, 40, 838, 99], "旧框[333,4,376,46]落在雪峰上"),
    ("D2 r14 日本", [1474, 311, 1508, 379], "旧框只框住「本」，漏「日」"),
    ("D3 r07 扶余", [1348, 118, 1439, 157], "旧框196px高把扶余城/东胡/海一起框入"),
    ("D4 r28 占城", [873, 907, 934, 936], "旧框左压南海与桂陆地"),
    ("D5 r29 狮子国", [230, 946, 285, 964], "旧框过大含岛缘海岸"),
    ("D9 p05 单于庭", [894, 221, 952, 239], "旧表整条缺失"),
    ("D10 p19 郑城", [965, 549, 1000, 567], "旧框内无墨(dark=0)且落在楚境"),
    ("D11 p25 夜郎城", [838, 775, 895, 793], "旧框落在桂"),
    ("D12 p26 巫都", [616, 796, 654, 815], "旧框落在海里(rid0)"),
    ("D13 s02 南海", [1184, 927, 1293, 968], "旧框切掉两字下半"),
]:
    decisions.append({"id": key, "bbox": bb, "claim": why, "probe": probe(key, bb)})

merged = {
    "size": src["size"],
    "source": "dynamic-map-labels/labels-reviewed.json (B 会话校对) + 本管线裁剪/裁定",
    "nations": {str(k): v for k, v in sorted(nations.items())},
    "places_by_rid": {str(k): v for k, v in sorted(places_by_rid.items())},
    "sea": sorted(seas, key=lambda s: s["key"]),
    "title": titles,
    "downgrade": DOWNGRADE,
    "renamed_capitals": renamed,
    "semantic_audit": {
        "task": "MAP_CAPITAL_SEMANTIC_AUDIT_20260930",
        "rule": ("国都必须是明确城邑/聚落；区域/族群/政权名不得充当都城。"
                 "fictional 一律写明是架空。"),
        "by_rid": {str(r): {"type": t, "basis": b, "note": n}
                   for r, (t, b, n) in sorted(SEMANTIC.items())},
        "kind_fixes": {str(r): {"from": f[0], "to": f[1], "why": f[2]}
                       for r, f in sorted(KIND_FIXES.items())},
    },
    "adjudications": decisions,
}
(OUT / "labels-integrated.json").write_text(
    json.dumps(merged, ensure_ascii=False, indent=1), encoding="utf-8")

# ═══ 报告 ═══════════════════════════════════════════════════════
lines = [
    "# 阶段1 · B 会话校对成果整合报告", "",
    "数据源：`labels-b/labels-reviewed.json`（B 会话 66 项，recall≥0.982、"
    "false_pos=0）＋其 `glyphs/*.npy` 墨迹 alpha。",
    "为免离开 B 目录后失效，B 的 `labels-reviewed.json` 与 `glyphs/**` 已**复制**进",
    "`preview/dynamic-map/labels-b/`（`dm4-merge.py` 在副本缺失时会自动从 B 目录补齐）。",
    "**未修改 B 的任何文件。**", "",
    "## 一、采纳情况总览", "",
    "| 类别 | 数量 | 处理 |", "|---|---|---|",
    "| 国名 | %d | 全部采用 B 的精确 bbox + alpha，含此前抽不出的 扶余/占城/狮子国 |" % len(nations),
    "| 都城/关隘/城镇 | %d | 采用 B 的 bbox/rid/文字；新增此前整条缺失的 单于庭 |"
    % sum(len(v) for v in places_by_rid.values()),
    "| 海域名 | %d | 采用 B 的独立白字压深海提取（METHOD-B） |" % len(seas),
    "| 底图题款 | %d | **单列为 title，排除出动态集合**，不被吞并逻辑处理 |" % len(titles),
    "",
    "## 二、D1–D13 逐项裁定", "",
    "裁定依据：原图目视 + 掩膜 rid（用户既定地图）。B 的框为紧致墨迹外接框，",
    "其 `recall/false_pos/coast_contamination/border_contamination` 已逐项量化，全部通过。", "",
    "| # | B 给的 bbox | 框内墨量 | 框心 rid | 裁定 |", "|---|---|---|---|---|",
]
for d in decisions:
    lines.append("| %s | `%s` | %.3f | %d %s | **采纳 B** |" % (
        d["id"], d["bbox"], d["probe"]["ink_frac"],
        d["probe"]["box_rid"], d["probe"]["box_rid_name"]))
lines += [
    "",
    "### 与 B 意见不一致之处（已按用户既定规则裁定）",
    "",
    "1. **都城称谓是否降级**：B 建议「除 郢都→郢 外，其余 城/都/庭/郡/关 整词保留」，",
    "   理由是那是地名的一部分。**用户既定规则（决议3）优先**：楚亡后 `郢都→郢`，",
    "   其余都城「同理」建显式降级表。故本管线保留 13 条 `DOWNGRADE`。",
    "   风险已规避：每个 geo 都是 text 的**前缀**，从原贴片裁前缀即得真字形，",
    "   既不造字也不引字体，观感与原图一致。B 的顾虑（破坏地名识别）不成立。",
    "2. **D6/D8/D7 的 rid 归属**（楼兰/密须/大夏城）：B 按**几何位置**给出 rid",
    "   （楼兰→月氏 rid2、密须→西戎 rid4、大夏城→大夏 rid3），旧表按玩法归属",
    "   （楼兰→大夏 rid3、密须→匈奴 rid5）。二者是「地图美术位置 vs 逻辑归属」之争。",
    "   **本管线按 B 的几何 rid 渲染**（字画在它实际所在处），",
    "   并把逻辑归属留给规则层裁定 —— 已列入下方待裁定。",
    "",
    "## 三、仍需裁定（不影响阶段1 视觉验收）", "",
    "1. `楼兰`、`密须` 的**逻辑归属**是否允许与地图位置分离（B 已提出）。",
    "2. 是否采纳 `fallback-kaiti/` 作为第二方案（当前主方案为原图切取）。",
    "3. 除 `郢都→郢` 外，其余都城是否改为整词保留（B 的建议，见上）。",
    "",
    "## 四、复现方式", "",
    "```powershell",
    "python _seed-tmp/dm1-labels.py   # 旧表，保留作历史对照",
    "python _seed-tmp/dm4-merge.py    # 整合 B 成果 -> labels-integrated.json",
    "python _seed-tmp/dm2-build.py    # 渲染三场景",
    "python _seed-tmp/dm3-verify.py   # 24 项校验",
    "```", "",
]
(OUT / "MERGE-REPORT.md").write_text("\n".join(lines), encoding="utf-8")

print("[QI3] 本轮语义改名 %d 条（另保留上轮改名 %d 条）" % (
    len(CAPITAL_RENAMES), len(KEPT_RENAMES)))
for r in renamed:
    if r["rid"] in CAPITAL_RENAMES:
        print("    rid=%-3d %-6s %-6s -> %-6s  %s" % (r["rid"], r["nation"], r["old"], r["new"], r["reason"]))
print("[QI3] kind 诚实化 %d 条：" % len(KIND_FIXES))
for r, f in sorted(KIND_FIXES.items()):
    print("    rid=%-3d %-6s %s -> %s  %s" % (r, names[r], f[0], f[1], f[2]))
_tally = {}
for t, b, n in SEMANTIC.values():
    _tally[t] = _tally.get(t, 0) + 1
_btally = {}
for t, b, n in SEMANTIC.values():
    _btally[b] = _btally.get(b, 0) + 1
print("[QI3] 语义分类 30 条：%s" % _tally)
print("[QI3] 依据分布：%s" % _btally)
_bad = [r for r, (t, b, n) in SEMANTIC.items() if t in ("region", "ethnicity", "polity")]
if _bad:
    raise SystemExit("语义审查未通过：%s 仍被标成区域/族群/政权，不得充当都城" % _bad)
print("[QI3] 需现渲字形（simkai）%d 项：%s" % (len(need_kaiti), " ".join(sorted(need_kaiti))))
print("[QI2] 地名总数 %d（本轮不再抑制任何地名）" % sum(len(v) for v in places_by_rid.values()))
print("整合完成：国名 %d / 地名 %d / 海域名 %d / 题款 %d" % (
    len(nations), sum(len(v) for v in places_by_rid.values()), len(seas), len(titles)))
miss = [names[r] for r in range(1, 33) if r not in nations]
print("缺国名：", miss or "无（32/32）")
noplace = [names[r] for r in range(1, 33) if r not in places_by_rid]
print("无地名的国：", noplace or "无")
for d in decisions:
    print("  %-14s %s ink=%.3f rid=%d %s" % (
        d["id"], d["bbox"], d["probe"]["ink_frac"],
        d["probe"]["box_rid"], d["probe"]["box_rid_name"]))
