<p align="center">
    <img alt="logo" src="https://wot-ui.cn/logo.svg" width="200">
</p>
<h1 align="center">Wot UI X</h1>

<div align="center">
<p>简体中文 | <a href="https://wot-ui.cn/en-US/x/guide/introduction.html">English</a></p>
</div>

<p align="center">📱 一个面向 uni-app x Vapor 的轻量、美观的组件库</p>

<p align="center">

<a href="https://github.com/wot-ui/wot-ui">
  <img alt="GitHub Repo stars" src="https://img.shields.io/github/stars/wot-ui/wot-ui?logo=github&color=%234d80f0&link=https%3A%2F%2Fgithub.com%2Fwot-ui%2Fwot-ui&style=flat-square">
 </a>

<a href="https://www.npmjs.com/package/@wot-ui/x">
  <img alt="npm" src="https://img.shields.io/npm/dm/@wot-ui/x?logo=npm&link=https%3A%2F%2Fwww.npmjs.com%2Fpackage%2F@wot-ui%2Fx&style=flat-square">
</a>

<a href="https://www.npmjs.com/package/@wot-ui/x">
  <img alt="npm" src="https://img.shields.io/npm/v/@wot-ui/x?logo=npm&color=%234d80f0&link=https%3A%2F%2Fwww.npmjs.com%2Fpackage%2F@wot-ui%2Fx&style=flat-square">
</a>

</p>

<p align="center">
  🚀 <a href="https://wot-ui.cn/x/guide/introduction.html">文档网站 (推荐)</a>&nbsp;
</p>

## ✨ 特性

- 🎯 面向 uni-app x Vapor，支持 H5、Android、iOS、HarmonyOS 和微信小程序；各组件的平台支持情况以对应文档为准。
- 🚀 与经典版同步发版，提供 102 个公开组件，覆盖基础、导航、表单、反馈、布局和数据展示等移动端场景。
- 💪 使用 TypeScript 构建，提供完整的组件类型。
- 🌍 支持国际化，内置 16 种语言包。
- 🎨 支持通过主题变量定制样式，也可以直接覆盖组件 CSS 变量。
- 🍭 支持暗黑模式。
- 📖 提供组件文档、在线示例和从经典版迁移指南。

## 📱 预览

- [X 版在线 Demo](https://wot-ui.cn/x/demo/index.html#/pages/button/index)
- [组件文档](https://wot-ui.cn/x/component/button.html)
- [迁移指南](https://wot-ui.cn/x/guide/migration.html)

## 快速上手

详细说明见 [快速上手](https://wot-ui.cn/x/guide/quick-use.html)。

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

使用 npm 安装时，请确认项目已安装 Sass，推荐使用 `^1.98.0`。

### uni_modules 安装

将完整 `wot-ui-x` 目录复制到应用的 `uni_modules/`，保留组件、类型、样式和 `static/`。uni_modules 安装按目录约定自动识别组件，无需额外配置 `easycom.custom`。

两种安装方式不要同时使用，避免 easycom 命中重复的 `wd-*` 组件。

组件标签之外的公共函数、类型和语言包使用安装方式对应的模块路径：npm 安装使用 `@wot-ui/x`，`uni_modules` 安装使用 `@/uni_modules/wot-ui-x`。

### 配置 manifest.json

使用支持 uni-app x Vapor 的 HBuilderX / HBuilder V，工程基线为 5.31+。在项目 `manifest.json` 的 `uni-app-x` 中启用 `vapor: true`、`styleIsolationVersion: "2"`、`vapor-default-script-lang: "ts"`。页面使用 `.uvue` 与 `<script setup lang="ts">`，模块内普通组件使用 `.vue`；两者均遵守 uni-app x 原生渲染约束。

```json
{
  "uni-app-x": {
    "vapor": true,
    "styleIsolationVersion": "2",
    "vapor-default-script-lang": "ts"
  }
}
```

### 使用组件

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

## 优秀案例

X 版的交互示例统一维护在 [在线 Demo](https://wot-ui.cn/x/demo/index.html#/pages/button/index)，组件用法见 [组件文档](https://wot-ui.cn/x/component/button.html)。欢迎通过 [Issue](https://github.com/wot-ui/wot-ui/issues) 提交使用案例。

## 生态

| 分类 | 项目 | 描述 |
| --- | --- | --- |
| 官方生态 | [Wot UI 官网](https://wot-ui.cn) | 经典版与 X 版文档、示例和指南 |
| 官方生态 | [uni-app 插件市场](https://ext.dcloud.net.cn/plugin?id=31015) | Wot UI X `uni_modules` 发行页 |
| 官方生态 | [GitHub 仓库](https://github.com/wot-ui/wot-ui) | 源码、Issue 与 PR |
| 开发资源 | [uni-app x 文档](https://doc.dcloud.net.cn/uni-app-x/) | uni-app x 官方文档 |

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

## 贡献指南

修改代码请阅读我们的 [贡献指南](https://github.com/wot-ui/wot-ui/blob/main/.github/CONTRIBUTING.md)。

使用过程中发现任何问题都可以提 [Issue](https://github.com/wot-ui/wot-ui/issues) 给我们，当然，我们也非常欢迎你给我们发 [PR](https://github.com/wot-ui/wot-ui/pulls)。

## 贡献者们

感谢以下所有给 Wot UI 贡献过代码的 [开发者](https://github.com/wot-ui/wot-ui/graphs/contributors)。

<a href="https://github.com/wot-ui/wot-ui/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=wot-ui/wot-ui" />
</a>

## 捐赠本项目

开发一个 UI 组件库是一项耗时的工作，尤其是要多端适配。为此 Wot UI 经常肝到深夜 ……

如果您认为 Wot UI 帮助到了您的开发工作，您可以捐赠 Wot UI 的研发工作，捐赠无门槛，哪怕是一杯可乐也好。

捐赠后您的昵称、留言等将会展示在[捐赠榜单](https://wot-ui.cn/reward/donor.html)中。

### 爱发电捐赠

<a href="https://afdian.com/a/weisheng233">https://afdian.com/a/weisheng233</a>

### 扫码捐赠

<p>
<img src="https://wot-ui.cn/weixinQrcode.jpg" width="200" height="200" style="margin-right:30px"/>
<img src="https://wot-ui.cn/alipayQrcode.jpg" width="200" height="200" />
</p>

## 鸣谢

- [wot-design](https://github.com/jd-ftf/wot-design-mini) - 感谢 wot-design 团队多年来的不断维护，让 wot-ui 能够站在巨人的肩膀上。
- [uni-helper](https://github.com/uni-helper) - 感谢 uni-helper 团队提供的 uni-app 工具库，让 wot-ui 能够更方便地使用。
- [捐赠者](https://wot-ui.cn/reward/donor.html) - 感谢所有捐赠者，是你们的捐赠让 wot-ui 能够更好地发展。

## 开源协议

本项目基于 [MIT](https://zh.wikipedia.org/wiki/MIT%E8%A8%B1%E5%8F%AF%E8%AD%89) 协议，请自由地享受和参与开源。

[![Star History Chart](https://api.star-history.com/svg?repos=wot-ui/wot-ui&type=Date)](https://star-history.com/#wot-ui/wot-ui&Date)

# Markdown

`wd-markdown` renders a bounded Markdown subset with the same props, events, stream behavior, and URL policy as Classic Vue. See [Markdown API](../../../docs/x/component/markdown.md). The demo page is present at `pages/markdown/index.uvue`; page routing, easycom, package exports, and global registration are intentionally left to the Wave 1 integration owner.

Native Vapor compilation and platform interaction have not been verified by the jsdom component tests.
