---
demoUrl: /x/demo/index.html#/pages/calendar-view/index
---

# CalendarView 日历面板

提供日期、多日期、范围、周/月和日期时间的嵌入式选择面板，可作为业务日历的底层组件。

## 组件类型

### 单个日期

```html
<wd-calendar-view type="date" v-model="value" @change="handleChange" />
```

`type` 也可设置为 `week` 或 `month`。

### 多个日期

```html
<wd-calendar-view type="dates" v-model="value" @change="handleChange" />
```

### 日期范围

```html
<wd-calendar-view type="daterange" v-model="value" @change="handleChange" />
<wd-calendar-view type="weekrange" v-model="value" @change="handleChange" />
<wd-calendar-view type="monthrange" v-model="value" @change="handleChange" />
```

### 日期时间

```html
<wd-calendar-view type="datetime" v-model="value" @change="handleChange" />
<wd-calendar-view type="datetimerange" v-model="value" @change="handleChange" />
```

## 组件状态

### 范围允许同日

```html
<wd-calendar-view type="daterange" allow-same-day v-model="value" />
```

## 组件变体

### 切换模式

```html
<wd-calendar-view v-model="value" switch-mode="month" />
<wd-calendar-view v-model="value" switch-mode="year-month" />
```

`none` 平铺全部月份或年份，`month` 按月切换，`year-month` 支持按年与按月切换。

## 组件样式

### 日期格式化

```ts
const formatter: CalendarFormatter = (day) => {
  if (day.type === 'start') day.bottomInfo = '开始'
  if (day.type === 'end') day.bottomInfo = '结束'
  return day
}
```

```html
<wd-calendar-view
  type="daterange"
  v-model="value"
  :formatter="formatter"
/>
```

### 周起始日

```html
<wd-calendar-view :first-day-of-week="1" v-model="value" />
```

### 面板标题

```html
<wd-calendar-view :show-panel-title="false" v-model="value" />
```

## 特殊样式

### 最大范围限制

```html
<wd-calendar-view type="daterange" :max-range="3" v-model="value" />
```

超出范围时使用 `range-prompt` 自定义提示文案。

### 时间过滤

```html
<wd-calendar-view
  type="datetime"
  v-model="value"
  hide-second
  :time-filter="timeFilter"
/>
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 13 位时间戳、时间戳数组或 `null` | `CalendarFormatValue` | 必填 |
| type | 日历类型 | `CalendarType` | `'date'` |
| min-date | 最小日期时间戳 | `number` | 当前日期前 6 个月 |
| max-date | 最大日期时间戳 | `number` | 当前日期后 6 个月 |
| first-day-of-week | 每周第一天，`0` 表示周日 | `number` | `0` |
| formatter | 日期单元格格式化函数 | `CalendarFormatter` | - |
| max-range | 范围类型最大可选范围 | `number` | - |
| range-prompt | 超出范围提示文案 | `string` | - |
| allow-same-day | 范围类型是否允许同一天、同周或同月 | `boolean` | `false` |
| show-panel-title | 是否显示滚动面板标题 | `boolean` | `true` |
| default-time | 日期默认时分秒 | `string \| string[]` | `'00:00:00'` |
| panel-height | 可滚动面板高度 | `number` | `316` |
| time-filter | 时间选项过滤函数 | `CalendarTimeFilter` | - |
| time-item-height | 时间项高度 | `number` | `44` |
| time-visible-item-count | 时间选择可见项数量 | `number` | `3` |
| hide-second | 是否隐藏秒选择 | `boolean` | `false` |
| immediate-change | 是否手指松开即触发时间变化 | `boolean` | `false` |
| switch-mode | 面板切换模式，可选值为 `none`、`month`、`year-month` | `CalendarSwitchMode` | `'none'` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 面板值变化时触发 | `CalendarFormatValue` |
| change | 面板值变化时触发 | `{ value }` |
| pickstart | 时间选择滚动开始时触发 | - |
| pickend | 时间选择滚动结束时触发 | - |

## Methods

| 方法名 | 说明 | 参数 |
| --- | --- | --- |
| scrollIntoView | 让当前日期或选中日期滚动到可视区域 | - |

面板从隐藏状态切换为显示后可调用 `scrollIntoView()`，确保当前日期位于可见区域。

日期面板（除 `month`、`monthrange` 外）的滚动目标为选中值中最早的有效时间戳，数组中的空值和无效时间戳会被忽略。没有有效值或目标超出 `min-date` / `max-date` 时，先回退到今天；今天仍在范围外时，再定位到对应边界。定位仅改变可视位置，不修改 `v-model` 或触发 `change`。动态修改日期范围后，可调用 `scrollIntoView()` 按最新范围重新定位。

## CalendarDayItem 数据结构

| 字段 | 说明 | 类型 |
| --- | --- | --- |
| date | 日期时间戳 | `number` |
| text | 日期文本 | `number \| string` |
| topInfo | 上方提示信息 | `string` |
| bottomInfo | 下方提示信息 | `string` |
| type | 日期状态 | `CalendarDayType` |
| disabled | 是否禁用 | `boolean` |
| isLastRow | 是否为本行最后一天 | `boolean` |
| customClass | 自定义类名 | `string` |

## Slots

组件未提供插槽。

## CalendarDayType

| 类型 | 说明 |
| --- | --- |
| `selected` | 单日期选中 |
| `start` | 范围开始 |
| `end` | 范围结束 |
| `middle` | 范围中间日期 |
| `same` | 范围开始与结束相同 |
| `current` | 当前日期 |
| `multiple-middle` | 多日期范围中间 |
| `multiple-selected` | 多日期选择项 |

## 平台说明

`immediate-change` 会透传给底层时间选择器，各端实际触发时序以 uni-app x 原生 picker-view 行为为准。
