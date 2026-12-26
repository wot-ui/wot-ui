---
"@wot-ui/x": patch
---

修复 uni-app x 日期时间选择器滚动中点击确认时，若同一轮的 `pickend` 先于 `change` 到达，可能校验并提交旧值的问题。
