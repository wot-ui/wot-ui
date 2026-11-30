<template>
  <view class="slot-probe">
    <slot><text id="probe-fallback" class="slot-probe__text">原生回退</text></slot>
  </view>
</template>
<style>
.slot-probe {
  flex-direction: row;
}
.slot-probe__text {
  font-size: 16px;
  color: #222222;
}
</style>
