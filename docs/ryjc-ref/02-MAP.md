# 地图系统（分册 02）

> 覆盖文件：`日月将沉-ref/mapdata.js`、`mapfuxian.js`、`mapborders.js`、`map-hit.js`、`fuxian.js`、`frontier.js`、`warzone.js`（并核对宿主接线：`game.js`、`data.js` 中地图相关常量）。
> 上层总报告：`docs/ryjc-ref/00-OVERVIEW.md`（§6 地图系统）
> 证据口径：结论附 `文件:行号`；数量类结论用 Node 在沙箱内载入数据文件后实测（见 §1、§2 数值）。无法确认者标「未验证」。
> 备注：本项目为未混淆完整源码，按 REA 判定不启用反编译引擎，仅用分段 Read + grep + Node 沙箱点算。

---

## 1. 子系统职责与坐标系

**坐标系唯一**：整张舆图是一张 1536×1024 的位图 + 一层叠加的 SVG 矢量层，坐标全部落在这个 viewBox 内。

- `MAP_VB='0 0 1536 1024'`（`mapdata.js:5`）
- `MAP_W=1536, MAP_H=1024`（`mapdata.js:6`）
- `MAP_IMG='assets/map-asia-chongzhen-clean.png?v=151'`（无字底图，`mapdata.js:2`）
- `MAP_MASK='assets/map-region-mask.png?v=167'`（**命中遮罩**：每个像素 R 通道 = region id，`mapdata.js:3`）
- `MAP_ID_CHANNEL='assets/map-region-id.png?v=135'`（另一份 id 通道图，**未见运行引用**——待确认，见 §5）
- `MAP_HIT_MODE='mask'`（`mapdata.js:7`）——命中模式硬开关，走色块取色而非几何。

**职责分层**（三层叠加）：

1. **底图位图层**：`MAP_IMG` 无字底图（`mapdata.js:2`，注释 `mapdata.js:74` 说明 v151 改为「无字底图 + 全量 SVG 叠字」）。
2. **掩膜命中层 / 省-国色块层**：由 `MAP_MASK` 解码出的 Uint8Array（`map-hit.js`），既是命中真相源，也是高亮、失土变色、藩属变色的着色依据。
3. **矢量叠层**：`PROV_PATHS`/`FOREIGN_PATHS`（省/国热区 path）、`FU_PATHS`（府界）、`PROV_BORDER_D`/`NAT_BORDER_D`（省界/国界）在 `game.js` 里被拼成一张 SVG 字符串整块重绘（`game.js:2228-2241`）。

**视图分档**（缩放驱动，`game.js:2342-2345`）：

- `s < 1.9`：`z-std` 标准视图——只显示省/国色块与省名。
- `s ≥ 1.9`：加 `z-fu` 类——**府界、府城、府名、战线呼吸线**显现（`game.js:2342`）。
- `s ≥ 2.9`：加 `z-fu2` 类——**省名淡出**、府名小字层显现（`game.js:2342`，`game.js:2155-2206`）。

即：省 mask → 府多于放大后揭示的多层，是「一张底图 + 分级揭示」而非多张图切页。

### 数量实测（Node 沙箱载入源文件后点算）

| 数据 | 实测 | 证据 |
|---|---|---|
| `MAP_REGION_NAMES`（含 index0 空位） | **48** | `mapdata.js:8-55` |
| `MAP_REGION_KINDS` | **48**（与 NAMES 逐项对齐） | `mapdata.js:58` |
| `MAP_REGION_BBOX` | **47** | `mapdata.js:59` |
| `PROV_PATHS`（行省热区） | **16** | `mapdata.js:60` |
| `PROV_LABELS` | **16** | `mapdata.js:61` |
| `FOREIGN_PATHS`（外国热区） | **31** | `mapdata.js:62` |
| `FOREIGN_LABELS` | **31** | `mapdata.js:63` |
| `FOREIGN_INFO`（含别名 建州/苦夷岛） | **33** | `mapdata.js:64` |
| `PROV_DATA`（省档） | **18** | `mapdata.js:65` |
| `FOREIGN_MEN` / `FOREIGN_MEN_NM` | 22 键 / 2 键 | `mapdata.js:85-111` / `113-116` |
| `FU_META` 府条目 | **300** | `mapfuxian.js:4` |
| `FU_PATHS` 府界路径 | **300**（键集与 FU_META 完全一致） | `mapfuxian.js:2` |
| `FU_SEED` 府治种子点 | **300**（键集与 FU_META 完全一致） | `mapfuxian.js:3` |
| `FU_MARKERS` 名镇点 | **8** | `mapfuxian.js:5` |
| `FU_FRONTIER`（战线府→邻国） | **11** | `mapborders.js:6` |
| `WAR_STAGE_FU`（战役阶段→府） | **11** 战 | `data.js:1570-1582` |
| `FRONTIER_TOWNS`（九边） | **9** 镇 | `data.js:3383-3402` |
| `FRONTIER_VICEROYS`（总督） | **2** | `data.js:3403-3408` |

**一致性核对**：`MAP_REGION_NAMES.length=48`、`KINDS` 亦为 48，`mapdata.js:56-57` 注释自述「48 区 48 类逐一对齐」，并指出旧表 46 项曾错位两处（叶尔羌误标 prov、琼州/丹老缺类）。`MAP_REGION_BBOX` 只有 47 项但有 48 个 region——差 1 项（对照 NAMES 无缺类名；index0 为空串不算，故 48 名字 − 1 空 = 47 有效区，与 BBOX 47 相符）。

---

## 2. 逐文件分析

### 2.1 `mapdata.js`（117 行 / 90,938 字节）— 区域基础数据表

