# Sender

A multiline message composer for uni-app x Vapor. **Wave 1 draft:** the public API may change. Source and a standalone example are available, but package exports, global types, catalog entries and the demo route are not registered. Import `WdSender` locally as in `uni-app-x/pages/sender/index.uvue`.

## Controlled input

Each edit emits `update:modelValue` once, then `input` once, both with the raw string. Mounting and parent updates are silent. Empty and whitespace-only drafts cannot be submitted. Valid text retains spaces and line breaks. Keyboard and button actions in the same update cycle emit at most one `submit`. The parent decides when to clear the draft and when generation starts or ends.

```vue
<template>
  <wd-sender v-model="draft" :loading="loading" placeholder="Ask a question" @submit="submit" @stop="loading = false" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import WdSender from '../../uni_modules/wot-ui-x/components/wd-sender/wd-sender.vue'

const draft = ref('')
const loading = ref(false)

function submit({ value }: { value: string }) {
  if (!value.trim()) return
  draft.value = ''
  loading.value = true
}
</script>
```

During generation the primary button emits only `stop`, even with an empty draft. You can still edit the next draft and use the attachment and voice buttons. Disabled and read-only modes both block editing, submitting, stopping, attachments and voice.

Sender's own `disabled` always takes precedence when `true`. Otherwise an explicit `FormItem.disabled` (including `false`) overrides `Form.disabled`. The `attachment` slot receives the effective disabled state.

## Attachment and voice

```vue
<wd-sender v-model="draft" :show-voice="false" :max-height="88" :safe-area-bottom="16" @attachment="onAttachment">
  <template #attachment>
    <wd-icon name="folder-add" :size="22" />
  </template>
</wd-sender>
```

The `attachment` slot replaces the visual content only and receives `{ disabled, readonly, loading }`. A sibling native leaf button handles the click. Do not nest interactive controls in this slot.

The `attachment` event reports `album`, `camera`, `file` and `fileDegraded` in `capabilities`. X has default file routes for Web, WeChat Mini Programs and App. Alipay Mini Programs use degraded defaults. `basis: 'conservative-route-default'`, `permission: 'runtime-managed'` and `runtimeVerified: false` indicate conservative routing hints, not runtime API checks or granted permissions. Handle cancellation, denial and missing APIs in the host.

Sender does not pick or upload files, record audio, access the network, call a model, manage messages or streams, or persist sessions. For async work use the shared `createAiGenerationGuard()`: call `next()` for each generation and check `isCurrent(token)` before writing results. Call `invalidate()` on stop, session change, data reset and unmount. The helper is not yet exported at package level.

## Keyboard and safe area

The compact `wd-textarea` expands on focus and grows with the text. A vertical `scroll-view` handles overflow at `max-height`. On Web, Enter submits and Shift + Enter inserts a line break. IME selection, key repeats and a second `confirm` do not submit again. Other targets use `confirm` for the current controlled draft and ignore marked IME events.

Sender passes `adjust-position=false` to the textarea. Only the focused instance handles keyboard avoidance. Outside Web, the current `focus` event supplies the initial keyboard height. Each `keyboardheightchange` replaces the previous height. Web also measures the actual overlap when `visualViewport` is available. Following `computeAiKeyboardBottomInset`, keyboard height replaces the safe area rather than adding to it. Hiding the keyboard or blurring restores `safe-area-bottom`. **Do not reserve keyboard height or the bottom safe area twice.** Leave the prop at `0` if the host already handles the safe area.

## Attributes

| Name | Description | Type | Default |
| --- | --- | --- | --- |
| v-model / model-value | Controlled draft | string | `''` |
| placeholder | Hint describing what to enter | string | `''` |
| disabled | Disable input and all actions | boolean | `false` |
| read-only / readonly | Read-only if either spelling is true | boolean | `false` |
| loading | Switch the primary button to stop | boolean | `false` |
| max-height | Input limit, preferably a number in px. String support varies by platform. Invalid numbers fall back to 120px | number / string | `120` |
| safe-area-bottom | Bottom safe area supplied by the host, in px | number | `0` |
| show-attachment | Show the attachment button and slot | boolean | `true` |
| show-voice | Show the voice button | boolean | `true` |
| custom-class | Root class | string | `''` |
| custom-style | Root style; avoid overriding padding-bottom | string | `''` |

## Events

| Name | Description | Payload |
| --- | --- | --- |
| update:modelValue | Request a draft update | `string` |
| input | Raw input | `string` |
| submit | Request to send the current draft | `{ value: string }` |
| stop | Request to stop, with the current draft rather than the last submission | `{ value: string }` |
| attachment | Request to choose an attachment | `{ capabilities: AiAttachmentCapabilities }` |
| voice | Voice input intent | `{ intent: 'voice' }` |
| focus / blur / keyboardheightchange | Original textarea event details | `detail` |

## Integration status

The prototype reads concrete values from `WOT_AI_DESIGN_TOKEN_MAP` and the active Wot theme tokens. Component roles, Provider mapping, `pnpm build:x-roles`, localization of the Chinese action labels and demo registration are pending. Logic or Vue adapter checks are not Vapor compilation or device acceptance. Web viewport, IME, scrolling, screen reader and platform keyboard behavior still require real-platform testing.
