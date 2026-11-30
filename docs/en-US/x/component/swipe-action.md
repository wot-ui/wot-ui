---
demoUrl: /x/demo/index.html#/pages/swipe-action/index
---

# SwipeAction

SwipeAction reveals actions when content is swiped left or right. It is suitable for actions such as deleting or marking list items.

## Component Types

### Basic Usage

Use the `left` and `right` slots for the left and right action areas and the default slot for content.

```html
<wd-swipe-action>
  <wd-cell title="Title" value="Content" />
  <template #right>
    <view class="action">Delete</view>
  </template>
</wd-swipe-action>
```

### Left and Right Swipe

```html
<wd-swipe-action>
  <template #left>
    <view>Left action</view>
  </template>
  <wd-cell title="Title" value="Content" />
  <template #right>
    <view>Right action</view>
  </template>
</wd-swipe-action>
```

Call `provideSwipeActionGroup()` in the page setup to get the swipe-action group for the current page. Bind `closeAll()` to a click event on blank page space to close every expanded item. Use `@click.stop` on the outer element of controls that open an action programmatically to prevent the click from bubbling and immediately triggering the close behavior.

```ts
import { provideSwipeActionGroup } from '@/uni_modules/wot-ui-x/components/wd-swipe-action/group'

const group = provideSwipeActionGroup()

function closeOutside() {
  group.closeAll()
}
```

## Component States

### Disabled Swipe

`disabled` prevents both swiping to reveal actions and clicking to close them.

```html
<wd-swipe-action disabled>
  <wd-cell title="Title" value="Content" />
</wd-swipe-action>
```

## Special Styles

### Control Expanded State

Valid `v-model` values are `left`, `close`, and `right`.

```html
<wd-swipe-action v-model="status">
  <wd-cell title="Title" value="Content" />
</wd-swipe-action>
```

```ts
import type { SwipeActionStatus } from '@/uni_modules/wot-ui-x/components/wd-swipe-action/types'

const status = ref<SwipeActionStatus>('close')
```

### Intercept Before Close

`before-close` receives the close reason and position. The action closes only when the hook returns `true` or a Promise that resolves to `true`. The current state is retained when it returns `false`, resolves to `false`, throws, or rejects asynchronously.

- Valid `reason` values are `click`, `swipe`, and `value`.
- Valid `position` values are `left`, `right`, and `inside`.

```ts
const beforeClose = (reason, position) => {
  return !(reason === 'click' && position === 'inside')
}
```

```html
<wd-swipe-action :before-close="beforeClose">
  <wd-cell title="Title" value="Content" />
</wd-swipe-action>
```

### Click Event

When the action is expanded, clicking the content or action area emits `click` after the component closes successfully.

```html
<wd-swipe-action @click="handleClick">
  <wd-cell title="Title" value="Content" />
</wd-swipe-action>
```

```ts
function handleClick({ value }) {
  console.log(value)
}
```

## Attributes

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| model-value / v-model | Current expanded state. Valid values are `left`, `close`, and `right`. | `SwipeActionStatus` | `close` |
| disabled | Whether to disable swiping and click-to-close behavior | `boolean` | `false` |
| before-close | Hook function called before closing | `SwipeActionBeforeClose` | - |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| click | Emitted after clicking the content or action area while expanded and closing successfully | `SwipeActionClickEvent` |
| update:modelValue | Emitted when the expanded state changes | `SwipeActionStatus` |

## Methods

| Method Name | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| close | Close the expanded action area. Runs `beforeClose` when a reason and a resolved position are available | `reason?: SwipeActionReason, position?: SwipeActionPosition` | `void` |

To run the guard when closing programmatically, pass the reason and position, for example `close('click', 'inside')`. Calling `close('click')` skips the guard. A swipe can determine the position from the side that was open when the gesture began.

## Slots

| Name | Description | Parameters |
| --- | --- | --- |
| left | Custom left action area | - |
| default | Custom content area | - |
| right | Custom right action area | - |

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Style class for the root node |