**职责**：纯数据文件，无函数。定义整张舆图的尺寸、贴图、命中模式，以及省/国/府三级的静态几何（热区 path、标签锚点、bbox）与玩法档（`PROV_DATA`、`FOREIGN_INFO`）。加载序第一（`00-OVERVIEW.md:22`）。

**关键结构**：

- 常量与尺寸：`mapdata.js:2-7`（见 §1）。
- `MAP_REGION_NAMES`（`mapdata.js:8-55`）：48 项，index0 为 `""`，其后依次 15 个明行省（1~15）→ 辽东（16）→ 诸外国/部族（17~45）→ 叶尔羌（44）、奥斯曼（45）→ 琼州（46）→ 丹老（47）。
- `MAP_REGION_KINDS`（`mapdata.js:58`）：与 NAMES 同序，取值 `"prov"`/`"foreign"`；对照注释（`mapdata.js:57`）1~15 行省=prov、16 辽东=foreign、44 叶尔羌/45 奥斯曼=foreign、46 琼州=prov、47 丹老=foreign。
- `MAP_REGION_BBOX`（`mapdata.js:59`）：`{名:[x0,y0,x1,y1]}`，47 项，供 `map-hit.js` 点空时吸附。
- `PROV_PATHS`（`mapdata.js:60`）：16 项行省热区 SVG path（`M…L…Z`）。
- `PROV_LABELS`（`mapdata.js:61`）：16 项省名锚点 `{名:[x,y]}`（`丙` 含 `京师(北直隶)` 特例，渲染时替换为「北直隶」，`game.js:2145`）。
- `FOREIGN_PATHS`/`FOREIGN_LABELS`（`mapdata.js:62-63`）：31 项外国热区/标签。
- `FOREIGN_INFO`（`mapdata.js:64`）：33 项外国档（含别名补写，见下）。
- **`PROV_DATA`（`mapdata.js:65`）：18 项省档**，字段表见下（本分册重点）。
- 空占位：`RIVER_PATHS={}`、`RIDGE_LINES={}`、`WALL_PATH=''`、`TOWN_PTS={}`、`BOAT_PTS=[]`（`mapdata.js:66-71`）；`CITY_PTS` 只有京师、南京两点（`mapdata.js:70`）——**河流/山脊/长城/城镇均未启用**。
- `EXTRA_LABELS`（`mapdata.js:73`）：`（建州）（李朝）（卫藏）（大越）` 四个附注小字。
- `MAP_OVERLAY_LABELS=true`（`mapdata.js:75`）——叠字开关；`NORTH_BG=''`（`mapdata.js:76`）。
- **别名补写逻辑**（非数据）：`mapdata.js:77-82` 若 `FOREIGN_INFO['建州']` 缺失则以「后金」深拷贝补之；「苦夷岛」补自「苦夷」。这是 FOREIGN_INFO 33 项 > FOREIGN_PATHS 31 项的原因。
- `FOREIGN_MEN`（`mapdata.js:85-111`）：彼邦人物表 `{邦名:[{n:姓名,t:身份简注}]}`；`FOREIGN_MEN_NM`（`mapdata.js:113-116`）为南明残局专用班底。

**PROV_DATA 单条目完整字段表**（`mapdata.js:65`，实测 object 键）：

| 字段 | 类型 | 含义 | 样本（京师/陕西/辽东/琼州） |
|---|---|---|---|
| `pop` | string | 户口（含「万」字，展示用） | `"1200万"` / `"1000万"` |
| `morale` | number | 民心（0-100） | `60` / `38` |
| `unrest` | number | 动乱（0-100） | `35` / `93` |
| `fort` | number | 城防（雨季 `zx` 可 +0.5 至 10，`fuxian.js:295-297`） | `9` / `7` |
| `disaster` | string\|null | 灾种 | `null` / `"旱灾"` |
| `tax` | string | 税基（展示串） | `"85万石"` / `"95万石"` / 辽东 `"薄"` |
| `troops` | string | 驻军简述（展示串，非结构化） | `"京营三大营 10万（缺额过半）"` |
| `desc` | string | 志略文本 | — |
| `disasterLv` | string\|可选 | 灾情等级 | 仅陕西 `"严重"` |
| `offmap` | bool\|可选 | 是否不在舆图单独设色块 | 台湾府 `true`；辽东 `false` |
| `lostAtStart` | bool\|可选 | 开局即失地 | 仅辽东 `true` |
| `parent` | string\|可选 | 政区归属（点选映射到母省） | 仅琼州 `"广东"` |

> 18 项 `PROV_DATA` 键：`京师(北直隶)|南直隶|山东|山西|河南|陕西|四川|湖广|江西|浙江|福建|广东|广西|云南|贵州|辽东|台湾府|琼州`。
> 注意 `PROV_DATA`（18）> `PROV_PATHS`（16）：多出的 `辽东`（外国色块、开局失地）、`台湾府`（`offmap:true`，注释 `mapdata.js` 中「舆图不单独设省色块」）不在省热区表内——**数据档与可视化热区是两套**，`PROV_DATA` 是玩法档（可含不可点区），`PROV_PATHS` 才是可点省块。琼州二者都有，且 `parent:"广东"` 把治权并回广东。

**接口**：无导出函数；所有 `const` 为全局（无 IIFE 包裹），供 `map-hit.js`/`fuxian.js`/`game.js` 直接引用（如 `typeof MAP_REGION_NAMES!=='undefined'`，`map-hit.js:16`）。

### 2.2 `map-hit.js`（483 行）— mask 命中与高亮着色

