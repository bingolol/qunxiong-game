
### MAP_HEAVY_INK_INTERIOR_COMMANDERIES_20260930（本轮 · opencode）
- 写入范围（独占）：`qunxiong-main-ui.design/preview/sea-parchment-20260930/**` + 本文件我这段。
- 新增/改动：诊断脚本 `generator/diag_interior.py`、`diag_interior_visual.py`、`exp_restore_interior.py`；
  郡层 `generator/build_commanderies.py`、`layers/commanderies.js`、`jun-layer.js`；
  `index.html`（加 2 个 script）、`preview.js`（+郡层调用、focusXY 取景）；
  海浪密度 `generator/plan_wave_density.py`、`sea_waves_asset.js`（BASE 2->8 处）；
  证据脚本 `capture_jun.mjs`、`capture_evidence.mjs`；README §10。
- 禁动并**未动**：生产 `assets/**`、`pages/game-shell.html`、`_seed-tmp/**`、
  正式生成器（wave_motifs.py / gen_v2.py 未改）、玩法/测试/docs、
  主界面 V6 铜框（另一会话独占）。
- 只读取用：生产 `qx-map-data.js`、`map-mask.js`、`qx-map-terrain.png`、`labels-integrated.json`。
- 状态：郡层 3 国样例完成且断言通过；海浪密度 8 处已落图但偏稀疏；
  疆域内山水装饰未做（诊断证明只能新增，已备向 Codex 要无字素材）。
- 明确限制：郡层为**模拟预览**，不含郡级割地/人口/战争/存档逻辑；不宣称生产通过。

### MAP_COMMANDERY_READABILITY_WAVE_RHYTHM_20260930（同轮续 · opencode）
- 改动：`generator/build_commanderies.py`（附岛归属/飞地判据/10国/导出 QXLAB_BLOCKS）、
  `generator/build_composition.py`（alpha gamma 提中间调）、`generator/plan_wave_density.py`
  （墨迹级落点判据、修 avoid 坐标错位）、`layers/commanderies.js`（重生成）、
  `jun-layer.js`（non-scaling-stroke 2px + 字框 mask + fitBox）、
  `preview.js`（st.fit / nation fade）、`sea_waves_asset.js`（BASE/ASPECT/DENSITY/st_multiply 提前）、
  `capture_jun.mjs`（郡名视口断言 + 笔宽断言 + 10 国样例）、README §10.6、WAVE-ASSET-BRIEF §10.7。
- 禁动并**未动**：生产 assets/pages、`_seed-tmp`、正式生成器、玩法/测试/docs、
  主界面 V6（他人独占，177 个 V5 改动均非本会话写入）。
- 状态：郡层 10 国 + 取景/笔宽/挖字/淡出全部断言通过；**海浪 1× 全图仍不可见**，
  已排除参数四方向，结论为素材细线密度问题，已在 WAVE-ASSET-BRIEF §10.7 提无字素材需求。
- 模拟限制：郡层为预览，不含郡级割地/人口/战争/存档；未接生产。

### MAP_INTERIOR_MOUNTAIN_ASSET_20260930（同轮续 · opencode）
- 新增：assets/terrain/mountain-source.png（只读复制）、mountain-ink.png + -a/-b.png（只抽墨线）、
  layers/terrain-decor.js、terrain-decor-layer.js、generator/probe_mountain.py、
  build_terrain_decor.py、diag_mountain_fit.py、capture_mountain.mjs；
  改：index.html（+2 script）、preview.js（+QXDECOR.append，在海浪之前）。
- 禁动并**未动**：生产 assets/pages、`_seed-tmp`、正式生成器、玩法/测试/docs、主界面 V6。
- 落笔：吐蕃 2 组（170×74 / 170×79）；秦 0 组（空间约束已量化：可用 6879px/22%，
  w280..110 全扫均 0 落点，需更小的单峰山单元）。
- 未完成（已在 README §10.9 列明，不假装完成）：真实缩放档位证据、国名渲染层改造、
  附岛来源映射核对、郡名像素级可读性、粗笔墨浪待供。

### MAP_REAL_ZOOM_IMPLEMENTATION_20260930（同轮续 · opencode）
- 改：preview.js（st.fitBox 独立开关 + ZOOMS[1,1.5,2,3,4,6] + bindZoom 滚轮 + zoomStep
  + washCanvas() 抽出 + washURLAdaptive() 真实国名缩放，**删除纸色光斑 appendNationFade**）、
  jun-layer.js（阈值逐级出现 + 郡名屏幕尺寸稳定 + THRESH 导出）、
  capture_zoom.mjs（新）。
- 禁动并**未动**：生产 assets/pages、qx-map.js、_seed-tmp、生成器、玩法/测试/docs、主界面 V6。
- 实测：6 档 viewBox 全变（470→78.3）；郡界 1.5× 起、郡名 2× 起；郡名屏幕高恒 21.21px
  （极差 0）；郡线 2px < 国界 5.4px；错误 0。
- 未完成：国名缩放的逐像素「不擦地形」证明、含国名的取景截图、郡名人工可读性、
  附岛原 mask 来源映射。已在 README §10.10 标注，不假装完成。

