# 常见问题 FAQ

本节介绍使用 Wot UI X 时常见的问题和解决办法。

## 目前支持哪些平台？

Wot UI X 面向 uni-app x Vapor，提供 Web、App 和微信小程序等目标的组件实现与平台说明。不同组件依赖的原生能力不同，实际支持范围以对应组件页的“平台差异”为准，不能仅凭 Web 预览判断所有平台都可用。

## 组件如何引入？是否支持单独引入？

组件标签统一通过 `easycom` 自动导入，页面中不需要手动 `import` 或注册组件。

- 使用 `uni_modules` 安装时，组件会被自动识别，无需额外配置。
- 使用 `npm` 安装时，需要在 `pages.json` 中配置 `easycom.custom`。

具体配置见[快速上手](/x/guide/quick-use)。组合式函数、类型和语言包等非组件内容，按安装方式从模块入口导入。

## 如何开启暗黑模式？

使用 `wd-config-provider` 设置 `theme="dark"`：

```vue
<wd-config-provider theme="dark">
  <wd-button type="primary" text="深色模式按钮" />
</wd-config-provider>
```

需要跟随业务状态切换时，将 `theme` 绑定到响应式变量。更多配置见[深色模式](/x/guide/dark-mode)和 [ConfigProvider 全局配置](/x/component/config-provider)。

## Sass 抛出大量警告？

如果项目尚未安装 `sass`，建议使用 `1.98` 或以上版本。

如果遇到以下警告：

```sh
Deprecation Warning [legacy-js-api]: The legacy JS API is deprecated and will be removed in Dart Sass 2.0.0.
```

可以在 CLI 工程的 `vite.config.ts` 中启用现代 Sass 编译接口：

```ts
export default defineConfig({
  // ...
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler',
        silenceDeprecations: ['legacy-js-api']
      }
    }
  },
  // ...
})
```

Sass 已废弃部分旧 API，而当前 uni-app 编译链仍会使用这些 API，因此会出现警告。通过 HBuilder 直接运行工程时，无需为组件库额外维护这段 Vite 配置。

## 如何定制主题？

可以使用 `theme-vars`、`theme-config` 或组件开放的局部 CSS 变量定制主题。临时覆盖少量颜色时，优先使用 `theme-vars`：

```vue
<wd-config-provider :theme-vars="{ primary6: '#0f766e', primary7: '#115e59' }">
  <wd-button type="primary" text="品牌按钮" />
</wd-config-provider>
```

主题值必须是具体字符串，不能使用 `var(...)`、Sass 变量或未公开的主题键。需要维护多套品牌和明暗模式时，使用 `defineTheme()`。完整用法见[定制主题](/x/guide/custom-theme)。

## 页面中无法识别 wd-* 组件？

按以下顺序检查：

1. 项目是 uni-app x Vapor 工程，页面使用 `.uvue`。
2. 使用 `uni_modules` 安装时，完整的 `uni_modules/wot-ui-x` 目录已放入项目。
3. 使用 npm 安装时，`pages.json` 中已添加 `@wot-ui/x/components/wd-$1/wd-$1.vue` 的 easycom 规则。
4. 项目中只安装了一套提供 `wd-*` 标签的组件库。
5. 模板标签使用 kebab-case，例如 `wd-config-provider`。
6. 修改 `pages.json` 后已重新编译项目。

如果页面能识别组件但 API 不生效，请继续检查组件页的属性和平台说明。

## Toast 和 Dialog 调用无效果？

`Toast` 和 `Dialog` 需要页面上存在对应的挂载组件，并且在 `setup` 作用域内调用函数：

```html
<wd-toast />
<wd-dialog />
```

```ts
const toast = useToast()
const dialog = useDialog()
```

如果在子组件中调用，请为挂载点和 `useToast()`、`useDialog()` 指定同一个 `selector`。Wot UI X 不支持经典版的全局挂载方式，函数调用应放在页面或组件的 `setup` 中。

## 为什么弹出了多个 Dialog 或 Toast？

检查当前页面及其子组件中是否存在多个相同 `selector`，或者多个未设置 `selector` 的 `wd-dialog`、`wd-toast`。同一通道只应保留一个挂载点。

需要多个独立通道时，请分别设置唯一的 `selector`：

```html
<wd-dialog selector="order-dialog" />
```

```ts
const orderDialog = useDialog('order-dialog')
```

## 为什么组件文档中都是从 @/uni_modules/wot-ui-x 导入？

组件文档的脚本示例默认使用 `uni_modules` 安装路径。使用 npm 安装时，将公共函数、类型和语言包的导入路径替换为 `@wot-ui/x`：

```ts
import { useDialog } from '@/uni_modules/wot-ui-x'
```

替换为：

```ts
import { useDialog } from '@wot-ui/x'
```

