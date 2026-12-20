/* ============ 广告模块（变现点位 · 可插拔） ============
   设计约法（永不违反）：
     广告只给予「向前的资源」——天赋点加倍、内帑贴补、额外机会——
     它永不读取、撤销或改写任何已做出的历史决策，也读不到它们。
   正式接入：
     · Tap 小游戏：provider = 'taptap'（运行时由 Tap 注入全局 tap）
     · 浏览器本地：无 tap 时自动回退 demo（5 秒模拟）
   广告位：Tap 小游戏用平台固定激励位（横屏 1054323 / 竖屏 1054324），
   收益按游戏 ID 结算；Dirichlet 自建推广位在小游戏侧无效（报 200001）
   ========================================================= */
/* v208：片花组件未载/调取失败之兜底——明示可刷新或重启再试、赏格不失（修「广告打不开、点了没反应」之诉） */
function _adUnavailable(){ try{ tip('片花之机未备——广告组件未载入。请刷新页面或重启游戏再试，赏格不失。', 4200); }catch(e){} }
window.RYJC_ADS = {
  provider: 'taptap',
  mediaId: '1105498',
  adUnitId: '1054323',   // 横屏默认；竖屏用 1054324
  adUnitIdPort: '1054324',
  _tapAd: null,
  _busy: false,
  _adUnit(){
    try{
      if(typeof document!=='undefined' && document.body && document.body.classList.contains('portrait-mode')) return this.adUnitIdPort;
      if(typeof orientPref==='function' && orientPref()==='portrait') return this.adUnitIdPort;
    }catch(e){}
    return this.adUnitId;
  },

  /* cb(ok, reason)  reason: 'ended' | 'closed' | 'fail' | 'busy' */
  rewarded(slot, cb){
    /* v216：观片前先落盘——广告全屏时 webview 或被系统回收（玩家"看完广告闪退回主界面"之诉），
       纵令整页重载，进度亦止于片花之前，无所失 */
    try{ if(typeof save==='function' && typeof S!=='undefined' && S && !S.dead) save(true); }catch(e){}
    const cb2 = (ok, reason)=>{ try{ cb(ok, reason); }catch(e){}
      // v236 甲5：片花归来——发奖已讫而底下旧窗未重绘者（玩家"看完广告卡在选页、像没效果"之诉），
      // 若弹窗犹存且开窗时登记了重绘函数，即重绘一遍（状态已新，旧数尽去）
      try{ if(ok && typeof window._modalRefresh==='function' && document.querySelector('.modal-mask')) window._modalRefresh(); }catch(e){} };
    if (this.provider === 'taptap') {
      this._taptapRewarded(slot, cb2);
      return;
    }
    RYJC_ADS_DEMO(slot, cb2);
  },

  _taptapRewarded(slot, cb) {
    const api = (typeof tap !== 'undefined' && tap.createRewardedVideoAd) ? tap
      : (typeof wx !== 'undefined' && wx.createRewardedVideoAd) ? wx : null;
    if (!api) {
      console.warn('Tap 广告 SDK 未注入，回退到演示模式');
      RYJC_ADS_DEMO(slot, cb);
      return;
    }
    if (this._busy) {
      cb(false, 'busy');
      return;
    }
    this._busy = true;

    let settled = false;
    let watchdog = null;   // 总超时兜底：SDK 挂起（load/show 永不回调）时自解，莫叫老爷们卡死
    let hangDog = null;    // 加载挂起狗：十五秒内片花未出画面，即走重试/换位链——不干等九十秒
    let ad = null;
    let onClose = null;
    let retried = false;
    let swapped = false;   // 换广告位兜底只用一回
    let shown = false;     // show() 已兑现（片花已在播）
    const t0 = Date.now(); // 墙钟记时：后台冻结 setTimeout 时，回前台据此强解锁
    this._t0 = t0;         // 供 _resumeGuard 判悬置时长
    const startUnit = String(this._adUnit());
    const finish = (ok, reason) => {
      if (settled) return;
      settled = true;
      if (watchdog) { clearTimeout(watchdog); watchdog = null; }
      if (hangDog) { clearTimeout(hangDog); hangDog = null; }
      this._busy = false;
      // 用毕即弃、下次重建——复用旧实例，正是「看好几次只成功一次」的惯犯
      try { if (this._tapAd && this._tapAd.destroy) this._tapAd.destroy(); } catch (e) {}
      this._tapAd = null;
      try { cb(ok, reason); } catch (e) {
        console.warn(e);
        // 回调抛错不可吞链：若正值战报链上（军报弹窗已闭），收束大军、续走全链——勿令出征键永锁
        try { if (window._warChain && typeof warChainRescue === 'function') warChainRescue(); } catch (e2) {}
      }
    };
    const armWatchdog = () => {
      if (watchdog) { clearTimeout(watchdog); watchdog = null; }
      watchdog = setTimeout(() => {
        try { if (ad && onClose) ad.offClose(onClose); } catch (e) {}
        console.warn('激励视频看门狗超时，已重置实例');
        finish(false, 'fail');
      }, 90000);
    };
    // 加载挂起狗：load/show 许诺久悬（无回调、无报错、画面未出）时，廿五秒即按"展示失败"走重试/换位链。
    // 只在片花未出画面前计时——shown 一立即撤，绝不在观片中途误杀（v226：十五秒于弱网太苛，宽至廿五）
    const armHangDog = () => {
      if (hangDog) { clearTimeout(hangDog); hangDog = null; }
      hangDog = setTimeout(() => {
        if (settled || shown) return;
        console.warn('激励视频加载挂起廿五秒，按展示失败处置');
        failShow({ errMsg: 'load/show hang 25s' });
      }, 25000);
    };
    const failShow = err => {
      console.warn('激励视频展示失败', err);
      this._lastErr = err;
      // 首挫不判负：歇一拍重载再播——惟再挫方作罢
      if (!retried && ad) {
        retried = true;
        setTimeout(() => {
          if (settled) return;
          shown = false; armHangDog();
          try { ad.load().then(() => ad.show()).then(() => { shown = true; }).catch(failShow); } catch (e) { failShow(e); }
        }, 1500);
        return;
      }
      // 再挫则换位兜底：竖屏位无填充（200001/无货）时换横屏位，反之亦然——流量在，莫叫无货空跑
      if (!swapped) {
        swapped = true;
        const alt = startUnit === String(this.adUnitIdPort) ? this.adUnitId : this.adUnitIdPort;
        console.warn('激励视频换广告位兜底 →', alt);
        try { if (ad && onClose) ad.offClose(onClose); } catch (e) {}
        try { if (ad && ad.destroy) ad.destroy(); } catch (e) {}
        this._tapAd = null; this._lastUnit = null;
        try {
          ad = api.createRewardedVideoAd({ adUnitId: String(alt) });
          this._tapAd = ad; this._lastUnit = String(alt);
          ad.onError(err2 => { console.warn('激励视频兜底位错误', err2); this._lastErr = err2; failShow(err2); });
          onClose = res => {
            try { ad.offClose(onClose); } catch (e) {}
            finish(!!(res && res.isEnded), (res && res.isEnded) ? 'ended' : 'closed');
          };
          ad.onClose(onClose);
          retried = false;         // 新位另给一回重载额度
          armWatchdog();           // 看门狗重计九十秒——勿在换位的片花中途误杀
          shown = false; armHangDog();
          ad.load().then(() => ad.show()).then(() => { shown = true; }).catch(failShow);
          return;
        } catch (e) { this._lastErr = e; }
      }
      try { if (ad && onClose) ad.offClose(onClose); } catch (e) {}
      /* v226：败因浮面——玩家只见「片花未观毕」，不知为何看不了。留档+明说原因码，报修有据 */
      try {
        const em = (err && (err.errMsg || err.message)) ? String(err.errMsg || err.message) : String(err || '未知');
        window._adFailInfo = { slot: slot, unit: startUnit, err: em.slice(0, 120), at: Date.now() };
        if (typeof tip === 'function') tip('片花调取未成（' + em.slice(0, 40) + '）——或为网络不畅、或为此刻无片可播、或当前系统版本暂不支持（鸿蒙兼容在跟进）。稍后再试；若屡试屡败，截图此句报予作者。', 5600);
      } catch (e) {}
      finish(false, 'fail');
    };

    try {
      const needUnit = startUnit;
      if (this._tapAd && this._lastUnit !== needUnit) {
        try { this._tapAd.destroy(); } catch (e) {}
        this._tapAd = null;
      }
      if (!this._tapAd) {
        this._lastUnit = needUnit;
        this._tapAd = api.createRewardedVideoAd({ adUnitId: needUnit });
        this._tapAd.onError(err => {
          console.warn('激励视频错误', err);
          this._lastErr = err;
          failShow(err);   // 无填充/200001 等：须释 busy，否则此后片花全锁
        });
      }
      ad = this._tapAd;
    } catch (e) {
      console.warn('创建激励视频失败', e);
      this._lastErr = e;
      finish(false, 'fail');
      return;
    }

    onClose = res => {
      ad.offClose(onClose);
      // 仅完整看完才发奖
      finish(!!(res && res.isEnded), (res && res.isEnded) ? 'ended' : 'closed');
    };
    ad.onClose(onClose);

    // 看门狗：广告 SDK 偶发挂死（load/show 无回调、onClose 不来）时自解 busy、弃旧实例。
    // 限时九十秒——须盖过加载与整条片花的时长，断不可在老爷们观片时误杀；亦不可久悬如缢
    armWatchdog();

    // 先 load 再 show，冷启动更稳
    const showNow = () => {
      ad.show().then(() => { shown = true; }).catch(() => {
        ad.load().then(() => ad.show()).then(() => { shown = true; }).catch(failShow);
      });
    };
    shown = false; armHangDog();
    if (typeof ad.load === 'function') {
      ad.load().then(showNow).catch(showNow);
    } else {
      showNow();
    }
  },

  /* 回前台强解锁：片花播放时 webview 退后台，setTimeout 看门狗或被系统冻结；
     若 SDK 此时又不回 onClose（部分机型之疾），busy 将永锁、片花键尽废。
     回前台时若 busy 已悬逾百秒，判为挂死，强制收束——赏格可再取，界面不可死 */
  _resumeGuard(){
    if (this._busy && this._t0 && Date.now() - this._t0 > 100000) {
      console.warn('回前台见片花悬逾百秒，强制解锁');
      this._busy = false;
      try { if (this._tapAd && this._tapAd.destroy) this._tapAd.destroy(); } catch (e) {}
      this._tapAd = null; this._lastUnit = null;
      if (typeof tip === 'function') tip('片花调取已重置——再点一次即可。', 3000);
    }
  }
};

