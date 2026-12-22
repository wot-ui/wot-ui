---
demoUrl: /x/demo/index.html#/pages/color-picker/index
---

# ColorPicker

ColorPicker provides color selection for uni-app x Vapor with a 2D saturation-brightness palette, hue and alpha sliders, HEX/RGB/HSL input with invalid-value rollback, preset swatches, light/dark theme adaptation, and an optional popup mode with confirm/cancel actions.

> [!NOTE]
> Built with 6 two-stop hue gradient segments, flat BEM classes, and Flexbox layout without nested `var()` expressions, compatible with the HBuilderX 5.31+ baseline. Touch dragging locks propagation and default scrolling to avoid scroll conflicts inside pages or popups.

## Component Types

### Basic Mode

Set `mode="basic"` to display the color palette, hue/alpha sliders, and preset swatches.

```html
<wd-color-picker v-model="value" mode="basic" format="rgba" />
```

### Advanced Mode

The default `mode="advanced"` adds a preview swatch, HEX/channel inputs, a format switcher, and a copy button.

```html
<wd-color-picker v-model="value" mode="advanced" format="rgba" />
```

### Popup Mode

Set `popup` to open the picker inside a bottom popup. Render trigger text inside explicit `<text>` nodes for Vapor compatibility, or control visibility via `v-model:visible`, `open()`, and `close()`. Draft edits roll back on cancel or overlay close.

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
  <view class="trigger">
    <text class="trigger-text">{{ value }}</text>
  </view>
</wd-color-picker>
```

### Presets & Dark Theme

Customize swatches with `presets` and adapt automatically to light/dark themes inside `wd-config-provider`.

```html
<wd-config-provider theme="dark">
  <wd-color-picker v-model="value" :presets="presets" />
</wd-config-provider>
```

## Component States

```html
<wd-color-picker v-model="disabledColor" disabled />
<wd-color-picker v-model="readonlyColor" readonly />
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | Controlled color value (`#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `rgb()`, `rgba()`, `hsl()`, `hsla()`, `transparent`) | `string` | `'#2f65f6'` |
| title | Panel or popup title | `string` | `''` |
| format / v-model:format | Output format: `hex`, `hexa`, `rgb`, `rgba`, `hsl`, `hsla` | `ColorPickerFormat` | `'hex'` |
| formats | Switchable output formats | `ColorPickerFormat[]` | `['hex', 'hexa', 'rgb', 'rgba', 'hsl', 'hsla']` |
| mode | Panel mode: `basic` or `advanced` | `ColorPickerMode` | `'advanced'` |
| presets | Preset swatch list | `(string \| ColorPickerPreset)[]` | `defaultColorPresets` |
| preset-shape | Preset swatch shape: `square` or `circle` | `ColorPickerShape` | `'square'` |
| show-presets | Whether to display preset swatches | `boolean` | `true` |
| show-custom | Whether to display custom palette and sliders | `boolean` | `true` |
| show-alpha | Whether to enable alpha slider and alpha formats | `boolean` | `true` |
| show-preview | Whether to show current color preview (`advanced` mode) | `boolean` | `true` |
| show-input | Whether to show color/channel inputs (`advanced` mode) | `boolean` | `true` |
| show-copy | Whether to show copy button (`advanced` mode) | `boolean` | `true` |
| show-format-switch | Whether to show format switcher (`advanced` mode) | `boolean` | `true` |
| disabled | Whether disabled (inherits from `wd-form` / `wd-form-item`) | `boolean` | `false` |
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