带子路径的导入同样替换前缀。组件标签仍由 easycom 自动引入，不需要因为安装方式改变而手动注册。

## 为什么外部 CSS 覆盖不到组件？

组件和 `ConfigProvider` 之间存在样式边界，普通祖先节点上的同名 CSS 变量不会自动传入组件。优先使用组件公开的 `custom-class`、`custom-style`、主题变量或插槽：

```vue
<wd-config-provider>
  <view class="campaign">
    <wd-button type="primary" text="活动按钮" />
  </view>
</wd-config-provider>

<style lang="scss">
.campaign {
  --wot-button-primary-bg: #e5484d;
}
</style>
```

变量需要写在 `ConfigProvider` 内部的实际节点上。不要依赖 `:deep()` 或组件未公开的内部类名。更多说明见[样式覆盖](/x/guide/custom-style)。

## ConfigProvider 为什么没有覆盖整个页面？

`wd-config-provider` 只管理它包裹的内容，不会自动改变页面背景、原生导航栏、状态栏和 tabBar。需要整页深色背景时，把页面内容放进 Provider，并让 Provider 根节点撑满页面：

```vue
<wd-config-provider
  theme="dark"
  custom-style="display:flex;flex-direction:column;min-height:100%;background-color:#111827;"
>
  <view class="page-content">
    <wd-button type="primary" text="深色页面按钮" />
  </view>
</wd-config-provider>
```

原生导航栏、状态栏和 tabBar 的外观仍由 uni-app x 的页面配置和平台能力决定。

## 弹层被裁剪或 RootPortal 无法显示？

需要把弹层外移到页面根节点时，将 `targetId` 绑定到已有的页面根 `view`，并同步页面显隐和卸载状态。微信和支付宝小程序使用原生页面根。

```vue
<template>
  <view :id="targetId" class="page">
    <wd-popup v-model="visible" root-portal>
      <view class="popup-content">弹层内容</view>
    </wd-popup>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onHide, onShow, onUnload } from '@dcloudio/uni-app'
import { providePagePortal } from '@/uni_modules/wot-ui-x'

const visible = ref(false)
const { targetId, setActive, dispose } = providePagePortal({ usePageRoot: true })

onHide(() => setActive(false))
onShow(() => setActive(true))
onUnload(dispose)
</script>
```

如果出现 `host-not-ready`，检查根 `view` 的 ID 绑定、宽度和高度。如果只需在原位置显示，可关闭 `root-portal`。

## 页面使用 scroll-view 后无法滚动？

检查 `scroll-view` 是否设置了有效高度和 `direction="vertical"`。在 flex 页面中通常需要同时设置 `flex: 1` 和 `height: 0`：

```vue
<scroll-view direction="vertical" class="page-scroll">
  <view class="page-content">页面内容</view>
</scroll-view>

<style lang="scss">
.page-scroll {
  height: 0;
  flex: 1;
}
</style>
```

如果不需要页面级滚动容器，可以去掉外层 `scroll-view`，改用页面原生滚动。

## 组件文案为什么还是中文？

组件默认使用简体中文。切换语言时先导入语言包并调用 `Locale.use()`：

```ts
import { Locale } from '@/uni_modules/wot-ui-x'
import enUS from '@/uni_modules/wot-ui-x/locale/lang/en-US'

Locale.use('en-US', enUS)
```

显式设置的文案属性和插槽优先于语言包。需要修改组件默认文案时，使用 `Locale.add()`。完整说明见[国际化](/x/guide/locale)。

## Web 正常，但 App 或小程序表现不同？

Web、App 和微信小程序使用不同的渲染与原生能力。浏览器中布局正常、点击正常，并不代表原生节点、键盘、Canvas、权限、手势和弹层定位也正常。

排查时先查看组件页的平台说明，再记录 HBuilder 版本、目标平台、页面路由、操作步骤和运行日志。必要时提供一个最小页面和实际截图，以便区分平台限制与使用方式问题。

## 从经典版只替换导入路径为什么不能运行？

Wot UI X 使用 uni-app x 的工程配置、文件后缀、主题解析和弹层接入方式。迁移时应按照[从 uni-app 迁移](/x/guide/migration)逐项调整，不能只把 `wot-ui` 替换成 `wot-ui-x`。

## 如何反馈问题？

请提供 Wot UI X 版本、HBuilder 版本、目标平台、一个最小复现页面、使用的组件属性和预期/实际结果。将 Web 预览结果与 App、小程序或设备结果分开说明，便于快速定位问题。

## 还需要查看哪些文档

- [快速上手](/x/guide/quick-use)
- [定制主题](/x/guide/custom-theme)
- [深色模式](/x/guide/dark-mode)
- [样式覆盖](/x/guide/custom-style)
- [国际化](/x/guide/locale)
- [ConfigProvider 全局配置](/x/component/config-provider)
