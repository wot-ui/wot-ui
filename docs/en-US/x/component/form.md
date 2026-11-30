---
demoUrl: /x/demo/index.html#/pages/form/index
---

# Form

A form consists of `wd-form`, `wd-form-item`, and input controls. `wd-form` manages the data model, error messages, disabled state, and field registration. `wd-form-item` displays the title, description, required marker, and validation error.

## Validation Engine

`FormSchema` receives the entire form model. `validate()` returns an issue array or a promise that resolves to an issue array. Each issue locates a field through its `path` array, and the form layer joins the path with dots.

```ts
import type { FormSchema } from '@/uni_modules/wot-ui-x/components/wd-form/types'

const schema: FormSchema = {
  validate(model) {
    return model.phone ? [] : [{ path: ['phone'], message: 'Enter a phone number' }]
  },
  isRequired(path) {
    return path === 'phone'
  }
}
```

### Zod Installation

Zod is not included in the component library runtime. Install it in the application before using `zodAdapter`.

```bash
pnpm add zod
```

### Using with zodAdapter

`zodAdapter` depends only on the structural `safeParse()` contract and does not bundle Zod. Import Zod in the application that uses it.

```ts
import { z } from 'zod'
import { zodAdapter } from '@/uni_modules/wot-ui-x/components/wd-form'

const schema = zodAdapter(
  z.object({
    contact: z.string().min(1, 'Enter a contact'),
    phone: z.string().min(11, 'Enter a phone number')
  })
)
```

## Custom Validation Engine

A custom engine can return an issue array synchronously or return a promise. The `validate()` method rejects only when the schema throws or its promise rejects.

## Component Types

### Basic Usage

Declare the data object on `model` and use `prop` on `wd-form-item` to specify the field path.

```vue
<wd-form ref="formRef" :model="model" :schema="schema">
  <wd-form-item title="Contact" prop="contact">
    <wd-input v-model="model.contact" />
  </wd-form-item>
</wd-form>
```

## Component Configuration

### Validation Error Prompt Method

`error-type` accepts `message`, `toast`, or `none`. `toast` displays only the first error in form-item order.

```vue
<wd-form :model="model" :schema="schema" error-type="toast" />
```

### Disable Form Controls

When `disabled` is enabled, internal controls that support a disabled state inherit it, and `wd-form-item` also blocks click entry points.

```vue
<wd-form :model="model" disabled />
```

### Hidden Field Validation

Form items unmounted with `v-if` do not participate in visible error matching or the final `valid` result. They participate in validation again after they are mounted.

```vue
<wd-form-item v-if="showExtra" title="Additional field" prop="extra">
  <wd-input v-model="model.extra" />
</wd-form-item>
```

### Dynamic Form

The `prop` field supports dot paths and array indexes, such as `contacts.0.value`. After form items are added or removed dynamically, currently mounted fields participate in validation again.

```vue
<wd-form-item
  v-for="(item, index) in model.contacts"
  :key="item.key"
  :prop="`contacts.${index}.value`"
>
  <wd-input v-model="item.value" />
</wd-form-item>
```

#### Validation Trigger Timing

`validate-trigger` accepts `change`, `blur`, `submit`, or an array of those values. `submit` responds only to an explicit `validate()` call. The property with the same name on `wd-form-item` takes precedence over the form configuration. An empty array disables automatic validation.

```vue
<wd-form :model="model" :schema="schema" validate-trigger="change" />
<wd-form-item prop="phone" validate-trigger="blur">
  <wd-input v-model="model.phone" />
</wd-form-item>
```

## Specify Field Validation

Use `validate(prop)` to validate one field and `validate([propA, propB])` to validate multiple fields. Parent and child paths participate in matching, but an exact path takes precedence.

```ts
await formRef.value?.validate('phone')
await formRef.value?.validate(['contact', 'phone'])
```

### Complex Form

