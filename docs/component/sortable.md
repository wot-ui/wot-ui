# Sortable 拖拽排序

纵向单列固定高度拖拽排序列表，基于公开触摸/鼠标事件与 `transform` 位移实现，支持 `v-model` 不可变更新、`item-key` 稳定标识、自定义内容与拖拽手柄插槽、长按触发以及外部更新中断保护。

> [!NOTE]
> 首期聚焦纵向单列固定高度列表（`item-height` + `gap`）。动态项高度、多列网格、跨列表拖放与页面级自动滚动留待后续评估与迭代。小程序端受 `uni-mp-vue` 作用域插槽与按索引增量 diff 机制约束，列表项内局部状态建议随 `modelValue` 数据保存。

## 基本用法

通过 `v-model` 绑定列表数据并指定稳定的 `item-key`（默认 `'id'`）。组件不会原地修改原数组，仅在拖拽完成且顺序实际发生变化时触发 `update:modelValue` 与 `change`。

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
import type { SortableChangePayload } from '@/uni_modules/wot-ui'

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

设置 `handle` 为 `true` 后，仅按住手柄区域才启动拖拽，列表内容区保持原生滚动与点击能力。可配合 `#item` 与 `#handle` 插槽自定义列表项与手柄样式。

```html
<wd-sortable v-model="list" item-key="id" :item-height="60" :gap="8" handle>
  <template #item="{ item, visualIndex, dragging }">
    <view class="row">
      <text>{{ visualIndex + 1 }}. {{ item.label }}</text>
      <text v-if="dragging">拖拽中</text>
    </view>
  </template>
  <template #handle>
    <text>≡</text>
  </template>
</wd-sortable>
```

> [!TIP]
> 在小程序等滚动页面中使用时，推荐开启 `handle` 模式：手柄节点会阻止页面随拖动滚动，而内容区仍可流畅上下滑动页面。

## 长按触发拖动

设置 `longpress` 后，需按住达到 `longpress-delay`（默认 `300ms`）且未发生明显滑动才进入拖拽态；长按前滑动页面会自动取消长按，避免与页面滚动和普通点击冲突。

```html
<wd-sortable v-model="list" item-key="id" :item-height="52" :gap="8" longpress :longpress-delay="260" />
```

## 禁用与主动取消

- 设置 `disabled` 可禁用拖拽（禁用态不会阻塞页面纵向滚动）；若拖拽过程中切换为 `disabled`，组件会立即恢复原位并触发 `cancel({ reason: 'disabled' })`。
- 拖拽期间若外部更新了 `v-model` 且列表长度、顺序、`item-key` 结果或项对象引用发生变化，组件会自动中断当前拖拽并触发 `cancel({ reason: 'external-update' })`，不发出过期排序结果；仅替换数组外壳但保留相同顺序与相同对象引用时，拖拽继续。
- 可通过组件实例调用 `cancel()` 主动中止拖拽；在 H5 端，鼠标拖拽中按下 `Escape` 可取消拖拽，聚焦列表项或手柄时支持键盘 `ArrowUp` / `ArrowDown` 调整顺序。

```html
<wd-sortable ref="sortableRef" v-model="list" :disabled="disabled" @cancel="handleCancel" />
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value / v-model | 受控列表数据，组件不会原地修改原数组 | `SortableItem[]` | `[]` |
| item-key | 列表项稳定唯一标识字段名或提取函数 | `string \| ((item: SortableItem, index: number) => string \| number)` | `'id'` |
| item-height | 固定列表项高度（单位 `px`） | `number` | `56` |
| gap | 列表项纵向间距（单位 `px`） | `number` | `0` |
| handle | 是否仅通过拖拽手柄触发排序 | `boolean` | `false` |
| longpress | 是否需要长按后才进入拖拽态 | `boolean` | `false` |
| longpress-delay | 长按触发延迟（单位 `ms`） | `number` | `300` |
| disabled | 是否禁用拖拽排序 | `boolean` | `false` |
| animation-duration | 非拖拽项让位过渡动画时长（单位 `ms`，`0` 表示关闭） | `number` | `200` |
| z-index | 拖拽中悬浮项的 `z-index` | `number` | `10` |
| vibrate | 进入拖拽态时是否触发短震动反馈 | `boolean` | `false` |
| custom-class | 根节点自定义类名 | `string` | `''` |
| custom-style | 根节点自定义样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| update:modelValue | 排序完成且顺序实际变化时触发，返回新数组 | `SortableItem[]` |
| change | 排序完成且顺序实际变化时触发 | `{ list, oldIndex, newIndex, item, key }` |
| drag-start | 进入拖拽态时触发 | `{ index, item, key }` |
| drag-move | 拖拽移动过程中触发 | `{ oldIndex, newIndex, offsetY, item, key }` |
| drag-end | 拖拽结束时触发（含正常放下、未变化与取消） | `{ oldIndex, newIndex, changed, canceled, item, key }` |
| cancel | 拖拽被取消或外部中断时触发 | `{ reason, index, item, key }` |
| item-click | 点击列表项时触发（拖拽结束后的误触会自动抑制） | `{ item, index, key }` |

## Slots

| 名称 | 说明 | 作用域参数 |
| --- | --- | --- |
| item | 自定义列表项内容 | `{ item, index, visualIndex, dragging, disabled }` |
| handle | 自定义拖拽手柄内容（需开启 `handle`） | `{ item, index, visualIndex, dragging, disabled }` |

## Methods

| 方法名称 | 说明 | 参数 |
| --- | --- | --- |
| cancel | 主动取消当前进行中的拖拽并恢复原位 | `-` |

## 主题定制

经典版支持通过 `ConfigProvider` 或 CSS 变量覆盖下列样式变量：

| CSS 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--wot-sortable-item-bg` | `$filled-oppo` | 列表项背景色 |
| `--wot-sortable-item-color` | `$text-main` | 默认文本颜色 |
| `--wot-sortable-item-font-size` | `$typography-body-size-main` | 默认文本字号 |
| `--wot-sortable-item-padding` | `0 $padding-extra-loose` | 列表项内边距 |
| `--wot-sortable-item-radius` | `$radius-main` | 列表项圆角 |
| `--wot-sortable-item-border-color` | `$border-light` | 列表项边框颜色 |
| `--wot-sortable-item-active-bg` | `$filled-oppo` | 拖拽激活项背景色 |
| `--wot-sortable-item-active-shadow` | `$n-0 $n-6 $n-16 $opac-4_15` | 拖拽激活项阴影 |
| `--wot-sortable-item-active-border-color` | `$primary-6` | 拖拽激活项边框色 |
| `--wot-sortable-handle-width` | `$n-40` | 手柄区域宽度 |
| `--wot-sortable-handle-color` | `$icon-auxiliary` | 手柄图标颜色 |
| `--wot-sortable-handle-active-color` | `$primary-6` | 手柄激活图标颜色 |
| `--wot-sortable-disabled-opacity` | `$opacity-disabled` | 禁用态透明度 |
