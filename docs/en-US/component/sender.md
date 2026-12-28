# Sender

Edit a multiline draft and switch between sending and stopping generation. **Wave 1 draft:** the API may change. Source and a standalone example are available, but package exports, global types, catalog entries and demo routes are not registered. The examples assume a local `WdSender` import as in `uni-app/src/subPages/sender/Index.vue`.

## Controlled input

Each current textarea input notification emits `update:modelValue` once, followed by `input` once, both with the raw string. Mounting and parent updates are silent. Empty and whitespace-only drafts cannot be submitted. Valid text retains leading and trailing spaces and line breaks. The parent decides when to clear the draft and when generation starts or ends.

H5 may combine rapid edits into one input notification. If you press Enter or click Send before it arrives, Sender waits for the parent to accept the exact text in the same update cycle. It does not send the previous draft or unconfirmed text. A new edit, a rejected or replaced draft, starting generation or disabling input cancels the pending submission. Multiple triggers in one update cycle emit at most one `submit`.

On H5, once the parent clears or replaces the draft, you can edit the new value immediately, even during generation. Intermediate IME composition text does not trigger `update:modelValue` or `input`.

```vue
<template>
  <wd-sender v-model="draft" :loading="loading" placeholder="Ask a question" @submit="submit" @stop="loading = false" />
  <text>{{ lastMessage }}</text>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const draft = ref('')
const lastMessage = ref('')
const loading = ref(false)

function submit({ value }: { value: string }) {
  lastMessage.value = value
  draft.value = ''
  loading.value = true
}
</script>
```

While `loading`, the primary button emits only `stop`, even with an empty draft. Editing, attachment and voice remain available. Both disabled and read-only modes block editing, submitting, stopping, attachments and voice.

Sender's own `disabled` always takes precedence when `true`. Otherwise an explicit `FormItem.disabled` (including `false`) overrides `Form.disabled`. The `attachment` slot receives the effective disabled state.

## Attachment and voice

```vue
<wd-sender v-model="draft" :show-voice="false" :max-height="88" :safe-area-bottom="16" @attachment="onAttachment">
  <template #attachment>
    <wd-icon name="folder-add" :size="22" />
  </template>
</wd-sender>
```

The `attachment` slot replaces the button content only. It receives `{ disabled, readonly, loading }`. Do not nest interactive controls. The `attachment` event reports `album`, `camera`, `file` and `fileDegraded` in `capabilities`. Classic has a default file route on H5 and WeChat Mini Programs only; App and Alipay Mini Programs use degraded defaults. `basis: 'conservative-route-default'`, `permission: 'runtime-managed'` and `runtimeVerified: false` mean these are conservative routing hints, not API probes or granted permissions. Handle cancellation, denial and missing APIs in the host.

Sender does not pick or upload files, record audio, access the network, call a model, manage messages or streams, or persist sessions. For async work, use the shared `createAiGenerationGuard()`: call `next()` for each generation and check `isCurrent(token)` before writing results. Call `invalidate()` on stop, session change, data reset and unmount. The helper is not yet exported at package level.

## Keyboard and safe area

The compact `wd-textarea` expands on focus and grows with the text, scrolling internally at `max-height`. On H5, Enter submits and Shift + Enter inserts a line break. IME selection, key repeats and a second `confirm` do not submit again. Other targets use `confirm` for the current controlled draft and ignore marked IME events.

Sender disables native `adjust-position`. Only the focused instance handles keyboard avoidance. Outside H5, the current `focus` event supplies the initial keyboard height. Each `keyboardheightchange` replaces the previous height. H5 also measures actual overlap when `visualViewport` is available. If the textarea quickly regains and loses focus, Sender forwards only the last `blur` so an earlier notification cannot reset the keyboard height prematurely. Following `computeAiKeyboardBottomInset`, the keyboard replaces the safe area rather than adding to it. Hiding the keyboard or blurring restores `safe-area-bottom`. **Do not reserve keyboard height or the bottom safe area twice.** Leave the prop at `0` if the host already handles the safe area.

## Attributes

| Name | Description | Type | Default |
| --- | --- | --- | --- |
| v-model / model-value | Controlled draft | string | `''` |
| placeholder | Hint describing what to enter | string | `''` |
| disabled | Disable input and all actions | boolean | `false` |
| read-only / readonly | Read-only if either spelling is true | boolean | `false` |
| loading | Switch the primary button to stop | boolean | `false` |
| max-height | Input limit in px or a platform-supported length. Invalid numbers fall back to 120px | number / string | `120` |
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

Classic uses local `--wot-sender-*` variables backed by Wot tokens. Global theme registration, localization of the Chinese action labels and demo registration are pending. Logic checks are not H5 acceptance. Viewport, IME, scrolling, screen reader and platform keyboard behavior still require real-platform testing.
