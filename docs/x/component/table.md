---
demoUrl: /x/demo/index.html#/pages/table/index
---

# Table 表格

用于展示多条结构类似的数据，支持固定列、索引列、排序、合并单元格与虚拟滚动。

## 组件类型

### 基本用法

通过 `data` 传入表格数据，通过多个 `wd-table-column` 定义列。点击可排序列表头会触发 `sort-method`，点击数据行会触发 `row-click`。

```html
<wd-table :data="dataList" :height="400" @sort-method="handleSort" @row-click="handleRowClick">
  <wd-table-column prop="name" label="姓名" align="center" width="50%" />
  <wd-table-column prop="grade" label="分数" align="center" width="50%" />
</wd-table>
```

```ts
import { ref } from 'vue'
import type { TableSortColumn } from '@/uni_modules/wot-ui-x/components/wd-table/types'

const dataList = ref([
  { name: '关羽', grade: 66 },
  { name: '刘备', grade: 68 }
])

function handleSort(column: TableSortColumn) {
  dataList.value = dataList.value.slice().reverse()
}

function handleRowClick({ rowIndex }: { rowIndex: number }) {
  console.log(rowIndex)
}
```

### 固定列

通过 `wd-table-column` 的 `fixed` 属性固定列。`fixed` 支持 `boolean | 'left' | 'right'`，其中 `true` 与 `'left'` 固定在左侧，`'right'` 固定在右侧，支持多个左侧固定列、多个右侧固定列及左右同时固定。左侧固定列应连续写在最左侧，右侧固定列应连续写在最右侧；左右固定列总宽应小于表格可视宽度，不支持跨固定/滚动边界的 `colspan` 合并。

```html
<wd-table :data="dataList" :height="400">
  <wd-table-column prop="name" label="姓名" fixed sortable align="center" />
  <wd-table-column prop="grade" label="分数" fixed sortable align="center" />
  <wd-table-column prop="hobby" label="一言以蔽之" sortable :width="160" />
  <wd-table-column prop="school" label="求学之所" :width="180" />
  <wd-table-column prop="major" label="专业" />
  <wd-table-column prop="gender" label="性别" />
</wd-table>
```

### 右侧固定列

将列的 `fixed` 设为 `'right'` 可固定操作列或汇总列在右侧，并可与左侧固定列同时使用。

```html
<wd-table :data="dataList" :height="400">
  <wd-table-column prop="name" label="姓名" fixed="left" sortable align="center" :width="90" />
  <wd-table-column prop="hobby" label="一言以蔽之" :width="160" />
  <wd-table-column prop="school" label="求学之所" :width="180" />
  <wd-table-column prop="major" label="专业" :width="160" />
  <wd-table-column prop="grade" label="分数" fixed="right" sortable align="center" :width="80" />
  <wd-table-column prop="action" label="操作" fixed="right" align="center" :width="80">
    <template #value="{ row }">
      <text @click.stop="handleAction(row.name)">查看</text>
    </template>
  </wd-table-column>
</wd-table>
```

### 显示索引

设置 `index` 显示序号列。传入对象时，可配置索引列的 `label`、`width`、`sortable`、`fixed` 和 `align`。

```html
<wd-table :data="dataList" :height="400" :index="{ align: 'center' }">
  <wd-table-column prop="name" label="姓名" sortable align="center" />
  <wd-table-column prop="grade" label="分数" sortable align="center" />
  <wd-table-column prop="major" label="专业" />
</wd-table>
```

### 自定义列模板

`wd-table-column` 的 `value` 插槽提供 `{ row, index }`，可用于渲染复合单元格。

```html
<wd-table :data="dataList" :height="400">
  <wd-table-column prop="grade" label="分数" fixed sortable align="center">
    <template #value="{ row }">
      <view class="score-cell">
        <text>{{ row.grade }}</text>
        <text>同比{{ row.compare }}</text>
      </view>
    </template>
  </wd-table-column>
</wd-table>
```

### 合并单元格

通过 `span-method` 合并单元格。回调参数包含当前行、列描述和绝对行列索引。返回 `{ rowspan: 0, colspan: 0 }` 会隐藏当前单元格。

