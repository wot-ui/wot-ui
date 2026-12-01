---
demoUrl: /x/demo/index.html#/pages/tabs/index
---

# Tabs 标签页

标签页组件，用于在不同内容区域之间切换。`wd-tabs` 管理当前项和指示线，`wd-tab` 承载标题与内容。

## 组件类型

### 基本用法

`v-model` 可以使用数字索引，也可以使用子项显式设置的名称。

```html
<wd-tabs v-model="active" @change="handleChange">
  <wd-tab v-for="item in 4" :key="item" :title="`标签${item}`">
    <view class="content">内容{{ active + 1 }}</view>
  </wd-tab>
</wd-tabs>
```

```ts
const active = ref(0)
```

### name 匹配

名称按严格相等匹配，数字 `1` 和字符串 `'1'` 是不同的标识。没有设置 `name` 的子项使用其在导航栏中的索引。

```html
<wd-tabs v-model="active">
  <wd-tab
    v-for="name in tabs"
    :key="name"
    :name="name"
    :title="name"
  >
    <view class="content">内容{{ active }}</view>
  </wd-tab>
</wd-tabs>
```

```ts
const tabs = ['this', 'is', 'a', 'individual', 'example']
const active = ref('a')
```

### 数字名称

数字名称支持负数、`0` 和不连续数值。绑定一个不存在的名称或非法数字索引时，组件会回退到第 1 个子项并回写规范化后的值；如果第 1 个子项已禁用，则保持当前活动项且不回写。

```html
<wd-tabs v-model="active">
  <wd-tab
    v-for="name in names"
    :key="name"
    :name="name"
    :title="`标签${name}`"
    :disabled="name === 0"
  >
    <view class="content">内容{{ name }}</view>
  </wd-tab>
</wd-tabs>
```

## 组件状态

### 禁用

设置 `disabled` 阻止用户选中该标签。点击禁用项时派发 `disabled`。

```html
<wd-tabs v-model="active">
  <wd-tab v-for="item in 4" :key="item" :title="`标签${item}`" :disabled="item === 2">
    <view class="content">内容{{ item }}</view>
  </wd-tab>
</wd-tabs>
```

### 懒加载

`lazy` 默认开启。内容首次被选中后才创建，之后保留实例。

```html
<wd-tabs v-model="active">
  <wd-tab title="首次加载" lazy>
    <view class="content">进入后保留内容</view>
  </wd-tab>
  <wd-tab title="标签">
    <view class="content">其他内容</view>
  </wd-tab>
</wd-tabs>
```

## 布局能力

### 标签栏横向滚动

默认使用 `slidable="auto"`。不超过 6 项时标签平分宽度，从第 7 项起按标题宽度从左排列，超出可视区域即可横滑。用 `slidable-num` 调整数量阈值。即使只有几项，也可以设置 `slidable="always"` 使用后一种布局。滚动条默认隐藏，设置 `show-scrollbar` 可显示。

通过点击或外部 `v-model` 切换选中项时，导航会让选中标题尽量居中，首末项受滚动边界限制。在 Demo 中点击“切到末项”，可以同时检查第 9 项的标题、指示线和面板。手动把标签栏滑回开头，再点击“定位当前项”，可通过 `scrollIntoView()` 找回选中标题并保留当前面板。

```vue
<template>
  <wd-tabs ref="scrollTabs" v-model="active">
    <wd-tab v-for="title in titles" :key="title" :title="title">
      <text>{{ title }}</text>
    </wd-tab>
  </wd-tabs>
  <wd-button text="切到末项" @click="active = titles.length - 1" />
  <wd-button text="定位当前项" @click="locateActiveTab" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { TabsExpose } from '@/uni_modules/wot-ui-x'

const titles = [
  '订单概览与待办事项', '收货地址与联系方式', '商品明细与优惠信息',
  '付款记录与发票信息', '仓库拣货与打包进度', '物流跟踪与预计送达',
  '签收凭证与验货记录', '售后申请与处理进度', '订单评价与服务反馈'
]
const active = ref(0)
const scrollTabs = ref<TabsExpose | null>(null)

function locateActiveTab() {
  void scrollTabs.value?.scrollIntoView()
}
</script>
```

## 组件样式

### 指示线样式

`line-theme` 支持 `normal`、`text`、`underline`、`dot`。`line-width` 和 `line-height` 支持数字或带单位字符串；数字与无单位字符串按 `px` 处理。

```html
<wd-tabs v-model="active" line-theme="text" line-width="40" line-height="4">
  <wd-tab title="标签一">内容一</wd-tab>
  <wd-tab title="标签二">内容二</wd-tab>
</wd-tabs>
```

### 标题颜色

通过 `color` 设置激活标题颜色，通过 `inactive-color` 设置非激活标题颜色。

