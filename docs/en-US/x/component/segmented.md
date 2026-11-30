---
demoUrl: /x/demo/index.html#/pages/segmented/index
---

# Segmented

Segmented displays multiple options and lets the user choose one of them.

## When to Use

- Switch between a small number of mutually exclusive options.
- Update associated content when the selected option changes.

## Component Type

### Basic Usage

Set the options with `options` and bind the active value with `v-model:value`.

```html
<wd-segmented :options="options" v-model:value="current" />
```

```ts
const options = ['Comments', 'Likes', 'Contributions', 'Tips']
const current = ref('Comments')
```

When the bound value is not present in the options and the options are not empty, the component falls back to the first option and emits `update:value` and `change`.

## Component State

### Disable the Entire Segmented Control

```html
<wd-segmented
  :options="options"
  v-model:value="current"
  disabled
/>
```

### Disable an Individual Option

Object options support `disabled`. The externally bound value may still point to a disabled option, but a user click does not change the selected value.

```html
<wd-segmented :options="options" v-model:value="current" />
```

```ts
const options: SegmentedOption[] = [
  { value: 'Comments' },
  { value: 'Likes', disabled: true },
  { value: 'Contributions' }
]
```

## Component Variant

### Outline Theme

`theme` supports `card` and `outline`.

```html
<wd-segmented
  :options="options"
  v-model:value="current"
  theme="outline"
/>
```

## Component Styles

### Custom Labels

The `label` slot receives the current option. The `payload` property on an object option is passed to the slot unchanged, which is useful for avatars and other business data.

```html
<wd-segmented :options="options" v-model:value="current">
  <template #label="{ option }">
    <view class="section-slot">
      <image class="avatar" :src="option.payload.avatar" />
      <text class="name">{{ option.value }}</text>
    </view>
  </template>
</wd-segmented>
```

## Special Styles

### Switch Vibration

With `vibrate-short`, the component triggers a short vibration when the bound value changes. If the platform lacks the capability or the call fails, the selection still updates normally.

```html
<wd-segmented
  :options="options"
  v-model:value="current"
  vibrate-short
/>
```

### Use in Popup

After the popup finishes its enter animation, call `updateActiveStyle` to measure the slider position again.

```html
<wd-popup v-model="show" position="bottom" @after-enter="handlePopupShow">
  <wd-segmented
    ref="segmentedRef"
    :options="options"
    v-model:value="current"
  />
</wd-popup>
```

```ts
const segmentedRef = ref<SegmentedInstance | null>(null)

function handlePopupShow() {
  segmentedRef.value?.updateActiveStyle()
}
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| value / v-model:value | Current selected value | `string \| number` | Required |
| options | Option collection | `string[] \| number[] \| SegmentedOption[]` | Required. Runtime default is `[]` |
| disabled | Whether to disable the entire segmented control | `boolean` | `false` |
| theme | Theme style. Optional values are `card` and `outline` | `SegmentedTheme` | `'card'` |
| vibrate-short | Whether to trigger a short vibration when the current value changes | `boolean` | `false` |
| custom-class | Root node custom class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

### SegmentedOption

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| value | Option value | `string \| number` | - |
| disabled | Whether the option is disabled | `boolean` | `false` |
| payload | Additional data passed unchanged to the slot and events | `any` | - |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| change | Triggered when an available option is switched and the value changes | `SegmentedOption \| { value }` |
| click | Triggered when an available option is clicked | `SegmentedOption \| { value }` |
| update:value | Triggered when the current value changes | `string \| number` |

## Methods

| Method Name | Description | Parameters |
| --- | --- | --- |
| updateActiveStyle | Measure the active option again and update the slider position | `(animation?: boolean) => void` |

## Slots

| Name | Description | Parameters |
| --- | --- | --- |
| label | Option label content | `{ option: SegmentedOption }` |

## Platform Notes

The component does not continuously poll layout when the number of options or container size changes at runtime. When a popup opens or a container size changes, call `updateActiveStyle` to measure again explicitly.

[Return to the X installation guide](/en-US/x/guide/quick-use)
