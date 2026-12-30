---
'@wot-ui/vitepress-theme': patch
---

修复 `md-version-badge` 插件将行内代码中的 `<BadgeProps>` 误判为手写 `<Badge>` 标签而跳过版本标记转换的问题，并完善多反引号行内代码、波浪线/变长围栏及标准缩进代码块识别，保留代码示例中的版本标记字面量。
