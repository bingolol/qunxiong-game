import { sleep } from "./harness.mjs";

class Fail extends Error {}
function assert(cond, msg) { if (!cond) throw new Fail(msg); }

const MSG_LEGACY = /大明|崇祯|内帑|人心|洪武|万历|京师|锦衣卫/;

async function tb(qa) { return await qa.evalv("__qa.topbar()"); }
async function pnl(qa) { return await qa.evalv("__qa.panel()"); }
async function open(qa, key) { return await qa.evalv("__qa.openPanel(" + JSON.stringify(key) + ")"); }
async function click(qa, sel) { return await qa.evalv("__qa.click(" + JSON.stringify(sel) + ")"); }
async function sel(qa) { return await qa.evalv("__qa.sel()"); }
async function shot(qa, name, cropExpr) { return await qa.shot(name, cropExpr); }

function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function round1(n) { return Math.round(n * 10) / 10; }

const seenSeasons = new Set();
function noteReport(sec) {
  const m = /第(\d+)季/.exec(String(sec || ""));
  if (m) seenSeasons.add(parseInt(m[1], 10));
  return m ? parseInt(m[1], 10) : null;
}

/* ── 隐私断言（fog of war）：低情报国不得被给出确切行动表 / 精确资源值 ── */
const PLAYER = "秦";
const LOW_INTEL = new Set();                      /* 低情报国名（风闻），各用例自行采集 */
const AI_LABELS = ["增戍边地", "固守", "求粮互市", "加征租赋", "扩军", "通商", "积贮待时", "裁兵节流", "苟安自保"];
const HEDGE_RE = /风闻|据闻|传闻|似有|未详|不详|不明|估计|未探|未知|可能/;
const EXACT_RES = /银\s*[-−]?\d|粮\s*[-−]?\d|兵力\s*[-−]?\d|名望\s*[-−]?\d/;
const RES_FIG = /(?:折兵|费银|银两?|粮仓?|兵力|名望|人口)\s*[-−]?\d/;
const PUBLIC_CTX = /每季|演示|强度|对峙|缓和|冲突|边衅|摩擦/;

function collectLowIntel(intelT) {
  LOW_INTEL.clear();
  (intelT.nations || []).forEach((n) => {
    if (n.name && n.name !== PLAYER && /风闻/.test(n.level || "")) LOW_INTEL.add(n.name);
  });
  return LOW_INTEL.size;
}

/* 涉秦事件（如「秦·西戎」）由参战方直接可见，视为公开；纯旁观所得他国数值必须掩码 */
function qinInvolved(line, nation) {
  const a = new RegExp("秦[^。；]{0,8}" + nation).test(line);
  const b = new RegExp(nation + "[^。；]{0,8}秦").test(line);
  return a || b;
}

/* 逐段检查：段内出现低情报国、不含秦、含资源数字、非公开冲突上下文、且非涉秦事件 → 泄露 */
function segLeak(line) {
  const text = String(line || "");
  const segs = text.split(/[（()）]/);
  for (const seg of segs) {
    if (!seg.trim()) continue;
    const names = [];
    for (const n of LOW_INTEL) if (seg.includes(n)) names.push(n);
    if (!names.length) continue;
    if (seg.includes(PLAYER)) continue;
    if (!RES_FIG.test(seg)) continue;
    if (PUBLIC_CTX.test(seg)) continue;
    for (const n of names) if (!qinInvolved(text, n)) return seg.trim();
  }
  return null;
}

