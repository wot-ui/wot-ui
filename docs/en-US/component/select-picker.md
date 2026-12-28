# SelectPicker

Used for single or multiple selection from a set of options, usually combined with external cells or buttons to control popup display.

## Component Types

### Basic Usage

The default `type` is `checkbox`, and the value type of `v-model` is an array. Usually combined with `v-model:visible` to control popup visibility.

```html
<wd-cell title="Select Address" :value="getDisplayValue(value)" is-link @click="show = true" />
<wd-select-picker v-model="value" v-model:visible="show" :columns="columns" @confirm="handleConfirm" />
```

```ts
const columns = ref([
  { value: '101', label: 'Men\'s Clothing' },
  { value: '102', label: 'Luxury' },
  { value: '103', label: 'Women\'s Clothing' }
])

const value = ref<string[]>(['101'])
const show = ref(false)

function handleConfirm({ value }: { value: string[] }) {
  console.log(value)
}
```

### Type Switching

Set `type="radio"` to enable single selection mode. In this case, the value type of `v-model` is `string`, `number`, or `boolean`.

```html
<wd-select-picker type="radio" v-model="value" v-model:visible="show" :columns="columns" />
```

### No Initial Value

You can omit `modelValue`, pass `undefined`, or bind an uninitialized `ref`. Its default is `undefined`; options with values of `false`, `0`, or an empty string are not selected automatically.

```html
<wd-select-picker type="radio" v-model:visible="show" :columns="columns" />
```

When confirmed without a selection, `radio` passes `undefined` to `before-confirm` and emits `value: undefined` with `selectedItems: { value: undefined, label: '' }` (using the configured `value-key` and `label-key`). For `checkbox`, an empty value becomes `[]`; the hook receives `[]`, and both `value` and `selectedItems` in the confirmation event are empty arrays. Canceling does not update `v-model` or emit `confirm`. Reopening restores the external value.

## Component States

### Disabled Options

Option data supports the `disabled` field to disable a specific item.

```html
<wd-select-picker v-model="value" v-model:visible="show" :columns="columns" />
```

```ts
const columns = ref([
  { value: '101', label: 'Men\'s Clothing', disabled: true },
  { value: '102', label: 'Luxury' },
  { value: '103', label: 'Women\'s Clothing' }
])
```

### Loading

Set `loading` to display a loading state in the content area.

```html
<wd-select-picker loading v-model="value" v-model:visible="show" :columns="columns" />
```

## Component Styles

### Setting Title

Customize the popup title through `title`.

```html
<wd-select-picker v-model="value" v-model:visible="show" title="Multiple Selection" :columns="columns" />
```

### Searchable

Set `filterable` to enable local search; both single and multiple selection modes are supported.

```html
<wd-select-picker filterable v-model="value" v-model:visible="show" :columns="columns" />
<wd-select-picker filterable type="radio" v-model="singleValue" v-model:visible="show" :columns="columns" />
```

## Special Styles

### Option Change Event

When options inside the selector change, the `change` event is triggered.

```html
<wd-select-picker v-model="value" v-model:visible="show" :columns="columns" @change="handleChange" />
```

```ts
function handleChange({ value }: { value: string[] }) {
  console.log(value)
}
```

### Pre-confirmation Validation

Set `before-confirm` to perform synchronous or asynchronous validation before confirmation. The function receives one argument: the current value, which is `undefined` for an unselected radio picker or an empty array for an unselected checkbox picker. Returning `false` or `Promise<false>` prevents submission and keeps the popup open.

```html
<wd-select-picker v-model="value" v-model:visible="show" :columns="columns" :before-confirm="beforeConfirm" />
```

```ts
const beforeConfirm = (value: string | number | boolean | (string | number | boolean)[] | undefined) => {
  if (value === undefined) return false
  return new Promise<boolean>((resolve) => {
    if (Array.isArray(value) && value.length > 0) {
      resolve(false)
    } else {
      resolve(true)
    }
  })
}
```

### Auto-complete

In `radio` mode, you can hide the confirm button with `:show-confirm="false"` to automatically complete after selection.

```html
<wd-select-picker type="radio" :show-confirm="false" v-model="value" v-model:visible="show" :columns="columns" />
```

### Custom Option Content

