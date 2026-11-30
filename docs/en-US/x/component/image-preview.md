---
demoUrl: /x/demo/index.html#/pages/image-preview/index
---

# ImagePreview

Previews a group of images with swipe switching, custom indicators, and close actions. Open it with `useImagePreview` or a component instance.

## Component Type

### useImagePreview

Call `useImagePreview()` in the page's `setup` function and declare `wd-image-preview` in a descendant template. When a page has multiple preview instances, give each instance a different `selector` and retrieve its functions with the matching identifier.

### Basic Usage

`root-portal` is enabled by default. Configure the page root as shown in [RootPortal](./root-portal). Use `:root-portal="false"` for an inline preview.

```vue
<template>
  <view :id="page.targetId" class="preview-page">
    <wd-button text="Preview images" @click="previewImage({ images })" />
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

### Pass Image Array

```ts
previewImage(images)
```

## Component Variants

### Specify Starting Position

`startPosition` is zero-based. A non-finite value falls back to the first image. Other numbers are rounded down and clamped to the image list range.

```ts
previewImage({ images, startPosition: 1 })
```

## Component Configuration

### Hide Page Number

```ts
previewImage({ images, showIndex: false })
```

### Hide Close Button

After hiding the default close button, click-to-close remains available, or application code and the close slot can provide a close action.

```ts
previewImage({ images, closeable: false })
```

### Close Button Position

```ts
previewImage({ images, closeIconPosition: 'top-left' })
```

### Disable Click to Close

With `closeOnClick: false`, users can still exit through the close button.

```ts
previewImage({ images, closeOnClick: false })
```

### Disable Loop

```ts
previewImage({ images, loop: false })
```

## Special Usage

### Listen to Events

Functional calls accept callbacks. The component template also supports `@open`, `@close`, `@change`, and other event listeners.

```ts
const { previewImage, closeImagePreview } = useImagePreview()

function openPreview() {
  previewImage({
    images,
    onOpen: () => console.log('Preview opened'),
    onClose: () => console.log('Preview closed'),
    onChange: (index) => console.log('Changed to', index),
    onLongPress: (image) => console.log('Long-pressed image', image)
  })
}
```

### Use Slots

Use `indicator` to replace the page number, `close` to provide a custom close button, and the default slot to show a description of the current image.

```vue
<wd-image-preview selector="photos">
  <template #indicator="{ current, total }">
    <text style="color:white">{{ current + 1 }} / {{ total }}</text>
  </template>
  <template #close="{ close }">
    <view style="position:absolute;top:24px;right:16px" @click.stop="close">
      <text style="color:white">Close</text>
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
const imageDescriptions = ['Red panda', 'Capybara']

