# `_AGENT_SYNC.md` 损坏段抢救档

> 生成：2026-10-17 · opencode · `AGENT_SYNC_REPAIR_20261017`
> 源文件：``_AGENT_SYNC.md``（886,331 B，sha256 ``843D57632F398ADEF6D79DC2492F3D496DE97E98E6616FCCBEBE4A1C35FB147A``）
> 完整备份：``preview/agent-sync-repair-20261017/_AGENT_SYNC.md.before``（sha256 与源逐字节相同）

## 为什么需要这份档

原文件有 **21 行**含 U+FFFD（替换字符）。U+FFFD 代表**字节信息已丢失**，不是显示问题 ——
原文的中文已被错误编码链路吃掉，**不可逆、不可恢复**（无法通过重新解码还原）。

- **5 行轻度**：每行只丢 2–3 个汉字，其余句子完整 → 仅删替换字符，行保留
- **16 行重度**：整行乱码，**但内含可读的 sha256 / 字节数 / 路径 / 测试数等验证证据** → 整行删除，但先把可读 ASCII 抢救到本档

损坏会话标识：`UI_OCEAN_RESTORE_PATH_NORMALIZATION_20261003`

---

## A. 重度损坏 · 原文

@@HEAVY@@

---

## B. 轻度损坏 · 原文与改后对照

@@LIGHT@@

---

## C. 抢救出的关键结论（从可读片段还原，**非原文照抄**）

会话 `UI_OCEAN_RESTORE_PATH_NORMALIZATION_20261003` 的可辨认事实：

- 范围：`preview/ui-map-ochre-bold-20261003/ocean-two-file-restore-normalized-path-20261003/**`，仅两文件 `index.html` 与 `qx-ocean-ochre.js`
- 该批次文件指纹（自 L6615 抢救，sha256 完整可读）：

| 文件 | bytes | sha256 |
|---|---:|---|
| `RESTORE.ps1` | 43430 | `bbce8270d9e0e05eb43f1c427c6fa22735c33ea9fbcc658b208c9f97a1f23521` |
| `MANIFEST.json` | 20489 | `7830f4ebf53c07cd9edc69ce8629f3c2fd53f9cef9202214f43a242374132f6c` |
| `README.md` | 4167 | `33337fe65684a3bf213db3cfd35c21e0f27632f6d5686ef0c256cd6517aef989` |
| `qa/run-qa.mjs` | 29077 | `04146777c320f2af0bb7bfe7460aa2713c3ba9ca1e13037fafe87e6e451f4989` |
| `REPORT.md` | 12410 | `133a498c5329baec7da876dc1e1227e2c2b8d9a1eb2fb026ab223fb8a2caa9aa` |
| `backup/index.html` | 100146 | `dd38af36…`（前缀可读，后缀被损坏吞掉） |
| `backup/qx-ocean-ochre.js` | 8020 | `cd4cf508…`（同上） |

- QA：`node qa/run-qa.mjs` → **164 项通过 / 0 失败 / exit 0**，Node 24（L6616）
- 作用域校验：`$ExpectedPkgDirName` / `$ExpectedPreviewDirName` / `IsStrictlyUnder` / `Lexical(Lexical(x))==Lexical(x)` 等自研断言（L6606–6611）
- 沙箱矩阵 **11 项全通过**（L6610，含 `BACKUP_PATH_NOT_BOUND` / `NOOP-ALREADY-RESTORED=2` / `REPARSE_IN_CHAIN` 等反例）
- 只读 dry-run：`targets=2 backups=2 outputs=7 would-RESTORE=2 NOOP=0`，`read_only 21`，`exit 0`（L6609）

> 以上为**从 ASCII 片段推断**，原中文表述已不可恢复。引用这些数值前请回查
> `preview/ui-map-ochre-bold-20261003/ocean-two-file-restore-normalized-path-20261003/REPORT.md` 原文。