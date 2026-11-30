---
demoUrl: /x/demo/index.html#/pages/datetime-picker-view/index
---

# DatetimePickerView

A foundational view component for building date-time wheel options.

## Component Type

### Basic Usage

`v-model` is bound to the selected value. The default type is `datetime`, and the value is a timestamp. The `change` event returns the corrected value and the current raw column data.

```html
<wd-datetime-picker-view v-model="value" @change="handleChange" />
```

```ts
const value = ref<number>(Date.now())

function handleChange({ value }: { value: string | number }) {
  console.log(value)
}
```

## Component Variants

### Date Types

Supports `datetime`, `date`, `year-month`, `year`, and `time`.

```html
<wd-datetime-picker-view v-model="datetimeValue" />
<wd-datetime-picker-view v-model="dateValue" type="date" />
<wd-datetime-picker-view v-model="yearMonthValue" type="year-month" />
<wd-datetime-picker-view v-model="yearValue" type="year" />
<wd-datetime-picker-view v-model="timeValue" type="time" />
```

Date types use timestamps, while the `time` type uses an `HH:mm` string.

### Enable Seconds Selection

`use-second` adds a seconds column only for the `datetime` and `time` types.

```html
<wd-datetime-picker-view v-model="datetimeValue" use-second />
<wd-datetime-picker-view v-model="timeValue" type="time" use-second />
```

```ts
const timeValue = ref('11:12:13')
```

## Component Style

### Custom Internal Format

Use `formatter` to set option labels by column type. Numeric labels are already zero-padded.

```html
<wd-datetime-picker-view v-model="value" :formatter="formatter" />
```

```ts
const formatter = (type: string, value: string | number) => {
  const units = {
    year: 'Y',
    month: 'M',
    date: 'D',
    hour: 'H',
    minute: 'm',
    second: 's'
  }
  return `${value}${units[type]}`
}
```

### Filter Options

Use `filter` to filter candidate values by column.

```html
<wd-datetime-picker-view v-model="value" :filter="filter" />
```

```ts
const filter = ({ type, values }: { type: string; values: number[] }) => {
  if (type === 'minute') return values.filter((value) => value % 5 === 0)
  return values
}
```

## Special Style

### Rewrite All Column Options

`column-formatter` runs after `filter` and `formatter`. It can modify the entire two-dimensional option set. Every item always retains `value` and `label`. When custom `value-key` and `label-key` names are used, matching fields are generated as well.

```html
<wd-datetime-picker-view v-model="value" :column-formatter="columnFormatter" />
```

```ts
const columnFormatter = (columns) =>
  columns.map((column) =>
    column.map((option, index) => ({
      ...option,
      disabled: index === 0
    }))
  )
```

### Range Boundary Coordination

`boundary-min-date` and `boundary-max-date` are intersected with `min-date` and `max-date`. They can be used to constrain two views to each other's selectable ranges.

```html
<wd-datetime-picker-view v-model="startValue" :boundary-max-date="endValue" />
<wd-datetime-picker-view v-model="endValue" :boundary-min-date="startValue" />
```

`immediate-change` is forwarded to the underlying `picker-view`. The official uni-app x `picker-view` documentation does not list this property, so verify its behavior on each target platform before use.

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | Selected value. The `time` type uses a string and other types use a timestamp | `string \| number` | Required |
| type | Picker type | `date \| year-month \| time \| datetime \| year` | `datetime` |
| item-height | Height of each item | `number` | `44` |
| visible-item-count | Number of visible items | `number` | `6` |
| value-key | Option value field name | `string` | `value` |
| label-key | Option label field name | `string` | `label` |
| formatter | Custom option labels | `DatetimePickerViewFormatter` | - |
| filter | Filter candidate values by column | `DatetimePickerViewFilter` | - |
| column-formatter | Rewrite all two-dimensional options | `DatetimePickerViewColumnFormatter` | - |
| min-date | Minimum date timestamp | `number` | January 1 ten years ago |
| max-date | Maximum date timestamp | `number` | December 31 ten years from now |
| min-hour | Minimum hour for the `time` type | `number` | `0` |
| max-hour | Maximum hour for the `time` type | `number` | `23` |
| min-minute | Minimum minute for the `time` type | `number` | `0` |
| max-minute | Maximum minute for the `time` type | `number` | `59` |
| use-second | Whether to show a seconds column | `boolean` | `false` |
| min-second | Minimum second | `number` | `0` |
| max-second | Maximum second | `number` | `59` |
| immediate-change | Whether to emit a change immediately when the finger is released | `boolean` | `false` |
| boundary-min-date | Lower boundary of the selectable range, intersected with `min-date` | `number` | - |
| boundary-max-date | Upper boundary of the selectable range, intersected with `max-date` | `number` | - |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| change | Emitted when the selected value changes | `{ value, columns }` |
| pickstart | Emitted when scrolling starts | - |
| pickend | Emitted when scrolling ends | - |
| update:modelValue | Writes the corrected selected value back | `string \| number` |

## Methods

| Method | Description | Parameters |
| --- | --- | --- |
| getSelectedOptions | Get the currently selected option object, or `undefined` when not ready | - |
| correctValue | Correct and return a valid value using the current properties | `value: string \| number` |
| getOriginColumns | Get raw column data after filtering and before formatting | - |

## Types

### DatetimePickerViewColumn

| Key | Description | Type |
| --- | --- | --- |
| type | Column type | `year \| month \| date \| hour \| minute \| second` |
| values | Candidate values for the current column | `number[]` |

### DatetimePickerViewOption

| Key | Description | Type |
| --- | --- | --- |
| value | Option value | `number` |
| label | Option label | `string` |
| disabled | Whether disabled | `boolean` |
