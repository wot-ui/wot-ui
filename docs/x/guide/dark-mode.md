# 深色模式

Wot UI X 的深色模式由 `wd-config-provider` 的 `theme` 控制。组件会在 Provider 范围内使用深色 Token 解析最终值。

## 固定深色

```vue
<wd-config-provider theme="dark">
  <wd-button type="primary" text="深色按钮" />
</wd-config-provider>
```

没有 Provider 时使用浅色默认值。嵌套 Provider 未设置 `theme` 时会继承父级模式。

## 动态切换

```vue
<template>
  <view class="page">
    <wd-config-provider
      :theme="dark ? 'dark' : 'light'"
      custom-style="display:flex;flex-direction:column;min-height:100%;"
    >
      <view class="page__toolbar">
        <wd-button
          size="small"
          :text="dark ? '浅色模式' : '深色模式'"
          @click="dark = !dark"
        />
      </view>

      <view class="page__content">
        <wd-button type="primary" text="主按钮" />
      </view>
    </wd-config-provider>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const dark = ref(false)
</script>

<style lang="scss">
.page {
  display: flex;
  flex-direction: column;
  min-height: 100%;
}

.page__toolbar,
.page__content {
  display: flex;
  flex-direction: row;
  padding: 16px;
}
</style>
```

`theme` 是响应式字符串时，Provider 会在 `light` 和 `dark` 配置之间重新解析，并更新根节点的最终组件变量。

## 跟随业务设置

业务可以把 `dark` 状态接到自己的设置页、账号配置或应用主题状态。当前 X 组件公开 API 提供 `Theme = 'light' | 'dark'` 和 `ConfigProvider`，系统主题监听、持久化和启动恢复由应用自行管理。

```ts
import { ref } from 'vue'
import type { Theme } from '@/uni_modules/wot-ui-x'

const theme = ref<Theme>('light')

function setTheme(next: Theme) {
  theme.value = next
}
```

把同一个响应式值传给 Provider，即可保持页面状态与组件主题一致。

## 品牌深色主题

`defineTheme()` 可以分别为浅色和深色模式提供语义值。`base` 中的形状、间距和组件配置会同时进入两种模式。

```ts
import { defineTheme } from '@/uni_modules/wot-ui-x'

const darkBrandTheme = defineTheme({
  base: {
    shapes: { main: '12px' },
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
<wd-config-provider :theme="theme" :theme-config="darkBrandTheme">
  <wd-button type="primary" text="品牌主按钮" />
</wd-config-provider>
```

`base.components.button.primaryBg` 在两种模式下都使用 `#0f766e`。如果深色模式需要不同按钮背景，把对应值放进 `dark.components.button`。

## 局部深色区域

只在局部内容使用深色主题时，在目标子树增加一层 Provider：

```vue
<wd-config-provider theme="light">
  <view class="page-card">
    <wd-config-provider theme="dark">
      <view class="page-card__dark">
        <wd-button type="primary" text="深色区域按钮" />
      </view>
    </wd-config-provider>
  </view>
</wd-config-provider>
```

局部 Provider 会让范围内的组件切换到深色。离开该范围的兄弟区域继续继承外层浅色模式。

## 页面背景与原生界面

Provider 管理其组件子树。页面背景、状态栏、原生导航栏和 tabBar 需要在应用页面或平台配置中分别处理。一个常见做法是把 Provider 作为全页容器，并为其根节点设置布局与背景：

```vue
<wd-config-provider
  :theme="dark ? 'dark' : 'light'"
  custom-style="display:flex;flex-direction:column;min-height:100%;background-color:#111827;"
>
  <view class="page">
    <wd-button type="primary" text="保存" />
  </view>
</wd-config-provider>
```

如果背景需要跟随主题 Token，在 Provider 内部抽出一个业务组件，通过公开的 `useGlobalConfig().tokens` 读取解析值，再把具体颜色写到业务节点。

## 外移弹层

RootPortal 会把内容移到页面根，并在物理根重新发布逻辑主题。Provider 的深色组件值可以继续生效，业务局部 CSS 需要写在弹层内部或外移根的自定义样式上。

页面根节点和生命周期的接入方式见 [RootPortal](/x/component/root-portal#基本用法)。

## 检查清单

- 页面根和 Provider 都具备可计算的高度与布局。
- 页面业务容器使用主题解析后的具体背景色。
- 自定义组件继续包在需要的 Provider 内。
- 外移弹层内部声明自己的业务局部变量。
- Web、App 和小程序分别检查实际节点、滚动、动画和原生界面。
- Android 动态 CSS 变量切换按 [定制主题](/x/guide/custom-theme#android-动态变量) 的说明处理。

## 相关文档

- [定制主题](/x/guide/custom-theme)
- [样式覆盖](/x/guide/custom-style)
- [ConfigProvider 全局配置](/x/component/config-provider)
