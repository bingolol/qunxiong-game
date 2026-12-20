/* ════════════════════════════════════════════════════════════════
   《群雄》事件/朝议数据契约 qx-events.js
   —— 逐字拆自 assets/qx-core.js 的 C4 段（源 L601–L897，共 297 行；
      整文件源 sha256 f13f6440f68f2d30394ae3bd6dba4b2b83457eb683168b1f758cb6d638192d57，与 docs/MODULE_SPLIT_PLAN_20260930.md §7.1.4 一致）。
   —— 依赖注入签名 factory(P, U)：
        P = qx-params.js → PARAMS / NATION_SEED / RES_KEYS
        U = qx-util.js   → has / clone
   —— 导出 6 键，与 qx-core.js 门面 L2004–L2010 逐名一致：
        eventContract · normalizeEventDef · validateEventDef ·
        validateEventDefs · optionToRuntimeEff · eventToRuntime
   —— 本模块**不含** TERRITORY_FEATURE_FLAGS（源 L899–904，归 B1-B 领土）与
      AI_ACTIONS（源 L906–917，归 B1-E 结算）：C4 全段对二者零引用，剔除不留悬空标识符。
   —— 业务逻辑逐字搬运，未改任何数值 / 判定 / 文案 / 契约字段。
   ════════════════════════════════════════════════════════════════ */
