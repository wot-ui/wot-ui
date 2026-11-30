---
demoUrl: /x/demo/index.html#/pages/notify/index
---

# Notify

Notify displays notifications at the top or bottom of a page. Place a `wd-notify` component in the page, then either display notifications imperatively through `useNotify()` from page or component `setup`, or control the component with `v-model:visible`.

## Component States

### Basic Usage

```vue
<template>
  <view>
    <wd-button text="Show notification" @click="showNotify('Notification content')" />
    <wd-button text="Close notification" @click="closeNotify()" />
    <wd-notify />
  </view>
</template>

<script setup lang="ts">
import { useNotify } from '@/uni_modules/wot-ui-x/components/wd-notify'

const { showNotify, closeNotify } = useNotify()
</script>
```

### Custom Configuration

```ts
showNotify({
  message: 'Custom color',
  color: '#AD0000',
  background: '#FFE1E1'
})

showNotify({ message: 'Shown from the bottom', position: 'bottom' })
showNotify({ message: 'Closes after 1 second', duration: 1000 })
showNotify({ message: 'Can be closed manually', closable: true, duration: 0 })
```

### Default Configuration

`setNotifyDefaultOptions` merges and modifies the defaults for subsequent notifications, and `resetNotifyDefaultOptions` restores the source defaults.

```ts
import {
  setNotifyDefaultOptions,
  resetNotifyDefaultOptions
} from '@/uni_modules/wot-ui-x/components/wd-notify'

setNotifyDefaultOptions({ type: 'success', duration: 3000 })
resetNotifyDefaultOptions()
```

### Channel Isolation

Use the same `selector` in `useNotify(selector)` and its mounted `wd-notify`. Each channel maintains its own state and timer.

```vue
<template>
  <view>
    <wd-button text="Show primary notification" @click="showPrimary()" />
    <wd-button text="Show secondary notification" @click="showSecondary()" />
    <wd-button text="Close secondary notification" @click="secondary.closeNotify()" />
    <wd-notify />
    <wd-notify selector="secondary" />
  </view>
</template>

<script setup lang="ts">
import { useNotify } from '@/uni_modules/wot-ui-x/components/wd-notify'

const primary = useNotify()
const secondary = useNotify('secondary')

function showPrimary() {
  primary.showNotify({ message: 'Primary channel', duration: 0, closable: true })
}

function showSecondary() {
  secondary.showNotify({ message: 'Secondary channel', type: 'primary', position: 'bottom', duration: 0 })
}
</script>
```

## Component Types

### Notification Types

Optional values for `type` are `primary`, `success`, `warning`, and `danger`.

```ts
showNotify({ message: 'Primary notification', type: 'primary' })
showNotify({ message: 'Success notification', type: 'success' })
showNotify({ message: 'Danger notification', type: 'danger' })
showNotify({ message: 'Warning notification', type: 'warning' })
```

## Component Styles

### Floating Notification

After setting `variant="floating"`, the notification uses independent margins, rounded corners, and a shadow.

```ts
showNotify({
  message: 'Floating notification',
  type: 'primary',
  variant: 'floating',
  closable: true
})
```

### Root Portal

Set `rootPortal` to move the notification out of the current layout. Configure the page root as shown in [RootPortal](./root-portal). The component emits `error` if detachment fails.

```html
<wd-notify selector="portal" @error="handlePortalError" />
```

```ts
const portalNotify = useNotify('portal')

portalNotify.showNotify({
  message: 'Root portal notification',
  rootPortal: true,
  duration: 3000
})
```

`safeHeight` only affects the content-area offset for the top position; the bottom position uses the bottom offset of the current page window.

## Content Forms

### Using Default Slot

When not opened through the imperative API, you can use a controlled component and the default slot.

```html
<wd-notify v-model:visible="visible" type="success">
  <wd-icon name="check-outline" />
  <text>Success notification</text>
</wd-notify>
```

