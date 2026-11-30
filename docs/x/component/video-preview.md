---
demoUrl: /x/demo/index.html#/pages/video-preview/index
---

# VideoPreview 视频预览

在页面上打开视频预览层，支持通过 `useVideoPreview` 或组件实例控制打开与关闭。

## 组件类型

### useVideoPreview

在页面的 `setup` 中调用 `useVideoPreview()`，再在该页面模板中放置 `wd-video-preview`。后代组件可以使用相同的 `selector` 获取最近的预览实例。使用默认的 `root-portal` 时，按 [RootPortal](/x/component/root-portal) 配置页面宿主。页内显示可设为 `:root-portal="false"`。

### 基本用法

::: code-group

```html [vue]
<wd-button text="点击预览视频" @click="open" />
<wd-video-preview :root-portal="false" />
```

```ts [ts]
import { useVideoPreview } from '@/uni_modules/wot-ui-x'

const { previewVideo } = useVideoPreview()
const video = {
  url: 'https://cdn.jsdelivr.net/npm/wot-design-uni-assets@1.0.3/VID_115503.mp4',
  poster: 'https://wot-ui.cn/assets/redpanda.jpg',
  title: '视频预览'
}

function open() {
  previewVideo(video)
}
```

:::

## 特殊样式

### 多实例调用

给实例设置不同的 `selector`，调用时使用对应标识。空字符串匹配默认实例。

::: code-group

```html [vue]
<wd-video-preview :root-portal="false" />
<wd-video-preview selector="sub-preview" :root-portal="false" />
<wd-button text="指定实例" @click="previewSubVideo(video)" />
```

```ts [ts]
const { previewVideo: previewSubVideo } = useVideoPreview('sub-preview')
```

:::

### 自定义层级与回调

单次请求可以覆盖预览层级和关闭按钮位置。通过 `onOpen`、`onClose` 处理本次预览的打开和关闭。

同时设置组件的函数属性 `:on-open` 或 `:on-close` 和对应的单次请求回调时，组件属性绑定的函数先执行。两处传入同一个函数引用时，该函数只执行一次。

在微信小程序中，`@open` 和 `@close` 是独立的原生事件监听。它们与请求回调各自执行，即使引用同一个函数也可能重复执行。同一段业务逻辑可以只注册在一个入口。如果确实需要两处复用同一个函数，例如关闭时的 `handleClose`，请将组件侧绑定写成 `:on-close="handleClose"`，并在请求中传入 `onClose: handleClose`。打开回调同理。

```ts
previewVideo({
  ...video,
  zIndex: 1200,
  closePosition: 'right-top',
  onOpen: () => console.log('打开预览'),
  onClose: () => console.log('关闭预览')
})
```

### 全屏预览

设置 `full-screen` 或在打开时传入 `fullScreen: true`。视频区域会铺满预览层，App 还会向原生播放器请求全屏。实际的原生全屏行为取决于播放器。

```ts
previewVideo({ ...video, fullScreen: true })
```

### 组件实例调用

也可以通过模板引用打开或关闭指定实例。实例调用可以独立于 `useVideoPreview` 使用。

::: code-group

```html [vue]
<wd-video-preview ref="videoPreviewRef" :root-portal="false" />
<wd-button text="通过 ref 打开" @click="videoPreviewRef?.open(video)" />
```

```ts [ts]
import { ref } from 'vue'
import type { VideoPreviewInstance } from '@/uni_modules/wot-ui-x/components/wd-video-preview/types'

const videoPreviewRef = ref<VideoPreviewInstance>()
```

:::

## VideoPreview Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| selector | 匹配函数式调用的实例标识 | `string` | `''` |
| z-index | 预览层级。实例式调用省略时采用组件主题值，默认主题为 `1000` | `number` | `undefined` |
| full-screen | 让视频铺满预览层。App 同时请求原生全屏 | `boolean` | `false` |
| close-position | 关闭按钮位置，可选值为 `left-top`、`right-top` | `VideoPreviewClosePosition` | `left-top` |
| on-open | 打开时的组件回调 | `() => void` | — |
| on-close | 关闭时的组件回调 | `() => void` | — |
| root-portal | 是否通过页面宿主显示 | `boolean` | `true` |
| custom-style | 预览根节点样式 | `string` | `''` |
| custom-class | 预览根节点样式类 | `string` | `''` |

## VideoPreview Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| open | 预览层就绪时触发 | — |
| close | 已打开的预览关闭时触发 | — |
| error | 预览层、视频资源或播放器操作出错时触发 | `unknown` |

## VideoPreview Methods

| 方法 | 说明 | 类型 |
| --- | --- | --- |
| open | 打开视频预览 | `(video: VideoPreviewOptions) => void` |
| close | 关闭已打开的预览 | `() => void` |

## useVideoPreview

`useVideoPreview(selector = '')` 返回以下方法。

| 方法 | 说明 | 类型 |
| --- | --- | --- |
| previewVideo | 通过 `selector` 打开匹配实例 | <code>(options: VideoPreviewOptions &#124; PreviewVideo) =&gt; void</code> |
| closeVideoPreview | 关闭匹配实例的预览 | `() => void` |

### VideoPreviewOptions

`PreviewVideo` 包含 `url`、`poster`、`title`。需要覆盖实例配置时使用 `VideoPreviewOptions`。

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| url | 视频地址，必填 | `string` | — |
| poster | 封面地址。微信小程序请使用网络图片地址 | `string` | `''` |
| title | 播放器的视频标题 | `string` | `''` |
| zIndex | 本次预览的层级。函数式调用默认传入 `1000`，实例式调用回退到实例配置 | `number` | 视调用方式而定 |
| fullScreen | 本次预览是否全屏 | `boolean` | 实例配置 |
| closePosition | 本次预览的关闭按钮位置 | `VideoPreviewClosePosition` | 实例配置 |
| onOpen | 本次预览就绪时调用 | `() => void` | — |
| onClose | 本次预览关闭时调用 | `() => void` | — |
| show | 请求状态。调用打开方法会将状态设为打开，可用关闭方法关闭 | `boolean` | — |
