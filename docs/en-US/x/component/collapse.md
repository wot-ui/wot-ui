---
demoUrl: /x/demo/index.html#/pages/collapse/index
---

# Collapse

Collapse places a group of content sections inside expandable panels. Click a panel title to expand or collapse its content.

## Component Types

### Basic Usage

`v-model` controls the expanded state. A normal collapse binds `string[]`, accordion mode binds `string`, and view-more mode binds `boolean`. When `v-model` is not bound, the component uses its internal state.

```html
<wd-collapse v-model="value">
  <wd-collapse-item title="Panel 1" name="item1">This is a simple example.</wd-collapse-item>
  <wd-collapse-item title="Panel 2" name="item2">This is a simple example.</wd-collapse-item>
</wd-collapse>
```

```ts
import { ref } from 'vue'

const value = ref<string[]>(['item1'])
```

### Toggle All

Use the Collapse instance method `toggleAll` to expand, collapse, or invert every panel.

```html
<wd-collapse ref="collapseRef" v-model="value">...</wd-collapse>
<wd-button @click="collapseRef?.toggleAll(true)">Expand all</wd-button>
```

```ts
import { ref } from 'vue'
import type { CollapseInstance } from '@/uni_modules/wot-ui-x/components/wd-collapse/types'

const collapseRef = ref<CollapseInstance | null>(null)
```

## Component States

### Disabled

Set `disabled` on `wd-collapse-item` to disable one panel.

```html
<wd-collapse v-model="value">
  <wd-collapse-item title="Panel 1" name="item1">This is a simple example.</wd-collapse-item>
  <wd-collapse-item title="Panel 2" name="item2" disabled>This is a simple example.</wd-collapse-item>
</wd-collapse>
```

### Async Expand

Enable `before-expend` to run an interceptor before a user-initiated panel expansion. Expansion is blocked when the hook returns `false`, throws, or rejects asynchronously. External model updates do not invoke this hook.

```html
<wd-collapse v-model="value">
  <wd-collapse-item
    v-for="item in itemList"
    :key="item.name"
    :title="item.title"
    :name="item.name"
    :before-expend="beforeExpand"
  >
    {{ item.body }}
  </wd-collapse-item>
</wd-collapse>
```

```ts
function beforeExpand(name: string): Promise<boolean> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(Boolean(name)), 500)
  })
}
```

## Component Variants

### Uncontrolled Mode

When `v-model` is omitted, the component maintains the expanded state internally.

```html
<wd-collapse>
  <wd-collapse-item title="Panel 1" name="item1">This is a simple example.</wd-collapse-item>
  <wd-collapse-item title="Panel 2" name="item2">This is a simple example.</wd-collapse-item>
</wd-collapse>
```

### Accordion

When `accordion` is enabled, only one panel can be expanded at a time. The bound value is the `name` of the current panel.

```html
<wd-collapse v-model="value" accordion>
  <wd-collapse-item title="Panel 1" name="item1">This is a simple example.</wd-collapse-item>
  <wd-collapse-item title="Panel 2" name="item2">This is a simple example.</wd-collapse-item>
  <wd-collapse-item title="Panel 3" name="item3">This is a simple example.</wd-collapse-item>
</wd-collapse>
```

```ts
import { ref } from 'vue'

const value = ref('item1')
```

### View More

When `viewmore` is enabled, long text can be collapsed. `line-num` controls the number of lines displayed in the collapsed state. Line clamping requires the current theme line height to be a `px` value. Other units display the full content without truncation.

```html
<wd-collapse v-model="expanded" viewmore :line-num="3">
  This is a longer example. This is a longer example. This is a longer example.
</wd-collapse>
```

```ts
import { ref } from 'vue'

const expanded = ref(false)
```

## Component Styles

### Custom Title

The `title` slot provides the `expanded`, `disabled`, and `isFirst` scope parameters.

```html
<wd-collapse v-model="value">
  <wd-collapse-item name="item1">
    <template #title="{ expanded, disabled, isFirst }">
      <view class="collapse-title">
        <text>{{ isFirst ? 'First item' : 'Custom title' }}</text>
        <text>{{ disabled ? 'Disabled' : expanded ? 'Expanded' : 'Collapsed' }}</text>
      </view>
    </template>
    This is a simple example.
  </wd-collapse-item>
</wd-collapse>
```

