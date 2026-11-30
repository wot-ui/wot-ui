---
demoUrl: /x/demo/index.html#/pages/popup/index
---

# Popup 弹出层

Popup 用于展示模态或非模态内容，支持五个弹出方向、遮罩、关闭按钮、动画、滚动锁和页面级 Portal。

## 组件类型

### 基本用法

通过 `v-model` 控制显隐。点击遮罩会触发 `click-modal` 并请求关闭，最终状态仍由绑定值决定。

```html
<wd-popup v-model="show" custom-style="width:240px;padding:24px;">
  <text>弹层内容</text>
</wd-popup>
```

```ts
const show = ref(false)
```

### 弹出位置

`position` 支持 `center`、`top`、`right`、`bottom` 和 `left`。页面多个 Popup 应根据内容和布局设置足够的宽高。

```html
<wd-popup v-model="showTop" position="top" custom-style="height:200px;" />
<wd-popup v-model="showRight" position="right" custom-style="width:200px;height:100%;" />
<wd-popup v-model="showBottom" position="bottom" custom-style="height:200px;" />
<wd-popup v-model="showLeft" position="left" custom-style="width:200px;height:100%;" />
```

## 组件状态

### 关闭按钮

```html
<wd-popup v-model="show" position="bottom" closable @close="handleClose" />
```

### 禁用遮罩点击

`:close-on-click-modal="false"` 仍会派发 `click-modal`，但不会请求关闭。

```html
<wd-popup v-model="show" :close-on-click-modal="false" />
```

### 禁用遮罩

```html
<wd-popup v-model="show" :modal="false" />
```

## 组件样式

### 圆角面板

`round` 按弹出位置给对应边缘应用面板圆角。自定义尺寸与背景可通过 `custom-style` 和 `custom-class` 设置。

```html
<wd-popup v-model="show" position="bottom" round custom-style="height:200px;" />
```

## 特殊样式

### 锁定页面滚动

Popup 的 `lock-scroll` 默认开启。弹层留在页内时，页面可以调用 `providePageScrollLock()`，并用 `locked` 控制实际滚动容器的方向。启用页面级外移时，使用下一节示例中的滚动锁。

```html
<scroll-view :direction="locked ? 'none' : 'vertical'" class="page-scroll">
  <!-- 页面内容 -->
</scroll-view>
```

```ts
import { onHide, onShow, onUnload } from '@dcloudio/uni-app'
import { providePageScrollLock } from '@/uni_modules/wot-ui-x'

const { locked, setActive, dispose } = providePageScrollLock()

onHide(() => setActive(false))
onShow(() => setActive(true))
onUnload(dispose)
```

### 页面级外移

`root-portal` 适合解决复杂层级、裁剪和 `fixed` 定位问题。把 `targetId` 绑定到滚动容器外的页面根 `view`，并用 `providePagePortal()` 返回的 `locked` 控制滚动。每页调用一次 `providePagePortal()` 即可同时配置外移与滚动锁。外移失败时，`error` 事件会提供错误原因。页面宿主的详细用法见 [RootPortal](./root-portal)。

```vue
<template>
  <view :id="targetId" style="display:flex;flex:1;flex-direction:column;">
    <scroll-view :direction="locked ? 'none' : 'vertical'" style="flex:1;height:0;">
      <wd-button text="打开弹层" @click="openPopup" />
      <text v-if="errorMessage">{{ errorMessage }}</text>
      <view v-for="item in 30" :key="item" style="padding:12px;">
        <text>第 {{ item }} 项</text>
      </view>
    </scroll-view>
    <wd-popup v-model="show" root-portal closable custom-style="width:240px;padding:24px;" @error="handlePortalError">
      <text>页面级弹层</text>
    </wd-popup>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onHide, onShow, onUnload } from '@dcloudio/uni-app'
import { providePagePortal, type PortalError } from '@/uni_modules/wot-ui-x'

const { targetId, locked, setActive, dispose } = providePagePortal({ usePageRoot: true })
const show = ref(false)
const errorMessage = ref('')

function openPopup() {
  errorMessage.value = ''
  show.value = true
}

function handlePortalError(error: PortalError) {
  errorMessage.value = error.message
  show.value = false
}

onHide(() => setActive(false))
onShow(() => setActive(true))
onUnload(dispose)
</script>
```

## Attributes

| 参数                 | 说明                                                         | 类型                | 默认值     |
| -------------------- | ------------------------------------------------------------ | ------------------- | ---------- |
| v-model              | 是否显示弹层                                                 | `boolean`           | `false`    |
| position             | 弹出位置，可选 `center`、`top`、`right`、`bottom`、`left`    | `PopupType`         | `center`   |
| transition           | 指定内置动画名称                                             | `TransitionName`    | 按位置选择 |
| duration             | 动画时长，单位为 `ms`；`false` 禁用动画，`true` 使用默认时长 | `number \| boolean` | `300`      |
| closable             | 是否显示关闭按钮                                             | `boolean`           | `false`    |
| modal                | 是否显示遮罩                                                 | `boolean`           | `true`     |
| close-on-click-modal | 点击遮罩是否请求关闭                                         | `boolean`           | `true`     |
| modal-style          | 遮罩根节点样式                                               | `string`            | `''`       |
| z-index              | 同一页面直接相邻 Popup 根节点之间的层级                      | `number`            | `10`       |
| hide-when-close      | 关闭后是否使用 `display:none` 隐藏并保留插槽实例             | `boolean`           | `true`     |
| lazy-render          | 首次打开前是否不创建内容                                     | `boolean`           | `true`     |
| lock-scroll          | 是否通过页面滚动锁持有背景滚动控制                           | `boolean`           | `true`     |
| root-portal          | 是否外移到页面 Portal 宿主                                   | `boolean`           | `false`    |
| round                | 是否按弹出位置应用面板圆角                                   | `boolean`           | `false`    |
| custom-class         | 根节点外部样式类                                             | `string`            | `''`       |
| custom-style         | 根节点自定义样式                                             | `string`            | `''`       |

## Events

| 事件名称          | 说明                                    | 参数             |
| ----------------- | --------------------------------------- | ---------------- |
| update:modelValue | 请求改变显隐状态                        | `value: boolean` |
| close             | 关闭按钮或遮罩请求关闭时触发            | -                |
| click-modal       | 点击遮罩时触发                          | -                |
| before-enter      | 进入动画开始前触发                      | -                |
| enter             | 进入动画开始时触发                      | -                |
| after-enter       | 进入动画结束后触发                      | -                |
| before-leave      | 离开动画开始前触发                      | -                |
| leave             | 离开动画开始时触发                      | -                |
| after-leave       | 离开动画结束后触发                      | -                |
| error             | Portal 宿主缺失、未就绪或挂载失败时触发 | `PortalError`    |

`PortalError` 包含 `code` 和 `message`。`code` 可选值为 `missing-provider`、`missing-host`、`duplicate-host`、`host-not-ready`、`mount-failed`。

## Slots

| 名称    | 说明     |
| ------- | -------- |
| default | 弹层内容 |

## Methods

`wd-popup` 不暴露实例方法，显隐通过 `v-model` 和公开事件控制。
