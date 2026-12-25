---
demoUrl: /x/demo/index.html#/pages/bubble/index
---

# Bubble 消息气泡

`wd-bubble` 展示一条消息。页面持有正文和生成状态，组件只通知用户操作，不发请求、不写剪贴板，也不打开长按菜单。

## 组件类型

用户消息靠右，使用圆角填充；助手回复默认按无背景的文章排版；系统消息居中。组件从 Wot UI X 主题读取文字、背景和操作图标的颜色，可在 `wd-config-provider` 上设置 `theme="dark"`。

```vue
<wd-bubble role="system" content="09:30" />
<wd-bubble :message-id="0" role="user" content="徒步一天，要带些什么？" @longpress="onLongpress" />
<wd-bubble message-id="answer" content="带上水、干粮和轻便的雨衣。" copyable @copy="onCopy" />
```

助手正文默认允许选择，用户和系统正文默认响应长按。显式传入 `selectable` 优先；允许选择时不发 `longpress`，以免与系统选词冲突。实际选词行为取决于目标平台的文本节点。

## 组件状态

页面收到新片段后更新 `content`，不用更换消息 ID。`pending`、`streaming` 保留已有文字并显示加载指示器，隐藏内置操作。`stopped` 和 `error` 分别显示停止、错误图标，即使没有正文也可提示状态。`idle`、`done` 不显示指示器；此时若正文为空或全是空白，且没有默认插槽，则不显示正文和内置操作。

```vue
<script setup lang="ts">
import { ref } from 'vue'

const status = ref<'error' | 'pending'>('error')
</script>

<template>
  <wd-bubble message-id="draft" :status="status" retryable @retry="status = 'pending'" />
</template>
```

`retry` 不会自行切换状态。若只允许失败时重试，可绑定 `:retryable="status === 'error'"`。

## 内容形态

`content` 只按纯文本显示，不解析 HTML 或 Markdown。可在默认插槽中接入自己的渲染器，并把 `selectable` 传给实际 `text` 节点。组件不从插槽提取文字；需要复制时可用 `copy-text` 提供纯文本。

```vue
<wd-bubble message-id="note" content="徒步提示" copyable copy-text="徒步提示：下载离线地图。" @copy="onCopy">
  <template #avatar><wd-avatar text="AI" size="small" /></template>
  <template #default="{ content, selectable }">
    <text :selectable="selectable" :user-select="selectable">{{ content }}：下载离线地图。</text>
  </template>
</wd-bubble>
```

## Attributes

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| role | 消息角色，可选值为 `user`、`assistant`、`system` | `BubbleRole` | `assistant` |
| content | 纯文本正文，默认插槽优先 | `string` | `''` |
| status | 受控状态，可选值为 `idle`、`pending`、`streaming`、`done`、`stopped`、`error` | `BubbleStatus` | `done` |
| message-id | 稳定的业务消息 ID | `string \| number` | `undefined` |
| selectable | 是否允许选择正文，未传时仅助手可选 | `boolean` | `undefined` |
| copyable | 是否显示内置复制操作；复制文本全为空白时隐藏 | `boolean` | `false` |
| copy-text | 复制事件的文本，空字符串回退到 `content` | `string` | `''` |
| retryable | 是否显示内置重试操作，不限于错误状态 | `boolean` | `false` |
| custom-class | 根节点外部样式类 | `string` | `''` |
| custom-style | 根节点样式 | `string` | `''` |

## Events

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| copy | 激活内置复制按钮 | `payload: BubbleCopyPayload` |
| retry | 激活内置重试按钮 | `payload: BubbleEventPayload` |
| longpress | 长按不可选择的正文 | `payload: BubbleEventPayload, event: unknown` |

`BubbleEventPayload` 是触发时的 `{ messageId, messageKey, role, content, status }` 快照。`BubbleCopyPayload` 额外包含 `text: string`。长按的第二个参数是原始平台事件。

Web 可用 Tab 聚焦按钮，再按 Enter 或空格触发。组件会忽略消息键已变化或操作已不可用的延迟事件。仅有状态图标、没有文字或默认插槽时，不触发正文长按。

`messageId` 保留原值；`messageKey` 区分数字 `0`（`business:number:0`）和字符串 `'0'`（`business:string:0`）。未传、空白字符串或非有限数字均回退到 `fallback:index:0`。动态列表应给每条消息传入唯一、稳定的业务 ID，并在外层绑定稳定的 `:key`，不能使用单条气泡的回退键。

## Slots

三个插槽都接收 `BubbleSlotProps`，即消息快照加 `selectable: boolean` 和 `allowLongpressMenu: boolean`。

| 名称 | 说明 |
| --- | --- |
| default | 替换纯文本正文，保留状态指示器 |
| avatar | 自定义头像，默认不占位 |
| actions | 替换内置操作区，由插槽自行控制显隐及交互，不自动触发 `copy` 或 `retry` |

## Methods

`wd-bubble` 不暴露实例方法。
