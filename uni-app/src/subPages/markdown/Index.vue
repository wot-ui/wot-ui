<template>
  <page-wraper>
    <view class="page-markdown">
      <demo-group title="组件类型">
        <demo-group-item title="完整消息、表格与代码块">
          <wd-markdown :content="message" :highlighter="highlight" @link-click="link" @image-click="image" @copy="copy" @error="error" />
          <text v-if="feedback" class="page-markdown__feedback">{{ feedback }}</text>
        </demo-group-item>
      </demo-group>
      <demo-group title="组件状态">
        <demo-group-item title="受控流式更新与重试">
          <wd-markdown :content="stream" streaming :stream-key="streamKey" @copy="copy" @error="error" />
          <wd-button text="追加一段" size="small" @click="append" />
          <wd-button text="停止预览" size="small" variant="plain" @click="streaming = false" />
          <wd-button text="重新开始" size="small" variant="plain" @click="restart" />
        </demo-group-item>
      </demo-group>
    </view>
  </page-wraper>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { AiCodeHighlighter } from '../../uni_modules/wot-ui/common/ai-contract'
import type { MarkdownError } from '../../uni_modules/wot-ui/components/wd-markdown/types'

const fence = '\u0060\u0060\u0060'
const message = ref(
  `# 周末清单\n\n这段正文保留 **引用**、链接和图片。\n\n| 项目 | 状态 | 备注 |\n| :--- | ---: | :---: |\n| 行程 | 2 | 可横向滚动 |\n\n${fence}ts\nconst reply = '复制原文'\n${fence}\n\n[查看说明](https://wot-ui.cn) ![标记](/static/icon/app.png)`
)
const stream = ref('正在整理一份清单\n')
const streamKey = ref(0)
const streaming = ref(true)
const feedback = ref('')
const highlight: AiCodeHighlighter = (code) => {
  const keyword = code.indexOf('const')
  return keyword < 0
    ? [{ text: code }]
    : [{ text: code.slice(0, keyword) }, { text: 'const', type: 'keyword' }, { text: code.slice(keyword + 5), type: 'string' }].filter(
        (token) => token.text
      )
}

function append() {
  stream.value += `\n新增步骤 ${stream.value.length}`
  streaming.value = true
}

function restart() {
  streamKey.value++
  stream.value = '新的回复\n'
  streaming.value = true
  feedback.value = ''
}

function copy(event: { code: string }) {
  feedback.value = `复制意图：${event.code.length} 字符（由业务侧接入剪贴板）`
}

function link(event: { href: string }) {
  feedback.value = `链接意图：${event.href}`
}

function image(event: { src: string; index: number }) {
  feedback.value = `图片 ${event.index + 1}：${event.src}`
}

function error(event: MarkdownError) {
  feedback.value = event.source === 'parse' ? `内容限制：${event.code}` : `图片加载失败：${event.src}`
}
</script>

<style lang="scss">
.page-markdown {
  padding: 24rpx;
}

.page-markdown__feedback {
  display: block;
  margin-top: 16rpx;
  color: #666;
  font-size: 26rpx;
}
</style>
