---
'@wot-ui/ui': minor
'@wot-ui/x': minor
---

新增 TextEllipsis 文本省略组件（同时支持 uni-app 与 uni-app x Vapor）。首期支持纯文本 `content`、`rows` 行数与末尾省略，`expand-text` / `collapse-text` 展开收起文案（传空字符串可隐藏对应操作）、`toggle` 事件、可选的 `v-model:expanded` 受控模式、简短纯文本 `#action` 插槽，以及 `toggle()` / `measure()` 方法。截断按字素簇进行，不拆分 emoji 组合与变音符；省略位置由同宽隐藏节点批量实测得出，容器宽度未知时不猜测，过期或卸载后的测量结果会被丢弃。
