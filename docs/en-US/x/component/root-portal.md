---
demoUrl: /x/demo/index.html#/pages/root-portal/index
---

# Root Portal

RootPortal moves content from its declaration position to the page root. It addresses stacking, clipping, and `fixed` positioning issues in complex layouts.

## Component Type

### Basic Usage

Call `providePagePortal({ usePageRoot: true })` in the page `setup` and bind the returned `targetId` to the existing root `view`. This works across platforms. WeChat and Alipay Mini Programs use their native page root, so mini-program-only pages can call `providePagePortal()` and omit the ID binding.

```html
<view :id="targetId" style="flex:1">
  <wd-button type="primary" text="Show modal" @click="show = true" />
  <wd-root-portal v-if="show">
    <view class="modal">
      <text>This is a page-level modal</text>
      <wd-button text="Close" @click="show = false" />
    </view>
  </wd-root-portal>
</view>
```

```ts
import { ref } from 'vue'
import { onHide, onShow, onUnload } from '@dcloudio/uni-app'
import { providePagePortal } from '@/uni_modules/wot-ui-x'

const show = ref(false)
const { targetId, setActive, dispose } = providePagePortal({ usePageRoot: true })

onHide(() => setActive(false))
onShow(() => setActive(true))
onUnload(dispose)
```

```scss
.modal {
  position: fixed;
  top: 0;
  left: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
}
```

### Inline Mode

When `:root-portal="false"`, content stays at its declaration position and does not require a Portal host on the page.

```html
<wd-root-portal :root-portal="false">
  <wd-button>Inline button</wd-button>
</wd-root-portal>
```

## Special Style

### Use with Popup Components

Popup components such as SelectPicker can detach themselves using their `root-portal` property. Popups on the same page share the page configuration shown above.

```html
<wd-cell title="Product category" :value="selectedLabel" is-link @click="showPicker = true" />
<wd-select-picker
  v-model="selectedValues"
  v-model:visible="showPicker"
  :columns="columns"
  root-portal
  @confirm="handleConfirm"
/>
```

### Scoped Theme

RootPortal republishes the current logical theme at the physical page root. Ordinary CSS ancestor rules from the declaration position do not migrate automatically, while theme variables synchronize across the Provider boundary.

```html
<wd-config-provider :theme-vars="{ primary6: '#7c3aed' }">
  <wd-root-portal>
    <wd-button type="primary">Uses the theme from the declaration position</wd-button>
  </wd-root-portal>
</wd-config-provider>
```

### Stacking

RootPortals in the same page root layout can use `z-index` to determine their relative stacking order.

```html
<wd-root-portal :z-index="100">
  <view>Content at a higher stacking level</view>
</wd-root-portal>
```

## Usage Notes

- `rootPortal` defaults to `true`. On App and H5, bind `targetId` to a root layout with a measurable size. If the page uses a `scroll-view`, bind the ID to the root `view` outside it.
- Call `setActive()` when the page is shown or hidden and `dispose()` when it unloads.
- Existing App and H5 pages can continue using `providePagePortal()` together with `wd-portal-host`.
- Detached content is suitable for modals and popups. Ordinary content is easier to keep in the component tree when layout and style inheritance should remain intact.

## Page Host API

Call `providePagePortal(options?)` once in the page's `setup`. When `usePageRoot` is enabled, bind the returned `targetId` to the root `view` as shown in the basic example above.

| Returned Member | Description | Type |
| --- | --- | --- |
| targetId | ID of the page target for portalled content | `string` |
| status | Current status of the page host | `ComputedRef<PortalStatus>` |
| error | Host measurement error, or `null` when there is no error | `ComputedRef<PortalError \| null>` |
| locked | Whether page scrolling is locked. Use this to control the `scroll-view` direction | `ComputedRef<boolean>` |
| setActive | Synchronize page visibility and measure the host again when the page is shown | `(active: boolean) => void` |
| refresh | Measure again after a layout or size change, or retry when the host is still unavailable | `() => void` |
| dispose | Release the host and scroll lock when the page unloads | `() => void` |

`PortalStatus` can be `missing`, `pending`, `ready`, `hidden`, `failed`, or `disposed`.

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| root-portal | Whether to detach to the current page root. When `false`, render in inline mode | `boolean` | `true` |
| z-index | Stacking order among directly adjacent RootPortal nodes in the same host | `number` | `0` |
| custom-style | Root node custom style | `string` | `''` |
| custom-class | Root node external style class | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| ready | Triggered when content finishes inline rendering or detached mounting | `mode: 'portal' \| 'inline'` |
| error | Triggered when the host is missing, mounting fails, or host measurement fails | `PortalError` |

### PortalError

| Field | Description | Type |
| --- | --- | --- |
| code | Error category | `'missing-provider' \| 'missing-host' \| 'duplicate-host' \| 'host-not-ready' \| 'mount-failed'` |
| message | Human-readable error message | `string` |

## Slots

| Name | Description |
| --- | --- |
| default | Content to render or detach |
