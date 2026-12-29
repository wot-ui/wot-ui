---
"@wot-ui/ui": patch
---

修复 QRCode 和 BarCode 在 H5 弹窗中重新挂载时可能显示空白，以及微信小程序中 QRCode 挂载后立即导出可能失败的问题。两个组件在图片导出失败时都会触发 `error` 事件。
