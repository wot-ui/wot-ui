---
demoUrl: /x/demo/index.html#/pages/image-preview/index
---

# ImagePreview 图片预览

用于预览一组图片，支持滑动切换、自定义指示器和关闭操作。可通过 `useImagePreview` 或组件实例打开。

## 组件类型

### useImagePreview

在页面的 `setup` 中调用 `useImagePreview()`，并在其后代模板中声明 `wd-image-preview`。同一页面有多个预览实例时，为每个实例设置不同的 `selector`，并使用相同标识获取对应的函数。

### 基本用法

默认启用 `root-portal`。按 [RootPortal](./root-portal) 配置页面根节点。独立的页内预览可使用 `:root-portal="false"`。

```vue
<template>
  <view :id="page.targetId" class="preview-page">
    <wd-button text="预览图片" @click="previewImage({ images })" />
    <wd-image-preview />
  </view>
</template>

<script setup lang="ts">
import { onHide, onShow, onUnload } from '@dcloudio/uni-app'
import { providePagePortal, useImagePreview } from '@/uni_modules/wot-ui-x'

const page = providePagePortal({ usePageRoot: true })
onShow(() => page.setActive(true))
onHide(() => page.setActive(false))
onUnload(page.dispose)

const { previewImage } = useImagePreview()
const images = ['https://wot-ui.cn/assets/redpanda.jpg', 'https://wot-ui.cn/assets/panda.jpg']
</script>

<style scoped>
.preview-page {
  flex: 1;
}
</style>
```

### 传入图片数组

```ts
previewImage(images)
```

## 组件变体

### 指定起始位置

`startPosition` 从 0 开始。非有限值回退到首张，其他数值会先取整，再限制到图片列表范围内。

```ts
previewImage({ images, startPosition: 1 })
```

## 组件配置

### 隐藏页码

```ts
previewImage({ images, showIndex: false })
```

### 隐藏关闭按钮

隐藏默认关闭按钮后，保留点击关闭，或通过插槽或业务操作提供关闭入口。

```ts
previewImage({ images, closeable: false })
```

### 关闭按钮位置

```ts
previewImage({ images, closeIconPosition: 'top-left' })
```

### 禁用点击关闭

设置 `closeOnClick: false` 后，用户可以通过关闭按钮退出预览。

```ts
previewImage({ images, closeOnClick: false })
```

### 禁用循环

```ts
previewImage({ images, loop: false })
```

## 特殊用法

### 监听事件

函数式调用接收回调函数。组件模板也可以直接使用 `@open`、`@close`、`@change` 等事件监听器。

```ts
const { previewImage, closeImagePreview } = useImagePreview()

function openPreview() {
  previewImage({
    images,
    onOpen: () => console.log('已打开预览'),
    onClose: () => console.log('已关闭预览'),
    onChange: (index) => console.log('已切换到', index),
    onLongPress: (image) => console.log('长按图片', image)
  })
}
```

### 使用插槽

用 `indicator` 替换页码，用 `close` 放置自定义关闭按钮，并可在默认插槽中展示当前图片的说明。

```vue
<wd-image-preview selector="photos">
  <template #indicator="{ current, total }">
    <text style="color:white">{{ current + 1 }} / {{ total }}</text>
  </template>
  <template #close="{ close }">
    <view style="position:absolute;top:24px;right:16px" @click.stop="close">
      <text style="color:white">关闭</text>
    </view>
  </template>
  <template #default="{ current }">
    <view style="position:absolute;bottom:24px;left:16px">
      <text style="color:white">{{ imageDescriptions[current] }}</text>
    </view>
  </template>
</wd-image-preview>
```

```ts
const { previewImage } = useImagePreview('photos')
const images = ['https://wot-ui.cn/assets/redpanda.jpg', 'https://wot-ui.cn/assets/capybara.jpg']
const imageDescriptions = ['小熊猫', '水豚']

function showPhotos() {
  previewImage(images)
}
```

### 组件式调用

通过 ref 调用 `open()`。未传参数时，使用组件属性作为预览配置。也可以传入 URL 数组或带单次覆盖配置的对象。此示例将预览留在页内。需要外移时，使用默认的 `root-portal` 并按 [RootPortal](./root-portal) 配置页面宿主。

页内预览使用 `providePageScrollLock()` 返回的 `locked` 控制页面 `scroll-view`。预览打开时锁定背景滚动，关闭后恢复。

