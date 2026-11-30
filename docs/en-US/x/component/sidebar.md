---
demoUrl: /x/demo/index.html#/pages/sidebar/index
---

# Sidebar

Sidebar is a vertical navigation list for switching between content areas. `wd-sidebar` manages the active value, while `wd-sidebar-item` displays the label, icon, and badge.

## Component Types

### Basic Usage

Bind the active item with `v-model`. The values `0` and `'0'` are compared by strict equality.

```html
<wd-sidebar v-model="active">
  <wd-sidebar-item :value="0" label="Label one" />
  <wd-sidebar-item :value="1" label="Label two" />
  <wd-sidebar-item :value="2" label="Label three" />
</wd-sidebar>
```

```ts
const active = ref(0)
```

## Component States

### Badge Tips

Enable `is-dot` to show a dot badge. Set `badge` or `badge-props` to show a numeric badge.

```html
<wd-sidebar v-model="active">
  <wd-sidebar-item :value="0" label="Dot" is-dot />
  <wd-sidebar-item :value="1" label="Number" badge="5" />
  <wd-sidebar-item
    :value="2"
    label="Custom"
    :badge-props="{ type: 'warning', value: 55, max: 99 }"
  />
</wd-sidebar>
```

### Disabled and Async Switching

Set `disabled` on an item to prevent clicks. `before-change` receives the target value. Returning any falsy value, including no value, rejecting the returned promise, or throwing an error prevents the selection from being committed and prevents events from being emitted. Clicking the currently selected item still runs the hook. On success, `update:modelValue` is emitted before `change`.

```html
<wd-sidebar v-model="active" :before-change="beforeChange">
  <wd-sidebar-item :value="0" label="Available" />
  <wd-sidebar-item :value="1" label="Disabled" disabled />
  <wd-sidebar-item :value="2" label="Available" />
</wd-sidebar>
```

```ts
const beforeChange: SidebarBeforeChange = (value) => {
  return Promise.resolve(true)
}
```

## Special Styles

### Anchor Usage

Sidebar can be combined with an independent `scroll-view`. Update the scroll position on the right when a sidebar item changes, and update the active sidebar item from the content offset while the right side scrolls.

```html
<view class="sidebar-demo">
  <wd-sidebar v-model="active" @change="handleChange">
    <wd-sidebar-item :value="0" label="Category one" />
    <wd-sidebar-item :value="1" label="Category two" />
    <wd-sidebar-item :value="2" label="Category three" />
  </wd-sidebar>
  <scroll-view
    direction="vertical"
    :scroll-top="scrollTop"
    @scroll="handleScroll"
  >
    <view v-for="group in groups" :key="group.title">
      <text>{{ group.title }}</text>
    </view>
  </scroll-view>
</view>
```

### Page Switching

The sidebar can also act as a table of contents, with the content area changing according to the active value.

```html
<view class="sidebar-demo">
  <wd-sidebar v-model="active">
    <wd-sidebar-item
      v-for="(item, index) in groups"
      :key="item.title"
      :value="index"
      :label="item.label"
      :icon="item.icon"
    />
  </wd-sidebar>
  <view class="content">
    <text>{{ groups[active].title }}</text>
  </view>
</view>
```

### Custom Icon

Set `icon` to a built-in icon name or an image path supported by the icon component.

```html
<wd-sidebar v-model="active">
  <wd-sidebar-item :value="0" label="Like" icon="thumb-up" />
  <wd-sidebar-item :value="1" label="QR code" icon="qrcode" />
  <wd-sidebar-item :value="2" label="Location" icon="location" />
</wd-sidebar>
```

## Sidebar Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | Value of the active item | `number \| string` | `0` |
| before-change | Synchronous or asynchronous confirmation before switching | `SidebarBeforeChange` | - |
| custom-class | Custom class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Sidebar Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| change | Emitted after the active item changes | `{ value, label }` |
| update:modelValue | Emitted after the active item changes | `value: number \| string` |

## Sidebar Slots

| Name | Description |
| --- | --- |
| default | List of `wd-sidebar-item` components |

## SidebarItem Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| label | Title of the item | `string` | Required |
| value | Unique value of the item | `number \| string` | Required |
| badge | Badge value | `number \| string` | - |
| badge-props | Properties passed through to Badge. An explicit `badge`, `is-dot`, or `max` takes precedence | `Partial<BadgeProps>` | - |
| icon | Icon name or image path | `string` | - |
| icon-prefix | Legacy compatibility property. The X Icon component does not currently support it, so it has no visual effect | `string` | - |
| css-icon | Legacy compatibility property. The X Icon component does not currently support it, so it has no visual effect | `boolean \| string` | `false` |
| is-dot | Whether to show a dot badge. When omitted, `badge-props` is not overridden | `boolean` | - |
| max | Maximum badge value. When omitted, `badge-props.max` is used, then `99` | `number` | - |
| disabled | Whether the item is disabled | `boolean` | `false` |
| custom-class | Custom class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## SidebarItem Slots

| Name | Description |
| --- | --- |
| icon | Custom icon content |

## Platform Notes

The corner treatment for adjacent items depends on the actual member order that the current platform can query. When that order is temporarily unavailable, selection, disabled behavior, and events continue to work while adjacent corner rounding is paused. `wd-sidebar-item` currently renders `icon` only. `icon-prefix` and `css-icon` are retained for API compatibility, but the X Icon component does not support their visual behavior. Set an explicit height on the parent container of `wd-sidebar` when a long list must remain fixed on the page.

## Sidebar External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Style class for the root node |

## SidebarItem External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Style class for the root node |

[Back to the uni-app x installation guide](/en-US/x/guide/quick-use)
