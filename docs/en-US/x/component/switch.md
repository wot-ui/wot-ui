---
demoUrl: /x/demo/index.html#/pages/switch/index
---

# Switch

Used to toggle between two states. `v-model` supports boolean, number, and string values. The component uses strict equality to determine the active state, so `0`, `'0'`, and `false` are different values.

## Component Types

### Basic Usage

```html
<wd-switch v-model="enabled" />
```

```ts
const enabled = ref(true)
```

### Modify Value

Set business values through `active-value` and `inactive-value`.

```html
<wd-switch
  v-model="workState"
  active-value="On duty"
  inactive-value="Off duty"
  @change="handleChange"
/>
```

```ts
const workState = ref('On duty')

function handleChange({ value }: { value: string | number | boolean }) {
  console.log(value)
}
```

## Component States

### Loading State

Setting `loading` displays the loading state and prevents new interactions. Use `loading-props` to customize the loading icon.

```html
<wd-switch v-model="enabled" loading />
<wd-switch
  v-model="enabled"
  loading
  :loading-props="{ type: 'dots', size: 18 }"
/>
```

### Disabled State

```html
<wd-switch v-model="enabled" disabled />
```

## Component Styles

### Modify Color

```html
<wd-switch
  v-model="enabled"
  active-color="#12b886"
  inactive-color="#f14646"
/>
```

### Text and Icons

```html
<wd-switch v-model="enabled" active-text="On" inactive-text="Off" />
<wd-switch v-model="enabled" active-icon="check" inactive-icon="close" />
<wd-switch
  v-model="enabled"
  active-action-icon="check"
  inactive-action-icon="close"
/>
```

`active-icon` replaces the active text, and `inactive-icon` replaces the inactive text. Icon names and image paths follow the public API of the Icon component.

### Shape and Size

```html
<wd-switch v-model="enabled" shape="round" />
<wd-switch v-model="enabled" shape="square" />
<wd-switch v-model="enabled" :size="36" />
```

Pass a number or a string with `px` to `size`. When another unit cannot be converted, the component uses the default theme size.

## Special Styles

### Use with Form

```html
<wd-form-item title="Receive notifications" center>
  <wd-switch v-model="enabled" size="20" />
</wd-form-item>
```

### Before Change Hook

`before-change` receives the target value. The switch changes only when the hook returns `true` or resolves to `true`. Returning `false`, rejecting the promise, or throwing an error keeps the original value.

```html
<wd-switch v-model="enabled" :before-change="beforeChange" />
```

```ts
const beforeChange = (value: boolean | string | number) =>
  uni.showModal({ title: 'Change the switch state?' }).then(({ confirm }) => confirm)
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | Bound value. The active state is used when it strictly equals the active value | `boolean \| string \| number` | `false` |
| disabled | Whether disabled | `boolean` | `false` |
| inactive-action-icon | Action button icon in the inactive state | `string` | - |
| active-action-icon | Action button icon in the active state | `string` | - |
| active-icon | Active state icon. When set, `active-text` is ignored | `string` | - |
| inactive-icon | Inactive state icon. When set, `inactive-text` is ignored | `string` | - |
| active-text | Active state text | `string` | `''` |
| inactive-text | Inactive state text | `string` | `''` |
| active-value | Active value | `boolean \| string \| number` | `true` |
| inactive-value | Inactive value | `boolean \| string \| number` | `false` |
| active-color | Active state background color | `string` | - |
| inactive-color | Inactive state background color | `string` | - |
| size | Switch size. Numbers are treated as `px` values | `string \| number` | - |
| shape | Shape. Optional values are `round`, `square` | `SwitchShape` | `'round'` |
| loading | Whether to show the loading state | `boolean` | `false` |
| loading-props | Loading configuration | `Partial<LoadingProps>` | - |
| before-change | Hook called before modification | `SwitchBeforeChange` | - |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Emitted when `v-model` is updated | `value: boolean \| string \| number` |
| change | Emitted after the value changes | `{ value }` |

## Slots

The component does not provide any slots.

## Platform Notes

X Icon currently exposes built-in icon names and image paths only. This version therefore does not include the classic version's `class-prefix` and CSS icon properties. To customize an icon, use a name or image path supported by X Icon.
