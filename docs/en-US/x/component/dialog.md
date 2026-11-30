---
demoUrl: /x/demo/index.html#/pages/dialog/index
---

# Dialog

Dialog displays Alert, Confirm, and Prompt dialogs through a functional channel, with support for titles, input validation, asynchronous confirmation, button configuration, slots, and open capabilities.

## Component Types

### Alert Dialog

`alert()` shows a single confirm button. Unhandled closing can be rejected, so the calling side should handle the Promise.

```ts
import { useDialog } from '@/uni_modules/wot-ui-x'

const dialog = useDialog()

void dialog
  .alert({
    title: 'Tip',
    msg: 'This is a message prompt'
  })
  .catch(() => {})
```

### Confirm Dialog

`confirm()` shows confirm and cancel buttons. After the user confirms, the Promise resolves to `{ action: 'confirm' }`; on cancel, close, or programmatic close the Promise rejects.

```ts
dialog
  .confirm({
    title: 'Confirm action',
    msg: 'Continue with this operation?'
  })
  .then(() => {
    uni.showToast({ title: 'Confirmed', icon: 'none' })
  })
  .catch(() => {
    uni.showToast({ title: 'Cancelled', icon: 'none' })
  })
```

### Prompt Dialog

`prompt()` shows an input box. `inputValue` is used first as the initial value; when `textareaProps` is present, a multiline text input is used instead.

```ts
dialog
  .prompt({
    title: 'Please enter content',
    msg: 'The entered content is returned with the confirmation result',
    inputValue: '',
    inputProps: {
      placeholder: 'Please enter'
    }
  })
  .then((result) => {
    console.log(result.value)
  })
  .catch(() => {})
```

## Component States

### Pre-confirm Validation

`beforeConfirm` can return a boolean or a Promise. When it returns `false`, the dialog stays open, which is suitable for remote validation or secondary confirmation.

```ts
dialog.confirm({
  title: 'Submit',
  msg: 'Closes only after the asynchronous check passes',
  beforeConfirm: async () => {
    return await checkForm()
  }
})
```

### Input Validation

Prompt supports regex and function validation. `inputValidate` returns a boolean or a string. `true` and non-empty strings pass validation. `false` and an empty string block submission. Use `inputError` to set the message shown when validation fails.

```ts
dialog.prompt({
  title: 'Validate input',
  msg: 'Please enter 3 to 8 characters',
  inputPattern: /^.{3,8}$/,
  inputError: 'Please enter 3 to 8 characters'
})
```

## Component Variants

### Style and Layout

`theme` supports `button` and `text`. `actionLayout` supports `horizontal` and `vertical`.

```ts
dialog.confirm({
  title: 'Text button',
  msg: 'Suitable for confirmation scenarios with short content and clear actions',
  theme: 'text',
  actionLayout: 'vertical'
})
```

### Custom Action Buttons

When `actions` is non-empty, custom buttons take priority over the default confirm and cancel buttons. Clicking a custom button immediately settles the dialog with `action: 'confirm'`. It skips input validation and `beforeConfirm` and does not wait for the Promise returned by `click`. Use the default confirm button when confirmation depends on validation.

```ts
dialog.show({
  title: 'Choose the next action',
  msg: 'Select how to proceed',
  actions: [
    {
      text: 'Handle later',
      click: () => handleLater()
    },
    {
      text: 'Handle now',
      type: 'primary',
      click: () => handleNow()
    }
  ]
})
```

## Component Styles

### Icon and Header Image

`icon` supports `success`, `info`, `warning`, `danger`, or any icon name. Visuals can be adjusted with `iconProps` and `headerImage`. The `alert()`, `confirm()`, and `prompt()` convenience methods also normalize `iconColor`; `show()` does not, so pass `iconProps.color` directly when using `show()`.

```ts
dialog.alert({
  title: 'Operation successful',
  msg: 'Content saved',
  icon: 'success'
})
```

### Close and Mask

```ts
dialog.alert({
  title: 'Closable prompt',
  msg: 'You can click the close button',
  showClose: true,
  closeOnClickModal: true
})
```