```html
<wd-tabs
  v-model="active"
  color="#ee0a24"
  inactive-color="#646566"
>
  <wd-tab title="标签一">内容一</wd-tab>
  <wd-tab title="标签二">内容二</wd-tab>
</wd-tabs>
```

## 特殊样式

### 点击事件

点击其他可用标签时，组件切换内容，依次派发 `change`、`update:modelValue` 和 `click`。重复点击当前项只派发 `click`，点击禁用项只派发 `disabled`。

```html
<wd-tabs
  v-model="active"
  @change="handleChange"
  @click="handleClick"
  @disabled="handleDisabled"
>
  <wd-tab title="标签一">内容一</wd-tab>
  <wd-tab title="标签二" disabled>内容二</wd-tab>
</wd-tabs>
```

### 在弹窗中使用

弹层完成进入动画后，可以调用 `updateLineStyle(false)` 在没有动画的情况下重新测量指示线。

```html
<wd-popup v-model="show" position="bottom" @after-enter="handlePopupShow">
  <wd-tabs ref="tabsRef" v-model="active">
    <wd-tab title="标签一">内容一</wd-tab>
    <wd-tab title="标签二">内容二</wd-tab>
  </wd-tabs>
</wd-popup>
```

```ts
const tabsRef = ref<TabsExpose | null>(null)

function handlePopupShow() {
  void tabsRef.value?.updateLineStyle(false)
}
```

## Tabs Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 当前标签名称；没有匹配名称时，数字按索引解析 | `number \| string` | `0` |
| slidable | 导航布局。可选值为 `auto`、`always` | `TabsSlidable` | `'auto'` |
| slidable-num | 自动模式下，标签数超过此值时开启滚动布局 | `number` | `6` |
| show-scrollbar | 滚动时显示导航栏的横向滚动条 | `boolean` | `false` |
| color | 激活标题颜色 | `string` | 主题值 |
| inactive-color | 非激活标题颜色 | `string` | 主题值 |
| line-theme | 指示线形态，可选 `normal`、`text`、`underline`、`dot` | `TabsLineTheme` | `'normal'` |
| line-width | 指示线宽度，数字和无单位字符串按 `px` 处理 | `number \| string` | 形态默认值 |
| line-height | 指示线高度，数字和无单位字符串按 `px` 处理 | `number \| string` | 形态默认值 |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Tabs Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| change | 激活项变化时触发 | `{ index, name }` |
| update:modelValue | 激活项变化时触发 | `name: number \| string` |
| click | 点击可用标签时触发 | `{ index, name }` |
| disabled | 点击禁用标签时触发 | `{ index, name }` |
| error | 无法建立成员顺序时触发 | `TabsOrderError` |

## Tabs Methods

| 方法名 | 说明 | 参数 | 返回值 |
| --- | --- | --- | --- |
| setActive | 按最新顺序设置激活值；目标项禁用时不切换 | `(value?: number \| string)` | `Promise<void>` |
| scrollIntoView | 将当前选中的标题滚回可视区域，尽量居中 | - | `Promise<void>` |
| updateLineStyle | 重新测量指示线 | `(animation?: boolean)` | `Promise<void>` |
| refresh | 重新查询成员顺序，用于布局恢复后的显式重查 | - | `Promise<TabsOrderSnapshot>` |

## Tabs Slots

| name | 说明 |
| --- | --- |
| default | `wd-tab` 列表 |

## Tab Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| name | 标签唯一名称；未设置时使用导航栏中的索引 | `number \| string` | - |
| title | 标签标题 | `string` | `''` |
| disabled | 是否禁止用户选中 | `boolean` | `false` |
| lazy | 首次选中后才创建内容，此后保留实例 | `boolean` | `true` |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Tab Slots

| name | 说明 |
| --- | --- |
| default | 页签内容 |

## 平台说明

动态增删和重排标签时，建议为每个 `wd-tab` 设置唯一的 `name`。App 按元素树排序，Web 按 VNode 树排序，微信和支付宝小程序按注册顺序排列。在这两个小程序中，仅移动已有的 key 会保留原顺序，重新挂载的项追加到末尾。标识重复或无法确认完整顺序时，X 会派发 `error` 并暂停切换。

### 与经典版的差异

| 经典版能力 | X 版行为 |
| --- | --- |
| 导航地图（`map-num`、`map-title`）和吸顶（`sticky`、`offset-top`） | 尚未迁移 |
| 内容区左右滑动切换（`swipeable`）和面板过渡（`animated`、`duration`） | 尚未迁移。横滑标签栏只移动标题 |
| 标签标题徽标（`wd-tab` 的 `badge-props`） | 尚未迁移 |
| 实例方法 | X 的 `setActive(value?)` 只接收选中值。它与 `scrollIntoView()`、`updateLineStyle(animation?)` 均返回 Promise，另提供 `refresh()` 重查顺序 |

[返回 X 版安装指南](/x/guide/quick-use)
