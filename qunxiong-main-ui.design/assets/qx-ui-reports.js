/* 《群雄》季末、季报、终局与存读档工具栏视图。classic-script 工厂；依赖由 qx-ui.js 显式注入。
   原视图函数逐字搬运；返回的方法须直接装配到 QXUI，保留调用时 this。 */
(function (root) {
  "use strict";
  root.QXUIReports = function (deps) {
    if (!deps || !deps.QX) throw new Error("[qx-ui-reports] 缺少依赖 QX");
    if (typeof deps.esc !== "function") throw new Error("[qx-ui-reports] 缺少依赖 esc");
    if (typeof deps.fmt !== "function") throw new Error("[qx-ui-reports] 缺少依赖 fmt");
    if (typeof deps.signed !== "function") throw new Error("[qx-ui-reports] 缺少依赖 signed");
    if (typeof deps.amtCls !== "function") throw new Error("[qx-ui-reports] 缺少依赖 amtCls");
    if (typeof deps.fmtAmt !== "function") throw new Error("[qx-ui-reports] 缺少依赖 fmtAmt");
    if (typeof deps.linesText !== "function") throw new Error("[qx-ui-reports] 缺少依赖 linesText");
    var QX = deps.QX, esc = deps.esc, fmt = deps.fmt, signed = deps.signed, amtCls = deps.amtCls, fmtAmt = deps.fmtAmt, linesText = deps.linesText;
    return {
    viewSettle: function () {
      var st = this.state;
      if (st.gameOver) return this.viewGameOver();
      if (st.phase === "report" && st.report) return this.viewReport(st.report);
      var gate = QX.canSettle(st);
      var eco = QX.previewEconomy(st);
      var h = "";
      h += '<div class="qx-gate' + (gate.ok ? " ok" : "") + '">' +
        (gate.ok
          ? "朝议已全部处理，可以进入季末结算。"
          : "<b>不能结算：</b>" + gate.reasons.map(esc).join("；") +
            '<br><button type="button" class="qx-btn ghost qx-btn-sm" style="margin-top:6px" data-qx="goto" data-g="court">去「大朝会」处理朝议</button>') +
        "</div>";
      h += '<div class="sec">结算预估<span class="sec-line"></span></div>';
      h += '<div class="kv"><span class="k">本季（' + eco.season + " ×" + eco.seasonGrainMul + '）</span><span class="v">银 ' +
        signed(eco.silverNet) + " · 粮 " + signed(eco.grainNet) + "</span></div>";
      h += '<div class="kv"><span class="k">期末大致</span><span class="v">银 ' + fmt(eco.silverAfter) +
        " · 粮 " + fmt(eco.grainAfter) + " · 兵 " + fmt(QX.qin(st).troops) + " · 望 " + fmt(QX.qin(st).prestige) + "</span></div>";
      h += '<div class="kv"><span class="k">本季行动力</span><span class="v">' +
        (st.player.apMax - st.player.ap) + " / " + st.player.apMax + " 已用</span></div>";
      h += '<div class="note">结算将统一执行：32 国从同一季初快照选行动 → 边境冲突演示 → 收支入库 → 天下纪事 → 生成新朝议（下一季开头呈上）。同档同决策结果必相同。</div>';
      h += '<div class="qx-act-foot" style="margin-top:12px">' +
        '<button type="button" class="qx-btn primary" data-qx="settle"' + (gate.ok ? "" : " disabled") + ">季末结算</button>" +
        "</div>";
      h += this.toolbarHtml();
      return { html: h, sub: this.seasonLabel() + " · 结算前" };
    },

    toolbarHtml: function () {
      return '<div class="qx-toolbar">' +
        '<button type="button" class="qx-btn ghost qx-btn-sm" data-qx="save">手动存档</button>' +
        '<button type="button" class="qx-btn ghost qx-btn-sm" data-qx="load">读取手动档</button>' +
        '<button type="button" class="qx-btn ghost qx-btn-sm" data-qx="loadauto">读取季初自动档</button>' +
        '<button type="button" class="qx-btn danger qx-btn-sm" data-qx="restart">重新开局</button>' +
        "</div>";
    },

    viewReport: function (rep) {
      var st = this.state;
      var h = "";
      h += '<div class="sec">' + esc(rep.label) + " · 季报<span class='sec-line'></span></div>";
      var keys = [["silver", "银两"], ["grain", "粮仓"], ["troops", "兵力"], ["prestige", "名望"]];
      h += '<div class="qx-res4">';
      keys.forEach(function (kv) {
        var k = kv[0], a = rep.opening[k], b = rep.closing[k], d = Math.round((b - a) * 10) / 10;
        h += '<div class="cell"><div class="nm">' + kv[1] + '</div><div class="to">' + fmt(b) + "</div>" +
          '<div class="fm">期初 ' + fmt(a) + '</div><div class="dl ' + (d > 0 ? "pos" : d < 0 ? "neg" : "zero") + '">' +
          signed(d) + "</div></div>";
      });
      h += "</div>";
      h += '<div class="sec">收支明细<span class="sec-line"></span></div>';
      h += '<div class="qx-lines"><div><h4>银两（万两）</h4>';
      (rep.lines.silver || []).forEach(function (l) {
        h += '<div class="qx-line"><span class="lb">' + esc(l.label) + '</span><span class="amt ' +
          amtCls(l.amount) + '">' + fmtAmt(l.amount) + "</span></div>";
      });
      h += "</div><div><h4>粮仓（万石）</h4>";
      (rep.lines.grain || []).forEach(function (l) {
        h += '<div class="qx-line"><span class="lb">' + esc(l.label) + '</span><span class="amt ' +
          amtCls(l.amount) + '">' + fmtAmt(l.amount) + "</span></div>";
      });
      h += "</div></div>";
      var extra = (rep.lines.troops || []).concat(rep.lines.prestige || []);
      if (extra.length) {
        h += '<div class="qx-lines" style="grid-template-columns:1fr"><div><h4>兵力 / 名望</h4>';
        extra.forEach(function (l) {
          h += '<div class="qx-line"><span class="lb">' + esc(l.label) + '（' + QX.RES_NAME[l.res] +
            '）</span><span class="amt ' + amtCls(l.amount) + '">' + fmtAmt(l.amount) + "</span></div>";
        });
        h += "</div></div>";
      }
      if (rep.actions.length) {
        h += '<div class="sec">本季行动（已执行）<span class="sec-line"></span></div>';
        rep.actions.forEach(function (a) {
          h += '<div class="qx-delib-done"><b>' + esc(a.name) + "</b> " +
            esc((a.effects || []).join("；")) + "</div>";
        });
      }
      if (rep.events.length) {
        h += '<div class="sec">朝议决断<span class="sec-line"></span></div>';
        rep.events.forEach(function (e) {
          h += '<div class="qx-delib-done"><b>' + esc(e.title) + "</b> → " + esc(e.choice) + " " +
            esc(linesText(e.lines)) + "</div>";
        });
      }
      if (rep.prestigeLog && rep.prestigeLog.length) {
        h += '<div class="sec">名望变动（须有理由）<span class="sec-line"></span></div>';
        rep.prestigeLog.forEach(function (t) { h += '<div class="qx-delib-done">· ' + esc(t) + "</div>"; });
      }
      if (rep.risks.length) {
        h += '<div class="sec">下季风险<span class="sec-line"></span></div><div class="qx-risks">';
        rep.risks.forEach(function (r) { h += '<div class="qx-risk">' + esc(r) + "</div>"; });
        h += "</div>";
      }
      h += '<div class="sec">天下纪事<span class="sec-line"></span></div>';
      rep.chronicle.forEach(function (c) { h += '<div class="qx-delib-done">· ' + esc(c) + "</div>"; });
      /* 诸国动向：按秦的情报层级显示。内部 report.nationActions 保留完整 32 国数据（白盒/测试用），
         玩家 UI 不显示全表——风闻级只给概括词，不列精确行动标签 */
      var selfAction = null, known = [], windN = 0;
      rep.nationActions.forEach(function (a) {
        if (a.player) { selfAction = a; return; }
        var ilvl = st.player.intel[a.name] || 0;
        if (ilvl >= 1) known.push({ a: a, lvl: ilvl });
        else windN++;
      });
      h += '<details style="margin-top:8px"><summary style="cursor:pointer;color:var(--gold);letter-spacing:2px;font-size:13px">' +
        "诸国动向（按秦情报层级：使者/探报给上季动向，风闻仅概括）</summary>" +
        '<table class="qx-table"><tr><th>国</th><th>本季行动</th><th>情报</th></tr>';
      if (selfAction) {
        h += '<tr class="is-self"><td style="color:var(--title)">' + esc(selfAction.name) +
          ' <span class="qx-chip">本国</span></td><td class="dim">' + esc(selfAction.action) +
          '</td><td class="dim">准确</td></tr>';
      }
      known.forEach(function (k) {
        h += "<tr><td style='color:var(--title)'>" + esc(k.a.name) + (k.a.neutral ? " <span class='qx-chip'>中立</span>" : "") +
          '</td><td class="dim">' + esc(k.lvl === 2 ? k.a.action : "似有「" + k.a.action + "」之举") +
          '</td><td class="dim">' + (k.lvl === 2 ? "探报" : "使者") + "</td></tr>";
      });
      if (windN) {
        h += '<tr><td class="dim">其余 ' + windN + " 国</td>" +
          '<td class="dim">据风闻有异动（详情未详，不列行动标签）</td><td class="dim">风闻</td></tr>';
      }
      h += "</table></details>";
      h += '<div class="qx-act-foot" style="margin-top:14px">' +
        '<button type="button" class="qx-btn primary" data-qx="next">进入下一季（自动存档）</button></div>';
      h += '<div class="note">边境冲突演示只改数值与纪事，不涉地图疆界。下一季开头将呈上新朝议。</div>';
      h += this.toolbarHtml();
      return { html: h, sub: rep.label + " · 季报", wide: true };
    },

    viewGameOver: function () {
      var st = this.state, g = st.gameOver;
      var h = '<div class="qx-over"><div class="big">秦 灭 亡</div><div class="rsn">' + esc(g.reason) + "</div></div>";
      h += '<div class="qx-res4"><div class="cell"><div class="nm">银两</div><div class="to">' +
        fmt(QX.qin(st).silver) + '</div><div class="fm">终值</div></div>' +
        '<div class="cell"><div class="nm">粮仓</div><div class="to">' + fmt(QX.qin(st).grain) +
        '</div><div class="fm">终值</div></div>' +
        '<div class="cell"><div class="nm">兵力</div><div class="to">' + fmt(QX.qin(st).troops) +
        '</div><div class="fm">终值</div></div>' +
        '<div class="cell"><div class="nm">名望</div><div class="to">' + fmt(QX.qin(st).prestige) +
        '</div><div class="fm">终值</div></div></div>';
      h += '<div class="kv"><span class="k">终局时点</span><span class="v">' + this.seasonLabel(st) + "</span></div>";
      h += '<div class="kv"><span class="k">已结算季数</span><span class="v">' + (st.stats.seasonsSettled) + "</span></div>";
      h += '<div class="note">四项国家存续资源（银两/粮仓/兵力/名望）任一 ≤0 立即结束游戏。终局不写自动存档。</div>';
      h += this.toolbarHtml();
      return { html: h, sub: this.seasonLabel(st) + " · 终局", wide: true };
    }
    };
  };
})(typeof window !== "undefined" ? window : globalThis);
