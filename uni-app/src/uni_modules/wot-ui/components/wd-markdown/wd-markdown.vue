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
      <view v-else class="wd-markdown__code">
        <view class="wd-markdown__bar">
          <text class="wd-markdown__language">{{ block.language }}</text>
          <view v-if="block.closed" class="wd-markdown__copy" @click.stop="emit('copy', { code: block.text, language: block.language })">
            <wd-icon name="copy" />
          </view>
        </view>
        <text class="wd-markdown__source" :selectable="props.selectable">
          <text
            v-for="(token, position) in block.tokens"
            :key="position"
            :class="['wd-markdown__token', token.type && 'wd-markdown__token--' + token.type]"
          >
            {{ token.text }}
          </text>
        </text>
      </view>
    </view>
    <text v-if="snapshot.plain" class="wd-markdown__plain" :selectable="props.selectable">{{ snapshot.plain }}</text>
  </view>
</template>

<script lang="ts">
export default {
  name: 'wd-markdown',
  options: { addGlobalClass: true, styleIsolation: 'shared', externalClasses: ['custom-class'] }
}
</script>

<script setup lang="ts">
import WdRichText from '../wd-rich-text/wd-rich-text.vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import type { RichTextImageClick, RichTextLinkClick } from '../wd-rich-text/types'
import { markdownProps, type MarkdownCopy, type MarkdownError } from './types'
import { useMarkdown } from './use-markdown'

const props = defineProps(markdownProps)
const emit = defineEmits<{
  'link-click': [event: RichTextLinkClick]
  'image-click': [event: RichTextImageClick]
  copy: [event: MarkdownCopy]
  error: [event: MarkdownError]
}>()
const { snapshot, onError } = useMarkdown(props, (error) => emit('error', error))

function onImage(event: RichTextImageClick, offset: number) {
  emit('image-click', { src: event.src, index: event.index + offset })
}
</script>

<style lang="scss">
@use './index.scss';
</style>
