# 从 uni-app 迁移

Wot UI X 面向 uni-app x Vapor，工程模型、渲染约束和主题入口与经典 uni-app 版本不同。迁移时按功能层逐项处理，并保留原页面的业务结构、文案和已确认交互。

## 迁移概览

| 既有内容 | X 工程对应 |
| --- | --- |
| `App.vue` | `App.uvue` |
| `pages/**/*.vue` | `pages/**/*.uvue` |
| 库内普通 Vue 组件 | 继续使用 `.vue` |
| `uni_modules/wot-ui` | `uni_modules/wot-ui-x` |
| `@/uni_modules/wot-ui` | 组件使用 `@/uni_modules/wot-ui-x` 下对应入口 |
| 全局 SCSS 主题入口 | `ConfigProvider`、`themeVars`、`themeConfig` |
| `Locale` 公共语言包 | 改用 Wot UI X 的 `Locale` 和语言包导入路径 |
| Vue DOM 样式穿透 | 组件根外置类、受控变量、实际节点样式 |

迁移后的页面继续使用 `wd-*` 标签和中文组件名称。组件 API 以当前 X 组件页和源码类型为准。

## 1. 准备工具链

使用支持 uni-app x Vapor 的 HBuilder V / HBuilderX，工程基线为 `5.31+`。在 `manifest.json` 中启用 Vapor、样式隔离 2.0 和 TypeScript。

```json
{
  "uni-app-x": {
    "vapor": true,
    "styleIsolationVersion": "2",
    "vapor-default-script-lang": "ts"
  }
}
```

项目使用字节码目标时，再增加 `vapor-render-target: "bytecode"`。最终配置与所装 SDK 和目标平台保持一致。

## 2. 替换组件库目录

选择 npm 或 `uni_modules` 安装 Wot UI X。npm 安装执行 `npm install @wot-ui/x`，`uni_modules` 安装则把完整的 `wot-ui-x` 放入 `uni_modules/wot-ui-x`，并保留 `styles/`、`static/`、`index.ts` 和类型文件。

```text
uni_modules/
└── wot-ui-x/
    ├── components/
    ├── composables/
    ├── styles/
    ├── static/
    ├── index.ts
    └── global.d.ts
```

npm 安装时在 `pages.json` 配置 `^wd-(.*)` 到 `@wot-ui/x/components/wd-$1/wd-$1.vue` 的 easycom 规则；`uni_modules` 安装使用目录约定自动扫描。同一应用只保留一套提供 `wd-*` 标签的组件库，避免 easycom 命中错误的同名组件。

安装与首个页面见 [快速上手](/x/guide/quick-use)。

## 3. 调整页面和路由

页面入口改为 `.uvue`，路由继续在 `pages.json` 中注册。

```json
{
  "pages": [
    {
      "path": "pages/order/create",
      "style": {
        "navigationBarTitleText": "创建订单"
      }
    }
  ]
}
```

```text
pages/order/create.uvue
```

普通库组件和辅助组件的后缀以模块实际文件为准。当前 X 库内组件保持 `.vue`，页面和 `App.uvue` 使用 uni-app x 原生渲染约束。

## 4. 调整导入

模板优先使用 easycom：

```vue
<wd-config-provider>
  <wd-button type="primary" text="保存" />
</wd-config-provider>
```

组件标签统一使用 easycom 自动导入，不在页面中重复注册组件。

组合式函数、主题函数和类型从模块根入口导入：

```ts
// npm 安装
import { defineTheme, providePagePortal, useGlobalConfig } from '@wot-ui/x'
import type { ConfigProviderThemeVars, Theme } from '@wot-ui/x'

// uni_modules 安装：将上面的模块路径替换为
// @/uni_modules/wot-ui-x
```

旧文档中的 `@wot-ui/ui` 和 `@/uni_modules/wot-ui` 路径按当前 X 组件页替换。导入前先确认 X 模块是否导出对应函数或组件。

## 5. 接入主题

经典版的全局 CSS 变量入口对应 X 的 Provider 主题配置。页面根节点通常这样接入：

```vue
<template>
  <wd-config-provider :theme="theme" :theme-vars="themeVars">
    <view class="page">
      <wd-button type="primary" text="保存" />
    </view>
  </wd-config-provider>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { ConfigProviderThemeVars, Theme } from '@/uni_modules/wot-ui-x'

const theme = ref<Theme>('light')
const themeVars = reactive<ConfigProviderThemeVars>({
  primary6: '#0f766e'
})
</script>
```

复杂品牌主题使用 `defineTheme()`：

```ts
import { defineTheme } from '@/uni_modules/wot-ui-x'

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
```

主题键、值格式、嵌套和覆盖优先级见 [定制主题](/x/guide/custom-theme) 与 [ConfigProvider 全局配置](/x/component/config-provider)。

## 6. 迁移深色模式

把经典版的全局主题类或页面模式状态接到 Provider：

