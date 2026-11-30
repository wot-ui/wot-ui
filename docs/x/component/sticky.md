---
demoUrl: /x/demo/index.html#/pages/sticky/index
---

# Sticky 粘性布局

让内容在滚动时停留在指定的顶部位置。使用 `wd-sticky-box` 可以限制吸顶区域。

## 组件类型

### 基本用法

用 `wd-sticky` 包裹需要吸顶的内容。组件测量内容的实际宽高以保留占位空间。为内容设置可测量的尺寸，避免宽高依赖吸顶前的父容器百分比。

```vue
<wd-sticky>
  <wd-button type="success" text="基础用法" />
</wd-sticky>
```

### 指定容器

将 `wd-sticky` 放入 `wd-sticky-box`。粘性内容受最近一层 `wd-sticky-box` 限制，在容器底边经过时随容器滚出。容器应高于吸顶内容，才能留出吸顶区间。

```vue
<wd-sticky-box>
  <view style="height: 120px">
    <wd-sticky>
      <wd-button type="warning" text="指定容器" />
    </wd-sticky>
  </view>
</wd-sticky-box>
```

## 组件样式

### 吸顶距离

`offset-top` 以 px 为单位。Web 构建会在传入值上加 44px，为默认导航栏留出空间。使用自定义导航栏时，传入目标距离减去 44 的值。

```vue
<wd-sticky :offset-top="50">
  <wd-button text="吸顶距离" />
</wd-sticky>
```

### 相对容器吸顶距离

同时使用 `wd-sticky-box` 和 `offset-top`，吸顶位置仍受容器底边限制。

```vue
<wd-sticky-box>
  <view style="height: 160px">
    <wd-sticky :offset-top="50">
      <wd-button type="warning" text="相对容器吸顶距离" />
    </wd-sticky>
  </view>
</wd-sticky-box>
```

## 特殊样式

### 动态插入

首次渲染后可以动态插入粘性内容。内容出现且具有可测量的宽高后，组件会重新计算位置。

```vue
<template>
  <wd-button type="info" variant="plain" text="点击插入" @click="show = true" />
  <wd-sticky>
    <wd-button v-if="show" type="danger" text="动态生成" />
  </wd-sticky>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const show = ref(false)
</script>
```

## Sticky Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| z-index | 粘性内容和占位根节点的层级 | `number` | `1` |
| offset-top | 吸顶偏移，单位 px | `number` | `0` |
| custom-class | 粘性内容节点的样式类 | `string` | `''` |
| custom-style | 占位根节点的内联样式 | `string` | `''` |

## Sticky Slots

| 名称 | 说明 |
| --- | --- |
| default | 需要吸顶的内容 |

## Sticky Methods

| 实例成员 | 说明 | 类型 |
| --- | --- | --- |
| setPosition | 设置容器离开标记、定位模式和顶部偏移。组件仍会随滚动测量并更新这些值 | `(boxLeaved: boolean, position: string, top: number) => void` |
| stickyState | 当前测量和定位状态，包含 `position`、`boxLeaved`、`top`、`height`、`width` 和 `state`。状态为 `normal` 或 `sticky`，尺寸和偏移均为 px | `StickyState` |
| offsetTop | 读取传入的吸顶偏移，单位 px | `number` |

## Sticky 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 粘性内容节点样式类 |

## Sticky Box Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| custom-class | 容器根节点自定义类名 | `string` | `''` |
| custom-style | 容器根节点内联样式 | `string` | `''` |

## Sticky Box Slots

| 名称 | 说明 |
| --- | --- |
| default | 相对容器内容 |

## Sticky Box 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 容器根节点样式类 |
