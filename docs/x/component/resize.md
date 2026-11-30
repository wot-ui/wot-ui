---
demoUrl: /x/demo/index.html#/pages/resize/index
---

# Resize 监听元素尺寸变化

Resize 在目标内容尺寸变化时触发 `resize` 事件，回调携带目标元素的 border box 宽高以及相对视口的四边位置。

## 组件类型

### 基本用法

将需要监听的内容放入默认插槽，并使用 `resize` 接收变化后的尺寸与位置。

```html
<wd-resize @resize="handleResize">
  <view :style="{ width, height, background: '#0083ff' }"></view>
</wd-resize>
```

```ts
import type { ResizeRect } from '@/uni_modules/wot-ui-x'

const width = ref('100px')
const height = ref('100px')

function handleResize(rect: ResizeRect) {
  console.log(rect.width, rect.height, rect.top, rect.left)
}
```

组件会保留自身占位尺寸，避免插槽发生变化时页面布局突然塌陷。不要给 `wd-resize` 根节点添加会改变监听边界的额外布局样式。

## 组件状态

### 尺寸变化

首次成功测量会派发一次 `resize`。之后只有 border box 的宽或高变化时才会再次派发，文字换行引起高度变化也包含在内。`top`、`left` 单独变化时组件只更新内部最新矩形，不派发 `resize`。

```html
<wd-resize @resize="handleResize">
  <view :style="{ width: expanded ? '220px' : '80px', height: expanded ? '140px' : '60px' }"></view>
</wd-resize>
```

### 页面隐藏与恢复

页面隐藏时会停止监听。页面重新显示后会重新建立监听并测量当前尺寸。

### 实例卸载与重建

删除 `wd-resize` 后监听会释放，再次创建会使用新实例重新测量。

## 特殊样式

### 自定义样式

`custom-class`、`custom-style` 作用于根节点，`custom-container-class` 作用于内部测量容器。

```html
<wd-resize
  custom-class="resize-block"
  custom-style="width:100%;"
  custom-container-class="resize-container"
  @resize="handleResize"
>
  <view>需要监听的内容</view>
</wd-resize>
```

## Resize Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| custom-style | 根节点自定义样式 | `string` | `''` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-container-class | 内部尺寸测量容器样式类 | `string` | `''` |

## Resize Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| resize | 首次有效测量或 border box 宽高发生变化时触发；位置单独变化不触发 | `ResizeRect` |

### ResizeRect

| 字段 | 说明 | 类型 |
| --- | --- | --- |
| top | 上边界相对视口顶部的距离 | `number` |
| right | 右边界相对视口左侧的距离 | `number` |
| bottom | 下边界相对视口顶部的距离 | `number` |
| left | 左边界相对视口左侧的距离 | `number` |
| width | border box 宽度，包含内边距和边框 | `number` |
| height | border box 高度，包含内边距和边框 | `number` |

## Resize Slots

| 名称 | 说明 |
| --- | --- |
| default | 需要监听尺寸变化的内容 |