**职责**：把 `MAP_MASK` 解码成「R 通道=id」的像素数组，提供省/国级命中（`idAt`/`regionAt`）、坐标换算（`clientToMap`/`frameOf`），并把命中结果落成高亮/藩属色/失土色的 SVG image 图层。IIFE 导出为全局 `MapHit`（`map-hit.js:464-482`）。

**关键结构**：

- `state`（`map-hit.js:6-13`）：`ready`/`loading`/`data`（`Uint8Array` 长 W*H）/`hoverId`/`selId`/`hlCache`（id→canvas）。
- `loadMask()`（`map-hit.js:22-53`）：`new Image()` → canvas → **`getContext('2d',{willReadFrequently:true})`**（`map-hit.js:33`）→ `getImageData`（`map-hit.js:35`）→ 抽 R 通道进 `Uint8Array`（`map-hit.js:37`）。
- `idAt(x,y)`（`map-hit.js:55-61`）：边界裁剪后 `return state.data[y*W()+x]|0`。
- `regionAt(x,y)`（`map-hit.js:73-98`）：先 `idAt`；命中为 0（点空）时走 **bbox 最近吸附**——`SNAP_EXTRA` 白名单半径 `{琉球:64,苦夷:40,台湾:34,满剌加:30,苏门答腊:30,爪哇:30,渤泥:30,丹老:30,琼州:30}`（`map-hit.js:81`）；面积 `w*h>3600` 的大区无白名单则 `lim=0` 不吸附（`map-hit.js:86`），小区 `lim=max(24, extra)`。这是 v152 修「蕞尔小邦点不中」、v169 修「琉球列岛点岛间海水没反应」（`map-hit.js:76-79` 注释）。
- **坐标换算三级回退 `clientToMap`**（`map-hit.js:135-192`）：
  1. 优先用渲染同步的 `svg._view = {s,tx,ty}` 自算（`map-hit.js:138-150`）；`sliceK` 认 `slice` 裁切（`map-hit.js:127-131`），`toLayoutPt` 反解假横屏旋转（`map-hit.js:120-126`）。
  2. 回退 `#vp` 的 `getScreenCTM`（`map-hit.js:151-167`）。
  3. 再回退手工 letterbox + 正则解析 `translate(...)scale(...)`（`map-hit.js:168-191`）。

```js
// map-hit.js:135-150（第一级：与渲染同源自算）
function clientToMap(svg, clientX, clientY) {
  if (!svg) return null;
  const v = svg._view;
  if (v && v.s > 0) {
    try {
      const f = frameOf(svg);
      if (f && f.width > 0 && f.height > 0) {
        const vbW = W(), vbH = H();
        const k = sliceK(svg, f.width, f.height);
        const ox = (f.width - vbW * k) / 2, oy = (f.height - vbH * k) / 2;
        const lp = toLayoutPt(f, clientX, clientY);
        const vx = (lp[0] - f.left - ox) / k, vy = (lp[1] - f.top - oy) / k;
        return [(vx - v.tx) / v.s, (vy - v.ty) / v.s];
      }
    } catch (_) {}
  }
  // …getScreenCTM → 手工 letterbox 兜底
```

- `frameOf(svg)`（`map-hit.js:104-119`）：量不变的 `.map-safe-matte` 盒（`map-hit.js:107`），并反解 `fake-land`/`fake-port` 旋转（`map-hit.js:110-118`）。
- 高亮层 `ensureHighlightLayer`（`map-hit.js:194-213`，`#mapHitHighlight`，opacity 0.42）；藩属色层 `ensureDominionTintLayer`（`map-hit.js:215-233`，`#mapDominionTint`）——两层都用 `vp.insertBefore(img, .map-hotspots)` 插到底图之上、标签之下（`map-hit.js:208-210`）。
- `paintDominionTint`（`map-hit.js:236-281`）：按 statuses 逐像素刷明橙色（annexed `[198,145,102,210]`）。
- `buildHighlightCanvas`（`map-hit.js:283-319`）：**只扫 bbox±2 范围**（`map-hit.js:298-304`）生成整块压暗色 `[42,16,8,255]` 的 canvas，缓存进 `hlCache`（`map-hit.js:317`）。
- `bindMapHits`（`map-hit.js:358-462`）：挂 `mousemove`/`mouseleave`/`click`；点击判定 `hitFromEvent`（`map-hit.js:388-429`）先自算、再 CTM、再 `clientToMap`；**双开防护**：`window._mapMoved` 180ms 内、`window._mapTapAt` 500ms 内忽略合成 click（`map-hit.js:454-455`，v201 修触屏「点一次开两次」）。
- `idByName`（`map-hit.js:351-355`）：线性查 `MAP_REGION_NAMES` 反查 id。

**接口**（`MapHit` 导出，`map-hit.js:464-482`）：`load/idAt/regionAt/nameOf/kindOf/idByName/clientToMap/frameOf/toLayoutPt/sliceK/bindMapHits/setHover/setSelected/clearSelected/paintHighlight/paintDominionTint/state`。

### 2.3 `mapfuxian.js`（6 行 / 265KB）— 府级细化数据（生成器产出）

**职责**：**生成器产出、勿手改**（`mapfuxian.js:1`）——与群雄 `_seed-tmp` 生成链同构。提供 300 个府/州/卫/堡的 SVG 边界、治所种子点、元数据。文件只有 5 条有效行 + 空行（因每条 `const` 是单条超长行）。

