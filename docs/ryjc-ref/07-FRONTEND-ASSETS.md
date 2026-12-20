# 前端与资源（分册 07）

> 覆盖文件：`日月将沉-ref/style.css`（1325 行 / 88,329 B ≈ 86KB）、`日月将沉-ref/zhanzhen.html`（224 行 / 51,428 B ≈ 50KB）、`日月将沉-ref/serve.js`（40 行，全读）、`日月将沉-ref/version.json`（全读）、`日月将沉-ref/index.html`（UI 结构/样式挂点补录，启动链见 01 分册）、`日月将沉-ref/assets/`（portraits / illu / audio / 底图）
> 上层总报告：`docs/ryjc-ref/00-OVERVIEW.md`
> 证据口径：结论附 `文件:行号`；未能实测者标「未验证」。中文检索一律用 ripgrep（grep 工具）。文件数用 `Get-ChildItem | Measure-Object` 实测。

---

## 1. 子系统职责

| 文件 | 职责 | 证据 |
|---|---|---|
| `style.css` | 全站唯一外链样式表，承载标题页/主界面/舆图/奏疏/面板/弹窗/科技树/人物志等全部视觉 | `index.html:12` |
| `zhanzhen.html` | 「布阵推演」原型页，可独立运行，也可作 iframe 被主游戏「亲裁战阵」调用 | `game.js:12269,12411` |
| `serve.js` | 无依赖 Node 静态预览服务器，服务 `./game`（或本目录），默认 `127.0.0.1:7100` | `serve.js:9-10,19` |
| `version.json` | 构建号真相源：`build/version/date/note`，注释称打包脚本据此同步到 `index.html` | `version.json:1-6`，`index.html:85` |
| `index.html` | 入口骨架：`#app` 容器 + 启动兜底脚本 + 27 个 `<script>` + `buildTag` 角标 | `index.html:15,20-56,57-83,88` |
| `assets/` | 立绘、事件插画、BGM、音效、地图底图与蒙版（无构建，全是静态文件） | 见 §5 |

架构定位：**无框架、无构建、无 CSS 预处理**。全部视觉靠一张手写的 `style.css` 与内联样式属性；资源靠文件名字面量 + 运行期回退池，无打包哈希（缓存击穿用 URL `?v=NNN` 手写版本串）。

---

## 2. 样式体系（变量 / 色板 / 组件族）

### 2.1 无 CSS 变量体系（关键发现）

- 全文 **无 `:root`，无自定义属性定义**；grep `:root|var\(|--[a-zA-Z]` 全表仅命中 1 处：`style.css:460` 的 `font-family:var(--font,'KaiTi',serif)`——该 `var` 依赖一个**从未定义**的 `--font`，实际总是落到回退值 `KaiTi`。换言之变量系统只有一处「悬空引用」，不构成设计系统。
- 结论：**色板/尺寸全部硬编码十六进制**，改主题需全文检索替换（与《群雄》给定的 `:root` 变量体系正相反）。

### 2.2 规则规模与分区

- 实测规则块数（`{` 计数）：**863** 个（`}` 亦 863，均衡）。
- `@media` 约 **35** 段、`@keyframes` **7** 个（`pulse` `style.css:363`、`tbFlash` `443`、`provFlash` `462`、`selGlow` `1202`、`acMarch` `1215`、`acBub` `1232`、`frontBreathe` `1242`），`@font-face` **0**（字体全靠系统字体栈，`style.css:8`）。
- 分区注释（`/* ===== … ===== */`）约 **37** 处，多为「v 号 + 玩家案例」批注式（例：`style.css:847` v59 定稿底图、`1168` 矢量底图、`1182` 三级边界 v171、`1263` v208 弹窗瘦身）。主要分区（行号）：
  - 标题页/菜单：`260`（v0.3）、`180`（v226c 满版暗金整屏菜单 `style.css:180`）、`649`（自适应）
  - 舆图：`469`（v0.4 亚洲舆图）、`496`（v0.7 水墨舆图）、`1141` 府级细化层、`1168` 矢量底图、`1182` 三级边界、`1197` 选中呼吸光圈、`1208` 兵牌·进军箭头·战役气泡、`1236` 战线呼吸、`1244` 九边/缇骑 v172
  - 人物志/图鉴：`610`、`644`
  - 主题化：`698`（v1.0 视觉精致化：暗金·朱漆·卷轴·宣纸纤维）、`185`（v226c `ux-dark` 暗金面板）
  - 竖屏/伪旋转/性能：`993`（v1.1.1 真·竖屏 `body.portrait-mode`）、`1032`、`1041`（伪竖屏 fake-port）、`1074`（假旋转档轻渲染）、`1082`（v137 滚动性能）、`1104`（性能减负）

