---
"@wot-ui/ui": patch
---

TabbarItem 将 is-active 和 is-inactive 状态类从标题和图标移至 wd-tabbar-item__body，便于自定义选中背景。依赖旧类名位置的样式请改为按父容器状态匹配。
