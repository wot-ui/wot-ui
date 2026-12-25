---
demoUrl: /x/demo/index.html#/pages/bubble/index
---

# Bubble

`wd-bubble` displays a single message. The page owns the content and generation state. Bubble reports user actions without sending requests, writing to the clipboard or opening a menu.

## Component Type

User messages appear in a rounded, filled bubble on the right. Assistant replies use the full available width without a background. System notices are centered. Text, fill and action icons use the Wot UI X theme; set `theme="dark"` on `wd-config-provider` for dark mode.

```vue
<wd-bubble role="system" content="09:30" />
<wd-bubble :message-id="0" role="user" content="What should I pack for a day hike?" @longpress="onLongpress" />
<wd-bubble message-id="answer" content="Bring water, snacks and a light rain jacket." copyable @copy="onCopy" />
```

Assistant text is selectable by default. User and system messages respond to long presses instead. An explicit `selectable` overrides the role default. Selectable text does not emit `longpress`. Actual selection behavior depends on the platform's text node.

## Component State

Update `content` as fragments arrive, keeping the same message ID. `pending` and `streaming` retain any text, show a loading indicator and hide built-in actions. `stopped` and `error` show distinct icons even without text. `idle` and `done` show no indicator. In these two states, empty or whitespace-only content without a default slot produces no body or built-in actions.

```vue
<script setup lang="ts">
import { ref } from 'vue'

const status = ref<'error' | 'pending'>('error')
</script>

<template>
  <wd-bubble message-id="draft" :status="status" retryable @retry="status = 'pending'" />
</template>
```

`retry` does not change the state on its own. Bind `:retryable="status === 'error'"` to offer retries only on failure.

## Content Form

`content` is plain text, not HTML or Markdown. Use the default slot for a custom renderer and pass `selectable` to the actual `text` nodes. Bubble does not extract text from slots. Use `copy-text` to supply plain text for the copy event.

```vue
<wd-bubble message-id="note" content="Trail tip" copyable copy-text="Trail tip: download an offline map." @copy="onCopy">
  <template #avatar><wd-avatar text="AI" size="small" /></template>
  <template #default="{ content, selectable }">
    <text :selectable="selectable" :user-select="selectable">{{ content }}: download an offline map.</text>
  </template>
</wd-bubble>
```

## Attributes

| Parameter | Description | Type | Default Value |
| --- | --- | --- | --- |
| role | Message role: `user`, `assistant` or `system` | `BubbleRole` | `assistant` |
| content | Plain text. The default slot takes precedence | `string` | `''` |
| status | Controlled state: `idle`, `pending`, `streaming`, `done`, `stopped` or `error` | `BubbleStatus` | `done` |
| message-id | Stable application message ID | `string \| number` | `undefined` |
| selectable | Allow text selection. Defaults to true only for assistant messages | `boolean` | `undefined` |
| copyable | Show the built-in copy action unless the copy text is blank | `boolean` | `false` |
| copy-text | Text for the copy event. An empty string falls back to `content` | `string` | `''` |
| retryable | Show the built-in retry action, not limited to errors | `boolean` | `false` |
| custom-class | External class for the root node | `string` | `''` |
| custom-style | Root style | `string` | `''` |

## Events

| Event | Description | Parameters |
| --- | --- | --- |
| copy | Activate the built-in copy button | `payload: BubbleCopyPayload` |
| retry | Activate the built-in retry button | `payload: BubbleEventPayload` |
| longpress | Long press a non-selectable message body | `payload: BubbleEventPayload, event: unknown` |

`BubbleEventPayload` captures `{ messageId, messageKey, role, content, status }` at the time of the event. `BubbleCopyPayload` adds `text: string`. The second `longpress` argument is the original platform event.

On Web, use Tab to focus a button and Enter or Space to activate it. Bubble ignores delayed events if the message key has changed or the action is no longer available. A status indicator alone does not trigger `longpress` without text or a default slot.

`messageId` retains its original value. `messageKey` distinguishes the number `0` (`business:number:0`) from the string `'0'` (`business:string:0`). Missing IDs, blank strings and non-finite numbers fall back to `fallback:index:0`. In dynamic lists, pass a stable, unique ID for each message and bind a stable outer `:key`. Do not use the single-bubble fallback as a list key.

## Slots

All three slots receive `BubbleSlotProps`: the message snapshot plus `selectable: boolean` and `allowLongpressMenu: boolean`.

| Name | Description |
| --- | --- |
| default | Replace the plain text while keeping the status indicator |
| avatar | Optional avatar. No space is reserved by default |
| actions | Replace built-in actions. Control visibility and handle taps in the slot; it does not emit `copy` or `retry` automatically |

## Methods

`wd-bubble` does not expose instance methods.