`message` supports strings and the number `0`; the text is displayed with single-line ellipsis.

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| type | Notification type, optional values are `primary`, `success`, `warning`, `danger` | `NotifyType` | `danger` |
| color | Font color | `string` | `''` |
| z-index | Notification z-index level | `number` | `99` |
| visible | Controlled display state; when a same-named imperative channel exists, the channel state takes precedence | `boolean` | `false` |
| message | Display text, supports strings and the number `0` | `string \| number` | `''` |
| selector | Mounting channel identifier, corresponds to `useNotify(selector)` | `string` | `''` |
| duration | Imperative-notification display duration in milliseconds; stays open when less than or equal to `0`. Controlled component mode does not start a timer, so `visible` controls it | `number` | `3000` |
| position | Popup position, optional values are `top`, `bottom` | `NotifyPosition` | `top` |
| safe-height | Top safe height, added to the page content-area offset | `number` | - |
| background | Background color | `string` | `''` |
| root-portal | Whether to detach to the page Portal host | `boolean` | `false` |
| closable | Whether to show the close button | `boolean` | `false` |
| variant | Display form, optional values are `filled`, `floating` | `NotifyVariant` | `filled` |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:visible | Triggered when the controlled display state changes | `boolean` |
| click | Triggered when the notification content is clicked | `NotifyClickEvent` |
| opened | Triggered when the entering phase starts | - |
| closed | Triggered when the leaving phase starts | - |
| error | Triggered when Portal detachment fails | `NotifyPortalError` |

## Slots

| Name | Description | Parameters |
| --- | --- | --- |
| prefix | Custom prefix icon area | - |
| default | Custom notification content | - |
| close | Custom close button, only rendered when `closable` is `true`. Its content must request closing by updating `visible` or calling `closeNotify()` | - |

## Methods

| Method Name | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| showNotify | Show the notification for the specified selector | `option: NotifyOptions \| string` | `void` |
| closeNotify | Close the notification for the specified selector | - | `void` |

`useNotify(selector)` only returns `showNotify` and `closeNotify`. The `wd-notify` component instance does not expose methods.

### Default Configuration Functions

`setNotifyDefaultOptions` and `resetNotifyDefaultOptions` are imported from the component entry and maintain the shared default configuration for subsequent imperative notifications.

| Function Name | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| setNotifyDefaultOptions | Merge and modify the default configuration for subsequent notifications | `options: NotifyOptions` | `void` |
| resetNotifyDefaultOptions | Restore the source default configuration | - | `void` |

## Options

`NotifyOptions` is `Partial<NotifyState>` and supports the following fields.

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| type | Notification type, optional values are `primary`, `success`, `warning`, `danger` | `NotifyType` | `danger` |
| color | Font color | `string` | `''` |
| zIndex | Notification z-index level | `number` | `99` |
| visible | Notification state field. `showNotify()` forces it to `true`; controlled component mode uses the `visible` prop instead | `boolean` | `false` |
| message | Display text | `string \| number` | `''` |
| duration | Display duration in milliseconds | `number` | `3000` |
| position | Popup position, optional values are `top`, `bottom` | `NotifyPosition` | `top` |
| safeHeight | Top safe height | `number` | - |
| background | Background color | `string` | `''` |
| rootPortal | Whether to detach to the page Portal host | `boolean` | `false` |
| closable | Whether to show the close button | `boolean` | `false` |
| variant | Display form, optional values are `filled`, `floating` | `NotifyVariant` | `filled` |
| onClick | Callback when the notification is clicked | `(event: NotifyClickEvent) => void` | - |
| onOpened | Callback when the entering phase starts | `() => void` | - |
| onClosed | Callback when the leaving phase starts | `() => void` | - |

When `onClick`, `onOpened`, or `onClosed` is provided in Options, the corresponding callback replaces the same-named component event; the callback and the event are not triggered at the same time.
