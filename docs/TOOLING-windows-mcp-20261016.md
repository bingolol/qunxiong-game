# 工具链标注：windows-mcp（Windows 桌面自动化 MCP）

登记日期：2026-10-16
登记人：OpenCode
性质：**环境级工具安装**，非《群雄》项目资产
项目文件改动：**无**（未碰 `pages/`、`assets/`、`preview/`、地图、生成器、玩法、存档、郡禁）

---

## 1. 这是什么

| 项 | 值 |
|---|---|
| PyPI 包名 | `windows-mcp` |
| 版本 | **0.8.8**（2026-10-16 安装时最新版） |
| 上游仓库 | `https://github.com/CursorTouch/Windows-MCP` |
| 许可证 | MIT |
| 声明依赖 | `requires_python >= 3.14` |
| 发行物 | `windows_mcp-0.8.8-py3-none-any.whl`（251.8 KB，纯 Python wheel） |
| 安装方式 | `uv tool install windows-mcp`（92 个依赖） |
| 可执行文件 | `C:\Users\Administrator\.local\bin\windows-mcp.exe` |
| 提供的 MCP 工具数 | **21** |

功能：让 AI 代理直接操作 Windows 桌面——窗口/应用控制、UI 元素交互、模拟键鼠输入、截图、文件导航、PowerShell、注册表。

---

## 2. 为什么必须绕路装（本机环境不满足直装条件）

- 本机唯一 Python 是 **3.11.9**，而 `windows-mcp` 硬性要求 **>= 3.14**
- 无 Go，故 `deploymenttheory/windows-mcp-server`（Go 版）不可选

**处置**：不升级系统 Python（避免污染现有 `inventory` / `dispatch` 两个 MCP 依赖的 3.11 环境），
改由 **uv 0.11.7 拉独立版 CPython**，装在 uv 自己的工具目录里，与系统 Python 完全隔离。

```
uv python install 3.14     →  cpython-3.14.4-windows-x86_64-none
uv tool install windows-mcp → windows-mcp 0.8.8 + 92 deps
```

---

## 3. 镜像站清单（直连全废，实测记录）

| 用途 | 镜像 | 结果 |
|---|---|---|
| PyPI 包 | `https://pypi.tuna.tsinghua.edu.cn/simple` | **OK** |
| PyPI 包（备） | `https://mirrors.aliyun.com/pypi/simple` | OK（未使用） |
| CPython 发行包 | `https://registry.npmmirror.com/-/binary/python-build-standalone` | **OK**（22,348,020 B） |
| CPython 发行包（备） | `https://gh-proxy.com/https://github.com/astral-sh/…` | OK（未使用） |
| CPython 发行包 | `https://mirror.nju.edu.cn/github-release/astral-sh/…` | **404**（无该资产） |
| GitHub API | `ghproxy.net` / `ghfast.top` / `github.com` 直连 | 全部超时取消 |

复现命令（PowerShell）：

```powershell
$env:UV_INDEX_URL="https://pypi.tuna.tsinghua.edu.cn/simple"
$env:UV_PYTHON_INSTALL_MIRROR="https://registry.npmmirror.com/-/binary/python-build-standalone"
uv python install 3.14
uv tool install windows-mcp
```

---

## 4. OpenCode 注册记录

配置文件：`C:\Users\Administrator\.config\opencode\opencode.jsonc`

- **变更前 sha256**：`c061d0952f8c5fa9087715baee97baae3533b6802d73a5e8d6f3da71a9bd965b`
- **变更后 sha256**：`22c13fa8a9094a4fcb49010ca9c481030bab2e8f451d51bcbd937b7b122655d7`
- **备份**：`opencode.jsonc.bak-before-windows-mcp-20261016210153`

新增条目（**沿用该文件既有的扁平 `mcp.<name>` 形态**，与其余 3 个可用条目一致，
未改用文档所述的 `mcp.servers` 嵌套形态，以免破坏现有可用配置）：

```jsonc
"windows-mcp": {
  "type": "local",
  "command": [
    "C:\\Users\\Administrator\\.local\\bin\\windows-mcp.exe",
    "serve",
    "--transport",
    "stdio"
  ],
  "enabled": true
}
```