### 2.3 字体 / 圆角 / 阴影基调

| 维度 | 取值 | 证据 |
|---|---|---|
| 正文字体 | `"Kaiti SC","STKaiti","KaiTi","FangSong",serif`（楷体优先） | `style.css:8` |
| 圆角 | 按钮 3–4px（`style.css:84` radius 4px）、面板/卡片/弹窗 6–8px（`645` 2px 边、`95` 6px、`168` 8px） | — |
| 阴影 | 多重 `box-shadow` + `inset` 描金高光贯穿（按钮 `style.css:728`、卷轴轴头 `747`） | — |
| 背景 | 宣纸底色 `radial-gradient` 三层 + SVG 噪声 `data:` URI 纤维 + 内投影暗角 | `style.css:23-25,36-39,700-712` |

### 2.4 关键色值表（硬编码）

| 用途 | 色值 | 证据 |
|---|---|---|
| 页面底色（墨） | `#1a1410` / 启动页 `#1a140d` | `style.css:9`；`index.html:16` |
| 正文墨字 | `#2b2118` | `style.css:9` |
| 宣纸卷轴底 | `#f5ead0 → #efe2c2 → #e6d5ae`（radial-gradient） | `style.css:23-25` |
| 标题墨色 / 副题 | `#3a2410` / `#6b4f2a` | `style.css:76,80` |
| 顶栏底 | `rgba(60,40,15,.92) → rgba(45,30,10,.92)` | `style.css:119` |
| 顶栏文字 / 数值高亮 | `#f0dfb8` / `#ffd97a` | `style.css:120,122` |
| 通用按钮（旧） | 渐变 `#6b3a1a → #4a2510`，边 `#2b1608`，字 `#f5e6c8` | `style.css:83-85` |
| **朱漆主按钮（v1.0）** | 渐变 `#a82c1e → #8a1a10(55%) → #741208`，鎏金边 `#d8a860`，字 `#f8e9c9` | `style.css:725-728` |
| 幽灵按钮 | 透明底 `#5a3a1a`，边 `#8a6a3a` | `style.css:89` |
| 宣纸面板 `.panel` | 底 `#f7edd4`，边 `#8a6a3a` | `style.css:645` |
| 暗金面板 `.ux-dark .panel` | 底 `rgba(28,18,8,.66)`，边 `#a8863f` | `style.css:185` |
| 故事框 `.story-box` | 底 `#faf3e1`，边 `#b09468` | `style.css:92-95` |
| 侧栏 `.side` | 底 `#f8efdb`，左框 `#b09468` | `style.css:132-134` |
| 描金线（地图框/插图） | `rgba(232,200,120,.55)` | `style.css:325,331` |
| 地图框底 / 海色 | `#4a3218→#2c1a0c→#1e1208` / `#8a978d` | `style.css:323,338` |
| 热点红 / 金 | `#c03020`/`#8a1f1f` / `#c9a227` | `style.css:358-361` |
| 天赋稀有度（天/地/玄/黄） | `#c9a227` / `#7a4dbb` / `#3a6ea5` / `#8a8a6a` | `style.css:109-113` |
| 好感条 / 填充 | 底 `#d8c8a0`，填充 `#8a5a20→#c9963a` | `style.css:138-139` |

### 2.5 主要组件类名族