```vue
<wd-config-provider :theme="dark ? 'dark' : 'light'">
  <view class="page">
    <wd-button type="primary" text="保存" />
  </view>
</wd-config-provider>
```

页面背景、原生导航栏和 tabBar 的外观按平台单独配置。当前 X API 提供浅色和深色模式值，自动跟随系统、持久化和启动恢复由业务管理。

详见 [深色模式](/x/guide/dark-mode)。

## 7. 迁移样式

经典版依赖的 DOM 深层选择器、`:deep()`、样式共享和跨组件 CSS 继承需要逐项改写。

```vue
<wd-config-provider>
  <view class="campaign">
    <wd-button
      type="primary"
      text="活动按钮"
      custom-class="campaign__button"
      custom-style="width:100%;"
    />
  </view>
</wd-config-provider>

<style lang="scss">
.campaign {
  --wot-button-primary-bg: #e5484d;
}

.campaign__button {
  margin-top: 12px;
}
</style>
```

迁移规则如下：

- 根节点布局和外观优先迁移到 `custom-class` 或 `custom-style`。
- 内部节点使用组件页公开的 CSS 变量或细粒度 class 属性。
- 品牌色和 Token 修改使用 Provider 主题。
- Provider 外部的同名变量移到 Provider 内部。
- 外移弹层的样式放在实际外移内容中。
- 平台专用样式放入对应条件编译块。
- 动态局部覆盖优先增删稳定 class。

详见 [样式覆盖](/x/guide/custom-style)。

## 8. 迁移国际化

继续使用 `Locale.use()` 和 `Locale.add()`，将 `Locale` 和语言包的导入路径换成 `@/uni_modules/wot-ui-x` 下的对应入口。已有的显式文案属性和插槽仍优先使用。详见 [国际化](/x/guide/locale)。

## 9. 核对组件 API

迁移每个组件时，按以下顺序核对：

1. 模板标签和组件名。
2. `v-model`、props、事件与插槽。
3. 组件实例方法。
4. 默认值和空字符串回退。
5. 平台专属属性和条件编译。
6. 主题变量的实际节点与状态。
7. 目标平台的实际交互。

当前 X 组件页提供源码快照、示例、API 表和平台说明。经典版存在而 X 尚未实现的能力应改写为可用方案，或留到组件能力补齐后再迁移。

## 10. 迁移页面和 Demo

迁移页面时保留业务信息架构、分类、标题、顺序、初始状态和操作反馈。官网 Demo 展示组件的正式用法，平台能力探针、诊断入口和测试操作说明留在开发验收工程中。

公开演示路由使用 `uni-app-x/docs-demo/` 下实际页面，并在 `pages.json` 注册。文档正文展示用法和源码，在线区域由统一的 Demo 容器打开公开路由。

## 11. 处理原生能力

uni-app x 在不同目标上的原生能力并不完全一致。迁移以下能力时必须逐端核对：

- 原生表单和按钮开放能力。
- 输入法、焦点、光标和键盘类型。
- Canvas、图片导出和绘制上下文。
- 音频、视频、全屏和媒体控制。
- 手势、滚动、吸顶和浮层层级。
- 隐私授权、文件选择、上传和系统权限。
- 窗口尺寸、安全区和横竖屏。

平台确实有限制时，在组件页给出简明边界和可行替代用法。只有 Web 或 jsdom 证据的能力继续标记为未验收。

## 12. 分层验收

迁移完成后按层检查：

| 层级 | 本次应确认 |
| --- | --- |
| 静态 | 文件白名单、类型、格式和链接 |
| 逻辑 | 组件契约、事件载荷和状态切换 |
| Web | HBuilder 编译、页面路由、浏览器交互和控制台 |
| App | Vapor 编译、模拟器或设备启动、原生节点与交互 |
| 小程序 | 开发者工具、基础库、原生组件和真机差异 |
| 发行 | 独立制品、干净消费工程和签名产物 |

逻辑测试和 Web 预览不能替代 App Vapor 或小程序原生验收。审计记录需要区分已执行、已验证和未验证项。

## 迁移检查清单

- `manifest.json` 已启用 Vapor、样式隔离 2.0 和 TypeScript。
- 应用只保留一套 `wd-*` easycom 来源。
- 页面已改成 `.uvue` 并在 `pages.json` 注册。
- 组合式函数和类型使用 X 模块入口。
- Provider 包裹需要主题的页面子树。
- 深层 CSS 覆盖已改写为公开样式入口。
- 外移弹层具备 Portal 页面宿主。
- 已改用 Wot UI X 的 `Locale` 和语言包，核对了内置文案切换和显式覆盖。
- 平台专属 API 已按组件页核对。
- Web、App、小程序和发行的证据分别记录。

## 相关文档

- [快速上手](/x/guide/quick-use)
- [定制主题](/x/guide/custom-theme)
- [深色模式](/x/guide/dark-mode)
- [样式覆盖](/x/guide/custom-style)
- [国际化](/x/guide/locale)
- [ConfigProvider 全局配置](/x/component/config-provider)
