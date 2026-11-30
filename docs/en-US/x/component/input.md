---
demoUrl: /x/demo/index.html#/pages/input/index
---

# Input

Bind the input value with `v-model`. Input supports native input types, disabled and read-only states, clearing, password visibility, word counts, icons, and slots.

## Component Types

### Basic Usage

```vue
<wd-input v-model="value" placeholder="Enter content" @confirm="handleConfirm" />
```

### Number Type

`type` accepts `text`, `number`, `digit`, `idcard`, `safe-password`, `nickname`, and `tel`. Keyboard implementations for native input types differ across platforms.

```vue
<wd-input v-model="value" type="number" placeholder="Enter a number" />
```

## Component States

### Disabled

```vue
<wd-input v-model="value" disabled />
```

### Readonly

The read-only state uses the native disabled capability with an overlay. The input content cannot be edited.

```vue
<wd-input v-model="value" readonly />
```

### Error State

```vue
<wd-input v-model="value" error placeholder="Enter a valid value" />
```

## Component Variants

### Clear Button

When `clear-trigger="always"`, the clear button can appear whenever the input has a value.

```vue
<wd-input v-model="value" clearable @clear="handleClear" />
```

### Show Clear Button When Focused

```vue
<wd-input v-model="value" clear-trigger="focus" clearable />
```

### Do Not Auto Focus After Clear

```vue
<wd-input v-model="value" :focus-when-clear="false" clearable />
```

### Password Input Box

```vue
<wd-input v-model="value" show-password />
```

## Content Forms

### Front and Back Icons

```vue
<wd-input
  v-model="value"
  prefix-icon="sound"
  suffix-icon="send"
  @clickprefixicon="handlePrefix"
  @clicksuffixicon="handleSuffix"
/>
```

### Suffix Slot

The `suffix` slot takes precedence over `suffix-icon`.

```vue
<wd-input v-model="value">
  <template #suffix>
    <view>Custom action</view>
  </template>
</wd-input>
```

## Component Styles

### Character Limit

The count appears when both `maxlength` and `show-word-limit` are set. Initial values are truncated by UTF-16 length, while the displayed count uses Unicode code points.

```vue
<wd-input v-model="value" :maxlength="20" show-word-limit />
```

### Right Align

```vue
<wd-input v-model="value" align-right />
```

### Compact Layout

When used inside `wd-form-item`, enable `compact` to remove the background and inner padding.

```vue
<wd-input v-model="value" compact />
```

## Special Usage

### Combined with Form Usage

```vue
<wd-form :model="formData" border>
  <wd-form-item title="Phone number" prop="phone">
    <wd-input v-model="formData.phone" type="tel" compact />
  </wd-form-item>
</wd-form>
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model | Input value. User input and clearing write back a `string` | `string \| number` | `''` |
| type | Input type. Optional values are `text`, `number`, `digit`, `idcard`, `safe-password`, `nickname`, and `tel` | `InputType` | `text` |
| placeholder | Placeholder text | `string` | Locale `input.placeholder` (`Please input information...` in English) |
| placeholder-style | Placeholder style. Native platforms usually support color, font size, and font weight | `string` | - |
| placeholder-class | Placeholder style class | `string` | `''` |
| maxlength | Maximum input length. `-1` means unlimited | `number` | `-1` |
| disabled | Whether disabled | `boolean` | `false` |
| readonly | Whether read-only | `boolean` | `false` |
| clearable | Whether the clear button is allowed. It is hidden when disabled or read-only | `boolean` | `false` |
| clear-trigger | When to show the clear button. Optional values are `focus` and `always` | `InputClearTrigger` | `always` |
| focus-when-clear | Whether to focus again after clearing | `boolean` | `true` |
| show-password | Whether to show the password visibility toggle | `boolean` | `false` |
| prefix-icon | Prefix icon name | `string` | - |
| suffix-icon | Suffix icon name | `string` | - |
| show-word-limit | Whether to show the character count. Requires `maxlength >= 0` and is hidden when disabled or read-only | `boolean` | `false` |
| error | Whether to show the error state | `boolean` | `false` |
| align-right | Whether to right-align the input content | `boolean` | `false` |
| compact | Whether to use compact mode. When omitted, it is enabled automatically inside `wd-form-item` | `boolean` | `undefined`, with `false` standalone and `true` inside FormItem |
| focus | Whether to focus the input | `boolean` | `false` |
| cursor-spacing | Distance between the cursor and keyboard | `number` | `0` |
| cursor | Cursor position when focused | `number` | `-1` |
| selection-start | Selection start when focused automatically | `number` | `-1` |
| selection-end | Selection end when focused automatically | `number` | `-1` |
| adjust-position | Whether the page moves up when the keyboard appears | `boolean` | `true` |
| hold-keyboard | Whether to keep the keyboard open when the page is clicked while focused | `boolean` | `false` |
| confirm-type | Keyboard completion-button text. Optional values are `done`, `go`, `next`, `search`, and `send`. Effective only when `type="text"` | `InputConfirmType` | `done` |
| confirm-hold | Whether to keep the keyboard open after the completion button is clicked | `boolean` | `false` |
| always-embed | Whether to force the input onto the same layer. Effective only in WeChat Mini Program on iOS | `boolean` | `false` |
| ignore-composition-event | Whether to ignore Web IME composition events | `boolean` | `true` |
| custom-input-class | Style class for the native input | `string` | `''` |
| custom-class | Style class for the root node | `string` | `''` |
| custom-style | Style for the root node | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Bound value changes after input or clearing. An initial value truncated by `maxlength` is also written back once | `string` |
| input | Emitted when the user enters content | Native input `detail` |
| focus | Input receives focus | `{ value, height? }` |
| blur | Input loses focus | `{ value }` |
| clear | Clear button is clicked | - |
| confirm | Keyboard completion button is clicked | Native completion event `detail` |
| keyboardheightchange | Keyboard height changes | Native event `detail` |
| clickprefixicon | Prefix icon is clicked | - |
| clicksuffixicon | Suffix icon is clicked | - |
| click | Root node is clicked | Event object |

## Slots

| Name | Description |
| --- | --- |
| prefix | Custom prefix content |
| suffix | Custom suffix content |

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Root-node style |
| custom-input-class | Native input style |
| placeholder-class | Placeholder style |

[Back to the uni-app x installation guide](/en-US/x/guide/quick-use)
