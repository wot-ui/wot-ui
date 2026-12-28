---
"@wot-ui/x": patch
---

修复 `wd-navbar` 在缺少全局窗口尺寸订阅 API 的 App 运行时中旋转后不更新状态栏高度和占位高度的问题，改由组件直接响应页面 `onResize`。
