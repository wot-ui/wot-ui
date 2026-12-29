---
demoUrl: /x/demo/index.html#/pages/circle/index
---

# Circle

Circle displays a progress value from 0 to 100 and supports custom colors, gradients, direction, width, and center content.

## Component Type

### Basic Usage

Bind the current progress through `modelValue` or `v-model` and display center text with `text`. The property controls the displayed progress only and the component does not write a progress value back.

```html
<wd-circle v-model="current" :text="current + '%'" />
```

## Component Style

### Width Control

Set `stroke-width` in `px`. Without `fill`, Canvas draws half that value as the effective ring stroke width.

```html
<wd-circle v-model="current" :stroke-width="6" text="Custom width" />
```

### Color Customization

Set the progress color with `color` and the track color with `layer-color`. A string `color` is also used as the center text color unless `custom-style` sets a more specific text color.

```html
<wd-circle v-model="current" color="#F14646" layer-color="#E8F3FF" text="Custom colors" />
```

### Gradient Color

`color` also accepts an object whose 0 to 100 percentage keys define gradient stops.

```ts
const gradientColor = {
  '0': '#F14646',
  '100': '#FFFFFF'
}
```

```html
<wd-circle v-model="current" :color="gradientColor" text="Gradient" />
```

### Track Fill

When `fill` is set, the track is drawn across its full width and the track path is filled with the specified color.

```html
<wd-circle v-model="current" fill="#FFF7E8" text="Filled track" />
```

### Counter-clockwise Direction

Set `:clockwise="false"` to increase progress in the counter-clockwise direction.

```html
<wd-circle v-model="current" :clockwise="false" text="Counter-clockwise" />
```

### Size and Stroke Endpoint

Set the circle diameter with `size` and the endpoint shape with `stroke-linecap`.

```html
<wd-circle v-model="current" :size="160" stroke-linecap="butt" text="Custom size" />
```

### Center Text Style

Use `text-size` and `text-color` to customize the built-in center `text` font size and color without affecting the default slot.

```html
<wd-circle v-model="current" :text-size="16" text-color="#F14646" text="Text style" />
```

- **Built-in `text` only**: These props do not modify the default slot wrapper styles. Apply styles directly on slot nodes; on Native Vapor, `<view>` does not cascade `color` or `font-size` to child `<text>` elements.
- **Precedence**: `text-color` > `ConfigProvider` `circleTextColor` > `color` in `custom-style` > string `color` > gradient fallback `text-main`; `text-size` > `ConfigProvider` `circleTextFontSize` > default `20px`. Empty or invalid values (`0`, negative numbers, `NaN`, `Infinity`, whitespace, or unsupported units) fall back to existing defaults.
- **Units & line height**: Numeric `text-size` values default to `px`. On **App native (Android / iOS / HarmonyOS)**, per the official uni-app x `font-size` specification, only `px` and `rpx` are supported (`px` recommended); unsupported units such as `em`, `rem`, `vw`, `vh`, `vmin`, `vmax`, `%`, and `upx` do not emit an explicit `font-size` and fall back to the existing theme / `ConfigProvider` value. On **Web / Mini Program**, `px`, `rpx`, `upx`, `em`, `rem`, `vw`, `vh`, `vmin`, `vmax`, and `%` are supported. `text-color` must be a concrete color value. The default `line-height` remains `28px`. On Native Vapor, font sizes larger than `28px` may clip vertically when `line-height` is smaller than `font-size`; customize `ConfigProvider` `circleTextLineHeight` or use the default slot.

## Content Form

### Use Default Slot

When `text` is empty, use the default slot to customize the center content.

```html
<wd-circle v-model="current" :stroke-width="6">
  <text>{{ current }}%</text>
</wd-circle>
```

## Special Style

### Progress Control

The page owns `modelValue` and can update it from page events.

```ts
const current = ref(20)

function increase() {
  if (current.value < 100) current.value += 10
}
```

`speed` is the progress change per second. Values less than or equal to `0`, or greater than `1000`, disable interpolation and draw the target value directly.

When a hidden page becomes visible again, the component draws the latest target value directly and does not interpolate in the background.

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | Current progress. Rendering is limited to the 0 to 100 range | `number` | `0` |
| size | Circle diameter in `px` | `number` | `120` |
| color | Solid progress color or a gradient object keyed by 0 to 100 percentages | `string \| Record<string, string>` | `#1C64FD` |
| layer-color | Track color | `string` | `#F2F3F5` |
| fill | Track fill color | `string` | `''` |
| speed | Animation speed in progress units per second | `number` | `50` |
| text | Center text. Takes precedence over the default slot when nonempty | `string` | `''` |
| text-size | Built-in center text font size (`text` prop only); numbers default to `px` | `string \| number` | `''` |
| text-color | Built-in center text color (`text` prop only); must be a concrete color value | `string` | `''` |
| stroke-width | Progress stroke width in `px`. Without `fill`, half this value is used as the Canvas stroke width. | `number` | `18` |
| stroke-linecap | Stroke endpoint shape. Optional values are `butt`, `round`, and `square` | `StrokeLinecapType` | `round` |
| clockwise | Whether progress increases clockwise | `boolean` | `true` |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Slots

| Name | Description | Parameters |
| --- | --- | --- |
| default | Custom center content. Rendered only when `text` is empty | - |

## Platform Notes

Ring rendering depends on an asynchronous Canvas 2D context. The HBuilderX 4.85 Web runtime does not provide `uni.createCanvasContextAsync`, so the built page does not draw the ring and reports an initialization failure in the console. Use an HBuilderX V runtime that provides this API, or verify the effect on an App or WeChat Mini Program target that supports Canvas 2D.
