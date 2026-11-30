---
demoUrl: /x/demo/index.html#/pages/picker-view/index
---

# PickerView

PickerView renders only the wheel picker area. It does not include a popup or a top action bar. Use Picker when a complete popup is required.

## Component Types

### Basic Usage

Single-column data can use an array of strings or an array of objects. `v-model` always stores the selected value for each column in an array.

```html
<wd-picker-view v-model="value" :columns="columns" />
```

```ts
const value = ref<string[]>(['Option 1'])
const columns = ['Option 1', 'Option 2', 'Option 3']
```

Object options support the following fields:

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| value | Option value | `string \| number` | - |
| label | Option label | `string \| number` | - |
| disabled | Whether disabled | `boolean` | `false` |
| children | Cascading child options | `PickerOption[]` | - |

## Component States

### Disabled Options

```html
<wd-picker-view v-model="value" :columns="columns" />
```

```ts
const columns = [
  { label: 'Option 1', value: 'Option 1' },
  { label: 'Option 2', value: 'Option 2', disabled: true },
  { label: 'Option 3', value: 'Option 3' }
]
```

## Component Variants

### Immediate Trigger

When `immediate-change` is set, `change` is emitted as soon as the finger is released. By default, it is emitted after the scrolling animation ends.

```html
<wd-picker-view
  v-model="value"
  :columns="columns"
  immediate-change
  @change="handleChange"
/>
```

```ts
function handleChange(payload: PickerViewChangePayload) {
  console.log(payload.selectedValues)
}
```

### Multiple Columns

```html
<wd-picker-view v-model="value" :columns="columns" />
```

```ts
const value = ref(['Sun Yat-sen University', 'Software Engineering'])
const columns = [
  ['Sun Yat-sen University', 'South China University of Technology'],
  ['Software Engineering', 'Communications Engineering', 'Law']
]
```

### Multi-level Cascade

```html
<wd-picker-view v-model="value" :columns="columns" cascade />
```

```ts
const value = ref(['440000', '440100', '440104'])
```

In cascading mode, the component automatically expands subsequent columns according to the current value.

## Special Usage

### Custom Field Names

```html
<wd-picker-view
  v-model="value"
  :columns="columns"
  value-key="id"
  label-key="text"
/>
```

```ts
const value = ref([1])
const columns = [
  { id: 1, text: 'Option 1' },
  { id: 2, text: 'Option 2' }
]
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | Current selected value for each column | `(string \| number)[]` | `[]` |
| columns | Primitive values, objects, multiple columns, or cascading tree data | `PickerColumns` | `[]` |
| item-height | Height of each item | `number` | `44` |
| visible-item-count | Number of visible items | `number` | `6` |
| value-key | Option value field name | `string` | `'value'` |
| label-key | Option label field name | `string` | `'label'` |
| immediate-change | Whether to emit `change` immediately when the finger is released | `boolean` | `false` |
| cascade | Whether cascading mode is enabled | `boolean` | `false` |
| children-key | Cascading child node field name | `string` | `'children'` |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Emitted when the selected values change | `(string \| number)[]` |
| change | Emitted when the wheel selection changes | `PickerViewChangePayload` |
| pickstart | Emitted when wheel scrolling starts | - |
| pickend | Emitted when wheel scrolling ends | - |

### change Event Payload

| Parameter | Description | Type |
| --- | --- | --- |
| selectedValues | Selected values for all columns | `(string \| number)[]` |
| selectedOptions | Copies of the selected options for all columns | `PickerOption[]` |
| selectedLabels | Labels of the selected options for all columns | `string[]` |
| selectedIndexes | Selected indexes for all columns | `number[]` |
| columnIndex | Index of the first changed column, or `-1` when nothing changed | `number` |

## Methods

| Method | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| getSelectedOptions | Get the selected options for all columns | - | `PickerOption[]` |
| getSelectedValues | Get the selected values for all columns | - | `PickerValue[]` |
| getColumnsData | Get a copy of all column data | - | `PickerOption[][]` |
| getColumnData | Get data for a specified column | `columnIndex: number` | `PickerOption[]` |
| getColumnIndex | Get the selected index for a specified column | `columnIndex: number` | `number` |
| getSelectedLabels | Get the selected labels for all columns | - | `string[]` |
| getSelectedIndex | Get the selected indexes for all columns | - | `number[]` |
| resetColumns | Reset column data and correct the current value | `columns: PickerColumns` | `void` |

An out-of-range column index returns empty data or `-1`. `resetColumns` preserves values that remain valid and otherwise falls back to the first available option.

## Slots

The component does not provide any slots.

## Platform Notes

The timing of `immediate-change` follows the native picker-view on each platform. When a stable confirmation sequence is required, prefer the confirm event of the complete Picker component.

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Root node style class |
