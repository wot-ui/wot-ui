---
demoUrl: /x/demo/index.html#/pages/swiper/index
---

# Swiper 轮播

用于创建轮播，支持水平和垂直方向滑动、自定义指示器、图片和视频资源展示，以及基于对象数据渲染标题。

## 组件类型

### 点状指示器

基础轮播可通过 `indicator.type` 选择内置指示器。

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

### 点条状指示器

```html
<wd-swiper :list="swiperList" autoplay v-model:current="current" :indicator="{ type: 'dots-bar' }" />
```

### 数字指示器

```html
<wd-swiper
  :list="swiperList"
  autoplay
  v-model:current="current"
  :indicator="{ type: 'fraction' }"
  indicator-position="bottom-right" />
```

### TypeScript 指示器配置

将指示器配置单独声明为变量时，使用 `SwiperIndicatorProps` 提供类型约束，避免 `type` 被推断为普通 `string`。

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

`satisfies` 需要 TypeScript 4.9 及以上版本。也可以使用类型标注：`const indicator: SwiperIndicatorProps = { type: 'fraction' }`。

需要动态切换指示器类型时，使用 `ref<SwiperIndicatorProps>`，允许在合法类型之间切换：

```ts
import { ref } from 'vue'
import type { SwiperIndicatorProps } from '@/uni_modules/wot-ui-x/components/wd-swiper/types'

const indicator = ref<SwiperIndicatorProps>({ type: 'fraction' })

function useDotsBar() {
  indicator.value.type = 'dots-bar'
}
```

`type` 仅支持 `dots`、`dots-bar`、`fraction`，拼写错误会在类型检查时被发现。

## 组件变体

### 手动切换

关闭 `autoplay` 并开启 `showControls` 后，可通过控制按钮手动切换轮播项。

```html
<wd-swiper
  :list="swiperList"
  :autoplay="false"
  v-model:current="current"
  :indicator="{ showControls: true }"
  :loop="false" />
```

### 垂直方向

```html
<wd-swiper
  :list="swiperList"
  direction="vertical"
  indicator-position="right"
  autoplay
  v-model:current="current"
  :indicator="{ type: 'dots-bar' }" />
```

### 指定 value-key 和 text-key

当 `list` 为对象数组时，可通过 `value-key` 和 `text-key` 指定图片地址字段与标题字段。

::: code-group

```html [vue]
<wd-swiper value-key="url" text-key="title" :list="customSwiperList" autoplay v-model:current="current" />
```

```ts [ts]
import { ref } from 'vue'

const current = ref(0)

const customSwiperList = ref([
  { url: 'https://wot-ui.cn/assets/redpanda.jpg', title: '小熊猫' },
  { url: 'https://wot-ui.cn/assets/capybara.jpg', title: '卡皮巴拉' },
  { url: 'https://wot-ui.cn/assets/panda.jpg', title: '大熊猫' },
  { url: 'https://wot-ui.cn/assets/moon.jpg', title: '诗画中国' }
])
```

:::

## 组件样式

### 卡片样式

设置 `previous-margin` 和 `next-margin` 露出相邻项。通过 `wd-config-provider` 的 `theme-vars` 设置轮播项内边距，配合 `radius` 调整圆角。

```html
<wd-config-provider :theme-vars="{ swiperItemPadding: '0 12px' }">
  <wd-swiper :list="swiperList" previous-margin="24px" next-margin="24px" :radius="6" />
</wd-config-provider>
```

### 同时展示 2 个滑块

通过 `display-multiple-items` 控制同时展示的滑块数量。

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

### 自定义指示器

通过 `indicator` 插槽可以完全自定义指示器展示。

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

## 特殊样式

### 视频轮播

`list` 可混用图片和视频。带扩展名的地址可自动识别资源类型，地址无扩展名时可传对象并显式指定 `type: 'video'`。组件向当前活动项发起自动播放请求。浏览器的自动播放策略、网络和平台播放器会影响播放结果。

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

### 手动播放视频

将 `autoplay-video` 设为 `false`，视频由用户手动播放。

