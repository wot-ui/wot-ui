---
demoUrl: /x/demo/index.html#/pages/cell/index
---

# Cell

Cell displays information and supports light interactions. It can be used on its own or wrapped in CellGroup to manage grouping, borders, size, and alignment.

## Component Type

### Basic Usage

```html
<wd-cell-group>
  <wd-cell title="Title" value="Content" />
  <wd-cell title="Title" label="Description" value="Content" />
</wd-cell-group>
```

### Group Title

CellGroup `title` and `value` display a leading title and trailing content. Use the slots of the same names to customize them.

Set `bg-color="transparent"` to show the page behind the group title, or pass a color such as `#4d80f0`. Child Cells keep their own backgrounds.

```html
<wd-cell-group title="Transactions" value="Content" bg-color="transparent">
  <wd-cell title="Title" value="Content" />
  <wd-cell title="Title" label="Description" value="Content" />
</wd-cell-group>
```

## Component State

### Click Feedback

`clickable` enables pressed feedback and allows `click`. `is-link` also displays an arrow, enables pressed feedback, and allows navigation.

```html
<wd-cell title="Clickable" value="Content" clickable @click="handleClick" />
```

```ts
function handleClick() {
  uni.showToast({ title: 'Clicked', icon: 'none' })
}
```

## Component Variant

### Placeholder

`placeholder` is displayed only when `value` is empty and the default slot is absent.

```html
<wd-cell-group>
  <wd-cell title="Username" placeholder="Enter a username" />
  <wd-cell title="Phone" value="188****8888" placeholder="Enter a phone number" />
  <wd-cell title="Left aligned" placeholder="Enter content" value-align="left" />
  <wd-cell title="Centered" placeholder="Enter content" value-align="center" />
</wd-cell-group>
```

### Page Navigation

Navigation runs only when `is-link` is `true` and `to` has a value. When `replace` is `true`, the component calls `uni.redirectTo`. Otherwise, it calls `uni.navigateTo`.

```html
<wd-cell title="Help and feedback" is-link to="/pages/help/index" />
<wd-cell title="Settings" is-link to="/pages/settings/index" replace />
```

### Arrow Direction

`arrow-direction` takes effect only when `is-link` is `true`.

```html
<wd-cell title="Arrow up" is-link arrow-direction="up" />
<wd-cell title="Arrow down" is-link arrow-direction="down" />
<wd-cell title="Arrow left" is-link arrow-direction="left" />
<wd-cell title="Default arrow" is-link />
```

## Component Style

### Icons

Use `prefix-icon` and `suffix-icon` to display built-in icons or images. Set their size with `icon-size`.

```html
<wd-cell title="Settings" value="Content" prefix-icon="settings" />
<wd-cell title="Image" value="Content" prefix-icon="/static/logo.svg" />
```

Use the `prefix` and `suffix` slots to completely customize the icon areas.

```html
<wd-cell title="Custom prefix" value="Content">
  <template #prefix>
    <image src="/static/logo.svg" />
  </template>
</wd-cell>
```

### Large Size

```html
<wd-cell size="large" title="Title" value="Content" />
```

### Vertical Center

```html
<wd-cell title="Title" value="Content" center />
```

### Rounded Card Style

```html
<wd-cell-group insert>
  <wd-cell title="Title" value="Content" />
  <wd-cell title="Title" label="Description" value="Content" />
</wd-cell-group>
```

## Special Style

### Border

CellGroup `border` controls its outer border and the inherited inner borders of child Cells. When a Cell does not set `border`, it inherits CellGroup. The first child Cell does not draw an inner border. An explicit Cell value takes precedence.

```html
<wd-cell-group title="Transactions" border>
  <wd-cell title="Title" value="Content" />
  <wd-cell title="Title" :border="false" value="Content" />
</wd-cell-group>
```

### Form Properties

```html
<wd-cell-group border>
  <wd-cell title="Required" required>
    <wd-rate v-model="rate" />
  </wd-cell>
  <wd-cell title="Asterisk on the right" required asterisk-position="end">
    <wd-rate v-model="rateRight" />
  </wd-cell>
  <wd-cell title="Vertical layout" layout="vertical" required>
    <wd-slider v-model="slider" />
  </wd-cell>
</wd-cell-group>
```

### Set Title Width

`title-width` accepts a string or number. Numbers are treated as `px`, and an explicit `0` is preserved.

```html
<wd-cell title="Title" title-width="200px" label="Description" value="Content" />
```

### Content Ellipsis

