---
demoUrl: /x/demo/index.html#/pages/picker/index
---

# Picker

Picker combines a popup and PickerView. It does not include an outer trigger element and is usually opened from a Cell or form control.

## Basic Usage

Use `v-model` to store the selected values and `v-model:visible` to control popup visibility.

```html
<wd-cell
  title="Delivery method"
  :value="displayValue"
  placeholder="Please select"
  is-link
  @click="visible = true"
/>
<wd-picker
  v-model="value"
  v-model:visible="visible"
  :columns="columns"
  @confirm="handleConfirm"
/>
```

```ts
const visible = ref(false)
const value = ref<string[]>([])
const columns = ['Standard delivery', 'Next-day delivery', 'Merchant delivery']
const displayValue = ref('')

function handleConfirm({ selectedItems }: { selectedItems: Array<{ label?: string }> }) {
  displayValue.value = selectedItems.map((item) => item.label).join(', ')
}
```

## Multiple Columns

Pass a two-dimensional array to `columns`. `v-model` stores the selected value for each column in column order.

```html
<wd-picker
  v-model="value"
  v-model:visible="visible"
  :columns="columns"
  @confirm="handleConfirm"
/>
```

```ts
const columns = [
  [
    { label: 'Beijing', value: '110000' },
    { label: 'Guangdong', value: '440000' }
  ],
  [
    { label: 'Standard delivery', value: 'standard' },
    { label: 'Cold-chain delivery', value: 'cold' }
  ]
]
```

## Multi-level Cascade

Set `cascade` and pass tree data with `children` to `columns`.

```html
<wd-picker
  v-model="value"
  v-model:visible="visible"
  :columns="columns"
  cascade
  @confirm="handleCascadeConfirm"
/>
```

```ts
const value = ref(['110000', '110100', '110101'])
```

The `selectedItems` field in the confirm payload contains the complete selected path and can be used to format the display value on the page.

## Custom Popup Title

```html
<wd-picker
  v-model="value"
  v-model:visible="visible"
  :columns="columns"
  title="Select a delivery method"
/>
```

## Pre-confirmation Validation

`before-confirm` receives a snapshot of the confirmation value and returns `boolean` or `Promise<boolean>`. The popup remains open when the hook returns `false`, rejects the promise, or throws an error.

```html
<wd-picker
  v-model="value"
  v-model:visible="visible"
  :columns="columns"
  :before-confirm="beforeConfirm"
/>
```

```ts
const beforeConfirm = async (value: Array<string | number>) => {
  return value[0] !== 'out'
}
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | Current selected values, stored by column | `(string \| number)[]` | `[]` |
| visible / v-model:visible | Popup visibility | `boolean` | `false` |
| columns | Single-column, multiple-column, or cascading tree options | `PickerColumns` | `[]` |
| cascade | Whether cascading mode is enabled | `boolean` | `false` |
| title | Popup title | `string` | - |
| cancel-button-text | Cancel button text. Uses locale `picker.cancel` when empty | `string` | Current locale (`Cancel` in English) |
| confirm-button-text | Confirm button text. Uses locale `picker.done` when empty | `string` | Current locale (`Done` in English) |
| value-key | Option value field name | `string` | `'value'` |
| label-key | Option label field name | `string` | `'label'` |
| children-key | Cascading child node field name | `string` | `'children'` |
| item-height | Height of each item in `px` | `number` | `44` |
| visible-item-count | Number of visible items | `number` | `6` |
| before-confirm | Validation before confirmation | `PickerBeforeConfirm` | - |
| close-on-click-modal | Whether clicking the mask closes the popup | `boolean` | `true` |
| z-index | Popup z-index | `number` | `15` |
| safe-area-inset-bottom | Whether to preserve the bottom safe area | `boolean` | `true` |
| immediate-change | Passed to the underlying PickerView to control its `change` timing. Picker itself does not emit `change` | `boolean` | `false` |
| root-portal | Whether to move the popup to the page host | `boolean` | `false` |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |
| custom-view-class | PickerView external style class | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Emitted after confirmation to update the selected values | `(string \| number)[]` |
| update:visible | Emitted when popup visibility changes | `boolean` |
| confirm | Emitted after the confirm button is clicked | `{ value, selectedItems }` |
| cancel | Emitted when the cancel button is clicked or the mask closes the popup | - |
| open | Emitted when the popup opens | - |

## Methods

| Method | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| open | Open the picker and synchronize the current external value | - | `void` |
| close | Close the picker as if it were cancelled | - | `void` |

## Slots

The component does not provide any slots.

## Platform Notes

`immediate-change` is forwarded to the underlying PickerView and affects only its selection timing. Picker itself does not emit `change`; confirmation is reported through `update:modelValue` followed by `confirm`. The actual timing on each platform follows the behavior of the native uni-app x picker-view.

`root-portal` requires the page-level floating-layer host provided by X. When the host is not configured, keep the default value of `false` so the popup renders in the current page node.
