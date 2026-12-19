---
'@wot-ui/x': patch
---

修复 Watermark 首次获取画布上下文期间收到 ready 事件后，获取失败时未重试导致水印空白的问题。
