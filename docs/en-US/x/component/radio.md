---
demoUrl: /x/demo/index.html#/pages/radio/index
---

# Radio

Radio selects one item from a group of options. `wd-radio-group` manages the current value and shared configuration.

## Component Types

### Basic Usage

The group `v-model` and item `value` are compared by strict equality. `0`, `'0'`, and `false` are not equal to one another.

```vue
<wd-radio-group v-model="value">
  <wd-radio :value="1">Option one</wd-radio>
  <wd-radio :value="2">Option two</wd-radio>
</wd-radio-group>
```

### Button Style

```vue
<wd-radio-group v-model="value" type="button">
  <wd-radio :value="1">Option one</wd-radio>
  <wd-radio :value="2">Option two</wd-radio>
</wd-radio-group>
```

Buttons share a row by default or when `direction="horizontal"`. Set `direction="vertical"` to give each button a full row. An individual `wd-radio` can override the group direction.

```vue
<wd-radio-group v-model="value" type="button" direction="vertical">
  <wd-radio :value="1">Option one</wd-radio>
  <wd-radio :value="2">Option two</wd-radio>
</wd-radio-group>
```

## Component States

### Disabled

Both the group and individual items can set `disabled`. An explicit `false` on an item overrides the group configuration.

```vue
<wd-radio-group v-model="value" disabled />
```

### Read-only State

```vue
<wd-radio-group v-model="value" readonly />
```

### Allow Unchecking

When `allow-uncheck` is enabled, clicking the selected item again sets the value to `null`.

```vue
<wd-radio-group v-model="value" allow-uncheck />
```

## Component Styles

### Icon Position

```vue
<wd-radio-group v-model="value" placement="right" />
```

### Modify Selected Color

```vue
<wd-radio-group v-model="value" checked-color="#FA4350" />
```

### Modify Unselected Color

```vue
<wd-radio-group v-model="value" unchecked-color="#FA4350" />
```

## Special Styles

### Props Priority

An item's `type`, color, disabled, read-only, direction, and placement configuration take precedence over the group. An explicit `false` on an item can override the group's disabled or read-only state.

```vue
<wd-radio-group v-model="value" type="button" disabled>
  <wd-radio :value="1" :disabled="false">Still interactive</wd-radio>
  <wd-radio :value="2">Inherits disabled</wd-radio>
</wd-radio-group>
```

### Combined with Cell Usage

```vue
<wd-radio-group v-model="value">
  <wd-cell-group border>
    <wd-cell title="Option one" clickable @click="value = 1">
      <template #suffix>
        <wd-radio :value="1" />
      </template>
    </wd-cell>
  </wd-cell-group>
</wd-radio-group>
```

### Custom Icon

```vue
<wd-radio :value="1">
  Custom icon
  <template #icon="{ isChecked }">
    <wd-icon :name="isChecked ? 'star-fill' : 'star'" />
  </template>
</wd-radio>
```

## Layout Capabilities

### Inline Display

```vue
<wd-radio-group v-model="value" direction="horizontal">
  <wd-radio :value="1">Option one</wd-radio>
  <wd-radio :value="2">Option two</wd-radio>
</wd-radio-group>
```

## RadioGroup Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model | Current selected value. `allow-uncheck` sets it to `null` when unselected | `RadioValue \| null` | - |
| type | Shape. Optional values are `circle`, `square`, `dot`, and `button` | `RadioType` | `circle` |
| checked-color | Checked color | `string` | - |
| unchecked-color | Unchecked color | `string` | - |
| disabled | Whether to disable the entire group | `boolean` | `false` |
| readonly | Whether read-only | `boolean` | `false` |
| placement | Icon position. Optional values are `left` and `right` | `RadioPlacement` | `left` |
| direction | Layout direction. Optional values are `horizontal` and `vertical` | `RadioDirection` | `horizontal` for `button`, `vertical` for other types |
| allow-uncheck | Whether clicking the selected item again can uncheck it | `boolean` | `false` |
| custom-class | Style class for the root node | `string` | `''` |
| custom-style | Style for the root node | `string` | `''` |

## RadioGroup Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Emitted before `change` after a selectable item requests an update. Reselecting the current item still emits the same value unless `allow-uncheck` turns it into `null` | `RadioValue \| null` |
| change | Emitted after `update:modelValue` for the same update request, including a same-value reselection | `{ value: RadioValue \| null }` |

## Radio Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| value | Radio item value. Required | `RadioValue` | - |
| type | Shape | `RadioType` | Inherits group |
| checked-color | Checked color | `string` | Inherits group |
| unchecked-color | Unchecked color | `string` | Inherits group |
| disabled | Whether disabled. Inherits the group, while a disabled Form or FormItem always takes precedence | `boolean` | Inherits group |
| readonly | Whether read-only | `boolean` | Inherits group |
| direction | Layout direction | `RadioDirection` | Inherits the group direction if set, otherwise follows the item type |
| placement | Icon position | `RadioPlacement` | Inherits group |
| custom-label-class | Text style class | `string` | - |
| custom-class | Style class for the root node | `string` | `''` |
| custom-style | Style for the root node | `string` | `''` |

## Slots

| Component | Name | Description | Parameters |
| --- | --- | --- | --- |
| wd-radio-group | default | Radio item list | - |
| wd-radio | default | Radio item text | `{ labelStyle }` |
| wd-radio | icon | Custom icon | `{ isChecked }` |

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Root-node style |
| custom-label-class | Radio item text style |

[Back to the uni-app x installation guide](/en-US/x/guide/quick-use)
