<template>
  <text :style="node.style" :selectable="selectable">
    <template v-for="segment in node.segments" :key="segment.id">
      <!-- #ifdef APP-HARMONY -->
      <text
        :id="segmentDomId(segment)"
        :class="segment.href ? 'wd-rich-text__link-text' : 'wd-rich-text__text'"
        :style="segmentStyle(segment)"
        @click="handleNativeSegmentClick($event, segment)"
      >
        {{ segment.text }}
      </text>
      <!-- #endif -->
      <!-- #ifndef APP-HARMONY -->
      <text
        :id="segmentDomId(segment)"
        :class="segment.href ? 'wd-rich-text__link-text' : 'wd-rich-text__text'"
        :style="segmentStyle(segment)"
        @click.stop="handleSegment(segment)"
      >
        {{ segment.text }}
      </text>
      <!-- #endif -->
    </template>
  </text>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, inject, onBeforeUnmount, onMounted, type PropType } from 'vue'
import { measureAnchorRect } from '../anchor'
import { createRichTextDomId } from '../ids'
import { richTextContextKey, type RichTextRunNode, type RichTextTextSegment } from '../types'

/**
 * 行内文字片段：原生 text 不能承载自定义组件，因此把嵌套行内样式合并成扁平片段。
 * 每个片段显式输出颜色、字号和行高，不依赖父 view 的文本继承。
 */
const props = defineProps({ node: { type: Object as PropType<RichTextRunNode>, required: true } })
const context = inject(richTextContextKey)
const instance = getCurrentInstance()
const prefix = createRichTextDomId('wd-rt-run')
const selectable = computed(() => context?.selectable() ?? false)
let unregister: (() => void)[] = []

function segmentStyle(segment: RichTextTextSegment): string {
  return segment.br ? `${segment.style}white-space:pre;` : segment.style
}

function segmentDomId(segment: RichTextTextSegment): string | undefined {
  return segment.anchorId ? `${prefix}-${segment.id}` : undefined
}

onMounted(() => {
  for (const segment of props.node.segments) {
    const domId = segmentDomId(segment)
    if (!segment.anchorId || !domId) continue
    const remove = context?.registerAnchor(segment.anchorId, () => measureAnchorRect(domId, instance?.proxy))
    if (remove) unregister.push(remove)
  }
})
onBeforeUnmount(() => {
  unregister.forEach((remove) => remove())
  unregister = []
})

// #ifdef APP-HARMONY
/** 保留停止冒泡语义，避免当前鸿蒙 Vapor 的 .stop 回调保留链。 */
function handleNativeSegmentClick(event: { stopPropagation: () => void }, segment: RichTextTextSegment) {
  event.stopPropagation()
  handleSegment(segment)
}
// #endif

function handleSegment(segment: RichTextTextSegment) {
  if (segment.href) context?.linkClick({ href: segment.href })
}
</script>

<style lang="scss">
@use '../index.scss';
</style>
