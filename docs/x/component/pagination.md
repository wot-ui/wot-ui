---
demoUrl: /x/demo/index.html#/pages/pagination/index
---

# Pagination 分页

当数据量过多时，使用分页分解数据。组件是受控组件，通过 `v-model` 更新当前页，并在翻页操作时派发 `change`。

## 组件类型

### 基本用法

通过 `v-model` 绑定当前页码，通过 `total` 和 `page-size` 计算总页数。`total` 为有限正数时优先使用 `total / page-size` 的结果。

```html
<wd-pagination v-model="page" :total="190" @change="handleChange" />
```

```ts
const page = ref(1)

function handleChange({ value }: { value: number }) {
  console.log(value)
}
```

也可以直接通过 `total-page` 指定总页数。

```html
<wd-pagination v-model="page" :total-page="8" />
```

## 组件变体

### 按钮风格

`button-variant` 透传给内部 `wd-button`，支持 `base`、`plain`、`dashed`、`soft`、`subtle`、`text`。

```html
<wd-pagination v-model="page" :total="190" button-variant="plain" />
<wd-pagination v-model="page" :total="190" button-variant="dashed" />
<wd-pagination v-model="page" :total="190" button-variant="base" />
```

### 图标翻页

设置 `show-icon` 后，上一页和下一页使用图标，不展示文字。

```html
<wd-pagination v-model="page" :total="19" show-icon />
```

### 文字提示

设置 `show-message` 后，默认提示展示当前页与每页条数；`total` 为真时同时展示数据总数。

```html
<wd-pagination
  v-model="page"
  :total="160"
  :page-size="20"
  show-icon
  show-message
/>
```

## 内容形态

### 自定义插槽

`prev`、`size`、`next` 和 `message` 插槽始终提供 `modelValue`、`totalPageNum`、`total`、`pageSize` 四个参数。`message` 仅在 `show-message` 为 `true` 时渲染。

自定义翻页按钮直接更新父级的 `page`，因此不会触发 Pagination 的 `change` 或 `update:modelValue`。如果翻页需要请求数据，在自定义按钮的处理函数中发起请求，或监听父级页码。

```html
<wd-pagination v-model="page" :total="190" show-message>
  <template #prev="{ modelValue }">
    <wd-button
      :disabled="modelValue <= 1"
      size="small"
      type="danger"
      text="上一页"
      @click="page -= 1"
    />
  </template>
  <template #next="{ modelValue, totalPageNum }">
    <wd-button
      :disabled="modelValue >= totalPageNum"
      size="small"
      type="danger"
      text="下一页"
      @click="page += 1"
    />
  </template>
  <template #size="{ modelValue, totalPageNum }">
    <view class="custom-size">
      <text>{{ modelValue }}</text>
      <text>/</text>
      <text>{{ totalPageNum }}</text>
    </view>
  </template>
  <template #message="{ total }">
    <view>当前第{{ page }}页，共{{ total }}条数据</view>
  </template>
</wd-pagination>
```

## 组件状态

### 只有一页时隐藏

`total-page` 或计算结果恰好为 `1` 时，`hide-if-one-page` 会隐藏整个组件。总页数为 `0` 时不隐藏。

```html
<wd-pagination
  v-model="page"
  :total-page="1"
  hide-if-one-page
/>
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| v-model | 当前页码 | `number` | 必填 |
| total-page | 总页数，小数向下取整；有限正数 `total` 会覆盖该值，其他非法值按 `0` 处理 | `number` | `1` |
| total | 总数据条数；只有有限正数参与总页数计算 | `number` | `0` |
| page-size | 每页条数；非有限值或小于等于 `0` 时计算为 0 页 | `number` | `10` |
| prev-text | 上一页按钮文字；空字符串回退内置文案 | `string` | - |
| next-text | 下一页按钮文字；空字符串回退内置文案 | `string` | - |
| show-icon | 是否使用图标代替翻页文字 | `boolean` | `false` |
| show-message | 是否展示文字提示；默认提示在 `total` 为真时显示总条数 | `boolean` | `false` |
| button-variant | 翻页按钮风格 | `ButtonVariant` | `'text'` |
| hide-if-one-page | 总页数恰好为 1 时是否隐藏 | `boolean` | `false` |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| change | 点击内置按钮且目标页码有效时触发，先于 `update:modelValue` | `{ value: number }` |
| update:modelValue | 点击内置按钮且目标页码有效时触发 | `value: number` |

## Slots

| name | 说明 | 参数 |
| --- | --- | --- |
| prev | 自定义上一页按钮 | `PaginationSlotScope` |
| size | 自定义中间页码区域 | `PaginationSlotScope` |
| next | 自定义下一页按钮 | `PaginationSlotScope` |
| message | 自定义底部提示；仅在 `show-message` 时渲染 | `PaginationSlotScope` |

## 平台说明

组件不会在内部改写当前页。监听 `change` 或使用 `v-model` 更新父级页码，否则显示会保持在外部传入的值。

## 外部样式类

| 类名 | 说明 |
| --- | --- |
| custom-class | 根节点样式类 |

[返回 X 版安装指南](/x/guide/quick-use)