### MAP_ZOOM_COUNTRY_IDENTITY_EVIDENCE_20260930（同轮续 · opencode）
- 修 bug：preview.js（st.fitActive 每次复位 —— 原为空转兜底，导致跑过 fit 后
  focusXY 永久失效、视口落到区域中心；washURLAdaptive 改用 alpha==255 统一提取/擦除，
  修掉生产字浅色光晕残留的奶白鬼影；新增 __countryInfo/__ridAt/__washOutsideDiff）；
  build_commanderies.py（island_provenance 原 mask 来源映射 + 3 条 assert，修正主块判据）。
- 新增：capture_identity.mjs、verify_glyph_scale.mjs。
- 实证：I01-I07 全 OK，中心 mask rid 与 selected rid 一致；郡名屏内断言 + 归属一致性。
- 禁动并**未动**：生产 assets/pages、qx-map.js、_seed-tmp、生成器、玩法/测试/docs、主界面 V6。
- 未拿到：国名缩放「不擦地形」逐像素比对（脚本 headless 下卡住，见 README §10.11）。

### MAP_GLYPH_TERRAIN_PIXEL_PROOF_20260930（同轮续 · opencode）
- 修 bug：preview.js washURLAdaptive 的 isText 少写下标（`p[3]` 恒判第0像素），
  导致国名缩放**空操作**；此前 z1/z4 字节相同而断言全绿，属空证明。
- 新增：export_raster.mjs（同步导出+硬超时，绕开 headless in-page Promise 卡死）、
  generator/verify_glyph_terrain.py（独立判定字/光晕/朱砂/归属色 mask + 空证明守卫）。
- 实测：alpha255 未混入非文字（32 国名框「其它」全 0）；改动 1193px，
  1192 落在「字芯⊕2px」字足迹内、足迹外 1px；归属色 alpha196 改动 0、
  海面 alpha0 改动 0；alpha216 被国名柔边覆盖 65px（缩放正常外溢）。
  地形在 bg-B.png，另一张图，本函数从不触碰。
