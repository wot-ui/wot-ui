---
demoUrl: /x/demo/index.html#/pages/transition/index
---

# Transition 动画

Transition 用于在元素进入或离开时应用过渡效果，支持淡入淡出、方向滑动和缩放动画。

## 组件类型

### 淡入淡出

通过 `name` 指定动画类型。`fade` 适合提示层、浮层和局部内容切换。

```html
<wd-transition :show="show" name="fade">
  <view>内容</view>
</wd-transition>
```

### 滑动动画

内置 `slide-up`、`slide-down`、`slide-left`、`slide-right`。

```html
<wd-transition :show="show" name="slide-up">
  <view>内容</view>
</wd-transition>
```

### 缩放动画

内置 `zoom-in` 与 `zoom-out`。

```html
<wd-transition :show="show" name="zoom-in">
  <view>内容</view>
</wd-transition>
```

## 组件状态

### 显隐控制

`show` 控制进入与离开。快速反向切换时，组件会取消上一段完成事件，只结算最终状态。

```html
<wd-transition :show="show" name="fade">
  <view>可切换内容</view>
</wd-transition>
```

### 动画时长

`duration` 支持统一数字时长、`boolean` 或分别设置进入和离开时长。`false` 会禁用动画，`true` 使用默认 `300ms`。

```html
<wd-transition :show="show" name="slide-up" :duration="{ enter: 300, leave: 500 }">
  <view>内容</view>
</wd-transition>
```

### 延迟渲染与离开后隐藏

`lazy-render` 开启后，内容首次展示时才创建。`destroy` 为 `true` 时，离开动画结束后使用 `display: none` 隐藏内容，但不会销毁插槽实例。

```html
<wd-transition :show="show" lazy-render destroy>
  <view>内容</view>
</wd-transition>
```

## 特殊样式

### 自定义根节点样式

通过 `custom-style` 设置动画容器的尺寸、背景和布局，通过 `custom-class` 添加外部样式类。

```html
<wd-transition
  :show="show"
  name="zoom-in"
  custom-class="transition-card"
>
  <text>自定义内容</text>
</wd-transition>
```

### 触摸移动

`disable-touch-move` 会阻止动画容器自身的触摸移动。该属性只作用于组件区域，不能替代页面级滚动锁。

```html
<wd-transition :show="show" disable-touch-move>
  <view>内容</view>
</wd-transition>
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| show | 是否显示 | `boolean` | `false` |
| name | 单个动画名称，可选值为 `fade`、`fade-up`、`fade-down`、`fade-left`、`fade-right`、`slide-up`、`slide-down`、`slide-left`、`slide-right`、`zoom-in`、`zoom-out` | `TransitionName` | `fade` |
| duration | 动画时长，支持统一时长、开关值或 `{ enter, leave }` 分别配置，单位为 `ms` | `number \| boolean \| { enter: number; leave: number }` | `300` |
| lazy-render | 是否首次展示后再创建内容 | `boolean` | `false` |
| destroy | 离开后是否使用 `display: none` 隐藏内容 | `boolean` | `true` |
| disable-touch-move | 是否阻止组件区域内的触摸移动 | `boolean` | `false` |
| custom-style | 根节点自定义样式 | `string` | `''` |
| custom-class | 根节点外部样式类 | `string` | `''` |

### TransitionName

| 名称 | 说明 |
| --- | --- |
| fade | 淡入淡出 |
| fade-up | 向上淡入淡出 |
| fade-down | 向下淡入淡出 |
| fade-left | 向左淡入淡出 |
| fade-right | 向右淡入淡出 |
| slide-up | 向上滑动 |
| slide-down | 向下滑动 |
| slide-left | 向左滑动 |
| slide-right | 向右滑动 |
| zoom-in | 缩放进入 |
| zoom-out | 缩放离开 |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| before-enter | 进入动画开始前触发 | - |
| enter | 进入动画开始时触发 | - |
| after-enter | 进入动画结束后触发 | - |
| before-leave | 离开动画开始前触发 | - |
| leave | 离开动画开始时触发 | - |
| after-leave | 离开动画结束后触发 | - |
| click | 点击动画根节点时触发 | - |

## Slots

| 名称 | 说明 |
| --- | --- |
| default | 需要应用动画效果的内容 |