Input controls can be placed directly in the default slot of `wd-form-item`. A complex form can combine inputs, text areas, counters, and selection controls.

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model | Form data object | `Record<string, any>` | Required |
| schema | Form validation definition | `FormSchema` | - |
| validate-trigger | Validation trigger. Optional values are `change`, `blur`, `submit`, or an array of those values | `FormValidateTrigger \| FormValidateTrigger[]` | `submit` |
| reset-on-change | Whether to clear messages when the model changes | `boolean` | `true` |
| error-type | Error message mode. Optional values are `toast`, `message`, and `none` | `'toast' \| 'message' \| 'none'` | `message` |
| disabled | Whether to disable form controls that support a disabled state | `boolean` | `false` |
| border | Whether form items other than the first inherit a top border | `boolean` | `false` |
| center | Whether form-item content is vertically centered | `boolean` | `false` |
| size | Cell size. The supported value is `large` | `CellSize` | - |
| title-width | Width of the left title. Falls back to `98px` when the FormItem has no own value and the Form value is falsey | `string \| number` | - |
| layout | Form layout. Optional values are `horizontal` and `vertical`. FormItem falls back to `horizontal` when no truthy value is inherited | `CellLayout` | - |
| value-align | Alignment of right-side content. Optional values are `left`, `right`, and `center`. FormItem falls back to `left` when no truthy value is inherited | `CellValueAlign` | - |
| asterisk-position | Required-asterisk position. Optional values are `start` and `end`. FormItem falls back to `start` when no truthy value is inherited | `CellAsteriskPosition` | - |
| hide-asterisk | Whether to hide the required asterisk | `boolean` | `false` |
| ellipsis | Whether to hide overflow and show an ellipsis | `boolean` | `false` |
| custom-class | Style class for the root node | `string` | `''` |
| custom-style | Style for the root node | `string` | `''` |

## Methods

| Method | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| validate | Validate all, one, or multiple registered fields | `prop?: string \| string[]` | `Promise<{ valid, errors }>` |
| reset | Clear validation messages without resetting the model | - | - |

### FormItem Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| prop | Form model field name. Supports dot paths and array indexes | `string` | - |
| title | Left-side title | `string` | - |
| value | Value displayed on the right | `string \| number` | - |
| placeholder | Placeholder shown when the value is empty | `string` | - |
| prefix-icon | Prefix icon name | `string` | - |
| icon-size | Icon size | `string \| number` | - |
| label | Description below the title | `string` | - |
| clickable | Whether to enable click feedback | `boolean` | `false` |
| is-link | Whether to show a right arrow and enable click feedback | `boolean` | `false` |
| disabled | Whether disabled. Inherits Form when omitted | `boolean` | Inherits Form |
| size | Cell size | `CellSize` | Inherits Form |
| border | Whether to show a border. When omitted, only non-first items inherit `Form.border`. | `boolean` | Inherits Form |
| title-width | Title width. An explicit item `0` is preserved; when the item value is omitted, a falsey Form value falls back to `98px`. | `string \| number` | Inherits Form |
| center | Whether content is vertically centered | `boolean` | Inherits Form |
| required | Whether the field is required. Explicit `true` wins; `false` does not suppress `schema.isRequired`. | `boolean` | Determined by schema |
| validate-trigger | Validation trigger | `FormValidateTrigger \| FormValidateTrigger[]` | Inherits Form |
| layout | Form-item layout. A falsey inherited value falls back to `horizontal`. | `CellLayout` | Inherits Form |
| value-align | Alignment of right-side content. A falsey inherited value falls back to `left`. | `CellValueAlign` | Inherits Form |
| ellipsis | Whether to show an ellipsis | `boolean` | Inherits Form |
| asterisk-position | Required-asterisk position. A falsey inherited value falls back to `start`. | `CellAsteriskPosition` | Inherits Form |
| hide-asterisk | Whether to hide the required asterisk | `boolean` | Inherits Form |
| custom-prefix-class | Style class for the prefix icon | `string` | `''` |
| custom-label-class | Style class for the label slot | `string` | `''` |
| custom-value-class | Style class for the value slot | `string` | `''` |
| custom-title-class | Style class for the title slot | `string` | `''` |
| custom-class | Style class for the root node | `string` | `''` |
| custom-style | Style for the root node | `string` | `''` |

### FormSchema Data Structure

| Key | Description | Type |
| --- | --- | --- |
| validate | Validate the model and return an issue array | `(model) => FormSchemaIssue[] \| Promise<FormSchemaIssue[]>` |
| isRequired | Determine the required marker from a field path | `(path: string) => boolean \| undefined` |

## FormItem Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| click | Emitted when `clickable` or `is-link` is enabled and the form item is not disabled | - |

## Slots

| Component | Name | Description |
| --- | --- | --- |
| wd-form | default | Form fields and actions |
| wd-form-item | default | Form-item content. Displays `value` or `placeholder` when omitted |
| wd-form-item | title | Custom left-side title |
| wd-form-item | label | Description below the title |

## Platform Notes

Web uses read-only VNode order, App uses the public element tree, and WeChat Mini Program uses registration order. Order is used only for presentation details of the current form item, such as error display and borders. The public API does not depend on platform-specific internal fields.

## External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Root-node style for Form or FormItem |
| custom-prefix-class | Prefix-icon style for FormItem |
| custom-label-class | Label-slot style for FormItem |
| custom-value-class | Value-slot style for FormItem |
| custom-title-class | Title-slot style for FormItem |

[Back to the uni-app x installation guide](/en-US/x/guide/quick-use)
