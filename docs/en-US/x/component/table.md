---
demoUrl: /x/demo/index.html#/pages/table/index
---

# Table

Displays multiple rows of similarly structured data with fixed columns, an index column, sorting, merged cells, and virtual scrolling.

## Component Types

### Basic Usage

Pass table data through `data` and define columns with multiple `wd-table-column` components. Clicking the header of a sortable column emits `sort-method`, and clicking a data row emits `row-click`.

```html
<wd-table :data="dataList" :height="400" @sort-method="handleSort" @row-click="handleRowClick">
  <wd-table-column prop="name" label="Name" align="center" width="50%" />
  <wd-table-column prop="grade" label="Score" align="center" width="50%" />
</wd-table>
```

```ts
import { ref } from 'vue'
import type { TableSortColumn } from '@/uni_modules/wot-ui-x/components/wd-table/types'

const dataList = ref([
  { name: 'Alice', grade: 66 },
  { name: 'Bob', grade: 68 }
])

function handleSort(column: TableSortColumn) {
  dataList.value = dataList.value.slice().reverse()
}

function handleRowClick({ rowIndex }: { rowIndex: number }) {
  console.log(rowIndex)
}
```

### Fixed Columns

Use a `wd-table-column` `fixed` property to pin a column to either side. `fixed` accepts `boolean | 'left' | 'right'`, where `true` and `'left'` pin the column to the left and `'right'` pins it to the right. Multiple left-fixed columns, multiple right-fixed columns, and simultaneous left and right fixed columns are supported. Place left-fixed columns contiguously at the start and right-fixed columns contiguously at the end; total fixed column width should stay below the viewport width, and `colspan` merging across the fixed/scrollable boundary is not supported.

```html
<wd-table :data="dataList" :height="400">
  <wd-table-column prop="name" label="Name" fixed sortable align="center" />
  <wd-table-column prop="grade" label="Score" fixed sortable align="center" />
  <wd-table-column prop="hobby" label="Summary" sortable :width="160" />
  <wd-table-column prop="school" label="School" :width="180" />
  <wd-table-column prop="major" label="Major" />
  <wd-table-column prop="gender" label="Gender" />
</wd-table>
```

### Right Fixed Columns

Set `fixed="right"` to pin action or summary columns to the right edge, optionally combined with left-fixed columns.

```html
<wd-table :data="dataList" :height="400">
  <wd-table-column prop="name" label="Name" fixed="left" sortable align="center" :width="90" />
  <wd-table-column prop="hobby" label="Summary" :width="160" />
  <wd-table-column prop="school" label="School" :width="180" />
  <wd-table-column prop="major" label="Major" :width="160" />
  <wd-table-column prop="grade" label="Score" fixed="right" sortable align="center" :width="80" />
  <wd-table-column prop="action" label="Action" fixed="right" align="center" :width="80">
    <template #value="{ row }">
      <text @click.stop="handleAction(row.name)">View</text>
    </template>
  </wd-table-column>
</wd-table>
```

### Show Index

Set `index` to show an index column. An object configures the index column's `label`, `width`, `sortable`, `fixed`, and `align`.

```html
<wd-table :data="dataList" :height="400" :index="{ align: 'center' }">
  <wd-table-column prop="name" label="Name" sortable align="center" />
  <wd-table-column prop="grade" label="Score" sortable align="center" />
  <wd-table-column prop="major" label="Major" />
</wd-table>
```

### Custom Column Template

The `value` slot of `wd-table-column` provides `{ row, index }` for composite cells.

```html
<wd-table :data="dataList" :height="400">
  <wd-table-column prop="grade" label="Score" fixed sortable align="center">
    <template #value="{ row }">
      <view class="score-cell">
        <text>{{ row.grade }}</text>
        <text>Change {{ row.compare }}</text>
      </view>
    </template>
  </wd-table-column>
</wd-table>
```

### Merge Cells

Use `span-method` to merge cells. The callback receives the current row, column description, and absolute row and column indices. Returning `{ rowspan: 0, colspan: 0 }` hides the current cell.

```html
<wd-table :data="spanData" :span-method="handleSpan" :height="400">
  <wd-table-column prop="name" label="Name" align="center" />
  <wd-table-column prop="grade" label="Score" align="center" />
  <wd-table-column prop="school" label="School" />
  <wd-table-column prop="major" label="Major" />
</wd-table>
```

```ts
import type { SpanMethodParams } from '@/uni_modules/wot-ui-x/components/wd-table/types'

function handleSpan({ rowIndex, columnIndex }: SpanMethodParams) {
  if (rowIndex === 0 && columnIndex === 0) return { rowspan: 1, colspan: 2 }
  if (rowIndex === 0 && columnIndex === 1) return { rowspan: 0, colspan: 0 }
  if (rowIndex === 2 && columnIndex === 0) return { rowspan: 2, colspan: 1 }
  if (rowIndex === 3 && columnIndex === 0) return { rowspan: 0, colspan: 0 }
}
```

