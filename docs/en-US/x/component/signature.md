---
demoUrl: /x/demo/index.html#/pages/signature/index
---

# Signature

A Canvas-based signature component that supports history, speed-simulated pressure, custom pens, a custom action area, and image export.

## Component Types

### Basic Usage

Listen for `confirm` to receive the signature result. `tempFilePath` is a data URL on Web, a cache file path on App, and a temporary file path in WeChat Mini Program.

```html
<wd-signature :export-scale="2" background-color="#ffffff" @confirm="handleConfirm" />
```

```ts
function handleConfirm(result: SignatureResult) {
  if (result.success) {
    uni.previewImage({ urls: [result.tempFilePath] })
  }
}
```

### History Records

When `enable-history` is set, the default action area displays Undo and Redo. `step` controls how many strokes are undone or restored at once.

```html
<wd-signature enable-history :step="3" background-color="#f5f5f5" />
```

## Component Variants

### Pressure Mode

`pressure` simulates line thickness from writing speed and does not read hardware pressure. `min-width`, `max-width`, and `min-speed` control the pressure range.

```html
<wd-signature pressure :height="300" />
<wd-signature pressure :height="300" :min-width="1" :max-width="6" :min-speed="1.5" />
```

### Pressure Mode Combined with History

`pressure` and `enable-history` can be used together.

```html
<wd-signature pressure enable-history :height="300" background-color="#f5f5f5" />
```

## Component Styles

### Custom Bottom Buttons

When the scoped `footer` slot is provided, it fully replaces the default action area. The slot provides clearing, confirmation, undo, restore, step state, and the history list.

```html
<wd-signature enable-history>
  <template #footer="{ clear, confirm, canUndo, canRedo, restore, revoke }">
    <wd-button size="small" :disabled="!canUndo" @click="revoke">Undo</wd-button>
    <wd-button size="small" :disabled="!canRedo" @click="restore">Redo</wd-button>
    <wd-button size="small" @click="clear">Clear</wd-button>
    <wd-button size="small" @click="confirm">Confirm</wd-button>
  </template>
</wd-signature>
```

### Custom Pen

```html
<wd-signature pen-color="#0083ff" :line-width="4" />
```

In normal mode, `line-width` is the fixed line width. In pressure mode, it is the fallback line width.

### Export Settings

`file-type` supports `png` and `jpg`. `quality` is effective only for JPG. `export-scale` affects the exported pixel size and is reflected in the width and height of the `confirm` result.

```html
<wd-signature
  file-type="jpg"
  :quality="0.8"
  :export-scale="2"
  @confirm="handleConfirm"
/>
```

When `export-scale` is not positive, it falls back to `1`. Values greater than `10` are treated as `10`.

## Special Styles

### Using in Popup

After the popup layout is complete, call `init()` to measure the canvas again and redraw.

```html
<wd-popup v-model="visible" @after-enter="signatureRef?.init()">
  <wd-signature
    ref="signatureRef"
    :height="300"
    enable-history
    pressure
    background-color="#f5f5f5"
  />
</wd-popup>
```

```ts
const visible = ref(false)
const signatureRef = ref<SignatureInstance>()
```

### Landscape Signature

Android, iPhone, and HarmonyOS apps, as well as WeChat Mini Programs on phones, can open the signature pad on its own page. Set `pageOrientation: "landscape"` in that page's `style` in `pages.json`. Size the canvas using the landscape window and safe area. The iPhone app's `Info.plist` must allow landscape orientations. On iPad, the page adapts to the device orientation.

#### Web Landscape Layout

The signature pad can be placed in a parent container rotated with CSS. After the parent is rotated, pass the angle, pivot, and canvas origin through `touch-rotation`. The component converts screen touch coordinates into canvas coordinates.

```html
<wd-signature
  :width="canvasWidth"
  :height="canvasHeight"
  :touch-rotation="{
    angle: -90,
    pivotX: viewportWidth / 2,
    pivotY: viewportHeight / 2,
    originX: canvasCenterX,
    originY: canvasCenterY
  }"
/>
```

