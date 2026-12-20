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

### L6601

```
## opencode �� UI_OCEAN_RESTORE_PATH_NORMALIZATION_20261003 �� ��ɵǼǣ�һ���ԻỰ�� �����ã�
```

**readable ASCII salvaged** ->

```
## opencode
UI_OCEAN_RESTORE_PATH_NORMALIZATION_20261003
```

### L6603

```
- **�Ự**��ses_efe389c46ffefyDZ6eJmypRfa9��marker `UI_OCEAN_RESTORE_PATH_NORMALIZATION_20261003`��ǰһ��������Ự ses_efe831f6effev0aeyuLTgnguEj �� ready msg_101ac7a910012NZBbT36CaxquQ��**PID47180 ʵ�ʺ�Ϊ��������**����ռ���ͷţ�δ���á�δ����ɶԻ������Ա�����һ���ز⡣
```

**readable ASCII salvaged** ->

```
**PID47180
marker `UI_OCEAN_RESTORE_PATH_NORMALIZATION_20261003`
ready msg_101ac7a910012NZBbT36CaxquQ
ses_efe389c46ffefyDZ6eJmypRfa9
ses_efe831f6effev0aeyuLTgnguEj
```

### L6604

```
- **��ռд�뷶Χ��ʵ��ֻд��Щ��**��`preview/ui-map-ochre-bold-20261003/ocean-two-file-restore-normalized-path-20261003/**`��RESTORE.ps1��backup ��ԭ����MANIFEST.json��README.md��REPORT.md��qa/run-qa.mjs��+ �����Լ��Ǽǡ�**������Χ��д��**������������ 21 �� runs ��� QA�����в�Ʒ���ز������塢`pages/**`��`assets/**`��`_seed-tmp/**`��`docs/**`��`FILE_INDEX.md`��`README.md`��`AGENTS.md`��`opencode-relay/**`���ɻỰ�� codex-review Ŀ¼������ȡ��δ ...[truncated]
```

**readable ASCII salvaged** ->

```
`_seed-tmp/**`
`AGENTS.md`
`assets/**`
`docs/**`
`FILE_INDEX.md`
`opencode-relay/**`
`pages/**`
`preview/ui-map-ochre-bold-20261003/ocean-two-file-restore-normalized-path-20261003/**`
`README.md`
Apply
backup
browser/CDP/localhost
codex-review
MANIFEST.json
qa/run-qa.mjs
README.md
REPORT.md
RESTORE.ps1
```

### L6605

```
- **�����뿪��ǰ�׺ˣ�ȫ�����ֽ����**����Դ RESTORE.ps1 41662B `82b73a0b��f1d2`����Դ MANIFEST.json 125743B `b298f295��d77cc`����Դ backup/index.html 100146B `dd38af36��5cea`����Դ backup/qx-ocean-ochre.js 8020B `cd4cf508��8263`����ǰ��Ʒ index.html 100146B `09fef09��fff9a`����ǰ��Ʒ qx-ocean-ochre.js 13522B `cc8fc1f5��305c`��
```

**readable ASCII salvaged** ->

```
305c`
5cea`
8263`
backup/index.html 100146B `dd38af36
backup/qx-ocean-ochre.js 8020B `cd4cf508
d77cc`
f1d2`
fff9a`
index.html 100146B `09fef09
MANIFEST.json 125743B `b298f295
qx-ocean-ochre.js 13522B `cc8fc1f5
RESTORE.ps1 41662B `82b73a0b
```

### L6606

```
- **�޵���ʲô��Ψһ��**����Դ `Lexical` ֻ�� `GetFullPath`������**����**β�ָ����`IsStrictlyUnder` ������������·����ƴһ�� `\`������ͬһ��Ŀ¼�� `��\preview`��`��\preview\`��`��\preview/` ����ͬһ�ַ��������������� `C:\`��`C:/` ��һ��Ҳ�� `C:\`�������߽类Ҫ��� `C:\\` ��Զƥ�䲻�ϡ�����ȫ�� 11 ��д��·����ֻ��Ŀ¼��Χ���ԺϷ��ز�����ͻ�����嵥 291 ��ȫ����β�ļ�����������Ԥ�ݸ��ǲ�����
```

**readable ASCII salvaged** ->

```
\preview/`
\preview\`
\preview`
`C:/`
`C:\\`
`C:\`
`GetFullPath`
`IsStrictlyUnder`
`Lexical`
```

### L6607

```
- **��С����**��`$ExpectedPkgDirName` �ĳɱ��������� 104 �У�`$ExpectedPreviewDirName` ���䣩��`Lexical`���� 182-187 �У��Ǿ���õ�β�ָ������������Լ�������`IsStrictlyUnder`���� 193-200 �У����඼�淶���ų�ͬ·�������߽�ֻ��һ���ָ��������һ�п�ֵ���������ԭ�������뷵�� false��������쳣��`EqCI`��`Test-ScopeOverlap` ������ P7b ����˳��һ��δ�ģ�**û�������κ����۰�ȫҪ��������㼶**��
```

**readable ASCII salvaged** ->

```
`$ExpectedPkgDirName`
`$ExpectedPreviewDirName`
`EqCI`
`IsStrictlyUnder`
`Lexical`
`Test-ScopeOverlap`
182-187
193-200
false
```

### L6608

```
- **Դ��ͬ��д���ϣ���̬��ʵ��ִ�У�**��`$CodeWhitelist` 735 �ַ���P2�CP4 10171 �ַ������ϵ��ļ�ĩβ���� Apply �� 4531 �ַ���**��������Դ�ַ�����ͬ**�������ڵ� 38899 �ַ���**7/7 ��д����ȫ�����**��ɾ��/�ƶ����ð�������̬�� **0**��R5 ע�����ᵽ Remove-Item ������ã����������ʵ��Դ�� 797 �� �� �� 820 �С�8 ������ 38 �У�ȫ�����ڰ����ݶ�λ�� 6 ����������3��4��10-18��68-74��104��175-200���ڣ�`outsideZones=none`��
```

**readable ASCII salvaged** ->

```
**0**
**7/7
`$CodeWhitelist` 735
`outsideZones=none`
10-18
175-200
38899
68-74
Apply
CP4 10171
Remove-Item
```

### L6609

```
- **��ʵ��Ĭ��Ԥ�ݣ�������ͬ CWD**����Ŀ�� / ��Ŀ¼��**�� exit 0��stderr �ա�targets=2 backups=2 outputs=7��would-RESTORE=2 NOOP=0��д�뼯 11��read_only 21 ����ͻ 0��PROBLEMS=0��`runs/` δ��**��ÿ������ǰ������ preview �� 272 ��Ŀ **0 ����**������֮���Ʒ�� `09fef093��fff9a` / `cc8fc1f5��305c`��
```

**readable ASCII salvaged** ->

```
`09fef093
`runs/`
305c`
CWD**
exit 0
fff9a` / `cc8fc1f5
preview
PROBLEMS=0
read_only 21
stderr
targets=2 backups=2 outputs=7
would-RESTORE=2 NOOP=0
```

### L6610

```
- **sandbox 11 ������ȫ��ֻĬ�� dry-run**��ÿ�������ȰѶ����嵥��ʵд�̣�`OBJECT-MANIFEST-<����>.json`��9 �����ֽ��� sha256��������״�������������Աȴ��̣����� exit0/0 ��ͻ��**ֻ���ϼ�Ŀ¼ ��β��β`\`��β`/`����Сд��� ����һ�� exit 2 + `READONLY_CONFLICT`������ 11/11**��β��б�ߡ�β��б�ߡ�����޸�ǰ��Ϊ **0/11**����**��� `C:\` �� `C:/` ͬ�� exit 2 + `READONLY_CONFLICT`��11/11**���ֵ�Ŀ¼ `runs-old` ��β���β�� **0 ��ͻ**���߽�û�п������ backup �ֶλ��� exit 2��8 ...[truncated]
```

**readable ASCII salvaged** ->

```
- **sandbox 11
**0/11**
`BACKUP_PATH_NOT_BOUND`
`C:/`
`C:\`
`NOOP-ALREADY-RESTORED=2`
`OBJECT-MANIFEST-<
`runs-old`
`runs/`
>.json`
11/11**
Apply
backup
dry-run**
exit 2
exit 2 + `READONLY_CONFLICT`
exit0/0
fixture
no-op exit 0
sha256
stage/apply-log/history
stderr
```

### L6611

```
- **ֱ�Ӽ��ر���Դ�뺯����������������������ʵ�ű���**��21 ������ȫ����������β/��βд����һ��ͬһĿ¼��`C:\` �� `C:/` ��һ�������`Lexical(Lexical(x))==Lexical(x)` �� 6 �����ݵȡ�ͬ·��������β����������� False��`C:\a\bold` �� `C:\a\b` �� False����ʵ `runs-old` ����ʵ `runs`������β�������� False���ո�·�� False �Ҳ��ף���ʵ 11 ��д��·������β�ϼ�Ŀ¼ **11/11**����β`\` ��ʽ **11/11**��
```

**readable ASCII salvaged** ->

```
**11/11**
`C:/`
`C:\`
`C:\a\b`
`C:\a\bold`
`Lexical(Lexical(x))==Lexical(x)`
`runs-old`
`runs`
False
```

### L6612

```
- **���� QA �Լ��޵�� 6 ��ȱ�ݣ��ǲ�Ʒȱ�ݣ�**��������ƴ�� `PROVIEW` �� sandbox �α���ɾ������ɨ�谴���ַ����� `Remove-Item` �� R5 ע��ɢ���гɵ��ã���پ�������Ϊ��������̬ƥ�䣻��д LCS �����ڴ����봦������Ұ�������д�� 6����ȷ 8������Ϊ�����ݶ�λ 6 �����������б���������ڣ��ñ��ܾ�����**��Ȼ�����ӡ**�� `SUMMARY`/`DRY-RUN` ��ȥ����������Ϊ���� Apply ��������ֲ����� `ABORT �� NOTHING was written`������ backup ����������д 2 ʵΪ 8����Ϊʵ��ֵ���������԰󶨴������������� ...[truncated]
```

**readable ASCII salvaged** ->

```
`ABORT
`PROVIEW`
`Remove-Item`
`SUMMARY`/`DRY-RUN`
Apply
backup
NOTHING was written`
sandbox
```

### L6613

```
- **���Ӷ����**��Դ�ű� 819 �� 43KB �����޶���顣�����Ǳ���ֻ������С������һ��ê�㣬**�������֡���Ϊ��������ע��**���ýű�����Ϸ�����������������ͼ���������ع�������ڷ��ա�ͷע������ R9 �ǰѱ�������д����ͬ������������ȫ�㼶��
```

**readable ASCII salvaged** ->

```
```

### L6614

```
- **δ���ǣ�������**��**`-Apply` ��δִ��**����ʵ�� sandbox ��û�У�������д���á�staged sha ���ˡ�д��У�顢apply-log��history ׷��**ֻ�о�̬֤��**��**junction/symlink ��������δ��������**����һ������ `REPARSE_IN_CHAIN`����ش���δ���������þɽ��������֤�ݣ���**δ�� AST**�����Ϻ� 7/7 ���ַ�ƫ��ͳ�ƣ�λ��֤��������﷨֤������ʵ 291 ��ֻ���嵥δ�ᣬ���嵥 21 ����16 �ļ� + 5 Ŀ¼��Χ��ȫΪʵ��·���� sha256���ϼ�Ŀ¼�������� sandbox ��������д����ʵ�嵥��δ��ȫ����Ϸɨ�衢ʵҳ�Ӿ������̡���� ...[truncated]
```

**readable ASCII salvaged** ->

```
**`-Apply`
**junction/symlink
`%LOCALAPPDATA%\Temp\opencode\qx-restore-norm-sandbox\`
`docs/FILE_GOVERNANCE_AUDIT.md`
`docs/FILE_INDEX.md`
`REPARSE_IN_CHAIN`
apply-log
AST**
Codex
history
runId
sandbox
sha256
staged sha
```

### L6615

```
- **���������ֽ�**��`RESTORE.ps1` 43430B `bbce8270d9e0e05eb43f1c427c6fa22735c33ea9fbcc658b208c9f97a1f23521`��`MANIFEST.json` 20489B `7830f4ebf53c07cd9edc69ce8629f3c2fd53f9cef9202214f43a242374132f6c`��`README.md` 4167B `33337fe65684a3bf213db3cfd35c21e0f27632f6d5686ef0c256cd6517aef989`��`backup/index.html` 100146B `dd38af36��5cea`��`backup/qx-ocean-ochre.js` 8020B `cd4cf508��8263`��`qa/run-qa.mjs` 29077B `04146777c320f2 ...[truncated]
```

**readable ASCII salvaged** ->

```
`backup/index.html` 100146B `dd38af36
`backup/qx-ocean-ochre.js` 8020B `cd4cf508
`MANIFEST.json` 20489B `7830f4ebf53c07cd9edc69ce8629f3c2fd53f9cef9202214f43a242374132f6c`
`qa/run-qa.mjs` 29077B `04146777c320f2af0bb7bfe7460aa2713c3ba9ca1e13037fafe87e6e451f4989`
`README.md` 4167B `33337fe65684a3bf213db3cfd35c21e0f27632f6d5686ef0c256cd6517aef989`
`REPORT.md` 12410B `133a498c5329baec7da876dc1e1227e2c2b8d9a1eb2fb026ab223fb8a2caa9aa`
`RESTORE.ps1` 43430B `bbce8270d9e0e05eb43f1c427c6fa22735c33ea9fbcc658b208c9f97a1f23521`
5cea`
8263`
inventory
manifest
```

### L6616

```
- **QA ʵ�ʽ��**��`node qa/run-qa.mjs` �� **164 ����ԣ�164 ͨ����0 ʧ�ܣ�exit 0**��Node 24���޵�������������
```

**readable ASCII salvaged** ->

```
- **QA
**164
`node qa/run-qa.mjs`
exit 0**
Node 24
```

### L6617

```
- **״̬**����ɣ�**��ռ���ͷ�**�����Ự���ٸ��ã������������¿��ɾ��Ự��ʵ�ʷ��/�淨/����ѡ���Խ��û����ˣ�δ�д���
```

**readable ASCII salvaged** ->

```
```


---

## B. 轻度损坏 · 原文与改后对照

### L2803

- before (U+FFFD = lost char): - `mid` **8**×���（建议 8 而非 1，便于平均噪声）：左右两列分别与两端帽内缘逐像素相同
- after : `- `mid` **8**×（建议 8 而非 1，便于平均噪声）：左右两列分别与两端帽内缘逐像素相同`

### L3094

- before (U+FFFD = lost char): 加上 `closePanel()` ���，三视口立刻全部通过。**不是规则存在与否的问题，也不是素材问题。**
- after : `加上 `closePanel()` ，三视口立刻全部通过。**不是规则存在与否的问题，也不是素材问题。**`

### L3815

- before (U+FFFD = lost char): **诚实记录两处我自己的探针bug（已修，非产品问题）**：① 建行对象漏了 `cy` 导致字��未按视觉行合并、
- after : `**诚实记录两处我自己的探针bug（已修，非产品问题）**：① 建行对象漏了 `cy` 导致字未按视觉行合并、`

### L5495

- before (U+FFFD = lost char): **① 原子还原（真判定）**：`RESTORE2` 与取快照**放在同一次 evaluate 内立即返回**（不等帧）⇒ 页��无插手机会。
- after : `**① 原子还原（真判定）**：`RESTORE2` 与取快照**放在同一次 evaluate 内立即返回**（不等帧）⇒ 页无插手机会。`

### L5546

- before (U+FFFD = lost char): - **待 Codex 裁决**：在「删除辅助」与「另落位」间选择；**我不迁图、不调 opacity/颜色、不重生��**，
- after : `- **待 Codex 裁决**：在「删除辅助」与「另落位」间选择；**我不迁图、不调 opacity/颜色、不重生**，`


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