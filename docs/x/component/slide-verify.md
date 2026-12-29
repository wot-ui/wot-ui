---
demoUrl: /x/demo/index.html#/pages/slide-verify/index
---

# SlideVerify 滑动验证

滑动验证组件，用于人机验证场景。在容错范围内松手后触发 `success`，未到达容错范围时回弹并触发 `fail`。

## 组件类型

### 基本用法

监听 `success` 和 `fail` 处理验证结果。

```html
<wd-slide-verify @success="handleSuccess" @fail="handleFail" />
```

```ts
const toast = useToast()

function handleSuccess() {
  toast.success('验证成功')
}

function handleFail() {
  toast.error('验证失败，请重试')
}
```

## 组件状态

### 禁用状态

设置 `disabled` 后不能开始拖动，也不会触发成功判定。

```html
<wd-slide-verify disabled />
```

## 组件样式

### 自定义文案

拖动前显示 `text`，拖动中显示 `slide-text`。即使已拖到终点，也要松手并验证通过后才显示 `success-text`。验证失败、取消拖动或调用 `reset()` 后恢复初始提示。

`#text` 和 `#success-text` 插槽优先于各自的同名属性。未传 `slide-text` 或传入空字符串时，拖动中沿用初始提示，包括 `#text` 插槽内容。`text` 和 `success-text` 为空时使用当前语言的内置文案。

```html
<wd-slide-verify text="请拖动滑块" slide-text="正在验证" success-text="验证成功" />
```

### 自定义颜色

通过 `background-color` 和 `active-background-color` 设置底色与已滑过区域颜色，颜色需使用具体值。

```html
<wd-slide-verify background-color="#E8F4FF" active-background-color="#4D94FF" />
```

### 自定义图标

通过 `icon` 和 `success-icon` 设置内置图标名称或图片路径。

```html
<wd-slide-verify icon="arrow-right" success-icon="thumb-up-fill" />
```

## 特殊样式

### 自定义容错范围

`tolerance` 的单位为 `px`，默认值为 `10`。当容差为有限值时，松手时滑块必须位于起点右侧且距终点不超过容差。轻触或拖回起点会触发 `fail`。

`0` 表示必须精确到达终点。负数、`NaN` 和负无穷不会通过，正无穷会接受任意已测量可用的位置。

```html
<wd-slide-verify :tolerance="20" />
```

### 重置方法

通过组件实例调用 `reset()` 可回到未验证状态，并重新允许拖动。

```html
<wd-slide-verify ref="slideVerifyRef" />
<wd-button text="重置" @click="slideVerifyRef?.reset()" />
```

### 重新测量尺寸

组件挂载时会自动测量。弹层打开、容器从隐藏变为可见或布局发生变化后，可等待节点完成布局再调用 `init()`。

```ts
await nextTick()
await slideVerifyRef.value?.init()
```

### 插槽用法

组件提供 `text`、`success-text`、`icon` 和 `success-icon` 四个插槽。

```html
<wd-slide-verify>
  <template #text>
    <text>向右滑动完成验证</text>
  </template>
  <template #success-text>
    <text>验证通过</text>
  </template>
  <template #icon>
    <text>拖</text>
  </template>
  <template #success-icon>
    <text>OK</text>
  </template>
</wd-slide-verify>
```

### CSS 图标

`css-icon` 和 `icon-prefix` 可让 `icon`、`success-icon` 作为 CSS 类名使用。此类图标依赖使用者全局样式，仅 Web/H5 能保证命中。

```html
<wd-slide-verify css-icon icon="i-carbon-arrow-right" success-icon="i-carbon-checkmark" />
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| tolerance | 距离终点的容错范围，单位为 px；负数、`NaN` 和负无穷不会通过，正无穷会接受任意可用位置 | `number` | `10` |
| text | 拖动前提示文案 | `string` | `''` |
| slide-text | 拖动中提示文字，未设置或为空时沿用初始提示 | `string` | - |
| success-text | 验证成功提示文案 | `string` | `''` |
| disabled | 是否禁用 | `boolean` | `false` |
| background-color | 根节点背景色 | `string` | 主题色 |
| active-background-color | 已滑过区域背景色 | `string` | 主题色 |
| icon | 滑块图标名称或图片路径 | `string` | `double-right` |
| success-icon | 成功图标名称或图片路径 | `string` | `check-circle-fill` |
| icon-prefix | CSS 图标类名前缀 | `string` | - |
| css-icon | CSS 图标开关或共享类名 | `boolean \| string` | `false` |
| icon-size | 滑块图标尺寸 | `string \| number` | `20px` |
| success-icon-size | 成功图标尺寸 | `string \| number` | `20px` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| success | 在容错范围内松手时触发 | - |
| fail | 正常抬起但未到达终点时触发 | - |

## Methods

| 方法名称 | 说明 | 参数 |
| --- | --- | --- |
| init | 等待布局变化后重新测量容器尺寸 | - |
| reset | 重置成功状态和滑块位置 | - |

## Slots

| 名称 | 说明 |
| --- | --- |
| text | 自定义拖动前提示内容 |
| success-text | 自定义成功提示内容 |
| icon | 自定义滑块图标 |
| success-icon | 自定义成功图标 |

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式类 |
