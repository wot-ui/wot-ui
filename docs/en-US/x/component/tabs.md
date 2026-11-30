---
demoUrl: /x/demo/index.html#/pages/tabs/index
---

# Tabs

Tabs switches between content areas. `wd-tabs` manages the active item and indicator, while `wd-tab` contains the title and content.

## Component Type

### Basic Usage

`v-model` accepts a numeric index or a name explicitly set on a child item.

```html
<wd-tabs v-model="active" @change="handleChange">
  <wd-tab v-for="item in 4" :key="item" :title="`Tab ${item}`">
    <view class="content">Content {{ active + 1 }}</view>
  </wd-tab>
</wd-tabs>
```

```ts
const active = ref(0)
```

### Name Matching

Names use strict equality. The number `1` and the string `'1'` are different identifiers. An item without `name` uses its actual rendered index.

```html
<wd-tabs v-model="active">
  <wd-tab
    v-for="name in tabs"
    :key="name"
    :name="name"
    :title="name"
  >
    <view class="content">Content {{ active }}</view>
  </wd-tab>
</wd-tabs>
```

```ts
const tabs = ['this', 'is', 'a', 'separate', 'example']
const active = ref('a')
```

### Numeric Names

Numeric names may be negative, zero, or nonconsecutive. When the bound value is a missing name or an invalid numeric index, the component falls back to the first child and writes the normalized value back. If that first child is disabled, the current active item remains selected and no normalized value is written back.

```html
<wd-tabs v-model="active">
  <wd-tab
    v-for="name in names"
    :key="name"
    :name="name"
    :title="`Tab ${name}`"
    :disabled="name === 0"
  >
    <view class="content">Content {{ name }}</view>
  </wd-tab>
</wd-tabs>
```

## Component State

### Disabled

Set `disabled` to prevent the user from selecting a tab. Clicking a disabled tab emits `disabled`.

```html
<wd-tabs v-model="active">
  <wd-tab v-for="item in 4" :key="item" :title="`Tab ${item}`" :disabled="item === 2">
    <view class="content">Content {{ item }}</view>
  </wd-tab>
</wd-tabs>
```

### Lazy Loading

`lazy` is enabled by default. Content is created when first selected and its instance is retained.

```html
<wd-tabs v-model="active">
  <wd-tab title="Created on demand" lazy>
    <view class="content">Content is retained after opening</view>
  </wd-tab>
  <wd-tab title="Tab">
    <view class="content">Other content</view>
  </wd-tab>
</wd-tabs>
```

## Component Styles

### Indicator Style

`line-theme` supports `normal`, `text`, `underline`, and `dot`. `line-width` and `line-height` accept numbers or strings with units. Numbers and strings without units are treated as `px`.

```html
<wd-tabs v-model="active" line-theme="text" line-width="40" line-height="4">
  <wd-tab title="First tab">First content</wd-tab>
  <wd-tab title="Second tab">Second content</wd-tab>
</wd-tabs>
```

### Title Colors

Set the active title color with `color` and the inactive title color with `inactive-color`.

```html
<wd-tabs
  v-model="active"
  color="#ee0a24"
  inactive-color="#646566"
>
  <wd-tab title="First tab">First content</wd-tab>
  <wd-tab title="Second tab">Second content</wd-tab>
</wd-tabs>
```

## Special Styles

### Click Event

When an available tab is clicked successfully, the component switches content first, then emits `change`, `update:modelValue`, and `click` in that order. Clicking a disabled tab emits only `disabled`.

```html
<wd-tabs
  v-model="active"
  @change="handleChange"
  @click="handleClick"
  @disabled="handleDisabled"
>
  <wd-tab title="First tab">First content</wd-tab>
  <wd-tab title="Second tab" disabled>Second content</wd-tab>
</wd-tabs>
```

### Use in Popup

After the popup finishes its enter animation, call `updateLineStyle(false)` to measure the indicator again without animation.

```html
<wd-popup v-model="show" position="bottom" @after-enter="handlePopupShow">
  <wd-tabs ref="tabsRef" v-model="active">
    <wd-tab title="First tab">First content</wd-tab>
    <wd-tab title="Second tab">Second content</wd-tab>
  </wd-tabs>
</wd-popup>
```

```ts
const tabsRef = ref<TabsExpose | null>(null)

function handlePopupShow() {
  void tabsRef.value?.updateLineStyle(false)
}
```

## Tabs Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | Active tab name. If no name matches, a number is interpreted as an index | `number \| string` | `0` |
| color | Active title color | `string` | Theme value |
| inactive-color | Inactive title color | `string` | Theme value |
| line-theme | Indicator style. Optional values are `normal`, `text`, `underline`, and `dot` | `TabsLineTheme` | `'normal'` |
| line-width | Indicator width. Numbers and unitless strings are treated as `px` | `number \| string` | Style default |
| line-height | Indicator height. Numbers and unitless strings are treated as `px` | `number \| string` | Style default |
| custom-class | Root node custom class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Tabs Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| change | Triggered when the active item changes | `{ index, name }` |
| update:modelValue | Triggered when the active item changes | `name: number \| string` |
| click | Triggered when an available tab is clicked | `{ index, name }` |
| disabled | Triggered when a disabled tab is clicked | `{ index, name }` |
| error | Triggered when member order cannot be established | `TabsOrderError` |

## Tabs Methods

| Method Name | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| setActive | Set the active value using the latest order. A disabled target is not activated | `(value?: number \| string)` | `Promise<void>` |
| updateLineStyle | Measure the indicator again | `(animation?: boolean)` | `Promise<void>` |
| refresh | Query member order again after layout restoration | - | `Promise<TabsOrderSnapshot>` |

## Tabs Slots

| Name | Description |
| --- | --- |
| default | `wd-tab` list |

## Tab Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| name | Unique tab name. Uses the actual rendered index when omitted | `number \| string` | - |
| title | Tab title | `string` | `''` |
| disabled | Whether to prevent user selection | `boolean` | `false` |
| lazy | Create content on first selection and retain the instance afterward | `boolean` | `true` |
| custom-class | Root node custom class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Tab Slots

| Name | Description |
| --- | --- |
| default | Tab content |

## Platform Notes

The X Tabs implementation supports controlled switching, name resolution, disabled tabs, lazy loading, indicator styles, and public measurement methods. Set a unique `name` on every `wd-tab` when a business page depends on a stable active value.

[Return to the X installation guide](/en-US/x/guide/quick-use)
