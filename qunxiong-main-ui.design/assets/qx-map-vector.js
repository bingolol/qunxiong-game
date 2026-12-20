/* Scalable map presentation. World ownership and label placement remain in QXMAP. */
(function () {
  'use strict';
  var V = window.QXMAP_VECTOR_DATA;
  if (!V || !window.QXMAP_DATA) return;
  var NS = 'http://www.w3.org/2000/svg';
  function image(body) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      '<svg xmlns="' + NS + '" width="1536" height="1024" viewBox="0 0 1536 1024">' + body + '</svg>');
  }
  function path(d, color, alpha) {
    return '<path fill-rule="evenodd" fill="' + color + '" fill-opacity="' + (alpha == null ? 1 : alpha) + '" d="' + d + '"/>';
  }
  window.QXMAP_DATA.terrain = V.terrain;
  window.QXMAP_VECTOR = {
    image: image,
    render: function (colors, borders, glyphs) {
      var parts = [], id = 0;
      for (var rid = 1; rid <= 32; rid++) {
        var c = colors[rid];
        if (c) parts.push(path(V.regions[rid], 'rgb(' + c.slice(0, 3).join(',') + ')', c[3] / 255));
      }
      parts.push('<path fill="none" stroke="rgb(216,64,47)" stroke-opacity=".95" stroke-width="2.2" stroke-linecap="round" d="' + borders + '"/>');
      glyphs.forEach(function (g) {
        var it = g.item, bands = V.glyphs[it.ax + ',' + it.ay];
        if (!bands) throw new Error('Missing vector glyph: ' + it.text);
        var k = g.scale, w = Math.max(1, Math.round(it.aw * g.fw * k)), h = Math.max(1, Math.round(it.ah * g.fh * k));
        var x = Math.round(g.cx - w / 2), y = Math.round(g.cy - h / 2);
        var clip = 'g' + (++id);
        parts.push('<defs><clipPath id="' + clip + '"><rect width="' + (it.aw * g.fw) + '" height="' + (it.ah * g.fh) + '"/></clipPath></defs>');
        parts.push('<g transform="translate(' + x + ',' + y + ') scale(' + (w / (it.aw * g.fw)) + ',' + (h / (it.ah * g.fh)) + ')"><g clip-path="url(#' + clip + ')">');
        bands.forEach(function (band) { parts.push(path(band[1], g.color, band[0])); });
        parts.push('</g></g>');
      });
      return image(parts.join(''));
    }
  };
  function update(node) {
    if (!node || node.tagName.toLowerCase() !== 'image') return;
    var href = node.getAttribute('href'), replacement = V.images[href];
    if (node.id === 'qxOcean') replacement = image(path(V.sea, '#f6e5c7'));
    if (node.id === 'qxWashB2' && window.QXWASH && window.QXUI && window.QXUI.state) {
      var b = window.QXWASH.B, parts = [];
      for (var rid = 1; rid <= 32; rid++) {
        var col = b.wash[rid];
        if (col && window.QX.ownerOf(window.QXUI.state, rid)) parts.push(path(V.regions[rid], 'rgb(' + col.join(',') + ')', b.tint_alpha / 255));
      }
      replacement = image(parts.join(''));
    }
    if (replacement && replacement !== href) node.setAttribute('href', replacement);
  }
  function boot() {
    var map = document.getElementById('map');
    if (!map) return;
    var observer = new MutationObserver(function (changes) {
      changes.forEach(function (change) {
        if (change.type === 'attributes') update(change.target);
        else Array.prototype.forEach.call(change.addedNodes, function (node) {
          if (node.nodeType !== 1) return;
          update(node); node.querySelectorAll('image').forEach(update);
        });
      });
    });
    observer.observe(map, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });
    map.querySelectorAll('image').forEach(update);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
