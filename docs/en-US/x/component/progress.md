---
demoUrl: /x/demo/index.html#/pages/progress/index
---

# Progress

Progress displays task completion percentage and supports status colors, segmented colors, built-in or external percentage text, and dynamic progress.

## Component Types

### Basic Usage

```html
<wd-progress :percentage="50" />
```

### Built-in Percentage

`percent-position.type="inner"` places the percentage inside the progress bar. `align` controls left, center, or right alignment. In `outer` mode, text stays to the right of the track and `align` does not change its position.

```html
<wd-progress :percentage="50" :percent-position="{ type: 'inner', align: 'center' }" />
```

## Component States

### Status

`status` supports `success`, `danger`, and `warning`. When text is hidden and a status exists, the component displays the status icon.

```html
<wd-progress :percentage="50" status="success" hide-text />
<wd-progress :percentage="50" status="danger" hide-text />
<wd-progress :percentage="50" status="warning" hide-text />
```

## Component Styles

### Hide Progress Text

```html
<wd-progress :percentage="50" hide-text />
```

### Modify Color

A string color applies to the entire progress track.

```html
<wd-progress :percentage="50" color="#0083ff" />
```

### Color Array

A color array without percentages switches in equally divided ranges. An object array with `percentage` switches at ascending breakpoints.

```html
<wd-progress :percentage="50" :color="['#28c76f', '#ff9f43', '#ea5455']" />
<wd-progress
  :percentage="50"
  :color="[
    { color: '#ff9f43', percentage: 30 },
    { color: '#ea5455', percentage: 60 }
  ]"
/>
```

## Special Styles

### Dynamic Control

`duration` is the number of milliseconds required for each 1% progress change. The page should limit its target value to 0 through 100.

```html
<wd-progress :percentage="percentage" :duration="30" />
<wd-button text="-10" @click="percentage = Math.max(0, percentage - 10)" />
<wd-button text="+10" @click="percentage = Math.min(100, percentage + 10)" />
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| percentage | Target percentage with a maximum of 100. Out-of-range or nonnumeric values emit a warning and are not corrected automatically | `number` | `0` |
| duration | Milliseconds required for each 1% progress change | `number` | `30` |
| color | Whole-track color, equally divided color array, or percentage-breakpoint color object array | `string \| string[] \| ProgressColor[]` | Theme progress color |
| hide-text | Whether to hide percentage text. When hidden and `status` exists, the status icon is shown | `boolean` | `false` |
| status | Progress status. Optional values are `success`, `danger`, and `warning` | `ProgressStatus` | - |
| percent-position | Percentage text position and alignment | `PercentPosition` | `{ align: 'right', type: 'outer' }` |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## ProgressColor

| Field | Description | Type |
| --- | --- | --- |
| color | Color used after the breakpoint | `string` |
| percentage | Percentage breakpoint at which the color changes | `number` |

## PercentPosition

| Field | Description | Type | Default Value |
| --- | --- | --- | --- |
| type | Percentage inside or outside the progress bar. Optional values are `inner` and `outer` | `'inner' \| 'outer'` | `outer` |
| align | Built-in percentage alignment. Optional values are `left`, `center`, and `right`. Affects only `inner` | `'left' \| 'center' \| 'right'` | `right` |

The default value of the complete `percent-position` object is `{ align: 'right', type: 'outer' }`. Passing only some fields does not automatically fill the missing fields.

## Events

`wd-progress` does not declare component events.

## Slots

`wd-progress` does not provide slots.

## Methods

`wd-progress` does not expose instance methods.