| 类族 | 含义 | 证据 |
|---|---|---|
| `.btn / .btn.ghost / .btn.small` | 按钮三态（主/幽灵/小） | `style.css:81,89,90` |
| `.screen / .main / .topbar / .mid / .side` | 主界面骨架（屏/主区/顶栏/中区/侧栏） | `style.css:42,116,117,126,132` |
| `.modal / .modal-mask / .memorial / .m-tag / .m-body` | 弹窗与「奏疏」侧签式弹窗 | `style.css:142,151,368,373,380` |
| `.panel / .ux-bg / .ux-dark` | 满版暗金整屏页（天赋树/人物志/人物详情） | `style.css:185,181` |
| `.map-wrap / .map-safe-frame / .map-safe-matte / .map-zoom-shell / .asia-svg / .map-views` | 舆图外壳、安全框、缩放平移壳（GPU 合成层）、SVG、多视图切换 | `style.css:315,320,335,349,470,780` |
| `.region / .hotspot / .map-hot / .prov-path / .foreign-path` | 地图可点区域/热点/省界/异邦路径 | `style.css:129,357,473,848` |
| `.illu-banner / .page-banner / .endings-bg / .ux-bg / .title-bg` | 插图横幅/整页横幅/结局底/暗金底/标题底 | `style.css:159,166,169,181,261` |
| `.story-box / .talent-card / .choice-btn / .favor-bar` | 剧本框/天赋卡/选项钮/好感条 | `style.css:92,102,758,138` |
| `.tm-main / .tm-grid / .title-menu` | 标题菜单主按钮列/功能双列网格（v226c 重排） | `style.css:269-272` |

---

## 3. 布阵原型页（`zhanzhen.html`）

### 3.1 定位

「战前布阵 → 回合推演」的战棋模拟器原型：5×2 格阵（`zhanzhen.html:7` 内联 `.grid` 为 `repeat(5) × repeat(2)`），玩家从兵符池（bench）拖落到我方格子，鸣鼓开战后按回合结算杀伤/士气/溃散，终局弹「军报」。可**独立**直接开（`pickMode()` 选广宁陆战 / 料罗湾水战，`zhanzhen.html:60-64`），也可被主游戏**以 iframe 嵌入**。

自带内联资源仅 1 个 BGM：`<audio id="bgm" src="assets/audio/chuzheng.mp3?v=223" loop>`（`zhanzhen.html:45`）。其余 CSS/SVG 全内联在页内，无外链。

### 3.2 URL 参数（实测）

| 参数 | 作用 | 证据 |
|---|---|---|
| `diff=easy\|normal\|hard` | 难度（决定敌军兵力/士气/迷雾/诈敌/溃散阈值） | `zhanzhen.html:57`，`DIFFS` `:52` |
| `embed=1` | 嵌入模式：跳过选关→直接进战，结果改用 `postMessage` 回报父页 | `zhanzhen.html:59,201-206,219` |
| `mode=sea\|land` | 陆/水战（独立页由 `pickGen` 决定，嵌入页由参数定） | `zhanzhen.html:219` |
| `gi=0\|1\|2` | 主帅索引（陆：卢象升/祖大寿/吴三桂，海：郑芝龙/俞咨皋/周一鹤） | `zhanzhen.html:47-48,219` |
| `gname` | 覆盖主帅显示名 | `zhanzhen.html:219` |
| `bn` / `fn` | 战役名 / 敌军名（缺省「边关会战」「敌骑」） | `zhanzhen.html:72` |
| `my=<兵种.数目,…>` | 我军兵符串（陆 ×1000、海 ×1） | `zhanzhen.html:59,66` |
| `foe=<兵种.数目,…>` | 敌军兵符串（同比例，再乘难度倍率） | `zhanzhen.html:59,71` |
| `ff=<势力id>` | 敌军外观皮肤（`FOE_SKINS`+`FF2SKIN`：建州/朝鲜/安南/缅甸/准噶尔/俄罗斯/波斯/莫卧儿/日本/苦夷/番... ） | `zhanzhen.html:49-50,72` |
| `eq` / `ab` / `mr` | 装备满足度 / 将帅能力 / 朝廷军心 → 折算士气修正 | `zhanzhen.html:68` |
| `dbg` | 显示调试盒（视口/滚动宽） | `zhanzhen.html:215` |

### 3.3 与 `game.js` 的接口关系

**独立、无共享状态**（不读 localStorage，不直接访问父页 `S`）。接口全靠 URL 入参 + `postMessage` 出参：

