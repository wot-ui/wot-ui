# Markdown

`wd-markdown` 展示 AI 回复的 Markdown 子集，可配合业务受控内容逐段预览。Classic Vue 与 uni-app x 共用 props、events 和解析规则，正文交给 `wd-rich-text` 清洗和渲染。

## 使用

```vue
<wd-markdown :content="reply" :streaming="streaming" :stream-key="requestId" @copy="copyCode" @link-click="openLink" />
```

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `content` | `string` | `''` | Markdown 原文 |
| `streaming` | `boolean` | `false` | 只显示完整行；最后未结束行仅作为纯文本显示 |
| `streamKey` | `string \| number` | `''` | 请求或重试标识；更换标识会重置预览 |
| `selectable` | `boolean` | `true` | 是否允许选择正文和代码 |
| `highlighter` | `AiCodeHighlighter` | 无 | 可选同步回调；必须按原样、连续返回代码文本片段 |
| `customClass` / `customStyle` | `string` | `''` | 根节点样式 |

## 事件

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `copy` | `{ code: string; language: string }` | 点击已闭合代码块的复制意图；由业务接入剪贴板 |
| `link-click` | `{ href: string }` | 安全链接意图 |
| `image-click` | `{ src: string; index: number }` | 正文图片点击，索引按整篇 Markdown 编号 |
| `error` | `{ source: 'parse'; code: RichTextParseErrorCode; truncated: boolean } \| { source: 'image'; src: string; index: number }` | 整篇预算回退或图片失败 |

## 支持范围

- 标题、段落、引用、单层列表与任务项、强调、删除线、行内代码、围栏代码、简单管线表格、图片、链接和迟到引用定义。
- 围栏代码以独立代码区展示；`highlighter` 只接受与原文完全连续匹配的文本片段，不接受 HTML 或任意样式。点击复制只发出业务事件。
- 表格使用 RichText 已有横向容器。内容变长时通过几何节流重算完整行快照；重排、链接和表格前瞻会替换已有预览。
- 输入及生成内容遵循 RichText 预算：200000 UTF-16 单元、10000 节点、128 层；另有限制为每行 8192 单元、64 张图片和 32 列。超限时隐藏链接、图片与复制操作，并显示最多 8192 单元纯文本。
- 不保证完整 CommonMark/GFM、任意嵌套、跨行行内语法、HTML 执行、图片预览或默认语法高亮。平台原生渲染和 Vapor 编译尚未在此变更中验证。
