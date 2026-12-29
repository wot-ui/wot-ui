# Circle

Circular progress bar component, supporting color customization, gradient colors, direction control and slot content.

## Component Type

### Basic Usage

Bind current progress through `v-model`, control center text through `text`.

```html
<wd-circle v-model="current" :text="`${current}%`" />
```

## Component Style

### Width Control

Control progress bar width through `stroke-width`.

```html
<wd-circle v-model="current" :stroke-width="6" />
```

### Color Customization

Control progress bar color through `color`, control track color through `layer-color`.

```html
<wd-circle v-model="current" color="#ee0a24" layer-color="#eee" />
```

### Gradient Color

`color` supports object format to define gradient colors.

```html
<wd-circle v-model="current" :color="gradientColor" />
```

```ts
const gradientColor = {
  '0': 'red',
  '100': 'white'
}
```

### Counter-clockwise Direction

Set `clockwise` to `false`, progress expands from counter-clockwise direction.

```html
<wd-circle v-model="current" :clockwise="false" />
```

### Size Customization

Control circle diameter through `size`.

```html
<wd-circle v-model="current" :size="120" />
```

### Center Text Style

Use `text-size` and `text-color` to customize the built-in center `text` font size and color without affecting the default slot.

```html
<wd-circle v-model="current" :text="`${current}%`" :text-size="16" text-color="#F14646" />
```

- **Built-in `text` only**: Custom content passed via the default slot is not styled by these props; apply styles directly inside your slot content.
- **Precedence**: `text-color` > `--wot-circle-text-color` / `ConfigProvider` `circleTextColor` > `color` in `custom-style` > string `color` > gradient fallback text color; `text-size` > `--wot-circle-text-font-size` / `ConfigProvider` `circleTextFontSize` > default `20px`. Empty or invalid values (`0`, negative numbers, `NaN`, `Infinity`, whitespace, or unsupported units) fall back to existing defaults.
- **Units & line height**: Numeric `text-size` values default to `px`; strings support `px`, `rpx`, `upx`, `em`, `rem`, `vw`, `vh`, `vmin`, `vmax`, and `%`. The default `line-height` remains `28px`. For larger font sizes (e.g. `> 28px`), customize `--wot-circle-text-line-height` / `ConfigProvider` `circleTextLineHeight` or use the default slot.

## Content Form

### Use Default Slot

When `text` is not passed, default slot can be used to customize center content.

```html
<wd-circle v-model="current" :stroke-width="6">
  <view style="color: red">{{ current }}%</view>
</wd-circle>
```

## Special Style

### Progress Control

```html
<wd-button type="primary" size="small" @click="doAdd">Increase</wd-button>
<wd-button type="danger" size="small" @click="doDecre">Decrease</wd-button>
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model | Current progress | number | 0 |
| size | Circle diameter, unit px | number | 120 |
| color | Progress bar color, supports string or gradient object | `string \| Record<string, string>` | `#1C64FD` |
| layer-color | Track color | string | `#F2F3F5` |
| fill | Fill color | string | - |
| speed | Animation speed, unit rate/s | number | 50 |
| text | Circle center text | string | - |
| text-size | Built-in center text font size (`text` prop only); numbers default to `px` | `string \| number` | `''` |
| text-color | Built-in center text color (`text` prop only) | string | `''` |
| stroke-width | Progress bar width, unit px | number | 18 |
| stroke-linecap | Endpoint shape, optional values are `butt`, `round`, `square` | string | round |
| clockwise | Whether to increase clockwise | boolean | true |
| custom-class | Root node custom class name | string | `''` |
| custom-style | Root node custom style | string | `''` |

## Slots

| name | Description | Parameters |
| --- | --- | --- |
| default | Custom circle center content (only displayed when `text` is empty) | - |
