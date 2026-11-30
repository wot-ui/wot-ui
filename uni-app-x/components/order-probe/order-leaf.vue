<template>
  <view :id="props.nodeId" class="order-probe-leaf">
    <text style="color: #333333; font-size: 12px">{{ props.nodeId }}</text>
  </view>
</template>
<script setup lang="ts">
defineOptions({ options: { virtualHost: false } })
const props = defineProps({ nodeId: { type: String, required: true } })
</script>