### Merge Custom Columns

`span-method` can be used with the `value` slot. Custom cells also participate in merge calculation.

```html
<wd-table :data="spanData" :span-method="handleCustomSpan" :height="400">
  <wd-table-column prop="name" label="Name" fixed align="center" />
  <wd-table-column prop="grade" label="Score" align="center">
    <template #value="{ row }">
      <text>Change {{ row.compare }}</text>
    </template>
  </wd-table-column>
  <wd-table-column prop="school" label="School" :width="180" />
</wd-table>
```

### Fixed Column Merge

`fixed` and `span-method` can be combined. Fixed columns remain on the left as content scrolls horizontally, while merged dimensions still use the complete table.

```html
<wd-table :data="spanData" :span-method="handleFixedSpan" :height="400">
  <wd-table-column prop="name" label="Name" fixed align="center" />
  <wd-table-column prop="grade" label="Score" align="center" />
  <wd-table-column prop="school" label="School" :width="180" />
  <wd-table-column prop="major" label="Major" />
</wd-table>
```

### Fixed Header Merge

Setting `height` enables a fixed header while `span-method` applies to the scrollable body.

```html
<wd-table :data="dataList" :span-method="handleHeaderSpan" :height="300">
  <wd-table-column prop="name" label="Name" align="center" />
  <wd-table-column prop="grade" label="Score" align="center" />
  <wd-table-column prop="school" label="School" />
  <wd-table-column prop="major" label="Major" />
</wd-table>
```

### Virtual Scrolling

For large data sets, enable `virtual`, set a fixed row height with `row-height`, and use `buffer` to control how many additional rows render above and below the viewport.

```html
<wd-table :data="virtualData" :height="400" virtual :row-height="50">
  <wd-table-column prop="index" label="Index" width="80px" align="center" />
  <wd-table-column prop="name" label="Name" width="120px" align="center" />
  <wd-table-column prop="score" label="Score" width="100px" align="center" />
  <wd-table-column prop="remark" label="Remark" width="200px" />
</wd-table>
```

```ts
const virtualData = Array.from({ length: 10000 }, (_, index) => ({
  index: index + 1,
  name: `Member ${index + 1}`,
  score: (index * 37) % 100,
  remark: `Remark for member ${index + 1}`
}))
```

Virtual scrolling unmounts cells outside the viewport. Keep input values, selection state, and other data in row data or external state, and use stable business `key` values to isolate components that contain internal state.

```html
<wd-table :data="editableVirtualData" :height="320" virtual :row-height="64">
  <wd-table-column prop="quantity" label="Quantity" :width="160" align="center">
    <template #value="{ row }">
      <view v-for="item in [row]" :key="item.id">
        <wd-input-number v-model="item.quantity" :min="0" :max="99" />
      </view>
    </template>
  </wd-table-column>
</wd-table>
```

## Component States

### No Border

Set `border` to `false` to hide cell borders.

```html
<wd-table :data="dataList" :height="400" :border="false">
  <wd-table-column prop="name" label="Name" align="center" width="50%" />
  <wd-table-column prop="grade" label="Score" align="center" width="50%" />
</wd-table>
```

### No Zebra Stripes

Set `stripe` to `false` to disable alternating row backgrounds.

```html
<wd-table :data="dataList" :height="400" :stripe="false">
  <wd-table-column prop="name" label="Name" align="center" width="50%" />
  <wd-table-column prop="grade" label="Score" align="center" width="50%" />
</wd-table>
```

### Hide Header

Set `show-header` to `false` to hide the table header.

```html
<wd-table :data="dataList" :height="400" :show-header="false">
  <wd-table-column prop="name" label="Name" align="center" width="50%" />
  <wd-table-column prop="grade" label="Score" align="center" width="50%" />
</wd-table>
```

### Empty State

When `data` is empty, the table renders an internationalized default message ("No data" in `en-US`) centered below the header. Use `empty-text` to customize the text, use the `empty` slot to render custom content, or set `show-empty` to `false` to disable the empty state.

::: tip Empty State vs Loading
`wd-table` does not include a built-in loading state. While loading data asynchronously when `data` is still empty, bind `:show-empty="!loading"` or switch content inside the `#empty` slot based on your external `loading` flag so the empty text does not flash before data arrives.
:::

```html
<wd-table :data="emptyData" :show-empty="!loading" empty-text="No matching records found">
  <wd-table-column prop="name" label="Name" align="center" width="50%" />
  <wd-table-column prop="grade" label="Score" align="center" width="50%" />
</wd-table>
```

