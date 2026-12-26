<template>
  <view :class="`wd-sidebar ${customClass}`" :style="customStyle">
    <slot></slot>
    <view class="wd-sidebar__padding"></view>
  </view>
</template>

<script lang="ts">
export default {
  name: 'wd-sidebar',
  options: {
    addGlobalClass: true,
    // #ifndef MP-TOUTIAO
    virtualHost: true,
    // #endif
    styleIsolation: 'shared'
  }
}
</script>

<script lang="ts" setup>
import { nextTick, watch } from 'vue'
import { callInterceptor } from '../../common/interceptor'
import { useChildren } from '../../composables/useChildren'
import { SIDEBAR_KEY, sidebarProps } from './types'

const props = defineProps(sidebarProps)
const emit = defineEmits(['change', 'update:modelValue'])

const { linkChildren } = useChildren(SIDEBAR_KEY)
linkChildren({ props, setChange })

let requestId = 0
let pendingUpdate: { value: number | string } | undefined
watch(
  () => props.modelValue,
  (value) => {
    // 同一轮内上次提交的原值回写，不应取消随后发起的异步确认。
    if (pendingUpdate?.value !== value) {
      requestId++
    }
    pendingUpdate = undefined
  },
  { flush: 'sync' }
)

/**
 * 子项状态变更
 * @param value 目标值
 * @param label 目标值标题
 */
function setChange(value: number | string, label: string) {
  // 点击已选项也要经过拦截，只有最新一次确认可以提交。
  const ticket = ++requestId
  callInterceptor(props.beforeChange, {
    args: [value],
    done: () => {
      if (ticket === requestId) {
        updateValue(value, label)
      }
    }
  })
}

/**
 * 更新选中状态
 * @param value 目标值
 * @param label 目标值标题
 */
function updateValue(value: number | string, label: string) {
  const update = { value }
  pendingUpdate = update
  emit('update:modelValue', value)
  // 父级未接收本次更新时，后续同值变更仍按外部更新处理。
  nextTick(() => {
    if (pendingUpdate === update) {
      pendingUpdate = undefined
    }
  })
  emit('change', { value, label })
}
</script>

<style lang="scss">
@use './index.scss';
</style>
