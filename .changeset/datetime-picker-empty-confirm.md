---
"@wot-ui/ui": patch
---

修复 DatetimePicker 单选时，初始值为空或超出可选范围，直接点击“完成”可能返回原值的问题。现在 `before-confirm`、`v-model` 和 `confirm` 都会收到滚轮对应的日期或时间。
