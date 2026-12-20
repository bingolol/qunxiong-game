/* ============================================================
 * 日月将沉 · TapTap 成就埋点（静默容错：无 SDK 环境一律跳过）
 * 暴露：RYJC_ACH.track(id) 解锁普通成就；RYJC_ACH.step(key, n) 分步进度
 * ============================================================ */
(function () {
  const LS_KEY = 'ryjc_ach';
  let mgr = null;
  let state = { done: {}, prog: {} };
  try { const s = JSON.parse(localStorage.getItem(LS_KEY)); if (s && typeof s === 'object') state = { done: s.done || {}, prog: s.prog || {} }; } catch (e) {}
  function persist() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {} }

  function manager() {
    if (mgr) return mgr;
    try {
      if (typeof tap !== 'undefined' && tap.createAchievementManager) {
        mgr = tap.createAchievementManager({ toastEnable: true });
        if (mgr && mgr.registerListener) {
          mgr.registerListener({
            onAchievementSuccess: function () {},
            onAchievementFailure: function () {}
          });
        }
      }
    } catch (e) { mgr = null; }
    return mgr;
  }

  // 分步成就阈值（与后台配置一致）
  const STEP_MAX = { ach_vassal3: 3, ach_zhixia3: 3, ach_jinyi: 5 };

  function pushProgress(id, n) {
    const m = manager(); if (!m) return;
    // 依次尝试可能存在的进度接口；皆无则到阈值一次性解锁
    const fns = ['updateAchievement', 'setAchievementProgress', 'incrementAchievement', 'updateAchievementProgress'];
    for (let i = 0; i < fns.length; i++) {
      const fn = fns[i];
      if (typeof m[fn] === 'function') {
        try { m[fn]({ achievementId: id, progress: n, steps: n, numSteps: n }); return; } catch (e) {}
      }
    }
    if (n >= (STEP_MAX[id] || 1)) unlock(id);
  }

  function unlock(id) {
    if (state.done[id]) return;
    state.done[id] = true; persist();
    const m = manager(); if (!m || !m.unlockAchievement) return;
    try { m.unlockAchievement({ achievementId: id }); } catch (e) {}
    checkPerfect();
  }

  const ALL = ['ach_start', 'ach_first_win', 'ach_liaodong', 'ach_mie_jin', 'ach_japan', 'ach_mongol',
    'ach_vassal3', 'ach_zhixia3', 'ach_keju', 'ach_treasury', 'ach_jinyi', 'ach_heir', 'ach_1644', 'ach_ending',
    'nm_start', 'nm_m1', 'nm_m2', 'nm_m3', 'nm_dzx', 'nm_beifa1', 'nm_lianlu', 'nm_10y', 'nm_jiangyin_fall'];   // v207⑤ 南明九成就入全勤之列
  function checkPerfect() {
    if (state.done['ach_perfect']) return;
    if (ALL.every(function (k) { return state.done[k]; })) {
      state.done['ach_perfect'] = true; persist();
      const m = manager();
      if (m && m.unlockAchievement) { try { m.unlockAchievement({ achievementId: 'ach_perfect' }); } catch (e) {} }
    }
  }

  window.RYJC_ACH = {
    track: unlock,
    step: function (key, n) {
      const id = key;
      if (state.done[id]) return;
      state.prog[id] = n; persist();
      if (n >= (STEP_MAX[id] || 1)) { unlock(id); return; }
      pushProgress(id, n);
    },
    add: function (key) {  // 跨局累计 +1
      const id = key;
      if (state.done[id]) return;
      const n = (state.prog[id] || 0) + 1;
      state.prog[id] = n; persist();
      if (n >= (STEP_MAX[id] || 1)) { unlock(id); return; }
      pushProgress(id, n);
    }
  };
})();
