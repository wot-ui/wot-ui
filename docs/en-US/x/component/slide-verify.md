---
demoUrl: /x/demo/index.html#/pages/slide-verify/index
---

# SlideVerify

A sliding verification component for human verification scenarios. Releasing the slider within the tolerance range emits `success`. Releasing the slider outside the tolerance range returns it to its starting position and emits `fail`.

## Component Types

### Basic Usage

Listen for `success` and `fail` to handle verification results.

```html
<wd-slide-verify @success="handleSuccess" @fail="handleFail" />
```

```ts
const toast = useToast()

function handleSuccess() {
  toast.success('Verification passed')
}

function handleFail() {
  toast.error('Verification failed. Please try again.')
}
```

## Component States

### Disabled State

When `disabled` is set, dragging cannot start and success is not evaluated.

```html
<wd-slide-verify disabled />
```

## Component Styles

### Custom Text

Use `text` for the initial prompt and `slide-text` while dragging. The slider shows `success-text` only after the user releases it within the tolerance range. A failed or cancelled drag, or a call to `reset()`, restores the initial prompt.

The `#text` and `#success-text` slots override their matching props. If `slide-text` is omitted or empty, the slider keeps showing the initial prompt, including any `#text` slot content. Empty `text` and `success-text` values use the current locale.

```html
<wd-slide-verify text="Slide to verify" slide-text="Verifying…" success-text="Verification passed" />
```

### Custom Colors

Use `background-color` and `active-background-color` to set the base color and the color of the completed track. Use concrete color values.

```html
<wd-slide-verify background-color="#E8F4FF" active-background-color="#4D94FF" />
```

### Custom Icons

Use `icon` and `success-icon` to set built-in icon names or image paths.

```html
<wd-slide-verify icon="arrow-right" success-icon="thumb-up-fill" />
```

## Special Styles

### Custom Tolerance Range

`tolerance` defaults to `10` px. With a finite tolerance, the slider must be to the right of its starting position and within range of the target on release. Tapping or dragging back to the start emits `fail`.

A value of `0` requires the slider to reach the target precisely. Negative values, `NaN`, and negative infinity cannot pass, while positive infinity accepts any measured usable position.

```html
<wd-slide-verify :tolerance="20" />
```

### Reset Method

Call `reset()` on the component instance to return to the unverified state and allow dragging again.

```html
<wd-slide-verify ref="slideVerifyRef" />
<wd-button text="Reset" @click="slideVerifyRef?.reset()" />
```

### Remeasure Size

The component measures itself automatically when mounted. After a popup opens, a container changes from hidden to visible, or the layout changes, wait for layout to complete and then call `init()`.

```ts
await nextTick()
await slideVerifyRef.value?.init()
```

### Slot Usage

The component provides `text`, `success-text`, `icon`, and `success-icon` slots.

```html
<wd-slide-verify>
  <template #text>
    <text>Slide right to verify</text>
  </template>
  <template #success-text>
    <text>Verified</text>
  </template>
  <template #icon>
    <text>Drag</text>
  </template>
  <template #success-icon>
    <text>OK</text>
  </template>
</wd-slide-verify>
```

### CSS Icons

`css-icon` and `icon-prefix` allow `icon` and `success-icon` to be used as CSS class names. These icons depend on the consumer's global styles, and reliable matching is available only on Web and H5.

```html
<wd-slide-verify css-icon icon="i-carbon-arrow-right" success-icon="i-carbon-checkmark" />
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| tolerance | Tolerance from the target position, in `px`. Negative values, `NaN`, and negative infinity cannot pass, while positive infinity accepts any usable position | `number` | `10` |
| text | Prompt text before dragging | `string` | `''` |
| slide-text | Prompt while dragging. Defaults to the initial prompt when omitted or empty | `string` | - |
| success-text | Prompt text after successful verification | `string` | `''` |
| disabled | Whether disabled | `boolean` | `false` |
| background-color | Root node background color | `string` | Theme color |
| active-background-color | Background color of the completed track | `string` | Theme color |
| icon | Slider icon name or image path | `string` | `double-right` |
| success-icon | Success icon name or image path | `string` | `check-circle-fill` |
| icon-prefix | CSS icon class name prefix | `string` | - |
| css-icon | CSS icon switch or shared class name | `boolean \| string` | `false` |
| icon-size | Slider icon size | `string \| number` | `20px` |
| success-icon-size | Success icon size | `string \| number` | `20px` |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| success | Emitted when the slider is released within the tolerance range | - |
| fail | Emitted when the slider is released normally without reaching the target | - |

## Methods

| Method | Description | Parameters |
| --- | --- | --- |
| init | Wait for a layout change and measure the container again | - |
| reset | Reset the success state and slider position | - |

## Slots

| Name | Description |
| --- | --- |
| text | Custom content before dragging |
| success-text | Custom success content |
| icon | Custom slider icon |
| success-icon | Custom success icon |

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Root node style class |
