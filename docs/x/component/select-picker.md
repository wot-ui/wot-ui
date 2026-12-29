---
demoUrl: /x/demo/index.html#/pages/select-picker/index
---

# SelectPicker 单复选选择器

用于从一维选项列表中单选或多选，通常配合 Cell 或按钮打开弹层。

## 组件类型

### 多选

默认 `type="checkbox"`，`v-model` 使用数组。点击按钮会通过外部的 `visible` 打开选择器，确认后更新 `selected`。

在页面 `setup` 调用 `providePageScrollLock()`，并用 `locked` 控制页面 `scroll-view` 的方向。选择器打开时锁定背景滚动，关闭后恢复。

```vue
<template>
  <view style="display:flex;flex:1;flex-direction:column;">
    <scroll-view :direction="locked ? 'none' : 'vertical'" style="flex:1;height:0;">
      <wd-button text="选择商品分类" @click="visible = true" />
      <text>已选值 {{ selected.join(', ') }}</text>
    </scroll-view>
    <wd-select-picker v-model="selected" v-model:visible="visible" :columns="columns" />
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onHide, onShow, onUnload } from '@dcloudio/uni-app'
import { providePageScrollLock } from '@/uni_modules/wot-ui-x'

const { locked, setActive, dispose } = providePageScrollLock()
const selected = ref<string[]>(['101'])
const visible = ref(false)
const columns = [
  { value: '101', label: '男装' },
  { value: '102', label: '奢侈品' },
  { value: '103', label: '女装' }
]

onHide(() => setActive(false))
onShow(() => setActive(true))
onUnload(dispose)
</script>
```

### 单选

单选值为 `string`、`number` 或 `boolean`。下面是独立的页面示例，使用字符串作为选中值，确认后直接显示该值。

```vue
<template>
  <view style="display:flex;flex:1;flex-direction:column;">
    <scroll-view :direction="locked ? 'none' : 'vertical'" style="flex:1;height:0;">
      <wd-button text="选择一个商品分类" @click="visible = true" />
      <text>已选值 {{ selected }}</text>
    </scroll-view>
    <wd-select-picker type="radio" v-model="selected" v-model:visible="visible" :columns="columns" />
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onHide, onShow, onUnload } from '@dcloudio/uni-app'
import { providePageScrollLock } from '@/uni_modules/wot-ui-x'

const { locked, setActive, dispose } = providePageScrollLock()
const selected = ref('101')
const visible = ref(false)
const columns = [
  { value: '101', label: '男装' },
  { value: '102', label: '奢侈品' },
  { value: '103', label: '女装' }
]

onHide(() => setActive(false))
onShow(() => setActive(true))
onUnload(dispose)
</script>
```

### 未设置初始值

`modelValue` 可省略、显式传入 `undefined`，或绑定尚未赋值的 `ref`，默认值为 `undefined`。`0`、`false` 和空字符串仍是独立的合法选项值，不会在未赋值时自动选中。

```html
<wd-select-picker type="radio" v-model:visible="visible" :columns="columns" />
```

未选择就确认时，单选的 `before-confirm` 收到 `undefined`，确认事件包含 `value: undefined` 和 `selectedItems: { value: undefined, label: '' }`，字段名跟随 `value-key` 和 `label-key`。多选的空值归为 `[]`，拦截器收到 `[]`，确认事件的 `value` 和 `selectedItems` 均为 `[]`。取消不更新 `v-model` 或派发 `confirm`，重新打开从外部值恢复。

## 组件状态

### 禁用选项

```ts
const columns = [
  { value: '101', label: '男装', disabled: true },
  { value: '102', label: '奢侈品' }
]
```

### 加载

```html
<wd-select-picker loading v-model="selected" v-model:visible="visible" :columns="columns" />
```

加载中会禁止选择与确认。

## 组件样式

### 标题

```html
<wd-select-picker
  v-model="selected"
  v-model:visible="visible"
  title="选择商品分类"
  :columns="columns"
/>
```

`title` 为空时使用当前 locale 的 `selectPicker.title`（zh-CN 为“请选择”）。

### 本地搜索

`filterable` 同时支持单选和多选。

```html
<wd-select-picker filterable v-model="selected" v-model:visible="visible" :columns="columns" />
<wd-select-picker filterable type="radio" v-model="single" v-model:visible="visible" :columns="columns" />
```

## 特殊样式

### 选项变化

```html
<wd-select-picker
  v-model="selected"
  v-model:visible="visible"
  :columns="columns"
  @change="handleChange"
/>
```

`change` 在弹层内部草稿值变化时触发，只有确认后才更新 `v-model` 并关闭。

### 确定前校验

```ts
const beforeConfirm = (value: string | number | boolean | (string | number | boolean)[] | undefined) => {
  return value !== undefined && (!Array.isArray(value) || !value.includes('103'))
}
```

函数只接收当前值一个参数；未选择的单选为 `undefined`，空多选为 `[]`。示例拦截未选择的单选与包含 `'103'` 的多选。返回 `false`、Promise reject 或抛错时不会提交，弹层保持打开。