(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module && module.exports) {
    /* Node：自己 require 同级模块；不要求调用方先 require，也不写 globalThis（R-4） */
    module.exports = factory(
      require("./qx-params.js"),
      require("./qx-util.js")
    );
  } else {
    /* 浏览器经典脚本：按固定 script 顺序读前置全局（qx-params → qx-util → qx-events） */
    root.QXEVT = factory(root.QXPARAMS, root.QXUTIL);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (P, U) {
  "use strict";

  /* R-6：缺依赖即整体失效，不允许半残加载 */
  if (!P || !U) throw new Error("[qx-events] 缺少依赖");

  /* R-3：依赖只从工厂形参取，不读 window / globalThis */
  var PARAMS = P.PARAMS, NATION_SEED = P.NATION_SEED, RES_KEYS = P.RES_KEYS,
      has = U.has, clone = U.clone;

  /* ↓↓↓ 以下为源 L601–L897 的逐字搬运（缩进层级与原文件相同，未重新缩进），逻辑一行不改 ↓↓↓ */
  /* ══════════════════════════════════════════════════════════════════
     里程碑 3 · 事件/朝议数据契约（纯数据 + 纯校验，不执行任何文本）
     ──────────────────────────────────────────────────────────────────
     · 事件 = 纯 JSON。校验器只读结构，**从不 eval / new Function**，任意文本
       一律当数据（title/text/label/desc/reason）看。
     · 2–4 选项；成本（cost，要付）与效果（effects，资源变动后置）分离。
       兼容既有硬编码朝议的内联形状 options[].eff（cost/effects 由其派生）。
     · 契约锁死：requiresResponse 缺省 true（必须回应的被动事件）、
       consumesAp 恒为 false（被动必答不消耗行动力）。
     · 目标范围受控：人口目标必须是已存在的郡名，关系目标必须是已存在的
       nation id —— 不做「找不到就落回首郡/首个国家」的静默兜底。
     · 本轮**不新增**事件内容，现有 PARAMS.events 保持可玩（见 validateEventDefs 实测）。
     ══════════════════════════════════════════════════════════════════ */
  var EVENT_CONTRACT = {
    version: "qx-event/1",
    idPattern: "^[a-z0-9][a-z0-9._-]{0,63}$",
    titleMax: 40, textMax: 400, labelMax: 40, descMax: 120, reasonMax: 40,
    optionsMin: 2, optionsMax: 4,
    kinds: ["event", "court"],
    requiresResponseDefault: true,
    consumesAp: false,
    resourceKeys: RES_KEYS.slice(),
    /* 效果字段白名单（严格对齐 resolveDeliberation 真正会施加的字段） */
    effectKeys: ["silver", "grain", "troops", "prestige", "pop", "cmd", "noble", "rel", "reason"],
    resBound: 100,      /* 单项资源效果/成本上限（万两/万石/万） */
    popBound: 20,       /* 单项人口效果上限（万） */
    relBound: 20,       /* 单项关系变动上限 */
    popMin: 5,          /* 单郡人口下限（applyPop 的地板） */
    relationRange: [-40, 50],   /* 玩家对外国关系的量表（queueAction 钳位区间） */
    nobleRange: [0, 100],
    prestigeRange: [0, 100],
    triggerFields: ["seasons", "minTurn", "maxTurn", "chance", "firstTurn", "once", "conditions"],
    conditionTypes: ["nation", "region", "resource", "pop", "action", "policy", "deliberation", "flag"],
    conditionOps: [">=", "<=", "==", "!="],
    /* 运行时实例允许携带、但不属于数据契约的字段（校验时忽略） */
    instanceOnlyFields: ["baseId", "season", "turn", "resolved", "source"]
  };
  var EVENT_TOP_FIELDS = ["id", "title", "text", "kind", "requiresResponse", "consumesAp",
    "trigger", "options", "note", "weight", "tag"];
  var EVENT_OPTION_FIELDS = ["id", "label", "desc", "cost", "effects", "eff", "note"];
  var EVENT_TRIGGER_KEYS = EVENT_CONTRACT.triggerFields;
  var EVENT_CONDITION_FIELDS = ["type", "key", "op", "value"];

  function isPlainObject(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
  function isNum(x) { return typeof x === "number" && isFinite(x); }

  /* 归一化：把 options[].eff（v1 内联形状）或 options[].cost+effects 折成统一声明形。
     绝不在这里执行任何文本，只搬数字与字符串。 */
  function normalizeEventDef(def) {
    var warnings = [], errors = [], i, k, j;
    if (!isPlainObject(def)) return { ok: false, def: null, errors: ["事件不是对象"], warnings: warnings, legacy: false };
    var legacy = isPlainObject(def.options) === false && Array.isArray(def.options) &&
      def.options.some(function (o) { return isPlainObject(o) && has(o, "eff"); });
    var out = {
      id: def.id,
      title: def.title,
      text: def.text,
      kind: has(def, "kind") ? def.kind : "event",
      requiresResponse: has(def, "requiresResponse") ? def.requiresResponse : EVENT_CONTRACT.requiresResponseDefault,
      consumesAp: has(def, "consumesAp") ? def.consumesAp : false,
      trigger: has(def, "trigger") ? def.trigger : null,
      options: []
    };
    for (k in def) {
      if (!has(def, k)) continue;
      if (EVENT_TOP_FIELDS.indexOf(k) >= 0) continue;
      if (EVENT_CONTRACT.instanceOnlyFields.indexOf(k) >= 0) continue;
      warnings.push("事件 " + (def.id || "?") + " 含契约外字段（已忽略）：" + k);
    }
    if (!Array.isArray(def.options)) { errors.push("事件缺少 options 数组"); return { ok: false, def: out, errors: errors, warnings: warnings, legacy: legacy }; }
    for (i = 0; i < def.options.length; i++) {
      var o = def.options[i];
      if (!isPlainObject(o)) { errors.push("options[" + i + "] 不是对象"); continue; }
      var no = { id: o.id, label: o.label, desc: o.desc, cost: {}, effects: {} };
      var src = has(o, "effects") && isPlainObject(o.effects) ? o.effects
        : (has(o, "eff") && isPlainObject(o.eff) ? o.eff : null);
      if (has(o, "eff") && !has(o, "effects")) legacy = true;
      if (!src) { errors.push("options[" + i + "] 缺效果（须有 effects 或 v1 内联 eff）"); no.__bad = true; }
      if (isPlainObject(o.cost)) {
        for (j = 0; j < RES_KEYS.length; j++) if (has(o.cost, RES_KEYS[j])) no.cost[RES_KEYS[j]] = o.cost[RES_KEYS[j]];
        for (k in o.cost) if (has(o.cost, k) && RES_KEYS.indexOf(k) < 0) no.__extraCost = k;
      }
      if (src) {
        for (k in src) {
          if (!has(src, k)) continue;
          if (RES_KEYS.indexOf(k) >= 0) {
            /* 资源负值 = 支出：折入 cost，同时把同一笔负向变动记入 effects（顺序：先付后算） */
            if (isNum(src[k]) && src[k] < 0) {
              no.cost[k] = (has(no.cost, k) ? no.cost[k] : 0) + (-src[k]);
              no.effects[k] = (no.effects[k] || 0) + src[k];
            } else no.effects[k] = (no.effects[k] || 0) + src[k];
          } else if (EVENT_CONTRACT.effectKeys.indexOf(k) >= 0) {
            if (k === "rel") {
              /* 非对象的 rel 原样保留，让校验层给出明确错误（不静默丢弃） */
              if (!isPlainObject(src.rel)) { no.effects.rel = src.rel; continue; }
              var rel = {};
              for (var rn in src.rel) if (has(src.rel, rn)) rel[rn] = src.rel[rn];
              no.effects.rel = rel;
            } else no.effects[k] = src[k];
          } else {
            no.__extraEffect = no.__extraEffect || [];
            no.__extraEffect.push(k);
          }
        }
      }
      for (k in o) {
        if (!has(o, k)) continue;
        if (EVENT_OPTION_FIELDS.indexOf(k) >= 0) continue;
        if (EVENT_CONTRACT.instanceOnlyFields.indexOf(k) >= 0) continue;
        warnings.push("options[" + i + "] 含契约外字段（已忽略）：" + k);
      }
      out.options.push(no);
    }
    return { ok: errors.length === 0, def: out, errors: errors, warnings: warnings, legacy: legacy };
  }

  function commanderyNames() {
    var out = [];
    for (var i = 0; i < PARAMS.commanderies.length; i++) out.push(PARAMS.commanderies[i].name);
    return out;
  }
  function nationIds() {
    var out = [];
    for (var i = 0; i < NATION_SEED.length; i++) out.push(NATION_SEED[i].name);
    return out;
  }
  function inList(v, list) { return list.indexOf(v) >= 0; }

  /* 纯校验入口：给定候选事件定义，返回是否可用 + 逐项问题清单（不抛、不执行）。 */
  function validateEventDef(def) {
    var norm = normalizeEventDef(def);
    var errors = norm.errors.slice(), warnings = norm.warnings.slice();
    var d = norm.def;
    function finish(okFlag) {
      return { ok: okFlag, id: d ? d.id : null, kind: d ? d.kind : null,
        requiresResponse: d ? d.requiresResponse : null, consumesAp: d ? d.consumesAp : null,
        trigger: d ? d.trigger : null, optionCount: d && d.options ? d.options.length : 0,
        errors: errors, warnings: warnings, legacy: norm.legacy, normalized: d };
    }
    if (!d) return finish(false);
    var C = EVENT_CONTRACT, i, k, j;

    if (typeof d.id !== "string" || !new RegExp(C.idPattern).test(d.id))
      errors.push("id 必须匹配 " + C.idPattern + "，实为 " + JSON.stringify(d.id));
    if (typeof d.title !== "string" || !d.title || d.title.length > C.titleMax)
      errors.push("title 必须是 1.." + C.titleMax + " 字的字符串");
    if (typeof d.text !== "string" || !d.text || d.text.length > C.textMax)
      errors.push("text 必须是 1.." + C.textMax + " 字的纯文本（永不执行）");
    if (!inList(d.kind, C.kinds)) errors.push("kind 必须是 " + C.kinds.join("/") + " 之一");
    if (d.requiresResponse !== true && d.requiresResponse !== false)
      errors.push("requiresResponse 必须是布尔值（缺省 true = 必须回应）");
    if (d.consumesAp !== false)
      errors.push("consumesAp 必须为 false：必须回应的被动事件不消耗行动力（契约锁死）");
    if (d.trigger != null) {
      if (!isPlainObject(d.trigger)) errors.push("trigger 必须是对象");
      else {
        for (k in d.trigger) if (has(d.trigger, k) && EVENT_TRIGGER_KEYS.indexOf(k) < 0)
          errors.push("trigger 含未知字段：" + k);
        var t = d.trigger;
        var turnFields = ["minTurn", "maxTurn", "firstTurn"];
        for (var f = 0; f < turnFields.length; f++)
          if (has(t, turnFields[f]) && !(isNum(t[turnFields[f]]) && t[turnFields[f]] >= 1 && Math.floor(t[turnFields[f]]) === t[turnFields[f]]))
            errors.push("trigger." + turnFields[f] + " 必须是 ≥1 的整数");
        if (has(t, "chance") && !(isNum(t.chance) && t.chance >= 0 && t.chance <= 1))
          errors.push("trigger.chance 必须在 0..1");
        if (has(t, "once") && typeof t.once !== "boolean") errors.push("trigger.once 必须是布尔值");
        if (has(t, "seasons")) {
          if (!Array.isArray(t.seasons)) errors.push("trigger.seasons 必须是数组");
          else for (i = 0; i < t.seasons.length; i++)
            if (!(t.seasons[i] === 0 || t.seasons[i] === 1 || t.seasons[i] === 2 || t.seasons[i] === 3))
              errors.push("trigger.seasons[" + i + "] 必须是 0..3（0春 1夏 2秋 3冬），实为 " + JSON.stringify(t.seasons[i]));
        }
        if (has(t, "conditions")) {
          if (!Array.isArray(t.conditions)) errors.push("trigger.conditions 必须是数组");
          else for (i = 0; i < t.conditions.length; i++) {
            var c = t.conditions[i];
            if (!isPlainObject(c)) { errors.push("trigger.conditions[" + i + "] 不是对象"); continue; }
            /* 条件只允许声明数据：出现契约外字段（例如 fn/script/code）一律报错，
               避免任何可执行内容借道混进数据层。 */
            for (k in c) if (has(c, k) && EVENT_CONDITION_FIELDS.indexOf(k) < 0)
              errors.push("trigger.conditions[" + i + "] 含契约外字段：" + k + "（条件只能声明数据，不能带可执行内容）");
            if (!inList(c.type, C.conditionTypes)) errors.push("trigger.conditions[" + i + "].type 未知：" + JSON.stringify(c.type));
            if (has(c, "op") && !inList(c.op, C.conditionOps)) errors.push("trigger.conditions[" + i + "].op 未知：" + JSON.stringify(c.op));
            if (typeof c.key !== "string" || !c.key) errors.push("trigger.conditions[" + i + "].key 必须是非空字符串（不是表达式）");
            else if (c.type === "resource" || c.type === "pop" || c.type === "flag") {
              if (!inList(c.key, C.resourceKeys) && c.key !== "pop")
                errors.push("trigger.conditions[" + i + "].key 未知资源：" + c.key);
            }
            /* 有比较符就必须带 value；value 只能是数字或数字数组（永不是代码/表达式字符串） */
            if (has(c, "op")) {
              if (!has(c, "value")) errors.push("trigger.conditions[" + i + "].value 缺失（有 op 就必须给数字阈值）");
              else if (!isNum(c.value) && !(Array.isArray(c.value) && c.value.every(isNum)))
                errors.push("trigger.conditions[" + i + "].value 必须是数字或数字数组（不能是代码/字符串表达式）");
            } else if (has(c, "value") && !isNum(c.value) && !Array.isArray(c.value)) {
              errors.push("trigger.conditions[" + i + "].value 必须是数字或数字数组（不能是代码/字符串表达式）");
            }
          }
        }
      }
    }

    if (!Array.isArray(d.options) || d.options.length < C.optionsMin || d.options.length > C.optionsMax) {
      errors.push("选项数必须在 " + C.optionsMin + ".." + C.optionsMax + " 之间（实为 " + (d.options ? d.options.length : 0) + "）");
      return finish(false);
    }
    var optIds = {};
    for (i = 0; i < d.options.length; i++) {
      var o = d.options[i], tag = "options[" + i + "]";
      if (!isPlainObject(o)) { errors.push(tag + " 不是对象"); continue; }
      if (typeof o.id !== "string" || !o.id) errors.push(tag + ".id 缺失");
      else if (optIds[o.id]) errors.push(tag + ".id 重复：" + o.id);
      else optIds[o.id] = true;
      if (typeof o.label !== "string" || !o.label || o.label.length > C.labelMax) errors.push(tag + ".label 必须是 1.." + C.labelMax + " 字");
      if (typeof o.desc !== "string" || !o.desc || o.desc.length > C.descMax) errors.push(tag + ".desc 必须是 1.." + C.descMax + " 字（玩家可见的代价/后果说明）");
      if (o.__bad) errors.push(tag + " 缺效果字段");
      if (o.__extraCost) errors.push(tag + ".cost 含非法资源键：" + o.__extraCost);
      if (o.__extraEffect) errors.push(tag + " 效果含契约外字段：" + o.__extraEffect.join("、"));
      for (j = 0; j < C.resourceKeys.length; j++) {
        var rk = C.resourceKeys[j];
        if (has(o.cost, rk) && !(isNum(o.cost[rk]) && o.cost[rk] >= 0 && o.cost[rk] <= C.resBound))
          errors.push(tag + ".cost." + rk + " 必须是 0.." + C.resBound + " 的数字（实为 " + JSON.stringify(o.cost[rk]) + "）");
        if (has(o.effects, rk) && !(isNum(o.effects[rk]) && Math.abs(o.effects[rk]) <= C.resBound))
          errors.push(tag + ".effects." + rk + " 必须是 |值| ≤ " + C.resBound + " 的数字（实为 " + JSON.stringify(o.effects[rk]) + "）");
      }
      if (has(o.effects, "pop") && !(isNum(o.effects.pop) && o.effects.pop !== 0 && Math.abs(o.effects.pop) <= C.popBound))
        errors.push(tag + ".effects.pop 必须是 ±(1.." + C.popBound + ") 的整数（万）");
      if (has(o.effects, "noble") && !(isNum(o.effects.noble) && Math.abs(o.effects.noble) <= 100))
        errors.push(tag + ".effects.noble 超出 ±100");
      if (has(o.effects, "reason") && (typeof o.effects.reason !== "string" || o.effects.reason.length > C.reasonMax))
        errors.push(tag + ".effects.reason 必须是 ≤" + C.reasonMax + " 字的字符串（记入纪事，非代码）");
      if (has(o.effects, "rel")) {
        if (!isPlainObject(o.effects.rel)) errors.push(tag + ".effects.rel 必须是对象");
        else {
          for (var rn in o.effects.rel) {
            if (!has(o.effects.rel, rn)) continue;
            if (!inList(rn, nationIds())) errors.push(tag + ".effects.rel 含未知国家：" + rn + "（目标范围限于本局 32 国）");
            if (!isNum(o.effects.rel[rn]) || Math.abs(o.effects.rel[rn]) > C.relBound)
              errors.push(tag + ".effects.rel." + rn + " 必须是 |值| ≤ " + C.relBound + " 的数字");
          }
        }
      }
      /* 人口落点：必须是已存在的郡；缺省落到内史（PARAMS.commanderies[0]） */
      if (has(o.effects, "cmd") && !inList(o.effects.cmd, commanderyNames()))
        errors.push(tag + ".effects.cmd 指向未知郡「" + JSON.stringify(o.effects.cmd) + "」（允许：" + commanderyNames().join("/") + "）");
      if (has(o.effects, "pop") && !has(o.effects, "cmd"))
        warnings.push(tag + " 有 pop 但未指定 cmd，将按契约落首郡（" + commanderyNames()[0] + "）");
      var anyEffect = false, z;
      for (z in o.effects) if (has(o.effects, z) && o.effects[z] && z !== "reason") anyEffect = true;
      if (!anyEffect) warnings.push(tag + " 无任何资源/人口/关系变化（确认是有意的「照常办事」类选项）");
    }
    return finish(errors.length === 0);
  }

  function validateEventDefs(defs) {
    var out = [], ids = {}, i, errors = [], warnings = [];
    if (!Array.isArray(defs)) return { ok: false, count: 0, results: [], errors: ["事件集合不是数组"], warnings: warnings };
    for (i = 0; i < defs.length; i++) {
      var r = validateEventDef(defs[i]);
      if (r.id != null) {
        if (ids[r.id]) r.errors.push("事件 id 重复：" + r.id);
        ids[r.id] = true;
      }
      out.push(r);
      for (var j = 0; j < r.errors.length; j++) errors.push((r.id != null ? r.id : "#" + i) + " → " + r.errors[j]);
      for (j = 0; j < r.warnings.length; j++) warnings.push((r.id != null ? r.id : "#" + i) + " → " + r.warnings[j]);
    }
    return { ok: errors.length === 0, count: defs.length, results: out, errors: errors, warnings: warnings };
  }

  /* 把声明形选项还原成 resolveDeliberation 认得的 v1 内联 eff（桥接，不新增执行路径） */
  function optionToRuntimeEff(normalizedDef, optionId) {
    if (!isPlainObject(normalizedDef) || !Array.isArray(normalizedDef.options)) return null;
    for (var i = 0; i < normalizedDef.options.length; i++) {
      var o = normalizedDef.options[i];
      if (o.id !== optionId) continue;
      var eff = {}, k, j, rk;
      for (j = 0; j < RES_KEYS.length; j++) {
        rk = RES_KEYS[j];
        if (has(o.cost, rk) && o.cost[rk]) eff[rk] = -o.cost[rk];
        else if (has(o.effects, rk)) eff[rk] = o.effects[rk];
      }
      for (k in o.effects) {
        if (!has(o.effects, k)) continue;
        if (RES_KEYS.indexOf(k) >= 0) continue;
        eff[k] = o.effects[k];
      }
      return eff;
    }
    return null;
  }
  function eventToRuntime(normalizedDef) {
    var out = { id: normalizedDef.id, title: normalizedDef.title, text: normalizedDef.text, options: [] };
    for (var i = 0; i < normalizedDef.options.length; i++)
      out.options.push({ id: normalizedDef.options[i].id, label: normalizedDef.options[i].label,
        desc: normalizedDef.options[i].desc, eff: optionToRuntimeEff(normalizedDef, normalizedDef.options[i].id) });
    return out;
  }
  /* ↑↑↑ 逐字搬运结束 ↑↑↑ */

  /* 唯一的必要包装（明确记录，共 1 处）：
     原文件里 eventContract 不是 C4 的独立函数，而是门面 C16 L2005 的内联闭包
       eventContract: function () { return clone(EVENT_CONTRACT); }
     它同时摸 C4 私有的 EVENT_CONTRACT 与 C5 的 clone，两个段落各自都「看不见」对方，
     故由本模块产出同义实现，门面只做转发。语义逐字相同：每次调用返回一份全新深拷贝。 */
  function eventContract() { return clone(EVENT_CONTRACT); }

  return {
    eventContract: eventContract,
    normalizeEventDef: normalizeEventDef,
    validateEventDef: validateEventDef,
    validateEventDefs: validateEventDefs,
    optionToRuntimeEff: optionToRuntimeEff,
    eventToRuntime: eventToRuntime
  };
});