/* 全局监听：回前台/页面重现时过一次强解锁闸 */
try {
  window.addEventListener('pageshow', () => { try { RYJC_ADS._resumeGuard(); } catch (e) {} });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { try { RYJC_ADS._resumeGuard(); } catch (e) {} }
  });
} catch (e) {}

function RYJC_ADS_DEMO(slot, cb) {
  let sec = 5;
  if (window.RYJC_ADS) window.RYJC_ADS._busy = true;
  const ov = document.createElement('div');
  ov.className = 'ad-demo';
  ov.innerHTML = `<div class="ad-demo-box">
    <div style="font-size:13px;color:#8a6a3a">广告位演示 · ${slot}</div>
    <div class="ad-demo-body">「日月将沉」邸报片花<br>阉党已倒，辽事方殷——这一世，你能撑到第几年？</div>
    <div class="ad-demo-count"><span id="adSec">5</span> 秒后可领赏</div>
  </div>`;
  document.body.appendChild(ov);
  const finish = () => { ov.remove();
    if (window.RYJC_ADS) window.RYJC_ADS._busy = false;
    try { cb(true, 'ended'); } catch (e) {
      console.warn(e);
      try { if (window._warChain && typeof warChainRescue === 'function') warChainRescue(); } catch (e2) {}
    } };
  let tm = setInterval(() => {
    sec--;
    const el = document.getElementById('adSec'); if (el) el.textContent = sec;
    if (sec <= 0) {
      clearInterval(tm);
      const c = ov.querySelector('.ad-demo-count');
      if (c) c.innerHTML = '<button class="btn small" id="adDone">领赏</button>';
      const b = document.getElementById('adDone'); if (b) b.onclick = finish;
    }
  }, 1000);
}

