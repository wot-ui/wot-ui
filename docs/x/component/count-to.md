---
demoUrl: /x/demo/index.html#/pages/count-to/index
---

# CountTo 数字滚动

CountTo 用于从起始值滚动到目标值，支持主题、前后缀、小数精度、分隔符和手动控制。

## 组件类型

### 基本用法

通过 `start-val`、`end-val` 和 `duration` 控制数字滚动。

```html
<wd-count-to :start-val="0" :end-val="2024" suffix="年" />
<wd-count-to prefix="￥" :end-val="186.321" :decimals="2" suffix="%" />
```

## 组件样式

### 设置主题

`type` 可选值为 `default`、`primary`、`success`、`warning`、`error`。

```html
<wd-count-to type="primary" prefix="￥" :end-val="888888" suffix="%" />
<wd-count-to type="success" prefix="￥" :end-val="888888" suffix="%" />
<wd-count-to type="warning" prefix="￥" :end-val="888888" suffix="%" />
<wd-count-to type="error" prefix="￥" :end-val="888888" suffix="%" />
```

`color` 优先于 `type`。

## 特殊样式

### 手动控制

设置 `:auto-start="false"` 后，可以通过实例方法控制动画。

```html
<wd-count-to
  ref="countToRef"
  :auto-start="false"
  :start-val="1000"
  :end-val="9999.32"
/>
```

```ts
const countToRef = ref<CountToInstance | null>(null)

countToRef.value?.start()
countToRef.value?.pause()
countToRef.value?.reset()
```

`duration` 小于等于 `0` 时直接显示终值。`:use-easing="false"` 时数字按线性变化。

### 数字格式

`decimals` 控制小数位数，`decimal` 设置小数点符号，`separator` 设置千分位分隔符。

```html
<wd-count-to
  prefix="￥"
  :start-val="1000"
  :end-val="9999.32"
  :decimals="3"
  decimal="."
  separator=","
  suffix="%"
/>
```

`separator=""` 表示不插入千分位分隔符。`decimals` 在运行时限制到 `0` 至 `100` 的整数区间。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| color | 文本颜色，优先于 `type` | `string` | `''` |
| type | 主题类型，可选值为 `default`、`primary`、`success`、`warning`、`error` | `CountToType` | `default` |
| start-val | 起始值，非有限数按 `0` 处理 | `number` | `0` |
| end-val | 最终值，非有限数按 `0` 处理 | `number` | `2024` |
| duration | 滚动时长，单位为毫秒，小于等于 `0` 时直接显示终值 | `number` | `3000` |
| auto-start | 是否自动开始，重置后也使用该值决定是否继续 | `boolean` | `true` |
| decimals | 保留的小数位数，运行时收敛到 `0` 至 `100` 的整数区间 | `number` | `0` |
| decimal | 小数点符号 | `string` | `.` |
| separator | 千分位分隔符，空字符串表示不分隔 | `string` | `,` |
| prefix | 前缀文本 | `string` | `''` |
| suffix | 后缀文本 | `string` | `''` |
| use-easing | 是否使用缓动动画 | `boolean` | `true` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| mounted | 组件挂载完成时触发 | - |
| finish | 数字滚动完成时触发 | - |

## Methods

| 方法名称 | 说明 | 参数 | 返回值 |
| --- | --- | --- | --- |
| start | 开始或继续数字滚动 | - | `void` |
| pause | 暂停并保留当前进度 | - | `void` |
| reset | 按最新 `duration` 重设，并按 `auto-start` 决定是否继续 | - | `void` |

## Slots

| name | 说明 | 参数 |
| --- | --- | --- |
| prefix | 自定义前缀内容，替代 `prefix` 属性 | - |
| default | 自定义主体数字内容 | - |
| suffix | 自定义后缀内容，替代 `suffix` 属性 | - |
