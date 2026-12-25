import { computed, onBeforeUnmount, shallowRef, watch } from 'vue'
import { createAiGenerationGuard } from '../../common/ai-contract'
import { useGlobalConfig } from '../../composables/use-global-config'
import { resolveRichTextTheme } from '../wd-rich-text/local-tokens'
import { richTextLimits } from '../wd-rich-text/limits'
import type { RichTextError } from '../wd-rich-text/types'
import { createPreview, fallback, type Snapshot } from './markdown'
import type { MarkdownError, MarkdownProps } from './types'

export function useMarkdown(props: MarkdownProps, report: (error: MarkdownError) => void) {
  const guard = createAiGenerationGuard()
  const snapshot = shallowRef<Snapshot>({ blocks: [], plain: '', truncated: false })
  const { tokens } = useGlobalConfig()
  const theme = computed(() => resolveRichTextTheme(tokens.value))
  let preview = createPreview(theme.value)
  let timer: ReturnType<typeof setTimeout> | undefined
  let published = ''

  function cancel() {
    guard.invalidate()
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
  }

  function publish() {
    published = props.content.slice(0, richTextLimits.input + 1)
    const next = preview(published, props.streaming)
    snapshot.value = next
    if (next.reason) report({ source: 'parse', code: next.reason, truncated: next.truncated })
  }

  watch(
    [() => props.content, () => props.streaming, () => props.streamKey, () => props.highlighter, theme],
    ([content, streaming, key, highlighter, currentTheme], [oldContent, wasStreaming, oldKey, oldHighlighter, oldTheme]) => {
      const append =
        oldContent !== undefined &&
        streaming &&
        wasStreaming &&
        key === oldKey &&
        highlighter === oldHighlighter &&
        currentTheme === oldTheme &&
        content.startsWith(oldContent)
      if (!append || content.length > richTextLimits.input) {
        cancel()
        preview = createPreview(currentTheme, highlighter)
        publish()
      } else if (timer === undefined) {
        const generation = guard.next()
        timer = setTimeout(() => {
          if (!guard.isCurrent(generation)) return
          timer = undefined
          publish()
        }, 48)
      }
    },
    { immediate: true }
  )
  onBeforeUnmount(cancel)

  function onError(error: RichTextError, offset: number) {
    if (error.source === 'parse') {
      const code = error.code || 'OUTPUT_LIMIT'
      snapshot.value = fallback(published, code)
      report({ source: 'parse', code, truncated: snapshot.value.truncated })
    } else if (error.source === 'image') report({ ...error, index: offset + error.index })
  }

  return { snapshot, onError }
}
