<template>
  <teleport v-if="props.show" to="#portal-probe-target">
    <view class="portal-probe-source">
      <wd-button text="外移内容：点击计数" @click="emit('click')" />
      <wd-loading text="声明位置主题" />
    </view>
  </teleport>
</template>
<script setup lang="ts">
const props = defineProps({ show: Boolean })
const emit = defineEmits(['click'])
</script>
<style>
.portal-probe-source {
  display: flex;
  flex-direction: column;
  padding: 12px;
  background-color: #eee8fa;
}
</style>
