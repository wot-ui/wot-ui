---
demoUrl: /x/demo/index.html#/pages/tour/index
---

# Tour

Tour guides users through page features step by step. It locates target elements, highlights their areas, and displays an explanation panel nearby.

## Component Types

### Basic Usage

Define the steps with `steps`, control visibility with `v-model`, and synchronize the current step with `v-model:current`.

```html
<view id="step1">First step</view>
<view id="step2">Second step</view>

<wd-tour
  v-model="show"
  v-model:current="current"
  :steps="steps"
  :padding="10"
  @change="handleChange"
  @finish="handleFinish"
/>
```

```ts
import type { TourStep } from '@/uni_modules/wot-ui-x'

const show = ref(false)
const current = ref(0)
const steps: TourStep[] = [
  { element: '#step1', content: 'Welcome to the guide. This is the first step.' },
  { element: '#step2', content: 'This is the second step, which introduces another feature.' }
]
```

## Component States

### Click Mask to Continue

When `click-mask-next` is enabled, clicking the mask advances to the next step.

```html
<wd-tour
  v-model="show"
  :steps="steps"
  click-mask-next
/>
```

### Close Mask

When `mask` is `false`, only the highlighted area and explanation panel remain visible.

```html
<wd-tour
  v-model="show"
  :steps="steps"
  :mask="false"
/>
```

### Missing Target Strategy

`missing-strategy` supports the following values.

| Value | Behavior |
| --- | --- |
| `stop` | Stay on the current step |
| `skip` | Try to advance to the next step. Completes the guide when the current step is the last step |
| `hide` | Close the entire guide |

When the target remains unavailable after retries or has no valid size, the component also emits `error`. The error payload includes the message and selector.

## Component Styles

### Custom Mask

Use `mask-color`, `offset`, `border-radius`, and `padding` to adjust the mask, highlight, and panel position.

```html
<wd-tour
  v-model="show"
  :steps="steps"
  mask-color="rgba(255, 0, 0, 0.6)"
  :offset="40"
  :border-radius="15"
  :padding="10"
  next-text="Next"
  prev-text="Previous"
  skip-text="Skip"
  finish-text="Finish"
/>
```

### Custom Highlight Area

The `highlight` slot receives `elementInfo`. `elementInfo` is the concrete style string calculated by the component and can be concatenated with application styles.

```html
<wd-tour v-model="show" :steps="steps">
  <template #highlight="{ elementInfo }">
    <view
      :style="elementInfo + 'border:2px dashed #F00014;box-sizing:border-box;'"
    />
  </template>
</wd-tour>
```

### Custom Content and Buttons

The `content`, `prev`, `next`, `skip`, and `finish` slots replace the explanation content and action buttons.

```html
<wd-tour
  v-model="show"
  :steps="steps"
  next-text="Continue"
  prev-text="Back"
  finish-text="Got it"
>
  <template #content>
    <view class="custom-content">
      <wd-icon name="help-circle-filled" :size="22" />
      <text>Custom guide content</text>
    </view>
  </template>
  <template #next>
    <text>Continue</text>
  </template>
  <template #finish>
    <text>Finish</text>
  </template>
</wd-tour>
```

## Special Styles

### Control Current Step

Set `current` before opening the guide to start from a specific step.

```ts
const current = ref(2)
const show = ref(true)
```

### Query Scope

Page-level targets can use selectors directly. When a target is inside a custom component scope, use `scope` to limit the query range.

```html
<wd-tour
  v-model="show"
  :steps="steps"
  :scope="scope"
/>
```

The page or container containing the target must be queryable by `uni.createSelectorQuery` and must have completed layout. After a failed lookup, the component retries at most twice for three total attempts. Only when no valid rectangle is available does it apply `missing-strategy`.

## Tour Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | Whether to show the guide | `boolean` | `false` |
| steps | Guide step list | `TourStep[]` | `[]` |
| current / v-model:current | Current step index | `number` | `0` |
| mask | Whether to show the mask | `boolean` | `true` |
| mask-color | Mask color | `string` | - |
| offset | Distance between the explanation panel and highlighted area, in `px` | `number` | `20` |
| duration | Scroll and visibility animation duration, in `ms` | `number` | `300` |
| border-radius | Corner radius of the highlighted area, in `px` | `number` | `4` |
| padding | Inner padding of the highlighted area, in `px` | `number` | `8` |
| prev-text | Previous button text | `string` | Localized text, `Previous` in English |
| next-text | Next button text | `string` | Localized text, `Next` in English |
| skip-text | Skip button text | `string` | Localized text, `Skip` in English |
| finish-text | Finish button text | `string` | Localized text, `Finish` in English |
| bottom-safety-offset | Bottom safety offset used for page-scroll calculations | `number` | `100` |
| top-safety-offset | Top safety offset used for page-scroll calculations | `number` | `0` |
| custom-nav | Whether to enable custom navigation bar mode | `boolean` | `false` |
| click-mask-next | Whether clicking the mask advances to the next step | `boolean` | `false` |
| highlight-style | Default highlighted-area style | `TourHighlightStyle` | `{}` |
| z-index | Guide layer stacking level | `number` | Theme default `999` |
| show-tour-buttons | Whether to show guide buttons | `boolean` | `true` |
| scope | Limits the selector query range | `unknown` | - |
| missing-strategy | Strategy for missing targets. Optional values are `skip`, `stop`, and `hide` | `MissingStrategy` | `'stop'` |
| custom-class | Custom class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## TourStep Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| element | Selector for the element to highlight | `string` | Required |
| content | Step explanation | `string` | Required |
| padding | Overrides the highlight padding for this step | `number` | - |
| offset | Overrides the panel spacing for this step | `number` | - |
| placement | Panel placement. Optional values are `auto`, `top`, `bottom`, `left`, and `right` | `TourPlacement` | `'auto'` |

## Tour Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| change | Emitted when the current step changes | `{ current: number }` |
| prev | Emitted when Previous is clicked | `{ prevCurrent, current, total, isElementInTop }` |
| next | Emitted when Next is clicked | `{ prevCurrent, current, total, isElementInTop }` |
| finish | Emitted when the guide is completed | `{ current, total }` |
| skip | Emitted when the guide is skipped | `{ current, total }` |
| error | Emitted when the target is still missing after retries or has no valid size | `{ message, element }` |
| update:modelValue | Emitted when visibility changes | `boolean` |
| update:current | Emitted when the current step changes | `number` |

## Tour Methods

| Method | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| handlePrev | Move to the previous step when it is not the first step | - | - |
| handleNext | Move to the next step, or complete the guide when called on the last step | - | - |
| handleFinish | Complete the guide and close it | - | - |
| handleSkip | Skip the guide and close it | - | - |

## Tour Slots

| Name | Description | Parameters |
| --- | --- | --- |
| highlight | Custom highlighted area | `{ elementInfo }` |
| content | Custom guide content | - |
| prev | Custom Previous button. Only rendered when the current step is greater than `0` | - |
| next | Custom Next button | - |
| skip | Custom Skip button | - |
| finish | Custom Finish button | - |

## Platform Notes

Tour uses public selector-query and page-scroll APIs. Target elements must be reachable in the current page or `scope` and must have a valid size when queried. When the guide layer coordinates with page scrolling, do not set `disableScroll` on the route.

[Back to the uni-app x installation guide](/en-US/x/guide/quick-use)
