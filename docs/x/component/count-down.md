---
demoUrl: /x/demo/index.html#/pages/count-down/index
---

# CountDown 倒计时

CountDown 用于实时展示倒计时，支持自定义格式、毫秒刷新和实例方法控制。

## 组件类型

### 基础用法

`time` 为倒计时总时长，单位为毫秒。

```html
<wd-count-down :time="time" />
```

```ts
const time = ref(30 * 60 * 60 * 1000)
```

## 组件变体

### 自定义格式

```html
<wd-count-down :time="time" format="DD 天 HH 时 mm 分 ss 秒" />
```

### 毫秒级渲染

```html
<wd-count-down :time="time" :millisecond="true" format="HH:mm:ss:SS" />
```

`millisecond` 会在创建计时器时固定。运行中需要改变该模式时，请重新创建组件。

未启用毫秒模式时，`change` 只在跨秒或结束时触发。启用后按实际剩余毫秒采样刷新。

## 组件样式

### 默认插槽

默认插槽接收 `current`，用于自定义倒计时展示。

```html
<wd-count-down :time="time">
  <template #default="{ current }">
    <text>{{ current.hours }}</text>
    <text>:</text>
    <text>{{ current.minutes }}</text>
    <text>:</text>
    <text>{{ current.seconds }}</text>
  </template>
</wd-count-down>
```

## 特殊样式

### 手动控制

设置 `:auto-start="false"` 后，可以通过实例方法开始、暂停和重置。

```html
<wd-count-down
  ref="countDownRef"
  :time="3000"
  :millisecond="true"
  :auto-start="false"
  format="ss:SSS"
  @finish="onFinish"
/>
```

```ts
const countDownRef = ref<CountDownInstance | null>(null)

countDownRef.value?.start()
countDownRef.value?.pause()
countDownRef.value?.reset()
```

`reset()` 按最新 `time` 重设，`auto-start` 为 `true` 时重置后自动开始。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| time | 倒计时时长，单位为毫秒，必填 | `number` | - |
| millisecond | 是否开启毫秒级刷新 | `boolean` | `false` |
| format | 格式化字符串 | `string` | `HH:mm:ss` |
| auto-start | 是否自动开始，重置后也使用该值决定是否继续 | `boolean` | `true` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| change | 倒计时变化时触发 | `current: CountdownCurrent` |
| finish | 倒计时结束时触发 | - |

## Methods

| 方法名称 | 说明 | 参数 | 返回值 |
| --- | --- | --- | --- |
| start | 开始或继续倒计时 | - | `void` |
| pause | 暂停并保留剩余时间 | - | `void` |
| reset | 按最新 `time` 重设，并按 `auto-start` 决定是否继续 | - | `void` |

## Slots

| name | 说明 | 参数 |
| --- | --- | --- |
| default | 自定义倒计时展示内容 | `{ current: CountdownCurrent }` |

## 格式化令牌

| 令牌 | 说明 |
| --- | --- |
| DD | 天数 |
| HH | 小时 |
| mm | 分钟 |
| ss | 秒 |
| S | 毫秒，1 位 |
| SS | 毫秒，2 位 |
| SSS | 毫秒，3 位 |

如果格式中省略高位令牌，高位时间会累计到下一级。例如未使用 `DD` 时，天数会累计到小时。

## CountdownCurrent

| 属性 | 说明 | 类型 |
| --- | --- | --- |
| total | 剩余总毫秒数 | `number` |
| days | 天 | `number` |
| hours | 小时 | `number` |
| minutes | 分钟 | `number` |
| seconds | 秒 | `number` |
| milliseconds | 毫秒 | `number` |

`time` 非有限数、`0` 或负数按 `0` 处理。
