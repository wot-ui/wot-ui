# TreeSelect

A two-column hierarchical selector for mobile department, organization, and category selection. It renders top-level categories in a left navigation pane and selectable options in a right scrollable pane, and can be embedded directly inside pages, filter drawers, or popups such as `wd-popup`.

## Phase 1 Selection Rules & Scope

- **Two-column layout**: Top-level entries in `options` render as left-side categories; the active category's `children` render as right-side selectable options.
- **Strict key equality**: Keys are compared with strict equality (`===`). Both `0` and `''` (empty string) are valid keys, and `0` is distinct from `'0'`. `null`, `undefined`, and `NaN` are ignored as invalid keys.
- **Controlled selection & active category**: `v-model` is strictly controlled. `v-model:active-category` is strictly controlled when provided (`!== undefined`); when omitted, it is managed internally by keeping the user's manually selected category as long as it still exists in `options`, then falling back to the category of the first selected value, then the first enabled category, and finally the first category if all categories are disabled.
- **Single & cross-category multi-select**: Single-select (omit `multiple` or pass `:multiple="false"`) stores a single key and keeps it selected if clicked again. Multi-select (`multiple` or `:multiple="true"`) preserves selections across categories; when `max > 0`, exceeding the limit blocks addition and emits `limit`.
- **Duplicate keys & disabled propagation**: When duplicate `node-key` values appear, index lookup follows first-wins semantics while internal render keys remain unique. Component-level or category-level `disabled` blocks interaction on nested options.
- **Deferred to future iterations**: Parent-child cascade selection, indeterminate (half-checked) state, 3+ level deep paths, async lazy loading, and built-in search/filtering are intentionally excluded from Phase 1.

## Component Types

### Basic Single Select

Bind the selected option key via `v-model` and pass two-level tree data to `options`.

```html
<wd-tree-select v-model="selected" :options="options" :height="240" @change="handleChange" />
```

```ts
import { ref } from 'vue'
import type { TreeSelectChangePayload, TreeSelectKey, TreeSelectOption } from '@/uni_modules/wot-ui'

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

Enable `multiple` to bind an array of keys across categories. Use `max` to cap the maximum number of selected items and `show-selected-count` to show per-category selection count badges.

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
import type { TreeSelectKey, TreeSelectLimitPayload } from '@/uni_modules/wot-ui'

const selectedList = ref<TreeSelectKey[]>(['fe', 'ux'])

function handleLimit(payload: TreeSelectLimitPayload) {
  console.log(`Up to ${payload.max} items allowed`)
}
```

### Custom Field Keys

Customize field names via `node-key`, `label-key`, `children-key`, and `disabled-key`. Numeric `0` and empty string `''` are fully supported as valid keys.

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

Use `#option` to customize each right-side option row and `#category` to customize each left-side category row.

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

`wd-tree-select` has no built-in popup wrapper and can be placed directly inside `wd-popup`. Both columns scroll independently within `height`, and switching categories resets the right pane scroll offset to the top.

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

## CSS Variables

Override via `wd-config-provider` `theme-vars` or CSS custom properties:

| Variable | Default | Description |
| --- | --- | --- |
| `--wot-tree-select-bg` | `$filled-oppo` | Component & right pane background color |
| `--wot-tree-select-nav-bg` | `$filled-bottom` | Left navigation background color |
| `--wot-tree-select-nav-item-color` | `$text-main` | Left category text color |
| `--wot-tree-select-nav-item-active-bg` | `$filled-oppo` | Active left category background color |
| `--wot-tree-select-nav-item-active-color` | `$primary-6` | Active left category text color |
| `--wot-tree-select-nav-item-disabled-color` | `$text-disabled` | Disabled left category text color |
| `--wot-tree-select-nav-indicator-color` | `$primary-6` | Active left indicator color |
| `--wot-tree-select-item-color` | `$text-main` | Right option text color |
| `--wot-tree-select-item-active-color` | `$primary-6` | Selected option text & icon color |
| `--wot-tree-select-item-disabled-color` | `$text-disabled` | Disabled option text color |
| `--wot-tree-select-item-border-color` | `$border-light` | Option divider border color |
| `--wot-tree-select-font-size` | `$typography-body-size-main` | Base font size |
| `--wot-tree-select-line-height` | `$typography-body-line-height-size-main` | Base line height |
| `--wot-tree-select-empty-color` | `$text-auxiliary` | Empty placeholder text color |
| `--wot-tree-select-badge-bg` | `$danger-main` | Category badge background color |
| `--wot-tree-select-badge-color` | `$text-white` | Category badge text color |
