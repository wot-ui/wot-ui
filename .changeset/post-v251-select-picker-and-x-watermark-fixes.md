---
'@wot-ui/ui': patch
'@wot-ui/x': patch
---

- `@wot-ui/ui`: 修复 `wd-select-picker` 展开后在自动滚动定位等待期间列表被搜索过滤或弹层关闭时触发未捕获节点查询异常的竞态问题。
- `@wot-ui/x`: 修复 `wd-watermark` 在 H5 开启摇树优化后因别名访问 `uni` 导致 `createCanvasContextAsync` 被剔除、水印画布空白的问题，并兼容严格 TypeScript 类型检查。
