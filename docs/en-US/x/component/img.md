---
demoUrl: /x/demo/index.html#/pages/img/index
---

# Img

The image component provides fill modes, lazy loading, loading and error placeholders, and click-to-preview behavior.

## Component Type

### Basic Usage

Use `src` to specify the image URL. Numeric dimensions are treated as px, and values with units or percentage values are also supported. A width or height of `0` preserves a zero-sized dimension.

```vue
<wd-img :width="100" :height="100" src="/static/photo.jpg" />
<wd-img width="50%" height="100px" mode="aspectFit" src="/static/photo.jpg" />
```

## Component State

### Loading Indicator

The component displays a placeholder icon while an image loads. Replace its content with the `loading` slot, or set `show-loading` to `false` to hide it. The loading placeholder is also displayed before `src` is provided.

```vue
<wd-img :width="120" :height="80" :src="imageUrl">
  <template #loading><wd-loading /></template>
</wd-img>
```

### Load Failure Indicator

Use the `error` slot to show an application-specific message, or set `show-error` to `false` to hide the failed-state placeholder. Changing `src` returns the image to the loading state.

```vue
<wd-img :width="120" :height="80" :src="imageUrl">
  <template #error><text>The image is temporarily unavailable</text></template>
</wd-img>
```

## Component Style

### Fill Mode

`mode` passes the native `image` component's fill mode. Use `aspectFit` to preserve the full image and `aspectFill` to fill the container in proportion. The exact behavior of directional modes depends on the target platform.

```vue
<wd-img :width="120" :height="80" mode="aspectFit" :src="imageUrl" />
```

### Round

Set equal width and height and enable `round` to display a circular image.

```vue
<wd-img round :width="80" :height="80" mode="aspectFill" :src="imageUrl" />
```

### Border Radius

`radius` sets the border radius. When supplied explicitly, it overrides the radius used by `round`.

```vue
<wd-img :radius="8" :width="120" :height="80" :src="imageUrl" />
```

## Special Usage

### Preview Enabled

With `enable-preview`, clicking a successfully loaded image calls the platform's `uni.previewImage`. Whether a preview opens depends on platform capabilities and the resource URL.

```vue
<wd-img width="120px" mode="widthFix" :src="imageUrl" enable-preview />
```

### Specify Preview Image

Use `preview-src` to provide a full-resolution image for a thumbnail. When omitted, `src` is previewed.

```vue
<wd-img width="120px" mode="widthFix" :src="thumbnailUrl" :preview-src="originalUrl" enable-preview />
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| src | Image URL | `string` | - |
| preview-src | Preview image URL | `string` | - |
| width | Width. Supports numbers (treated as `px`) or strings | `string \| number` | - |
| height | Height. Supports numbers (treated as `px`) or strings | `string \| number` | - |
| mode | Fill mode. Optional values are `top left`, `top right`, `bottom left`, `bottom right`, `right`, `left`, `center`, `bottom`, `top`, `heightFix`, `widthFix`, `scaleToFill`, `aspectFit`, and `aspectFill` | `ImageMode` | `scaleToFill` |
| round | Whether to display a circle | `boolean` | `false` |
| radius | Border radius. The default unit is `px` | `string \| number` | - |
| lazy-load | Whether to enable image lazy loading | `boolean` | `false` |
| enable-preview | Whether clicking the image opens a preview | `boolean` | `false` |
| show-menu-by-longpress | Whether long-pressing the image shows the Mini Program code recognition menu. Effective only on WeChat Mini Program | `boolean` | `false` |
| show-loading | Whether to show the loading placeholder, including a custom slot | `boolean` | `true` |
| show-error | Whether to show the error placeholder, including a custom slot | `boolean` | `true` |
| custom-class | Custom class name for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |
| custom-image | Custom class name for the internal `image` node | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| click | Emitted when the component root node is clicked | `event: unknown`, the platform click event |
| load | Emitted when the image loads successfully | `event: unknown`, the platform image event |
| error | Emitted when the image fails to load | `event: unknown`, the platform image event |

## Slots

| Name | Description |
| --- | --- |
| loading | Custom content displayed while the image loads |
| error | Custom content displayed after the image fails to load |