- `mapfuxian.js:1`：头部注释原文——「**点位经 TPS 经纬度标定，府界在母省蒙版内生成，物理不可出省**」。即：府治点位由 TPS（薄板样条）把经纬度标定到 1536×1024 舆图坐标；府界多边形在**母省 mask 内**裁剪生成，故府界天然不出省（与 §3 的「府变色跟随母省」互为设计闭环）。
- `FU_PATHS`（`mapfuxian.js:2`，193,114 字节，**300 条**）：`{府名:"M…L…Z"}` 府界 path。
- `FU_SEED`（`mapfuxian.js:3`，6,149 字节，**300 条**）：`{府名:[x,y]}` 府治种子点（如 `"顺天府":[1000.8,371.7]`）。
- `FU_META`（`mapfuxian.js:4`，39,917 字节，**300 条**）：元数据，**字段 `kind,parent,disp,seat,modern,counties,note,c`**：
  - `kind`：府/直隶州/军民府/土司/卫城/…（实测分布见下）
  - `parent`：**母省**（布局/变色归属的唯一依据）
  - `disp`：显示名；`seat`：治所；`modern`：今地；`counties`：辖县串（`；`/`：`/`、` 分隔，供 `fuxian.js` 拆知县名录）
  - `note`：志略；`c`：府界填充色（如 `"rgba(142,168,192,0.30)"`）
- `FU_MARKERS`（`mapfuxian.js:5`，8 条）：名镇点 `{名:[x,y,注]}`——山海关、张家口、临清、景德镇、佛山镇、汉口镇、朱仙镇、嘉峪关。

**`kind` 分布实测**（Node 载入点算，共 300）：`府:147`、`直隶州:21`、`军民府:6`、`土司:9`、`卫城:11`、`都司治:1`、`千户所城:1`、`所城:1`、`堡城:2`、`囤粮岛:1`、`堡群:1`、`海岛军镇:1`，其余 100 条为外国府（朝鲜 8、日本 12、安南 3 支系共 9、暹罗 5、缅甸 5、阿拉干 1、莫卧儿 12、奥斯曼 8、萨法维 6、俄罗斯 6、西班牙 2、葡萄牙 2、荷兰 1、亚齐 1、漠南蒙古 4、喀尔喀 3、卫拉特 4、后金 3、东海女真 3、野人女真 3）。

**母省分布实测**（`FU_META[].parent` 计数）：明行省中四川府数最多 22、南直隶 18、云南 18、湖广 17、辽东 15、江西 13、浙江/广西/贵州各 11、京师 10、广东 10；外国亦有府（后金 7、朝鲜 8、日本 12、安南 9、莫卧儿 13 等）——**府层不止覆盖明土，外国同样有府条目**，这是外国府也能点开府志（`fuxian.js:221-241`）的前提。

**接口**：全局 `const`（`FU_PATHS`/`FU_SEED`/`FU_META`/`FU_MARKERS`），供 `fuxian.js`、`game.js`、`warzone.js` 直接引用。

### 2.4 `fuxian.js`（466 行）— 府级交互层

**职责**：把 `FU_PATHS` 解析成多边形，做点内判定与命中吸附（`fuAtPoint`），驱动「府情卡」弹窗（府志/治理/驻军/迁转）、府政动作、府驻军季弹压、缇骑、族势联动。IIFE 导出多个全局函数（`fuxian.js:455-465`）。

**关键结构与源码**：

- `fuPolys()`（`fuxian.js:5-23`）：正则 `/-?[\d.]+/g` 抽数控点建 `pts`，同时算 bbox（`bx0..by1`）与 `parent`（取自 `FU_META`），惰性缓存 `_fuPoly`。
- `inPoly(c,x,y)`（`fuxian.js:24-32`）：先 bbox 排除，再**射线法**（odd-even）：

```js
// fuxian.js:24-32
function inPoly(c, x, y) {
  if (x < c.bx0 || x > c.bx1 || y < c.by0 || y > c.by1) return false;
  const pts = c.pts; let odd = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) odd = !odd;
  }
  return odd;
}
```

- **`fuAtPoint(x,y,parentHint,tol)`（`fuxian.js:33-72`）**：本项目府级命中核心补丁。
  - **容差屏幕化**：`const TOL = (typeof tol==='number'&&tol>0)?tol:10;`（`fuxian.js:37`）。注释（`fuxian.js:35-36`）说明 v197——死 10 图素在竖屏满放约 11 屏素下指尖屡屡点空；调用方按 **26 屏素折算图素**传入（见宿主 `game.js:2540`、`game.js:2999-3001`）。
  - **命中 ∪ 种子取最近**：v165 因手绘府多边形互相重叠、且苏州府等被压成细条不含府治，改「第一个包含点」为「命中多边形 ∪ 邻近种子(≤10) 组成候选，取种子最近者」（`fuxian.js:38-64`）：

```js
// fuxian.js:33-72（节选）
function fuAtPoint(x, y, parentHint, tol) {
  if (typeof x !== 'number' || !isFinite(x)) return null;
  const TOL = (typeof tol === 'number' && tol > 0) ? tol : 10;
  const all = fuPolys();
  const seedOf = n => (typeof FU_SEED === 'object' && FU_SEED) ? FU_SEED[n] : null;
  const nearestBySeed = (names) => {            // 候选中取种子最近者
    let best = null, bd = 1e18;
    for (const n of names) {
      const s = seedOf(n);
      const d = s ? (s[0]-x)*(s[0]-x) + (s[1]-y)*(s[1]-y) : 1e17;
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  };
  const candsOf = (parentMatch) => {            // 命中多边形 ∪ 邻近种子(≤TOL 方框)
    const set = new Set();
    for (const c of all) if ((c.parent === parentHint) === parentMatch && inPoly(c, x, y)) set.add(c.n);
    if (typeof FU_SEED === 'object' && FU_SEED) {
      for (const n of Object.keys(FU_SEED)) {
        const s = FU_SEED[n];
        if (Math.abs(s[0]-x) <= TOL && Math.abs(s[1]-y) <= TOL) {
          const p = (FU_META[n] || {}).parent;
          if ((p === parentHint) === parentMatch) set.add(n);
        }
      }
    }
    return [...set];
  };
  if (parentHint) { const hit = nearestBySeed(candsOf(true)); if (hit) return hit; }   // 优先同母省
  const hit2 = nearestBySeed(candsOf(false));                                          // 再退全量
  if (hit2) return hit2;
  return null;
}
```

  - **母省优先**：`parentHint` 存在时先在同省候选取最近，避免吸附到邻省府（`fuxian.js:65-71`）。
