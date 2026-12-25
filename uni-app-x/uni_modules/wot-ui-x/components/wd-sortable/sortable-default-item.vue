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
