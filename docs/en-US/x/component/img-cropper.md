---
demoUrl: /x/demo/index.html#/pages/img-cropper/index
---

# ImgCropper

Creates a cropped result at a specified ratio from a local image. Supports dragging, touch zooming, and rotation.

## Component Type

### Basic Usage

After selecting an image, pass its path to `img-src` and open the component through `v-model`. After confirmation, `confirm` provides a temporary path and the output pixel dimensions. When the page uses a vertical `scroll-view`, place the cropper layer and scrolling area at the same page-root layer as shown in the complete example, and pause background scrolling with the page scroll lock.

::: code-group

```html [vue]
<wd-button text="Choose image" @click="chooseImage" />
<wd-img v-if="result" round width="100px" height="100px" :src="result" />
<wd-img-cropper v-model="show" :img-src="source" @confirm="handleConfirm" />
```

```ts [ts]
import { ref } from 'vue'
import type { ImgCropperResult } from '@/uni_modules/wot-ui-x/components/wd-img-cropper/types'

const show = ref(false)
const source = ref('')
const result = ref('')

function chooseImage() {
  uni.chooseImage({
    count: 1,
    success: (res) => {
      const path = (res.tempFilePaths as string[])[0]
      if (!path) return
      source.value = path
      show.value = true
    }
  })
}

function handleConfirm({ tempFilePath }: ImgCropperResult) {
  result.value = tempFilePath
}
```

:::

## Component Configuration

### Custom Crop Ratio

`aspect-ratio` accepts the `width:height` format.

#### 3:2 Suitable for Photography

```html
<wd-img-cropper v-model="show" :img-src="source" aspect-ratio="3:2" @confirm="handleConfirm" />
```

#### 16:9 Film Ratio

```html
<wd-img-cropper v-model="show" :img-src="source" aspect-ratio="16:9" @confirm="handleConfirm" />
```

#### 16:10 Widescreen Ratio

```html
<wd-img-cropper v-model="show" :img-src="source" aspect-ratio="16:10" @confirm="handleConfirm" />
```

## Special Usage

### Upload After Cropping

Save the cropped result in `confirm`, let the user preview it, and then submit it to the application's upload service. App and WeChat Mini Program export temporary files whose paths can be passed to `uni.uploadFile`. Web exports a data URL, which can be converted to a Blob and sent with `FormData` according to the server API.

The public example sends a cropped image to the sample service only after the user clicks "Upload to MockAPI". Application projects should provide their own upload URL.

```ts
function uploadFile(filePath: string, uploadUrl: string) {
  uni.uploadFile({
    url: uploadUrl,
    filePath,
    name: 'file'
  })
}
```

```ts
async function uploadDataUrl(dataUrl: string, uploadUrl: string) {
  const blob = await (await fetch(dataUrl)).blob()
  const body = new FormData()
  body.append('file', blob, blob.type === 'image/jpeg' ? 'crop.jpg' : 'crop.png')
  const response = await fetch(uploadUrl, { method: 'POST', body })
  return response.ok
}
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model | Whether the cropper is open | `boolean` | `false` |
| img-src | Image URL to crop | `string` | `''` |
| img-width | Initial image width. Supports numbers and strings such as `300`, `300px`, and `30%` | <code>number &#124; string</code> | `''` |
| img-height | Initial image height. Unit rules are the same as `img-width`. When only one dimension is supplied, the other is inferred from the original ratio | <code>number &#124; string</code> | `''` |
| disabled-rotate | Hides the rotate button and disables `setRotate` | `boolean` | `false` |
| export-scale | Multiplier between exported pixels and the crop box's logical size. Invalid values fall back to `1`, and finite positive values are capped at `10` | `number` | `2` |
| max-scale | Maximum zoom multiplier. The effective minimum zoom must still cover the crop box. Invalid values remove the upper limit | `number` | `3` |
| cancel-button-text | Cancel button text. An empty value uses the current locale text | `string` | Current locale (`Cancel` in English) |
| confirm-button-text | Confirm button text. An empty value uses the current locale text | `string` | Current locale (`OK` in English) |
| quality | JPEG quality in the `(0, 1]` range. PNG ignores this value, and invalid or out-of-range values are treated as `1` | `number` | `1` |
| file-type | Export format. `jpeg` and `jpg` are equivalent | `ImgCropperFileType` | `png` |
| aspect-ratio | Crop box width-to-height ratio. Each invalid side falls back to `1`, so `3:0` becomes `3:1` | `string` | `1:1` |
| custom-style | Root node style | `string` | `''` |
| custom-class | Root node style class | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| confirm | Emitted after a successful export, after which the cropper closes | `ImgCropperResult`, containing `tempFilePath`, `width`, and `height` |
| cancel | Emitted when Cancel is clicked | - |
| imgloaderror | Emitted when the native image fails to load or its source information cannot be read | Platform error event or `{ src: string }` |
| imgloaded | Emitted when the native image finishes loading | Platform load event, typed as `unknown` |
| error | Emitted when generating the cropped result fails | `ImgCropperErrorPayload` |
| update:modelValue | Updates the bound value when the cropper requests a close | `false` |

`ImgCropperErrorPayload` contains `stage`, `code`, `message`, and an optional `src`. The type accepts the `load` and `export` stages. Image loading events are reported through `imgloaderror`, while read and encoding errors during confirmation are reported through `error`.

## Methods

After the cropper opens, call instance methods through `ref<ImgCropperInstance>()`.

| Method | Description | Type |
| --- | --- | --- |
| setRotate | Sets an absolute angle rounded to the nearest 90°. Passing `0` is ignored. Use `resetImg` to restore the initial angle | `(angle: number) => void` |
| resetImg | Restores the initial zoom, angle, and position | `() => void` |
| revertIsAnimation | Sets the transition animation. When enabled, it automatically resets after about 300ms | <code>(animation: boolean &#124; { value: boolean }) =&gt; void</code> |

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Cropper layer root node |

The component includes the controls and canvas. Remote image export depends on each platform's image reading capabilities, and remote Web sources must allow cross-origin reads.
