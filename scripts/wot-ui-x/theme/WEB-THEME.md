# H5 / 小程序 CSS-first 主题资产（P0）

本阶段只新增生成资产，不切换任何组件的运行路径。依赖 #294 的共享全量 Resolver；App Vapor 继续使用现有单层组件 CSS Token + TS 引擎。后续适配在独立 PR 实施。

## 生成契约

- `theme-web-meta.generated.ts`：统一 Token 索引、`themeVars` 覆盖名、CSS 变量名；组件公共 CSS 名完整保留，基础/语义使用保留内部前缀，不是新的业务覆盖 API。
- `theme-web-recipe.generated.ts`：默认明色表达式 + 暗色差异。数字索引表示 CSS `var()` 引用；字符串保持 Schema 字面值。每种模式首次组装一次 CSS 声明并缓存，之后仅取缓存。这里不求解 Token 值或执行运行期依赖排序。
- `theme-web-{button,icon,loading,popup,overlay,circle}.generated.ts`：组件 Token 与确有需要的外部 Token 的明暗依赖闭包，各自导出精确 Token/Record 类型与具体值解析函数。Button / Popup 的传递依赖（Icon、Loading、Overlay 等）分别解析，不静态导入全量 Resolver。完整 `useGlobalConfig().tokens` 及其公共 CSS 声明仍走全量解析入口。
- 全部资产和哈希由 `pnpm build:x-assets` 更新，`--check-theme-schema` 核对。组件 CSS 名若与内部变量撞名，生成失败而不是静默覆盖。

## 后续适配与验收

1. 将配置注入和数据解析解耦，Provider/RootPortal 按相同公开 `theme` / `themeVars` / `themeConfig` 契约，在物理节点发布 CSS 声明。逻辑读取按组件实际需要导入小范围 Resolver；保留嵌套/暗色、显式覆盖、App 原路径及公共全量 API。
2. 先迁移 Button/Icon/Loading、Popup/Overlay/RootPortal、Circle；验证实际默认/点击/Loading、暗黑切换、嵌套、组件 CSS 覆盖、外移根、Canvas/宿主属性具体值、合法空值与未知键。禁止用部分 `Record` 冒充全量 `ResolvedTheme`。
3. H5 Vapor 实际浏览器比较全部物理 CSS 变量与代表交互；微信/支付宝分别编译并在真实运行时验证变量链、样式隔离和动态 style 更新性能。App Vapor 编译与原端回归不得受上述适配影响。
4. 用同一最小页面和 SDK、真实编译产物 A/B 比较，分别报告 `vendor.js`、独立主题模块、整个主包字节，不将 SDK、字体和 CSS 资源差异误算成 Resolver。未经目标端验收的结果不能作为合并或全端可用结论。

`compile-web-theme.test.ts` 由 Release regression 执行：完整 CSS 配方、名称冲突、角色 Token 覆盖和具体值闭包与全量 Resolver 等价。正式生成资产也进入现有 Release Gate。

## 第一批运行时适配

仅 Web、微信、支付宝启用共享 CSS 配方发布与轻量全局配置；App Vapor 沿用原有具体值发布及全量解析。Button、Icon、Loading 仅读取各自严格 Token 闭包，保留现有经过验证的主题角色策略（不扩大 CSS 变量 admission）。ConfigProvider、RootPortal 公共主题配置和物理 CSS 边界保持一致；显式调用 useGlobalConfig 仍返回完整 Token 对象。Popup、Overlay、Circle 本批保留原有完整解析路径，后续按真实平台验收逐步迁移。

发布前验收：微信/支付宝真实宿主 CSS 自定义属性继承与嵌套别名解析、动态模式切换、局部 CSS 覆盖、Portal 物理目标、自定义主题变量及原生值读取；H5 真实浏览器；App 原路径端到端回归。仅编译成功不能替代目标端运行验收。
