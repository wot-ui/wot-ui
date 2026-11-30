# 定制主题

Wot UI X 的主题由基础、语义和组件三层 Token 组成。业务通过 `wd-config-provider` 声明主题范围，覆盖值会解析为当前组件的最终值。

## 三种入口

| 入口 | 适合场景 | 生效方式 |
| --- | --- | --- |
| `theme-vars` | 临时覆盖一个或多个扁平 Token | 与父级变量合并后重新解析 |
| `theme-config` | 维护品牌主题、明暗模式和组件分组 | 接收 `defineTheme()` 展开后的 `light`、`dark` |
| 局部 CSS 变量 | 调整 Provider 内某个已开放组件节点 | 在实际节点或组件外置类上声明 `--wot-*` |

组件 props 和同节点 `custom-style` 继续拥有更高优先级。需要查看所有属性时，从 [ConfigProvider 全局配置](/x/component/config-provider) 进入。

## 基础覆盖

`themeVars` 使用驼峰命名。以下配置会改变跟随基础蓝色阶的语义和组件值：

```vue
<template>
  <wd-config-provider :theme-vars="themeVars">
    <wd-button type="primary" text="品牌按钮" />
    <wd-tag type="primary">品牌标签</wd-tag>
  </wd-config-provider>
</template>

<script setup lang="ts">
import { reactive } from 'vue'
import type { ConfigProviderThemeVars } from '@/uni_modules/wot-ui-x'

const themeVars = reactive<ConfigProviderThemeVars>({
  blue6: '#7c3aed',
  primary6: '#7c3aed',
  primary7: '#6d28d9'
})
</script>
```

只修改 `primary6` 会覆盖当前语义主色。继续设置 `buttonPrimaryBg` 可以只调整主按钮背景，而不改变其他引用品牌色的组件。

```vue
<wd-config-provider :theme-vars="{ primary6: '#0f766e', buttonPrimaryBg: '#115e59' }">
  <wd-button type="primary" text="保存" />
  <wd-tag type="primary">保留主色</wd-tag>
</wd-config-provider>
```

主题值是已经确定的 CSS 字符串。使用 `var(...)`、Sass `$变量` 或未知 Token 名称会在解析阶段报错。

## 语义主题

`defineTheme()` 把业务分组展开为现有的扁平主题键。可用分组为 `colors`、`typography`、`spacing`、`shapes` 和 `components`，并支持 `base`、`light`、`dark` 三个配置段。

```ts
import { defineTheme } from '@/uni_modules/wot-ui-x'

const brandTheme = defineTheme({
  base: {
    shapes: { main: '10px' },
    components: {
      button: { primaryBg: '#0f766e' }
    }
  },
  light: {
    colors: {
      brand: '#0f766e',
      brandActive: '#115e59',
      text: '#1d1f29',
      surface: '#ffffff'
    }
  },
  dark: {
    colors: {
      brand: '#5eead4',
      brandActive: '#2dd4bf',
      text: '#f5f5f7',
      surface: '#111827'
    }
  }
})
```

```vue
<template>
  <wd-config-provider :theme="mode" :theme-config="brandTheme">
    <wd-button type="primary" text="保存" />
  </wd-config-provider>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { defineTheme, type Theme } from '@/uni_modules/wot-ui-x'

const mode = ref<Theme>('light')
const brandTheme = defineTheme({
  base: {
    shapes: { main: '10px' },
    components: { button: { primaryBg: '#0f766e' } }
  },
  light: {
    colors: { brand: '#0f766e', text: '#1d1f29' }
  },
  dark: {
    colors: { brand: '#5eead4', text: '#f5f5f7' }
  }
})
</script>
```

`base` 同时写入浅色和深色配置。`light` 或 `dark` 中的同名键会覆盖 `base`。切换 `theme` 时，Provider 会从对应模式配置重新解析全部依赖。

### 分组别名

| 分组路径 | 目标 Token |
| --- | --- |
| `colors.brand` | `primary6` |
| `colors.brandActive` | `primary7` |
| `colors.text` | `textMain` |
| `colors.textSecondary` | `textSecondary` |
| `colors.surface` | `filledOppo` |
| `typography.body` | `typographyBodySizeMain` |
| `typography.bodyLarge` | `typographyBodySizeLarge` |
| `typography.title` | `typographyTitleSizeMain` |
| `typography.label` | `typographyLabelSizeMain` |
| `spacing.tight` | `paddingTight` |
| `spacing.main` | `paddingMain` |
| `spacing.loose` | `paddingLoose` |
| `shapes.small` | `radiusSmall` |
| `shapes.main` | `radiusMain` |
| `shapes.large` | `radiusLarge` |
| `shapes.full` | `radiusFull` |