/* 把平台错误摊成可检索字符串（勿直接展示给玩家） */
function _adErrBlob(err) {
  if (!err) return '';
  if (typeof err === 'string') return err;
  try {
    const parts = [
      err.errMsg, err.message, err.msg, err.errCode, err.code, err.adnCode,
      err.errString, err.desc
    ];
    if (err.data && typeof err.data === 'object') {
      parts.push(err.data.errMsg, err.data.message, err.data.adnCode, err.data.code);
    }
    parts.push(JSON.stringify(err));
    return parts.filter(v => v != null && v !== '').join(' ');
  } catch (e) {
    return String(err);
  }
}

function _adFailTip(reason, closedMsg) {
  if (reason === 'busy') { tip('片花调取中，请稍候。'); return; }
  if (reason === 'closed') { tip((closedMsg || '片花未观毕，赏赐作废。') + '（若确已看毕而赏未至，系平台回执稍迟——可再点一回，不另扣次数。）'); return; }
  if (reason === 'fail') {
    const err = window.RYJC_ADS && RYJC_ADS._lastErr;
    const blob = _adErrBlob(err);
    if (blob) console.warn('[片花失败·平台原文]', blob, err);
    // 后台未配源 / 无填充 / 内部错误：统一玩家文案，不把 adnCode 甩给玩家
    if (/无子代码位|广告位配置为空|200001|内部错误|no.?fill|无广告|暂无广告/i.test(blob)) {
      tip('片花源此刻无货——稍候片刻再点，赏格不失。', 3600);
      return;
    }
    tip('片花调取未成——多半是网络一噎，稍候再点即可。', 3600);
    return;
  }
  tip(closedMsg);
}

/* 点位1：季末结算 · 内帑贴补 */
/* v236 甲5：片花发奖后，结算窗上已用的片花按钮即时摘除——免「点完没反应、还以为能再点」之疑（玩家在案） */
function _adBtnDone(keyword){
  try{ document.querySelectorAll('.modal-mask button').forEach(b=>{
    if(b.textContent.indexOf(keyword)>=0){ b.disabled = true; b.style.opacity = '0.45'; b.innerHTML = b.innerHTML.replace(/^(观片花|观邸报片花)?\s*·?\s*/, '') + '<span class="hint">已领</span>'; }
  }); }catch(e){}
}
window.watchAdSeason = () => {
  if (!window.RYJC_ADS) { _adUnavailable(); return; }
  if (!S) return;
  const key = S.year * 10 + S.quarter;
  if (S.flags.adSeason === key) { tip('本季已观过片花了。'); return; }
  tip('正在调取邸报片花…');
  RYJC_ADS.rewarded('季末邸报 · 内帑贴补', (ok, reason) => {
    if (!ok) { _adFailTip(reason, '片花未观毕，赏赐作废。'); return; }
    S.flags.adSeason = key;
    S.neichu = (S.neichu || 0) + 8;
    save();
    // 留在结算页：可再观丰岁/加急——勿关窗进链，免吞第二枚片花入口；「知道了」/遮罩仍走 afterSeason
    _adBtnDone('邸报片花');   // v236 甲5
    tip('内帑 +8 万两已入账。还可再观其他片花，或点「知道了」续办朝政。', 4200);
  });
};

/* 点位2：天命重掷 · 免费三掷既尽，观片花再得三掷 */
window.watchAdReroll3 = () => {
  if (window._swapTalent) { tip('钦定之签【'+window._swapTalent.name+'】尚未安置——先点三签之一换入，或点「撤销改签」。', 3600); return; }
  if (!window.RYJC_ADS) { _adUnavailable(); return; }
  tip('正在调取片花…');
  RYJC_ADS.rewarded('天命掷签 · 再得三掷', (ok, reason) => {
    if (!ok) { _adFailTip(reason, '片花未观毕，天命不改。'); return; }
    window._rr = (window._rr || 0) + 3;
    if (typeof showTalentRoll === 'function') showTalentRoll(true);
    tip('片花既观，天公作美——再赐三掷。', 3200);
  });
};
/* 旧函数留作兼容 */
window.watchAdReroll = window.watchAdReroll3;

