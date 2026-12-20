# 《群雄》玩法 Demo · 验收运行报告

- 运行编号：20260926-200237
- 时间：2026-09-26T12:02:37.186Z → 2026-09-26T12:02:39.797Z（3s）
- 被测页面：C:\Users\Administrator\Desktop\qunxiong\qunxiong-main-ui.design\pages\game-shell.html
- 浏览器：msedge.exe · headless=true
- 隔离存档目录：C:\Users\Administrator\AppData\Local\Temp\opencode\qx-qa-demo-acceptance-profile
- Node v24.14.1 · win32 10.0.26200

## 汇总

| 状态 | 数量 |
| --- | --- |
| 通过 | 1 |
| 失败 | 0 |
| 等待实现 | 0 |
| 待白盒/人工 | 0 |
| 跳过 | 0 |
| **合计** | **1** |

## 明细

| # | 用例 | 分组 | 状态 | 说明 |
| --- | --- | --- | --- | --- |
| 1 | boot-load · file:// 加载就绪 · 本地资源无缺失 · 无脚本异常 | 加载 | **通过** | 导航 10 项；本地资源失败 0；外部资源失败 0（CDN，离线环境仅记录）；控制台错误 0；控制台消息共 1 条 |

## 诊断

- 页面脚本异常：无
- 本地资源失败：0 项
- 外部资源失败（CDN/离线，仅记录）：0 项
- 控制台错误：0 条

## 证据

- 无

## 无法用黑盒证明、需代码审查的性质

见同目录 `WHITEBOX_REVIEW.md`。本报告不把未覆盖的性质记为已验证。
