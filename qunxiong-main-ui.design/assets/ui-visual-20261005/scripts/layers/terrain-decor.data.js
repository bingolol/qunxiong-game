// 独立 data adapter（MAP_MOUNTAIN_SHIFT_PREVIEW_INTEGRATE_20261001 · 预览内永久落实）
// 生成源 layers/terrain-decor.js **逐字节原样**，不手改、不重生成。
//   · 复制 QXTERRAIN_DECOR 对象
//   · 仅把 src 改指本目录 PNG 副本
//   · 仅覆盖 part-a 的 x：336 -> 348（最小平移；原 x336 与正式 INK 文字 bbox
//     x336..343 / y462..468 相交 31px = 24px INK 原色 rgb(29,28,26) + 7px 抗锯齿边缘）
//     y/w/h/op/rid/part 一律沿用原值；part-b 完全原样。
window.QXTERRAIN_DECOR = {"note": "无字山脉素材，**只抽墨线**（山体奶白填充已转透明），避免盖住地形/郡界", "groups": [{"rid": 21, "part": "a", "x": 348, "y": 440, "w": 170, "h": 74, "src": "../assets/ui-visual-20261005/bitmaps/ui-map-combined-20261002/assets-terrain/mountain-ink-a.png"}, {"rid": 21, "part": "b", "x": 2, "y": 400, "w": 170, "h": 79, "src": "../assets/ui-visual-20261005/bitmaps/ui-map-combined-20261002/assets-terrain/mountain-ink-b.png"}]};
window.__TERRAIN_ADAPTER = {
  copiedFrom: 'layers/terrain-decor.js', sourceBytesUnchanged: true,
  groups: window.QXTERRAIN_DECOR.groups.length, srcRewritten: true,
  shifted: { part: 'a', from: 336, to: 348, axis: 'x-only' },
  layerOrder: 'g after #dominionTint, before #hitHighlight'
};
