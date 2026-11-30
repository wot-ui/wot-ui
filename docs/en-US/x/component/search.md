---
demoUrl: /x/demo/index.html#/pages/search/index
---

# Search

Search supports input, search confirmation, cancellation, clearing, disabled state, three visual variants, and slots in multiple locations.

## Component Types

### Basic Usage

```vue
<wd-search
  v-model="value"
  @change="handleChange"
  @search="handleSearch"
  @clear="handleClear"
  @cancel="handleCancel"
/>
```

### Input Type

Input types match `wd-input`. The confirmation button always uses search semantics.

```vue
<wd-search v-model="value" type="number" placeholder="Enter a phone number" />
```

## Component States

### Auto Focus

```vue
<wd-search v-model="value" focus />
```

### Auto Focus After Clear

```vue
<wd-search v-model="value" focus-when-clear />
```

### Disable and Hide Cancel Button

The disabled state does not show the clear entry point. In the disabled state, `click` is emitted only when the search block is clicked, which can be used to open a dedicated search page.

```vue
<wd-search disabled hide-cancel @click="openSearchPage" />
```

## Component Variants

### Style Variants

`variant` accepts `plain`, `filled`, and `light`.

```vue
<wd-search v-model="value" variant="filled" />
```

## Component Styles

### Input Box Placeholder Left-aligned

```vue
<wd-search v-model="value" placeholder-left placeholder="Search content" />
```

### Set Maximum Length

```vue
<wd-search v-model="value" :maxlength="4" />
```

### Custom Text

```vue
<wd-search placeholder="Enter an order number" cancel-txt="Filter" />
```

## Special Styles

### Custom Left Slot

```vue
<wd-search v-model="value">
  <template #prefix>
    <view>All</view>
  </template>
</wd-search>
```

### Custom Input Box Right Icon

```vue
<wd-search v-model="value">
  <template #input-suffix>
    <wd-icon name="scan" />
  </template>
</wd-search>
```

### Custom Right Slot

```vue
<wd-search v-model="value">
  <template #suffix>
    <view>Filter</view>
  </template>
</wd-search>
```

When `hide-cancel` is `true`, the `suffix` slot is hidden as well.

### Multiple Slot Combinations

`prefix`, `input-suffix`, and `suffix` can be used together.

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model | Search content | `string` | `''` |
| type | Input type. Optional values are `text`, `number`, `digit`, `idcard`, `safe-password`, `nickname`, and `tel` | `SearchInputType` | `text` |
| custom-input-class | Style class for the native input | `string` | `''` |
| placeholder | Placeholder text. Uses locale `search.search` when omitted or empty | `string` | Current locale (`Search` in English) |
| cancel-txt | Right-side text. Uses locale `search.cancel` when omitted or empty | `string` | Current locale (`Cancel` in English) |
| variant | Visual variant. Optional values are `plain`, `filled`, and `light` | `SearchVariant` | `plain` |
| hide-cancel | Whether to hide the right-side text and `suffix` slot | `boolean` | `false` |
| disabled | Whether disabled | `boolean` | `false` |
| maxlength | Maximum input length. `-1` means unlimited | `number` | `-1` |
| placeholder-left | Whether to left-align the placeholder | `boolean` | `false` |
| focus | Whether to focus automatically | `boolean` | `false` |
| focus-when-clear | Whether to focus again after clearing | `boolean` | `false` |
| placeholder-style | Native placeholder style. Can also apply to the centered placeholder layer | `string` | - |
| placeholder-class | Native placeholder style class | `string` | `''` |
| custom-class | Style class for the root node | `string` | `''` |
| custom-style | Style for the root node | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Search content changes | `string` |
| change | Input changes | `{ value }` |
| search | Search confirmation button is clicked | `{ value }` |
| focus | Input receives focus | `{ value }` |
| blur | Input loses focus | `{ value }` |
| clear | Clear button is clicked | - |
| cancel | Built-in right-side cancel area is clicked | `{ value }` |
| click | Search block is clicked in the disabled state | - |

## Slots

| Name | Description |
| --- | --- |
| prefix | Content on the left side of the input |
| input-suffix | Content inside the input on the right |
| suffix | Content on the right side of the input. Hidden together with the cancel button |

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Root-node style |
| custom-input-class | Native-input style |
| placeholder-class | Placeholder style |

[Back to the uni-app x installation guide](/en-US/x/guide/quick-use)