- 父页构造 iframe：`src="zhanzhen.html?v=152&<q>"`，`q` 由 `openBattleEmbedRaw` 拼装：`embed=1&mode&diff&gi&gname&bn&fn&my&foe&ff&eq&ab&mr`（`game.js:12390-12411`）。入参 `my/foe` 由 `battleMyStr`（`game.js:12317-12377`，按军籍聚兵种）与 `battleFoeStr`（`game.js:12292-12315`，按敌势/战役阶段出符）算好。
- 子页回报（`postMessage` 到 `parent`）：
  - `{type:'ryjcBattleReady'}` 启动就绪（`zhanzhen.html:219`）
  - `{type:'ryjcBattle', how, myLossPct, foeLossPct, rounds}` 终局（`zhanzhen.html:201-206`；`how∈{win,foeRetreat,myRetreat,draw,retreat}`）
  - `{type:'ryjcBattleFail', msg}` 启动异常（`zhanzhen.html:220`）
- 父页监听：`window.addEventListener('message', …)`（`game.js:12471-12476`）→ 统一入口 `handleBattleMsg`（`game.js:12435-12469`）落账（胜败回写 `S.expedition`/`S.army`/武库）；兜底 10 秒未就绪自动收兵（`game.js:12422-12425`）。

> 注：`zhanzhen.html:204` 自述「正式版：胜负实数落账……出阵兵力取自行省驻兵，敌亦随年月坐大」——即本原型是**独立模拟器**，真实账目由父页（`game.js`）持有。

---

## 4. 构建号与预览服务器

### 4.1 `serve.js`（40 行，全读）

- 纯 `node:http` + `fs` + `path`，**零依赖**（`serve.js:4-6`）。
- 根目录判定：若 `./game/index.html` 存在则根为 `./game`，否则为本目录（`serve.js:19`）。
- 端口/主机默认 `PORT||7100` / `HOST||'127.0.0.1'`；CLI 支持 `--port N`/`--host H`/`--port=N`/`--host=H`（`serve.js:9-17`）。
- 行为：`/` → `/index.html`（`:31`）；扩展名→MIME 映射表（`:20-26`）；响应头 `Cache-Control: no-cache`（`:36`）；`decodeURIComponent` + `path.normalize` + 前缀校验防目录穿越→`403`（`:30-33`）；缺文件 `404`、异常 `500`（`:35,39`）。
- **无特殊处理**：无 gzip/range/CORS/SPA 回退/HTTPS；仅静态读文件。
- 启动日志提示布阵原型路径 `/zhanzhen.html`（`serve.js:40`）。

### 4.2 构建号同步机制

- 真相源 `version.json`：`build:v243` / `version:2.0.43` / `date:2026-09-23` / `note`（`version.json:1-6`）。
- `index.html` 侧：
  - 外链与全部脚本统一挂 `?v=243`（`index.html:12`，`57-83` 共 27 个 `<script>`）。
  - 内联 `window.RYJC_BUILD = 'v243'`（`index.html:86`）。
  - 右下角 `#buildTag`（`index.html:88`）由脚本写入 `'v2.0.43'+window.RYJC_BUILD`（`index.html:90`）。
  - 注释自述「打包脚本以 `version.json` 为准自动同步此处」（`index.html:85`）——**仓库内未见打包脚本本体**，此同步链**未验证**。
- 触诊台：`#buildTag` 2 秒内连点 5 下弹出「启动报错 + 触摸日志 + 云能力探测」，报错缓存进 `localStorage['ryjc_boot_errs']`（`index.html:91-129`）。
- README 对账（`README.md:14`）：`PORTRAIT_EXISTS` 181/181、别名与回退池 98/98、`SFX_FILES` 8/8、BGM 5/5、插画 20/20、代码字面量缺失 0。

---

## 5. 资源清单与命名约定（含实测文件数）

实测（`Get-ChildItem | Measure-Object`，2026-10-18）：

