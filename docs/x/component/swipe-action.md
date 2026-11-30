---
demoUrl: /x/demo/index.html#/pages/swipe-action/index
---

# SwipeAction 滑动操作

SwipeAction 用于在内容左右滑动后展示操作区，适合列表项的删除、标记等操作。

## 组件类型

### 基本用法

左右操作区分别使用 `left`、`right` 插槽，内容区使用默认插槽。

```html
<wd-swipe-action>
  <wd-cell title="标题文字" value="内容" />
  <template #right>
    <view class="action">删除</view>
  </template>
</wd-swipe-action>
```

### 左右滑动

```html
<wd-swipe-action>
  <template #left>
    <view>左侧操作</view>
  </template>
  <wd-cell title="标题文字" value="内容" />
  <template #right>
    <view>右侧操作</view>
  </template>
</wd-swipe-action>
```

页面 setup 中调用 `provideSwipeActionGroup()` 可获得当前页面的滑动操作组。把 `closeAll()` 绑定到页面空白区域点击事件，可以统一收起已展开项。程序控制展开的按钮外层应使用 `@click.stop`，避免点击冒泡后立即触发收起。

```ts
import { provideSwipeActionGroup } from '@/uni_modules/wot-ui-x/components/wd-swipe-action/group'

const group = provideSwipeActionGroup()

function closeOutside() {
  group.closeAll()
}
```

## 组件状态

### 禁用滑动

`disabled` 会同时阻止滑动展开和点击关闭。

```html
<wd-swipe-action disabled>
  <wd-cell title="标题文字" value="内容" />
</wd-swipe-action>
```

## 特殊样式

### 控制展开状态

`v-model` 可选值为 `left`、`close`、`right`。

```html
<wd-swipe-action v-model="status">
  <wd-cell title="标题文字" value="内容" />
</wd-swipe-action>
```

```ts
import type { SwipeActionStatus } from '@/uni_modules/wot-ui-x/components/wd-swipe-action/types'

const status = ref<SwipeActionStatus>('close')
```

### 关闭前拦截

`before-close` 接收关闭原因和位置。返回 `true` 或解析为 `true` 的 Promise 才继续关闭。返回 `false`、Promise 解析为 `false`、抛错或异步拒绝时保持不变。

- `reason` 可选值为 `click`、`swipe`、`value`
- `position` 可选值为 `left`、`right`、`inside`

```ts
const beforeClose = (reason, position) => {
  return !(reason === 'click' && position === 'inside')
}
```

```html
<wd-swipe-action :before-close="beforeClose">
  <wd-cell title="标题文字" value="内容" />
</wd-swipe-action>
```

### 点击事件

已展开时点击内容区或操作区并成功关闭后触发 `click`。

```html
<wd-swipe-action @click="handleClick">
  <wd-cell title="标题文字" value="内容" />
</wd-swipe-action>
```

```ts
function handleClick({ value }) {
  console.log(value)
}
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 当前展开状态，可选值为 `left`、`close`、`right` | `SwipeActionStatus` | `close` |
| disabled | 是否禁用滑动和点击关闭 | `boolean` | `false` |
| before-close | 关闭前拦截函数 | `SwipeActionBeforeClose` | - |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| click | 已展开时点击内容区或操作区并关闭成功后触发 | `SwipeActionClickEvent` |
| update:modelValue | 展开状态变化时触发 | `SwipeActionStatus` |

## Methods

| 方法名称 | 说明 | 参数 | 返回值 |
| --- | --- | --- | --- |
| close | 关闭已展开的操作区。有 `reason` 且能确定关闭位置时才执行 `beforeClose` | `reason?: SwipeActionReason, position?: SwipeActionPosition` | `void` |

主动关闭并执行拦截时，可传入原因和位置，例如 `close('click', 'inside')`。只传 `close('click')` 会跳过拦截。滑动关闭时可根据手势开始时的展开方向判断位置。

## Slots

| name | 说明 | 参数 |
| --- | --- | --- |
| left | 自定义左侧操作区 | - |
| default | 自定义内容区 | - |
| right | 自定义右侧操作区 | - |

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式类 |
