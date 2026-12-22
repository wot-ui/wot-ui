# TreeSelect 树形选择器

用于移动端部门、组织、类目等两级分类结构的单选与多选，采用左栏主分类导航 + 右栏子选项列表的两栏独立滚动布局，可直接嵌入页面、筛选面板或弹层（如 `wd-popup`）中使用。

## 一期选择规则与边界

- **两栏结构**：`options` 第一层节点渲染为左侧主分类，当前激活分类的 `children` 渲染为右侧可选项。
- **严格 Key 匹配**：节点标识按严格相等（`===`）比较，数字 `0` 与空字符串 `''` 均为有效 key，且 `0` 与 `'0'` 互不相等；`null` / `undefined` / `NaN` 视为无效 key。
- **受控与活动分类**：`v-model` 始终为受控选中值；`v-model:active-category` 传入时由外部值严格控制，不传（`undefined`）时由组件内部维护：优先保留用户手动切换且在当前数据中仍存在的分类；若不存在，再依次回退到首个已选项所属分类、首个未禁用分类，若全部分类均禁用则回退到第一个分类。
- **单选与跨分类多选**：单选模式（省略 `multiple` 或 `:multiple="false"`）选中单个选项 key，重复点击当前已选项不取消选中；多选模式（`multiple` 或 `:multiple="true"`）支持跨分类勾选与取消，设置 `max > 0` 时超出上限会拦截新增并触发 `limit` 事件。
- **重复 Key 与禁用传递**：若数据中存在重复 `node-key`，索引查找遵循首次出现优先（first-wins）原则，渲染列表使用唯一内部 key 避免冲突；组件级或分类级 `disabled` 会同步阻止该分类内子选项交互。
- **后续规划（本期暂不包含）**：父子级联联动选择、半选（indeterminate）态、3 级以上深层路径、异步懒加载与内置搜索过滤将在后续迭代按明确语义推进。

## 组件类型

### 基础单选

通过 `v-model` 绑定当前选中的选项 key，`options` 传入两级分类数据。

```html
<wd-tree-select v-model="selected" :options="options" :height="240" @change="handleChange" />
```

```ts
import { ref } from 'vue'
import type { TreeSelectChangePayload, TreeSelectKey, TreeSelectOption } from '@/uni_modules/wot-ui'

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

开启 `multiple` 后 `v-model` 绑定 key 数组，支持跨左侧分类勾选；配合 `max` 限制最大可选数量，配合 `show-selected-count` 在左侧分类自动展示已选计数徽标。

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
import type { TreeSelectKey, TreeSelectLimitPayload } from '@/uni_modules/wot-ui'

const selectedList = ref<TreeSelectKey[]>(['fe', 'ux'])

function handleLimit(payload: TreeSelectLimitPayload) {
  console.log(`最多可选 ${payload.max} 项`)
}
```

### 自定义字段名

通过 `node-key`、`label-key`、`children-key`、`disabled-key` 适配后端返回字段。数字 `0` 和空字符串 `''` 均可作为合法 key 使用。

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

通过 `v-model:active-category` 受控管理左侧当前激活分类的 key。

```html
<wd-tree-select
  v-model="selected"
  v-model:active-category="activeCategory"
  :options="options"
/>
```

```ts
const activeCategory = ref('design')
const selected = ref('ux')
```

### 禁用与空态

支持整体 `disabled`、分类级 `disabled` 和选项级 `disabled`；当 `options` 为空或当前分类 `children` 为空时自动展示空态文案，可通过 `empty-text` 或 `#empty` 插槽自定义。

```html
<wd-tree-select
  v-model="selected"
  :options="stateOptions"
  empty-text="当前分类暂无可选项"
/>
```

## 特殊样式

### 自定义选项与分类插槽

通过 `#option` 插槽自定义右侧选项内容，通过 `#category` 插槽自定义左侧分类项内容。

```html
<wd-tree-select v-model="selected" :options="slotOptions">
  <template #option="{ option, selected, disabled }">
    <view class="custom-option">
      <text>{{ option.label }}</text>
      <text v-if="selected">已选</text>
    </view>
  </template>
</wd-tree-select>
```

### 嵌入弹层与长列表滚动

组件不内置弹层壳，可直接嵌入 `wd-popup` 中使用；通过 `height` 和 `nav-width` 限定容器尺寸，左右两栏各自使用独立的 `scroll-view` 滚动，切换分类时右侧自动回到顶部。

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

## CSS 变量

可通过 `wd-config-provider` 的 `theme-vars` 或页面 CSS 变量覆写以下令牌：

| 变量名 | 默认值 | 说明 |
| --- | --- | --- |
| `--wot-tree-select-bg` | `$filled-oppo` | 组件与右侧面板背景色 |
| `--wot-tree-select-nav-bg` | `$filled-bottom` | 左侧分类栏背景色 |
| `--wot-tree-select-nav-item-color` | `$text-main` | 左侧分类项文字颜色 |
| `--wot-tree-select-nav-item-active-bg` | `$filled-oppo` | 左侧分类项激活背景色 |
| `--wot-tree-select-nav-item-active-color` | `$primary-6` | 左侧分类项激活文字颜色 |
| `--wot-tree-select-nav-item-disabled-color` | `$text-disabled` | 左侧分类项禁用文字颜色 |
| `--wot-tree-select-nav-indicator-color` | `$primary-6` | 左侧分类激活指示条颜色 |
| `--wot-tree-select-item-color` | `$text-main` | 右侧选项文字颜色 |
| `--wot-tree-select-item-active-color` | `$primary-6` | 右侧选项选中文字与图标颜色 |
| `--wot-tree-select-item-disabled-color` | `$text-disabled` | 右侧选项禁用文字颜色 |
| `--wot-tree-select-item-border-color` | `$border-light` | 右侧选项分割线颜色 |
| `--wot-tree-select-font-size` | `$typography-body-size-main` | 基础字号 |
| `--wot-tree-select-line-height` | `$typography-body-line-height-size-main` | 基础行高 |
| `--wot-tree-select-empty-color` | `$text-auxiliary` | 空态文字颜色 |
| `--wot-tree-select-badge-bg` | `$danger-main` | 左侧分类徽标背景色 |
| `--wot-tree-select-badge-color` | `$text-white` | 左侧分类徽标文字颜色 |
