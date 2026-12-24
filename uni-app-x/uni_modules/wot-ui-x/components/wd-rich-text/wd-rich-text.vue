<template>
  <view :class="['wd-rich-text', { 'is-selectable': props.selectable }, props.customClass]" :style="rootStyle">
    <template v-for="node in compiled.nodes" :key="`${revision}-${node.id}`">
      <wot-rich-text-node :node="node" />
    </template>
    <slot v-if="!compiled.nodes.length" />
  </view>
</template>

<script setup lang="ts">
import { onHide } from '@dcloudio/uni-app'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUnmounted, provide, ref, shallowRef, watch } from 'vue'
import WotRichTextNode from './render/wot-rich-text-node.vue'
import { RichTextParseError } from './limits'
import { getPlainText, parseHtml } from './parser'
import { canPreviewImage, resolveResourceUrl } from './resource'
import { compileRichText } from './transform'
import { readPageScrollTop, scrollPageTo } from './anchor'
import { resolveRichTextTheme } from './local-tokens'
import { stripStyleProperty } from './table-view'
import { useGlobalConfig } from '../../composables/use-global-config'
import {
  richTextContextKey,
  richTextProps,
  type RichTextAnchorOptions,
  type RichTextAnchorRect,
  type RichTextCompiled,
  type RichTextError,
  type RichTextExpose,
  type RichTextHeading,
  type RichTextImageClick,
  type RichTextImageLoad,
  type RichTextLinkClick,
  type RichTextLoad,
  type RichTextInputNode,
  type RichTextMediaController,
  type RichTextMediaEvent,
  type RichTextMediaTimeUpdate
} from './types'

declare const uni: {
  previewImage?: (options: { urls: string[]; current?: number }) => void
}

