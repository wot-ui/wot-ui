---
demoUrl: /x/demo/index.html#/pages/sort-button/index
---

# SortButton

SortButton displays ascending, descending, and reset states for sorting controls.

## Component Types

### Basic Usage

Bind the sort value with `v-model`. `1` means ascending, `0` means reset, and `-1` means descending.

```html
<wd-sort-button v-model="value" title="Price" @change="handleChange" />
```

```ts
const value = ref<SortButtonValue>(0)

function handleChange({ value }: SortButtonChangeDetail) {
  console.log(value)
}
```

## Component Variants

### Allow Reset

When `allow-reset` is enabled, the button can return from the ascending or descending state to `0`.

```html
<wd-sort-button v-model="value" title="Price" allow-reset />
```

### Descending First

When `desc-first` is enabled, the first change from the reset state enters the descending state.

```html
<wd-sort-button v-model="value" title="Price" desc-first />
```

## Component Styles

### Show Underline

```html
<wd-sort-button v-model="value" title="Price" line />
```

## Attributes

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| model-value / v-model | Current sort value. `1` is ascending, `0` is reset, and `-1` is descending. | `SortButtonValue` | `0` |
| title | Sort button text | `string` | `''` |
| allow-reset | Whether the sorting state can return to the reset state | `boolean` | `false` |
| desc-first | Whether descending is preferred | `boolean` | `false` |
| line | Whether to show the underline | `boolean` | `false` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Emitted when the sort direction changes | `SortButtonValue` |
| change | Emitted when the sort direction changes | `{ value: SortButtonValue }` |

The component does not expose public slots or instance methods.
