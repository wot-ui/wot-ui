---
demoUrl: /x/demo/index.html#/pages/sortable/index
---

# Sortable 拖拽排序

Sortable 提供面向 uni-app x Vapor 的纵向单列固定高度拖拽排序能力。组件基于公开触摸/鼠标手势与 `transform: translateY` 位移实现，不依赖 `movable-view`，兼容 HBuilderX 5.31+ 基线。

> [!NOTE]
> 首期仅覆盖纵向单列固定高度列表（`item-height` + `gap`）。动态项高度、多列网格、跨列表拖放与页面级自动滚动不在首期范围内；在滚动页面中使用时推荐开启 `handle` 手柄拖动模式。小程序端受作用域插槽与按索引增量 diff 机制约束，列表项状态建议存放在 `modelValue` 数据中。

## 基本用法

通过 `v-model` 绑定外部数据并配置稳定 `item-key`。组件不原地修改原数组，仅在拖拽完成且目标下标与起始下标不同时发出 `update:modelValue` 和 `change`。

```html
<wd-sortable
  v-model="list"
  item-key="id"
  :item-height="52"
  :gap="8"
  @change="handleChange"
/>
```

```ts
import { ref } from 'vue'
import type { SortableChangePayload } from '../../uni_modules/wot-ui-x'

const list = ref([
  { id: 'task-1', label: '01 · 需求评审' },
  { id: 'task-2', label: '02 · 原型验证' },
  { id: 'task-3', label: '03 · 跨端适配' },
  { id: 'task-4', label: '04 · 发布验收' }
])

function handleChange(payload: SortableChangePayload) {
  console.log(payload.oldIndex, payload.newIndex, payload.list)
}
```

## 手柄拖动与自定义插槽

开启 `handle` 后仅手柄区域触发拖拽，可通过 `#item` 与 `#handle` 插槽自定义行内容和手柄样式（文本节点请显式使用 `<text>` 并指定颜色与字号以适配原生 Vapor 渲染）。

```html
<wd-sortable v-model="list" item-key="id" :item-height="60" :gap="8" handle>
  <template #item="{ item, visualIndex }">
    <view class="row">
      <text class="row-text">{{ visualIndex + 1 }}. {{ item.label }}</text>
    </view>
  </template>
  <template #handle>
    <text class="handle-text">≡</text>
  </template>
</wd-sortable>
```

## 长按拖动

开启 `longpress` 后需按住 `longpress-delay` 毫秒才进入拖拽态，长按前发生纵向滑动会取消长按并交还滚动。

```html
<wd-sortable v-model="list" item-key="id" :item-height="52" :gap="8" longpress :longpress-delay="260" />
```

## 禁用、取消与外部更新中断

- `disabled` 为 `true` 时禁止拖动（同时解除对页面滚动的阻止）；拖拽中切换为 `disabled`、页面隐藏（`onHide`）、多指触摸或系统 `touchcancel` 都会立即中断拖拽并恢复原位。
- 拖拽中若外部更新 `v-model` 且列表长度、顺序、`item-key` 结果或项对象引用发生变化，同样会自动中断拖拽并触发 `cancel({ reason: 'external-update' })`；仅替换数组外壳但保留相同顺序与相同对象引用时，拖拽继续。
- 可通过实例方法 `cancel()` 主动取消当前拖拽；Web/H5 端鼠标拖拽中按 `Escape` 可取消拖拽。

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 外部受控数据列表（不原地修改） | `SortableItem[]` | `[]` |
| item-key | 列表项稳定唯一标识字段名或提取函数 | `string \| ((item: SortableItem, index: number) => string \| number)` | `'id'` |
| item-height | 固定列表项高度（单位 `px`） | `number` | `56` |
| gap | 列表项纵向间距（单位 `px`） | `number` | `0` |
| handle | 是否仅通过拖拽手柄触发排序 | `boolean` | `false` |
| longpress | 是否需要长按后才进入拖拽态 | `boolean` | `false` |
| longpress-delay | 长按触发延迟（单位 `ms`） | `number` | `300` |
| disabled | 是否禁用拖拽排序 | `boolean` | `false` |
| animation-duration | 让位过渡动画时长（单位 `ms`，`0` 表示关闭） | `number` | `200` |
| z-index | 拖拽中悬浮项的层级 | `number` | `10` |
| vibrate | 进入拖拽态时是否触发短震动反馈 | `boolean` | `false` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 排序完成且顺序实际变化时触发 | `SortableItem[]` |
| change | 排序完成且顺序实际变化时触发 | `{ list, oldIndex, newIndex, item, key }` |
| drag-start | 进入拖拽态时触发 | `{ index, item, key }` |
| drag-move | 拖拽移动过程中触发 | `{ oldIndex, newIndex, offsetY, item, key }` |
| drag-end | 拖拽结束时触发 | `{ oldIndex, newIndex, changed, canceled, item, key }` |
| cancel | 拖拽被取消或外部中断时触发 | `{ reason, index, item, key }` |
| item-click | 点击列表项时触发（拖拽结束后自动抑制误触） | `{ item, index, key }` |

## Slots

| 名称 | 说明 | 作用域参数 |
| --- | --- | --- |
| item | 自定义列表项内容 | `{ item, index, visualIndex, dragging, disabled }` |
| handle | 自定义拖拽手柄内容（需开启 `handle`） | `{ item, index, visualIndex, dragging, disabled }` |

## Methods

| 方法名称 | 说明 | 参数 |
| --- | --- | --- |
| cancel | 主动取消当前进行中的拖拽并恢复原位 | `-` |
