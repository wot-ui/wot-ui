---
demoUrl: /x/demo/index.html#/pages/virtual-list/index
---

# VirtualList 虚拟列表

面向 `uni-app x`（含 Vapor 模式）的高性能固定高度虚拟列表组件。不同运行端采用各自最优的虚拟化策略，不为了同构牺牲原生性能。

> 第一期聚焦**固定高度（`item-height`）**通用虚拟列表能力；动态高度、倒序聊天、分页加载与吸顶分组规划在后续迭代中演进。

## 平台渲染策略与回收机制

| 平台 | 底层容器 | 回收与虚拟化机制 | `buffer` 与复用说明 |
| --- | --- | --- | --- |
| **App（Android / iOS / HarmonyOS Vapor）** | 原生 `<list-view>` + `<list-item>` | 原生视图回收复用（如 RecyclerView / UICollectionView / DOM2 Recycle），UI 线程直接回收，避免 JS 线程逐帧重算窗口导致的快速滑动白屏 | 支持稳定 `item-key` 与 `item-type` 分类复用池；槽内子组件可接入 uni-app x `onReuse` / `onRecycle` / `useRecycleState`；预加载缓冲由原生引擎管理，`buffer` 属性仅用于逻辑窗口估算 |
| **Web（H5 Vapor / VDOM）** | `<scroll-view direction="vertical">` | 固定高度可视区窗口计算 + 绝对定位 `translateY`，仅渲染可视区与上下 `buffer` 项 | 兼容 Web VDOM 与 Web Vapor（避免 Web VDOM `<list-view>` 全量渲染节点，也避免固定行高场景的逐项 `ResizeObserver` 开销） |
| **微信小程序（MP-WEIXIN）** | `<scroll-view direction="vertical">` | 固定高度可视区窗口计算 + 固定容量循环槽位缓冲区 | 兼容 WebView 与 Skyline 渲染器，避免微信端 `<list-view>` 在非 Skyline 下无法回收以及滚动平移时作用域插槽频繁改名 |

## 组件类型

### 基本用法

通过 `data` 传入外部数组，`item-height` 指定固定高度，`height` 指定滚动容器高度，`item-key` 指定稳定业务唯一键。

```html
<wd-virtual-list :data="list" :item-height="64" :height="360" :buffer="5" item-key="id">
  <template #default="{ item, index }">
    <view class="list-row">
      <text>#{{ index + 1 }} {{ item.title }}</text>
    </view>
  </template>
</wd-virtual-list>
```

```ts
const list = Array.from({ length: 10000 }, (_, index) => ({
  id: `item-${index + 1}`,
  title: `虚拟列表项 #${index + 1}`
}))
```

### 定位跳转与滚动事件

通过实例方法 `scrollTo`、`scrollToIndex`、`scrollToTop`、`scrollToBottom` 实现精确滚动定位，支持 `start`、`center`、`end`、`nearest` 对齐方式。

```html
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
    <view class="list-row">
      <text>#{{ index + 1 }} {{ item.title }}</text>
    </view>
  </template>
</wd-virtual-list>
```

```ts
import { ref } from 'vue'
import type {
  VirtualListExpose,
  VirtualListScrollPayload,
  VirtualListVisibleRange
} from '@/uni_modules/wot-ui-x/components/wd-virtual-list/types'

const listRef = ref<VirtualListExpose | null>(null)

function handleScroll(payload: VirtualListScrollPayload) {
  console.log('scrollTop:', payload.scrollTop)
}

function handleVisibleChange(range: VirtualListVisibleRange) {
  console.log('visible:', range.visibleStartIndex, range.visibleEndIndex)
}
```

### 动态增删重排与空状态

直接替换或更新 `data` 即可完成追加、头部插入、删除、重排与清空；列表缩短时自动夹紧 `scrollTop`，防止视口停留在新内容底部之外出现空白。

```html
<wd-virtual-list :data="mutableList" :item-height="56" :height="240" item-key="id">
  <template #default="{ item }">
    <view class="list-row">
      <text>{{ item.title }}</text>
    </view>
  </template>
  <template #empty>
    <view class="empty-box">
      <text>暂无数据</text>
    </view>
  </template>
