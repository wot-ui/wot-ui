---
demoUrl: /x/demo/index.html#/pages/button/index
---

# Button

Button triggers an action, such as submitting content, opening a page, or invoking a platform capability.

## Component Type

### Type

Set the button type with `type`.

```html
<wd-button text="Primary button" />
<wd-button type="success" text="Success button" />
<wd-button type="info" text="Info button" />
<wd-button type="warning" text="Warning button" />
<wd-button type="danger" text="Danger button" />
```

## Component State

### Disabled

Set `disabled`. A disabled button does not emit clicks, form actions, or open capabilities.

```html
<wd-button disabled text="Disabled" />
```

### Loading

Set `loading`. A loading button does not emit clicks, form actions, or open capabilities.

```html
<wd-button loading text="Loading" />
```

### Custom Loading Indicator

Configure the loading indicator with `loadingProps`. When the property is omitted, the native indicator is used. When provided, the options supported by `wd-loading` are available.

```html
<wd-button loading :loading-props="{ type: 'dots', size: 20 }" text="Dot loading" />
```

## Component Variant

### Plain

Set `variant="plain"`.

```html
<wd-button variant="plain" text="Plain" />
```

### Dashed

Set `variant="dashed"`.

```html
<wd-button variant="dashed" text="Dashed" />
```

### Soft

Set `variant="soft"`.

```html
<wd-button variant="soft" text="Soft" />
```

### Subtle

Set `variant="subtle"`.

```html
<wd-button variant="subtle" text="Subtle" />
```

### Text

Set `variant="text"`.

```html
<wd-button variant="text" text="Text" />
```

## Component Style

### Size

Set `size` to `mini`, `small`, `medium`, or `large`.

```html
<wd-button size="mini" text="Mini button" />
<wd-button size="small" text="Small button" />
<wd-button size="medium" text="Medium button" />
<wd-button size="large" text="Large button" />
```

### Hairline and Round

For bordered variants such as `plain`, `dashed`, and `subtle`, set `hairline` to change the border to 0.5px. Set `round` for fully rounded corners.

```html
<wd-button variant="plain" hairline text="Hairline" />
<wd-button variant="plain" round text="Round button" />
```

## Special Style

### Custom Style

Append styles to the button root with `custom-style`. The `custom-class` external style class is also available.

```html
<wd-button custom-style="box-shadow:0px 2px 5px rgba(0,0,0,0.18);" text="Shadow button" />
```

## Content Form

### Text Button

Set the button label with `text`.

```html
<wd-button text="Default button" />
```

### Icon-only Button

Set only `icon` to render an icon-only button.

```html
<wd-button icon="delete" />
```

### Icon and Text Button

Set both `icon` and content to render an icon with text.

```html
<wd-button icon="download" text="Download" />
<wd-button icon="settings">Settings</wd-button>
```

### Icon Placement ^($LOWEST_VERSION$)

Set `icon-placement` to control the placement of the icon and loading indicator. Optional values are `'start'` and `'end'`, defaulting to `'start'`.

```html
<wd-button icon="arrow-left" text="Previous step" />
<wd-button icon="arrow-right" icon-placement="end" text="Next step" />
<wd-button icon-placement="end" loading text="Loading" />
```

### Default Slot

The default slot takes precedence over `text`.

```html
<wd-button icon="settings">Settings</wd-button>
```

### Dynamic Slot Content

In iOS App Vapor, do not add or remove the default slot itself at runtime. To switch content dynamically, keep the default slot and conditionally render its child nodes. Also provide fallback text through `text`.

```html
<wd-button text="Dynamic slot" @click="toggleSlotText">
  <text v-if="showSlotText">First message</text>
  <text v-else>Second message</text>
</wd-button>
```

```ts
import { ref } from 'vue'

const showSlotText = ref(true)

function toggleSlotText() {
  showSlotText.value = !showSlotText.value
}
```

## Layout Capability

### Block Button

Set `block` to make the button fill its parent container.

