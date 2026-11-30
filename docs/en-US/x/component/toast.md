---
demoUrl: /x/demo/index.html#/pages/toast/index
---

# Toast

Toast displays action results, loading states, and short messages. Place a `wd-toast` mount point on the page, then call `useToast()` from a page or component `setup`.

## Component Types

### Basic Usage

```html
<wd-toast />
```

```ts
import { useToast } from '@/uni_modules/wot-ui-x/components/wd-toast'

const toast = useToast()

toast.show('Notification message')
```

### Type Prompt

`success`, `error`, `warning`, and `info` automatically use their corresponding result icons.

```ts
toast.success('Action succeeded')
toast.error('Action failed. Try again later')
toast.warning('Check the input')
toast.info('This is a regular notification')
```

## Component States

### Loading Prompt

`loading()` stays visible and shows a mask by default. Pass a positive `duration` when it should close automatically.

```ts
toast.loading({
  msg: 'Loading',
  duration: 3000,
  loadingType: 'spinner'
})
```

`loadingType` supports `circular`, `spinner`, and `dots`.

### Display Duration and Closing

When `duration` is less than or equal to `0`, the toast stays visible until `close()` is called.

```ts
toast.show({ msg: 'Persistent notification', duration: 0 })
toast.close()
```

When `duration` is omitted, `show`, `error`, `warning`, and `info` display for 2000ms, `success` displays for 1500ms, and `loading` stays visible.

### Lifecycle Callbacks

`opened` runs after the toast is fully shown, and `closed` runs after it is fully closed. Every new request invalidates the previous callbacks that have not settled.

```ts
toast.show({
  msg: 'Shown',
  duration: 1000,
  opened() {
    console.log('opened')
  },
  closed() {
    console.log('closed')
  }
})
```

## Component Styles

### Use Icon

`iconClass` accepts a built-in icon name from the component library.

```ts
toast.show({ msg: 'Built-in icon', iconClass: 'star' })
```

`iconName` displays success, error, warning, loading, or information result icons. The uni-app x Toast uses built-in icon names and does not support the classic `classPrefix` glyph extension.

### Prompt Position

`position` supports `top`, `middle-top`, `middle`, and `bottom`.

```ts
toast.show({ msg: 'Top notification', position: 'top' })
toast.show({ msg: 'Centered notification', position: 'middle' })
toast.show({ msg: 'Bottom notification', position: 'bottom' })
```

### Layout Direction

`direction` supports `horizontal` and `vertical`.

```ts
toast.success({
  msg: 'A longer message',
  direction: 'vertical'
})
```

## Special Usage

### Channel Isolation

Each `selector` maintains its own display state. Pass the identifier matching the mount point to `useToast(selector)`.

```html
<wd-toast />
<wd-toast selector="secondary" />
```

```ts
const primaryToast = useToast()
const secondaryToast = useToast('secondary')

secondaryToast.show({ msg: 'Independent channel', position: 'bottom', duration: 0 })
secondaryToast.close()
```

Call `useToast()` within a page or component `setup` scope. After a mount point unmounts, notifications for its selector are no longer rendered.

## Toast Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| selector | Mount channel identifier corresponding to `useToast(selector)` | `string` | `''` |
| msg | Default notification text | `string` | `''` |
| direction | Default layout direction. Optional values are `horizontal` and `vertical` | `ToastDirection` | `horizontal` |
| icon-name | Default result icon. Use `success`, `error`, `warning`, `loading`, or `info`. An empty string leaves the result icon unspecified | `ToastIconType \| ''` | `''` |
| icon-size | Icon size. Numbers are treated as `px` | `string \| number` | Component token default |
| loading-type | Default loading shape. Optional values are `circular`, `spinner`, and `dots` | `ToastLoadingType` | `circular` |
| loading-color | Loading indicator color | `string` | `#ffffff` |
| loading-size | Loading indicator size. Numbers are treated as `px` | `string \| number` | Loading default |
| icon-color | Icon color | `string` | Theme `textWhite` |
| position | Default position. Optional values are `top`, `middle-top`, `middle`, and `bottom` | `ToastPositionType` | `middle` |
| z-index | Notification stacking level | `number` | `100` |
| cover | Whether to show a mask and block background clicks | `boolean` | `false` |
| icon-class | Built-in component-library icon name | `string` | `''` |
| opened | Callback after the toast is fully shown | `() => void` | - |
| closed | Callback after the toast is fully closed | `() => void` | - |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Toast Options

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| msg | Notification text | `string` | `''` |
| duration | Display duration in milliseconds. Values less than or equal to `0` stay visible | `number` | `2000` for `show/error/info/warning`, `1500` for `success`, `0` for `loading` |
| direction | Layout direction. Optional values are `horizontal` and `vertical` | `ToastDirection` | `horizontal` |
| iconName | Result icon. Optional values are `success`, `error`, `warning`, `loading`, and `info` | `ToastIconType` | Set by the invoked method |
| iconSize | Icon size | `string \| number` | Component default |
| loadingType | Loading shape. Optional values are `circular`, `spinner`, and `dots` | `ToastLoadingType` | `circular` |
| loadingColor | Loading indicator color | `string` | `#ffffff` |
| loadingSize | Loading indicator size | `string \| number` | Loading default |
| iconColor | Icon color | `string` | Theme `textWhite` |
| position | Position. Optional values are `top`, `middle-top`, `middle`, and `bottom` | `ToastPositionType` | `middle` |
| show | Internal visibility switch. Callers usually do not need to pass it | `boolean` | - |
| zIndex | Notification stacking level | `number` | `100` |
| cover | Whether to show a mask and block background clicks | `boolean` | `true` for `loading`, otherwise `false` |
| iconClass | Built-in component-library icon name | `string` | `''` |
| opened | Callback after the toast is fully shown | `() => void` | - |
| closed | Callback after the toast is fully closed | `() => void` | - |

## Toast Methods

| Method Name | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| show | Show a regular toast | `options: ToastOptions \| string` | `void` |
| success | Show a success toast | `options: ToastOptions \| string` | `void` |
| error | Show an error toast | `options: ToastOptions \| string` | `void` |
| warning | Show a warning toast | `options: ToastOptions \| string` | `void` |
| info | Show an informational toast | `options: ToastOptions \| string` | `void` |
| loading | Show a loading toast | `options: ToastOptions \| string` | `void` |
| close | Close the toast in the current channel | - | `void` |

Fields explicitly passed in Options override the same-name properties on the mount component. The Toast component itself does not provide public events or instance methods. Receive display feedback through the `opened` and `closed` callbacks in Options.
