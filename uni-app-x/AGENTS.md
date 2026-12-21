# Wot UI X 开发约定

本目录是独立的 uni-app x 示例工程，与旧库在同仓维护。这里的路径和渲染约定覆盖根目录中针对旧 uni-app 的约定。

维护组件库内部迁移、历史实验或交接验收时，再读 [库内部迁移维护](MIGRATION-MAINTENANCE.md)。业务项目换库使用 `migrate-wot-ui-to-x`；库内部流程不并入该业务 Skill。

- 基线：uni-app x Vapor，HBuilderX 5.31+，TypeScript，样式隔离 2.0。
- 库源码：`uni_modules/wot-ui-x/`；组件：`components/wd-<name>/wd-<name>.vue`、`types.ts`、`index.scss`。
- 公共样式源码和 Schema 放在 `styles/`，公共主题生成产物放在 `styles/generated/`。维护入口见[样式文件维护指南](uni_modules/wot-ui-x/styles/README.md)。
- 示例：`pages/<name>/index.uvue`；示例辅助组件：工程 `components/`，使用 `.vue`。使用 demo-group / demo-group-item 组织演示。
- Demo 首页及组件页尽量保持旧 uni-app 版的品牌布局、分类、示例顺序、文案和交互；仅展示已迁移能力，平台专属验证放在通用示例之后，未实现组合明确记录差异。
- 测试：`tests/`；本阶段文档：模块 `readme.md`。不改写旧库 API 文档来宣称 x 兼容。
- 普通组件默认使用 `.vue`；仅页面、`App.uvue` 及工具链明确要求的场景保留 `.uvue`，不按平台能力多少区分后缀。两类 SFC 均遵守 uni-app x 原生渲染约束。
- 一个 SFC 只有一个 script setup。共享通信与 App Vapor 使用公开 Vue API，不访问 VNode、subTree、实例私有字段。按 2026-10-27 用户确认，非 App 排序原型允许在独立 `order-vnode.ts` 中只读已渲染 VNode/subTree；组件通过条件编译隔离该依赖，不使用 `$.uid`/`$.exposed`，不把小程序 VDOM 标识当作完整子树存在的保证。
- 导入运行时 props 定义时，模板显式使用 `props.xxx`；当前 Vapor 编译器未必能为导入对象中的属性建立裸变量绑定。
- 原生 button 不支持子组件，自定义图标/加载/文本组合用 view 承载，原生交互由与视觉 view 同父、同层的叶子 button 承接；App 的 z-index 仅比较直接兄弟，不依赖跨层级覆盖。长页面使用 `scroll-view direction="vertical"`，不使用已废弃的 scroll-y。
- 保留 wd-* 命名和已实现 API 语义；尚未实现的能力明确记录，不添加无作用的兼容 props。
- 文本显式使用 text，并显式设置颜色和字号；原生共用样式使用简单 BEM class、显式 flex 方向，不使用 deep、关系选择器和伪元素。Web 框架默认样式的修正必须放入 WEB 条件编译块。
- 基础、语义、组件令牌保留现有命名；主题系统使用 X 自有 Schema + 预编译 TS Resolver，Schema 是默认值、value 与依赖的唯一来源。组件普通视觉样式在 `index.scss` 通过 `theme-use` 使用单层组件变量，必要例外才写最小 `theme.contract.ts`；生成文件不手改，不再创建 `css-tokens.json`。原生样式不输出嵌套 var 或以 var 为值的变量；计算/绘制/原生参数通过最终值适配，不能仅改探针即宣称支持。
- 模块必须自包含；禁止运行时引用外层 src、Demo、仓库内部 workspace 包。字体和图片放模块 static。
- `pnpm build:x-assets` 已读取 X 自有 Schema、本地图标映射和字体，生成文件不手改；`--check-theme-schema` 只读检查生成一致性。一次性旧库导入器不属于标准构建链；普通组件 SCSS 消费和统一准入仍在迁移，不能把生成链完成当作全部样式迁移完成。
- 校验：`pnpm lint:x`、`pnpm type-check:x`、`pnpm test:x`、`pnpm build:lib:x`。这些不替代 HBuilderX 编译与真机验收。
- x 的组件测试使用浏览器 Vue 适配，仅验证逻辑契约；不得称作 Vapor 或原生渲染测试。
- 根 pnpm lint/type-check/build 继续服务旧库。x 使用独立入口，不升级旧库编译链。
- 初期模块版本为 alpha；未经验证的平台标记为未验证，不直接宣称全端支持。