- 归属与府志：`_mingOwned`（`fuxian.js:81-89`）判定「是否明土」——`fuOwn` 为 `qing/daxi/lost` 即非我土；v227b 补 `lost` 沦陷位（`fuxian.js:84`）。`showFuZhi`（`fuxian.js:130-252`）渲染府情卡，分支：明固有的「府治」面板（治理/驻军/户口/士绅/僚属/知县名录，`fuxian.js:150-194`）、沦陷府（复辽/收复/克复入口，`fuxian.js:195-210`）、内附羁縻府（`fuxian.js:211-220`）、外国府（母国虚实 + 出兵，`fuxian.js:221-241`）。
- 府级数据卡惰性入档 `ensureFuData`（`fuxian.js:104-128`）：从 `FU_META.counties` 与 `_fuHash(name)` 派生 `{pop,grain,gentry,staff,mags}` 存入 `S.fuData`（**不预生成，首次点开才生成并入档**）。
- 府政动作 `fuAct`（`fuxian.js:255-337`）：`qn`(劝农)/`zai`(赈灾)/`zx`(缮城)/`gar+`/`gar-`；效果**作用于母省**（如 `pd.morale+=1`、`pd.unrest-=1`、`pd.fort+=0.5`），按府冷却 `S.fuCd`（`fuxian.js:264-266`）——注释「府政皆小政，成效归于母省」（`fuxian.js:194`）。
- 府驻军季弹压 `fuSeasonTick`（`fuxian.js:340-358`）：挂 `endSeason`，各府 `fugar_` 部队每四千一重、至二重，降母省动乱（`fuxian.js:351-353`）。
- 族势统一（`fuxian.js:386-430`）：`fuClanSync/Shift/Drift`——**府为主体，省为各府之镜像**（`fuClanSync` 把诸府 gentry 均值回写省 `pd.clan`，`fuxian.js:411-413`），v241 修「省削府不动」。
- 官员：`fuOffArrestAsk/fuOffReplace/fuOffRecall`（`fuxian.js:361-453`）——知府锁拿/撤换/内召。

**接口**（`fuxian.js:455-465`）：`fuAtPoint/showFuZhi/fuAct/fuSeasonTick/ensureFuData/fuOffArrestAsk/fuOffReplace/fuOffRecall/fuClanSync/fuClanShift/fuClanDrift`。

### 2.5 `mapborders.js`（7 行 / 62,475 字节）— 三级边界

**职责**：离线「栅格裂缝法」生成的**三条边界路径**，勿手改（`mapborders.js:1`）。

- `mapborders.js:1-3` 头注：「单线 by construction。PROV_BORDER=省界/明外政治界；NAT_BORDER=国与国共享界。**仅 z-fu 视图显现**，配 casing（地色宽衬线）压盖府网细线毛边。FU_FRONTIER=战线府→相邻敌国，供战线呼吸」。
- `PROV_BORDER_D`（`mapborders.js:4`，16,787 字节）：省界/明外政治界 path。
- `NAT_BORDER_D`（`mapborders.js:5`，45,310 字节）：国与国共享界 path。
- `FU_FRONTIER`（`mapborders.js:6`，11 项）：`{府名:[邻国,…]}`，如 `"沈阳中卫":["后金","察哈尔部"]`，`"皮岛（东江）":["后金"]`——供 `game.js` 生成「战线呼吸」独立 path（`game.js:2133-2136`）。

> **实际变量名说明**：任务清单写 `PROV_BORDER`/`NAT_BORDER`，源码中实际为带 `_D` 后缀的 `PROV_BORDER_D`/`NAT_BORDER_D`（`mapborders.js:4-5`）；宿主引用亦用带后缀名（`game.js:2235-2236`）。此差异已记录，非缺陷。

> **三线的渲染用途**（`game.js:2215-2236`）：v165 起不再用阈值法抑制府界段，改由 CSS 在 `z-fu` 时给省/国热区平涂羊皮纸色（盖掉底图省界/地名鬼影），府网格全量绘制、跨省边重合后全省界/国界由府网格单线呈现；`PROV_BORDER_D`/`NAT_BORDER_D` 以 `-c`（casing 宽衬线）+ 本体双 path 叠绘（`game.js:2235-2236`）。

### 2.6 `frontier.js`（375 行）— 九边防务 + 缇骑驻府

**职责**：九边军镇的**人事**层与季结效果；缇骑（厂卫）驻府监察/细作。**注意：这不是「边关几何」文件**，而是九边镇→行省效力映射的玩法模块；几何边界在 `mapborders.js`、战线在 `warzone.js`+`FU_FRONTIER`。

