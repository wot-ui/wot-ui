---
demoUrl: /x/demo/index.html#/pages/avatar/index
---

# Avatar

Avatar represents a user or object and supports images, text, icons, and custom content.

## Component Types

### Basic Usage

Avatar supports images, text, and icons. The default slot takes precedence over the image, text, and icon.

```ts
const avatarURL = '/static/demo/avatar.png'
```

```html
<wd-avatar :src="avatarURL" />
<wd-avatar text="U" />
<wd-avatar icon="user" />
```

### Avatar Group

Use `wd-avatar-group` to combine multiple avatars.

```html
<wd-avatar-group>
  <wd-avatar :src="avatarURL" />
  <wd-avatar icon="star-fill" />
  <wd-avatar text="A" bg-color="#1c64fd" />
  <wd-avatar text="B" bg-color="#22b8cf" />
</wd-avatar-group>
```

## Component States

### Clickable

Clicking an avatar emits `click`. The event does not contain parameters.

```html
<wd-avatar size="large" :src="avatarURL" @click="handleClick" />
<wd-avatar size="large" text="Tap me" bg-color="#1c64fd" @click="handleClick" />
```

```ts
import { useToast } from '@/uni_modules/wot-ui-x/components/wd-toast'

const toast = useToast()

function handleClick() {
  toast.show('Avatar clicked')
}
```

### Image Load Failure

When an image fails to load, the component emits `error`. This can be used to replace the avatar or display fallback content.

```html
<wd-avatar :src="avatarURL" @error="handleError" />
```

## Component Styles

### Avatar Shape

Set `shape` to `round` or `square`. When an avatar does not set a shape explicitly, it inherits the AvatarGroup shape. The root-level default is `round`.

```html
<wd-avatar :src="avatarURL" shape="round" />
<wd-avatar :src="avatarURL" shape="square" />
```

### Avatar Size

Preset sizes are `large`, `medium`, `normal`, and `small`. A number or string with a unit can also be used. Numbers are treated as `px`. The number `0` follows the classic truthiness fallback and uses the AvatarGroup size, or `normal` at the root.

```html
<wd-avatar :src="avatarURL" size="large" />
<wd-avatar :src="avatarURL" size="normal" />
<wd-avatar :src="avatarURL" :size="60" />
<wd-avatar :src="avatarURL" size="40px" />
<wd-avatar :src="avatarURL" size="100rpx" />
```

### Custom Colors

Use `bg-color` to set the background color and `color` to set text color. When only the background color is set, text falls back to white. A built-in icon uses the Avatar icon theme color independently of `color`; place a `wd-icon` in the default slot when the icon color must be customized.

```html
<wd-avatar bg-color="#dc143c" color="#ffffff" text="W" />
<wd-avatar bg-color="#228b22" color="#ffffff" text="O" />
<wd-avatar bg-color="#eeeeee" color="#7b8198" icon="user" />
```

## Special Styles

### Avatar with Badge

Place an avatar inside `wd-badge` to display a numeric or dot badge.

```html
<wd-badge :value="10" type="primary">
  <wd-avatar :src="avatarURL" shape="square" />
</wd-badge>
<wd-badge :value="20" type="danger">
  <wd-avatar :src="avatarURL" shape="square" />
</wd-badge>
<wd-badge is-dot>
  <wd-avatar text="A" shape="square" bg-color="#1c64fd" />
</wd-badge>
```

## Content Forms

### Custom Content

The default slot accepts any avatar content.

```html
<wd-avatar>
  <view class="avatar-content">
    <text class="avatar-content__text">VIP</text>
  </view>
</wd-avatar>
<wd-avatar>
  <wd-icon name="star-fill" size="24px" color="#f57f00" />
</wd-avatar>
```

## Layout Capabilities

### Limit Avatar Group Count

When `max-count` is set, only the first N members are displayed and the remaining members collapse into one avatar. Use `collapse-avatar` to replace the default `+N` text.

