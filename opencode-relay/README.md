# OpenCode 会话接力

当前主方案借鉴桌面 dispatch：使用本机真实 CLI，通过 `--session` 继续原会话。没有改动 dispatch 源码或默认模型配置。

已验证：OpenCode 1.18.32 的原运行环境中，两次真实模型调用返回同一会话 ID，分别输出 DISPATCH_RELAY_ONE_OK 和 DISPATCH_RELAY_TWO_OK。记录见 dispatch-check-result.json。最终工具又在同一会话中成功发送第三步，收到 DISPATCH_RELAY_THREE_OK，并核对重跑不会重复投递。另在用户新建的“接力测试”会话验证后台投递：约八秒内确认新消息 ID，随后得到“后台接力已收到”的回复。六项自动化测试通过。CLI 能列出用户指定的现有会话。

用户指定的接力对象为“多边形边界偏移高精度重绘”，ID：`ses_f2d2635d1ffeurO8x0WiJu4AFT`。指令：停下后继续按照“日月将沉”技术路线逐步复刻。

用户后续确定地图规则：每个不同色块都是独立国家；所有相邻国家的陆上边界均为红色国界线，海岸线不画国界。V4 分类修正与 V5 烘入指令已于 2026-09-25 发送到同一会话，用户消息 ID：`msg_0d48c2df7001RuvJuvWIKjADwC`，并从会话导出结果核对送达。

已在当前 Codex 对话创建每两分钟跟进的自动任务“OpenCode 日月将沉复刻接力”（ID：opencode）。最后检查时目标会话仍在处理地图分割 V2，未向其插入新指令。等待它正常结束后，由跟进任务检查结果并继续。模型报错、权限或必须由用户决定的问题需要报告。

## 使用

在本目录运行：

```powershell
node cli.mjs list
node cli.mjs inspect ses_f2d2635d1ffeurO8x0WiJu4AFT
node continue-target.mjs <已检查的最后一条assistant消息ID>
```

inspect 只读。continue-target 固定绑定上述会话，保留原会话的模型和 agent，只有已检查的最终回复仍为当前最新消息时才继续。检查结果后再调用；不能将 ready 理解为任务质量已经达标。

通用接力可编写 JSON 计划，含 sessionID、directory、afterMessageID、prompt、expiresAt；执行 `node cli.mjs check PLAN.json` 只检查，`node cli.mjs advance PLAN.json` 实际下发。

## 防重复与边界

- 每会话文件锁防止两个本地接力进程同时发送；发送意图落盘后才调用 CLI。
- 每条接力指令带唯一标识。后台启动 CLI 后，先从会话导出结果核对消息 ID，确认出现才报告 `sent`；长任务继续在后台运行。请求结果不确定时不自动重发。
- 遇到新用户输入、未完成消息、工具执行中、模型错误或非正常最终回复时不继续。
- 文件锁若因强制退出残留，需要先核对相关进程再人工清理，不能直接忽略。
- CLI 导出不提供桌面后台实时状态和完整权限队列，仍存在最后检查与发送之间的并发窗口。不要同时在该会话手工发送新任务；需要手工操作时先暂停接力。
- 收到回复不等于通过验收；持续跟进由当前 Codex 对话检查阶段结果，再决定是否发送下一步。
- 定时跟进需要计算机、Codex 及相关环境可用。关闭后不会持续执行。

## 文件

cli.mjs / continue-target.mjs 是当前主路径；cli.test.mjs 验证未完成状态、过期结果和防重发。

relay.mjs / pilot.mjs / smoke.mjs 是早期 HTTP 接入验证。测试后台已停止，不需要在桌面版添加服务器。隔离环境中的免费模型返回过 HTTP 403，但 dispatch 原环境已实际跑通；不能将隔离结果视为原环境不可用。

.runtime 与 .smoke 为本机运行数据，已加入本目录 .gitignore。不要公开其中的连接信息、会话数据或日志。
