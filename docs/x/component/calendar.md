---
demoUrl: /x/demo/index.html#/pages/calendar/index
---

# Calendar 日历选择器

提供单个日期、多个日期、范围、周/月、日期时间等日历选择能力。

::: tip 性能提示
较大的 `min-date` 和 `max-date` 跨度会增加日期计算量。长跨度场景建议使用 `switch-mode="month"` 或 `switch-mode="year-month"`。
:::

## 组件类型

### 单个日期

```html
<wd-cell title="单个日期" :value="displayValue" is-link @click="visible = true" />
<wd-calendar v-model="value" v-model:visible="visible" />
```

### 多个日期

```html
<wd-calendar type="dates" v-model="value" v-model:visible="visible" />
```

### 日期范围

```html
<wd-calendar type="daterange" v-model="value" v-model:visible="visible" />
```

### 日期时间

```html
<wd-calendar type="datetime" v-model="value" v-model:visible="visible" />
<wd-calendar type="datetimerange" v-model="value" v-model:visible="visible" />
```

### 周与月

```html
<wd-calendar type="week" v-model="value" v-model:visible="visible" />
<wd-calendar type="month" v-model="value" v-model:visible="visible" />
<wd-calendar type="weekrange" v-model="value" v-model:visible="visible" />
<wd-calendar type="monthrange" v-model="value" v-model:visible="visible" />
```

## 组件状态

### 选中即确认

```html
<wd-calendar v-model="value" v-model:visible="visible" :show-confirm="false" />
```

关闭确认按钮后，选中有效日期时自动确认。

### 确定前校验

```html
<wd-calendar
  v-model="value"
  v-model:visible="visible"
  :before-confirm="beforeConfirm"
/>
```

返回 `false`、Promise reject 或抛错时弹层保持打开。

## 组件变体

### 切换模式

`switch-mode` 支持以下值：

- `none`：平铺展示全部月份或年份。
- `month`：按月切换。
- `year-month`：按年和按月切换。

```html
<wd-calendar
  v-model="value"
  v-model:visible="visible"
  switch-mode="month"
/>
```

### 日周月切换

```html
<wd-calendar
  v-model="value"
  v-model:visible="visible"
  show-type-switch
  :first-day-of-week="1"
/>
```

## 组件样式

### 日期格式化

```ts
const formatter: CalendarFormatter = (day) => {
  if (day.type === 'start') day.bottomInfo = '开始'
  if (day.type === 'end') day.bottomInfo = '结束'
  return day
}
```

### 自定义范围回显

```html
<wd-calendar
  type="daterange"
  v-model="value"
  v-model:visible="visible"
  :inner-display-format="innerDisplayFormat"
/>
```

```ts
const innerDisplayFormat = (
  value: number | null | undefined,
  rangeType: 'start' | 'end'
) => value == null
  ? rangeType === 'start' ? '开始日期' : '结束日期'
  : new Date(value).toLocaleDateString()
```

## 特殊样式

### 快捷选项

`on-shortcuts-click` 接收 `{ item, index }`，可同步返回选中值，也可返回 Promise。

```html
<wd-calendar
  type="daterange"
  v-model="value"
  v-model:visible="visible"
  :shortcuts="shortcuts"
  :on-shortcuts-click="handleShortcut"
/>
```

```ts
const shortcuts = [{ text: '近 7 天', days: 7 }]

function handleShortcut({ item }: { item: Record<string, any> }) {
  const end = Date.now()
  return [end - Number(item.days) * 86400000, end]
}
```

### 扩展确定区域

```html
<wd-calendar v-model="value" v-model:visible="visible">
  <template #confirm-right>
    <wd-button block variant="plain" @click="selectToday">选择今天</wd-button>
  </template>
</wd-calendar>
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 13 位时间戳、时间戳数组或 `null` | `CalendarFormatValue` | 必填 |
| visible / v-model:visible | 弹层显示状态 | `boolean` | `false` |
| type | 日历类型 | `CalendarType` | `'date'` |
| min-date | 最小日期时间戳 | `number` | 当前日期前 6 个月 |
| max-date | 最大日期时间戳 | `number` | 当前日期后 6 个月 |
| first-day-of-week | 每周第一天，`0` 表示周日 | `number` | `0` |
| formatter | 日期单元格格式化函数 | `CalendarFormatter` | - |
| max-range | 范围类型最大可选范围 | `number` | - |
| range-prompt | 超出范围提示文案 | `string` | - |
| allow-same-day | 范围类型是否允许同一天、同周或同月 | `boolean` | `false` |
| default-time | 日期默认时分秒 | `string \| string[]` | - |
| time-filter | 时间选项过滤函数 | `CalendarTimeFilter` | - |
| hide-second | 是否隐藏秒选择 | `boolean` | `false` |
| title | 弹层标题 | `string` | - |
| close-on-click-modal | 点击遮罩是否关闭 | `boolean` | `true` |
| z-index | 弹层层级 | `number` | `15` |
| show-confirm | 是否显示确认按钮 | `boolean` | `true` |
| confirm-text | 确认按钮文案 | `string` | - |
| inner-display-format | 范围面板内部回显格式化 | `CalendarInnerDisplayFormat` | - |
| ellipsis | 范围文案是否省略显示 | `boolean` | `false` |
| show-type-switch | 是否显示日周月类型切换 | `boolean` | `false` |
| shortcuts | 快捷选项数组 | `Record<string, any>[]` | `[]` |
| on-shortcuts-click | 快捷项点击回调 | `CalendarOnShortcutsClick` | - |
| safe-area-inset-bottom | 是否保留底部安全区 | `boolean` | `true` |
| before-confirm | 确认前校验 | `CalendarBeforeConfirm` | - |
| custom-view-class | 面板内部视图外部样式类 | `string` | `''` |
| immediate-change | 是否手指松开即触发时间变化 | `boolean` | `false` |
| root-portal | 是否把弹层移动到页面宿主 | `boolean` | `false` |
| panel-height | 可滚动面板高度 | `number` | `316` |
| show-panel-title | 是否显示滚动的月份或年份标题 | `boolean` | `true` |
| switch-mode | 面板切换模式，可选值为 `none`、`month`、`year-month` | `CalendarSwitchMode` | `'none'` |
| duration | 弹层动画时长，单位 `ms` | `number` | `200` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## CalendarType

可选值为 `date`、`dates`、`datetime`、`week`、`month`、`daterange`、`datetimerange`、`weekrange`、`monthrange`。

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 确认后更新选中值 | `CalendarFormatValue` |
| update:visible | 弹层显隐变化时触发 | `boolean` |
| change | 面板草稿值变化时触发 | `{ value }` |
| confirm | 确认后触发 | `{ value, type }` |
| cancel | 关闭且未确认时触发 | - |
| open | 打开时触发 | - |

## Methods

| 方法名 | 说明 | 参数 |
| --- | --- | --- |
| open | 打开日历弹层 | - |
| close | 关闭日历弹层 | - |

## Slots

| 名称 | 说明 |
| --- | --- |
| confirm-left | 确认区域左侧插槽 |
| confirm-right | 确认区域右侧插槽 |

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

## 平台说明

`root-portal` 需要页面接入 X 页面级浮层宿主。`immediate-change` 会透传给底层时间选择器，各端实际触发时序以原生 picker-view 行为为准。