## HBuilder V 运行时误选父工程

- 本机 HBuilder V Alpha / SDK 5.33.2026102115-alpha 曾在界面启动或 SDK CLI 传入本目录绝对路径时，实际编译父工程 `wot-ui`，报旧 `uni-app/src/pages.json` 错误。先核对日志中的工程名，避免把该错误当作 x 工程源码问题。
- 优先复用已成功的办法：先在 HBV 中将本目录导入为 `uni-app-x` 项目，再通过其已安装 SDK 的 CLI 传项目名 `--project uni-app-x`。CLI 路径与完整 Web 命令见 [README 开发章节](README.md#开发)。此办法针对 SDK CLI，不代表 HBV 主程序 CLI 接受相同参数。
- 已验证范围：2026-10-27 Web 使用项目名成功运行原仓库工程，详见 [运行记录](verification/2026-10-27-tabs-web.md)。Android 按项目名启动尚未验证；必须分别确认目标工程编译成功、文件同步和设备实际启动。
- 临时独立副本仅作后备方案。2026-11-03 安卓真机曾通过当前源码副本编译、同步并启动成功；副本需能解析原工程依赖，且原仓库后续修改不会自动同步。不要将副本运行成功写成原目录启动问题已解决。

## Vapor BEM

组件的共用布局使用模块内的 Sass mixin：在组件样式按相对路径引入 `@use '../../styles/bem' as *;`。只用四种路径：`b(button)`、`b → e(content)`、`b → m(block)`、`b → e(native) → m(active)`。每次传一个短名，例如 `@include b(button) { @include e(content) { flex-direction: row; } }` 输出 `.wd-button__content`。基础类和修饰类直接绑定到同一受影响节点，保持原来的状态、规则顺序和主题优先级。不要在这些 mixin 中手写后代选择器；已有平台专属修正放在条件编译块中。嵌套内部组件按实际深度调整 Sass 导入路径。

早期 BEM 等价检查器和冻结基线见[本地归档](tasks/2026-11-10-all-component-css/checkpoints/release-script-archive/README.md#bem-等价检查)。当前样式由发布检查核对。

## 组件级 CSS 变量

预编译主题变更已[归档](../openspec/changes/archive/2026-11-13-precompile-uni-app-x-theme-schema/proposal.md)，当前作者体验与旧台账退役由 [simplify-uni-app-x-theme-authoring](../openspec/changes/simplify-uni-app-x-theme-authoring/proposal.md) 跟踪，验证进度见该变更的 [verification.md](../openspec/changes/simplify-uni-app-x-theme-authoring/verification.md)。原 `tasks/2026-11-10-precompiled-theme/STATUS.md` 保留历史进度与交接，不作为当前任务授权；当前开发约定见 [THEME-DEVELOPMENT.md](tasks/2026-11-10-precompiled-theme/THEME-DEVELOPMENT.md)。并行代理仅修改当批白名单，每批独立复核；历史目录数和已生成资产不代替实际平台验收。

最终约定：三层依赖由 Schema 唯一维护，构建校验并生成 TS Resolver、类型与 Sass 默认。Provider 合并原始显式覆盖、统一发布最终组件变量并成为 CSS 边界，不自动发布基础/语义名称；这些层的主题修改使用 themeVars。普通覆盖放在 Provider 内、组件本身或 Provider customStyle；原 props/customStyle 的属性优先级保留。RootPortal 在实际外移根同步逻辑主题，普通逻辑祖先 CSS 不自动迁移。

新路径由 `scripts/wot-ui-x/theme/theme-style-acceptance.json` 作为唯一准入源，按 Token/consumer/真实节点/状态/属性/平台/renderer/证据登记；生成的 Sass 消费表与编译后落点双向核对。组件使用 `theme-use(property, role)` 并沿用 b/e/m；单参数 `theme-use(role)` 仅用于受控后缀可唯一推导属性的场景。consumer 使用稳定语义标识，不从 selector 猜测，不手写绕过准入的 var。

旧 `css-tokens.json` 已分两批退役，共删除 78 份（7 + 71），新作者不再维护该台账。`scripts/wot-ui-x/theme/current-style-tokens.ts` 从 Schema 的 1,311 个组件 Token、生成 role 索引的 1,377 条消费（原 1,360 + 本轮 17）、4,039 条生产准入和冻结的 `legacy-background-metadata.json` 生成当前消费目录；冻结文件只保存 51 个旧背景的 node/state。两批退役沿用 51 个历史批准键及原有平台范围。

没有 CSS 准入、但需要保留真实 SCSS role 与动态主题回退的例外，在最小契约中显式写 `concreteOnly: true`。该 role 仅使用具体值 fallback，生成 `targets: []`，不得匹配任何 CSS 准入；不能把它当作免验收的 CSS 开关。候选生成工具遇到无既有准入状态的新落点时必须通过 `--states <JSON>` 显式提供 state，不按 Token、类名或默认文案猜状态。

未启用 CSS 的平台/落点必须保留受同一开关控制的具体值动态主题路径，不能只留浅色 Sass 默认。该路径不发布逐实例全量变量，也不计 CSS 验收。几何、Canvas、placeholder 等需要最终有效样式和实际输出一致；同名键用于新节点/属性仍独立验收。

公共 `themeStyleClass` / `themeStyleFallback` 支持 `() => tokens.value`，迁移普通 SCSS 时使用延迟读取，避免已启用 CSS 的路径仍订阅整张主题。没有实际图标/loading等接收节点时不维护其样式读取版本；显式样式重放统一使用公共适配，不在各组件复制。几何/Canvas单位与验收约定见 `tasks/2026-11-10-precompiled-theme/final-style-contract.md`，尚未验证的单位和落点不因该契约存在而开放。

保留 `componentBackground` 兼容入口及 51 个历史背景支持，批准范围由 `scripts/wot-ui-x/theme/css-token-acceptance.json` 维护。`componentStyleToken` 仅返回具体值。旧 scope 准入已退役，新 SCSS 准入使用上文的生产登记。旧清单工具仅保留[源码存档](tasks/2026-11-10-all-component-css/checkpoints/legacy-inventory/README.md)，原始批次清单和验收结果保留。5 份 `local-tokens.ts`（CalendarView、Fab、Resize、RichText、Watermark）继续提供运行时计算和适配。

历史目录探针、组件流程和默认值对照使用[冻结场景重放](verification/repros/css-rollout/README.md#重放目录探针组件流程和默认值对照)。旧生成入口已[归档](tasks/2026-11-10-all-component-css/checkpoints/legacy-replay/README.md)，重放输出写入新的运行目录。

历史矩阵和编译消费使用[冻结证据重放](../scripts/wot-ui-x/release/check-css-rollout.md#冻结证据重放)。矩阵校验通过后生成隔离草稿，编译审计只向标准输出报告覆盖结果。两份旧入口已[归档](tasks/2026-11-10-all-component-css/checkpoints/legacy-matrix/README.md)。

A 波和试点的旧准入生成命令已下线。生成器、退役台账审计与迁移交接工具见[本地脚本归档](tasks/2026-11-10-all-component-css/checkpoints/release-script-archive/README.md)。发行检查仅依赖仓库内容。新增或扩大 CSS 准入仍需平台实测，用 `pnpm check:x-evidence` 单独复核本地原始报告、源码摘要和支持矩阵证据文件。

维护命令在仓库根目录执行 `pnpm build:x-roles` / `pnpm build:x-roles:check`、`pnpm rebind:x-theme-sources` / `pnpm rebind:x-theme-sources --check`、`pnpm build:x-assets --check-theme-schema`、`pnpm type-check:x` / `pnpm type-check:x:demo` / `pnpm type-check:x:tests`、`pnpm lint:x`、`pnpm test:x-theme-roles` / `pnpm test:x`、`pnpm check:release:x`。rebind 用于已授权等价变更的源摘要机械更新，UI 验收另行记录。具体顺序与分平台条件测试见开发约定。各项检查及目标端的实测范围见上文的验证记录。

生产和 --preview-css 候选副本分开；预览不得发行。实际 Web 明确记录 VDOM/Vapor，iOS/Android 使用 App Vapor。微信小程序维持未实测标记，计划中的验证范围为目标 SDK 编译。生成、jsdom 和类型通过不替代实际平台证据。
