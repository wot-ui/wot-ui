---
demoUrl: /x/demo/index.html#/pages/skeleton/index
---

# Skeleton

A skeleton screen reserves space while content is loading. Start with a preset theme or build a placeholder layout with rows and columns.

## Component Types

### Basic Usage

Use `theme` to select a skeleton theme. The common themes cover text, avatars, images, and paragraphs.

::: code-group
```html
<wd-skeleton theme="avatar" />
<wd-skeleton theme="image" />
<wd-skeleton theme="text" />
<wd-skeleton theme="paragraph" />
```
:::

## Component Styles

### Grid Skeleton Screen

A non-empty `row-col` takes precedence over `theme`. Combine multiple rows and columns with `row-col` to create a grid skeleton.

::: code-group
```html
<wd-skeleton :row-col="grid" />
```
```ts
import type { SkeletonRowCol } from '@/uni_modules/wot-ui-x/components/wd-skeleton/types'

const grid: SkeletonRowCol[] = [
  [
    { width: '48px', height: '48px' },
    { width: '48px', height: '48px' },
    { width: '48px', height: '48px' },
    { width: '48px', height: '48px' },
    { width: '48px', height: '48px' }
  ],
  [
    { width: '48px', height: '16px' },
    { width: '48px', height: '16px' },
    { width: '48px', height: '16px' },
    { width: '48px', height: '16px' },
    { width: '48px', height: '16px' }
  ]
]
```
:::

### Cell Skeleton Screen

Combine avatars, rectangles, and text rows to simulate a common cell list layout.

```html
<view style="display: flex">
  <wd-skeleton :row-col="[{ size: '48px', type: 'circle' }]" />
  <wd-skeleton :custom-style="{ width: '0px', flex: 1, marginLeft: '12px' }" :row-col="[{ width: '50%' }, { width: '100%' }]" />
</view>
<view style="display: flex; margin-top: 20px">
  <wd-skeleton :row-col="[{ size: '48px', type: 'rect' }]" />
  <wd-skeleton :custom-style="{ width: '0px', flex: 1, marginLeft: '12px' }" :row-col="[{ width: '50%' }, { width: '100%' }]" />
</view>
```

### Image Combination Skeleton Screen

Use `row-col` to create custom placeholders for image cards and mixed text-image layouts.

```html
<wd-skeleton :row-col="[{ height: '171px' }, 1, { width: '107px' }, [{ width: '93px' }, { width: '32px', marginLeft: '41px' }]]" />
<wd-skeleton :custom-style="{ marginTop: '20px' }" :row-col="[{ height: '171px' }, 1, { width: '107px' }, [{ width: '93px' }, { width: '32px', marginLeft: '41px' }]]" />
```

## Special Styles

### Gradient Loading Animation

Set `animation="gradient"` to enable the gradient loading animation.

```html
<wd-skeleton animation="gradient" theme="paragraph" />
```

### Flashing Loading Animation

Set `animation="flashed"` to enable the flashing loading animation.

```html
<view style="display: flex">
  <wd-skeleton :row-col="[{ size: '48px', type: 'circle' }]" />
  <wd-skeleton :custom-style="{ width: '0px', flex: 1, marginLeft: '12px' }" animation="flashed" theme="paragraph" />
</view>
```

### Slot Content

Put the real content in the default slot. The skeleton is displayed while `loading` is `true`, and the slot content is displayed after it changes to `false`.

::: code-group
```html
<wd-skeleton :row-col="grid" :loading="loading">
  <wd-grid icon-size="32px">
    <wd-grid-item icon="camera" text="Text" />
    <wd-grid-item icon="camera" text="Text" />
    <wd-grid-item icon="camera" text="Text" />
    <wd-grid-item icon="camera" text="Text" />
    <wd-grid-item icon="camera" text="Text" />
  </wd-grid>
</wd-skeleton>
```
```ts
const loading = ref(true)
```
:::

---

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| theme | Skeleton theme. Optional values are `text`, `avatar`, `paragraph`, and `image` | `SkeletonTheme` | `'text'` |
| row-col | Custom placeholder configuration for each row, including the number of rows and columns, dimensions, spacing, border radius, and placeholder type. Accepts numbers, objects, and arrays of objects | `SkeletonRowCol[]` | `[]` |
| loading | Whether to display the skeleton | `boolean` | `true` |
| animation | Animation type. Optional values are `gradient` and `flashed`. An empty string disables animation | `SkeletonAnimation` | `''` |
| custom-class | Custom class name for the root node. Arrays can contain strings, class maps, or nested arrays | `SkeletonClassValue` | `''` |
| custom-style | Custom inline style | `CSSProperties` | `{}` |

## Slots

| Name | Description |
| --- | --- |
| default | Actual content displayed after `loading` ends |

## Type Definitions

### SkeletonTheme

Optional values are `text`, `avatar`, `paragraph`, and `image`.

### SkeletonAnimation

Optional values are `gradient`, `flashed`, and an empty string.

### SkeletonRowCol Configuration Example

Each element of `row-col` represents one row. A number creates one default text placeholder column. An object creates one column, and an array of objects creates multiple columns.

| Field | Description | Type |
| --- | --- | --- |
| type | Placeholder shape. Optional values are `rect`, `circle`, and `text`. Defaults to `text` | `string` |
| size | Sets both width and height. `width` and `height` can override the corresponding values | `string \| number` |
| width, height | Placeholder width and height | `string \| number` |
| margin, marginLeft, marginRight | Margins | `string \| number` |
| borderRadius | Border radius | `string \| number` |
| background | Background shorthand | `string` |
| backgroundColor | Background color. Overrides the color in `background` | `string` |

Numeric dimension values are treated as px.

```ts
// Three rows, each containing one default text placeholder
const textRows = [1, 1, 1]

// Three rows with a custom width in the third row
const sizedRows = [1, 1, { width: '100px' }]

// The third row has two columns with different widths and a right margin
const mixedRows = [1, 1, [{ width: '50%' }, { width: '40%', marginRight: '10px' }]]
```
