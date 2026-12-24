<template>
  <!-- #ifdef APP-HARMONY -->
  <!-- 静态片段：无交互内容交给原生 rich-text；超宽表格由横向 scroll-view 承接。 -->
  <scroll-view v-if="node.kind === 'static' && node.scrollWidth" class="wd-rich-text__scroll" direction="horizontal" :show-scrollbar="false">
    <rich-text
      :id="rootDomId"
      class="wd-rich-text__static"
      :style="node.style"
      :nodes="node.nativeNodes"
      :selectable="selectable"
      :user-select="selectable"
    />
  </scroll-view>
  <rich-text
    v-else-if="node.kind === 'static'"
    :id="rootDomId"
    class="wd-rich-text__static"
    :style="node.style"
    :nodes="node.nativeNodes"
    :selectable="selectable"
    :user-select="selectable"
  />

  <!-- 行内文字片段 -->
  <wot-rich-text-run v-else-if="node.kind === 'run'" :node="node" />

  <!-- 图片：交互、预览与占位 -->
  <view
    v-else-if="node.kind === 'image'"
    :id="rootDomId"
    :class="['wd-rich-text__image-box', { 'is-loading': !loaded && !failed, 'is-error': failed }]"
    :style="imageBoxStyle"
    @click="handleNativeImageClick"
  >
    <image
      v-if="!failed"
      class="wd-rich-text__image"
      :src="node.src"
      :mode="node.fixedHeight ? 'aspectFit' : 'widthFix'"
      :style="node.imageStyle"
      :lazy-load="lazyLoad"
      @load="handleLoad"
      @error="handleError"
    />
    <image
      v-if="placeholderSrc && failedPlaceholder !== placeholderSrc"
      class="wd-rich-text__image-placeholder"
      :src="placeholderSrc"
      :style="placeholderStyle"
      mode="aspectFit"
      @error="failedPlaceholder = placeholderSrc"
    />
    <text v-if="failed && (!placeholderSrc || failedPlaceholder === placeholderSrc)" class="wd-rich-text__image-state" :style="imageStateStyle">
      {{ node.alt || '×' }}
    </text>
    <text
      v-else-if="!loaded && !failed && (!placeholderSrc || failedPlaceholder === placeholderSrc)"
      class="wd-rich-text__image-state"
      :style="imageStateStyle"
    >
      …
    </text>
  </view>

  <!-- 音视频 -->
  <view v-else-if="node.kind === 'media'" :id="rootDomId" class="wd-rich-text__media-wrap">
    <wot-rich-text-media :node="node" />
  </view>

  <!-- 交互表格 -->
  <view v-else-if="node.kind === 'table'" :id="rootDomId" class="wd-rich-text__table-wrap">
    <wot-rich-text-table :node="node" />
  </view>

  <!-- 需要交互或定位的块级元素 -->
  <view v-else :id="rootDomId" :class="['wd-rich-text__element', 'wd-rich-text__' + node.name]" :style="node.style" @click="handleNativeBlockClick">
    <template v-for="child in node.children" :key="child.id">
      <wot-rich-text-run v-if="child.kind === 'run'" :node="child" />
      <wot-rich-text-node v-else :node="child" />
    </template>
  </view>
  <!-- #endif -->
  <!-- #ifndef APP-HARMONY -->
  <!-- 静态片段：无交互内容交给原生 rich-text；超宽表格由横向 scroll-view 承接。 -->
  <scroll-view v-if="node.kind === 'static' && node.scrollWidth" class="wd-rich-text__scroll" direction="horizontal" :show-scrollbar="false">
    <rich-text
      :id="rootDomId"
      class="wd-rich-text__static"
      :style="node.style"
      :nodes="node.nativeNodes"
      :selectable="selectable"
      :user-select="selectable"
    />
  </scroll-view>
  <rich-text
    v-else-if="node.kind === 'static'"
    :id="rootDomId"
    class="wd-rich-text__static"
    :style="node.style"
    :nodes="node.nativeNodes"
    :selectable="selectable"
    :user-select="selectable"
  />

  <!-- 行内文字片段 -->
  <wot-rich-text-run v-else-if="node.kind === 'run'" :node="node" />

  <!-- 图片：交互、预览与占位 -->
  <view
    v-else-if="node.kind === 'image'"
    :id="rootDomId"
    :class="['wd-rich-text__image-box', { 'is-loading': !loaded && !failed, 'is-error': failed }]"
    :style="imageBoxStyle"
    @click.stop="handleImage"
  >
    <image
      v-if="!failed"
      class="wd-rich-text__image"
      :src="node.src"
      :mode="node.fixedHeight ? 'aspectFit' : 'widthFix'"
      :style="node.imageStyle"
      :lazy-load="lazyLoad"
      @load="handleLoad"
      @error="handleError"
    />
    <image
      v-if="placeholderSrc && failedPlaceholder !== placeholderSrc"
      class="wd-rich-text__image-placeholder"
      :src="placeholderSrc"
      :style="placeholderStyle"
      mode="aspectFit"
      @error="failedPlaceholder = placeholderSrc"
    />
    <text v-if="failed && (!placeholderSrc || failedPlaceholder === placeholderSrc)" class="wd-rich-text__image-state" :style="imageStateStyle">
      {{ node.alt || '×' }}
    </text>
    <text
      v-else-if="!loaded && !failed && (!placeholderSrc || failedPlaceholder === placeholderSrc)"
      class="wd-rich-text__image-state"
      :style="imageStateStyle"
    >
      …
    </text>
  </view>

  <!-- 音视频 -->
  <view v-else-if="node.kind === 'media'" :id="rootDomId" class="wd-rich-text__media-wrap">
    <wot-rich-text-media :node="node" />
  </view>

  <!-- 交互表格 -->
  <view v-else-if="node.kind === 'table'" :id="rootDomId" class="wd-rich-text__table-wrap">
    <wot-rich-text-table :node="node" />
  </view>

  <!-- 需要交互或定位的块级元素 -->
  <view v-else :id="rootDomId" :class="['wd-rich-text__element', 'wd-rich-text__' + node.name]" :style="node.style" @click.stop="handleBlockLink">
    <template v-for="child in node.children" :key="child.id">
      <wot-rich-text-run v-if="child.kind === 'run'" :node="child" />
      <wot-rich-text-node v-else :node="child" />
    </template>
  </view>
  <!-- #endif -->
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, inject, onBeforeUnmount, onMounted, ref, type PropType } from 'vue'
import { measureAnchorRect } from '../anchor'
import { createRichTextDomId } from '../ids'
import WotRichTextRun from './wot-rich-text-run.vue'
import WotRichTextMedia from './wot-rich-text-media.vue'
import WotRichTextTable from './wot-rich-text-table.vue'
import { richTextContextKey, type RichTextRenderNode } from '../types'
// 小程序编译器需要显式自引用导入，才能生成递归组件的 usingComponents 注册。
// #ifdef MP
import WotRichTextNode from './wot-rich-text-node.vue'
// #endif

