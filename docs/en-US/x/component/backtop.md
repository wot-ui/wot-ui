---
demoUrl: /x/demo/index.html#/pages/backtop/index
---

# Backtop

Backtop returns the page to the top. The component reads the page scroll distance supplied by the parent and calls `uni.pageScrollTo` when clicked.

## Component Types

### Basic Usage

Read the scroll distance in the page `onPageScroll` callback and pass it to the component through `scroll-top`. The button is visible when the scroll distance is strictly greater than `top`.

```html
<wd-backtop :scroll-top="scrollTop" />
```

```ts
import { onPageScroll } from '@dcloudio/uni-app'
import { ref } from 'vue'

const scrollTop = ref(0)

onPageScroll((event) => {
  scrollTop.value = event.scrollTop
})
```

## Component Variants

### Shape and Text

`shape` supports `circle` and `square`. When `text` is set, the button displays the text below its icon.

```html
<wd-backtop
  :scroll-top="scrollTop"
  shape="square"
  text="TOP"
/>
```

### Custom Icon

The default slot replaces the built-in icon and text.

```html
<wd-backtop :scroll-top="scrollTop">
  <text>TOP</text>
</wd-backtop>
```

## Component Styles

### Custom Display Distance

`top` is measured in `px` and defaults to `300`.

```html
<wd-backtop :scroll-top="scrollTop" :top="600" />
```

### Custom Style

Use `custom-style` to adjust the button appearance and `icon-style` to adjust the built-in icon. The `color` and `font-size` values in `icon-style` are parsed and passed to the Icon component in the uni-app x version.

```html
<wd-backtop
  :scroll-top="scrollTop"
  custom-style="background:#1C64FD;color:#FFFFFF;"
  icon-style="color:#FFFFFF;"
/>
```

### Custom Scroll Duration

`duration` is measured in `ms`. Passing `0` explicitly returns to the top without animation.

```html
<wd-backtop
  :scroll-top="scrollTop"
  :duration="1000"
/>
```

## Component States

### Show and Hide

The button enters when `scrollTop > top`. When the condition is no longer met, the component plays a fade-out animation of about 300 ms before hiding. If the threshold is crossed quickly, only the latest state is applied.

## Backtop Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| scroll-top | Page scroll distance in `px` | `number` | Required |
| text | Button text. No text is shown when empty | `string` | - |
| top | Show the button when the scroll distance is strictly greater than this value, in `px` | `number` | `300` |
| duration | Scroll duration when returning to the top, in `ms` | `number` | `100` |
| z-index | Component stacking level | `number` | `10` |
| icon-style | Custom style for the built-in icon | `string` | `''` |
| shape | Button shape. Optional values are `circle` and `square` | `BacktopShape` | `'circle'` |
| bottom | Distance from the bottom of the screen in `px` | `number` | `100` |
| right | Distance from the right side of the screen in `px` | `number` | `20` |
| custom-style | Custom style for the root node | `string` | `''` |
| custom-class | Custom class for the root node | `string` | `''` |

## Backtop Slots

| Name | Description |
| --- | --- |
| default | Custom button content |

## Platform Notes

The component always calls `uni.pageScrollTo`, so it is designed for pages that scroll at the page level. When page content is scrolled inside a `scroll-view`, use that container's API to return to the top. `scroll-top` must be updated continuously from page scroll events. The component does not listen to page scrolling on its own.

[Back to the uni-app x installation guide](/en-US/x/guide/quick-use)