Use the `option-content` scoped slot to render icons, descriptions, or other extra details inside the option content area. The radio/checkbox control, row click handling, disabled state, search filtering, and confirm/cancel events remain managed by the component. When omitted, the default label and search highlighting are preserved.

```html
<wd-select-picker filterable v-model="value" v-model:visible="show" :columns="columns">
  <template #option-content="{ option, selected, disabled }">
    <view style="display:flex;align-items:center;gap:8px;">
      <wd-icon :name="option.icon" size="18px" :color="disabled ? '#c8c9cc' : selected ? '#4D80F0' : '#666666'" />
      <view style="display:flex;flex-direction:column;">
        <text>{{ option.label }}</text>
        <text style="font-size:12px;color:#8c8c8c;">{{ option.desc }}</text>
      </view>
    </view>
  </template>
</wd-select-picker>
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model | Optional. An array for `checkbox`, or a scalar for `radio`; an unselected radio value is `undefined` | `string \| number \| boolean \| (string \| number \| boolean)[] \| undefined` | `undefined` |
| visible / v-model:visible | Controls popup display state | `boolean` | `false` |
| title | Popup title | `string` | `'Selector'` |
| checked-color | Radio or checkbox selected color | `string` | - |
| min | Minimum number of selections, only effective for `checkbox` | `number` | `0` |
| max | Maximum number of selections, `0` means unlimited, only effective for `checkbox` | `number` | `0` |
| select-size | Selector internal option size | `string` | - |
| loading | Whether to show loading state | `boolean` | `false` |
| loading-color | Loading icon color | `string` | `'#4D80F0'` |
| close-on-click-modal | Whether to close when clicking the mask | `boolean` | `true` |
| columns | Selector data, one-dimensional array | `Record<string, any>[]` | `[]` |
| type | Selector type, optional values are `checkbox`, `radio` | `string` | `'checkbox'` |
| value-key | The key for the value field in option objects | `string` | `'value'` |
| label-key | The key for the display text field in option objects | `string` | `'label'` |
| confirm-button-text | Confirm button text | `string` | `'Confirm'` |
| before-confirm | Receives the current value (`undefined` for an unselected radio picker) and returns `boolean` or `Promise<boolean>` | `function` | - |
| z-index | Popup z-index | `number` | `15` |
| safe-area-inset-bottom | Whether to adapt to bottom safe area | `boolean` | `true` |
| filterable | Whether to support local search | `boolean` | `false` |
| filter-placeholder | Search box placeholder | `string` | `'Search'` |
| scroll-into-view | Whether to scroll to selected item when reopened | `boolean` | `true` |
| custom-content-class | Custom popup content area class name | `string` | `''` |
| show-confirm | Whether to show confirm button, only effective in `radio` mode | `boolean` | `true` |
| root-portal | Whether to detach from page structure, used to solve fixed positioning issues | `boolean` | `false` |
| custom-class | Root node custom class name | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Option Data Structure

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| value | Option value | `string \| number \| boolean` | - |
| label | Option text | `string` | - |
| disabled | Whether to disable this option | `boolean` | `false` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| change | Triggered when options inside the selector change | `{ value }` |
| cancel | Triggered when clicking close button or mask to close | - |
| confirm | Emitted after confirmation. An unselected radio value is `undefined`; an empty checkbox value is `[]` | `{ value, selectedItems }` |
| open | Triggered when popup opens | - |
| close | Triggered when popup closes | - |

## Slots

| Slot Name | Description | Parameters |
| --- | --- | --- |
| option-content | Customizes the option content area (without replacing the outer row or radio/checkbox control). Keeps the default text and search highlighting when omitted | `{ option, index, selected, disabled }` |

- `option`: The original option object from `columns` (never mutated into highlight token arrays while searching).
- `index`: Index within the currently displayed list.
- `selected`: Whether the option is selected in the current draft.
- `disabled`: Whether the option is disabled, matching the internal controls' precedence: form `disabled` > explicit `option.disabled` (following the legacy `wd-checkbox` contract, explicit `false` skips `min`/`max` auto-disabling, while `max` still blocks adding beyond the limit) > checkbox `min`/`max` auto-disabling.

## Methods

| Method Name | Description | Type |
| --- | --- | --- |
| open | Open popup | `() => void` |
| close | Close popup | `() => void` |
