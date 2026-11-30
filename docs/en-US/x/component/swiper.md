---
demoUrl: /x/demo/index.html#/pages/swiper/index
---

# Swiper

Creates carousels with horizontal and vertical swiping, custom indicators, image and video resources, and object-based titles.

## Component Types

### Dot Indicator

Select a built-in indicator for a basic carousel through `indicator.type`.

::: code-group

```html [vue]
<wd-swiper :list="swiperList" autoplay v-model:current="current" :indicator="{ type: 'dots' }" />
```

```ts [ts]
import { ref } from 'vue'

const current = ref(0)

const swiperList = ref([
  'https://wot-ui.cn/assets/redpanda.jpg',
  'https://wot-ui.cn/assets/capybara.jpg',
  'https://wot-ui.cn/assets/panda.jpg',
  'https://wot-ui.cn/assets/moon.jpg',
  'https://wot-ui.cn/assets/meng.jpg'
])
```

:::

### Dots-Bar Indicator

```html
<wd-swiper :list="swiperList" autoplay v-model:current="current" :indicator="{ type: 'dots-bar' }" />
```

### Fraction Indicator

```html
<wd-swiper
  :list="swiperList"
  autoplay
  v-model:current="current"
  :indicator="{ type: 'fraction' }"
  indicator-position="bottom-right" />
```

### TypeScript Indicator Configuration

When declaring indicator configuration separately, use `SwiperIndicatorProps` so `type` is not inferred as a general `string`.

```vue
<script setup lang="ts">
import type { SwiperIndicatorProps } from '@/uni_modules/wot-ui-x/components/wd-swiper/types'

const indicator = {
  type: 'fraction'
} satisfies SwiperIndicatorProps

const swiperList = ['https://wot-ui.cn/assets/redpanda.jpg', 'https://wot-ui.cn/assets/capybara.jpg']
</script>

<template>
  <wd-swiper :list="swiperList" :indicator="indicator" />
</template>
```

`satisfies` requires TypeScript 4.9 or later. A type annotation also works: `const indicator: SwiperIndicatorProps = { type: 'fraction' }`.

When switching indicator types dynamically, use `ref<SwiperIndicatorProps>` so the value can change between valid types:

```ts
import { ref } from 'vue'
import type { SwiperIndicatorProps } from '@/uni_modules/wot-ui-x/components/wd-swiper/types'

const indicator = ref<SwiperIndicatorProps>({ type: 'fraction' })

function useDotsBar() {
  indicator.value.type = 'dots-bar'
}
```

`type` accepts only `dots`, `dots-bar`, and `fraction`. Type checking reports spelling errors.

## Component Variants

### Manual Switching

Disable `autoplay` and enable `showControls` to change carousel items with the control buttons.

```html
<wd-swiper
  :list="swiperList"
  :autoplay="false"
  v-model:current="current"
  :indicator="{ showControls: true }"
  :loop="false" />
```

### Vertical Direction

```html
<wd-swiper
  :list="swiperList"
  direction="vertical"
  indicator-position="right"
  autoplay
  v-model:current="current"
  :indicator="{ type: 'dots-bar' }" />
```

### Specifying value-key and text-key

When `list` contains objects, use `value-key` and `text-key` to select the image URL and title fields.

::: code-group

```html [vue]
<wd-swiper value-key="url" text-key="title" :list="customSwiperList" autoplay v-model:current="current" />
```

```ts [ts]
import { ref } from 'vue'

const current = ref(0)

const customSwiperList = ref([
  { url: 'https://wot-ui.cn/assets/redpanda.jpg', title: 'Red panda' },
  { url: 'https://wot-ui.cn/assets/capybara.jpg', title: 'Capybara' },
  { url: 'https://wot-ui.cn/assets/panda.jpg', title: 'Giant panda' },
  { url: 'https://wot-ui.cn/assets/moon.jpg', title: 'Moon over the landscape' }
])
```

:::

## Component Styles

### Card Style

Set `previous-margin` and `next-margin` to reveal adjacent items. Set carousel item padding through `wd-config-provider` `theme-vars`, and adjust corner radius with `radius`.

```html
<wd-config-provider :theme-vars="{ swiperItemPadding: '0 12px' }">
  <wd-swiper :list="swiperList" previous-margin="24px" next-margin="24px" :radius="6" />
</wd-config-provider>
```

### Display 2 Items Simultaneously

Use `display-multiple-items` to control how many items are visible at once.

```html
<wd-swiper
  autoplay
  v-model:current="current"
  :display-multiple-items="2"
  :indicator="{ type: 'dots' }"
  :list="swiperList"
  previous-margin="24px"
  next-margin="24px" />
```

### Custom Indicator

The `indicator` slot fully customizes the indicator.

```html
<wd-swiper :list="swiperList" direction="vertical" indicator-position="right" autoplay v-model:current="current">
  <template #indicator="{ current, total }">
    <view class="custom-indicator">
      <text class="custom-indicator__text">{{ current + 1 }}/{{ total }}</text>
    </view>
  </template>
</wd-swiper>
```