## Special Styles

### Slots

Each `wd-dialog` binds an independent channel through `selector`. The default slot replaces the content area, and the `actions` slot fully replaces the action area.

```html
<wd-dialog selector="dialog-content-slot" root-portal>
  <view class="custom-content">
    <wd-rate v-model="rating" />
  </view>
</wd-dialog>

<wd-dialog selector="dialog-actions-slot" root-portal>
  <template #actions="{ close }">
    <wd-button block type="primary" text="Handle later" @click="close" />
  </template>
</wd-dialog>
```

```ts
const contentDialog = useDialog('dialog-content-slot')
const actionsDialog = useDialog('dialog-actions-slot')
```

### Root Portal

`root-portal` defaults to `false`, so regular dialogs stay rendered in the current component tree. To detach to the page root, configure the page root as shown in [RootPortal](./root-portal), then set `root-portal` on the corresponding `wd-dialog`. The functional parameters of `useDialog` use a string selector; the object form of the selector is kept only for type compatibility.

### OpenType

Button open capabilities depend on the target platform. WeChat Mini Program can integrate phone number, user info, customer service, settings page, and other capabilities; App currently integrates `agreePrivacyAuthorization`; Web does not support them. Open capability results must be determined by real authorization callbacks; the business side must not fabricate a success state.

## Methods

### useDialog

| Method Name | Description | Parameters | Return Value |
| --- | --- | --- | --- |
| useDialog | Creates or retrieves the dialog channel for the specified selector within the same scope | `selector?: string` | `Dialog` |
| show | Opens the dialog according to `options.type` | `options: DialogOptions \| string` | `Promise<DialogResult>` |
| alert | Opens an Alert dialog | `options: DialogOptions \| string` | `Promise<DialogResult>` |
| confirm | Opens a Confirm dialog | `options: DialogOptions \| string` | `Promise<DialogResult>` |
| prompt | Opens a Prompt dialog | `options: DialogOptions \| string` | `Promise<DialogResult>` |
| close | Closes the current unfinished request | - | `void` |

`DialogResult` contains `action` and an optional `value`. The `action` can be `confirm`, `cancel`, `modal`, or `close`.

## Options

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| show | Whether to show the dialog; the actual visibility is controlled by the functional channel | `boolean` | `false` |
| title | Title | `string` | `''` |
| msg | Message content | `string` | `''` |
| type | Dialog type; optional values are `alert`, `confirm`, `prompt` | `DialogType` | `alert` |
| theme | Button style; optional values are `button`, `text` | `DialogTheme` | `button` |
| zIndex | Dialog z-index | `number` | `99` |
| lazyRender | Whether content is created only after the first open | `boolean` | `true` |
| headerImage | Top banner image URL | `string` | - |
| icon | Built-in status icon or any icon name | `string` | - |
| iconColor | Custom icon color normalized by `alert()`, `confirm()`, and `prompt()`. `show()` does not consume this shortcut field. | `string` | - |
| iconProps | Passed-through Icon component props | `Partial<IconProps>` | - |
| inputValue | Prompt input initial value | `string \| number` | - |
| inputProps | Prompt embedded Input props | `Partial<InputProps>` | `{ type: 'text', modelValue: '' }` |
| textareaProps | Prompt embedded Textarea props; when present, selects multiline input | `Partial<TextareaProps>` | - |
| inputPattern | Prompt regex validation | `RegExp` | - |
| inputValidate | Prompt function validation; returns a truthy value to pass | `(value: string \| number) => boolean \| string` | - |
| inputError | Validation failure prompt | `string` | `''` |
| showErr | Whether to show the error message | `boolean` | `false` |
| actionLayout | Action button layout; optional values are `horizontal`, `vertical` | `DialogActionLayout` | `horizontal` |
| showCancelButton | Whether to show the cancel button. Normalized only by `alert()`, `confirm()`, and `prompt()`. | `boolean` | - |
| confirmButtonText | Confirm-button shortcut text. Normalized only by `alert()`, `confirm()`, and `prompt()`. | `string` | - |
| cancelButtonText | Cancel-button shortcut text. Normalized only by `alert()`, `confirm()`, and `prompt()`. | `string` | - |
| confirmButtonProps | Confirm button configuration | `DialogBoxButtonOption` | `{}` |
| cancelButtonProps | Cancel button configuration | `DialogBoxButtonOption` | - |
| actions | Custom action buttons; when non-empty, take priority over confirm and cancel buttons | `DialogAction[]` | - |
| closeOnClickModal | Whether clicking the mask closes the dialog | `boolean` | `false` |
| showClose | Whether to show the close button | `boolean` | `false` |
| beforeConfirm | Pre-confirm hook for the default confirm button. Returning `false` keeps the dialog open | `DialogBeforeConfirm` | - |

