---
"@wot-ui/ui": minor
"@wot-ui/x": minor
---

feat(both): [virtual-list] 新增通用固定高度虚拟列表组件 `wd-virtual-list`（支持 `uni-app` 与 `uni-app x`）

- **uni-app（经典版）**：支持固定 `item-height`、外部 `data` 列表、稳定 `item-key`、可配置 `buffer`、作用域插槽与 `#empty` 空状态、容器高度 `Resize`、`scrollTo` / `scrollToIndex` / `scrollToTop` / `scrollToBottom` 定位、数据缩短自动夹紧防空白、微信小程序循环槽位缓冲及主题 CSS 变量。
- **uni-app x（含 Vapor 约束）**：`App` 端采用原生 `<list-view>` + `<list-item>` 视图回收（支持稳定 `item-key`、`item-type` 分类复用与 `onReuse` / `onRecycle` / `useRecycleState`），非 `App` 端（Web / 微信小程序等）采用固定高度可视区窗口计算与微信循环槽位缓冲，兼顾原生性能与跨端一致性。
