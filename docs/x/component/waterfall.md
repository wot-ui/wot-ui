---
demoUrl: /x/demo/index.html#/pages/waterfall/index
---

# Waterfall 瀑布流

多列不规则高度内容的流式布局组件，面向 uni-app x 蒸汽模式采用数据驱动的弹性多列流模型与平坦 BEM 样式，支持预估高度零闪烁同步分栏、真实列高测量与图片加载联动、顺序轮询分栏、响应式断点列数、通栏跨列（`span-key`）与按列具名插槽（`#left` / `#right` / `#column`）。

## 组件类型

### 基本用法

传入数据源 `list`，在默认插槽中通过 `{ item, index, columnIndex, itemIndex, loadToken }` 自定义卡片内容。在 uni-app x 中请使用 `<text>` 承载文本并显式设置样式。

```html
<wd-waterfall :list="list" width-key="width" height-key="height" :column="2" :column-gap="10" :row-gap="10" @item-click="handleItemClick">
  <template #default="{ item }">
    <view class="waterfall-card">
      <image :src="String(item.image ?? '')" mode="aspectFill" class="waterfall-card__image" :style="{ height: `${item.previewHeight}px` }" />
      <text class="waterfall-card__title">{{ item.title }}</text>
    </view>
  </template>
</wd-waterfall>
```

### 真实列高测量与图片加载联动

在 `mode="height"` 下通过公开 `uni.createSelectorQuery()` 测量组件自身活跃列节点高度；开启 `wait-load` 后，可在图片 `@load` / `@error` 中调用 `notifyLoad(loadToken)` 立即推进下一次测量，超时由 `max-wait` 自动兜底。

```html
<wd-waterfall ref="waterfallRef" :list="list" mode="height" wait-load :max-wait="800">
  <template #default="{ item, loadToken }">
    <view class="waterfall-card">
      <image :src="String(item.image ?? '')" mode="widthFix" @load="waterfallRef?.notifyLoad(loadToken)" @error="waterfallRef?.notifyLoad(loadToken)" />
      <text class="waterfall-card__title">{{ item.title }}</text>
    </view>
  </template>
</wd-waterfall>
```

每项内容就绪后通知一次。使用按列插槽时，`loadTokens` 与 `list` 按下标一一对应。超时后的迟到通知和重复通知会被忽略。

### 顺序轮询模式

设置 `mode="order"` 在每个多列分段内按分段内序号 `sectionItemIndex % column` 同步轮询分栏（每个 `span` 通栏项之后的新多列分段重新从列 `0` 开始轮询），零节点测量开销。

```html
<wd-waterfall :list="list" mode="order" :column="2" :column-gap="10" :row-gap="10">
  <template #default="{ item, index }">
    <view class="waterfall-card">
      <text class="waterfall-card__title">#{{ index + 1 }} {{ item.title }}</text>
    </view>
  </template>
</wd-waterfall>
```

## 组件变体

### 自定义列数与响应式断点

`column` 支持固定数字（默认 `2`）或容器宽度断点对象（如 `{ 0: 2, 520: 3, 768: 4 }`），尺寸变化时自动重新分栏。

```html
<wd-waterfall :list="list" :column="{ 0: 2, 520: 3, 768: 4 }" height-key="height">
  <template #default="{ item }">
    <view class="waterfall-card">
      <text class="waterfall-card__title">{{ item.title }}</text>
    </view>
  </template>
</wd-waterfall>
```

### 通栏跨列（span-key）

指定 `span-key="fullWidth"` 后，对应通栏项通过 `#span` 插槽横跨全宽展示，并自动切分上下多列流。

```html
<wd-waterfall :list="list" span-key="fullWidth" height-key="height">
  <template #span="{ item }">
    <view class="waterfall-banner">
      <text class="waterfall-banner__title">{{ item.title }}</text>
    </view>
  </template>
  <template #default="{ item }">
    <view class="waterfall-card">
      <text class="waterfall-card__title">{{ item.title }}</text>
    </view>
  </template>
</wd-waterfall>
```

### 按列具名插槽（use-column-slot）

开启 `use-column-slot` 后，2 列模式下通过 `#left` / `#right` 插槽渲染，3 列及以上通过 `#column` 插槽渲染。列插槽模式下组件不再包裹单项节点，同列相邻项的纵向间距需由插槽内卡片样式自行控制（`row-gap` 仅作用于默认单项模式与通栏分段间距；在预估高度模式下建议将 `:row-gap` 与卡片实际间距保持一致以提升列高估算准确度）。

