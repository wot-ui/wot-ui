---
demoUrl: /x/demo/index.html#/pages/notice-bar/index
---

# NoticeBar

NoticeBar displays horizontally scrolling, vertically rotating, or multi-line notification content on a page.

## Component Types

### Basic Usage

Set the text with `text` and the left icon with `prefix`.

```html
<wd-notice-bar text="This is a message prompt" prefix="exclamation-circle-fill" />
```

## Component Variants

### Type Modification

Optional values for `type` are `warning`, `info`, `danger`, and `''`.

```html
<wd-notice-bar type="warning" text="Warning notification" />
<wd-notice-bar type="info" text="Info notification" />
<wd-notice-bar type="danger" text="Danger notification" />
```

### Closable

```html
<wd-notice-bar text="Closable notification" closable />
```

## Content Forms

### Disable Scrolling

```html
<wd-notice-bar text="A longer notification message..." :scrollable="false" prefix="stop" />
```

### Using Slots

The `prefix` property takes precedence over the `prefix` slot. The `suffix` slot replaces the default close button.

```html
<wd-notice-bar :scrollable="false">
  <template #prefix>
    <wd-icon name="stop" />
  </template>
  <text>Notification content</text>
  <template #suffix>
    <text>View</text>
  </template>
</wd-notice-bar>
```

### Multi-line Display

Only in horizontal mode with `:scrollable="false"` does `wrapable` enable wrapped display.

```html
<wd-notice-bar text="A longer notification message" wrapable :scrollable="false" />
```

## Component Styles

### Custom Colors

```html
<wd-notice-bar
  text="Custom color"
  prefix="robot"
  color="#12B886"
  background-color="#F0F9EB"
/>
```

## Special Usage

### Multi-text Carousel

In horizontal mode, passing a string array to `text` makes it scroll through the items one by one and triggers `next` when switching.

```html
<wd-notice-bar :text="items" prefix="thunderbolt" @next="handleNext" />
```

```ts
const items = ['First message', 'Second message', 'Third message']

function handleNext(index: number) {
  console.log(index)
}
```

### Vertical Scrolling

After setting `direction="vertical"`, a string array scrolls item by item. With only one text item, it stays static.

```html
<wd-notice-bar direction="vertical" :text="items" :delay="3" />
```

### Click Event and Animation Reset

```ts
function handleClick({ index, text }: { index: number; text?: string }) {
  console.log(index, text)
}
```

```html
<wd-notice-bar ref="noticeBarRef" direction="vertical" :text="items" @click="handleClick" />
```

```ts
noticeBarRef.value?.reset()
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| text | Notification text; an array carousels horizontally and scrolls item by item vertically | `string \| string[]` | `''` |
| type | Notification type, optional values are `warning`, `info`, `danger`, `''` | `NoticeBarType` | `warning` |
| scrollable | Whether horizontal scrolling is enabled. In vertical mode, animation depends on the number of text items instead | `boolean` | `true` |
| delay | Waiting time before each scroll segment, in seconds; invalid or negative values are treated as `0` | `number` | `1` |
| speed | Scroll speed in `px/s` for both horizontal movement and vertical item progression; stays static when less than or equal to `0` or non-finite | `number` | `50` |
| closable | Whether to show the close button | `boolean` | `false` |
| wrapable | Whether to wrap the text; only takes effect in horizontal mode when `scrollable=false` | `boolean` | `false` |
| prefix | Left icon name, takes precedence over the `prefix` slot | `string` | `''` |
| color | Text and icon color | `string` | `''` |
| background-color | Background color | `string` | `''` |
| direction | Scroll direction, optional values are `horizontal`, `vertical` | `NoticeBarScrollDirection` | `horizontal` |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| close | Triggered when the close button is clicked | - |
| next | Triggered when switching to the next text | `index: number` |
| click | Triggered when the text content is clicked | `NoticeBarClickPayload` |

## Methods

| Method Name | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| reset | Stops and replays the animation without re-displaying closed nodes | - | `void` |

## Slots

| Name | Description | Parameters |
| --- | --- | --- |
| prefix | Custom left content; not rendered when the `prefix` property is provided | - |
| default | Horizontal notification content. Array rotations share this slot and do not receive the current item as slot scope. Ignored in vertical mode | - |
| suffix | Custom right content; replaces the default close button | - |

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Root node style class |
