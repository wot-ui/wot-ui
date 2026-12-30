---
'@wot-ui/x': patch
---

修复 Wot UI X `wd-password-input` 在 Web 端点击聚焦后键盘立即回缩的问题，并将 `wd-keyboard` 按键在 Web 端的点击去重改为基于事件来源与单次手势状态，避免混合触摸/鼠标输入被误吞。
