---
demoUrl: /x/demo/index.html#/pages/badge/index
---

# Badge

Badge displays a number or status mark next to a button or icon.

## Component Types

### Display Message Count

Use `value` to display a number or text. `type` controls the color. Valid values are `primary`, `success`, `warning`, `danger`, and `info`.

```html
<wd-badge :value="12">
  <wd-button :round="false" type="info" size="small">Comments</wd-button>
</wd-badge>
<wd-badge :value="3" bg-color="green">
  <wd-button :round="false" type="info" size="small">Replies</wd-button>
</wd-badge>
<wd-badge :value="1" type="primary">
  <wd-button :round="false" type="info" size="small">Comments</wd-button>
</wd-badge>
<wd-badge :value="2" type="warning">
  <wd-button :round="false" type="info" size="small">Replies</wd-button>
</wd-badge>
```

## Component States

### Dot Type

When `is-dot` is enabled, only a dot is displayed. Dot mode takes precedence over `value` and `show-zero`.

```html
<wd-badge is-dot>Data query</wd-badge>
<wd-badge is-dot>
  <wd-button :round="false" type="info" size="small">Replies</wd-button>
</wd-badge>
```

### Display Zero Value

When `show-zero` is enabled, a badge is still displayed when the numeric `value` is `0`. The string `"0"` is already nonempty and is displayed without `show-zero`.

```html
<wd-badge :value="0" show-zero>
  <wd-button :round="false" type="info" size="small">Comments</wd-button>
</wd-badge>
<wd-badge :value="0">
  <wd-button :round="false" type="info" size="small">Replies</wd-button>
</wd-badge>
```

## Component Variants

### Badge Shape

Use `shape` to switch between circle, square, and bubble shapes.

```html
<wd-badge :value="12" shape="square">
  <wd-button :round="false" type="info" size="small">Square</wd-button>
</wd-badge>
<wd-badge :value="12" shape="bubble">
  <wd-button :round="false" type="info" size="small">Bubble</wd-button>
</wd-badge>
```

## Component Styles

### Maximum Display Value

Use `max` to limit the displayed number. Values above the maximum are displayed as `{max}+`. This property applies only to a numeric `value`.

```html
<wd-badge :value="200" :max="99">
  <wd-button :round="false" type="info" size="small">Comments</wd-button>
</wd-badge>
<wd-badge :value="200" :max="10">
  <wd-button :round="false" type="info" size="small">Replies</wd-button>
</wd-badge>
```

### Position Offset

Use `top` and `right` to adjust the badge offset. Positive values move the badge down and left respectively. Numbers are treated as `px`, while strings keep their original unit.

```html
<wd-badge :value="8" :top="-4" :right="6">
  <wd-button :round="false" type="info" size="small">Offset</wd-button>
</wd-badge>
```

## Special Styles

### Outlined Badge

Enable `border` to display a white outline.

```html
<wd-badge :value="12" border>
  <wd-button :round="false" type="primary" size="small">Outline</wd-button>
</wd-badge>
<wd-badge :value="1" border type="primary">
  <wd-button :round="false" type="danger" size="small">Outline</wd-button>
</wd-badge>
```

## Content Forms

### Custom Content

Pass a string to `value` to display text instead of a number.

```html
<wd-badge value="new">
  <wd-button :round="false" type="info" size="small">Comments</wd-button>
</wd-badge>
<wd-badge value="hot">
  <wd-button :round="false" type="info" size="small">Replies</wd-button>
</wd-badge>
```

## Attributes

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| value | Display value. Strings and numbers are not converted to equivalent types. | `string \| number` | - |
| max | Maximum display value. Values above it are displayed as `{max}+`. Applies only to a numeric `value`. | `number` | - |
| top | Vertical badge offset. Numbers are treated as `px`. | `string \| number` | - |
| right | Horizontal badge offset. Numbers are treated as `px`. | `string \| number` | - |
| is-dot | Whether to display a dot | `boolean` | `false` |
| hidden | Whether to hide the badge | `boolean` | `false` |
| type | Badge type. Valid values are `primary`, `success`, `warning`, `danger`, and `info`. | `BadgeType` | Uses the `danger` palette |
| bg-color | Background color. Takes precedence over the type background. | `string` | - |
| show-zero | Whether to display the badge when the numeric `value` is `0`. The string `"0"` is always displayed. | `boolean` | `false` |
| shape | Badge shape. Valid values are `circle`, `square`, and `bubble`. | `BadgeShape` | `circle` |
| border | Whether to display a white outline | `boolean` | `false` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Events

Badge does not declare public events.

## Slots

| Name | Description |
| --- | --- |
| default | Content wrapped by the badge. When omitted, the badge is displayed independently. |

## Methods

Badge does not expose public instance methods.