| 目录 / 位置 | 实测文件数 | 说明 |
|---|---|---|
| `assets/`（根，非目录） | **6** | `keyart-sunset.webp`、`title_bg.webp`、`map-asia-chongzhen-clean.png`、`map-asia-nanming.png`、`map-region-id.png`、`map-region-mask.png` |
| `assets/portraits/` | **181** | 立绘 `.webp`（= `README.md:14` 的 `PORTRAIT_EXISTS` 181） |
| `assets/illu/` | **20** | 事件插画横幅 `.webp` |
| `assets/audio/` | **5** | BGM `.mp3` |
| `assets/audio/sfx/` | **8** | 音效 `.mp3` |
| **assets/ 合计** | **220** | — |

### 5.1 `portraits/` 命名族（实测分前缀计数）

| 前缀 | 数 | 含义（推断 + 证据） |
|---|---|---|
| 无前缀 | **59** | 崇祯元年朝臣个人像：短姓（`zuo`/`zheng`/`yang`/`li`/`wu`…）或拼名（`wangYongzuo`/`liGuozhen`/`xiaYunyi`/`zhuChunchen`/`zhangWeixian`/`tianErgeng`…） |
| `hf_` | **36** | 高保真/头像像（head/front-full）：崇祯 `hf_chongzhen`、名臣武将与宫妃 `hf_hz_shen/tian/wang/yuan/zhou`、宫人 `hf_lady_1..4`（`game.js:25-27` 清单） |
| `nm_` | **32** | 南明残局专像（弘光/隆武局人物：`nm_zhengzunqian`/`nm_zhuchenggong`/`nm_boluo`…，`game.js:28-29`） |
| `fac_` | **11** | 阵营通用像 `fac_wen`(文)/`fac_wu`(武)/`fac_huan`(宦)/`fac_xun`(勋)/`fac_jinyi`(锦衣)，含变体 `_y/_o/_m`（`game.js:58` `FAC_PORTRAIT`） |
| `gen_` | **31** | 通用生成池：`gen_wen/wu/huan/xun/wang` 按年龄分档 `_y1/_y2`(青)/`_m1..m3`(壮)/`_o1/_o2`(老)，加 `gen_lady_1..4`、`gen_jinyi_1..2`（`game.js:31-33`） |
| `pr_` | **12** | 皇嗣/皇子像：`pr_cizhao/cilang/cijiong`（母系）×`_cheng/_shao/_you`（成/少/幼）+ `pr_gen_cheng/shao/you`（`game.js:30`） |
| **合计** | **181** | — |

### 5.2 `illu/` 20 张（插画 id 全集，实测文件名）

`bianjing, bingbian, dachao, dajie, dianshi, hanhuang, hougong, huanghe, jiangnan, kaihai, liukou, meishan, nandu, shishi, timiao, tingzhang, wangguo, yihe, zhaoyu, zhongxing`（20，`Get-ChildItem assets/illu`）。链路见 §6.3。

### 5.3 `audio/` BGM 5 首 + `audio/sfx/` 音效 8 个

- BGM（实测 5）：`chuzheng`（出征·关）、`fengyu`（风雨/危机）、`linchao`（临朝）、`meishan`（煤山/亡国）、`qinzheng`（亲政）。注意 **`BGM_TRACKS` 只登记 4 首**（`game.js:1416`：meishan/qinzheng/linchao/fengyu），第 5 首 `chuzheng` 仅由 `zhanzhen.html:45` 自带（主游戏侧**未在 BGM_TRACKS 引用**，见 §8）。
- 音效（实测 8，与 `SFX_FILES` 8/8 吻合）：`gengu`（更鼓）、`yinzhang`（印张/落印）、`zhangu`（战鼓）、`luogu`（锣/捷报）、`hujia`（胡笳/败）、`bianzhong`（编钟/临朝）、`leiyin`（雷/灾）、`zheshan`（折扇）。
  - `SFX_FILES` 白名单：`game.js:1454`；播放 `new Audio('assets/audio/sfx/'+name+'.mp3?v=225')`（`game.js:1460`）。
  - 奏折按签上下声：捷→`luogu`、败→`hujia`、变→`zhangu`、灾→`leiyin`（`sfxOfTag`，`game.js:8383-8389`）。
  - BGM 调度：`BGM.tick()` 亡国→`meishan`、危机→`fengyu`、常态→`qinzheng`（`game.js:1450-1451`）；临朝仪乐 `playOnce('linchao')`（`game.js:8638,8671`）。