After the layout or rotation dimensions change, call `init(true)` to force a new measurement and redraw.

### Scrolling and Dimensions

`disable-scroll` prevents canvas touches from scrolling the page by default. Native App events have limited support for `preventDefault`, so this property prevents scrolling on a best-effort basis according to platform capability.

`width` defaults to `100%` and `height` defaults to `150px`. Numbers are treated as `px` values, while strings with units are used as provided.

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| pen-color | Signature pen color | `string` | `#000` |
| line-width | Normal pen width or fallback pressure width | `number` | `3` |
| confirm-text | Default confirm button text | `string` | Built-in localized text |
| clear-text | Default clear button text | `string` | Built-in localized text |
| revoke-text | Default undo button text | `string` | Built-in localized text |
| restore-text | Default restore button text | `string` | Built-in localized text |
| file-type | Exported image type | `png \| jpg` | `png` |
| quality | JPG export quality | `number` | `1` |
| export-scale | Export scale | `number` | `1` |
| disabled | Whether new strokes are blocked | `boolean` | `false` |
| height | Canvas height | `string \| number` | `150px` |
| width | Canvas width | `string \| number` | `100%` |
| background-color | Canvas background color | `string` | Transparent |
| disable-scroll | Whether to prevent canvas touches from causing scrolling on a best-effort basis | `boolean` | `true` |
| enable-history | Whether to show undo and restore in the default action area | `boolean` | `false` |
| step | Number of strokes undone or restored at once | `number` | `1` |
| undo-text | Compatibility property not consumed by the current default action area | `string` | - |
| redo-text | Compatibility property not consumed by the current default action area | `string` | - |
| pressure | Whether to enable speed-simulated pressure | `boolean` | `false` |
| max-width | Maximum pressure line width | `number` | `6` |
| min-width | Minimum pressure line width | `number` | `2` |
| min-speed | Minimum speed threshold for pressure | `number` | `1.5` |
| touch-rotation | Touch coordinate inverse-transform parameters when the parent is rotated with CSS | `SignatureTouchRotation` | - |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

`disabled` blocks new strokes only. It does not disable clearing, undo, restore, or confirmation.

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| start | Emitted when a stroke starts | Touch event |
| signing | Emitted while writing | Touch event |
| end | Emitted when a stroke ends | Touch event |
| confirm | Emitted when export completes, whether successful or not | `SignatureResult` |
| clear | Emitted when the signature is cleared | - |

## Methods

| Method | Description | Parameters |
| --- | --- | --- |
| init | Initialize or remeasure the canvas | `forceUpdate?: boolean` |
| confirm | Export the image and emit `confirm` | - |
| clear | Clear strokes and history | - |
| restore | Restore the most recently undone strokes | - |
| revoke | Undo the most recent strokes | - |

## Slots

| Name | Description | Parameters |
| --- | --- | --- |
| footer | Replace the default bottom action area | `{ clear, confirm, currentStep, revoke, restore, canUndo, canRedo, historyList }` |

## Types

### SignatureResult

| Key | Description | Type |
| --- | --- | --- |
| tempFilePath | Exported image URL, or an empty string when export fails | `string` |
| success | Whether export succeeded | `boolean` |
| width | Exported result width | `number` |
| height | Exported result height | `number` |

### SignatureTouchRotation

| Key | Description | Type |
| --- | --- | --- |
| angle | Clockwise rotation angle in `deg` | `number` |
| pivotX | Optional X coordinate of the rotation pivot in screen coordinates | `number \| undefined` |
| pivotY | Optional Y coordinate of the rotation pivot in screen coordinates | `number \| undefined` |
| originX | Optional X coordinate of the rotation pivot in canvas-local coordinates | `number \| undefined` |
| originY | Optional Y coordinate of the rotation pivot in canvas-local coordinates | `number \| undefined` |
