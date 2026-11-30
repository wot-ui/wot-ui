---
demoUrl: /x/demo/index.html#/pages/picker-view/index
---

# PickerView 选择器视图

PickerView 只负责滚筒选择区域，不包含弹出层和顶部操作栏。需要完整弹窗时使用 Picker。

## 组件类型

### 基本用法

单列数据可以使用字符串数组或对象数组。`v-model` 始终使用数组保存每一列的选中值。

```html
<wd-picker-view v-model="value" :columns="columns" />
```

```ts
const value = ref<string[]>(['选项一'])
const columns = ['选项一', '选项二', '选项三']
```

对象选项支持以下字段：

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| value | 选项值 | `string \| number` | - |
| label | 选项文本 | `string \| number` | - |
| disabled | 是否禁用 | `boolean` | `false` |
| children | 级联子选项 | `PickerOption[]` | - |

## 组件状态

### 禁用选项

```html
<wd-picker-view v-model="value" :columns="columns" />
```

```ts
const columns = [
  { label: '选项一', value: '选项一' },
  { label: '选项二', value: '选项二', disabled: true },
  { label: '选项三', value: '选项三' }
]
```

## 组件变体

### 立即触发

设置 `immediate-change` 后，手指松开时触发 `change`；默认在滚动动画结束后触发。

```html
<wd-picker-view
  v-model="value"
  :columns="columns"
  immediate-change
  @change="handleChange"
/>
```

```ts
function handleChange(payload: PickerViewChangePayload) {
  console.log(payload.selectedValues)
}
```

### 多列

```html
<wd-picker-view v-model="value" :columns="columns" />
```

```ts
const value = ref(['中山大学', '软件工程'])
const columns = [
  ['中山大学', '华南理工大学'],
  ['软件工程', '通信工程', '法学']
]
```

### 多级联动

```html
<wd-picker-view v-model="value" :columns="columns" cascade />
```

```ts
const value = ref(['440000', '440100', '440104'])
```

级联模式下，组件根据当前值自动展开后续列。

## 特殊用法

### 自定义字段

```html
<wd-picker-view
  v-model="value"
  :columns="columns"
  value-key="id"
  label-key="text"
/>
```

```ts
const value = ref([1])
const columns = [
  { id: 1, text: '选项一' },
  { id: 2, text: '选项二' }
]
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 每列当前选中值 | `(string \| number)[]` | `[]` |
| columns | 原始值、对象、多列或级联树形数据 | `PickerColumns` | `[]` |
| item-height | 每项高度 | `number` | `44` |
| visible-item-count | 可见项数量 | `number` | `6` |
| value-key | 选项值字段名 | `string` | `'value'` |
| label-key | 选项文本字段名 | `string` | `'label'` |
| immediate-change | 是否手指松开即触发 change | `boolean` | `false` |
| cascade | 是否开启级联模式 | `boolean` | `false` |
| children-key | 级联子节点字段名 | `string` | `'children'` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 选中值变化时触发 | `(string \| number)[]` |
| change | 滚动选择变化时触发 | `PickerViewChangePayload` |
| pickstart | 开始滚动选择时触发 | - |
| pickend | 结束滚动选择时触发 | - |

### change 事件载荷

| 参数名 | 说明 | 类型 |
| --- | --- | --- |
| selectedValues | 所有列的选中值 | `(string \| number)[]` |
| selectedOptions | 所有列的选中项副本 | `PickerOption[]` |
| selectedLabels | 所有列选中项的文本 | `string[]` |
| selectedIndexes | 所有列的选中下标 | `number[]` |
| columnIndex | 首个发生变化列的下标，无变化时为 `-1` | `number` |

## Methods

| 方法名 | 说明 | 参数 |
| --- | --- | --- |
| getSelectedOptions | 获取所有列选中项 | - |
| getSelectedValues | 获取所有列选中值 | - |
| getColumnsData | 获取所有列数据副本 | - |
| getColumnData | 获取指定列数据 | `columnIndex: number` |
| getColumnIndex | 获取指定列选中下标 | `columnIndex: number` |
| getSelectedLabels | 获取所有列选中文本 | - |
| getSelectedIndex | 获取所有列选中下标 | - |
| resetColumns | 重置列数据并校正当前值 | `columns: PickerColumns` |

越界列索引会返回空数据或 `-1`。`resetColumns` 会保留仍然有效的选中值，否则回退到首个可用项。

## Slots

组件未提供插槽。

## 平台说明

`immediate-change` 在各端的生效时机跟随原生 picker-view。需要稳定的确认时序时，优先使用完整 Picker 的确认事件。

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式类 |