</wd-virtual-list>
```

### 状态隔离、原生复用钩子与浮层注意事项

- **业务状态外置**：无论是 App 端原生 `<list-item>` 复用，还是 Web/小程序端窗口卸载，需要持久保留的选中态、计数器、表单值都应存放在外部 `data` 或状态存储中，并配合稳定 `item-key`。
- **App 端复用生命周期**：在 App Vapor 端，由于底层直接渲染原生 `<list-view>` + `<list-item>`，插槽内的子组件可直接使用 uni-app x 提供的 `onReuse` / `onRecycle` 清理临时资源（如定时器、媒体句柄）或使用 `useRecycleState` 按业务键保持短暂局部 UI 状态；多种布局结构时通过 `item-type` 区分复用池。
- **浮层组件（Popup / Picker）**：建议将 `wd-popup`、`wd-picker` 等浮层放在 `wd-virtual-list` 外部，由列表项触发打开并绑定当前选中数据，避免列表裁剪或列表项滚出视口回收导致浮层异常关闭。在 `wot-ui-x` 中，RootPortal 默认挂载至页面根布局（详见 [RootPortal 根节点传送](./root-portal.md)）。

## VirtualList Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| data | 外部列表数据源，组件不修改或深拷贝 | `any[]` | `[]` |
| item-height | 固定单项高度，支持数字（单位 `px`）及 `px` / `rpx` 字符串 | `number \| string` | `44` |
| item-key | 稳定业务键字段名或提取函数 `(item, index) => string \| number`；未设置时回退为索引 | `VirtualListItemKey` | - |
| height | 滚动容器高度，支持数字（单位 `px`）及合法尺寸值 | `number \| string` | `'100%'` |
| buffer | 可视区域上下各额外预渲染的缓冲项数（非 App 窗口计算生效；App 端由原生 `list-view` 管理预加载） | `number \| string` | `5` |
| upper-threshold | 距顶部多少像素时触发 `scrolltoupper` | `number` | `50` |
| lower-threshold | 距底部多少像素时触发 `scrolltolower` | `number` | `50` |
| scroll-with-animation | 编程式滚动默认是否开启过渡动画 | `boolean` | `false` |
| show-scrollbar | 是否显示滚动条 | `boolean` | `true` |
| bounces | 是否开启边缘回弹效果 | `boolean` | `true` |
| item-type | App 端原生 `<list-item>` 分类复用池标识，支持常量或 `(item, index) => number \| string` | `VirtualListItemType` | `0` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |
| custom-item-class | 列表项外层包裹节点外部样式类 | `string` | `''` |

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

## VirtualList Expose

| 方法名 | 说明 | 参数 | 返回值 |
| --- | --- | --- | --- |
| scrollTo | 滚动到指定像素偏移量（自动夹紧到合法范围） | `(offset: number, options?: VirtualListScrollOptions)` | `number` |
| scrollToIndex | 滚动到指定数据索引，支持 `start` / `center` / `end` / `nearest` 对齐 | `(index: number, options?: VirtualListScrollToIndexOptions)` | `number` |
| scrollToTop | 滚动到列表顶部 | `(options?: VirtualListScrollOptions)` | `number` |
| scrollToBottom | 滚动到列表底部 | `(options?: VirtualListScrollOptions)` | `number` |
| getScrollOffset | 获取当前纵向滚动偏移量（px） | - | `number` |
| getVisibleRange | 获取当前可视与渲染窗口快照 | - | `VirtualListVisibleRange` |
| resize | 重新测量容器高度并刷新虚拟窗口 | - | `Promise<number>` |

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
} from '@/uni_modules/wot-ui-x/components/wd-virtual-list/types'
```
