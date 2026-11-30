---
demoUrl: /x/demo/index.html#/pages/count-down/index
---

# CountDown

CountDown displays a countdown in real time and supports custom formats, millisecond updates, and instance methods.

## Component Types

### Basic Usage

`time` is the total countdown duration in milliseconds.

```html
<wd-count-down :time="time" />
```

```ts
const time = ref(30 * 60 * 60 * 1000)
```

## Component Variants

### Custom Format

```html
<wd-count-down :time="time" format="DD days HH hours mm minutes ss seconds" />
```

### Millisecond-level Rendering

```html
<wd-count-down :time="time" :millisecond="true" format="HH:mm:ss:SS" />
```

`millisecond` is fixed when the timer is created. Recreate the component to change this mode while it is running.

When millisecond mode is disabled, `change` is emitted only when the countdown crosses a second boundary or finishes. When millisecond mode is enabled, updates use the actual remaining milliseconds.

## Component Styles

### Default Slot

The default slot receives `current` for custom countdown rendering.

```html
<wd-count-down :time="time">
  <template #default="{ current }">
    <text>{{ current.hours }}</text>
    <text>:</text>
    <text>{{ current.minutes }}</text>
    <text>:</text>
    <text>{{ current.seconds }}</text>
  </template>
</wd-count-down>
```

## Special Styles

### Manual Control

When `:auto-start="false"` is set, instance methods can start, pause, and reset the countdown.

```html
<wd-count-down
  ref="countDownRef"
  :time="3000"
  :millisecond="true"
  :auto-start="false"
  format="ss:SSS"
  @finish="onFinish"
/>
```

```ts
const countDownRef = ref<CountDownInstance | null>(null)

countDownRef.value?.start()
countDownRef.value?.pause()
countDownRef.value?.reset()
```

`reset()` resets the countdown to the latest `time` value. When `auto-start` is `true`, the countdown starts automatically after resetting.

## Attributes

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| time | Countdown duration in milliseconds. Required. | `number` | - |
| millisecond | Whether to enable millisecond-level updates | `boolean` | `false` |
| format | Format string | `string` | `HH:mm:ss` |
| auto-start | Whether to start automatically. This value also controls whether resetting starts the countdown. | `boolean` | `true` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| change | Emitted when the countdown changes | `current: CountdownCurrent` |
| finish | Emitted when the countdown finishes | - |

## Methods

| Method Name | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| start | Start or resume the countdown | - | `void` |
| pause | Pause the countdown and retain the remaining time | - | `void` |
| reset | Reset to the latest `time` value and use `auto-start` to decide whether to continue | - | `void` |

## Slots

| Name | Description | Parameters |
| --- | --- | --- |
| default | Custom countdown content | `{ current: CountdownCurrent }` |

## Format Tokens

| Token | Description |
| --- | --- |
| DD | Days |
| HH | Hours |
| mm | Minutes |
| ss | Seconds |
| S | Milliseconds, 1 digit |
| SS | Milliseconds, 2 digits |
| SSS | Milliseconds, 3 digits |

When a higher-order token is omitted from the format, that unit accumulates into the next lower unit. For example, when `DD` is not used, days accumulate into hours.

## CountdownCurrent

| Property | Description | Type |
| --- | --- | --- |
| total | Total remaining milliseconds | `number` |
| days | Days | `number` |
| hours | Hours | `number` |
| minutes | Minutes | `number` |
| seconds | Seconds | `number` |
| milliseconds | Milliseconds | `number` |

When `time` is not finite, is `0`, or is negative, it is treated as `0`.
