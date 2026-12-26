<template>
  <text class="wd-sortable__label" :style="props.labelStyle">{{ props.label }}</text>
</template>

<script setup lang="ts">
defineOptions({
  name: 'wd-sortable-default-item'
})

const props = defineProps<{
  label: string
  labelStyle: string
}>()
</script>

<style lang="scss">
.wd-sortable__label {
  /* #ifdef MP-WEIXIN */
  width: 100%;
  /* #endif */
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
