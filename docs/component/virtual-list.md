# VirtualList 虚拟列表

用于高性能渲染万级以上固定行高长列表，仅维护可视区域及缓冲区内的节点，避免大量列表项全量渲染导致白屏、卡顿或内存飙升。

> 第一期聚焦**固定高度（`item-height`）**通用虚拟列表能力；动态高度、倒序聊天、分页加载与吸顶分组规划在后续迭代中演进。

## 组件类型

### 基本用法

通过 `data` 传入外部数组，`item-height` 指定固定单项高度，`height` 指定滚动容器高度，并通过 `item-key` 指定稳定的业务唯一键。组件不修改或深拷贝传入的 `data`。

::: code-group

```html [template]
<wd-virtual-list :data="list" :item-height="64" :height="360" :buffer="5" item-key="id">
  <template #default="{ item, index }">
    <view class="list-row">
      <text>#{{ index + 1 }} {{ item.title }}</text>
    </view>
  </template>
</wd-virtual-list>
```

```ts [script]
const list = Array.from({ length: 10000 }, (_, index) => ({
  id: `item-${index + 1}`,
  title: `虚拟列表项 #${index + 1}`
}))
```

:::

### 定位跳转与滚动事件

通过组件实例方法 `scrollTo`、`scrollToIndex`、`scrollToTop`、`scrollToBottom` 可实现精确滚动定位，支持 `start`、`center`、`end`、`nearest` 四种对齐方式。

::: code-group

```html [template]
<view class="toolbar">
  <wd-button size="small" @click="listRef?.scrollToTop()">顶部</wd-button>
  <wd-button size="small" @click="listRef?.scrollToIndex(499)">第 500 项</wd-button>
  <wd-button size="small" @click="listRef?.scrollToIndex(4999, { align: 'center' })">第 5000 项居中</wd-button>
  <wd-button size="small" @click="listRef?.scrollToBottom()">底部</wd-button>
</view>
<wd-virtual-list
  ref="listRef"
  :data="list"
  :item-height="64"
  :height="320"
  item-key="id"
  @scroll="handleScroll"
  @visible-change="handleVisibleChange"
>
  <template #default="{ item, index }">
    <view class="list-row">#{{ index + 1 }} {{ item.title }}</view>
  </template>
</wd-virtual-list>
```

```ts [script]
import { ref } from 'vue'
import type {
  VirtualListExpose,
  VirtualListScrollPayload,
  VirtualListVisibleRange
} from '@/uni_modules/wot-ui/components/wd-virtual-list/types'

const listRef = ref<VirtualListExpose>()

function handleScroll(payload: VirtualListScrollPayload) {
  console.log('scrollTop:', payload.scrollTop)
}

function handleVisibleChange(range: VirtualListVisibleRange) {
  console.log('visible:', range.visibleStartIndex, range.visibleEndIndex)
}
```

:::

### 动态增删重排与空状态

直接更新 `data` 即可完成追加、头部插入、删除与重排。列表缩短导致当前滚动位置超出新的内容高度时，组件会自动夹紧 `scrollTop` 避免出现空白视口。数据为空时渲染 `#empty` 插槽。

```html
<wd-virtual-list :data="mutableList" :item-height="56" :height="240" item-key="id">
  <template #default="{ item }">
    <view class="list-row">{{ item.title }}</view>
  </template>
  <template #empty>
    <wd-empty description="暂无数据" />
  </template>
</wd-virtual-list>
```

### 稳定 Key、子组件状态与浮层注意事项

::: warning 微信小程序作用域插槽复用与状态隔离
在微信小程序端，uni-app 作用域插槽按 `v-for` 位置复用。组件内部在微信端使用固定容量循环缓冲区避免滚动平移时全部插槽改名；如果插槽内包含有内部状态的交互组件，建议：

1. 所有需要跨滚动保留的业务状态（如选中态、数量、输入值）保存在外部 `data` 或状态存储中，而不是依赖子组件私有状态。
2. 在插槽内对有状态子组件套一层带稳定业务 `key` 的单项 `v-for`（如 `<view v-for="row in [item]" :key="row.id">`）隔离实例。
:::

::: warning 列表插槽内使用浮层（Popup / Picker）
虚拟列表滚动容器及列表项位移变换（`transform: translateY(...)`）会形成裁剪边界与包含块，影响 `position: fixed` 浮层定位：

- **推荐方案**：将 `wd-popup`、`wd-picker`、`wd-action-sheet` 等浮层放在 `wd-virtual-list` **外部**，由列表项内的按钮记录当前选中项并控制外部浮层开关。即使该行滚出视口被回收，浮层也不会被意外卸载。
- 如必须在插槽内部放置支持根节点传送的组件，请显式开启 `root-portal`（详见 [RootPortal 根节点传送](./root-portal.md)），但需注意该行离开渲染窗口时其子树仍会被卸载。
:::

