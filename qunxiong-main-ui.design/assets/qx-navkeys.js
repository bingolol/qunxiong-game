/* qx-navkeys.js · 候选修正版（CANDIDATE，未接入正式页面）
 * ---------------------------------------------------------------------------
 * MAP_NAV_CANDIDATE_RESTORE_RECONCILE_20260930 修正。
 *
 * 纯键盘模块：
 *   · 不绑定 wheel
 *   · 不绑定 mousedown / mousemove / mouseup / 任何 pointer 拖动
 *   · 不持有 zm / zx / zy 或任何视口状态
 *   · 不自带钳制、不自带 minZoom
 *
 * 状态唯一拥有者是 game-shell.html 内联块里既有的控制器；本模块只通过
 * window.__qxNav 的 readState / viewportPx / setScale / pan / reset / commit 说话。
 *
 * ── 单位约定（这是上一版的真实 bug，务必看这里）─────────────────────────
 * 内联控制器用的是 CSS transform： translate(zx,zy) scale(zm)，transform-origin 0 0。
 *   · zx / zy 的单位是 **CSS px**（1 单位 = 屏幕 1 px）。
 *   · 可见地图宽度（地图单位）= frameW / zm。
 *   · zx 增加 d(CSS px) 时，视图在**地图坐标**里移动 d / zm。
 *   => 占「当前可见范围」的比例 = (d/zm) / (frameW/zm) = **d / frameW**，与 zoom 无关。
 *
 * 上一版错在：viewportPx() 返回 frameW/zm（地图单位），却把这个值直接当 CSS px 喂给 pan()，
 * 于是 3× 时一步只移动可见宽度的 3.33%（42.3/1268）而不是 10%。
 * 现在 viewportPx() 明确区分 frame（CSS px）与 map（地图单位），**方向键用 frame**。
 *
 * 缩放沿用**正式既有的连续模型**（wheel 的 ×1.18 / ×0.85，钳在 [minZoom(), 4]），
 * 不引入预览的阶梯档位数组。
 *
 * 焦点语义：#map 由内联块加 tabindex/role/aria-label；焦点环用**浏览器原生** focus outline，
 * **不加任何 CSS**。
 */
(function () {
  "use strict";

  var api = null;
  var svg = null;

  /* 与正式 wheel 完全一致的连续缩放因子 */
  var ZOOM_UP = 1.18, ZOOM_DOWN = 0.85, ZOOM_MAX = 4;
  /* 方向键平移：当前可见范围的 10%。单位必须是 CSS px（即 frame 尺寸） */
  var PAN_FRACTION = 0.10;

  function isMapFocused() {
    var a = document.activeElement;
    return !!(a && a.id === "map");
  }

  function onKey(e) {
    if (!api || !svg) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (!isMapFocused()) return;
    if (typeof api.readState !== "function") return;

    var k = e.key;
    var st = api.readState();

    if (k === "ArrowLeft" || k === "ArrowRight" || k === "ArrowUp" || k === "ArrowDown") {
      var vp = api.viewportPx();
      /* vp.frameW / vp.frameH 是 CSS px，正是 pan() 消费的单位 */
      var stepX = vp.frameW * PAN_FRACTION;
      var stepY = vp.frameH * PAN_FRACTION;
      /* clampPan 只允许 zx/zy <= 0，所以「向右看 / 向下看」= 让 zx/zy 变小 */
      var dx = 0, dy = 0;
      if (k === "ArrowLeft") dx = stepX;
      else if (k === "ArrowRight") dx = -stepX;
      else if (k === "ArrowUp") dy = stepY;
      else if (k === "ArrowDown") dy = -stepY;
      api.pan(dx, dy);
    } else if (k === "+" || k === "=") {
      api.setScale(Math.min(ZOOM_MAX, st.zm * ZOOM_UP));
    } else if (k === "-" || k === "_") {
      api.setScale(Math.max(st.minZoom, st.zm * ZOOM_DOWN));
    } else if (k === "Home") {
      api.reset();
    } else {
      return;                     /* 未处理的键：不 preventDefault */
    }

    api.commit();
    if (window.__qxNavDiag) {
      var d = window.__qxNavDiag;
      d.keys = (d.keys || 0) + 1;
      d.lastKey = k;
      d.last = api.readState();
    }
    e.preventDefault();
  }

  function boot() {
    svg = document.getElementById("map");
    api = window.__qxNav || null;
    if (!svg || !api || typeof api.readState !== "function") {
      if (window.__qxNavDiag) window.__qxNavDiag.bootError = "adapter or #map not found";
      return false;
    }
    if (!api.__keysBound) {
      api.__keysBound = true;
      /* 本模块**唯一**的监听注册：document keydown。 */
      document.addEventListener("keydown", onKey);
      if (window.__qxNavDiag) {
        window.__qxNavDiag.addEventListenerCalls = ["document:keydown"];
      }
    }
    if (window.__qxNavDiag) {
      window.__qxNavDiag.keysBound = true;
      window.__qxNavDiag.wheelBound = false;
      window.__qxNavDiag.pointerBound = false;
    }
    return true;
  }

  window.__qxNavKeys = { boot: boot, PAN_FRACTION: PAN_FRACTION,
                         ZOOM_UP: ZOOM_UP, ZOOM_DOWN: ZOOM_DOWN, ZOOM_MAX: ZOOM_MAX };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();