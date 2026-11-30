---
demoUrl: /x/demo/index.html#/pages/icon/index
---

# Icon

Icon displays a built-in icon or an image. A built-in icon name renders a glyph, while an image path containing `/` renders an image.

## Component Type

### Basic Usage

Set the icon name with `name`. The name must identify one of the built-in icons. Click an example icon to view its current name.

```html
<wd-icon name="del" />
```

## Component Style

### Icon Color

Set the icon color with `color`. The color does not affect the content of an image.

```html
<wd-icon name="check-circle" color="#07c160" />
```

### Icon Size

Set the icon size with `size`. Numbers are treated as `px`, while strings may include units such as `px`.

```html
<wd-icon name="star" :size="16" />
<wd-icon name="star" :size="24" />
<wd-icon name="star" size="48px" />
```

## Special Style

### Image Icon

When `name` contains `/`, the component uses the value as an image URL and renders it with `image`.

```html
<wd-icon name="/static/logo.svg" :size="48" />
```

### Click Event

The icon root forwards click events, so it can be used for selection, navigation, and other interactions.

```html
<wd-icon name="search-line" @click="handleClick" />
```

```ts
function handleClick(event: Event) {
  console.log(event)
}
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| name | Built-in icon name or image path | `string` | `''` |
| color | Icon color. Must be a concrete color value | `string` | Theme `icon-main` |
| size | Icon font size or image size. Numbers are treated as `px` | `string \| number` | Theme `icon-font-size` |
| custom-style | Root node custom style | `string` | `''` |
| custom-class | Root node external style class | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| click | Triggered when the icon is clicked | `Event` |
