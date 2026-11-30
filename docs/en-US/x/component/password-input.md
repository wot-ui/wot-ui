---
demoUrl: /x/demo/index.html#/pages/password-input/index
---

# PasswordInput

PasswordInput displays individual password cells, the cursor, and messages. It is usually paired with `wd-keyboard` for entry.

## Component Types

### Basic Usage

Bind the password-input `focused` state to keyboard visibility. A `touchstart` on the password input emits `focus`, which opens the keyboard.

```vue
<wd-password-input
  v-model="value"
  :focused="keyboardVisible"
  @focus="keyboardVisible = true"
/>
<wd-keyboard v-model="value" v-model:visible="keyboardVisible" :maxlength="6" />
```

## Component Variants

### Custom Length

`length` also determines the number of cells. Set the keyboard `maxlength` to the same value.

```vue
<wd-password-input v-model="value" :length="4" :focused="visible" @focus="visible = true" />
<wd-keyboard v-model="value" v-model:visible="visible" :maxlength="4" />
```

## Component Styles

### Grid Spacing

`gutter` accepts a number or a string with a unit. Numbers are treated as `px`.

```vue
<wd-password-input v-model="value" :gutter="10" />
```

## Content Forms

### Plain Text Display

```vue
<wd-password-input v-model="value" :mask="false" />
```

### Prompt Information

When `error-info` is present, it takes precedence over `info`.

```vue
<wd-password-input v-model="value" info="Enter the payment password" :error-info="errorInfo" />
```

## Special Usage

### Random Keyboard

```vue
<wd-password-input v-model="value" @focus="visible = true" />
<wd-keyboard v-model="value" v-model:visible="visible" random-key-order />
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | Current password value. The component only displays it and does not modify it | `string` | `''` |
| mask | Whether to hide password content | `boolean` | `true` |
| info | Normal prompt | `string` | `''` |
| error-info | Error prompt. Takes precedence over `info` | `string` | `''` |
| gutter | Spacing between password cells. Numbers are treated as `px`. Any truthy value disables the joined border, including the string `"0"` | `number \| string` | `0` |
| length | Number of password cells | `number` | `6` |
| focused | Whether to show the cursor. Hidden when all cells are filled | `boolean` | `true` |
| custom-class | Style class for the root node | `string` | `''` |
| custom-style | Style for the root node | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| focus | Emitted on `touchstart` and forwards the original event | `Event` |

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Root-node style |

[Back to the uni-app x installation guide](/en-US/x/guide/quick-use)
