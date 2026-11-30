---
demoUrl: /x/demo/index.html#/pages/action-sheet/index
---

# ActionSheet

ActionSheet shows an action list or grid panel from the bottom, with support for a title, a cancel button, option states, a default slot, a close slot, and page-level detachment.

## Component Types

### Basic Usage

`actions` displays a vertical action list. Clicking an available option emits `select`, and by default a close is then requested.

```html
<wd-action-sheet v-model="show" :actions="actions" @select="handleSelect" />
```

```ts
import type { Action } from '@/uni_modules/wot-ui-x/components/wd-action-sheet/types'

const show = ref(false)
const actions: Action[] = [{ name: 'Option one' }, { name: 'Option two', description: 'Additional description' }]
```

### Custom Single Row Panel

When `panels` is a one-dimensional object array, a single-row grid is rendered and the `select` payload is `{ item, index }`.

```html
<wd-action-sheet v-model="show" :panels="panels" cancel-text="Cancel" @select="handlePanelSelect" />
```

### Custom Multi-Row Panel

When the first item of `panels` is an array, a two-dimensional multi-row grid is rendered and the `select` payload is `{ item, rowIndex, colIndex }`.

```ts
const panels = [
  [
    { icon: 'user', title: 'Friends' },
    { icon: 'share-internal', title: 'Share' }
  ],
  [
    { icon: 'download', title: 'Download' },
    { icon: 'copy', title: 'Copy' }
  ]
]
```

## Component States

### Option States

Action supports `color`, `disabled`, and `loading`. A loading item no longer shows its name and description, and a disabled item does not emit a selection.

```ts
const actions: Action[] = [
  { name: 'Custom color', color: '#0083ff' },
  { name: 'Disabled option', disabled: true },
  { name: '', loading: true }
]
```

## Component Variants

### Cancel Button

```html
<wd-action-sheet v-model="show" :actions="actions" cancel-text="Cancel" @cancel="handleCancel" />
```

### Title

When a title exists, the title area and the built-in close icon are shown. `custom-title-class` can separately set an external style class for the title area.

```html
<wd-action-sheet v-model="show" title="Share to" :actions="actions" cancel-text="Cancel" />
```

### Root Portal

After setting `root-portal`, configure the page root as shown in [RootPortal](./root-portal).

```html
<wd-action-sheet v-model="show" :actions="actions" root-portal />
```

## Special Styles

### Default Slot

The default slot replaces the built-in actions and panels area. The cancel area is still controlled by `cancel-text`.

```html
<wd-action-sheet v-model="show" title="Share to" cancel-text="Cancel">
  <view class="custom-panel">
    <wd-button block type="primary" text="Invite friends" />
  </view>
</wd-action-sheet>
```

### Close Slot

The `close` slot provides a `close` method and can replace the icon on the right side of the title.

```html
<wd-action-sheet v-model="show" title="Custom close">
  <template #close="{ close }">
    <text @click="close">Close</text>
  </template>
</wd-action-sheet>
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| v-model | Whether to show the action sheet | `boolean` | `false` |
| actions | Vertical action options | `Action[]` | `[]` |
| panels | One- or two-dimensional grid panel | `Panels` | `[]` |
| title | Title; when empty, the title area is not rendered | `string` | - |
| cancel-text | Cancel button text; when empty, the cancel area is not rendered | `string` | - |
| close-on-click-action | Whether to request closing after clicking an option | `boolean` | `true` |
| close-on-click-modal | Whether clicking the mask requests closing | `boolean` | `true` |
| duration | Popup animation duration in `ms` | `number` | `200` |
| z-index | Popup z-index | `number` | `10` |
| lazy-render | Whether content is created only on first show | `boolean` | `true` |
| safe-area-inset-bottom | Whether to add a system safe-area placeholder at the bottom | `boolean` | `true` |
| root-portal | Whether to detach to the page Portal host | `boolean` | `false` |
| custom-title-class | External style class for the title area | `string` | `''` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Requests a change of visibility state | `value: boolean` |
| select | Emitted when an action or panel is selected | `ActionSheetSelectPayload` |
| click-modal | Emitted when the mask is clicked | - |
| cancel | Emitted when the cancel button is clicked | - |
| close | Emitted when the title close is clicked or closing is requested through the mask | - |
| enter | Emitted when the enter animation starts | - |
| after-enter | Emitted after the enter animation ends | - |
| leave | Emitted when the leave animation starts | - |
| after-leave | Emitted after the leave animation ends | - |

### ActionSheetSelectPayload

| Scenario | Fields | Description |
| --- | --- | --- |
| actions | `{ item: Action, index: number }` | `index` is the action index |
| Single-row panels | `{ item: Panel, index: number }` | `index` is the column index |
| Multi-row panels | `{ item: Panel, rowIndex: number, colIndex: number }` | Returns the actual row and column indexes |

## Action Data Structure

| Field | Description | Type |
| --- | --- | --- |
| name | Option display text | `string` |
| description | Additional description | `string` |
| color | Text color; should be a concrete color value | `string` |
| disabled | Whether to disable the option | `boolean` |
| loading | Whether to show the loading state; takes priority over name and description | `boolean` |
| Other fields | Business pass-through fields that do not participate in component-internal logic | `any` |

## Panel Data Structure

| Field | Description | Type |
| --- | --- | --- |
| icon | Built-in icon name or image URL | `string` |
| title | Title under the icon | `string` |

## Slots

| Name | Description | Parameters |
| --- | --- | --- |
| default | Replaces the built-in actions and panels content | - |
| close | Replaces the title-area close entry | `{ close: () => void }` |

## Methods

`wd-action-sheet` exposes no instance methods. It is controlled through `v-model`, events, and slots.
