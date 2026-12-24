# Table 表格

用于展示多条结构类似的数据，支持固定列、排序、合并单元格与虚拟滚动等能力。

## 组件类型

### 基本用法

通过 `data` 传入表格数据，通过多个 `wd-table-column` 定义列结构。`sort-method` 事件在点击可排序列表头时触发，`row-click` 事件在点击行时触发。

::: code-group

```html [template]
<wd-table :data="dataList" :height="400" @sort-method="handleSort" @row-click="handleRowClick">
  <wd-table-column prop="name" label="姓名" align="center" width="50%"></wd-table-column>
  <wd-table-column prop="grade" label="分数" align="center" width="50%"></wd-table-column>
</wd-table>
```

```ts [script]
import type { TableColumn } from '@/uni_modules/wot-ui/components/wd-table-column/types'
import { ref } from 'vue'

interface TableData {
  name: string
  school: string
  major: string
  gender: string
  graduation: string
  grade: number
  compare: string
  hobby: string
}

const dataList = ref<TableData[]>([
  {
    name: '关羽',
    school: '武汉市阳逻绿豆学院',
    major: '计算机科学与技术专业',
    gender: '男',
    graduation: '2022年1月12日',
    grade: 66,
    compare: '48%',
    hobby: '颜良文丑，以吾观之，如土鸡瓦犬耳。'
  },
  {
    name: '刘备',
    school: '武汉市阳逻编织学院',
    major: '计算机科学与技术专业',
    gender: '男',
    graduation: '2022年1月12日',
    grade: 68,
    compare: '21%',
    hobby: '我得孔明，如鱼得水也'
  }
])

function handleSort(column: TableColumn) {
  dataList.value = dataList.value.reverse()
}

function handleRowClick({ rowIndex }: { rowIndex: number }) {
  console.log(rowIndex)
}
```

:::

### 固定列

通过 `wd-table-column` 的 `fixed` 属性固定列。`fixed` 支持 `boolean | 'left' | 'right'`，其中 `true` 与 `'left'` 固定在左侧，`'right'` 固定在右侧，支持多个左侧固定列、多个右侧固定列及左右同时固定。**左侧固定列需按顺序写在表格最左侧，右侧固定列需按顺序写在表格最右侧；左右固定列总宽度应小于表格可视宽度，不支持跨固定/滚动边界的 `colspan` 合并。**

```html
<wd-table :data="dataList" :height="400" @sort-method="handleSort" @row-click="handleRowClick">
  <wd-table-column prop="name" label="姓名" fixed sortable align="center"></wd-table-column>
  <wd-table-column prop="grade" label="分数" fixed sortable align="center"></wd-table-column>
  <wd-table-column prop="hobby" label="一言一笔之" sortable :width="160"></wd-table-column>
  <wd-table-column prop="school" label="求学之所" :width="180"></wd-table-column>
  <wd-table-column prop="major" label="专业"></wd-table-column>
  <wd-table-column prop="gender" label="性别"></wd-table-column>
</wd-table>
```

### 右侧固定列

设置 `fixed="right"` 可将操作列或汇总列固定在右侧，也可与 `fixed="left"`（或 `fixed`）同时使用。

```html
<wd-table :data="dataList" :height="400" @sort-method="handleSort" @row-click="handleRowClick">
  <wd-table-column prop="name" label="姓名" fixed="left" sortable align="center" :width="90"></wd-table-column>
  <wd-table-column prop="hobby" label="一言一笔之" :width="160"></wd-table-column>
  <wd-table-column prop="school" label="求学之所" :width="180"></wd-table-column>
  <wd-table-column prop="major" label="专业" :width="160"></wd-table-column>
  <wd-table-column prop="grade" label="分数" fixed="right" sortable align="center" :width="80"></wd-table-column>
  <wd-table-column prop="action" label="操作" fixed="right" align="center" :width="80">
    <template #value="{ row }">
      <text @click.stop="handleActionClick(row)">查看</text>
    </template>
  </wd-table-column>
</wd-table>
```

### 显示索引

通过 `index` 开启序号列。传入对象时，可配置索引列的宽度、对齐方式等属性（`prop` 除外的所有 `TableColumn` 属性）。

```html
<wd-table :data="dataList" :height="400" :index="{ align: 'center' }" @sort-method="handleSort">
  <wd-table-column prop="name" label="姓名" sortable align="center"></wd-table-column>
  <wd-table-column prop="grade" label="分数" sortable align="center"></wd-table-column>
  <wd-table-column prop="hobby" label="一言一笔之" sortable :width="160"></wd-table-column>
  <wd-table-column prop="school" label="求学之所" :width="180"></wd-table-column>
  <wd-table-column prop="major" label="专业"></wd-table-column>
  <wd-table-column prop="gender" label="性别"></wd-table-column>
</wd-table>
```

