---
demoUrl: /x/demo/index.html#/pages/calendar-view/index
---

# CalendarView

Provides embedded selection panels for a single date, multiple dates, date ranges, week or month ranges, and date-time values. It can be used as the base component for a business calendar.

## Component Types

### Single Date Selection

```html
<wd-calendar-view type="date" v-model="value" @change="handleChange" />
```

`type` can also be set to `week` or `month`.

### Multiple Date Selection

```html
<wd-calendar-view type="dates" v-model="value" @change="handleChange" />
```

### Date Range Selection

```html
<wd-calendar-view type="daterange" v-model="value" @change="handleChange" />
<wd-calendar-view type="weekrange" v-model="value" @change="handleChange" />
<wd-calendar-view type="monthrange" v-model="value" @change="handleChange" />
```

### Date Time Type

```html
<wd-calendar-view type="datetime" v-model="value" @change="handleChange" />
<wd-calendar-view type="datetimerange" v-model="value" @change="handleChange" />
```

## Component States

### Range Selection Allow Same Day

```html
<wd-calendar-view type="daterange" allow-same-day v-model="value" />
```

## Component Variant

### Switch Mode

```html
<wd-calendar-view v-model="value" switch-mode="month" />
<wd-calendar-view v-model="value" switch-mode="year-month" />
```

`none` displays all months or years on one surface, `month` switches by month, and `year-month` supports switching by year and by month.

## Component Style

### Format Date

```ts
const formatter: CalendarFormatter = (day) => {
  if (day.type === 'start') day.bottomInfo = 'Start'
  if (day.type === 'end') day.bottomInfo = 'End'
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

### Set Week Start Day

```html
<wd-calendar-view :first-day-of-week="1" v-model="value" />
```

### Show Panel Title

```html
<wd-calendar-view :show-panel-title="false" v-model="value" />
```

## Special Style

### Max Range Limit

```html
<wd-calendar-view type="daterange" :max-range="3" v-model="value" />
```

When the range exceeds the limit, use `range-prompt` to customize the message.

### Time Option Filter

```html
<wd-calendar-view
  type="datetime"
  v-model="value"
  hide-second
  :time-filter="timeFilter"
/>
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | A 13-digit timestamp, an array of timestamps, or `null` | `CalendarFormatValue` | Required |
| type | Calendar type | `CalendarType` | `'date'` |
| min-date | Minimum date timestamp | `number` | Six months before the current date |
| max-date | Maximum date timestamp | `number` | Six months after the current date |
| first-day-of-week | First day of the week. `0` means Sunday | `number` | `0` |
| formatter | Date cell formatter | `CalendarFormatter` | - |
| max-range | Maximum selectable range for range types | `number` | - |
| range-prompt | Message shown when the range limit is exceeded | `string` | - |
| allow-same-day | Whether a range may use the same day, week, or month | `boolean` | `false` |
| show-panel-title | Whether to show the scrolling panel title | `boolean` | `true` |
| default-time | Default hours, minutes, and seconds for a date | `string \| string[]` | `'00:00:00'` |
| panel-height | Scrollable panel height | `number` | `316` |
| time-filter | Time option filter | `CalendarTimeFilter` | - |
| time-item-height | Height of a time item | `number` | `44` |
| time-visible-item-count | Number of visible time options | `number` | `3` |
| hide-second | Whether to hide seconds selection | `boolean` | `false` |
| immediate-change | Whether time changes are emitted immediately when the finger is released | `boolean` | `false` |
| switch-mode | Panel switching mode. Optional values are `none`, `month`, `year-month` | `CalendarSwitchMode` | `'none'` |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Emitted when the panel value changes | `CalendarFormatValue` |
| change | Emitted when the panel value changes | `{ value }` |
| pickstart | Emitted when time selection scrolling starts | - |
| pickend | Emitted when time selection scrolling ends | - |

## Methods

| Method | Description | Parameters |
| --- | --- | --- |
| scrollIntoView | Scroll the current or selected date into view | - |

After a panel changes from hidden to visible, call `scrollIntoView()` to ensure the current date is inside the visible area.

## CalendarDayItem Data Structure

| Field | Description | Type |
| --- | --- | --- |
| date | Date timestamp | `number` |
| text | Date text | `number \| string` |
| topInfo | Information displayed above the date | `string` |
| bottomInfo | Information displayed below the date | `string` |
| type | Date state | `CalendarDayType` |
| disabled | Whether disabled | `boolean` |
| isLastRow | Whether this is the last day in the row | `boolean` |
| customClass | Custom class name | `string` |

## Slots

The component does not provide any slots.

## CalendarDayType

| Type | Description |
| --- | --- |
| `selected` | Single date selected |
| `start` | Range start |
| `end` | Range end |
| `middle` | Date between range boundaries |
| `same` | Range start and end are the same |
| `current` | Current date |
| `multiple-middle` | Date between multiple-date selections |
| `multiple-selected` | Multiple-date selection item |

## Platform Notes

`immediate-change` is forwarded to the underlying time picker. The actual event timing on each platform follows the behavior of the native uni-app x picker-view.
