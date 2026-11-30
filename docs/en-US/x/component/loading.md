---
demoUrl: /x/demo/index.html#/pages/loading/index
---

# Loading

Loading provides circular, spinner, dots, and wave indicators with configurable color, size, direction, and text content.

## Component Type

### Type

`type` supports `circular`, `spinner`, `dots`, and `wave`.

```html
<wd-loading />
<wd-loading type="spinner" />
<wd-loading type="dots" />
<wd-loading type="wave" />
```

## Component Style

### Color

`color` must be a concrete color value. When omitted, the current theme's Loading primary color is used.

```html
<wd-loading color="#ee0a24" />
<wd-loading type="spinner" color="#ee0a24" />
```

### Size

Numbers are treated as `px`. Strings with units are used as-is.

```html
<wd-loading :size="20" />
<wd-loading size="50px" />
```

## Content Form

### Display Text

`text` displays built-in text. The default slot takes precedence over `text`.

```html
<wd-loading text="Loading..." />
<wd-loading type="spinner">
  <text>Loading...</text>
</wd-loading>
```

### Horizontal Direction

```html
<wd-loading direction="horizontal" text="Loading..." />
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| type | Indicator type. Optional values are `circular`, `spinner`, `dots`, and `wave` | `LoadingType` | `circular` |
| color | Indicator and text color. Must be a concrete color value | `string` | Theme loading color |
| size | Indicator size. Numbers are treated as `px` | `string \| number` | Theme size `28px` |
| direction | Indicator and text direction. Optional values are `horizontal` and `vertical` | `LoadingDirection` | `vertical` |
| text | Loading text. The default slot takes precedence | `string` | - |
| custom-spinner-class | Indicator external style class | `string` | `''` |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Slots

| Name | Description |
| --- | --- |
| default | Custom loading text or content. Takes precedence over `text` |

## Events

`wd-loading` does not declare component events.

## Methods

`wd-loading` does not expose instance methods.
