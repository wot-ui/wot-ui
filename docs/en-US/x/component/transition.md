---
demoUrl: /x/demo/index.html#/pages/transition/index
---

# Transition

Transition applies an effect when an element enters or leaves. It supports fades, directional slides, and zoom animations.

## Component Type

### Fade In and Out

Set the animation type with `name`. `fade` is suitable for notices, overlays, and switching local content.

```html
<wd-transition :show="show" name="fade">
  <view>Content</view>
</wd-transition>
```

### Slide Animation

Built-in slides are `slide-up`, `slide-down`, `slide-left`, and `slide-right`.

```html
<wd-transition :show="show" name="slide-up">
  <view>Content</view>
</wd-transition>
```

### Zoom Animation

Built-in zooms are `zoom-in` and `zoom-out`.

```html
<wd-transition :show="show" name="zoom-in">
  <view>Content</view>
</wd-transition>
```

## Component State

### Show and Hide Control

`show` controls entering and leaving. When the value switches rapidly in the opposite direction, the component cancels the completion event from the previous transition and settles only the final state.

```html
<wd-transition :show="show" name="fade">
  <view>Switchable content</view>
</wd-transition>
```

### Animation Duration

`duration` accepts one numeric duration, a boolean, or separate enter and leave durations. `false` disables animation, while `true` uses the default `300ms`.

```html
<wd-transition :show="show" name="slide-up" :duration="{ enter: 300, leave: 500 }">
  <view>Content</view>
</wd-transition>
```

### Lazy Rendering and Hide After Leave

With `lazy-render`, content is created on first display. When `destroy` is `true`, the content is hidden with `display: none` after the leave animation. The slot instance is preserved.

```html
<wd-transition :show="show" lazy-render destroy>
  <view>Content</view>
</wd-transition>
```

## Special Style

### Custom Root Styles

Set the animation container size, background, and layout with `custom-style`. Add an external style class with `custom-class`.

```html
<wd-transition
  :show="show"
  name="zoom-in"
  custom-class="transition-card"
>
  <text>Custom content</text>
</wd-transition>
```

### Touch Move

`disable-touch-move` prevents touch movement inside the animation container. It affects only the component area and does not replace a page-level scroll lock.

```html
<wd-transition :show="show" disable-touch-move>
  <view>Content</view>
</wd-transition>
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| show | Whether the component is shown | `boolean` | `false` |
| name | Single animation name. Optional values are `fade`, `fade-up`, `fade-down`, `fade-left`, `fade-right`, `slide-up`, `slide-down`, `slide-left`, `slide-right`, `zoom-in`, and `zoom-out` | `TransitionName` | `fade` |
| duration | Animation duration. Accepts one duration, a toggle value, or separate `{ enter, leave }` values. Unit is `ms` | `number \| boolean \| { enter: number; leave: number }` | `300` |
| lazy-render | Whether to create content after its first display | `boolean` | `false` |
| destroy | Whether to hide content with `display: none` after leaving | `boolean` | `true` |
| disable-touch-move | Whether to prevent touch movement inside the component area | `boolean` | `false` |
| custom-style | Root node custom style | `string` | `''` |
| custom-class | Root node external style class | `string` | `''` |

### TransitionName

| Name | Description |
| --- | --- |
| fade | Fade in and out |
| fade-up | Fade up |
| fade-down | Fade down |
| fade-left | Fade left |
| fade-right | Fade right |
| slide-up | Slide up |
| slide-down | Slide down |
| slide-left | Slide left |
| slide-right | Slide right |
| zoom-in | Zoom in |
| zoom-out | Zoom out |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| before-enter | Triggered before the enter animation starts | - |
| enter | Triggered when the enter animation starts | - |
| after-enter | Triggered after the enter animation ends | - |
| before-leave | Triggered before the leave animation starts | - |
| leave | Triggered when the leave animation starts | - |
| after-leave | Triggered after the leave animation ends | - |
| click | Triggered when the animation root is clicked | - |

## Slots

| Name | Description |
| --- | --- |
| default | Content to which the animation is applied |