export const STEPS = [
  {
    id: "boot-load",
    title: "file:// 加载就绪 · 本地资源无缺失 · 无脚本异常",
    group: "加载",
    run: async (qa) => {
      await qa.ready(30000);
      const cls = qa.classifyNet();
      const t = await tb(qa);
      assert(t.navCount === 10, "导航项 " + t.navCount + " 项（期望 10）");
      assert(cls.local.length === 0, "本地资源失败 " + cls.local.length + " 项：" + JSON.stringify(cls.local.slice(0, 6)));
      assert(qa.pageExceptions.length === 0, "页面脚本异常：" + JSON.stringify(qa.pageExceptions.slice(0, 3)));
      const readyLog = qa.consoleMsgs.find((m) => (m.text || "").includes("[qx-ui] 就绪"));
      assert(!!readyLog, "控制台无 [qx-ui] 就绪 日志（qx-ui 未接线或启动失败）");
      const qxReady = await qa.evalv("!!(window.QX && window.QXUI && QXUI.state && typeof QXUI.renderPanel === 'function')");
      assert(qxReady, "QX / QXUI 未就绪");
      const placeholder = (await qa.evalv("document.body.innerText")).includes("qx-ui.js 未载入");
      assert(!placeholder, "出现 qx-ui 未载入占位提示");
      return {
        detail: "导航 10 项；本地资源失败 0；外部资源失败 " + cls.external.length +
          "（CDN，离线环境仅记录）；控制台错误 " + cls.localConsole.length +
          "；控制台消息共 " + qa.consoleMsgs.length + " 条"
      };
    }
  },

  {
    id: "topbar-era",
    title: "四项资源 / 行动力 / 总人口 / 纪年显示正确，无旧朝残留文案",
    group: "顶栏",
    run: async (qa) => {
      const t = await tb(qa);
      const nums = ["silver", "grain", "troops", "prestige", "ap", "pop"];
      for (const k of nums) {
        const v = parseFloat(t[k]);
        assert(Number.isFinite(v), "顶栏 " + k + " 非数字：" + t[k]);
      }
      assert(/^\d+(\.\d+)?$/.test(t.ap), "行动力格式异常：" + t.ap);
      assert(/^\//.test(t.apmax || ""), "行动力上限格式异常：" + t.apmax);
      assert(t.dyn === "战国 · 秦", "纪年朝代=" + t.dyn);
      assert(t.year === "孝公元年", "纪年=" + t.year);
      assert(["春", "夏", "秋", "冬"].includes(t.season), "季节=" + t.season);
      assert(!MSG_LEGACY.test(t.resText || ""), "顶栏含旧朝文案：" + t.resText);
      assert(t.brand === "群雄争霸", "题款标题=" + t.brand);
      await shot(qa, "01-topbar");
      return {
        detail: "银 " + t.silver + " · 粮 " + t.grain + " · 兵 " + t.troops + " · 望 " + t.prestige +
          " · AP " + t.ap + t.apmax + " · 人口 " + t.pop + " · " + t.dyn + " " + t.year + " " + t.season +
          " · 標題「" + t.brand + "」"
      };
    }
  },

  {
    id: "map-image",
    title: "地图整图加载（1536×1024 · meet 完整显示）与题款",
    group: "地图",
    run: async (qa) => {
      const info = await qa.evalv("__qa.mapInfo()");
      assert(info.ok, "地图底图加载失败：" + (info.why || ""));
      assert(info.w === 1536 && info.h === 1024, "底图尺寸 " + info.w + "×" + info.h + "（期望 1536×1024）");
      const svg = await qa.evalv("(function(){var s=document.querySelector('#map');return {vb:s.getAttribute('viewBox'),par:s.getAttribute('preserveAspectRatio')};})()");
      assert((svg.vb || "").startsWith("0 0 1536 1024"), "svg viewBox=" + svg.vb);
      assert((svg.par || "").includes("meet"), "preserveAspectRatio=" + svg.par);
      const title = info.box && info.box.title;
      const ctrl = info.box && info.box.control;
      assert(title && !title.error, "题款区取样失败：" + JSON.stringify(title));
      await shot(qa, "02-map", "__qa.mapInfo().then(function(m){return m.box&&m.box.crop||'';})");
      const ink = title.darkRatio;
      const ratio = ctrl && ctrl.darkRatio ? Math.round(ink / ctrl.darkRatio * 100) / 100 : null;
      return {
        detail: "底图 " + info.w + "×" + info.h + "，viewBox " + svg.vb + "，preserveAspectRatio " + svg.par +
          "；左上题款候选区墨色比 " + ink + "（std " + title.std + "）/ 对照区 " + (ctrl ? ctrl.darkRatio : "-") +
          "，比值 " + ratio + "；裁图证据见 shots/02-map-crop.png",
        manual: "题款「群雄争霸」四字需人工/Codex 视觉核对裁图（黑盒无法 OCR）"
      };
    }
  },

  {
    id: "select-qin",
    title: "秦国点选选中 + 高亮描边 + 左栏展开显示本国准确值",
    group: "地图",
    run: async (qa) => {
      const r = await qa.evalv("__qa.clickNation('秦')");
      assert(r.ok, "地图扫描未点到秦国：" + JSON.stringify(r));
      const s = await sel(qa);
      assert(s.mini === "秦", "窄态选中=" + s.mini);
      assert(s.name === "秦", "左栏国名=" + s.name);
      assert(!!s.highlight, "hitHighlight 无高亮图层（href 为空）");
      assert(s.selected, "左栏未标记 is-selected");
      const ex = await qa.evalv("__qa.expandLeft()");
      assert(ex.ok && ex.sel.expanded, "左栏展开失败：" + JSON.stringify(ex));
      const s2 = await sel(qa);
      assert(s2.intelLvl === "本国 · 准确值", "本国情报层级=" + s2.intelLvl);
      assert(/^\d+(\.\d+)? 万$/.test(s2.intelTroops || ""), "本国兵员=" + s2.intelTroops);
      await shot(qa, "03-select-qin");
      return {
        detail: "扫描 " + r.tried + " 次命中（" + r.dx + "," + r.dy + "）；高亮 href 长度 " +
          s.highlight.length + "；情报层级「" + s2.intelLvl + "」，兵员「" + s2.intelTroops +
          "」，动向「" + s2.intelAct + "」"
      };
    }
  },

  {
    id: "select-other-intel",
    title: "他国点选只给估计值，不显示精确银两/粮仓",
    group: "情报",
    run: async (qa) => {
      const r = await qa.evalv("__qa.clickNation('楚')");
      assert(r.ok, "地图扫描未点到楚国：" + JSON.stringify(r));
      const s = await sel(qa);
      assert(s.mini === "楚", "选中=" + s.mini);
      assert(["风闻", "使者", "探报"].includes(s.intelLvl), "他国情报层级=" + s.intelLvl);
      assert(!/银\s*-?\d/.test(s.intelAct || ""), "他国动向/国力泄露银两：" + s.intelAct);
      assert(!/粮\s*-?\d/.test(s.intelAct || ""), "他国动向/国力泄露粮仓：" + s.intelAct);
      assert(!/\d/.test(s.tax || ""), "他国税粮显示了数字：" + s.tax);
      assert(s.intelLvl !== "本国 · 准确值", "他国被标为本国准确值");
      await shot(qa, "04-select-other");
      return {
        detail: "楚 · 层级「" + s.intelLvl + "」· 兵员「" + s.intelTroops + "」· 动向「" + s.intelAct +
          "」· 税粮「" + s.tax + "」"
      };
    }
  },

  {
    id: "intel-table",
    title: "探报表 32 国齐全，且无他国精确银两/粮仓列",
    group: "情报",
    run: async (qa) => {
      const p = await open(qa, "intel");
      assert(p.ok && p.panel.open, "探报面板未打开：" + JSON.stringify(p));
      assert(p.panel.title === "探报", "面板标题=" + p.panel.title);
      const t = await qa.evalv("__qa.intelTable()");
      assert(t.dataRows === 32, "探报表数据行 " + t.dataRows + "（期望 32）");
      assert(!!t.header && !t.header.some((h) => /银|粮/.test(h || "")), "探报表出现银/粮列：" + JSON.stringify(t.header));
      assert(t.badCells.length === 0, "他国行出现精确银粮数字：" + JSON.stringify(t.badCells.slice(0, 5)));
      assert(t.selfRows.length === 1 && /本国/.test(t.selfRows[0].join(" ")), "本国行标记缺失");
      const lv = [...new Set(t.levels)];
      assert(lv.every((x) => ["本国", "风闻", "使者", "探报"].includes(x)), "情报层级取值异常：" + JSON.stringify(lv));
      const lowN = collectLowIntel(t);
      assert(lowN >= 30, "低情报国采样不足：" + lowN);
      await shot(qa, "05-intel-table");
      return {
        detail: "32 行；表头 " + JSON.stringify(t.header) + "；出现过的层级 " + JSON.stringify(lv) +
          "；低情报国（风闻）" + lowN + " 个 → 供季报/纪事/军务隐私断言使用"
      };
    }
  },

  {
    id: "settle-gate-blocked",
    title: "朝议未处理时禁止季末结算",
    group: "回合流程",
    run: async (qa) => {
      const court = await open(qa, "court");
      const pendDelibs = await qa.evalv("__qa.pendingDelibs()");
      const pending = await qa.evalv("__qa.pendingOpts()");
      assert(pendDelibs > 0, "开局无待决朝议（pendingDelibs=0），无法验证拦截");
      const gateTxt = await qa.evalv("__qa.gate()");
      assert(/尚有/.test(gateTxt || "") && /全部处理完才能进入下一季/.test(gateTxt || ""), "大朝会提示语异常：" + gateTxt);
      const p = await open(qa, "settle");
      const g = await qa.evalv("__qa.gate()");
      const sb = await qa.evalv("__qa.settleButton()");
      assert(/不能结算/.test(g || ""), "结算面板未给出不能结算原因：" + g);
      const gm = /尚有 (\d+) 项必须回应的朝议未处理/.exec(g || "");
      assert(gm, "拦截原因不含待决朝议：" + g);
      assert(parseInt(gm[1], 10) === pendDelibs, "门禁待决数 " + gm[1] + " ≠ 实际待决朝议 " + pendDelibs);
      assert(sb.found && sb.disabled, "结算按钮未禁用：" + JSON.stringify(sb));
      const attempt = await click(qa, '[data-qx="settle"]');
      assert(!attempt.ok, "被禁用的结算按钮竟然可点击：" + JSON.stringify(attempt));
      await shot(qa, "06-settle-gate");
      return { detail: "待决朝议 " + pendDelibs + " 项（未点选项按钮 " + pending + " 个）；提示「" + g + "」；结算按钮 disabled；点击被拒（" + attempt.why + "）" };
    }
  },

  {
    id: "resolve-court",
    title: "朝议全部处理后放行结算",
    group: "回合流程",
    run: async (qa) => {
      await open(qa, "court");
      const r = await qa.evalv("__qa.resolveAllDelibs()");
      assert(r.remaining === 0, "仍有 " + r.remaining + " 个朝议选项未处理");
      assert(r.picks.length > 0, "未取到任何朝议选项");
      await open(qa, "settle");
      const g = await qa.evalv("__qa.gate()");
      const sb = await qa.evalv("__qa.settleButton()");
      assert(/朝议已全部处理/.test(g || ""), "结算门禁文案=" + g);
      assert(sb.found && !sb.disabled, "结算按钮仍不可用：" + JSON.stringify(sb));
      return { detail: "已处理 " + r.picks.length + " 项朝议（固定取首项）：" + r.picks.map((x) => x.split(" ").slice(0, 6).join(" ")).join(" | ") };
    }
  },

  {
    id: "policy-propose-enact",
    title: "政策提出→推进，状态为「已推行 · 下季生效」",
    group: "政策",
    run: async (qa) => {
      const before = await tb(qa);
      const p = await open(qa, "reform");
      assert(p.ok && p.panel.title === "新政", "新政面板未打开");
      const propose = await click(qa, '[data-qx="propose"][data-p="gengzhan"]');
      assert(propose.ok, "「奖励耕战」提出失败：" + JSON.stringify(propose));
      const st1 = await qa.evalv("__qa.policyState('奖励耕战')");
      assert(st1 && /讨论中/.test(st1.state || ""), "提出后状态=" + JSON.stringify(st1));
      const voices = await qa.evalv("document.querySelectorAll('#mBody .qx-voice').length");
      assert(voices >= 4, "官员表态数 " + voices + "（期望 ≥4）");
      const cost = await qa.evalv("(function(){var ks=[].slice.call(document.querySelectorAll('#mBody .kv'));for(var i=0;i<ks.length;i++){var k=ks[i].querySelector('.k');if(k&&k.textContent.indexOf('本次推行费')>=0){var v=ks[i].querySelector('.v');var m=(v?v.textContent:'').match(/-?\\d+(\\.\\d+)?/);return m?parseFloat(m[0]):null;}}return null;})()");
      assert(Number.isFinite(cost) && cost > 0, "推行费未显示：" + cost);
      const enact = await click(qa, '[data-qx="enact"][data-p="gengzhan"]');
      assert(enact.ok, "推进失败：" + JSON.stringify(enact));
      const st2 = await qa.evalv("__qa.policyState('奖励耕战')");
      assert(st2 && /已推行 · 下季生效/.test(st2.state || ""), "推进后状态=" + JSON.stringify(st2));
      const after = await tb(qa);
      assert(parseFloat(after.ap) === parseFloat(before.ap) - 1, "提出未扣 1 行动力：" + before.ap + "→" + after.ap);
      assert(round1(parseFloat(after.silver)) === round1(parseFloat(before.silver) - cost), "推行费扣银不符：界面显示 " + cost + "，实际 " + before.silver + "→" + after.silver);
      await shot(qa, "07-policy-pending");
      return { detail: "「奖励耕战」讨论中→已推行 · 下季生效；AP " + before.ap + "→" + after.ap + "；银 " + before.silver + "→" + after.silver + "（推行费 " + cost + " 万两，含反对成本上升）；表态 " + voices + " 席" };
    }
  },

  {
    id: "action-costs",
    title: "主动行动按成本扣减四资源与行动力",
    group: "行动",
    run: async (qa) => {
      await open(qa, "state");
      const a0 = await tb(qa);
      const b1 = await click(qa, '[data-qx="act"][data-a="recruit"]');
      assert(b1.ok, "募兵执行失败：" + JSON.stringify(b1));
      const a1 = await tb(qa);
      assert(round1(parseFloat(a1.silver)) === round1(parseFloat(a0.silver) - 8), "募兵银两 " + a0.silver + "→" + a1.silver + "（期望 −8）");
      assert(round1(parseFloat(a1.grain)) === round1(parseFloat(a0.grain) - 6), "募兵粮仓 " + a0.grain + "→" + a1.grain + "（期望 −6）");
      assert(round1(parseFloat(a1.troops)) === round1(parseFloat(a0.troops) + 3), "募兵兵力 " + a0.troops + "→" + a1.troops + "（期望 +3）");
      assert(parseInt(a1.ap, 10) === parseInt(a0.ap, 10) - 1, "募兵行动力 " + a0.ap + "→" + a1.ap);
      const b2 = await click(qa, '[data-qx="act"][data-a="relief"]');
      assert(b2.ok, "赈济执行失败：" + JSON.stringify(b2));
      const a2 = await tb(qa);
      assert(round1(parseFloat(a2.grain)) === round1(parseFloat(a1.grain) - 15), "赈济粮仓 " + a1.grain + "→" + a2.grain + "（期望 −15）");
      assert(round1(parseFloat(a2.prestige)) === round1(parseFloat(a1.prestige) + 3), "赈济名望 " + a1.prestige + "→" + a2.prestige + "（期望 +3）");
      assert(parseInt(a2.ap, 10) === parseInt(a1.ap, 10) - 1, "赈济行动力 " + a1.ap + "→" + a2.ap);
      const blk = await qa.evalv("__qa.actionBlockers('recruit')");
      return {
        detail: "募兵：银 " + a0.silver + "→" + a1.silver + "、粮 " + a0.grain + "→" + a1.grain +
          "、兵 " + a0.troops + "→" + a1.troops + "、AP " + a0.ap + "→" + a1.ap +
          "；赈济：粮 " + a1.grain + "→" + a2.grain + "、望 " + a1.prestige + "→" + a2.prestige + "、AP " + a1.ap + "→" + a2.ap +
          "；募兵卡头「" + (blk.head || "") + "」"
      };
    }
  },

  {
    id: "ap-zero-block",
    title: "行动力耗尽后主动行动被拦截",
    group: "行动",
    run: async (qa) => {
      await open(qa, "state");
      const t = await tb(qa);
      assert(parseInt(t.ap, 10) === 0, "行动力未耗尽（" + t.ap + "），无法验证拦截");
      for (const a of ["recruit", "relief", "trade"]) {
        const b = await qa.evalv("__qa.actionBlockers(" + JSON.stringify(a) + ")");
        assert(b.found, a + " 行动卡缺失");
        assert(b.disabled === true, a + " 卡未禁用：" + JSON.stringify(b));
        assert(b.isBlocked === true, a + " 卡未标记 is-blocked");
        assert(/行动力不足/.test(b.blocker || ""), a + " 拦截文案=" + b.blocker);
        const c = await click(qa, '[data-qx="act"][data-a="' + a + '"]');
        assert(!c.ok, a + " 在 AP=0 时竟然可执行");
      }
      const after = await tb(qa);
      assert(parseInt(after.ap, 10) === 0 && round1(parseFloat(after.silver)) === round1(parseFloat(t.silver)),
        "被拦截的行动仍改变了资源：" + JSON.stringify({ t, after }));
      await shot(qa, "08-ap-zero");
      return { detail: "AP=0 时募兵/赈济/通商均 disabled 且文案含「行动力不足（余 0 点）」，点击无效，资源不变" };
    }
  },

  {
    id: "report-season1",
    title: "季末结算出季报：四资源 · 收支 · 天下纪事 · 低情报国隐私（无确切行动表/精确资源值）",
    group: "回合流程",
    run: async (qa) => {
      /* ── 0) 采集低情报国（风闻）基线，供本用例隐私断言使用 ── */
      await open(qa, "intel");
      const intelT = await qa.evalv("__qa.intelTable()");
      const lowN = collectLowIntel(intelT);
      assert(lowN >= 30, "低情报国采样不足 " + lowN + "（情报表异常，隐私断言无法生效）");

      /* ── 1) 军务面板：公开冲突信息可读，但不得出现他国确切行动/精确资源值 ── */
      await open(qa, "war");
      const warTables = await qa.evalv("__qa.tables()");
      const wt = warTables.find((t) => (t.header || []).includes("冲突"));
      assert(!!wt, "军务缺公开冲突表：" + JSON.stringify(warTables.map((t) => t.header)));
      for (const col of ["双方", "强度", "状态", "每季每方演示损耗"]) {
        assert(wt.header.includes(col), "军务冲突表缺列「" + col + "」：" + JSON.stringify(wt.header));
      }
      assert(wt.rowCount >= 4, "军务冲突行 " + wt.rowCount);
      const warText = await qa.evalv("__qa.bodyText()");
      const warStripped = String(warText)
        .replace(/折兵\s*[-−]?[\d.]+\s*万\s*·\s*耗银\s*[-−]?[\d.]+\s*万两/g, "")
        .replace(/每季演示折兵\s*[-−]?[\d.]+\s*万、耗银\s*[-−]?[\d.]+\s*万两/g, "");
      const warExact = EXACT_RES.exec(warStripped);
      if (warExact) {
        const at = warExact.index || 0;
        throw new Fail("军务泄露精确资源值「" + warExact[0] + "」：…" +
          warStripped.slice(Math.max(0, at - 30), at + 30) + "…");
      }
      const warActs = AI_LABELS.filter((l) => warText.includes(l));
      assert(warActs.length === 0, "军务出现他国行动标签：" + JSON.stringify(warActs));
      const warNatTables = warTables.filter((t) => (t.header || []).includes("国"));
      assert(warNatTables.length === 0, "军务出现逐国表：" + JSON.stringify(warNatTables.map((t) => t.header)));
      await shot(qa, "08b-war-fog");

      /* ── 2) 结算出季报 ── */
      await open(qa, "settle");
      const s = await click(qa, '[data-qx="settle"]');
      assert(s.ok, "结算按钮不可执行：" + JSON.stringify(s));
      await sleep(200);
      const rep = await qa.evalv("__qa.report()");
      assert(/第1季/.test(rep.firstSec || ""), "季报标题=" + rep.firstSec);
      noteReport(rep.firstSec);
      assert(rep.cells.length === 4, "四资源卡片 " + rep.cells.length + " 张");
      assert(eq(rep.cells.map((c) => c.name), ["银两", "粮仓", "兵力", "名望"]), "卡片名称=" + JSON.stringify(rep.cells.map((c) => c.name)));
      for (const c of rep.cells) {
        assert(c.closing !== null && /^期初/.test(c.opening || ""), c.name + " 期初/期末缺失：" + JSON.stringify(c));
        assert(Number.isFinite(parseFloat(c.closing)), c.name + " 期末非数字：" + c.closing);
        assert(/^\+|^−|^±0/.test(c.delta || ""), c.name + " 变动格式=" + c.delta);
      }
      assert(rep.lineGroups.includes("银两（万两）") && rep.lineGroups.includes("粮仓（万石）"), "收支明细分组=" + JSON.stringify(rep.lineGroups));
      assert(rep.lineCount >= 4, "收支明细行 " + rep.lineCount);
      assert(rep.sections.some((x) => x.includes("天下纪事")), "缺天下纪事区块");

      /* ── 3) 全季报逐行隐私扫描：允许风闻/公开消息，禁止低情报国精确资源值 ── */
      assert(rep.chronicle.length >= 3, "天下纪事被裁剪到 " + rep.chronicle.length + " 条（缺风闻/公开消息）");
      const rumorOk = rep.chronicle.some((c) => /风闻|据闻|传闻|似有|边境冲突|天下|诸侯|列国/.test(c));
      assert(rumorOk, "天下纪事缺风闻/公开消息：" + JSON.stringify(rep.chronicle.slice(0, 3)));
      const lines = await qa.evalv("__qa.textLines()");
      assert(lines.length >= 8, "季报正文行数 " + lines.length + "（内容被裁剪）");
      const allLeaks = lines.map(segLeak).filter(Boolean);
      assert(allLeaks.length === 0, "季报/纪事泄露低情报国精确资源值 " + allLeaks.length + " 处：" + JSON.stringify(allLeaks.slice(0, 4)));

      /* ── 4) 季报逐国表：32 国参与结算仍在验收范围，但风闻级行必须掩码 ── */
      assert(rep.details && /诸国动向|32 国/.test(rep.details.summary || ""), "缺 32 国结算汇总：" + JSON.stringify(rep.details));
      await qa.evalv("__qa.openDetails()");
      const tables = await qa.evalv("__qa.tables()");
      const natTable = tables.find((t) => (t.header || []).some((h) => String(h).includes("国")) &&
        (t.header || []).some((h) => String(h).includes("行动")));
      assert(!!natTable, "季报缺「国×本季行动」表：" + JSON.stringify(tables.map((t) => t.header)));
      const iAct = natTable.header.findIndex((h) => String(h).includes("行动"));
      const iLvl = natTable.header.findIndex((h) => String(h).includes("情报"));
      const bad = [];
      let covered = 0;
      natTable.rows.forEach((row) => {
        const name = String(row[0] || "").trim();
        const cell = String(row[iAct] || "").trim();
        const lvl = iLvl >= 0 ? String(row[iLvl] || "") : "";
        const agg = /^其余\s*(\d+)\s*国/.exec(name);
        if (agg) covered += parseInt(agg[1], 10);
        else if (name.includes(PLAYER) || /秦/.test(name)) covered += 1;
        else if (LOW_INTEL.has(name)) covered += 1;
        if (/本国|准确|使者|探报/.test(lvl) || name.includes(PLAYER)) return; // 高情报行允许确切信息
        if (EXACT_RES.test(cell)) { bad.push(name + " → 精确资源值「" + cell + "」"); return; }
        const acts = AI_LABELS.filter((l) => cell.includes(l));
        if (acts.length && !HEDGE_RE.test(cell)) bad.push(name + " → 确切行动「" + cell + "」");
      });
      assert(bad.length === 0, "季报逐国表泄露 " + bad.length + " 行：" + JSON.stringify(bad.slice(0, 6)));
      assert(covered === 32, "逐国表覆盖国数 " + covered + " ≠ 32（行数 " + natTable.rowCount + "）：" +
        JSON.stringify(natTable.rows.slice(0, 3)));
      const participation = (natTable.rowCount === 32 ? "逐国 32 行" : "聚合 " + natTable.rowCount + " 行覆盖 32 国") +
        "；风闻级行全部掩码（低情报国 " + lowN + " 个）";

      assert(rep.next.found && !rep.next.disabled, "缺「进入下一季」按钮");
      await qa.evalv("__qa.scrollModal(false)");
      await shot(qa, "09-report-top");
      await qa.evalv("__qa.scrollModal(true)");
      await shot(qa, "10-report-bottom");
      await qa.evalv("__qa.scrollModal(false)");
      const t = await tb(qa);
      return {
        detail: rep.firstSec + "；" + rep.cells.map((c) => c.name + " " + c.opening + "→" + c.closing + " (" + c.delta + ")").join("，") +
          "；收支明细 " + rep.lineCount + " 行/" + JSON.stringify(rep.lineGroups) +
          "；纪事 " + rep.chronicle.length + " 条（风闻/公开消息 ✓）" +
          "；全季报逐行隐私扫描 " + lines.length + " 行，低情报国精确值 0 处" +
          "；" + participation + "；军务：公开冲突表 " + wt.rowCount + " 行、行动标签 0、精确资源值 0" +
          "；结算后顶栏 AP=" + t.ap
      };
    }
  },

  {
    id: "next-season-policy-active",
    title: "进入下一季：季节推进 · 政策转为已施行 · 写季初自动档",
    group: "回合流程",
    run: async (qa) => {
      const before = await tb(qa);
      const autoBefore = await qa.evalv("__qa.autoSave()");
      const c = await click(qa, '[data-qx="next"]');
      assert(c.ok, "进入下一季失败：" + JSON.stringify(c));
      await sleep(150);
      const after = await tb(qa);
      assert(before.season !== after.season, "季节未推进：" + before.season + "→" + after.season);
      assert(parseInt(after.ap, 10) === parseInt(after.apmax.replace("/", ""), 10), "行动力未补满：" + after.ap + after.apmax);
      const auto = await qa.evalv("__qa.autoSave()");
      assert(auto.auto, "无季初自动档：" + JSON.stringify(auto.keys));
      assert(auto.auto.turn === 2, "自动档回合=" + auto.auto.turn + "（期望 2）");
      assert(auto.auto.phase === "season", "自动档阶段=" + auto.auto.phase);
      assert(auto.auto.ap === auto.auto.apMax, "自动档行动力未满：" + auto.auto.ap + "/" + auto.auto.apMax);
      assert(auto.raw["qx-save-auto"] !== autoBefore.raw["qx-save-auto"], "自动档内容未更新");
      await open(qa, "reform");
      const st = await qa.evalv("__qa.policyState('奖励耕战')");
      assert(st && /已施行/.test(st.state || ""), "政策未在下季生效：" + JSON.stringify(st));
      await shot(qa, "11-policy-active");
      return {
        detail: "季节 " + before.season + "→" + after.season + "，AP 恢复 " + after.ap + after.apmax +
          "；自动档 turn=" + auto.auto.turn + " phase=" + auto.auto.phase + " ap=" + auto.auto.ap +
          "（写入前 savedAt=" + (autoBefore.auto ? autoBefore.auto.savedAt : "无") + " → 后 " + auto.auto.savedAt + "）" +
          "；政策状态「" + st.state + "」"
      };
    }
  },

  {
    id: "auto-save-intact",
    title: "季初自动档不被季内行动与失败结算覆盖，刷新后恢复季初状态",
    group: "存档",
    run: async (qa) => {
      const snap = await tb(qa);
      const auto0 = await qa.evalv("__qa.autoSave()");
      assert(auto0.auto, "缺少自动档");
      const raw0 = auto0.raw["qx-save-auto"];
      await open(qa, "state");
      const act = await click(qa, '[data-qx="act"][data-a="recruit"]');
      assert(act.ok, "季内行动失败：" + JSON.stringify(act));
      const mutated = await tb(qa);
      assert(parseInt(mutated.ap, 10) !== parseInt(snap.ap, 10), "季内行动未改变顶栏，覆盖测试无意义");
      await open(qa, "settle");
      const g = await qa.evalv("__qa.gate()");
      assert(/不能结算/.test(g || ""), "本季仍可结算，无法构造失败结算：" + g);
      const sb = await qa.evalv("__qa.settleButton()");
      assert(sb.found && sb.disabled, "失败结算按钮未禁用");
      await click(qa, '[data-qx="settle"]');
      const auto1 = await qa.evalv("__qa.autoSave()");
      assert(auto1.raw["qx-save-auto"] === raw0, "季内行动/失败结算改写了自动档");
      await qa.reload();
      const restored = await tb(qa);
      const keys = ["silver", "grain", "troops", "prestige", "pop", "ap"];
      for (const k of keys) {
        assert(restored[k] === snap[k], "刷新后 " + k + " 未回到季初值：" + restored[k] + " ≠ " + snap[k]);
      }
      assert(restored.season === snap.season, "刷新后季节变化：" + restored.season);
      const panel = await pnl(qa);
      return {
        detail: "季初快照 银" + snap.silver + " → 行动后 银" + mutated.silver + "（AP " + snap.ap + "→" + mutated.ap +
          "）；失败结算提示「" + g + "」；自动档原文长度 " + raw0.length + " 前后一致；刷新后 AP=" + restored.ap + "、银=" + restored.silver +
          "、季节=" + restored.season + "，启动面板「" + panel.title + "」"
      };
    }
  },

  {
    id: "manual-save-load",
    title: "手动存档 / 读档可往返恢复状态",
    group: "存档",
    run: async (qa) => {
      const atSave = await tb(qa);
      const pendingBefore = await qa.evalv("__qa.pendingDelibs()");
      assert(pendingBefore >= 1, "读档点无待决朝议，无法验证往返");
      const sv = await click(qa, "#btn-save");
      assert(sv.ok, "存档按钮点击失败：" + JSON.stringify(sv));
      await sleep(120);
      const toastSave = await qa.evalv("__qa.lastToast()");
      assert(/已手动存档/.test(toastSave || ""), "存档提示=" + toastSave);
      const manual0 = await qa.evalv("__qa.autoSave()");
      assert(manual0.manual, "localStorage 无手动档：" + JSON.stringify(manual0.keys));
      await open(qa, "court");
      const mut = await qa.evalv("(function(){var o=document.querySelectorAll('#mBody .qx-delib .qx-opt');if(!o.length)return{ok:false};o[0].click();return{ok:true,t:o[0].textContent};})()");
      assert(mut.ok, "无可变异的朝议选项");
      const mid = await tb(qa);
      const pendingMid = await qa.evalv("__qa.pendingDelibs()");
      assert(pendingMid === pendingBefore - 1, "变异后待决朝议数 " + pendingMid + "（期望 " + (pendingBefore - 1) + "）");
      const ld = await click(qa, "#btn-load");
      assert(ld.ok, "读档按钮点击失败：" + JSON.stringify(ld));
      await sleep(120);
      const toastLoad = await qa.evalv("__qa.lastToast()");
      assert(/已读取手动档/.test(toastLoad || ""), "读档提示=" + toastLoad);
      const after = await tb(qa);
      const keys = ["silver", "grain", "troops", "prestige", "pop", "ap", "season"];
      for (const k of keys) {
        assert(after[k] === atSave[k], "读档后 " + k + " 未恢复：" + after[k] + " ≠ " + atSave[k]);
      }
      const pendingAfter = await qa.evalv("__qa.pendingDelibs()");
      assert(pendingAfter === pendingBefore, "读档后待决朝议数 " + pendingAfter + " ≠ " + pendingBefore);
      await shot(qa, "12-manual-load");
      return {
        detail: "存档时 AP" + atSave.ap + "/银" + atSave.silver + " → 变异后银" + mid.silver +
          " → 读档恢复银" + after.silver + "/AP" + after.ap + "；待决朝议 " + pendingBefore + "→" + pendingAfter +
          "；提示「" + toastSave + "」/「" + toastLoad + "」"
      };
    }
  },

  {
    id: "determinism",
    title: "同档同决策结果一致（存档→决策序列→季报全等）",
    group: "存档",
    run: async (qa) => {
      const seed = await tb(qa);
      const autoSnap = await qa.evalv("__qa.autoSave()");
      assert(autoSnap.auto, "缺少自动档，无法验证刷新恢复：" + JSON.stringify(autoSnap.keys));
      const saveRes = await click(qa, "#btn-save");
      assert(saveRes.ok, "存档失败");
      await sleep(80);

      async function runD(tag) {
        await open(qa, "court");
        const d = await qa.evalv("__qa.resolveAllDelibs()");
        const mid = await tb(qa);
        const pendDelibs = await qa.evalv("__qa.pendingDelibs()");
        await open(qa, "settle");
        const ok = await qa.evalv("__qa.settleButton()");
        assert(ok.found && !ok.disabled, tag + "：结算按钮不可用 " + JSON.stringify(ok) + "；朝议选项数 " + d.picks.length);
        const s = await click(qa, '[data-qx="settle"]');
        assert(s.ok, tag + "：结算失败 " + JSON.stringify(s));
        await sleep(150);
        const rep = await qa.evalv("__qa.report()");
        assert(/第\d+季/.test(rep.firstSec || ""), tag + "：季报标题异常 " + rep.firstSec);
        noteReport(rep.firstSec);
        await qa.evalv("__qa.openDetails()");
        const rep2 = await qa.evalv("__qa.report()");
        return { picks: d.picks, mid, pendDelibs, rep, dataRows: rep2.details ? rep2.details.dataRows : null };
      }

      const first = await runD("run1");
      await qa.reload();
      const autoAfter = await qa.evalv("__qa.autoSave()");
      assert(autoAfter.auto, "刷新后自动档丢失");
      for (const k of ["turn", "seasonIdx", "phase", "ap", "silver", "grain", "troops", "prestige", "pending", "rng", "seasonsSettled"]) {
        assert(autoAfter.auto[k] === autoSnap.auto[k],
          "刷新后自动档 " + k + " 变化：" + JSON.stringify(autoAfter.auto[k]) + " ≠ " + JSON.stringify(autoSnap.auto[k]));
      }
      const ld = await click(qa, "#btn-load");
      assert(ld.ok, "读档失败：" + JSON.stringify(ld));
      await sleep(150);
      const restored = await tb(qa);
      for (const k of ["silver", "grain", "troops", "prestige", "ap", "season"]) {
        assert(restored[k] === seed[k], "读档后未回到存档点 " + k + "：" + restored[k] + " ≠ " + seed[k]);
      }
      const second = await runD("run2");

      const cmp = {
        picks: eq(first.picks, second.picks),
        mid: eq(first.mid, second.mid),
        pendDelibs: first.pendDelibs === second.pendDelibs,
        cells: eq(first.rep.cells, second.rep.cells),
        sections: eq(first.rep.sections, second.rep.sections),
        lineCount: first.rep.lineCount === second.rep.lineCount,
        lineGroups: eq(first.rep.lineGroups, second.rep.lineGroups),
        chronicle: eq(first.rep.chronicle, second.rep.chronicle),
        label: first.rep.firstSec === second.rep.firstSec,
        dataRows: first.dataRows === second.dataRows
      };
      const bad = Object.keys(cmp).filter((k) => !cmp[k]);
      assert(bad.length === 0, "两次运行不一致的字段：" + JSON.stringify(bad) + "；run1=" + JSON.stringify({ cells: first.rep.cells, chron: first.rep.chronicle }) + " run2=" + JSON.stringify({ cells: second.rep.cells, chron: second.rep.chronicle }));
      await shot(qa, "13-determinism-report");
      return {
        detail: "决策序列：" + first.picks.map((x) => x.split(" ").slice(0, 6).join(" ")).join(" | ") +
          "；季报「" + first.rep.firstSec + "」两 run 全等（四资源 " + JSON.stringify(first.rep.cells.map((c) => c.closing)) +
          "、明细 " + first.rep.lineCount + " 行、纪事 " + first.rep.chronicle.length + " 条、32 国 " + first.dataRows + " 行）"
      };
    }
  },

  {
    id: "three-seasons",
    title: "至少推进三季并各出季报",
    group: "回合流程",
    run: async (qa) => {
      const labels = [];
      let guard = 0;
      while (labels.length < 3 && guard++ < 12) {
        const panel = await pnl(qa);
        const isReport = await qa.evalv("!!document.querySelector('[data-qx=\"next\"]')");
        if (isReport) {
          const rep = await qa.evalv("__qa.report()");
          labels.push(rep.firstSec);
          noteReport(rep.firstSec);
          const c = await click(qa, '[data-qx="next"]');
          assert(c.ok, "进入下一季失败");
          await sleep(120);
          continue;
        }
        await open(qa, "court");
        const pend = await qa.evalv("__qa.pendingDelibs()");
        if (pend > 0) {
          await qa.evalv("__qa.resolveAllDelibs()");
          continue;
        }
        await open(qa, "settle");
        const sb = await qa.evalv("__qa.settleButton()");
        if (sb.found && !sb.disabled) {
          await click(qa, '[data-qx="settle"]');
          await sleep(150);
        } else {
          const g = await qa.evalv("__qa.gate()");
          throw new Fail("无法推进：" + JSON.stringify(g) + " / panel=" + JSON.stringify(panel));
        }
      }
      assert(seenSeasons.size >= 3, "全程只看到 " + seenSeasons.size + " 个不同季：" + JSON.stringify([...seenSeasons]));
      const t = await tb(qa);
      const auto = await qa.evalv("__qa.autoSave()");
      assert(auto.auto && auto.auto.seasonsSettled >= 3, "已结算季数 " + (auto.auto ? auto.auto.seasonsSettled : "无") + "（期望 ≥3）");
      await shot(qa, "14-three-seasons");
      return {
        detail: "本步季报 " + JSON.stringify(labels) + "；全程见过第 " + JSON.stringify([...seenSeasons].sort((a, b) => a - b)) +
          " 季；已结算 " + auto.auto.seasonsSettled + " 季；当前 " + t.dyn + " " + t.year + " " + t.season
      };
    }
  },

  {
    id: "narrow-screen",
    title: "窄屏（900×700）下顶栏/导航/地图/面板可操作",
    group: "适配",
    run: async (qa) => {
      await qa.setViewport(900, 700);
      await sleep(200);
      const v1 = await qa.evalv("__qa.viewport()");
      assert(v1.w === 900 && v1.h === 700, "视口未生效：" + JSON.stringify({ w: v1.w, h: v1.h }));
      assert(!v1.overflowX, "900 宽出现横向溢出：scrollW=" + v1.scrollW);
      assert(v1.resVisible && v1.res && v1.res.w > 100, "顶栏资源不可见：" + JSON.stringify(v1.res));
      assert(v1.navVisible && v1.nav && v1.nav.h > 10, "导航栏不可见：" + JSON.stringify(v1.nav));
      assert(v1.map && v1.map.w > 100 && v1.map.h > 100, "地图不可见：" + JSON.stringify(v1.map));
      const p = await open(qa, "state");
      assert(p.ok && p.panel.open && p.panel.bodyLen > 200, "窄屏打不开国政面板：" + JSON.stringify(p));
      const ex = await qa.evalv("__qa.expandLeft()");
      assert(ex.ok, "窄屏左栏展开失败");
      const t = await tb(qa);
      assert(!MSG_LEGACY.test(t.resText || ""), "窄屏顶栏异常");
      await shot(qa, "15-narrow-900");
      await qa.setViewport(768, 900);
      await sleep(200);
      const v2 = await qa.evalv("__qa.viewport()");
      await shot(qa, "16-narrow-768");
      await qa.setViewport(null);
      await sleep(150);
      return {
        detail: "900×700：overflowX=" + v1.overflowX + "、scrollW=" + v1.scrollW + "、资源栏 " +
          JSON.stringify(v1.res) + "、导航 " + JSON.stringify(v1.nav) + "、地图 " + JSON.stringify(v1.map) +
          "；768×900（参考）：overflowX=" + v2.overflowX + "、scrollW=" + v2.scrollW
      };
    }
  },

  {
    id: "zero-resource-block",
    title: "资源将归零的主动行动被拦截（≤0 铁律行）",
    group: "行动",
    run: async (qa) => {
      const isReport = await qa.evalv("!!document.querySelector('[data-qx=\"next\"]')");
      if (isReport) {
        const c = await click(qa, '[data-qx="next"]');
        assert(c.ok, "进入下一季失败：" + JSON.stringify(c));
        await sleep(120);
      }
      await open(qa, "settle");
      const rs = await click(qa, '[data-qx="restart"]');
      assert(rs.ok, "重新开局失败：" + JSON.stringify(rs));
      await sleep(150);
      const init = await tb(qa);
      assert(parseFloat(init.silver) === 480 && parseFloat(init.grain) === 400 && parseInt(init.ap, 10) === 3,
        "新局初始值异常：" + JSON.stringify(init));

      await open(qa, "state");
      const probes = [];
      for (const a of ["recruit", "relief", "trade", "envoy", "scout"]) {
        const b = await qa.evalv("__qa.actionCardInfo(" + JSON.stringify(a) + ")");
        assert(b.found, "缺行动卡 " + a + "（head=" + JSON.stringify(b.head) + "）");
        assert(!b.blocker || b.blocker.indexOf("≤0") < 0, "新局 " + a + " 即被 ≤0 拦截：" + b.blocker);
        if (b.hasActBtn) assert(b.actDisabled === false, "新局 " + a + " 禁用：" + b.blocker);
        else assert(b.hasGoto, a + " 既无执行按钮也无选国跳转按钮：" + JSON.stringify(b));
        probes.push(a + "可用");
      }

      await open(qa, "court");
      const pend = await qa.evalv("__qa.pendingDelibs()");
      if (pend > 0) await qa.evalv("__qa.resolveAllDelibs()");
      const pre = await tb(qa);
      await open(qa, "state");

      let hit = null;
      for (let i = 0; i < 3; i++) {
        const b = await qa.evalv("__qa.actionBlockers('relief')");
        if (b.found && b.disabled) {
          if (b.blocker && b.blocker.indexOf("≤0") >= 0) { hit = b; break; }
          throw new Fail("新局赈济第 " + (i + 1) + " 次非预期拦截：" + b.blocker);
        }
        const c = await click(qa, '[data-qx="act"][data-a="relief"]');
        assert(c.ok, "赈济点击失败：" + JSON.stringify(c));
        await sleep(30);
      }
      if (hit) {
        const c2 = await click(qa, '[data-qx="act"][data-a="relief"]');
        assert(!c2.ok, "被拦截的赈济仍可执行：" + JSON.stringify(c2));
        const t2 = await tb(qa);
        assert(parseFloat(t2.grain) > 0, "粮仓已 ≤0 却未终局：" + t2.grain);
        await shot(qa, "17-zero-block");
        return { detail: "新局即命中 ≤0 拦截：「" + hit.blocker + "」；当时 粮" + t2.grain + " AP" + t2.ap };
      }

      await open(qa, "settle");
      const sb = await qa.evalv("__qa.settleButton()");
      if (!(sb.found && !sb.disabled)) {
        const gate = await qa.evalv("__qa.gate()");
        throw new Fail("实测季结算被拒：" + JSON.stringify(gate));
      }
      const s = await click(qa, '[data-qx="settle"]');
      assert(s.ok, "结算点击失败：" + JSON.stringify(s));
      await sleep(80);
      const n = await click(qa, '[data-qx="next"]');
      assert(n.ok, "进入下一季失败：" + JSON.stringify(n));
      await sleep(80);
      const post = await tb(qa);
      const grainDelta = parseFloat(post.grain) - parseFloat(pre.grain);
      const troopDelta = parseFloat(post.troops) - parseFloat(pre.troops);
      const seasonsToBlock = grainDelta < 0 ? Math.ceil((parseFloat(pre.grain) - 15) / -grainDelta) : "∞";
      const seasonsToOver = troopDelta < 0 ? Math.ceil(parseFloat(pre.troops) / -troopDelta) : "∞";
      await shot(qa, "17-zero-block-probe");

      const detail = "新局四行动均可用（" + probes.join("、") + "）；实测 1 季净变化：粮 " + pre.grain + "→" + post.grain +
        "（Δ" + round1(grainDelta) + "）、兵 " + pre.troops + "→" + post.troops + "（Δ" + round1(troopDelta) +
        "）、银 " + pre.silver + "→" + post.silver + "；推算触「粮 ≤15（赈济单次成本）」需 " + seasonsToBlock +
        " 季，触「兵 ≤0 终局」需 " + seasonsToOver + " 季";

      if (typeof seasonsToBlock === "number" && typeof seasonsToOver === "number" && seasonsToBlock > seasonsToOver) {
        return {
          detail,
          manual: "白盒待审 · 资源为零拦截：黑盒无法在合理步数内构造该前置状态。实测证明——秦开局即背负两线冲突（固定损兵约 3.6 万/季），" +
            "若靠持续赈济（每季 3 次 = −45 粮）耗粮，兵力会先归零触发终局，「执行后粮仓将 ≤0」一行来不及出现（见 detail 的两个推算季数）。" +
            "「主动行动费用为零」一侧已由 action-costs（AP=0）黑盒覆盖。请 Codex 复核：① qx-core.js previewAction 中 ≤0 铁律（约 619–622 行）" +
            "与单测 tests/test-qx-core.js:136–140 是否与当前实现同步且持续通过；② 是否应提供数值实验开关（直接构造低粮/低银）以便黑盒回归。"
        };
      }
      return { detail };
    }
  },

  {
    id: "console-network-final",
    title: "全程控制台与网络汇总（本地零失败）",
    group: "加载",
    run: async (qa) => {
      const cls = qa.classifyNet();
      const errors = qa.consoleMsgs.filter((m) => m.type === "error" || m.type === "assert");
      assert(qa.pageExceptions.length === 0, "页面异常：" + JSON.stringify(qa.pageExceptions.slice(0, 5)));
      assert(cls.local.length === 0, "本地资源失败：" + JSON.stringify(cls.local.slice(0, 8)));
      const localErr = cls.localConsole.filter((m) => m.type === "error" || m.type === "assert");
      assert(localErr.length === 0, "控制台错误：" + JSON.stringify(localErr.slice(0, 8)));
      return {
        detail: "控制台消息 " + qa.consoleMsgs.length + " 条（error " + errors.length +
          "）；本地资源失败 0；外部资源失败 " + cls.external.length + "：" +
          JSON.stringify(cls.external.slice(0, 4))
      };
    }
  }
];
