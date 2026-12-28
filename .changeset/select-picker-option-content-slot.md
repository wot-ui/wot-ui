---
"@wot-ui/ui": minor
"@wot-ui/x": minor
---

SelectPicker 双端新增 `option-content` 作用域插槽，支持自定义选项内容区域（如展示图标、描述等附加信息），提供 `{ option, index, selected, disabled }` 槽参。未提供插槽时保持默认文案与搜索高亮；`option` 始终为原始选项对象，选择、禁用、搜索及确认/取消事件契约不变；`uni-app x` 开启 `virtual` 时仍严格保持 `virtual-item-height` 固定行高。