### 单选自动完成

```html
<wd-select-picker
  type="radio"
  :show-confirm="false"
  v-model="selected"
  v-model:visible="visible"
  :columns="columns"
/>
```

隐藏确认按钮后，单选结果会直接提交。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 可省略；多选为数组，单选为字符串、数字、布尔值或未选择时的 `undefined` | `SelectPickerValue` | `undefined` |
| visible / v-model:visible | 弹层显示状态 | `boolean` | `false` |
| title | 弹层标题；为空时使用当前 locale | `string` | 当前 locale（zh-CN 为“请选择”） |
| checked-color | 单选框或复选框选中颜色 | `string` | - |
| min | 多选最小数量 | `number` | `0` |
| max | 多选最大数量，`0` 表示不限 | `number` | `0` |
| loading | 是否显示加载状态 | `boolean` | `false` |
| loading-color | 加载图标颜色 | `string` | `'#4D80F0'` |
| close-on-click-modal | 点击遮罩是否关闭 | `boolean` | `true` |
| columns | 一维选项数组 | `SelectPickerOption[]` | `[]` |
| type | 选择类型，可选值为 `checkbox`、`radio` | `SelectPickerType` | `'checkbox'` |
| value-key | 选项值字段名 | `string` | `'value'` |
| label-key | 选项文本字段名 | `string` | `'label'` |
| confirm-button-text | 确认按钮文案；为空时使用当前 locale 的 `selectPicker.confirm` | `string` | 当前 locale（zh-CN 为“确认”） |
| before-confirm | 确认前校验，未选择的单选参数为 `undefined` | `SelectPickerBeforeConfirm` | - |
| z-index | 弹层层级 | `number` | `15` |
| safe-area-inset-bottom | 是否保留底部安全区 | `boolean` | `true` |
| filterable | 是否支持本地搜索 | `boolean` | `false` |
| filter-placeholder | 搜索框占位文案；为空时使用当前 locale 的 `selectPicker.filterPlaceholder` | `string` | 当前 locale（zh-CN 为“搜索”） |
| scroll-into-view | 打开后是否滚动到首个不可见选中项 | `boolean` | `true` |
| virtual | 是否启用固定行高窗口 | `boolean` | `false` |
| virtual-item-height | 每行含内边距的高度，单位 `px` | `number` | `48` |
| custom-content-class | 滚动内容区外部样式类 | `string` | `''` |
| show-confirm | 单选是否显示确认按钮 | `boolean` | `true` |
| root-portal | 是否把弹层移动到页面宿主 | `boolean` | `false` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## 选项数据结构

`columns` 接受一维选项数组。选项值字段由 `value-key` 指定，显示文本字段由 `label-key` 指定，`disabled: true` 的选项不可选择，其他业务字段会随 `selectedItems` 原样返回。

| 字段 | 说明 | 类型 |
| --- | --- | --- |
| value | 选项值，字段名可由 `value-key` 修改 | `string \| number \| boolean` |
| label | 选项显示文本，字段名可由 `label-key` 修改 | `string` |
| disabled | 是否禁用当前选项 | `boolean` |
| 其他字段 | 业务附加数据，确认时随选中项保留 | `any` |

## Events

当弹层通过外部 `visible` / `v-model:visible`（`false` → `true`）、初始 `visible="true"` 挂载完成或调用 `open()` 实际打开时，都会恰好派发一次 `open` 事件。父组件直接将 `visible` 置为 `false` 时，选择器仅静默同步显隐与草稿状态，不派发 `cancel` 或 `close`；`cancel` 与 `close` 在组件主动关闭或确认时派发。

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 确认后更新选中值 | `SelectPickerValue` |
| update:visible | 组件请求更新弹层显隐时触发 | `boolean` |
| change | 弹层内部选择变化时触发 | `{ value }` |
| confirm | 确认选择后触发；未选择的单选 `value` 为 `undefined`，多选为 `[]` | `{ value, selectedItems }` |
| cancel | 调用 `close()` 或通过遮罩等取消操作关闭时触发 | - |
| open | 弹层实际打开时触发（含外部 `visible` 置为 `true`、初始 `visible="true"` 挂载后及调用 `open()`） | - |
| close | 组件通过确认或取消关闭时触发 | - |

## Methods

| 方法名 | 说明 | 参数 |
| --- | --- | --- |
| open | 从外部当前值打开新的选择会话 | - |
| close | 取消草稿并关闭 | - |

## Slots

组件未提供插槽。

## 平台说明

`virtual` 适合固定行高、大数量的一维列表。多行或不定高内容请保持 `false`。启用 `root-portal` 时需要页面接入 X 页面级浮层宿主。

跨端在 `@open`、`@confirm`、`@cancel` 或 `@close` 回调中反向修改显隐时，微信小程序因 `v-model:visible` 编译为模板事件监听且合并批处理 `setData`，同 tick 反向赋值可能不会触发子组件 prop 变更；如需跨端一致地在回调中反向开关，建议改用 `nextTick` 后修改 `visible` 或直接调用组件 `ref.close()` / `ref.open()`。
