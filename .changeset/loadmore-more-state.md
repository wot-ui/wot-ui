---
'@wot-ui/ui': minor
'@wot-ui/x': minor
---

feat(loadmore): 新增 state="more" 待加载更多状态

- `LoadMoreState` 新增 `"more"` 取值，新增 `LoadMoreMode`（`action` / `hint`）类型
- 新增 `more-mode`、`more-text` 属性与 `#more` 插槽
- `action` 模式点击（H5/Web 支持键盘激活）触发一次 `load` 事件；`hint` 模式仅静态提示
