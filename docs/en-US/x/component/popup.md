---
demoUrl: /x/demo/index.html#/pages/popup/index
---

# Popup

Popup displays modal or non-modal content. It supports five positions, masks, close buttons, animation, scroll locking, and page-level Portal.

## Component Type

### Basic Usage

Control visibility with `v-model`. Clicking the mask emits `click-modal` and requests closing, while the final state remains controlled by the bound value.

```html
<wd-popup v-model="show" custom-style="width:240px;padding:24px;">
  <text>Popup content</text>
</wd-popup>
```

```ts
const show = ref(false)
```

### Popup Position

`position` supports `center`, `top`, `right`, `bottom`, and `left`. Set sufficient width and height on each Popup based on its content and layout.

```html
<wd-popup v-model="showTop" position="top" custom-style="height:200px;" />
<wd-popup v-model="showRight" position="right" custom-style="width:200px;height:100%;" />
<wd-popup v-model="showBottom" position="bottom" custom-style="height:200px;" />
<wd-popup v-model="showLeft" position="left" custom-style="width:200px;height:100%;" />
```

## Component State

### Close Button

```html
<wd-popup v-model="show" position="bottom" closable @close="handleClose" />
```

### Disable Mask Click

`:close-on-click-modal="false"` still emits `click-modal`, but does not request closing.

```html
<wd-popup v-model="show" :close-on-click-modal="false" />
```

### Disable Mask

```html
<wd-popup v-model="show" :modal="false" />
```

## Component Style

### Rounded Panel

`round` applies panel corners to the corresponding edges for the current position. Set custom dimensions and background with `custom-style` and `custom-class`.

```html
<wd-popup v-model="show" position="bottom" round custom-style="height:200px;" />
```

## Special Style

### Lock Page Scroll

Popup `lock-scroll` is enabled by default. For an inline popup, call `providePageScrollLock()` on the page and use `locked` to control the direction of the actual scroll container. For a page-level popup, use the scroll lock shown in the next example.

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

### Page-Level Detachment

`root-portal` addresses stacking, clipping, and `fixed` positioning. Bind `targetId` to the root `view` outside the scroll container and use the returned `locked` value to control scrolling. Call `providePagePortal({ usePageRoot: true })` once per page to set up both the portal and the scroll lock. The `error` event reports the cause if detachment fails. See [RootPortal](./root-portal) for more about page hosts.

```vue
<template>
  <view :id="targetId" style="display:flex;flex:1;flex-direction:column;">
    <scroll-view :direction="locked ? 'none' : 'vertical'" style="flex:1;height:0;">
      <wd-button text="Open popup" @click="openPopup" />
      <text v-if="errorMessage">{{ errorMessage }}</text>
      <view v-for="item in 30" :key="item" style="padding:12px;">
        <text>Item {{ item }}</text>
      </view>
    </scroll-view>
    <wd-popup v-model="show" root-portal closable custom-style="width:240px;padding:24px;" @error="handlePortalError">
      <text>Page-level popup</text>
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

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model | Whether to show the popup | `boolean` | `false` |
| position | Popup position. Optional values are `center`, `top`, `right`, `bottom`, and `left` | `PopupType` | `center` |
| transition | Built-in animation name to use | `TransitionName` | Selected by position |
| duration | Animation duration in `ms`. `false` disables animation and `true` uses the default duration | `number \| boolean` | `300` |
| closable | Whether to show the close button | `boolean` | `false` |
| modal | Whether to show the mask | `boolean` | `true` |
| close-on-click-modal | Whether clicking the mask requests closing | `boolean` | `true` |
| modal-style | Mask root style | `string` | `''` |
| z-index | Stacking level among directly adjacent Popup roots on one page | `number` | `10` |
| hide-when-close | Whether to hide with `display:none` after closing while retaining the slot instance | `boolean` | `true` |
| lazy-render | Whether to avoid creating content before the first open | `boolean` | `true` |
| lock-scroll | Whether to use the page scroll lock for background scroll control | `boolean` | `true` |
| root-portal | Whether to detach to the page Portal host | `boolean` | `false` |
| round | Whether to apply panel corners according to position | `boolean` | `false` |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Requests a visibility change | `value: boolean` |
| close | Triggered when the close button or mask requests closing | - |
| click-modal | Triggered when the mask is clicked | - |
| before-enter | Triggered before the enter animation starts | - |
| enter | Triggered when the enter animation starts | - |
| after-enter | Triggered after the enter animation ends | - |
| before-leave | Triggered before the leave animation starts | - |
| leave | Triggered when the leave animation starts | - |
| after-leave | Triggered after the leave animation ends | - |
| error | Triggered when the Portal host is missing, not ready, or mounting fails | `PortalError` |

`PortalError` contains `code` and `message`. `code` can be `missing-provider`, `missing-host`, `duplicate-host`, `host-not-ready`, or `mount-failed`.

## Slots

| Name | Description |
| --- | --- |
| default | Popup content |

## Methods

`wd-popup` does not expose instance methods. Control visibility with `v-model` and public events.