- 数据来源（`frontier.js:9-12`）：`FRONTIER_TOWNS`（9 镇，`data.js:3383-3402`：辽东镇/蓟镇/宣府镇/大同镇/山西镇/延绥镇/宁夏镇/固原镇/甘肃镇，每镇 `{id,name,seat,provs,war,needLiao?,desc}`）、`FRONTIER_VICEROYS`（2 总督，`data.js:3403-3408`：三边/蓟辽，各辖数镇）、`FRONTIER_PAY`（缺俸，`data.js:3410`）。
- 镇→省映射 `townOfProv`（`frontier.js:15-19`）；四缺 `SLOT_NAME={zb:镇守总兵,fb:协守副将,nc:镇守太监,bd:整饬兵备道,du:总督}`（`frontier.js:61`）。
- 选任池 `poolOf`（`frontier.js:35-59`）：文/武/宦分池、品级闸（总督须三品以上，`frontier.js:41-47`）。
- 任命/罢黜/召还（`frontier.js:73-144`）；面板 `showFrontier`（`frontier.js:147-193`）。
- **季结 `garrisonTick`（`frontier.js:196-258`）**：亡故/系狱者自动出缺（`frontier.js:202-208`）；总兵在镇按其才略降防区动乱、增驻军补给（`frontier.js:226-244`）；镇守太监数≥2 则厂卫耳目渐长但文官离心（`frontier.js:248-253`）；俸禄从国库/内帑支销（`frontier.js:254-257`）。
- 出征胜算联动 `_frontierWarBonus`（`frontier.js:261-276`，≤0.09）、`_sanbianVicBonus`（`frontier.js:280-285`）。
- **缇骑**（`frontier.js:287-374`）：`TIQI_CAP=5`（`frontier.js:288`）；`tiqiSend`（`frontier.js:292-309`）驻明府=`watch`（监察守令）、驻敌境=`scout`（细作，解锁 `fogLift[母省]`、须耳目≥20）；`tiqiTick`（`frontier.js:321-360`）季费内帑、母省沦陷即撤还、驻府兼压缙绅族势（`frontier.js:338-343`）。

### 2.7 `warzone.js`（221 行）— 战争纵深

**职责**：敌骑入边、流寇窜扰、诸军合围、督师才略、占府变色/克复。头注 5 点（`warzone.js:1-9`）。

- `_warzoneEncircleBonus(tid)`（`warzone.js:16-26`）：战区父区 `xiParents` 内我实控府占比→出征胜算（**至多 +8%**，`warzone.js:24`）。
- `_wzFlipFu(prov,holder,n,report)`（`warzone.js:30-48`）：**占府变色**——随机抽 n 个本省未克之府，`S.fuOwn[f]=holder; S.fuRaided[f]=holder`，写季报（`warzone.js:39-43`）。
- `fuRaidRecover(name)`（`warzone.js:50-89`）：本省驻军（≥1.5 万）兴师克复陷府，胜则复土（`warzone.js:69-77`）。
- 季末 `warzoneTick(report)`（`warzone.js:92-220`）五段：① 敌骑入边（`warzone.js:98-145`，虚镇才入、历史大入之年 1634/36/38/42 频率×1.9，`warzone.js:110-111`）② 流寇窜扰（`warzone.js:147-165`）③ 督师才略（`warzone.js:167-186`）⑤ 贼绝自复（`warzone.js:188-219`，敌方失根本则义民自复，只扫 `fuRaided` 之府）。
  - 注意②③⑤有、④缺：头注列「四」为督师才略、实际代码顺序为 ①②④段注释错位（源码段注释依次「一/二/四/五」，无「三」段——三即 `_warzoneEncircleBonus` 函数，非季结段）。此注释编号错位为源码实况（`warzone.js:97,147,167,188`），非本分册笔误。

---

## 3. 数据流与调用链

```
                    mapdata.js（静态几何 + 玩法档）
   MAP_MASK ──► map-hit.js: loadMask() 抽 R 通道 ► state.data(Uint8Array)
                        │
        ┌───────────────┼───────────────────────────────┐
        ▼               ▼                               ▼
  idAt/regionAt     buildHighlightCanvas            paintDominionTint
 （省/国命中）      （高亮图层,hlCache）           （藩属橙层）
        │                                                │
   命中 (name,kind)──► game.js onPick/onHover ──► showProv / selectForeign / 府志
        │
   z-fu(≥1.9) 且点名到省 ► MapHit.clientToMap ► fuAtPoint(x,y,parentHint,26/屏素)
        │                        │
        │                 FU_PATHS┤FU_SEED（mapfuxian.js）
        │                        ▼
        │                  fuxian.js: fuPolys→inPoly（几何）∪ 邻近种子 → 最近者
        ▼
   showFuZhi（府情卡）► fuAct（府政,作用母省）/fuSeasonTick（府驻军季弹压）
```

**逐节点证据**：

1. **省 mask → 命中**：`MapHit.load()` 由宿主在 `z` 图层构建时调用（`game.js:2968-3001`：`maskHitMain` 判定后 `MapHit.load().then(...)`）；命中回调 `onPick(name,kind)` 在 `game.js:2992-3001` 绑到 `bindMapHits`。
2. **命中 → 府命中（仅放大态）**：宿主点击路径在 `game.js:2534-2540`——`svg.classList.contains('z-fu')` 时，先 `MapHit.clientToMap` 拿地图坐标，再 `fuAtPoint(pt[0],pt[1],hit.dataset.prov||hit.dataset.f, 26/_zoomScale())` 判定府；命中则 `showFuZhi`，否则回落省/国面板。`_zoomScale()` 见 `game.js:2412-2420`。
3. **mask 兜底命中路径**：`bindMapHits` 的 `onPick`（`game.js:2992-3001`）内同样先试府志（tol 用 `26/(_k*_v.s)`，`game.js:2998-3001`）。
4. **变色分三色体系**（均在 `state.data` 上逐像素重绘成 SVG image）：
   - 藩属/直辖橙层 `MapHit.paintDominionTint`（`map-hit.js:236-281`，宿主调用 `game.js:2984`）。
   - **失土变色** `paintLostTint`（`game.js:12478-12514`）：寇据=灰褐 `[110,84,62,200]`、虏踞=暗青 `[64,74,84,205]`，`lostTo` 由 `MAP_REGION_NAMES.indexOf(n)` 映射到 id（`game.js:12502-12505`）。
   - 府级 `fu-fill`（`game.js:2110-2131`）：明土实色描金、虏占 `hatchLost` 纹理、寇占 `hatchDaxi` 纹理、灾府焦土色罩层。