### 自定义列模板

`wd-table-column` 提供 `value` 作用域插槽，插槽参数为 `{ row, index }`，可拿到当前行数据与行索引，自定义单元格内容。

```html
<wd-table :data="dataList" :height="400" @sort-method="handleSort" @row-click="handleRowClick">
  <wd-table-column prop="name" label="姓名" fixed sortable align="center"></wd-table-column>
  <wd-table-column prop="grade" label="分数" fixed sortable align="center">
    <template #value="{ row }">
      <view>
        <text>{{ row.grade }}</text>
        <text>同比{{ row.compare }}</text>
      </view>
    </template>
  </wd-table-column>
  <wd-table-column prop="hobby" label="一言一笔之" sortable :width="160"></wd-table-column>
  <wd-table-column prop="school" label="求学之所" :width="180"></wd-table-column>
  <wd-table-column prop="major" label="专业"></wd-table-column>
  <wd-table-column prop="gender" label="性别"></wd-table-column>
  <wd-table-column prop="graduation" label="学成时间"></wd-table-column>
</wd-table>
```

::: warning 虚拟表格插槽内使用浮层
开启 `virtual` 后，表格滚动区域的裁剪及单元格定位会影响内部浮层。在 `value` 插槽中使用 `wd-picker`、`wd-popup` 等浮层组件时，请在浮层组件上显式设置 `root-portal`（默认为 `false`），避免弹窗或遮罩错位、被裁剪。普通表格不启用这套虚拟滚动裁剪和位移样式。

例如，已有的 Picker / Popup 用法应加上 `root-portal`：

```html
<wd-picker v-model="value" v-model:visible="showPicker" :columns="columns" root-portal />
<wd-popup v-model="showPopup" position="bottom" root-portal>弹窗内容</wd-popup>
```

根节点传送支持 H5、App、微信小程序和支付宝小程序（不含钉钉），详见 [RootPortal 根节点传送](./root-portal.md)。在其他平台，或使用不支持 `root-portal` 的自定义浮层时，应将浮层放在表格外部，由单元格中的触发器控制显示。
:::

### 合并单元格

通过 `span-method` 控制单元格跨行跨列。回调接收 `{ row, column, rowIndex, columnIndex }` 四个参数，返回 `{ rowspan, colspan }` 或 `void`（等同 `{ rowspan: 1, colspan: 1 }`）。`rowspan`/`colspan` 为 `0` 表示该单元格被合并隐藏。

::: code-group

```html [template]
<wd-table :data="spanData" :span-method="handleSpan" :height="400">
  <wd-table-column prop="name" label="姓名" align="center"></wd-table-column>
  <wd-table-column prop="grade" label="分数" align="center"></wd-table-column>
  <wd-table-column prop="school" label="求学之所"></wd-table-column>
  <wd-table-column prop="major" label="专业"></wd-table-column>
</wd-table>
```

```ts [script]
import type { SpanMethodParams } from '@/uni_modules/wot-ui/components/wd-table/types'
import { computed } from 'vue'

const spanData = computed(() => dataList.value.slice(0, 5))

function handleSpan({ rowIndex, columnIndex }: SpanMethodParams) {
  if (rowIndex === 0 && columnIndex === 0) {
    return { rowspan: 1, colspan: 2 }
  }
  if (rowIndex === 0 && columnIndex === 1) {
    return { rowspan: 0, colspan: 0 }
  }
  if (rowIndex === 2 && columnIndex === 0) {
    return { rowspan: 2, colspan: 1 }
  }
  if (rowIndex === 3 && columnIndex === 0) {
    return { rowspan: 0, colspan: 0 }
  }
}
```

:::

### 合并自定义列

`span-method` 可以与 `value` 插槽组合使用，对自定义渲染的列同样生效。

::: code-group

```html [template]
<wd-table :data="spanData" :span-method="handleCustomSpan" :height="400">
  <wd-table-column prop="name" label="姓名" fixed sortable align="center"></wd-table-column>
  <wd-table-column prop="grade" label="分数" align="center">
    <template #value="{ row }">
      <view>
        <text>{{ row.grade }}</text>
        <text>同比{{ row.compare }}</text>
      </view>
    </template>
  </wd-table-column>
  <wd-table-column prop="hobby" label="一言一笔之" :width="160"></wd-table-column>
  <wd-table-column prop="school" label="求学之所" :width="180"></wd-table-column>
  <wd-table-column prop="major" label="专业"></wd-table-column>
</wd-table>
```