function showPhotos() {
  previewImage(images)
}
```

### Component-based Usage

Call `open()` through a ref. With no arguments, the component props provide the preview configuration. You can also pass a URL array or an object with per-call overrides. This example renders the preview inline. To move it to the page root, use the default `root-portal` setting and configure the page host as shown in [RootPortal](./root-portal).

For an inline preview, use the `locked` value from `providePageScrollLock()` to control the page `scroll-view`. Opening the preview locks background scrolling. Closing it restores scrolling.

```vue
<template>
  <view style="display:flex;flex:1;flex-direction:column;">
    <scroll-view :direction="locked ? 'none' : 'vertical'" style="flex:1;height:0;">
      <wd-button text="Open through instance" @click="preview?.open()" />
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

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| selector | Instance identifier matched by `useImagePreview(selector)` | `string` | `''` |
| images | Image URL array | `string[]` | `[]` |
| start-position | Zero-based starting index | `number` | `0` |
| show-index | Whether to show the default page number for multiple images | `boolean` | `true` |
| loop | Whether to loop from the last image to the first and vice versa | `boolean` | `true` |
| closeable | Whether to show the default close button | `boolean` | `true` |
| close-icon | Close icon name | `string` | `close` |
| close-icon-position | Default close button position. Optional values are `top-left` and `top-right` | `ImagePreviewCloseIconPosition` | `top-right` |
| close-on-click | Whether clicking an image or the mask closes the preview | `boolean` | `true` |
| show-menu-by-longpress | Whether to show the Mini Program code recognition menu on long press. Passed through only on WeChat Mini Program | `boolean` | `true` |
| lazy-load | Load the current and adjacent items first and retain visited items. Android and iOS render all images | `boolean` | `false` |
| root-portal | Render to the page-level host. When `false`, render at the component position | `boolean` | `true` |
| z-index | Overlay z-index | `number` | `1000` |
| on-open | Open callback property. `@open` can also be bound | `() => void` | - |
| on-close | Close callback property. `@close` can also be bound | `() => void` | - |
| on-change | Composable and instance-call callback that receives an index. Template listeners use `@change` and receive an event object | `(index: number) => void` | - |
| on-long-press | Composable and instance-call callback that receives an image URL. Template listeners use `@long-press` and receive an event object | `(image: string) => void` | - |
| custom-class | External class for the preview container | `string` | `''` |
| custom-style | Inline style for the preview container | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| open | Emitted after the overlay is ready and opens | - |
| close | Emitted when an open preview accepts a close request, at the start of leaving | - |
| change | Emitted when the carousel changes | `{ index: number }` |
| click | Emitted when a valid image is clicked. If click-to-close is enabled, the preview closes afterwards | `{ index: number }` |
| long-press | Emitted when the platform recognizes a long press on an image | `{ image: string }` |
| error | Emitted when preparing or mounting the overlay host fails | `unknown` |

## Methods

| Method | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| `open` | Opens a preview with an optional image array or per-call configuration | `options?: ImagePreviewOptions \| string[]` | `void` |
| `close` | Closes the current preview | - | `void` |
| `setActive` | Switches to the specified index. Out-of-range and non-integer values are ignored | `index: number` | `void` |

### useImagePreview API

| Method | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| `useImagePreview` | Gets the open and close functions for a preview instance | `selector?: string`, defaults to `''` | `ImagePreview` |
| `previewImage` | Opens a preview and accepts a URL array directly | `options: ImagePreviewOptions \| string[]` | `void` |
| `closeImagePreview` | Closes the preview matching the selector | - | `void` |

Image and display options in `ImagePreviewOptions` use camel case: `images`, `startPosition`, `showIndex`, `loop`, `closeable`, `closeIcon`, `closeIconPosition`, `closeOnClick`, `showMenuByLongpress`, `lazyLoad`, and `zIndex`. Callback options are `onOpen`, `onClose`, `onChange`, and `onLongPress`. The type's `show` value is maintained by the composable. Close the preview with `closeImagePreview()` or an instance's `close()`.

## Slots

| Name | Description | Parameters |
| --- | --- | --- |
| default | Custom content in the preview layer that can be positioned by the application | `{ current: number, total: number, images: string[], close: () => void }` |
| indicator | Custom indicator. The current index is zero-based | `{ current: number, total: number }` |
| close | Custom close button. Call the supplied `close()` function to close it | `{ close: () => void }` |

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Style class for the preview container |

## CSS Variables

Override the following component theme variables through ConfigProvider `theme-vars`. Their defaults reference uni-app x theme tokens.

| CSS Variable | `theme-vars` Key | Description |
| --- | --- | --- |
| `--wot-image-preview-bg` | `imagePreviewBg` | Background color |
| `--wot-image-preview-index-color` | `imagePreviewIndexColor` | Page number color |
| `--wot-image-preview-index-font-size` | `imagePreviewIndexFontSize` | Page number font size |
| `--wot-image-preview-index-font-weight` | `imagePreviewIndexFontWeight` | Page number font weight |
| `--wot-image-preview-index-line-height` | `imagePreviewIndexLineHeight` | Page number line height |
| `--wot-image-preview-index-margin` | `imagePreviewIndexMargin` | Page number top margin |
| `--wot-image-preview-close-color` | `imagePreviewCloseColor` | Close icon color |
| `--wot-image-preview-close-size` | `imagePreviewCloseSize` | Close icon size |
| `--wot-image-preview-close-margin` | `imagePreviewCloseMargin` | Close button margin from the top and sides |