```html
<wd-avatar-group :max-count="3">
  <wd-avatar :src="avatarURL" />
  <wd-avatar icon="star-fill" />
  <wd-avatar text="A" bg-color="#1c64fd" />
  <wd-avatar text="B" bg-color="#228b22" />
  <wd-avatar text="C" bg-color="#dc143c" />
</wd-avatar-group>

<wd-avatar-group :max-count="2" collapse-avatar="More">
  <wd-avatar :src="avatarURL" />
  <wd-avatar icon="star-fill" />
  <wd-avatar text="A" bg-color="#1c64fd" />
</wd-avatar-group>
```

### Avatar Group Cascading Direction

Use `cascading` to control whether avatars on the left or right are stacked above their neighbors.

```html
<wd-avatar-group cascading="left-up" :max-count="4">
  <wd-avatar :src="avatarURL" />
  <wd-avatar icon="star-fill" />
  <wd-avatar text="A" bg-color="#1c64fd" />
  <wd-avatar text="B" bg-color="#228b22" />
</wd-avatar-group>

<wd-avatar-group cascading="right-up" :max-count="4">
  <wd-avatar :src="avatarURL" />
  <wd-avatar icon="star-fill" />
  <wd-avatar text="A" bg-color="#1c64fd" />
  <wd-avatar text="B" bg-color="#228b22" />
</wd-avatar-group>
```

### Vertical Stack

When `vertical` is enabled, the avatar group is arranged vertically.

```html
<wd-avatar-group vertical :max-count="4">
  <wd-avatar :src="avatarURL" />
  <wd-avatar icon="star-fill" />
  <wd-avatar text="A" bg-color="#1c64fd" />
  <wd-avatar text="B" bg-color="#228b22" />
</wd-avatar-group>
```

## Avatar Attributes

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| src | Image address | `string` | `''` |
| text | Text content | `string` | `''` |
| size | Avatar size. Valid presets are `large`, `medium`, `normal`, and `small`. Numbers and strings with units are also supported. The number `0` falls back to the group size or root `normal`. | `string \| number` | Inherits AvatarGroup. Root-level default is `normal`. |
| shape | Avatar shape. Valid values are `round` and `square`. | `AvatarShape` | Inherits AvatarGroup. Root-level default is `round`. |
| bg-color | Background color | `string` | `''` |
| color | Text color. A built-in icon keeps the Avatar icon theme color. | `string` | `''` |
| icon | Icon name | `string` | `''` |
| mode | Image fill mode. Refer to the Img component for valid values. | `ImageMode` | `aspectFill` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## Avatar Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| click | Emitted when the avatar is clicked | - |
| error | Emitted when the image fails to load | `unknown` |

## Avatar Slots

| Name | Description |
| --- | --- |
| default | Custom avatar content. Takes precedence over `src`, `text`, and `icon`. |

## AvatarGroup Attributes

| Parameter | Description | Type | Default |
| --- | --- | --- | --- |
| max-count | Maximum number of avatars to display. Additional avatars are collapsed. When omitted, `0`, or invalid, the count is unlimited. | `number` | - |
| cascading | Cascading direction. Valid values are `left-up` and `right-up`. | `AvatarGroupCascadingValue` | `left-up` |
| shape | Shape shared by avatars in the group. Child avatars can override it explicitly. | `AvatarShape` | `round` |
| size | Size shared by avatars in the group. Child avatars can override it explicitly. | `string \| number` | `normal` |
| collapse-avatar | Text for the collapsed avatar. When omitted, `+N` is displayed. | `string` | `''` |
| vertical | Whether to arrange and stack avatars vertically | `boolean` | `false` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## AvatarGroup Slots

| Name | Description |
| --- | --- |
| default | Avatar list containing `wd-avatar` components |

## AvatarGroup Methods

AvatarGroup does not expose public instance methods.
