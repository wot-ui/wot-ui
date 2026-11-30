---
demoUrl: /x/demo/index.html#/pages/config-provider/index
---

# ConfigProvider 全局配置

ConfigProvider 为组件树提供主题模式、主题变量和组件默认配置，支持嵌套时继承与覆盖。

## 组件类型

### 主题模式

将 `theme` 设置为 `light` 或 `dark`，当前 Provider 包裹范围内的组件会按照对应主题令牌渲染。

```html
<wd-config-provider theme="dark">
  <wd-button type="primary">深色模式按钮</wd-button>
</wd-config-provider>
```

### 主题变量

`theme-vars` 用于覆盖当前 Provider 范围的扁平主题变量。值须为具体 CSS 字符串。

```html
<wd-config-provider :theme-vars="{ primary6: '#7c3aed', primary7: '#6d28d9' }">
  <wd-button type="primary">局部主色按钮</wd-button>
</wd-config-provider>
```

## 切换主题

通过响应式值可以动态切换主题。

```html
<wd-config-provider :theme="theme">
  <wd-button type="primary">主题按钮</wd-button>
</wd-config-provider>
```

```ts
import type { Theme } from '@/uni_modules/wot-ui-x'

const theme = ref<Theme>('light')
```

## 主题定制

### 语义主题配置

`theme-config` 接收 `defineTheme()` 展开后的 `light`、`dark` 扁平配置。`defineTheme()` 可以使用基础分组、浅色分组和深色分组描述语义主题。

```ts
import { defineTheme } from '@/uni_modules/wot-ui-x'

const themeConfig = defineTheme({
  base: {
    colors: {
      brand: '#0f766e',
      brandActive: '#115e59'
    },
    shapes: {
      main: '5px'
    }
  },
  light: {
    colors: {
      surface: '#f7faf9'
    }
  },
  dark: {
    colors: {
      surface: '#161d1a'
    }
  }
})
```

```html
<wd-config-provider :theme-config="themeConfig">
  <wd-button type="primary">使用语义主题</wd-button>
</wd-config-provider>
```

`base` 会同时进入 `light`、`dark`。同名变量由 `light` 或 `dark` 分组覆盖。组件级主题键可通过 `components` 分组配置。

## 特殊样式

### RootPortal 与外移内容

RootPortal 在物理页面根节点重新发布当前逻辑主题。通过 `root-portal` 外移的弹层可以继续使用 Provider 的组件配置与主题变量。

```html
<wd-config-provider theme="dark">
  <wd-button @click="visible = true">打开弹层</wd-button>
  <wd-popup v-model="visible" root-portal>
    <wd-button type="primary">弹层内按钮</wd-button>
  </wd-popup>
</wd-config-provider>
```

组件的普通逻辑祖先 CSS 不会随内容一起外移。业务页面中的局部 CSS 应继续作用在外移内容自身的节点或外部样式类上。

## 组合式函数

### useGlobalConfig

`useGlobalConfig()` 返回当前最近 Provider 的配置上下文。未包裹 Provider 时返回浅色默认主题。

```ts
import { useGlobalConfig } from '@/uni_modules/wot-ui-x'

const { config, tokens, componentDeclarations, themeStyle } = useGlobalConfig()
```

| 字段 | 说明 | 类型 |
| --- | --- | --- |
| config | 当前主题、主题配置、主题变量和组件默认配置 | `ComputedRef<GlobalConfig>` |
| tokens | 当前主题解析后的完整令牌 | `ComputedRef<ResolvedTheme>` |
| componentDeclarations | 当前 Provider 发布的组件主题键值声明 | `ComputedRef<ReadonlyArray<readonly [string, string]>>` |
| themeStyle | 当前 Provider 的组件主题样式文本 | `ComputedRef<string>` |

## 全局组件配置

### Button 默认配置

通过 `button` 统一设置 `wd-button` 的 `size`、`variant`、`type`、`round`。组件自身显式 prop 优先于全局配置。

```html
<wd-config-provider :button="{ size: 'large', variant: 'soft', type: 'primary', round: true }">
  <wd-button>大号柔和圆角按钮</wd-button>
</wd-config-provider>
```

### Tag 默认配置

通过 `tag` 统一设置 `wd-tag` 的 `size`、`variant`、`round`。

```html
<wd-config-provider :tag="{ size: 'small', variant: 'dark', round: true }">
  <wd-tag>深色小标签</wd-tag>
</wd-config-provider>
```

### 嵌套配置优先级

内层组件配置会覆盖外层同名配置，组件自身显式 prop 的优先级最高。值为 `undefined` 的键不会覆盖父级。

```html
<wd-config-provider :button="{ round: true, size: 'large' }">
  <wd-button>继承大号圆角</wd-button>

  <wd-config-provider :button="{ size: 'small' }">
    <wd-button>小号圆角按钮</wd-button>
    <wd-button :round="false">组件 prop 显式关闭圆角</wd-button>
  </wd-config-provider>
</wd-config-provider>
```

## ConfigProvider Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| theme | 主题模式，可选值为 `light`、`dark`；省略时继承父级，根级使用 `light` | `Theme` | 继承父级（根级为 `light`） |
| theme-config | `defineTheme()` 展开后的浅色与深色语义主题配置 | `ThemeConfig` | `{ light: {}, dark: {} }` |
| theme-vars | 当前范围的主题变量覆盖，值须为具体 CSS 字符串 | `ConfigProviderThemeVars` | `{}` |
| button | Button 默认配置，支持 `size`、`variant`、`type`、`round` | `ButtonConfig` | `{}` |
| tag | Tag 默认配置，支持 `size`、`variant`、`round` | `TagConfig` | `{}` |
| custom-style | 根节点自定义样式 | `string` | `''` |
| custom-class | 根节点外部样式类 | `string` | `''` |

## ConfigProvider Slots

| 名称 | 说明 |
| --- | --- |
| default | 需要应用配置的组件内容 |
