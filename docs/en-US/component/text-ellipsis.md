# TextEllipsis

Truncates plain text at the end when it exceeds a given number of rows, and provides expand and collapse actions.

> [!NOTE]
> The first release supports plain-text `content` and end truncation only. Start or middle truncation, rich text, and complex or multi-line `#action` slots are not supported yet.

## Component Types

### Basic Usage

Pass the text through `content`. At most 1 row is shown by default. Overflowing text ends with an ellipsis and an "Expand" action; text that fits shows no action and stays unchanged.

```html
<wd-text-ellipsis :content="text" />
```

```ts
const text = ref('Reeds fill the island, and cold sand meets the shallow stream. Twenty years later I pass the south tower again.')
```

## Component States

### Controlled Expansion

Without `expanded`, the component keeps its own expanded state. Passing a boolean through `v-model:expanded` makes it controlled: clicking the action only emits `update:expanded` and `toggle`, and the display follows `expanded`.

```html
<wd-text-ellipsis v-model:expanded="expanded" :content="text" :rows="2" @toggle="handleToggle" />
```

```ts
import type { TextEllipsisToggleEvent } from '@/uni_modules/wot-ui'

const expanded = ref(false)

function handleToggle(event: TextEllipsisToggleEvent) {
  console.log(event.expanded)
}
```

### Dynamic Content and Width

The truncation is recalculated after `content`, `rows`, action text, or `custom-style` changes. H5 detects container width changes with `ResizeObserver`. Mini programs and App only listen to window resizing, so call `measure()` after the container changes width in place.

```html
<view :style="{ width: narrow ? '60%' : '100%' }">
  <wd-text-ellipsis ref="ellipsisRef" :content="text" :rows="2" />
</view>
<wd-button size="small" variant="plain" @click="switchWidth">Switch width</wd-button>
```

```ts
import { nextTick, ref } from 'vue'
import type { TextEllipsisInstance } from '@/uni_modules/wot-ui'

const narrow = ref(false)
const ellipsisRef = ref<TextEllipsisInstance>()

async function switchWidth() {
  narrow.value = !narrow.value
  await nextTick()
  ellipsisRef.value?.measure()
}
```

## Component Variants

### Multiple Rows

Set the maximum number of collapsed rows with `rows`. Values below 1 or non-numeric values are treated as 1, and decimals are rounded down.

```html
<wd-text-ellipsis :content="text" :rows="3" />
```

### Custom Action Text

Set the action text with `expand-text` and `collapse-text`. Localized text is used when they are not set.

```html
<wd-text-ellipsis :content="text" :rows="2" expand-text="View all" collapse-text="Hide" />
```

### Expand Only or Ellipsis Only

With `collapse-text=""`, no collapse action is shown after expanding. With `expand-text=""`, only the ellipsis is shown and the text cannot be expanded.

```html
<wd-text-ellipsis :content="text" :rows="2" collapse-text="" />
<wd-text-ellipsis :content="text" :rows="2" expand-text="" />
```

## Component Styles

### Custom Style

Adjust the font size, line height, and color with `custom-style` or the CSS variables below. The truncation is recalculated from the actual layout.

```html
<wd-text-ellipsis :content="text" :rows="2" custom-style="font-size: 16px; line-height: 26px; color: #4d5260;" />
```

## Special Styles

### Custom Action Slot

The `#action` slot replaces the content of the expand and collapse action and receives `{ expanded }`. The slot content shares a line with the ellipsis, so only short plain text is supported. The slot is rendered once, and the component reserves its measured width in the candidate text.

```html
<wd-text-ellipsis :content="text" :rows="2">
  <template #action="{ expanded }">{{ expanded ? 'Less ▴' : 'More ▾' }}</template>
</wd-text-ellipsis>
```

### Emoji, Long Words, and Line Breaks

Truncation only happens at grapheme cluster boundaries: ZWJ sequences, skin tones, flags, keycaps, and letters with combining marks are never split. Trailing whitespace at the cut is removed so the ellipsis follows visible text, and line breaks in the original text are kept.