/* 点位2b：必出上签——重掷三签，只出天、地两级 */
window.watchAdRerollGood = () => {
  if (window._swapTalent) { tip('钦定之签【'+window._swapTalent.name+'】尚未安置——先点三签之一换入，或点「撤销改签」。', 3600); return; }
  if (!window.RYJC_ADS) { _adUnavailable(); return; }
  tip('正在调取片花…');
  RYJC_ADS.rewarded('天命掷签 · 必出上签', (ok, reason) => {
    if (!ok) { _adFailTip(reason, '片花未观毕，天命不改。'); return; }
    window._talents = rollTalentGood();
    renderTalent();
    tip('上签既出——天、地两级，陛下自取。', 3200);
  });
};

/* 点位2c：定向改一签——遍览天命谱，择一签入彀 */
window.watchAdPickTalent = () => {
  if (!window.RYJC_ADS) { _adUnavailable(); return; }
  tip('正在调取片花…');
  RYJC_ADS.rewarded('天命掷签 · 定向改签', (ok, reason) => {
    if (!ok) { _adFailTip(reason, '片花未观毕，天命不改。'); return; }
    adPickTalentShop();
  });
};

/* 点位3：崇祯驾崩 · 南明继统 */
window.watchAdRevive = () => {
  if (!window.RYJC_ADS) { _adUnavailable(); return; }
  if (S && S.flags.adReviveUsed) { tip('气数已尽，南明不启。'); return; }
  tip('正在调取片花…');
  RYJC_ADS.rewarded('崇祯驾崩 · 南明继统', (ok, reason) => {
    if (!ok) { _adFailTip(reason, '片花未观毕，南明不启。'); return; }
    if (S) S.flags.adReviveUsed = true;
    closeModal();
    if (typeof enterNanming === 'function') {
      enterNanming('片花助缘，南明启幕', 0, 0);
    }
  });
};

/* 点位4：皇商捐输 · 救急钱粮（每年一回，库粮窘迫时方现于顶栏） */
window.watchAdBailout = () => {
  if (!window.RYJC_ADS) { _adUnavailable(); return; }
  if (!S) return;
  const _harsh = (S.diff === 'hard' || S.diff === 'iron');   // v186：困难/铁案捐输可见而减半——富商闭户，所捐有限（保住广告触达）
  // v206：难档放宽为每半年一回（上下半年各一），常档仍每年一回
  if (_harsh) {
    const halfKey = S.year * 2 + (S.quarter >= 3 ? 1 : 0);
    if (S.flags.adBailoutHalf === halfKey) { tip('这半年皇商已捐输过一回——再捐，怕要生怨了。'); return; }
  } else if (S.flags.adBailoutYear === S.year) { tip('今岁皇商已捐输过一回——再捐，怕要生怨了。'); return; }
  tip('正在调取片花…');
  RYJC_ADS.rewarded('皇商捐输 · 救急钱粮', (ok, reason) => {
    if (!ok) { _adFailTip(reason, '片花未观毕，捐输作罢。'); return; }
    if (_harsh) S.flags.adBailoutHalf = S.year * 2 + (S.quarter >= 3 ? 1 : 0);
    else S.flags.adBailoutYear = S.year;
    if (typeof window._markIronAd === 'function') window._markIronAd();   // 铁案捐输，史笔有憾
    const amt = _harsh ? 40 : 80;
    S.treasury += amt; S.grain = (S.grain || 0) + amt;
    S.log.push('皇商捐输，太仓得银' + (_harsh ? '四十' : '八十') + '万');
    save();
    tip(_harsh
      ? '此世天命酷烈，富商各自闭户自保——几经磋磨，仅捐得太仓 +40 万两、漕粮 +40 万石。乱世之中，聊胜于无。'
      : '晋徽皇商联名捐输：太仓 +80 万两、漕粮 +80 万石。商人图的是皇店匾额，陛下图的是救急。', 4200);
    showMain();
  });
};

/* 点位4b：军需急征 · 漕粮济军（每年一回，军粮窘迫时现于顶栏——v184 新增：雪中送炭型，各难度皆可用） */
window.watchAdJunxu = () => {
  if (!window.RYJC_ADS) { _adUnavailable(); return; }
  if (!S) return;
  if (S.flags.adJunxuYear === S.year) { tip('今岁军需已急征过一回——民力不堪再扰。'); return; }
  tip('正在调取片花…');
  RYJC_ADS.rewarded('军需急征 · 漕粮济军', (ok, reason) => {
    if (!ok) { _adFailTip(reason, '片花未观毕，急征作罢。'); return; }
    S.flags.adJunxuYear = S.year;
    S.grain = (S.grain || 0) + 50;
    S.army = Math.min(100, (S.army || 50) + 2);
    S.log.push('军需急征，漕粮五十万石济军');
    tip('急征漕粮五十万石星夜赴军——辕门舂谷之声彻夜，士卒始得饱食。军粮 +50 万石、军心 +2。', 4200);
    save();
    showMain();
  });
};

/* 点位5：远人朝贡 · 片花加倍笑纳（罕见，至少隔八季） */
window.watchAdTribute = () => {
  if (!window.RYJC_ADS) { _adUnavailable(); return; }
  if (!S) return;
  const t = window._tribute || { n: '远邦' };
  tip('正在调取片花…');
  RYJC_ADS.rewarded('万国来朝 · 加倍笑纳', (ok, reason) => {
    if (!ok) {   // 片花未成，仍按常例回赐，不使远人空手
      _adFailTip(reason, '片花未观毕——仍按常例回赐。');
      S.treasury += 15; S.foreign = Math.min(100, (S.foreign || 30) + 2);
      S.log.push(t.n + '入贡，照例回赐');
      clamp(); save(); showMain();
      window._seasonChain = false; try{ checkStory(); }catch(e){}
      return;
    }
    S.treasury += 30; S.foreign = Math.min(100, (S.foreign || 30) + 5); S.fanbu = Math.min(100, (S.fanbu || 45) + 3);
    S.log.push(t.n + '入贡，加倍回赐，远人悦服');
    tip(t.n + '使臣得加倍回赐，惊喜叩首：「归语国人——天朝之富与仁，海浪可证！」太仓 +30、外夷 +5、藩部 +3。', 4600);
    clamp(); save(); showMain();
    window._seasonChain = false; try{ checkStory(); }catch(e){}
  });
};

