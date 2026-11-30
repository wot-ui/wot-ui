<template>
  <text>{{ channel?.message }}</text>
</template>

<script setup>
// 合成组件；验证器使用本模块对应的 readToast，不执行 Vue 渲染。
import { inject } from 'vue'
const channel = inject('fixture-classic-toast', null)
</script>
