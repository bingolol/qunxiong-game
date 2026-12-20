/* 《群雄》情报、邦交与军备视图。classic-script 工厂；依赖由 qx-ui.js 显式注入。
   原视图函数逐字搬运；返回的方法须直接装配到 QXUI，保留调用时 this。 */
(function (root) {
  "use strict";
  root.QXUIForeignMilitary = function (deps) {
    if (!deps || !deps.QX) throw new Error("[qx-ui-foreign-military] 缺少依赖 QX");
    if (typeof deps.esc !== "function") throw new Error("[qx-ui-foreign-military] 缺少依赖 esc");
    if (typeof deps.fmt !== "function") throw new Error("[qx-ui-foreign-military] 缺少依赖 fmt");
    if (typeof deps.signed !== "function") throw new Error("[qx-ui-foreign-military] 缺少依赖 signed");
    var QX = deps.QX, esc = deps.esc, fmt = deps.fmt, signed = deps.signed;
    return {
    viewIntel: function () {
      var st = this.state;
      var h = '<div class="note">情报层级：风闻（粗分类）→ 使者（兵力约 10 万一档）→ 探报（兵力约 5 万一档＋上季动向）。' +
        "任何层级都<b>不显示他国精确兵力与银两/粮仓</b>，也不给由真实值推出的小数误差；只有本国为准确值。</div>";
      h += '<table class="qx-table"><tr><th>国</th><th>情报</th><th>兵员</th><th>人口/形势</th><th>上季动向</th><th>状况</th></tr>';
      st.nations.forEach(function (n, i) {
        var est = QX.estimate(st, n.name);
        var isSelf = i === QX.PLAYER_RID - 1;
        h += "<tr" + (isSelf ? ' class="is-self"' : "") + '><td style="color:var(--title)">' + esc(n.name) +
          (isSelf ? " <span class='qx-chip'>本国</span>" : "") + "</td>" +
          '<td class="dim">' + esc(est.levelLabel) + "</td>" +
          '<td><span class="num">' + esc(est.troopsText) + "</span></td>" +
          '<td class="dim">' + (isSelf ? fmt(QX.totalPop(st.player)) + "万" : esc(est.popText || (n.pop + "万"))) + "</td>" +
          '<td class="dim">' + esc(est.action || "—") + "</td>" +
          '<td class="dim">' + esc(est.crisis || (isSelf ? "—" : "未闻")) + "</td></tr>";
      });
      h += "</table>";
      h += '<div class="qx-toolbar">' +
        '<button type="button" class="qx-btn ghost qx-btn-sm" data-qx="goto" data-g="diplo">派使者 / 派探报 →</button>' +
        '<button type="button" class="qx-btn ghost qx-btn-sm" data-qx="goto" data-g="war">边境冲突演示 →</button></div>';
      return { html: h, sub: this.seasonLabel() + " · 32 国", wide: true };
    },

    viewDiplo: function () {
      var st = this.state, self = this;
      var avg = QX.foreignAvg(st.player);
      var rows = [];
      st.nations.forEach(function (n, i) {
        if (i === QX.PLAYER_RID - 1) return;
        rows.push({ n: n, rel: st.player.foreign[n.name] || 0, intel: st.player.intel[n.name] || 0 });
      });
      rows.sort(function (a, b) { return a.rel - b.rel; });
      function relWord(v) { return v <= -15 ? "敌对" : v < 5 ? "冷淡" : v <= 15 ? "和好" : "亲善"; }
      var h = '<div class="kv"><span class="k">诸国关系均值</span><span class="v">' + signed(Math.round(avg * 10) / 10) +
        ' <small>（关系不直接计入钱粮，只影响相关事务）</small></span></div>';
      h += '<table class="qx-table"><tr><th>国</th><th>关系</th><th>情报</th><th>派遣</th></tr>';
      rows.forEach(function (r) {
        var good = r.rel >= 10, bad = r.rel <= -10;
        var pvE = QX.previewAction(st, "envoy", { target: r.n.name });
        var pvS = QX.previewAction(st, "scout", { target: r.n.name });
        h += "<tr><td style='color:var(--title)'>" + esc(r.n.name) + (r.n.neutral ? " <span class='qx-chip'>中立邦</span>" : "") + "</td>" +
          "<td><span class='qx-rel-bar" + (good ? " good" : bad ? " bad" : "") + "'><i style='width:" +
          Math.max(0, Math.min(100, (r.rel + 40) / 90 * 100)) + "%'></i></span>" +
          "<span class='num'>" + signed(r.rel) + "</span> <span class='dim'>" + relWord(r.rel) + "</span></td>" +
          "<td class='dim'>" + (["风闻", "使者", "探报"][r.intel] || "风闻") + "</td>" +
          "<td style='white-space:nowrap'>" +
          '<button type="button" class="qx-btn ghost qx-btn-sm" data-qx="act" data-a="envoy" data-t="' + esc(r.n.name) + '"' +
          (pvE.ok ? "" : " disabled") + " title='" + esc(pvE.ok ? "1 AP · 银 −6 · 关系 +8" : pvE.blockers.join("；")) + "'>使</button> " +
          '<button type="button" class="qx-btn ghost qx-btn-sm" data-qx="act" data-a="scout" data-t="' + esc(r.n.name) + '"' +
          (pvS.ok ? "" : " disabled") + " title='" + esc(pvS.ok ? "1 AP · 银 −5 · 情报升「探报」" : pvS.blockers.join("；")) + "'>探</button>" +
          "</td></tr>";
      });
      h += "</table>";
      h += '<div class="note">「使」= 派使者（关系 +8、情报至使者级）；「探」= 派探报（情报至探报级，25% 被察觉伤和好）。' +
        "关系区间 −40～+50；中立邦只防御、不主动开战。</div>";
      return { html: h, sub: this.seasonLabel() + " · 关系均值 " + signed(Math.round(avg)), wide: true };
    },

    viewArmy: function () {
      var st = this.state;
      var q = QX.qin(st);
      var eco = QX.previewEconomy(st);
      var h = '<div class="kv"><span class="k">常备军</span><span class="v">' + fmt(q.troops) + " 万</span></div>";
      h += '<div class="kv"><span class="k">每季军饷</span><span class="v">−' +
        fmt(Math.round(q.troops * QX.PARAMS.upkeep.silverPerTroop * 10) / 10) + " 万两</span></div>";
      h += '<div class="kv"><span class="k">每季军粮</span><span class="v">−' +
        fmt(Math.round(q.troops * QX.PARAMS.upkeep.grainPerTroop * 10) / 10) + " 万石</span></div>";
      h += '<div class="kv"><span class="k">本季已用行动力</span><span class="v">' +
        (st.player.apMax - st.player.ap) + " / " + st.player.apMax + "</span></div>";
      h += '<div class="sec">募兵<span class="sec-line"></span></div>';
      h += this.actionCard("recruit", null);
      h += '<div class="sec">边境冲突演示（涉及秦国）<span class="sec-line"></span></div>';
      var any = false;
      st.conflicts.forEach(function (c) {
        if (c.sides.indexOf("秦") < 0) return;
        any = true;
        h += '<div class="kv"><span class="k">' + esc(c.name) + '</span><span class="v">' +
          (c.active ? "对峙中" : "缓和") + " · 强度 " + c.intensity + "</span></div>" +
          '<div class="qx-mini-note" style="margin:-4px 0 6px">每季演示折兵 −' +
          fmt(QX.PARAMS.conflictTroopLoss * c.intensity) + " 万、耗银 −" +
          fmt(QX.PARAMS.conflictSilverLoss * c.intensity) + " 万两</div>";
      });
      if (!any) h += '<div class="qx-empty">当前无涉秦冲突</div>';
      h += '<div class="note">以上为<b>抽象演示事件</b>：只影响数值与天下纪事，<b>不涉及地图疆界变动</b>，' +
        "不伪造占领与郡县边界（详见「军务」）。</div>";
      return { html: h, sub: this.seasonLabel() + " · 兵 " + fmt(q.troops) + " 万" };
    },

    viewWar: function () {
      var st = this.state;
      var h = '<div class="note"><b>首版无主动开战机制。</b>无可靠邻接/领土数据前，只做明确标注「边境冲突演示」的' +
        "抽象持续事件；他国倾向参数（和平/扩张/冒险/保守）开局不公开。</div>";
      h += '<table class="qx-table"><tr><th>冲突</th><th>双方</th><th>强度</th><th>状态</th><th>每季每方演示损耗</th></tr>';
      st.conflicts.forEach(function (c) {
        var qinCf = c.sides.indexOf("秦") >= 0;
        var ilvl = 0;
        c.sides.forEach(function (sn) { if (sn !== "秦") ilvl = Math.max(ilvl, st.player.intel[sn] || 0); });
        var strCell, lossCell;
        if (qinCf) {
          /* 涉秦冲突：确切损耗（秦自身为准确值） */
          strCell = '<span class="num">' + c.intensity + "</span>";
          lossCell = "折兵 −" + fmt(QX.PARAMS.conflictTroopLoss * c.intensity) +
            " 万 · 耗银 −" + fmt(QX.PARAMS.conflictSilverLoss * c.intensity) + " 万两（确切）";
        } else if (ilvl >= 2) {
          strCell = '<span class="dim">估计：' + (c.active ? "对峙" : "缓和") + "</span>";
          lossCell = "据探报，双方互有折损，战事" + (c.active ? "仍在持续" : "已趋缓") + "（具体未详）";
        } else if (ilvl >= 1) {
          strCell = '<span class="dim">估计：' + (c.active ? "对峙" : "缓和") + "</span>";
          lossCell = "据使者，双方互有折损（具体未详）";
        } else {
          strCell = '<span class="dim">未详</span>';
          lossCell = "互有折损（据风闻，详情未详）";
        }
        h += "<tr><td style='color:var(--title)'>" + esc(c.name) + "</td><td class='dim'>" +
          esc(c.sides[0]) + " · " + esc(c.sides[1]) + "</td><td>" + strCell + "</td>" +
          "<td class='dim'>" + (c.active ? "对峙" : "缓和") + "</td>" +
          "<td class='dim'>" + lossCell + "</td></tr>";
      });
      h += "</table>";
      h += '<div class="note">边境冲突演示只改数值与天下纪事，<b>不涉及地图疆界变动</b>；' +
        "仅涉秦冲突显示确切损耗，他国冲突为公开战况或使者/探报估计。中立邦（" +
        esc(QX.PARAMS.neutral.join("、")) + "）只防御不主动开战；名单尚待讨论。</div>";
      return { html: h, sub: this.seasonLabel() + " · 军务切片", wide: true };
    }
    };
  };
})(typeof window !== "undefined" ? window : globalThis);
