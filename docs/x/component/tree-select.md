---
demoUrl: /x/demo/index.html#/pages/tree-select/index
---

# TreeSelect 树形选择器

用于移动端部门、组织、类目等两级分类结构的单选与多选，采用左栏主分类导航 + 右栏子选项列表的两栏独立 `<scroll-view direction="vertical">` 布局，可直接嵌入页面或 `wd-popup` 中使用，业务 API 与经典版保持一致。

## 一期选择规则与平台约定

- **两栏结构**：`options` 第一层节点渲染为左侧主分类，当前激活分类的 `children` 渲染为右侧可选项。
- **严格 Key 匹配**：节点标识按严格相等（`===`）比较，数字 `0` 与空字符串 `''` 均为有效 key，且 `0` 与 `'0'` 互不相等；`null` / `undefined` / `NaN` 视为无效 key。
- **受控与活动分类**：`v-model` 始终为受控选中值；`v-model:active-category` 传入时由外部值严格控制，不传（`undefined`）时由组件内部维护：优先保留用户手动切换且在当前数据中仍存在的分类；若不存在，再依次回退到首个已选项所属分类、首个未禁用分类，若全部分类均禁用则回退到第一个分类。
- **单选与跨分类多选**：单选模式重复点击当前已选项不取消选中；多选模式支持跨分类勾选与取消，设置 `max > 0` 时超出上限拦截新增并触发 `limit` 事件。
- **Vapor 与主题约束**：组件遵循 uni-app x Vapor 扁平 BEM 样式与显式 `<text>` 渲染约定，不输出嵌套 `var()`，动态消费全局主题语义 token（`filled-oppo`、`filled-bottom`、`primary-6`、`text-main`、`text-disabled`、`text-auxiliary`、`border-light`、`danger-main` 等），自动响应明暗模式与 `wd-config-provider` 主题覆写。
- **后续规划（本期暂不包含）**：父子级联联动选择、半选态、3 级以上深层路径、异步懒加载与内置搜索过滤。

## 组件类型

### 基础单选

通过 `v-model` 绑定当前选中的选项 key，`options` 传入两级分类数据。

```html
<wd-tree-select v-model="selected" :options="options" :height="240" @change="handleChange" />
```

```ts
import { ref } from 'vue'
import type { TreeSelectChangePayload, TreeSelectKey, TreeSelectOption } from '@/uni_modules/wot-ui-x'

const selected = ref<TreeSelectKey>('fe')

const options: TreeSelectOption[] = [
  {
    value: 'rd',
    label: '研发中心',
    children: [
      { value: 'fe', label: '前端架构组' },
      { value: 'be', label: '后端平台组' },
      { value: 'qa', label: '质量保障组' }
    ]
  },
  {
    value: 'design',
    label: '产品设计',
    children: [
      { value: 'pm', label: '核心产品组' },
      { value: 'ux', label: '交互设计组' }
    ]
  }
]

function handleChange(payload: TreeSelectChangePayload) {
  console.log(payload.value, payload.option, payload.category)
}
```

### 跨分类多选与数量上限

开启 `multiple` 后 `v-model` 绑定 key 数组，配合 `max` 限制最大可选数量，配合 `show-selected-count` 自动在左侧分类展示已选计数徽标。

```html
<wd-tree-select
  v-model="selectedList"
  :options="options"
  multiple
  :max="3"
  show-selected-count
  :height="240"
  @limit="handleLimit"
/>
```

```ts
import { ref } from 'vue'
import type { TreeSelectKey, TreeSelectLimitPayload } from '@/uni_modules/wot-ui-x'

const selectedList = ref<TreeSelectKey[]>(['fe', 'ux'])

function handleLimit(payload: TreeSelectLimitPayload) {
  console.log(`最多可选 ${payload.max} 项`)
}
```

### 自定义字段名

通过 `node-key`、`label-key`、`children-key`、`disabled-key` 映射业务字段。

```html
<wd-tree-select
  v-model="selectedId"
  :options="orgList"
  node-key="id"
  label-key="name"
  children-key="teams"
  disabled-key="locked"
/>
```

```ts
const selectedId = ref<string | number>(0)
const orgList = [
  {
    id: 0,
    name: '华东大区',
    teams: [
      { id: 0, name: '上海总部' },
      { id: 'hz', name: '杭州研发中心' },
      { id: 'nj', name: '南京交付中心', locked: true }
    ]
  }
]
```

## 组件状态

### 受控活动分类

通过 `v-model:active-category` 受控切换左侧当前激活分类。

```html
<wd-tree-select
  v-model="selected"
  v-model:active-category="activeCategory"
  :options="options"
/>
```

