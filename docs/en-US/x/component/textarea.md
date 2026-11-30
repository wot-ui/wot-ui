---
demoUrl: /x/demo/index.html#/pages/textarea/index
---

# Textarea

Textarea accepts multiline text. It supports clearing, character counts, automatic height, a prefix icon, and form integration.

## Component Types

### Basic Usage

```vue
<wd-textarea v-model="value" placeholder="Enter your review" />
```

## Component States

### Read-only

The read-only state uses the native disabled capability with a same-layer overlay. The content cannot be edited.

```vue
<wd-textarea v-model="value" readonly />
```

### Disabled

```vue
<wd-textarea v-model="value" disabled />
```

### Error State

```vue
<wd-textarea v-model="value" error />
```

## Component Variants

### Clear Button and Character Limit

When `show-word-limit` is enabled with a valid non-negative `maxlength`, the initial value is truncated using a UTF-16 length budget, while the displayed count is calculated in Unicode code points. The count reads the formatted value bound by the parent and is hidden while disabled or read-only.

```vue
<wd-textarea v-model="value" clearable show-word-limit :maxlength="120" />
```

### Show Clear Button on Focus

```vue
<wd-textarea v-model="value" clear-trigger="focus" clearable />
```

### Do Not Auto-focus After Clear

```vue
<wd-textarea v-model="value" :focus-when-clear="false" clearable />
```

### Auto Height

When `auto-height` is enabled, the native textarea height follows its content, and fixed-height styles no longer apply.

```vue
<wd-textarea v-model="value" auto-height />
```

## Component Styles

### Compact Layout

```vue
<wd-textarea v-model="value" compact />
```

### Prefix Icon

```vue
<wd-textarea v-model="value" prefix-icon="edit" />
```

## Special Styles

### Using with Form

```vue
<wd-form :model="formData" border>
  <wd-form-item title="Notes" prop="remark">
    <wd-textarea v-model="formData.remark" compact auto-height />
  </wd-form-item>
</wd-form>
```

## Platform Notes

`fixed`, `show-confirm-bar`, and `disable-default-padding` have native declarations only for WeChat Mini Program. `inputmode` is currently declared only for Web. `cursor-spacing` and `hold-keyboard` are not declared for Web or HarmonyOS Vapor, and `adjust-position` is not declared for Web, so applications should treat these properties as progressive enhancements.

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model | Textarea value. Input and clear operations write back a string | `string \| number` | `''` |
| placeholder | Placeholder text | `string` | Locale `textarea.placeholder` (`Please input information...` in English) |
| placeholder-style | Placeholder style | `string` | - |
| placeholder-class | Placeholder style class | `string` | `''` |
| disabled | Whether disabled | `boolean` | `false` |
| readonly | Whether read-only | `boolean` | `false` |
| maxlength | Maximum input length. A negative value means unlimited. Initial truncation also requires `show-word-limit` | `number` | `-1` |
| auto-focus | Whether to focus automatically on first render | `boolean` | `false` |
| focus | Whether to focus the textarea | `boolean` | `false` |
| auto-height | Whether the height automatically grows with content | `boolean` | `false` |
| fixed | Whether it is used in a `position: fixed` area. Declared only for WeChat Mini Program | `boolean` | `false` |
| cursor-spacing | Distance between the cursor and keyboard | `number` | `0` |
| cursor | Cursor position when focused | `number` | `-1` |
| confirm-type | Keyboard completion-button text. Optional values are `send`, `search`, `next`, `go`, and `done` | `TextareaConfirmType` | - |
| confirm-hold | Whether to keep the keyboard open after the completion button is clicked | `boolean` | `false` |
| show-confirm-bar | Whether to show the completion bar above the keyboard. Declared only for WeChat Mini Program | `boolean` | `true` |
| selection-start | Selection start when focused automatically | `number` | `-1` |
| selection-end | Selection end when focused automatically | `number` | `-1` |
| adjust-position | Whether the page moves up when the keyboard appears | `boolean` | `true` |
| disable-default-padding | Whether to remove the default iOS padding. Declared only for WeChat Mini Program | `boolean` | `false` |
| hold-keyboard | Whether to keep the keyboard open when the page is clicked while focused | `boolean` | `false` |
| inputmode | Input-mode hint. Currently declared only for Web | `TextareaInputMode` | `text` |
| clearable | Whether to show the clear button | `boolean` | `false` |
| prefix-icon | Prefix icon name | `string` | - |
| show-word-limit | Whether to show the character count. Requires `maxlength` and is hidden while disabled or read-only | `boolean` | `false` |
| error | Whether to show the error state | `boolean` | `false` |
| clear-trigger | When to show the clear button. Optional values are `focus` and `always` | `TextareaClearTrigger` | `always` |
| focus-when-clear | Whether to focus again after clearing | `boolean` | `true` |
| compact | Whether to use compact mode. Automatically enabled when omitted inside `wd-form-item` | `boolean` | - |
| custom-textarea-container-class | Style class for the textarea container | `string` | `''` |
| custom-textarea-class | Style class for the native textarea | `string` | `''` |
| custom-class | Style class for the root node | `string` | `''` |
| custom-style | Style for the root node | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Emitted after input or clear operations. An unconditional write-back also occurs once during initial mount | `string` |
| input | Emitted during input | Native input `detail` |
| focus | Textarea receives focus | Native focus `detail` |
| blur | Textarea loses focus | `{ value, cursor }` |
| clear | Clear button is clicked | - |
| confirm | Completion button is clicked | Native completion event `detail` |
| linechange | Line count changes | Native event `detail` |
| keyboardheightchange | Keyboard height changes | Native event `detail` |

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Root-node style |
| custom-textarea-container-class | Textarea-container style |
| custom-textarea-class | Native-textarea style |
| placeholder-class | Placeholder style |

[Back to the uni-app x installation guide](/en-US/x/guide/quick-use)