/* 点位6：奏凯 · 普天同庆（征服完成时；next 可接善后圣裁） */
window.watchAdConquest = (t, next) => {
  const done = next || (() => { warReturn(true); showMain(); checkStory(); });
  if (!window.RYJC_ADS) { _adUnavailable(); done(); return; }
  if (!S) { done(); return; }
  tip('正在调取片花…');
  RYJC_ADS.rewarded('奏凯 · 普天同庆', (ok, reason) => {
    if (ok) {
      S.authority = Math.min(100, (S.authority === undefined ? 65 : S.authority) + 5);
      S.people = Math.min(100, S.people + 5);
      S.xungui = Math.min(100, (S.xungui || 50) + 3);
      S.foreign = Math.min(100, (S.foreign || 30) + 3);
      S.log.push((t ? t.name : '') + '奏凯，大赦天下，普天同庆');
      tip('诏赦天下，咸与维新——都中爆竹声彻夜不绝，四夷使节罗拜丹墀。皇威 +5、民心 +5、勋贵 +3、外夷 +3。', 4600);
    } else {
      _adFailTip(reason, '片花未观毕——庆典照旧，只是俭了些。');
    }
    done();
  });
};

/* 点位7：先帝托梦 · 天赋点+1（天赋树页，每日三回；v210 减半——托梦之赏从前太滥，玩家点数用不完） */
window.watchAdTalent = () => {
  if (!window.RYJC_ADS) { _adUnavailable(); return; }
  let rec = {}; try { rec = JSON.parse(localStorage.getItem('ryjc_adtalent')) || {}; } catch (e) {}
  const today = new Date().toISOString().slice(0, 10);
  if (rec.day === today && (rec.n || 0) >= 3) { tip('先帝梦中亦乏了——一日三回，明日再请。'); return; }
  tip('正在调取片花…');
  RYJC_ADS.rewarded('先帝托梦 · 天赋点', (ok, reason) => {
    if (!ok) { _adFailTip(reason, '片花未观毕，梦境无痕。'); return; }
    const m = loadMeta(); m.points += 1; saveMeta(m);
    try { localStorage.setItem('ryjc_adtalent', JSON.stringify({ day: today, n: (rec.day === today ? (rec.n || 0) : 0) + 1 })); } catch (e) {}
    tip('夜梦成祖皇帝抚陛下之背曰：「吾家子孙，当如是。」醒来枕上余温犹在——天赋点 +1。', 4600);
    showTree();
  });
};

/* 点位8：殿试 · 重核朱卷（本科限一回：未点者才具重新磨勘） */
window.watchAdKeju = (step) => {
  const D = window._dianshi;
  if (!window.RYJC_ADS) { _adUnavailable(); return; }
  if (!D) return;
  if (D.reranked) { tip('本科朱卷已重核过一回了。'); return; }
  tip('正在调取片花…');
  RYJC_ADS.rewarded('殿试 · 重核朱卷', (ok, reason) => {
    if (!ok) { _adFailTip(reason, '片花未观毕，朱卷照旧。'); return; }
    D.reranked = true;
    const remain = D.cands.filter(c => D.picked.indexOf(c.id) < 0);
    const abs = remain.map(c => c.baseAb);
    for (let i = abs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const tmp = abs[i]; abs[i] = abs[j]; abs[j] = tmp; }
    remain.forEach((c, i) => { c.baseAb = abs[i]; c.ability = abs[i]; });
    tip('礼部重核朱卷，磨勘涂抹之处一一复勘——座次重排，陛下再看。', 3600);
    dianshiStep(step);
  });
};


/* 点位10：败军之际 · 收拢残兵（补回三成战损，主帅得免于难） */
window.watchAdBattleSave = (after) => {
  const done = after || (() => {});
  if (!window.RYJC_ADS) { _adUnavailable(); done(false); return; }
  if (!S || !S.expedition) { done(false); return; }
  tip('正在调取片花…');
  RYJC_ADS.rewarded('败军之际 · 收拢残兵', (ok, reason) => {
    const ex = S.expedition;
    if (!ok) { _adFailTip(reason, '片花未观毕，残兵难集。'); done(false); return; }
    if (!ex) { done(false); return; }
    const back = +((ex.men0 - ex.men) * 0.3).toFixed(1);
    if (back > 0) ex.men = +(ex.men + back).toFixed(1);
    ex.saved = true;
    save();
    tip('败军渐集——' + back + ' 万残卒闻号角而复归行伍，军势稍振。', 3600);
    done(true);
  });
};

/* 点位11：军前献纳 · 缴获翻倍（战胜后清点战利品） */
window.watchAdLoot = (loot, after) => {
  const done = after || (() => {});
  if (!window.RYJC_ADS) { _adUnavailable(); done(false); return; }
  if (!S) { done(false); return; }
  tip('正在调取片花…');
  RYJC_ADS.rewarded('军前献纳 · 缴获翻倍', (ok, reason) => {
    if (!ok) { _adFailTip(reason, '片花未观毕，缴获按常例入库。'); done(false); return; }
    S.treasury += loot;
    S.log.push('缴获加倍入库 +' + loot + ' 万');
    tip('片花之间，军前缴获尽数清点入库——太仓 +' + loot + ' 万两。', 3600);
    save();
    done(true);
  });
};

