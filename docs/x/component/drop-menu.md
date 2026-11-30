---
demoUrl: /x/demo/index.html#/pages/drop-menu/index
---

# DropMenu 下拉菜单

DropMenu 由 `wd-drop-menu` 和 `wd-drop-menu-item` 组合使用，适合商品筛选、排序和自定义筛选面板。

## 组件类型

### 基础用法

每个菜单项通过自己的 `v-model` 保存选中值，选择后派发 `change`；再次选择当前值也会派发。菜单项之间默认互斥展开。

```html
<wd-drop-menu>
  <wd-drop-menu-item v-model="productValue" :options="productOptions" @change="handleChange" />
  <wd-drop-menu-item v-model="sortValue" :options="sortOptions" />
</wd-drop-menu>
```

```ts
const productOptions = [
  { label: '全部商品', value: 0 },
  { label: '新品', value: 1, tip: '最近 30 天上架' },
  { label: '优惠商品', value: 2 }
]
```

## 组件状态

### 禁用菜单

禁用后不能通过标题或选项切换。实例方法 `open()`、`close()` 和 `toggle()` 保持经典版行为，不会额外检查禁用状态。

```html
<wd-drop-menu-item v-model="value" :options="options" disabled />
```

## 组件变体

### 向上展开

`direction="up"` 让面板向上展开。组件会在每次打开前重新测量菜单边缘到视口的距离，并据此更新最大可用高度。数字、`px` 和百分比高度会被可用高度限制，`vh`、`rpx` 等单位会原样使用。

```html
<wd-drop-menu direction="up">
  <wd-drop-menu-item v-model="value" :options="options" />
</wd-drop-menu>
```

### 异步打开与关闭

`before-toggle` 在展开和收起前执行。返回 `false`、Promise 解析为 `false`、抛错或拒绝都会阻止本次切换。

```ts
const beforeToggle = ({ status }: { status: boolean }) =>
  new Promise<boolean>((resolve) => {
    dialog
      .confirm({
        title: status ? '打开菜单' : '关闭菜单',
        msg: '确认切换菜单状态吗？'
      })
      .then(() => resolve(true))
      .catch(() => resolve(false))
  })
```

```html
<wd-drop-menu-item v-model="value" :options="options" :before-toggle="beforeToggle" />
```

## 组件样式

### 自定义菜单图标

```html
<wd-drop-menu-item title="附近门店" icon="location" icon-size="14px" />
```

### 自定义数据字段

`value-key`、`label-key` 和 `tip-key` 可适配业务自己的选项字段名。

```html
<wd-drop-menu-item v-model="value" :options="options" value-key="id" label-key="name" tip-key="description" />
```

## 特殊样式

### 自定义菜单内容

`wd-drop-menu-item` 的默认插槽可承载滑块、单元格和确认按钮。可调用实例 `close()` 收起当前菜单。

```html
<wd-drop-menu direction="up">
  <wd-drop-menu-item ref="filterItem" title="筛选" @opened="handleOpened">
    <view class="filter-panel">
      <wd-slider ref="priceSlider" v-model="price" />
      <wd-cell title="配送方式" value="同城配送" />
      <wd-button block type="primary" text="确定" @click="filterItem?.close()" />
    </view>
  </wd-drop-menu-item>
</wd-drop-menu>
```

### 页面外移

`root-portal` 同时外移遮罩和菜单面板。按 [RootPortal](./root-portal) 配置页面根节点。

```html
<wd-drop-menu :z-index="30">
  <wd-drop-menu-item v-model="value" :options="options" root-portal popup-height="240px" />
</wd-drop-menu>
```

## DropMenu Attributes