### 禁用与空态

支持整体 `disabled`、分类级 `disabled` 与选项级 `disabled`；当数据或当前分类 `children` 为空时展示空态文案，支持 `empty-text` 与 `#empty` 插槽自定义。

```html
<wd-tree-select
  v-model="selected"
  :options="stateOptions"
  empty-text="当前分类暂无可选项"
/>
```

## 特殊样式

### 自定义选项与分类插槽

通过 `#option` 插槽自定义右侧选项内容，通过 `#category` 插槽自定义左侧分类项内容。自定义插槽内的文本请显式使用 `<text>` 承载。

```html
<wd-tree-select v-model="selected" :options="slotOptions">
  <template #option="{ option, selected }">
    <view class="custom-option">
      <text>{{ option.label }}</text>
      <text v-if="selected">已选</text>
    </view>
  </template>
</wd-tree-select>
```

### 嵌入弹层与长列表滚动

直接嵌入 `wd-popup` 中即可作为底部弹层树形选择器使用，切换分类时右侧滚动区自动复位到顶部。

```html
<wd-popup v-model="visible" position="bottom" safe-area-inset-bottom>
  <wd-tree-select v-model="selectedList" :options="options" multiple :height="320" />
</wd-popup>
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 选中项 key（单选为单值，多选为数组；`0` 与 `''` 均为有效 key） | `string \| number \| (string \| number)[] \| undefined` | - |
| options | 两级分类数据源 | `TreeSelectOption[]` | `[]` |
| active-category / v-model:active-category | 当前激活的左侧分类 key；不传时由组件内部维护 | `string \| number \| undefined` | - |
| multiple | 是否开启多选模式（支持跨分类多选） | `boolean` | `false` |
| max | 多选模式下最大可选数量，`0` 表示不限制 | `number` | `0` |
| disabled | 是否禁用整个选择器 | `boolean` | `false` |
| node-key | 节点唯一标识字段名 | `string` | `'value'` |
| label-key | 节点展示文案字段名 | `string` | `'label'` |
| children-key | 子节点数组字段名 | `string` | `'children'` |
| disabled-key | 节点禁用状态字段名 | `string` | `'disabled'` |
| height | 组件高度，数字默认按 `px` 处理 | `number \| string` | `300` |
| nav-width | 左侧分类栏宽度，数字默认按 `px` 处理 | `number \| string` | `114` |
| selected-icon | 选中态右侧图标名称（`wd-icon` 图标名） | `string` | `'check'` |
| empty-text | 空态提示文案，为空时读取国际化文案 | `string` | `''` |
| show-selected-count | 多选模式下是否在左侧分类自动展示已选数量徽标（节点未显式配置 `badge`/`dot` 时生效） | `boolean` | `false` |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

### TreeSelectOption 数据结构

| 键名 | 说明 | 类型 |
| --- | --- | --- |
| value | 节点唯一标识（可通过 `node-key` 自定义） | `string \| number` |
| label | 节点展示文案（可通过 `label-key` 自定义） | `string` |
| children | 子选项列表（仅一级分类使用，可通过 `children-key` 自定义） | `TreeSelectOption[]` |
| disabled | 是否禁用该节点（可通过 `disabled-key` 自定义） | `boolean` |
| badge | 左侧分类徽标内容（可选） | `string \| number` |
| dot | 左侧分类是否显示红点（可选） | `boolean` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 选中值变化时触发 | `value: TreeSelectKey \| TreeSelectKey[]` |
| update:activeCategory | 激活分类变化时触发 | `value: TreeSelectKey` |
| change | 选中项发生变化时触发 | `{ value, option, category, selectedOptions }` |
| change-category | 激活分类切换时触发 | `{ value, category, index }` |
| click-category | 点击未禁用分类时触发 | `{ value, category, index }` |
| click-option | 点击未禁用选项时触发 | `{ value, option, category, index, selected }` |
| limit | 多选达到 `max` 上限后继续勾选时触发 | `{ max, value, option }` |

## Slots

| name | 说明 | 参数 |
| --- | --- | --- |
| category | 自定义左侧分类项内容 | `{ category, index, active, disabled, selectedCount }` |
| option | 自定义右侧选项内容 | `{ option, index, selected, disabled, category }` |
| empty | 自定义空态内容 | `{ type: 'root' \| 'options', category }` |

## Methods

| 方法名称 | 说明 | 参数 |
| --- | --- | --- |
| setActiveCategory | 切换当前激活分类 | `key: TreeSelectKey` |
| resetScroll | 将右侧选项列表滚动至顶部 | - |
| getSelectedOptions | 获取当前匹配到的已选选项对象数组 | - |