```ts [script]
function handleCustomSpan({ rowIndex, columnIndex }: SpanMethodParams) {
  if (rowIndex === 0 && columnIndex === 0) {
    return { rowspan: 2, colspan: 1 }
  }
  if (rowIndex === 1 && columnIndex === 0) {
    return { rowspan: 0, colspan: 0 }
  }
  if (rowIndex === 3 && columnIndex === 2) {
    return { rowspan: 1, colspan: 2 }
  }
  if (rowIndex === 3 && columnIndex === 3) {
    return { rowspan: 0, colspan: 0 }
  }
}
```

:::

### 固定列合并

固定列场景下同样支持单元格合并，`span-method` 与 `fixed` 可同时使用。

::: code-group

```html [template]
<wd-table :data="spanData" :span-method="handleFixedSpan" :height="400">
  <wd-table-column prop="name" label="姓名" fixed align="center"></wd-table-column>
  <wd-table-column prop="grade" label="分数" align="center"></wd-table-column>
  <wd-table-column prop="hobby" label="一言一笔之" :width="160"></wd-table-column>
  <wd-table-column prop="school" label="求学之所" :width="180"></wd-table-column>
  <wd-table-column prop="major" label="专业"></wd-table-column>
  <wd-table-column prop="gender" label="性别"></wd-table-column>
</wd-table>
```

```ts [script]
function handleFixedSpan({ rowIndex, columnIndex }: SpanMethodParams) {
  if (rowIndex === 1 && columnIndex === 1) {
    return { rowspan: 2, colspan: 1 }
  }
  if (rowIndex === 2 && columnIndex === 1) {
    return { rowspan: 0, colspan: 0 }
  }
  if (rowIndex === 3 && columnIndex === 3) {
    return { rowspan: 1, colspan: 2 }
  }
  if (rowIndex === 3 && columnIndex === 4) {
    return { rowspan: 0, colspan: 0 }
  }
}
```

:::

### 固定表头合并

设置 `height` 后表头默认固定（`fixed-header` 默认为 `true`），此时仍可通过 `span-method` 合并表体单元格。

::: code-group

```html [template]
<wd-table :data="dataList" :span-method="handleHeaderSpan" :height="300">
  <wd-table-column prop="name" label="姓名" align="center"></wd-table-column>
  <wd-table-column prop="grade" label="分数" align="center"></wd-table-column>
  <wd-table-column prop="school" label="求学之所"></wd-table-column>
  <wd-table-column prop="major" label="专业"></wd-table-column>
</wd-table>
```

```ts [script]
function handleHeaderSpan({ rowIndex, columnIndex }: SpanMethodParams) {
  if (rowIndex === 0 && columnIndex === 2) {
    return { rowspan: 2, colspan: 1 }
  }
  if (rowIndex === 1 && columnIndex === 2) {
    return { rowspan: 0, colspan: 0 }
  }
  if (rowIndex === 4 && columnIndex === 3) {
    return { rowspan: 2, colspan: 1 }
  }
  if (rowIndex === 5 && columnIndex === 3) {
    return { rowspan: 0, colspan: 0 }
  }
}
```

:::

### 虚拟滚动

大数据量场景可开启 `virtual`，通过 `row-height` 指定固定行高（必填），`buffer` 控制可视区域上下额外预渲染行数。

::: code-group

```html [template]
<wd-table :data="virtualData" :height="400" virtual :row-height="50">
  <wd-table-column prop="index" label="序号" width="80" align="center"></wd-table-column>
  <wd-table-column prop="name" label="姓名" width="120" align="center"></wd-table-column>
  <wd-table-column prop="score" label="分数" width="100" align="center"></wd-table-column>
  <wd-table-column prop="remark" label="备注" width="200"></wd-table-column>
</wd-table>
```

```ts [script]
const virtualData = Array.from({ length: 10000 }, (_, index) => ({
  index: index + 1,
  name: `蜀兵${index + 1}号`,
  score: Math.floor(Math.random() * 100),
  remark: `这是蜀兵${index + 1}号的备注信息`
}))
```

:::

微信小程序中，uni-app 会复用作用域插槽实例。如果 `value` 插槽包含有内部状态的组件，可通过带稳定业务 `key` 的单项 `v-for` 隔离每行组件，避免滚动后状态带到另一行。以下示例使用 `wd-input-number` 编辑数量，将编辑值保存在行数据的 `quantity` 中；`row.id` 需要是数据中稳定且唯一的标识。

