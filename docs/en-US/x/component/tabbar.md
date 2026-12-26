---
demoUrl: /x/demo/index.html#/pages/tabbar/index
---

# Tabbar

Bottom navigation for switching between pages or content areas. `wd-tabbar` manages the controlled selection, while `wd-tabbar-item` renders label content and badges.

## Component Type

### Basic Usage

Bind `v-model` to the selected tab index or name.

Set `active-icon` on a `wd-tabbar-item` to change its icon when selected. The `#icon` slot takes precedence over both icon props. The default slot replaces the entire item content.

```html
<wd-tabbar v-model="tabbar">
  <wd-tabbar-item title="Home" icon="home" active-icon="home-fill" />
  <wd-tabbar-item title="Categories" icon="store" />
  <wd-tabbar-item title="Profile" icon="user" />
</wd-tabbar>
```

### Match by Name

Set `name` on child items and bind the same string or number to select an item. `0` and `'0'` use strict equality and are different values.

```html
<wd-tabbar v-model="tabbar">
  <wd-tabbar-item name="home" title="Home" icon="home" />
  <wd-tabbar-item name="cart" title="Categories" icon="store" />
  <wd-tabbar-item name="user" title="Profile" icon="user" />
</wd-tabbar>
```

Items without a `name` use the actual rendered order available from the platform as their index. Before that order is ready, an unnamed item does not guess its index from registration order. For cross-platform use, set a unique explicit `name` on every item.

## Component State

### Badge Tips

Set `value` to display a badge, `is-dot` for a dot badge, and `max` for the numeric maximum. Explicit `value`, `is-dot`, and `max` values take precedence over the same fields in `badge-props`. Because `is-dot` defaults to `false`, it also overrides `badge-props.isDot` when omitted.

```html
<wd-tabbar v-model="tabbar">
  <wd-tabbar-item is-dot :value="2" title="Dot" icon="home" />
  <wd-tabbar-item :value="30" title="Profile" icon="user" />
  <wd-tabbar-item :value="200" title="Maximum" icon="user" />
</wd-tabbar>
```

## Component Variant

### Floating Tabbar

Set `shape="round"` for the floating style.

```html
<wd-tabbar v-model="tabbar" shape="round">
  <wd-tabbar-item title="Home" icon="home" />
  <wd-tabbar-item title="Categories" icon="store" />
  <wd-tabbar-item title="Profile" icon="user" />
</wd-tabbar>
```

## Component Styles

### Custom Icons

Replace the child item icon with the `icon` slot. Slot parameters include the current item's `active` state.

```html
<wd-tabbar v-model="tabbar">
  <wd-tabbar-item title="Home" icon="home" />
  <wd-tabbar-item title="Categories" icon="store">
    <template #icon="{ active }">
      <wd-img round height="40rpx" width="40rpx" src="https://wot-ui.cn/assets/panda.jpg" />
    </template>
  </wd-tabbar-item>
</wd-tabbar>
```

### Custom Colors

Override the tab colors with `active-color` and `inactive-color`.

```html
<wd-tabbar
  v-model="tabbar"
  active-color="#ee0a24"
  inactive-color="#7d7e80"
>
  <wd-tabbar-item title="Home" icon="home" />
  <wd-tabbar-item title="Categories" icon="store" />
  <wd-tabbar-item title="Profile" icon="user" />
</wd-tabbar>
```

## Special Styles

### Listen to Switch Events

`change` is emitted after a successful switch, together with `update:modelValue`.

```html
<wd-tabbar v-model="tabbar" @change="handleChange">
  <wd-tabbar-item title="Home" icon="home" />
  <wd-tabbar-item title="Categories" icon="store" />
</wd-tabbar>
```

### Default Slot

The `wd-tabbar-item` default slot replaces the complete badge, icon, and title area. This is useful for shapes such as a raised center button.

```html
<wd-tabbar v-model="tabbar">
  <wd-tabbar-item title="Home" icon="home" />
  <wd-tabbar-item>
    <view class="custom-raised-button">
      <wd-icon name="plus" :size="32" />
    </view>
  </wd-tabbar-item>
  <wd-tabbar-item title="Profile" icon="user" />
</wd-tabbar>
```

### Before Change Interception

`before-change` receives the target value. Returning any falsy value, including no value, rejecting the Promise, or throwing an exception stops the current switch. Returning a truthy value or a Promise that resolves to a truthy value commits the selection and emits the events.

```html
<wd-tabbar v-model="tabbar" :before-change="beforeChange">
  <wd-tabbar-item title="Home" icon="home" />
  <wd-tabbar-item title="Categories" icon="store" />
</wd-tabbar>
```

```ts
function beforeChange(value: string | number) {
  return Promise.resolve(value !== 'locked')
}
```

### Fixed Bottom

Use `fixed` to anchor the bar to the bottom. Set `placeholder` when layout space must be preserved, and `safe-area-inset-bottom` to handle the bottom safe area.

```html
<wd-tabbar
  v-model="tabbar"
  fixed
  bordered
  placeholder
  safe-area-inset-bottom
>
  <wd-tabbar-item title="Home" icon="home" />
  <wd-tabbar-item title="Categories" icon="store" />
  <wd-tabbar-item title="Profile" icon="user" />
</wd-tabbar>
```

## Tabbar Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | Index or name of the selected tab | `number \| string` | `0` |
| fixed | Whether to fix the bar at the bottom | `boolean` | `false` |
| bordered | Whether to display the top border. Only the default shape draws it | `boolean` | `false` |
| safe-area-inset-bottom | Whether to apply the bottom safe area | `boolean` | `false` |
| shape | Tabbar shape. Optional values are `default` and `round` | `TabbarShape` | `'default'` |
| active-color | Active tab color | `string` | - |
| inactive-color | Inactive tab color | `string` | - |
| placeholder | Whether to generate equal-height space when fixed at the bottom | `boolean` | `false` |
| z-index | Component stacking level | `number` | Theme default `10` |
| before-change | Synchronous or asynchronous confirmation before switching | `TabbarBeforeChange` | - |
| custom-class | Root node custom class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Tabbar Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| change | Triggered after a successful tab switch | `{ value }` |
| update:modelValue | Triggered after a successful tab switch | `value: number \| string` |

## Tabbar Slots

| Name | Description |
| --- | --- |
| default | `wd-tabbar-item` list |

## TabbarItem Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| title | Tab title | `string` | - |
| name | Unique identifier. Uses the actual rendered index when omitted | `string \| number` | - |
| icon | Icon name | `string` | - |
| active-icon | Icon to display when selected. Falls back to `icon` if omitted or empty. | `string` | - |
| value | Badge display value | `number \| string` | - |
| is-dot | Whether to display a dot badge. Its default `false` also overrides `badge-props.isDot` | `boolean` | `false` |
| max | Maximum badge value. When omitted, `badge-props.max` is used, then `99` | `number` | - |
| badge-props | Properties passed through to Badge. The explicit `value`, `is-dot`, and `max` properties take precedence | `Partial<BadgeProps>` | - |
| custom-class | Root node custom class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## TabbarItem Slots

| Name | Description | Parameters |
| --- | --- | --- |
| default | Replaces the complete tab item content | - |
| icon | Custom icon | `{ active }` |

## Platform Notes

The index of an unnamed item comes from the actual rendered order on the current platform. WeChat Mini Program uses registration order as its baseline. App and Web establish indexes after the complete member order is available. Set an explicit `name` when business logic depends on a stable identifier.

## Tabbar External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Root node style class |

## TabbarItem External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Root node style class |

[Return to the X installation guide](/en-US/x/guide/quick-use)
