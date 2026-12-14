---
'@wot-ui/ui': patch
'@wot-ui/x': patch
---

修复 CalendarView 日期面板的空值、无效值或越界选中值导致的滚动位置异常：先回退到今天，再限制到可选日期范围，双框架行为保持一致。滚动定位不修改选中值或触发 change。
