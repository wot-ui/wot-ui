# 快速上手

本节介绍如何在 `uni-app x` 项目中安装、配置并使用 `Wot UI X`。

## 使用之前

使用前，请确保你已经学习过 Vue 官方的[快速上手](https://cn.vuejs.org/guide/quick-start.html)和 uni-app x 提供的[快速上手](https://doc.dcloud.net.cn/uni-app-x/)。

`Wot UI X` 使用 Vapor 渲染器和 TypeScript，工程基线为 HBuilder V / HBuilderX `5.31+`。页面使用 `.uvue` 和 `<script setup lang="ts">`。

## 安装

:::warning 关于安装

`Wot UI X` 提供 `uni_modules` 和 `npm` 两种安装方式，按需选择。

- 使用 `uni_modules` 安装无需额外配置，即插即用；更新组件库时需要处理代码差异。
- 使用 `npm` 安装需要额外配置；更新组件库时无需处理代码差异。

两种方式只选一种，避免重复安装组件。组件标签统一通过 `easycom` 自动导入，无需在页面中重复注册。

:::

### npm 安装

::: code-group

```bash [npm]
npm i @wot-ui/x
```

```bash [yarn]
yarn add @wot-ui/x
```

```bash [pnpm]
pnpm add @wot-ui/x
```

:::

### uni_modules 安装

`Wot UI X` 按 [uni_modules](https://uniapp.dcloud.net.cn/plugin/uni_modules.html#uni-modules) 规范组织。获取 Wot UI X 的 uni_modules 发行制品，将其中完整的 `uni_modules/wot-ui-x` 目录放入项目的 `uni_modules/` 目录，保留组件、样式、类型和静态资源。目录结构如下：

也可以在 [uni-app 插件市场](https://ext.dcloud.net.cn/plugin?id=31015) 导入 Wot UI X。

```text
uni_modules/
└── wot-ui-x/
    ├── components/
    ├── composables/
    ├── locale/
    ├── styles/
    ├── static/
    ├── index.ts
    └── package.json
```

使用 `uni_modules` 安装时，uni-app x 会按照目录约定识别组件，无需额外配置 `easycom.custom`。

## Sass

`Wot UI X` 的组件样式依赖 `sass`。使用 npm 安装时，请确认项目已安装 Sass，推荐使用 `1.98` 及以上版本：

::: code-group

```bash [npm]
npm i sass@^1.98.0 -D
```

```bash [yarn]
yarn add sass@^1.98.0 -D
```

```bash [pnpm]
pnpm add sass@^1.98.0 -D
```

:::

如果编译或开发时出现 `legacy-js-api` 废弃警告，可以在 CLI 工程的 `vite.config.ts` 中启用现代 Sass 编译接口：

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

## 配置

### 导入组件

::: tip 提醒
使用 `uni_modules` 安装时，组件支持 `easycom` 自动导入，无需额外配置；使用 `npm` 安装时，请在 `pages.json` 中添加以下规则。
:::

```json
{
  "easycom": {
    "autoscan": true,
    "custom": {
      "^wd-(.*)": "@wot-ui/x/components/wd-$1/wd-$1.vue"
    }
  }
}
```

如果项目已有 `easycom` 配置，请将 `custom` 规则合并到现有配置中。

### 配置 manifest.json

在工程的 `manifest.json` 中启用 Vapor、样式隔离 2.0 和 TypeScript：

```json
{
  "uni-app-x": {
    "vapor": true,
    "styleIsolationVersion": "2",
    "vapor-default-script-lang": "ts"
  }
}
```

以上内容应合并到现有 `manifest.json`，不要覆盖其他工程配置。

## 使用

配置完成后，在 `.uvue` 页面中直接使用 `wd-*` 标签。下面以按钮为例：

```vue
<template>
  <view class="page">
    <wd-button type="primary" text="保存" @click="save" />
  </view>
</template>

<script setup lang="ts">
function save() {
  uni.showToast({ title: '已保存', icon: 'none' })
}
</script>
```

## 接下来

- [Button 按钮](/x/component/button)
- [定制主题](/x/guide/custom-theme)
- [国际化](/x/guide/locale)
- [常见问题](/x/guide/common-problems)