```html
<wd-waterfall :list="list" use-column-slot height-key="height" :column="2" :row-gap="10">
  <template #left="{ list: leftList }">
    <view v-for="(item, idx) in leftList" :key="String(item.id)" class="waterfall-card" :style="{ marginTop: idx > 0 ? '10px' : '0' }">
      <text class="waterfall-card__title">{{ item.title }}</text>
    </view>
  </template>
  <template #right="{ list: rightList }">
    <view v-for="(item, idx) in rightList" :key="String(item.id)" class="waterfall-card" :style="{ marginTop: idx > 0 ? '10px' : '0' }">
      <text class="waterfall-card__title">{{ item.title }}</text>
    </view>
  </template>
</wd-waterfall>
```

## 组件状态

### 动态增删与重排

组件按 `id-key`（默认 `'id'`）的 ID 差异决定更新方式：尾部追加、局部删除与相同 ID 顺序的原地更新均保留已有分栏（替换数组引用但 ID 顺序未变时不会自动重新分栏；但若已有项的 `span-key` 通栏标记发生切换则会触发完整重排，其他需要强制重排的场景请调用 `relayout()`），并暴露 `relayout`、`clear`、`remove`、`notifyLoad`、`getColumnHeights` 实例方法。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| list | 瀑布流数据源 | WaterfallItem[] | `[]` |
| column | 列数（最小为 `1`），支持数字或响应式宽度断点对象 | number \| WaterfallColumnBreakpoints | `2` |
| column-gap | 列间距，数字默认单位为 `px` | number \| string | `8` |
| row-gap | 行间距（默认单项模式下同列相邻项及通栏分段间距；`use-column-slot` 模式下同列项间距由插槽自行控制），数字默认单位为 `px` | number \| string | `8` |
| id-key | 数据项唯一标识字段名，用于增量追加、原地更新和局部删除 | string | `'id'` |
| mode | 分栏排版模式，可选值 `auto` / `height` / `order` | WaterfallMode | `'auto'` |
| estimate-height | 自定义单项预估高度函数 `(item, index) => number`（单位 `px`） | WaterfallEstimateHeight | - |
| height-key | 数据项预估高度字段名，配合 `width-key` 可按高宽比估算相对高度 | string | `''` |
| width-key | 数据项宽度字段名，需与 `height-key` 配合使用 | string | `''` |
| span-key | 通栏跨列标识字段名，值为真时通过 `#span` 插槽横跨全宽渲染 | string | `''` |
| use-column-slot | 是否启用按列具名插槽（2 列 `#left` / `#right`，其余 `#column`） | boolean | `false` |
| add-time | 真实列高测量模式下，每项插入后等待布局稳定再测量的时间间隔（毫秒） | number | `40` |
| wait-load | 真实列高测量模式下，是否等待外部调用 `notifyLoad(loadToken)` 再测量下一项 | boolean | `false` |
| max-wait | 开启 `wait-load` 时的单步最大等待超时时间（毫秒） | number | `1500` |
| custom-column-class | 列容器自定义样式类 | string | `''` |
| custom-item-class | 子项容器自定义样式类 | string | `''` |
| custom-class | 根节点自定义样式类 | string | `''` |
| custom-style | 根节点自定义内联样式 | string | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| load-start | 开始分栏排版时触发 | - |
| load-end | 本批次所有数据分栏排版完成时触发 | `{ columns, total, columnCount }` |
| change | 列数据发生变化时触发 | `{ columns, total, columnCount }` |
| item-click | 点击某一项或通栏项容器时触发 | `{ item, index, columnIndex, itemIndex, isSpan }` |

## Slots

| name | 说明 | 参数 |
| --- | --- | --- |
| default | 默认单项内容插槽（未开启 `use-column-slot` 时生效） | `{ item, index, columnIndex, itemIndex, loadToken }` |
| span | 通栏跨列项内容插槽（配合 `span-key` 使用） | `{ item, index }` |
| left | 2 列模式下左列内容插槽（需开启 `use-column-slot`） | `{ list, loadTokens }` |
| right | 2 列模式下右列内容插槽（需开启 `use-column-slot`） | `{ list, loadTokens }` |
| column | 多列模式下各列内容插槽（需开启 `use-column-slot` 且列数非 2） | `{ list, columnIndex, loadTokens }` |

## Methods

通过 `ref` 获取组件实例后调用。

| 方法名 | 说明 | 参数 | 返回值 |
| --- | --- | --- | --- |
| relayout | 保留当前数据，强制重新分栏排版 | - | `void` |
| clear | 清空内部列数据与待处理队列 | - | `void` |
| remove | 按 `id-key` 从当前列或待处理队列中移除指定数据项 | `id: string \| number` | `boolean` |
| notifyLoad | 通知此令牌对应的数据项内容已就绪 | `loadToken: string` | `void` |
| getColumnHeights | 获取当前活跃分段的各列高度快照 | - | `number[]` |
