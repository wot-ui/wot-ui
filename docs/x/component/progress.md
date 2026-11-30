---
demoUrl: /x/demo/index.html#/pages/progress/index
---

# Progress 进度条

Progress 展示任务完成百分比，支持状态色、分段颜色、内置或外部百分比文字以及动态进度。

## 组件类型

### 基本用法

```html
<wd-progress :percentage="50" />
```

### 内置百分比

`percent-position.type="inner"` 将百分比放入进度条内部，`align` 控制左、中、右对齐。`outer` 模式的文字固定在轨道右侧，`align` 不改变其位置。

```html
<wd-progress :percentage="50" :percent-position="{ type: 'inner', align: 'center' }" />
```

## 组件状态

### 状态

`status` 可选 `success`、`danger`、`warning`。隐藏文字且存在状态时展示状态图标。

```html
<wd-progress :percentage="50" status="success" hide-text />
<wd-progress :percentage="50" status="danger" hide-text />
<wd-progress :percentage="50" status="warning" hide-text />
```

## 组件样式

### 隐藏进度文字

```html
<wd-progress :percentage="50" hide-text />
```

### 修改颜色

字符串颜色应用于整条进度。

```html
<wd-progress :percentage="50" color="#0083ff" />
```

### 颜色数组

无百分比的颜色数组按等分区间切换；带 `percentage` 的对象数组按升序断点切换。

```html
<wd-progress :percentage="50" :color="['#28c76f', '#ff9f43', '#ea5455']" />
<wd-progress
  :percentage="50"
  :color="[
    { color: '#ff9f43', percentage: 30 },
    { color: '#ea5455', percentage: 60 }
  ]"
/>
```

## 特殊样式

### 动态控制

`duration` 表示进度每变化 1% 所需毫秒数。页面应自行把目标值限制在 0 到 100。

```html
<wd-progress :percentage="percentage" :duration="30" />
<wd-button text="-10" @click="percentage = Math.max(0, percentage - 10)" />
<wd-button text="+10" @click="percentage = Math.min(100, percentage + 10)" />
```

## Attributes

| 参数             | 说明                                                           | 类型                                    | 默认值                              |
| ---------------- | -------------------------------------------------------------- | --------------------------------------- | ----------------------------------- |
| percentage       | 目标百分比，最大值为 100；越界或非数字只触发告警，不会自动修正 | `number`                                | `0`                                 |
| duration         | 进度每变化 1% 所需毫秒数                                       | `number`                                | `30`                                |
| color            | 整条颜色、等分颜色数组或按百分比断点的颜色对象数组             | `string \| string[] \| ProgressColor[]` | 主题进度色                          |
| hide-text        | 是否隐藏百分比文字；隐藏且存在 `status` 时显示状态图标         | `boolean`                               | `false`                             |
| status           | 进度状态，可选 `success`、`danger`、`warning`                  | `ProgressStatus`                        | -                                   |
| percent-position | 百分比文字的位置与对齐方式                                     | `PercentPosition`                       | `{ align: 'right', type: 'outer' }` |
| custom-class     | 根节点外部样式类                                               | `string`                                | `''`                                |
| custom-style     | 根节点自定义样式                                               | `string`                                | `''`                                |

## ProgressColor

| 字段       | 说明               | 类型     |
| ---------- | ------------------ | -------- |
| color      | 断点后使用的颜色   | `string` |
| percentage | 颜色切换百分比断点 | `number` |

## PercentPosition

| 字段  | 说明                                              | 类型                            | 默认值  |
| ----- | ------------------------------------------------- | ------------------------------- | ------- |
| type  | 百分比位于进度条内部或外部，可选 `inner`、`outer` | `'inner' \| 'outer'`            | `outer` |
| align | 内置百分比对齐方式，可选 `left`、`center`、`right`；仅影响 `inner` | `'left' \| 'center' \| 'right'` | `right` |

整个 `percent-position` 对象的默认值为 `{ align: 'right', type: 'outer' }`。只传入部分字段时不会自动补齐其余字段。

## Events

`wd-progress` 不声明组件事件。

## Slots

`wd-progress` 不提供插槽。

## Methods

`wd-progress` 不暴露实例方法。