- 证据：shots/_diag/glyph-proof-rid{17,21,22}.png；layers/_diag/*.png + nation-box.json。
- 禁动并**未动**：生产 assets/pages、qx-map.js、_seed-tmp、生成器、玩法/测试/UI、主界面 V6。

### MAP_GLYPH_PROOF_FINAL_RECONCILE_20260930（同轮续 · opencode）
- 重取证据：capture_identity.mjs 重跑 I01-I07（秦 2x/4x 为空操作修复后新图）。
- verify_glyph_terrain.py 改造：strict/classified **双结论**、独立 AA 三判据、
  距离证据、逐像素离群记录、机器可读 results.json、退出码 0/2/3/4；
  保留 changed==0 空操作守卫（exit 2）。
- 修自己一个假证据：__exportWash 原硬编码 rid=17，致吐蕃/天竺「z4」其实是未缩放图、
  合成对比输出假的 100% 保留；改逐国导出 wash-z4-r{17,21,22}.png。
- 结果：strict=失败(90px) / classified=通过(0 离群) / verdict=STRICT_FAIL_BUT_CLASSIFIED_OK
  退出码 3；真实合成 z4 保留 秦94.3% 吐蕃82.0% 天竺80.8%。
- 已知限制：只擦 alpha==255（字芯），光晕/AA 环未擦，高倍可能有淡残影（见 README §10.13）。
- 禁动并**未动**：生产 assets/pages、qx-map.js、_seed-tmp、生成器、玩法/测试/UI、主界面 V6。

### MAP_GLYPH_RESIDUAL_VISUAL_FIX_20260930（同轮续 · opencode）
- 修 preview.js washURLAdaptive：提取完整字脚(alpha>216 = 芯+光晕+AA)、
  原地**恢复归属 wash 色**(alpha=ta) 而非 alpha 归零、整块字同尺度缩小重绘+淡出。
  针对的是「巨大旧字轮廓」与「奶白填充/破碎边」两个独立缺陷。
- 重取证据 I01-I07（I02/I03 为修复后新图，已无残影）。
- 新增 generator/verify_glyph_nontext.py：独立非文字像素差异证据，不输出百分比；
  verdict=PASS exit=0（异常 0 / 归零露底图 0 / 框外改动 0 / 城名地形未动）。
- 修正我自己的分母错误：安全边界不是「原字足迹外」（缩放后新字必然落在其外），
  而是「国名框外」+「框内非重绘矩形」。
- 停用 verify_glyph_terrain.py 的高频能量百分比作为验收依据（保留脚本作历史判据）。
- 禁动并**未动**：生产 assets/pages、qx-map.js、_seed-tmp、生成器、玩法/测试/UI、主界面 V6。

### MAP_CURRENT_COMPOSITION_REVIEW_20260930（同轮续 · opencode）
- 本轮**无新视觉代码**：仅新增 capture_composition.mjs（数据驱动取景 + 当场重拍 + 元数据）
  与 generator/verify_composition.py（按 alpha 足迹核验压岛/压海名/压城名）。
- 证据：C01/C02 同视口（B 全图 1×，viewBox 均 [0,0,1536,1024]，selectedID 0 vs 17 秦，
  已断言同视口）、C03 印度洋浪组、C04 南海占城浪组（selectedID 28 占城）、
  C05 吐蕃山水局部（selectedID 21，郡名 西岭/中谷/东川）。元数据 shots/_composition_meta.json。
- 现状：浪 6 处（印度洋3/南海3），墨迹占海域 8.73%，压岛/压海名/压城名全 0；
  山 2 处仅吐蕃 rid21，路径 assets/terrain/mountain-ink-{a,b}.png，出境/压文字全 0。
- 发现缺陷（只报未改）：印度洋 wavegroup @254,978 外接框越界 1 行（off-by-one），
  但越界行 alpha>=0.10 计数为 0，未丢墨迹。
- 禁动并**未动**：生产 assets/pages、qx-map.js、_seed-tmp、生成器、玩法/测试/UI、主界面 V6。

### MAP_JUN_LABEL_READABILITY_20260930（同轮续 · opencode）
- 只改 jun-layer.js 文字渲染：新增 fitNameText()/measure()，用 getScreenCTM 拿真实
  user-unit->screen-px 比例反算 font-size(13px 屏幕) 与光晕(0.7px 屏幕上限)；
  paint-order:stroke 保证光晕不吞字；去掉图单位下限 max(2.2, fs*0.26)。
  preview.js 仅加一处调用（host.appendChild(svg) 之后）与 __labelBoxes()。
- 实测：L01 吐蕃2x / L02 吐蕃4x / L03 秦2x / L04 秦4x，屏幕字号一律 **13px**、
  光晕一律 **0.7px**、屏幕 bbox 约 27~28x17px；压字（郡名×国名/城名 bbox）**0 处相交**；
  郡界 2px < 国界 5.4px 保持；错误 0。
- 未动：2x 阈值、国名/城名层级、郡锚点与边界、郡划分、国名字层、海浪、山水、生产/生成器/玩法/UI。
- 禁动并**未动**：生产 assets/pages、qx-map.js、_seed-tmp、生成器、玩法/测试/UI、主界面 V6。

### MAP_JUN_INK_CONTRAST_20260930（同轮续 · opencode）
- 只改 jun-layer.js 文字：字芯 #4b3827 + fill-opacity 1 + opacity 1（去掉 0.75 淡化），
  深墨/光晕改用**内联 style**（避免被 CSS 压过呈现属性）；
  新增 QXJUN.setHalo(0|1) 与 QXJUN.computed()（读 computed + 祖先 opacity 链）。
- 实测：K01-K04 computed fill=rgb(75,56,39)、fillOpacity=1、opacity=1、
  祖先连乘=1、attrFill=null（无 CSS 覆写）；A 光晕 none，B 光晕屏 0.4px paint-order:stroke；
  同视口已核验；朱砂 5.4px > 郡界 2px 未变。
- 保留上一轮 CTM 字号修正（13px 屏幕），本轮未调字号、未重证 13px。
- 未动：郡线、郡数据、国名/城名层级、山水、海浪、生产/玩法/UI；浪组越界未混入。
- 禁动并**未动**：生产 assets/pages、qx-map.js、_seed-tmp、生成器、玩法/测试/UI、主界面 V6。

### MAP_JUN_MISSING_EVIDENCE_20260930（同轮续 · opencode）
- 认错并说明：上轮 `node ... | Select-Object -First 24` 的 **-First 终止了上游 node 进程**，
  脚本只跑到 K02，K03/K04 与 _jun_ink_computed.json 从未写盘；我未列目录、未看退出码
  就声称已交付。本轮先 Test-Path 确认缺失，再不加 -First 跑完整脚本（exit=0，
  日志 shots/_jun_ink_run.log）。
- 补交：shots/K03-秦2x-A无光晕.png (205,103 B)、shots/_jun_ink_computed.json (8,398 B)；
  同次重出 K01/K02/K04。
- K03 实测：viewBox [528.5,328.5,235,145]、selectedID 17 秦、朱砂 5.4px>郡界 2px；
  北岭/南原 fill=rgb(75,56,39)=#4b3827、fillOpacity=1、opacity=1、stroke=none、
  祖先透明度连乘=1、屏字号 13px、attrFill=null(无 CSS 覆写)、CTM pxPerUserUnit=3.2553。
- 本轮未改代码：文字/郡线/郡数据/素材/生产/地图生成器/玩法/UI 全未动。
- 遗留：海浪外框 1 行越界、整体构图待项（不在本闭环）。

### MAP_WAVE_BOTTOM_BOUND_20260930（同轮续 · opencode）
- 修 generator/plan_wave_density.py：free_rect 返回「实际校验过的整数左上角与尺寸」，
  pick 原样返回、落点不再二次换算 -> 判定与落点构造上同一组数，消除奇数 h 的 1px 分叉。
- 交付 BASE 仅 1 组变化：印度洋 wavegroup 220x47 y978->977；其余 5 组 x/y/w/rect 未变。
  规划器标准输出另存 generator/_wave_base_plan.txt（会把 5 组上移 1px，未采用）。
- 新增 generator/verify_wave_bounds.py（exit=0）：直接解析已交付 sea_waves_asset.js，
  按单元 PNG 实际高宽比算 h、按 alpha>0 统计含最弱 alpha 的整块足迹，
  6 组 bbox 全部在 1536x1024 内；对比 _BASE_before.js 证明变化组数=1。
- 重拍 C01-C05（capture_composition.mjs，exit=0，日志 shots/_composition_run.log）。
- README §10.19 补经验记录：长命令禁管道 Select-Object -First（会杀上游进程）；
  交付必须同时给完整日志+退出码+真实文件清单，终端文字不算证据。
- 禁动并**未动**：生产 assets/pages、qx-map.js、_seed-tmp、正式生成链、玩法/测试/UI、主界面 V6。

### MAP_PREVIEW_REGRESSION_20260930（同轮续 · opencode）
- 回归发现并修复**功能失效 bug**：preview.js zoomStep() 里 `repaint()` 应为 `paint()`
  -> 此前 `ReferenceError: repaint is not defined`，**滚轮缩放一直无效**。
  之前证据都用 __setView 直接改状态、没走 wheel，所以未暴露。这是本轮唯一代码改动。
- 回归 17 项 / 通过 15 / 失败 2（均为确认未实现）；耗时 12s，未挂起。
  关键：滚轮档位 1024->768->512->384；郡 秦2/吐蕃3 逐级出现、郑无郡不误画；
  郡名×国名/城名屏幕 bbox 相交 0；32 国掩膜全在（离线）；易主为**注入模拟**已标注；
  国界 5.4px>郡界 2px；陆界 1507 段、海岸 rid0=0；浪 6 组山 2 组；页面错误 0；QXMAP.render 96ms。
- 登记缺失 2 项（未自行实现）：鼠标拖动平移、键盘操作 —— preview.js 只有 wheel 与按钮 click。
- 脚本/输出：capture_regression.mjs、shots/_regression_run.log、shots/_regression.json、
  generator/verify_32nations.py(+json/log)。
- 预览验收 ≠ 正式接入；本轮零生产改动，未宣称全地图通过。
- 禁动并**未动**：生产 assets/pages、qx-map.js、_seed-tmp、正式生成链、玩法/存档/UI、主界面 V6。

### MAP_PREVIEW_REGRESSION_20260930 · 续：补 T08b「其他区域不压暗」（同轮）
- 自查发现首轮只量了高亮**描边宽度**，**没真量「不压暗」** —— Codex 第 7 项我漏了，现补齐。
- 整幅图 diff 不可用（选中会合法改变状态栏文字与其它分面高亮）；改为**只量别的国像素**：
  离秦最远的日本 rid14，内陆 8565 px + 边界带 13154 px，选 sel:0 vs sel:17。
  **结果：日本内陆与边界带均 0.0000 平均绝对差、0 变化像素 -> 未被压暗（PASS）。**
- 对照用**秦自己的边界带**：检出 220 px 变化、0.8304 -> 证明测量非平凡（PASS）。
- 两处**测试缺陷自查修正**（非产品缺陷）：
  (1) 对照原用「选日本自己」，与 A 也是 0；真因是**日本为岛国、海岸段按设计剔除
      （rid0=0），本就没有中心线**。改用内陆国秦的边界带作对照后正常检出。
  (2) 首版 print 标签串位（bb 误用 B 的内陆值），致「亮度差 1.49」与「绝对差 0」看似矛盾；
      修正后一致，读数本身没错。
- 附带结论：**岛国选中无中心线高亮**，是「海岸不画红线」的直接后果，属已知取舍，非缺陷。
- 新增脚本：capture_nodim.mjs、generator/verify_nodim.py；
  输出：shots/_nodim_{A_sel0,B_sel17qin,C_sel14jp}.png、_nodim_geo.json、_nodim_japan.json。
- 总账：**18 项，通过 16、失败 2（均为确认未实现：拖动平移、键盘操作）**；
  唯一真实缺陷仍是 repaint->paint（滚轮缩放此前失效），已修。仍不宣称全地图通过。
- 禁动并**未动**：生产 assets/pages、qx-map.js、_seed-tmp、正式生成链、玩法/存档/UI、主界面 V6。

### MAP_NAVIGATION_INPUT_20260930（同轮 · opencode）
- 范围：**只补地图导航输入**，未改视觉资产/玩法。新增独立模块 nav-input.js + preview.js 最小接线。
- **未新增视口状态**：平移写的就是 buildSVG 一直在读的 st.focusXY，重绘仍只有 paint()；
  模块内 gesture 只是单次手势的临时量。已按 Codex 要求自报，避免被读成第二套状态。
- 实现：真实屏幕 CTM 换算；拖动中只改 viewBox 属性（paint 会重建 svg 断掉 capture），
  松手提交一次（实测 8 步=1 次提交，无风暴）；5 屏幕 px 阈值分「拖动不选国/点击选国」；
  pointer capture + cancel 回滚；只认主键。
- **过程中修掉两个真实缺陷**（均为本轮导航功能所必需）：
  (1) paint() 重建 svg 丢焦点 ->「按一次 +/- 能缩放、第二下收不到」；已在唯一重绘入口统一保焦点。
  (2) Home 复位得 x=-147 **跑出图外**；根因 st.focus 走 focusOn() 取边界点而非中心；
      已加 clampVB() 在组 viewBox 处夹一次，使「viewBox 在 1536x1024 内」「1x 不出空边」
      成为结构性保证。
- 验收 verify_nav.mjs **18 项全通过**，全部用真实 CDP 输入事件（dispatchMouseEvent /
  dispatchKeyEvent / mouseWheel），__setView 只用于摆前置场景。耗时 14s，未挂起。
  要点：第 18 次 Tab 命中且 outline=3px；拖动 x259->191.52；sel 17->17 不误选；paints=1；
  1x 拖不动；2x 猛拖右边界 1424.77<1536；方向键恰为宽/高 10%；焦点平移后保留；
  +/- 走现有档位；Home 复位 0,0,1536,1024；select/按钮上按键处理数 0；滚轮 1536->1024->768；
  页面错误 0。
- 2× 真实拖动实图已交：N12-秦-2x真实拖动后.png、N12-吐蕃-2x真实拖动后.png。
- 原回归 capture_regression.mjs 重跑 17 项/通过 15/失败 2。**失败 2 项如实说明**：
  老 T03a/T03b 用合成 MouseEvent 探测，而实现用 Pointer Events，**探测方式已失效**
  （故必然报无 handler），功能本身已由 verify_nav.mjs 真实事件证明。老脚本按要求**原样保留未改**。
- T08b 不压暗复核仍 PASS。
- 一处观察**未改动**：2x 吐蕃左上低饱和灰块来自**生产地形** qx-map-terrain.png
  （该区饱和度 15.85 vs 邻近 25.43），预览如实复现；属既有视觉资产，
  本轮不改视觉资产故只记录。
- 禁动并**未动**：生产 assets/pages、qx-map.js、_seed-tmp、正式生成链、玩法/存档/UI、主界面 V6。

### MAP_REGRESSION_EVIDENCE_RECONCILE_20260930（同轮 · opencode）
- 范围：**只整合证据**，未改视觉/导航代码。新增统一入口 verify_all.mjs，
  权威输出 shots/_regression_final.json（24,968 B），限时 20 分钟实际 50s，exit=1（不掩盖）。
- **分组计数，不拼单一数字**：A 原非交互回归 17/通过15/失败2 exit=1；
  B 真实输入导航 18/通过18 exit=0；C 离线四项 exit 全 0；D 不压暗 exit=0；E 证据图 exit=0。
- **T03a/T03b 照原样保留**，脚本顶部加「历史检查·探测方式已失效」标注（合成 MouseEvent
  vs Pointer Events），不删不改通过。导航证据只在 B 组（CDP 真实事件），
  **__setView 不计为导航证据**。
- **纠正上一轮两处错证据**（Codex 点名）：
  ① borders.verm=0 是因为把 borders.flat=[rid,?,x1,y1,x2,y2] 当打包 RGB 读 —— 检查写错，
     非颜色不对。改为在 dom 层取真实像素：89 个陆界取样点 **89/89 朱砂族**，
     距 pigments.朱砂[200,74,56] 中位 14.87/最大 18.41，最接近 rgb(211,73,58)；海岸 rid0=0。
  ② headerTextLen 是页面 UI 文字，**不是题签**。题签 = items[kind=title] 唯一一条
     text=「春秋争霸」框 (816,180)-(856,357) 40x177 竖排，墨像素 834（11.78%），裁图留证。
- 不压暗已记 selectedID(A0/B秦17/C日本14)、取样 mask(日本14178→内陆8565/边界带13154，
  对照秦边界带7760)、原始变化像素(日本内陆0、边界带0、秦边界带230)。
- **旧 E 系列作废并重拍**：E03选郑、E09小国闽1x2x4x 拍于 09-30 19:51，早于 10-01
  字层(00:18)与海浪(00:31)修正。用当前资产重拍 D01–D09（含 D01/D02 同 viewBox PASS，
  印度洋/南海占城/占城选中），索引 shots/_current_states.json。未为截图改视觉。
- **★ 新发现缺陷（只记录未修）**：闽 rid31 在 commanderies.js 中**无郡条目**
  （32 国仅 10 国有郡），但 4× 仍 scale=0.45/fade=0.6，国名发虚且残留竖笔（D06 可见，
  D05 2× 为 0.89/0.92 正常）。即「让位郡名」在无郡国身上无谓执行。本轮禁改视觉故只记录。
- **证据等级台账 18 条**：machine 12 / injected 1（易主=注入模拟）/ human 2 / uncovered 2 /
  machine-but-stale 1。uncovered 含吐蕃灰块（来源=生产地形，饱和度15.85 vs 邻近25.43）与实游易主。
- **自身失误如实记录**：首次跑时 shell 重定向与脚本自写日志同路径 -> EBUSY，那次报错不算成功；
  改重定向后重跑。与 §10.19 同源：先核对文件落盘与退出码再下结论。
- 剩余限制 6 条已在 README 10.22 列明（含 2 项未修缺陷、注入模拟、构图需人工判定）。
- 禁动并**未动**：生产 assets/pages、qx-map.js、_seed-tmp、正式生成链、玩法/存档/UI、主界面 V6。

### MAP_NO_JUN_GLYPH_FIX_20260930（同轮 · opencode）
- 范围：**仅无郡国国名字层**。未动郡字体/导航/海浪山水。
- 根因：`washURLAdaptive`(preview.js:378) 的缩小淡化**只看 zoom**，从不问该国有没有郡；
  而它的唯一目的就是给**郡名**让位。
- **真实映射**（layers/commanderies.js QXCMD_DATA，只读）：32 国**仅 10 国有郡**
  （北狄2 大夏2 西戎2 匈奴2 东胡2 秦2 楚2 吐蕃3 天竺3 南越3），**22 国无郡**（含闽31 郑19 桂27 占城28）。
- **残笔来源已定性**：`v=orig` 走早退分支不做任何提取/缩放，闽完整实心**无竖笔**
  -> 竖笔就是缩放重绘留下的，**不是独立来源**。（该次 __adaptDiag 是上次 setView 残留，未采用。）
- **改法**：无郡国在最前面 `if (!CMD || !(CMD.count>0)) return washURL(v);`
  —— 整段取消提取/缩放/重绘，返回**完整原始国名字层**，一个像素不碰，
  结构上不可能留残笔；**不是拿条件绕开**。有郡国分支一行未改。
- 验收 verify_glyph_fix.mjs **22/22 exit=0**：G01 映射 10/22；G02 无郡国(闽郑桂占城×2x4x共8组)
  wash 与基准**字节完全相同**；G03 无郡国不再触发 shrink/fade；
  **G04 有郡国未被误伤**（秦吐蕃 scale/fade 0.89/0.92 与 0.45/0.6 与改前完全一致）；
  G06 6 组同 viewBox；G07 页面错误 0。
- **改动范围自证**（verify_glyph_scope.py，导出两张 wash PNG 逐像素比，exit=0）：
  闽 **0/1,572,864** 变化（两张连字节数都相同 386,483B）；
  秦 1532、吐蕃 3919 变化**100% 在国名 bbox 内、bbox 外 0** -> 城名/地形/陆界/海岸不受影响。
- **顺带修既有脚手架缺陷**：`__washOutsideDiff` 原 `b.drawImage` 但 washCanvas 返回 canvas
  -> TypeError，已改 `b.getContext("2d").drawImage`。但它修好后给无郡国报 outsideDiff=112765，
  与「wash 字节完全相同」自相矛盾，**故不采用其结论**，改自测。
- 修复后实图：shots/G-*.png（闽2x/4x 郑4x 桂4x 秦2x 吐蕃2x，各含未选/选中同 viewBox）。
  闽 4x 选中图已实看：实心完整、无竖笔，东冶/越/会稽/琉球清晰，陆界红线与海岸正常。
- 未新增美术方案、未做数值诊断循环。**统一回归证据保留未重跑**（按指令等下一 ready 视觉确认后再全项核验）。
- 禁动并**未动**：生产 assets/pages、qx-map.js、_seed-tmp、正式生成链、玩法/存档/UI、主界面 V6。

### MAP_CHAMPA_EVIDENCE_FRAMING_20260930（同轮 · opencode）
- 范围：**只补占城(rid28)取景证据**，不改视觉/导航行为。统一回归证据保留未重跑。
- **D09 作废**：z=champa(240x150)@2x -> viewBox 仅 120x75，且 focus=28 走 focusOn()
  取**国境边界点**而非中心，画面只剩半个国名+海岸大像素。已标 shots/D09-DEPRECATED.txt（不删除）。
- **真实 rid28**：mask bbox=[817,873,1015,1005]（199x133，13390px，4 连通块），
  **中心 (916,939)**；QXLAB_BLOCKS['28']=[[873,907,934,936],[878,955,924,970]]
  = 国名「占城」+「新州」；郡数 0；selectedID 实测 **28**、svg 内 path.sel=**1**（地图像素层）。
- 取景用 z="full" + focus:0 + focusXY=[916,939]，**明确绕开 focusOn 边界点取景**。
- **真 2x/4x**：z=full 区域即 1536x1024 -> 2x viewBox 宽 768、4x 宽 384（整数比）；
  截图 **PNG 817x545 dpr=1**（2x≈0.94 地图单位/px，4x≈0.47），**非 CSS 伪放大**。
  2x vb=[532,512,768,512]；4x vb=[724,768,384,256]；各含未选/选中**同 viewBox**。
- 断言 **11/11 exit=0**：真倍率、整国 bbox 在视野内、**国名与新州标签块完整在视野内**、
  同 viewBox、selectedID=28 且有 path.sel、页面错误 0。
- **地图像素取证**（verify_champa_pixels.py exit=0，不用控制条文字代替）：
  陆界朱砂(陆) 7689/8063/3939/4172；海域朱砂 6/14/14/17 但**离岸(不邻接陆地)全部为 0**
  -> 判定**海岸无红**成立（那 6~17px 是陆界描边跨海陆交界的抗锯齿边缘，非海岸红线；
  与 borders.flat 海岸段 rid0=0、陆界段1507 一致）。国名/新州墨像素 603/603/2277/2277。
- 实图已交 H01-H04；H02 完整占城国名+新州+陆界+海岸+邻国+海浪；H04 陆界与城名可读。
- 未重跑统一回归（按你要求保留）；实游动态仍仅注入模拟，限制原样保留。
- 禁动并**未动**：生产 assets/pages、地图生成器、_seed-tmp、玩法/存档/UI、主界面 V6。

### MAP_PRODUCTION_INTEGRATION_PLAN_20260930（同轮 · opencode，只读规划）
- 产出 `preview/sea-parchment-20260930/INTEGRATION-PLAN.md` + `.json` + `shots/_sha_baseline.json`。
  **未改生产、未改生成器、未做快照/覆盖。**
- **game-shell.html 基准标注为刻意过期**：B1 正在准备其快照，本轮只读；
  实现前必须 B1 后重读重哈希。
- 读到的硬事实（规划据此，不是推测）：
  ① qx-map.js **无任何导航**（无 viewBox/zoom/pan/wheel/click/listener），字形矢量每次重画且
     **已自带** taken[]/hits() 碰撞 + clearanceAt()；
  ② 正式导航**已存在**（wheel/drag/click/dblclick/ResizeObserver），机制是 **CSS transform**
     (#mapZoom translate+scale)，**不是 viewBox**，连续 1..4；
  ③ qx-core.js：`state.territory.owner` 是唯一归属真相源，nations[].rid 仅展示；
  ④ 生成链 _seed-tmp/dm7-genassets.py -> terrain/glyphs/qx-map-data.js，禁手改；
  ⑤ **正式真实缺陷**：mousedown 与 click 无位移阈值 -> 拖动松手仍触发 click、平移可能误选国。
- 逐项判定：warm wash→单独立项（只改 wash()）；glyph adaptive→**不迁**（会造第二套字形适配系统）；
  取消压暗→单独立项改 buildHighlight()；path.sel→**不迁**（与归属红线双重绘制）；
  6波2山→迁为新模块(482,161 B)；10国郡→迁为新模块+新数据（锁 10 rid）；导航→**只做适配层**，
  禁止第二个 wheel/拖动监听、禁止阶梯 ZOOMS、禁止第二套缩放状态。
- **纠正我方证据缺陷**：注入 nations[17].id 时 dominionTint **逐字节未变**（520,326 B 原样），
  注入 territory.owner['17'] 才改变渲染 -> 上轮 T07 只验了 JS 对象被改、**未验证渲染变化**。
  证据 shots/_ownership_channel.json。
- 模块：qx-jun-data.js / qx-jun.js(#junLayer) / qx-seadeco.js(#seaDeco) / qx-navkeys.js(只读 zm/zx/zy)；
  接在 421-425 之后、内联块之前；阶段 1-3 不动 qx-core.js 与 qx-map.js；无一行原样拷贝 preview.js。
- 打包：美术不内联 data:URI（482KB->约643KB 且主线程整串解析），用相对 <image>，
  沿用生产 terrain(1,044,168 B) 的 file:// 独立文件先例；静态装饰加载一次按 URL 缓存。
- 阶段 0-5（4、5 单独立项需单独批准）。回归含实游易主(经 qx-core 驱 territory.owner)、
  同种子、正式入口实图、导航真实 CDP 键鼠事件。
- **缺口 5 条**：g1 郡数据生成器归属需裁决（未擅自决定）· g2 B1 后基准未知 · g3 是否可动 qx-map.js ·
  g4 连续 1..4 还是阶梯 · g5 无实游易主测试路径。
- 禁动并**未动**：生产 assets/pages、地图生成器、_seed-tmp、玩法/存档/UI、主界面 V6。

### MAP_INTEGRATION_CONTRACT_RECONCILE_20260930（同轮 · opencode，只改计划/证据/sync）
- **未写生产、未写正式生成链、未写 UI。** 只改 INTEGRATION-PLAN.md/.json、
  旧证据索引(_evidence_deprecations.json、_regression_final.json 台账、capture_regression.mjs 的 T07)与本 sync。
- **常规决策已定案**：正式保留连续 1..4 CSS transform 导航 + 唯一 zm/zx/zy（预览导航不迁）；
  glyphAdaptive 不迁；郡生成源=**独立 _seed-tmp/build-commanderies.py（不塞 dm7，本轮不迁文件）**；
  4 张小 PNG 走 file:// 直接 img URL 不 fetch、原内联地图链保持；
  加载顺序 = B1 七个同级 assets 模块后再 map/郡/装饰；
  **warmwash/取消压暗/共享中心线属已有授权目标，不再要常规批准**（阶段各自取快照属流程）。
- **修正 navkeys 矛盾**：唯一状态拥有者仍是正式原有内联控制器，给它加最小适配接口
  `readState/setScale/pan/reset/commit`（紧随现有 applyZoom/clampPan/toMap 之后）；
  **鼠标阈值与 click guard 归原控制器**（mousedown~1029 增标志 → mousemove~1034 位移>5 →
  mouseup~1039 → **svg click~1004 首行 guard**）；
  **qx-navkeys.js 收敛为纯键盘**：不绑 wheel、不绑 pointer 拖动、不存状态、不引阶梯 ZOOMS。
- 授权目标写入范围：warm wash **仅 qx-map.js wash()** 且**不迁**预览像素手术；
  取消压暗**仅 buildHighlight()** 去掉全图渐变；
  共享中心线表达在**同一 buildHighlight() 局部**、**不新增 path 层、不迁 path.sel**（避免与归属红线双绘）。
- **T07 旧结论作废**：旧注入 nations[].id（仅展示字段）致 dominionTint **逐字节未变** 520,326 B，
  且旧断言未比较渲染产物。已改为正确通道 territory.owner + 比对渲染字节（520,326→**515,682** B，还原后复原）；
  台账新增独立 **DEPRECATED** 条目，不得再称「模拟通过」。
- **正式 owner 路径验证**（verify_owner_path_formal.mjs，只读加载 game-shell）：
  real-core-action 用 **QX.annexRegions**（原子、克隆返回的纯函数式）确定性夹具
  '齐'->'秦' rid9：**dominionTint 520,326→517,426 B 已改变**、log 0→1、**人口未变**；
  **同种子重载后完全一致 MATCH PASS**；simulation 对照 render 不变；玩法涌现式**仍未覆盖**（无占领机制）。
  初始态**严格 1:1**，故单块吞并必致灭国、夹具不可在同一状态重跑 -> 同种子必须重载。
- **自身 bug 如实记录**：首版 T07 把「还原+再渲染」放在同 eval 内再外部读 href -> 一度误显「未改变」，
  是脚本 bug 非产品问题；已改为在首次重绘后、还原前取值。
- 统一回归已重跑以刷新台账：A 17/通过15/失败2（仅过时 T03 探针）、B 18/18、C 四项 exit0、D exit0；
  ledger 等级分布 machine12/DEPRECATED1/injected1/real-core-action1/uncovered3/human2/machine-but-stale1。
- **仍开放仅 g2**：B1 后正式页 hash 未知（现值 e75ccc7b… 标为**临时基准**）。本轮不快照不改入口。
- 禁动并**未动**：生产 assets/pages、地图生成器、_seed-tmp、玩法/存档/UI、主界面 V6。

### MAP_POST_B1_SNAPSHOT_PREPARE_20260930（同轮 · opencode，phase1+2 候选件）
- **正式入口/生成链/UI 本轮未写。** 产出全在 `preview/production-backup-nav-20260930/`。
- **B1 基准已刷新**（开档现算，与 Codex 值一致）：page `4e749dbe…`(90,417B)、core `cf6b7405…`(6,618B)、
  **`assets/qx-navkeys.js` 确认不存在**（故为合法新增）。**B1 七 script 顺序**：
  qx-params→qx-util→qx-territory→qx-events→qx-save→qx-settle→qx-core（B1 已把原 108,965B 单文件拆成七模块，
  计划里旧描述已过时并更正）；完整顺序末段为 <内联块> → **qx-navkeys(候选)** → qx-ui。
- **两个拟目标**（其余 B1 七文件全保护未动）：
  ①覆盖 `pages/game-shell.html`：before `4e749dbe…` -> 候选 `ed2b9e4d…`(92,563B)，备份逐字节相同；
  ②新增 `assets/qx-navkeys.js`：existedBefore=false，候选 `d594e803…`(4,536B)，还原=删除。
- **候选 diff 仅 +34/−3 行、8 锚点**：svg#map 焦点语义(不加CSS) · DRAG_TOL=5+dragMoved/suppressClick ·
  控制器适配器 readState/setScale/viewportPx/pan/reset/commit · **svg click 首行 guard** ·
  mousedown复位 · mousemove越阈值 · mouseup置suppressClick · 内联块后插 qx-navkeys script。
  候选模块**纯键盘**：不绑 wheel/指针拖动、不持状态、不引阶梯 ZOOMS（沿用连续 ×1.18/×0.85 钳[minZoom,4]）。
- **沙箱真实验收 12/12 exit=0**：Tab第1次命中 · 方向键恰 10%(zx−42.3/zy−36.7) · +/-连续(3→3.54→3.009) ·
  Home复位 · 按钮上处理键数0 · **拖动 zx 0→−140 且左栏未变(不误选)** · **普通点击 群雄→北狄(仍可选)** ·
  边缘钳制 zx=−3804.0==下界 · **wheelBound/pointerBound 均 false** · JS错误0 · 正式hash未变。
- **RESTORE 演练全项符合预期 exit=0**：dryrun@项目根=0、dryrun@另一cwd=0、**Apply正式=3 拒绝(无绕过)**、
  沙箱Apply还原=0、**篡改后Apply=4 哈希守卫拒绝**；正式 hash 前后均未变。
- **我自己的 4 个错误（如实）**：①补丁锚点因正式页是**纯 CRLF**且我误判缩进而全错——守卫按设计中止未产半成品；
  ②**平移符号反了**(clampPan 只允许 zx≤0，向右看必须是 zx 变小)；③测试三处自身缺陷(用缩放后矩形中心打空、
  用缩放后矩形算下界成恒真断言、盲选按钮撞上不可聚焦的#leftClose)；④**首屏 DIV#modal.on 盖住整图**，
  此前 K1/K2 失败全是它的假象 —— 已改为先关模态框再验收。
- 环境事实：本机 PS **无 Get-FileHash cmdlet**，两 .ps1 已改 .NET SHA256；**.ps1 必须 UTF-8 with BOM**，
  否则 PS 5.1 按 ANSI 读会解析失败。
- **未覆盖**：玩法涌现式易主（首版无占领机制）沿用上轮结论。本轮**未**碰郡/海浪/wash/highlight。
- **候选尚未接入正式**，等 Codex 独立核验这 2 个文件后单独授权。
