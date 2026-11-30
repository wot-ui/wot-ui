<template>
  <view class="orders">
    <input v-model="keyword" />
    <button @click="search">查询订单</button>
    <text v-if="loading">查询中</text>
  </view>
</template>
<script setup lang="ts">
import { ref } from 'vue'
const keyword = ref('')
const loading = ref(false)
function search() {
  uni.setStorageSync('order-keyword', keyword.value)
  loading.value = true
  uni.request({
    url: 'https://example.invalid/api/orders',
    method: 'GET',
    data: { keyword: keyword.value },
    complete() { loading.value = false }
  })
}
</script>
<style>
.orders { display: grid; gap: 12px; }
</style>
