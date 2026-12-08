## 项目概述
HVACR NET 外贸企业官网，面向海外空调制冷配件采购商，纯英文展示型网站。

## 技术栈
- React 19 + TypeScript + Vite
- React Router v6（页面路由）
- Tailwind CSS v4（样式）
- Lucide React（图标）
- pnpm 包管理

## 目录结构
- `src/pages/` — 页面：Home / Products / Contact / About / Markets / Admin（后台目录树总览，含空目录，noindex，路由 /admin，不进 sitemap）/ Guides（/guides/ 列表）/ GuideArticle（/guides/:slug 文章详情）
- `src/components/` — 共享组件：Navbar、Footer、ProductCard、ProductModal、SEO
- `src/data/products.ts` — 产品数据（分类、子分类、卡片信息、SEO 字段）
- `src/data/guides.generated.ts` — 指南数据源（由 build-guides.mjs 自动生成，勿手改）
- `content/guides/*.md` — 指南文章源文件（front matter + 区块结构，见下）
- `src/index.css` — 全局样式与 Tailwind 入口（含 .guide-prose 正文样式）
- `scripts/generate-sitemap.mjs` — 构建时自动生成 sitemap.xml（读取 products.ts + guides.generated.ts，并生成 dist/.indexnow-changes.json）
- `scripts/build-guides.mjs` — 解析 content/guides/*.md → 校验 → 生成 guides.generated.ts
- `scripts/build.sh` — 部署构建脚本（pnpm install + build-guides + vite build + sitemap 生成）
- `server.js` — Express 服务器（301 重定向 + 静态文件服务 + SPA fallback）

## 关键入口
- 路由：`src/App.tsx`
- 入口：`src/main.tsx`
- 构建：`vite.config.ts`

## 运行与预览
- 开发：`pnpm run dev`（纯本地，默认 5173）
- 构建：`pnpm run build`（本地开发构建）
- 部署构建：`bash scripts/build.sh`（包含 sitemap 生成）
- **预览链路：`.coze` 的 `[dev]` 指向包装脚本，由平台在 5000 常驻拉起**
  - `[dev].build` → `scripts/coze-preview-build.sh`（`pnpm install`）
  - `[dev].run` → `scripts/coze-preview-run.sh`（幂等占 5000 端口，`vite --host 0.0.0.0 --port 5000 --strictPort`，vite 缺失时自动先 `pnpm install`）
  - 预览端口：5000（由 .preview 控制 expose_port=5000）
  - 注意：本环境的 `node_modules` 会在每次 shell 调用后被清空，`[dev].run` 脚本内置自愈 reinstall；手动 nohup 后台无法持久，预览必须走平台管理

## 指南系统（Guides）
- **源文件**：`content/guides/<slug>.md`，结构 = YAML front matter（slug/status/lang/date/related_products/related_guides/faq）+ `# H1`（全文唯一 H1）+ `## SEO Meta`（仅校验、不渲染）+ `## Article Body`（正文，渲染，表格/H2/H3/内链原样保留）+ `## Internal Link Checklist`（表格，构建期校验锚文本+URL 与正文一致、不渲染）。`status: draft` 不进 /guides/、回链、sitemap。
- **构建**：`scripts/build-guides.mjs`（marked 渲染 + yaml 解析，均在构建期；devDep marked/yaml）→ 生成 `src/data/guides.generated.ts`（含 bodyHtml/excerpt/date/relatedProducts/guideBacklinks 索引）。build.sh 与 package.json build 都在 vite build **前**执行。校验不通过 exit 1 阻止发布；长度检查 title 30-60 / description 120-160 越界仅 warn。**坑：JS 正则无 `\Z`（会被当字面 "Z"），提取 Article Body 的 lookahead 用 `(?=\n## Internal Link Checklist|$)`，且必须 `String.endsWith`/索引定位，勿用 `\Z` 结尾（曾在首个大写 Z 处截断正文导致 SAE 段落后半丢失）；`resolveProductName` 对两层结构品类根 URL（/products/<cat>/，如 copper-tubes、filter-driers）要返回品类名而非 null。
- **页面**：`/guides/`（Guides.tsx，唯一 H1 "HVACR Guides"，卡片由 publishedGuides 自动生成，meta 独立）；`/guides/:slug/`（GuideArticle.tsx，面包屑 Home > Guides > Title，SEO 用 front matter metaTitle/metaDescription，canonical = https://hvacrnet.com/guides/<slug>/，JSON-LD = TechArticle + BreadcrumbList；faq 为空数组时不渲染 FAQ 模块、不输出 FAQPage Schema；Related Guides/Products 为空时隐藏对应模块）。
- **列表页搜索（/guides/ 前端实时筛选）**：`src/pages/Guides.tsx` 标题下、卡片列表上方有英文搜索框（aria-label="Search guides by topic"，placeholder 示例 TXV/solenoid valve/copper tube），输入即实时过滤、多词 AND 逻辑、忽略大小写/首尾空格/连字符/常见标点、简单单复数兼容（valves→valve 等）。搜索逻辑集中在 `src/data/guideSearch.ts`（`filterGuides` + `guideMatches`）。
- **搜索索引结构（v3，2026-12 重构）**：每篇文章的索引**从真实文章数据自动构建为三级**（guideSearch.ts 内 `guideIndex`，构建 guides.generated.ts 时自动同步，改标题/摘要/正文后重建即生效，无需维护手工关键词列表）：
  - `top`（标题级）：H1 + Meta Title + `guideAliases`（集中别名，TXV/TEV、dryer/driers、ACR、kv/cv value 已预置）
  - `mid`（摘要/小标题级）：excerpt + 正文 h2/h3 小标题（`extractHeadings` 从 bodyHtml 提取）
  - `body`（正文级）：bodyHtml 去标签纯文本（`htmlToText`，剥离 script/style/标签 + 解码 HTML 实体）
  - **排序**：`rankOf` 取所有查询词命中的最浅层级（0=标题级最优先），按 rank 升序排序，同 rank 保持 publishedGuides 原始顺序。空关键词返回全部文章。
- **同形字符处理（v3 增强）**：`HOMOGLYPH_CLASSES` 改为**等价类展开**（一字符多候选，如西里尔 с→c/s、п→n/p、希腊 π→n/μ→m/u），查询词按候选逐一展开，任一候选命中即算命中；索引侧正文是干净英文无需展开。已覆盖西里尔 а/в/е/ѕ/і/ј/к/л/м/н/о/п/р/с/т/х/у + 希腊 α/ε/η/ι/κ/μ/ν/ο/π/ρ/σ/ς/τ/χ。候选展开上限 `MAX_CANDIDATES=32` 防组合爆炸。普通空格 `sol enoid` 绝不黏合成 solenoid（bySpace 分词优先，byStrip 仅作零宽黏合兜底）。
- **搜索归一化（环境差异防御，非关键词特例）**：`guideSearch.ts` 依次做 NFKC 全角→半角（ｓｏｌｅｎｏｉｄ→solenoid）、小写、零宽/不可见格式字符（U+200B-U+200F、U+2060、U+FEFF，复制文本常见）按双路处理（space=按空格分词 / strip=删除黏合，`sol\u200benoid`→solenoid）、常见标点/连字符/全角标点（，。；：！？（）【】「」等）→ 空格。曾有线上反馈"标题中的词搜不到"，四层验证（数据层 20+ 用例、本地产物真实浏览器、线上正式站真实浏览器、移动端）确认半角关键词全部正常；真实风险在中文输入法全角态或复制粘贴的不可见字符——NFKC + 零宽处理即为此修复。**回归测试入口：`npx tsx scripts/test-guide-search.mjs`（187 项断言：结构性回归 + 用户验收关键词矩阵 + 大小写/标点/连字符/复数 + 全角/零宽/全角标点 + 同形字符；任一失败 exit 1）**，改 guideSearch.ts 后必须跑通再构建。**结构性回归**：遍历每篇真实 H1/Meta Title 全部有效单词（停用词排除）断言可搜到该文章；每篇至少 3 个"仅正文、非标题"真实词断言可搜（正文级索引验证）。
- **产品页回链**：每篇 front matter 的 `related_products[].backlink: true` 生成产品页 "Recommended Guide" 模块（guideBacklinks[seoUrl] 驱动，Products.tsx 渲染，位于正文列表下方）；锚文本即指南 H1，链接 /guides/<slug>/。**当前 6 篇回链覆盖 26 个产品页 URL**：TXV 篇 4 页（thermal-expansion-valves + ter/trf/tf），Solenoid 篇 6 页（solenoid-valves + standard-piston-nc/high-flow-flanged-piston/clamping-type-small-port/ip65-servo-operated/hot-gas-defrost-3-way），Kv Value 篇 6 页（__ball-valves__ + manual-full-bore/electric-full-bore/manual-reduced-bore/co2-120bar + thermal-expansion-valves），Filter Drier 篇 6 页（filter-driers + unidirectional-brazed-odf/bidirectional-brazed-odf/replaceable-core/bidirectional-sae-flare/unidirectional-sae-flare），Ball vs Solenoid 篇 7 页（ball-valves + manual-full-bore/manual-reduced-bore/electric-full-bore/co2-120bar + standard-piston-nc/high-flow-flanged-piston），Copper Tube 篇 5 页（copper-tubes + pancake-coils/mini-jumbo-coils/jumbo-coils/straight-tubes）。品类根页（/products/copper-tubes/、/products/filter-driers/ 两层结构）也挂回链。
- **已发布文章**（status: published，全部 related_guides/faq 为空）：01 thermostatic-expansion-valve-sizing（TXV sizing）、02 refrigeration-solenoid-valve-selection（Solenoid 选型）、03 kv-value-refrigeration-valves（Kv 值）、04 filter-drier-selection（液管/吸管过滤干燥器）、05 ball-valve-vs-solenoid-valve（球阀 vs 电磁阀）、06 copper-tube-sizes-air-conditioning（ACR 铜管尺寸）。date 均为 2026-12-xx。
- **sitemap**：generate-sitemap.mjs 加入 `/guides/`（lastmod = 最新文章 date）+ 每篇 published 文章 `/guides/<slug>/`（lastmod = front matter date，真实修改时间，不每次构建刷新）。SSG（prerender.ts）自动把 sitemap 中的 guides URL 预渲染成静态 HTML（dist/guides/index.html、dist/guides/<slug>/index.html），无需 _worker.js OVERVIEW_REWRITES。
- **后续文章流程**：新增 `content/guides/<slug>.md`（含 front matter + 三区块）→ 本地 `npx tsx scripts/build-guides.mjs` 校验生成 → `bash scripts/build.sh` → 按发布 SOP 部署（sitemap/IndexNow 自动覆盖新 URL，IndexNow 增量 diff 只提交新增/变化的 guide 相关 URL）。
- **收录状态模型**（独立跟踪，不可合并）：Technical Pass（页面/链接/canonical/sitemap/Schema 通过）→ Submitted（IndexNow/sitemap 已提交，HTTP 200/202 只算 Submitted 不算 Indexed）→ Indexed（站长工具确认收录）。

## SEO 与 Sitemap
- sitemap.xml 在构建时由 `scripts/generate-sitemap.mjs` 自动生成，读取 `src/data/products.ts` 中的分类和产品数据
- 每个产品页/类目页的 title 和 meta description 由 Products.tsx 动态生成，格式：`产品名 - 类目 | HVACR NET HVAC/R Parts Supplier from China`
- 产品数据中的 `metaTitle` 和 `metaDescription` 字段用于产品详情页的 SEO
- `Product` 接口含可选 `keywords` 字段：存储产品 SEO 关键词（`|` 分隔），由 `Products.tsx` 详情页传入 `SEO` 组件、输出 `<meta name="keywords">`（仅 head，不影响页面视觉）。Brazing Torches 6 款产品已配 10 个/款
- Valves 下的二级目录顺序（侧边栏序号动态按非 overview 项 index 生成）：01 Solenoid → 02 Ball Valves → 03 Thermostatic Expansion Valve → 04 Sight Glasses → 05 Safety Valves（5 款产品） → 06 Check Valves（4 款产品）
- **Safety Valves（`safety-valves`）二级目录**：5 个三级产品（含 `safety-valves-overview` 平级 Category Overview，CSR 渲染、不入 sitemap，comparison 用 `safetyValvesComparison` 匹配 subCategoryId），产品 id `sv-1`~`sv-5`：`fs-inline-npt`（FS Inline NPT/NPT）、`fs-inline-npt-flare`（FS Inline NPT/SAE Flare）、`fl-angle-npt-flare`（FL Angle NPT/SAE Flare）、`fl-angle-npt-g`（FL Angle NPT/G-Thread BSPP）、`hs-2f-dual-outlet`（HS-2F 双出口 Relief Valve）。实拍图位于 `public/images/safety-valve-*.png`（fs-inline-npt / fs-inline-npt-flare / fl-angle-npt-flare 与 fl-angle-npt-g 共用同一张 `03-DN-FL` 图 / hs-2f-dual-outlet），均非 www
- **Check Valves（`check-valves`）二级目录**：4 个三级产品（每品独立 third，与 ball-valves 一致），产品 id `cv-1`~`cv-4`：`cv-sae-flare`（CV Series，Inline Spring-Loaded SAE Flare，5 型号 CV-6/10/12/16/19）、`cv-brazed-odf`（CV Series, Brazed ODF，6 型号 CV-6T/10GT/12T/16T/19T/22T; shortDesc 用 "six models" 已与 6 型号一致）、`cvr-cvrh-right-angle`（CVR/CVRH 直角 Angle，4 型号 CVR-22/CVRH-28/35/42，CVRH 为 0.3 bar 强化弹簧）、`cvs-diaphragm`（CVS Series，全铜膜片式，12 型号 CVS-6~CVS-79，0.02 bar cracking，内置滤网，任意安装角度）。含一个 Category Overview 子项 `check-valves-overview`（isOverview，侧边栏"Category Overview"，CSR 渲染、不入 sitemap，与 safety-valves/ball-valves 一致），comparison 用 `checkValvesComparison`（4 行，按行序映射 cv-1~cv-4），landingContent 用 subCategoryId `check-valves` 匹配、custom metaTitle/metaDescription "Refrigeration Check Valves | 4 Series & Selection Guide"。实拍图位于 `public/images/check-valve-*.png`（cv-sae / cv-brazed / cvr / cvs 各一张）
- 一级目录可见顺序（动态序号）：01 Copper Tubes、02 Insulation Tubes、03 Valves、04 Filter Driers、05 Tools & Equipment、…、**Gauges & Test Instruments**（`pressure-gauges`，含 Manifold Gauges、Digital Gauges、**Oil-filled Refrigeration Pressure Gauges** 三个二级目录）。空目录/无发布产品的一级目录前台侧边栏不显示，但会显示在 `/admin` 后台页
- Tools & Equipment 一级目录（`tools`）：二级 `welding-gas-equipment`（Welding & Gas Equipment，container），三级 `brazing-torches`（Brazing Torches，6 个产品 torch-jc3/torch-ta/torch-tb/torch-t2b/torch-tca-fb/torch-tc2a-2f，实拍图 `/images/brazing-torch-*.png`）与 `brazing-rods`（Brazing Rods，3 个产品 rod-r25/rod-f13/rod-f13-pro，实拍图 `/images/brazing-rod-r2-5.png` 与 `brazing-rod-f1-3.png`，F1.3 与 F1.3-Pro 共用同一张图）
- 焊枪与焊条产品的 Technical Parameters 表格中不含 Supplier 行（供应商信息不落入产品规格表）
- `src/pages/Admin.tsx` 后台页：展示完整目录树（含空目录/未发布产品），每节点显示序号、published 数量、类型（container/overview），SEO noindex，路由 `/admin`；不会进入 sitemap
- 该二级目录 SEO 内容来自 `assets/# 热力膨胀阀_SEO内容_5Products.txt`（4 个正式产品 + 内部对比表；对比总表/TQR/SEO Keywords 标注 `INTERNAL — DO NOT UPLOAD`，未上线）
- **overview 归属层级约定**：`ThirdCategory` 新增可选字段 `belongsToThird?: string`（仅 isOverview 节点用）。当 overview 所属的产品目录本身是三级目录（如焊枪 `brazing-torches` 下挂多个共享 thirdCategoryId 的产品）时，overview 需置 `belongsToThird: '<该三级目录id>'`，侧边栏渲染会把它作为该三级目录的缩进子项（Brazing Torches → Category Overview），而不是与 Braizing Torches/Brazing Rods 平级显示在上级焊接设备目录。球阀/TXV/Sight Glasses 等 overview 是二级目录下的平级项，**不要**设 `belongsToThird`。URL 不变（仍为 `/products/<category>/<subCategory>/<overviewId>`）
- **共享 thirdCategoryId 目录的侧边栏铺产品**：当某三级目录下多个产品共享同一 `thirdCategoryId`（如 `brazing-torches` 6 个焊枪、`brazing-rods` 3 个焊条），侧边栏会把该目录视为"共享容器"并遵循相对层级（与 valves 下 01/02/03/04 子目录并列一致）：父级 `welding-gas-equipment` 展开时只显示 `01 Brazing Torches`、`02 Brazing Rods` 两个并列子目录；**仅当用户点开该 third 目录（activeThirdCategory/overview/产品高亮命中该 third 家族）时**，才在其下展开 Category Overview + `01..0n` 缩进产品项（链接 `/products/<cat>/<sub>/<third>#product-<id>`）。即 `showDetails = 是共享容器 && (该 third 家族 active || 用户已手动展开 expandedThirds[thirdKey])`，避免父级一展开就把所有产品铺开；共享容器目录行自带 chevron 按钮（`expandedThirds` state），可手动展开/收起该目录下的 Category Overview + 产品，不必依赖路由激活；点击目录名 Link 导航进该 third 页时自动展开（activeThirdCategory 命中）。产品卡 `id=product-<id>` 与 `#product-<id>` hash 滚动定位配合（Products.tsx 增补了 hash 解析 useEffect）。**共享容器三级目录下的产品详情聚焦**：点击该类目录下的某个产品名链接（`/products/<cat>/<sub>/<third>#product-<id>`）时，主内容区只渲染该单一产品（focusedProducts 派生逻辑：hash 命中且存在于当前 filteredProducts 时取单条、否则展示该目录全部产品；未带 hash 时仍展示全部），实现"点哪个型号就显示哪个"，对 Brazing Torches / Brazing Rods 等共享 thirdCategoryId 目录统一生效
- **Stop Valves（`stop-valves`）一级目录 03 Valves 下的第 07 个二级目录**：5 个独立三级产品（每品独立 third，与 ball-valves/check-valves 一致），产品 id `st-1`~`st-5`：`km-sae-diaphragm-stop`（KM 双膜片 SAE Flare，5 型号 KM-1/4~3/4 SAE）、`km-odf-diaphragm-stop`（KM 双膜片 ODF Brazed，6 型号 KM-1/4~7/8 ODF）、`hs-l-angle-stop`（HS-L 90° 直角 SAE×NPT，6 型号 HS-L-022~066）、`hs-ol-angle-stop`（HS-OL 90° 油路直角 SAE 双端，3 型号 HS-OL-022~033）、`hs-ol-w-reduced-bore`（HS-OL-W 缩径直角 SAE 双端，3 型号 HS-OL-W022~033）。**含一个 Category Overview 子项 `stop-valves-overview`**（isOverview，侧边栏"Category Overview"，CSR 渲染、不入 sitemap），comparison 用 `stopValvesComparison`（5 行，按行序映射 st-1~st-5，Product 名列靠 getProductLink 链接到 `/products/valves/stop-valves#<thirdCategoryId>`），landingContent 用 subCategoryId `stop-valves` 匹配、custom metaTitle/metaDescription "Refrigeration Stop Valves | 5 Series & Selection Guide"，howToChoose/FAQ 为空不渲染。实拍图位于 `public/images/stop-valve-*.png`（km-sae / km-odf / hs-l-1+hs-l-2 两张 / hs-ol / hs-ol-w 各一张），均非 www。st-2 (KM ODF) 与 st-5 (HS-OL-W) 的 FAQ 已补齐（st-2: ODF vs SAE/diaphragm/evacuation；st-5: reduced-bore vs HS-OL/R410A），无空 FAQ
- **Oil-filled Refrigeration Pressure Gauges（`oil-filled-refrigeration-pressure-gauges`，一级目录 `pressure-gauges` = Gauges & Test Instruments 下）**：3 个独立三级产品（每品独立 third，与 stop-valves/ball-valves 一致），产品 id `og-242`/`og-128`/`og-191`：`og-242`（242# (Y63) 多制冷剂 R22 R134a R404A R407C 标准表）、`og-128`（128# (ZY63) R410A 高压高精度表，imported high-precision movement + micro-adjustable zero）、`og-191`（191# (ZY63) 多制冷剂低温宽量程 −40~120 °C 表）。**含一个 Category Overview 子项 `oil-filled-refrigeration-pressure-gauges-overview`**（isOverview，侧边栏"Category Overview"，CSR 渲染、不入 sitemap），comparison 用 `oilFilledGaugesComparison`（3 行，Product 名列靠 getProductLink 链接到 `/products/pressure-gauges/oil-filled-refrigeration-pressure-gauges#<thirdCategoryId>`，compare colConfig: Series/Temp Range nowrap + min-w），landingContent 用 subCategoryId `oil-filled-refrigeration-pressure-gauges` 匹配、custom metaTitle/metaDescription "Refrigeration Oil-Filled Gauges | Types & Selection Guide"，howToChoose/FAQ 为空不渲染。无独立 Category Overview 三级页 URL（overview 不进 sitemap，靠侧边栏激活 CSR 渲染）。每个产品 1 个型号（availableModels 单行），specs 含 "Pressure Range (PSI/bar): To confirm per production dial (not printed in source)"（标注待确认不编造）。实拍图位于 `public/images/oil-gauge-242-y63.png`、`oil-gauge-128-zy63.png`、`oil-gauge-191-zy63.png`。一级目录 `pressure-gauges` 原占位产品 pg-1（Manifold Gauges）/pg-2（Digital Gauges）不满足发布门禁（无主图），侧边栏不显示，仅 `/admin` 可见
- Brazing Torches 下含一个 Category Overview 子项 `brazing-torches-overview`（isOverview，侧边栏"Category Overview"，CSR 渲染、不入 sitemap）。其 comparison 用 `brazingTorchesComparison`（6 行，对应 torch-jc3/ta/tb/t2b/tca-fb/tc2a-2f），通过 `comparisonMap['welding-gas-equipment']` 匹配。其 meta 简介已改为商业同义词导向（propane torch / gas torch / blowtorch）。6 款 torch 产品的 Product Description 首句均已嵌入商业同义词（propane torch / gas torch / blowtorch）。由于 6 款 torch 产品共享同一 `thirdCategoryId: 'brazing-torches'`（与 ball-valves 每品独立 third 不同），`CategoryLanding.getProductLink` 做了增强：某 thirdCategoryId 下存在多个产品时，产品名列链接到 `/products/tools/welding-gas-equipment/brazing-torches#product-<id>`（不含则链接 `#<thirdCategoryId>`）
- Brazing Rods（`brazing-rods`）下含一个 Category Overview 子项 `brazing-rods-overview`（isOverview，侧边栏"Category Overview"，belongsToThird 归属 `brazing-rods`，CSR 渲染、不入 sitemap），comparison 用 `brazingRodsComparison`（3 行，对应 rod-r25/rod-f13/rod-f13-pro），meta 标题/描述为 "Brazing Rods for HVAC & Refrigeration | Types & Selection Guide"
- Thermostatic Expansion Valve 下含一个 Category Overview 子项 `thermal-expansion-valves-overview`（isOverview，侧边栏"Category Overview"人，CSR 渲染、不入 sitemap，与 ball-valves-overview 一致），内容来自该二级目录的 categoryPage 内容：自定义 metaTitle/metaDescription "Refrigeration Thermostatic Expansion Valves | Types & Selection Guide" + `txvComparison` 对比表（4 行 TRF/TER/TF/TF-Core，产品名列链接到 `/products/valves/thermal-expansion-valves#<thirdCategoryId>`，与 ball-valves-overview 一致，靠 comparison 页的 getProductLink 逐行映射 products 生成）。overview 的自定义 meta 由 `CategoryLandingContent` 的可选字段 metaTitle/metaDescription 提供，`CategoryLanding` 优先使用；howToChoose/FAQ 为空时不渲染该区块
- `categoryPositioning` 对象提供各类目的全球定位语，用于类目页的 meta description
- 约定（所有分类 overview 通用）：每个有 comparison 对比表的 Category Overview，产品名列必须通过 `getProductLink`（comparison 页逐行映射传入的 `products`）链接到产品（`/<category>/<subCategory>#<thirdCategoryId>`）；新目录 overview 渲染时要把 `products` 传成 `categoryProducts`，切勿传空数组，否则产品名列变纯文本
- **同子目录下多个三级 overview 的区分**：`brazing-torches-overview` 与 `brazing-rods-overview` 共享 `subCategoryId: 'welding-gas-equipment'`，因此内容查找和对比表都不能只按 subCategoryId 匹配。`CategoryLandingContent` 提供可选 `overviewId`（放该三级 overview 的 id），Products.tsx 的 landingContent 查找优先用 `overviewId === activeThirdCategory`；comparisonMap 也以 `activeThirdCategory` 优先（`'brazing-torches-overview'`→`brazingTorchesComparison`、`'brazing-rods-overview'`→`brazingRodsComparison`）再 fallback 到 subCategory/map。传入 CategoryLanding 的 `categoryProducts` 在 overview 节点（`belongsToThird`）时按该 third 过滤（`p.thirdCategoryId === belongsToThird`），保证对比表 rowIdx 能正确映射到对应产品。weld-gas 下其他只有单个三级 overview 的目录（ball-valves/TXV/Sight Glasses）不设 overviewId、继续按 subCategoryId 匹配
- canonical 标签由 `SEO` 组件(`src/components/SEO.tsx`) 生成，全站统一使用**非 www 域名** `https://hvacrnet.com`。全站 URL 统一为**带尾斜杠规范形式**（根 `/` 除外）：canonical、og:url、sitemap、页面内链、JSON-LD url 均指向带尾斜杠的最终地址（例 `/products/valves/ball-valves/`），避免触发 Cloudflare 的 308 跳转。相关常量与点：`src/components/SEO.tsx`(BASE_URL + `withTrailingSlash`)、`src/hooks/useCanonical.ts`(BASE_URL，死代码未被调用)、`src/components/CategoryLanding.tsx`(SITE_URL + `withTrailingSlash`)、Products.tsx(seoUrl/breadcrumb/内链)、Home.tsx(orgSchema url)、`index.html`(og/twitter/canonical 默认模板)、`scripts/generate-sitemap.mjs`(生成尾斜杠 loc)、`scripts/prerender.ts`(从 sitemap 读 URL 并为尾斜杠 path 生成 `<dir>/index.html`，并从 SSR 提取注入各页 og:url)。React Router v7 对带/不带尾斜杠匹配等价，内链用尾斜杠安全。`scripts/ssg.mjs` 为废弃脚本未被 build.sh 引用
- **产品卡片内链（SEO 内链修复 + 详情弹窗）**：`src/components/ProductCard.tsx` 的 "Details" 按钮与产品标题 `<h3>` 内均用**真实 `<Link>`**（非 `<button>`+JS 跳转，Google 爬虫可抓取），`detailHref` 由 Products.tsx 传入，格式 `/products/<cat>/<sub>/<third>/#product-<id>`（带尾斜杠 + hash 定位单款，路径部分返回 200 无 308）。样式沿用原按钮 Tailwind 类 + `inline-flex items-center justify-center`；h3 内层 Link 加 `hover:underline`。改一处 ProductCard 全站生效。**交互**：ProductCard 新增可选 `onDetails` prop，Details 按钮与 h3 标题的 `<Link>` 上挂了 `onClick={handleDetails}`（`e.preventDefault()` + 调用 `onDetails(product)`）。Products.tsx 传 `onDetails={(m)=>setSelectedProduct(m)}`，点击即打开 ProductModal 详情弹窗（参数表/FAQ/描述）。`e.preventDefault()` 阻止 hash 导航、URL 不变、即时弹窗；href 仍保留在 HTML 供爬虫抓取。Related Products 的 Link（无 onDetails）仍走 hash 详情页导航，不受影响。**URL 生成用 `getProductDetailPath(product)`（Products.tsx）按层级动态拼接 categoryId/subCategoryId/thirdCategoryId（仅非空段拼入）**——copper-tubes/filter-driers/insulation-tubes 是「品类/产品」两层结构（无 subCategory/thirdCategory），绝不可固定三层拼接，否则中间层变 `undefined` 破坏链接。
- **robots.txt**：`public/robots.txt` 中 `Sitemap:` 固定用非 www `https://hvacrnet.com/sitemap.xml`（勿写回 www，否则 301）。构建自动复制到 dist。
- **IndexNow 验证文件**：`public/d98f0b70824c48fb80e481997b2fd942.txt`（Bing Webmaster Tools key，内容即 key 一行、无其他字符），构建自动复制到 dist，线上 200 + text/plain。key 变更时同步更新该文件并部署。
- **IndexNow 主动推送（部署后执行，仅覆盖 Bing/Yandex/Seznam/Naver，对 Google 无效）**：`scripts/indexnow-submit.mjs` 分两路：
  - **增量优先**：构建时 `scripts/generate-sitemap.mjs` 在 dist 生成 `.indexnow-changes.json`（/guides/ + 已发布文章 + backlink 产品页 URL 清单）。提交脚本若存在该文件，则与 `.indexnow-changes-state.json`（gitignore）记录的上次已提交 URL 集合做 diff，只提交实际变化 URL（同次部署内 Set 去重）；HTTP 200/202 才写 state，后续无新增则跳过（防 429）。
  - **fallback 全量**：无 changes 文件时读取 sitemap（dist 优先 → build → public → 远程 hvacrnet.com 兜底），POST 全量 URL，通过 `.indexnow-last.json`（gitignore）记录 sig，sitemap 无变化跳过。
  - key 由 `INDEXNOW_KEY` 环境变量管理（缺省回退项目已验证 key）；对 429 做有限重试+指数退避（5s/10s，最多 3 次）；HTTP 200/202 只表示"已接收"，不等于已收录。任何异常 `process.exit(0)` 不影响部署。
  - **入口是 `scripts/post-deploy-indexnow.sh`，必须在生产部署成功【且线上已可访问之后】手动/CI 执行；禁止放入 build 阶段或 `[dev]` 预览链路**（旧版曾在 build.sh 末尾调用、用错误旧 key 导致构建日志 403，已移除——现在构建日志不应再出现 IndexNow）。手动调用：`node scripts/indexnow-submit.mjs`。
- 301 重定向：`www.hvacrnet.com` → `https://hvacrnet.com`（server.js 中间件读取 `X-Forwarded-Host` 头判定来源 host，全站只有非 www 一个可访问版本）
- **Soft 404 防御（Cloudflare Pages 生产行为）**：未匹配路径的响应由 `404.html` + `_worker.js` 决定，禁止再引入全匹配 `/* /index.html 200` SPA 兜底（曾导致任意伪造路径 200 + 首页内容，被 Google 判 soft 404）。关键机制：
  - 顶层 `404.html` 会禁用 Pages 内置的 SPA fallback（无 404.html 时未匹配路径自动服务根 index.html 200——这是当初 soft-404 的真正根源）。`public/404.html` 为站点风格 404 页（noindex + 返回首页/产品页链接）。
  - **`_redirects` 的 200 rewrite 规则在实际生产环境不生效**（项目为 Advanced Mode `_worker.js`，请求被 worker 接管，实测 200 规则全部落空、仅 301 生效）；CSR-only overview 页面（无静态 HTML、不进 sitemap）的兜底必须写在 `_worker.js`：
  - `public/_worker.js` 维护 `OVERVIEW_REWRITES` Set（11 个 overview 路径，如 `/products/valves/ball-valves/ball-valves-overview/`），命中时 `env.ASSETS.fetch` 根 `/`（URL 不变、客户端 React Router 按原路径渲染），其余请求透传 ASSETS。
  - 新增 isOverview 三级目录时，必须同步把其路径加入 `_worker.js` 的 `OVERVIEW_REWRITES`，否则线上该 overview 会 404（预渲染阶段不生成其静态 HTML）。
- 每页有且仅有一个 h1（页面核心标题）：Home hero、About/Markets 主标题、Contact Us、Products/CategoryLanding 类目标题；eyebrow 标签（Who We Are/Global Reach 等）用 `p` 渲染；Products 404 文案用 `p` 避免与主 h1 并存
- **Products 页 banner H1 动态读取页面主题**（`pageHeading` 派生，Products.tsx）：产品详情页（单产品 third 或两层单产品 sub）H1=产品完整名；三级目录页 H1=三级目录名；二级目录页 H1=二级目录名；一级品类页 H1=品类名；`/products/` 根 H1="Products"。Overview/landing（isLandingOverview）场景 banner 不用 h1（改 `<p>` 呈现品类名），由 CategoryLanding 提供该页唯一 h1。共享容器三级目录（多产品共 thirdCategoryId，如 brazing-torches）视为目录页——`thirdDetailProduct` 仅当某 third 下恰好 1 个产品时才为详情产品，否则为 null

## 用户偏好与长期约束
- 英文为主，预留阿拉伯语切换框架
- 工业风简洁专业设计
- 主色：深蓝 #1a3a5c + 白底 + 浅灰分隔
- 强调色：橙色 #e8722a 用于 CTA
- 字体：Inter
- 响应式，适配移动端
- 轻动效（hover + 滚动渐入），不过度

## 常见问题和预防
- 产品图片暂用占位图，后续替换
- **过滤面积单位约定**：DFS 可换芯过滤干燥器（fd-5）的过滤面积为 cm² 量级（1-3 芯：420/840/1260 cm²），严禁写成 m²（线上曾出现 "420 to 1260 m²" 的物理不可能表述，已修正）。Contact 页 "1,000+ m²" 是仓库面积（Ready-Stock），数量级合理、与产品规格无关，勿误改。新增过滤类产品规格时，过滤面积一律用 cm²
- Brazing Rods 3 个产品（rod-r25/rod-f13/rod-f13-pro）的正文/features 已把学术关键词 "filler metal" 统一替换为 "rod"（如 rod feed/rod distribution），FAQ 保留原 "filler metal" 表述（用户认可）
- TXV 系列（tx-1~tx-4）图片已替换为实物图：tx-1 TRF `tx-trf-01.png`、tx-2 TER `tx-ter-01.png`、tx-3 TF 内平衡 `tx-tf-01.png` + 外平衡 `tx-tfw-02.png`（两张）、tx-4 TF-Core `tx-core-01.png`（均位于 `public/images/`）
- 询盘表单改用 web3forms：前端 fetch `https://api.web3forms.com/submit`(JSON)，access_key=`b6cec139-6ea9-4c1c-ad3a-f7bf908421a8`、subject/from_name 固定；成功绿色提示+重置，失败红色提示，无后端
- Contact 侧边栏：Get in Touch（Email/WeChat/WhatsApp/Address，高度等齐）+ Follow Us（Instagram→instagram.com/hvacr_net、TikTok→www.tiktok.com/@kongheng66）+ 20+ Years 徽章
- WeChat 二维码缩略图 `public/images/wechat-qr.jpg`（3.5rem，hover scale(3)+box-shadow，点击全屏 modal）
- **env 陷阱：依赖(node_modules)在 pipeline/worktree 中会被清空，`pnpm run dev` 报 `vite: not found` 导致预览/test_run 服务探活失败；用 `pnpm install` 恢复后再验证**
- **产品详情分条渲染（`src/components/ProductModal.tsx` 内 `ProductDescription`）**：产品 `description` 若每一行都以 `•`/`-`/`*` 开头 → 渲染为 `<ul><li>` 竖排列表（橙色圆点、悬垂缩进、`space-y-2`=8px 间距、不加序号）；否则（纯文本段落，如铜材/保温类多段描述）→ 按行渲染为多个 `<p>` 段落。**严禁用 `description.split('\n\n')` 拆段再塞进单个 `<p>`**——数据里分条用单换行 `\n`，空行拆分必然失效导致多条黏成一坨。新增产品 description 分条请统一用 `\n` + 行首 `• ` 书写
- **对比表排版（category overview / 参数表通用约束）**：所有品类对比表、参数表共用 `src/components/DataTable.tsx`，改动该组件即全站生效。硬性约束（由 `scripts/check-table-readable.mjs` 在构建期强制校验，build.sh 中若失败则中止）：
  - 表格必须 `table-auto` 自适应列宽（禁止 `table-fixed`、禁止固定百分比 colgroup 宽度——会把窄列压死导致内容挤成一团）；
  - 表头与单元格**禁止 `break-all`**（会断词），统一 `overflow-wrap: normal`，配合 `atomizeText` 只在空格/逗号/斜杠处整词断行，不在单词中间拆；
  - 单元格/表头 padding 统一 `px-3.5 py-2`（左右 14px，相邻列净距 ≥16px），窄列（`#`/Model/Product）设 `min-w-*` 兜底；
  - 对齐规则（对比表自动）：数值/短规格列（`#`、Models、Port Size、MWP、Temp Range、Kv 等）表格与表头 `text-center` 居中；长文本列（Product、Series、Refrigerant、Connection、Structure 等）`text-left`；所有单元格 `vertical-align: middle` 垂直居中。`shouldCenterCol`（`getAlignClass`）按 header 关键词判断居中对齐。
  - 复合滤料配比（含 `+`，如 Filter Media "80% Mol. Sieve\n+ 20% Alumina"）数据用 `\n` 分隔，`atomizeText` 将每行渲染为**块级 `<span class="block">`** 强制两行，只在 `\n` 处断行，不依赖 white-space/word-break。
  - `headerWidthOverrides` prop 保留仅为 API 兼容，已不再应用固定宽度。DataTable 组件源码注释中不要出现 `break-all`/`table-fixed` 字样（构建自检会把注释剥离后检查，但避免误导）。
  - **列级配置（数据驱动）**：DataTable 支持可选 `colConfig`（按列索引 `{ minWidthClass, nowrap }`），用于个别表加宽某列或强制单行，`CategoryLanding` 的 comparisonData 透传。filter-driers 对比表已用：Filter Media 列 `min-w-[8rem]`+`\n` 两行、Connection 列 nowrap、Port Size 列 `min-w-[8rem]`+nowrap、Series 列 nowrap（整行不换行）。不要硬编码列宽到组件本身。
  - 校验脚本 `scripts/check-table-readable.mjs`：剥离注释后断言 no `break-all` / no `table-fixed` / 至少 2 处 `px-3* py-2`，违反即退出非 0。

## 发布到正式站 SOP（强制）

官网为静态站，正式发布链路固定为三段：本地工作区 → GitHub main → Cloudflare Pages 自动构建 → https://hvacrnet.com 。Cloudflare 只从 GitHub main 构建。内部预览（*.coze.site 等）不是正式站，绝不允许仅凭预览或"部署命令返回成功"就声称已上线。

任何需要正式上线的改动（新增/修改产品、页面、导航等），必须按顺序完成并逐项核验：

> **产品级 FAQ 门禁（发布前必检硬规则）**：任何标记为发布（`published !== false`）的产品，必须在其 SEO 文档基础上，向 `product.faq: ProductFAQ[]` 写入至少 3 条**针对该型号的专属**问答。上架新产品时，必须同步把该产品 SEO 文档里的 FAQ 写入 `faq[]`（并把 seed `src/data/product-faq-seed.ts` 中该 id 的新定制 FAQ 作为覆盖来源），否则不得标记发布、不得通过发布核验。禁止让产品页只回退显示品类通用问题。`scripts/generate-sitemap.mjs` 的 `isProductContentComplete` 已把 FAQ 完整度（`faq` 非空且 ≥3 条）纳入发布判定——不满足即不生成三级深链。注意：产品页 FAQ **只展示型号专属问答**，`getProductFAQs` 已不再自动追加全站通用 FAQ；`UNIVERSAL_FAQS`（MOQ/证书/替代大牌 3 条）仅作为无专属问答时的兜底安全网保留在源码，**不会进入任何产品的输出**。

1. 本地完成修改并 `git add` + `git commit`。
2. `git push origin main` 推送到 GitHub（被拒绝需先 pull/rebase，禁止强推掩盖问题）。
3. 推送后必须执行 `git rev-parse origin/main` 并与本地 `git rev-parse HEAD` 比对：两个 hash 必须完全一致，不一致即视为发布失败，需重试推送。
4. 确认 Cloudflare Pages 最新一次部署对应的 commit hash 为本次 hash 且状态 success（通过 Cloudflare API 查询 deployments）。
5. 线上验证（必须以 hvacrnet.com 实际返回为准）：
   - 新增产品/分类：curl 对应正式 URL 确认可访问；
   - 确认 https://hvacrnet.com/sitemap.xml 已包含新 URL；
   - 涉及导航/计数的，确认菜单与数量已更新。
6. 部署成功且线上可访问后，执行 IndexNow 提交：`bash scripts/post-deploy-indexnow.sh`（只在本步执行，禁止提前到 build 阶段；仅覆盖 Bing/Yandex/Seznam/Naver，对 Google 无效）。
7. 只有第 3、4、5、6 步全部核验通过，才能在汇报中写"已部署到正式站"；否则必须如实说明卡在哪一步。

注意：deploy / repo push 等命令即使返回成功，也不代表代码已到 GitHub 或已上线；唯一可信标准是 origin/main 的实际 hash 与线上实际内容。
