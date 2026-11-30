---
demoUrl: /x/demo/index.html#/pages/datetime-picker/index
---

# DatetimePicker 日期时间选择器

对 `DatetimePickerView` 的封装组件，内置日期时间列构建、区间编辑与弹窗交互。

## 组件类型

### 基本用法

通过 `v-model` 绑定当前值，通过 `v-model:visible` 控制弹窗。点击完成时 `confirm` 返回最终值。

```html
<wd-datetime-picker v-model="value" v-model:visible="visible" @confirm="handleConfirm" />
```

```ts
const value = ref<number>(Date.now())
const visible = ref(false)

function handleConfirm({ value }) {
  console.log(value)
}
```

### 限制可选时间范围

通过 `min-date` 和 `max-date` 约束日期时间。

```html
<wd-datetime-picker
  v-model="value"
  v-model:visible="visible"
  :min-date="minDate"
  :max-date="maxDate"
/>
```

## 组件状态

### 确定前校验

`before-confirm` 在点击完成时执行，可返回 `boolean` 或 `Promise<boolean>`。返回 `false` 时弹窗保持打开。

```html
<wd-datetime-picker v-model="value" v-model:visible="visible" :before-confirm="beforeConfirm" />
```

```ts
const beforeConfirm = (value) =>
  new Promise<boolean>((resolve) => {
    setTimeout(() => resolve(typeof value !== 'number' || value <= Date.now()), 300)
  })
```

## 组件变体

### 类型切换

支持 `datetime`、`date`、`year-month`、`year` 和 `time`。日期类型使用时间戳，`time` 类型使用 `HH:mm` 字符串。

```html
<wd-datetime-picker v-model="datetimeValue" />
<wd-datetime-picker v-model="dateValue" type="date" />
<wd-datetime-picker v-model="yearMonthValue" type="year-month" />
<wd-datetime-picker v-model="yearValue" type="year" />
<wd-datetime-picker v-model="timeValue" type="time" />
```

### 开启秒选择

`use-second` 仅在 `datetime` 和 `time` 类型下增加秒列。

```html
<wd-datetime-picker v-model="datetimeValue" use-second />
<wd-datetime-picker v-model="timeValue" type="time" use-second />
```

```ts
const timeValue = ref('09:20:30')
```

### 区间选择

当 `modelValue` 为数组时开启 `[开始, 结束]` 区间模式。开始与结束两个面板通过滚动列联动，避免越过另一侧边界。

```html
<wd-datetime-picker v-model="rangeValue" v-model:visible="visible" use-second />
```

```ts
const rangeValue = ref(['', Date.now()])
```

## 组件样式

### 自定义列项格式

通过 `formatter` 设置滚筒选项文案。

```html
<wd-datetime-picker v-model="value" :formatter="formatter" />
```

```ts
const formatter = (type, value) => {
  const units = { year: '年', month: '月', date: '日', hour: '时', minute: '分', second: '秒' }
  return `${value}${units[type] || ''}`
}
```

### 过滤列选项

通过 `filter` 过滤各列候选值。

```html
<wd-datetime-picker v-model="value" :filter="filter" />
```

```ts
const filter = ({ type, values }) => {
  if (type === 'minute') return values.filter((value) => value % 5 === 0)
  return values
}
```

### 自定义区间 Tab 文案

区间模式可传 `display-format-tab-label`，接收开始、结束两侧的选中项数组。

```html
<wd-datetime-picker
  v-model="rangeValue"
  :display-format-tab-label="displayFormatTabLabel"
/>
```

```ts
const displayFormatTabLabel = (items) =>
  `${items[0].label}年${items[1].label}月${items[2].label}日`
```

## 特殊样式

### 页面宿主与样式入口

`root-portal` 将弹层放到页面根节点，按 [RootPortal](./root-portal) 配置页面。`custom-class`、`custom-style` 作用于组件根节点，`custom-view-class` 作用于内部 `DatetimePickerView`。

