---
demoUrl: /x/demo/index.html#/pages/grid/index
---

# Grid

Grid divides a page horizontally into equal-width cells for displaying content or navigating to other pages.

## Component Types

### Basic Usage

Use the `icon` and `text` properties of `wd-grid-item` to display an icon and text. When `column` is not set, available width is divided equally among the current members.

```html
<wd-grid clickable>
  <wd-grid-item icon="image" text="Text" />
  <wd-grid-item icon="image" text="Text" />
  <wd-grid-item icon="image" text="Text" />
  <wd-grid-item icon="image" text="Text" />
</wd-grid>
```

### Content Slot

The default slot of `wd-grid-item` replaces the entire cell content.

```html
<wd-grid>
  <wd-grid-item v-for="index in 3" :key="index">
    <image class="grid-image" src="/static/demo/grid.png" mode="aspectFill" />
  </wd-grid-item>
</wd-grid>
```

## Component Variants

### Custom Column Count

Set the number of columns with `column`.

```html
<wd-grid :column="3">
  <wd-grid-item v-for="index in 6" :key="index" icon="image" text="Text" />
</wd-grid>
```

### Square Cells

Enable `square` to make each cell equally wide and tall. Custom cell heights are not recommended when this mode is enabled.

```html
<wd-grid square :column="4" border :gutter="10">
  <wd-grid-item v-for="index in 8" :key="index" icon="image" text="Text" />
</wd-grid>
```

## Component Styles

### Custom Background Color

Use `bg-color` to set the background color of the cell content area.

```html
<wd-grid bg-color="rgba(0, 0, 0, 0.02)">
  <wd-grid-item v-for="index in 4" :key="index" icon="image" text="Text" />
</wd-grid>
```

### Border

Enable `border` to show separators between cells. When used with `gutter`, an outer border is also displayed.

```html
<wd-grid border :column="3">
  <wd-grid-item v-for="index in 6" :key="index" icon="image" text="Text" />
</wd-grid>
```

### Grid Gap

Set the spacing between cells with `gutter`. The unit is `px`.

```html
<wd-grid :gutter="10" :column="4">
  <wd-grid-item v-for="index in 8" :key="index" icon="image" text="Text" />
</wd-grid>
```

### Badge

`wd-grid-item` supports dot badges and numeric badges. Use `badge-props` to configure Badge further.

```html
<wd-grid>
  <wd-grid-item is-dot icon="gift" text="Text" />
  <wd-grid-item :value="100" :max="99" icon="desktop" text="Text" />
</wd-grid>
```

## Layout Capabilities

### Horizontal Layout

When Grid uses `direction="horizontal"`, icons and text are arranged horizontally. Combine this with `reverse` to swap their positions.

```html
<wd-grid direction="horizontal" :column="2">
  <wd-grid-item icon="image" text="Icon on left" />
  <wd-grid-item icon="settings" text="Settings" />
</wd-grid>

<wd-grid direction="horizontal" reverse :column="2" border>
  <wd-grid-item icon="image" text="Icon on right" />
  <wd-grid-item icon="settings" text="Settings" />
</wd-grid>
```

## Special Styles

### Icon and Text Slots

Use the `icon` and `text` slots to customize the icon and text positions.

```html
<wd-grid>
  <wd-grid-item text="Text">
    <template #icon>
      <image class="grid-slot-image" src="/static/demo/grid.png" mode="aspectFill" />
    </template>
  </wd-grid-item>
  <wd-grid-item icon="image">
    <template #text>
      <text class="grid-slot-text">Custom text slot</text>
    </template>
  </wd-grid-item>
</wd-grid>
```

### Text Ellipsis

Enable `ellipsis` to keep long text on one line and truncate the overflow. `custom-text` and `custom-icon` extend the external styles of the text and icon.

```html
<wd-grid>
  <wd-grid-item
    icon="search-line"
    text="Longer text content"
    ellipsis
    custom-text="custom-grid-text"
    custom-icon="custom-grid-icon"
  />
</wd-grid>
```

### Page Navigation

When `clickable` is enabled on Grid, GridItem emits `click` first and then navigates using `url` and `link-type`.

```html
<wd-grid clickable>
  <wd-grid-item
    link-type="navigateTo"
    url="/pages/button/index"
    icon="edit"
    text="Open page"
    @click="handleClick"
  />
</wd-grid>
```

## Grid Attributes

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| column | Number of columns. When non-zero, width is divided by this value. Otherwise, width is divided by the current member count. | `number` | - |
| border | Whether to display borders | `boolean` | `false` |
| gutter | Spacing between cells in `px` | `number` | - |
| square | Whether to make each cell square | `boolean` | `false` |
| clickable | Whether to allow cell clicks and navigation | `boolean` | `false` |
| bg-color | Background color of the cell content area | `string` | `''` |
| hover-class | Custom class applied to the content area while pressed. Takes effect only when `clickable` is `true` | `string` | - |
| center | Whether to center content | `boolean` | `true` |
| direction | Content direction. Valid values are `horizontal` and `vertical`. | `GridDirection` | `vertical` |
| reverse | Whether to swap the positions of the icon and text | `boolean` | `false` |
| icon-size | Icon size. Numbers are treated as `px`. When omitted, the GridItem theme value is used. | `string` | - |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Grid Events

Grid does not declare public events.

## Grid Slots

| Name | Description |
| --- | --- |
| default | GridItem list |

## Grid Methods

Grid does not expose public instance methods.

## GridItem Attributes

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| text | Text content | `string` | - |
| ellipsis | Whether to truncate overflowing text on a single line | `boolean` | `false` |
| icon | Icon name. Refer to the Icon component for valid values. | `string` | `''` |
| icon-color | Icon color | `string` | - |
| is-dot | Whether to display a dot badge | `boolean` | `false` |
| value | Badge display value | `string \| number` | - |
| max | Maximum badge value. Defaults to `99`. | `number` | `99` |
| badge-props | Properties passed to Badge. Non-`undefined` `value`, `max`, and `is-dot` values override the corresponding fields. | `Partial<BadgeProps>` | - |
| url | Destination address after clicking | `string` | - |
| link-type | Navigation method. Valid values are `navigateTo`, `switchTab`, `reLaunch`, and `redirectTo`. | `LinkType` | `navigateTo` |
| custom-text | External style class for the text node | `string` | `''` |
| custom-icon | External style class for the icon node | `string` | `''` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## GridItem Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| click | Emitted when the cell is clickable. The event occurs before `url` navigation. | - |

## GridItem Slots

| Name | Description |
| --- | --- |
| default | Replaces the entire cell content |
| icon | Custom content for the icon position |
| text | Custom content for the text position |

## GridItem Methods

GridItem does not expose public instance methods.

## Grid External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Style class for the root node |

## GridItem External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Style class for the root node |

`custom-style` is an inline style attribute listed in the Attributes table.
