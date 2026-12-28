---
demoUrl: /x/demo/index.html#/pages/select-picker/index
---

# SelectPicker

Used to select one or more values from a one-dimensional option list. It is usually opened from a Cell or button.

## Component Types

### Multiple Selection

The default type is `type="checkbox"`, and `v-model` uses an array. The button opens the picker by setting `visible` in the parent. Confirming the selection updates `selected`.

Call `providePageScrollLock()` in the page's `setup` and use `locked` to control the page `scroll-view` direction. Opening the picker locks background scrolling. Closing it restores scrolling.

```vue
<template>
  <view style="display:flex;flex:1;flex-direction:column;">
    <scroll-view :direction="locked ? 'none' : 'vertical'" style="flex:1;height:0;">
      <wd-button text="Choose product categories" @click="visible = true" />
      <text>Selected values {{ selected.join(', ') }}</text>
    </scroll-view>
    <wd-select-picker v-model="selected" v-model:visible="visible" :columns="columns" />
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onHide, onShow, onUnload } from '@dcloudio/uni-app'
import { providePageScrollLock } from '@/uni_modules/wot-ui-x'

const { locked, setActive, dispose } = providePageScrollLock()
const selected = ref<string[]>(['101'])
const visible = ref(false)
const columns = [
  { value: '101', label: 'Menswear' },
  { value: '102', label: 'Luxury goods' },
  { value: '103', label: 'Womenswear' }
]

onHide(() => setActive(false))
onShow(() => setActive(true))
onUnload(dispose)
</script>
```

### Single Selection

A single-selection value can be a `string`, `number`, or `boolean`. This standalone page uses a string and displays the confirmed value directly.

```vue
<template>
  <view style="display:flex;flex:1;flex-direction:column;">
    <scroll-view :direction="locked ? 'none' : 'vertical'" style="flex:1;height:0;">
      <wd-button text="Choose one product category" @click="visible = true" />
      <text>Selected value {{ selected }}</text>
    </scroll-view>
    <wd-select-picker type="radio" v-model="selected" v-model:visible="visible" :columns="columns" />
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onHide, onShow, onUnload } from '@dcloudio/uni-app'
import { providePageScrollLock } from '@/uni_modules/wot-ui-x'

const { locked, setActive, dispose } = providePageScrollLock()
const selected = ref('101')
const visible = ref(false)
const columns = [
  { value: '101', label: 'Menswear' },
  { value: '102', label: 'Luxury goods' },
  { value: '103', label: 'Womenswear' }
]

onHide(() => setActive(false))
onShow(() => setActive(true))
onUnload(dispose)
</script>
```

### No Initial Value

You can omit `modelValue`, pass `undefined`, or bind an uninitialized `ref`. The default is `undefined`. Values of `0`, `false`, and an empty string remain distinct valid option values and are not selected automatically when no value is provided.

```html
<wd-select-picker type="radio" v-model:visible="visible" :columns="columns" />
```

When confirmed without a selection, a radio picker passes `undefined` to `before-confirm` and emits `value: undefined` with `selectedItems: { value: undefined, label: '' }`, using the configured `value-key` and `label-key`. An empty checkbox value becomes `[]`; the hook receives `[]`, and both `value` and `selectedItems` in the confirmation event are `[]`. Canceling does not update `v-model` or emit `confirm`. Reopening restores the external value.

## Component States

### Disabled Options

```ts
const columns = [
  { value: '101', label: 'Menswear', disabled: true },
  { value: '102', label: 'Luxury goods' }
]
```

### Loading

```html
<wd-select-picker loading v-model="selected" v-model:visible="visible" :columns="columns" />
```

Selection and confirmation are disabled while loading.

## Component Styles

### Setting Title

```html
<wd-select-picker
  v-model="selected"
  v-model:visible="visible"
  title="Select product categories"
  :columns="columns"
/>
```

When `title` is empty, the component uses locale `selectPicker.title` (`Select` in English).

### Local Search

`filterable` supports both single and multiple selection.

```html
<wd-select-picker filterable v-model="selected" v-model:visible="visible" :columns="columns" />
<wd-select-picker filterable type="radio" v-model="single" v-model:visible="visible" :columns="columns" />
```

## Special Styles

### Option Change Event

```html
<wd-select-picker
  v-model="selected"
  v-model:visible="visible"
  :columns="columns"
  @change="handleChange"
/>
```

`change` is emitted when the draft value inside the popup changes. `v-model` is updated and the popup closes only after confirmation.

### Pre-confirmation Validation

```ts
const beforeConfirm = (value: string | number | boolean | (string | number | boolean)[] | undefined) => {
  return value !== undefined && (!Array.isArray(value) || !value.includes('103'))
}
```

The hook receives one argument: the current value, which is `undefined` for an unselected radio picker and `[]` for an empty checkbox picker. This example rejects an unselected radio value and a checkbox selection containing `'103'`. The selection is not submitted when the hook returns `false`, rejects the promise, or throws an error, and the popup remains open.

### Single-selection Auto-complete

```html
<wd-select-picker
  type="radio"
  :show-confirm="false"
  v-model="selected"
  v-model:visible="visible"
  :columns="columns"
/>
```

When the confirm button is hidden, a single-selection result is submitted immediately.

### Custom Option Content

Use the `option-content` scoped slot to render icons, descriptions, or other extra details inside the option content area. The slot renders inside an independent `view` container rather than a `text` node so native uni-app x targets can safely combine icons and multi-line text, while the outer row, radio/checkbox control, and event contracts remain managed by the component.

