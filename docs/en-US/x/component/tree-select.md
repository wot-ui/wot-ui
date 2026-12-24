---
demoUrl: /x/demo/index.html#/pages/tree-select/index
---

# TreeSelect

A two-column hierarchical selector for mobile department, organization, and category selection. It uses two independent `<scroll-view direction="vertical">` panes for left categories and right selectable options, can be embedded directly in pages or `wd-popup`, and shares the same business API as the classic edition.

## Phase 1 Selection Rules & Platform Notes

- **Two-column layout**: Top-level entries in `options` render as left-side categories; the active category's `children` render as right-side selectable options.
- **Strict key equality**: Keys are compared with strict equality (`===`). Both `0` and `''` (empty string) are valid keys, and `0` is distinct from `'0'`. `null`, `undefined`, and `NaN` are ignored as invalid keys.
- **Controlled selection & active category**: `v-model` is strictly controlled. `v-model:active-category` is strictly controlled when provided (`!== undefined`); when omitted, it is managed internally by keeping the user's manually selected category as long as it still exists in `options`, then falling back to the category of the first selected value, then the first enabled category, and finally the first category if all categories are disabled.
- **Single & cross-category multi-select**: Single-select keeps an already selected option selected on repeat clicks. Multi-select preserves selections across categories; when `max > 0`, exceeding the limit blocks addition and emits `limit`.
- **Vapor & Theme compliance**: Follows uni-app x Vapor flat BEM styling and explicit `<text>` rendering with no nested `var()`. Colors, borders, and typography dynamically resolve from existing global semantic theme tokens (`filled-oppo`, `filled-bottom`, `primary-6`, `text-main`, `text-disabled`, `text-auxiliary`, `border-light`, `danger-main`, etc.) so light/dark mode and `wd-config-provider` overrides take effect automatically.
- **Deferred to future iterations**: Parent-child cascade selection, indeterminate (half-checked) state, 3+ level deep paths, async lazy loading, and built-in search/filtering.

## Component Types

### Basic Single Select

Bind the selected option key via `v-model` and pass two-level tree data to `options`.

```html
<wd-tree-select v-model="selected" :options="options" :height="240" @change="handleChange" />
```

```ts
import { ref } from 'vue'
import type { TreeSelectChangePayload, TreeSelectKey, TreeSelectOption } from '@/uni_modules/wot-ui-x'

const selected = ref<TreeSelectKey>('fe')

const options: TreeSelectOption[] = [
  {
    value: 'rd',
    label: 'Engineering',
    children: [
      { value: 'fe', label: 'Frontend' },
      { value: 'be', label: 'Backend' },
      { value: 'qa', label: 'QA' }
    ]
  },
  {
    value: 'design',
    label: 'Design',
    children: [
      { value: 'pm', label: 'Product' },
      { value: 'ux', label: 'UX' }
    ]
  }
]

function handleChange(payload: TreeSelectChangePayload) {
  console.log(payload.value, payload.option, payload.category)
}
```

### Multiple Selection & Limit

Enable `multiple` to bind an array of keys across categories, use `max` to limit total selections, and enable `show-selected-count` to display automatic per-category count badges.

```html
<wd-tree-select
  v-model="selectedList"
  :options="options"
  multiple
  :max="3"
  show-selected-count
  :height="240"
  @limit="handleLimit"
/>
```

```ts
import { ref } from 'vue'
import type { TreeSelectKey, TreeSelectLimitPayload } from '@/uni_modules/wot-ui-x'

const selectedList = ref<TreeSelectKey[]>(['fe', 'ux'])

function handleLimit(payload: TreeSelectLimitPayload) {
  console.log(`Up to ${payload.max} items allowed`)
}
```

### Custom Field Keys

Customize field names via `node-key`, `label-key`, `children-key`, and `disabled-key`.

```html
<wd-tree-select
  v-model="selectedId"
  :options="orgList"
  node-key="id"
  label-key="name"
  children-key="teams"
  disabled-key="locked"
/>
```

```ts
const selectedId = ref<string | number>(0)
const orgList = [
  {
    id: 0,
    name: 'East Region',
    teams: [
      { id: 0, name: 'Shanghai HQ' },
      { id: 'hz', name: 'Hangzhou R&D' },
      { id: 'nj', name: 'Nanjing Delivery', locked: true }
    ]
  }
]
```

## Component States

### Controlled Active Category

Bind `v-model:active-category` to control the active left-side category externally.

