---
demoUrl: /x/demo/index.html#/pages/divider/index
---

# Divider

Use Divider to separate content into multiple regions.

## Component Types

### Basic Usage

By default, the component renders a horizontal divider.

```html
<wd-divider />
```

### Display Text

Pass content to the default slot to display text in the middle of the divider. The slot provides `textStyle`, which should be applied to the actual text node.

```html
<wd-divider v-slot="{ textStyle }">
  <text :style="textStyle">Display text</text>
</wd-divider>
```

## Component Variants

### Content Position

Set the content position with `content-position`.

```html
<wd-divider v-slot="{ textStyle }">
  <text :style="textStyle">Center</text>
</wd-divider>
<wd-divider v-slot="{ textStyle }" content-position="left">
  <text :style="textStyle">Left</text>
</wd-divider>
<wd-divider v-slot="{ textStyle }" content-position="right">
  <text :style="textStyle">Right</text>
</wd-divider>
```

### Dashed Line

Enable `dashed` to use a dashed line.

```html
<wd-divider v-slot="{ textStyle }" dashed>
  <text :style="textStyle">Dashed divider</text>
</wd-divider>
```

## Component Styles

### Custom Render Content

The default slot accepts icons or custom nodes.

```html
<wd-divider>
  <wd-icon name="down" size="20" />
</wd-divider>
```

### Custom Text Color

Use `color` to change the text color of slot content. The value must be a concrete color. The divider itself keeps its border color and is not affected by this property.

```html
<wd-divider v-slot="{ textStyle }" color="#4d80f0">
  <text :style="textStyle">Custom color</text>
</wd-divider>
```

## Special Styles

### Vertical Divider

Enable `vertical` to render a vertical divider. The default slot is not rendered in vertical mode.

```html
<view class="inline-content">
  <text>Text</text>
  <wd-divider vertical />
  <text>Text</text>
  <wd-divider vertical dashed />
  <text>Text</text>
  <wd-divider vertical :hairline="false" />
  <text>Text</text>
  <wd-divider vertical color="#1989fa" />
  <text>Text</text>
</view>
```

```css
.inline-content {
  display: flex;
  flex-direction: row;
  align-items: center;
}
```

## Attributes

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| color | Text color of slot content. The divider color is not affected by this property. | `string` | Secondary text color |
| content-position | Content position. Valid values are `left`, `center`, and `right`. | `DividerPosition` | `center` |
| dashed | Whether to use a dashed line | `boolean` | `false` |
| vertical | Whether to display a vertical divider | `boolean` | `false` |
| hairline | Whether to use a 0.5px line | `boolean` | `true` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Events

Divider does not declare public events.

## Slots

| Name | Description | Scope |
| --- | --- | --- |
| default | Divider content. Only rendered when `vertical` is `false`. | `{ textStyle: string }` |

## Methods

Divider does not expose public instance methods.

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Style class for the root node |
