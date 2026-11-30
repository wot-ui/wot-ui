---
demoUrl: /x/demo/index.html#/pages/cascader/index
---

# Cascader 级联选择器

用于树形数据的分级选择，支持静态数据、异步加载、任意级选择和自定义字段。

## 组件类型

### 基本用法

```html
<wd-cell
  title="收货地区"
  :value="displayValue"
  is-link
  @click="visible = true"
/>
<wd-cascader
  v-model="value"
  v-model:visible="visible"
  :options="options"
  @confirm="handleConfirm"
/>
```

静态模式下，`v-model` 绑定叶子节点的值。

### 初始选项

传入与叶子节点一致的初始值后，组件会展开对应路径。

```ts
const value = ref('130102')
```

### 自定义字段

```html
<wd-cascader
  v-model="value"
  v-model:visible="visible"
  :options="options"
  value-key="id"
  text-key="name"
  children-key="items"
/>
```

## 组件状态

### 禁用与提示

选项对象支持 `disabled` 和 `tip`。禁用项不可选择，提示文案显示在当前层级。

```ts
const options = [
  {
    text: '河北省',
    value: '130000',
    disabled: true,
    tip: '该地区暂时停发'
  }
]
```

### 确定前校验

```html
<wd-cascader
  v-model="value"
  v-model:visible="visible"
  :options="options"
  :before-confirm="beforeConfirm"
/>
```

```ts
const beforeConfirm = (value: string | number) => String(value).startsWith('130') === false
```

返回 `false`、Promise reject 或抛错时弹层保持打开。

## 组件样式

### 展示格式化

确认事件包含完整选中路径，可使用 `selectedOptions` 生成页面回显。

```ts
function handleConfirm({ selectedOptions }: CascaderConfirmPayload) {
  displayValue.value = selectedOptions.map((item) => item.text).join('/')
}
```

### 自定义标题

```html
<wd-cascader
  v-model="value"
  v-model:visible="visible"
  title="选择收货地区"
  :options="options"
/>
```

## 特殊样式

### 异步加载

提供 `lazy-load` 后进入异步模式。`option` 为 `null` 时加载根节点，`resolve([])` 表示当前节点为叶子节点。

```ts
const lazyLoad: CascaderLazyLoad = (option, _tabIndex, resolve) => {
  fetchChildren(option ? String(option.value) : null).then(resolve)
}
```

异步模式允许 `v-model` 传入完整路径数组，用于逐级加载并回显：

```ts
const value = ref(['130000', '130100', '130102'])
```

### 任意级可选

设置 `check-strictly` 后，父节点可通过右上角确认按钮提交，再次点击已选项会取消选择。叶子节点仍会自动确认。

```html
<wd-cascader
  v-model="value"
  v-model:visible="visible"
  :options="options"
  check-strictly
  confirm-text="使用该分类"
/>
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 静态模式为叶子值，异步模式可为路径数组 | `string \| number \| (string \| number)[]` | - |
| visible / v-model:visible | 弹层显示状态 | `boolean` | `false` |
| options | 树形选项数据 | `CascaderOption[]` | `[]` |
| title | 弹层标题 | `string` | - |
| before-confirm | 确认前校验 | `CascaderBeforeConfirm` | - |
| check-strictly | 是否允许任意级选择 | `boolean` | `false` |
| confirm-text | 严格模式确认按钮文案 | `string` | `''` |
| value-key | 选项值字段名 | `string` | `'value'` |
| text-key | 选项文本字段名 | `string` | `'text'` |
| children-key | 子节点字段名 | `string` | `'children'` |
| tip-key | 提示文案字段名 | `string` | `'tip'` |
| is-leaf-key | 叶子节点标识字段名 | `string` | `'isLeaf'` |
| lazy-load | 异步加载子节点回调 | `CascaderLazyLoad` | - |
| close-on-click-modal | 点击遮罩是否关闭 | `boolean` | `true` |
| z-index | 弹层层级 | `number` | `15` |
| safe-area-inset-bottom | 是否保留底部安全区 | `boolean` | `true` |
| line-width | 层级底部条宽度 | `number \| string` | - |
| line-height | 层级底部条高度 | `number \| string` | - |
| line-theme | 底部条样式，可选值为 `normal`、`text`、`underline`、`dot` | `TabsLineTheme` | `'normal'` |
| virtual | 是否启用固定行高窗口 | `boolean` | `false` |
| virtual-item-height | 每行含内边距的高度，单位 `px` | `number` | `48` |
| root-portal | 是否把弹层移动到页面宿主 | `boolean` | `false` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 确认后更新选中值 | `string \| number \| (string \| number)[]` |
| update:visible | 弹层显隐变化时触发 | `boolean` |
| confirm | 确认选择后触发 | `{ value, selectedOptions }` |
| close | 弹层关闭时触发 | - |

## Methods

| 方法名 | 说明 | 参数 |
| --- | --- | --- |
| open | 打开级联弹层 | - |
| close | 关闭级联弹层 | - |

## CascaderOption 数据结构

| 字段 | 说明 | 类型 |
| --- | --- | --- |
| value | 选项值 | `string \| number` |
| text | 选项文本 | `string` |
| children | 子选项 | `CascaderOption[]` |
| disabled | 是否禁用 | `boolean` |
| tip | 提示文案 | `string` |
| isLeaf | 是否为叶子节点 | `boolean` |

选项对象允许携带额外业务字段，并可通过 `value-key`、`text-key` 等属性映射。

## Slots

组件未提供插槽。

## 平台说明

`virtual` 适合固定行高、大数量的长列表。多行或不定高内容请保持 `false`。启用 `root-portal` 时需要页面接入 X 页面级浮层宿主。
