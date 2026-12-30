# H5 / 小程序 CSS-first 主题资产（v2：共享 base+semantic 核 + 全量去重薄片）

本阶段只新增生成资产，不切换组件运行路径。依赖 #294 的共享全量 Resolver；App Vapor 继续使用现有单层组件 CSS Token + TS 引擎。后续适配在独立 PR 实施。

## 生成契约

- `theme-web-meta.generated.ts`：统一 Token 索引、`themeVars` 覆盖名、CSS 变量名；组件公共 CSS 名完整保留，基础/语义使用保留内部前缀 `--wot-x-internal-*`，不是新的业务覆盖 API。
- `theme-web-recipe.generated.ts`：默认明色表达式 + 暗色差异。数字索引表示 CSS `var()` 引用；字符串保持 Schema 字面值。每种模式首次组装并缓存 `getWebThemeCssEntries(mode)`（供 Web 对象补丁使用，避免大字符串重解析）和 `getWebThemeCssStyle(mode)`（供小程序及带 `customStyle` 字符串路径使用）。
- `theme-web-base.generated.ts`：共享的 211 个 base + semantic Token，使用与 #294 相同的 LIS/LCS 共享明暗拓扑序生成（联合图成环时回退分模式），避免在每个组件薄片中重复展开。
- `theme-web-<name>.generated.ts`（自动发现 Schema 中全部 80 个组件 owner）：接收共享 `WebBaseTheme` 与 `overrides`，仅执行组件自身的 `component` 层（及显式 `webScopeExtras` 跨组件依赖）明暗共享赋值。`wd-rich-text` 因支持解析任意用户 `var(--wot-*)`，运行时保留全量入口。
- 全部资产和哈希由 `pnpm build:x-assets` 更新，`--check-theme-schema` 核对。组件 CSS 名若与内部变量撞名，生成失败而不是静默覆盖。

`compile-web-theme.test.ts` 由 Release regression 执行：验证全部 1,544 个 CSS 映射、entries/style 等价与缓存、名称冲突、共享 base+semantic 核与全部 80 个组件薄片与全量 Resolver 逐键等价。
