# Waterfall 瀑布流

多列不规则高度内容的流式布局组件，采用数据驱动的弹性多列流模型，支持预估高度零闪烁同步分栏、真实列高测量与图片加载联动、顺序轮询分栏、响应式断点列数、通栏跨列（`span-key`）、按列具名插槽（`#left` / `#right` / `#column`），以及增量追加、原地更新、局部删除和动态切列。

## 组件类型

### 基本用法

传入数据源 `list`，在默认插槽中通过 `{ item, index, columnIndex, itemIndex, loadToken }` 自定义每张卡片的内容。若接口返回了图片宽高，通过 `width-key` 和 `height-key` 可在 `auto` 模式下零闪烁同步分栏。

```html
<wd-waterfall :list="list" width-key="width" height-key="height" :column="2" :column-gap="10" :row-gap="10" @item-click="handleItemClick">
  <template #default="{ item }">
    <view class="waterfall-card">
      <image :src="item.image" mode="aspectFill" class="waterfall-card__image" :style="{ height: `${item.previewHeight}px` }" />
      <view class="waterfall-card__title">{{ item.title }}</view>
    </view>
  </template>
</wd-waterfall>
```

### 真实列高测量与图片加载联动

当数据项无尺寸信息、图片需按 `mode="widthFix"` 自适应渲染时，可使用 `mode="height"`（或默认 `mode="auto"`）。开启 `wait-load` 后，可在图片 `@load` / `@error` 中调用 `waterfallRef.notifyLoad(loadToken)` 立即推进下一项列高测量，超时由 `max-wait` 自动兜底。

```html
<wd-waterfall ref="waterfallRef" :list="list" mode="height" wait-load :max-wait="800">
  <template #default="{ item, loadToken }">
    <view class="waterfall-card">
      <image :src="item.image" mode="widthFix" @load="handleImageSettled(loadToken)" @error="handleImageSettled(loadToken)" />
      <view class="waterfall-card__title">{{ item.title }}</view>
    </view>
  </template>
</wd-waterfall>
```

每项内容就绪后通知一次。使用按列插槽时，`loadTokens` 与 `list` 按下标一一对应。超时后的迟到通知和重复通知会被忽略。

```ts
import { ref } from 'vue'
import type { WaterfallExpose } from '@/uni_modules/wot-ui/components/wd-waterfall/types'

const waterfallRef = ref<WaterfallExpose>()

function handleImageSettled(loadToken: string) {
  waterfallRef.value?.notifyLoad(loadToken)
}
```

### 顺序轮询模式

设置 `mode="order"` 在每个多列分段内按分段内序号 `sectionItemIndex % column` 同步轮询分配至各列（每个 `span` 通栏项之后的下一个多列分段均重新从列 `0` 开始轮询），无 DOM 测量开销。

```html
<wd-waterfall :list="list" mode="order" :column="2" :column-gap="10" :row-gap="10">
  <template #default="{ item, index }">
    <view class="waterfall-card">#{{ index + 1 }} {{ item.title }}</view>
  </template>
</wd-waterfall>
```

## 组件变体

### 自定义列数与响应式断点

`column` 既支持固定数字（默认 `2`），也支持传入容器宽度断点对象（如 `{ 0: 2, 520: 3, 768: 4 }`），在宽屏、平板或窗口尺寸变化时自动切换列数并重新排版。

```html
<wd-waterfall :list="list" :column="{ 0: 2, 520: 3, 768: 4 }" height-key="height">
  <template #default="{ item }">
    <view class="waterfall-card">{{ item.title }}</view>
  </template>
</wd-waterfall>
```

### 通栏跨列（span-key）

配置 `span-key="fullWidth"` 后，列表中 `fullWidth` 为真值的条目会作为通栏项横跨全宽渲染（通过 `#span` 插槽自定义），并在上下自动切分独立多列流重新对齐顶部，适用于活动横幅、分类分隔标题或广告位。

```html
<wd-waterfall :list="list" span-key="fullWidth" height-key="height">
  <template #span="{ item }">
    <view class="waterfall-banner">{{ item.title }}</view>
  </template>
  <template #default="{ item }">
    <view class="waterfall-card">{{ item.title }}</view>
  </template>
</wd-waterfall>
```

### 按列具名插槽（use-column-slot）

开启 `use-column-slot` 后，2 列模式下使用 `#left` / `#right` 插槽（3 列及以上使用 `#column` 插槽）直接接收各列数组渲染，可方便旧项目迁移并在重型小程序卡片场景下减少嵌套作用域插槽开销。列插槽模式下组件不再包裹单项节点，同列相邻项的纵向间距需在插槽卡片样式中自行控制（`row-gap` 仅作用于默认单项模式与通栏分段间距；在预估高度模式下建议将 `:row-gap` 与卡片实际间距保持一致以提升列高估算准确度）。

```html
<wd-waterfall :list="list" use-column-slot height-key="height" :column="2" :row-gap="10">
  <template #left="{ list: leftList }">
    <view v-for="(item, idx) in leftList" :key="item.id" class="waterfall-card" :style="{ marginTop: idx > 0 ? '10px' : '0' }">{{ item.title }}</view>
  </template>
  <template #right="{ list: rightList }">
    <view v-for="(item, idx) in rightList" :key="item.id" class="waterfall-card" :style="{ marginTop: idx > 0 ? '10px' : '0' }">{{ item.title }}</view>
  </template>
</wd-waterfall>
```

## 组件状态

### 动态增删与重排

组件通过 `id-key`（默认 `'id'`）的 ID 差异决定更新方式：
- 尾部追加新数据时仅增量入队，不抖动已有列；
- 删除局部数据时原地移除对应项，不影响其他项位置；
- 替换 `list` 数组引用但保留相同 ID 顺序时走原地更新路径（即使条目高度变化也不会清空旧列或重新分栏），仅当 ID 集合/顺序无法按增量路径匹配或 `span` 状态切换时才自动清空重排；
- 需要强制重新分栏时调用 `relayout()`，也可通过 `ref` 调用 `clear`、`remove`、`notifyLoad`、`getColumnHeights`。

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
