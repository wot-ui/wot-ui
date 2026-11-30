---
demoUrl: /x/demo/index.html#/pages/datetime-picker/index
---

# DatetimePicker

A wrapper around `DatetimePickerView` with built-in date-time column construction, range editing, and popup interaction.

## Component Type

### Basic Usage

Bind the current value through `v-model` and control the popup through `v-model:visible`. When Done is clicked, `confirm` returns the final value.

```html
<wd-datetime-picker v-model="value" v-model:visible="visible" @confirm="handleConfirm" />
```

```ts
const value = ref<number>(Date.now())
const visible = ref(false)

function handleConfirm({ value }) {
  console.log(value)
}
```

### Limit Selectable Time Range

Use `min-date` and `max-date` to constrain the selectable date and time.

```html
<wd-datetime-picker
  v-model="value"
  v-model:visible="visible"
  :min-date="minDate"
  :max-date="maxDate"
/>
```

## Component State

### Pre-confirm Validation

`before-confirm` runs when Done is clicked and can return `boolean` or `Promise<boolean>`. The popup remains open when the result is not `true`, including a synchronous throw or rejected Promise.

```html
<wd-datetime-picker v-model="value" v-model:visible="visible" :before-confirm="beforeConfirm" />
```

```ts
const beforeConfirm = (value) =>
  new Promise<boolean>((resolve) => {
    setTimeout(() => resolve(typeof value !== 'number' || value <= Date.now()), 300)
  })
```

## Component Variant

### Type Switch

Supports `datetime`, `date`, `year-month`, `year`, and `time`. Date types use timestamps, while the `time` type uses an `HH:mm` string.

```html
<wd-datetime-picker v-model="datetimeValue" />
<wd-datetime-picker v-model="dateValue" type="date" />
<wd-datetime-picker v-model="yearMonthValue" type="year-month" />
<wd-datetime-picker v-model="yearValue" type="year" />
<wd-datetime-picker v-model="timeValue" type="time" />
```

### Enable Second Selection

`use-second` adds a seconds column only for the `datetime` and `time` types.

```html
<wd-datetime-picker v-model="datetimeValue" use-second />
<wd-datetime-picker v-model="timeValue" type="time" use-second />
```

```ts
const timeValue = ref('09:20:30')
```

### Range Selection

When `modelValue` is an array, `[start, end]` range mode is enabled. The start and end panels are coordinated through their scrolling columns so neither side crosses the other boundary.

```html
<wd-datetime-picker v-model="rangeValue" v-model:visible="visible" use-second />
```

```ts
const rangeValue = ref(['', Date.now()])
```

## Component Style

### Custom Column Item Format

Use `formatter` to set wheel option labels.

```html
<wd-datetime-picker v-model="value" :formatter="formatter" />
```

```ts
const formatter = (type, value) => {
  const units = { year: 'Y', month: 'M', date: 'D', hour: 'H', minute: 'm', second: 's' }
  return `${value}${units[type] || ''}`
}
```

### Filter Column Options

Use `filter` to filter candidate values in each column.

```html
<wd-datetime-picker v-model="value" :filter="filter" />
```

```ts
const filter = ({ type, values }) => {
  if (type === 'minute') return values.filter((value) => value % 5 === 0)
  return values
}
```

### Custom Range Tab Text

In range mode, pass `display-format-tab-label` to format labels from the selected option arrays for the start and end sides.

```html
<wd-datetime-picker
  v-model="rangeValue"
  :display-format-tab-label="displayFormatTabLabel"
/>
```

```ts
const displayFormatTabLabel = (items) =>
  `${items[2].label}/${items[1].label}/${items[0].label}`
```

## Special Style

### Page Host and Style Entry Points

`root-portal` moves the popup to the page root configured as shown in [RootPortal](./root-portal). `custom-class` and `custom-style` apply to the component root. `custom-view-class` applies to the internal `DatetimePickerView`.

```html
<wd-datetime-picker
  v-model="value"
  v-model:visible="visible"
  root-portal
  custom-view-class="date-picker-view"
/>
```

`immediate-change` continues to be forwarded to the underlying `picker-view`. The official uni-app x `picker-view` documentation does not list this property, so verify its behavior on each target platform before use.

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | A string or timestamp for a single value, or a two-item array for a range | `string \| number \| Array<string \| number>` | Required |
| visible / v-model:visible | Whether to show the popup | `boolean` | `false` |
| type | Picker type | `date \| year-month \| time \| datetime \| year` | `datetime` |
| title | Popup title | `string` | - |
| cancel-button-text | Cancel button text. Uses locale `datetimePicker.cancel` when empty | `string` | Current locale (`Cancel` in English) |
| confirm-button-text | Confirm button text. Uses locale `datetimePicker.confirm` when empty | `string` | Current locale (`OK` in English) |
| close-on-click-modal | Whether clicking the mask closes the popup | `boolean` | `true` |
| safe-area-inset-bottom | Whether to preserve the bottom safe area | `boolean` | `true` |
| item-height | Height of each item | `number` | `44` |
| visible-item-count | Number of visible items | `number` | `6` |
| value-key | Option value field name | `string` | `value` |
| label-key | Option label field name | `string` | `label` |
| min-date | Minimum date timestamp | `number` | January 1 ten years ago |
| max-date | Maximum date timestamp | `number` | December 31 ten years from now at 23:59:59 |
| min-hour | Minimum hour for the `time` type | `number` | `0` |
| max-hour | Maximum hour for the `time` type | `number` | `23` |
| min-minute | Minimum minute for the `time` type | `number` | `0` |
| max-minute | Maximum minute for the `time` type | `number` | `59` |
| use-second | Whether to show a seconds column | `boolean` | `false` |
| min-second | Minimum second | `number` | `0` |
| max-second | Maximum second | `number` | `59` |
| formatter | Custom wheel option labels | `DatetimePickerViewFormatter` | - |
| filter | Filter candidate values by column | `DatetimePickerViewFilter` | - |
| before-confirm | Validation before confirmation | `DatetimePickerBeforeConfirm` | - |
| display-format-tab-label | Range tab label formatter | `DatetimePickerDisplayFormatTabLabel` | - |
| z-index | Popup z-index | `number` | `15` |
| immediate-change | Whether to emit a change immediately when the finger is released | `boolean` | `false` |
| root-portal | Whether to move the popup to the page host | `boolean` | `false` |
| custom-view-class | External style class for the internal DatetimePickerView | `string` | `''` |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| open | Emitted when the popup opens | - |
| cancel | Emitted when Cancel, the close button, or the mask is clicked | - |
| confirm | Emitted when Done is clicked and the value is submitted | `{ value }` |
| change | Emitted when the current working value changes | `{ value }` |
| toggle | Emitted when range mode switches between the start and end sides | Current side value |
| update:modelValue | Writes the final value back after confirmation | `DatetimePickerValue` |
| update:visible | Writes the popup visibility state back | `boolean` |

## Methods

| Method | Description | Parameters |
| --- | --- | --- |
| open | Open the popup | - |
| close | Close the popup as if Cancel were clicked | - |

## Types

### DatetimePickerBeforeConfirm

```ts
type DatetimePickerBeforeConfirm = (
  value: string | number | Array<string | number>
) => boolean | Promise<boolean>
```

### DatetimePickerValuePayload

```ts
interface DatetimePickerValuePayload {
  value: string | number | Array<string | number>
}
```
