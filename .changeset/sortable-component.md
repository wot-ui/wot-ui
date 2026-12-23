---
'@wot-ui/ui': minor
'@wot-ui/x': minor
---

新增 Sortable 拖拽排序组件（首期纵向单列固定高度，同时支持 uni-app 与 uni-app x Vapor）。基于公开触摸/鼠标手势与 `transform` 位移实现（不依赖 `movable-view`，兼容 HBuilderX 5.31+），支持 `v-model` 不可变外部数据更新、`item-key` 稳定节点身份、`#item` / `#handle` 自定义插槽、整行/手柄/长按三种触发方式、`disabled` 禁用、`cancel()` 主动取消、外部列表变更自动中断，以及排序实际变化时才触发 `update:modelValue` 与 `change`。
