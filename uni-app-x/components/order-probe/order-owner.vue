<template>
  <view :id="props.label" class="order-probe-owner">
    <order-leaf v-for="item in props.items" :key="item" :node-id="props.label + '-own-' + item" />
    <order-virtual-leaf v-for="item in props.items" :key="item" :node-id="props.label + '-virtual-' + item" />
    <view class="order-probe-slot"><slot /></view>
  </view>
</template>
<script setup lang="ts">
import { getCurrentInstance } from 'vue'
import OrderLeaf from './order-leaf.vue'
import OrderVirtualLeaf from './order-virtual-leaf.vue'
import { queryProbe } from './query'
defineOptions({ options: { virtualHost: false } })
const props = defineProps({ label: { type: String, required: true }, items: { type: Array<string>, required: true } })
const scope = getCurrentInstance()?.proxy
function read() {
  return queryProbe(scope, props.label, [
    '.order-probe-leaf',
    '.order-probe-owner >>> .order-probe-leaf',
    '>>> .order-probe-leaf',
    '.order-probe-slot >>> .order-probe-leaf',
    '*',
    '>>> *'
  ])
}
defineExpose({ read })
</script>