`components` 中的路径会组合成组件 Token，例如 `components.button.primaryBg` 对应 `buttonPrimaryBg`。当前可用的组件键以 `ConfigProviderThemeVars` 和主题 Schema 生成结果为准。

## 嵌套与优先级

嵌套 Provider 按就近配置合并。未设置 `theme` 时继承父级模式，子级同键配置覆盖父级，值为 `undefined` 的变量保留父级设置。

```vue
<wd-config-provider :theme-vars="{ primary6: '#7c3aed', buttonPrimaryBg: '#6d28d9' }">
  <wd-config-provider :theme-vars="{ primary6: '#0f766e', buttonPrimaryBg: undefined }">
    <wd-button type="primary" text="使用最新依赖" />
  </wd-config-provider>
</wd-config-provider>
```

同一 Provider 中，扁平 `themeVars` 与 `themeConfig` 展开结果重复时，扁平 `themeVars` 优先。

当前生效顺序为：

1. 组件同节点显式 props 或 `custom-style`。
2. Provider 内部实际节点上的局部 `--wot-*` 变量。
3. Provider 的 `themeVars` 与 `themeConfig`。
4. X 主题 Schema 默认值。

## 局部组件变量

Provider 根节点只发布最终组件 CSS 变量，基础与语义名称由 Resolver 消费。需要修改某个区域时，把变量写在 Provider 内的实际容器上：

```vue
<wd-config-provider :theme-vars="{ primary6: '#7c3aed' }">
  <view class="campaign">
    <wd-button type="primary" text="活动按钮" />
    <wd-badge type="primary" value="8" />
  </view>
</wd-config-provider>

<style lang="scss">
.campaign {
  --wot-button-primary-bg: #e5484d;
  --wot-button-primary-bg-active: #c9363b;
}
</style>
```

按钮使用局部背景，徽标继续跟随 Provider 品牌色。删除类后，按钮恢复最新的 Provider 值。

组件变量的名称、命中节点、状态和平台范围以组件页公开说明为准。组件内部存在某个 CSS 变量声明，不自动等于该变量已经开放给业务消费。

### Provider 边界

Provider 外部同名 CSS 变量不会穿过 Provider 根。以下写法需要移到 Provider 内部，或写入 Provider 的 `custom-style`：

```vue
<wd-config-provider
  :theme-vars="{ primary6: '#0f766e' }"
  custom-style="--wot-button-primary-bg:#e5484d;"
>
  <wd-button type="primary" text="局部定制" />
</wd-config-provider>
```

基础与语义换肤继续使用 `themeVars`。需要把自定义声明暴露给业务页面时，由业务在相同作用域内声明。

## RootPortal 与外移弹层

RootPortal 在物理根节点重新发布逻辑主题。弹层内容可以继续继承 Provider 的主题，但逻辑祖先上的普通业务 CSS 不会自动复制到外移位置。

```vue
<wd-config-provider theme="dark">
  <wd-popup v-model="visible" root-portal>
    <view
      class="popup-content"
      style="--wot-button-primary-bg:#5eead4;"
    >
      <wd-button type="primary" text="弹层按钮" />
    </view>
  </wd-popup>
</wd-config-provider>
```

页面根节点的接入方式见 [RootPortal](/x/component/root-portal#基本用法)。

## Android 动态变量

HBuilder V SDK 5.33 的 Android App Vapor 中，动态更换或删除 CSS 自定义属性名称可能留下旧值。响应式切换外观时优先使用稳定 BEM class 增删覆盖类，或更新 `themeVars` 的值。

```vue
<view :class="highlighted ? 'campaign campaign--highlighted' : 'campaign'">
  <wd-button type="primary" text="活动按钮" />
</view>

<style lang="scss">
.campaign--highlighted {
  --wot-button-primary-bg: #e5484d;
}
</style>
```

该限制的 SDK 范围和使用边界以项目现有原生验收记录为准。

## 相关文档

- [深色模式](/x/guide/dark-mode)
- [样式覆盖](/x/guide/custom-style)
- [ConfigProvider 全局配置](/x/component/config-provider)
- [Button 按钮](/x/component/button)
