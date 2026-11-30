---
demoUrl: /x/demo/index.html#/pages/bar-code/index
---

# BarCode

Generates one-dimensional barcodes with common formats, custom text and colors, and PNG export.

## Component Types

### Basic Usage

Set the barcode content with `value`. The `auto` format is used by default. A value can contain at most 128 UTF-16 code units; exceeding that limit emits `error`.

```html
<wd-bar-code value="1234567890" />
```

### Common Formats

Set the barcode format with `format`. Format names are case-sensitive.

```html
<wd-bar-code value="690123456789" format="EAN13" />
<wd-bar-code value="CODE39" format="CODE39" />
<wd-bar-code value="1234567890123" format="ITF14" />
```

### Export Image

Call `exportImage()` through a component instance. Web returns a directly displayable PNG Data URL. App and WeChat Mini Program return a local PNG path usable by `image`.

```html
<wd-bar-code ref="barCodeRef" value="1234567890" />
<wd-button icon="download" @click="handleExportImage">Export image</wd-button>
```

```ts
import { ref } from 'vue'
import type { BarCodeInstance } from '@/uni_modules/wot-ui-x/components/wd-bar-code/types'

const barCodeRef = ref<BarCodeInstance | null>(null)

async function handleExportImage() {
  const path = await barCodeRef.value?.exportImage()
  console.log(path)
}
```

## Component Variants

### Text Position

Use `text-position` to place the text above or below the barcode.

```html
<wd-bar-code value="1234567890" text-position="top" />
<wd-bar-code value="1234567890" text-position="bottom" />
```

### Text Margin

Use `text-margin` to adjust the distance between the text and barcode.

```html
<wd-bar-code value="1234567890" :text-margin="10" />
```

### Hide Text

Use `display-value` to control whether the barcode text is visible.

```html
<wd-bar-code value="1234567890" :display-value="false" />
```

## Component Style

### Custom Colors

Set the line and background colors with `line-color` and `background`. An empty `background` does not fill the background.

```html
<wd-bar-code value="1234567890" line-color="#4D80F0" background="#E0EAFF" />
```

### Custom Size

`width` is the overall width including horizontal margins. `height` is the overall height including vertical margins, bars, and text.

```html
<wd-bar-code value="1234567890" :width="260" :height="80" />
<wd-bar-code value="1234567890" :width="320" :height="50" />
<wd-bar-code value="1234567890" :height="140" />
<wd-bar-code value="1234567890" :height="60" :display-value="false" />
```

### Font Style

`font-size` sets the maximum text size. Text automatically shrinks when its width exceeds the available space. Use `font-options` for `bold`, `italic`, or `bold italic`.

```html
<wd-bar-code value="1234567890" :font-size="14" />
<wd-bar-code value="1234567890" :font-size="24" />
<wd-bar-code value="1234567890" font-options="bold italic" />
```

## Special Style

### Supported Formats

The component supports `auto`, `CODE128`, `CODE128A`, `CODE128B`, `CODE128C`, `EAN13`, `EAN8`, `UPC`, `UPCE`, `CODE39`, `ITF14`, `MSI`, `MSI10`, `MSI11`, `MSI1010`, `MSI1110`, `pharmacode`, and `codabar`.

```html
<wd-bar-code value="CODE128" format="CODE128" />
<wd-bar-code value="A123456A" format="codabar" />
```

### Special Format Sizes

Different formats have different module counts. Adjust width and height separately to keep the result legible.

```html
<wd-bar-code value="1234567" format="EAN8" :width="240" :height="140" />
<wd-bar-code value="12345678901" format="UPC" :width="280" :height="150" />
<wd-bar-code value="123456" format="UPCE" :width="220" :height="130" />
```

## BarCode Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| value | Barcode content. An empty string draws nothing, while numeric `0` is still encoded. The maximum length is 128 UTF-16 code units. | `string \| number` | Required |
| format | Barcode format | `BarCodeFormat` | `auto` |
| width | Overall barcode width. Must be a finite positive number | `number` | `200` |
| height | Overall barcode height, including margins, bars, and text | `number` | `100` |
| text | Custom display text. Uses the encoder-generated text when omitted | `string` | `''` |
| font | Text font | `string` | `monospace` |
| font-size | Maximum text size. Automatically shrinks when space is insufficient | `number` | `20` |
| font-options | Text font style. Optional values are `bold`, `italic`, and `bold italic` | `string` | `''` |
| text-margin | Spacing between the text and barcode. Must be a finite non-negative number | `number` | `2` |
| background | Background color. An empty string disables background fill | `string` | `#ffffff` |
| line-color | Line color | `string` | `#000000` |
| margin | Margin on all sides. Must be a finite non-negative number | `number` | `10` |
| margin-top | Top margin. Falls back to `margin` when omitted; an explicit `0` is preserved | `number` | - |
| margin-bottom | Bottom margin. Falls back to `margin` when omitted; an explicit `0` is preserved | `number` | - |
| margin-left | Left margin. Falls back to `margin` when omitted; an explicit `0` is preserved | `number` | - |
| margin-right | Right margin. Falls back to `margin` when omitted; an explicit `0` is preserved | `number` | - |
| display-value | Whether to display text | `boolean` | `true` |
| text-align | Text alignment. Optional values are `left`, `center`, and `right` | `BarCodeTextAlign` | `center` |
| text-position | Text position. Optional values are `bottom` and `top` | `BarCodeTextPosition` | `bottom` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## BarCode Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| valid | Emitted after each encoding validation, indicating whether the content satisfies the current format | `valid: boolean` |
| error | Emitted when encoding, drawing, or a platform capability fails | `error: unknown` |

## BarCode Slots

`wd-bar-code` provides no public slots.

## BarCode Methods

| Method | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| exportImage | Waits for the latest drawing and exports the current barcode as PNG | - | `Promise<string>` |

`exportImage()` rejects explicitly for invalid input, missing export capability on the current platform, or a write failure. A successfully returned path is not deleted when the component unmounts, so callers should clear cached or temporary files as needed.

## Type Definitions

```ts
import type {
  BarCodeFormat,
  BarCodeInstance,
  BarCodeProps,
  BarCodeTextAlign,
  BarCodeTextPosition
} from '@/uni_modules/wot-ui-x/components/wd-bar-code/types'
```
