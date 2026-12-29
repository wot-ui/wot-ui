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
<wd-tabs v-model="active" swipeable :map-num="3">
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

```ts
const names = [-1, 0, 1, 3, 2]
const active = ref(-1)
```

### 标题徽标

在 `wd-tab` 上用 `badge-props` 配置标题旁的徽标。数字使用 `value`，超过 `max` 时显示上限加号，`isDot` 显示圆点。在示例中点击“增加待处理数”可以观察标题旁的数量更新。

```vue
<template>
  <wd-tabs v-model="active" line-theme="text">
    <wd-tab title="待处理" :badge-props="{ value: count, right: -8 }"><text>待处理 {{ count }} 条</text></wd-tab>
    <wd-tab title="全部消息" :badge-props="{ value: 100, max: 99 }"><text>共 100 条消息</text></wd-tab>
    <wd-tab title="新通知" :badge-props="{ isDot: true }"><text>有新通知</text></wd-tab>
  </wd-tabs>
  <wd-button text="增加待处理数" @click="count++" />
</template>

<script setup lang="ts">
import { ref } from 'vue'

const active = ref(0)
const count = ref(10)
</script>
```

## 组件状态

### 吸顶导航与订单地图

`sticky` 让导航在 Tabs 内容范围内吸顶。本例的导航贴在页面内容区顶部。页面顶部有固定栏时，可用 `offset-top` 留出空间，单位为 px。继续滚过“订单列表结束”，导航会随 Tabs 一起离开视口。

默认从第 11 项起显示地图入口，可用 `map-num` 调整阈值，设为 `0` 可关闭入口。吸顶后打开“订单分类”，选择“已归档”可跳到最后一个面板并收起地图。点击禁用的“已关闭”会派发 `disabled`，地图保持打开。点击遮罩可收起地图。

```vue
<template>
  <wd-tabs v-model="active" sticky :map-num="10" map-title="订单分类">
    <wd-tab v-for="title in titles" :key="title" :title="title" :disabled="title === '已关闭'">
      <view v-for="n in 20" :key="n" class="order-row"><text>{{ title }} · 订单 {{ 1000 + n }}</text></view>
    </wd-tab>
  </wd-tabs>
  <text>订单列表结束</text>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const active = ref(0)
const titles = ['全部订单', '待确认', '待付款', '待出库', '运输中', '已签收', '待开票', '已开票', '退款中', '已关闭', '已归档']
</script>

<style>
.order-row { padding: 16px; }
</style>
```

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

通过点击或外部 `v-model` 切换选中项时，导航会平滑滚动，让选中标题尽量居中，首末项受滚动边界限制。在 Demo 中点击“切到末项”，可以同时检查第 9 项的标题、指示线和面板。手动把标签栏滑回开头，再点击“定位当前项”，可通过 `scrollIntoView()` 找回选中标题并保留当前面板。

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

调用 `setActive(value, init?, setScroll?)` 时，`init=true` 会让指示线立即就位，导航仍平滑滚动。`setScroll=false` 保留本次切换前的导航滚动位置和指示线位置。例如在首项点击“选中末项并保留滚动位置”，面板先切到第 9 项，再点“定位当前项”即可对齐标题和指示线。

```ts
await scrollTabs.value?.setActive(titles.length - 1, false, false)
await scrollTabs.value?.scrollIntoView()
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

### 标题和指示线颜色

用 `color` 设置激活标题颜色，用 `inactive-color` 设置非激活标题颜色。用 `line-color` 单独设置当前 Tabs 的激活指示线颜色。不传或设为 `''` 时，指示线跟随当前主题，包括 `wd-config-provider` 中配置的 `tabsNavLineBg`。

```html
<wd-tabs
  v-model="active"
  color="#ee0a24"
  inactive-color="#646566"
  line-color="#9333ea"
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

### 滑动切换长短表单

`swipeable` 支持在内容区横向滑动至少 50px 切到相邻项。纵向滚动、滑到列表边界或相邻项被禁用时保留当前面板。手势切换会更新绑定值并触发 `change`，不会派发标题的 `click` 事件。

