---
demoUrl: /x/demo/index.html#/pages/markdown/index
---

# Markdown 富文本

`wd-markdown` 展示受限 Markdown 子集。与 uni-app Classic 使用相同 props、事件和解析规则；正文经 X `wd-rich-text` 主题解析及节点编译。

## API

| 属性 | 类型 | 默认值 |
| --- | --- | --- |
| `content` | `string` | `''` |
| `streaming` | `boolean` | `false` |
| `streamKey` | `string \| number` | `''` |
| `selectable` | `boolean` | `true` |
| `highlighter` | `AiCodeHighlighter` | 无 |

`copy` 返回 `{ code, language }`，`link-click` 返回 `{ href }`，`image-click` 返回整篇图片序号，`error` 返回解析预算或图片错误。高亮回调须返回连续原文片段；复制和链接由业务处理。

组件支持标题、段落、引用、简单列表、行内语法、围栏代码、管线表格和迟到引用。表格复用 RichText 横向滚动节点。200000 字符、10000 节点、128 深度等预算触发无操作纯文本回退；不保证完整 CommonMark/GFM。jsdom 用例不代表 Vapor 编译或原生端验证。