/**
 * 递归渲染块级节点。每个节点在自己的组件作用域内注册锚点测量，
 * 不使用父级跨组件 id 查询，也不读取实例私有字段。
 */
const props = defineProps({ node: { type: Object as PropType<RichTextRenderNode>, required: true } })
const context = inject(richTextContextKey)
const instance = getCurrentInstance()
const prefix = createRichTextDomId('wd-rt-node')
const rootDomId = computed(() => (props.node.kind === 'run' ? undefined : `${prefix}-root`))
const selectable = computed(() => context?.selectable() ?? false)
const lazyLoad = computed(() => context?.lazyLoad() ?? false)
const theme = computed(() => context?.theme())
const imageBoxStyle = computed(() => {
  const node = props.node
  if (node.kind !== 'image') return ''
  return !loaded.value || failed.value ? `${node.style}min-height:${theme.value?.imageStateMinHeight || '48px'};` : node.style
})
const placeholderStyle = computed(() => `background-color:${theme.value?.imageStateBg || '#F2F3F5FF'};`)
const imageStateStyle = computed(
  () =>
    `position:absolute;top:0;right:0;bottom:0;left:0;text-align:center;background-color:${theme.value?.imageStateBg || '#F2F3F5FF'};color:${
      theme.value?.imageStateColor || '#4E5369FF'
    };font-size:${theme.value?.fontSize || '14px'};line-height:${theme.value?.lineHeight || '23.8px'};`
)
const failedPlaceholder = ref('')
const loaded = ref(false)
const failed = ref(false)
const placeholderSrc = computed(() => (failed.value ? context?.errorImage() || '' : !loaded.value ? context?.loadingImage() || '' : ''))
let disposed = false
let unregisterAnchor: (() => void) | undefined

onMounted(() => {
  const anchorId = props.node.kind === 'run' ? undefined : props.node.anchorId
  const domId = rootDomId.value
  if (anchorId && domId) {
    unregisterAnchor = context?.registerAnchor(anchorId, () => measureAnchorRect(domId, instance?.proxy))
  }
  if (props.node.kind === 'image' && !props.node.src) handleError()
})
onBeforeUnmount(() => {
  disposed = true
  unregisterAnchor?.()
  unregisterAnchor = undefined
})

/** 链接块的整体点击；子节点停止冒泡后不会重复上报。 */
function handleBlockLink() {
  if (disposed) return
  const node = props.node
  if (node.kind === 'block' && node.href) context?.linkClick({ href: node.href })
}

/** 链接优先触发链接事件，避免图片预览与导航重复执行。 */
function handleImage() {
  const node = props.node
  if (disposed || failed.value || node.kind !== 'image') return
  if (node.href) context?.linkClick({ href: node.href })
  else context?.imageClick({ src: node.src, index: node.imageIndex })
}

/** 只接受平台上报的实际像素尺寸；native 与 H5 image 都从 detail 读取。 */
function handleLoad(payload: unknown) {
  const node = props.node
  if (disposed || failed.value || loaded.value || node.kind !== 'image') return
  loaded.value = true
  const event = payload as {
    detail?: { width?: number | string; height?: number | string }
    target?: { naturalWidth?: number; naturalHeight?: number } | null
  }
  const width = Number(event?.detail?.width ?? event?.target?.naturalWidth ?? 0)
  const height = Number(event?.detail?.height ?? event?.target?.naturalHeight ?? 0)
  context?.imageLoad({ src: node.src, index: node.imageIndex, width, height })
}

/** 单次失败只上报一次；内容更新会重新创建图片节点。 */
function handleError() {
  const node = props.node
  if (disposed || failed.value || node.kind !== 'image') return
  failed.value = true
  context?.imageError({ src: node.src, index: node.imageIndex })
}
// #ifdef APP-HARMONY
function handleNativeImageClick(event: { stopPropagation: () => void }) {
  event.stopPropagation()
  handleImage()
}
function handleNativeBlockClick(event: { stopPropagation: () => void }) {
  event.stopPropagation()
  handleBlockLink()
}
// #endif
</script>

<style lang="scss">
@use '../index.scss';
</style>