```html
<wd-select-picker filterable v-model="selected" v-model:visible="visible" :columns="columns">
  <template #option-content="{ option, selected: isSelected, disabled }">
    <view style="display:flex;flex-direction:row;align-items:center;">
      <wd-icon
        :name="option.icon"
        size="18px"
        :color="disabled ? '#c8c9cc' : isSelected ? '#4D80F0' : '#666666'"
        style="margin-right:8px;"
      />
      <view style="display:flex;flex-direction:column;flex:1;min-width:0;">
        <text :style="`font-size:14px;color:${disabled ? '#c8c9cc' : isSelected ? '#4D80F0' : '#262626'};`">
          {{ option.label }}
        </text>
        <text style="margin-top:2px;font-size:12px;color:#8c8c8c;">{{ option.desc }}</text>
      </view>
    </view>
  </template>
</wd-select-picker>
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | Optional. An array for multiple selection, or a string, number, boolean, or unselected `undefined` for single selection | `SelectPickerValue` | `undefined` |
| visible / v-model:visible | Popup visibility | `boolean` | `false` |
| title | Popup title. Uses the current locale when empty | `string` | Current locale (`Select` in English) |
| checked-color | Radio or checkbox selected color | `string` | - |
| min | Minimum number of multiple selections | `number` | `0` |
| max | Maximum number of multiple selections. `0` means unlimited | `number` | `0` |
| loading | Whether to show the loading state | `boolean` | `false` |
| loading-color | Loading icon color | `string` | `'#4D80F0'` |
| close-on-click-modal | Whether clicking the mask closes the popup | `boolean` | `true` |
| columns | One-dimensional option array | `SelectPickerOption[]` | `[]` |
| type | Selection type. Optional values are `checkbox`, `radio` | `SelectPickerType` | `'checkbox'` |
| value-key | Option value field name | `string` | `'value'` |
| label-key | Option label field name | `string` | `'label'` |
| confirm-button-text | Confirm button text. Uses locale `selectPicker.confirm` when empty | `string` | Current locale (`Ok` in English) |
| before-confirm | Validation before confirmation. An unselected radio argument is `undefined` | `SelectPickerBeforeConfirm` | - |
| z-index | Popup z-index | `number` | `15` |
| safe-area-inset-bottom | Whether to preserve the bottom safe area | `boolean` | `true` |
| filterable | Whether local search is supported | `boolean` | `false` |
| filter-placeholder | Search input placeholder. Uses locale `selectPicker.filterPlaceholder` when empty | `string` | Current locale (`Search` in English) |
| scroll-into-view | Whether to scroll to the first invisible selected item when opened | `boolean` | `true` |
| virtual | Whether to use a fixed-row-height window | `boolean` | `false` |
| virtual-item-height | Height of each row including padding, in `px` | `number` | `48` |
| custom-content-class | External style class for the scrolling content area | `string` | `''` |
| show-confirm | Whether to show the confirm button for single selection | `boolean` | `true` |
| root-portal | Whether to move the popup to the page host | `boolean` | `false` |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Option Data Structure

`columns` accepts a one-dimensional option array. The option value field is specified by `value-key`, and the display label field is specified by `label-key`. Options with `disabled: true` cannot be selected. Additional business fields are returned unchanged with `selectedItems`.

| Field | Description | Type |
| --- | --- | --- |
| value | Option value. The field name can be changed through `value-key` | `string \| number \| boolean` |
| label | Option display label. The field name can be changed through `label-key` | `string` |
| disabled | Whether the current option is disabled | `boolean` |
| Other fields | Additional business data preserved with the selected item on confirmation | `any` |

## Events

When the parent changes `visible` directly, the picker only synchronizes its visibility and draft selection. The `open`, `cancel`, and `close` events are emitted when the component initiates the corresponding action.

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Emitted after confirmation to update the selected value | `SelectPickerValue` |
| update:visible | Emitted when the component requests a visibility change | `boolean` |
| change | Emitted when the selection inside the popup changes | `{ value }` |
| confirm | Emitted after confirmation. An unselected radio value is `undefined`; an empty checkbox value is `[]` | `{ value, selectedItems }` |
| cancel | Emitted when `close()` or a cancellation action such as clicking the mask closes the popup | - |
| open | Emitted when `open()` opens the popup | - |
| close | Emitted when the component closes the popup after confirmation or cancellation | - |

## Methods

| Method | Description | Parameters |
| --- | --- | --- |
| open | Open a new selection session from the current external value | - |
| close | Discard the draft and close the popup | - |

## Slots

| Slot Name | Description | Parameters |
| --- | --- | --- |
| option-content | Customizes the option content area (without replacing the outer row or radio/checkbox control). Keeps the default text and search highlighting when omitted | `{ option, index, selected, disabled }` |

- `option`: The original option object from `columns` (not replaced by highlight token arrays while searching). In UTS / uni-app x, ensure custom fields follow a consistent shape or access them safely.
- `index`: Real index within the currently filtered list (remains the global filtered index when `virtual` is enabled).
- `selected`: Whether the option is selected in the current draft.
- `disabled`: Whether the option is disabled, matching the internal controls' precedence: form `disabled` > explicit `option.disabled` (following the legacy `wd-checkbox` contract, explicit `false` skips `min`/`max` auto-disabling, while `max` still blocks adding beyond the limit) > checkbox `min`/`max` auto-disabling.
- Always render text inside `<text>` with explicit color and font size. Keep `:virtual="false"` for multi-line descriptions or variable-height content.

## Platform Notes

`virtual` is suitable for large one-dimensional lists with fixed row heights. When `option-content` is used with `:virtual="true"`, each row remains strictly clamped to `virtual-item-height` with overflow clipped (arbitrary variable heights are not supported); keep `:virtual="false"` for multi-line content or raise `virtual-item-height` to match the rendered row height. When `root-portal` is enabled, the page must provide the X page-level floating-layer host.
