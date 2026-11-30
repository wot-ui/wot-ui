---
demoUrl: /x/demo/index.html#/pages/overlay/index
---

# Overlay

Overlay displays a mask or hosts custom floating content. It supports click events, enter and leave animations, and page scroll locking.

## Basic Usage

### Basic Component

Control the overlay with `show`. Clicking the root emits `click`.

```html
<wd-overlay :show="show" @click="show = false" />
```

```ts
const show = ref(false)
```

## Special Styles

### Embedded Content

The default slot can host custom floating content. Use `@click.stop` on the content area so clicking content does not close the root.

```html
<wd-overlay :show="show" :z-index="20" @click="show = false">
  <view class="overlay-panel" @click.stop>
    <text>Custom overlay content</text>
    <wd-button type="primary" text="Close" @click="show = false" />
  </view>
</wd-overlay>
```

### Lock Page Scroll

`lock-scroll` is enabled by default. The page must call `providePageScrollLock()` and synchronize `locked` to the actual scroll container.

```html
<scroll-view :direction="locked ? 'none' : 'vertical'" class="page-scroll">
  <!-- Page content -->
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

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| show | Whether to display the overlay | `boolean` | `false` |
| duration | Animation duration in `ms`. Supports one duration or separate enter and leave values. `false` and `true` are treated as `0` and `300ms` | `OverlayDuration` | `300` |
| lock-scroll | Whether the page scroll lock controls background scrolling | `boolean` | `true` |
| z-index | Stacking level among directly adjacent overlays under the same parent | `number` | `10` |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

### OverlayDuration

`OverlayDuration` can be a `number`, a `boolean`, or `{ enter: number; leave: number }`.

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| click | Triggered when the overlay root is clicked | - |
| before-enter | Triggered before the enter animation starts | - |
| enter | Triggered when the enter animation starts | - |
| after-enter | Triggered after the enter animation ends | - |
| before-leave | Triggered before the leave animation starts | - |
| leave | Triggered when the leave animation starts | - |
| after-leave | Triggered after the leave animation ends | - |

## Slots

| Name | Description |
| --- | --- |
| default | Custom content within the overlay |

## Methods

`wd-overlay` does not expose instance methods.