defineOptions({ name: 'wd-rich-text', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(richTextProps)
const scope = getCurrentInstance()?.proxy
const emit = defineEmits<{
  'image-click': [event: RichTextImageClick]
  'image-load': [event: RichTextImageLoad]
  'link-click': [event: RichTextLinkClick]
  load: [event: RichTextLoad]
  error: [event: RichTextError]
  'media-play': [event: RichTextMediaEvent]
  'media-pause': [event: RichTextMediaEvent]
  'media-ended': [event: RichTextMediaEvent]
  'media-timeupdate': [event: RichTextMediaTimeUpdate]
}>()
const { tokens: themeTokens } = useGlobalConfig()
const theme = computed(() => resolveRichTextTheme(themeTokens.value, props.customStyle))
const revision = ref(0)
const compiled = shallowRef<RichTextCompiled>({ nodes: [], images: [], previewImages: [], headings: [] })
let plainText = ''
// 仅缓存当前内容；展示编译使用派生节点，不修改这棵解析树。
let parsedNodes: RichTextInputNode[] = []
let parsedContent = ''
let parsedOptions = ''
let parsedText = ''
let disposed = false
let resolveMounted: () => void = () => {}
const mounted = new Promise<void>((resolve) => {
  resolveMounted = resolve
})
onMounted(resolveMounted)
const anchors = new Map<string, () => Promise<RichTextAnchorRect>>()
const media = new Map<string, RichTextMediaController>()
let scrollOperation = 0
let cancelScrollWait: (() => void) | undefined

onHide(() => {
  pauseMedia()
})

/** 根节点只保留真实排版声明；组件定制变量已解析成具体值，不再输出给渲染引擎。 */
const rootStyle = computed(() => {
  const typography = `color:${theme.value.color};font-size:${theme.value.fontSize};line-height:${theme.value.lineHeight};`
  let custom = props.customStyle.replace(/(^|;)\s*--wot-rich-text-[\w-]+\s*:[^;]*/g, '')
  // 字号与行高已由主题层换算，避免原始 em/rem 再覆盖解析后的原生声明。
  // #ifdef APP
  custom = stripStyleProperty(stripStyleProperty(custom, 'font-size'), 'line-height')
  // #endif
  return `${typography}${custom}`
})

onBeforeUnmount(() => {
  disposed = true
  resolveMounted()
  anchors.clear()
  media.clear()
  cancelScrollWait?.()
  cancelScrollWait = undefined
  parsedNodes = []
  parsedContent = ''
  parsedOptions = ''
  parsedText = ''
})

onUnmounted(() => {
  // 子节点清理后再释放展示树，避免外部原生回调暂留组件时连带保留整篇数据。
  plainText = ''
  compiled.value = { nodes: [], images: [], previewImages: [], headings: [] }
  // #ifdef APP-HARMONY
  // 同步浅引用的延迟旧值；仅使用公开 value，不触及运行时私有缓存。
  void compiled.value
  // #endif
})

/** 返回当前标题目录的副本；未启用锚点时为空。 */
function getHeadings(): RichTextHeading[] {
  return compiled.value.headings.map((heading) => ({ ...heading }))
}

/** 获取相对视口的位置。调用时等待节点更新；过期查询会拒绝。 */
async function getAnchorRect(id: string): Promise<RichTextAnchorRect> {
  await nextTick()
  if (disposed || !props.enableAnchor) throw new Error('Anchors are unavailable')
  const currentRevision = revision.value
  const measure = anchors.get(id)
  if (!measure) throw new Error(`Anchor not found: ${id}`)
  const rect = await measure()
  if (disposed || revision.value !== currentRevision) throw new Error('Content changed while locating anchor')
  return rect
}

/** 滚动结束后再测量一次，修正动画期间图片等内容引起的位置变化。 */
async function scrollToAnchor(id: string, options: RichTextAnchorOptions = {}): Promise<void> {
  const { offset = 0, duration = 300 } = options
  if (!Number.isFinite(offset) || !Number.isFinite(duration) || duration < 0) throw new Error('Invalid anchor scroll options')
  const operation = ++scrollOperation
  cancelScrollWait?.()
  cancelScrollWait = undefined
  const currentRevision = revision.value
  const assertCurrent = () => {
    if (disposed || currentRevision !== revision.value || operation !== scrollOperation) throw new Error('Anchor scroll was interrupted')
  }
  const [rect, scrollTop] = await Promise.all([getAnchorRect(id), readPageScrollTop(undefined, scope)])
  assertCurrent()
  await scrollPageTo(scrollTop + rect.top - offset, duration)
  assertCurrent()
  // 平台 success 只表示接收滚动指令；动画结束后再作一次校正。
  if (duration) {
    await new Promise<void>((resolve) => {
      const done = () => {
        clearTimeout(timer)
        if (cancelScrollWait === done) cancelScrollWait = undefined
        resolve()
      }
      const timer = setTimeout(done, duration)
      cancelScrollWait = done
    })
  }
  assertCurrent()
  const [latest, latestScrollTop] = await Promise.all([getAnchorRect(id), readPageScrollTop(undefined, scope)])
  assertCurrent()
  if (Math.abs(latest.top - offset) > 1) await scrollPageTo(latestScrollTop + latest.top - offset, 0)
  assertCurrent()
}

/** 重复或缺失 ID 不选择任意一个媒体，避免控制错误的播放器。 */
function findMedia(id: string) {
  if (disposed || !id) return
  const matches = [...media.values()].filter((controller) => controller.id === id)
  return matches.length === 1 ? matches[0] : undefined
}
/** 向唯一匹配的媒体发送播放指令；返回值不代表资源已就绪或实际开始播放。 */
function playMedia(id: string): boolean {
  return findMedia(id)?.play() ?? false
}
/** 暂停当前组件内的音视频，供页面隐藏时调用。 */
function pauseMedia(id?: string): boolean {
  if (id !== undefined) return findMedia(id)?.pause() ?? false
  let accepted = false
  media.forEach((controller) => {
    if (controller.pause()) accepted = true
  })
  return accepted
}
/** 将非负有限秒数传给指定媒体，由平台处理超出时长或资源未就绪的情况。 */
function seekMedia(id: string, seconds: number): boolean {
  if (!Number.isFinite(seconds) || seconds < 0) return false
  return findMedia(id)?.seek(seconds) ?? false
}

/** 按映射内容监听，避免父组件重建等值内联对象时重置图片和媒体。 */
function serializeStyleMap(value: Record<string, string>) {
  return JSON.stringify(
    Object.keys(value)
      .sort()
      .map((key) => [key, value[key]])
  )
}

/** 解析内容；主题变化只重算样式，不重复上报内容加载结果。 */
async function rebuild(content: string, reportLoad: boolean) {
  if (disposed) return
  const currentRevision = reportLoad ? ++revision.value : revision.value
  if (reportLoad) {
    anchors.clear()
    media.clear()
    cancelScrollWait?.()
    cancelScrollWait = undefined
  }
  let error: RichTextError | undefined
  try {
    const options = JSON.stringify([
      props.baseUrl,
      props.allowDataImage,
      props.enableAnchor,
      serializeStyleMap(props.tagStyle),
      serializeStyleMap(props.classStyles)
    ])
    if (content !== parsedContent || options !== parsedOptions) {
      // 先解析成功再替换缓存；失败不能让旧内容在主题更新时重新出现。
      const nodes = parseHtml(content, props)
      const text = getPlainText(nodes)
      parsedNodes = nodes
      parsedContent = content
      parsedOptions = options
      parsedText = text
    }
    plainText = parsedText
    compiled.value = compileRichText(parsedNodes, { enableAnchor: props.enableAnchor, theme: theme.value })
  } catch (cause) {
    compiled.value = { nodes: [], images: [], previewImages: [], headings: [] }
    plainText = ''
    error = {
      source: 'parse',
      message: cause instanceof Error ? cause.message : String(cause),
      ...(cause instanceof RichTextParseError ? { code: cause.code } : {})
    }
  }
  if (!reportLoad) return
  await mounted
  await nextTick()
  // 连续更新内容时，不上报已被替换内容的加载结果。
  if (disposed || currentRevision !== revision.value) return
  if (error) emit('error', error)
  else emit('load', { imageCount: compiled.value.images.length })
}

watch(
  [
    () => props.content,
    () => props.baseUrl,
    () => props.allowDataImage,
    () => props.enableAnchor,
    () => serializeStyleMap(props.tagStyle),
    () => serializeStyleMap(props.classStyles)
  ],
  ([content]) => {
    void rebuild(typeof content === 'string' ? content : '', true)
  },
  { immediate: true }
)

/** 主题或 customStyle 改变只影响排版；媒体与锚点实例保持，不重复触发 load。 */
watch([() => JSON.stringify(themeTokens.value), () => props.customStyle], () => {
  void rebuild(props.content, false)
})

provide(richTextContextKey, {
  theme: () => theme.value,
  selectable: () => props.selectable,
  lazyLoad: () => props.lazyLoad,
  loadingImage: () => resolveResourceUrl(props.loadingImage, props.baseUrl, props.allowDataImage),
  errorImage: () => resolveResourceUrl(props.errorImage, props.baseUrl, props.allowDataImage),
  imageLoad: (event) => emit('image-load', event),
  registerAnchor: (id, measure) => {
    anchors.set(id, measure)
    return () => {
      if (anchors.get(id) === measure) anchors.delete(id)
    }
  },
  imageClick: (event) => {
    const images = compiled.value.previewImages
    const previewSrc = images[event.index] || ''
    const enabled = props.previewImage
    emit('image-click', event)
    if (enabled && canPreviewImage(previewSrc) && typeof uni !== 'undefined' && typeof uni.previewImage === 'function') {
      uni.previewImage({ urls: images.filter(canPreviewImage), current: images.slice(0, event.index).filter(canPreviewImage).length })
    }
  },
  linkClick: (event) => emit('link-click', event),
  imageError: (event) => emit('error', { source: 'image', ...event }),
  registerMedia: (id, controller) => {
    media.set(id, controller)
    return () => {
      if (media.get(id) === controller) media.delete(id)
    }
  },
  mediaEvent: (id, event, detail) => {
    if (event === 'play') {
      media.forEach((controller, otherId) => {
        if (otherId !== id) controller.pause()
      })
      emit('media-play', detail)
    } else if (event === 'pause') emit('media-pause', detail)
    else emit('media-ended', detail)
  },
  mediaTimeUpdate: (event) => emit('media-timeupdate', event),
  mediaError: (event) => emit('error', event)
})
defineExpose<RichTextExpose>({ getText: () => plainText, playMedia, pauseMedia, seekMedia, getHeadings, getAnchorRect, scrollToAnchor })
</script>

<style lang="scss">
@use './index.scss';
</style>
