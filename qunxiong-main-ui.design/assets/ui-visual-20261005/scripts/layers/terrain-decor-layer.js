/* 山组装饰层 —— 独立模块，只读 layers/terrain-decor.js 的 QXTERRAIN_DECOR。
 *
 * 层级：底图 → **山组** → 海浪 → 归属色 → 郡界/郡名 → 朱砂国界 → 文字
 *   放在海浪之上、归属色之下：山只该出现在陆地，浪只该出现在海里，互不干扰；
 *   放在归属色之下，纸面透气，不会被色块压死。
 *
 * 素材处理：Codex 给的是「山体奶白填充」的原图，直接贴会盖出一块白饼
 * （实测可见像素 44% 比纸更亮）。generator/build_terrain_decor.py 已**只抽墨线**：
 * alpha 由暗度反推，亮部转透明，所以这层只有墨，不会盖地形/郡界。
 *
 * 不铺满、不按国家随机贴画：落位由生成器按「已有山势处 + 避让文字/郡名/郡界」决定。
 */
(function () {
  function append(svg, H, W) {
    var D = window.QXTERRAIN_DECOR;
    if (!D || !D.groups || !D.groups.length) return 0;
    var g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("class", "terrain-decor");
    var n = 0;
    D.groups.forEach(function (t) {
      var im = document.createElementNS("http://www.w3.org/2000/svg", "image");
      im.setAttribute("x", t.x);
      im.setAttribute("y", t.y);
      im.setAttribute("width", t.w);
      im.setAttribute("height", t.h);
      im.setAttribute("href", t.src);
      im.setAttribute("opacity", String(t.op == null ? 0.9 : t.op));
      /* multiply：墨只压暗、不可能产生比纸更亮的像素，纸面保持透气 */
      im.setAttribute("style", "mix-blend-mode:multiply");
      g.appendChild(im);
      n++;
    });
    svg.appendChild(g);
    return n;
  }

  window.QXDECOR = {
    append: append,
    stats: function () {
      var D = window.QXTERRAIN_DECOR;
      if (!D || !D.groups) return null;
      var by = {};
      D.groups.forEach(function (t) { by[t.rid] = (by[t.rid] || 0) + 1; });
      return { total: D.groups.length, byRid: by,
               boxes: D.groups.map(function (t) { return [t.rid, t.x, t.y, t.w, t.h]; }) };
    }
  };
})();