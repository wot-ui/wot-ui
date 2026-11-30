---
demoUrl: /x/demo/index.html#/pages/datetime-picker-view/index
---

# DatetimePickerView 日期时间选择器视图

用于构建日期时间滚筒选项的基础视图组件。

## 组件类型

### 基本用法

`v-model` 绑定选中值。默认类型为 `datetime`，值为时间戳；`change` 事件返回纠正后的值和当前原始列数据。

```html
<wd-datetime-picker-view v-model="value" @change="handleChange" />
```

```ts
const value = ref<number>(Date.now())

function handleChange({ value }: { value: string | number }) {
  console.log(value)
}
```

## 组件变体

### 日期类型

支持 `datetime`、`date`、`year-month`、`year` 和 `time`。

```html
<wd-datetime-picker-view v-model="datetimeValue" />
<wd-datetime-picker-view v-model="dateValue" type="date" />
<wd-datetime-picker-view v-model="yearMonthValue" type="year-month" />
<wd-datetime-picker-view v-model="yearValue" type="year" />
<wd-datetime-picker-view v-model="timeValue" type="time" />
```

日期类型使用时间戳，`time` 类型使用 `HH:mm` 字符串。

### 开启秒选择

`use-second` 仅在 `datetime` 和 `time` 类型下增加秒列。

```html
<wd-datetime-picker-view v-model="datetimeValue" use-second />
<wd-datetime-picker-view v-model="timeValue" type="time" use-second />
```

```ts
const timeValue = ref('11:12:13')
```

## 组件样式

### 自定义选项文案

通过 `formatter` 按列类型设置选项文案。数值文本已经补零。

```html
<wd-datetime-picker-view v-model="value" :formatter="formatter" />
```

```ts
const formatter = (type: string, value: string | number) => {
  const units = {
    year: '年',
    month: '月',
    date: '日',
    hour: '时',
    minute: '分',
    second: '秒'
  }
  return `${value}${units[type]}`
}
```

### 过滤选项

通过 `filter` 按列过滤候选值。

```html
<wd-datetime-picker-view v-model="value" :filter="filter" />
```

```ts
const filter = ({ type, values }: { type: string; values: number[] }) => {
  if (type === 'minute') return values.filter((value) => value % 5 === 0)
  return values
}
```

## 特殊样式

### 整体改写列选项

`column-formatter` 在 `filter`、`formatter` 之后执行，可整体修改二维选项。每项始终保留 `value` 和 `label`，使用自定义 `value-key`、`label-key` 时还会同步生成对应字段。

```html
<wd-datetime-picker-view v-model="value" :column-formatter="columnFormatter" />
```

```ts
const columnFormatter = (columns) =>
  columns.map((column) =>
    column.map((option, index) => ({
      ...option,
      disabled: index === 0
    }))
  )
```

### 区间边界联动

`boundary-min-date` 和 `boundary-max-date` 会与 `min-date`、`max-date` 取交集，可用于让两个视图互相限制可选范围。

```html
<wd-datetime-picker-view v-model="startValue" :boundary-max-date="endValue" />
<wd-datetime-picker-view v-model="endValue" :boundary-min-date="startValue" />
```

`immediate-change` 会透传给底层 `picker-view`。uni-app x 官方 `picker-view` 文档未列出该属性，使用前需在目标平台确认生效情况。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 选中项，`time` 类型为字符串，其余类型为时间戳 | `string \| number` | 必填 |
| type | 选择器类型 | `date \| year-month \| time \| datetime \| year` | `datetime` |
| item-height | 单项高度 | `number` | `44` |
| visible-item-count | 可见项数量 | `number` | `6` |
| value-key | 选项值字段名 | `string` | `value` |
| label-key | 选项文案字段名 | `string` | `label` |
| formatter | 自定义选项文案 | `DatetimePickerViewFormatter` | - |
| filter | 按列过滤候选值 | `DatetimePickerViewFilter` | - |
| column-formatter | 整体改写二维选项 | `DatetimePickerViewColumnFormatter` | - |
| min-date | 最小日期时间戳 | `number` | 十年前 1 月 1 日 |
| max-date | 最大日期时间戳 | `number` | 十年后 12 月 31 日 |
| min-hour | 最小小时，`time` 类型生效 | `number` | `0` |
| max-hour | 最大小时，`time` 类型生效 | `number` | `23` |
| min-minute | 最小分钟，`time` 类型生效 | `number` | `0` |
| max-minute | 最大分钟，`time` 类型生效 | `number` | `59` |
| use-second | 是否显示秒列 | `boolean` | `false` |
| min-second | 最小秒数 | `number` | `0` |
| max-second | 最大秒数 | `number` | `59` |
| immediate-change | 是否在手指松开时立即触发变化 | `boolean` | `false` |
| boundary-min-date | 可选区间下边界，与 `min-date` 取交集 | `number` | - |
| boundary-max-date | 可选区间上边界，与 `max-date` 取交集 | `number` | - |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| change | 选中值变化时触发 | `{ value, columns }` |
| pickstart | 滚动开始时触发 | - |
| pickend | 滚动结束时触发 | - |
| update:modelValue | 回写纠正后的选中值 | `string \| number` |

## Methods

| 方法名称 | 说明 | 参数 |
| --- | --- | --- |
| getSelectedOptions | 读取所有列的选中项数组，未就绪时返回 `undefined` | - |
| correctValue | 按当前属性纠正并返回合法值 | `value: string \| number` |
| getOriginColumns | 获取过滤后、格式化前的原始列数据 | - |

## Types

### DatetimePickerViewColumn

| 键名 | 说明 | 类型 |
| --- | --- | --- |
| type | 列类型 | `year \| month \| date \| hour \| minute \| second` |
| values | 当前列候选值 | `number[]` |

### DatetimePickerViewOption

| 键名 | 说明 | 类型 |
| --- | --- | --- |
| value | 选项值 | `number` |
| label | 选项文本 | `string` |
| disabled | 是否禁用 | `boolean` |