```html
<wd-datetime-picker
  v-model="value"
  v-model:visible="visible"
  root-portal
  custom-view-class="date-picker-view"
/>
```

`immediate-change` 会继续透传到底层 `picker-view`。uni-app x 官方 `picker-view` 文档未列出该属性，使用前需在目标平台确认生效情况。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 单值为字符串或时间戳，区间为两项数组 | `string \| number \| Array<string \| number>` | 必填 |
| visible / v-model:visible | 是否显示弹窗 | `boolean` | `false` |
| type | 选择器类型 | `date \| year-month \| time \| datetime \| year` | `datetime` |
| title | 弹窗标题 | `string` | - |
| cancel-button-text | 取消按钮文案；为空时使用当前 locale 的 `datetimePicker.cancel` | `string` | 当前 locale（zh-CN 为“取消”） |
| confirm-button-text | 完成按钮文案；为空时使用当前 locale 的 `datetimePicker.confirm` | `string` | 当前 locale（zh-CN 为“完成”） |
| close-on-click-modal | 点击遮罩是否关闭 | `boolean` | `true` |
| safe-area-inset-bottom | 是否补齐底部安全区 | `boolean` | `true` |
| item-height | 单项高度 | `number` | `44` |
| visible-item-count | 可见项数量 | `number` | `6` |
| value-key | 选项值字段名 | `string` | `value` |
| label-key | 选项文案字段名 | `string` | `label` |
| min-date | 最小日期时间戳 | `number` | 十年前 1 月 1 日 |
| max-date | 最大日期时间戳 | `number` | 十年后 12 月 31 日 23:59:59 |
| min-hour | 最小小时，`time` 类型生效 | `number` | `0` |
| max-hour | 最大小时，`time` 类型生效 | `number` | `23` |
| min-minute | 最小分钟，`time` 类型生效 | `number` | `0` |
| max-minute | 最大分钟，`time` 类型生效 | `number` | `59` |
| use-second | 是否显示秒列 | `boolean` | `false` |
| min-second | 最小秒数 | `number` | `0` |
| max-second | 最大秒数 | `number` | `59` |
| formatter | 自定义滚筒选项文案 | `DatetimePickerViewFormatter` | - |
| filter | 按列过滤候选值 | `DatetimePickerViewFilter` | - |
| before-confirm | 确定前校验 | `DatetimePickerBeforeConfirm` | - |
| display-format-tab-label | 区间 Tab 文案格式化 | `DatetimePickerDisplayFormatTabLabel` | - |
| z-index | 弹窗层级 | `number` | `15` |
| immediate-change | 是否在手指松开时立即触发变化 | `boolean` | `false` |
| root-portal | 是否迁出到页面宿主 | `boolean` | `false` |
| custom-view-class | 内部 DatetimePickerView 外部样式类 | `string` | `''` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| open | 弹窗打开时触发 | - |
| cancel | 点击取消、关闭按钮或遮罩时触发 | - |
| confirm | 点击完成并提交时触发 | `{ value }` |
| change | 当前工作值变化时触发 | `{ value }` |
| toggle | 区间模式切换开始/结束侧时触发 | 当前侧值 |
| update:modelValue | 确认后回写最终值 | `DatetimePickerValue` |
| update:visible | 回写弹窗显隐状态 | `boolean` |

## Methods

| 方法名称 | 说明 | 参数 |
| --- | --- | --- |
| open | 打开弹窗 | - |
| close | 关闭弹窗，行为等同点击取消 | - |

## Types

### DatetimePickerBeforeConfirm

```ts
type DatetimePickerBeforeConfirm = (
  value: string | number | Array<string | number>
) => boolean | Promise<boolean>
```

### DatetimePickerValuePayload

```ts
interface DatetimePickerValuePayload {
  value: string | number | Array<string | number>
}
```