5. **府变色跟随母省（物理不可出省的闭环）**：
   - `fuListOf(parent)`（`game.js:4742-4747`）按键取某母省全部府。
   - `fuSetProv(prov,own)`（`game.js:4750-4771`）：全省之府整体易帜/归治（`own=null` 归常），陷落时汇总守臣殉/逃/降一次统算（`game.js:4764-4768`）。
   - `fuWarStageFlip`（`game.js:4773-4787`）/`fuWarXi`（`game.js:4789-4812`）：战役阶段克府 → 府变色来归；全定传檄诸府倒戈（`xiParents` 余府连片，`game.js:4801`）。阶段→府映射 `WAR_STAGE_FU`（`data.js:1570-1582`）。
   - `fuOwnInit`（`game.js:4815+`）：开局/读档时按当前省失土状态**物化重算** `S.fuOwn`（省陷于虏/寇→府从之），`fuCap`（克复凭据）不动（`game.js:4813-4831`）。这是「府是省的下属、省变府随」的唯一真相源 `S.fuOwn`。
6. **战线呼吸**：`FU_FRONTIER`（`mapborders.js:6`）→ `game.js:2133-2136` 把「明土之府且贴犹存之敌」的府界段收进 `frontier[]` → 生成 `.fu-frontier` 独立 path（`game.js:2220`）→ 剥进 `#decorSvg` 合成层呼吸动画（`game.js:2225-2227`）。
7. **季结挂载**：`fuSeasonTick`（府驻军，`fuxian.js:340`）、`garrisonTick`（九边，`frontier.js:196`）、`warzoneTick`（战区，`warzone.js:92`）、`tiqiTick`（缇骑，`frontier.js:321`）均以 `endSeason` 的季报节点形式运行（`00-OVERVIEW.md:83-84` 管线中「府驻军 fuSeasonTick / 九边 garrisonTick」；软挂载 `typeof xxTick==='function'`）。

**数据真相分层总结**：省/国静态几何 = `mapdata.js`；省/国**归属**真相源 = `game.js` 的 `S.provinces[].lostTo/occupied/daxi`；府归属真相源 = `S.fuOwn` + 克复凭据 `S.fuCap`；命中 = `map-hit.js`（省）+ `fuxian.js`（府）；府几何/点位 = `mapfuxian.js`（生成器产出）。

---

## 4. 对《群雄》的参考点（尤其府级细化三层可移植性）

群雄现行是「mask/罩影」方案，`00-OVERVIEW.md:159` 已确认与 `map-hit.js` 同源。逐条给出可移植性判断：

1. **府级细化三层链（生成器 → 路径+种子 → 点内判断）可直接移植**——这是本作相对群雄「做得更好」的核心。
   - 生成器：`mapfuxian.js` 头部即标「生成器产出勿手改」（`mapfuxian.js:1`），与群雄 `_seed-tmp` 生成链（`AGENTS.md`「生成物不要手改」条）同构；群雄若引入府界，**应同样走生成器**，产出 `FU_PATHS/FU_SEED/FU_META` 三件套（键集严格一致，本作实测 300/300/300 完全对齐）。
   - 交互层 `fuxian.js:5-72` 的 `fuPolys/inPoly/fuAtPoint` 是**纯几何、零 DOM**，可几乎原样移植（群雄规则层本就要求零 DOM，见 `AGENTS.md`「规则层零DOM」）。落地只需把 `FU_PATHS/FU_SEED/FU_META` 换成群雄生成器的产物名。
2. **两条实战补丁值得照抄**（均为「玩家点不中/点错」倒逼出的修正，非理论设计）：
   - **容差屏幕化**（`fuxian.js:33-37` + 宿主 `game.js:2540`）：命中容差以**屏幕像素**为基准（26 屏素），再按当前缩放折算成图素。群雄若直接沿用固定图素容差，在小屏满放时会复现「点不到」问题。
   - **命中多边形 ∪ 邻近种子取最近者**（`fuxian.js:38-64`）：手绘/生成多边形会重叠、细条府可能不含自家府治点，只取「第一个包含点」必出错府；改为「多边形命中 ∪ TOL 方框内种子」后取**种子最近者**，并用 `parentHint` 保证优先同母省（`fuxian.js:65-71`）。这条同时解决了重叠误判与点空两个问题，是低成本高收益的补丁。
