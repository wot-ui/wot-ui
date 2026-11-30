---
demoUrl: /x/demo/index.html#/pages/rate/index
---

# Rate

Used to submit a rating quickly or display a rating result. It supports clicking, dragging, half selection, and clearing the rating.

## Component Types

### Basic Usage

```html
<wd-rate v-model="score" @change="handleChange" />
```

```ts
const score = ref(5)

function handleChange({ value }: { value: number }) {
  console.log(value)
}
```

Use `num` to set the maximum score. The default is `5`.

## Component States

### Read-only

The read-only state prevents clicking and dragging without changing opacity.

```html
<wd-rate v-model="score" readonly />
```

### Disabled

```html
<wd-rate v-model="score" disabled />
```

## Component Styles

### Modify Selected Color

`active-color` accepts a single color, a linear gradient, or an array of two colors. When two gradient colors are provided, the colors change at 60 percent of the total score rather than for each icon.

```html
<wd-rate
  v-model="score"
  active-color="linear-gradient(180deg, #ffee00 0%, #fab015 100%)"
/>
<wd-rate v-model="score" :active-color="segmentColors" />
```

### Modify Icons

```html
<wd-rate
  v-model="score"
  icon="Fire"
  active-icon="Fire"
  active-color="var(--wot-red-6)"
/>
<wd-rate
  v-model="score"
  icon="thumb-down-fill"
  active-icon="thumb-up-fill"
  active-color="var(--wot-green-6)"
/>
```

Icons use the built-in names or image paths available in X Icon.

### Modify Size and Spacing

```html
<wd-rate v-model="score" size="36" space="12px" />
```

## Special Styles

### Allow Half Selection

```html
<wd-rate v-model="score" allow-half />
```

### Allow Clearing Rating

Clicking the smallest valid score again clears the rating. When used with `allow-half`, clicking a half-star position can clear the rating. Dragging does not clear the rating.

```html
<wd-rate v-model="score" clearable />
<wd-rate v-model="score" clearable allow-half />
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | Current score | `string \| number \| null` | `null` |
| num | Maximum score | `number` | `5` |
| readonly | Whether read-only | `boolean` | `false` |
| size | Icon size. Numeric strings are treated as `px` values | `string` | Theme `rate-size` (`24px`) |
| space | Icon spacing. Numbers are treated as `px` values | `string \| number` | Theme `rate-item-space` (`6px`) |
| color | Inactive icon color. Gradients fall back to the first valid color | `string` | Theme `rate-color` |
| active-color | Active icon color. Supports a solid color, a gradient, or two color segments | `string \| string[]` | Theme `rate-active-color` |
| icon | Inactive icon name or image path | `string` | `'star-fill'` |
| active-icon | Active icon name or image path | `string` | `'star-fill'` |
| disabled | Whether disabled. A disabled Form or FormItem also disables the component | `boolean` | `false` |
| allow-half | Whether half selection is allowed | `boolean` | `false` |
| clearable | Whether the rating can be cleared | `boolean` | `false` |
| block | Whether to display as a block element | `boolean` | `false` |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Emitted first when a click or drag accepts a score. A same-value click also emits. When `clearable` is enabled and the minimum selection is clicked again, the emitted value is `0` | `value: number` |
| change | Emitted after `update:modelValue` for the same accepted score | `{ value: number }` |

## Slots

The component does not provide any slots.

## Platform Notes

Native App rendering does not currently support the full text-gradient effect. When a rating icon uses a gradient, the native App uses the first valid color as a solid color, while Web and Mini Program can render the gradient. Pass a solid `active-color` when the visual result must be identical across platforms.

X Icon does not currently provide custom class name prefixes or CSS icon classes. This version therefore does not include the classic version's `icon-prefix` and `css-icon` properties.
