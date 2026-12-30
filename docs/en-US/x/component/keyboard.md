---
demoUrl: /x/demo/index.html#/pages/keyboard/index
---

# Keyboard

The virtual numeric keyboard supports default, custom, and license-plate modes for entering amounts, verification codes, ID numbers, and similar values.

## Basic Usage

Clicking an input key emits `input` and then `update:modelValue`. Clicking the close button or the outside mask emits `close` and then `update:visible(false)`.

Clicking the delete key emits `delete` and then `update:modelValue` with the truncated value.

```vue
<wd-keyboard v-model="value" v-model:visible="visible" title="Enter amount" close-text="Done" />
```

## Component Types

### Keyboard with Sidebar

`custom` mode provides delete and close keys on the right and supports `extra-key`.

```vue
<wd-keyboard v-model="value" v-model:visible="visible" mode="custom" extra-key="." close-text="Done" />
```

### ID Card Keyboard

```vue
<wd-keyboard v-model="value" v-model:visible="visible" extra-key="X" />
```

### License Plate Keyboard

```vue
<wd-keyboard v-model="value" v-model:visible="visible" mode="car" auto-switch-lang />
```

## Component Variants

### License Plate Keyboard Language Control

In uncontrolled mode, `auto-switch-lang` switches the language automatically. Use `v-model:car-lang` for explicit control. A language change emits `update:carLang`.

```vue
<wd-keyboard
  v-model="value"
  v-model:visible="visible"
  v-model:car-lang="lang"
  mode="car"
/>
```

### Keyboard with Title

```vue
<wd-keyboard v-model="value" v-model:visible="visible" title="Enter a number" close-text="Done" />
```

### Keyboard with a Cancel Button

Set `cancel-text` to show a Cancel button on the left of the header in `default`, `custom`, or `car` mode. The default is empty, so the button is hidden. Cancel uses the header close button's theme styles and remains available while the right-hand Done key is loading in `custom` mode.

Cancel only requests dismissal: it emits `close`, then `update:visible(false)`, without clearing or updating the input value. If the parent controls `visible`, it still decides whether to dismiss the keyboard.

```html
<wd-cell title="Keyboard with a Cancel Button" :value="value" is-link @click="visible = true" />
<wd-keyboard v-model="value" v-model:visible="visible" title="Enter amount" cancel-text="Cancel" close-text="Done" />
```

### Use Slot for Custom Title

```vue
<wd-keyboard v-model="value" v-model:visible="visible" title="Title">
  <template #title>
    <text>Custom title</text>
  </template>
</wd-keyboard>
```

### Multiple Extra Keys

`custom` mode supports up to two extra keys.

```vue
<wd-keyboard v-model="value" mode="custom" :extra-key="['00', '.']" />
```

### Random Numeric Keyboard

`random-key-order` shuffles the order of keys 1 through 9. The `0` and delete keys remain fixed.

```vue
<wd-keyboard v-model="value" random-key-order />
```

## Special Usage

### Two-way Binding

```vue
<wd-keyboard v-model="code" v-model:visible="visible" :maxlength="6" />
```

### Show Mask Overlay

`hide-on-click-outside` controls whether the mask is rendered and whether clicking outside closes the keyboard. `modal` controls whether the mask has a dark appearance.

```vue
<wd-keyboard v-model="value" v-model:visible="visible" modal />
<wd-keyboard v-model="value" v-model:visible="visible" :modal="false" />
```

## Platform Notes

`maxlength` checks the current value before an extra key is appended, so it is a soft limit. A multi-character extra key such as `00` can still make the final value longer than the configured length. Enable `root-portal` when the keyboard must escape a page scroll container.

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model:visible | Whether to show the keyboard | `boolean` | `false` |
| v-model | Current input value | `string` | `''` |
| title | Keyboard title | `string` | - |
| mode | Keyboard mode. Optional values are `default`, `custom`, and `car` | `KeyboardMode` | `default` |
| z-index | Popup stacking level | `number` | `100` |
| maxlength | Maximum input length | `number` | `Infinity` |
| show-delete-key | Whether to show the delete key in `default` and `custom` modes. `car` mode always provides one | `boolean` | `true` |
| random-key-order | Whether to shuffle keys 1 through 9. Has no effect in `car` mode | `boolean` | `false` |
| close-text | Close-button text | `string` | - |
| cancel-text | Cancel button text on the left of the header in all modes; hidden when empty | `string` | `''` |
| delete-text | Delete-button text. Shows an icon when empty | `string` | - |
| close-button-loading | Whether to show a loading state on the `custom` mode close key | `boolean` | `false` |
| modal | Whether to use a dark mask | `boolean` | `false` |
| hide-on-click-outside | Whether clicking outside can close the keyboard and whether the mask is rendered | `boolean` | `true` |
| lock-scroll | Whether to lock page scrolling | `boolean` | `true` |
| safe-area-inset-bottom | Whether to adapt to the bottom safe area | `boolean` | `true` |
| extra-key | Extra key or keys. `default` mode accepts one, `custom` mode supports up to two, and `car` mode ignores it | `string \| string[]` | - |
| root-portal | Whether to move the popup outside the page hierarchy | `boolean` | `false` |
| v-model:car-lang | License-plate keyboard language. Optional values are `zh` and `en` | `CarKeyboardLang` | - |
| auto-switch-lang | Whether the license-plate keyboard switches language automatically | `boolean` | `false` |
| custom-class | Style class for the root node | `string` | `''` |
| custom-style | Style for the root node | `string` | `''` |

## Slots

| Name | Description |
| --- | --- |
| title | Custom title content |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| input | An input key is clicked | `string \| number` |
| delete | The delete key is clicked | - |
| close | Cancel, the close button, or the overlay is clicked | - |
| update:visible | Visibility changes | `boolean` |
| update:modelValue | Input value changes | `string` |
| update:carLang | License-plate keyboard language changes | `'zh' \| 'en'` |

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Root-node style |

[Back to the uni-app x installation guide](/en-US/x/guide/quick-use)