/* 点位12：加急塘报 · 观片花（邸报预警升级为先机：敌情更实） */
window.watchAdExpress = () => {
  if (!window.RYJC_ADS) { _adUnavailable(); return; }
  if (!S) return;
  const fromReport = !!window._expressFromReport;
  window._expressFromReport = 0;
  const key = (S.year||1627)*10+(S.quarter||1);
  if (S.flags.expressAdAt === key) { tip('本季加急塘报已观过了。'); return; }
  tip('正在调取片花…');
  RYJC_ADS.rewarded('加急塘报 · 先机', (ok, reason) => {
    if (!ok) { _adFailTip(reason, '片花未观毕，塘报仍按常程。'); return; }
    S.enemyRate = Math.max(0.05, S.enemyRate - 0.03);
    S.intel = Math.min(100, (S.intel === undefined ? 15 : S.intel) + 2);
    S.flags.expressK = 1;   // 下季掠边得备
    S.flags.expressAdAt = key;   // 塘报片花每季一回，防刷屏
    S.log.push('加急塘报，边事得备');
    save();
    if (fromReport) {
      // 季末结算页：留窗可再观邸报/丰岁，与另两枚片花一致
      _adBtnDone('加急塘报');   // v236 甲5
      tip('加急塘报星夜入京——入塞之意 -3%、厂卫耳目 +2。还可再观其他片花，或点「知道了」续办朝政。', 4200);
    } else {
      tip('加急塘报星夜入京——边镇得备，敌情尽知：入塞之意 -3%、厂卫耳目 +2。', 4200);
      showMain();
    }
  });
};

/* 点位9：军械局 · 开炉赶造（每季一回） */
window.watchAdForge = () => {
  if (!window.RYJC_ADS) { _adUnavailable(); return; }
  if (!S) return;
  const key = S.year * 10 + S.quarter;
  if (S.flags.adForgeQ === key) { tip('本季炉已赶造过——工匠也要吃饭。'); return; }
  tip('正在调取片花…');
  RYJC_ADS.rewarded('军械局 · 开炉赶造', (ok, reason) => {
    if (!ok) { _adFailTip(reason, '片花未观毕，炉火熄了。'); return; }
    S.flags.adForgeQ = key;
    if (typeof armsInit === 'function') armsInit();
    S.arms.jia = Math.min(80, +(S.arms.jia + 2).toFixed(1));
    S.arms.huo = +(S.arms.huo + 0.8).toFixed(1);
    S.log.push('军械局开炉赶造');
    save();
    tip('兵仗局昼夜开炉，炉火映天——甲仗 +2 万套、火器 +0.8 万入库。', 3600);
    if (typeof showArsenal === 'function') showArsenal();
  });
};

/* 点位13：季末彩蛋 · 丰岁润色（每季一回，结算页——每季必经之地，曝光最稳） */
window.watchAdHarvest = () => {
  if (!window.RYJC_ADS) { _adUnavailable(); return; }
  if (!S) return;
  const key = S.year * 10 + S.quarter;
  if (S.flags.adHarvest === key) { tip('本季润色已领——一季一回，莫要贪多。'); return; }
  tip('正在调取片花…');
  RYJC_ADS.rewarded('季末彩蛋 · 丰岁润色', (ok, reason) => {
    if (!ok) { _adFailTip(reason, '片花未观毕，润色作罢。'); return; }
    S.flags.adHarvest = key;
    const gain = 10 + Math.floor(Math.random() * 21);   // 10~30 万两，带点手气
    S.treasury += gain;
    S.log.push('丰岁润色，太仓 +' + gain + ' 万');
    save();
    // 留在结算页：与邸报片花可同季连观；链路由「知道了」/遮罩续走，勿在此关窗吞入口
    _adBtnDone('丰岁润色');   // v236 甲5
    tip('仓场侍郎盘库报喜：太仓 +' + gain + ' 万两。还可再观其他片花，或点「知道了」续办朝政。', 4200);
  });
};

/* 点位14：每日文王课 —— 标题页日课：免费一占（签文+局中微益），观片花再占一签（益倍；不在局中则折天赋点）
   v188b 签到三件套：标题页免费签也给天赋点+1（片花签+2）· 连签递进（3/5/7天有赏）· 集齐十二卦入史馆 */
