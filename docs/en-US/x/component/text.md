---
demoUrl: /x/demo/index.html#/pages/text/index
---

# Text

Text displays text information and supports theme colors, date, phone number, name, and price formatting, line limits, and prefix and suffix slots.

## Component Types

### Basic Usage

Pass text content through `text`. The number `0` is displayed normally.

```html
<wd-text :text="text" />
```

```ts
const text = ref('Reeds fill the island, and cold sand meets the shallow stream.')
```

### Set Theme

Set the text color with `type`. Optional values are `default`, `primary`, `success`, `warning`, and `error`.

```html
<wd-text type="primary" text="Primary" />
<wd-text type="error" text="Error" />
<wd-text type="success" text="Success" />
<wd-text type="warning" text="Warning" />
<wd-text text="Default" />
```

### Mode

Format text with `mode`. Optional values are `text`, `date`, `phone`, `name`, and `price`.

```html
<wd-text text="18888888888" mode="phone" />
<wd-text text="Alex Morgan" mode="name" />
<wd-text text="1719976636911" mode="date" />
```

### Price

`mode="price"` keeps two decimal places and adds thousands separators.

```html
<wd-text text="16354.156" mode="price" type="success" decoration="line-through" prefix="$" />
```

## Component Styles

### Custom Font Color

Override the theme color with `color`. The value must be a concrete color.

```html
<wd-text :text="text" color="#36b8c2" />
```

### Bold and Font Size

Set `bold` to enable bold text and `size` to set the font size.

```html
<wd-text :text="text" bold />
<wd-text :text="text" size="16px" />
```

### Horizontal Alignment

Use `align` to align the text, including its prefix and suffix. Omit it to keep the existing alignment. A `text-align` value in `custom-style` takes precedence.

The component needs to be wider than its text for alignment to be visible. In a flex row, give it an explicit width, as shown below.

```html
<wd-text text="Left" align="left" custom-style="width: 100%;" />
<wd-text text="Center" align="center" custom-style="width: 100%;" />
<wd-text text="Right" align="right" custom-style="width: 100%;" />
```

### Lines

`lines` accepts integers from `1` to `5`, inclusive. Overflowing text is truncated with an ellipsis.

```html
<wd-text :text="text" :lines="2" />
```

### Line Height and Text Decoration

Set the line height with `line-height` and the decoration line with `decoration`.

```html
<wd-text :text="text" :lines="2" line-height="24px" />
<wd-text :text="text" type="warning" decoration="underline" />
```

## Special Styles

### Desensitization

`format` masks values only when `mode="phone"` or `mode="name"`. The `date` and `price` modes format first and ignore `format`. Enabling `format` with `mode="text"` throws an error.

```html
<wd-text text="Alexandra Morgan" mode="name" :format="true" />
<wd-text text="18888888888" mode="phone" :format="true" />
```

### Prefix and Suffix Content

Add leading or trailing text with `prefix` and `suffix`, or use the slots of the same names.

```html
<wd-text text="12345678901" mode="phone" format prefix="Prefix" suffix="Suffix" />

<wd-text text="12345678901" mode="phone" format>
  <template #prefix>
    <text>Prefix</text>
  </template>
  <template #suffix>
    <text>Suffix</text>
  </template>
</wd-text>
```

### Click to Call

When `mode="phone"` and `call` is `true`, clicking the text calls the host-provided `uni.makePhoneCall`.

```html
<wd-text text="18888888888" mode="phone" call />
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| type | Theme type. Optional values are `default`, `primary`, `success`, `warning`, and `error` | `TextType` | `default` |
| text | Text content | `string \| number` | `''` |
| size | Font size. Must be a concrete CSS value | `string` | `''` |
| align | Horizontal alignment. Options are `left`, `center`, and `right` | `TextAlign` | - |
| mode | Text processing mode. Optional values are `text`, `date`, `phone`, `name`, and `price` | `TextMode` | `text` |
| decoration | Text decoration. Optional values are `none`, `underline`, `line-through`, and `overline` | `TextDecoration` | `none` |
| call | Whether clicking calls a phone number when `mode` is `phone` | `boolean` | `false` |
| bold | Whether to use bold text | `boolean` | `false` |
| format | Whether to mask the value. Applies to `phone` and `name`, is ignored by `date` and `price`, and throws in `text` mode | `boolean` | `false` |
| color | Text color. Must be a concrete color value | `string` | `''` |
| prefix | Prefix content | `string` | - |
| suffix | Suffix content | `string` | - |
| lines | Number of visible lines. Only integers from `1` to `5` take effect | `number` | - |
| line-height | Text line height. Must be a concrete CSS value | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |
| custom-class | Root node external style class | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| click | Triggered when the text is clicked | `Event` |

## Slots

| Name | Description |
| --- | --- |
| prefix | Prefix content |
| suffix | Suffix content |

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Root node style class |
