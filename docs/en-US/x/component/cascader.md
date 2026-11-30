---
demoUrl: /x/demo/index.html#/pages/cascader/index
---

# Cascader

Used for hierarchical selection from tree data. Supports static data, asynchronous loading, selection at any level, and custom field names.

## Component Types

### Basic Usage

```html
<wd-cell
  title="Delivery region"
  :value="displayValue"
  is-link
  @click="visible = true"
/>
<wd-cascader
  v-model="value"
  v-model:visible="visible"
  :options="options"
  @confirm="handleConfirm"
/>
```

In static mode, `v-model` is bound to the value of a leaf node.

### Initial Options

When the initial value matches a leaf node, the component expands the corresponding path.

```ts
const value = ref('130102')
```

### Custom Fields

```html
<wd-cascader
  v-model="value"
  v-model:visible="visible"
  :options="options"
  value-key="id"
  text-key="name"
  children-key="items"
/>
```

## Component States

### Disabled Options and Tips

Option objects support `disabled` and `tip`. Disabled options cannot be selected, and the tip is displayed at the current level.

```ts
const options = [
  {
    text: 'Hebei',
    value: '130000',
    disabled: true,
    tip: 'Delivery is temporarily unavailable in this region'
  }
]
```

### Pre-confirmation Validation

```html
<wd-cascader
  v-model="value"
  v-model:visible="visible"
  :options="options"
  :before-confirm="beforeConfirm"
/>
```

```ts
const beforeConfirm = (value: string | number) => String(value).startsWith('130') === false
```

The popup remains open when the hook returns `false`, rejects the promise, or throws an error.

## Component Styles

### Display Formatting

The confirm event contains the complete selected path. Use `selectedOptions` to format the value displayed on the page.

```ts
function handleConfirm({ selectedOptions }: CascaderConfirmPayload) {
  displayValue.value = selectedOptions.map((item) => item.text).join('/')
}
```

### Set Title

```html
<wd-cascader
  v-model="value"
  v-model:visible="visible"
  title="Select delivery region"
  :options="options"
/>
```

## Special Styles

### Asynchronous Loading

Providing `lazy-load` enables asynchronous mode. When `option` is `null`, root nodes are loaded. Calling `resolve([])` marks the current node as a leaf node.

```ts
const lazyLoad: CascaderLazyLoad = (option, _tabIndex, resolve) => {
  fetchChildren(option ? String(option.value) : null).then(resolve)
}
```

In asynchronous mode, `v-model` can be a complete path array so each level can be loaded and restored:

```ts
const value = ref(['130000', '130100', '130102'])
```

### Any Level Selectable

When `check-strictly` is set, a parent node can be submitted through the confirm button in the top-right corner. Clicking the selected option again cancels the selection. Leaf nodes are still confirmed automatically.

```html
<wd-cascader
  v-model="value"
  v-model:visible="visible"
  :options="options"
  check-strictly
  confirm-text="Use this category"
/>
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | Leaf value in static mode or a path array in asynchronous mode | `string \| number \| (string \| number)[]` | - |
| visible / v-model:visible | Popup visibility | `boolean` | `false` |
| options | Tree option data | `CascaderOption[]` | `[]` |
| title | Popup title | `string` | - |
| before-confirm | Validation before confirmation | `CascaderBeforeConfirm` | - |
| check-strictly | Whether selection at any level is allowed | `boolean` | `false` |
| confirm-text | Confirm button text in strict mode | `string` | `''` |
| value-key | Option value field name | `string` | `'value'` |
| text-key | Option label field name | `string` | `'text'` |
| children-key | Child node field name | `string` | `'children'` |
| tip-key | Tip text field name | `string` | `'tip'` |
| is-leaf-key | Leaf node identifier field name | `string` | `'isLeaf'` |
| lazy-load | Callback for asynchronously loading child nodes | `CascaderLazyLoad` | - |
| close-on-click-modal | Whether clicking the mask closes the popup | `boolean` | `true` |
| z-index | Popup z-index | `number` | `15` |
| safe-area-inset-bottom | Whether to preserve the bottom safe area | `boolean` | `true` |
| line-width | Width of the bottom tab indicator | `number \| string` | - |
| line-height | Height of the bottom tab indicator | `number \| string` | - |
| line-theme | Bottom indicator style. Optional values are `normal`, `text`, `underline`, `dot` | `TabsLineTheme` | `'normal'` |
| virtual | Whether to use a fixed-row-height window | `boolean` | `false` |
| virtual-item-height | Height of each row including padding, in `px` | `number` | `48` |
| root-portal | Whether to move the popup to the page host | `boolean` | `false` |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Emitted after confirmation to update the selected value | `string \| number \| (string \| number)[]` |
| update:visible | Emitted when popup visibility changes | `boolean` |
| confirm | Emitted after the selection is confirmed | `{ value, selectedOptions }` |
| close | Emitted when the popup closes | - |

## Methods

| Method | Description | Parameters |
| --- | --- | --- |
| open | Open the cascader popup | - |
| close | Close the cascader popup | - |

## CascaderOption Data Structure

| Field | Description | Type |
| --- | --- | --- |
| value | Option value | `string \| number` |
| text | Option label | `string` |
| children | Child options | `CascaderOption[]` |
| disabled | Whether disabled | `boolean` |
| tip | Tip text | `string` |
| isLeaf | Whether the option is a leaf node | `boolean` |

Option objects can contain additional business fields. Map custom field names through `value-key`, `text-key`, and related properties.

## Slots

The component does not provide any slots.

## Platform Notes

`virtual` is suitable for long lists with fixed row heights. Keep it `false` for multi-line or variable-height content. When `root-portal` is enabled, the page must provide the X page-level floating-layer host.