The shortcut fields `iconColor`, `showCancelButton`, `confirmButtonText`, and `cancelButtonText` are normalized by `alert()`, `confirm()`, and `prompt()`. `show()` reads the regular fields directly. For example, set `iconProps.color` for a custom icon through `show()`.

### DialogAction

| Field | Description | Type |
| --- | --- | --- |
| text | Button text | `string` |
| click | Click callback | `() => void \| Promise<void>` |
| Other fields | Passed-through Button props and open capability callbacks | `Partial<ButtonProps>`, `DialogButtonOpenTypeEvents` |

## Attributes

`wd-dialog` declares the following attributes for compatibility with the classic API. The actual dialog state is driven by the channel that `useDialog` writes to; `selector` and `root-portal` directly participate in the component channel and render positioning.

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| selector | Identifier that distinguishes dialog channels within the same page | `string` | `''` |
| root-portal | Whether to detach to the current page Portal host | `boolean` | `false` |
| title | Title declaration | `string` | `''` |
| msg | Message declaration | `string` | `''` |
| type | Dialog type declaration | `DialogType` | `alert` |
| theme | Button style declaration | `DialogTheme` | `button` |
| z-index | Stacking declaration | `number` | `99` |
| lazy-render | Content lazy render declaration | `boolean` | `true` |
| header-image | Top image declaration | `string` | - |
| icon | Icon declaration | `string` | - |
| icon-color | Icon color declaration | `string` | - |
| icon-props | Icon props declaration | `Partial<IconProps>` | - |
| input-props | Input props declaration | `Partial<InputProps>` | - |
| textarea-props | Textarea props declaration | `Partial<TextareaProps>` | - |
| input-pattern | Input regex declaration | `RegExp` | - |
| input-validate | Input function validation declaration | `DialogOptions['inputValidate']` | - |
| input-error | Input error declaration | `string` | - |
| show-err | Error message visibility declaration | `boolean` | `false` |
| action-layout | Action layout declaration | `DialogActionLayout` | `horizontal` |
| confirm-button-props | Confirm button declaration | `DialogBoxButtonOption` | - |
| cancel-button-props | Cancel button declaration | `DialogBoxButtonOption` | - |
| show-cancel-button | Cancel button visibility declaration | `boolean` | - |
| confirm-button-text | Confirm button text declaration | `string` | - |
| cancel-button-text | Cancel button text declaration | `string` | - |
| actions | Custom buttons declaration | `DialogAction[]` | - |
| close-on-click-modal | Mask closing declaration | `boolean` | `false` |
| show-close | Close button declaration | `boolean` | `false` |
| before-confirm | Pre-confirm hook declaration | `DialogBeforeConfirm` | - |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Events

`wd-dialog` declares no component events. Interaction results are settled through the Promise returned by `useDialog()`.

The `wd-dialog` component instance exposes no methods; `show`, `alert`, `confirm`, `prompt`, and `close` belong to the channel methods returned by `useDialog()`.

## Slots

| Name | Description | Parameters |
| --- | --- | --- |
| header | Replaces the entire header | - |
| image | Replaces the top image | - |
| title | Replaces the title content | `{ icon, title, iconProps }` |
| default | Replaces the dialog body content | `{ msg, type, inputValue, showErr, inputError }` |
| actions | Replaces the action area | `{ confirm, cancel, close }` |