### View More Slot

In view-more mode, enable `use-more-slot` to replace the default expand button with the `more` slot.

```html
<wd-collapse
  v-model="expanded"
  viewmore
  use-more-slot
  custom-more-slot-class="collapse-more"
>
  This is a longer example.
  <template #more>
    <text>Show all</text>
  </template>
</wd-collapse>
```

## Special Styles

### Nested Usage

Collapse components can be nested. The content container has default padding, which can be adjusted through `custom-body-style` or `custom-body-class` when nesting.

```html
<wd-collapse v-model="rootValue">
  <wd-collapse-item
    v-for="item in 3"
    :key="item"
    :name="String(item)"
    :title="`Panel ${item}`"
    custom-body-style="padding: 0px;"
  >
    <wd-collapse :model-value="childValues[item - 1]" @update:modelValue="childValues[item - 1] = $event">
      <wd-collapse-item
        v-for="child in children"
        :key="child.name"
        :name="child.name"
        :title="child.title"
      >
        {{ child.body }}
      </wd-collapse-item>
    </wd-collapse>
  </wd-collapse-item>
</wd-collapse>
```

## Collapse Attributes

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| v-model | Bound value. In normal mode it is `string[]`, in accordion mode it is `string`, and in view-more mode it is `boolean`. Internal state is used when omitted. | `CollapseValue` | - |
| accordion | Whether to enable accordion mode | `boolean` | `false` |
| viewmore | Whether to enable view-more mode | `boolean` | `false` |
| use-more-slot | Whether to use the `more` slot in view-more mode | `boolean` | `false` |
| line-num | Number of lines displayed in the collapsed state of view-more mode. Must be greater than `0`. | `number` | `2` |
| custom-more-slot-class | External style class for the `more` slot | `string` | `''` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Collapse Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Emitted when the expanded state changes. Used by `v-model`. | `CollapseValue` |
| change | Emitted after `update:modelValue` for the same expanded-state change | `{ value: CollapseValue }` |

## Collapse Slots

| Name | Description |
| --- | --- |
| default | Panel list in normal mode, or content in view-more mode |
| more | Replaces the default expand button in view-more mode. Requires `use-more-slot`. |

## Collapse Methods

| Method Name | Description | Parameters |
| --- | --- | --- |
| toggleAll | Toggle all panels. Pass `true` to expand all, `false` to collapse all, or omit it to invert the current state. This is a no-op in accordion mode or when member order is unavailable. | `options?: CollapseToggleAllOptions` |

### CollapseToggleAllOptions

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| expanded | `true` expands all panels and `false` collapses all panels | `boolean` | - |
| skipDisabled | Whether to skip disabled items and retain their current state | `boolean` | `false` |

## CollapseItem Attributes

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| name | Unique panel identifier. Required. | `string` | - |
| title | Title text. The `title` slot takes precedence when present. | `string` | `''` |
| disabled | Whether to disable the panel | `boolean` | `false` |
| before-expend | Interceptor called before expansion. Receives `name` and returns a boolean or a Promise resolving to a boolean. | `CollapseItemBeforeExpand` | - |
| border | Whether to display the panel border | `boolean` | `true` |
| custom-body-class | External style class for the content container | `string` | `''` |
| custom-body-style | Custom style for the content container | `string` | `''` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

### CollapseItemBeforeExpand

```ts
type CollapseItemBeforeExpand = (name: string) => boolean | Promise<boolean>
```

## CollapseItem Events

CollapseItem does not declare public events.

## CollapseItem Slots

| Name | Description | Scope |
| --- | --- | --- |
| title | Custom title area | `{ expanded: boolean; disabled: boolean; isFirst: boolean }` |
| default | Collapse panel content | - |

## CollapseItem Methods

| Method Name | Description | Parameters |
| --- | --- | --- |
| getExpanded | Get the current effective expanded state and return `boolean` | - |
| updateExpand | Synchronize the expanded state with the current bound value and return `Promise<void>`. `useBeforeExpand` controls whether to run the pre-expand hook. | `useBeforeExpand?: boolean` |
