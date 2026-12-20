/* 群雄 · 状态与交互 */
"use strict";

(function () {
  /* ═══ 状态 ═══ */
  const S = {
    turn: 1,
    ap: 5,
    res: { grain: 820, gold: 640, troops: 1200, fame: 46 },
    rank: 0,
    schools: new Set(),
    counties: DATA.counties.map((c) => ({ ...c })),
    owned: DATA.ownedNpcs.map((n) => ({ ...n })),
    pool: DATA.poolNpcs.map((n) => ({ ...n })),
    events: [],
    firedTimeline: new Set(),
    firedCondition: new Set(),
    flags: {},
    npcTab: "owned",
    selectedNpc: null,
    over: null,
    lastBriefing: null,
  };

  const RES_LABEL = { grain: "民食", gold: "府库", troops: "甲兵", fame: "清望" };
  const WARN = {
    grain: [300, 100],
    gold: [150, 50],
    troops: [600, 300],
    fame: [30, 12],
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function apMax() { return 5 + Math.floor(S.rank / 4); }
  function schoolHas(id) { return S.schools.has(id); }
  function fmt(n) { return Math.round(Math.abs(n)).toLocaleString("zh-CN"); }
  function signed(n) { return (n > 0 ? "+" : "−") + fmt(n); }

  /* ═══ Toast ═══ */
  function toast(msg, kind) {
    const box = $("#toasts");
    const el = document.createElement("div");
    el.className = "toast" + (kind ? " is-" + kind : "");
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.classList.add("is-out"), 2200);
    setTimeout(() => el.remove(), 2500);
  }

  /* ═══ 资源 ═══ */
  function renderRes(deltas) {
    for (const key of Object.keys(S.res)) {
      const val = $("#res-" + key);
      val.textContent = fmt(S.res[key]);
      const item = val.closest(".res-item");
      const [warnAt, dangerAt] = WARN[key];
      const low = S.res[key] <= warnAt;
      const crit = S.res[key] <= dangerAt;
      item.classList.toggle("is-warn", low && !crit);
      item.classList.toggle("is-danger", crit);

      if (deltas && deltas[key]) {
        val.classList.remove("is-pos", "is-neg", "is-bump");
        void val.offsetWidth;
        val.classList.add(deltas[key] > 0 ? "is-pos" : "is-neg", "is-bump");
        setTimeout(() => val.classList.remove("is-pos", "is-neg", "is-bump"), 700);
      }
    }
  }

  function applyRes(effects, opts) {
    const silent = opts && opts.silent;
    const deltas = {};
    for (const k of ["grain", "gold", "troops", "fame"]) {
      if (effects[k]) {
        S.res[k] = Math.max(0, S.res[k] + effects[k]);
        if (k === "fame") S.res[k] = Math.min(100, S.res[k]);
        deltas[k] = effects[k];
      }
    }
    renderRes(deltas);
    if (!silent) {
      const parts = Object.keys(deltas).map((k) => `${RES_LABEL[k]} ${signed(deltas[k])}`);
      if (parts.length) toast(parts.join(" · "), deltas[Object.keys(deltas)[0]] > 0 ? "pos" : "neg");
    }
    return deltas;
  }

  /* ═══ 顶栏 ═══ */
  function renderTop() {
    $("#turn-num").textContent = S.turn;
    $("#rank-chip").textContent = DATA.ranks[S.rank].name;
    const pips = $("#ap-pips");
    pips.innerHTML = "";
    const max = apMax();
    for (let i = 0; i < max; i++) {
      const p = document.createElement("i");
      p.className = "ap-pip" + (i >= S.ap ? " is-empty" : "");
      pips.appendChild(p);
    }
    pips.setAttribute("aria-label", `行动点 ${S.ap} / ${max}`);
    renderRes();
    renderActionbar();
  }

  function syncUI() {
    renderTop();
    renderNpc();
    renderEvents();
    if (!$("#court-panel").hidden) renderCourt();
  }

  function renderActionbar() {
    $$(".act-btn").forEach((btn) => {
      const act = btn.dataset.act;
      let reason = "";
      if (S.over) reason = "已终局";
      else if (act === "talent" || act === "build") {
        if (act === "talent" && S.npcTab === "pool") reason = "已在招贤池";
      } else if (S.ap < 1) reason = "行动点不足";
      else if (act === "recruit-troops" && (S.res.gold < 150 || S.res.grain < 100)) reason = "金 150 / 粮 100 不足";
      else if (act === "reward" && S.res.gold < 60) reason = "金 60 不足";
      btn.disabled = !!reason;
      if (reason) btn.title = reason;
      else if (act === "talent") btn.title = "招贤：免费切换至招贤池";
      else if (act === "build") btn.title = "建设：打开郡县面板（改建据点才耗行动点）";
    });
    $("#advance-btn").disabled = !!S.over;
  }

  /* ═══ 地图：EU4/日月将沉 分层渲染 ═══ */
  const SVG_NS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const k of Object.keys(attrs || {})) el.setAttribute(k, attrs[k]);
    return el;
  }

  function coastToPath(coast, kind) {
    const first = coast[0];
    const last = coast[coast.length - 1];
    const mid = coast.map((p) => `L${p[0]},${p[1]}`).join(" ");
    if (kind === "land") {
      // top-left → coast top → along coast → bottom-left
      return `M0,0 L${first[0]},0 ${mid} L0,${last[1]} Z`;
    }
    // sea: coast top → along coast → bottom-right → top-right
    return `M${first[0]},${first[1]} ${coast.slice(1).map((p) => `L${p[0]},${p[1]}`).join(" ")} L960,${last[1]} L960,${first[1]} Z`;
  }

  function renderMap() {
    const L = DATA.mapLayout;
    const gDefs = $("#map-defs");
    const gSea = $("#map-sea");
    const gLand = $("#map-land");
    const gProv = $("#map-territories");
    const gRiv = $("#map-rivers");
    const gMtn = $("#map-mountains");
    const gGrain = $("#map-grain");
    const gL = $("#map-labels");
    [gSea, gLand, gProv, gRiv, gMtn, gGrain, gL].forEach((g) => { if (g) g.innerHTML = ""; });

    if (gDefs && !gDefs.querySelector("filter#paper-grain")) {
      gDefs.innerHTML = `
        <filter id="paper-grain" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" result="n"/>
          <feColorMatrix type="matrix" values="0 0 0 0 0.05  0 0 0 0 0.05  0 0 0 0 0.06  0 0 0 0.55 0"/>
        </filter>
        <pattern id="hatch-sea" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="oklch(0.45 0.04 250 / 0.35)" stroke-width="1"/>
        </pattern>
        <linearGradient id="sea-deep" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="oklch(0.32 0.045 250)"/>
          <stop offset="100%" stop-color="oklch(0.24 0.04 255)"/>
        </linearGradient>`;
    }

    const landD = coastToPath(L.coast, "land");
    const seaD = coastToPath(L.coast, "sea");

    if (gSea) {
      gSea.appendChild(svgEl("path", { d: seaD, fill: "url(#sea-deep)", class: "sea-fill" }));
      gSea.appendChild(svgEl("path", { d: seaD, fill: "url(#hatch-sea)", class: "sea-hatch" }));
      let coastLine = "M" + L.coast.map((p) => p.join(",")).join(" L");
      gSea.appendChild(svgEl("path", { d: coastLine, class: "coast-shelf", fill: "none" }));
      gSea.appendChild(svgEl("path", { d: coastLine, class: "coast-line", fill: "none" }));
    }

    if (gLand) {
      gLand.appendChild(svgEl("path", { d: landD, class: "land-fill" }));
    }

    const labeled = new Set();
    (L.provinces || []).forEach((p) => {
      const fac = DATA.factions[p.id];
      if (!fac) return;
      const path = svgEl("path", {
        d: p.path,
        fill: fac.color || `var(--fac-${p.id})`,
        class: "terr" + (fac.player ? " is-player" : ""),
      });
      path.dataset.terr = p.id;
      path.setAttribute("role", "button");
      path.setAttribute("tabindex", "0");
      path.setAttribute("aria-label", `${fac.name}国 ${fac.player ? "（本国）" : ""}`);
      path.addEventListener("click", () => selectTerritory(p.id));
      path.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectTerritory(p.id); } });
      gProv.appendChild(path);

      if (p.label && !labeled.has(p.id)) {
        labeled.add(p.id);
        const label = svgEl("text", {
          x: p.label[0], y: p.label[1],
          class: "terr-label" + (p.tiny ? " tiny" : p.small ? " small" : ""),
        });
        label.textContent = fac.name;
        gL.appendChild(label);

        if (p.capital) {
          const sub = svgEl("text", { x: p.label[0], y: p.label[1] + 18, class: "terr-sub" });
          sub.textContent = `都·${fac.capital}`;
          gL.appendChild(sub);
        }
      }
      if (p.capital && gL) {
        const dot = svgEl("circle", {
          cx: p.capital[0], cy: p.capital[1],
          r: fac.player ? 7 : 5, class: "cap-dot",
        });
        gL.appendChild(dot);
      }
    });

    (L.rivers || []).forEach((r) => {
      gRiv.appendChild(svgEl("path", { d: r.d, class: "river", fill: "none", "data-river": r.name }));
    });

    (L.mountains || []).forEach((d) => {
      gMtn.appendChild(svgEl("path", { d, class: "mtn-ridge", fill: "none" }));
    });

    if (gGrain) {
      gGrain.appendChild(svgEl("rect", {
        x: 0, y: 0, width: 960, height: 620,
        filter: "url(#paper-grain)", "pointer-events": "none",
      }));
    }
  }

  function intelClass(v) {
    if (v === "空虚") return "v-empty";
    if (v === "捉襟见肘") return "v-low";
    if (v === "尚可") return "v-mid";
    return "v-high";
  }

  function selectTerritory(id) {
    $$(".terr").forEach((p) => p.classList.toggle("is-selected", p.dataset.terr === id));
    const fac = DATA.factions[id];
    const body = $("#flyout-body");
    $("#territory-flyout").hidden = false;

    const traitChip = fac.trait
      ? `<div class="flyout-trait"><span class="trait-chip" title="${fac.traitDesc || ""}">${fac.trait}</span><span class="flyout-trait-desc">${fac.traitDesc || ""}</span></div>`
      : "";

    if (fac.player) {
      const list = S.counties.map((c) => {
        const type = c.type ? DATA.countyTypes[c.type].name : "未开发";
        return `<div class="intel-row"><span class="intel-key">${c.name}</span><span class="intel-val">${type}</span></div>`;
      }).join("");
      body.innerHTML = `
        <div class="flyout-name">齐 · 本国</div>
        <div class="flyout-lord">都${fac.capital} · 国主 ${fac.lord}</div>
        ${traitChip}
        <div class="intel-rows">${list}</div>
        <button type="button" class="flyout-cta" id="flyout-build">建设据点（1 行动点）</button>`;
      $("#flyout-build").addEventListener("click", () => openPanel("county-panel"));
    } else {
      const i = fac.intel;
      body.innerHTML = `
        <div class="flyout-name">${fac.name}</div>
        <div class="flyout-lord">国主 ${fac.lord} · 都${fac.capital}</div>
        ${traitChip}
        <div class="intel-rows">
          <div class="intel-row"><span class="intel-key">粮草</span><span class="intel-val ${intelClass(i.grain)}">${i.grain}</span></div>
          <div class="intel-row"><span class="intel-key">军力</span><span class="intel-val ${intelClass(i.troops)}">${i.troops}</span></div>
          <div class="intel-row"><span class="intel-key">政情</span><span class="intel-val ${intelClass(i.gov)}">${i.gov}</span></div>
        </div>
        <p class="flyout-note">情报为模糊区间 · 细账须遣谍方知（谍报系统后续版本）</p>`;
    }
  }

  /* ═══ NPC ═══ */
  function npcStats(n) {
    return `<span class="npc-stats"><span>智 <b>${n.int}</b></span><span>武 <b>${n.str}</b></span></span>`;
  }
  function npcParty(n) {
    const p = DATA.parties[n.party];
    return `<span class="party-chip"><i class="party-dot" style="background:${p.color}"></i>${p.name}</span>`;
  }
  function npcTraits(n) {
    return `<span class="trait-chips">${n.traits.map((t) => `<span class="trait-chip" title="${DATA.traits[t].desc}">${DATA.traits[t].name}</span>`).join("")}</span>`;
  }

  function renderNpc() {
    $("#owned-count").textContent = S.owned.length;
    $("#pool-count").textContent = S.pool.length;
    $$(".tab").forEach((t) => {
      const on = t.dataset.tab === S.npcTab;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", String(on));
    });

    const list = $("#npc-list");
    if (S.npcTab === "owned") {
      if (!S.owned.length) {
        list.innerHTML = `<div class="empty-state">门下无客<small>往「招」池中择才</small></div>`;
        return;
      }
      list.innerHTML = S.owned.map((n) => {
        const sel = S.selectedNpc === n.id ? " is-selected" : "";
        const ssr = n.ssr ? `<span class="ssr-tag">SSR</span>` : "";
        const post = n.post ? `<span class="npc-post">${n.post}</span>` : "";
        const lowFavor = n.favor < 30 ? " is-low" : "";
        return `
        <article class="npc-row${sel}${n.ssr ? " is-ssr" : ""}" data-npc="${n.id}">
          <div class="npc-avatar">${n.name[0]}</div>
          <div class="npc-id">${ssr}<span class="npc-name">${n.name}</span>${post}${npcParty(n)}</div>
          ${npcStats(n)}
          <div class="npc-ops">
            <button type="button" class="mini-btn is-primary" data-reward="${n.id}" ${S.ap < 1 || S.res.gold < 60 ? "disabled" : ""} title="60 金 · 好感+10">赏 60金</button>
          </div>
          <div class="favor-block">
            ${npcTraits(n)}
            <div class="favor-bar" title="好感 ${n.favor}"><div class="favor-fill${lowFavor}" style="width:${n.favor}%"></div></div>
            <span class="favor-num">${n.favor}</span>
          </div>
        </article>`;
      }).join("");

      list.querySelectorAll(".npc-row").forEach((row) => {
        row.addEventListener("click", (e) => {
          if (e.target.closest("[data-reward]")) return;
          S.selectedNpc = S.selectedNpc === row.dataset.npc ? null : row.dataset.npc;
          renderNpc();
        });
      });
      list.querySelectorAll("[data-reward]").forEach((b) => {
        b.addEventListener("click", (e) => { e.stopPropagation(); rewardNpc(b.dataset.reward); });
      });
    } else {
      if (!S.pool.length) {
        list.innerHTML = `<div class="empty-state">招贤池空<small>再待贤士来投</small></div>`;
        return;
      }
      const discount = schoolHas("strategist") ? 40 : 0;
      list.innerHTML = S.pool.map((n) => {
        const cost = Math.max(40, n.cost - discount);
        const dis = S.ap < 1 || S.res.gold < cost ? "disabled" : "";
        const ssr = n.ssr ? `<span class="ssr-tag">SSR</span>` : "";
        return `
        <article class="npc-row${n.ssr ? " is-ssr" : ""}" data-npc="${n.id}">
          <div class="npc-avatar">${n.name[0]}</div>
          <div class="npc-id">${ssr}<span class="npc-name">${n.name}</span>${npcParty(n)}</div>
          ${npcStats(n)}
          <div class="npc-ops">
            <button type="button" class="mini-btn is-primary" data-recruit="${n.id}" ${dis}>募 ${cost}金</button>
          </div>
          <div class="favor-block">${npcTraits(n)}</div>
        </article>`;
      }).join("");
      list.querySelectorAll("[data-recruit]").forEach((b) => {
        b.addEventListener("click", (e) => { e.stopPropagation(); recruitNpc(b.dataset.recruit); });
      });
    }
  }

  function rewardNpc(id) {
    if (S.ap < 1 || S.res.gold < 60) return;
    const n = S.owned.find((x) => x.id === id);
    if (!n) return;
    S.ap -= 1;
    applyRes({ gold: -60 });
    const gain = n.traits.includes("tancai") ? 18 : 10;
    n.favor = Math.min(100, n.favor + gain);
    toast(`${n.name} 好感 +${gain}`, "pos");
    syncUI();
  }

  function recruitNpc(id) {
    const idx = S.pool.findIndex((x) => x.id === id);
    if (idx < 0 || S.ap < 1) return;
    const n = S.pool[idx];
    const cost = Math.max(40, n.cost - (schoolHas("strategist") ? 40 : 0));
    if (S.res.gold < cost) return;
    S.ap -= 1;
    applyRes({ gold: -cost });
    S.pool.splice(idx, 1);
    S.owned.push({ ...n, post: "新拜门客" });
    S.selectedNpc = n.id;
    toast(`${n.name} 入幕`, "pos");
    syncUI();
  }

  /* ═══ 事件卡片（事端栏与朝议共用） ═══ */
  function eventCardHTML(ev, idx) {
    const crisis = ev.crisis ? `<span class="tag-crisis">危</span>` : "";
    const choices = ev.choices.map((c, ci) => {
      let hint = "应";
      let dis = S.ap < 1;
      const eff = c.effects || {};
      if (eff.needTroops) {
        const ok = S.res.troops >= eff.needTroops;
        hint = ok ? `需兵 ${fmt(eff.needTroops)}` : `兵不足 ${fmt(eff.needTroops)}`;
        if (!ok) dis = true;
      } else if (eff.needFame) {
        const ok = S.res.fame >= eff.needFame;
        hint = ok ? `需清望 ${eff.needFame}` : `清望不足 ${eff.needFame}`;
        if (!ok) dis = true;
      }
      const cls = hint === "应" || dis ? " is-lock" : "";
      return `<button type="button" class="choice-btn" data-ev="${idx}" data-ch="${ci}" ${dis ? "disabled" : ""}>
        <span>${c.label}</span><span class="choice-hint${cls}">${hint}</span></button>`;
    }).join("");
    return `
    <article class="event-card${ev.crisis ? " is-crisis" : ""}" data-card="${idx}">
      <div class="event-kicker"><span>${ev.source}</span>${crisis}</div>
      <h3 class="event-title">${ev.title}</h3>
      <p class="event-text">${ev.text}</p>
      <div class="event-choices">${choices}</div>
    </article>`;
  }

  function bindEventCards(root, opts) {
    root.querySelectorAll(".choice-btn").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        resolveChoice(+b.dataset.ev, +b.dataset.ch);
      });
    });
    if (opts && opts.cardOpensCourt) {
      root.querySelectorAll(".event-card").forEach((card) => {
        card.addEventListener("click", () => openCourt());
      });
    }
  }

  function renderEvents() {
    const list = $("#event-list");
    if (!S.events.length) {
      list.innerHTML = `<div class="empty-state">暂无事端<small>推进回合 · 上朝听政</small></div>`;
      return;
    }
    list.innerHTML = S.events.map(eventCardHTML).join("");
    bindEventCards(list, { cardOpensCourt: true });
  }

  function resolveChoice(evIdx, chIdx) {
    const ev = S.events[evIdx];
    if (!ev || S.ap < 1) return;
    const c = ev.choices[chIdx];
    const eff = c.effects || {};

    if (eff.needTroops && S.res.troops < eff.needTroops) return;
    if (eff.needFame && S.res.fame < eff.needFame) return;

    S.ap -= 1;
    S.events.splice(evIdx, 1);

    applyRes({ grain: eff.grain || 0, gold: eff.gold || 0, troops: eff.troops || 0, fame: eff.fame || 0 });

    if (eff.troopsFav) {
      S.owned.filter((n) => n.party === "military").forEach((n) => {
        n.favor = Math.min(100, n.favor + eff.troopsFav);
      });
      toast(`军中门客好感 +${eff.troopsFav}`, "pos");
    }
    if (eff.unlockPool) {
      const i = S.pool.findIndex((n) => n.id === eff.unlockPool);
      if (i >= 0) {
        const n = S.pool.splice(i, 1)[0];
        S.owned.push({ ...n, post: "招贤馆拜" });
        toast(`${n.name} 免金来投`, "pos");
      }
    }
    if (c.loseCounty) {
      const ci = S.counties.findIndex((x) => x.id === c.loseCounty);
      if (ci >= 0) {
        const lost = S.counties.splice(ci, 1)[0];
        toast(`${lost.name} 已割于魏`, "neg");
      }
    }

    syncUI();
    checkCrisis();
  }

  function pushEvent(ev, source) {
    if (S.events.some((e) => e.id === ev.id)) return;
    S.events.push({ ...ev, source });
  }

  /* ═══ 简报 ═══ */
  function buildBriefing(prod) {
    const alerts = [];
    for (const k of Object.keys(S.res)) {
      const [warnAt, dangerAt] = WARN[k];
      if (S.res[k] <= dangerAt) alerts.push(`${RES_LABEL[k]}仅余 ${fmt(S.res[k])}，已到存亡之秋`);
      else if (S.res[k] <= warnAt) alerts.push(`${RES_LABEL[k]} ${fmt(S.res[k])}，将不足用`);
    }
    if (S.res.grain < 220 && S.res.troops >= 400) alerts.push("军中待哺，恐生哗变");

    const counts = {};
    S.owned.forEach((n) => { counts[n.party] = (counts[n.party] || 0) + 1; });
    for (const p of Object.keys(counts)) {
      const c = counts[p];
      if (S.owned.length >= 3 && c >= 3 && c / S.owned.length >= 0.5) {
        alerts.push(`${DATA.parties[p].name}在朝势大，恐生不测`);
      }
    }
    S.owned.filter((n) => n.favor < 30).forEach((n) => {
      alerts.push(`${n.name}心怀贰意（好感 ${n.favor}）`);
    });

    const notes = [];
    if (S.res.fame < 50) {
      S.owned.filter((n) => n.traits.includes("qinggao")).forEach((n) => {
        n.favor = Math.max(0, n.favor - 2);
        notes.push(`${n.name}见清望不振，意兴阑珊（好感 −2，今 ${n.favor}）`);
      });
    }
    S.owned.filter((n) => n.favor >= 85).forEach((n) => {
      notes.push(`${n.name}死心塌地，可托大事`);
    });

    const rumor = DATA.rumors[(S.turn - 1) % DATA.rumors.length];
    return { turn: S.turn, prod, alerts, notes, rumor };
  }

  /* ═══ 朝议 ═══ */
  function renderCourt() {
    const b = S.lastBriefing;
    if (!b) return;
    $("#court-turn").textContent = `第 ${b.turn} 回合`;

    const d = b.prod.deltas;
    const prodLine = b.prod.first
      ? "新君践祚，首次朝议。此后每回合先报产出，再听请旨。"
      : `民食 <span class="${d.grain >= 0 ? "pos" : "neg"}">${signed(d.grain)}</span> · 府库 <span class="${d.gold >= 0 ? "pos" : "neg"}">${signed(d.gold)}</span> · 甲兵 <span class="${d.troops >= 0 ? "pos" : "neg"}">${signed(d.troops)}</span> · 清望 <span class="${d.fame >= 0 ? "pos" : "neg"}">${signed(d.fame)}</span>` +
        (b.prod.upkeep ? ` · 耗粮养兵 <span class="neg">−${fmt(b.prod.upkeep)}</span>` : "");

    const alertsHTML = b.alerts.length
      ? b.alerts.map((a) => `<div class="brief-line is-alert">▪ ${a}</div>`).join("")
      : `<div class="brief-empty">朝野晏然，无警可奏</div>`;
    const notesHTML = b.notes.length
      ? b.notes.map((n) => `<div class="brief-line">▪ ${n}</div>`).join("")
      : `<div class="brief-empty">群臣各安其位</div>`;

    $("#court-briefing").innerHTML = `
      <div class="brief-block">
        <div class="brief-t">国力简报</div>
        <div class="brief-line">${prodLine}</div>
        <div class="brief-line">行动点已满：<span class="num">${S.ap} / ${apMax()}</span></div>
      </div>
      <div class="brief-block">
        <div class="brief-t">警讯</div>
        ${alertsHTML}
      </div>
      <div class="brief-block">
        <div class="brief-t">门客动态</div>
        ${notesHTML}
      </div>
      <div class="brief-block">
        <div class="brief-t">风闻言事</div>
        <div class="brief-line">御史风闻：</div>
        <div class="brief-rumor">${b.rumor}</div>
      </div>`;

    const memo = $("#court-memorials");
    memo.innerHTML = `<div class="brief-t">众卿请旨</div>` + (
      S.events.length
        ? S.events.map(eventCardHTML).join("")
        : `<div class="brief-empty">无本启奏 · 可退朝</div>`
    );
    bindEventCards(memo, {});
  }

  function openCourt() {
    if (!S.lastBriefing || S.over) return;
    renderCourt();
    $("#court-panel").hidden = false;
  }

  /* ═══ 回合推进 ═══ */
  function production() {
    const deltas = { grain: 0, gold: 0, troops: 0, fame: 0 };
    for (const c of S.counties) {
      if (!c.type) continue;
      const eff = DATA.countyTypes[c.type].eff;
      let g = 70 * eff.grain;
      if (c.type === "grain" && schoolHas("farmer")) g *= 1.2;
      deltas.grain += Math.round(g);
      deltas.gold += Math.round(55 * eff.gold);
      deltas.troops += Math.round(35 * eff.troops);
      deltas.fame += Math.max(0, Math.round(eff.fame - 1));
    }
    if (schoolHas("confucian")) deltas.fame += 1;
    deltas.gold += S.owned.filter((n) => n.traits.includes("jingguo")).length * 10;
    const upkeep = Math.round(S.res.troops * 0.05);
    return { deltas, upkeep, first: false };
  }

  function advance() {
    if (S.over) return;
    S.turn += 1;
    S.ap = apMax();

    const prod = production();
    applyRes({ ...prod.deltas, grain: prod.deltas.grain - prod.upkeep }, { silent: true });

    const tl = DATA.timelineEvents[S.turn];
    if (tl && !S.firedTimeline.has(tl.id)) {
      S.firedTimeline.add(tl.id);
      pushEvent(tl, `第 ${S.turn} 回合`);
    }
    const rt = DATA.courtRoutine[(S.turn - 1) % DATA.courtRoutine.length];
    pushEvent({ ...rt, id: `${rt.id}-T${S.turn}` }, `第 ${S.turn} 回合`);
    for (const ce of DATA.conditionEvents) {
      if (!S.firedCondition.has(ce.id) && ce.check(S)) {
        S.firedCondition.add(ce.id);
        ce.run && ce.run(S);
        pushEvent(ce, "国情触发");
      }
    }

    if (S.turn === 10) {
      if (S.res.troops < 600) {
        gameOver("合纵伐齐", "秦会诸侯于函谷，五路伐齐。齐军新募不堪一击，临淄陷落，社稷易主。");
        return;
      }
      pushEvent({
        id: "repel10", title: "联军叩关",
        text: "秦晋魏三国联军压境。幸你兵精粮足，三军用命，终退联军于国门之外。",
        choices: [{ label: "犒赏三军", effects: { gold: -100, fame: 12 } }],
      }, "第 10 回合");
    }

    S.lastBriefing = buildBriefing(prod);
    renderTop();
    renderNpc();
    renderEvents();
    if (checkCrisis()) return;
    openCourt();
  }

  function checkCrisis() {
    if (S.over) return true;
    if (S.res.fame <= 0) {
      gameOver("名望崩塌", "清议尽弃，士林绝书，天下共讨齐国。你的名望归零——社稷随之倾覆。");
      return true;
    }
    if (S.res.grain <= 0 && S.res.troops >= 400) {
      gameOver("军士哗变", "仓廪皆空，三月无粮。军中夜呼，哗变而起，直入临淄行在。");
      return true;
    }
    if (S.res.fame <= 8 && S.res.grain < 200) {
      gameOver("民变四起", "名望既堕，粮又将尽。盗贼蜂起，郡县响应，齐国境内已无寸土安民。");
      return true;
    }
    return false;
  }

  function gameOver(title, reason) {
    S.over = title;
    $("#court-panel").hidden = true;
    $("#end-title").textContent = title;
    $("#end-reason").textContent = reason;
    $("#end-stats").textContent = `撑过 ${S.turn} 回合 · 爵至「${DATA.ranks[S.rank].name}」· 门客 ${S.owned.length} 人`;
    $("#end-panel").hidden = false;
    renderTop();
    renderEvents();
  }

  /* ═══ 郡县面板 ═══ */
  function renderCounties() {
    const box = $("#county-list");
    box.innerHTML = S.counties.map((c) => {
      const cur = c.type ? DATA.countyTypes[c.type] : null;
      const types = Object.entries(DATA.countyTypes).map(([key, t]) => {
        const isCur = c.type === key;
        const dis = isCur || S.ap < 1 || S.res.gold < buildCost();
        return `<button type="button" class="type-btn${isCur ? " is-current" : ""}" data-county="${c.id}" data-type="${key}" ${dis ? "disabled" : ""} title="${t.desc}">
          <span class="type-ico">${t.icon}</span>${t.name}${isCur ? " · 现" : ""}</button>`;
      }).join("");
      return `
      <div class="county-row">
        <div class="county-head">
          <span class="county-name">${c.name}${c.base ? "" : " · 新土"}</span>
          <span class="county-cur">现为 <b>${cur ? cur.name : "未开发"}</b></span>
        </div>
        <div class="county-types">${types}</div>
        <p class="county-desc">${cur ? cur.desc : "择一定之，回合产出随之而变"}</p>
      </div>`;
    }).join("") || `<div class="empty-state">无郡县可治<small>割地失土，已无立锥</small></div>`;

    box.querySelectorAll(".type-btn").forEach((b) => {
      b.addEventListener("click", () => setType(b.dataset.county, b.dataset.type));
    });
  }

  function buildCost() { return schoolHas("mohist") ? 140 : 200; }

  function setType(countyId, type) {
    const cost = buildCost();
    if (S.ap < 1 || S.res.gold < cost) return;
    const c = S.counties.find((x) => x.id === countyId);
    if (!c || c.type === type) return;
    S.ap -= 1;
    applyRes({ gold: -cost });
    c.type = type;
    toast(`${c.name} 定为「${DATA.countyTypes[type].name}」`, "pos");
    syncUI();
    renderCounties();
    if (!$("#territory-flyout").hidden) selectTerritory("qi");
  }

  /* ═══ 百家面板 ═══ */
  function renderSchools() {
    const grid = $("#school-grid");
    grid.innerHTML = Object.entries(DATA.schools).map(([id, s]) => {
      const owned = S.schools.has(id);
      const dis = owned || S.ap < 1 || S.res.gold < s.cost.gold || S.res.fame < s.cost.fame;
      return `
      <div class="school-card${owned ? " is-owned" : ""}">
        <span class="school-name">${s.name} · ${s.master}</span>
        <p class="school-desc">${s.desc}</p>
        ${owned
          ? `<span class="school-owned-tag">已立学</span>`
          : `<span class="school-cost">需 金 ${s.cost.gold} · 清望 ${s.cost.fame} · 1 行动点</span>
             <button type="button" class="school-cta" data-school="${id}" ${dis ? "disabled" : ""}>立学</button>`}
      </div>`;
    }).join("");
    grid.querySelectorAll("[data-school]").forEach((b) => {
      b.addEventListener("click", () => unlockSchool(b.dataset.school));
    });
  }

  function unlockSchool(id) {
    const s = DATA.schools[id];
    if (S.schools.has(id) || S.ap < 1 || S.res.gold < s.cost.gold || S.res.fame < s.cost.fame) return;
    S.ap -= 1;
    applyRes({ gold: -s.cost.gold, fame: -s.cost.fame });
    S.schools.add(id);
    toast(`「${s.name}」立学 · ${s.desc}`, "pos");
    syncUI();
    renderSchools();
  }

  /* ═══ 爵位面板 ═══ */
  function renderRanks() {
    const list = $("#rank-list");
    list.innerHTML = DATA.ranks.map((r, i) => {
      const cls = i < S.rank ? "is-done" : i === S.rank ? "is-current" : "";
      return `<li class="rank-item ${cls}">
        <span><span class="rank-idx">${i + 1}</span>${r.name}</span>
        <span class="rank-req">${i === 0 ? "始爵" : `望 ${r.fame} · 金 ${r.gold}`}</span>
      </li>`;
    }).join("");

    const cta = $("#rank-cta");
    const next = DATA.ranks[S.rank + 1];
    if (!next) {
      cta.innerHTML = `<span class="rank-need">已至列侯 · 人臣之极</span>`;
      return;
    }
    const okFame = S.res.fame >= next.fame;
    const okGold = S.res.gold >= next.gold;
    const okAp = S.ap >= 1;
    const can = okFame && okGold && okAp && !S.over;
    const needParts = [];
    if (!okFame) needParts.push(`清望 ${S.res.fame}/${next.fame}`);
    if (!okGold) needParts.push(`金 ${fmt(S.res.gold)}/${fmt(next.gold)}`);
    if (!okAp) needParts.push("行动点不足");
    cta.innerHTML = `
      <span class="rank-need">${needParts.length ? needParts.join(" · ") : `晋为「${next.name}」${(S.rank + 1) % 4 === 0 ? " · 行动点上限 +1" : ""}`}</span>
      <button type="button" class="primary-btn" id="promote-btn" ${can ? "" : "disabled"}>晋爵</button>`;
    const btn = $("#promote-btn");
    if (btn) btn.addEventListener("click", promote);
  }

  function promote() {
    const next = DATA.ranks[S.rank + 1];
    if (!next || S.res.fame < next.fame || S.res.gold < next.gold || S.ap < 1) return;
    S.ap -= 1;
    applyRes({ gold: -next.gold });
    S.rank += 1;
    const grew = S.rank % 4 === 0;
    toast(`晋爵「${next.name}」${grew ? " · 行动点上限 +1" : ""}`, "pos");
    syncUI();
    renderRanks();
  }

  /* ═══ 面板开关 ═══ */
  function openPanel(id) {
    if (id === "county-panel") renderCounties();
    if (id === "school-panel") renderSchools();
    if (id === "rank-panel") renderRanks();
    $("#" + id).hidden = false;
    const close = $("#" + id).querySelector("[data-close]");
    if (close) close.focus();
  }
  function closePanel(el) { el.hidden = true; }

  /* ═══ 说明书 + 引导 ═══ */
  function renderManual() {
    $("#manual-body").innerHTML = DATA.manual.map((m) => `
      <section class="manual-sec">
        <h3 class="manual-t">${m.t}</h3>
        <p class="manual-d">${m.d}</p>
      </section>`).join("");
  }

  let tourIdx = 0;
  function startTour() {
    tourIdx = 0;
    $("#manual-panel").hidden = true;
    $("#court-panel").hidden = true;
    $("#tour-layer").hidden = false;
    showTourStep();
  }
  function showTourStep() {
    const step = DATA.tour[tourIdx];
    const target = $(step.sel);
    if (!target) { endTour(); return; }
    const r = target.getBoundingClientRect();
    const spot = $("#tour-spot");
    const pad = 6;
    spot.style.left = r.left - pad + "px";
    spot.style.top = r.top - pad + "px";
    spot.style.width = r.width + pad * 2 + "px";
    spot.style.height = r.height + pad * 2 + "px";

    $("#tour-text").textContent = step.text;
    $("#tour-step").textContent = `${tourIdx + 1} / ${DATA.tour.length}`;
    $("#tour-next").textContent = tourIdx === DATA.tour.length - 1 ? "完成" : "下一步";

    const card = $("#tour-card");
    const cw = 340, ch = card.offsetHeight || 140;
    let left = Math.min(window.innerWidth - cw - 16, Math.max(16, r.left));
    let top = r.bottom + 14;
    if (top + ch > window.innerHeight - 16) top = Math.max(16, r.top - ch - 14);
    card.style.left = left + "px";
    card.style.top = top + "px";
  }
  function endTour() { $("#tour-layer").hidden = true; }

  /* ═══ 绑定 ═══ */
  function bind() {
    $$(".top-actions [data-open]").forEach((b) => b.addEventListener("click", () => openPanel(b.dataset.open)));
    $("#manual-btn").addEventListener("click", () => { renderManual(); openPanel("manual-panel"); });
    $("#flyout-close").addEventListener("click", () => {
      $("#territory-flyout").hidden = true;
      $$(".terr").forEach((p) => p.classList.remove("is-selected"));
    });

    $$("#court-panel [data-close], .modal-close[data-close]").forEach((b) =>
      b.addEventListener("click", () => closePanel(b.closest(".overlay"))));
    $$(".overlay").forEach((ov) => {
      ov.addEventListener("click", (e) => { if (e.target === ov) closePanel(ov); });
    });

    $$(".tab").forEach((t) => t.addEventListener("click", () => { S.npcTab = t.dataset.tab; renderNpc(); renderActionbar(); }));

    $$(".act-btn").forEach((b) => b.addEventListener("click", () => doAction(b.dataset.act)));
    $("#advance-btn").addEventListener("click", advance);

    $("#start-tour").addEventListener("click", startTour);
    $("#tour-next").addEventListener("click", () => {
      tourIdx += 1;
      if (tourIdx >= DATA.tour.length) endTour();
      else showTourStep();
    });
    $("#tour-exit").addEventListener("click", endTour);
    window.addEventListener("resize", () => { if (!$("#tour-layer").hidden) showTourStep(); });

    $("#restart-btn").addEventListener("click", () => location.reload());

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (!$("#tour-layer").hidden) { endTour(); return; }
      $$(".overlay:not(#end-panel):not([hidden])").forEach(closePanel);
      if (!$("#territory-flyout").hidden) $("#flyout-close").click();
    });
  }

  function doAction(act) {
    if (S.over) return;
    if (act !== "talent" && act !== "build" && S.ap < 1) return;
    if (act === "collect") {
      S.ap -= 1;
      const gain = schoolHas("legalist") ? 180 : 120;
      applyRes({ grain: gain, fame: schoolHas("legalist") ? -2 : -4 });
    } else if (act === "recruit-troops") {
      if (S.res.gold < 150 || S.res.grain < 100) return;
      S.ap -= 1;
      const gain = schoolHas("militarist") ? 230 : 150;
      applyRes({ gold: -150, grain: -100, troops: gain });
    } else if (act === "talent") {
      S.npcTab = "pool";
      toast("招贤池已开 · 择才而募", "pos");
    } else if (act === "reward") {
      if (!S.selectedNpc) { toast("先在门客列表点选一人", "neg"); return; }
      rewardNpc(S.selectedNpc);
      return;
    } else if (act === "build") {
      openPanel("county-panel");
      return;
    }
    syncUI();
  }

  /* ═══ 启动 ═══ */
  renderMap();
  bind();
  renderTop();
  renderNpc();
  renderEvents();
  renderManual();

  /* 首次朝议（第 1 回合） */
  const rt0 = DATA.courtRoutine[0];
  pushEvent({ ...rt0, id: `${rt0.id}-T1` }, "第 1 回合");
  S.lastBriefing = buildBriefing({ deltas: { grain: 0, gold: 0, troops: 0, fame: 0 }, upkeep: 0, first: true });
  renderEvents();
  openCourt();

  /* 开发预览钩子：仅 ?preview= 触发，不影响正常游玩 */
  const pv = new URLSearchParams(location.search).get("preview");
  if (pv) {
    const closeCourt = () => { $("#court-panel").hidden = true; };
    if (pv === "court") openCourt();
    else if (pv === "map") closeCourt();
    else if (pv === "turn2") advance();
    else if (pv === "turn4") { for (let i = 0; i < 3; i++) { closeCourt(); advance(); } }
    else if (pv === "turn7") { for (let i = 0; i < 6; i++) { closeCourt(); advance(); } }
    else if (pv === "turn8") { for (let i = 0; i < 7; i++) { closeCourt(); advance(); } }
    else if (pv === "turn10") { for (let i = 0; i < 9; i++) { closeCourt(); advance(); } }
    else if (pv === "turn11") { for (let i = 0; i < 10; i++) { closeCourt(); advance(); } }
    else if (pv === "county") { closeCourt(); openPanel("county-panel"); }
    else if (pv === "school") { closeCourt(); openPanel("school-panel"); }
    else if (pv === "rank") { closeCourt(); openPanel("rank-panel"); }
    else if (pv === "manual") { closeCourt(); openPanel("manual-panel"); }
    else if (pv === "tour") { closeCourt(); startTour(); }
    else if (pv === "flyout") { closeCourt(); selectTerritory("qin"); }
    else if (pv === "pool") { closeCourt(); S.npcTab = "pool"; renderNpc(); }
    else if (pv === "end") { closeCourt(); gameOver("军士哗变", "仓廪皆空，三月无粮。军中夜呼，哗变而起，直入临淄行在。"); }
  }
})();
