/* qx · 启动修正 · scripts/15-startup-ready.js
 * 职责：只有两件事 —— ① 告诉 14-bootstrap.js「原依赖解析阶段已走完」；
 *        ② 触发**同一条** boot()（不是第二套启动路径）。
 * 引用位置：入口 index.html 的 body 末尾，在全部既有脚本之后 ——
 *   14 个本地模块 → qx-navkeys.js → qx-ui.js → v5 tier-sync/msg-entry →
 *   v6 preview-v6/v6-plaque/v6-delib-bind → 六条地图层 → qx-ocean-ochre.js → 本文件。
 * 不新增状态机、不引事件总线、不重写任何渲染函数：
 * 「boot 必须同时等 mask 成功 ∧ 依赖解析走完 ∧ QXUI.boot ∧ QXMAP.init」这四条件
 * 全部由 14-bootstrap.js 判定，本文件只是把第 ② 条这个事实告诉它。
 */
"use strict";
markScriptParseDone();
boot();
