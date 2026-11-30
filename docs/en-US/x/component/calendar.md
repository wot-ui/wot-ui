---
demoUrl: /x/demo/index.html#/pages/calendar/index
---

# Calendar

Provides calendar selection for a single date, multiple dates, date ranges, week or month ranges, and date-time values.

::: tip Performance Tip
Large spans between `min-date` and `max-date` increase date calculation work. For long spans, use `switch-mode="month"` or `switch-mode="year-month"`.
:::

## Component Types

### Single Date Selection

```html
<wd-cell title="Single date" :value="displayValue" is-link @click="visible = true" />
<wd-calendar v-model="value" v-model:visible="visible" />
```

### Multiple Date Selection

```html
<wd-calendar type="dates" v-model="value" v-model:visible="visible" />
```

### Range Selection

```html
<wd-calendar type="daterange" v-model="value" v-model:visible="visible" />
```

### Date Time Type

```html
<wd-calendar type="datetime" v-model="value" v-model:visible="visible" />
<wd-calendar type="datetimerange" v-model="value" v-model:visible="visible" />
```

### Week and Month Type

```html
<wd-calendar type="week" v-model="value" v-model:visible="visible" />
<wd-calendar type="month" v-model="value" v-model:visible="visible" />
<wd-calendar type="weekrange" v-model="value" v-model:visible="visible" />
<wd-calendar type="monthrange" v-model="value" v-model:visible="visible" />
```

## Component State

### Confirm on Selection

```html
<wd-calendar v-model="value" v-model:visible="visible" :show-confirm="false" />
```

When the confirm button is hidden, selecting a valid date confirms the selection automatically.

### Pre-confirm Validation

```html
<wd-calendar
  v-model="value"
  v-model:visible="visible"
  :before-confirm="beforeConfirm"
/>
```

The popup remains open when the hook returns `false`, rejects the promise, or throws an error.

## Component Variant

### Switch Mode

`switch-mode` supports the following values:

- `none` displays all months or years on one surface.
- `month` switches by month.
- `year-month` supports switching by year and by month.

```html
<wd-calendar
  v-model="value"
  v-model:visible="visible"
  switch-mode="month"
/>
```

### Day/Week/Month Switch

```html
<wd-calendar
  v-model="value"
  v-model:visible="visible"
  show-type-switch
  :first-day-of-week="1"
/>
```

## Component Style

### Date Formatting

```ts
const formatter: CalendarFormatter = (day) => {
  if (day.type === 'start') day.bottomInfo = 'Start'
  if (day.type === 'end') day.bottomInfo = 'End'
  return day
}
```

### Custom Display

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
  ? rangeType === 'start' ? 'Start date' : 'End date'
  : new Date(value).toLocaleDateString()
```

## Special Style

### Shortcut Options

`on-shortcuts-click` receives `{ item, index }` and can return a selected value synchronously or as a Promise.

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
const shortcuts = [{ text: 'Last 7 days', days: 7 }]

function handleShortcut({ item }: { item: Record<string, any> }) {
  const end = Date.now()
  return [end - Number(item.days) * 86400000, end]
}
```

### Extend Confirm Area

```html
<wd-calendar v-model="value" v-model:visible="visible">
  <template #confirm-right>
    <wd-button block variant="plain" @click="selectToday">Select today</wd-button>
  </template>
</wd-calendar>
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| model-value / v-model | A 13-digit timestamp, an array of timestamps, or `null` | `CalendarFormatValue` | Required |
| visible / v-model:visible | Popup visibility | `boolean` | `false` |
| type | Calendar type | `CalendarType` | `'date'` |
| min-date | Minimum date timestamp | `number` | Six months before the current date |
| max-date | Maximum date timestamp | `number` | Six months after the current date |
| first-day-of-week | First day of the week. `0` means Sunday | `number` | `0` |
| formatter | Date cell formatter | `CalendarFormatter` | - |
| max-range | Maximum selectable range for range types | `number` | - |
| range-prompt | Message shown when the range limit is exceeded | `string` | - |
| allow-same-day | Whether a range may use the same day, week, or month | `boolean` | `false` |
| default-time | Default hours, minutes, and seconds for a date | `string \| string[]` | - |
| time-filter | Time option filter | `CalendarTimeFilter` | - |
| hide-second | Whether to hide seconds selection | `boolean` | `false` |
| title | Popup title | `string` | - |
| close-on-click-modal | Whether clicking the mask closes the popup | `boolean` | `true` |
| z-index | Popup z-index | `number` | `15` |
| show-confirm | Whether to show the confirm button | `boolean` | `true` |
| confirm-text | Confirm button text | `string` | - |
| inner-display-format | Formatter for the range display inside the panel | `CalendarInnerDisplayFormat` | - |
| ellipsis | Whether to truncate the range text | `boolean` | `false` |
| show-type-switch | Whether to show the day, week, and month type switch | `boolean` | `false` |
| shortcuts | Shortcut option array | `Record<string, any>[]` | `[]` |
| on-shortcuts-click | Shortcut item click callback | `CalendarOnShortcutsClick` | - |
| safe-area-inset-bottom | Whether to preserve the bottom safe area | `boolean` | `true` |
| before-confirm | Validation before confirmation | `CalendarBeforeConfirm` | - |
| custom-view-class | External style class for the internal panel view | `string` | `''` |
| immediate-change | Whether time changes are emitted immediately when the finger is released | `boolean` | `false` |
| root-portal | Whether to move the popup to the page host | `boolean` | `false` |
| panel-height | Scrollable panel height | `number` | `316` |
| show-panel-title | Whether to show the scrolling month or year title | `boolean` | `true` |
| switch-mode | Panel switching mode. Optional values are `none`, `month`, `year-month` | `CalendarSwitchMode` | `'none'` |
| duration | Popup animation duration in `ms` | `number` | `200` |
| custom-class | Root node external style class | `string` | `''` |
| custom-style | Root node custom style | `string` | `''` |

## CalendarType

Optional values are `date`, `dates`, `datetime`, `week`, `month`, `daterange`, `datetimerange`, `weekrange`, `monthrange`.

## Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| update:modelValue | Emitted after confirmation to update the selected value | `CalendarFormatValue` |
| update:visible | Emitted when popup visibility changes | `boolean` |
| change | Emitted when the draft value inside the panel changes | `{ value }` |
| confirm | Emitted after confirmation | `{ value, type }` |
| cancel | Emitted when the popup closes without confirmation | - |
| open | Emitted when the popup opens | - |

## Methods

| Method | Description | Parameters |
| --- | --- | --- |
| open | Open the calendar popup | - |
| close | Close the calendar popup | - |

## Slots

| Name | Description |
| --- | --- |
| confirm-left | Slot on the left side of the confirm area |
| confirm-right | Slot on the right side of the confirm area |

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

## Platform Notes

`root-portal` requires the page-level floating-layer host provided by X. `immediate-change` is forwarded to the underlying time picker. The actual event timing on each platform follows the behavior of the native picker-view.