```html
<wd-table :data="spanData" :span-method="handleSpan" :height="400">
  <wd-table-column prop="name" label="姓名" align="center" />
  <wd-table-column prop="grade" label="分数" align="center" />
  <wd-table-column prop="school" label="求学之所" />
  <wd-table-column prop="major" label="专业" />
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

### 合并自定义列

`span-method` 可与 `value` 插槽同时使用，自定义单元格也会参与合并计算。

```html
<wd-table :data="spanData" :span-method="handleCustomSpan" :height="400">
  <wd-table-column prop="name" label="姓名" fixed align="center" />
  <wd-table-column prop="grade" label="分数" align="center">
    <template #value="{ row }">
      <text>同比{{ row.compare }}</text>
    </template>
  </wd-table-column>
  <wd-table-column prop="school" label="求学之所" :width="180" />
</wd-table>
```

### 固定列合并

`fixed` 与 `span-method` 可以组合使用。固定列会随横向滚动保持在左侧，合并尺寸仍按整个表格计算。

```html
<wd-table :data="spanData" :span-method="handleFixedSpan" :height="400">
  <wd-table-column prop="name" label="姓名" fixed align="center" />
  <wd-table-column prop="grade" label="分数" align="center" />
  <wd-table-column prop="school" label="求学之所" :width="180" />
  <wd-table-column prop="major" label="专业" />
</wd-table>
```

### 固定表头合并

设置 `height` 后可以固定表头，`span-method` 仍作用于可滚动表体。

```html
<wd-table :data="dataList" :span-method="handleHeaderSpan" :height="300">
  <wd-table-column prop="name" label="姓名" align="center" />
  <wd-table-column prop="grade" label="分数" align="center" />
  <wd-table-column prop="school" label="求学之所" />
  <wd-table-column prop="major" label="专业" />
</wd-table>
```

### 虚拟滚动

大数据量场景可设置 `virtual`，通过 `row-height` 指定固定行高，通过 `buffer` 控制可视区上下额外预渲染的行数。

```html
<wd-table :data="virtualData" :height="400" virtual :row-height="50">
  <wd-table-column prop="index" label="序号" width="80px" align="center" />
  <wd-table-column prop="name" label="姓名" width="120px" align="center" />
  <wd-table-column prop="score" label="分数" width="100px" align="center" />
  <wd-table-column prop="remark" label="备注" width="200px" />
</wd-table>
```

```ts
const virtualData = Array.from({ length: 10000 }, (_, index) => ({
  index: index + 1,
  name: `蜀兵${index + 1}号`,
  score: (index * 37) % 100,
  remark: `这是蜀兵${index + 1}号的备注信息`
}))
```

虚拟滚动会卸载视口外的单元格。需要保留的输入值、选中状态等数据应保存在行数据或外部状态中，并使用稳定业务 `key` 隔离包含内部状态的组件。

```html
<wd-table :data="editableVirtualData" :height="320" virtual :row-height="64">
  <wd-table-column prop="quantity" label="数量" :width="160" align="center">
    <template #value="{ row }">
      <view v-for="item in [row]" :key="item.id">
        <wd-input-number v-model="item.quantity" :min="0" :max="99" />
      </view>
    </template>
  </wd-table-column>
</wd-table>
```

## 组件状态

### 无边框

设置 `border` 为 `false` 隐藏单元格边框。

```html
<wd-table :data="dataList" :height="400" :border="false">
  <wd-table-column prop="name" label="姓名" align="center" width="50%" />
  <wd-table-column prop="grade" label="分数" align="center" width="50%" />
</wd-table>
```

### 无斑马纹

设置 `stripe` 为 `false` 关闭奇偶行背景区分。

```html
<wd-table :data="dataList" :height="400" :stripe="false">
  <wd-table-column prop="name" label="姓名" align="center" width="50%" />
  <wd-table-column prop="grade" label="分数" align="center" width="50%" />
</wd-table>
```

### 不展示表头

设置 `show-header` 为 `false` 隐藏表头。

```html
<wd-table :data="dataList" :height="400" :show-header="false">
  <wd-table-column prop="name" label="姓名" align="center" width="50%" />
  <wd-table-column prop="grade" label="分数" align="center" width="50%" />
</wd-table>
```

### 空数据状态

当 `data` 为空数组时，组件默认在表头下方居中展示国际化提示文案（zh-CN 为“暂无数据”）。可通过 `empty-text` 自定义文案，通过 `empty` 插槽自定义空状态，或将 `show-empty` 设为 `false` 关闭空态。

::: tip 区分空数据与 loading
`wd-table` 不内置加载状态。异步拉取数据期间 `data` 仍为空时，可通过 `:show-empty="!loading"` 隐藏空态，或在 `#empty` 插槽中根据外部 `loading` 条件展示加载态与空数据态，避免请求未完成前误显“暂无数据”。
:::

