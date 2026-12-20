/* 府级细化交互层（批次二/三）：点位命中、府志弹窗（府情卡：治理/驻军/迁转）、府驻军季弹压
   数据来自 mapfuxian.js（生成器产出）。治理小政作用于母省、按府冷却——防肝，不另起炉灶。 */
(function (global) {
  let _fuPoly = null;
  function fuPolys() {
    if (_fuPoly) return _fuPoly;
    _fuPoly = [];
    if (typeof FU_PATHS === 'undefined' || !FU_PATHS) return _fuPoly;
    for (const n of Object.keys(FU_PATHS)) {
      const nums = FU_PATHS[n].match(/-?[\d.]+/g);
      if (!nums || nums.length < 6) continue;
      const pts = [];
      let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
      for (let i = 0; i + 1 < nums.length; i += 2) {
        const x = +nums[i], y = +nums[i + 1];
        pts.push([x, y]);
        if (x < bx0) bx0 = x; if (x > bx1) bx1 = x;
        if (y < by0) by0 = y; if (y > by1) by1 = y;
      }
      _fuPoly.push({ n, pts, bx0, by0, bx1, by1, parent: (FU_META[n] || {}).parent });
    }
    return _fuPoly;
  }
  function inPoly(c, x, y) {
    if (x < c.bx0 || x > c.bx1 || y < c.by0 || y > c.by1) return false;
    const pts = c.pts; let odd = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) odd = !odd;
    }
    return odd;
  }
  function fuAtPoint(x, y, parentHint, tol) {
    if (typeof x !== 'number' || !isFinite(x)) return null;
    /* v197：种子吸附容差屏幕化——死 10 图素在竖屏满放（约 11 屏素）下指尖屡屡点空（玩家：有些府点不到）。
       调用方按 26 屏素折算图素传入；候增多而取种子最近者，不误判邻府 */
    const TOL = (typeof tol === 'number' && tol > 0) ? tol : 10;
    const all = fuPolys();
    // v165：手绘府多边形互相重叠、且有府多边形压成细条不含自己府治（苏州府之疾），
    // "第一个包含点"必拿错府。改为：命中多边形 ∪ 邻近种子(≤10) 组成候选，取种子最近者。
    const seedOf = n => (typeof FU_SEED === 'object' && FU_SEED) ? FU_SEED[n] : null;
    const nearestBySeed = (names) => {
      let best = null, bd = 1e18;
      for (const n of names) {
        const s = seedOf(n);
        const d = s ? (s[0]-x)*(s[0]-x) + (s[1]-y)*(s[1]-y) : 1e17;
        if (d < bd) { bd = d; best = n; }
      }
      return best;
    };
    const candsOf = (parentMatch) => {
      const set = new Set();
      for (const c of all) if ((c.parent === parentHint) === parentMatch && inPoly(c, x, y)) set.add(c.n);
      if (typeof FU_SEED === 'object' && FU_SEED) {
        for (const n of Object.keys(FU_SEED)) {
          const s = FU_SEED[n];
          if (Math.abs(s[0]-x) <= TOL && Math.abs(s[1]-y) <= TOL) {
            const p = (FU_META[n] || {}).parent;
            if ((p === parentHint) === parentMatch) set.add(n);
          }
        }
      }
      return [...set];
    };
    if (parentHint) {
      const hit = nearestBySeed(candsOf(true));
      if (hit) return hit;
    }
    const hit2 = nearestBySeed(candsOf(false));
    if (hit2) return hit2;
    return null;
  }

  /* ---------- 府情卡（批次三）：府志 + 治理 + 驻军 + 迁转 ---------- */
  function _nowQ() { return (S.year || 1627) * 10 + (S.quarter || 1); }
  function _fuCd(name, op) { const c = (S.fuCd || {})[name + '|' + op]; return c === undefined ? -99 : c; }
  function _cdLeft(name, op, len) { return Math.max(0, _fuCd(name, op) + len - _nowQ()); }
  function _fuGarUnit(name) {
    return (S.forces && S.forces.ming) ? S.forces.ming.find(u => u.id === 'fugar_' + name) : null;
  }
  function _mingOwned(m, own) {
    if (own === 'ming' && (typeof PROV_PATHS === 'undefined' || !PROV_PATHS[m.parent])) return true;   // v183 内附羁縻之府：fuOwn 明置 ming 即为王土
    if (typeof PROV_PATHS === 'undefined' || !PROV_PATHS[m.parent]) return false;
    if (own === 'qing' || own === 'daxi' || own === 'lost') return false;   // v227b：lost 亦沦陷——旧漏此项，劫掠陷府被当「我土」渲染府治面板（无克复按钮而舆图仍画失陷，玩家「为我土的却屡屡失陷、没有光复选项」之案）
    const pd = S.provinces && S.provinces[m.parent];
    if (pd && pd.lostTo) return false;
    if (S.nmMode && pd && pd.occupied) return false;
    return true;
  }
  /* ---------- 府级数据卡（v173）：户口·产粮·士绅·僚属·知县名录，惰性生成入档 ---------- */
  function _fuHash(s){ let h=7; for(let i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))>>>0; return h; }
  const _SUR=['张','王','李','赵','刘','陈','杨','黄','周','吴','徐','孙','马','朱','胡','郭','何','高','林','罗','郑','梁','谢','宋','唐','许','韩','冯','邓','曹'];
  const _GIV=['之','廷','国','世','文','士','德','承','景','维','绍','弘','允','惟','启','嗣','元','伯','仲','叔','汝','彦','希','孟'];
  function _countyList(m){
    if(!m.counties) return [];
    const out=[];
    m.counties.split('；').forEach(seg=>{
      const i = seg.indexOf('：');
      const part = i>=0 ? seg.slice(i+1) : seg;
      part.split('、').forEach(c=>{ c=c.trim(); if(c && c.length<=4) out.push(c); });
    });
    return out;
  }
  function ensureFuData(name){
    const m = FU_META && FU_META[name]; if(!m || !m.parent) return null;
    S.fuData = S.fuData||{};
    if(S.fuData[name]) return S.fuData[name];
    const h = _fuHash(name);
    const pd = S.provinces && S.provinces[m.parent];
    const sibs = Object.keys(FU_META).filter(f=>FU_META[f].parent===m.parent).length || 1;
    const basePop = (pd && pd.popN) || 40;
    const pop = Math.max(2, Math.round(basePop * (0.5+(h%100)/100) / Math.max(1,sibs*0.62)));
    const grain = Math.max(2, Math.round(pop * (0.8+((h>>>3)%40)/100)));
    const gentry = 30 + ((h>>>5)%61);
    const r = (h>>>9)%10, staff = r<2?'精干':(r<7?'平平':'窳败');
    const counties = _countyList(m);
    const take = Math.min(5, counties.length);
    const mags = [];
    for(let i=0;i<take;i++){
      const ci = (h+i*7) % counties.length;
      const hh = _fuHash(name+'#'+i);
      const nm = _SUR[hh%_SUR.length] + _GIV[((hh>>>4)+i*7)%_GIV.length] + _GIV[((hh>>>9)+i*13)%_GIV.length];
      const tr = staff==='精干' ? (hh%3===0?'循':'清') : staff==='窳败' ? (hh%3===0?'贪':(hh%3===1?'庸':'循')) : (hh%4===0?'贪':(hh%4===1?'清':'庸'));
      mags.push({county:counties[ci], name:nm, trait:tr});
    }
    S.fuData[name] = {pop, grain, gentry, staff, mags};
    return S.fuData[name];
  }

  function showFuZhi(name) {
    const m = (typeof FU_META === 'object' && FU_META && FU_META[name]) || null;
    if (!m || typeof modal !== 'function') return;
    const disp = m.disp || name;
    /* v206 自愈：母省实控而府旗仍陷（旧版收复漏翻旗之档/局中漏同步），当场归治 */
    if (typeof S !== 'undefined' && S && S.fuOwn && (S.fuOwn[name]==='qing'||S.fuOwn[name]==='daxi'||S.fuOwn[name]==='lost')) {
      const pd0 = S.provinces && S.provinces[m.parent];
      const mingHolds = pd0 && !pd0.lostTo && !pd0.occupied && !pd0.daxi && !(pd0.lostAtStart && m.parent==='辽东' && !(S.flags&&S.flags.liaoRetaken))
        && !(S.nmMode && typeof nmOwnerOf==='function' && (nmOwnerOf(m.parent)==='qing'||nmOwnerOf(m.parent)==='daxi'));
      if (mingHolds && !(S.fuCap||{})[name] && !(S.fuRaided||{})[name]) { delete S.fuOwn[name]; if (typeof _fuOnRecover === 'function') _fuOnRecover(name); }
    }
    const own = (typeof S !== 'undefined' && S && S.fuOwn && S.fuOwn[name]) || (typeof PROV_PATHS !== 'undefined' && PROV_PATHS[m.parent] ? 'ming' : '');
    const ownTxt = (own === 'ming' && !(typeof PROV_PATHS !== 'undefined' && PROV_PATHS[m.parent]))
      ? '内附 · 羁縻卫所'
      : ({ ming: '大明辖土', qing: '清占', daxi: '大西据', lost: '失陷' }[own] || m.parent || '');
    const pd = (S.provinces && S.provinces[m.parent]) || null;
    const owned = _mingOwned(m, own);
    const gar = _fuGarUnit(name);
    const garMen = gar ? gar.men : 0;

    let govHtml = '';
    if (owned && pd) {
      const cdQn = _cdLeft(name, 'qn', 2), cdZx = _cdLeft(name, 'zx', 2), cdZai = _cdLeft(name, 'zai', 1);
      const disTxt = pd.disaster ? `${pd.disaster}${pd.disasterLv ? '（' + pd.disasterLv + '）' : ''}` : '';
      govHtml = `
      <div class="pp-sec">府 治</div>
      <table class="pp-table">
        <tr><td style="width:64px"><b>母省情状</b></td><td>民心 ${pd.morale !== undefined ? pd.morale : '—'} · 动乱 ${pd.unrest !== undefined ? pd.unrest : '—'} · 城防 ${pd.fort !== undefined ? pd.fort : '—'}${disTxt ? ' · <span class="warn">灾：' + disTxt + '</span>' : ''}</td></tr>
        ${(()=>{   // v165 府官：知府其人——清循庸贪，见于官声
          if(typeof ensureFuOff!=='function') return '';
          const o=ensureFuOff()[name]; if(!o) return '';
          const tt={ '清':['清介','#4a6a3a','民歌召杜——母省民心渐长'], '循':['循良','#6a5a2a','奉法循理，郡事粗安'], '庸':['平庸','#8a6a3a','尸位素餐，郡事日弛'], '贪':['贪墨','#a03a2a','敲扑日闻——母省动乱渐长、民心渐损'] }[o.trait]||['','#8a6a3a',''];
          return '<tr><td><b>知府</b></td><td><b>'+o.name+'</b>　<span style="color:'+tt[1]+'">'+tt[0]+'</span> · '+o.faction+' · 才'+o.ability+(o.trait==='贪'&&(S.intel||0)>=30?(function(){ var fc=(typeof _fuSeizeCalc==='function')?_fuSeizeCalc(o):null; return fc?' <span style="color:#a03a2a;font-size:12px">（厂卫密报：赃私约'+fc.gross+'万——缇骑过手，实入约'+fc.seize+'万）</span>':' <span style="color:#a03a2a;font-size:12px">（厂卫密报：贪墨'+Math.round(o.graft||0)+'）</span>'; })():'')+'<br><span style="font-size:12px;color:#9a7a48">'+tt[2]+'</span><br><span style="display:inline-flex;gap:5px;margin-top:3px;flex-wrap:wrap">'
            +(o.trait==='贪'&&(S.intel||0)>=30?'<button class="btn small danger" onclick="fuOffArrestAsk(\''+name+'\')" title="缇骑锁拿此獠下诏狱——抄赃入库、皇威+1、文官-2，吏部择人继任">厂卫锁拿<span class="hint">精力2</span></button>':'')
            +'<button class="btn small" onclick="fuOffReplace(\''+name+'\')" title="吏部题请平调——其人回京另叙，择人继任；无所抄没，黜陟之常">撤换<span class="hint">精力1</span></button>'
            +'<button class="btn small" onclick="fuOffRecall(\''+name+'\')" title="内召入朝——其人才具可用者，着即来京列候任之册，吏部另择贤继任（v241 新：才高之吏不外放终老）">内召回京<span class="hint">精力1</span></button></span></td></tr>';
        })()}
        <tr><td><b>府驻军</b></td><td>${garMen > 0 ? '<b>' + (+garMen.toFixed(1)) + '</b> 万（' + (gar.name || disp + '守备') + '·补给' + (gar.supply || 50) + '·士气' + (gar.morale || 50) + '）' : '<span style="color:#8a6a3a">未驻——自卫所讯地轮戍，无定制营</span>'}</td></tr>
        ${(()=>{   // v173 府级数据卡：户口·产粮·士绅·僚属
          const fd = ensureFuData(name); if(!fd) return '';
          const gt = fd.gentry>=70?['<span style="color:#a03a2a">缙绅骄横——隐田抗赋，非强巡抚/缇骑不能制</span>']:fd.gentry>=50?['缙绅自保']:['缙绅安分'];
          return '<tr><td><b>户口</b></td><td>约 <b>'+fd.pop+'</b> 万户 · 岁产粮约 <b>'+fd.grain+'</b> 万石</td></tr>'
            + '<tr><td><b>士绅</b></td><td>族势 <b>'+fd.gentry+'</b> —— '+gt[0]+'<br><span style="font-size:12px;color:#9a7a48">省之族势即诸府之总——此处高下，动于母省；缇骑驻札此府，族势每季渐戢</span></td></tr>'
            + '<tr><td><b>僚属</b></td><td>佐贰班子：<b style="color:'+(fd.staff==='精干'?'#4a6a3a':fd.staff==='窳败'?'#a03a2a':'#8a6a3a')+'">'+fd.staff+'</b> <span style="font-size:12px;color:#9a7a48">（同知通判、首领官之总评——府政之效系之）</span></td></tr>';
        })()}
      </table>
      ${(()=>{   // v173 知县名录（浏览；铨补迁转于官员调度办理）
        const fd = ensureFuData(name); if(!fd || !fd.mags || !fd.mags.length) return '';
        const tc = {'清':'#4a6a3a','循':'#6a5a2a','庸':'#8a6a3a','贪':'#a03a2a'};
        return '<div class="pp-sec">辖县知县名录</div><table class="pp-table">'
          + fd.mags.map(g=>'<tr><td>'+g.county+'</td><td><b>'+g.name+'</b></td><td><span style="color:'+(tc[g.trait]||'#8a6a3a')+'">'+g.trait+'</span></td></tr>').join('')
          + '</table><p style="font-size:12px;color:#9a7a48;margin-top:2px">诸县亲民之官，备此一览；迁转铨补仍赴【朝堂→官员→调度】办理。</p>';
      })()}
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">
        <button class="btn small" onclick="fuAct('${name}','qn')" ${cdQn ? 'disabled' : ''} title="兴水利招流民——母省户口小滋、民心+1、动乱−1">${cdQn ? `劝农（${cdQn}季后）` : '劝农<span class="hint">帑2万·粮3万</span>'}</button>
        ${pd.disaster ? `<button class="btn small" onclick="fuAct('${name}','zai')" ${cdZai ? 'disabled' : ''} title="就地赈济——灾情重者转轻、轻者望靖，民心+1、动乱−1">${cdZai ? `赈灾（${cdZai}季后）` : '赈灾<span class="hint">帑3万</span>'}</button>` : ''}
        <button class="btn small" onclick="fuAct('${name}','zx')" ${cdZx ? 'disabled' : ''} title="缮城浚池——母省城防+0.5（至十而止）">${cdZx ? `缮城（${cdZx}季后）` : '缮城<span class="hint">帑2万</span>'}</button>
        <button class="btn small" onclick="fuAct('${name}','gar+')" ${garMen >= 1.0 ? 'disabled' : ''} title="${garMen >= 1.0 ? '一府定制驻军以一万为限——兵多则扰民' : '自母省营伍抽二千（0.2万）定制驻防本府——弹压地方，动乱渐戢；在册如常支饷'}">${garMen >= 1.0 ? '增驻（已盈万）' : '增驻二千<span class="hint">抽本省营伍·支饷</span>'}</button>
        ${garMen > 0 ? `<button class="btn small" onclick="fuAct('${name}','gar-')" title="撤二千回母省营伍">撤驻二千</button>` : ''}
        <button class="btn small ghost" onclick="closeModal();showDiaodu()" title="开朝班官员调度——知府、知县之迁转铨补，于彼办理">迁转官员</button>
        ${typeof tiqiOf==='function' ? (tiqiOf(name)
          ? `<button class="btn small ghost" onclick="tiqiRecall('${name}')" title="缇骑奉诏回京——此地监察撤还">撤回缇骑</button>`
          : `<button class="btn small" onclick="tiqiSend('${name}','watch')" title="遣缇骑一队驻札此府——监察守令贪墨、弹压地方；季费内帑1万（天下限五队）">遣缇骑驻此<span class="hint">内帑3万</span></button>`) : ''}
      </div>
      <p style="font-size:12px;color:#9a7a48;margin-top:6px">府政皆小政：随时可办、按府冷却，成效归于母省。大政（税赋、大赈、兴作）仍在行省面板。</p>`;
    } else if (own === 'qing' || own === 'daxi' || own === 'lost') {
      /* 沦陷府：指条明路——复辽 / 兴师收复 / 劫掠占府克复 / 南明誓师光复，不再只给一句死话 */
      const foeTxt = own === 'qing' ? '建虏' : '流寇';
      let warBtn = '';
      if (S.nmMode) {
        warBtn = `<button class="btn small danger" onclick="closeModal();nmAttack('${m.parent}')" title="一役两季：先破外军，再克其城——须兵粮足、与辖境接壤">誓师光复 · ${m.parent}</button>`;
      } else if (m.parent === '辽东' && !(S.flags && S.flags.liaoRetaken)) {
        warBtn = `<button class="btn small danger" onclick="closeModal();warForGo('辽东')" title="兴辽东之役，规复辽沈——锦州→宁远→沈阳，逐节而进">出师复辽</button>`;
      } else if (pd && pd.lostTo) {
        warBtn = `<button class="btn small danger" onclick="closeModal();recoverProv('${m.parent}')" title="遣师收复${m.parent}——兵多则胜算大，耗帑亦多">兴师收复 · ${m.parent}</button>`;
      } else if ((own==='lost' || (S.fuRaided||{})[name]) && typeof fuRaidRecover==='function') {
        /* v177 劫掠/流寇占府：本省驻军克复此一府 */
        warBtn = `<button class="btn small danger" onclick="closeModal();fuRaidRecover('${name}')" title="本省驻军兴师，克复此一府——须本省驻军合计逾一万五千，耗帑五万">兴师克复 · ${disp}</button>`;
      }
      govHtml = `<p style="font-size:12.5px;color:#9a7a48;margin-top:8px">此地陷于${foeTxt}——王师克复之后，府治、驻军皆可用。</p>
      ${warBtn ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${warBtn}</div>` : ''}`;
    } else if (own === 'ming') {
      /* 内附诸部之府（东海·野人女真收束后）：羁縻卫所，岁奉职贡；v183 内附亦可调兵镇守 */
      govHtml = `<p style="font-size:12.5px;color:#9a7a48;margin-top:8px">诸部内附——设羁縻卫所，以故俗治其民，岁奉貂皮、海东青之贡，不复为边患。驻军镇抚，则新附益固。</p>
      <table class="pp-table">
        <tr><td style="width:64px"><b>府驻军</b></td><td>${garMen > 0 ? '<b>' + (+garMen.toFixed(1)) + '</b> 万（' + (gar.name || disp + '守备') + '·补给' + (gar.supply || 50) + '·士气' + (gar.morale || 50) + '）' : '<span style="color:#8a6a3a">未驻——边圉新附，尚无定制营</span>'}</td></tr>
      </table>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">
        <button class="btn small" onclick="fuAct('${name}','gar+')" ${garMen >= 1.0 ? 'disabled' : ''} title="自辽东或京营抽二千（0.2万）驻防此府——镇抚新附之地；在册如常支饷">${garMen >= 1.0 ? '增驻（已盈万）' : '增驻二千<span class="hint">抽辽东/京营伍·支饷</span>'}</button>
        ${garMen > 0 ? `<button class="btn small" onclick="fuAct('${name}','gar-')" title="撤二千回辽东营伍">撤驻二千</button>` : ''}
      </div>`;
    } else {
      /* 外国之府：母国虚实（随厂卫三层显隐；缇骑细作驻彼则探实）+ 虏情总览 / 出兵入口 */
      const iv = S.intel === undefined ? 15 : S.intel;
      const fogLift = !!(S.fogLift && S.fogLift[m.parent]);
      const tier = fogLift ? 3 : iv >= 70 ? 3 : iv >= 30 ? 2 : 1;
      const fd = (typeof FOREIGN_INFO !== 'undefined' && FOREIGN_INFO[m.parent]) || null;
      const strRow = fd ? `<tr><td style="width:64px"><b>母国国力</b></td><td>${tier === 1 ? '?? <span style="color:#8a5a20;font-size:12px">厂卫羸弱（' + iv + '）——细作未入其国</span>' : fd.strength + (tier === 3 ? (fogLift ? ' <span style="color:#4a6a3a;font-size:12px">（缇骑探实）</span>' : ' <span style="color:#4a6a3a;font-size:12px">（探实）</span>') : ' <span style="color:#8a5a20;font-size:12px">（探报约数）</span>')}</td></tr>` : '';
      const warTid = (typeof warForOf === 'function') ? warForOf(m.parent) : null;
      const tiqiBtn = (typeof tiqiOf==='function') ? (tiqiOf(name)
        ? `<button class="btn small ghost" onclick="tiqiRecall('${name}')" title="细作奉诏潜还——彼国虚实复黯">撤回细作</button>`
        : `<button class="btn small" onclick="tiqiSend('${name}','scout')" title="遣缇骑暗渡彼国为细作——虚实逐季来报、地图悬停可见其国力；季费内帑1万，须厂卫耳目≥20">遣细作驻此<span class="hint">内帑4万</span></button>`) : '';
      govHtml = `${strRow ? `<table class="pp-table" style="margin-top:8px">${strRow}</table>` : ''}
      <p style="font-size:12.5px;color:#9a7a48;margin-top:6px">非大明直辖——府治未开。${warTid ? '兴师克之，其地乃入版籍。' : ''}</p>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">
        ${tiqiBtn}
        <button class="btn small" onclick="closeModal();selectForeign('${m.parent}')" title="母国虚实、邦交、对策——虏情总览">虏情总览 · ${m.parent}</button>
        ${warTid
          ? `<button class="btn small danger" onclick="closeModal();warForGo('${m.parent}')" title="兴师征${m.parent}——兵未精、饷未足，不可轻启">出 兵</button>`
          : (S.nmMode ? `<button class="btn small danger" onclick="tip('残局无力外征——先复中原，再言四裔。',4200)">出 兵</button>` : '')}
      </div>`;
    }

    modal(`<h2>${disp} <span style="font-size:12.5px;color:#8a6a3a;font-weight:normal">${m.kind || ''}${m.parent ? ' · ' + m.parent : ''}</span></h2>
      <table class="pp-table">
        ${ownTxt ? `<tr><td style="width:64px"><b>归属</b></td><td>${ownTxt}</td></tr>` : ''}
        ${m.seat ? `<tr><td><b>治所</b></td><td>${m.seat}</td></tr>` : ''}
        ${m.modern ? `<tr><td><b>今地</b></td><td>${m.modern}</td></tr>` : ''}
        ${m.note ? `<tr><td><b>志略</b></td><td>${m.note}</td></tr>` : ''}
      </table>
      ${m.counties ? `<div class="pp-sec">辖县 · 属州</div><p class="pp-desc" style="color:#6b5330;line-height:1.9">${m.counties}</p>` : ''}
      ${govHtml}`);
  }

  /* ---------- 府政动作 ---------- */
  function fuAct(name, op) {
    const m = (FU_META && FU_META[name]) || null; if (!m) return;
    const disp = m.disp || name;
    const pd = S.provinces && S.provinces[m.parent];
    const own = (S.fuOwn && S.fuOwn[name]) || (typeof PROV_PATHS !== 'undefined' && PROV_PATHS[m.parent] ? 'ming' : '');
    const isJim = !pd && own === 'ming';   // v183 内附羁縻之府：无母省政令，惟驻军可调
    if (!pd && !isJim) { tip('此地政令不行。'); return; }
    if (!_mingOwned(m, own)) { tip('此地政令不行。'); return; }
    if (isJim && op !== 'gar+' && op !== 'gar-') { tip('羁縻之地，惟驻军可议——府治不课赋、不兴作。'); return; }
    S.fuCd = S.fuCd || {};
    const q = _nowQ();
    const setCd = op2 => { S.fuCd[name + '|' + op2] = q; };

    if (op === 'qn') {
      if (_cdLeft(name, 'qn', 2)) { tip('此府劝农方行，民力须息——两季后再议。'); return; }
      if (S.treasury < 2) { tip('国库不足 2 万两。'); return; }
      if (S.grain < 3) { tip('漕粮不足 3 万石。'); return; }
      if (typeof _provPop === 'function') _provPop(m.parent);
      S.treasury -= 2; S.grain -= 3; setCd('qn');
      if (pd.popN) pd.popN = +(pd.popN + 0.12).toFixed(1);
      pd.morale = Math.min(100, (pd.morale || 50) + 1);
      pd.unrest = Math.max(0, (pd.unrest || 30) - 1);
      S.log.push(`诏${disp}劝农兴水利`);
      tip(`${disp}劝农：发帑 2 万、粮 3 万石——兴水利、招流民。<br>母省${m.parent}：户口小滋 · 民心+1 · 动乱−1。`);
    } else if (op === 'zai') {
      if (!pd.disaster) { tip('此省今无灾祲。'); return; }
      if (_cdLeft(name, 'zai', 1)) { tip('赈务方毕，司事者需核帐——来季再赈。'); return; }
      if (S.treasury < 3) { tip('国库不足 3 万两。'); return; }
      S.treasury -= 3; setCd('zai');
      let msg;
      if (pd.disasterLv === '严重') { pd.disasterLv = '较轻'; msg = '灾情由重转轻'; }
      else if (Math.random() < 0.6) { pd.disaster = null; pd.disasterLv = null; msg = '灾情告靖，灾签已清'; }
      else { msg = '饥民稍安，灾祲未尽'; }
      pd.morale = Math.min(100, (pd.morale || 50) + 1);
      pd.unrest = Math.max(0, (pd.unrest || 30) - 1);
      S.log.push(`诏${disp}就地赈灾`);
      tip(`${disp}赈灾：发帑 3 万——${msg}。<br>母省${m.parent}：民心+1 · 动乱−1。`);
    } else if (op === 'zx') {
      if (_cdLeft(name, 'zx', 2)) { tip('城工方竣，物料未集——两季后再兴。'); return; }
      if (S.treasury < 2) { tip('国库不足 2 万两。'); return; }
      if ((pd.fort || 0) >= 10) { tip('此省城防已固，无以复加。'); return; }
      S.treasury -= 2; setCd('zx');
      pd.fort = Math.min(10, +(((pd.fort || 0) + 0.5).toFixed(1)));
      S.log.push(`诏${disp}缮城浚池`);
      tip(`${disp}缮城浚池：发帑 2 万——母省${m.parent}城防 <b>${pd.fort}</b>。`);
    } else if (op === 'gar+' || op === 'gar-') {
      /* v183 内附府：兵源取自辽东（新附毗邻）或京营；回撤亦归彼处 */
      const others = S.forces.ming.filter(u => u.id !== 'fugar_' + name && (u.men || 0) > 0
        && (isJim ? (u.prov === '辽东' || u.prov === '京师(北直隶)' || u.prov === '京师') : u.prov === m.parent));
      let gar = _fuGarUnit(name);
      const srcTxt = isJim ? '辽东/京营' : m.parent;
      if (op === 'gar+') {
        if (gar && gar.men >= 1.0) { tip(`${disp}驻军已盈万——一府定制驻军以一万为限，兵多则扰民、饷亦不继，不可再驻。`); return; }
        const src = others.filter(u => u.men >= 0.4).sort((a, b) => b.men - a.men)[0];
        if (!src) { tip(`${srcTxt}营伍无兵可调（须余四千人以上留防）——请先于彼处征兵或移防。`); return; }
        if (!gar) {
          gar = { id: 'fugar_' + name, name: disp + '守备', kind: 'bu', men: 0, supply: 50, morale: 55, prov: m.parent, note: '府级定制驻防——知府节制，卫所协守，弹压地方。' };
          S.forces.ming.push(gar);
        }
        src.men = +(src.men - 0.2).toFixed(1);
        gar.men = +(gar.men + 0.2).toFixed(1);
        S.log.push(`抽${srcTxt}营兵二千驻防${disp}`);
        tip(`${disp}增驻二千：自「${src.name}」抽调——府驻军现 <b>${(+gar.men.toFixed(1))}</b> 万。<br>府驻军在册如常支饷${isJim?'，镇抚新附之地':'，弹压地方：母省动乱逐季渐戢'}。`);
      } else {
        if (!gar || gar.men < 0.2) { tip('此府无驻军可撤。'); return; }
        let dst = others.sort((a, b) => b.men - a.men)[0];
        if (!dst) {
          const dstProv = isJim ? '辽东' : m.parent;
          dst = { id: 'provgar_' + dstProv, name: dstProv + '驻防行营', kind: 'bu', men: 0, supply: 45, morale: 48, prov: dstProv, note: '府军回撤归营。' };
          S.forces.ming.push(dst);
        }
        gar.men = +(gar.men - 0.2).toFixed(1);
        dst.men = +(dst.men + 0.2).toFixed(1);
        S.log.push(`${disp}驻军二千撤回${dst.prov}营`);
        tip(`${disp}撤驻二千——归「${dst.name}」。府驻军现 ${(+gar.men.toFixed(1))} 万。`);
      }
      if (typeof syncTroops === 'function') syncTroops();
    }
    if (typeof clamp === 'function') clamp();
    if (typeof save === 'function') save();
    if (typeof showMain === 'function') showMain();
    showFuZhi(name);   // 同题重绘，滚动位置自复
  }

  /* ---------- 府驻军季弹压（挂 endSeason） ---------- */
  function fuSeasonTick(report) {
    if (!S.forces || !S.forces.ming || typeof FU_META !== 'object') return;
    const byProv = {};
    for (const u of S.forces.ming) {
      if (u.id && u.id.indexOf('fugar_') === 0 && (u.men || 0) > 0 && u.prov) {
        byProv[u.prov] = (byProv[u.prov] || 0) + u.men;
      }
    }
    const calmed = [];
    for (const prov of Object.keys(byProv)) {
      const pd = S.provinces && S.provinces[prov]; if (!pd) continue;
      const steps = Math.min(2, Math.floor(byProv[prov] / 0.4));   // 每四千一重，至二重
      if (steps > 0 && (pd.unrest || 0) > 0) {
        pd.unrest = Math.max(0, (pd.unrest || 30) - steps);
        calmed.push(prov);
      }
    }
    if (calmed.length && report) report.push(`府军弹压地方：${calmed.slice(0, 4).join('、')}${calmed.length > 4 ? '等' : ''}动乱稍戢。`);
  }

  /* ---------- v217 知府直达：锁拿确认 / 平调撤换 ---------- */
  function fuOffArrestAsk(name) {
    const fo = (typeof ensureFuOff === 'function') ? ensureFuOff() : null; if (!fo) return;
    const o = fo[name]; if (!o) return;
    const m = FU_META[name]; const disp = (m && m.disp) || name;
    const fc = (typeof _fuSeizeCalc==='function') ? _fuSeizeCalc(o) : null;   // v236：三道账口径（在案）
    modal(`<h2>锁拿 · ${disp}知府</h2>
      <div class="report">${disp}知府 <b>${o.name}</b>（贪墨·${o.faction}）——厂卫图报赃私约 ${fc?fc.gross:Math.round((o.graft||0)/10)*10} 万${fc?('；缇骑胥吏过手必有中饱（约 '+fc.skim+' 万），国库实入约 <b>'+fc.seize+' 万</b>'+(fc.chainK<1?'——本季已连抄，墨吏闻风移产，抄获转薄':'')):''}。缇骑四出锁拿下诏狱：抄赃入库、郡民称快；然缇骑擅逮，外廷侧目——文官-2、其党离心。</div>
      <button class="choice-btn danger" onclick="fuOffArrest('${name}')">缇骑四出<span class="hint">精力-2 · 抄赃入库 · 皇威+1 · 文官-2，吏部择人继任</span></button>
      <button class="choice-btn" onclick="closeModal();showFuZhi('${name}')">且慢<span class="hint">再看看</span></button>`);
  }
  function fuOffReplace(name) {
    const fo = (typeof ensureFuOff === 'function') ? ensureFuOff() : null; if (!fo) return;
    const o = fo[name]; if (!o) return;
    if ((S.energy || 0) < 1) { tip('精力不济。'); return; }
    const m = FU_META[name]; const disp = (m && m.disp) || name;
    S.energy -= 1;
    const used = new Set((S.officials || []).map(x => x.name)); Object.keys(fo).forEach(k => used.add(fo[k].name));
    const nw = _fuOffNew(used, null, false);   // 旧名仍在占用册——继任者必非其人
    fo[name] = nw;
    S.log.push('吏部题请：' + disp + '知府' + o.name + '调回另叙，以' + nw.name + '继任');
    tip('吏部题准——' + disp + '知府 <b>' + o.name + '</b> 调回京城另叙，以 <b>' + nw.name + '</b>（' + (FU_TRAIT_TXT[nw.trait] || '') + '·' + nw.faction + '）继任。<br><span style="color:#8a5a20">平调黜陟，无所抄没——若贪墨有据，莫如缇骑锁拿。</span>', 4600);
    clamp(); save(); showFuZhi(name);
  }

  /* ---------- v241 族势统一：府为主体，省为各府之镜像（玩家在案：省削府不动、缇骑驻府不降、府势高低无影响） ---------- */
  function _fuOfProv(prov){
    if(typeof FU_META!=='object'||!FU_META) return [];
    return Object.keys(FU_META).filter(f=>FU_META[f].parent===prov);
  }
  /* 旧档迁移一回：府族势本是随机散值，先以省族势为基略有参差，此后府变省随 */
  function _clanMigrate(){
    if(!S || !S.provinces) return;
    S.flags = S.flags||{};
    if(S.flags._clanUnified) return;
    S.flags._clanUnified = 1;
    Object.keys(S.provinces).forEach(p=>{
      const pd = S.provinces[p]; if(!pd) return;
      const base = pd.clan===undefined?50:pd.clan;
      _fuOfProv(p).forEach(f=>{
        const fd = ensureFuData(f); if(!fd) return;
        const v = (_fuHash(f)>>>3)%13 - 6;   // -6~+6 参差
        fd.gentry = Math.max(5, Math.min(95, base + v));
      });
    });
  }
  function fuClanSync(prov){
    if(!S || !S.provinces) return;
    const pd = S.provinces[prov]; if(!pd) return;
    _clanMigrate();
    const fus = _fuOfProv(prov); if(!fus.length) return;
    let sum=0, n=0;
    fus.forEach(f=>{ const fd = (S.fuData||{})[f] || ensureFuData(f); if(fd){ sum += (fd.gentry===undefined?50:fd.gentry); n++; } });
    if(n) pd.clan = Math.max(5, Math.min(95, Math.round(sum/n)));
  }
  function fuClanShift(prov, delta){
    _clanMigrate();
    const fus = _fuOfProv(prov); if(!fus.length) return;
    fus.forEach(f=>{ const fd = ensureFuData(f); if(fd) fd.gentry = Math.max(5, Math.min(95, (fd.gentry===undefined?50:fd.gentry)+delta)); });
    fuClanSync(prov);
  }
  function fuClanDrift(prov){
    _clanMigrate();
    const fus = _fuOfProv(prov); if(!fus.length) return;
    fus.forEach(f=>{
      const fd = ensureFuData(f); if(!fd) return;
      const g = fd.gentry===undefined?50:fd.gentry;
      if(g>50) fd.gentry = Math.max(50, g-1); else if(g<50) fd.gentry = Math.min(50, g+1);
    });
    fuClanSync(prov);
  }

  /* v241 知府内召：才高之吏入朝候任——玩家「地方官吏才高的太可惜」之诉（在案） */
  function fuOffRecall(name){
    const fo = (typeof ensureFuOff === 'function') ? ensureFuOff() : null; if (!fo) return;
    const o = fo[name]; if (!o) return;
    if ((S.energy || 0) < 1) { tip('精力不济。'); return; }
    const m = FU_META[name]; const disp = (m && m.disp) || name;
    S.energy -= 1;
    S.officials = S.officials || [];
    if (!S.officials.some(x => x.name === o.name && !x.dead)) {
      S.officials.push({ id: 'fz' + Date.now() + Math.floor(Math.random() * 9999), name: o.name,
        pos: '候任', faction: o.faction || '中立', persona: (o.trait === '贪' ? 'jian' : 'able'),
        ability: o.ability || 50, loyalty: 55 + Math.floor(Math.random() * 16), graft: o.graft || 20,
        merit: 0, pin: 4, exp: 30,
        trait: '知府内召——曾任' + disp + '，熟谙地方民情' });
    }
    const used = new Set((S.officials || []).map(x => x.name)); Object.keys(fo).forEach(k => used.add(fo[k].name));
    const nw = _fuOffNew(used, null, true);
    fo[name] = nw;
    S.log.push('内召' + disp + '知府' + o.name + '入朝候任，以' + nw.name + '继任');
    tip('诏下：' + disp + '知府 <b>' + o.name + '</b>（才' + o.ability + '）内召入朝，列【朝班→候任】之册，可铨注京职、可外放方面；以 <b>' + nw.name + '</b>（' + (FU_TRAIT_TXT[nw.trait] || '') + '·' + nw.faction + '）继任知府。', 5000);
    clamp(); save(); showFuZhi(name);
  }

  global.fuAtPoint = fuAtPoint;
  global.showFuZhi = showFuZhi;
  global.fuAct = fuAct;
  global.fuSeasonTick = fuSeasonTick;
  global.ensureFuData = ensureFuData;
  global.fuOffArrestAsk = fuOffArrestAsk;
  global.fuOffReplace = fuOffReplace;
  global.fuOffRecall = fuOffRecall;
  global.fuClanSync = fuClanSync;
  global.fuClanShift = fuClanShift;
  global.fuClanDrift = fuClanDrift;
})(typeof window !== 'undefined' ? window : globalThis);
