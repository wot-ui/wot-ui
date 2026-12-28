<template>
  <page-wraper>
    <demo-group title="组件状态">
      <demo-group-item title="流式更新与历史锚点">
        <view class="page-bubble-list__actions">
          <wd-button size="small" @click="prepend">前插历史</wd-button>
          <wd-button size="small" @click="simulate">模拟回复</wd-button>
          <wd-button size="small" @click="switchSession">切换会话</wd-button>
        </view>
        <wd-bubble-list :items="messages" :height="280" :streaming="streaming" :session-id="sessionId">
          <template #default="{ item }">
            <view class="page-bubble-list__message">
              <wd-text :text="String(item.content)" />
            </view>
          </template>
        </wd-bubble-list>
      </demo-group-item>
    </demo-group>
  </page-wraper>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import WdBubbleList from '../../uni_modules/wot-ui/components/wd-bubble-list/wd-bubble-list.vue'

let nextId = 0
let timer: ReturnType<typeof setInterval> | undefined
const sessionId = ref(0)
const streaming = ref(false)
const createMessage = (content: string) => ({ id: nextId++, content })
const initialMessages = () =>
  Array.from({ length: 10 }, (_, index) => createMessage(`消息 ${index + 1} · ${'这是一段不同长度的内容。'.repeat(1 + (index % 3))}`))
const messages = ref(initialMessages())

function prepend() {
  messages.value = [createMessage('更早的消息。'.repeat(7)), createMessage('较短的历史消息。'), ...messages.value]
}

function stop() {
  if (timer !== undefined) clearInterval(timer)
  timer = undefined
  streaming.value = false
}

function simulate() {
  stop()
  const response = createMessage('助手回复：')
  messages.value = [...messages.value, response]
  streaming.value = true
  let chunks = 0
  timer = setInterval(() => {
    chunks++
    messages.value = messages.value.map((item) => (item.id === response.id ? { ...item, content: `${item.content}逐段补充的回复。` } : item))
    if (chunks === 12) stop()
  }, 70)
}

function switchSession() {
  stop()
  sessionId.value++
  messages.value = initialMessages()
}

onBeforeUnmount(stop)
</script>

<style scoped lang="scss">
.page-bubble-list__actions {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
}

.page-bubble-list__message {
  padding: 8px;
}
</style>
