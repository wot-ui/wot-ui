---
demoUrl: /x/demo/index.html#/pages/layout/index
---

# Layout

Layout uses `wd-row` and `wd-col` to provide a 24-column grid with columns, offsets, gaps, main-axis alignment, and cross-axis alignment.

## Layout Capability

### Basic Usage

`wd-col` uses `span` to specify the number of grid columns occupied by the current column. The total is 24 columns.

```html
<wd-row>
  <wd-col :span="24">span: 24</wd-col>
</wd-row>
<wd-row>
  <wd-col :span="12">span: 12</wd-col>
  <wd-col :span="12">span: 12</wd-col>
</wd-row>
<wd-row>
  <wd-col :span="8">span: 8</wd-col>
  <wd-col :span="8">span: 8</wd-col>
  <wd-col :span="8">span: 8</wd-col>
</wd-row>
```

The grid controls only column width. Define backgrounds, padding, text styles, and other column content with regular classes or `custom-style`.

### Column Offset

Set `offset` to the number of grid columns used as left-side spacing. It is calculated in the same way as `span`.

```html
<wd-row>
  <wd-col :span="4">span: 4</wd-col>
  <wd-col :span="8" :offset="4">span: 8 offset: 4</wd-col>
</wd-row>
```

### Column Gap

Set the gap between columns with `gutter`, in `px`. The value cannot be less than `0`. The gap is implemented with left and right padding on adjacent columns, and the row uses matching negative margins to offset the outer spacing.

```html
<wd-row :gutter="20">
  <wd-col :span="8">span: 8</wd-col>
  <wd-col :span="8">span: 8</wd-col>
  <wd-col :span="8">span: 8</wd-col>
</wd-row>
```

### Justify Alignment

Set main-axis alignment for a row with `justify`.

```html
<wd-row justify="center">
  <wd-col :span="6">center</wd-col>
  <wd-col :span="6">center</wd-col>
</wd-row>
<wd-row justify="space-between">
  <wd-col :span="6">between</wd-col>
  <wd-col :span="6">between</wd-col>
</wd-row>
```

### Align Alignment

Set cross-axis alignment for a row with `align`.

```html
<wd-row align="middle">
  <wd-col :span="8"><view class="tall">middle</view></wd-col>
  <wd-col :span="8">middle</wd-col>
</wd-row>
<wd-row align="bottom">
  <wd-col :span="8"><view class="tall">bottom</view></wd-col>
  <wd-col :span="8">bottom</wd-col>
</wd-row>
```

## Row Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| gutter | Gap between columns, in `px`. Cannot be less than `0` | `number` | `0` |
| justify | Main-axis alignment. Optional values are `start`, `center`, `end`, `space-between`, `space-around`, and `space-evenly` | `RowJustify` | `start` |
| align | Cross-axis alignment. Optional values are `top`, `middle`, and `bottom` | `RowAlign` | `top` |
| custom-style | Root node custom style | `string` | `''` |
| custom-class | Root node external style class | `string` | `''` |

## Col Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| span | Column width in a 24-column grid | `number` | `24` |
| offset | Number of grid columns offset from the left | `number` | `0` |
| custom-style | Root node custom style | `string` | `''` |
| custom-class | Root node external style class | `string` | `''` |

## Row Slots

| Name | Description |
| --- | --- |
| default | Row content |

## Col Slots

| Name | Description |
| --- | --- |
| default | Column content |

## Usage Notes

`wd-col` reads `gutter` from its nearest `wd-row` parent. Without a `wd-row`, it renders with a `gutter` of `0`. Use nonnegative values for `span` and `offset`. A change to a negative value emits an error.

For backward compatibility, `align="top"` does not write `align-items`. The row keeps the native flex default (`stretch`). Use `middle` or `bottom` to change the cross-axis alignment, and use child sizing when top alignment is required.
