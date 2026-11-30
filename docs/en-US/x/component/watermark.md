---
demoUrl: /x/demo/index.html#/pages/watermark/index
---

# Watermark

Tiles text or image watermarks inside a page or local container for copyright protection, branding, or content identification.

## Component Types

### Local Text Watermark

Set the text with `content` and use `:full-screen="false"` to limit the watermark to the nearest positioned container.

```html
<view class="watermark-wrap">
  <wd-watermark :full-screen="false" content="wot-ui" />
  <wd-cell-group border>
    <wd-cell title="Notifications" center>
      <wd-switch :model-value="true" />
    </wd-cell>
  </wd-cell-group>
</view>
```

The local watermark container needs `position: relative`. Use `overflow: hidden` when the watermark should be clipped to the container boundary.

### Local Image Watermark

Set the image URL with `image` and control each image's dimensions with `image-width` and `image-height`.

```html
<view class="watermark-wrap">
  <wd-watermark
    :full-screen="false"
    image="https://wot-ui.cn/logo.svg"
    :image-width="38"
    :image-height="38"
  />
</view>
```

### Local Multi-line Text Watermark

Increase `width` and `height` so longer `content` wraps automatically inside each watermark tile.

```html
<view class="watermark-wrap">
  <wd-watermark
    :full-screen="false"
    :width="150"
    :height="150"
    content="A long watermark demonstrating automatic wrapping across multiple lines"
  />
</view>
```

## Special Styles

### Full-screen Watermark

`full-screen` defaults to `true`. Use `layout` to switch between a `grid` layout and a `staggered` layout.

```html
<wd-watermark content="wot-ui" :width="130" :height="140" layout="grid" />
<wd-watermark content="wot-ui" :width="130" :height="140" layout="staggered" />
```

A full-screen watermark leaves the normal content flow and covers the current page viewport. When a page has multiple full-screen watermarks, later instances cover earlier ones.

### Custom Z-index and Opacity

Use `opacity` for transparency and `z-index` for the watermark layer.

```html
<wd-watermark content="wot-ui" :opacity="0.4" :z-index="1200" />
```

### Platform Notes

- App uses native image tiling for SVG image URLs and SVG Data URLs. Other images are drawn with Canvas.
- WeChat Mini Program uses a Canvas snapshot in normal layout to prevent the native Canvas from sticking to an outdated position inside a scrolling container.
- App Canvas fonts preserve size, family, and weight. The platform may ignore font styles such as `italic` and `oblique`.
- If an image fails to load or draw, the watermark tile remains transparent and does not reuse the previous frame as a fallback.

## Watermark Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| content | Watermark text | `string` | `''` |
| image | Watermark image URL. Supports network images and Base64 | `string` | `''` |
| image-height | Individual image height in `px` | `number` | `100` |
| image-width | Individual image width in `px` | `number` | `100` |
| gutter-x | Horizontal spacing in `px` | `number` | `0` |
| gutter-y | Vertical spacing in `px` | `number` | `0` |
| width | Individual watermark tile width in `px` | `number` | `100` |
| height | Individual watermark tile height in `px` | `number` | `100` |
| full-screen | Whether to cover the current page viewport | `boolean` | `true` |
| color | Watermark text color | `string` | `#C9CBD4` |
| size | Watermark text size in `px` | `number` | `14` |
| font-style | Watermark font style. Optional values are `normal`, `italic`, and `oblique` | `WatermarkFontStyle` | `normal` |
| font-weight | Watermark font weight | `string \| number` | `normal` |
| font-family | Watermark font family | `string` | `PingFang SC` |
| rotate | Watermark rotation angle | `number` | `-25` |
| z-index | Watermark z-index | `number` | `1100` |
| opacity | Watermark opacity from `0` to `1`. Uses a theme token when omitted | `number` | Theme token, currently `0.6` |
| layout | Watermark layout. Optional values are `grid` and `staggered` | `WatermarkLayout` | `grid` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Watermark Events

`wd-watermark` does not emit public events.

## Watermark Slots

`wd-watermark` provides no public slots.

## Watermark Expose

`wd-watermark` exposes no public instance methods.

## Type Definitions

```ts
import type {
  WatermarkFontStyle,
  WatermarkLayout,
  WatermarkProps
} from '@/uni_modules/wot-ui-x/components/wd-watermark/types'
```
