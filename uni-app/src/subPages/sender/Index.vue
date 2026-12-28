<template>
  <page-wraper>
    <view class="page-sender">
      <demo-group :title="$t('zu-jian-lei-xing')" transparent>
        <demo-group-item title="发送后由页面清空，点停止结束演示" no-padding>
          <wd-sender
            v-model="basic.text"
            :loading="basic.loading"
            placeholder="今天想聊什么？"
            @submit="submit(basic, $event)"
            @stop="stop(basic)"
            @attachment="attachment(basic, $event)"
            @voice="basic.log = 'voice · 仅表达语音意图，未录音'"
          />
          <text class="page-sender__log" aria-live="polite">{{ basic.log }}</text>
        </demo-group-item>
      </demo-group>

      <demo-group :title="$t('zu-jian-zhuang-tai')" transparent>
        <demo-group-item :title="$t('zhi-du')" no-padding>
          <wd-sender model-value="只读草稿，不能发送" read-only />
        </demo-group-item>
        <demo-group-item :title="$t('jinYong')" no-padding>
          <wd-sender model-value="当前不可用" disabled />
        </demo-group-item>
      </demo-group>

      <demo-group :title="$t('zu-jian-bian-ti')" transparent>
        <demo-group-item title="自定义附件入口 · 隐藏语音" no-padding>
          <wd-sender
            v-model="compact.text"
            :loading="compact.loading"
            :max-height="88"
            :safe-area-bottom="16"
            :show-voice="false"
            placeholder="输入多行内容"
            @submit="submit(compact, $event)"
            @stop="stop(compact)"
            @attachment="attachment(compact, $event)"
          >
            <template #attachment>
              <wd-icon name="folder-add" :size="22" />
            </template>
          </wd-sender>
          <text class="page-sender__log" aria-live="polite">{{ compact.log }}</text>
        </demo-group-item>
      </demo-group>
    </view>
  </page-wraper>
</template>

<script setup lang="ts">
import { reactive } from 'vue'
import WdIcon from '../../uni_modules/wot-ui/components/wd-icon/wd-icon.vue'
import WdSender from '../../uni_modules/wot-ui/components/wd-sender/wd-sender.vue'
import type { SenderAttachmentEvent, SenderSubmitEvent } from '../../uni_modules/wot-ui/components/wd-sender/types'

const basic = reactive({ text: '', loading: false, log: '仅展示本地事件，不调用模型。' })
const compact = reactive({ text: '周末出行清单\n车票\n充电器\n雨伞\n相机', loading: false, log: '输入区最高 88px，模拟底部安全区 16px。' })

function submit(example: typeof basic, event: SenderSubmitEvent) {
  example.log = `submit · ${event.value}`
  example.text = ''
  example.loading = true
}

function stop(example: typeof basic) {
  example.loading = false
  example.log = 'stop · 已停止，保留下一条草稿'
}

function attachment(example: typeof basic, event: SenderAttachmentEvent) {
  example.log = `attachment · 文件路由${event.capabilities.fileDegraded ? '降级' : '默认可用'}，未检查权限或选择文件`
}
</script>

<style lang="scss" scoped>
.page-sender__log {
  display: block;
  padding: $padding-tight $padding-loose;
  color: $text-secondary;
  font-size: $typography-body-size-main;
  line-height: $typography-body-line-height-size-main;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