```html
<wd-button block round text="Save" />
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| type | Button type. Optional values are `primary`, `success`, `info`, `warning`, and `danger` | `ButtonType` | Inherited from Provider, `primary` at the root |
| variant | Button variant. Optional values are `base`, `plain`, `dashed`, `soft`, `subtle`, and `text` | `ButtonVariant` | Inherited from Provider, `base` at the root |
| size | Button size. Optional values are `mini`, `small`, `medium`, and `large` | `ButtonSize` | Inherited from Provider, `medium` at the root |
| round | Whether to use fully rounded corners | `boolean` | Inherited from Provider, `false` at the root |
| disabled | Whether the button is disabled | `boolean` | `false` |
| loading | Whether to show the loading state and block clicks | `boolean` | `false` |
| loading-color | Loading indicator color | `string` | Button text color |
| loading-props | Custom loading indicator configuration | `Partial<LoadingProps>` | - |
| block | Whether to fill the parent container | `boolean` | `false` |
| hairline | Whether a bordered variant uses a 0.5px border | `boolean` | `false` |
| text | Button text. The default slot takes precedence | `string` | `''` |
| icon | Icon name or image path | `string` | `''` |
| icon-placement ^($LOWEST_VERSION$) | Placement of the button icon component. Optional values are `start` and `end` | `ButtonIconPlacement` | `'start'` |
| open-type | Native open capability. See `ButtonOpenType` below | `ButtonOpenType` | - |
| form-type | Native form submit or reset action | `ButtonFormType` | - |
| lang | WeChat user information language. Optional values are `zh_CN`, `zh_TW`, and `en` | `ButtonLang` | - |
| session-from | WeChat customer service session source | `string` | - |
| send-message-title | WeChat customer service message card title | `string` | - |
| send-message-path | WeChat customer service message card path | `string` | - |
| send-message-img | WeChat customer service message card image | `string` | - |
| app-parameter | Parameter passed when WeChat opens an app | `string` | - |
| show-message-card | Whether to show the WeChat customer service message card | `boolean` | `false` |
| hover-stop-propagation | Whether to prevent the pressed state from appearing on ancestor nodes. This does not stop event bubbling | `boolean` | `false` |
| hover-start-time | Delay before the pressed state appears after pressing, in milliseconds | `number` | `20` |
| hover-stay-time | Time the pressed state remains after release, in milliseconds | `number` | `70` |
| button-id | Native button node identifier | `string` | `''` |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

### ButtonOpenType Open Capabilities

WeChat Mini Program supports all listed open capabilities. App Vapor supports only `agreePrivacyAuthorization`. Web does not bind `open-type`.

| Property | Description | Platform |
| --- | --- | --- |
| feedback | Open the feedback page | WeChat Mini Program |
| share | Trigger user sharing | WeChat Mini Program |
| getUserInfo | Get user information | WeChat Mini Program |
| contact | Open a customer service session | WeChat Mini Program |
| getPhoneNumber | Get a phone number | WeChat Mini Program |
| getRealtimePhoneNumber | Get a real-time phone number | WeChat Mini Program |
| launchApp | Open an app | WeChat Mini Program |
| openSetting | Open the authorization settings page | WeChat Mini Program |
| chooseAvatar | Get a user avatar | WeChat Mini Program |
| agreePrivacyAuthorization | Accept the privacy agreement | WeChat Mini Program, App Vapor |

`form-type` is handled by the target platform's native `button`. It does not automatically run WdForm validation.

## Events

| Event Name | Description | Parameters | Platform |
| --- | --- | --- | --- |
| click | Triggered when the button is clicked. Disabled and loading buttons do not trigger it | `event` | All |
| getuserinfo | User information callback | `event` | WeChat Mini Program |
| contact | Customer service message callback | `event` | WeChat Mini Program |
| getphonenumber | Phone number callback | `event` | WeChat Mini Program |
| getrealtimephonenumber | Real-time phone number callback | `event` | WeChat Mini Program |
| error | Open capability error callback | `event` | WeChat Mini Program |
| launchapp | App opened callback | `event` | WeChat Mini Program |
| opensetting | Authorization settings opened callback | `event` | WeChat Mini Program |
| chooseavatar | User avatar returned callback | `event` | WeChat Mini Program |
| agreeprivacyauthorization | Privacy agreement accepted callback | `event` | WeChat Mini Program, App Vapor |

## Slots

| Name | Description |
| --- | --- |
| default | Button content. Takes precedence over `text` |
