---
'@wot-ui/x': patch
---

修复 `wd-watermark` 在 H5 开启摇树优化后因别名访问 `uni` 导致 `createCanvasContextAsync` 被剔除、水印画布空白的问题，并保持严格 TypeScript 类型检查通过。
