<template>
  <view :class="['wd-fab__actions', 'wd-fab__actions--' + props.direction]" :style="props.actionsStyle">
    <slot />
  </view>
</template>

<script setup lang="ts">
import { provide, type PropType } from 'vue'
import type { FabDirection } from './types'
import { fabActionsKey } from './actions-context'

defineOptions({ name: 'wd-fab-actions', styleIsolation: 'isolated', options: { virtualHost: true } })

const props = defineProps({
  /** 菜单弹出方向。 */
  direction: { type: String as PropType<FabDirection>, default: 'top' },
  /** 动作容器内联样式（由父级 wd-fab 计算）。 */
  actionsStyle: { type: String, default: '' }
})

provide(fabActionsKey, true)
</script>

<style lang="scss">
@use './index.scss';
</style>
