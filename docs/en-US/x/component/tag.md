---
demoUrl: /x/demo/index.html#/pages/tag/index
---

# Tag

Use Tag to mark a state or summarize key content.

## Component Types

### Basic Usage

Use `type` to set different tag types.

```html
<wd-tag>Tag</wd-tag>
<wd-tag type="primary">Primary tag</wd-tag>
<wd-tag type="danger">Danger tag</wd-tag>
<wd-tag type="warning">Warning tag</wd-tag>
<wd-tag type="success">Success tag</wd-tag>
<wd-tag type="volcano">Volcano</wd-tag>
<wd-tag type="lightblue">Light blue</wd-tag>
<wd-tag type="cyan">Cyan</wd-tag>
<wd-tag type="pink">Pink</wd-tag>
<wd-tag type="purple">Purple</wd-tag>
```

## Component Variants

### Tag Size

Use `size` to set the tag size. When it is not set, the value is inherited from the Provider. The root-level default is `default`.

```html
<wd-tag type="primary" size="small">Small tag</wd-tag>
<wd-tag type="primary" size="medium">Medium tag</wd-tag>
<wd-tag type="primary">Default tag</wd-tag>
<wd-tag type="primary" size="large">Large tag</wd-tag>
<wd-tag type="primary" size="extra-large">Extra-large tag</wd-tag>
```

### Light Tag

Set `variant="light"`.

```html
<wd-tag variant="light">Tag</wd-tag>
<wd-tag type="primary" variant="light">Primary tag</wd-tag>
<wd-tag type="danger" variant="light">Danger tag</wd-tag>
```

### Plain Tag

Set `variant="plain"`.

```html
<wd-tag variant="plain">Tag</wd-tag>
<wd-tag type="primary" variant="plain">Primary tag</wd-tag>
```

### Dashed Tag

Set `variant="dashed"`. In the `plain` and `dashed` variants, `bg-color` is used as the border color.

```html
<wd-tag variant="dashed">Tag</wd-tag>
<wd-tag type="warning" variant="dashed">Warning tag</wd-tag>
```

### Text Tag

Set `variant="text"`. This variant renders only text and icons, without a background or border, so `bg-color` has no visible effect.

```html
<wd-tag variant="text">Tag</wd-tag>
<wd-tag type="success" variant="text">Success tag</wd-tag>
```

## Component Styles

### Mark Tag

Enable `mark` to use a mark style with a square upper-right corner.

```html
<wd-tag mark>Tag</wd-tag>
<wd-tag type="primary" mark>Primary tag</wd-tag>
```

### Ghost Mark Tag

Combine `mark` with `variant="plain"`.

```html
<wd-tag mark variant="plain">Tag</wd-tag>
<wd-tag type="success" mark variant="plain">Success tag</wd-tag>
```

### Round Tag

Enable `round` for fully rounded corners.

```html
<wd-tag round>Tag</wd-tag>
<wd-tag type="primary" round>Primary tag</wd-tag>
```

### Set Icon

Use `icon` to set the left icon, or customize it with the `icon` slot. The slot takes precedence over the property.

```html
<wd-tag icon="clock-circle" type="primary" mark>Tag</wd-tag>
<wd-tag type="primary" mark>
  <text>Slot</text>
  <template #icon>
    <wd-icon name="thunderbolt" size="12" color="#ffffff" />
  </template>
</wd-tag>
```

### Custom Color

Use `color` to set the text color and `bg-color` to set the background color. The `plain` and `dashed` variants use `bg-color` only as the border color. The `text` variant ignores `bg-color`.

```html
<wd-tag color="#0083ff" bg-color="#d0e8ff">Tag</wd-tag>
<wd-tag color="#f57f00" bg-color="#f57f00" variant="plain">Tag</wd-tag>
```

## Special Styles

### Closable

Enable `closable` to display a close button. Clicking it emits `close`. The component only emits the event. The application controls whether the tag is removed.

```html
<wd-tag
  v-for="(tag, index) in tags"
  :key="index"
  :type="tag.type"
  closable
  @close="removeTag(index)"
>
  {{ tag.value }}
</wd-tag>
```

```ts
import { ref } from 'vue'

const tags = ref([
  { type: 'default', value: 'Tag' },
  { type: 'primary', value: 'Common' }
])

function removeTag(index: number) {
  tags.value.splice(index, 1)
}
```

### Add Tag Dynamically

When `dynamic` is enabled, clicking the tag enters input mode. Confirming emits `confirm` with a `{ value }` payload.

```html
<wd-tag
  v-for="(tag, index) in dynamicTags"
  :key="index"
  type="primary"
  closable
  @close="removeDynamicTag(index)"
>
  {{ tag }}
</wd-tag>
<wd-tag type="primary" dynamic @confirm="addDynamicTag" />
```

```ts
import { ref } from 'vue'

const dynamicTags = ref(['Tag one', 'Tag two'])

function removeDynamicTag(index: number) {
  dynamicTags.value.splice(index, 1)
}

function addDynamicTag({ value }: { value: string }) {
  if (value) dynamicTags.value.push(value)
}
```

### Custom Add Content

The `add` slot can replace the default icon and text of the add-tag control.

```html
<wd-tag type="primary" dynamic @confirm="addDynamicTag">
  <template #add>
    <wd-icon name="pushpin" size="12" color="#ffffff" />
    <text class="tag-add-text">Custom</text>
  </template>
</wd-tag>
```

## Attributes

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| size | Tag size. Valid values are `small`, `medium`, `large`, `extra-large`, and `default`. | `TagSize` | Inherits Provider. Root-level default is `default`. |
| type | Tag type. Valid values are `default`, `primary`, `success`, `warning`, `danger`, `volcano`, `lightblue`, `cyan`, `pink`, and `purple`. | `TagType` | `default` |
| icon | Left icon name. The `icon` slot takes precedence when present. | `string` | `''` |
| closable | Whether to show a close button | `boolean` | `false` |
| dynamic | Whether this is a dynamic add-tag control | `boolean` | `false` |
| color | Text and icon color | `string` | `''` |
| bg-color | Background color. Used as the border color in the `plain` and `dashed` variants, and ignored by the `text` variant. | `string` | `''` |
| round | Whether to use fully rounded corners | `boolean` | Inherits Provider. Root-level default is `false`. |
| mark | Whether to use the mark style | `boolean` | `false` |
| variant | Tag variant. Valid values are `light`, `dark`, `plain`, `dashed`, and `text`. | `TagVariant` | Inherits Provider. Root-level default is `dark`. |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| click | Emitted when the tag is clicked | `unknown` |
| close | Emitted when the close button is clicked | `unknown` |
| confirm | Emitted when dynamic tag input is confirmed | `{ value: string }` |

## Slots

| Name | Description |
| --- | --- |
| default | Tag content |
| icon | Custom left icon. Takes precedence over the `icon` property. |
| add | Custom content for the dynamic add-tag control |

## Methods

Tag does not expose public instance methods.

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Style class for the root node |
