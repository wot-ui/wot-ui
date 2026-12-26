---
"@wot-ui/ui": patch
"@wot-ui/x": patch
---

修复 `wd-radio` 和 `wd-radio-group` 在按钮形态下忽略 `direction="vertical"` 的问题。显式纵排时每个按钮占满一行，未指定方向的按钮仍默认横排。
