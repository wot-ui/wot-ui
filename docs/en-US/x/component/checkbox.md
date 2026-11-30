---
demoUrl: /x/demo/index.html#/pages/checkbox/index
---

# Checkbox

Checkbox supports multiple selection inside a group or standalone use. `wd-checkbox-group` manages shared configuration, selected values, minimum and maximum selection counts, and bulk toggling.

## Component Types

### Basic Usage

Use `name` to identify items in a group. The group `v-model` must match `name` by strict identity.

```vue
<wd-checkbox-group v-model="value">
  <wd-checkbox :name="1">Option one</wd-checkbox>
  <wd-checkbox :name="2">Option two</wd-checkbox>
</wd-checkbox-group>
```

### Standalone Usage

```vue
<wd-checkbox v-model="checked">Accept the terms of service</wd-checkbox>
```

`true-value` and `false-value` customize the checked and unchecked values for standalone use.

## Component States

### Disabled

The group or an individual item can set `disabled`. An explicit `false` on an item overrides the group's disabled configuration and the group's automatic `min`/`max` disabled state.

```vue
<wd-checkbox-group v-model="value" disabled>
  <wd-checkbox :name="1">Option one</wd-checkbox>
</wd-checkbox-group>
```

### Indeterminate State

`indeterminate` applies to the normal icon form. Button form does not enter the indeterminate icon branch.

```vue
<wd-checkbox v-model="checked" indeterminate>Indeterminate</wd-checkbox>
```

### Readonly

```vue
<wd-checkbox-group v-model="value" readonly>
  <wd-checkbox :name="1">Option one</wd-checkbox>
</wd-checkbox-group>
```

## Component Variants

### Right-side Check Icon

```vue
<wd-checkbox-group v-model="value" placement="right">
  <wd-checkbox :name="1">Option one</wd-checkbox>
  <wd-checkbox :name="2">Option two</wd-checkbox>
</wd-checkbox-group>
```

### Button Style

```vue
<wd-checkbox-group v-model="value" type="button">
  <wd-checkbox :name="1">Option one</wd-checkbox>
</wd-checkbox-group>
```

### Horizontal Layout

```vue
<wd-checkbox-group v-model="value" direction="horizontal">
  <wd-checkbox :name="1">Option one</wd-checkbox>
  <wd-checkbox :name="2">Option two</wd-checkbox>
</wd-checkbox-group>
```

### Minimum and Maximum Selection Count

For the normal click path, `min` prevents unchecking below the minimum, and `max` prevents adding more selections. Removing a selected item is not restricted by `max`.

```vue
<wd-checkbox-group v-model="value" :min="1" :max="3">
  <wd-checkbox :name="1">Option one</wd-checkbox>
  <wd-checkbox :name="2">Option two</wd-checkbox>
  <wd-checkbox :name="3">Option three</wd-checkbox>
</wd-checkbox-group>
```

## Component Styles

### Custom Checked Color

```vue
<wd-checkbox-group v-model="value" checked-color="#FA4350">
  <wd-checkbox :name="1">Option one</wd-checkbox>
  <wd-checkbox :name="2">Option two</wd-checkbox>
</wd-checkbox-group>
```

### Custom Unchecked Color

```vue
<wd-checkbox-group v-model="value" unchecked-color="#FA4350">
  <wd-checkbox :name="1">Option one</wd-checkbox>
  <wd-checkbox :name="2">Option two</wd-checkbox>
</wd-checkbox-group>
```

### Custom Icon

The `icon` slot receives the current checked state, so the icon can change with that state.

```vue
<wd-checkbox-group v-model="value">
  <wd-checkbox :name="1">
    Custom icon
    <template #icon="{ isChecked }">
      <wd-icon :name="isChecked ? 'star-fill' : 'star'" />
    </template>
  </wd-checkbox>
</wd-checkbox-group>
```

## Special Style

### With Cell

```vue
<wd-checkbox-group v-model="value">
  <wd-cell-group border>
    <wd-cell title="Message notifications" clickable>
      <wd-checkbox :name="1" />
    </wd-cell>
  </wd-cell-group>
</wd-checkbox-group>
```

### Toggle All