## Special Styles

### Non-Fixed Header with Pagination

With `fixed-header` set to `false`, the header scrolls with the content. This allows the table to be displayed together with a pagination component.

```html
<wd-table :data="paginationData" :fixed-header="false">
  <wd-table-column prop="name" label="Name" fixed align="center" />
  <wd-table-column prop="grade" label="Score" fixed align="center" />
  <wd-table-column prop="school" label="School" :width="180" />
</wd-table>
<wd-pagination v-model="page" :total="total" />
```

## Table Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| data | Table data source. The component does not sort or clone row objects | `Record<string, any>[]` | Required |
| border | Whether to show borders | `boolean` | `true` |
| stripe | Whether to show zebra stripes | `boolean` | `true` |
| height | Maximum table height. Setting it enables vertical scrolling | `string \| number` | - |
| show-header | Whether to show the header | `boolean` | `true` |
| ellipsis | Whether cell text is ellipsized after two lines | `boolean` | `false` |
| index | Whether to show an index column, or an index-column configuration | `boolean \| TableIndexConfig` | `false` |
| fixed-header | Whether to fix the header | `boolean` | `true` |
| span-method | Cell merge method | `SpanMethod` | - |
| virtual | Whether to enable virtual scrolling | `boolean` | `false` |
| row-height | Row height. Virtual scrolling uses it for positioning; regular mode uses it as minimum row height | `string \| number` | `44` |
| buffer | Number of additional rows rendered above and below the virtual-scroll viewport | `string \| number` | `5` |
| empty-text | Empty state text when `data` is empty; falls back to the current locale default ("No data" in `en-US`) | `string` | `''` |
| show-empty | Whether to show the empty state when `data` is empty; set `false` to disable (e.g., blank behavior or while externally `loading`) | `boolean` | `true` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

### TableIndexConfig

| Field | Description | Type | Default Value |
| --- | --- | --- | --- |
| label | Index-column header text | `string` | Internationalized text "No." |
| width | Index-column width | `string \| number` | `100rpx` |
| sortable | Whether the index column is sortable | `boolean` | `false` |
| fixed | Whether to fix the index column; supports `true` / `'left'` (both fix to the left) or `false`. Because the index column is always rendered first, `'right'` is not supported | `TableColumnFixed` | `false` |
| align | Index-column alignment | `TableColumnAlign` | `left` |

## Table Events

| Event Name | Description | Parameters |
| --- | --- | --- |
| sort-method | Emitted when a sortable column header is clicked, with the column configuration and current sort direction | `column: TableSortColumn` |
| row-click | Emitted when a data row is clicked | `{ rowIndex: number }` |

## Table Slots

| Name | Description |
| --- | --- |
| default | Table columns. Place one or more `wd-table-column` components inside |
| empty | Custom empty state content when `data` is empty and `show-empty` is `true` |

## Table Expose

`wd-table` exposes no public instance methods.

## TableColumn Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| prop | Data field represented by the column | `string` | Required |
| label | Header title | `string` | Required |
| width | Column width. Supports numbers, `px`, `rpx`, percentages, and `calc()` | `string \| number` | `100` |
| sortable | Whether the column supports sorting | `boolean` | `false` |
| fixed | Whether to fix the column (`true` / `'left'` fixes to the left, `'right'` fixes to the right) | `TableColumnFixed` | `false` |
| align | Content alignment. Optional values are `left`, `center`, and `right` | `TableColumnAlign` | `left` |
| custom-class | External style class for the root node | `string` | `''` |
| custom-style | Custom style for the root node | `string` | `''` |

## TableColumn Events

`wd-table-column` does not emit business events directly. The parent table reports data-row clicks through `row-click`.

## TableColumn Slots

| Name | Description | Parameters |
| --- | --- | --- |
| value | Custom cell content | `{ row: Record<string, any>, index: number }` |

## TableColumn Expose

| Member | Description | Type |
| --- | --- | --- |
| sortDirection | Read-write column sort direction. `0` is unsorted, `1` is ascending, and `-1` is descending | `0 \| 1 \| -1` |

Assigning to the column instance's `sortDirection` updates that column's header sort state without emitting `sort-method` on the parent table. Sort the data in your application.

## Type Definitions

```ts
import type {
  SpanMethod,
  SpanMethodParams,
  SpanMethodResult,
  TableColumnFixed,
  TableColumnFixedPosition,
  TableIndexConfig,
  TableSortColumn
} from '@/uni_modules/wot-ui-x/components/wd-table/types'
import type { TableColumnAlign } from '@/uni_modules/wot-ui-x/components/wd-table-column/types'
```
