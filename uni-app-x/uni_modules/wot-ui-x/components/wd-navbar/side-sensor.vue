<template>
  <view class="wd-navbar-side-sensor">
    <scroll-view
      class="wd-navbar-side-sensor__track"
      direction="horizontal"
      :scroll-left="plan.expandLeft"
      @scroll="check('expand-horizontal', $event)"
    >
      <view class="wd-navbar-side-sensor__expand" />
    </scroll-view>
    <scroll-view
      class="wd-navbar-side-sensor__track"
      direction="horizontal"
      :scroll-left="plan.shrinkLeft"
      @scroll="check('shrink-horizontal', $event)"
    >
      <view class="wd-navbar-side-sensor__shrink" />
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { isResizeSensorScrollActionable, resolveResizeSensorPlan, type ResizeScrollDetail } from '../wd-resize/sensor'

// 小程序没有 ResizeObserver。只观察侧栏横向变化，不包裹或复制业务插槽。
const props = defineProps<{ width: number }>()
const emit = defineEmits<{ resize: [] }>()
const plan = computed(() => resolveResizeSensorPlan(props.width, 0))
function check(axis: 'expand-horizontal' | 'shrink-horizontal', event: { detail?: ResizeScrollDetail }) {
  if (isResizeSensorScrollActionable(axis, event.detail, plan.value, null)) emit('resize')
}
</script>

<style lang="scss">
@use '../../styles/bem' as *;

@include b(navbar-side-sensor) {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 1px;
  overflow: hidden;
  visibility: hidden;
  pointer-events: none;
  @include e(track) {
    position: absolute;
    width: 100%;
    height: 1px;
  }
  @include e(expand) {
    width: 100000px;
    height: 1px;
  }
  @include e(shrink) {
    width: 250%;
    height: 1px;
  }
}
</style>