```scss
.custom-indicator {
  position: absolute;
  right: 24rpx;
  bottom: 24rpx;
  padding: 0 12rpx;
  height: 48rpx;
  border-radius: 45%;
  background: rgba(0, 0, 0, 0.6);
}

.custom-indicator__text {
  color: #ffffff;
  font-size: 24rpx;
  line-height: 48rpx;
}
```

## Special Styles

### Video Carousel

`list` can mix images and videos. URLs with an extension are recognized automatically. For URLs without an extension, pass an object and set `type: 'video'` explicitly. The component requests autoplay for the current item. Browser autoplay policies, networking, and platform players can affect playback.

```html
<wd-swiper :list="videoList" autoplay :indicator="{ type: 'fraction' }" indicator-position="top-right" />
```

```ts
import { ref } from 'vue'

const videoList = ref([
  'https://unpkg.com/wot-design-uni-assets@1.0.3/VID_115503.mp4',
  'https://unpkg.com/wot-design-uni-assets@1.0.3/VID_150752.mp4',
  'https://unpkg.com/wot-design-uni-assets@1.0.3/VID_155516.mp4',
  'https://wot-ui.cn/assets/moon.jpg'
])
```

### Manual Video Playback

Set `autoplay-video` to `false` to let users start videos manually.

```html
<wd-swiper
  :list="videoList"
  autoplay
  :autoplay-video="false"
  :indicator="{ type: 'fraction' }"
  indicator-position="top-right" />
```

### Stop Carousel When Playing Video

Set `stop-autoplay-when-video-play` to pause carousel autoplay when a video actually starts. Autoplay resumes after the video pauses or ends.

```html
<wd-swiper
  :list="videoList"
  autoplay
  stop-autoplay-when-video-play
  :autoplay-video="false"
  :indicator="{ type: 'fraction' }"
  indicator-position="top-right" />
```

### Attribute Controlled Switching

Use `v-model:current` to synchronize the current index. Custom controls can use `loop` to choose between wrapping at the ends and stopping.

```html
<wd-swiper :loop="isLoop" :autoplay="false" :list="swiperList" v-model:current="current" />
<wd-button text="Previous" @click="move(-1)" />
<wd-button text="Next" @click="move(1)" />
```

```ts
const isLoop = ref(false)

function move(step: number) {
  const total = swiperList.value.length
  if (total === 0) return
  const next = current.value + step
  current.value = isLoop.value ? (next + total) % total : Math.max(0, Math.min(total - 1, next))
}
```

### Slot Usage

The default slot customizes carousel item content. `loaded` indicates that the current item has entered the built-in media loading range and can control when custom resources render.

