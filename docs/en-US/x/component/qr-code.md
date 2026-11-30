---
demoUrl: /x/demo/index.html#/pages/qr-code/index
---

# QRCode

Generates QR codes with custom size, colors, correction level, a center logo, and PNG export.

## Notes

- The component draws with Canvas. The ability to load `logo` depends on the image capabilities of the current platform.
- Remote images require network access allowed by the target platform and must be parseable by the Canvas image loader.
- If the logo fails to load, the component emits `error` and retains the QR code itself.

## Basic Usage

### Basic QR Code

Set the QR code content with `text`.

```html
<wd-qr-code text="https://wot-ui.cn" />
```

### Custom Size

Set the logical QR code size with `size` in `px`. The value must be a finite positive number.

```html
<wd-qr-code text="https://wot-ui.cn" :size="280" />
```

### Custom Colors

Set dark modules and the light background with `color-dark` and `color-light`.

```html
<wd-qr-code text="https://wot-ui.cn" color-dark="#3c9cff" color-light="#f2f7ff" />
```

## Styles

### With Logo

Use `logo` to draw an image in the center of the QR code.

```html
<wd-qr-code text="https://wot-ui.cn" logo="https://wot-ui.cn/assets/black_mao_square.png" />
```

### Logo Style

Adjust logo dimensions with `logo-width` and `logo-height`. A fixed white backing surrounds the logo to prevent interference with QR code modules and recognition.

```html
<wd-qr-code
  text="https://wot-ui.cn"
  logo="https://wot-ui.cn/assets/black_mao_square.png"
  :logo-width="52"
  :logo-height="52"
/>
```

## Advanced Styles

### Correction Level

Set the correction level with `correct-level`. Optional values are `L`, `M`, `Q`, and `H`. Unknown values are handled as `H`.

```html
<wd-qr-code text="https://wot-ui.cn" correct-level="M" />
```

### Margin

Set the distance between the QR code and canvas edge with `margin` in `px`. The value must be at least `0` and less than `size / 2`.

```html
<wd-qr-code text="https://wot-ui.cn" :size="220" :margin="12" />
```

## Methods

### Export Image

Call `exportImage()` through a component instance. Web returns a directly displayable PNG Data URL. App and WeChat Mini Program return a local PNG path.

```html
<wd-qr-code ref="qrCodeRef" text="https://wot-ui.cn" />
<wd-button @click="handleExport">Export QR code</wd-button>
```

```ts
import { ref } from 'vue'
import type { QrCodeInstance } from '@/uni_modules/wot-ui-x/components/wd-qr-code/types'

const qrCodeRef = ref<QrCodeInstance | null>(null)

async function handleExport() {
  const path = await qrCodeRef.value?.exportImage()
  console.log(path)
}
```

Export waits for the latest drawing at call time. Invalid size or margin, missing export capability on the platform, a write failure, or component unmount causes the Promise to reject. A successfully returned path is not deleted when the component unmounts. Callers should use it before temporary files expire and clean it up as needed.

## QrCode Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| text | QR code content. An empty string draws only the light background | `string` | `''` |
| size | Logical QR code size in `px` | `number` | `200` |
| correct-level | Correction level. Optional values are `L`, `M`, `Q`, and `H` | `QrCodeCorrectLevel` | `H` |
| color-dark | Dark module color | `string` | `#000000` |
| color-light | Light background color | `string` | `#FFFFFF` |
| margin | QR code margin in `px`. Must be less than `size / 2` | `number` | `0` |
| logo | Center logo image URL | `string` | `''` |
| logo-width | Logo width in `px` | `number` | `70` |
| logo-height | Logo height in `px` | `number` | `70` |
| canvas-id | Canvas ID. When omitted, a unique ID is generated for the instance | `string` | `''` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## QrCode Events

| Event Name | Description | Callback Parameters |
| --- | --- | --- |
| click | Emitted when the QR code is clicked | `event: Event` |
| error | Emitted when Canvas initialization, encoding, drawing, or logo loading fails | `error: unknown` |

## QrCode Slots

`wd-qr-code` provides no public slots.

## QrCode Methods

| Method | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| exportImage | Waits for the latest drawing and exports the current QR code as PNG | - | `Promise<string>` |

## Type Definitions

```ts
import type {
  QrCodeCorrectLevel,
  QrCodeInstance,
  QrCodeProps
} from '@/uni_modules/wot-ui-x/components/wd-qr-code/types'
```