const WENKE_SIGNS = [
  { g:'上上', n:'乾为天',   t:'六龙御天，刚健中正——宜大兴作，宜决大疑。' },
  { g:'上上', n:'地山谦',   t:'谦尊而光，卑不可逾——宜恤下，宜纳谏。' },
  { g:'上吉', n:'水火既济', t:'刚柔正而位当——事已成，守成为要。' },
  { g:'上吉', n:'风雷益',   t:'损上益下，民说无疆——宜开仓赈民。' },
  { g:'上吉', n:'泽地萃',   t:'萃者聚也，顺以说——宜会群臣，宜简师徒。' },
  { g:'中平', n:'雷水解',   t:'险以动，动而免乎险——宜赦过宥罪。' },
  { g:'中平', n:'山风蛊',   t:'蛊者事也——整饬吏治，正在此时。' },
  { g:'中平', n:'火地晋',   t:'明出地上，柔进而上行——宜进贤，宜赏功。' },
  { g:'中平', n:'水天需',   t:'需者待也——云上于天，且蓄且待，勿急进。' },
  { g:'中下', n:'泽水困',   t:'困者穷也——致命遂志，守志不移。' },
  { g:'中下', n:'火山旅',   t:'旅者客也——宜慎出入，勿轻启边衅。' },
  { g:'下下', n:'天地否',   t:'否者塞也——俭德避难，宜蛰伏养晦。' },
];
function _wenkeToday(){ return new Date().toISOString().slice(0,10); }
function _wenkeYesterday(){ const d=new Date(Date.now()-864e5); return d.toISOString().slice(0,10); }
function _wenkeRec(){
  let rec = {}; try{ rec = JSON.parse(localStorage.getItem('ryjc_wenwang')) || {}; }catch(e){}
  const today = _wenkeToday();
  if(rec.day !== today) rec = { day: today, free: 0, ad: 0, streak: rec.streak||0, lastDay: rec.lastDay||'', seen: rec.seen||{}, sgPend: rec.sgPend||0 };
  if(!rec.seen) rec.seen = {};
  return rec;
}
function _wenkeSaveRec(r){ try{ localStorage.setItem('ryjc_wenwang', JSON.stringify(r)); }catch(e){} }

window.showWenKe = () => {
  const rec = _wenkeRec();
  const seenN = Object.keys(rec.seen||{}).length;
  modal(`<h2>文王课 · 每日一占</h2>
    <p class="pp-desc">司礼监设签筒于此——每日免费一占，卜今日之宜忌；观片花可再占一签。签不虚发，各有小验。</p>
    <div class="report" style="font-size:12.5px">连签 <b>${rec.streak||0}</b> 天（3天·5天·7天各有赏，断签则重计） · 集卦 <b>${seenN}</b>/12（集齐十二卦，天赋点+5，局中另藏史馆）</div>
    ${rec.free
      ? `<div class="report">今日免费一签已占过${window._wenkeLast ? '：' + window._wenkeLast : ''}——明日再来。</div>`
      : `<button class="choice-btn" onclick="drawWenKe()">净手 · 占今日一签<span class="hint">免费 · 每日一回</span></button>`}
    ${rec.ad
      ? `<div class="report">片花之签今日已占——一日一回，明日再请。</div>`
      : `<button class="choice-btn" onclick="watchAdWenKe()">观片花 · 再占一签<span class="hint">签益倍于首占</span></button>`}
    <button class="choice-btn" onclick="closeModal()">收签筒<span class="hint">明日再来</span></button>`, 'mg-dark');
};

window.drawWenKe = (isAd) => {
  const rec = _wenkeRec();
  if (isAd) { if (rec.ad) { tip('今日片花之签已占。'); return; } }
  else      { if (rec.free) { tip('今日免费一签已占。'); return; } }
  const sign = WENKE_SIGNS[Math.floor(Math.random() * WENKE_SIGNS.length)];
  // v182d：文王课只在标题页开——身在标题页即"不在局中"，纵有旧局在内存亦折天赋点（玩家看片得国库钱之弊）
  const _onTitle = !!(document.body && document.body.classList && document.body.classList.contains('on-title'));
  const inGame = !!(typeof S !== 'undefined' && S && !S.dead) && !_onTitle;
  let rw = '';
  if (inGame) {
    const pool = isAd
      ? [['neichu', 6, '内帑 +6 万'], ['treasury', 12, '太仓 +12 万'], ['energy', 18, '精力 +18'], ['people', 2, '民心 +2'], ['gentry', 2, '士绅 +2'], ['intel', 3, '厂卫耳目 +3']]
      : [['neichu', 2, '内帑 +2 万'], ['treasury', 5, '太仓 +5 万'], ['energy', 8, '精力 +8'], ['people', 1, '民心 +1'], ['intel', 2, '厂卫耳目 +2']];
    const [k, v, txt] = pool[Math.floor(Math.random() * pool.length)];
    S[k] = (S[k] || 0) + v;
    clamp();
    rw = txt;
    if (S.log) S.log.push('文王课占得' + sign.n + '：' + txt);
    save();
  } else {
    /* 标题页：免费签也给天赋点+1；片花签+2（老板 09-14 定：看广告要有得） */
    const m = loadMeta(); m.points = (m.points || 0) + (isAd ? 2 : 1); saveMeta(m);
    rw = '天赋点 +' + (isAd ? 2 : 1) + '（不在局中，签益折为先帝庇佑）';
  }
  /* 连签递进：免费/片花任一即算当日已签；3天/5天/7天有赏，满7天后循环，断签重计 */
  const today = _wenkeToday();
  if (rec.lastDay !== today) {
    rec.streak = (rec.lastDay === _wenkeYesterday()) ? (rec.streak || 0) + 1 : 1;
    rec.lastDay = today;
  }
  let streakRw = '';
  const _meta2 = loadMeta();
  if (rec.streak === 3) { _meta2.points = (_meta2.points || 0) + 1; streakRw = '连签三日 · 天赋点 +1'; }
  else if (rec.streak === 5) {
    if (inGame) { S.neichu = (S.neichu || 0) + 5; clamp(); save(); streakRw = '连签五日 · 内帑 +5 万'; }
    else { _meta2.points = (_meta2.points || 0) + 1; streakRw = '连签五日 · 天赋点 +1'; }
  }
  else if (rec.streak >= 7) {
    _meta2.points = (_meta2.points || 0) + 2;
    streakRw = '连签七日 · 天赋点 +2' + (inGame ? ' · 祥瑞：本季精力 +10' : '');
    if (inGame) { S.energy = Math.min(100, (S.energy || 0) + 10); clamp(); save(); }
    rec.streak = 0;   // 七日一周天，翌日起循环
  }
  if (streakRw) saveMeta(_meta2);
  /* 集签：集满十二卦 → 天赋点+5；局中另藏史馆《文王演易》；集齐后重计可再集 */
  rec.seen[sign.n] = 1;
  let collectRw = '';
  if (Object.keys(rec.seen).length >= WENKE_SIGNS.length) {
    const m3 = loadMeta(); m3.points = (m3.points || 0) + 5; saveMeta(m3);
    collectRw = '集齐十二卦 · 天赋点 +5';
    if (inGame && typeof sgUnlock === 'function') { try{ sgUnlock('sg_wenke'); collectRw += ' · 史馆新藏《文王演易》'; }catch(e){} }
    rec.seen = {};
  }
  if (isAd) rec.ad = 1; else rec.free = 1;
  _wenkeSaveRec(rec);
  window._wenkeLast = '【' + sign.g + ' · ' + sign.n + '】';
  modal(`<h2>文王课 · ${isAd ? '再占' : '今日一占'}</h2>
    <div class="report" style="text-align:center;line-height:2">
      <div style="font-size:19px;color:#7a3a1a"><b>【${sign.g} · ${sign.n}】</b></div>
      <div>${sign.t}</div>
      <div style="color:#8a5a1a;margin-top:6px">签验：${rw}</div>
      ${streakRw ? `<div style="color:#a03a2a">【连签之赏】${streakRw}</div>` : ''}
      ${collectRw ? `<div style="color:#a03a2a">【集卦之赏】${collectRw}</div>` : ''}
      <div style="font-size:12px;color:#8a6a3a;margin-top:4px">连签 ${rec.streak} 天 · 集卦 ${Object.keys(rec.seen).length}/12</div>
    </div>
    <button class="choice-btn" onclick="closeModal()">叩谢<span class="hint">收签入怀</span></button>`, 'mg-dark');
};

