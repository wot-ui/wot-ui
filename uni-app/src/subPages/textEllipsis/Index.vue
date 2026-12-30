<template>
  <page-wraper>
    <view class="page-text-ellipsis">
      <demo-group :title="$t('zu-jian-lei-xing')">
        <demo-group-item :title="$t('jiBenYongFa')">
          <wd-text-ellipsis :content="longText" />
        </demo-group-item>
        <demo-group-item :title="$t('text-ellipsis-short')">
          <wd-text-ellipsis :content="shortText" />
        </demo-group-item>
      </demo-group>

      <demo-group :title="$t('zu-jian-zhuang-tai')">
        <demo-group-item :title="$t('text-ellipsis-controlled')">
          <wd-text-ellipsis v-model:expanded="controlledExpanded" :content="longText" :rows="2" @toggle="handleToggle" />
          <view class="page-text-ellipsis__toolbar">
            <wd-button size="small" variant="plain" @click="controlledExpanded = !controlledExpanded">
              {{ $t('text-ellipsis-toggle-outside') }}
            </wd-button>
            <text class="page-text-ellipsis__status" data-testid="controlled-status">
              {{ $t('text-ellipsis-status') }}{{ controlledExpanded ? $t('text-ellipsis-expanded') : $t('text-ellipsis-collapsed') }}
            </text>
          </view>
          <text class="page-text-ellipsis__status" data-testid="toggle-count">toggle: {{ toggleCount }} / {{ lastToggle }}</text>
        </demo-group-item>
        <demo-group-item :title="$t('text-ellipsis-dynamic')">
          <view :class="['page-text-ellipsis__box', narrow ? 'is-narrow' : '']" data-testid="dynamic-box">
            <wd-text-ellipsis ref="dynamicRef" :content="dynamicText" :rows="2" />
          </view>
          <view class="page-text-ellipsis__toolbar">
            <wd-button size="small" variant="plain" @click="switchContent">{{ $t('text-ellipsis-switch-content') }}</wd-button>
            <wd-button size="small" variant="plain" @click="switchWidth">{{ $t('text-ellipsis-switch-width') }}</wd-button>
          </view>
        </demo-group-item>
      </demo-group>

      <demo-group :title="$t('zu-jian-bian-ti')">
        <demo-group-item :title="$t('text-ellipsis-rows')">
          <wd-text-ellipsis :content="multiRowText" :rows="3" />
        </demo-group-item>
        <demo-group-item :title="$t('text-ellipsis-custom-text')">
          <wd-text-ellipsis :content="longText" :rows="2" :expand-text="$t('text-ellipsis-view-all')" :collapse-text="$t('text-ellipsis-hide-all')" />
        </demo-group-item>
        <demo-group-item :title="$t('text-ellipsis-expand-only')">
          <wd-text-ellipsis :content="longText" :rows="2" collapse-text="" />
        </demo-group-item>
        <demo-group-item :title="$t('text-ellipsis-dots-only')">
          <wd-text-ellipsis :content="longText" :rows="2" expand-text="" />
        </demo-group-item>
      </demo-group>

      <demo-group :title="$t('zu-jian-yang-shi')">
        <demo-group-item :title="$t('text-ellipsis-custom-style')">
          <wd-text-ellipsis :content="longText" :rows="2" custom-style="font-size: 16px; line-height: 26px; color: #4d5260;" />
        </demo-group-item>
      </demo-group>

      <demo-group :title="$t('te-shu-yang-shi')">
        <demo-group-item :title="$t('text-ellipsis-action-slot')">
          <wd-text-ellipsis :content="longText" :rows="2">
            <template #action="{ expanded }">{{ expanded ? $t('text-ellipsis-slot-collapse') : $t('text-ellipsis-slot-expand') }}</template>
          </wd-text-ellipsis>
        </demo-group-item>
        <demo-group-item :title="$t('text-ellipsis-emoji')">
          <wd-text-ellipsis :content="emojiText" :rows="2" />
        </demo-group-item>
        <demo-group-item :title="$t('text-ellipsis-long-word')">
          <wd-text-ellipsis :content="longWordText" :rows="2" />
        </demo-group-item>
      </demo-group>
    </view>
  </page-wraper>
</template>

<script lang="ts" setup>
import { nextTick, ref } from 'vue'
import type { TextEllipsisInstance, TextEllipsisToggleEvent } from '@/uni_modules/wot-ui'

const longText =
  '芦叶满汀洲，寒沙带浅流。二十年重过南楼。柳下系船犹未稳，能几日，又中秋。黄鹤断矶头，故人曾到否？旧江山浑是新愁。欲买桂花同载酒，终不似，少年游。'
const multiRowText =
  '庆历四年春，滕子京谪守巴陵郡。越明年，政通人和，百废具兴。乃重修岳阳楼，增其旧制，刻唐贤今人诗赋于其上，属予作文以记之。予观夫巴陵胜状，在洞庭一湖。衔远山，吞长江，浩浩汤汤，横无际涯；朝晖夕阴，气象万千。'
const shortText = '芦叶满汀洲，寒沙带浅流。'
const emojiText = '周末去海边🏖️，一家人👨‍👩‍👧‍👦在堆沙堡，路人纷纷点赞👍🏽👍🏿。旗帜🇨🇳🇯🇵🇺🇸、按键 1️⃣#️⃣ 与 café、naïve、Ångström 等带变音符的词都会整体保留。'
const longWordText =
  'https://github.com/wot-ui/wot-ui/issues/339?from=text-ellipsis&lang=zh-CN 12345678901234567890123456789012345678901234567890\n第二行：换行会保留\n第三行：继续换行'
const dynamicContents = [longText, '短内容不显示操作。', `${longText}${longText}`]

const controlledExpanded = ref(false)
const toggleCount = ref(0)
const dynamicIndex = ref(0)
const dynamicText = ref(dynamicContents[0])
const narrow = ref(false)
const dynamicRef = ref<TextEllipsisInstance>()
const lastToggle = ref('-')

function handleToggle(event: TextEllipsisToggleEvent) {
  toggleCount.value++
  lastToggle.value = String(event.expanded)
}

function switchContent() {
  dynamicIndex.value = (dynamicIndex.value + 1) % dynamicContents.length
  dynamicText.value = dynamicContents[dynamicIndex.value]
}

/** 小程序没有 ResizeObserver，容器原地变宽后需要调用 measure() 重新计算。 */
async function switchWidth() {
  narrow.value = !narrow.value
  await nextTick()
  dynamicRef.value?.measure()
}
</script>

<style lang="scss" scoped>
.page-text-ellipsis {
  &__toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: $spacing-tight;
    margin-top: $spacing-tight;
  }

  &__status {
    font-size: $typography-body-size-main;
    color: $text-secondary;
  }

  &__box {
    width: 100%;

    &.is-narrow {
      width: 60%;
    }
  }
}
</style>