::: code-group

```html [template]
<wd-table :data="editableVirtualData" :height="320" virtual :row-height="64">
  <wd-table-column prop="quantity" label="数量" width="100%" align="center">
    <template #value="{ row }">
      <view v-for="item in [row]" :key="item.id">
        <wd-input-number v-model="item.quantity" :min="0" :max="99" />
      </view>
    </template>
  </wd-table-column>
</wd-table>
```

```ts [script]
import { ref } from 'vue'

const editableVirtualData = ref(Array.from({ length: 200 }, (_, index) => ({ id: index + 1, quantity: index % 10 })))
```

:::

虚拟滚动中的单元格可能被卸载或复用。需要保留的输入值、选中状态等业务数据应存放在行数据或外部状态中，不应只依赖子组件的内部状态。

`root-portal` 只改变浮层的渲染位置，不会阻止所属单元格被卸载。如果需要在该行滚出虚拟渲染范围后仍保持浮层打开，请将浮层组件放在表格外部，并在外部保存当前编辑行与显隐状态。

虚拟表格可通过 CSS 变量 `--wot-table-scroll-clip-inset` 调整滚动视口上下的裁剪内缩量。该变量只控制内缩距离，设置为 `0` 仍会裁剪视口外的内容，并不关闭裁剪，也不能替代浮层组件的 `root-portal`。

## 组件状态

### 无边框

设置 `border` 为 `false` 可隐藏单元格边框。

```html
<wd-table :data="dataList" :height="400" :border="false">
  <wd-table-column prop="name" label="姓名" align="center" width="50%"></wd-table-column>
  <wd-table-column prop="grade" label="分数" align="center" width="50%"></wd-table-column>
</wd-table>
```

### 无斑马纹

设置 `stripe` 为 `false` 可关闭奇偶行区分背景。

```html
<wd-table :data="dataList" :height="400" :stripe="false">
  <wd-table-column prop="name" label="姓名" align="center" width="50%"></wd-table-column>
  <wd-table-column prop="grade" label="分数" align="center" width="50%"></wd-table-column>
</wd-table>
```

### 不显示表头

设置 `show-header` 为 `false` 可隐藏表头区域。

```html
<wd-table :data="dataList" :height="400" :show-header="false">
  <wd-table-column prop="name" label="姓名" align="center" width="50%"></wd-table-column>
  <wd-table-column prop="grade" label="分数" align="center" width="50%"></wd-table-column>
</wd-table>
```

### 空数据状态

当 `data` 为空数组时，组件默认在表头下方居中展示国际化文案（中文默认为“暂无数据”）。可通过 `empty-text` 自定义文案，通过 `empty` 插槽自定义空状态内容，或设置 `:show-empty="false"` 关闭默认空态（兼容旧版空白行为）。

::: tip 区分空数据与加载中（loading）
`wd-table` 本身不内置异步加载状态。在请求数据期间若 `data` 仍为空数组，建议通过 `:show-empty="!loading"` 暂时隐藏空态，或在 `#empty` 插槽中根据外部 `loading` 状态切换渲染加载提示与空数据提示，避免加载完成前短暂闪烁“暂无数据”。
:::

```html
<!-- 默认空态，外部 loading 时隐藏 -->
<wd-table :data="emptyData" :show-empty="!loading">
  <wd-table-column prop="name" label="姓名" align="center" width="50%"></wd-table-column>
  <wd-table-column prop="grade" label="分数" align="center" width="50%"></wd-table-column>
</wd-table>

<!-- 自定义空态文案或插槽 -->
<wd-table :data="emptyData" empty-text="没有符合条件的记录">
  <wd-table-column prop="name" label="姓名" align="center" width="50%"></wd-table-column>
  <wd-table-column prop="grade" label="分数" align="center" width="50%"></wd-table-column>
  <template #empty>
    <text>当前列表为空，请稍后重试</text>
  </template>
</wd-table>
```

## 特殊样式

### 不固定表头结合分页器

将 `fixed-header` 设为 `false` 后，表头随表体一起滚动，可将表格与分页器组合展示。

::: code-group

