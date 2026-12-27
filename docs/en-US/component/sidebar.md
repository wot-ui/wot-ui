# Sidebar

Vertically displayed navigation bar, used to switch between different content areas.

## Component Types

### Basic Usage

Bind the current selected item's value through `v-model`.

```html
<wd-sidebar v-model="active">
  <wd-sidebar-item :value="0" label="Tag Name" />
  <wd-sidebar-item :value="1" label="Tag Name" />
  <wd-sidebar-item :value="2" label="Tag Name" />
</wd-sidebar>
```

```ts
const active = ref(0)
```

## Component States

### Badge Tips

Set `is-dot` to display a dot badge; set `badge` or `badge-props` to display a numeric badge.

```html
<wd-sidebar v-model="active">
  <wd-sidebar-item :value="0" label="Tag Name" is-dot />
  <wd-sidebar-item :value="1" label="Tag Name" badge="5" />
  <wd-sidebar-item :value="2" label="Tag Name" :badge-props="{ type: 'warning', value: 55, max: 99 }" />
</wd-sidebar>
```

### Disabled and Async Switching

Set `disabled` to disable an item. Tapping an enabled item calls `before-change` with its value. The hook returns a `boolean` or a `Promise<boolean>`. Tapping the selected item also calls the hook and emits `change` if approved.

While confirmation is pending, only the latest tap on an enabled item can take effect. Earlier requests stay canceled even if the latest confirmation returns `false` or its Promise rejects.

Sidebar cancels a pending switch when it receives a new selection from the parent through `v-model`. The switch remains pending in two cases.

- The parent changes the value and restores it in the same update cycle, so the child sees no change.
- The parent passes back the previous selection unchanged in the same update cycle, so a later tap can still take effect.

```html
<wd-sidebar v-model="active" :before-change="beforeChange">
  <wd-sidebar-item :value="0" label="Tag Name" />
  <wd-sidebar-item :value="1" label="Tag Name" disabled />
  <wd-sidebar-item :value="2" label="Tag Name" />
</wd-sidebar>
```

```ts
import type { SidebarBeforeChange } from '@/uni_modules/wot-ui/components/wd-sidebar/types'

const beforeChange: SidebarBeforeChange = (value) => {
  return new Promise((resolve) => {
    setTimeout(() => resolve(true), 2000)
  })
}
```

## Special Styles

### Anchor Usage Example

Sidebar can be combined with `scroll-view` to achieve anchor switching for long content pages. Examples in the repository can be found in `uni-app/src/subPages/sidebar/demo1.vue`.

### Page Switching Usage Example

Sidebar can also be used as a left-side directory, with the right content area switching full-screen based on the current selected item. Examples in the repository can be found in `uni-app/src/subPages/sidebar/demo2.vue`.

### Custom Icon Example

Set the `icon` property of `wd-sidebar-item` to display different icons in the navigation item. Examples in the repository can be found in `uni-app/src/subPages/sidebar/demo3.vue`.

## Sidebar Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | Current active item's value | `string \| number` | `0` |
| before-change | Hook before switching, receives target value, returns `boolean` or `Promise<boolean>` | `function` | - |
| custom-class | Root node custom class name | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Sidebar Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| change | Triggered when active item switches | `{ value, label }` |

## Sidebar Slots

| Name | Description |
| --- | --- |
| default | SidebarItem list |

## Sidebar External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Root node style |

## SidebarItem Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| label | Current option title | `string` | - |
| value | Current option value, unique identifier | `string \| number` | - |
| badge | Badge display value | `string \| number` | - |
| badge-props | Custom badge properties, will be passed to Badge component | `Partial<BadgeProps>` | - |
| icon | Icon name | `string` | - |
| icon-prefix | Icon class prefix, see Icon component for usage | `string` | - |
| css-icon | CSS icon, see Icon component for usage | `boolean \| string` | `false` |
| is-dot | Whether to display dot badge | `boolean` | `false` |
| max | Badge maximum value | `number` | `99` |
| disabled | Whether to disable the current option | `boolean` | `false` |
| custom-class | Root node custom class name | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## SidebarItem Slots

| Name | Description |
| --- | --- |
| icon | Custom icon content |
