<template>
  <view id="portal-probe-target" class="portal-probe-host"><text class="portal-probe-host__label">宿主内部目标</text></view>
</template>
<script setup lang="ts">
import { getCurrentInstance, onMounted, nextTick } from 'vue'
const instance = getCurrentInstance()
const emit = defineEmits(['ready'])
onMounted(async () => {
  await nextTick()
  uni
    .createSelectorQuery()
    .in(instance?.proxy)
    .select('#portal-probe-target')
    .boundingClientRect((rect) => {
      emit(
        'ready',
        rect != null && !Array.isArray(rect) && typeof rect.width === 'number' && rect.width > 0 && typeof rect.height === 'number' && rect.height > 0
      )
    })
    .exec()
})
</script>
<style>
.portal-probe-host {
  height: 200px;
  width: 100%;
  background-color: #e8f7ed;
}
.portal-probe-host__label {
  font-size: 16px;
  color: #222222;
}
</style>
