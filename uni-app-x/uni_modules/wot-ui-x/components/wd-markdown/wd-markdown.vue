<template>
  <view :class="['wd-markdown', props.customClass]" :style="props.customStyle">
    <view v-for="(block, index) in snapshot.blocks" :key="index" class="wd-markdown__block">
      <wd-rich-text
        v-if="block.kind === 'rich'"
        :content="block.html"
        :selectable="props.selectable"
        :preview-image="false"
        @link-click="emit('link-click', $event)"
        @image-click="onImage($event, block.imageOffset)"
        @error="onError($event, block.imageOffset)"
      />
      <view v-else class="wd-markdown__code" :style="codeStyle">
        <view class="wd-markdown__bar" :style="`min-height:${tokens['n-40']};`">
          <text class="wd-markdown__language" :style="textStyle('comment')">{{ block.language }}</text>
          <view
            v-if="block.closed"
            class="wd-markdown__copy"
            :style="copyStyle"
            @click.stop="emit('copy', { code: block.text, language: block.language })"
          >
            <wd-icon name="copy" :color="tokens['text-secondary']" />
          </view>
        </view>
        <text class="wd-markdown__source" :style="textStyle()" :selectable="props.selectable">
          <text v-for="(token, position) in block.tokens" :key="position" :style="textStyle(token.type)">{{ token.text }}</text>
        </text>
      </view>
    </view>
    <text v-if="snapshot.plain" class="wd-markdown__plain" :style="textStyle()" :selectable="props.selectable">{{ snapshot.plain }}</text>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useGlobalConfig } from '../../composables/use-global-config'
import WdRichText from '../wd-rich-text/wd-rich-text.vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import type { RichTextImageClick, RichTextLinkClick } from '../wd-rich-text/types'
import { markdownProps, type MarkdownCopy, type MarkdownError } from './types'
import { useMarkdown } from './use-markdown'

defineOptions({ name: 'wd-markdown', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(markdownProps)
const emit = defineEmits<{
  'link-click': [event: RichTextLinkClick]
  'image-click': [event: RichTextImageClick]
  copy: [event: MarkdownCopy]
  error: [event: MarkdownError]
}>()
const { snapshot, onError } = useMarkdown(props, (error) => emit('error', error))
const { tokens } = useGlobalConfig()
const codeStyle = computed(() => {
  const theme = tokens.value
  const gap = theme['n-12']
  return `background-color:${theme['filled-content']};border-radius:${theme['radius-large']};padding:0 ${gap} ${gap};margin-bottom:${gap};`
})
const copyStyle = computed(() => `width:${tokens.value['n-40']};height:${tokens.value['n-40']};`)

function textStyle(type = '') {
  const theme = tokens.value
  const color =
    type === 'keyword'
      ? theme['primary-6']
      : type === 'string'
      ? theme['success-main']
      : type === 'comment'
      ? theme['text-secondary']
      : theme['text-main']
  return `color:${color};font-size:${theme['typography-body-size-main']};line-height:${theme['typography-body-line-height-size-extra-large']};`
}

function onImage(event: RichTextImageClick, offset: number) {
  emit('image-click', { src: event.src, index: event.index + offset })
}
</script>

<style lang="scss">
@use './index.scss';
</style>
