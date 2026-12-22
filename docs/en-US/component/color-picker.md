# ColorPicker

A color selection component supporting a 2D saturation-brightness palette, hue and alpha sliders, HEX/RGB/HSL input with invalid-value rollback, preset swatches, and an optional popup mode with confirm/cancel actions.

## Component Types

### Basic Mode

Set `mode="basic"` to render a compact panel with the color palette, hue/alpha sliders, and preset swatches.

```html
<wd-color-picker v-model="value" mode="basic" format="rgba" />
```

```ts
const value = ref('rgba(255, 122, 0, 0.88)')
```

### Advanced Mode

The default `mode="advanced"` adds a color preview swatch, HEX or channel input fields (with automatic rollback on invalid input), a format switcher, and a copy action.

```html
<wd-color-picker v-model="value" mode="advanced" format="rgba" @copy="handleCopy" />
```

```ts
const value = ref('rgba(47, 101, 246, 0.92)')
function handleCopy(color: string) {
  console.log('copied:', color)
}
```

### Popup Mode

Set `popup` to display the picker inside a bottom popup. You can provide a trigger via the default slot or control visibility via `v-model:visible`, `open()`, and `close()`. Changes inside the popup stay as a draft until confirmed; canceling or tapping the overlay rolls back to the committed value.

```html
<wd-color-picker
  v-model="value"
  v-model:visible="visible"
  popup
  format="rgba"
  title="Select Color"
  @confirm="handleConfirm"
  @cancel="handleCancel"
>
  <view class="trigger">Current color: {{ value }}</view>
</wd-color-picker>
```

```ts
const value = ref('rgba(138, 43, 226, 0.9)')
const visible = ref(false)
```

### Preset Swatches

Customize preset swatches with `presets` (accepts color strings or `{ label, value }` objects). Combine with `mode="basic"` and `:show-custom="false"` for a presets-only picker.

```html
<wd-color-picker v-model="value" mode="basic" :show-custom="false" :presets="presets" />
```

```ts
const value = ref('#2f65f6')
const presets = [
  { label: 'Brand Blue', value: '#2f65f6' },
  { label: 'Vibrant Orange', value: '#ff7a00' },
  { label: 'Mint Green', value: '#28c76f' }
]
```

## Component States

### Disabled & Readonly

Set `disabled` to disable interaction (also inherits `disabled` from `wd-form` / `wd-form-item`). Set `readonly` to keep normal readability while blocking edits.

```html
<wd-color-picker v-model="disabledColor" disabled />
<wd-color-picker v-model="readonlyColor" readonly />
```

## Component Styles

### Without Alpha

Set `:show-alpha="false"` to hide the alpha slider, transparent swatch, and alpha output formats (`hexa`, `rgba`, `hsla`).

```html
<wd-color-picker v-model="value" :show-alpha="false" />
```

### Swatch Shape

Use `preset-shape` to set swatch shape to `square` or `circle`.

```html
<wd-color-picker v-model="value" mode="basic" preset-shape="circle" />
```

### Auxiliary Controls & Custom Formats

Control advanced mode widgets using `formats`, `show-preview`, `show-input`, `show-copy`, and `show-format-switch`.

```html
<wd-color-picker
  v-model="value"
  :formats="['hex', 'hexa', 'rgba']"
  :show-copy="false"
/>
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | Controlled color value, supports `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `rgb()`, `rgba()`, `hsl()`, `hsla()`, `transparent` | `string` | `'#2f65f6'` |
| title | Panel or popup title | `string` | `''` |
| format / v-model:format | Output format: `hex`, `hexa`, `rgb`, `rgba`, `hsl`, `hsla` | `ColorPickerFormat` | `'hex'` |
| formats | Switchable output formats | `ColorPickerFormat[]` | `['hex', 'hexa', 'rgb', 'rgba', 'hsl', 'hsla']` |
| mode | Picker panel mode: `basic` or `advanced` | `ColorPickerMode` | `'advanced'` |
| presets | Preset swatch list | `(string \| ColorPickerPreset)[]` | `defaultColorPresets` |
| preset-shape | Preset swatch shape: `square` or `circle` | `ColorPickerShape` | `'square'` |
| show-presets | Whether to display preset swatches | `boolean` | `true` |
| show-custom | Whether to display custom palette and sliders | `boolean` | `true` |
| show-alpha | Whether to enable alpha slider and alpha formats | `boolean` | `true` |
| show-preview | Whether to show current color preview (`advanced` mode) | `boolean` | `true` |
| show-input | Whether to show color/channel inputs (`advanced` mode) | `boolean` | `true` |
| show-copy | Whether to show copy button (`advanced` mode) | `boolean` | `true` |
| show-format-switch | Whether to show format switcher (`advanced` mode) | `boolean` | `true` |
| disabled | Whether disabled | `boolean` | `false` |
| readonly | Whether readonly | `boolean` | `false` |
| validate-event | Whether to trigger form item validation on change/confirm | `boolean` | `true` |
| popup | Whether to enable popup mode | `boolean` | `false` |
| visible / v-model:visible | Popup visibility when `popup` is `true` | `boolean` | `false` |
| confirm-button-text | Confirm button text in popup mode | `string` | `''` |
| cancel-button-text | Cancel button text in popup mode | `string` | `''` |
| before-confirm | Interceptor before confirming popup selection | `(value: string) => boolean \| Promise<boolean>` | `-` |
| close-on-click-modal | Whether clicking overlay closes and cancels popup | `boolean` | `true` |
| safe-area-inset-bottom | Whether to apply bottom safe area padding in popup mode | `boolean` | `true` |
| z-index | Popup z-index | `number` | `15` |
| root-portal | Whether to render popup outside page container | `boolean` | `false` |
| custom-class | Root custom class | `string` | `''` |
| custom-style | Root custom style | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Triggered when color updates (on confirm in popup mode) | `value: string` |
| change | Triggered when color changes (on confirm in popup mode) | `value: string` |
| customChange | Triggered when custom palette/slider/input changes (inline mode) | `value: string` |
| update:format | Triggered when switching output format | `format: ColorPickerFormat` |
| copy | Triggered after copying color value | `value: string` |
| update:visible | Triggered when popup visibility changes | `visible: boolean` |
| open | Triggered when popup opens | `-` |
| confirm | Triggered when popup confirm is clicked | `value: string` |
| cancel | Triggered when popup is canceled or closed | `-` |

## Slots

| Name | Description | Scope |
| --- | --- | --- |
| default | Custom trigger content in popup mode | `{ value, open, disabled, readonly }` |

## Methods

| Method Name | Description | Parameters |
| --- | --- | --- |
| updateRect | Re-measure palette and slider track rectangles | `-` |
| open | Open popup (when `popup` is `true`) | `-` |
| close | Close popup and roll back draft (when `popup` is `true`) | `-` |

## Types

```ts
type ColorPickerFormat = 'hex' | 'hexa' | 'rgb' | 'rgba' | 'hsl' | 'hsla'

type ColorPickerMode = 'basic' | 'advanced'

type ColorPickerShape = 'circle' | 'square'

type ColorPickerPreset = {
  label: string
  value: string
}
```
