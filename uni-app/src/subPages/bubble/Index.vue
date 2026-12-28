<template>
  <page-wraper>
    <view class="page-bubble">
      <demo-group :title="$t('zu-jian-lei-xing')">
        <demo-group-item :title="$t('ji-ben-shi-yong')">
          <wd-bubble role="system" content="09:30" />
          <view class="page-bubble__message">
            <wd-bubble :message-id="0" role="user" :content="labels.question" @longpress="onLongpress" />
          </view>
          <view class="page-bubble__message">
            <wd-bubble message-id="answer" :content="answer" copyable @copy="onCopy" />
          </view>
          <text class="page-bubble__hint">{{ feedback || labels.hint }}</text>
        </demo-group-item>
      </demo-group>

      <demo-group :title="$t('zu-jian-zhuang-tai')">
        <demo-group-item :title="labels.state">
          <wd-bubble message-id="draft" :status="status" :content="draft" :retryable="status === 'error'" @retry="status = 'pending'" />
          <view class="page-bubble__controls">
            <view v-for="item in states" :key="item" class="page-bubble__control">
              <wd-button size="small" :variant="status === item ? 'base' : 'plain'" @click="status = item">{{ item }}</wd-button>
            </view>
          </view>
        </demo-group-item>
      </demo-group>

      <demo-group :title="$t('nei-rong-xing-tai')">
        <demo-group-item :title="$t('zi-ding-yi-cha-cao')">
          <wd-bubble message-id="note" :content="labels.note">
            <template #avatar><wd-avatar text="AI" size="small" /></template>
            <template #default="{ content, selectable }">
              <text class="page-bubble__note" :selectable="selectable" :user-select="selectable">{{ content }}</text>
            </template>
            <template #actions="{ content }">
              <text class="page-bubble__hint">{{ content.length }} {{ labels.characters }}</text>
            </template>
          </wd-bubble>
        </demo-group-item>
      </demo-group>
    </view>
  </page-wraper>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import WdBubble from '../../uni_modules/wot-ui/components/wd-bubble/wd-bubble.vue'
import type { BubbleCopyPayload, BubbleEventPayload, BubbleStatus } from '../../uni_modules/wot-ui/components/wd-bubble/types'

const { locale } = useI18n()
const labels = computed(() =>
  locale.value === 'en-US'
    ? {
        question: 'What should I pack for a day hike?',
        first: 'Bring water, snacks and a light rain jacket.',
        second: 'Download an offline map before you leave.',
        hint: 'Long press the question or tap Copy. This demo only shows events.',
        state: 'Choose a state. Retry returns to pending.',
        note: 'Trail tip: tell a friend when you expect to be back.',
        characters: 'characters'
      }
    : {
        question: '徒步一天，要带些什么？',
        first: '带上水、干粮和轻便的雨衣。',
        second: '出发前，记得下载沿途的离线地图。',
        hint: '长按问题或点复制图标，此处只展示事件。',
        state: '手动切换状态，点击重试回到 pending',
        note: '徒步提示：提前告诉朋友你的预计返程时间。',
        characters: '字'
      }
)
const answer = computed(() => `${labels.value.first}\n${labels.value.second}`)
const states: BubbleStatus[] = ['idle', 'pending', 'streaming', 'done', 'stopped', 'error']
const status = ref<BubbleStatus>('streaming')
const draft = computed(() => {
  if (status.value === 'pending' || status.value === 'error') return ''
  return status.value === 'done' ? answer.value : labels.value.first
})
const feedback = ref('')

function onLongpress(payload: BubbleEventPayload) {
  feedback.value = `longpress · ${payload.messageKey}`
}

function onCopy(payload: BubbleCopyPayload) {
  feedback.value = `copy · ${payload.text}`
}
</script>

<style lang="scss" scoped>
.page-bubble {
  &__message {
    margin-top: $spacing-loose;
  }

  &__controls {
    display: flex;
    flex-wrap: wrap;
  }

  &__control {
    margin: $spacing-tight $spacing-tight 0 0;
  }

  &__note {
    color: $text-main;
    font-size: $typography-body-size-extra-large;
    font-weight: $font-weight-medium;
  }

  &__hint {
    color: $text-secondary;
    font-size: $typography-body-size-main;
  }
}
</style>