### 容器高度 Resize

`height` 支持数值（`px`）、`px`、`rpx` 及 `%`、`vh` 等相对高度。容器高度变化时，H5 端通过 `ResizeObserver` 自动更新，窗口尺寸变化时通过 `onResize` 自动更新；若外层由折叠面板、标签页切换等触发布局变化，可调用 `listRef.value?.resize()` 主动重新测量。

## VirtualList Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| data | 外部列表数据源，组件不修改或深拷贝 | `any[]` | `[]` |
| item-height | 固定单项高度，支持数字（单位 `px`）及 `px` / `rpx` 字符串 | <code>number &#124; string</code> | `44` |
| item-key | 稳定业务键字段名或提取函数 `(item, index) => string \| number`；未设置时回退为索引 | `VirtualListItemKey` | - |
| height | 滚动容器高度，支持数字（单位 `px`）及合法 CSS 高度值 | <code>number &#124; string</code> | `'100%'` |
| buffer | 可视区域上下各额外预渲染的缓冲项数（支持 `0`，小数向下取整，负数按 `0` 处理） | <code>number &#124; string</code> | `5` |
| upper-threshold | 距顶部多少像素时触发 `scrolltoupper` | `number` | `50` |
| lower-threshold | 距底部多少像素时触发 `scrolltolower` | `number` | `50` |
| scroll-with-animation | 编程式滚动默认是否开启过渡动画 | `boolean` | `false` |
| show-scrollbar | 是否显示滚动条 | `boolean` | `true` |
| bounces | 是否开启边缘回弹效果 | `boolean` | `true` |
| item-type | 列表项复用类型标识（供 `uni-app x` App 端原生分类复用对齐） | `VirtualListItemType` | `0` |
| custom-class | 根节点自定义样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |
| custom-item-class | 列表项外层包裹节点自定义样式类 | `string` | `''` |

## VirtualList Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| scroll | 列表滚动时触发 | `payload: VirtualListScrollPayload` |
| scrolltoupper | 滚动到顶部达到 `upper-threshold` 时触发 | `event: any` |
| scrolltolower | 滚动到底部达到 `lower-threshold` 时触发 | `event: any` |
| visible-change | 当前渲染窗口或可视索引范围变化时触发 | `payload: VirtualListVisibleRange` |
| item-click | 点击列表项时触发 | `payload: VirtualListItemClickPayload` |

## VirtualList Slots

| 名称 | 说明 | 参数 |
| --- | --- | --- |
| default | 列表项内容插槽 | `{ item: any, index: number, itemKey: string \| number }` |
| empty | `data` 为空数组时展示的空状态内容 | - |

## VirtualList Methods

通过 `ref` 获取组件实例后可调用以下方法：

| 方法名 | 说明 | 参数 | 返回值 |
| --- | --- | --- | --- |
| scrollTo | 滚动到指定像素偏移量（自动夹紧到合法范围） | `(offset: number, options?: VirtualListScrollOptions)` | `number` |
| scrollToIndex | 滚动到指定数据索引，支持 `start` / `center` / `end` / `nearest` 对齐 | `(index: number, options?: VirtualListScrollToIndexOptions)` | `number` |
| scrollToTop | 滚动到列表顶部 | `(options?: VirtualListScrollOptions)` | `number` |
| scrollToBottom | 滚动到列表底部 | `(options?: VirtualListScrollOptions)` | `number` |
| getScrollOffset | 获取当前纵向滚动偏移量（px） | - | `number` |
| getVisibleRange | 获取当前可视与渲染窗口快照 | - | `VirtualListVisibleRange` |
| resize | 重新测量容器高度并刷新虚拟窗口 | - | `Promise<number>` |

## 外部样式类与主题变量

组件提供以下 CSS 变量，可用于自定义样式（详见 [ConfigProvider 全局配置](./config-provider.md)）：

| 变量名 | 默认值 | 说明 |
| --- | --- | --- |
| `--wot-virtual-list-bg` | `transparent` | 列表容器背景色 |
| `--wot-virtual-list-empty-color` | `$text-secondary` | 空状态文字颜色 |
| `--wot-virtual-list-empty-font-size` | `$typography-body-size-main` | 空状态字号 |
| `--wot-virtual-list-empty-padding` | `$padding-extra-loose` | 空状态内边距 |

## 类型定义

```ts
import type {
  VirtualListProps,
  VirtualListExpose,
  VirtualListInstance,
  VirtualListKey,
  VirtualListItemKey,
  VirtualListItemType,
  VirtualListScrollAlign,
  VirtualListScrollOptions,
  VirtualListScrollToIndexOptions,
  VirtualListVisibleRange,
  VirtualListScrollPayload,
  VirtualListItemClickPayload
} from '@/uni_modules/wot-ui/components/wd-virtual-list/types'
```