```html [template]
<wd-table :data="paginationData" :fixed-header="false">
  <wd-table-column prop="name" label="姓名" fixed align="center"></wd-table-column>
  <wd-table-column prop="grade" label="分数" fixed align="center"></wd-table-column>
  <wd-table-column prop="hobby" label="一言一笔之" :width="160"></wd-table-column>
  <wd-table-column prop="school" label="求学之所" :width="180"></wd-table-column>
  <wd-table-column prop="major" label="专业"></wd-table-column>
  <wd-table-column prop="gender" label="性别"></wd-table-column>
</wd-table>
<wd-pagination v-model="page" :total="total"></wd-pagination>
```

```ts [script]
import { computed, ref } from 'vue'

const page = ref(1)
const pageSize = ref(10)
const total = ref(dataList.value.length)

const paginationData = computed(() => {
  return dataList.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value)
})
```

:::

## Table Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| data | 表格数据源（必填） | <code>Record&lt;string, any&gt;[]</code> | - |
| border | 是否显示边框 | `boolean` | `true` |
| stripe | 是否显示斑马纹 | `boolean` | `true` |
| height | 表格最大高度，设置后可纵向滚动；开启虚拟滚动时必须传入数值类型 | <code>string &#124; number</code> | - |
| show-header | 是否显示表头 | `boolean` | `true` |
| ellipsis | 单元格文本是否超出两行后省略 | `boolean` | `false` |
| index | 是否显示索引列，传入对象时可自定义索引列配置（`prop` 除外） | <code>boolean &#124; Omit&lt;Partial&lt;TableColumnProps&gt;, 'prop'&gt;</code> | `false` |
| fixed-header | 是否固定表头（使用 CSS sticky 定位） | `boolean` | `true` |
| span-method | 合并单元格方法，回调参数为 `SpanMethodParams`，返回 `{ rowspan, colspan }` 或 `void`（等同 `{ rowspan: 1, colspan: 1 }`） | `SpanMethod` | - |
| virtual | 是否开启虚拟滚动，大数据量时只渲染可视区域行 | `boolean` | `false` |
| row-height | 虚拟滚动固定行高，开启 `virtual` 时必须传入 | `number` | `44` |
| buffer | 虚拟滚动可视区域上下各额外预渲染行数；支持 `0`，小数向下取整，负数按 `0` 处理，非有限值使用默认值 | `number` | `5` |
| empty-text | 数据为空时的提示文案，未传入时使用国际化默认文案（中文为“暂无数据”） | `string` | `''` |
| show-empty | 数据为空时是否展示默认空状态；设为 `false` 可关闭（如保留旧空白行为或外部 `loading` 期间避免闪烁） | `boolean` | `true` |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Table Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| sort-method | 点击可排序列表头后触发 | `column: TableColumn` |
| row-click | 点击表格行时触发 | `{ rowIndex: number }` |

## Table Slots

| 名称 | 说明 |
| --- | --- |
| default | 表格列内容，通常放置一个或多个 `wd-table-column` |
| empty | 数据为空且 `show-empty` 为 `true` 时自定义空状态内容 |

## TableColumn Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| prop | 列对应的数据字段名（必填） | `string` | - |
| label | 列标题（必填） | `string` | - |
| width | 列宽度 | <code>string &#124; number</code> | `100` |
| sortable | 是否开启排序 | `boolean` | `false` |
| fixed | 是否固定当前列，`true` 或 `left` 固定在左侧，`right` 固定在右侧 | `TableColumnFixed` | `false` |
| align | 内容对齐方式，可选值为 `left`、`center`、`right` | `AlignType` | `left` |

## TableColumn Slots

| 名称 | 说明 |
| --- | --- |
| value | 自定义单元格内容，插槽参数为 `{ row: Record<string, any>, index: number }` |

## 类型定义

```ts
import type { SpanMethodParams, SpanMethodResult, SpanMethod } from '@/uni_modules/wot-ui/components/wd-table/types'
import type { TableColumn, TableColumnFixed, AlignType } from '@/uni_modules/wot-ui/components/wd-table-column/types'

/** span-method 回调参数 */
interface SpanMethodParams {
  /** 当前行的数据对象 */
  row: Record<string, any>
  /** 当前列的配置 */
  column: { prop: string; label: string }
  /** 当前行索引，从 0 开始 */
  rowIndex: number
  /** 当前列索引，从 0 开始 */
  columnIndex: number
}

/** span-method 返回值 */
interface SpanMethodResult {
  /** 合并行数，0 表示该单元格被隐藏，大于 1 表示向下合并 N 行 */
  rowspan: number
  /** 合并列数，0 表示该单元格被隐藏，大于 1 表示向右合并 N 列 */
  colspan: number
}

type SpanMethod = (params: SpanMethodParams) => SpanMethodResult | void
```
