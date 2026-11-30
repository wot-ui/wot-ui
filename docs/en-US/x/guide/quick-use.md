# Quick Start

This section introduces how to install, configure, and use `Wot UI X` in a `uni-app x` project.

## Before Use

Before using, make sure you have read the official Vue [Quick Start](https://vuejs.org/guide/quick-start.html) and the uni-app x [Quick Start](https://doc.dcloud.net.cn/uni-app-x/).

`Wot UI X` uses the Vapor renderer and TypeScript. The project baseline is HBuilder V / HBuilderX `5.31+`. Pages use `.uvue` and `<script setup lang="ts">`.

## Installation

:::warning About Installation

`Wot UI X` provides two installation methods: `uni_modules` and `npm`. Choose one as needed.

- `uni_modules` works without additional configuration; updates may require resolving code differences.
- `npm` requires additional configuration; updates do not require resolving code differences.

Choose only one method to avoid installing duplicate components. Component tags use `easycom` automatic import and do not need to be registered again in each page.

:::

### npm Installation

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

### uni_modules Installation

`Wot UI X` follows the [uni_modules](https://uniapp.dcloud.net.cn/plugin/uni_modules.html#uni-modules) convention. Get the Wot UI X uni_modules release artifact and copy its complete `uni_modules/wot-ui-x` directory into the project's `uni_modules/` directory, keeping its components, styles, types, and static assets together:

You can also import Wot UI X from the [uni-app plugin marketplace](https://ext.dcloud.net.cn/plugin?id=31015).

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

With `uni_modules`, uni-app x discovers components by their directory convention. No additional `easycom.custom` rule is required.

## Sass

`Wot UI X` component styles depend on `sass`. When installing with npm, make sure Sass is installed in the project. Version `1.98` or later is recommended:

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

If build or development reports a deprecated `legacy-js-api` warning, enable the modern Sass compiler API in the CLI project's `vite.config.ts`:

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

## Configuration

### Import Components

::: tip Reminder
With `uni_modules`, components support `easycom` automatic import without additional configuration. With npm, add the following rule to `pages.json`.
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

If the project already has an `easycom` configuration, merge the `custom` rule into it.

### Configure manifest.json

Enable Vapor, style isolation 2.0, and TypeScript in the project's `manifest.json`:

```json
{
  "uni-app-x": {
    "vapor": true,
    "styleIsolationVersion": "2",
    "vapor-default-script-lang": "ts"
  }
}
```

Merge these settings into the existing `manifest.json`; do not replace other project settings.

## Usage

After configuration, use `wd-*` tags directly in a `.uvue` page. For example:

```vue
<template>
  <view class="page">
    <wd-button type="primary" text="Save" @click="save" />
  </view>
</template>

<script setup lang="ts">
function save() {
  uni.showToast({ title: 'Saved', icon: 'none' })
}
</script>
```

## Next Steps

- [Button](/en-US/x/component/button)
- [Custom Theme](/en-US/x/guide/custom-theme)
- [Internationalization](/en-US/x/guide/locale)
- [Common Problems](/en-US/x/guide/common-problems)