```html
<wd-table :data="emptyData" :show-empty="!loading" empty-text="没有符合条件的记录">
  <wd-table-column prop="name" label="姓名" align="center" width="50%" />
  <wd-table-column prop="grade" label="分数" align="center" width="50%" />
</wd-table>
```

## 特殊样式

### 不固定表头结合分页器

设置 `fixed-header` 为 `false` 后，表头随内容一起滚动，可把表格与分页器组合展示。

```html
<wd-table :data="paginationData" :fixed-header="false">
  <wd-table-column prop="name" label="姓名" fixed align="center" />
  <wd-table-column prop="grade" label="分数" fixed align="center" />
  <wd-table-column prop="school" label="求学之所" :width="180" />
</wd-table>
<wd-pagination v-model="page" :total="total" />
```

## Table Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| data | 表格数据源；组件不排序或复制行对象 | `Record<string, any>[]` | 必填 |
| border | 是否显示边框 | `boolean` | `true` |
| stripe | 是否显示斑马纹 | `boolean` | `true` |
| height | 表格最大高度；设置后启用纵向滚动 | `string \| number` | - |
| show-header | 是否显示表头 | `boolean` | `true` |
| ellipsis | 单元格文本是否超过两行后省略 | `boolean` | `false` |
| index | 是否显示索引列，或传入索引列配置 | `boolean \| TableIndexConfig` | `false` |
| fixed-header | 是否固定表头 | `boolean` | `true` |
| span-method | 单元格合并方法 | `SpanMethod` | - |
| virtual | 是否开启虚拟滚动 | `boolean` | `false` |
| row-height | 行高；虚拟滚动按该值定位，普通模式作为最小行高 | `string \| number` | `44` |
| buffer | 虚拟滚动可视区上下额外预渲染的行数 | `string \| number` | `5` |
| empty-text | 数据为空时的提示文案；未传入时使用当前 locale 默认文案（zh-CN 为“暂无数据”） | `string` | `''` |
| show-empty | 数据为空时是否展示空状态；设为 `false` 可关闭（如保留空白表现或外部 `loading` 期间避免闪烁） | `boolean` | `true` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

### TableIndexConfig

| 字段 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| label | 索引列表头文案 | `string` | 当前 locale 文案（zh-CN 为“序号”） |
| width | 索引列宽度 | `string \| number` | `100rpx` |
| sortable | 索引列是否可排序 | `boolean` | `false` |
| fixed | 索引列是否固定；支持 `true` / `'left'`（均固定在左侧）或 `false`。索引列始终位于首列，不支持设置为 `'right'` | `TableColumnFixed` | `false` |
| align | 索引列对齐方式 | `TableColumnAlign` | `left` |

## Table Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| sort-method | 点击可排序列表头时触发，包含列配置与当前排序方向 | `column: TableSortColumn` |
| row-click | 点击数据行时触发 | `{ rowIndex: number }` |

## Table Slots

| 名称 | 说明 |
| --- | --- |
| default | 表格列内容，放置一个或多个 `wd-table-column` |
| empty | 数据为空且 `show-empty` 为 `true` 时自定义空状态内容 |

## Table Expose

`wd-table` 没有公开实例方法。

## TableColumn Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| prop | 列对应的数据字段名 | `string` | 必填 |
| label | 表头标题 | `string` | 必填 |
| width | 列宽，支持数字、`px`、`rpx`、百分比与 `calc()` | `string \| number` | `100` |
| sortable | 是否开启列排序 | `boolean` | `false` |
| fixed | 是否固定列，`true` 或 `'left'` 固定在左侧，`'right'` 固定在右侧 | `TableColumnFixed` | `false` |
| align | 内容对齐方式，可选 `left`、`center`、`right` | `TableColumnAlign` | `left` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## TableColumn Events

`wd-table-column` 不直接触发业务事件。数据行点击通过父表格的 `row-click` 事件通知。

## TableColumn Slots

| 名称 | 说明 | 参数 |
| --- | --- | --- |
| value | 自定义单元格内容 | `{ row: Record<string, any>, index: number }` |

## TableColumn Expose

| 成员 | 说明 | 类型 |
| --- | --- | --- |
| sortDirection | 可读写的列排序方向，`0` 未排序、`1` 升序、`-1` 降序 | `0 \| 1 \| -1` |

给列实例的 `sortDirection` 赋值会更新该列表头的排序状态，不会派发父表格的 `sort-method`。数据排序由业务处理。

## 类型定义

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
