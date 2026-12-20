/* 《群雄》治理、关市与政策视图。classic-script 工厂；依赖由 qx-ui.js 显式注入。
   原视图函数逐字搬运；返回的方法须直接装配到 QXUI，保留调用时 this。 */
(function (root) {
  "use strict";
  root.QXUIGovernance = function (deps) {
    if (!deps || !deps.QX) throw new Error("[qx-ui-governance] 缺少依赖 QX");
    if (typeof deps.esc !== "function") throw new Error("[qx-ui-governance] 缺少依赖 esc");
    if (typeof deps.fmt !== "function") throw new Error("[qx-ui-governance] 缺少依赖 fmt");
    if (typeof deps.signed !== "function") throw new Error("[qx-ui-governance] 缺少依赖 signed");
    var QX = deps.QX, esc = deps.esc, fmt = deps.fmt, signed = deps.signed;
    return {
    viewCourt: function () {
      var st = this.state, self = this;
      var pend = QX.pendingDeliberations(st);
      var h = "";
      h += '<div class="qx-gate' + (pend.length ? "" : " ok") + '">' +
        (st.phase === "report"
          ? "本季已结算。新朝议将随下一季开头一并呈上（结算途中不弹出）。"
          : pend.length
            ? "尚有 <b>" + pend.length + "</b> 项必须回应的朝议。朝议不消耗行动力；<b>全部处理完才能进入下一季</b>。确认后本季不可更改。"
            : "本季朝议已毕，可从「季末结算」进入下一季。") +
        "</div>";
      if (st.gameOver) h += '<div class="qx-gate">秦国已覆亡，朝议终止。</div>';
      pend.forEach(function (d) {
        h += '<div class="qx-delib">';
        h += '<div class="qx-delib-title">' + esc(d.title) +
          ' <span class="qx-delib-tag">' + (d.kind === "court" ? "开局朝议" : "被动事件") + "</span>" +
          '<span class="qx-delib-tag">第' + d.season + "季</span></div>";
        h += '<div class="qx-delib-text">' + esc(d.text) + "</div>";
        if (st.phase === "report" || st.gameOver) {
          h += '<div class="qx-delib-done">将于下一季开始时裁决（本季已锁定）</div>';
        } else {
          d.options.forEach(function (o) {
            h += '<button type="button" class="qx-opt" data-qx="delib" data-d="' + esc(d.id) +
              '" data-o="' + esc(o.id) + '"><b>' + esc(o.label) + "</b><span>" + esc(o.desc) + "</span></button>";
          });
        }
        h += "</div>";
      });
      var done = st.deliberations.filter(function (d) { return d.resolved; });
      if (done.length) {
        h += '<div class="sec">本季已决<span class="sec-line"></span></div>';
        done.slice(-6).forEach(function (d) {
          h += '<div class="qx-delib-done"><b>' + esc(d.title) + "</b> → " +
            esc(d.resolved.label) + ' <span style="color:var(--ink-faint)">' + esc(d.resolved.desc || "") + "</span></div>";
        });
      }
      if (!pend.length && !done.length) h += '<div class="qx-empty">暂无朝议</div>';
      return { html: h, sub: this.seasonLabel() + " · 待决 " + pend.length, wide: true };
    },

    viewOfficials: function () {
      var st = this.state;
      var h = '<div class="note">' + esc(QX.PARAMS.officialNote) + "</div>";
      h += '<table class="qx-table"><tr><th>官职</th><th>官员</th><th>倾向</th><th>关系</th></tr>';
      QX.PARAMS.officials.forEach(function (o) {
        var rel = st.player.officials[o.name] != null ? st.player.officials[o.name] : 50;
        var good = rel >= 60, bad = rel <= 35;
        h += "<tr><td>" + esc(o.title) + '</td><td style="color:var(--title)">' + esc(o.name) +
          '</td><td class="dim">' + esc(o.lean) + "</td><td>" +
          '<span class="qx-rel-bar' + (good ? " good" : bad ? " bad" : "") + '"><i style="width:' + rel + '%"></i></span>' +
          '<span class="num">' + rel + "</span></td></tr>";
      });
      h += "</table>";
      var d = st.player.pendingPolicyDiscussion;
      if (d) {
        h += '<div class="sec">新政讨论 · ' + esc(d.name) + '<span class="sec-line"></span></div>';
        h += this.voicesHtml(d.voices);
        h += '<div class="note">' + esc(d.costNote) + "</div>";
      } else {
        h += '<div class="note">在「新政」提出政策后，此处显示各官员支持/反对与理由。关系会影响表态。</div>';
      }
      return { html: h, sub: this.seasonLabel() + " · 6 席切片", wide: true };
    },

    voicesHtml: function (voices) {
      var h = '<div class="qx-voices">';
      voices.forEach(function (v) {
        var cls = v.stance > 0 ? "up" : v.stance < 0 ? "down" : "mid";
        var word = v.stance > 0 ? "● 支持" : v.stance < 0 ? "▲ 反对" : "○ 中立";
        h += '<div class="qx-voice"><span class="who">' + esc(v.off) + "</span>" +
          '<span class="stance ' + cls + '">' + word + "</span>" +
          '<span class="why">' + esc(v.reason) + "</span></div>";
      });
      h += "</div>";
      return h;
    },

    viewState: function () {
      var st = this.state, p = st.player;
      var h = "";
      h += '<div class="qx-act"><div class="qx-act-head"><span class="qx-act-name">行动力</span>' +
        '<span class="qx-chip ap">' + p.ap + " / " + p.apMax + " 点</span>" +
        '<span class="qx-chip free">耗尽不结束游戏</span></div>' +
        '<div class="qx-act-desc">每季 2—3 点规模（演示取 3）。行动执行前会校验四资源，任一将 ≤0 即拦截。</div></div>';
      var eco = QX.previewEconomy(st);
      h += '<div class="sec">本季收支预估<span class="sec-line"></span></div>';
      h += '<div class="kv"><span class="k">季候</span><span class="v">' + eco.season +
        " · 粮产 ×" + eco.seasonGrainMul + "</span></div>";
      h += '<div class="kv"><span class="k">银两预计</span><span class="v">收入 +' + fmt(eco.silverIncome) +
        " · 用度 −" + fmt(eco.silverUpkeep) + " · 净 " + fmt(eco.silverNet) + "</span></div>";
      h += '<div class="kv"><span class="k">粮仓预计</span><span class="v">入库 +' + fmt(eco.grainIncome) +
        " · 消耗 −" + fmt(eco.grainUpkeep) + " · 净 " + fmt(eco.grainNet) + "</span></div>";
      h += '<div class="kv"><span class="k">结算后大致</span><span class="v">银 ' + fmt(eco.silverAfter) +
        " · 粮 " + fmt(eco.grainAfter) + "</span></div>";
      h += '<div class="note">' + esc(eco.note) + "</div>";
      h += '<div class="sec">主动行动<span class="sec-line"></span></div>';
      var order = ["recruit", "relief", "trade", "envoy", "scout"];
      var self = this;
      order.forEach(function (id) {
        h += self.actionCard(id, null);
      });
      return { html: h, sub: this.seasonLabel() + " · 行动力 " + p.ap + "/" + p.apMax };
    },

    actionCard: function (id, target) {
      var st = this.state;
      var def = QX.PARAMS.actions[id];
      if (!def) return "";
      var pv = QX.previewAction(st, id, { target: target });
      var h = '<div class="qx-act' + (pv.ok ? "" : " is-blocked") + '">';
      h += '<div class="qx-act-head"><span class="qx-act-name">' + esc(def.name) + "</span>" +
        '<span class="qx-chip ap">AP ' + def.ap + "</span>";
      if (pv.costs && pv.costs.silver) h += '<span class="qx-chip cost">银 −' + fmt(pv.costs.silver) + "</span>";
      if (pv.costs && pv.costs.grain) h += '<span class="qx-chip cost">粮 −' + fmt(pv.costs.grain) + "</span>";
      if (target) h += '<span class="qx-chip">目标 · ' + esc(target) + "</span>";
      h += "</div>";
      h += '<div class="qx-act-desc">' + esc(def.desc) + "</div>";
      if (pv.effects && pv.effects.length) {
        h += '<div class="qx-act-effects">';
        pv.effects.forEach(function (e) { h += '<span class="e">· ' + esc(e) + "</span>"; });
        h += "</div>";
      }
      if (!pv.ok) {
        h += '<div class="qx-block">' + pv.blockers.map(esc).join("<br>") + "</div>";
      }
      h += '<div class="qx-act-foot">';
      if (def.needsTarget && !target) {
        h += '<button type="button" class="qx-btn ghost qx-btn-sm" data-qx="goto" data-g="diplo">去「邦交」选择对象国</button>';
      } else {
        h += '<button type="button" class="qx-btn qx-btn-sm" data-qx="act" data-a="' + id + '"' +
          (target ? ' data-t="' + esc(target) + '"' : "") + (pv.ok ? "" : " disabled") + ">执 行</button>";
      }
      h += "</div></div>";
      return h;
    },

    viewTrade: function () {
      var st = this.state;
      var eco = QX.playerEconomy(st, st.seasonIdx);
      var h = '<div class="kv"><span class="k">税赋基数＋人口</span><span class="v">+' + fmt(eco.parts.silverBase) + " 万两</span></div>";
      h += '<div class="kv"><span class="k">政策影响</span><span class="v">' +
        signed(eco.parts.silverPolicy) + " 万两</span></div>";
      h += '<div class="kv"><span class="k">通商使团待入</span><span class="v">' +
        signed(st.player.boons.silverNext || 0) + " 万两（下季一次性）</span></div>";
      h += '<div class="kv"><span class="k">本季银两岁入合计</span><span class="v">+' + fmt(eco.silverIncome) + " 万两</span></div>";
      h += '<div class="note">演示数值，尚未定稿。「平准关市」政策在「新政」面板提出，效果下一季生效。</div>';
      h += '<div class="sec">通商使团<span class="sec-line"></span></div>';
      h += this.actionCard("trade", null);
      return { html: h, sub: this.seasonLabel() + " · 关市" };
    },

    viewReform: function () {
      var st = this.state, self = this;
      var h = '<div class="note"><b>首版切片</b>：3 项演示政策 / 6 席官员（非 64 席定稿）。' +
        "提出（耗 1 行动力）→ 官员表态 → 推进/暂缓；<b>确认后本季无撤销</b>，效果<b>下一季开始生效</b>。" +
        "有反对 → 成本上升、效果打折、附加每季用度。</div>";
      QX.PARAMS.policies.forEach(function (def) {
        var active = null, waiting = null, i;
        for (i = 0; i < st.player.activePolicies.length; i++)
          if (st.player.activePolicies[i].id === def.id) active = st.player.activePolicies[i];
        for (i = 0; i < st.player.pendingPolicies.length; i++)
          if (st.player.pendingPolicies[i].id === def.id) waiting = st.player.pendingPolicies[i];
        var disc = (st.player.pendingPolicyDiscussion && st.player.pendingPolicyDiscussion.id === def.id)
          ? st.player.pendingPolicyDiscussion : null;
        h += '<div class="qx-policy' + (active ? " is-active" : waiting || disc ? " is-waiting" : "") + '">';
        h += '<div class="qx-act-head"><span class="qx-policy-name">' + esc(def.name) + "</span>";
        if (active) h += '<span class="qx-policy-state on">已施行 · 第' + active.sinceTurn + "季起</span>";
        else if (waiting) h += '<span class="qx-policy-state wait">已推行 · 下季生效</span>';
        else if (disc) h += '<span class="qx-policy-state wait">讨论中 · 待决</span>';
        else h += '<span class="qx-policy-state">未提出</span>';
        h += "</div>";
        h += '<div class="qx-policy-desc">' + esc(def.desc) + "</div>";
        h += '<div class="qx-policy-effect">效果：' + esc(def.effectText) +
          " · 基础推行费 " + def.costSilver + " 万两</div>";
        if (active) {
          if (active.oppRatio > 0)
            h += '<div class="note">有反对（' + Math.round(active.oppRatio * 100) + "%）：效果 ×" +
              active.discount + "、每季附加用度 " + (active.extraUpkeep || 0) + " 万两。</div>";
          else h += '<div class="qx-delib-done">无人反对，足额施行中。</div>';
        } else if (waiting) {
          h += '<div class="qx-delib-done">已于本季确认推行，<b>下一季开始</b>计入收支（确认后本季无撤销）。</div>';
        } else if (disc) {
          h += self.voicesHtml(disc.voices);
          h += '<div class="kv"><span class="k">支持 / 反对</span><span class="v">' +
            disc.support + " / " + disc.oppose + "</span></div>";
          h += '<div class="kv"><span class="k">本次推行费</span><span class="v">' + disc.costSilver +
            " 万两 <small>（基础 " + def.costSilver + "）</small></span></div>";
          h += '<div class="note">' + esc(disc.costNote) + (disc.extraUpkeep ? "；每季附加用度 +" + disc.extraUpkeep + " 万两。" : "。") + "</div>";
          h += '<div class="qx-act-foot">' +
            '<button type="button" class="qx-btn qx-btn-sm" data-qx="enact" data-p="' + def.id + '">推 进</button>' +
            '<button type="button" class="qx-btn ghost qx-btn-sm" data-qx="defer" data-p="' + def.id + '">暂 缓</button>' +
            '<span class="qx-chip free">确认后本季无撤销 · 效果下季生效</span></div>';
        } else {
          var pvBlocked = [];
          if (st.phase !== "season") pvBlocked.push("本季已结算");
          if (st.gameOver) pvBlocked.push("游戏已结束");
          if (st.player.ap < 1) pvBlocked.push("行动力不足（提出耗 1 点）");
          if (st.player.pendingPolicyDiscussion)
            pvBlocked.push("尚有政策讨论未决：「" + st.player.pendingPolicyDiscussion.name + "」");
          h += '<div class="qx-act-foot">' +
            '<button type="button" class="qx-btn primary qx-btn-sm" data-qx="propose" data-p="' + def.id + '"' +
            (pvBlocked.length ? " disabled" : "") + ">提 出（1 AP）</button>";
          if (pvBlocked.length) h += '<span class="qx-chip bad">' + esc(pvBlocked[0]) + "</span>";
          h += "</div>";
        }
        h += "</div>";
      });
      if (st.player.activePolicies.length)
        h += '<div class="sec">施行中<span class="sec-line"></span></div>' +
          '<div class="qx-chip ok">' + st.player.activePolicies.map(function (p) { return esc(p.name); }).join("</span> <span class='qx-chip ok'>") + "</span>";
      return { html: h, sub: this.seasonLabel() + " · 政策切片 3 项", wide: true };
    }
    };
  };
})(typeof window !== "undefined" ? window : globalThis);
