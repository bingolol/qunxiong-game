/* 群雄 · 事件工坊 app.js —— 草稿工具（离线单文件）
   填表 → 实时预览 → 检查 → 保存 → 导出；渲染全用 textContent/DOM API 防注入。
   效果字段白名单对齐 qx-core.js PARAMS.events：
   silver/grain/troops/prestige/pop/cmd/noble/rel/reason */
(function () {
  "use strict";

  var SCHEMA = "qx-event-draft/1";
  var LS_DRAFTS = "qx-event-workbench.drafts.v1";
  var LS_CURRENT = "qx-event-workbench.current.v1";

  var EFF_NUM = [
    { key: "silver",   label: "银两",     unit: "万两", min: -999, max: 999 },
    { key: "grain",    label: "粮仓",     unit: "万石", min: -999, max: 999 },
    { key: "troops",   label: "兵力",     unit: "万",   min: -999, max: 999 },
    { key: "prestige", label: "名望",     unit: "点",   min: -100, max: 100 },
    { key: "pop",      label: "人口",     unit: "万",   min: -999, max: 999 },
    { key: "noble",    label: "豪绅关系", unit: "点",   min: -100, max: 100 },
    { key: "rel",      label: "外国关系", unit: "点",   min: -50,  max: 50 }
  ];
  var EFF_KEYS = ["silver", "grain", "troops", "prestige", "pop", "cmd", "noble", "rel", "reason"];
  var COMMANDERIES = ["内史", "雍", "栎阳", "陇西", "北地", "上郡"];
  var NATIONS = ["北狄", "月氏", "大夏", "西戎", "匈奴", "东胡", "扶余", "燕", "齐", "鲁",
    "宋", "吴", "越", "日本", "晋", "曹", "周", "郑", "楚", "吐蕃",
    "天竺", "蜀", "巴", "夜郎", "百漢", "桂", "占城", "狮子国", "南越", "闽", "琉球"];
  var OPT_IDS = ["a", "b", "c", "d"];
  var CMD_LIST = COMMANDERIES.join("、");
  var NATION_LIST = NATIONS.join("、");
  function isCommandery(x) { return COMMANDERIES.indexOf(x) >= 0; }
  function isNation(x) { return NATIONS.indexOf(x) >= 0; }

  var $ = function (id) { return document.getElementById(id); };
  var elTitle = $("fTitle"), elText = $("fText"), elExtra = $("fExtra");
  var elOptions = $("optionsWrap"), elAddOpt = $("btnAddOpt"), elOptHint = $("optCountHint");
  var elPreview = $("preview"), elIssues = $("issues"), elOkNote = $("okNote");
  var elDraftStatus = $("draftStatus"), elExportStatus = $("exportStatus"), elTplStatus = $("tplStatus");
  var elDraftSelect = $("draftSelect"), elDelConfirm = $("delConfirm"), elDelConfirmText = $("delConfirmText");
  var elExportBox = $("exportBox"), elTplBox = $("tplBox");
  var elImportFile = $("importFile"), elImportPaste = $("importPaste");

  var draft = null;
  var drafts = [];
  var pendingDeleteId = null;
  var storageOk = true;
  var everSaved = false;

  /* ── 工具 ── */
  function uid() { return "ev_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function nowISO() { return new Date().toISOString(); }

  function lsGet(key) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; }
    catch (e) { storageOk = false; return null; }
  }
  function lsSet(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); storageOk = true; }
    catch (e) { storageOk = false; }
  }

  function newOption(id) {
    var o = { id: id, label: "", desc: "", cmd: "", relNation: "" };
    EFF_NUM.forEach(function (f) { o[f.key] = ""; });
    return o;
  }
  function newDraft() {
    return {
      schemaVersion: SCHEMA, id: uid(), title: "", text: "",
      options: [newOption("a"), newOption("b")],
      extra: "", status: "draft", createdAt: nowISO(), updatedAt: nowISO()
    };
  }

  /* ── 数字解析 ── */
  function parseNum(raw) {
    var s = String(raw == null ? "" : raw).trim();
    if (s === "") return { empty: true, value: 0 };
    if (!/^-?\d+(\.\d+)?$/.test(s)) return { empty: false, bad: true, value: NaN };
    var n = parseFloat(s);
    if (!isFinite(n)) return { empty: false, bad: true, value: NaN };
    return { empty: false, value: n };
  }

  /* ── 校验：人话提示 + 字段定位 ── */
  function validate(d) {
    var out = [];
    function add(level, fieldId, msg) { out.push({ level: level, fieldId: fieldId, msg: msg }); }

    if (!d.title.trim()) add("error", "fTitle", "第一步：还差「事件标题」，请填一句话标题。");
    else if (d.title.trim().length > 40) add("warn", "fTitle", "标题超过 40 字，朝议卡片上会很长，建议精简。");

    if (!d.text.trim()) add("error", "fText", "第一步：还差「背景描述」，玩家要在卡片上读到事件起因。");

    var n = d.options.length;
    if (n < 2) add("error", "btnAddOpt", "第二步：至少需要 2 个选项，现在只有 " + n + " 个。");
    if (n > 4) add("error", "optionsWrap", "第二步：最多只能有 4 个选项，现在有 " + n + " 个，请删掉多余的。");

    var seenIds = {};
    d.options.forEach(function (o, i) {
      var base = "第 " + (i + 1) + " 个选项";
      if (!o.label.trim()) add("error", "opt-" + i + "-label", base + "：缺「选项文字」，玩家不知道该点什么。");
      else if (o.label.trim().length > 24) add("warn", "opt-" + i + "-label", base + "：选项文字超过 24 字，建议精简。");

      if (!o.desc.trim()) add("error", "opt-" + i + "-desc", base + "：缺「后果说明」，请一句话写清选了会发生什么。");

      if (seenIds[o.id]) add("error", "opt-" + i + "-label", base + "：选项 ID 与前面重复（都是 " + o.id + "）。");
      seenIds[o.id] = true;

      var hasNum = false, hasRel = false, hasPop = false;
      EFF_NUM.forEach(function (f) {
        if (f.key === "rel") return;
        var r = parseNum(o[f.key]);
        var fid = "opt-" + i + "-" + f.key;
        if (r.bad) { add("error", fid, base + " · " + f.label + "：不是有效数字，只能填数字（例：-6、3）。"); return; }
        if (r.empty) return;
        if (r.value < f.min || r.value > f.max) {
          add("error", fid, base + " · " + f.label + "：超出范围，需在 " + f.min + " 到 " + f.max + " 之间。");
          return;
        }
        if (r.value !== 0) { hasNum = true; if (f.key === "pop") hasPop = true; }
      });

      var relR = parseNum(o.rel);
      if (relR.bad) add("error", "opt-" + i + "-rel", base + " · 外国关系：不是有效数字（例：8、-6）。");
      else if (!relR.empty && (relR.value < -50 || relR.value > 50)) add("error", "opt-" + i + "-rel", base + " · 外国关系：超出范围，需在 -50 到 50 之间。");
      else if (!relR.empty && relR.value !== 0) { hasRel = true; hasNum = true; }

      if (o.cmd && !isCommandery(o.cmd))
        add("error", "opt-" + i + "-cmd", base + "：人口发生地「" + o.cmd + "」不是已知郡（可选：" + CMD_LIST + "）—— 请重新选择，未选对时该人口影响不会应用。");
      if (o.relNation && !isNation(o.relNation))
        add("error", "opt-" + i + "-relNation", base + "：关系对象「" + o.relNation + "」不是已知国家（可选：" + NATION_LIST + "）—— 请重新选择，未选对时该关系影响不会应用。");

      if (hasPop && !o.cmd)
        add("error", "opt-" + i + "-cmd", base + "：填了「人口」增减，但没选影响哪个郡 —— 请选择郡；未选目标时该影响不会应用。");
      if (hasRel && !o.relNation)
        add("error", "opt-" + i + "-relNation", base + "：填了「外国关系」，但没选哪个国家 —— 请选择国家；未选目标时该影响不会应用。");

      if (!hasNum)
        add("info", "opt-" + i + "-desc", base + "：没有任何数值效果（纯叙事选项）—— 游戏里选它不会改变任何资源。");
    });
    return out;
  }

  /* ── 草稿 → 导出对象（eff 走白名单） ── */
  function buildEff(o) {
    var eff = {};
    var reason = o.label.trim() || o.desc.trim();
    if (reason) eff.reason = reason.slice(0, 40);
    EFF_NUM.forEach(function (f) {
      if (f.key === "rel") return;
      var r = parseNum(o[f.key]);
      if (r.empty || r.bad || r.value === 0) return;
      if (f.key === "pop") {
        if (!isCommandery(o.cmd)) return;   /* 未选郡 / 未知郡都不应用（双保险） */
        eff.pop = r.value; eff.cmd = o.cmd; return;
      }
      eff[f.key] = r.value;
    });
    var relR = parseNum(o.rel);
    if (!relR.empty && !relR.bad && relR.value !== 0 && isNation(o.relNation)) {
      var rel = {}; rel[o.relNation] = relR.value; eff.rel = rel;
    }
    var clean = {};
    Object.keys(eff).forEach(function (k) { if (EFF_KEYS.indexOf(k) >= 0) clean[k] = eff[k]; });
    return clean;
  }

  function buildExportObject(d) {
    return {
      schemaVersion: SCHEMA,
      id: d.id,
      title: d.title.trim(),
      text: d.text.trim(),
      options: d.options.map(function (o) {
        return { id: o.id, label: o.label.trim(), desc: o.desc.trim(), eff: buildEff(o) };
      }),
      extra: d.extra || "",
      status: "draft",
      meta: {
        tool: "event-workbench/1",
        kind: "qunxiong.eventDraft",
        createdAt: d.createdAt,
        updatedAt: nowISO(),
        exportedAt: nowISO(),
        target: "qx-core.js · PARAMS.events",
        mapping: "id/title/text/options 可直接映射为 PARAMS.events 中的一条事件；extra/status/meta 为草稿元数据，Codex 润色时可丢弃或改写。",
        note: "保存为草稿，交 Codex 润色验收后加入游戏；本工具不发布、不改动游戏。"
      }
    };
  }

  /* ── 导出：可读文本 ── */
  function effText(o) {
    var parts = [];
    EFF_NUM.forEach(function (f) {
      if (f.key === "rel") return;
      var r = parseNum(o[f.key]);
      if (r.empty || r.bad || r.value === 0) return;
      if (f.key === "pop" && !isCommandery(o.cmd)) return;
      parts.push(f.label + " " + (r.value > 0 ? "+" : "") + r.value);
    });
    var rr = parseNum(o.rel);
    if (!rr.empty && !rr.bad && rr.value !== 0 && isNation(o.relNation))
      parts.push("与" + o.relNation + "关系 " + (rr.value > 0 ? "+" : "") + rr.value);
    return parts.length ? parts.join(" · ") : "无资源变化（纯叙事）";
  }

  function buildExportText(d) {
    var L = [];
    L.push("【群雄 · 事件草稿】（草稿 —— 保存为草稿，交 Codex 润色验收后加入游戏）");
    L.push("");
    L.push("标题：" + (d.title.trim() || "（未填）"));
    L.push("背景：" + (d.text.trim() || "（未填）"));
    L.push("");
    d.options.forEach(function (o, i) {
      L.push((i + 1) + "）" + (o.label.trim() || "（未填选项文字）"));
      L.push("   后果：" + (o.desc.trim() || "（未填后果说明）"));
      L.push("   数值：" + effText(o));
      if (o.cmd && isCommandery(o.cmd) && parseNum(o.pop).value) L.push("   人口发生地：" + o.cmd);
      if (o.relNation && isNation(o.relNation) && parseNum(o.rel).value) L.push("   关系对象：" + o.relNation);
    });
    L.push("");
    L.push("—— 补充设想（以下机制游戏暂未实现，仅作说明，不要当作已支持）——");
    L.push((d.extra && d.extra.trim()) ? d.extra.trim() : "（无）");
    L.push("");
    L.push("—— 元数据 ——");
    L.push("草稿 ID：" + d.id + "；状态：draft（未入游戏）");
    L.push("导出时间：" + nowISO());
    L.push("说明：把这段文字直接发给 Codex 即可；或提供下载的 JSON 文件路径。");
    return L.join("\n");
  }

  /* ── 导入校验 ── */
  function importFromObject(obj) {
    var errs = [];
    if (!obj || typeof obj !== "object" || Array.isArray(obj))
      return { errors: ["这不是一个事件草稿对象（JSON 顶层应是 { … }）。"] };

    if (obj.schemaVersion !== undefined && obj.schemaVersion !== SCHEMA && obj.schemaVersion !== 1)
      errs.push("schemaVersion 不认识：" + JSON.stringify(obj.schemaVersion) + "（本工具版本为 " + SCHEMA + "）。");
    if (typeof obj.title !== "string" || !obj.title.trim()) errs.push("缺 title（事件标题），或不是文字。");
    if (typeof obj.text !== "string" || !obj.text.trim()) errs.push("缺 text（背景描述），或不是文字。");
    if (!Array.isArray(obj.options)) { errs.push("缺 options（选项数组）。"); return { errors: errs }; }
    if (obj.options.length < 2 || obj.options.length > 4) errs.push("options 必须是 2—4 个，现在是 " + obj.options.length + " 个。");

    var seen = {}, options = [];
    obj.options.forEach(function (raw, i) {
      var no = "第 " + (i + 1) + " 个选项";
      if (!raw || typeof raw !== "object") { errs.push(no + "：不是对象。"); return; }
      var oid = typeof raw.id === "string" && raw.id ? raw.id : (OPT_IDS[i] || ("o" + i));
      if (seen[oid]) errs.push(no + "：选项 ID 重复（" + oid + "）。");
      seen[oid] = true;
      if (typeof raw.label !== "string" || !raw.label.trim()) errs.push(no + "：缺 label（选项文字）。");
      if (typeof raw.desc !== "string" || !raw.desc.trim()) errs.push(no + "：缺 desc（后果说明）。");

      var o = newOption(oid);
      o.label = typeof raw.label === "string" ? raw.label : "";
      o.desc = typeof raw.desc === "string" ? raw.desc : "";
      var eff = raw.eff && typeof raw.eff === "object" ? raw.eff : {};
      Object.keys(eff).forEach(function (k) {
        if (EFF_KEYS.indexOf(k) < 0) { errs.push(no + "：eff 含白名单外字段「" + k + "」，本工具不接受。"); return; }
        if (k === "reason") return;
        if (k === "cmd") {
          var cv = String(eff.cmd);
          if (!isCommandery(cv)) { errs.push(no + "：eff.cmd「" + cv + "」不是已知郡（可选：" + CMD_LIST + "），该目标不会被应用。"); return; }
          o.cmd = cv;
          return;
        }
        if (k === "rel") {
          var rel = eff.rel;
          if (rel && typeof rel === "object") {
            var ks = Object.keys(rel);
            if (ks.length === 1) {
              if (!isNation(ks[0])) { errs.push(no + "：rel 国家「" + ks[0] + "」不是已知国家（可选：" + NATION_LIST + "），该关系不会被应用。"); return; }
              o.relNation = ks[0]; o.rel = String(rel[ks[0]]);
            }
            else errs.push(no + "：rel 需且只能含一个国家，现在有 " + ks.length + " 个。");
          } else errs.push(no + "：rel 应是 { \"国家名\": 增减 } 对象。");
          return;
        }
        if (typeof eff[k] !== "number" || !isFinite(eff[k])) { errs.push(no + "：eff." + k + " 应是数字。"); return; }
        o[k] = String(eff[k]);
      });
      if (o.pop && o.pop !== "0" && !o.cmd) errs.push(no + "：有人口变化但没有 eff.cmd（郡），未选目标不会应用。");
      options.push(o);
    });

    if (errs.length) return { errors: errs };

    var id = typeof obj.id === "string" && obj.id ? obj.id : uid();
    var msg = "";
    if (drafts.some(function (x) { return x.id === id; })) { id = uid(); msg = "导入成功，但原 ID 已被占用，已改用新 ID：" + id; }

    var d = {
      schemaVersion: SCHEMA, id: id,
      title: obj.title.trim(), text: obj.text.trim(),
      options: options,
      extra: typeof obj.extra === "string" ? obj.extra : "",
      status: "draft",
      createdAt: typeof obj.createdAt === "string" ? obj.createdAt : nowISO(),
      updatedAt: nowISO()
    };
    return { draft: d, message: msg || ("导入成功：" + d.title) };
  }

  /* ── 渲染：字段构建（textContent 防注入） ── */
  function labelFor(htmlFor, text, hint) {
    var lab = document.createElement("label");
    lab.setAttribute("for", htmlFor);
    lab.textContent = text;
    if (hint) {
      var sp = document.createElement("span");
      sp.className = "eff-unit";
      sp.textContent = "　" + hint;
      lab.appendChild(sp);
    }
    return lab;
  }

  function field(opts) {
    var wrap = document.createElement("div");
    wrap.className = "field";
    var id = opts.id;
    wrap.appendChild(labelFor(id, opts.label, opts.hint));
    var input = document.createElement("input");
    input.type = opts.type || "text";
    input.id = id;
    if (opts.numeric) { input.className = "eff-num"; input.inputMode = opts.integer ? "numeric" : "decimal"; }
    if (opts.placeholder) input.placeholder = opts.placeholder;
    if (opts.maxlength) input.maxLength = opts.maxlength;
    input.value = opts.value || "";
    wrap.appendChild(input);
    if (opts.foot) {
      var f = document.createElement("p");
      f.className = "hint";
      f.textContent = opts.foot;
      wrap.appendChild(f);
    }
    return wrap;
  }

  function textareaField(opts) {
    var wrap = document.createElement("div");
    wrap.className = "field";
    wrap.appendChild(labelFor(opts.id, opts.label, opts.hint));
    var ta = document.createElement("textarea");
    ta.id = opts.id;
    if (opts.placeholder) ta.placeholder = opts.placeholder;
    ta.rows = opts.rows || 3;
    ta.value = opts.value || "";
    wrap.appendChild(ta);
    if (opts.foot) {
      var f = document.createElement("p");
      f.className = "hint";
      f.textContent = opts.foot;
      wrap.appendChild(f);
    }
    return wrap;
  }

  function selectField(opts) {
    var wrap = document.createElement("div");
    wrap.className = "field";
    wrap.appendChild(labelFor(opts.id, opts.label, opts.hint));
    var sel = document.createElement("select");
    sel.id = opts.id;
    opts.options.forEach(function (op) {
      var o = document.createElement("option");
      o.value = op.value;
      o.textContent = op.label;
      sel.appendChild(o);
    });
    sel.value = opts.value || "";
    wrap.appendChild(sel);
    return wrap;
  }

  /* ── 渲染：选项卡 ── */
  function renderOptions() {
    elOptions.textContent = "";
    var n = draft.options.length;
    elOptHint.textContent = "共 " + n + " 个选项（最少 2、最多 4）";
    elAddOpt.disabled = n >= 4;

    draft.options.forEach(function (o, i) {
      var card = document.createElement("section");
      card.className = "opt-card";
      card.setAttribute("aria-label", "第 " + (i + 1) + " 个选项");

      var head = document.createElement("div");
      head.className = "opt-card-head";
      var h = document.createElement("h3");
      h.className = "opt-card-title";
      h.textContent = "选项 " + (i + 1);
      head.appendChild(h);
      if (n > 2) {
        var rm = document.createElement("button");
        rm.type = "button";
        rm.className = "btn btn-ghost btn-sm";
        rm.textContent = "删除此选项";
        rm.addEventListener("click", function () {
          draft.options.splice(i, 1);
          draft.options.forEach(function (op, j) { op.id = OPT_IDS[j] || op.id; });
          touch();
        });
        head.appendChild(rm);
      }
      card.appendChild(head);

      card.appendChild(field({
        id: "opt-" + i + "-label", label: "选项文字", hint: "玩家看到的按钮，≤24 字",
        value: o.label, maxlength: 24, placeholder: "例：准其互市，以柔制夷"
      }));
      card.appendChild(textareaField({
        id: "opt-" + i + "-desc", label: "后果说明", hint: "选了会发生什么，一句话",
        value: o.desc, rows: 2, placeholder: "例：匈奴入贡互市，边患稍缓"
      }));

      var grid = document.createElement("div");
      grid.className = "opt-grid";
      EFF_NUM.forEach(function (f) {
        if (f.key === "rel") return;
        grid.appendChild(field({
          id: "opt-" + i + "-" + f.key, label: f.label, hint: f.unit + "（可留空）",
          numeric: true, integer: f.key === "prestige" || f.key === "noble",
          value: o[f.key], placeholder: "0"
        }));
      });
      grid.appendChild(field({
        id: "opt-" + i + "-rel", label: "外国关系", hint: "点（可留空）",
        numeric: true, value: o.rel, placeholder: "0"
      }));
      card.appendChild(grid);

      var tgt = document.createElement("div");
      tgt.className = "target-row";
      var cmdOpts = [{ value: "", label: "（不选 —— 人口变化不会应用）" }].concat(
        COMMANDERIES.map(function (c) { return { value: c, label: c }; }));
      if (o.cmd && !isCommandery(o.cmd))
        cmdOpts.splice(1, 0, { value: o.cmd, label: "⚠ 未知目标：" + o.cmd + "（请重新选择郡）" });
      tgt.appendChild(selectField({
        id: "opt-" + i + "-cmd", label: "人口发生地（郡）", hint: "仅在填了人口时必选",
        options: cmdOpts, value: o.cmd
      }));
      var nationOpts = [{ value: "", label: "（不选 —— 外国关系不会应用）" }].concat(
        NATIONS.map(function (c) { return { value: c, label: c }; }));
      if (o.relNation && !isNation(o.relNation))
        nationOpts.splice(1, 0, { value: o.relNation, label: "⚠ 未知目标：" + o.relNation + "（请重新选择国家）" });
      tgt.appendChild(selectField({
        id: "opt-" + i + "-relNation", label: "关系对象（国家）", hint: "仅在填了外国关系时必选",
        options: nationOpts, value: o.relNation
      }));
      card.appendChild(tgt);

      elOptions.appendChild(card);
    });

    /* 绑定输入（只存值 + 刷新预览，不重建 DOM，避免打字时丢焦点） */
    draft.options.forEach(function (o, i) {
      function bind(key) {
        var node = $("opt-" + i + "-" + key);
        if (!node) return;
        var store = function () { o[key] = node.value; touchQuiet(); };
        node.addEventListener("input", store);
        node.addEventListener("change", store);
      }
      bind("label"); bind("desc");
      EFF_NUM.forEach(function (f) { bind(f.key); });
      bind("cmd"); bind("relNation");
    });
  }

  /* ── 渲染：预览（朝议卡片，全 textContent） ── */
  function renderPreview() {
    elPreview.textContent = "";
    if (!draft.title.trim() && !draft.text.trim() && draft.options.every(function (o) { return !o.label.trim(); })) {
      var ph = document.createElement("p");
      ph.className = "qx-preview-empty";
      ph.textContent = "填好标题与背景后，这里会显示游戏中的朝议卡片长什么样。";
      elPreview.appendChild(ph);
      return;
    }
    var box = document.createElement("article");
    box.className = "qx-delib";
    var head = document.createElement("p");
    head.className = "qx-delib-title";
    var t = document.createElement("strong");
    t.textContent = draft.title.trim() || "（未填标题）";
    head.appendChild(t);
    var tag = document.createElement("span");
    tag.className = "qx-delib-tag";
    tag.textContent = "草稿预览";
    head.appendChild(tag);
    box.appendChild(head);
    var p = document.createElement("p");
    p.className = "qx-delib-text";
    p.textContent = draft.text.trim() || "（未填背景描述）";
    box.appendChild(p);
    var ul = document.createElement("div");
    ul.className = "qx-dos";
    draft.options.forEach(function (o) {
      var b = document.createElement("div");
      b.className = "qx-opt";
      var lb = document.createElement("b");
      lb.textContent = o.label.trim() || "（未填选项文字）";
      var ds = document.createElement("span");
      ds.textContent = o.desc.trim() || "（未填后果说明）";
      var ef = document.createElement("i");
      var txt = effText(o);
      ef.className = txt.indexOf("无资源变化") === 0 ? "opt-eff none" : "opt-eff";
      ef.textContent = txt;
      b.appendChild(lb); b.appendChild(ds); b.appendChild(ef);
      ul.appendChild(b);
    });
    box.appendChild(ul);
    elPreview.appendChild(box);
  }

  /* ── 渲染：校验问题列表（elIssues 即 ul.issues） ── */
  function issueButton(it) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "issue issue-" + it.level;
    var tag = document.createElement("span");
    tag.className = "issue-tag";
    tag.textContent = it.level === "error" ? "错误" : it.level === "warn" ? "注意" : "提示";
    btn.appendChild(tag);
    btn.appendChild(document.createTextNode(it.msg));
    if (it.fieldId) btn.addEventListener("click", function () { focusField(it.fieldId); });
    return btn;
  }

  function renderIssues(issues) {
    elIssues.textContent = "";
    var errs = issues.filter(function (x) { return x.level === "error"; });
    var warns = issues.filter(function (x) { return x.level === "warn"; });
    var infos = issues.filter(function (x) { return x.level === "info"; });

    if (!issues.length) {
      elOkNote.hidden = false;
      elOkNote.textContent = "✓ 检查通过：没有发现问题，可以保存并导出。";
      return;
    }
    elOkNote.hidden = true;
    issues.forEach(function (it) {
      var li = document.createElement("li");
      li.appendChild(issueButton(it));
      elIssues.appendChild(li);
    });
    var sum = document.createElement("li");
    sum.className = "issue-sum";
    sum.textContent = "共 " + issues.length + " 条：错误 " + errs.length + "、注意 " + warns.length + "、提示 " + infos.length
      + "。点击任意一条可跳到对应输入框。";
    elIssues.appendChild(sum);
  }

  function focusField(fieldId) {
    var node = $(fieldId);
    if (!node) return;
    node.scrollIntoView({ behavior: "smooth", block: "center" });
    try { node.focus({ preventScroll: true }); } catch (e) { node.focus(); }
    node.classList.add("bad-input");
    setTimeout(function () { node.classList.remove("bad-input"); }, 1600);
  }

  /* ── 状态条 ── */
  function setStatus(node, msg, ok) {
    if (!node) return;
    node.textContent = msg;
    node.className = "status " + (ok === false ? "err" : ok === true ? "ok" : "");
  }

  /* ── 刷新（重渲染选项/预览/状态） ── */
  function touch() {
    draft.updatedAt = nowISO();
    saveCurrent();
    renderOptions();
    renderPreview();
    updateSaveBar();
  }
  function touchQuiet() { draft.updatedAt = nowISO(); saveCurrent(); renderPreview(); updateSaveBar(); }

  function updateSaveBar() {
    if (!storageOk) { setStatus(elDraftStatus, "浏览器本地存储不可用：刷新后草稿会丢失。请用「导出」保存。", false); return; }
    if (!everSaved) { setStatus(elDraftStatus, "开始输入后，内容会自动暂存在本机（刷新不丢）。"); return; }
    setStatus(elDraftStatus, "已自动暂存在本机（" + fmtTime(draft.updatedAt) + "）。点「保存草稿」可加入草稿列表。");
  }

  function fmtTime(iso) {
    try {
      var d = new Date(iso);
      function z(n) { return (n < 10 ? "0" : "") + n; }
      return (d.getMonth() + 1) + "月" + d.getDate() + "日 " + z(d.getHours()) + ":" + z(d.getMinutes());
    } catch (e) { return iso; }
  }

  /* ── 存储：工作副本 / 草稿列表 ── */
  function saveCurrent() { lsSet(LS_CURRENT, draft); everSaved = true; }
  function loadCurrent() {
    /* 工作副本是本工具自己的扁平结构（选项字段直接挂），不能走 eff 格式的 importFromObject */
    var c = lsGet(LS_CURRENT);
    if (!c || typeof c !== "object" || !Array.isArray(c.options) || !c.options.length) return newDraft();
    var d = newDraft();
    if (typeof c.id === "string" && c.id) d.id = c.id;
    if (typeof c.title === "string") d.title = c.title;
    if (typeof c.text === "string") d.text = c.text;
    if (typeof c.extra === "string") d.extra = c.extra;
    if (typeof c.createdAt === "string") d.createdAt = c.createdAt;
    if (typeof c.updatedAt === "string") d.updatedAt = c.updatedAt;
    d.options = c.options.slice(0, 4).map(function (raw, i) {
      var o = newOption(OPT_IDS[i] || ("o" + i));
      if (raw && typeof raw === "object") {
        if (typeof raw.id === "string" && raw.id) o.id = raw.id;
        if (typeof raw.label === "string") o.label = raw.label;
        if (typeof raw.desc === "string") o.desc = raw.desc;
        if (typeof raw.cmd === "string") o.cmd = raw.cmd;
        if (typeof raw.relNation === "string") o.relNation = raw.relNation;
        EFF_NUM.forEach(function (f) { if (typeof raw[f.key] === "string") o[f.key] = raw[f.key]; });
      }
      return o;
    });
    if (d.options.length < 2) return newDraft();
    everSaved = true;
    return d;
  }
  function loadDrafts() {
    var list = lsGet(LS_DRAFTS);
    drafts = Array.isArray(list) ? list : [];
  }
  function saveDrafts() { lsSet(LS_DRAFTS, drafts); }

  function saveDraft() {
    var issues = validate(draft);
    var errs = issues.filter(function (x) { return x.level === "error"; });
    renderIssues(issues);
    if (errs.length) {
      focusField(errs[0].fieldId);
      setStatus(elDraftStatus, "还有 " + errs.length + " 个错误，先改完才能保存为草稿（已定位第一条）。", false);
      return;
    }
    draft.updatedAt = nowISO();
    var i = drafts.findIndex(function (x) { return x.id === draft.id; });
    var copy = JSON.parse(JSON.stringify(draft));
    if (i >= 0) drafts[i] = copy; else drafts.unshift(copy);
    saveDrafts();
    renderDraftSelect();
    setStatus(elDraftStatus, "已保存为草稿「" + draft.title.trim() + "」。可随时导出，交 Codex 润色验收后加入游戏。", true);
  }

  function renderDraftSelect() {
    elDraftSelect.textContent = "";
    var ph = document.createElement("option");
    ph.value = "";
    ph.textContent = drafts.length ? "载入已有草稿…" : "（还没有保存过的草稿）";
    elDraftSelect.appendChild(ph);
    drafts.slice().sort(function (a, b) { return (b.updatedAt || "").localeCompare(a.updatedAt || ""); })
      .forEach(function (d) {
        var o = document.createElement("option");
        o.value = d.id;
        o.textContent = (d.title || "（未填标题）") + " · " + fmtTime(d.updatedAt || d.createdAt);
        elDraftSelect.appendChild(o);
      });
  }

  function loadDraftById(id) {
    var d = drafts.find(function (x) { return x.id === id; });
    if (!d) return;
    draft = JSON.parse(JSON.stringify(d));
    fillForm();
    setStatus(elDraftStatus, "已载入草稿「" + draft.title + "」。", true);
  }

  function deleteDraft(id) {
    drafts = drafts.filter(function (x) { return x.id !== id; });
    saveDrafts();
    renderDraftSelect();
    if (draft && draft.id === id) setStatus(elDraftStatus, "已删除该草稿（当前编辑副本仍保留，可继续改）。", true);
    else setStatus(elDraftStatus, "已删除该草稿。", true);
  }

  function duplicateDraft(id) {
    var d = drafts.find(function (x) { return x.id === id; });
    if (!d) return;
    var copy = JSON.parse(JSON.stringify(d));
    copy.id = uid();
    copy.title = (copy.title || "未命名") + "（副本）";
    copy.createdAt = copy.updatedAt = nowISO();
    drafts.unshift(copy);
    saveDrafts();
    renderDraftSelect();
    draft = JSON.parse(JSON.stringify(copy));
    fillForm();
    setStatus(elDraftStatus, "已复制为新草稿「" + copy.title + "」。", true);
  }

  /* ── 表单 ↔ 草稿 ── */
  function fillForm() {
    elTitle.value = draft.title;
    elText.value = draft.text;
    elExtra.value = draft.extra || "";
    renderOptions();
    renderPreview();
    updateSaveBar();
    setStatus(elExportStatus, "");
    setStatus(elTplStatus, "");
    elIssues.textContent = "";
    elOkNote.hidden = true;
  }

  function bindMainFields() {
    elTitle.addEventListener("input", function () { draft.title = elTitle.value; touchQuiet(); });
    elText.addEventListener("input", function () { draft.text = elText.value; touchQuiet(); });
    elExtra.addEventListener("input", function () { draft.extra = elExtra.value; touchQuiet(); });
    elAddOpt.addEventListener("click", function () {
      if (draft.options.length >= 4) return;
      var id = OPT_IDS[draft.options.length] || ("o" + draft.options.length);
      draft.options.push(newOption(id));
      touch();
      var node = $("opt-" + (draft.options.length - 1) + "-label");
      if (node) node.focus();
    });
  }

  /* ── 检查 / 保存 ── */
  function doCheck() {
    var issues = validate(draft);
    renderIssues(issues);
    var errs = issues.filter(function (x) { return x.level === "error"; });
    if (!errs.length) setStatus(elDraftStatus, "检查完成：" + (issues.length ? "有 " + issues.length + " 条提示，无阻断错误。" : "全部通过。"), true);
    else setStatus(elDraftStatus, "检查完成：" + errs.length + " 个错误需修改，点击列表可跳转。", false);
  }

  /* ── 导出 ── */
  function beforeExport(kind) {
    var issues = validate(draft);
    renderIssues(issues);
    var errs = issues.filter(function (x) { return x.level === "error"; });
    if (errs.length) {
      focusField(errs[0].fieldId);
      setStatus(elExportStatus, "还有 " + errs.length + " 个错误，修正后才能导出（已定位第一条）。", false);
      return null;
    }
    setStatus(elExportStatus, "检查通过（" + kind + "）。", true);
    return draft;
  }

  function exportObject() {
    var ok = beforeExport("JSON");
    if (!ok) return null;
    return buildExportObject(ok);
  }
  function exportText() {
    var ok = beforeExport("文本");
    if (!ok) return null;
    return buildExportText(ok);
  }

  function safeName(s) {
    return String(s || "event").replace(/[\\/:*?"<>|\s]+/g, "_").slice(0, 40) || "event";
  }

  function copyText(text, node, okMsg) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      var done = false;
      try { done = document.execCommand("copy"); } catch (e) { done = false; }
      document.body.removeChild(ta);
      setStatus(node, done ? okMsg : "复制失败，请手动全选文本复制。", done ? true : false);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        setStatus(node, okMsg, true);
      }).catch(fallback);
    } else fallback();
  }

  function download(filename, content, mime) {
    try {
      var blob = new Blob([content], { type: mime + ";charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      return true;
    } catch (e) { return false; }
  }

  function fillExportBox(content) {
    elExportBox.value = content;
    elExportBox.focus();
    elExportBox.setSelectionRange(0, content.length);
    elExportBox.scrollTop = 0;
  }

  function doExportText() {
    var content = exportText();
    if (content == null) return;
    fillExportBox(content);
    copyText(content, elExportStatus, "可读文本已显示在下方并复制到剪贴板，直接粘贴发给 Codex 即可。");
  }

  function doExportJson() {
    var o = exportObject();
    if (o == null) return;
    var content = JSON.stringify(o, null, 2);
    fillExportBox(content);
    var filename = safeName(draft.title) + "_草稿.json";
    var ok = download(filename, content, "application/json");
    if (ok) setStatus(elExportStatus, "JSON 已下载为 " + filename + "（文本也显示在下方）。把文件发给 Codex 即可。", true);
    else copyText(content, elExportStatus, "下载失败，JSON 已显示在下方并复制到剪贴板，请自行保存为 .json 文件。");
  }

  /* ── 导入 ── */
  function applyImport(res) {
    if (res.errors && res.errors.length) {
      elIssues.textContent = "";
      res.errors.slice(0, 20).forEach(function (m) {
        var li = document.createElement("li");
        li.appendChild(issueButton({ level: "error", msg: m }));
        elIssues.appendChild(li);
      });
      elOkNote.hidden = true;
      setStatus(elExportStatus, "导入失败：JSON 有 " + res.errors.length + " 处问题，详见「检查」列表。", false);
      return;
    }
    draft = res.draft;
    fillForm();
    setStatus(elExportStatus, res.message + (res.message.indexOf("新 ID") >= 0 ? "（原 ID 冲突已自动处理）" : ""), true);
  }

  function readImportText(raw) {
    var text = String(raw || "").trim();
    if (!text) { setStatus(elExportStatus, "没有内容可导入。", false); return; }
    var obj;
    try { obj = JSON.parse(text); }
    catch (e) { setStatus(elExportStatus, "不是合法 JSON：" + (e && e.message ? e.message : "解析失败"), false); return; }
    applyImport(importFromObject(obj));
  }

  function bindImport() {
    elImportFile.addEventListener("change", function () {
      var f = elImportFile.files && elImportFile.files[0];
      if (!f) return;
      var r = new FileReader();
      r.onload = function () { readImportText(r.result); };
      r.onerror = function () { setStatus(elExportStatus, "读取文件失败。", false); };
      r.readAsText(f, "utf-8");
      elImportFile.value = "";
    });
    $("btnImportPaste").addEventListener("click", function () {
      readImportText(elImportPaste.value);
    });
  }

  /* ── 手写事件模板 ── */
  function templateText() {
    return [
      "把下面整段复制到任意文本文件（记事本即可），改好后用本页「导入」读回来：",
      "",
      "{",
      '  "schemaVersion": "qx-event-draft/1",',
      '  "id": "ev_mine_001",',
      '  "title": "示例：边郡互市之请",',
      '  "text": "匈奴遣使请于边郡互市，朝议纷纭。",',
      "  \"options\": [",
      "    {",
      '      "id": "a",',
      '      "label": "准其互市",',
      '      "desc": "边患稍缓，然资敌之讥起。",',
      "      \"eff\": { \"silver\": -6, \"prestige\": 3, \"rel\": { \"匈奴\": 8 }, \"reason\": \"准其互市\" }",
      "    },",
      "    {",
      '      "id": "b",',
      '      "label": "闭关拒使",',
      '      "desc": "示之以强，边军戒备。",',
      "      \"eff\": { \"troops\": 2, \"prestige\": -2, \"rel\": { \"匈奴\": -8 }, \"reason\": \"闭关拒使\" }",
      "    }",
      "  ],",
      '  "extra": "（补充设想：纯草稿说明，可留空）"',
      "}",
      "",
      "字段说明：eff 只能填 silver 银两 / grain 粮仓 / troops 兵力 / prestige 名望 / pop 人口(需配 cmd 郡名) /",
      "noble 豪绅 / rel 外国关系({ \"国家名\": 点数 }) / reason 理由文字；选项 2—4 个；ID 用 a b c d。",
      "支持的郡：" + COMMANDERIES.join("、"),
      "国家名：" + NATIONS.join("、")
    ].join("\n");
  }

  function bindTemplate() {
    elTplBox.value = templateText();
    $("btnCopyTpl").addEventListener("click", function () {
      copyText(elTplBox.value, elTplStatus, "模板已复制，粘贴到记事本改好后，用「粘贴 JSON 导入」读回来。");
    });
  }

  /* ── 删除确认条 ── */
  function askDelete(id, title) {
    pendingDeleteId = id;
    elDelConfirmText.textContent = "确认删除草稿「" + (title || "未命名") + "」？删除后不可恢复。";
    elDelConfirm.hidden = false;
    $("btnDelNo").focus();
  }
  function bindDeleteConfirm() {
    $("btnDelYes").addEventListener("click", function () {
      if (pendingDeleteId) deleteDraft(pendingDeleteId);
      pendingDeleteId = null;
      elDelConfirm.hidden = true;
    });
    $("btnDelNo").addEventListener("click", function () {
      pendingDeleteId = null;
      elDelConfirm.hidden = true;
    });
  }

  /* ── 顶部动作 ── */
  function bindTopActions() {
    $("btnNew").addEventListener("click", function () {
      draft = newDraft();
      fillForm();
      setStatus(elDraftStatus, "已新建空白草稿。", true);
      elTitle.focus();
    });
    $("btnSample").addEventListener("click", function () {
      draft = sampleDraft();
      fillForm();
      setStatus(elDraftStatus, "已载入原创示例「边郡互市之请」，可直接改或另存。", true);
    });
    $("btnSave").addEventListener("click", saveDraft);
    $("btnCheck").addEventListener("click", doCheck);
    elDraftSelect.addEventListener("change", function () {
      if (elDraftSelect.value) loadDraftById(elDraftSelect.value);
    });
    $("btnDup").addEventListener("click", function () {
      var id = elDraftSelect.value || (drafts[0] && drafts[0].id);
      if (id) duplicateDraft(id);
      else setStatus(elDraftStatus, "还没有可复制的草稿，先保存一个。", false);
    });
    $("btnDel").addEventListener("click", function () {
      var id = elDraftSelect.value || (drafts[0] && drafts[0].id);
      if (id) askDelete(id, (drafts.find(function (x) { return x.id === id; }) || {}).title);
      else setStatus(elDraftStatus, "还没有可删除的草稿。", false);
    });
    $("btnOpen").addEventListener("click", function () {
      if (elDraftSelect.value) loadDraftById(elDraftSelect.value);
      else setStatus(elDraftStatus, "请先在下拉框选择一个草稿。", false);
    });
    $("btnExportText").addEventListener("click", doExportText);
    $("btnExportJson").addEventListener("click", doExportJson);
  }

  function sampleDraft() {
    return {
      schemaVersion: SCHEMA, id: uid(),
      title: "边郡互市之请",
      text: "匈奴遣使至咸阳，请于边郡开互市、通贸易。朝中议论纷纭：或恐资敌，或欲以柔制夷。请大王裁之。",
      options: [
        { id: "a", label: "准其互市，以柔制夷", desc: "岁出银六万两购其皮毛战马，边患稍缓，然资敌之讥起。",
          silver: "-6", prestige: "3", grain: "", troops: "", pop: "", noble: "", rel: "8", relNation: "匈奴", cmd: "" },
        { id: "b", label: "闭关拒使，整军备边", desc: "示之以强，边军加练二万，匈奴怒而扣边。",
          silver: "", prestige: "-2", grain: "", troops: "2", pop: "", noble: "", rel: "-8", relNation: "匈奴", cmd: "" },
        { id: "c", label: "许市于陇西，余郡不许", desc: "只开陇西一市，可控其利；然匈奴怨望，边民得小利。",
          silver: "-2", prestige: "1", grain: "", troops: "", pop: "3", noble: "2", rel: "3", relNation: "匈奴", cmd: "陇西" }
      ],
      extra: "补充设想（游戏暂未实现，仅作说明）：若后续与匈奴开战，互市选项可自动关闭。",
      status: "draft", createdAt: nowISO(), updatedAt: nowISO()
    };
  }

  /* ── 初始化 ── */
  function init() {
    loadDrafts();
    draft = loadCurrent();
    renderDraftSelect();
    bindMainFields();
    bindImport();
    bindTemplate();
    bindDeleteConfirm();
    bindTopActions();
    fillForm();
    if (!storageOk) setStatus(elDraftStatus, "浏览器本地存储不可用：无法自动暂存，请及时「导出」保存。", false);
  }

  /* 测试钩子（只读状态 + 触发按钮，便于自动化验证） */
  window.EventWorkbench = {
    getState: function () { return { draft: JSON.parse(JSON.stringify(draft)), drafts: drafts.length, storageOk: storageOk }; },
    getIssues: function () { return validate(draft); },
    buildExportObject: function () { return buildExportObject(draft); },
    buildExportFor: function (d) { return buildExportObject(d); },
    buildExportText: function () { return buildExportText(draft); },
    importFromObject: importFromObject,
    sampleDraft: sampleDraft
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