window._adFailTip = _adFailTip;

window.watchAdWenKe = () => {
  if (_wenkeRec().ad) { tip('今日片花之签已占——明日再请。'); return; }   // 先卡次数再放片花，莫叫老爷们白看
  if (!window.RYJC_ADS) { tip('片花之机未备——这一签，算朝廷送陛下的。', 3200); drawWenKe(true); return; }
  tip('正在调取片花…');
  RYJC_ADS.rewarded('文王课 · 再占一签', (ok, reason) => {
    if (!ok) { _adFailTip(reason, '片花未观毕，签筒不响。'); return; }
    drawWenKe(true);
  });
};


/* —— v206 新增点位 —— */
/* 铁案史笔：铁案之世本不许悔棋——凡用新开放之片花点位，史笔有憾，结算失铁案加成 */
window._markIronAd = ()=>{ try{ if(S && S.diff==='iron'){ S.flags = S.flags||{}; S.flags.ironAdUsed = 1; } }catch(e){} };

/* 点位C1：哗变加饷 · 片花济军（难档兵变事件弹出时可用，每变一回） */
window.watchAdMutiny = (armyName)=>{
  if(!window.RYJC_ADS || !S) return;
  const key = S.year*10+S.quarter;
  if(S.flags._mutinyAdQ===key){ tip('此番哗变已发过一回赏——营中当知足。'); return; }
  tip('正在调取片花…');
  RYJC_ADS.rewarded('哗变加饷 · 内帑济军', (ok, reason)=>{
    if(!ok){ _adFailTip(reason, '片花未观毕，赏银未发。'); return; }
    S.flags._mutinyAdQ = key;
    window._markIronAd();
    S.neichu = (S.neichu||0) + 20;
    const m = ((S.forces&&S.forces.ming)||[]).find(x=>x.name===armyName);
    if(m){ m.supply = Math.min(100,(m.supply||0)+25); m.morale = Math.min(100,(m.morale||45)+15); }
    S.flags._payMiss = 0;
    S.army = Math.min(100,(S.army===undefined?60:S.army)+2);
    S.log.push('内帑发赏二十万，'+armyName+'鼓噪立弭');
    save();
    tip('内帑 +20 万两立赏诸军——'+armyName+'士卒欢呼拜阙，鼓噪立弭（补给+25、士气+15）。', 4200);
    // v232：观毕回主界面时即时刷新，免得兵变弹窗残影滞留（玩家在案）
    if(typeof showMain==='function') showMain();
  });
};

/* 点位C2：诏抚弹压 · 片花遣使（动乱≥50之省可用，每省每两年一回） */
window.watchAdSuppress = (name)=>{
  if(!window.RYJC_ADS || !S) return;
  const dd = S.provinces && S.provinces[name]; if(!dd) return;
  const last = S.flags['_adSupY_'+name]||-9;
  if(S.year - last < 2){ tip(name+' 诏抚使前番才去——抚民之使，不可岁出。'); return; }
  tip('正在调取片花…');
  RYJC_ADS.rewarded('诏抚弹压 · 持节安民', (ok, reason)=>{
    if(!ok){ _adFailTip(reason, '片花未观毕，诏使未行。'); return; }
    S.flags['_adSupY_'+name] = S.year;
    window._markIronAd();
    dd.unrest = Math.max(0,(dd.unrest||30)-30);
    dd.morale = Math.min(100,(dd.morale||50)+5);
    S.log.push('遣诏抚使持节赴'+name+'，宣谕安民，动乱大减');
    clamp(); save();
    tip('诏抚使持节入'+name+'，开仓宣谕、收葬暴骨——动乱 −30、民心 +5。'+name+' 士民箪食以迎。', 4200);
    if(typeof selectProvince==='function') selectProvince(name);
  });
};
