---
demoUrl: /x/demo/index.html#/pages/gap/index
---

# Gap

Gap adds spacing to page layouts. It can replace `margin` or `padding` and can also reserve space for a bottom safe area.

## Component Types

### Basic Usage

By default, the component renders a transparent gap with a height of `14px`.

```html
<wd-gap />
```

## Component Variants

### Custom Background Color

Set the background color with `bg-color`.

```html
<wd-gap bg-color="#4d80f0" />
```

### Custom Height

Set the height with `height`. Numbers are treated as `px`, while strings keep their original unit.

```html
<wd-gap bg-color="#4d80f0" height="120rpx" />
<wd-gap bg-color="#4d80f0" :height="24" />
```

## Component Styles

### Custom Class Name

Extend the appearance with the `custom-class` external style class.

```html
<wd-gap custom-class="custom-gap" />
```

```css
.custom-gap {
  padding-bottom: 120rpx;
  background-color: #34d19d;
}
```

## Special Styles

### Bottom Safe Area

When `safe-area-bottom` is enabled, the bottom safe-area inset is added in addition to the configured height. This is useful below fixed bottom regions.

```html
<wd-gap safe-area-bottom height="0" />
```

## Attributes

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| height | Gap height. Numbers are treated as `px`; strings keep their original unit. | `string \| number` | `14` |
| bg-color | Background color | `string` | Transparent |
| safe-area-bottom | Whether to add the bottom safe-area inset | `boolean` | `false` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Events

Gap does not declare public events.

## Slots

Gap does not provide slots.

## Methods

Gap does not expose public instance methods.
