---
'@wot-ui/ui': minor
'@wot-ui/x': minor
---

新增 Waterfall 瀑布流组件，同时支持 uni-app（经典版）与 uni-app x（含蒸汽模式）。支持预估高度零闪烁同步分栏（`height-key` / `width-key` / `estimate-height`）、真实列高测量与图片联动（`mode="height"` + `wait-load` / `notifyLoad(loadToken)`）、顺序轮询（`mode="order"`）、响应式列数断点、通栏跨列分段（`span-key` + `#span`）、按列具名插槽（`use-column-slot`）、增量追加/原地更新/局部删除及 `relayout` / `clear` / `remove` / `getColumnHeights` 实例方法。