```html
<wd-swiper :list="swiperList" autoplay v-model:current="current" :indicator="{ type: 'dots-bar' }">
  <template #default="{ item }">
    <image :src="typeof item === 'string' ? item : item.value || ''" mode="aspectFill" style="width: 100%; height: 100%" />
  </template>
</wd-swiper>
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| autoplay | Whether to autoplay | `boolean` | `true` |
| v-model:current | Current carousel item index | `number` | `0` |
| direction | Carousel direction. Optional values are `horizontal` and `vertical` | `DirectionType` | `horizontal` |
| display-multiple-items | Number of visible items | `number` | `1` |
| lazy-load | Initially loads built-in media for the active item and nearby items, and retains the state of loaded items | `boolean` | `false` |
| duration | Slide animation duration in `ms` | `number` | `300` |
| easing-function | Transition easing type. Optional values are `default`, `linear`, `easeInCubic`, `easeOutCubic`, and `easeInOutCubic` | `EasingType` | `default` |
| height | Carousel height | <code>string &#124; number</code> | `192` |
| interval | Autoplay interval in `ms` | `number` | `5000` |
| list | Carousel data. Supports a mix of URL strings and resource objects | <code>(string &#124; SwiperItem)[]</code> | `[]` |
| loop | Whether to loop | `boolean` | `true` |
| video-loop | Whether videos loop | `boolean` | `true` |
| muted | Whether videos are muted | `boolean` | `true` |
| next-margin | Trailing margin | <code>string &#124; number</code> | `0` |
| indicator-position | Indicator position. Optional values are `left`, `top-left`, `top`, `top-right`, `bottom-left`, `bottom`, `bottom-right`, and `right` | `IndicatorPositionType` | `bottom` |
| previous-margin | Leading margin | <code>string &#124; number</code> | `0` |
| radius | Carousel corner radius | <code>string &#124; number</code> | - |
| snap-to-edge | Compatibility property with no corresponding behavior in uni-app x | `boolean` | `false` |
| indicator | Indicator configuration. `false` hides the indicator | <code>boolean &#124; SwiperIndicatorProps</code> | `true` |
| image-mode | Image crop mode. See `mode` in [Img](/en-US/x/component/img) | `ImageMode` | `aspectFill` |
| show-menu-by-longpress | Shows the Mini Program code recognition menu when an image is long-pressed on WeChat Mini Program | `boolean` | `false` |
| value-key | Image URL field in item objects | `string` | `value` |
| text-key | Title field in item objects | `string` | `text` |
| autoplay-video | Whether videos autoplay | `boolean` | `true` |
| stop-previous-video | Whether to stop the previous video when the carousel changes | `boolean` | `true` |
| stop-autoplay-when-video-play | Whether to stop carousel autoplay while a video plays | `boolean` | `false` |
| adjust-height | Compatibility property. Specify the container height with `height` in uni-app x | `AdjustHeightType` | `highest` |
| adjust-vertical-height | Compatibility property with no corresponding behavior in uni-app x | `boolean` | `false` |
| custom-indicator-class | Custom indicator class name | `string` | `''` |
| custom-image-class | Custom image class name | `string` | `''` |
| custom-prev-image-class | Custom class name for the previous image | `string` | `''` |
| custom-next-image-class | Custom class name for the next image | `string` | `''` |
| custom-item-class | Custom carousel item class name | `string` | `''` |
| custom-prev-class | Custom class name for the previous carousel item | `string` | `''` |
| custom-next-class | Custom class name for the next carousel item | `string` | `''` |
| custom-text-class | Custom title class name | `string` | `''` |
| custom-text-style | Custom title style | `string` | `''` |
| custom-class | Custom style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| click | Emitted when a built-in image or video item is clicked. When using the default slot, custom content handles its own click and feedback | <code>{ index: number; item: SwiperItem &#124; string }</code> |
| change | Emitted when the current item changes | <code>{ current: number; source: string }</code> |
| animationfinish | Emitted when the carousel animation ends | <code>{ current: number; source: string }</code> |
| update:current | Emitted when the current item updates | `number` |

## Slots

| Name | Description |
| --- | --- |
| default | Custom carousel item content, with parameters <code>{ item: string &#124; SwiperItem; index: number; loaded: boolean }</code> |
| indicator | Custom indicator content, with parameters <code>{ current: number; total: number }</code>. Requires `indicator` to be enabled |

## Type Definitions

### DirectionType

Carousel direction. Optional values are `horizontal` and `vertical`.

### EasingType

Transition easing type. Optional values are `default`, `linear`, `easeInCubic`, `easeOutCubic`, and `easeInOutCubic`.

### IndicatorPositionType

Indicator position. Optional values are `left`, `top-left`, `top`, `top-right`, `bottom-left`, `bottom`, `bottom-right`, and `right`.

### AdjustHeightType

Compatibility type. Optional values are `first`, `current`, `highest`, and `none`.

### SwiperIndicatorType

Indicator type. Optional values are `dots`, `dots-bar`, and `fraction`.

### SwiperIndicatorProps

Indicator configuration object, typed as `Partial<SwiperNavProps>`. When passed to `wd-swiper`, `type`, `minShowNum`, and `showControls` are read. A `minShowNum` of `0` falls back to `2`. The actual item count, direction, position, and index control the remaining display state.

### SwiperItem

Carousel item object configuration. Additional fields are supported.

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| value | Image or video URL | `string` | - |
| poster | Video poster URL | `string` | - |
| type | Resource type. Optional values are `image` and `video` | `SwiperItemType` | - |
| text | Title text. The field name can be changed with `text-key` | `string` | - |

## SwiperNav Indicator

`wd-swiper-nav` can be used independently. Supply the index and total count through `current` and `total`. The control-button direction is reported to the caller through `change`.

```html
<wd-swiper-nav :current="current" :total="5" type="fraction" show-controls @change="onNavigate" />
```

```ts
import { ref } from 'vue'

const current = ref(0)

function onNavigate({ dir }: { dir: 'prev' | 'next' }) {
  const next = current.value + (dir === 'next' ? 1 : -1)
  current.value = Math.max(0, Math.min(4, next))
}
```

### SwiperNav Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| current | Current carousel item index | `number` | `0` |
| direction | Direction used to arrange dot indicators. Optional values are `horizontal` and `vertical` | `DirectionType` | `horizontal` |
| min-show-num | Hides indicator numbers or dots when the total item count is below this value | `number` | `2` |
| indicator-position | Indicator position. Optional values are `left`, `top-left`, `top`, `top-right`, `bottom-left`, `bottom`, `bottom-right`, and `right` | `IndicatorPositionType` | `bottom` |
| show-controls | Whether to show the side control buttons, independent of the total count threshold | `boolean` | `false` |
| total | Total carousel item count | `number` | `0` |
| type | Indicator type. Optional values are `dots`, `dots-bar`, and `fraction` | `SwiperIndicatorType` | `dots` |
| custom-class | Root node style class | `string` | `''` |
| custom-style | Root node style | `string` | `''` |

### SwiperNav Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| change | Emitted when the previous or next button is clicked | <code>{ dir: 'prev' &#124; 'next'; source: 'nav' }</code> |
