---
demoUrl: /x/demo/index.html#/pages/count-to/index
---

# CountTo

CountTo animates a number from a start value to an end value and supports themes, prefixes, suffixes, decimal precision, separators, and manual control.

## Component Types

### Basic Usage

Use `start-val`, `end-val`, and `duration` to control the number animation.

```html
<wd-count-to :start-val="0" :end-val="2024" suffix="year" />
<wd-count-to prefix="$" :end-val="186.321" :decimals="2" suffix="%" />
```

## Component Styles

### Set Theme

Valid `type` values are `default`, `primary`, `success`, `warning`, and `error`.

```html
<wd-count-to type="primary" prefix="$" :end-val="888888" suffix="%" />
<wd-count-to type="success" prefix="$" :end-val="888888" suffix="%" />
<wd-count-to type="warning" prefix="$" :end-val="888888" suffix="%" />
<wd-count-to type="error" prefix="$" :end-val="888888" suffix="%" />
```

`color` takes precedence over `type`.

## Special Styles

### Manual Control

When `:auto-start="false"` is set, instance methods can control the animation.

```html
<wd-count-to
  ref="countToRef"
  :auto-start="false"
  :start-val="1000"
  :end-val="9999.32"
/>
```

```ts
const countToRef = ref<CountToInstance | null>(null)

countToRef.value?.start()
countToRef.value?.pause()
countToRef.value?.reset()
```

When `duration` is less than or equal to `0`, the end value is displayed immediately. When `:use-easing="false"` is set, the number changes linearly.

### Number Format

Use `decimals` to control decimal places, `decimal` to set the decimal separator, and `separator` to set the thousands separator.

```html
<wd-count-to
  prefix="$"
  :start-val="1000"
  :end-val="9999.32"
  :decimals="3"
  decimal="."
  separator=","
  suffix="%"
/>
```

`separator=""` disables the thousands separator. At runtime, `decimals` is clamped to an integer between `0` and `100`.

## Attributes

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| color | Text color. Takes precedence over `type`. | `string` | `''` |
| type | Theme type. Valid values are `default`, `primary`, `success`, `warning`, and `error`. | `CountToType` | `default` |
| start-val | Start value. Non-finite values are treated as `0`. | `number` | `0` |
| end-val | End value. Non-finite values are treated as `0`. | `number` | `2024` |
| duration | Animation duration in milliseconds. When less than or equal to `0`, the end value is displayed immediately. | `number` | `3000` |
| auto-start | Whether to start automatically. This value also controls whether resetting starts the animation. | `boolean` | `true` |
| decimals | Number of decimal places. At runtime, the value is clamped to an integer between `0` and `100`. | `number` | `0` |
| decimal | Decimal separator | `string` | `.` |
| separator | Thousands separator. An empty string disables separation. | `string` | `,` |
| prefix | Prefix text | `string` | `''` |
| suffix | Suffix text | `string` | `''` |
| use-easing | Whether to use an easing animation | `boolean` | `true` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| mounted | Emitted after the component is mounted | - |
| finish | Emitted when the number animation finishes | - |

## Methods

| Method Name | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| start | Start or resume the number animation | - | `void` |
| pause | Pause the animation and retain the current progress | - | `void` |
| reset | Reset using the latest `duration` and use `auto-start` to decide whether to continue | - | `void` |

## Slots

| Name | Description | Parameters |
| --- | --- | --- |
| prefix | Custom prefix content that replaces the `prefix` property | - |
| default | Custom main number content | - |
| suffix | Custom suffix content that replaces the `suffix` property | - |