```html
<wd-cell title="Normal" value="This is a long piece of text content" />
<wd-cell title="Ellipsis" value="This is a long piece of text content" ellipsis />
<wd-cell title="Left aligned ellipsis" value="This is a long piece of text content" value-align="left" ellipsis />
```

### Custom Content

```html
<wd-cell title="Action" center>
  <wd-button size="small" variant="plain">Button</wd-button>
</wd-cell>
<wd-cell title="Switch" center>
  <wd-switch v-model="switchValue" />
</wd-cell>
<wd-cell>
  <template #title>
    <view>
      <text>Title</text>
      <text>Expires in 25 days</text>
    </view>
  </template>
</wd-cell>
```

## CellGroup Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| title | Group title | `string` | - |
| value | Group trailing content | `string` | - |
| bg-color | Group background color. Omitting it or passing an empty string keeps the theme background. `custom-style` takes precedence. | `string` | - |
| border | Whether to display the outer border and let child Cells inherit the inner border | `boolean` | `false` |
| insert | Whether to display as a rounded card | `boolean` | `false` |
| center | Whether to center content vertically. Child Cells can override this | `boolean` | `false` |
| size | Cell size. Optional value is `large` | `CellSize` | - |
| title-width | Leading title width. Numbers are treated as `px` | `string \| number` | - |
| layout | Cell layout. Optional values are `horizontal` and `vertical` | `CellLayout` | - |
| value-align | Trailing content alignment. Optional values are `left`, `right`, and `center` | `CellValueAlign` | - |
| custom-style | Root node custom style | `string` | `''` |
| custom-class | Root node external style class | `string` | `''` |

## Cell Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| title | Leading title | `string` | - |
| value | Trailing content. The number `0` is displayed normally | `string \| number` | `''` |
| placeholder | Placeholder shown only when `value` is empty and the default slot is absent | `string` | - |
| label | Description below the title | `string` | - |
| prefix-icon | Leading icon name or image path | `string` | - |
| suffix-icon | Trailing icon name or image path | `string` | - |
| icon-size | Icon size. Numbers are treated as `px` | `string \| number` | - |
| to | Navigation destination. Effective only when `is-link` is `true` | `string` | - |
| replace | Whether to replace the current page history when navigating | `boolean` | `false` |
| clickable | Whether to enable pressed feedback and allow `click` | `boolean` | `false` |
| is-link | Whether to display the trailing arrow, enable pressed feedback, and allow navigation | `boolean` | `false` |
| size | Cell size. Optional value is `large` | `CellSize` | Inherited from CellGroup |
| border | Whether to show the inner border. Takes precedence over CellGroup | `boolean` | Inherited from CellGroup |
| title-width | Leading title width. An explicit `0` is preserved | `string \| number` | Inherited from CellGroup |
| center | Whether to center content vertically | `boolean` | Inherited from CellGroup |
| required | Whether to display the required asterisk | `boolean` | `false` |
| layout | Layout. Optional values are `horizontal` and `vertical` | `CellLayout` | Inherited from CellGroup |
| value-align | Trailing content alignment. Optional values are `left`, `right`, and `center` | `CellValueAlign` | Inherited from CellGroup |
| ellipsis | Whether to hide overflow and display an ellipsis | `boolean` | `false` |
| use-title-slot | Whether to enable the `title` slot | `boolean` | `true` |
| use-label-slot | Whether to enable the `label` slot | `boolean` | `true` |
| asterisk-position | Required asterisk position. Optional values are `start` and `end` | `CellAsteriskPosition` | `start` |
| hide-asterisk | Whether to hide the required asterisk | `boolean` | `false` |
| arrow-direction | Arrow direction. Optional values are `left`, `up`, `down`, and `right` | `CellArrowDirection` | `right` |
| custom-prefix-class | Leading icon custom style class | `string` | `''` |
| custom-suffix-class | Trailing icon custom style class | `string` | `''` |
| custom-label-class | `label` area custom style class | `string` | `''` |
| custom-value-class | `value` area custom style class | `string` | `''` |
| custom-title-class | `title` area custom style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |
| custom-class | Root node external style class | `string` | `''` |

## Cell Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| click | Triggered when the Cell is clicked while `clickable` or `is-link` is `true` | - |

## CellGroup Slots

| Name | Description |
| --- | --- |
| default | Cell content |
| title | Group title |
| value | Group trailing content |

## Cell Slots

| Name | Description |
| --- | --- |
| default | Trailing content area. Takes precedence over `value`. |
| prefix | Leading icon area |
| title | Title area. Enabled only when `use-title-slot` is `true`. |
| label | Description area. Enabled only when `use-label-slot` is `true`. |
| suffix | Trailing icon area. Rendered only when `is-link` is `false` |
