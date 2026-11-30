---
demoUrl: /x/demo/index.html#/pages/sticky/index
---

# Sticky

Keeps content fixed at a specified offset while the page scrolls. Use `wd-sticky-box` to limit the sticky area.

## Component Types

### Basic Usage

Wrap the content that should stick in `wd-sticky`. The component measures the content's actual width and height and reserves the corresponding space. Give the content measurable dimensions, and avoid dimensions that depend on a percentage of the parent before the content becomes sticky.

```vue
<wd-sticky>
  <wd-button type="success" text="Basic usage" />
</wd-sticky>
```

### Specify Container

Place `wd-sticky` inside `wd-sticky-box`. The nearest `wd-sticky-box` limits the sticky content, so it scrolls out with the container after the container's bottom edge passes. The container must be taller than the sticky content to leave a sticky range.

```vue
<wd-sticky-box>
  <view style="height: 120px">
    <wd-sticky>
      <wd-button type="warning" text="Specify container" />
    </wd-sticky>
  </view>
</wd-sticky-box>
```

## Component Styles

### Sticky Distance

`offset-top` is measured in px. Web builds add 44px to the supplied value to reserve space for the default navigation bar. When using a custom navigation bar, pass the target distance minus 44.

```vue
<wd-sticky :offset-top="50">
  <wd-button text="Sticky distance" />
</wd-sticky>
```

### Relative Container Sticky Distance

When `wd-sticky-box` and `offset-top` are used together, the container's bottom edge still limits the sticky position.

```vue
<wd-sticky-box>
  <view style="height: 160px">
    <wd-sticky :offset-top="50">
      <wd-button type="warning" text="Relative container sticky distance" />
    </wd-sticky>
  </view>
</wd-sticky-box>
```

## Special Styles

### Dynamic Insertion

Sticky content can be inserted dynamically after the initial render. Once the content appears and has measurable width and height, the component recalculates its position.

```vue
<template>
  <wd-button type="info" variant="plain" text="Insert" @click="show = true" />
  <wd-sticky>
    <wd-button v-if="show" type="danger" text="Dynamic content" />
  </wd-sticky>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const show = ref(false)
</script>
```

## Sticky Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| z-index | Z-index of the sticky content and the placeholder root node | `number` | `1` |
| offset-top | Sticky offset in px | `number` | `0` |
| custom-class | Style class for the sticky content node | `string` | `''` |
| custom-style | Inline style for the placeholder root node | `string` | `''` |

## Sticky Slots

| Name | Description |
| --- | --- |
| default | Content that should stick |

## Sticky Methods

| Instance Member | Description | Type |
| --- | --- | --- |
| setPosition | Sets the container-leave marker, positioning mode, and top offset. The component still measures and updates these values while scrolling | `(boxLeaved: boolean, position: string, top: number) => void` |
| stickyState | Current measurement and positioning state, including `position`, `boxLeaved`, `top`, `height`, `width`, and `state`. `state` is `normal` or `sticky`, and dimensions and offsets are in px | `StickyState` |
| offsetTop | Reads the supplied sticky offset in px | `number` |

## Sticky External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Style class for the sticky content node |

## Sticky Box Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| custom-class | Custom class name for the container root node | `string` | `''` |
| custom-style | Inline style for the container root node | `string` | `''` |

## Sticky Box Slots

| Name | Description |
| --- | --- |
| default | Content inside the relative container |

## Sticky Box External Style Classes

| Class Name | Description |
| --- | --- |
| custom-class | Style class for the container root node |