When the runtime lacks `Intl.Segmenter`, the component falls back to a built-in subset of the rules: Indic conjuncts may be split. If the runtime also does not support Unicode property escapes in regular expressions, only common combining marks are recognized, so marks in scripts such as Tibetan or Bengali may also be separated from the preceding character.

```html
<wd-text-ellipsis content="A family 👨‍👩‍👧‍👦 builds a sandcastle, people cheer 👍🏽, and café or naïve stay whole." :rows="2" />
```

## Measurement and Platforms

- The component measures the heights of the full text, a `rows`-line reference, and candidate truncations in hidden nodes of the same width. It probes candidates in batches and narrows the range each round to find the longest prefix that fits. Each round reads all candidates with one `uni.createSelectorQuery` call.
- When the content or width changes quickly, or the component unmounts, unfinished measurements are discarded and never write a stale truncation.
- When the container is too narrow for the ellipsis and the action to fit in `rows` lines, the collapsed state shows only the action, clamped to `rows` lines, and the action can still be clicked to expand. If the action is wider than the container, the part outside the container is clipped.
- When the container width is 0 (for example inside a hidden tab or popup), the component does not guess: it keeps the row-clamped display and shows no action. H5 calculates once the container gets a width. Mini programs and App calculate when the node enters the viewport or the window resizes, and you can also call `measure()`.
- Without `uni.createSelectorQuery`, the full text is shown with no action. Server-side rendering outputs the row-clamped display, and the truncation is calculated after the client mounts.
- Clicking the action does not bubble to outer nodes. On H5 the action has button semantics: it can be focused with Tab and toggled with Enter or Space, and focus stays on the same action after toggling.

## Attributes

| Name | Description | Type | Default |
| --- | --- | --- | --- |
| content | Text content, plain text only | `string` | `''` |
| rows | Maximum rows when collapsed; values below 1 or non-numeric values are treated as 1, and decimals are rounded down | `number` | `1` |
| expand-text | Expand action text; localized text is used when not set, and an empty string hides the expand action | `string` | - |
| collapse-text | Collapse action text; localized text is used when not set, and an empty string hides the collapse action after expanding | `string` | - |
| expanded / v-model:expanded | Whether the text is expanded; a boolean makes it controlled, and the component manages the state when not set | `boolean` | - |
| custom-class | Custom class of the root node | `string` | `''` |
| custom-style | Custom style of the root node | `string` | `''` |

## Events

| Event | Description | Parameters |
| --- | --- | --- |
| toggle | Emitted when clicking the action or calling `toggle` requests a state change, including in controlled mode | `{ expanded: boolean }` |
| update:expanded | Emitted when a state change is requested, used by `v-model:expanded` | `boolean` |

## Slots

| Name | Description | Scope |
| --- | --- | --- |
| action | Custom content of the expand and collapse action, short plain text only | `{ expanded: boolean }` |

## Methods

| Method | Description | Parameters |
| --- | --- | --- |
| toggle | Toggles the expanded state, or inverts it when called without arguments; no event is emitted when the state does not change | `(expanded?: boolean)` |
| measure | Measures the container width again and recalculates the truncation; the returned Promise resolves when the latest measurement finishes or the component unmounts. If a newer measurement replaces it midway, it waits for the newer one to finish | - |

## CSS Variables

Override via `wd-config-provider` `theme-vars` or CSS custom properties. Call `measure()` after changing the font size or line height at runtime.

| Variable | Default | Description |
| --- | --- | --- |
| `--wot-text-ellipsis-color` | `$text-main` | Text color |
| `--wot-text-ellipsis-font-size` | `$typography-body-size-main` | Font size |
| `--wot-text-ellipsis-line-height` | `$typography-body-line-height-size-main` | Line height |
| `--wot-text-ellipsis-action-color` | `$primary-6` | Expand and collapse action text color |
