---
demoUrl: /x/demo/index.html#/pages/curtain/index
---

# Curtain

Usually displays a centered popup for a notice image, an activity entry, or a similar announcement.

## Component Type

### Basic Usage

Control visibility with `v-model`, set the curtain image with `src`, set the destination for an image click with `to`, and set the image width with `width`. The image height is calculated from its natural ratio.

```html
<wd-button @click="visible = true">Show curtain</wd-button>
<wd-curtain v-model="visible" :src="imageSrc" to="/pages/button/index" :width="280" />
```

```ts
import { ref } from 'vue'

const visible = ref(false)
const imageSrc = '/static/demo/curtain/black-mao-1.png'
```

When the image is clicked, the component first follows `to`, then emits `click`, and finally uses `close-on-click` to decide whether to close the curtain.

## Component Style

### Modify Close Button Position

`close-position` places the close button inside the image or outside its edges.

```html
<wd-curtain v-model="visible" :src="imageSrc" :width="280" close-position="top-left" />
<wd-curtain v-model="visible" :src="imageSrc" :width="280" close-position="top" />
<wd-curtain v-model="visible" :src="imageSrc" :width="280" close-position="top-right" />
<wd-curtain v-model="visible" :src="imageSrc" :width="280" close-position="bottom-left" />
<wd-curtain v-model="visible" :src="imageSrc" :width="280" close-position="bottom" />
<wd-curtain v-model="visible" :src="imageSrc" :width="280" close-position="bottom-right" />
```

Outside positions such as `top`, `bottom`, and `top-left` reserve layout height for the close button, so it does not cover the image content.

## Component State

### Click Mask to Close

With `close-on-click-modal`, clicking the mask closes the curtain.

```html
<wd-curtain
  v-model="visible"
  :src="imageSrc"
  :width="280"
  close-position="bottom-right"
  close-on-click-modal
/>
```

### Control Image Click Close

`close-on-click` defaults to `true`. When set to `false`, clicking the image only follows `to` and emits `click`; the curtain remains open.

```html
<wd-curtain v-model="visible" :src="imageSrc" :width="280" :close-on-click="false" />
```

## Special Style

### Custom Close Button

Use the `close` slot to replace the default close button. The slot provides no scoped parameters, so the application must position custom content.

```html
<wd-curtain v-model="visible" :src="imageSrc" :width="280">
  <template #close>
    <view class="custom-close" @click="visible = false">Close</view>
  </template>
</wd-curtain>
```

### Root Portal

With `root-portal`, the overlay leaves the normal content tree, which helps with positioning problems caused by an ancestor's `overflow`, `transform`, or stacking context. The page must provide a usable host. Measurement or mount failures emit `error`.

```html
<wd-curtain v-model="visible" :src="imageSrc" :width="280" root-portal />
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model / model-value | Bound value that controls whether the curtain is visible | `boolean` | `false` |
| value | Legacy bound value. Prefer `model-value` | `boolean` | `false` |
| src | Curtain image URL. Supports network URLs and local static resources | `string` | - |
| width | Curtain image width in `px`. If omitted, `0`, or invalid, the image keeps its natural width | `number` | - |
| to | Destination followed after an image click | `string` | - |
| close-position | Close button position. Optional values are `inset`, `top`, `bottom`, `top-left`, `top-right`, `bottom-left`, and `bottom-right` | `ClosePosition` | `inset` |
| close-on-click-modal | Whether clicking the mask closes the curtain | `boolean` | `false` |
| hide-when-close | Whether to hide the overlay content when closed | `boolean` | `true` |
| z-index | Overlay z-index | `number` | `10` |
| custom-close-class | Custom class name for the default close button | `string` | `''` |
| custom-close-style | Custom style for the default close button | `string` | `''` |
| root-portal | Whether to leave the normal content tree | `boolean` | `false` |
| show-menu-by-longpress | Whether long-pressing the image shows the Mini Program code recognition menu. Bound only on WeChat Mini Program | `boolean` | `false` |
| close-on-click | Whether clicking the image closes the curtain | `boolean` | `true` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

When `value` and `model-value` are both supplied, the initial value is their logical OR. After mount, changes to either property overwrite the internal state separately, with the latest change taking effect.

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Emitted when the internal visibility state changes. Used by `v-model` | `value: boolean` |
| click | Emitted when the curtain image is clicked | - |
| close | Emitted when the visibility state changes to closed | - |
| closed | Emitted after the close animation ends | - |
| click-modal | Emitted when the mask is clicked | - |
| beforeenter | Emitted before the enter animation starts | - |
| enter | Emitted while the enter animation runs | - |
| afterenter | Emitted after the enter animation ends | - |
| beforeleave | Emitted before the leave animation starts | - |
| leave | Emitted while the leave animation runs | - |
| afterleave | Emitted after the leave animation ends | - |
| load | Emitted when the image finishes loading and used to update its ratio | - |
| error | Emitted when image loading or root portal mounting fails | - |

## Slots

| Name | Description | Parameters |
| --- | --- | --- |
| close | Custom close button that replaces the default button | - |

## Expose

`wd-curtain` exposes no public instance methods.

## Type Definitions

```ts
import type {
  ClosePosition,
  CurtainProps
} from '@/uni_modules/wot-ui-x/components/wd-curtain/types'
```
