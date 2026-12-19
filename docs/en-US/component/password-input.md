# PasswordInput Password Input

A grid-based password input component, suitable for payment passwords, SMS verification codes, and other scenarios. Usually used in conjunction with the [Keyboard](./keyboard.md) component.

By default, `wd-keyboard` handles entry while `wd-password-input` displays the value, cursor and hints. Enable `native-input` to use the system keyboard or paste verification codes.

## Component Type

### Basic Usage

Use with `wd-keyboard` component to achieve password input.

```html
<wd-password-input v-model="value" :focused="showKeyboard" @focus="showKeyboard = true" />
<wd-keyboard v-model="value" v-model:visible="showKeyboard" :maxlength="6" />
```

```typescript
import { ref } from 'vue'

const value = ref<string>('123')
const showKeyboard = ref<boolean>(false)
```

## Component Variants

### Custom Length

Set password digits via `length`, and synchronize setting keyboard's `maxlength`.

```html
<wd-password-input v-model="value" :length="4" :focused="showKeyboard" @focus="showKeyboard = true" />
<wd-keyboard v-model="value" v-model:visible="showKeyboard" :maxlength="4" />
```

## Component Style

### Grid Spacing

Set spacing between grids via `gutter`, default unit is `px`.

```html
<wd-password-input v-model="value" :gutter="10" :focused="showKeyboard" @focus="showKeyboard = true" />
<wd-keyboard v-model="value" v-model:visible="showKeyboard" :maxlength="6" />
```

## Content Form

### Plain Text Display

Set `mask` to `false` to display input content in plain text, suitable for SMS verification codes and other scenarios.

```html
<wd-password-input v-model="value" :mask="false" :focused="showKeyboard" @focus="showKeyboard = true" />
<wd-keyboard v-model="value" v-model:visible="showKeyboard" :maxlength="6" />
```

### Prompt Information

Set normal prompt information via `info`, and error prompts via `error-info`.

```html
<wd-password-input
  v-model="value"
  info="Password is 6 digits"
  :error-info="errorInfo"
  :focused="showKeyboard"
  @focus="showKeyboard = true"
/>
<wd-keyboard v-model="value" v-model:visible="showKeyboard" :maxlength="6" />
```

```typescript
import { ref, watch } from 'vue'

const value = ref('123')
const errorInfo = ref('')
const showKeyboard = ref(false)

watch(value, (newVal) => {
  if (newVal.length === 6 && newVal !== '123456') {
    errorInfo.value = 'Password error'
  } else {
    errorInfo.value = ''
  }
})
```

## Special Usage

### Random Keyboard

Combined with `wd-keyboard`'s `random-key-order` capability, security in numeric input scenarios can be enhanced.

```html
<wd-password-input v-model="value" :focused="showKeyboard" @focus="showKeyboard = true" />
<wd-keyboard v-model="value" v-model:visible="showKeyboard" :maxlength="6" random-key-order />
```

### Native Input

With `native-input` enabled, a transparent input over the cells accepts system keyboard input. It converts full-width digits, removes other characters and limits the result to `length` digits. When a paste event exposes clipboard text, the component appends its digits to the current value. Otherwise it uses the value returned by the platform input.

On H5, `autocomplete="one-time-code"` requests code suggestions where supported. The `mask` prop controls the cells only. The cursor follows native focus. Avoid binding `wd-keyboard` at the same time.

```html
<wd-password-input v-model="value" native-input :mask="false" :length="6" />
```

```typescript
import { ref } from 'vue'

const value = ref('')
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model | Current input value | `string` | `''` |
| mask | Whether to hide password content | `boolean` | `true` |
| info | Text prompt below input box | `string` | `''` |
| error-info | Error prompt below input box | `string` | `''` |
| gutter | Spacing between input box grids, default unit is `px` | `number \| string` | `0` |
| length | Password length | `number` | `6` |
| focused | Whether in focused state; cursor is displayed when focused, usually linked with keyboard visibility state. When `native-input` is enabled, the cursor follows native input focus instead | `boolean` | `true` |
| native-input ^($LOWEST_VERSION$) | Enable system keyboard and paste input | `boolean` | `false` |
| custom-class | Custom class name for root node | `string` | `''` |
| custom-style | Custom style for root node | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| focus | Triggered when the password input is clicked. When `native-input` is enabled, triggered when the native input receives focus | `event: Event` |
| update:modelValue ^($LOWEST_VERSION$) | Emitted when the native input value changes | `value: string` |

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Root node style |