```vue
<template>
  <view style="display:flex;flex:1;flex-direction:column;">
    <scroll-view :direction="locked ? 'none' : 'vertical'" style="flex:1;height:0;">
      <wd-button text="通过实例打开" @click="preview?.open()" />
    </scroll-view>
    <wd-image-preview ref="preview" :images="images" :root-portal="false" />
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onHide, onShow, onUnload } from '@dcloudio/uni-app'
import { providePageScrollLock, type ImagePreviewExpose } from '@/uni_modules/wot-ui-x'

const { locked, setActive, dispose } = providePageScrollLock()
const preview = ref<ImagePreviewExpose | null>(null)
const images = ['https://wot-ui.cn/assets/redpanda.jpg', 'https://wot-ui.cn/assets/panda.jpg']

onHide(() => setActive(false))
onShow(() => setActive(true))
onUnload(dispose)
</script>
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| selector | 匹配 `useImagePreview(selector)` 的实例标识 | `string` | `''` |
| images | 图片 URL 数组 | `string[]` | `[]` |
| start-position | 从 0 开始的起始索引 | `number` | `0` |
| show-index | 是否在多图时显示默认页码 | `boolean` | `true` |
| loop | 是否首尾循环 | `boolean` | `true` |
| closeable | 是否显示默认关闭按钮 | `boolean` | `true` |
| close-icon | 关闭图标名称 | `string` | `close` |
| close-icon-position | 默认关闭按钮位置，可选值为 `top-left`、`top-right` | `ImagePreviewCloseIconPosition` | `top-right` |
| close-on-click | 点击图片或遮罩时是否关闭 | `boolean` | `true` |
| show-menu-by-longpress | 开启长按识别小程序码菜单，仅微信小程序透传 | `boolean` | `true` |
| lazy-load | 首次按当前和邻近项加载，保留已访问项。Android、iOS 渲染全部图片 | `boolean` | `false` |
| root-portal | 渲染到页面级宿主，设为 `false` 时在组件所在位置渲染 | `boolean` | `true` |
| z-index | 浮层层级 | `number` | `1000` |
| on-open | 打开回调属性。也可绑定 `@open` | `() => void` | — |
| on-close | 关闭回调属性。也可绑定 `@close` | `() => void` | — |
| on-change | 组合式或实例调用选项中的回调接收索引。模板监听请使用 `@change` 接收事件对象 | `(index: number) => void` | — |
| on-long-press | 组合式或实例调用选项中的回调接收图片地址。模板监听请使用 `@long-press` 接收事件对象 | `(image: string) => void` | — |
| custom-class | 预览容器外部类名 | `string` | `''` |
| custom-style | 预览容器内联样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| open | 浮层准备就绪且打开后触发 | — |
| close | 已打开的预览接受关闭请求并开始离开时触发 | — |
| change | 轮播切换时触发 | `{ index: number }` |
| click | 点击有效图片时触发。启用点击关闭时随后关闭 | `{ index: number }` |
| long-press | 平台识别长按图片时触发 | `{ image: string }` |
| error | 浮层宿主准备或挂载失败时触发 | `unknown` |

## Methods

| 方法 | 说明 | 参数 | 返回值 |
| --- | --- | --- | --- |
| `open` | 打开预览，可传图片数组或单次配置 | `options?: ImagePreviewOptions \| string[]` | `void` |
| `close` | 关闭当前预览 | — | `void` |
| `setActive` | 切到指定索引，超出范围或非整数时忽略 | `index: number` | `void` |

### useImagePreview API

| 方法 | 说明 | 参数 | 返回值 |
| --- | --- | --- | --- |
| `useImagePreview` | 获取指定预览实例的打开、关闭函数 | `selector?: string`，默认 `''` | `ImagePreview` |
| `previewImage` | 打开预览，可直接传入 URL 数组 | `options: ImagePreviewOptions \| string[]` | `void` |
| `closeImagePreview` | 关闭匹配该 `selector` 的预览 | — | `void` |

`ImagePreviewOptions` 的图片和展示配置使用驼峰命名，包括 `images`、`startPosition`、`showIndex`、`loop`、`closeable`、`closeIcon`、`closeIconPosition`、`closeOnClick`、`showMenuByLongpress`、`lazyLoad`、`zIndex`。回调项为 `onOpen`、`onClose`、`onChange`、`onLongPress`。类型中的 `show` 由组合式函数维护，关闭预览时调用 `closeImagePreview()` 或实例的 `close()`。

## Slots

| 名称 | 说明 | 参数 |
| --- | --- | --- |
| default | 预览层的自定义内容，可自行定位到下方 | `{ current: number, total: number, images: string[], close: () => void }` |
| indicator | 自定义指示器，传入的当前索引从 0 开始 | `{ current: number, total: number }` |
| close | 自定义关闭按钮，调用参数中的 `close()` 即可关闭 | `{ close: () => void }` |

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 预览容器的样式类 |

## CSS 变量

通过 ConfigProvider 的 `theme-vars` 覆盖以下组件主题变量。默认值引用 X 主题令牌。

| CSS 变量 | `theme-vars` 键 | 说明 |
| --- | --- | --- |
| `--wot-image-preview-bg` | `imagePreviewBg` | 背景颜色 |
| `--wot-image-preview-index-color` | `imagePreviewIndexColor` | 页码颜色 |
| `--wot-image-preview-index-font-size` | `imagePreviewIndexFontSize` | 页码字号 |
| `--wot-image-preview-index-font-weight` | `imagePreviewIndexFontWeight` | 页码字重 |
| `--wot-image-preview-index-line-height` | `imagePreviewIndexLineHeight` | 页码行高 |
| `--wot-image-preview-index-margin` | `imagePreviewIndexMargin` | 页码顶部间距 |
| `--wot-image-preview-close-color` | `imagePreviewCloseColor` | 关闭图标颜色 |
| `--wot-image-preview-close-size` | `imagePreviewCloseSize` | 关闭图标尺寸 |
| `--wot-image-preview-close-margin` | `imagePreviewCloseMargin` | 关闭按钮距顶部和侧边的间距 |
