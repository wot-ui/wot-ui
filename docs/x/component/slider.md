---
demoUrl: /x/demo/index.html#/pages/slider/index
---

# Slider 滑块

支持单向滑块和双向滑块，可在水平或垂直方向选择数值或区间。

## 组件类型

### 基本用法

```html
<wd-slider v-model="value" />
```

```ts
const value = ref(30)
```

### 双向滑块

设置 `range` 后，绑定值为数组。

```html
<wd-slider v-model="rangeValue" range />
```

```ts
const rangeValue = ref<number[]>([20, 60])
```

## 组件状态

### 禁用

```html
<wd-slider v-model="value" disabled />
```

组件在表单上下文中也会继承禁用状态。

## 组件样式

### 显示极值

```html
<wd-slider v-model="value" show-extreme-value />
```

### 管道样式

```html
<wd-slider v-model="value" theme="capsule" />
```

### 步长与范围

```html
<wd-slider v-model="value" :step="10" />
<wd-slider v-model="value" :min="-10" :max="10" show-extreme-value />
```

### 刻度

数组刻度会显示每个数值，对象刻度可将数值映射成自定义文案。

```html
<wd-slider v-model="value" :marks="[0, 25, 50, 75, 100]" :step="25" />
<wd-slider
  v-model="value"
  :marks="{ 0: '0%', 50: '50%', 100: '100%' }"
  :step="10"
/>
```

## 布局能力

### 垂直方向

```html
<wd-slider v-model="value" vertical />
<wd-slider v-model="rangeValue" vertical range />
<wd-slider v-model="value" vertical theme="capsule" />
```

垂直方向中最小值位于顶部，数值向下递增。

## 事件

拖动开始、移动和结束事件都在载荷中提供当前值。拖动结束或点击轨道后触发 `change`。

```html
<wd-slider
  v-model="value"
  @dragstart="handleDragStart"
  @dragmove="handleDragMove"
  @dragend="handleDragEnd"
  @change="handleChange"
/>
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 单滑块为数字，双滑块为数字数组 | `number \| number[]` | `0` |
| min | 最小值 | `number` | `0` |
| max | 最大值 | `number` | `100` |
| step | 步长，小于等于 0 或非有限值回退为 `1` | `number` | `1` |
| range | 是否使用双向滑块 | `boolean` | `false` |
| vertical | 是否垂直展示 | `boolean` | `false` |
| theme | 滑块风格，可选值为 `default`、`capsule` | `SliderTheme` | `'default'` |
| disabled | 是否禁用；位于 FormItem/Form 内会同时继承上级禁用状态 | `boolean` | `false` |
| show-extreme-value | 是否显示最小值与最大值 | `boolean` | `false` |
| popover-visible | 气泡模式，可选值为 `always`、`normal`、`never` | `SliderPopoverVisible` | `'normal'` |
| marks | 刻度数组或 `{ 数值: 文案 }` 对象 | `number[] \| Record<number, string>` | - |
| active-color | 激活轨道颜色 | `string` | `''` |
| inactive-color | 未激活轨道颜色 | `string` | `''` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | `v-model` 更新时触发 | `number \| number[]` |
| dragstart | 开始拖动时触发 | `{ value }` |
| dragmove | 拖动过程中触发 | `{ value }` |
| dragend | 结束或取消拖动时触发 | `{ value }` |
| change | 拖动结束或点击轨道后触发 | `number \| number[]` |

## Methods

| 方法名 | 说明 | 参数 |
| --- | --- | --- |
| initSlider | 重新测量轨道尺寸 | - |

初始隐藏、尺寸为 `0` 或布局变化后，可调用 `initSlider()` 重新测量。

## Slots

组件未提供插槽。

## 平台说明

非有限 `min`、`max` 分别回退为 `0`、`100`，非有限或小于等于 `0` 的 `step` 回退为 `1`，组件仍可交互。只有规范化后的 `max < min` 会禁用交互。组件不会把 `NaN`、`Infinity` 写入数值或事件载荷。垂直滚动手势空间较窄时，建议把滑块放在稳定的固定高度容器中。Web 端支持使用鼠标左键拖动滑块，并在窗口失焦或页面隐藏时收尾，触摸拖动行为保持不变。
