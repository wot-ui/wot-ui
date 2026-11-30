<template>
  <view class="demo-group-item" :style="overflowVisible ? 'overflow:visible;' : ''">
    <text v-if="title" class="demo-group-item__title">{{ title }}</text>
    <view class="demo-group-item__content" :style="(noPadding ? 'padding:0px;' : '') + (overflowVisible ? 'overflow:visible;' : '')"><slot /></view>
  </view>
</template>
<script setup lang="ts">
defineProps({
  title: { type: String, default: '' },
  noPadding: { type: Boolean, default: false },
  overflowVisible: { type: Boolean, default: false }
})
</script>
<style lang="scss">
@use '../../uni_modules/wot-ui-x/styles/generated/variable.scss' as *;
.demo-group-item {
  display: flex;
  flex-direction: column;
  width: 100%;
}
.demo-group-item__title {
  padding: $padding-main $padding-loose;
  font-size: $typography-body-size-main;
  line-height: $typography-body-line-height-size-main;
  font-weight: $font-weight-medium;
  color: $text-main;
}
.demo-group-item__content {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  padding: $padding-zero $padding-loose;
}
</style>