### 5.4 底图 / 蒙版（`assets/` 根）

| 文件 | 引用点 | 作用 |
|---|---|---|
| `map-asia-chongzhen-clean.png` | `mapdata.js:2` `MAP_IMG`（`?v=151`） | 崇祯局亚洲底图 |
| `map-region-mask.png` | `mapdata.js:3` `MAP_MASK`、`map-hit.js:25` 缺省 | 区域蒙版（`map-hit` 逐像素取 R=region id） |
| `map-region-id.png` | `mapdata.js:4` `MAP_ID_CHANNEL` | region id 取色通道 |
| `keyart-sunset.webp` | `style.css:261` `.title-bg`（`?v=225`） | 标题页落日主视觉 |
| `title_bg.webp` | `style.css:169` `.endings-bg`、`style.css:181` `.ux-bg`（`?v=226`） | 结局页/暗金整屏页底 |
| `map-asia-nanming.png` | **未在代码中检索到字面引用**（grep `map-asia` 仅命中 `mapdata.js`/`README.md:24`） | 南明局底图——**未见引用链，疑为备用/未接线，标未验证** |

---

## 6. 资源引用与回退链

### 6.1 立绘引用（`game.js:6-58`）

- `PORTRAIT_ALIAS`（`game.js:6-22`）：id → 专图像别名（如 `qinly→hf_qinliangyu`、`zheng→hf_zhengzhilong`；南明局 `zzl→nm_zhengzhilong` 等）。
- `PORTRAIT_EXISTS`（`game.js:25-33`）：**一个 122+ 名字的 `Set`**，列全部有专图者——注释明说为免「百名朝臣一次 404 再逐个回退，低端机开朝班必卡」（`game.js:23-24`）。
- `portraitSrc(id, o)`（`game.js:34-42`）四级回退：
  1. 沿 `PORTRAIT_ALIAS` 去环（`guard<6`）得 `key`；
  2. `PORTRAIT_EXISTS.has(key)` → `assets/portraits/<key>.webp`（`game.js:37`）；
  3. 否则从 `S.officials` 取 `o` → `facPortraitOf(o)` 阵营统一像（`game.js:39`）；
  4. 再落 `PORTRAIT_FALLBACK_POOL`（按 id 字符和取模，`game.js:40-41`）。
- `PORTRAIT_FALLBACK_POOL`（`game.js:53`，16 人）+ **v229b 分文武** `FALLBACK_WEN`（15，`game.js:55`）/`FALLBACK_WU`（7，`game.js:56`）——注释「宋子昂顶满桂盔之案自此绝」，即防文官顶武将盔甲。
- `FAC_PORTRAIT`（`game.js:58`）：`军门→fac_wu`、`宦官/阉余→fac_huan`、`勋贵→fac_xun`、`东林系→fac_wen`、`中立→fac_wen`。
- 后宫 `haremPortraitSrc(l)`（`game.js:43-52`）：专图字段 → 旧档 `hz_mei→hf_hz_shen` → `hf_<id>` → 落 8 人宫女池（`hf_lady_1..4`+`gen_lady_1..4`）。
- 人物志图鉴另有 `figFallbackPortrait`（`game.js:20129,20152`），并在 `<img>` 上挂 `onerror="this.remove()/display=none"` 兜底。

### 6.2 「缺图不空白」原则

链路的落点永远是一个真实存在的 `fac_`/`fallback` 文件，**从不出 `<img>` 空 src**；子元素级 `onerror` 再兜一层（`game.js:20129`）。这是一条可直接借用的防 404/防卡策略。

### 6.3 插画链路（`assets/illu/*.webp`）

