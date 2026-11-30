---
demoUrl: /x/demo/index.html#/pages/video-preview/index
---

# VideoPreview

Opens a video preview overlay on the page. Open and close it with `useVideoPreview` or a component instance.

## Component Types

### useVideoPreview

Call `useVideoPreview()` in the page's `setup` function, then place `wd-video-preview` in the page template. Descendant components can use the same `selector` to access the nearest preview instance. When using the default `root-portal`, configure the page host as described in [RootPortal](/en-US/x/component/root-portal). Set `:root-portal="false"` to render inside the page.

### Basic Usage

::: code-group

```html [vue]
<wd-button text="Preview video" @click="open" />
<wd-video-preview :root-portal="false" />
```

```ts [ts]
import { useVideoPreview } from '@/uni_modules/wot-ui-x'

const { previewVideo } = useVideoPreview()
const video = {
  url: 'https://cdn.jsdelivr.net/npm/wot-design-uni-assets@1.0.3/VID_115503.mp4',
  poster: 'https://wot-ui.cn/assets/redpanda.jpg',
  title: 'Video preview'
}

function open() {
  previewVideo(video)
}
```

:::

## Special Styles

### Multi-instance Calls

Give each instance a different `selector` and call it with the corresponding identifier. An empty string matches the default instance.

::: code-group

```html [vue]
<wd-video-preview :root-portal="false" />
<wd-video-preview selector="sub-preview" :root-portal="false" />
<wd-button text="Preview selected instance" @click="previewSubVideo(video)" />
```

```ts [ts]
const { previewVideo: previewSubVideo } = useVideoPreview('sub-preview')
```

:::

### Custom Z-index and Callbacks

A single request can override the overlay z-index and close-button position. Use `onOpen` and `onClose` for the current preview.

When you provide both a component function prop (`:on-open` or `:on-close`) and the corresponding per-request callback, the function bound to the component prop runs first. If both reference the same function, it runs once.

In WeChat Mini Programs, `@open` and `@close` are separate native event listeners. They run independently of the per-request callbacks, so registering the same function in both places can call it twice. Register logic that should run once through a single entry point. If both places need the same function, bind the component prop, for example `:on-close="handleClose"`, and pass `onClose: handleClose` in the request. The same rule applies to the open callback.

```ts
previewVideo({
  ...video,
  zIndex: 1200,
  closePosition: 'right-top',
  onOpen: () => console.log('Preview opened'),
  onClose: () => console.log('Preview closed')
})
```

### Fullscreen Preview

Set `full-screen` or pass `fullScreen: true` when opening. The video fills the preview overlay, and App also requests native fullscreen from the player. Actual native fullscreen behavior depends on the player.

```ts
previewVideo({ ...video, fullScreen: true })
```

### Component Instance Calls

Use a template ref to open or close a specific instance. Instance calls can be used independently of `useVideoPreview`.

::: code-group

```html [vue]
<wd-video-preview ref="videoPreviewRef" :root-portal="false" />
<wd-button text="Open through ref" @click="videoPreviewRef?.open(video)" />
```

```ts [ts]
import { ref } from 'vue'
import type { VideoPreviewInstance } from '@/uni_modules/wot-ui-x/components/wd-video-preview/types'

const videoPreviewRef = ref<VideoPreviewInstance>()
```

:::

## VideoPreview Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| selector | Instance identifier matched by functional calls | `string` | `''` |
| z-index | Preview z-index. When omitted from an instance call, the component theme value is used, which defaults to `1000` | `number` | `undefined` |
| full-screen | Makes the video fill the preview overlay. App also requests native fullscreen | `boolean` | `false` |
| close-position | Close button position. Optional values are `left-top` and `right-top` | `VideoPreviewClosePosition` | `left-top` |
| on-open | Component callback when the preview opens | `() => void` | - |
| on-close | Component callback when the preview closes | `() => void` | - |
| root-portal | Whether to display through the page host | `boolean` | `true` |
| custom-style | Preview root node style | `string` | `''` |
| custom-class | Preview root node style class | `string` | `''` |

## VideoPreview Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| open | Emitted when the preview overlay is ready | - |
| close | Emitted when an open preview closes | - |
| error | Emitted for an overlay, video resource, or player operation error | `unknown` |

## VideoPreview Methods

| Method | Description | Type |
| --- | --- | --- |
| open | Opens a video preview | `(video: VideoPreviewOptions) => void` |
| close | Closes the open preview | `() => void` |

## useVideoPreview

`useVideoPreview(selector = '')` returns the following methods.

| Method | Description | Type |
| --- | --- | --- |
| previewVideo | Opens the instance matching the selector | <code>(options: VideoPreviewOptions &#124; PreviewVideo) =&gt; void</code> |
| closeVideoPreview | Closes the preview for the matching instance | `() => void` |

### VideoPreviewOptions

`PreviewVideo` contains `url`, `poster`, and `title`. Use `VideoPreviewOptions` when instance configuration needs to be overridden.

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| url | Video URL. Required | `string` | - |
| poster | Poster URL. Use a network image URL on WeChat Mini Program | `string` | `''` |
| title | Video title shown by the player | `string` | `''` |
| zIndex | Z-index for this preview. Functional calls pass `1000` by default, while instance calls fall back to the instance configuration | `number` | Depends on the call type |
| fullScreen | Whether this preview is fullscreen | `boolean` | Instance configuration |
| closePosition | Close button position for this preview | `VideoPreviewClosePosition` | Instance configuration |
| onOpen | Called when this preview is ready | `() => void` | - |
| onClose | Called when this preview closes | `() => void` | - |
| show | Request state. Calling the open method sets it to open, and the close method closes it | `boolean` | - |
