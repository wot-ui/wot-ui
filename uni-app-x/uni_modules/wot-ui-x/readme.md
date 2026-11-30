# Wot UI X

Wot UI X 是面向 uni-app x Vapor 的组件库。与经典版同步发版，提供 102 个公开组件。

- [快速上手](https://wot-ui.cn/x/guide/quick-use.html)
- [组件用法、API 和在线 Demo](https://wot-ui.cn/x/component/button.html)
- [从 uni-app 迁移](https://wot-ui.cn/x/guide/migration.html)
- [English documentation](https://wot-ui.cn/en-US/x/guide/introduction.html)

## 接入

Wot UI X 支持 npm 和 `uni_modules` 两种安装方式，请选择其中一种。组件标签统一通过 easycom 自动导入。

### npm 安装

```bash
npm install @wot-ui/x
```

在项目 `pages.json` 中加入 npm 包的 easycom 规则：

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

### uni_modules 安装

将完整 `wot-ui-x` 目录复制到应用的 `uni_modules/`，保留组件、类型、样式和 `static/`。uni_modules 安装按目录约定自动识别组件，无需额外配置 `easycom.custom`。

两种安装方式不要同时使用，避免 easycom 命中重复的 `wd-*` 组件。

组件标签之外的公共函数、类型和语言包使用安装方式对应的模块路径：npm 安装使用 `@wot-ui/x`，`uni_modules` 安装使用 `@/uni_modules/wot-ui-x`。

使用支持 uni-app x Vapor 的 HBuilderX / HBuilder V，工程基线为 5.31+。在项目 `manifest.json` 的 `uni-app-x` 中启用 `vapor: true`、`styleIsolationVersion: "2"`、`vapor-default-script-lang: "ts"`。页面使用 `.uvue` 与 `<script setup lang="ts">`，模块内普通组件使用 `.vue`；两者均遵守 uni-app x 原生渲染约束。

```vue
<template>
  <wd-config-provider :theme-vars="{ primary6: '#6750a4' }" :button="{ round: true }">
    <wd-button text="保存" icon="check" @click="handleSave" />
    <wd-icon name="plus" :size="24" />
  </wd-config-provider>
</template>

<script setup lang="ts">
function handleSave() {
  uni.showToast({ title: '已保存', icon: 'none' })
}
</script>
```

## 国际化

组件内置文案默认使用简体中文。使用 `Locale.use()` 全局切换语言，使用 `Locale.add()` 按语言和组件合并文案。组件实例上的显式文案属性和插槽优先使用。

```ts
import { Locale } from '@/uni_modules/wot-ui-x'
import enUS from '@/uni_modules/wot-ui-x/locale/lang/en-US'

Locale.use('en-US', enUS)
Locale.add({ 'en-US': { signature: { confirmText: 'Save signature' } } })
```

首次切换到其他语言时传入语言包。之后可只传语言代码，切回该语言时仍会使用已注册的覆盖。[国际化指南和语言包列表](https://wot-ui.cn/x/guide/locale.html)

## 主题和样式

通过 `wd-config-provider` 的 `theme-vars` 配置主题，也可以调用 `defineTheme()` 定义语义化主题。

- [定制主题](https://wot-ui.cn/x/guide/custom-theme.html)
- [深色模式](https://wot-ui.cn/x/guide/dark-mode.html)
- [样式覆盖](https://wot-ui.cn/x/guide/custom-style.html)
- [随包提供的组件 CSS 变量清单](css-variables.md)

## 平台验证与已知限制

- Button 在 iOS App Vapor 上有两个已复现的场景。运行时添加或移除默认插槽时，插槽与 `text` 回退内容可能无法正常切换。需要动态切换时，保留默认插槽，对其中的子节点做条件渲染。[Button 文档](https://wot-ui.cn/x/component/button.html#动态插槽内容) · [DCloud #6111](https://github.com/dcloudio/uni-app/issues/6111)
- VideoPreview 的 6 个交互场景仍待手动验收。[VideoPreview 文档](https://wot-ui.cn/x/component/video-preview.html)
- 国际化已在 H5、Android、iOS、微信小程序和 HarmonyOS 的浏览器或模拟器上验证了代表组件的中英切换、按组件覆盖、切回后保留覆盖。其余语言、其余组件和真机交互未逐项验证。
- 平台能力及限制见对应组件文档。将组件接入应用后，请在目标平台验证使用到的交互。