```html
<wd-tree-select
  v-model="selected"
  v-model:active-category="activeCategory"
  :options="options"
/>
```

### Disabled & Empty States

Supports component-level `disabled`, category-level `disabled`, and option-level `disabled`. When `options` or the active category's `children` is empty, an empty placeholder is shown and can be customized via `empty-text` or the `#empty` slot.

```html
<wd-tree-select
  v-model="selected"
  :options="stateOptions"
  empty-text="No options available"
/>
```

## Special Styles

### Custom Option & Category Slots

Use `#option` to customize right-side option rows and `#category` to customize left-side category rows. Wrap text inside custom slots with `<text>` for native rendering compatibility.

```html
<wd-tree-select v-model="selected" :options="slotOptions">
  <template #option="{ option, selected }">
    <view class="custom-option">
      <text>{{ option.label }}</text>
      <text v-if="selected">Selected</text>
    </view>
  </template>
</wd-tree-select>
```

### Embedding Inside a Popup

Embed directly inside `wd-popup` as a bottom sheet category selector; switching categories automatically resets the right pane scroll offset to top.

```html
<wd-popup v-model="visible" position="bottom" safe-area-inset-bottom>
  <wd-tree-select v-model="selectedList" :options="options" multiple :height="320" />
</wd-popup>
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | Selected option key(s); `0` and `''` are valid keys | `string \| number \| (string \| number)[] \| undefined` | - |
| options | Two-level category and option data source | `TreeSelectOption[]` | `[]` |
| active-category / v-model:active-category | Active left-side category key; managed internally when omitted | `string \| number \| undefined` | - |
| multiple | Enable multi-selection across categories | `boolean` | `false` |
| max | Maximum selected count in multi-select mode (`0` means unlimited) | `number` | `0` |
| disabled | Disable the entire selector | `boolean` | `false` |
| node-key | Field name for unique node key | `string` | `'value'` |
| label-key | Field name for display label | `string` | `'label'` |
| children-key | Field name for child option array | `string` | `'children'` |
| disabled-key | Field name for disabled flag | `string` | `'disabled'` |
| height | Container height (numbers default to `px`) | `number \| string` | `300` |
| nav-width | Left navigation column width (numbers default to `px`) | `number \| string` | `114` |
| selected-icon | Right-side selected icon name (`wd-icon`) | `string` | `'check'` |
| empty-text | Custom empty placeholder text (defaults to localized message) | `string` | `''` |
| show-selected-count | Automatically display per-category selected count badge in multi-select mode when node `badge`/`dot` is unset | `boolean` | `false` |
| custom-class | Custom class on root node | `string` | `''` |
| custom-style | Custom inline style on root node | `string` | `''` |

### TreeSelectOption

| Key | Description | Type |
| --- | --- | --- |
| value | Unique node identifier (customizable via `node-key`) | `string \| number` |
| label | Display text (customizable via `label-key`) | `string` |
| children | Child options for top-level categories (customizable via `children-key`) | `TreeSelectOption[]` |
| disabled | Whether the node is disabled (customizable via `disabled-key`) | `boolean` |
| badge | Optional badge text on a left category | `string \| number` |
| dot | Optional red dot indicator on a left category | `boolean` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Emitted when selected value changes | `value: TreeSelectKey \| TreeSelectKey[]` |
| update:activeCategory | Emitted when active category changes | `value: TreeSelectKey` |
| change | Emitted when selection changes | `{ value, option, category, selectedOptions }` |
| change-category | Emitted when active category switches | `{ value, category, index }` |
| click-category | Emitted when an enabled category is clicked | `{ value, category, index }` |
| click-option | Emitted when an enabled option is clicked | `{ value, option, category, index, selected }` |
| limit | Emitted when selecting exceeds `max` in multi-select mode | `{ max, value, option }` |

## Slots

| Name | Description | Slot Props |
| --- | --- | --- |
| category | Customize a left category item | `{ category, index, active, disabled, selectedCount }` |
| option | Customize a right option item | `{ option, index, selected, disabled, category }` |
| empty | Customize the empty state | `{ type: 'root' \| 'options', category }` |

## Methods

| Method Name | Description | Parameters |
| --- | --- | --- |
| setActiveCategory | Switch the active category by key | `key: TreeSelectKey` |
| resetScroll | Reset the right pane scroll offset to top | - |
| getSelectedOptions | Return matched raw option objects for current selection | - |
