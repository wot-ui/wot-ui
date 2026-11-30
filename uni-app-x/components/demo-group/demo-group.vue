<template>
  <view class="demo-group" :style="(transparent ? 'background-color:transparent;' : '') + (overflowVisible ? 'overflow:visible;' : '')">
    <text v-if="title" class="demo-group__title">{{ title }}</text>
    <view class="demo-group__container" :style="overflowVisible ? 'overflow:visible;' : ''"><slot /></view>
  </view>
</template>
<script setup lang="ts">
defineProps({
  title: { type: String, default: '' },
  transparent: { type: Boolean, default: false },
  overflowVisible: { type: Boolean, default: false }
})
</script>
<style lang="scss">
@use '../../uni_modules/wot-ui-x/styles/generated/variable.scss' as *;
.demo-group {
  display: flex;
  flex-direction: column;
  width: 100%;
  background-color: $filled-oppo;
}
.demo-group__title {
  padding: $padding-loose;
  font-size: $typography-body-size-extra-large;
  line-height: $typography-body-line-height-size-large;
  font-weight: $font-weight-medium;
  color: $text-main;
}
.demo-group__container {
  display: flex;
  flex-direction: column;
  padding-bottom: $padding-loose;
}
</style>