Call `toggleAll` on the group instance. A boolean selects or deselects all items. The object form supports `checked` and `skipDisabled`.

```ts
groupRef.value?.toggleAll(true)
groupRef.value?.toggleAll({ checked: true, skipDisabled: true })
```

## Checkbox Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model | Bound value for standalone use | `string \| number \| boolean` | `false` |
| name | Unique identifier inside a group. `0` and `false` are valid values; items should not share the default empty string or another duplicate value | `string \| number \| boolean` | `''` |
| type | Shape. Optional values are `circle`, `square`, `button`, and `dot` | `CheckboxType` | Inherits group |
| checked-color | Checked color | `string` | Inherits group |
| unchecked-color | Unchecked color | `string` | Inherits group |
| disabled | Whether disabled. `null` inherits the group value. An explicit `false` also overrides automatic group `min`/`max` disabling. | `boolean \| null` | `null` |
| indeterminate | Whether indeterminate | `boolean` | `false` |
| readonly | Whether read-only. `null` inherits the group value. An explicit `false` overrides a read-only group. | `boolean \| null` | `null` |
| true-value | Checked value for standalone use | `CheckboxValue` | `true` |
| false-value | Unchecked value for standalone use | `CheckboxValue` | `false` |
| placement | Text position relative to the icon. Optional values are `left` and `right` | `CheckboxPlacement` | Inherits group |
| direction | Layout direction. Optional values are `horizontal` and `vertical` | `CheckboxDirection` | Inherits group |
| size | Compatibility property. The current version does not change checkbox size | `'large'` | - |
| max-width | Compatibility property. The current version does not truncate text width | `string` | - |
| custom-label-class | Text style class | `string` | - |
| custom-class | Style class for the root node | `string` | `''` |
| custom-style | Style for the root node | `string` | `''` |

## CheckboxGroup Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model | Selected-value array | `CheckboxValue[]` | `[]` |
| type | Item shape | `CheckboxType` | `circle` |
| checked-color | Checked color | `string` | - |
| unchecked-color | Unchecked color | `string` | - |
| disabled | Whether to disable the entire group | `boolean` | `false` |
| readonly | Whether to make the entire group read-only. An item's explicit `false` overrides it. | `boolean` | `false` |
| min | Minimum selection count. `0` means unlimited. A negative value throws during initialization. | `number` | `0` |
| max | Maximum selection count. `0` means unlimited. A negative value throws during initialization. | `number` | `0` |
| placement | Text position | `CheckboxPlacement` | `left` |
| direction | Layout direction | `CheckboxDirection` | `vertical` |
| size | Compatibility property. The current version does not change item checkbox size | `'large'` | - |
| custom-class | Style class for the root node | `string` | `''` |
| custom-style | Style for the root node | `string` | `''` |

## Checkbox Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Standalone bound value changes | `CheckboxValue` |
| change | Standalone value changes | `{ value }` |

## CheckboxGroup Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Group selected values change | `CheckboxValue[]` |
| change | Group selected values change | `{ value: CheckboxValue[] }` |

## Checkbox Methods

| Method | Description | Parameters |
| --- | --- | --- |
| toggle | Toggle the current checked state. No operation occurs when disabled or read-only | - |

## CheckboxGroup Methods

| Method | Description | Parameters |
| --- | --- | --- |
| toggleAll | Toggle all child items | `boolean \| { checked?: boolean; skipDisabled?: boolean }` |

`toggleAll` is a programmatic operation and does not check the group's `min`, `max`, `readonly`, or group-level `disabled`. `skipDisabled` skips only items whose disabled value is explicitly `true`. The resulting array contains currently registered items, so values without a mounted matching item are dropped. Output follows the queryable platform item order; WeChat uses registration order, and App/Web fall back to registration order with a warning when order lookup is unavailable.

## Checkbox Slots

| Name | Description | Parameters |
| --- | --- | --- |
| default | Text content | `{ labelStyle }` |
| icon | Custom icon | `{ isChecked }` |

## CheckboxGroup Slots

| Name | Description |
| --- | --- |
| default | Checkbox list |

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Root-node style |
| custom-label-class | Text style |

[Back to the uni-app x installation guide](/en-US/x/guide/quick-use)