| 参数                 | 说明                          | 类型            | 默认值 |
| -------------------- | ----------------------------- | --------------- | ------ |
| z-index              | 遮罩与面板使用的层级基准      | `number`        | `12`   |
| direction            | 展开方向，可选 `up`、`down`   | `DropDirection` | `down` |
| modal                | 是否显示遮罩                  | `boolean`       | `true` |
| close-on-click-modal | 点击遮罩是否关闭当前菜单      | `boolean`       | `true` |
| duration             | 展开收起动画时长，单位为 `ms` | `number`        | `200`  |
| custom-class         | 根节点外部样式类              | `string`        | `''`   |
| custom-style         | 根节点自定义样式              | `string`        | `''`   |

## DropMenuItem Attributes

| 参数               | 说明                                           | 类型                       | 默认值       |
| ------------------ | ---------------------------------------------- | -------------------------- | ------------ |
| v-model            | 当前选中项的 `value`；`0` 和空字符串均为有效值 | `string \| number`         | -            |
| options            | 选项数组                                       | `DropMenuItemOption[]`     | `[]`         |
| disabled           | 是否禁用标题和选项交互；实例方法不检查该值     | `boolean`                  | `false`      |
| icon-name          | 选中项图标名                                   | `string`                   | `check`      |
| title              | 菜单标题；非空时优先于匹配到的选项文本         | `string`                   | -            |
| icon               | 菜单标题后的图标名                             | `string`                   | `caret-down` |
| icon-size          | 菜单图标大小                                   | `string \| number`         | -            |
| before-toggle      | 打开或关闭前钩子                               | `DropMenuItemBeforeToggle` | -            |
| value-key          | 选项对象中的值字段                             | `string`                   | `value`      |
| label-key          | 选项对象中的文本字段                           | `string`                   | `label`      |
| tip-key            | 选项对象中的说明字段                           | `string`                   | `tip`        |
| custom-popup-class | 下拉面板外部样式类                             | `string`                   | `''`         |
| custom-popup-style | 下拉面板自定义样式                             | `string`                   | `''`         |
| popup-height       | 弹出层目标高度；数字、`px` 和百分比受当前方向可用高度限制，其他单位原样使用；未设置时按可用高度的 80% 计算 | `string`                   | `''`         |
| root-portal        | 是否将遮罩和面板外移到页面宿主                 | `boolean`                  | `false`      |
| custom-class       | 菜单项根节点外部样式类                         | `string`                   | `''`         |
| custom-style       | 菜单项根节点自定义样式                         | `string`                   | `''`         |

### DropMenuItemOption

默认识别以下字段，并允许业务附加其他字段。

| 字段  | 说明         | 类型               |
| ----- | ------------ | ------------------ |
| value | 选项值       | `string \| number` |
| label | 选项显示文本 | `string`           |
| tip   | 选项附加说明 | `string`           |

## Events

### DropMenu Events

`wd-drop-menu` 不声明公开组件事件。

### DropMenuItem Events

| 事件名称          | 说明               | 参数                      |
| ----------------- | ------------------ | ------------------------- |
| update:modelValue | 选择项后更新值     | `value: string \| number` |
| change            | 选择选项时触发；值与当前值相同也会触发 | `{ value, selectedItem }` |
| open              | 开始打开时触发     | -                         |
| opened            | 打开动画结束后触发 | -                         |
| close             | 开始关闭时触发     | -                         |
| closed            | 关闭动画结束后触发 | -                         |

## Methods

`wd-drop-menu` 不暴露实例方法。以下方法属于 `wd-drop-menu-item` 组件实例。

| 方法名     | 说明                 | 参数 | 返回值    |
| ---------- | -------------------- | ---- | --------- |
| getShowPop | 读取当前面板是否展开 | -    | `boolean` |
| open       | 请求打开菜单         | -    | `void`    |
| close      | 请求关闭菜单         | -    | `void`    |
| toggle     | 按当前状态请求切换   | -    | `void`    |

## Slots

### DropMenu Slots

| 名称    | 说明                     |
| ------- | ------------------------ |
| default | `wd-drop-menu-item` 列表 |

### DropMenuItem Slots

| 名称    | 说明                   |
| ------- | ---------------------- |
| default | 下拉面板中的自定义内容 |