```html
<wd-swiper
  :list="videoList"
  autoplay
  :autoplay-video="false"
  :indicator="{ type: 'fraction' }"
  indicator-position="top-right" />
```

### 播放视频时停止轮播

设置 `stop-autoplay-when-video-play` 后，实际开始播放的视频会暂停轮播。暂停或结束播放后可恢复自动轮播。

```html
<wd-swiper
  :list="videoList"
  autoplay
  stop-autoplay-when-video-play
  :autoplay-video="false"
  :indicator="{ type: 'fraction' }"
  indicator-position="top-right" />
```

### 属性控制切换

用 `v-model:current` 同步当前索引。自定义控制按钮可以按 `loop` 决定在两端循环或停留。

```html
<wd-swiper :loop="isLoop" :autoplay="false" :list="swiperList" v-model:current="current" />
<wd-button text="上一项" @click="move(-1)" />
<wd-button text="下一项" @click="move(1)" />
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

### 插槽用法

通过默认插槽可以自定义轮播项内容。`loaded` 表示当前项已进入内置媒体加载范围，可用于控制自定义资源何时渲染。

```html
<wd-swiper :list="swiperList" autoplay v-model:current="current" :indicator="{ type: 'dots-bar' }">
  <template #default="{ item }">
    <image :src="typeof item === 'string' ? item : item.value || ''" mode="aspectFill" style="width: 100%; height: 100%" />
  </template>
