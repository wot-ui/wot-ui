<template>
  <page-wraper>
    <view class="page-loadmore">
      <demo-group :title="$t('loadmore-more-action-demo')">
        <view class="page-loadmore__preview">
          <view class="page-loadmore__meta">{{ $t('loadmore-load-count') + clickLoadCount }}</view>
          <wd-loadmore :state="actionDemoState" @load="handleActionLoad" />
        </view>
      </demo-group>
      <demo-group :title="$t('loadmore-more-hint-demo')">
        <view class="page-loadmore__preview">
          <wd-loadmore state="more" more-mode="hint" />
        </view>
      </demo-group>
      <demo-group :title="$t('loadmore-reach-bottom-demo')">
        <view v-for="index in num" :key="index" class="page-loadmore__item">
          <image :src="blackMao" />
          <view class="page-loadmore__content">{{ $t('zhe-shi-yi-tiao-ce-shi-index') + index + 1 }}</view>
        </view>
        <wd-loadmore :state="state" @reload="loadmore" />
      </demo-group>
    </view>
  </page-wraper>
</template>
<script lang="ts" setup>
import { onLoad, onReachBottom } from '@dcloudio/uni-app'
import { ref } from 'vue'
import type { LoadMoreState } from '@/uni_modules/wot-ui/components/wd-loadmore/types'
import blackMao from '../static/images/black-mao.png'

const state = ref<LoadMoreState>('loading')
const num = ref<number>(0)
const max = ref<number>(60)

/** 点击加载更多演示状态与触发计数 */
const actionDemoState = ref<LoadMoreState>('more')
const clickLoadCount = ref<number>(0)

/** 响应 state="more" 点击/键盘激活的 load 事件，模拟异步加载一页后恢复为空闲待加载态 */
function handleActionLoad() {
  if (actionDemoState.value !== 'more') return
  clickLoadCount.value += 1
  actionDemoState.value = 'loading'
  setTimeout(() => {
    actionDemoState.value = 'more'
  }, 300)
}

onReachBottom(() => {
  if (num.value === 45) {
    state.value = 'error'
  } else if (num.value < max.value) {
    loadmore()
  } else if (num.value === max.value) {
    state.value = 'finished'
  }
})

onLoad(() => {
  loadmore()
})

function loadmore() {
  setTimeout(() => {
    num.value = num.value + 15
    state.value = 'loading'
  }, 200)
}
</script>
<style lang="scss" scoped>
.page-loadmore {
  &__preview {
    background: $filled-oppo;
  }

  &__meta {
    padding: $padding-tight $padding-extra-loose 0;
    font-size: $typography-body-size-main;
    color: $text-secondary;
  }

  &__item {
    position: relative;
    display: flex;
    padding: $padding-main $padding-extra-loose;
    color: $text-secondary;
    background: $filled-oppo;

    &::after {
      position: absolute;
      left: 0;
      bottom: 0;
      display: block;
      width: 100%;
      height: $stroke-main;
      content: '';
      background: $divider-light;
      transform: scaleY(0.5);
    }
  }

  &__content {
    flex: 1;
  }

  image {
    display: block;
    width: 120px;
    height: 78px;
    margin-right: $padding-extra-loose;
  }
}
</style>
