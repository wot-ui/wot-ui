---
demoUrl: /x/demo/index.html#/pages/drop-menu/index
---

# DropMenu

DropMenu combines `wd-drop-menu` and `wd-drop-menu-item` for product filtering, sorting, and custom filter panels.

## Component Type

### Basic Usage

Each menu item stores its selected value in its own `v-model` and emits `change` after selection, even when the selected value is unchanged. Menu items are mutually exclusive by default.

```html
<wd-drop-menu>
  <wd-drop-menu-item v-model="productValue" :options="productOptions" @change="handleChange" />
  <wd-drop-menu-item v-model="sortValue" :options="sortOptions" />
</wd-drop-menu>
```

```ts
const productOptions = [
  { label: 'All products', value: 0 },
  { label: 'New arrivals', value: 1, tip: 'Added in the last 30 days' },
  { label: 'On sale', value: 2 }
]
```

## Component State

### Disabled Menu

When disabled, the title and options cannot toggle the item. The instance `open()`, `close()`, and `toggle()` methods retain classic behavior and do not add a disabled-state check.

```html
<wd-drop-menu-item v-model="value" :options="options" disabled />
```

## Component Variant

### Expand Upward

Set `direction="up"` to expand the panel upward. Before every open, the component measures the item again and computes the maximum height available in the current direction. Numeric, `px`, and percentage heights are limited by the available height, while other units such as `vh` and `rpx` are used unchanged.

```html
<wd-drop-menu direction="up">
  <wd-drop-menu-item v-model="value" :options="options" />
</wd-drop-menu>
```

### Asynchronous Open and Close

`before-toggle` runs before expansion and collapse. Returning `false`, resolving a Promise to `false`, throwing, or rejecting prevents that toggle.

```ts
const beforeToggle = ({ status }: { status: boolean }) =>
  new Promise<boolean>((resolve) => {
    dialog
      .confirm({
        title: status ? 'Open menu' : 'Close menu',
        msg: 'Change the menu state?'
      })
      .then(() => resolve(true))
      .catch(() => resolve(false))
  })
```

```html
<wd-drop-menu-item v-model="value" :options="options" :before-toggle="beforeToggle" />
```

## Component Style

### Custom Menu Icons

```html
<wd-drop-menu-item title="Nearby stores" icon="location" icon-size="14px" />
```

### Custom Data Fields

Use `value-key`, `label-key`, and `tip-key` with business option field names.

```html
<wd-drop-menu-item
  v-model="value"
  :options="options"
  value-key="id"
  label-key="name"
  tip-key="description"
/>
```

## Special Style

### Custom Menu Content

The `wd-drop-menu-item` default slot can contain a slider, cells, and a confirmation button. Call the instance `close()` method to collapse the current menu.

```html
<wd-drop-menu direction="up">
  <wd-drop-menu-item ref="filterItem" title="Filter" @opened="handleOpened">
    <view class="filter-panel">
      <wd-slider ref="priceSlider" v-model="price" />
      <wd-cell title="Delivery" value="Local delivery" />
      <wd-button block type="primary" text="Confirm" @click="filterItem?.close()" />
    </view>
  </wd-drop-menu-item>
</wd-drop-menu>
```

### Page Detachment

`root-portal` detaches both the mask and menu panel. Configure the page root as shown in [RootPortal](./root-portal).

```html
<wd-drop-menu :z-index="30">
  <wd-drop-menu-item v-model="value" :options="options" root-portal popup-height="240px" />
</wd-drop-menu>
```

## DropMenu Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| z-index | Base stacking level used by the mask and panel | `number` | `12` |
| direction | Expansion direction. Optional values are `up` and `down` | `DropDirection` | `down` |
| modal | Whether to show the mask | `boolean` | `true` |
| close-on-click-modal | Whether clicking the mask closes the current menu | `boolean` | `true` |
| duration | Open and close animation duration in `ms` | `number` | `200` |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## DropMenuItem Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model | Current selected option `value`. Both `0` and the empty string are valid | `string \| number` | - |
| options | Option array | `DropMenuItemOption[]` | `[]` |
| disabled | Whether to disable title and option interaction. Instance methods do not check this value. | `boolean` | `false` |
| icon-name | Icon name shown for the selected option | `string` | `check` |
| title | Menu title. Takes precedence over the matched option text when nonempty | `string` | - |
| icon | Icon name after the menu title | `string` | `caret-down` |
| icon-size | Menu icon size | `string \| number` | - |
| before-toggle | Hook before opening or closing | `DropMenuItemBeforeToggle` | - |
| value-key | Value field in option objects | `string` | `value` |
| label-key | Text field in option objects | `string` | `label` |
| tip-key | Description field in option objects | `string` | `tip` |
| custom-popup-class | Dropdown panel external style class | `string` | `''` |
| custom-popup-style | Dropdown panel custom style | `string` | `''` |
| popup-height | Target popup height. Numeric, `px`, and percentage values are limited by the current direction's available height, while other units are used unchanged. When unset, the component uses 80% of available height. | `string` | `''` |
| root-portal | Whether to detach the mask and panel to the page host | `boolean` | `false` |
| custom-class | Menu item root external style class | `string` | `''` |
| custom-style | Menu item root custom style | `string` | `''` |

### DropMenuItemOption

The following fields are recognized by default. Business code may append additional fields.

| Field | Description | Type |
| --- | --- | --- |
| value | Option value | `string \| number` |
| label | Option display text | `string` |
| tip | Additional option description | `string` |

## Events

### DropMenu Events

`wd-drop-menu` does not declare public component events.

### DropMenuItem Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Updates the value after an option is selected | `value: string \| number` |
| change | Triggered on option selection, including when the value is unchanged | `{ value, selectedItem }` |
| open | Triggered when opening starts | - |
| opened | Triggered after the open animation ends | - |
| close | Triggered when closing starts | - |
| closed | Triggered after the close animation ends | - |

## Methods

`wd-drop-menu` does not expose instance methods. The following methods belong to `wd-drop-menu-item` instances.

| Method Name | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| getShowPop | Read whether the current panel is expanded | - | `boolean` |
| open | Request opening the menu | - | `void` |
| close | Request closing the menu | - | `void` |
| toggle | Request a toggle based on the current state | - | `void` |

## Slots

### DropMenu Slots

| Name | Description |
| --- | --- |
| default | `wd-drop-menu-item` list |

### DropMenuItem Slots

| Name | Description |
| --- | --- |
| default | Custom content in the dropdown panel |
