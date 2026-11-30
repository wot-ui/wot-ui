---
demoUrl: /x/demo/index.html#/pages/picker/index
---

# Picker 选择器

Picker 组合了弹出层和 PickerView，不包含外层触发元素。通常配合 Cell 或表单控件打开。

## 基础用法

使用 `v-model` 保存选中值，使用 `v-model:visible` 控制弹层显示。

```html
<wd-cell
  title="配送方式"
  :value="displayValue"
  placeholder="请选择"
  is-link
  @click="visible = true"
/>
<wd-picker
  v-model="value"
  v-model:visible="visible"
  :columns="columns"
  @confirm="handleConfirm"
/>
```

```ts
const visible = ref(false)
const value = ref<string[]>([])
const columns = ['标准配送', '次日达', '商家自送']
const displayValue = ref('')

function handleConfirm({ selectedItems }: { selectedItems: Array<{ label?: string }> }) {
  displayValue.value = selectedItems.map((item) => item.label).join(', ')
}
```

## 多列

`columns` 传入二维数组，`v-model` 按列顺序保存每一列的值。

```html
<wd-picker
  v-model="value"
  v-model:visible="visible"
  :columns="columns"
  @confirm="handleConfirm"
/>
```

```ts
const columns = [
  [
    { label: '北京', value: '110000' },
    { label: '广东', value: '440000' }
  ],
  [
    { label: '标准配送', value: 'standard' },
    { label: '冷链配送', value: 'cold' }
  ]
]
```

## 多级联动

设置 `cascade`，并把 `columns` 传入带 `children` 的树形数据。

```html
<wd-picker
  v-model="value"
  v-model:visible="visible"
  :columns="columns"
  cascade
  @confirm="handleCascadeConfirm"
/>
```

```ts
const value = ref(['110000', '110100', '110101'])
```

确认载荷中的 `selectedItems` 包含完整选中路径，可使用它格式化页面回显。

## 自定义弹窗标题

```html
<wd-picker
  v-model="value"
  v-model:visible="visible"
  :columns="columns"
  title="请选择配送方式"
/>
```

## 确定前校验

`before-confirm` 接收确认值的快照，返回 `boolean` 或 `Promise<boolean>`。返回 `false`、reject 或抛错时弹层保持打开。

```html
<wd-picker
  v-model="value"
  v-model:visible="visible"
  :columns="columns"
  :before-confirm="beforeConfirm"
/>
```

```ts
const beforeConfirm = async (value: Array<string | number>) => {
  return value[0] !== 'out'
}
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 当前选中值，按列保存 | `(string \| number)[]` | `[]` |
| visible / v-model:visible | 弹层显示状态 | `boolean` | `false` |
| columns | 一维、多列或级联树形选项 | `PickerColumns` | `[]` |
| cascade | 是否开启级联模式 | `boolean` | `false` |
| title | 弹层标题 | `string` | - |
| cancel-button-text | 取消按钮文案；为空时使用当前 locale 的 `picker.cancel` | `string` | 当前 locale（zh-CN 为“取消”） |
| confirm-button-text | 确认按钮文案；为空时使用当前 locale 的 `picker.done` | `string` | 当前 locale（zh-CN 为“完成”） |
| value-key | 选项值字段名 | `string` | `'value'` |
| label-key | 选项文本字段名 | `string` | `'label'` |
| children-key | 级联子节点字段名 | `string` | `'children'` |
| item-height | 每项高度，单位为 `px` | `number` | `44` |
| visible-item-count | 可见选项数量 | `number` | `6` |
| before-confirm | 确认前校验 | `PickerBeforeConfirm` | - |
| close-on-click-modal | 点击遮罩是否关闭 | `boolean` | `true` |
| z-index | 弹层层级 | `number` | `15` |
| safe-area-inset-bottom | 是否保留底部安全区 | `boolean` | `true` |
| immediate-change | 透传给底层 PickerView，影响其 change 触发时机；Picker 本身不派发 change | `boolean` | `false` |
| root-portal | 是否把弹层移动到页面宿主 | `boolean` | `false` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |
| custom-view-class | PickerView 外部样式类 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 确认后更新选中值 | `(string \| number)[]` |
| update:visible | 弹层显隐变化时触发 | `boolean` |
| confirm | 点击确认后触发 | `{ value, selectedItems }` |
| cancel | 点击取消或遮罩关闭时触发 | - |
| open | 弹层打开时触发 | - |

## Methods

| 方法名 | 说明 | 参数 |
| --- | --- | --- |
| open | 打开选择器并同步外部当前值 | - |
| close | 关闭选择器，等同于取消 | - |

## Slots

组件未提供插槽。

## 平台说明

`immediate-change` 会透传给底层 PickerView，只影响底层的选择触发时机，Picker 组件本身不派发 `change`，确认后仍以 `confirm` 和 `update:modelValue` 为准。各端实际触发时序以 uni-app x 原生 picker-view 的行为为准。

`root-portal` 需要页面接入 X 的页面级浮层宿主。未接入宿主时保持默认值 `false`，让弹层在当前页面节点渲染。