- 底层函数 `illuBanner(name)`（`game.js:1307`）：`<div class="illu-banner" style="background-image:url('assets/illu/<name>.webp?v=225')">`；样式见 `style.css:159-164`。
- 三条选图入口：
  1. **关键字** `illuOfTag(tag,title)`（`game.js:8358-8381`）：正则匹配战报/灾异/剧情文眼，映射到 20 个 id（大捷→`dajie`、城破→`wangguo`、河决→`huanghe`、灾→`hanhuang`、兵变→`bingbian`、边警→`bianjing`、流寇→`liukou`、诏狱→`zhaoyu`、廷杖→`tingzhang`、议和→`yihe`、殿试→`dianshi`、誓师→`shishi`、太庙→`timiao`、南渡→`nandu`、后宫→`hougong`、江南→`jiangnan`、中兴→`zhongxing`、开海→`kaihai`、登基→`dachao`）。
  2. **事件 id** `illuOf(id)`（`game.js:17924`）经 `ILLU_MAP`（`game.js:17916-17923`，30+ 别名词→插画名）子串匹配 → `illuBanner`。
  3. **微服街区** `ZONE_ILLU`（`mifu.js:674`：`chaguan/jiuguan→shishi`、`liuli→dianshi`、`tianqiao/zhengyang/shuntian→dajie`、`badahu→zhongxing`），运用于 `_mfModal`（`mifu.js:761,773,826`），并导出给 `G._ZONE_ILLU`（`mifu.js:897`）。
- 另有直接调用：市舶司开海 `illuBanner('kaihai')`（`game.js:5986`）、结局 `dajie/wangguo/meishan`（`game.js:19931,20003`）、大朝会开场 `illuBanner('dachao')`（`game.js:8393`）。

---

## 7. 对《群雄》的参考点

1. **缺图回退三级链**（`game.js:34-56`）：专图→阵营统一像→分文武回退池，且用 `Set` 预清单**避免 404 风暴**。群雄立绘若量产，可移植「先查存在表、命中才拼路径」这一条（`AGENTS.md` 强调的「量对元素/别猜」在此即为「别先拼路径赌存在」）。
2. **`?v=NNN` 手写缓存击穿**：无构建系统时，用 URL 版本串统一刷新（`index.html:12,57-83`）。群雄若坚持无构建、放 `assets/` 生产文件，可用同法。
3. **单文件原型页的 iframe 契约**（`zhanzhen.html`）：入参走 URL、出参走 `postMessage` + `type` 判别，父页带 10 秒兜底（`game.js:12422-12425`）。群雄若做「战前推演」子页，这是低耦合样板。
4. **「启动兜底三件套」+ 触诊台**（`index.html:20-56,109-129`）：error/unhandledrejection/9 秒超时各给人话提示；版本号五连点弹诊断台。与 `AGENTS.md` 用户规则「无反应先开 DevTools 查语法错误」同向，可直接借壳。
5. **宣纸质感用 SVG `data:` URI 噪声**（`style.css:700-712`）：不引外部纹理文件即可得纤维纸感——群雄素宣底可参考。
6. **横屏声明 meta**（`index.html:6-8` `screen-orientation`/`x5-orientation`）：针对 X5/QQ/UC 内核直接给横屏视口，避免软旋转失效。
7. **反面教材**：无 CSS 变量、色值全硬编码 → 主题化成本高；`map-asia-nanming.png` 疑似未接线。群雄的 `:root` 变量 + 归属唯一真相源更稳，**不必学本作硬编码**。

---

## 8. 未验证项

- **打包脚本同步链**：`index.html:85` 注释称「打包脚本以 `version.json` 为准自动同步」，但仓库内**未见该脚本**，`version.json → index.html` 的自动同步**未验证**（现状是手工一致）。
- **BGM 5 首的口径**：`README.md:28` 称 BGM 5 首，`BGM_TRACKS`（`game.js:1416`）只列 4 首；`chuzheng` 仅出现在 `zhanzhen.html:45`，主游戏是否另有引用路径**未验证**。
- **`assets/map-asia-nanming.png`**：全目录 grep 未见字面引用（仅 `mapdata.js`/`README.md` 命中其他 png），是否由运行期动态拼接**未验证**（疑备用）。
- **实际浏览器视觉/原生交互**：本轮为静态源码分析；README 自报 Edge headless 实测 0 异常（`README.md:15`），但**本轮未复跑**，渲染结论以 CSS 声明为准。`index.html` 无内联 `<style>` 块（仅 `style.css:12` 外链 + 行内 `style=""` 属性）；`zhanzhen.html` 有整块内联 `<style>`（`:7`），与主站 `style.css` 互不加载、无样式冲突。
- **各资源文件的实际像素尺寸/时长/编码参数**：未逐一探测，标未验证。
