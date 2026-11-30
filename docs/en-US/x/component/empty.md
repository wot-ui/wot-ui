---
demoUrl: /x/demo/index.html#/pages/empty/index
---

# Empty

Empty provides a placeholder for lists, searches, network errors, and operation results.

## Content Forms

Use `icon` to set the empty-state icon or image and `tip` to set the prompt text.

```html
<wd-empty icon="no-result" tip="No search results" />
<wd-empty icon="no-wifi" tip="The network is unavailable. Check your network settings." />
<wd-empty icon="no-content" tip="No content" />
<wd-empty icon="no-collection" tip="No favorites" />
<wd-empty icon="no-comment" tip="No comments" />
<wd-empty icon="failpayment" tip="Payment failed. Please order again." />
<wd-empty icon="no-message" tip="All messages have been subscribed" />
```

## Component Styles

### Custom Size

`icon-size` accepts a number or a string with a unit. Numbers are treated as `px`.

```html
<wd-empty icon="no-result" tip="No search results" :icon-size="140" />
```

The number `0` falls back to the component's default size. The string `'0'` means `0px`.

## Special Styles

### Custom Image

When `icon` contains `/`, the value is rendered as an image path.

```html
<wd-empty icon="/static/demo/curtain/black-mao-1.png" tip="View my avatar" />
```

### Custom Image Slot

```html
<wd-empty tip="Display an icon with a slot">
  <template #image>
    <wd-icon name="sun-fill" size="100px" />
  </template>
</wd-empty>
```

### Bottom Slot

```html
<wd-empty icon="no-content" tip="There is no content">
  <template #bottom>
    <wd-button type="info" text="Reload" />
  </template>
</wd-empty>
```

## Attributes

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| icon | Empty-state icon name or image path | `string` | `empty` |
| icon-size | Icon or image size. Numbers are treated as `px`. | `string \| number` | `98px` |
| tip | Prompt text. No text node is rendered when this is empty. | `string` | `''` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Slots

| Name | Description | Parameters |
| --- | --- | --- |
| image | Custom icon or image area | - |
| bottom | Additional content below the prompt text | - |

The component does not expose public events or instance methods.

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Style class for the root node |