</wd-swiper>
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| autoplay | 是否自动播放 | `boolean` | `true` |
| v-model:current | 当前轮播项索引 | `number` | `0` |
| direction | 轮播方向，可选值为 `horizontal`、`vertical` | `DirectionType` | `horizontal` |
| display-multiple-items | 同时显示的滑块数量 | `number` | `1` |
| lazy-load | 首次按活动项及附近范围加载内置媒体，已经加载的项保留状态 | `boolean` | `false` |
| duration | 滑动动画时长，单位为 `ms` | `number` | `300` |
| easing-function | 切换缓动动画类型，可选值为 `default`、`linear`、`easeInCubic`、`easeOutCubic`、`easeInOutCubic` | `EasingType` | `default` |
| height | 轮播高度 | <code>string &#124; number</code> | `192` |
| interval | 自动轮播间隔时间，单位为 `ms` | `number` | `5000` |
| list | 轮播数据列表，可混用地址字符串与资源对象 | <code>(string &#124; SwiperItem)[]</code> | `[]` |
| loop | 是否循环播放 | `boolean` | `true` |
| video-loop | 视频是否循环播放 | `boolean` | `true` |
| muted | 视频是否静音播放 | `boolean` | `true` |
| next-margin | 后边距 | <code>string &#124; number</code> | `0` |
| indicator-position | 指示器位置，可选值为 `left`、`top-left`、`top`、`top-right`、`bottom-left`、`bottom`、`bottom-right`、`right` | `IndicatorPositionType` | `bottom` |
| previous-margin | 前边距 | <code>string &#124; number</code> | `0` |
| radius | 轮播圆角 | <code>string &#124; number</code> | - |
| snap-to-edge | 兼容属性，uni-app x 中无对应行为 | `boolean` | `false` |
| indicator | 指示器配置，传入 `false` 时隐藏指示器 | <code>boolean &#124; SwiperIndicatorProps</code> | `true` |
| image-mode | 图片裁剪模式，取值见 [Img 图片](/x/component/img) 的 `mode` | `ImageMode` | `aspectFill` |
| show-menu-by-longpress | 微信小程序端长按图片时显示识别小程序码菜单 | `boolean` | `false` |
| value-key | 选项对象中图片地址字段名 | `string` | `value` |
| text-key | 选项对象中标题字段名 | `string` | `text` |
| autoplay-video | 视频是否自动播放 | `boolean` | `true` |
| stop-previous-video | 切换轮播项时是否停止上一个视频播放 | `boolean` | `true` |
| stop-autoplay-when-video-play | 视频播放时是否停止自动轮播 | `boolean` | `false` |
| adjust-height | 兼容属性，uni-app x 中请通过 `height` 指定容器高度 | `AdjustHeightType` | `highest` |
| adjust-vertical-height | 兼容属性，uni-app x 中无对应行为 | `boolean` | `false` |
| custom-indicator-class | 自定义指示器类名 | `string` | `''` |
| custom-image-class | 自定义图片类名 | `string` | `''` |
| custom-prev-image-class | 自定义前一个图片类名 | `string` | `''` |
| custom-next-image-class | 自定义后一个图片类名 | `string` | `''` |
| custom-item-class | 自定义轮播项类名 | `string` | `''` |
| custom-prev-class | 自定义前一个轮播项类名 | `string` | `''` |
| custom-next-class | 自定义后一个轮播项类名 | `string` | `''` |
| custom-text-class | 自定义标题类名 | `string` | `''` |
| custom-text-style | 自定义标题样式 | `string` | `''` |
| custom-class | 根节点自定义样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| click | 点击内置图片或视频轮播项时触发；使用默认插槽时，由自定义内容自行处理点击与反馈 | <code>{ index: number; item: SwiperItem &#124; string }</code> |
| change | 轮播切换时触发 | <code>{ current: number; source: string }</code> |
| animationfinish | 轮播动画结束时触发 | <code>{ current: number; source: string }</code> |
| update:current | 当前轮播项更新时触发 | `number` |

## Slots

| 名称 | 说明 |
| --- | --- |
| default | 自定义轮播项内容，参数为 <code>{ item: string &#124; SwiperItem; index: number; loaded: boolean }</code> |
| indicator | 自定义指示器内容，参数为 <code>{ current: number; total: number }</code>。需开启 `indicator` |

## 类型定义

### DirectionType

轮播方向，可选值为 `horizontal`、`vertical`。

### EasingType

切换缓动动画类型，可选值为 `default`、`linear`、`easeInCubic`、`easeOutCubic`、`easeInOutCubic`。

### IndicatorPositionType

指示器位置，可选值为 `left`、`top-left`、`top`、`top-right`、`bottom-left`、`bottom`、`bottom-right`、`right`。

### AdjustHeightType

兼容类型，可选值为 `first`、`current`、`highest`、`none`。

### SwiperIndicatorType

指示器类型，可选值为 `dots`、`dots-bar`、`fraction`。

### SwiperIndicatorProps

指示器配置对象，类型为 `Partial<SwiperNavProps>`。传给 `wd-swiper` 时读取 `type`、`minShowNum` 和 `showControls`，其中 `minShowNum: 0` 回退到 `2`。其余显示状态由轮播的实际项数、方向、位置和索引决定。

### SwiperItem

轮播项对象配置，支持扩展字段。

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| value | 图片或视频地址 | `string` | - |
| poster | 视频封面地址 | `string` | - |
| type | 资源类型，可选值为 `image`、`video` | `SwiperItemType` | - |
| text | 标题文本，字段名可用 `text-key` 改写 | `string` | — |

## SwiperNav 指示器

`wd-swiper-nav` 可以独立使用。通过 `current` 和 `total` 传入索引与总数，控制按钮的方向由 `change` 事件通知调用方。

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

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| current | 当前轮播项索引 | `number` | `0` |
| direction | 轮播方向，可选值为 `horizontal`、`vertical` | `DirectionType` | `horizontal` |
| min-show-num | 总项数低于此值时隐藏指示器数字或圆点 | `number` | `2` |
| indicator-position | 指示器位置，可选值为 `left`、`top-left`、`top`、`top-right`、`bottom-left`、`bottom`、`bottom-right`、`right` | `IndicatorPositionType` | `bottom` |
| show-controls | 是否显示两侧控制按钮，独立于总项数门槛 | `boolean` | `false` |
| total | 轮播项总数 | `number` | `0` |
| type | 指示器类型，可选值为 `dots`、`dots-bar`、`fraction` | `SwiperIndicatorType` | `dots` |
| custom-class | 根节点样式类 | `string` | `''` |
| custom-style | 根节点样式 | `string` | `''` |

### SwiperNav Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| change | 点击上一个或下一个按钮时触发 | <code>{ dir: 'prev' &#124; 'next'; source: 'nav' }</code> |
