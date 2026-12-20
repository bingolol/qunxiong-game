/* ══════════════════════════════════════════════════════════════════════
   msg-entry.js — V4 窄屏「消息」入口修复（独立模块，不改生产）
   ─────────────────────────────────────────────────────────────────────
   【回归是什么】
   生产窄屏入口 `#btn-msgs`（game-shell.html:1144-1157）这样取数据：
       const el = document.getElementById("body"+Ch);            // bodyCourt / bodyBorder / bodyPalace
       const inner = el && el.innerHTML ? el.innerHTML : '<div class="msg-item">暂无消息</div>';
   它读的是**三个源容器的 innerHTML**。而消息分级层（tier-sync.js）按设计把消息节点
   搬进了 `#v3-tiers` 的三个分层容器，源容器因此恒为空 →
       窄屏右栏收起时点底栏「✉ 消息」，三个分区**全部显示「暂无消息」**，
       真实消息失去入口。这是 V4 引入的回归，不是生产本身的问题。

   【本模块怎么修（预览层，不动生产）】
   · 读取接口来自 tier-sync 的 `groupedLive()`：按 `data-v4ch` 分组返回**当前活节点**，
     渠道归属与「朝廷动向 / 边报军情 / 宫中与内情」三分类完全沿用生产定义
     （`.msg-box[data-channel]` = court/border/palace）。
   · **不搬动任何节点**：用 `outerHTML` 取序列化 markup 填进模态，与生产读
     `innerHTML` 得到的结果逐字一致，也不产生事件处理丢失的问题
     （`.msg-item` 由 pushMsg 生成，仅含 `<span class="tag">` / 文本 / `<span class="time">`，无交互元素）。
   · 用**捕获阶段**监听 document，在 `#btn-msgs` 自身监听器之前拦下并
     `stopPropagation + preventDefault`，让那段读空源容器的生产处理器**不执行**
     （否则它会先把「暂无消息」写进模态）。生产文件零改动。
   · 模态结构与副作用与生产完全一致：`#mTitle` / `#mSub` / `#mBody` / `#modal.on`，
     同样清掉底栏 `.on`、同样调用 `collapseLeft()`；关闭仍走生产的 `closePanel()`
     （`#mClose`、点击蒙层、Esc 三条路径都继续有效），关闭后回到地图。
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  /* 渠道 → 分区标题：与生产 `section(ch,title)` 的三个标题逐字一致 */
  var SECTIONS = [
    { key: "court", title: "朝廷动向" },
    { key: "border", title: "边报军情" },
    { key: "palace", title: "宫中与内情" }
  ];

  function $(s) { return document.querySelector(s); }

  /**
   * @param {object} opt
   *   grouped() → { court:[Node], border:[Node], palace:[Node] }（tier-sync 提供）
   */
  function create(opt) {
    var btn = document.getElementById("btn-msgs");
    var api = { installed: !!btn, intercepted: 0, renders: 0, lastCount: 0, lastByChannel: null };

    if (!btn) {
      console.warn("[v4] 未找到 #btn-msgs，窄屏消息入口未接管");
      return api;
    }

    function render(reason) {
      var grouped = opt.grouped();
      var byChannel = {}, html = "", total = 0;

      SECTIONS.forEach(function (sec) {
        var nodes = grouped[sec.key] || [];
        byChannel[sec.key] = nodes.length;
        total += nodes.length;
        /* 三个分区都有消息时绝不能出现「暂无消息」；该占位只在真的为空时出现，
           与生产的 `el.innerHTML ? ... : '暂无消息'` 语义一致。 */
        var inner = nodes.length
          ? nodes.map(function (n) { return n.outerHTML; }).join("")
          : '<div class="msg-item">暂无消息</div>';
        html += '<div class="sec">' + sec.title + '<span class="sec-line"></span></div>' + inner;
      });

      $("#mTitle").textContent = "消息";
      $("#mSub").textContent = "MESSAGES · 朝廷 / 边报 / 宫中";
      $("#mBody").innerHTML = html;
      $("#modal").classList.add("on");
      document.querySelectorAll("#navItems .nav-item").forEach(function (x) { x.classList.remove("on"); });
      if (window.collapseLeft) collapseLeft();

      api.renders++; api.lastCount = total; api.lastByChannel = byChannel;
      return { reason: reason, total: total, byChannel: byChannel };
    }

    /* 捕获阶段：早于 #btn-msgs 自身监听器；拦下生产那段读空源容器的实现 */
    document.addEventListener("click", function (e) {
      var hit = e.target && e.target.closest ? e.target.closest("#btn-msgs") : null;
      if (!hit) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      api.intercepted++;
      render("btn-msgs");
    }, true);

    api.render = render;
    return api;
  }

  window.V4MsgEntry = { create: create, SECTIONS: SECTIONS };
})();
