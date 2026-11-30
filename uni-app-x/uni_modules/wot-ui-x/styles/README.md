# 样式文件维护指南

**改库的主题默认值、明暗模式或 Token 依赖，编辑 [theme-schema.json](./theme-schema.json)。** [variable.scss](./generated/variable.scss) 是生成的浅色 Sass 默认值，直接修改会在下次生成时被覆盖。

改某个组件使用主题色、字号或间距的位置，在该组件的 `index.scss` 用 `theme-use` 指定 CSS 属性和 role。遇到无法推导的映射，再编辑同目录的 `theme.contract.ts`。业务项目覆盖主题时，使用 [ConfigProvider 和 defineTheme](../readme.md#configprovider)。

## 手动维护

| 文件 | 什么时候编辑 |
| --- | --- |
| `theme-schema.json` | 新增或调整基础、语义、组件 Token，维护默认值、模式覆盖和引用关系。 |
| `theme-schema-types.ts` | 调整 Schema 的结构或表达式类型时，与构建脚本的解析、校验逻辑一起维护。 |
| `theme-contract.ts` | 调整组件例外映射支持的字段或 `defineThemeContract` 接口。 |
| `_bem.scss` | 调整组件共用的 BEM 选择器生成规则。 |
| `_theme-role.scss` | 调整 `theme-use` 如何校验 role、输出默认值和各平台的 CSS 变量。 |
| `theme.ts` | 调整主题解析入口、Provider 变量输出或历史背景兼容逻辑。 |
| `theme-config.ts` | 调整 `defineTheme` 的分组、别名和覆盖值校验。 |
| `theme-role.ts` | 调整组件按 role 获取主题值、class 或内联样式的逻辑。 |
| `theme-style.ts` | 调整 CSS 生效条件、显式样式优先级或具体值回退。 |
| `style-resolver.vue` | 调整 App 或 Web 如何读取节点最终生效的样式。 |
| `use-resolved-style.ts` | 调整组件如何使用上述读值，以及主题切换、读值失效时如何回退。 |
| `use-explicit-style.ts` | 调整显式内联样式的声明顺序和重放逻辑。 |

## 脚本生成

从仓库根目录依次执行 `pnpm build:x-roles`、`pnpm build:x-assets`。前者从组件的 SCSS、契约、Schema 和准入记录生成 role 映射，后者读取这些结果，生成主题解析代码和样式。只读核对使用 `pnpm build:x-roles:check` 和 `pnpm build:x-assets --check-theme-schema`。

| 生成命令 | `styles/generated/` 内的产物 | 用途 |
| --- | --- | --- |
| `build:x-roles` | `_theme-role.generated.scss` | 供手写的 `_theme-role.scss` 查询 role 对应的 Token、属性和使用位置。 |
| `build:x-roles` | `theme-uses.generated.json` | 记录组件 role 在哪个选择器上使用哪个属性，供后续构建和检查读取。 |
| `build:x-roles` | `theme-roles.generated.json` | 记录 Schema、准入记录、组件契约和 role 产物的摘要，构建时据此检查是否过期。 |
| `build:x-assets` | `variable.scss` | 供 Sass 直接使用的 `$变量: 默认值 !default`。 |
| `build:x-assets` | `theme-resolver.generated.ts` | 明暗主题解析函数、Token 类型和组件 CSS 变量名。 |
| `build:x-assets` | `_theme-style.generated.scss` | Sass 编译所需的默认值、CSS 名称、属性声明和各平台已启用的使用位置。 |
| `build:x-assets` | `theme-style.generated.ts` | 供运行时判断某个节点属性是否已启用 CSS，决定是否需要内联回退。 |
| `build:x-assets` | `tokens.generated.ts` | 兼容用的 Token 定义、历史背景名单和组件 Token 类型。 |
| `build:x-assets` | `theme-build.generated.json` | 记录本次构建的输入和产物摘要，供生成一致性与打包检查使用。 |