3. **府变色「物理不可出省」的设计闭环**（`mapfuxian.js:1` 生成约束 + `game.js:4742-4812` 归属重算）：府界在母省 mask 内生成，且归属真相源是 `S.fuOwn`、由省状态物化重算（`fuOwnInit`），因此**不可能出现府与母省归属矛盾**。群雄若有「归属唯一真相源」诉求（`AGENTS.md`：归属唯一真相源 `QX.ownerOf`/`state.territory.owner`），此模式正对味——**府色只是视图，归属仍返回省/单一真相源**，府层不另存 owners。
4. **分级揭示（一张底图 + 缩放门限）**优于多张图切页（`game.js:2342`：`s≥1.9` 出府、`s≥2.9` 出小字/淡出省名）：群雄若加府层，可沿用「同一 viewBox、缩放档切换显示层」而非准备多套位图，节省资产且坐标天然同源。
5. **府政「作用母省 + 按府冷却」**（`fuxian.js:194,264-266`）：府级交互不另起炉灶、效果回写母省、单府冷却防肝。若群雄把地图下钻到府，此轻量策略可避免出现第二套规则/数值（呼应 `AGENTS.md`「不维护第二套规则」）。
6. **缇骑/九边的「点府入口」范式**（`frontier.js:287-374` 从府志卡发起、`fuxian.js:190-192` 挂按钮）：把高级玩法（监察、细作）的**入口下沉到府志卡**，而非单开系统面板——群雄可参考「地图是玩法入口」的组织方式。
7. **不宜照搬处**：`FU_PATHS` 单条 193KB 超长行的数据形态是生成器产物，群雄若需 diff/体积友好，可考虑生成时分块或压缩；`mapdata.js` 中 `PROV_DATA`（玩法档）与 `PROV_PATHS`（热区）分离、且二者数量不一致（18 vs 16），维护时易生歧义，群雄宜统一口径。

---

## 5. 未验证项

1. **`MAP_ID_CHANNEL`（`mapdata.js:4`）运行引用**：定义存在，但在 `map-hit.js`/`fuxian.js`/`game.js` 中未见读取（grep 未命中引用点）。是遗留资产还是别处动态引用——**未验证**。同理 `MAP_IMG`/`MAP_VB` 的宿主引用未逐一坐实。
2. **「TPS 经纬度标定」的具体算法**：仅由生成器头注（`mapfuxian.js:1`）自述，生成器源码本身**不在本 ref 目录**（`FE_PATHS`/`FU_META` 已是产物），故标定误差、控制点数**未验证**。
3. **`FU_META.c` 字段的实际消费点**：字段存在（`mapfuxian.js:4`），府界填充色最终取自 `game.js:2110-2127` 的 `hatchLost/hatchDaxi/rgba(216,152,92,.92)` 逻辑，未见直接读 `FU_META.c`——是否冗余**未验证**。
4. **`frontier.js` 头注与 `warzone.js` 段编号为「四/五」而缺「三」**：已核对源码（`warzone.js:97,147,167,188`）；系「三= `_warzoneEncircleBonus` 非季结段」的注释编排，非缺失代码——已确认，非未验证项，此处仅备注。
5. **`PROV_BORDER_D`/`NAT_BORDER_D` 的生成器**：`mapborders.js:1` 自称「离线栅格裂缝法生成」，生成器源码不在 ref 目录——**未验证**。
6. **外国府（100 条）的完整玩法可用性**：`fuxian.js:221-241` 有外国府分支，但外国府是否均有对应 `FOREIGN_INFO`/战事入口未逐一核——**未验证**（仅确认分支存在）。
7. **性能数字（帧率/内存）**：仅坐实了优化手段（见 §1、下），**无实测 FPS/内存数据**（本任务为纯文档，未跑真实浏览器）。
8. 其余名称差异：任务清单文件名/变量名与实际源码的对应已全部核对；`fuxian.js` 中 `_fuSeizeCalc`、`ensureFuOff`、`FU_TRAIT_TXT`、`_provPop` 等被引用但**定义在本 ref 其他文件**（未逐一定位文件:行号）——**未验证**其定义位置。

### 附：地图交互的明确性能设计（grep 实测命中）

- **`willReadFrequently:true`**（`map-hit.js:33`）：mask canvas 声明频繁读回，避免 GPU→CPU 回读抖动。
- **R 通道一次性提取进 `Uint8Array`**（`map-hit.js:35-38`）：解码一次后所有命中只查数组，不再 `getImageData`。
- **高亮图层缓存 `hlCache`**（`map-hit.js:12,285,317`）：同一 region 的高亮 canvas 只生成一次。
- **bbox 限定扫描**（`map-hit.js:298-304`）：`buildHighlightCanvas` 只遍历 region bbox±2，不扫全图。
- **`getBoundingClientRect` 300ms 缓存**（`map-hit.js:382-392`）：按下/滚轮/捏合/resize 即刻作废（`map-hit.js:384-387`）。
- **命中自算免 `getScreenCTM`**（`map-hit.js:377-379` 注释 + `game.js:2338-2340` 单一事实源 `svg._view`）：省掉每次点选的矩阵求逆，并规避 X5/老内核 CTM 不计 CSS transform 的错判。
- **缩放率 250ms 缓存**（`game.js:2410-2420`）：`getScreenCTM` 会强制重算样式布局，touchmove 一帧几十次必须缓存。
- **拖拽/捏合 rAF 合并 transform**（`game.js:2357-2362`）：每帧只落一次。
- **`panning` 类隐藏全部文字层**（`game.js:2363-2373`）：拖动期间少绘数百个 text，松手 90ms 恢复。
- **装饰层 `#decorSvg` 剥离**（`game.js:2222-2227`）：战线呼吸/选中光圈独立小 SVG 合成层，动画不重绘主图九百元素。
- **失土层签名跳过重绘**（`game.js:12483`）：`sig===window._lostTintSig` 时不重复百万级逐像素扫描。
- 未见 `OffscreenCanvas` / `createImageBitmap` 的使用（grep 无命中）——高亮/变色仍是主线程 canvas + `toDataURL`，属**未用更激进的离屏方案**（可作为群雄进一步优化点）。