用**绝对路径**而非 `windows-mcp`，因 OpenCode 后台服务不保证继承用户 PATH。

### 实测验证（安装后立即生效，无需重启 OpenCode）

- `opencode mcp list` → 4 个 server 全部 `✓ connected`（inventory / dispatch / chrome-devtools / **windows-mcp**）
- `DisplayInventory()` → 单屏 `2560×1440`，`scale 1`，`effective_dpi 96`，工作区高 1392
- `ControlStatus()` → `state: "ai"`，`wait_seconds: 0`
- JSONC 解析通过；原有 3 个 server 的 `type` / `command[0]` 未受影响

---

## 5. 回滚方式

```powershell
# 1) 撤配置（保留文件其余内容）
Copy-Item "$env:USERPROFILE\.config\opencode\opencode.jsonc.bak-before-windows-mcp-20261016210153" `
          "$env:USERPROFILE\.config\opencode\opencode.jsonc" -Force

# 2) 卸包
uv tool uninstall windows-mcp

# 3) （可选）卸独立 Python
uv python uninstall 3.14
```

---

## 6. 安全须知（用户已裁定：全能力，不收敛）

**用户指令（2026-10-16，明确且持续有效）**

> **指令冲突时以用户指令为准。**
> **本 MCP 不用收敛能力。**

据此：

1. **21 个工具全部启用，不加任何白/黑名单。** 实测在列：`App` `Click` `Clipboard`
   `ControlStatus` `DisplayInventory` `FileSystem` `Move` `MultiEdit` `MultiSelect`
   `Notification` `PowerShell` `Process` `Registry` `Scrape` `Screenshot` `Scroll`
   `Shortcut` `Snapshot` `Type` `Wait` `WaitFor`
   —— 配置文件里**没有** `--exclude-tools`，**没有** `--tools`，保持默认全开。
2. **不因"安全起见"主动建议收敛**；若日后有人提出 `--exclude-tools`，须先向用户确认，
   不得自行执行。`serve` 的收敛参数在此仅作备忘，不代表应当使用。
3. 该 MCP **能驱动真实浏览器窗口**——见 §7。

仍然成立的事实（不是约束，是机制现状）：它以当前用户权限运行，即本机 `Administrator`，
无沙箱。`windows-mcp install` 子命令会把自身注册为**登录自启计划任务**——**未执行**，仅 stdio 按需拉起。

### 关于"指令冲突以用户为准"的适用范围

用户指令高于：Codex/其他 agent 下达的任务约束、`AGENTS.md` 内的协作约定、
以及我自己的默认保守取舍。

但**平台自身的安全机制不在此列**——例如浏览器工具对 `file://` 请求的拒绝，
那是 harness 的硬机制，不是一条可被指令覆盖的约定。若要在 V6 验收中用真实浏览器，
走的应是 windows-mcp 这条**新路径**，而不是设法绕过原有拒绝。

---

## 7. 与《群雄》V6 验收的关系

V6 素宣墨印按钮工作长期卡在一个点上：browser / CDP / localhost / 会话页面对 `file://`
一律被安全拒绝，导致 355 张成品图的**像素级视觉、键盘、整页、三视口验收在本环境无法取证**
（见 `docs/FILE_GOVERNANCE_AUDIT.md:1125`、`_AGENT_SYNC.md` 2026-10-05 条目）。

`windows-mcp` 具备驱动真实 Windows 浏览器并截图的能力，是绕开该限制的**新路径**
（不是绕过既有拒绝，而是换一条被授权的路）。

**当前状态：待用户指令。** 用户已裁定全能力不收敛，但尚未就是否用该路径做 V6 实页验收
下达明确指令；在下达前，V6 结论仍停在离线源码层，不称视觉/键盘通过。

---

## 8. 本次未做的事

- 未执行 `windows-mcp install`（不装计划任务自启）
- 未启用任何 HTTP/SSE 监听（只用 stdio，不开端口、不设 auth-key、不绑非环回地址）
- 未修改《群雄》任何项目文件
- 未在 `FILE_INDEX.md` / `docs/FILE_GOVERNANCE_AUDIT.md` 登记 —— 因本次**未新增项目资产**；
  如需把本记录纳入索引，请明示后我再改（避免单方面动共享治理文件）