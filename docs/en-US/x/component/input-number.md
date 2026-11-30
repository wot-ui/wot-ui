---
demoUrl: /x/demo/index.html#/pages/input-number/index
---

# InputNumber

InputNumber consists of a decrease button, an input, and an increase button. Use it to adjust a number within a bounded range.

## Component Types

### Basic Usage

```vue
<wd-input-number v-model="value" @change="handleChange" />
```

## Component States

### Disabled

```vue
<wd-input-number v-model="value" disabled />
```

### Disable Input Box

Interaction animations and buttons remain available, but the input cannot be edited directly.

```vue
<wd-input-number v-model="value" disable-input />
```

### Disable Minus Button

```vue
<wd-input-number v-model="value" disable-minus />
```

### Disable Plus Button

```vue
<wd-input-number v-model="value" disable-plus />
```

## Component Variants

### Theme Style

The component includes `default`, `primary`, `outline-split`, and `outline` themes.

```vue
<wd-input-number v-model="value" theme="primary" />
<wd-input-number v-model="value" theme="outline" />
```

### Rounded Style

```vue
<wd-input-number v-model="value" round theme="primary" />
```

## Component Styles

### Set Step

```vue
<wd-input-number v-model="value" :step="2" />
```

### Set Minimum and Maximum Values

```vue
<wd-input-number v-model="value" :min="3" :max="10" />
```

### Set Decimal Precision

```vue
<wd-input-number v-model="value" :precision="1" :step="0.1" />
```

### Strict Step

Strict stepping snaps to a multiple-of-zero grid rather than using `min` as the starting point.

```vue
<wd-input-number v-model="value" :step="2" step-strictly />
```

### Strict Step and Boundary Limit

```vue
<wd-input-number v-model="value" :min="3" :max="15" :step="2" step-strictly />
```

### Modify Input Box Width

```vue
<wd-input-number v-model="value" input-width="70px" />
```

## Special Usage

### No Input Box

```vue
<wd-input-number v-model="value" without-input />
```

### Allow Null Value

```vue
<wd-input-number v-model="value" allow-null placeholder="Unlimited" />
```

### Not Allow Null Value but Can Be Temporarily Deleted

The value can be temporarily empty during input and is corrected according to the rules after blur.

```vue
<wd-input-number v-model="value" :allow-null="false" :min="1" />
```

### Keyboard Pops Up Without Pushing Page Up

```vue
<wd-input-number v-model="value" :adjust-position="false" />
```

### Non-Immediate Update Mode

```vue
<wd-input-number v-model="value" :immediate-change="false" />
```

### Auto Correct on Initialization

```vue
<wd-input-number
  v-model="value"
  :min="3"
  :max="15"
  :step="2"
  :update-on-init="true"
  step-strictly
/>
```

### Async Change

When `before-change` returns `false` or rejects its promise, the current change is cancelled. Asynchronous validation is supported.

```ts
const beforeChange = (value: number | string) => {
  return new Promise<boolean>((resolve) => {
    setTimeout(() => resolve(Number(value) <= 100), 300)
  })
}
```

### Long Press to Add/Subtract

When enabled, holding a button steps continuously. It waits 600 ms before repeating and then repeats every 250 ms.

```vue
<wd-input-number v-model="value" long-press />
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model | Bound value | `number \| string` | Required |
| min | Minimum value | `number` | `1` |
| max | Maximum value | `number` | `Number.MAX_SAFE_INTEGER` |
| step | Step value | `number` | `1` |
| step-strictly | Whether to strictly use multiples of the step | `boolean` | `false` |
| precision | Decimal precision | `number \| string` | `0` |
| disabled | Whether to disable all operations | `boolean` | `false` |
| disable-input | Whether to disable the input | `boolean` | `false` |
| disable-minus | Whether to disable the decrease button | `boolean` | `false` |
| disable-plus | Whether to disable the increase button | `boolean` | `false` |
| without-input | Whether to hide the input | `boolean` | `false` |
| input-width | Input width. Numbers are treated as `px` | `number \| string` | - |
| allow-null | Whether null values are allowed | `boolean` | `false` |
| placeholder | Input placeholder | `string` | `''` |
| adjust-position | Whether the page moves up when the keyboard appears | `boolean` | `true` |
| before-change | Interceptor called before a change is committed. Returning `false`, throwing synchronously, or rejecting a Promise cancels the change | `(value) => boolean \| Promise<boolean>` | - |
| long-press | Whether to enable continuous stepping while a button is held | `boolean` | `false` |
| immediate-change | Whether to update during input. When false, updates occur on blur and button actions | `boolean` | `true` |
| update-on-init | Whether to write corrected values back during initialization | `boolean` | `true` |
| input-type | Native input type. Optional values are `number` and `digit` | `InputNumberInputType` | `digit` |
| theme | Theme. Optional values are `default`, `outline`, `outline-split`, and `primary` | `InputNumberTheme` | `default` |
| round | Whether to use rounded buttons | `boolean` | `false` |
| custom-class | Style class for the root node | `string` | `''` |
| custom-style | Style for the root node | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Bound value updates | `number \| string` |
| change | Emitted after a change is committed | `{ value }` |
| focus | The editable input receives focus | Native focus `detail` |
| blur | The editable input loses focus | `{ value }`, where `value` is the raw input string |

[Back to the uni-app x installation guide](/en-US/x/guide/quick-use)
