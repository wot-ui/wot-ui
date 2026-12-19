---
"@wot-ui/ui": minor
"@wot-ui/x": minor
---

SelectPicker 支持省略 modelValue 或传入 undefined，补齐未选择时的 beforeConfirm 类型与确认载荷契约。修复经典版外部选中值同步时的类型及数组边界碰撞、取消时回退旧值以及已取消的异步校验仍会提交的问题。

修复 uni-app x Android 反复挂载 SelectPicker 时，Popup 已打开但面板偶尔不可见的问题。