`animated` 开启面板过渡，`duration` 设置时长（毫秒）。在“滑动切换长短表单”中分别填写收件人和配送备注，连续点击“打开短表单”和“打开长表单”，可检查内容高度和输入值。长表单的包裹列表可单独纵向滚动。

```vue
<template>
  <wd-button text="打开短表单" @click="active = 0" />
  <wd-button text="打开长表单" @click="active = 1" />
  <wd-tabs v-model="active" animated swipeable :duration="400">
    <wd-tab title="短表单"><input placeholder="填写收件人" /></wd-tab>
    <wd-tab title="长表单">
      <input placeholder="填写配送备注" />
      <scroll-view direction="vertical" style="height:168px">
        <view v-for="n in 8" :key="n" style="padding:16px"><text>包裹 {{ n }} · 待配送</text></view>
      </scroll-view>
    </wd-tab>
    <wd-tab title="锁定表单" disabled />
  </wd-tabs>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const active = ref(0)
</script>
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
| slidable ^(2.5.1) | 导航布局。可选值为 `auto`、`always` | `TabsSlidable` | `'auto'` |
| slidable-num ^(2.5.1) | 自动模式下，标签数超过此值时开启滚动布局 | `number` | `6` |
| show-scrollbar ^(2.5.1) | 滚动时显示导航栏的横向滚动条 | `boolean` | `false` |
| map-num ^(2.5.1) | 标签数超过此值时显示导航地图入口。设为 `0` 关闭 | `number` | `10` |
| map-title ^(2.5.1) | 导航地图标题，省略时使用当前语言的“全部” | `string` | - |
| sticky ^(2.5.1) | 在 Tabs 内容范围内固定导航栏 | `boolean` | `false` |
| offset-top ^(2.5.1) | 吸顶偏移，单位 px | `number` | `0` |
| swipeable ^(2.5.1) | 允许在内容区横滑到相邻项 | `boolean` | `false` |
| animated ^(2.5.1) | 启用面板切换动画 | `boolean` | `false` |
| duration ^(2.5.1) | 面板切换动画时长，单位 ms | `number` | `300` |
| color | 激活标题颜色 | `string` | 主题值 |
| inactive-color | 非激活标题颜色 | `string` | 主题值 |
| line-color ^($LOWEST_VERSION$) | 激活指示线颜色，留空时跟随主题 | `string` | `''` |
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
| setActive | 按最新顺序选择可用项。`init` 默认 `false`，`setScroll` 默认 `true` | `(value?: number \| string, init?: boolean, setScroll?: boolean)` | `Promise<void>` |
| scrollIntoView ^(2.5.1) | 将当前选中的标题滚回可视区域，尽量居中 | - | `Promise<void>` |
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
| badge-props ^(2.5.1) | 标题徽标配置，传给 `wd-badge` | `Partial<BadgeProps>` | - |
| lazy | 首次选中后才创建内容，此后保留实例 | `boolean` | `true` |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Tab Slots

| name | 说明 |
| --- | --- |
| default | 页签内容 |

## 平台说明

动态增删和重排标签时，建议为每个 `wd-tab` 设置唯一的 `name`。App 按元素树排序，Web 按 VNode 树排序，微信和支付宝小程序按注册顺序排列。在这两个小程序中，仅移动已有的 key 会保留原顺序，重新挂载的项追加到末尾。标识重复或无法确认完整顺序时，X 会派发 `error` 并暂停切换。

### 从经典版迁移

经典版的吸顶宽度和地图配色、字号、间距等主题配置可以传给 `wd-config-provider` 的 `theme-vars`。例如，`:theme-vars="{ tabsNavStickyWidth: '100%', tabsMapArrowColor: '#3764b8', tabsMapNavBtnRadius: '8px' }"` 会分别调整吸顶宽度、地图箭头颜色和分类按钮圆角。

`setActive`、`scrollIntoView`、`updateLineStyle` 在 X 中返回 Promise。布局恢复后，可用 X 的 `refresh()` 重新查询子项顺序。经典版遇到重复标识时输出警告，迁移到 X 时应确保显式名称与其他项的默认索引也互不冲突。

[返回 X 版安装指南](/x/guide/quick-use)
