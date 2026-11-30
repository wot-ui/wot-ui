---
demoUrl: /x/demo/index.html#/pages/search/index
---

# Search 搜索框

搜索框支持输入、确认搜索、取消、清空、禁用、三种视觉变体和多位置插槽。

## 组件类型

### 基本用法

```vue
<wd-search
  v-model="value"
  @change="handleChange"
  @search="handleSearch"
  @clear="handleClear"
  @cancel="handleCancel"
/>
```

### 输入框类型

输入类型与 `wd-input` 一致，确认按钮固定使用搜索语义。

```vue
<wd-search v-model="value" type="number" placeholder="请输入手机号" />
```

## 组件状态

### 自动聚焦

```vue
<wd-search v-model="value" focus />
```

### 清空后自动聚焦

```vue
<wd-search v-model="value" focus-when-clear />
```

### 禁用并隐藏取消按钮

禁用态不显示清空入口。只有禁用状态点击搜索块时才触发 `click`，可用于跳转到独立搜索页。

```vue
<wd-search disabled hide-cancel @click="openSearchPage" />
```

## 组件变体

### 样式变体

`variant` 可取 `plain`、`filled`、`light`。

```vue
<wd-search v-model="value" variant="filled" />
```

## 组件样式

### 输入框提示文案靠左

```vue
<wd-search v-model="value" placeholder-left placeholder="请输入搜索内容" />
```

### 设置最大长度

```vue
<wd-search v-model="value" :maxlength="4" />
```

### 自定义文案

```vue
<wd-search placeholder="请输入订单号" cancel-txt="筛选" />
```

## 特殊样式

### 自定义左侧插槽

```vue
<wd-search v-model="value">
  <template #prefix>
    <view>全部</view>
  </template>
</wd-search>
```

### 自定义输入框右侧图标

```vue
<wd-search v-model="value">
  <template #input-suffix>
    <wd-icon name="scan" />
  </template>
</wd-search>
```

### 自定义右侧插槽

```vue
<wd-search v-model="value">
  <template #suffix>
    <view>筛选</view>
  </template>
</wd-search>
```

`hide-cancel` 为 `true` 时，`suffix` 插槽同样隐藏。

### 多种插槽组合

`prefix`、`input-suffix` 和 `suffix` 可以同时使用。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| v-model | 搜索内容 | `string` | `''` |
| type | 输入类型，可选 `text`、`number`、`digit`、`idcard`、`safe-password`、`nickname`、`tel` | `SearchInputType` | `text` |
| custom-input-class | 原生输入框样式类 | `string` | `''` |
| placeholder | 占位文本，未提供或为空时使用当前 locale 的 `search.search` | `string` | 当前 locale（zh-CN 为 `搜索`） |
| cancel-txt | 右侧文案，未提供或为空时使用当前 locale 的 `search.cancel` | `string` | 当前 locale（zh-CN 为 `取消`） |
| variant | 视觉变体，可选 `plain`、`filled`、`light` | `SearchVariant` | `plain` |
| hide-cancel | 是否隐藏右侧文案及 `suffix` 插槽 | `boolean` | `false` |
| disabled | 是否禁用 | `boolean` | `false` |
| maxlength | 最大输入长度，`-1` 表示不限制 | `number` | `-1` |
| placeholder-left | 占位文案是否靠左显示 | `boolean` | `false` |
| focus | 是否自动聚焦 | `boolean` | `false` |
| focus-when-clear | 清空后是否重新聚焦 | `boolean` | `false` |
| placeholder-style | 原生占位文本样式，可同时作用于居中占位层 | `string` | - |
| placeholder-class | 占位文本样式类；同时作用于原生占位和居中的 cover 文案 | `string` | `''` |
| custom-class | 根节点样式类 | `string` | `''` |
| custom-style | 根节点样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 搜索内容变化 | `string` |
| change | 输入或清空后值变化 | `{ value }` |
| search | 点击搜索确认按钮 | `{ value }` |
| focus | 输入框获得焦点 | `{ value }` |
| blur | 输入框失去焦点 | `{ value }` |
| clear | 点击清空按钮 | - |
| cancel | 点击内置右侧取消区域 | `{ value }` |
| click | 禁用状态点击搜索块 | - |

## Slots

| 名称 | 说明 |
| --- | --- |
| prefix | 输入框左侧内容 |
| input-suffix | 输入框内部右侧内容 |
| suffix | 输入框右侧内容，隐藏取消按钮时一并隐藏 |

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式 |
| custom-input-class | 原生输入框样式 |
| placeholder-class | 占位文本样式 |
